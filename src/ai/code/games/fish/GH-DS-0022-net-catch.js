// GH-DS-0022-net-catch.js
// ネットキャッチ — 木を揺らして落ちてきた虫を、飛び去る前に網で捕まえる
// 操作: まず木をタップして揺らす。虫が落ちて止まった瞬間、もう一度タップして網で捕まえる
// 終わり: 3本の木。捕まえた数が残る。開始から26秒で時間切れ
// @mechanic: timing_one_shot
// @theme: backyard_trees
// 世界観: 裏庭の木が3本並ぶ。揺らすと虫が落ちてくる。着地して一瞬止まった隙だけ網で捕まえられる。逃すと飛んでいく
// 残るもの: 捕まえた数(SCORE) + 木の本数
// スタイル: 8bit HOME
// @art-direction: foliage

(function(game) {
  var W = game.canvas.width;   // 1080
  var H = game.canvas.height;  // 1920

  // 8bit HOME: 3〜4色 + 黒。8x8ドット、タイル反復背景
  var C = {
    good: '#4dff8a', bad: '#ff4d5e', gold: '#ffd400', white: '#ffffff', ink: '#0a0a0a',
  };

  var GAME_TITLE = 'NET CATCH';
  var TREES = 3;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var finalScore = 0, caught = 0;

  var treeIdx, phase, phaseT, bugY, done, endWait, resolved;
  var ready, hitStop, shake;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var TX = W / 2, TY = H * 0.56;
  var BUG_SPRITE = [
    '..ff...ff..', '.fggf.fggf.', 'fgwggsggwgf', 'fgggshsgggf',
    '.ffshhhff..', '...sbsbs...', '..s.s.s.s..'
  ];
  var BUG_COLORS = { f: '#332944', g: '#e4a8f1', s: '#56365e', h: '#f8c97b', w: '#fff0fb', b: '#3d2a42' };
  var TREE = [
    '.......lll.......', '....lllaaalll....', '..llaaaaaammll...', '.laaaammmmmmmla..',
    'laaammammmmmaaal.', 'lmmmammmcmmmmmml.', '.lmmcccmdcmmll..', '..lmccdddccll...',
    '....lddhddl......', '......dhd........', '......dhdd.......', '.....ddhdd.......',
    '....dddhddd......', '..addddddddd.....'
  ];
  var TREE_COLORS = { l: '#325655', a: '#70a877', m: '#498967', c: '#3d705a', d: '#573c48', h: '#a87565' };

  function yardBg() {
    game.draw.gradient(0, H, [[0, '#153c56'], [0.42, '#5fada5'], [0.56, '#236951'], [1, '#123d3b']]);
    for (var i = 0; i < 7; i++) {
      var x = (i * 181 + 25) % W;
      var y = H * 0.49 + (i % 3) * 67;
      game.draw.line(x - 22, y, x + 38, y - 335, '#377c73', 31);
      game.draw.circle(x + 15, y - 253, 86, '#4d9586', 0.5);
    }
    for (var j = 0; j < 16; j++) {
      var hx = (j * 241 + 14) % W;
      var hy = H * 0.65 + (j * 47) % (H * 0.31);
      game.draw.line(hx, hy, hx - 11, hy - 24, '#438066', 5);
      game.draw.line(hx, hy, hx + 12, hy - 17, '#438066', 5);
    }
  }

  function drawTree(shakeAmt) {
    var sway = Math.sin(game.time.elapsed * 28) * shakeAmt * 18;
    game.draw.sprite(TREE, TREE_COLORS, TX + sway, TY - 160, 41, { anchor: 'center' });
  }

  function drawCatchZone(mode, y) {
    var active = mode === 'catch';
    game.draw.circle(TX, TY + 60, 77, active ? '#f8de88' : '#23344c', active ? 0.52 : 0.75);
    game.draw.circle(TX, TY + 60, 66, active ? '#385d50' : '#325454');
    for (var i = -2; i <= 2; i++) {
      game.draw.line(TX + i * 16 - 24, TY + 49, TX + i * 16 + 12, TY + 87, '#a3d2ae', 3);
    }
    if (mode !== 'done') {
      var flap = mode === 'shake' ? Math.sin(game.time.elapsed * 39) * 6 : 0;
      game.draw.sprite(BUG_SPRITE, BUG_COLORS, TX + flap, y, 12, { anchor: 'center' });
    }
  }

  function newTree() {
    phase = 'idle'; phaseT = 0; bugY = TY - 110;
  }

  function initGame() {
    treeIdx = 0; caught = 0; done = false; endWait = 0; resolved = false;
    ready = 0.8; hitStop = 0; shake = 0;
    newTree();
  }

  function tapNow() {
    if (done || ready > 0 || hitStop > 0) return;
    hitStop = 0.06;
    if (phase === 'idle') {
      phase = 'shake'; phaseT = 0.5;
      game.audio.tone(245, 0.16, { wave: 'triangle', slide: -85, volume: 0.21 });
      return;
    }
    if (phase === 'catch') {
      caught++;
      resolved = true;
      game.feedback.good(TX, bugY, { text: 'GET!', color: C.good });
      game.fx.burst(TX, bugY, { color: C.gold, count: 14, speed: 340 });
      game.audio.tone(549, 0.15, { wave: 'sine', slide: 280, volume: 0.22 });
      phase = 'done'; phaseT = 0.5;
    } else if (phase === 'fall') {
      resolved = true;
      game.feedback.bad(TX, bugY, { text: 'TOO EARLY' });
      shake = 0.1;
      game.audio.play('se_bad', 0.3);
      phase = 'done'; phaseT = 0.5;
    }
  }

  function nextTree() {
    treeIdx++;
    if (treeIdx >= TREES) finish();
    else { newTree(); resolved = false; game.fx.popup(treeIdx + ' / ' + TREES, W / 2, H * 0.20, { color: C.gold, size: 46 }); }
  }

  function finish() {
    if (done) return;
    done = true;
    finalScore = caught * 100;
    game.audio.stopBgm();
    game.audio.play(caught > 0 ? 'se_success' : 'se_failure');
    endWait = 1.4;
  }

  game.onPress(function() {
    if (state === S.PLAYING) tapNow();
  });

  game.onTap(function() {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin');
      game.audio.melody([['A4', 0.6], ['E5', 0.6], ['G5', 0.8], ['D5', 1.4]],
        { tempo: 104, wave: 'sine', volume: 0.04, loop: true });
      state = S.PLAYING;
      initGame();
    } else if (state === S.RESULT) {
      state = S.ATTRACT;
      initGame();
    }
  });

  // ── ATTRACT ゴースト実演: 木を揺らし、着地の瞬間だけタップ ──
  var demo = { t: 0, gx: TX, gy: TY + 40, press: false, phase: 'idle', phaseT: 0.6, bugY: TY - 110 };
  function stepDemo(dt) {
    demo.t += dt;
    demo.phaseT -= dt;
    if (demo.phase === 'idle' && demo.phaseT <= 0) { demo.phase = 'shake'; demo.phaseT = 0.5; demo.press = true; }
    else if (demo.phase === 'shake') {
      demo.bugY = TY - 110 + (1 - demo.phaseT / 0.5) * (TY + 50 - (TY - 110));
      if (demo.phaseT <= 0) { demo.phase = 'fall'; demo.phaseT = 0.22; demo.press = false; }
    } else if (demo.phase === 'fall' && demo.phaseT <= 0) {
      demo.phase = 'catch'; demo.phaseT = 0.42; demo.bugY = TY + 60;
    } else if (demo.phase === 'catch') {
      if (demo.phaseT < 0.23) {
        demo.press = true;
        demo.phase = 'done'; demo.phaseT = 0.65;
        game.fx.burst(TX, demo.bugY, { color: C.gold, count: 10, speed: 300 });
      }
    } else if (demo.phase === 'done' && demo.phaseT <= 0) {
      demo.phase = 'idle'; demo.phaseT = 0.65; demo.press = false; demo.bugY = TY - 110;
    }
    shake = 0;
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft = ROUND_DEADLINE;

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      roundTimeLeft = ROUND_DEADLINE;
      if (treeIdx === undefined) initGame();
      yardBg();
      stepDemo(dt);
      drawTree(demo.phase === 'shake' ? 1 : 0);
      drawCatchZone(demo.phase, demo.bugY);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.10, 60, C.white);
      txt('BEST ' + game.best, W / 2, H * 0.15, 30, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.90, 48, C.gold);
        txt('TAP TO START', W / 2, H * 0.95, 38, C.white);
      } else {
        txt('INSERT COIN', W / 2, H * 0.95, 32, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      yardBg();
      drawTree(0);
      txt(caught >= 2 ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.10, 58, caught >= 2 ? C.white : C.bad);
      txt('CAUGHT ' + caught + ' / ' + TREES, W / 2, H * 0.62, 46, C.gold);
      txt('SCORE ' + finalScore, W / 2, H * 0.68, 40, C.white);
      var best = Math.max(game.best, finalScore);
      txt('BEST ' + best, W / 2, H * 0.74, 34, C.gold);
      if (finalScore > game.best && game.best > 0 && Math.floor(game.time.elapsed * 3) % 2 === 0) txt('NEW RECORD', W / 2, H * 0.80, 38, C.gold);
      else if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.90, 36, C.white);
      return;
    }

    // ── PLAYING ──
    if (state === S.PLAYING && !done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) { state = S.RESULT; game.end.record(finalScore, { label: caught + '/' + TREES }); }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else {
      phaseT -= dt;
      if (phase === 'shake') {
        bugY = TY - 110 + Math.min(1, (0.5 - phaseT) / 0.5) * (TY + 60 - (TY - 110));
        if (phaseT <= 0) { phase = 'fall'; phaseT = 0.22; }
      } else if (phase === 'fall' && phaseT <= 0) { phase = 'catch'; phaseT = 0.42;
        game.audio.tone(410, 0.10, { wave: 'sine', slide: 100, volume: 0.18 }); }
      else if (phase === 'catch' && phaseT <= 0) {
        if (!resolved) { game.feedback.bad(TX, bugY, { text: 'MISS' }); shake = 0.1; game.audio.play('se_bad', 0.3); }
        phase = 'done'; phaseT = 0.5;
      } else if (phase === 'done' && phaseT <= 0) { nextTree(); }
    }
    if (shake > 0) shake -= dt;

    yardBg();
    drawTree(phase === 'shake' ? 1 : 0);
    drawCatchZone(phase, bugY);

    game.draw.rect(60, 40, W - 120, 24, C.ink);
    game.draw.rect(60, 40, (W - 120) * (treeIdx / TREES), 24, C.gold);
    txt(treeIdx + ' / ' + TREES, W / 2, 106, 44, C.white);

    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.30, 72, C.gold);
    if (state === S.PLAYING) {
      game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
      game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    }
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
