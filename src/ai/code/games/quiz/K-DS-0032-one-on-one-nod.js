// K-DS-0032-one-on-one-nod.js
// ワンオンワンノッド — 対話相手のひと言が終わった直後の合図にだけ頷く
// 操作: 相手が話し終え、ふきだしが弾けた瞬間だけタップして頷く。話している最中や早すぎるタップは失敗
// 終わり: 規定回数(6回)全て正しい間合いで頷ければ成功。1回でも失敗すれば終わり
// @mechanic: cooldown_tap
// @theme: one_on_one_nod_exchange
// 世界観: 独自デザインの聞き手が、対座する相手の話に相槌を打つ一対一の対話。話の切れ目でだけ頷くのが礼儀
// 残るもの: 正誤(CLEAR/GAME OVER) + 呼吸を合わせられた回数
// スタイル: 1BIT INK
// @art-direction: fabric

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 1BIT INK: 白背景に黒の線画のみ、差し色1色だけ許容
  var C = {
    bg: '#f4f0e8', bg2: '#e8e2d4', ink: '#181414', accent: '#e0333a',
    good: '#1a8a3a', bad: '#c9222a', gold: '#c99a1a', white: '#f4f0e8',
  };

  var GAME_TITLE = 'ONE ON ONE';
  var TOTAL = 6;
  var TALK_X = W * 0.5, TALK_Y = H * 0.34, ME_Y = H * 0.6;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var nods, done, endWait, finished;
  var ready, hitStop, round, phase, phaseT, talkDur, gapDur, nodFlash, outcome;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var SPEAKER = [
    '.....hhhh......', '....hhhhhh.....', '...hhssssh....', '....sksks......',
    '....ssmss......', '.....sss.......', '...jjjjjjj.....', '..jjjwjwjjj....',
    '..jjjjwjjjj....', '..j.jjwjj.j....', '..ssjjjjjss....'
  ];
  var LISTENER = [
    '.....hhhh......', '....hhhhhh.....', '....hhhhhhh....', '....hhhhhhh....',
    '.....hhhhh.....', '.....ssss......', '...jjjjjjjj....', '..jjjjjjjjjj...',
    '..jjjjjjjjjj...', '...jjjjjjjj....'
  ];
  var SPEAKER_PAL = { h: '#303747', s: '#d9a788', k: '#302c36', m: '#783d44', j: '#527479', w: '#eacdae' };
  var LISTENER_PAL = { h: '#4b3a42', s: '#cc9b83', j: '#916478' };
  var LINES = ['朝は窓の近くで', 'よく本を読むんです', '雨の日も好きで', '窓を少し開けると', '雨音だけ聞こえて', '落ち着くんですよ'];

  function bg() {
    game.draw.gradient(0, H, [[0, '#fff0d7'], [0.58, '#e9c9a7'], [1, '#735968']]);
    game.draw.rect(0, H * 0.475, W, 35, '#b5927f');
    game.draw.rect(W * 0.65, H * 0.22, 265, 454, '#ad806f');
    game.draw.rect(W * 0.65 + 14, H * 0.22 + 15, 237, 423, '#bacdd0');
    for (var i = 0; i < 9; i++) {
      var x = W * 0.65 + 26 + i * 23;
      var y = H * 0.24 + (i * 107 + game.time.elapsed * 360) % 352;
      game.draw.line(x, y, x - 11, y + 44, '#eaf1df', 3);
    }
    game.draw.line(W * 0.65 + 132, H * 0.22, W * 0.65 + 132, H * 0.45, '#ad806f', 13);
    game.draw.rect(100, H * 0.25, 112, 158, '#9a7469');
    game.draw.rect(111, H * 0.25 + 11, 90, 136, '#eadac0');
    game.draw.circle(156, H * 0.25 + 67, 26, '#bd947d');
    game.draw.line(116, H * 0.25 + 110, 198, H * 0.25 + 92, '#557675', 8);
  }

  function newTalkDur() {
    var n = Math.min(round, TOTAL - 1);
    return Math.max(0.7, 1.25 - n * 0.08);
  }

  function initGame() {
    nods = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; round = 0; nodFlash = 0; ok = false; outcome = '';
    phase = 'talk'; phaseT = 0; talkDur = 1.25; gapDur = 0.55;
  }

  function resolveNod() {
    if (finished || ready > 0 || done || nodFlash > 0) return;
    game.audio.play('se_tap', 0.05);
    if (phase === 'gap' && phaseT < gapDur * 0.75) {
      nods++; hitStop = 0.06; nodFlash = 0.18;
      game.feedback.good(W * 0.5, ME_Y, { text: 'NICE', color: C.good });
      game.fx.burst(W * 0.5, ME_Y, { color: C.gold, count: 12, speed: 260 });
      game.audio.tone(464, 0.13, { wave: 'triangle', volume: 0.11 });
      if (nods === Math.ceil(TOTAL / 2)) game.fx.popup('SYNC!', W / 2, ME_Y - 220, { color: C.gold, size: 36 });
      if (nods >= TOTAL) { ok = true; finished = true; finish(); return; }
      round++;
      phase = 'talk'; phaseT = 0; talkDur = newTalkDur();
    } else {
      failNod();
    }
  }

  function failNod() {
    hitStop = 0.3;
    outcome = phase === 'talk' ? '話の途中だった' : '相づちが遅れた';
    game.feedback.bad(W / 2, ME_Y, { text: outcome });
    game.audio.play('se_bad', 0.4);
    ok = false; finished = true; finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) resolveNod();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawScene(ph, listenerNod) {
    var talking = ph === 'talk';
    var canNod = ph === 'gap' && phaseT < gapDur * 0.75;
    var sx = TALK_X - 87, sy = TALK_Y + 124;
    game.draw.sprite(SPEAKER, SPEAKER_PAL, sx, sy, 24, { anchor: 'center' });
    var mouth = talking ? 5 + Math.abs(Math.sin(phaseT * 25)) * 10 : 3;
    game.draw.rect(sx - 14, sy - 24, 24, mouth, '#783d44');
    game.draw.rect(0, H * 0.49, W, H * 0.18, '#a77b66');
    game.draw.rect(0, H * 0.49, W, 14, '#d4a888');
    game.draw.rect(0, H * 0.65, W, 32, '#805f63');
    for (var grain = 0; grain < 8; grain++) {
      game.draw.line(grain * 147, H * 0.54 + grain % 3 * 32, grain * 147 + 77, H * 0.54 + grain % 3 * 32, '#c49b80', 3);
    }
    game.draw.circle(W * 0.72, H * 0.552, 48, '#916963');
    game.draw.circle(W * 0.72, H * 0.541, 33, '#e7cfac');
    game.draw.circle(W * 0.72, H * 0.541, 24, '#83635b');

    var dip = listenerNod ? Math.sin(Math.PI * nodFlash / 0.18) * 31 : 0;
    game.draw.sprite(LISTENER, LISTENER_PAL, TALK_X + 100, H * 0.707 + dip, 29, { anchor: 'center' });
    if (talking && !listenerNod) {
      var bx = W * 0.13, by = H * 0.225;
      game.draw.rect(bx, by, W * 0.53, 135, '#fffae7');
      game.draw.line(bx + 205, by + 127, bx + 250, by + 172, '#fffae7', 24);
      txt(LINES[round], bx + W * 0.265, by + 58, 37, C.ink);
      for (var dot = 0; dot < 3; dot++) {
        game.draw.circle(bx + W * 0.265 + (dot - 1) * 23, by + 103, 6, (Math.floor(phaseT * 13) % 3 === dot) ? '#a75a5b' : '#d6a2a0');
      }
    }
    if (done) return;
    var label = listenerNod ? 'うなずいた' : canNod ? 'いま相づち　タップ' : ph === 'gap' ? '間に合わなかった' : '相手が話し終わるまで待つ';
    game.draw.rect(W * 0.12, H * 0.8, W * 0.76, 112, '#433442');
    txt(label, W / 2, H * 0.828, 43, canNod ? '#def9ca' : C.white);
    if (canNod) game.draw.rect(W * 0.19, H * 0.851, W * 0.62 * (1 - phaseT / (gapDur * 0.75)), 8, '#b1d4a2');
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.85, press: false, ph: 'talk', pt: 0, td: 1.0, gd: 0.55 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.4;
    if (cyc < dt || demo.t <= dt) { round = 0; demo.ph = 'talk'; demo.pt = 0; demo.hit = false; demo.press = false; }
    demo.pt += dt;
    phase = demo.ph; phaseT = demo.pt; talkDur = demo.td; gapDur = demo.gd;
    if (demo.ph === 'talk' && demo.pt >= demo.td) { demo.ph = 'gap'; demo.pt = 0; demo.hit = false; demo.press = false; }
    if (demo.ph === 'gap' && !demo.hit && demo.pt > 0.05) {
      demo.hit = true; demo.press = true; nodFlash = 0.18;
      game.feedback.good(W * 0.5, ME_Y, { text: 'NICE', color: C.good });
      game.audio.play('se_good', 0.2);
    }
    if (demo.ph === 'gap' && demo.pt >= demo.gd) { demo.ph = 'talk'; demo.pt = 0; demo.press = false; }
  }

  game.onUpdate(function(dt) {
    if (nodFlash > 0) nodFlash -= dt;

    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawScene(phase, nodFlash > 0);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 20 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.accent);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.accent);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene('result', false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(nods + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.accent);
      if (!ok) txt(outcome, W / 2, H * 0.18, 36, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(nods, { nods: nods, total: TOTAL });
        else game.end.failure({ nods: nods, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      phaseT += dt;
      if (phase === 'talk' && phaseT >= talkDur) {
        phase = 'gap'; phaseT = 0;
        game.audio.tone(700, 0.105, { wave: 'sine', volume: 0.11 });
      }
      else if (phase === 'gap' && phaseT >= gapDur) failNod();
    }

    bg();
    drawScene(phase, nodFlash > 0);

    txt(nods + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.ink);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.15);
    game.draw.rect(60, 150, (W - 120) * (nods / TOTAL), 16, C.accent);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.75, 58, C.accent);
  });

  game.onStart(function() {
    game.audio.bgm('bgm_cute', 0.06);
    state = S.ATTRACT;
    initGame();
  });
})(game);
