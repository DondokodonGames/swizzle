// K-DS-0055-paired-step-dance.js
// 息合わせ二人舞 — 決まったステップを、相方と息を合わせて左右同時に踏む
// 操作: 相方が踏む足(左/右)が光って示されたら、合図の瞬間に同じ側のゾーンをタップして揃える
// 終わり: 規定回数(9回)を相方と揃えて踏めば成功。3回ズレれば失敗
// @mechanic: coop_2zone
// @theme: paired_step_dance
// 世界観: 祭りの奉納舞。二人一組の舞い手が、太鼓の合図に合わせて相方と同じ側の足をぴったり同時に踏み出す
// 残るもの: 正誤(息合い成功/息切れ)+ 揃った回数と最大連続数
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: 提灯の舞台と色違いの舞い手
  var C = {
    bg: '#fdeef0', bg2: '#f6dde6', floor: '#e8c8d8', floorLine: '#d8a8c0',
    partnerA: '#ff9ac2', partnerB: '#8ab8ff', good: '#5ad98a', bad: '#ff6a7a',
    gold: '#ffb648', white: '#fffaf8', ink: '#3a1828',
  };

  var GAME_TITLE = 'STEP PAIR';
  var TOTAL = 9;
  var MAX_MISS = 3;
  var CX = W * 0.5, ROW_Y = H * 0.46;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var synced, miss, done, endWait, finished;
  var ready, hitStop;
  var beatT, beatDur, beatPhase, side;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var DANCER = [
    '....hhhh....', '...hhhhhh...', '...ssssss...', '...sisiss...',
    '....ssss....', '..jjwwjj....', '.jjjjwjjjj..', 's.jjjwjjjj.s',
    '..jjjjjjjj..', '...wwwwww...', '..jjjjjjjj..', '..jjjjjjjj..',
    '...nn..nn...', '..ww....ww..'
  ];
  var PAL_A = { h: '#592e4b', s: '#f4bd92', i: '#42283f', j: '#bb4668', w: '#ffdf9c', n: '#3b2848' };
  var PAL_B = { h: '#3a324a', s: '#dca17d', i: '#42283f', j: '#3a719c', w: '#ffe8c2', n: '#313451' };
  var OPEN = 0.34, CLOSE = 0.66;
  var stepFlash = 0, lastSide = 0;

  function bg() {
    game.draw.gradient(0, H, [[0, '#f4cfb5'], [0.51, '#e09c93'], [1, '#754f6d']]);
    for (var x = 136; x < W; x += 204) {
      game.draw.line(x, 254, x, 392, '#81515d', 6);
      game.draw.circle(x, 414, 72, '#ffe7b05c');
      game.draw.rect(x - 42, 376, 84, 74, '#f0a775');
      game.draw.line(x - 40, 415, x + 40, 415, '#ffdf9e', 6);
    }
    game.draw.rect(40, 550, W - 80, 42, '#744051');
    for (var rail = 0; rail < 8; rail++) {
      game.draw.rect(76 + rail * 132, 573, 14, 264, '#a26063');
    }
    game.draw.rect(0, H * 0.46, W, H * 0.54, '#94636a');
    for (var row = 0; row < 12; row++) {
      var y = H * 0.49 + row * 90;
      game.draw.line(0, y, W, y, '#b88179', 5);
    }
  }

  function nextBeatDur() {
    return Math.max(0.6, 1.0 - synced * 0.03);
  }

  function initGame() {
    synced = 0; miss = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; stepFlash = 0; lastSide = 0;
    beatT = 0; beatPhase = 0; beatDur = nextBeatDur();
    side = Math.random() < 0.5 ? -1 : 1;
  }

  function zoneX(s) { return s < 0 ? W * 0.26 : W * 0.74; }

  function stepTap(inputSide) {
    if (ready > 0 || done || hitStop > 0 || finished) return;
    game.audio.play('se_tap', 0.05);
    var inWindow = beatPhase > OPEN && beatPhase < CLOSE;
    var correct = inputSide === side;
    var zx = zoneX(side);
    if (inWindow && correct) {
      synced++;
      hitStop = 0.08;
      game.feedback.good(zx, ROW_Y, { text: 'SYNC', color: C.good });
      game.fx.burst(zx, ROW_Y, { color: C.gold, count: 14, speed: 280 });
      lastSide = inputSide; stepFlash = 0.25;
      game.audio.tone(262, 0.13, { wave: 'triangle', volume: 0.18, slide: -130 });
      if (synced === Math.ceil(TOTAL / 2)) game.fx.popup('HALFWAY!', CX, ROW_Y - 220, { color: C.gold, size: 40 });
      side = Math.random() < 0.5 ? -1 : 1;
      beatT = 0; beatPhase = 0; beatDur = nextBeatDur();
      if (synced >= TOTAL) { ok = true; finished = true; finish(); }
    } else {
      miss++;
      hitStop = 0.28;
      game.feedback.bad(zx, ROW_Y, { text: 'MISS' });
      game.audio.play('se_bad', 0.4);
      side = Math.random() < 0.5 ? -1 : 1;
      beatT = 0; beatPhase = 0; beatDur = nextBeatDur();
      if (miss >= MAX_MISS) { ok = false; finished = true; finish(); }
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) stepTap(x < CX ? -1 : 1);
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawZones(activeSide, phase) {
    var cue = phase > OPEN && phase < CLOSE && hitStop <= 0;
    var y = H * 0.755;
    for (var s = -1; s <= 1; s += 2) {
      var x = zoneX(s), armed = s === activeSide;
      game.draw.rect(x - 171, y - 82, 342, 164, armed && cue ? C.gold : '#63435e');
      txt(s < 0 ? '左足' : '右足', x, y + 16, 59, armed && cue ? C.ink : C.white);
      if (armed && !cue) txt('次の足', x, y - 102, 35, C.white);
    }
    txt(cue ? 'いま同じ足を踏む' : '相方が踏む側をタップ', CX, H * 0.866, 42, C.white);
  }

  function drawDancers(lean) {
    var bob = stepFlash * 104;
    var y = ROW_Y - bob;
    game.draw.sprite(DANCER, PAL_A, CX - 205 + lean, y, 25, { anchor: 'center' });
    game.draw.sprite(DANCER, PAL_B, CX + 205 + lean, y, 25, { anchor: 'center' });
    if (stepFlash > 0) {
      for (var i = -1; i <= 1; i += 2) {
        var x = CX + i * 205 + lastSide * 65;
        game.draw.line(x - 30, ROW_Y + 198, x + 30, ROW_Y + 198, C.gold, 10);
      }
    }
  }

  var demo = { t: 0, gx: zoneX(-1), gy: H * 0.755, press: false, bt: 0, bd: 0.85, s: -1 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.0;
    if (cyc < dt || demo.t <= dt) { demo.bt = 0; demo.s = -1; demo.struck = false; }
    demo.bt += dt;
    var p = demo.bt / demo.bd;
    beatPhase = Math.min(1, p);
    side = demo.s;
    if (p > OPEN && p < CLOSE && !demo.struck) {
      demo.struck = true;
      demo.gx = zoneX(demo.s); demo.press = true;
      game.audio.play('se_good', 0.18);
    }
    if (p >= 1) { demo.bt = 0; demo.struck = false; demo.press = false; demo.s = -demo.s; }
  }

  game.onUpdate(function(dt) {
    stepFlash = Math.max(0, stepFlash - dt);
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawZones(side, beatPhase);
      drawDancers((beatPhase > OPEN && beatPhase < CLOSE) ? side * 10 : 0);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 22 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawDancers(0);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(synced + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - synced) + '回!', W / 2, H * 0.18, 26, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(synced, { synced: synced, total: TOTAL });
        else game.end.failure({ synced: synced, miss: miss });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      var prev = beatPhase;
      beatT += dt;
      beatPhase = Math.min(1, beatT / beatDur);
      if (prev <= OPEN && beatPhase > OPEN) {
        game.audio.tone(side < 0 ? 349 : 523, 0.10, { wave: 'triangle', volume: 0.14, slide: -180 });
      }
      if (beatPhase >= 1) {
        miss++;
        hitStop = 0.28;
        game.feedback.bad(zoneX(side), ROW_Y, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        side = Math.random() < 0.5 ? -1 : 1;
        beatT = 0; beatPhase = 0; beatDur = nextBeatDur();
        if (miss >= MAX_MISS) { ok = false; finished = true; finish(); }
      }
    }

    var lean = (!finished && beatPhase > OPEN && beatPhase < CLOSE) ? side * 10 : 0;
    bg();
    drawZones(finished ? 0 : side, beatPhase);
    drawDancers(lean);

    txt(synced + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.ink);
    game.draw.rect(60, 150, W - 120, 16, '#00000022', 0.5);
    game.draw.rect(60, 150, (W - 120) * (synced / TOTAL), 16, C.gold);
    for (var mi = 0; mi < MAX_MISS; mi++) {
      game.draw.circle(W - 70 - mi * 44, 200, 14, mi < miss ? C.bad : '#00000022');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.28, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
