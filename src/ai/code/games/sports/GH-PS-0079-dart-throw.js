// GH-PS-0079-dart-throw.js
// ダートスロー — 的の中心を狙う。3投の合計
// 操作: 押している間だけ力をためる。力のゲージが的の帯(中心ゾーン)に来た時に離す
// 終わり: 3投の合計点が残る
// @mechanic: hold_charge
// @theme: dart_board
// 世界観: 揺れる力のゲージ。帯の中で離せば中心に刺さる。ずれるほど点は落ちる
// 残るもの: 3投の合計(SCORE) + BEST
// スタイル: 2000s BILLBOARD 3D
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;   // 1080
  var H = game.canvas.height;  // 1920

  // 2000s BILLBOARD 3D: 多色 + 影。奥行きはspriteのpxスケール、接地影で位置を示す
  var C = {
    bg1: '#2a3a5a', bg2: '#1a2440', board: '#e0d8c0', ring1: '#ff5a6a', ring2: '#ffd400', ring3: '#4dcf8a', bull: '#241a10',
    good: '#4dcf8a', bad: '#ff5a6a', gold: '#ffd400', white: '#f0f0f4', ink: '#0a0a12',
  };

  var GAME_TITLE = 'DART THROW';
  var THROWS = 3, CLEAR_SCORE = 50, FLIGHT_TIME = 0.24;
  var TARGETS = [0.72, 0.82, 0.77];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var finalScore = 0, throwIdx = 0;

  var charging, power, results, done, endWait;
  var ready, hitStop, pressId, chargeT, inBull, dart, flightT;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var BX = W / 2, BY = H * 0.34;
  function boardBg() {
    game.draw.gradient(0, H, [[0, '#202839'], [0.34, '#63434a'], [1, '#1e2433']]);
    for (var slat = 0; slat < 16; slat++) {
      var x = slat * W / 16;
      game.draw.rect(x, H * 0.17, W / 16 - 4, H * 0.58, slat % 2 ? '#603d43' : '#6e4845');
      for (var knot = 0; knot < 4; knot++) {
        var y = H * 0.2 + (slat * 137 + knot * 217) % (H * 0.48);
        game.draw.line(x + 14, y, x + 12, y + 74, '#935f51', 3);
      }
    }
    var glow = Math.sin(game.time.elapsed * 1.5) * 0.04 + 0.12;
    game.draw.circle(BX, BY - 40, 325, '#ffb971', glow);
    game.draw.circle(BX + 12, BY + 26, 252, '#1c1825');
    game.draw.circle(BX, BY, 247, '#b67b59');
    game.draw.circle(BX, BY, 233, '#2c2430');
    game.draw.circle(BX, BY, 196, '#c15a57');
    game.draw.circle(BX, BY, 177, '#ead8ad');
    game.draw.circle(BX, BY, 146, '#bd6858');
    game.draw.circle(BX, BY, 112, '#f2dbb5');
    game.draw.circle(BX, BY, 76, '#568b72');
    game.draw.circle(BX, BY, 33, '#e2b07d');
    game.draw.circle(BX, BY, 22, '#a73342');
    for (var tick = 0; tick < 12; tick++) {
      var a = tick * Math.PI / 6;
      game.draw.line(BX + Math.cos(a) * 200, BY + Math.sin(a) * 200,
        BX + Math.cos(a) * 222, BY + Math.sin(a) * 222, '#f6dfba', 5);
    }
  }

  function drawDart(x, y, scale) {
    var tailX = x + 67 * scale, tailY = y + 46 * scale;
    game.draw.line(x, y, tailX, tailY, '#1d2533', 8 * scale);
    game.draw.line(x + 8 * scale, y + 5 * scale, tailX, tailY, '#e9d6b7', 4 * scale);
    game.draw.line(tailX - 15 * scale, tailY - 19 * scale, tailX + 7 * scale, tailY, '#b4365c', 11 * scale);
    game.draw.line(tailX - 14 * scale, tailY + 9 * scale, tailX + 7 * scale, tailY, '#f29697', 8 * scale);
  }

  function drawDarts() {
    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      drawDart(BX + r.dx, BY + r.dy, 1);
    }
    if (dart) {
      var f = Math.min(1, flightT / FLIGHT_TIME);
      var x = BX + dart.dx * f;
      var y = H * 0.64 + (BY + dart.dy - H * 0.64) * f - Math.sin(f * Math.PI) * 84;
      drawDart(x, y, 2.2 - f * 1.2);
    } else if (!done && state !== S.RESULT) {
      drawDart(BX - 25, H * 0.62, 2);
    }
  }

  function targetPower() { return TARGETS[Math.min(throwIdx, THROWS - 1)]; }

  function drawGauge(active) {
    var x = 75, y = H * 0.73, width = W - 150;
    var target = targetPower();
    game.draw.rect(x, y, width, 38, '#202334');
    game.draw.rect(x + width * (target - 0.14), y, width * 0.28, 38, '#55967d');
    game.draw.rect(x + width * (target - 0.06), y, width * 0.12, 38, '#f3c262');
    game.draw.line(x + width * power, y - 10, x + width * power, y + 48, C.white, 9);
    if (!done) {
      txt(active && Math.abs(power - target) < 0.06 ? 'いま離す！' : '長押しして金の帯で離す', BX, y + 92, 44, C.white);
    }
  }

  var PLAY_LIMIT = 22, playTimeLeft;

  function initGame() {
    playTimeLeft = PLAY_LIMIT;
    throwIdx = 0; finalScore = 0; results = []; charging = false; power = 0; done = false; endWait = 0;
    ready = 0.8; hitStop = 0; pressId = null; chargeT = 0; inBull = false; dart = null; flightT = 0;
  }

  function releaseThrow() {
    charging = false;
    var target = targetPower();
    var diff = Math.abs(power - target);
    var pts = diff < 0.06 ? 50 : diff < 0.14 ? 30 : diff < 0.26 ? 10 : 0;
    var ang = Math.random() * Math.PI * 2;
    var rad = diff < 0.06 ? 10 : diff < 0.14 ? 60 : diff < 0.26 ? 130 : 205;
    dart = { dx: Math.cos(ang) * rad, dy: Math.sin(ang) * rad, pts: pts };
    flightT = 0;
    game.audio.tone('D4', 0.12, { wave: 'triangle', volume: 0.13, slide: 490 });
  }

  function landDart() {
    var pts = dart.pts, x = BX + dart.dx, y = BY + dart.dy;
    results.push(dart);
    dart = null;
    game.audio.play('se_tap', 0.25);
    finalScore += pts;
    hitStop = 0.1;
    if (pts >= 30) { game.feedback.good(x, y, { text: '+' + pts, color: C.gold }); game.fx.burst(x, y, { color: C.gold, count: 14, speed: 340 }); game.audio.play('se_success', 0.4); }
    else { game.feedback.bad(x, y, { text: '+' + pts }); game.audio.play('se_bad', 0.3); }
    throwIdx++;
    if (throwIdx >= THROWS) finish();
    else game.fx.popup(throwIdx + ' / ' + THROWS, W / 2, H * 0.16, { color: C.gold, size: 42 });
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(finalScore >= CLEAR_SCORE ? 'se_success' : 'se_failure');
    endWait = 1.4;
  }

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || done || ready > 0 || hitStop > 0 || charging || dart) return;
    charging = true; power = 0; chargeT = 0; pressId = id; inBull = false;
    game.audio.play('se_tap', 0.1);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || done || !charging || id !== pressId) return;
    releaseThrow();
  });

  // ── ATTRACT ゴースト実演: 帯の中で離す ──
  var demo = { t: 0, press: false };
  function powerAt(t) { return (1 - Math.cos(t * 3.2)) / 2; }

  function stepDemo(dt) {
    demo.t += dt;
    var cycle = demo.t % 2.6;
    var releaseAt = 0.65;
    power = powerAt(Math.min(cycle, releaseAt));
    demo.press = cycle < releaseAt;
    flightT = cycle - releaseAt;
    dart = flightT >= 0 && flightT < FLIGHT_TIME ? { dx: 10, dy: 0, pts: 50 } : null;
    results = flightT >= FLIGHT_TIME ? [{ dx: 10, dy: 0, pts: 50 }] : [];
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (results === undefined) initGame();
      boardBg();
      stepDemo(dt);
      drawDarts();
      drawGauge(demo.press);
      game.draw.hand(BX + 300, H * 0.83, { press: demo.press, scale: 13 });
      txt(GAME_TITLE, W / 2, H * 0.08, 54, C.white);
      txt('BEST ' + game.best, W / 2, H * 0.13, 28, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.90, 46, C.gold);
        txt('TAP TO START', W / 2, H * 0.95, 36, C.white);
      } else {
        txt('INSERT COIN', W / 2, H * 0.95, 32, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      boardBg();
      drawDarts();
      txt(finalScore >= CLEAR_SCORE ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 54, finalScore >= CLEAR_SCORE ? C.white : C.bad);
      txt('SCORE ' + finalScore, W / 2, H * 0.62, 50, C.gold);
      var best = Math.max(game.best, finalScore);
      txt('BEST ' + best, W / 2, H * 0.68, 34, C.gold);
      if (finalScore > game.best && game.best > 0 && Math.floor(game.time.elapsed * 3) % 2 === 0) txt('NEW RECORD', W / 2, H * 0.74, 36, C.gold);
      else if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.90, 34, C.white);
      return;
    }

    // ── PLAYING ──
    if (!done) {
      playTimeLeft = Math.max(0, playTimeLeft - dt);
      if (playTimeLeft === 0 && !dart) {
        charging = false;
        finish();
      }
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) { state = S.RESULT; game.end.record(finalScore, { label: 'SCORE ' + finalScore }); }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (dart) {
      flightT += dt;
      if (flightT >= FLIGHT_TIME) landDart();
    } else if (charging) {
      chargeT += dt;
      power = powerAt(chargeT);
      var bull = Math.abs(power - targetPower()) < 0.06;
      if (bull && !inBull) game.audio.tone('G5', 0.09, { wave: 'triangle', volume: 0.16 });
      inBull = bull;
    }

    boardBg();
    drawDarts();

    drawGauge(charging);
    txt(throwIdx + ' / ' + THROWS + '     ' + finalScore + ' PT', BX, H * 0.10, 43, C.white);

    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.55, 60, C.gold);
    if (!done && playTimeLeft <= 5) txt(String(Math.ceil(playTimeLeft)), W - 94, H * 0.17, 43, C.white);
  });

  game.onStart(function() {
    game.audio.bgm('bgm_tense', 0.08);
    state = S.ATTRACT;
    initGame();
  });
})(game);
