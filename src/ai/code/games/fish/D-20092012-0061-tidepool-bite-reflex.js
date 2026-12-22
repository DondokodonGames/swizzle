// D-20092012-0061-tidepool-bite-reflex.js
// タイドプール・バイトリフレックス — 浮きが沈んだ瞬間を見切って即座に竿を上げ、魚を釣り上げる
// 操作: 浮きが水面下にクイッと沈んだ瞬間にタップして合わせる。沈む前のフェイントで押すと空振り
// 終わり: 1匹釣り上げれば成功。フェイントに引っかかる/合わせ損ねれば失敗
// @mechanic: reaction_duel
// @theme: tidepool_angler
// 世界観: 岩場の潮だまりで糸を垂らす釣り人。魚が餌をつつくフェイントの後、本当に食いつく一瞬だけ浮きが沈む。その刹那を見切って竿を上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + 反応タイム(ms)
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: 白縁の丸い形、パステル、上下に情報帯を分ける名残
  var C = {
    bg: '#bfe8f0', bg2: '#eaf9fb', water: '#8fd4e6', waterDeep: '#5cb8d0',
    rod: '#c98a5a', line: '#3a3a3a', bobber: '#ff6f91', bobberDip: '#c94060',
    fish: '#ffd166', fishDark: '#e0a030', good: '#39c77a', bad: '#ff5a6e',
    gold: '#ff9f1c', white: '#ffffff', ink: '#2a2a2a',
  };

  var GAME_TITLE = 'BITE REFLEX';
  var CX = W * 0.5, WATER_Y = H * 0.42, POOL_BOT = H * 0.72;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var phase, phaseT, feints, feintCount, reactMs, dipT, caught, done, endWait, finished;
  var ready, hitStop, shake;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#132c32', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var ANGLER = [
    '......hhh......', '.....hhhhhh....', '...hhhhhhhhhh..', '......fdf......',
    '......fff......', '.....cccc......', '....cccddcf....', '....cccccc.ff..',
    '....cccbbc.....', '.....bbbbbb....', '.....bb...bb...', '....ddd...ddd..'
  ];
  var FISH = [
    '..........oo....', '...g....oggoo...', '..ogggooggwggo..', '.oooooggggggggoo',
    '..oggggggggooo..', '...g..ooooo.....', '........oo......'
  ];
  var anglerPalette = { h: '#e7bb7d', f: '#ffce9c', d: '#433947', c: '#ca6451', b: '#285465' };
  var fishPalette = { o: '#c46935', g: '#fbc866', w: '#fff4ce' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#253f71'], [0.25, '#db9291'], [0.39, '#f5cd8f'],
      [0.42, '#347578'], [0.76, '#153d59'], [1, '#172737']]);
    game.draw.circle(W * 0.77, H * 0.30, 75, '#ffdda1');
    for (var j = 0; j < 9; j++) {
      var x = j * W / 8;
      var bankY = POOL_BOT + Math.cos(j * 1.65) * 56;
      game.draw.circle(x, bankY + 105, 108 + j % 3 * 14, '#293c50');
      game.draw.line(x - 70, bankY + 56, x + 32, bankY + 11, '#526078', 13);
      game.draw.line(x - 33, bankY + 91, x + 70, bankY + 65, '#374861', 10);
    }
    game.draw.circle(W * 0.19, H * 0.573, 125, '#304459');
    game.draw.line(W * 0.055, H * 0.555, W * 0.265, H * 0.555, '#687183', 14);
    for (var i = 0; i < 9; i++) {
      var ry = WATER_Y + 40 + (i * 73) % (POOL_BOT - WATER_Y - 40);
      var rx = W * 0.28 + (i * 97 + game.time.elapsed * 22) % (W * 0.52);
      game.draw.line(rx, ry, rx + 38 + i * 4, ry, 'rgba(222,249,238,0.3)', 3);
    }
  }

  function drawAngler() {
    var bob = Math.sin(game.time.elapsed * 1.6) * 4;
    game.draw.sprite(ANGLER, anglerPalette, W * 0.21, H * 0.478 + bob, 22, { anchor: 'center' });
  }

  function drawRipple(radius, color, width) {
    for (var i = 0; i < 16; i++) {
      var a = i * Math.PI / 8;
      var b = (i + 1) * Math.PI / 8;
      game.draw.line(CX + Math.cos(a) * radius, WATER_Y + Math.sin(a) * radius * 0.28,
        CX + Math.cos(b) * radius, WATER_Y + Math.sin(b) * radius * 0.28, color, width);
    }
  }

  function drawBobber(mode) {
    var t = game.time.elapsed;
    var y = WATER_Y + (mode === 'bite' ? 38 : mode === 'feint' ? 8 : 0);
    var by = y + Math.sin(t * 5) * (mode === 'feint' ? 9 : 3);
    var tipX = CX - 68, tipY = WATER_Y - 116;
    game.draw.line(W * 0.29, H * 0.502, tipX, tipY, '#563c36', 8);
    game.draw.line(tipX, tipY, CX, by, C.line, 3);
    if (mode === 'bite') {
      var radius = 38 + (t * 145) % 70;
      drawRipple(radius, '#e3fff6', 5);
    } else {
      drawRipple(39 + Math.sin(t * 4) * 6, 'rgba(227,255,246,0.55)', 3);
    }
    game.draw.circle(CX, by, 33, '#183440');
    game.draw.circle(CX, by, 27, mode === 'bite' ? C.bobberDip : C.bobber);
    game.draw.circle(CX - 8, by - 10, 11, C.white, 0.9);
  }

  function drawCatch() {
    game.draw.sprite(FISH, fishPalette, CX, WATER_Y - 60, 13, { anchor: 'center' });
  }

  function drawLineTension() {
    var width = W - 160;
    var tension = phase === 'bite' ? 1 : phase === 'feint' ? 0.32 : 0.12;
    game.draw.rect(80, H * 0.85, width, 10, '#203637', 0.75);
    game.draw.rect(80, H * 0.85, width * tension, 10, phase === 'bite' ? '#fdf8cc' : '#80cbce');
  }

  function initGame() {
    phase = 'wait'; phaseT = 0.9 + game.random(0, 0.6);
    feints = Math.floor(game.random(0, 2)); feintCount = 0;
    reactMs = 0; dipT = 0; caught = false;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0;
  }

  function onRod() {
    if (ready > 0 || finished) return;
    if (phase === 'feint') {
      // フェイント中に押した = 空振り
      finished = true; ok = false; hitStop = 0.3;
      game.feedback.bad(CX, WATER_Y - 20, { text: 'MISS' });
      shake = 0.25;
      game.audio.play('se_bad', 0.4);
      finish();
    } else if (phase === 'bite') {
      finished = true; ok = true; caught = true; hitStop = 0.2;
      reactMs = Math.round(dipT * 1000);
      game.feedback.good(CX, WATER_Y - 20, { text: 'PERFECT', color: C.good });
      game.fx.burst(CX, WATER_Y - 20, { color: C.gold, count: 16, speed: 340 });
      game.audio.tone(440, 0.20, { wave: 'triangle', slide: 440, volume: 0.25 });
      game.audio.play('se_success', 0.4);
      finish();
    } else {
      game.audio.play('se_tap', 0.08);
    }
  }

  game.onPress(function() {
    if (state === S.PLAYING) onRod();
  });

  game.onTap(function() {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin');
      game.audio.melody([['D4', 1.1], ['A4', 0.7], ['F4', 1.4], ['E4', 0.7]],
        { tempo: 76, wave: 'sine', volume: 0.035, loop: true });
      state = S.PLAYING;
      initGame();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function updatePhase(dt) {
    if (finished) return;
    phaseT -= dt;
    if (phase === 'wait' && phaseT <= 0.6 && phaseT > 0.55) {
      game.fx.popup('!?', CX, WATER_Y - 80, { color: C.white, size: 30 });
    }
    if (phaseT <= 0) {
      if (phase === 'wait') {
        if (feintCount < feints) { phase = 'feint'; phaseT = 0.35; feintCount++; game.audio.play('se_tap', 0.1); }
        else { phase = 'bite'; phaseT = 0.55; dipT = 0; game.audio.tone(580, 0.12, { wave: 'sine', slide: -340, volume: 0.28 }); }
      } else if (phase === 'feint') {
        phase = 'wait'; phaseT = 0.7 + game.random(0, 0.5);
      } else if (phase === 'bite') {
        // 反応しきれず逃げられた
        finished = true; ok = false; hitStop = 0.3;
        game.feedback.bad(CX, WATER_Y - 20, { text: 'MISS' });
        shake = 0.25;
        game.audio.play('se_bad', 0.4);
        finish();
      }
    }
    if (phase === 'bite') dipT += dt;
  }

  var demo = { t: 0, gx: CX, gy: WATER_Y - 20, press: false, ph: 'wait', phT: 0.7 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.6;
    if (cyc < dt || demo.t <= dt) { demo.press = false; demo.ph = 'wait'; demo.phT = 0.65; phase = 'wait'; }
    demo.phT -= dt;
    if (demo.phT <= 0) {
      if (demo.ph === 'wait') {
        demo.ph = 'feint'; demo.phT = 0.4; phase = 'feint';
      } else if (demo.ph === 'feint') {
        demo.ph = 'bite'; demo.phT = 0.22; phase = 'bite';
      } else if (demo.ph === 'bite') {
        demo.press = true;
        demo.ph = 'done'; demo.phT = 1.1;
      } else { demo.press = false; }
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (phase === undefined) initGame();
      bg();
      stepDemo(dt);
      drawAngler();
      if (demo.ph === 'done') drawCatch();
      else drawBobber(phase);
      drawLineTension();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 60, '#fff4d2');
      txt('BEST ' + (game.best > 0 ? game.best + 'ms' : '-'), W / 2, H * 0.13, 22, C.gold);
      txt('TAP TO START', W / 2, H * 0.92, 36, '#fff4d2');
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawAngler();
      if (ok) drawCatch();
      else drawBobber('wait');
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(ok ? reactMs + ' ms' : 'MISS', W / 2, H * 0.135, 30, C.gold);
      txt('BEST ' + (game.best > 0 ? game.best + ' ms' : '-'), W / 2, H * 0.18, 30, '#fff4d2');
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 30, '#fff4d2');
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(reactMs, { reactMs: reactMs });
        else game.end.failure({ reactMs: reactMs });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else {
      updatePhase(dt);
    }
    if (shake > 0) shake -= dt;

    bg();
    drawAngler();
    if (caught) drawCatch();
    else drawBobber(phase);
    drawLineTension();

    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.28, 54, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
