// J-GC4-0053-squirt-corridor-steps.js
// 水鉄砲廊下の一歩 — 一歩踏むたびに次の床の水鉄砲が作動する。ばねが戻りきって灯りがついた時だけ次の一歩を踏み、濡れずに奥の扉まで進む
// 操作: 画面タップで一歩進む。次の床の横の目盛りが満ちて灯りがつくまでは踏まない(早く踏むと水を浴びてMISS、ばねは巻き直し)
// 終わり: 10歩で奥の扉に着けばCLEAR。MISS 3回・時間切れでGAME OVER
// @mechanic: cooldown_tap
// @theme: squirt_corridor_steps
// 世界観: からくり師の屋敷の試しの廊下。見習いが、踏むと作動する水鉄砲床をばねの戻りを見極めて一歩ずつ渡り、濡れずに奥の工房の扉へたどり着く
// 残るもの: 正誤(CLEAR/GAME OVER) + 進んだ歩数・PERFECT数
// スタイル: 70s MONO
// @art-direction: water

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 暗い石造りの廊下と、真鍮の蓄圧器と青い水
  var STYLE = {
    bg: ['#14202a', '#1e313c', '#2a4147'],
    main: ['#f2f2f2', '#9a9a9a', '#444444'],
    accent: ['#ffd23f', '#44e0ff'],
  };
  var WHITE = STYLE.main[0];
  var BAND_TOP = STYLE.accent[0];
  var BAND_MID = STYLE.accent[1];
  var BAND_BOT = '#e2a468';
  var BAD_C = '#ff4b4b';

  var GAME_TITLE = 'SQUIRT CORRIDOR';
  var TIME_LIMIT = 15;
  var NEEDED = 10;
  var MAX_MISS = 3;
  var TILE_H = 210;
  var PLAYER_Y = 1330;
  var PERFECT_WIN = 0.18;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var WALKER = [
    ['....hhh....', '...hhhhh...', '...hsssh...', '....sks....', '...rtttr...', '..rtttttr..', '..ssbb.ss..', '...bbbb....', '...b..b....', '..cc..cc...'],
    ['....hhh....', '...hhhhh...', '...hsssh...', '....sks....', '...rtttr...', '..rsttttr..', '...tbbb.s..', '...bbbb....', '....bb.....', '...cc.cc...']
  ];
  var COAT = { h: '#966447', s: '#ffcf9b', k: '#352936', r: '#bd6452', t: '#e6af59', b: '#486474', c: '#ead3ac' };
  var FOOT = ['.ww.', 'wwww', 'wwww', '.ww.', '.ww.'];

  var step, resetT, resetNeed, feint, misses, perfects, timeLeft, ready, hitStop, ended, endWait, won, score;
  var scroll, spurt, walkAnim, wet;

  function txt(s, x, y, size, color, align) {
    game.draw.text(s, x, y, { size: size, color: color, bold: true, align: align || 'center', font: 'monospace' });
  }

  function armNext() {
    // 次の床のばねが戻るまでの時間(進むほど不規則に)
    var hard = step / NEEDED;
    resetNeed = game.random(0.4, 0.7 + hard * 0.4);
    resetT = 0;
    feint = step >= 4 && Math.random() < 0.35 ? { at: resetNeed * 0.8, done: false } : null;
    spurt = 0.3;
  }

  function initGame() {
    step = 0;
    misses = 0;
    perfects = 0;
    timeLeft = TIME_LIMIT;
    ready = 0.8;
    hitStop = 0;
    ended = false;
    endWait = 0;
    won = false;
    score = 0;
    scroll = 0;
    walkAnim = 0;
    wet = 0;
    armNext();
  }

  function isReset() {
    return resetT >= resetNeed;
  }

  function endGame(ok, demo) {
    if (ended) return;
    ended = true;
    won = ok;
    endWait = 1.4;
    if (!demo) {
      game.audio.stopBgm();
      game.audio.play(ok ? 'se_success' : 'se_failure', 0.6);
    }
  }

  function tryStep(demo) {
    if (ended || hitStop > 0 || scroll > 0) return;
    if (!isReset()) {
      // 早すぎ: 水を浴びる
      misses++;
      wet = 0.6;
      hitStop = 0.35;
      spurt = 0.45;
      game.feedback.bad(W / 2, PLAYER_Y - 200, { text: 'MISS', volume: demo ? 0 : undefined });
      if (!demo) game.audio.tone(218, 0.19, { wave: 'triangle', volume: 0.13, slide: -140 });
      resetT = 0;
      if (feint) feint.done = false;
      return;
    }
    var late = resetT - resetNeed;
    var perfect = late <= PERFECT_WIN;
    if (perfect) perfects++;
    step++;
    score += perfect ? 150 : 100;
    scroll = 0.22;
    walkAnim = 0.22;
    game.feedback.good(W / 2, PLAYER_Y - 220, { text: perfect ? 'PERFECT' : 'GOOD', color: BAND_MID, count: perfect ? 14 : 6, volume: demo ? 0 : undefined });
    if (!demo) game.audio.tone(188, 0.09, { wave: 'triangle', volume: 0.13, slide: -49 });
    if (!demo && step === 5) {
      game.fx.popup(step + ' / ' + NEEDED, W / 2, 360, { color: BAND_TOP, size: 64 });
      game.audio.play('se_milestone', 0.5);
    }
    if (step >= NEEDED) {
      if (!demo) endGame(true, demo);
      return;
    }
    armNext();
  }

  function stepWorld(dt, demo) {
    if (scroll > 0) scroll = Math.max(0, scroll - dt);
    if (walkAnim > 0) walkAnim -= dt;
    if (spurt > 0) spurt -= dt;
    if (wet > 0) wet -= dt;
    if (scroll > 0) return;
    var was = isReset();
    resetT += dt;
    // フェイント: 満ちかけて一度ガクッと戻る
    if (feint && !feint.done && resetT >= feint.at) {
      feint.done = true;
      resetT = feint.at * 0.45;
      spurt = 0.21;
      if (!demo) game.audio.tone('E3', 0.1, { wave: 'triangle', volume: 0.10 });
    }
    if (!was && isReset()) {
      if (!demo) game.audio.tone('A5', 0.18, { wave: 'sine', volume: 0.13 });
    }
  }

  // ── 描画 ──
  function drawBackground() {
    game.draw.gradient(0, H, [[0, STYLE.bg[2]], [0.5, STYLE.bg[0]], [1, STYLE.bg[1]]]);
    for (var row = 0; row < 14; row++) {
      var y = 226 + row * 95;
      for (var side = 0; side < 2; side++) {
        var x = side ? W - 190 : 0;
        var fill = row % 2 ? '#314953' : '#29434c';
        game.draw.rect(x, y, 190, 89, fill);
        game.draw.line(x + 18, y + 4, x + 164, y + 4, '#48636a', 3);
        if (row % 3 === 0) {
          var lampX = x + 97;
          game.draw.circle(lampX, y + 45, 43, '#e6af64', 0.18);
          game.draw.rect(lampX - 13, y + 20, 26, 49, '#dca964');
          game.draw.rect(lampX - 5, y + 24, 10, 36, '#ffdf9e');
        }
      }
    }
    game.draw.line(173, 233, 173, 1470, '#ad8463', 9);
    game.draw.line(W - 173, 233, W - 173, 1470, '#ad8463', 9);
  }

  function tileY(k) {
    return PLAYER_Y - k * TILE_H - scroll / 0.22 * TILE_H;
  }

  function canStep() {
    return isReset() && scroll <= 0 && hitStop <= 0 && ready <= 0 && !ended;
  }

  function drawCorridor() {
    var t = game.time.elapsed;
    for (var k = -2; k <= 5; k++) {
      var y = tileY(k);
      var idx = step + k;
      if (y < 275 || y > 1520 || idx < 0 || idx > NEEDED) continue;
      var target = k === 1;
      game.draw.rect(191, y - 161, W - 382, 163, target ? '#355a5b' : '#293f4d');
      game.draw.rect(197, y - 161, W - 394, 5, '#516b70');
      for (var joint = 1; joint <= 6; joint++) {
        var sx = 200 + joint * 100 + idx % 2 * 21;
        game.draw.line(sx, y - 156, sx, y - 12, '#21363f', 4);
      }
      game.draw.rect(191, y - 14, W - 382, 13, target ? '#ad8863' : '#4f626b');
      if (idx === NEEDED) {
        game.draw.rect(W / 2 - 132, y - 170, 264, 156, '#553b37');
        game.draw.rect(W / 2 - 103, y - 155, 206, 138, '#8d674a');
        game.draw.rect(W / 2 - 5, y - 155, 10, 138, '#503731');
        game.draw.circle(W / 2 - 23, y - 79, 8, BAND_TOP);
        game.draw.circle(W / 2 + 23, y - 79, 8, BAND_TOP);
        continue;
      }
      if (k < 1) continue;
      game.draw.rect(199, y - 118, 67, 55, '#865f44');
      game.draw.rect(209, y - 110, 70, 30, '#d3a368');
      game.draw.rect(261, y - 114, 22, 38, '#9f795c');
      game.draw.circle(269, y - 95, 8, '#25313a');
    }
    if (step >= NEEDED) return;
    var ny = tileY(1);
    var fill = Math.min(1, resetT / resetNeed);
    var lit = canStep();
    game.draw.rect(W - 265, ny - 151, 57, 127, '#172a34');
    game.draw.rect(W - 253, ny - 139, 33, 103, '#384b50');
    game.draw.rect(W - 253, ny - 36 - fill * 103, 33, fill * 103, lit ? BAND_TOP : BAND_MID);
    game.draw.circle(W - 237, ny - 164, 18, lit ? '#ffde85' : '#71716b');
    if (lit) game.draw.circle(W - 237, ny - 164, 35, '#ffde85', 0.22);
    if (spurt > 0 || hitStop > 0) {
      var sprayY = hitStop > 0 ? PLAYER_Y - 97 : ny - 95;
      for (var drop = 0; drop < 16; drop++) {
        var flight = ((drop * 41 + t * 1180) % 518) / 518;
        var dx = 276 + flight * 518;
        var dy = sprayY - 24 * Math.sin(flight * Math.PI) + Math.sin(drop * 9) * (8 + flight * 41);
        game.draw.line(dx - 13, dy, dx, dy - 2, drop % 3 ? BAND_MID : WHITE, 6, 0.81 - flight * 0.35);
      }
    }
  }

  function drawWalker() {
    var t = game.time.elapsed;
    var frame = walkAnim > 0 ? 1 : Math.floor(t * 2) % 2;
    var y = PLAYER_Y - 70 + Math.sin(t * 3) * 4;
    game.draw.sprite(WALKER[frame], COAT, W / 2 + Math.sin(t * 1.2) * 5, y, 17, { anchor: 'center' });
    if (wet > 0) {
      for (var i = 0; i < 8; i++) game.draw.rect(W / 2 - 80 + i * 22, y - 60 + ((t * 400 + i * 30) % 120), 6, 12, BAND_MID, 0.9);
    }
    if (hitStop > 0) {
      var g = (0.35 - hitStop) * 140;
      game.draw.rect(W / 2 - 80 - g / 2, y - 90 - g / 2, 160 + g, 180 + g, WHITE, 0.35);
    }
  }

  function drawBands() {
    // カラーセロハン帯(上・中・下)
    game.draw.rect(0, 0, W, 240, BAND_TOP, 0.16);
    game.draw.rect(0, 240, W, 1200, BAND_MID, 0.06);
    game.draw.rect(0, 1440, W, H - 1440, BAND_BOT, 0.16);
  }

  function drawPad() {
    var t = game.time.elapsed;
    var y = H * 0.84;
    var lit = canStep() && step < NEEDED;
    game.draw.circle(W / 2, y, 140, lit ? WHITE : STYLE.main[2], lit ? 0.25 + 0.1 * Math.sin(t * 8) : 0.25);
    game.draw.sprite(FOOT, { w: lit ? BAND_TOP : WHITE }, W / 2, y, 23, { anchor: 'center' });
    if (!ended) {
      var prompt = hitStop > 0 ? '水に当たった' : scroll > 0 ? '移動中' : lit ? '灯りが点いた　タップ' : '灯りが点くまで待つ';
      txt(prompt, W / 2, H * 0.754, 44, lit ? BAND_TOP : WHITE);
    }
    for (var m = 0; m < MAX_MISS; m++) game.draw.circle(W / 2 - 80 + m * 80, y + 200, 18, m < MAX_MISS - misses ? WHITE : STYLE.main[2]);
  }

  function drawScene() {
    drawBackground();
    drawCorridor();
    drawWalker();
    drawPad();
    drawBands();
  }

  function drawHud() {
    txt(step + ' / ' + NEEDED, 70, 110, 54, BAND_TOP, 'left');
    txt('SCORE ' + score, W - 70, 110, 38, WHITE, 'right');
    var low = timeLeft < 4 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(70, 165, W - 140, 14, STYLE.main[2]);
    game.draw.rect(70, 165, (W - 140) * Math.max(0, timeLeft / TIME_LIMIT), 14, low ? BAD_C : WHITE);
  }

  // ── ATTRACT ゴースト実演: 灯りを待って踏む/待たずに踏んで濡れる ──
  var demo = { t: 0, press: false, loop: 0, wait: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 5;
    if (cyc < dt || demo.t <= dt) { initGame(); ready = 0; demo.loop++; }
    demo.wait -= dt;
    demo.press = demo.wait > 0.1;
    var hasty = demo.loop % 2 === 0 && step === 2 && misses === 0;
    if (demo.wait <= 0 && hitStop <= 0 && scroll <= 0) {
      if (hasty && resetT > resetNeed * 0.4) { tryStep(true); demo.wait = 0.25; }
      else if (isReset() && resetT - resetNeed > 0.08) { tryStep(true); demo.wait = 0.25; }
    }
    if (hitStop > 0) hitStop -= dt;
    else stepWorld(dt, true);
    if (step >= NEEDED) { step = 0; armNext(); }
  }

  game.onTap(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame();
      return;
    }
    if (state === S.RESULT) {
      state = S.ATTRACT;
      initGame();
      demo.t = 0;
      return;
    }
    if (ready > 0 || ended) return;
    game.audio.play('se_tap', 0.2);
    if (hitStop > 0 || scroll > 0) {
      game.fx.burst(x, y, { color: WHITE, count: 3, speed: 80 });
      return;
    }
    tryStep(false);
  });

  game.onUpdate(function (dt) {
    if (step === undefined) initGame();

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(W / 2 + 40, H * 0.85, { press: demo.press, scale: 14 });
      txt(GAME_TITLE, W / 2, H * 0.07, 60, BAND_TOP);
      txt('HI-SCORE ' + (game.best || 0), W / 2, H * 0.105, 32, WHITE);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 42, BAND_TOP);
      else txt('INSERT COIN', W / 2, H * 0.975, 32, WHITE);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      game.draw.rect(0, 250, W, 400, '#000000', 0.8);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 360, 88, won ? BAND_MID : BAD_C);
      txt('SCORE ' + score, W / 2, 440, 46, WHITE);
      txt(step + ' / ' + NEEDED + '   PERFECT ' + perfects, W / 2, 510, 36, BAND_TOP);
      if (won && score >= (game.best || 0)) txt('NEW RECORD', W / 2, 580, 42, BAND_TOP);
      else txt('BEST ' + (game.best || 0), W / 2, 580, 34, STYLE.main[1]);
      if (!won) txt('あと' + (NEEDED - step) + '歩!', W / 2, 630, 36, BAND_BOT);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 34, WHITE);
      return;
    }

    // PLAYING
    if (ended) {
      scroll = Math.max(0, scroll - dt);
      walkAnim = Math.max(0, walkAnim - dt);
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { steps: step, perfects: perfects, misses: misses };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap', 0.3);
    } else if (hitStop > 0) {
      hitStop -= dt;
      spurt = Math.max(0, spurt - dt);
      wet = Math.max(0, wet - dt);
      if (hitStop <= 0 && misses >= MAX_MISS) endGame(false, false);
    } else {
      timeLeft -= dt;
      stepWorld(dt, false);
      if (timeLeft <= 0) {
        timeLeft = 0;
        game.feedback.bad(W / 2, H * 0.4, { text: 'TIME UP' });
        endGame(false, false);
      }
    }

    drawScene();
    drawHud();
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4, 96, BAND_TOP);
  });

  game.onStart(function () {
    game.audio.melody(
      [['E4', 0.25], ['E4', 0.25], ['G4', 0.5], ['E4', 0.25], ['D4', 0.25], ['C4', 0.5], ['D4', 0.5], ['E4', 1]],
      { tempo: 112, wave: 'square', volume: 0.04, loop: true, bass: true }
    );
    state = S.ATTRACT;
    initGame();
  });
})(game);
