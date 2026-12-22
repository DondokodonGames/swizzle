// D-20172021-0084-hue-gate-dash.js
// ヒューゲート・ダッシュ — 自機カプセルと同じ色の壁だけを通り抜けられるトンネルをタップで色を変えながら駆け抜ける
// 操作: タップするたびにカプセルの色が3色を順に切り替わる。迫る壁が自分と同じ色になるよう間に合わせて通り抜ける
// 終わり: 規定回数(8枚)の壁を正しい色で抜ければ成功。違う色の壁にぶつかるか時間切れで失敗
// @mechanic: camera_run
// @theme: hue_gate_dash
// 世界観: 配送トンネルを走るカプセルが、迫り来る色壁の色に合わせてタップで自分の色を切り替え続け、奥の搬出口まで駆け抜ける
// 残るもの: 正誤(CLEAR/GAME OVER) + 抜けた壁数
// スタイル: MODERN AD-GAME
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODERN AD-GAME: 高彩度・高コントラスト、太い縁取り、3秒で伝わる画面
  var C = {
    bg: '#fff6e0', bg2: '#ffe9b8', tunnel: '#ffffff',
    hueA: '#ff4d5e', hueB: '#3fae5a', hueC: '#3f8fe0',
    wallGrey: '#c8c2b0',
    good: '#3fae5a', bad: '#ff4d5e', gold: '#ffb400', white: '#ffffff', ink: '#2a2010',
  };
  var HUES = [C.hueA, C.hueB, C.hueC];
  var SYMBOLS = ['●', '◆', '▲'];

  var GAME_TITLE = 'HUE GATE';
  var TOTAL = 8;
  var SCROLL_SPEED = 300;
  var GAP_DIST = 560;
  var START_Y = -100;
  var CAPSULE_Y = H * 0.66;
  var TELE_DIST = SCROLL_SPEED * 0.55;
  var TIME_LIMIT = 24;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var CX = W * 0.5;
  var passed, walls, capHue, scrollDist, lastWall, failFlash;
  var timeLeft, done, endWait, finished, ready, hitStop;

  function bg() {
    game.draw.gradient(0, H, [[0, '#121834'], [0.56, '#263d62'], [1, '#111c32']]);
    for (var side = -1; side <= 1; side += 2) {
      var x = CX + side * W * 0.36;
      game.draw.rect(x - 27, 0, 54, H, '#1c2a47');
      game.draw.rect(x - 8, 0, 16, H, '#6b96ad');
      for (var lamp = 0; lamp < 8; lamp++) {
        var y = (lamp * 260 + scrollDist) % (H + 170) - 85;
        game.draw.rect(x - 39, y, 78, 68, '#162136');
        game.draw.rect(x - 22, y + 20, 44, 25, '#8ad0de');
        game.draw.rect(x - 31, y + 55, 62, 6, '#587993');
      }
    }
    for (var line = 0; line < 9; line++) {
      var ly = (line * 232 + scrollDist) % (H + 150) - 100;
      game.draw.line(W * 0.2, ly, W * 0.8, ly, '#526584', 3);
    }
    game.draw.line(CX, 0, CX, H, '#536884', 5);
  }

  function wallScreenY(wall) { return START_Y + (scrollDist - wall.spawnDist); }

  function nextWall() {
    for (var i = 0; i < walls.length; i++) {
      if (!walls[i].judged) return walls[i];
    }
    return null;
  }

  function drawWalls(highlightBad) {
    var next = nextWall();
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      var y = wallScreenY(w);
      if (y < -140 || y > H * 0.9) continue;
      var hue = HUES[w.colorIdx];
      var failed = highlightBad && w === lastWall;
      var active = w === next && CAPSULE_Y - y < TELE_DIST;
      var width = W * 0.62;
      game.draw.rect(CX - width / 2, y - 42, width, 84, '#172239');
      game.draw.rect(CX - width / 2 + 16, y - 32, width - 32, 64, failed ? C.bad : hue, w.judged && !failed ? 0.26 : 0.76);
      game.draw.line(CX - width / 2, y, CX + width / 2, y, active ? '#fff4d5' : hue, active ? 7 : 4);
      for (var stripe = -2; stripe <= 2; stripe++) {
        if (!stripe) continue;
        var x = CX + stripe * width / 5;
        game.draw.line(x - 32, y + 23, x + 32, y - 23, '#e8f9ff', 3);
      }
      game.draw.circle(CX, y, 47, '#18263d');
      txt(SYMBOLS[w.colorIdx], CX, y, 53, C.white);
    }
  }

  function drawCapsule() {
    var bob = Math.sin(game.time.elapsed * 8) * 4;
    var y = CAPSULE_Y + bob, hue = HUES[capHue];
    game.draw.circle(CX, y + 62, 47, hue, 0.27);
    game.draw.line(CX - 30, y + 37, CX - 30, y + 112, hue, 8);
    game.draw.line(CX + 30, y + 37, CX + 30, y + 112, hue, 8);
    game.draw.circle(CX, y - 34, 53, '#101a2a');
    game.draw.rect(CX - 53, y - 35, 106, 84, '#101a2a');
    game.draw.circle(CX, y - 31, 44, hue);
    game.draw.rect(CX - 44, y - 31, 88, 67, hue);
    game.draw.rect(CX - 32, y - 16, 64, 50, '#20304b');
    txt(SYMBOLS[capHue], CX, y + 9, 42, C.white);
    game.draw.rect(CX - 38, y + 39, 76, 10, '#e5f1f6');
  }

  function drawControls() {
    var next = nextWall();
    var taps = next ? (next.colorIdx - capHue + 3) % 3 : 0;
    game.draw.rect(W * 0.17, H * 0.775, W * 0.66, 163, '#18263d');
    txt(next ? SYMBOLS[next.colorIdx] + (taps ? ' に合わせる　あと' + taps + 'タップ' : ' 一致　そのまま') : '搬出口に到着', CX, H * 0.803, 37, C.white);
    for (var i = 0; i < 3; i++) {
      var x = CX + (i - 1) * 142;
      game.draw.circle(x, H * 0.846, 31, HUES[i]);
      txt(SYMBOLS[i], x, H * 0.846, 34, C.white);
      if (i < 2) txt('›', x + 71, H * 0.846, 42, C.white);
    }
  }

  function initGame() {
    passed = 0; walls = []; scrollDist = 0; capHue = 0; ok = false;
    var hue = 1 + Math.floor(game.random(0, 2));
    for (var i = 0; i < TOTAL; i++) {
      walls.push({ spawnDist: i * GAP_DIST - 470, colorIdx: hue, judged: false });
      hue = (hue + 1 + Math.floor(game.random(0, 2))) % HUES.length;
    }
    lastWall = null; failFlash = 0;
    timeLeft = TIME_LIMIT;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0;
  }

  function cycle() {
    if (state !== S.PLAYING || ready > 0 || finished) return;
    capHue = (capHue + 1) % 3;
    game.audio.tone([330, 440, 554][capHue], 0.09, { wave: 'triangle', volume: 0.13 });
    game.fx.burst(CX, CAPSULE_Y, { color: HUES[capHue], count: 8, speed: 180 });
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    cycle();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function updateWalls(dt) {
    scrollDist += SCROLL_SPEED * dt;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (w.judged) continue;
      var wy = wallScreenY(w);
      if (wy >= CAPSULE_Y - TELE_DIST && !w.warned) {
        w.warned = true;
        game.audio.tone(720, 0.10, { wave: 'sine', volume: 0.09 });
      }
      if (wy >= CAPSULE_Y - 8) {
        w.judged = true; lastWall = w;
        if (w.colorIdx === capHue) {
          passed++;
          hitStop = 0.06;
          game.feedback.good(CX, CAPSULE_Y, { text: 'GOOD', color: C.good });
          game.audio.play('se_good', 0.3);
          if (passed === TOTAL / 2) game.audio.play('se_milestone', 0.35);
          if (passed >= TOTAL) { ok = true; finished = true; hitStop = 0.18; finish(); return; }
        } else {
          failFlash = 0.4; hitStop = 0.35;
          game.feedback.bad(CX, CAPSULE_Y, { text: 'MISS' });
          game.audio.play('se_bad', 0.4);
          ok = false; finished = true; finish();
          return;
        }
      }
    }
  }

  var demo = { t: 0, gx: CX, gy: H * 0.9, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var phase = demo.t % 3.8;
    if (phase < dt || !walls.length || walls.length !== 2) {
      walls = [
        { spawnDist: -870, colorIdx: 2, judged: false },
        { spawnDist: -870 + GAP_DIST, colorIdx: 0, judged: false }
      ];
      scrollDist = 0; capHue = 0; demo.wait = 0;
    }
    scrollDist += SCROLL_SPEED * dt;
    demo.wait -= dt;
    var w = nextWall();
    demo.press = false;
    if (!w) return;
    if (capHue !== w.colorIdx && demo.wait <= 0) {
      capHue = (capHue + 1) % HUES.length;
      demo.wait = 0.32; demo.press = true;
    }
    if (wallScreenY(w) >= CAPSULE_Y - 8) w.judged = true;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (walls === undefined) initGame();
      stepDemo(dt);
      bg();
      drawWalls(false);
      drawCapsule();
      drawControls();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.06, 46, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.095, 20, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.94, 34, C.gold);
      else txt('INSERT COIN', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawWalls(false);
      drawCapsule();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.06, 40, ok ? C.good : C.bad);
      txt(passed + ' / ' + TOTAL, W / 2, H * 0.10, 26, C.gold);
      if (!ok) txt('あと' + (TOTAL - passed) + '枚!', W / 2, H * 0.14, 22, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(passed, { walls: passed, total: TOTAL });
        else game.end.failure({ walls: passed, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      updateWalls(dt);
      timeLeft -= dt;
      if (!finished && timeLeft <= 0) {
        timeLeft = 0; failFlash = 0.4; hitStop = 0.3;
        game.feedback.bad(CX, CAPSULE_Y, { text: 'TIME UP' });
        game.audio.play('se_bad', 0.4);
        ok = false; finished = true; finish();
      }
    }
    if (failFlash > 0) failFlash -= dt;

    bg();
    drawWalls(failFlash > 0);
    drawCapsule();
    if (!done) drawControls();

    txt(passed + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    var lowTime = timeLeft < 4 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, H * 0.90, W - 120, 16, C.wallGrey, 0.7);
    game.draw.rect(60, H * 0.90, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 16, lowTime ? C.bad : C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.80, 48, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['C5', 0.15], ['E5', 0.15], ['G5', 0.15], ['C6', 0.3]], { tempo: 150, wave: 'square', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
