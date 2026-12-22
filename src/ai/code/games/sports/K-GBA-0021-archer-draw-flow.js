// K-GBA-0021-archer-draw-flow.js
// 流鏑の弓引き — 音の高まりに合わせて弓を押し続けて溜め、緑の間合いで指を離して射る
// 操作: 弓を長押しして溜め、メーターが緑の間合いに入ったところで指を離す(早すぎ/溜めすぎは失敗)
// 終わり: 規定回数(4回)全て緑の間合いで離せれば成功。早離し/溜めすぎ(弦切れ)で失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: archery_range_flow
// 世界観: 弓の稽古場。高まっていく音色に合わせて弓を引き絞り、音がちょうど満ちた一瞬で矢を放つ射手
// 残るもの: 正誤(CLEAR/GAME OVER) + 的に当てた回数
// スタイル: TOON SHADE
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: 太い輪郭を先に描き、内側は明暗2色だけで塗る
  var C = {
    sky1: '#bfe3ff', sky2: '#8fc4e8', ground: '#7abf6a', groundDark: '#5a9a4a',
    outline: '#1a2a1a', bow: '#7a4a28', string: '#f0ead0',
    meterBg: '#2a2a2a', meterGood: '#3ecf5a', meterWarn: '#ff4d4d', meterFill: '#ffd23d',
    good: '#3ecf5a', bad: '#ff4d4d', gold: '#ffd23d', white: '#ffffff', ink: '#12180f',
  };

  var GAME_TITLE = 'DRAW FLOW';
  var TOTAL = 4;
  var CX = W * 0.5, ARCHER_Y = H * 0.5;
  var CHARGE_MAX = 2.0;
  var BAND_LO = 0.55, BAND_HI = 0.78;
  var WARN_AT = 0.88;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var ARCHER = [
    '...hhhh...', '..hhhhhh..', '..hsss....', '...ssss...',
    '..wwwwww..', '.wwwwwwww.', '.wwwwwww..', '..wwww....',
    '..bbbb....', '.bbbbbb...', '.bbbbbbb..', '.bb..bbb..', '.kk...kk..'
  ];
  var ROBE = { h: '#282f3b', s: '#d79d75', w: '#eee6d1', b: '#425b71', k: '#273544' };
  var TARGET_X = W * 0.81, TARGET_Y = H * 0.45;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  function bg() {
    game.draw.gradient(0, H, [[0, '#b2d4da'], [0.48, '#d9e7c9'], [1, '#426b58']]);
    game.draw.circle(W * 0.76, H * 0.22, 92, '#fff2c7', 0.84);
    for (var tree = 0; tree < 14; tree++) {
      var x = tree * 82 - 24;
      var y = H * 0.4 + Math.sin(tree * 2) * 54;
      game.draw.rect(x - 12, y, 24, H * 0.22, '#5c7360');
      for (var branch = 0; branch < 4; branch++) {
        var spread = 28 + branch * 18;
        game.draw.line(x - spread, y + branch * 47 + 26, x, y + branch * 39, '#62846b', 37);
        game.draw.line(x, y + branch * 39, x + spread, y + branch * 47 + 26, '#759573', 37);
      }
    }
    game.draw.gradient(H * 0.55, H, [[0, '#a5aa75'], [1, '#577b63']]);
    for (var row = 0; row < 7; row++) {
      game.draw.line(0, H * 0.59 + row * 68, W, H * 0.58 + row * 70, '#bfc091', 4);
    }
    game.draw.line(TARGET_X - 58, TARGET_Y + 22, TARGET_X - 85, H * 0.57, '#695644', 18);
    game.draw.line(TARGET_X + 58, TARGET_Y + 22, TARGET_X + 85, H * 0.57, '#695644', 18);
    game.draw.circle(TARGET_X, TARGET_Y, 104, '#64473a');
    game.draw.circle(TARGET_X, TARGET_Y, 94, '#e9d7b5');
    game.draw.circle(TARGET_X, TARGET_Y, 67, '#8c5d4e');
    game.draw.circle(TARGET_X, TARGET_Y, 50, '#e9d7b5');
    game.draw.circle(TARGET_X, TARGET_Y, 25, '#a0443c');
  }

  var passed, meter, holding, tonePhase, resolveKind;
  var done, endWait, finished;
  var ready, hitStop, flashState, pressId, inBand, arrowT, arrowY;

  function newRound() { meter = 0; holding = false; tonePhase = -1; resolveKind = ''; }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    passed = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; flashState = 0; pressId = null; inBand = false; arrowT = 0; arrowY = TARGET_Y;
    newRound();
  }

  function beginHold(id) {
    if (state !== S.PLAYING || finished || done || ready > 0 || hitStop > 0 || holding) return;
    holding = true; pressId = id; inBand = false;
    game.audio.play('se_tap', 0.1);
  }

  function endHold() {
    if (state !== S.PLAYING || finished || done || ready > 0 || hitStop > 0 || !holding) return;
    holding = false;
    var frac = meter / CHARGE_MAX;
    arrowT = 0.32;
    arrowY = frac < BAND_LO ? TARGET_Y + 148 : frac > BAND_HI ? TARGET_Y - 148 : TARGET_Y;
    game.audio.tone(300, 0.14, { wave: 'triangle', volume: 0.12, slide: 510 });
    if (frac >= BAND_LO && frac <= BAND_HI) {
      passed++; hitStop = 0.32; flashState = 1; resolveKind = 'good';
      if (passed === Math.ceil(TOTAL / 2)) game.fx.popup(passed + ' / ' + TOTAL, CX, ARCHER_Y - 220, { color: C.gold, size: 40 });
      if (passed >= TOTAL) { ok = true; finished = true; finish(); return; }
      newRound();
    } else {
      resolveKind = frac < BAND_LO ? 'early' : 'late';
      flashState = -1; hitStop = 0.35;
      game.feedback.bad(CX, ARCHER_Y, { text: frac < BAND_LO ? '早い!' : '溜めすぎ!' });
      game.audio.play('se_bad', 0.4);
      ok = false; finished = true; finish();
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    game.audio.play('se_tap', 0.03);
  });
  game.onPress(function(x, y, id) { beginHold(id); });
  game.onRelease(function(x, y, id) { if (id === pressId) endHold(); });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  var NOTES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'];
  function stepGame(dt) {
    if (finished) return;
    if (holding) {
      meter += dt;
      var frac = Math.min(1, meter / CHARGE_MAX);
      var step = Math.floor(frac * NOTES.length);
      if (step !== tonePhase && step < NOTES.length) {
        tonePhase = step;
        game.audio.tone(NOTES[step], 0.12, { wave: 'triangle', volume: 0.08 + frac * 0.05 });
      }
      var aligned = frac >= BAND_LO && frac <= BAND_HI;
      if (aligned && !inBand) game.audio.play('se_milestone', 0.2);
      inBand = aligned;
      if (meter >= CHARGE_MAX) {
        holding = false;
        resolveKind = 'snap';
        flashState = -1; hitStop = 0.4;
        game.feedback.bad(CX, ARCHER_Y, { text: '弦切れ!' });
        game.audio.play('se_break', 0.4);
        ok = false; finished = true; finish();
      }
    }
  }

  function drawScene() {
    var frac = Math.min(1, meter / CHARGE_MAX);
    var bowX = W * 0.42, bowY = TARGET_Y;
    game.draw.sprite(ARCHER, ROBE, W * 0.26, ARCHER_Y + 40, 23, { anchor: 'center' });
    var handX = bowX - (holding ? frac * 128 : 0);
    game.draw.line(W * 0.29, bowY + 59, bowX, bowY + 5, '#eee6d1', 24);
    game.draw.line(W * 0.24, bowY + 46, handX, bowY, '#eee6d1', 22);
    for (var i = -4; i < 4; i++) {
      var x1 = bowX + 27 - i * i * 2, x2 = bowX + 27 - (i + 1) * (i + 1) * 2;
      game.draw.line(x1, bowY + i * 31, x2, bowY + (i + 1) * 31, C.bow, 13);
    }
    if (resolveKind !== 'snap') {
      game.draw.line(bowX - 5, bowY - 124, handX, bowY, C.string, 4);
      game.draw.line(bowX - 5, bowY + 124, handX, bowY, C.string, 4);
    }
    if (arrowT > 0) {
      var f = 1 - arrowT / 0.32;
      var tipX = bowX + (TARGET_X - bowX) * f;
      var tipY = bowY + (arrowY - bowY) * f - Math.sin(f * Math.PI) * 35;
      game.draw.line(tipX - 105, tipY, tipX, tipY, '#fff1ca', 6);
    } else if (holding) {
      game.draw.line(handX, bowY, bowX + 75, bowY, '#f1d9a2', 5);
    }
    if (flashState > 0.05) game.draw.circle(TARGET_X, TARGET_Y, 110, C.good, 0.25 * flashState);

    var barX = W * 0.13, barW = W * 0.74, barY = H * 0.73, barH = 40;
    game.draw.rect(barX, barY, barW, barH, C.meterBg);
    game.draw.rect(barX + barW * BAND_LO, barY, barW * (BAND_HI - BAND_LO), barH, C.meterGood);
    game.draw.rect(barX + barW * WARN_AT, barY, barW * (1 - WARN_AT), barH, C.meterWarn, 0.75);
    game.draw.line(barX + frac * barW, barY - 10, barX + frac * barW, barY + barH + 10, C.white, 9);
    if (!done) txt(holding && frac >= BAND_LO && frac <= BAND_HI ? 'いま離す！' : '長押しして緑の帯で離す', CX, barY + 95, 43, C.white);
  }

  var demo = { t: 0, gx: CX, gy: H * 0.86, press: false, dHoldT: 0, dPhase: 'idle' };
  function stepDemo(dt) {
    demo.t += dt;
    arrowT = Math.max(0, arrowT - dt);
    var cyc = demo.t % 2.4;
    if (cyc < dt || demo.t <= dt) { demo.dHoldT = 0; demo.dPhase = 'idle'; meter = 0; holding = false; flashState = 0; }
    if (demo.dPhase === 'idle') {
      demo.gx = CX; demo.gy = H * 0.86; demo.press = false;
      if (cyc > 0.2) { demo.dPhase = 'hold'; holding = true; demo.gx = CX; demo.gy = ARCHER_Y; demo.press = true; }
    } else if (demo.dPhase === 'hold') {
      meter += dt;
      var frac = Math.min(1, meter / CHARGE_MAX);
      if (frac >= (BAND_LO + BAND_HI) / 2) {
        demo.dPhase = 'release'; holding = false; demo.press = false; arrowT = 0.32; arrowY = TARGET_Y; flashState = 1;
      }
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (meter === undefined) initGame();
      bg();
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.1, 42, C.outline);
      txt('BEST ' + (game.best > 0 ? game.best + '/' + TOTAL : '-'), W / 2, H * 0.14, 24, C.outline);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 40, C.outline);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 28, C.outline);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.1, 48, ok ? C.good : C.bad);
      txt(passed + ' / ' + TOTAL, W / 2, H * 0.16, 32, C.outline);
      if (!ok) txt('あと' + (TOTAL - passed) + '回!', W / 2, H * 0.21, 26, C.outline);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.outline);
      return;
    }

    if (!done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { holding = false; ok = false; finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(passed, { passed: passed, total: TOTAL });
        else game.end.failure({ passed: passed, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else {
      stepGame(dt);
    }
    if (arrowT > 0 && arrowT <= dt && arrowY === TARGET_Y) {
      game.feedback.good(TARGET_X, TARGET_Y, { text: 'HIT', color: C.good });
      game.fx.burst(TARGET_X, TARGET_Y, { color: C.gold, count: 18, speed: 320 });
      game.audio.play('se_good', 0.4);
    }
    arrowT = Math.max(0, arrowT - dt);
    if (flashState !== 0) flashState *= 0.9;

    bg();
    drawScene();

    txt(passed + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.outline);
    game.draw.rect(60, 150, W - 120, 14, C.ink, 0.4);
    game.draw.rect(60, 150, (W - 120) * (passed / TOTAL), 14, C.gold);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.32, 58, C.outline);
  });

  game.onStart(function() {
    game.audio.bgm('bgm_cute', 0.05);
    state = S.ATTRACT;
    initGame();
  });
})(game);
