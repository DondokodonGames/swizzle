// GH-PS-0030-flipper-knock.js
// フリッパーノック — フリッパーで玉を弾く。落ちる前に3つの的を全部倒す
// 操作: 押している間だけ力をためる。離すと玉が飛ぶ。狙った的の高さでちょうど離す
// 終わり: 3つの的。倒せた数が残る
// @mechanic: hold_charge
// @theme: pinball_table
// 世界観: 小さな盤の中、3つの的が高さ違いで並ぶ。ためた分だけ玉が高く飛ぶ。的の高さぴったりで離せば倒せる
// 残るもの: 倒した数(SCORE) + 挑戦した的の数
// スタイル: 2010s FLAT MOBILE
// @art-direction: light

(function(game) {
  var W = game.canvas.width;   // 1080
  var H = game.canvas.height;  // 1920

  // 2010s FLAT MOBILE: 影なし・丸角・余白。ベタ塗り数色
  var C = {
    bg: '#eef0f6', table: '#5a6cf0', target: '#ff8a3a', targetDown: '#c8ccd8', ball: '#ffd400',
    good: '#2ecc71', bad: '#e74c3c', gold: '#ffb020', white: '#ffffff', ink: '#22252b', dim: '#8a8f98',
  };

  var GAME_TITLE = 'FLIPPER KNOCK';
  var TARGETS = [{ y: 0.22, down: false }, { y: 0.34, down: false }, { y: 0.46, down: false }];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var finalScore = 0, knocked = 0;

  var shotIdx, charging, power, ballY, flying, done, endWait, pressId, inBand;
  var ready, hitStop;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var CX = W / 2, LAUNCH_Y = H * 0.62;

  function tableBg() {
    game.draw.gradient(0, H, [[0, '#1c1836'], [0.65, '#352454'], [1, '#121024']]);
    game.draw.rect(W * 0.1, H * 0.155, W * 0.8, H * 0.55, '#70597e');
    game.draw.rect(W * 0.13, H * 0.17, W * 0.74, H * 0.51, '#261f45');
    for (var rail = 0; rail < 2; rail++) {
      var mirror = rail === 0 ? -1 : 1;
      game.draw.line(CX + mirror * W * 0.31, H * 0.19, CX + mirror * W * 0.29, H * 0.52, '#b69bdb', 15);
      game.draw.line(CX + mirror * W * 0.29, H * 0.52, CX + mirror * W * 0.14, H * 0.62, '#b69bdb', 15);
      for (var bulb = 0; bulb < 11; bulb++) {
        var glow = 0.48 + 0.42 * Math.sin(game.time.elapsed * 4 + bulb * 0.72);
        game.draw.circle(CX + mirror * W * 0.33, H * 0.2 + bulb * 72, 9, '#ffd2a0', glow);
      }
    }
    for (var i = 0; i < TARGETS.length; i++) {
      var target = TARGETS[i];
      var y = H * target.y;
      var active = i === shotIdx && !done;
      var lit = target.down ? '#806879' : active ? '#ffa45e' : '#b65b77';
      game.draw.line(CX - 132, y, CX - 71, y, '#735385', 6);
      game.draw.line(CX + 71, y, CX + 132, y, '#735385', 6);
      game.draw.circle(CX, y + 15, 56, '#130e2c');
      game.draw.circle(CX, y, 54, lit);
      game.draw.circle(CX, y, 41, target.down ? '#382e48' : '#69415f');
      txt(target.down ? '✓' : String(i + 1), CX, y, 42, target.down ? '#c3b4c5' : C.white);
      if (active) txt('▶', CX - 156, y, 39, '#ffc17a');
    }
    var lift = charging ? power * 23 : flying ? 38 : 0;
    game.draw.line(CX - 155, LAUNCH_Y + 31, CX - 18, LAUNCH_Y + 52 - lift, '#f16d96', 31);
    game.draw.line(CX + 155, LAUNCH_Y + 31, CX + 18, LAUNCH_Y + 52 - lift, '#f16d96', 31);
    game.draw.circle(CX - 155, LAUNCH_Y + 31, 23, '#9f729e');
    game.draw.circle(CX + 155, LAUNCH_Y + 31, 23, '#9f729e');
  }

  function reachY() { return LAUNCH_Y - power * (LAUNCH_Y - H * 0.14); }

  function withinTarget() {
    return shotIdx < TARGETS.length && Math.abs(reachY() - H * TARGETS[shotIdx].y) < 40;
  }

  function drawControls(active) {
    if (shotIdx >= TARGETS.length || done) return;
    var x = W * 0.15, width = W * 0.70, y = H * 0.75;
    var distance = LAUNCH_Y - H * 0.14;
    var center = (LAUNCH_Y - H * TARGETS[shotIdx].y) / distance;
    var half = 40 / distance;
    game.draw.rect(x, y, width, 35, '#211832');
    game.draw.rect(x + width * (center - half), y, width * 2 * half, 35, '#71d4a2');
    game.draw.line(x + width * power, y - 9, x + width * power, y + 44, C.white, 8);
    if (active) {
      var color = withinTarget() ? '#8df5b4' : '#e4d8ef';
      game.draw.line(CX - 88, reachY(), CX + 88, reachY(), color, 5);
    }
    txt(active && withinTarget() ? 'いま離す！' : '長押しして、緑の帯で離す', CX, y + 83, 39, C.white);
  }

  function drawBall() {
    game.draw.circle(CX + 4, ballY + 7, 26, '#251a3a');
    game.draw.circle(CX, ballY, 24, '#b9b1cd');
    game.draw.circle(CX - 7, ballY - 8, 10, '#fff4e6');
  }

  function newShot() {
    charging = false; power = 0; ballY = LAUNCH_Y; flying = false; pressId = null; inBand = false;
  }

  var PLAY_LIMIT = 22, playTimeLeft;

  function initGame() {
    playTimeLeft = PLAY_LIMIT;
    shotIdx = 0; knocked = 0;
    for (var i = 0; i < TARGETS.length; i++) TARGETS[i].down = false;
    done = false; endWait = 0;
    ready = 0.8; hitStop = 0;
    newShot();
  }

  function launch() {
    if (done || ready > 0 || flying || shotIdx >= TARGETS.length) return;
    flying = true;
    game.audio.tone('E4', 0.11, { wave: 'triangle', volume: 0.13, slide: 430 });
  }

  function judgeLanding() {
    var target = TARGETS[shotIdx];
    var targetY = H * target.y;
    var landing = reachY();
    var diff = Math.abs(landing - targetY);
    hitStop = 0.08;
    if (diff < 40) {
      target.down = true; knocked++;
      game.feedback.good(CX, targetY, { text: 'DOWN', color: C.good });
      game.fx.burst(CX, targetY, { color: C.gold, count: 14, speed: 340 });
      game.audio.play('se_success', 0.4);
    } else {
      game.feedback.bad(CX, landing, { text: 'MISS' });
      game.audio.play('se_bad', 0.3);
    }
    shotIdx++;
    if (shotIdx >= TARGETS.length) finish();
    else { newShot(); game.fx.popup(shotIdx + ' / ' + TARGETS.length, W / 2, H * 0.10, { color: C.gold, size: 42 }); }
  }

  function finish() {
    if (done) return;
    done = true;
    finalScore = knocked * 100;
    game.audio.stopBgm();
    game.audio.play(knocked >= 2 ? 'se_success' : 'se_failure');
    endWait = 1.4;
  }

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || done || ready > 0 || hitStop > 0 || charging || flying || shotIdx >= TARGETS.length) return;
    charging = true; power = 0; pressId = id; inBand = false;
    game.audio.play('se_tap', 0.1);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !charging || id !== pressId) return;
    charging = false;
    game.audio.play('se_tap', 0.15);
    launch();
  });

  // ── ATTRACT ゴースト実演: 的の高さでちょうど離す ──
  var demo = { t: 0, gx: CX, gy: H * 0.80, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.6;
    if (cyc < dt || demo.t <= dt) { for (var i = 0; i < TARGETS.length; i++) TARGETS[i].down = false; shotIdx = 0; }
    demo.press = cyc < 1.0;
    var targetPower = (LAUNCH_Y - H * TARGETS[0].y) / (LAUNCH_Y - H * 0.14);
    if (demo.press) { power = cyc * targetPower; ballY = LAUNCH_Y; }
    else if (cyc < 1.6) {
      var t2 = TARGETS[0];
      var progress = (cyc - 1.0) / 0.6;
      ballY = LAUNCH_Y - progress * (LAUNCH_Y - H * t2.y);
      if (progress > 0.95 && !t2.down) { t2.down = true; game.feedback.good(CX, H * t2.y, { text: 'DOWN', color: C.good }); game.fx.burst(CX, H * t2.y, { color: C.gold, count: 10, speed: 300 }); }
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      stepDemo(dt);
      tableBg();
      drawBall();
      drawControls(demo.press);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.09, 56, C.white);
      txt('BEST ' + game.best, W / 2, H * 0.13, 26, C.white);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.90, 42, C.gold);
        txt('TAP TO START', W / 2, H * 0.95, 32, C.white);
      } else {
        txt('INSERT COIN', W / 2, H * 0.95, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      tableBg();
      txt(knocked >= 2 ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 50, knocked >= 2 ? C.white : '#ff8998');
      txt('DOWN ' + knocked + ' / ' + TARGETS.length, W / 2, H * 0.72, 40, C.gold);
      var best = Math.max(game.best, finalScore);
      txt('BEST ' + best, W / 2, H * 0.78, 28, C.white);
      if (finalScore > game.best && game.best > 0 && Math.floor(game.time.elapsed * 3) % 2 === 0) txt('NEW RECORD', W / 2, H * 0.83, 30, C.gold);
      else if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.90, 30, C.dim);
      return;
    }

    // ── PLAYING ──
    if (!done) {
      playTimeLeft = Math.max(0, playTimeLeft - dt);
      if (playTimeLeft === 0) {
        charging = false; flying = false;
        finish();
      }
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) { state = S.RESULT; game.end.record(finalScore, { label: knocked + '/' + TARGETS.length }); }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (charging) {
      power = Math.min(1, power + dt * 0.9);
      var aligned = withinTarget();
      if (aligned && !inBand) game.audio.tone('C6', 0.1, { wave: 'triangle', volume: 0.16 });
      inBand = aligned;
    } else if (flying) {
      ballY -= dt * 900;
      var topY = reachY();
      if (ballY <= topY) { ballY = topY; flying = false; judgeLanding(); }
    }
    tableBg();
    if (shotIdx < TARGETS.length) drawBall();
    drawControls(charging);
    txt(knocked + ' / ' + TARGETS.length, CX, H * 0.09, 46, C.white);

    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.60, 60, C.gold);
    if (!done && playTimeLeft <= 5) txt(String(Math.ceil(playTimeLeft)), W - 94, H * 0.17, 43, C.ink);
  });

  game.onStart(function() {
    game.audio.bgm('bgm_cute', 0.08);
    state = S.ATTRACT;
    initGame();
  });
})(game);
