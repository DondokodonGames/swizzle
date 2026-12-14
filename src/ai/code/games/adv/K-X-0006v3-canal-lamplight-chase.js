// K-X-0006v3-canal-lamplight-chase.js
// 運河の灯り追い — 拍ごとに街灯から街灯へ跳び移って逃げる光を、点灯係が弾く指で追いかけ、拍の頭で光の尾に触れて街灯を灯していく。テンポは4段階で速まる
// 操作: 画面のどこでも指を弾く(上・下・左・右)と点灯係がその向きの街灯へ跳ぶ(弾いた瞬間で判定)。光は1拍のあいだ次の街灯にとまり(縮む輪が拍の頭で閉じる)、拍の頭で次へ逃げる。光のとまっている街灯の向き(上=同じ岸の先、左右=向こう岸、下=手前に戻る。下の羅針の矢印も光る)へ拍の頭で弾けば光の尾に触れて街灯が灯る(ずれでPERFECT/GOOD)。逆向き・弾きそびれはMISS(街灯が消えたまま残る)。拍から遠い弾きは空振り(連続が切れるだけ)
// 終わり: 前奏1小節(時計台の鐘4つ)+32拍(92→108→124→140BPMの4段階×8拍・約19.6秒)。段が上がる1拍前に鐘が鳴り羅針の段の灯が点滅して予告。MISS 4回までで追い切ればCLEAR(光が星になって空へ)。MISS 5回で光を見失いGAME OVER
// @mechanic: chase
// @theme: winter_canal_lamplighter_chase
// 世界観: 雪の降る冬の夜の運河沿いで、長い点灯棒を持った点灯係が、街灯から街灯へ跳び移って逃げる小さな光を岸から岸へ追いかけ、光の尾に触れて一本ずつ街灯を灯していく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・灯した街灯の数・PERFECT/GOOD/MISS数・最大連続・到達テンポ
// スタイル: 70s VECTOR
// @art-direction: light
var STYLE = { bg: ['#03050c', '#08122a'], main: ['#5ff6ff', '#e8ffff', '#ffc24a'], accent: ['#ff5a6a', '#7aa0ff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s VECTOR: 黒地に発光する線画だけ。線を太さ違いで重ねて光らせる。塗りは使わない
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], cyan: STYLE.main[0], white: STYLE.main[1], amber: STYLE.main[2],
    red: STYLE.accent[0], blue: STYLE.accent[1], dim: '#2a5a66', dark: '#0a1020', gray: '#6a7480'
  };

  var DIR_NAMES = { up: '上', down: '下', left: '左', right: '右' };
  var TITLE = 'LAMPLIGHT RUN';
  // テンポの段: [BPM, 拍数, 段] 段-1 = 前奏(時計台の鐘)
  var SCHED = [[92, 4, -1], [92, 8, 0], [108, 8, 1], [124, 8, 2], [140, 8, 3]];
  var DEMO_SCHED = [[92, 4, -1], [92, 4, 0], [124, 4, 2]];
  var BPMS = [92, 108, 124, 140];
  var TIME_LIMIT = 19.6;            // 前奏2.6 + 32拍17.0。放置でも READY 0.8 + 19.6 + 余韻 1.6 = 22秒で終わる
  var GOOD_W = 0.12, PERF_W = 0.055, FLICK_LAG = 0.03;
  var MAX_MISS = 5, HIT_STOP = 0.3, OUTRO = 1.6;
  var LEAD = 0.06;
  var LX = 250, RX = 830;                       // 両岸の街灯の列
  var CANAL_L = 420, CANAL_R = 660;
  var ROW_H = 250;
  var BASE_Y = Math.round(H * 0.62);            // 点灯係の立つ列
  var LANT = 150;                               // 街灯の高さ
  var COMP_X = W / 2, COMP_Y = Math.round(H * 0.865);   // 親指ゾーンの羅針
  var MSG_Y = Math.round(H * 0.25);

  // 伴奏(オリジナル): オルゴール風の三角波 + ベース。段ごとに同じ旋律が速くなる
  var INTRO_MEL = [['E5', 1], ['C5', 1], ['D5', 1], ['G4', 1]];
  var INTRO_BASS = [['A2', 2], ['G2', 2]];
  var MEL = [
    [['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 1]],
    [['F5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['D5', 1], ['E5', 1]],
    [['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['A5', 0.5], ['B5', 1], ['G5', 1]],
    [['F5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 0.5], ['B4', 0.5], ['C5', 1]],
    [['E5', 0.5], ['E5', 0.5], ['A5', 0.5], ['E5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 1]],
    [['D5', 0.5], ['F5', 0.5], ['A5', 0.5], ['F5', 0.5], ['E5', 0.5], ['C5', 0.5], ['B4', 1]],
    [['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['G5', 0.5], ['A5', 0.5], ['C6', 0.5], ['B5', 1]],
    [['C6', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5], ['A5', 1], ['E6', 1]]
  ];
  var BASS = [
    [['A2', 1], ['E3', 1], ['A2', 1], ['E3', 1]],
    [['F2', 1], ['C3', 1], ['G2', 1], ['E3', 1]],
    [['A2', 1], ['E3', 1], ['G2', 1], ['D3', 1]],
    [['F2', 1], ['D3', 1], ['G2', 1], ['C3', 1]],
    [['A2', 0.5], ['A3', 0.5], ['A2', 0.5], ['A3', 0.5], ['E2', 0.5], ['E3', 0.5], ['E2', 0.5], ['E3', 0.5]],
    [['D3', 0.5], ['D3', 0.5], ['A2', 0.5], ['A2', 0.5], ['E3', 0.5], ['E3', 0.5], ['E2', 0.5], ['E2', 0.5]],
    [['A2', 0.5], ['A2', 0.5], ['A2', 0.5], ['A2', 0.5], ['G2', 0.5], ['G2', 0.5], ['G2', 0.5], ['G2', 0.5]],
    [['F2', 0.5], ['F2', 0.5], ['F2', 0.5], ['F2', 0.5], ['E2', 0.5], ['E2', 0.5], ['A2', 1]]
  ];

  // ---- スプライト(点灯係: 線の色だけの人影 + 白い目。2コマ歩き + 跳びのコマ) ----
  var LL_A = ['...ccc...', '...ccc...', '..ccccc..', '...fef...', '...fff...', '..ccccc..', '.ccccccc.', '.c.ccc.c.', '.c.ccc.c.', '...ccc...', '...c.c...', '...c.c...', '..cc.cc..'];
  var LL_B = ['...ccc...', '...ccc...', '..ccccc..', '...fef...', '...fff...', '..ccccc..', '.ccccccc.', '.c.ccc.c.', '.c.ccc.c.', '...ccc...', '..c...c..', '..c...c..', '.cc...cc.'];
  var LL_LEAP = ['...ccc...', '...ccc...', '..ccccc..', '...fef...', '...fff...', 'c.ccccc.c', '.ccccccc.', '...ccc...', '...ccc...', '...ccc...', '.cc...cc.', 'cc.....cc', '.........'];
  var LL_PAL = { c: C.cyan, f: C.dark, e: C.white };
  var LL_HIT = { c: '#ffffff', f: '#ffffff', e: C.red };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, sched, beatT, beatBpm, beatStage, nBeats, endT, path, tState, tPerf, lamps;
  var running, songT, beatN, schedBar, readyT, beatPulse, swing, stageFlash, announceStage;
  var score, perfects, goods, misses, combo, maxCombo, lit, over, won, outroT, prevBest, topBpm;
  var lp, camRow, stopT, stopFrom, judgeW, judgeC, judgeT, whiffT, hopT, flakes, floes;

  function key(p) { return p.s + '_' + p.r; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    sched = demoMode ? DEMO_SCHED : SCHED;
    beatT = []; beatBpm = []; beatStage = [];
    var t = 0;
    for (var g = 0; g < sched.length; g++) {
      for (var i = 0; i < sched[g][1]; i++) { beatT.push(t); beatBpm.push(sched[g][0]); beatStage.push(sched[g][2]); t += 60 / sched[g][0]; }
    }
    nBeats = beatT.length; endT = t; beatT.push(t);
    // 光の逃げ道: 上(同じ岸の先) / 向こう岸 / 下(手前に戻る)
    path = [];
    var cur = { s: 0, r: 0 }, last = '';
    for (var k = 0; k <= 3; k++) path[k] = cur;
    for (var j = 4; j < nBeats; j++) {
      var st = beatStage[j], opts = [];
      if (last !== 'down') opts.push('up', 'up', 'up');
      if (last !== 'across') opts.push('across', 'across');
      if (st >= 2 && last !== 'across') opts.push('across');
      if (st >= 1 && last !== 'up' && last !== 'down' && cur.r > 0) opts.push('down');
      var mv = opts[Math.min(opts.length - 1, Math.floor(game.random(0, opts.length)))];
      if (demoMode) mv = ['up', 'across', 'up', 'across', 'up', 'up', 'across', 'up'][(j - 4) % 8];
      cur = mv === 'up' ? { s: cur.s, r: cur.r + 1 } : mv === 'down' ? { s: cur.s, r: cur.r - 1 } : { s: 1 - cur.s, r: cur.r };
      path[j] = cur; last = mv;
    }
    tState = []; tPerf = [];
    for (var q = 0; q < nBeats; q++) { tState.push(q >= 4 ? 0 : 3); tPerf.push(false); }
    lamps = {}; lamps[key(path[3])] = 'lit';
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; swing = 1; stageFlash = 0; announceStage = -1;
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; lit = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; topBpm = BPMS[0];
    lp = { fs: 0, fr: 0, s: 0, r: 0, mt: 1, kind: 'leap', face: 1 };
    camRow = 0; stopT = 0; stopFrom = null; judgeW = ''; judgeC = C.amber; judgeT = 0; whiffT = 0; hopT = 0;
    flakes = []; for (var f = 0; f < 36; f++) flakes.push({ x: game.random(0, W), y: game.random(230, H), v: game.random(40, 110), l: game.random(6, 16) });
    floes = []; for (var o = 0; o < 7; o++) floes.push({ x: game.random(CANAL_L + 30, CANAL_R - 30), wr: game.random(-2, 12), s: game.random(16, 34) });
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function stageOf(i) { return Math.max(0, beatStage[Math.min(nBeats - 1, i)]); }
  function dirOf(a, b) { return b.r > a.r ? 'up' : b.r < a.r ? 'down' : (b.s === 1 ? 'right' : 'left'); }

  // ---- 伴奏: 4拍ごとに、その段のテンポで1小節ぶん鳴らす ----
  function playBar(j) {
    if (demoMode || over) return;
    var i0 = j * 4;
    if (i0 >= nBeats) return;
    var bpm = beatBpm[i0];
    if (beatStage[i0] < 0) game.audio.melody(INTRO_MEL, { tempo: bpm, wave: 'triangle', volume: 0.08, bass: INTRO_BASS, bassWave: 'triangle', bassVolume: 0.1 });
    else game.audio.melody(MEL[(j - 1) % MEL.length], { tempo: bpm, wave: 'triangle', volume: 0.08, bass: BASS[(j - 1) % BASS.length], bassWave: 'square', bassVolume: 0.035 });
  }

  // ---- 拍クロック(1本だけ。段ごとに拍の長さが変わる)。ヒットストップ中も止めない ----
  function onBeat(i) {
    beatPulse = 1; swing = -swing;
    if (i >= 3 && i + 1 < nBeats) hopT = 0.14;              // 光が次の街灯へ逃げる
    if (beatStage[i] < 0) sfx(i === 3 ? 1318 : 880, 0.12, { wave: 'triangle', volume: 0.06 });   // 時計台の鐘(前奏)
    // 段が上がる1拍前: 鐘 + 段の灯の点滅
    if (i + 1 < nBeats && beatStage[i + 1] > beatStage[i] && beatStage[i] >= 0) {
      announceStage = beatStage[i + 1]; stageFlash = 60 / beatBpm[i];
      sfx(1568, 0.1, { wave: 'triangle', volume: 0.07 });
      sfx(2093, 0.25, { wave: 'triangle', volume: 0.06 });
    }
    if (i > 0 && beatStage[i] > beatStage[i - 1] && beatStage[i] > 0) {
      topBpm = beatBpm[i];
      game.fx.popup('' + beatBpm[i], W / 2, MSG_Y, { color: C.amber, size: 110 });
      if (!demoMode) game.audio.play('se_milestone', 0.4);
    }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar * 4 < nBeats && songT >= beatT[schedBar * 4] - LEAD) { playBar(schedBar); schedBar++; }
    while (beatN + 1 < nBeats && songT >= beatT[beatN + 1]) { beatN++; onBeat(beatN); }
  }
  function curBeatFrac() {
    if (beatN < 0) return 0;
    var a = beatT[beatN], b = beatT[beatN + 1];
    return Math.max(0, Math.min(1, (songT - a) / (b - a)));
  }

  // ---- 点灯係の移動(世界座標で補間) ----
  function lpS() { var k = ease(); return lp.fs + (lp.s - lp.fs) * k; }
  function lpR() { var k = ease(); return lp.fr + (lp.r - lp.fr) * k; }
  function ease() { var k = Math.min(1, lp.mt); return k * (2 - k); }
  function moveLp(to, kind) {
    lp.fs = lpS(); lp.fr = lpR();
    if (to.s !== lp.s) lp.face = to.s > lp.s ? 1 : -1;
    lp.s = to.s; lp.r = to.r; lp.mt = 0; lp.kind = kind;
  }

  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }

  function endStop() {
    if (stopT <= 0 && !stopFrom) return;
    stopT = 0;
    if (stopFrom) {
      var p = lampXY(stopFrom.s, stopFrom.r);
      if (!demoMode) game.feedback.bad(p.x, p.y - LANT, { text: 'MISS', shake: 8 });
      else game.fx.shake(5, 0.12);
      stopFrom = null;
    }
    if (!demoMode && misses >= MAX_MISS) finish(false);
  }

  // ---- 弾く ----
  function flick(dir) {
    if (!running || over) return 'none';
    var tj = songT - FLICK_LAG;
    var k = -1, bd = 9;
    for (var i = 4; i < nBeats; i++) {
      if (beatT[i] > tj + 1) break;
      if (tState[i] !== 0) continue;
      var d = Math.abs(tj - beatT[i]);
      if (d < bd) { bd = d; k = i; }
    }
    if (k < 0 || bd > GOOD_W) {
      combo = 0; whiffT = 0.2;
      sfx(220, 0.06, { wave: 'triangle', volume: 0.05, slide: -60 });
      return 'off';
    }
    if (dir === dirOf(path[k - 1], path[k])) { hit(k, bd <= PERF_W); return 'hit'; }
    missTarget(k);
    return 'wrong';
  }

  function hit(k, perfect) {
    if (stopT > 0 || stopFrom) endStop();
    if (over) return;
    tState[k] = 1; tPerf[k] = perfect;
    combo++; if (combo > maxCombo) maxCombo = combo;
    lit++;
    var gain = Math.round(((perfect ? 100 : 50) + combo * 10) * (1 + stageOf(k) * 0.25));
    score += gain;
    if (perfect) perfects++; else goods++;
    moveLp(path[k], 'leap');
    lamps[key(path[k])] = 'lit';
    var p = lampXY(path[k].s, path[k].r);
    if (!demoMode) game.feedback.good(p.x, p.y - LANT, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.amber : C.cyan, count: perfect ? 12 : 7 });
    else game.fx.burst(p.x, p.y - LANT, { color: C.amber, count: 10, speed: 300 });
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.amber : C.cyan);
    var chime = 523 * Math.pow(2, Math.min(12, combo) / 12);
    sfx(chime, 0.15, { wave: 'triangle', volume: 0.07 });
    if (perfect) sfx(chime * 2, 0.075, { wave: 'sine', volume: 0.033 });
    if (!demoMode && combo > 0 && combo % 8 === 0) game.fx.popup('x' + combo, W / 2, MSG_Y + 120, { color: C.cyan, size: 70 });
  }

  function missTarget(k) {
    if (stopT > 0 || stopFrom) endStop();
    if (over) return;
    tState[k] = 2;
    misses++; combo = 0;
    if (lamps[key(path[k])] !== 'lit') lamps[key(path[k])] = 'out';
    stopFrom = { s: lp.s, r: lp.r };
    stopT = HIT_STOP;
    say('MISS', C.red);
    sfx(147, 0.35, { wave: 'sawtooth', volume: 0.06, slide: -40 });
    moveLp(path[k], 'slip');
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 900), { color: i % 2 ? C.amber : C.cyan, count: 14, speed: 360 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (whiffT > 0) whiffT -= dt;
    if (hopT > 0) hopT -= dt;
    if (stageFlash > 0) stageFlash -= dt;
    if (stopT > 0) { stopT -= dt; if (stopT <= 0) endStop(); }
    else lp.mt = Math.min(1, lp.mt + dt / (lp.kind === 'slip' ? 0.28 : 0.16));
    camRow += (lpR() - camRow) * Math.min(1, dt * 5);
    for (var f = 0; f < flakes.length; f++) {
      var fl = flakes[f];
      fl.y += fl.v * dt; fl.x += Math.sin(game.time.elapsed + f) * 12 * dt;
      if (fl.y > H) { fl.y = 236; fl.x = game.random(0, W); }
    }
    if (!running) return;
    for (var i = 4; i < nBeats; i++) {
      if (beatT[i] > songT) break;
      if (tState[i] === 0 && songT > beatT[i] + GOOD_W) missTarget(i);
    }
    if (!demoMode && !over && stopT <= 0 && !stopFrom && songT >= beatT[nBeats - 1] + GOOD_W + 0.05) finish(misses < MAX_MISS);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(misses < MAX_MISS);
  }

  // ---- 描画(線だけ) ----
  function gline(x1, y1, x2, y2, col, w) {
    var ww = w || 3;
    game.draw.line(x1, y1, x2, y2, col + '26', ww * 5);
    game.draw.line(x1, y1, x2, y2, col + '66', ww * 2.2);
    game.draw.line(x1, y1, x2, y2, col, ww);
  }
  function ring(x, y, r, col, w, seg, glow) {
    var n = seg || 18, px = x + r, py = y;
    for (var i = 1; i <= n; i++) {
      var a = (i / n) * Math.PI * 2, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      if (glow) gline(px, py, nx, ny, col, w); else game.draw.line(px, py, nx, ny, col, w || 2);
      px = nx; py = ny;
    }
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x - 3, y, { size: sz, color: col + '44', bold: true, align: a });
    game.draw.text(str, x + 3, y, { size: sz, color: col + '44', bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function lampXY(s, r) { return { x: s ? RX : LX, y: BASE_Y - (r - camRow) * ROW_H }; }

  function drawWorld() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg1], [0.5, C.bg0], [1, C.bg1]]);
    // 遠くの家並み(線)
    for (var hh = 0; hh < 6; hh++) {
      var hx = hh * 190 - 20, hy = 330 + (hh % 3) * 20;
      game.draw.line(hx, hy + 60, hx, hy, C.blue + '66', 2); game.draw.line(hx, hy, hx + 70, hy - 40, C.blue + '66', 2);
      game.draw.line(hx + 70, hy - 40, hx + 140, hy, C.blue + '66', 2); game.draw.line(hx + 140, hy, hx + 140, hy + 60, C.blue + '66', 2);
    }
    game.draw.rect(CANAL_L, 420, CANAL_R - CANAL_L, H * 0.76 - 420, '#122c48', 0.62);
    var paving = ((camRow * ROW_H) % 82 + 82) % 82;
    for (var slab = 0; slab < 12; slab++) {
      var pavingY = 451 + slab * 82 + paving;
      if (pavingY > H * 0.76 - 36) break;
      for (var bank = 0; bank < 2; bank++) {
        var pavingX = bank ? CANAL_R + 12 : 37;
        game.draw.rect(pavingX, pavingY, 365, 31, '#14243b', 0.8);
        game.draw.line(pavingX, pavingY + 2, pavingX + 361, pavingY + 2, '#6b869e', 3, 0.5);
        game.draw.line(pavingX + 98 + slab % 2 * 44, pavingY + 4, pavingX + 98 + slab % 2 * 44, pavingY + 30, '#294259', 4);
      }
    }
    // 運河の岸(拍で少し明るく)
    var edge = beatPulse > 0.5 ? C.white : C.cyan;
    gline(CANAL_L, 230, CANAL_L, H * 0.76, edge, 3);
    gline(CANAL_R, 230, CANAL_R, H * 0.76, edge, 3);
    // 凍りかけの水面: さざ波と氷のかけら
    var off = (camRow * ROW_H) % 90;
    for (var w = 0; w < 18; w++) {
      var wy = 250 + w * 90 + off;
      if (wy > H * 0.755) continue;
      var wx = CANAL_L + 30 + ((w * 53) % 150);
      game.draw.line(wx, wy, wx + 40, wy, C.blue + '88', 2);
    }
    for (var f = 0; f < floes.length; f++) {
      var fo = floes[f], fy = BASE_Y - (fo.wr - camRow) * ROW_H * 0.5;
      fy = ((fy % 1300) + 1300) % 1300 + 250;
      if (fy > H * 0.75) continue;
      var sz = fo.s;
      game.draw.line(fo.x - sz, fy, fo.x - sz / 2, fy - sz * 0.6, C.white + '88', 2);
      game.draw.line(fo.x - sz / 2, fy - sz * 0.6, fo.x + sz / 2, fy - sz * 0.6, C.white + '88', 2);
      game.draw.line(fo.x + sz / 2, fy - sz * 0.6, fo.x + sz, fy, C.white + '88', 2);
      game.draw.line(fo.x + sz, fy, fo.x - sz, fy, C.white + '88', 2);
    }
    // 街灯(灯ったもの / 消えたまま / まだ)
    var r0 = Math.floor(camRow) - 2, r1 = Math.floor(camRow) + 4;
    for (var r = r0; r <= r1; r++) {
      for (var s = 0; s < 2; s++) {
        var status = lamps[s + '_' + r];
        var point = lampXY(s, r);
        if (status === 'lit' && point.y > 370 && point.y < H * 0.75) {
          for (var ripple = 0; ripple < 4; ripple++) {
            var rx = (s ? CANAL_R - 34 : CANAL_L + 34) + Math.sin(t * 3 + ripple) * 9;
            game.draw.line(rx - 19, point.y + ripple * 13, rx + 19, point.y + ripple * 13, C.amber, 3, 0.38 - ripple * 0.07);
          }
        }
        drawLamp(s, r, status);
      }
    }
    // 雪
    for (var k = 0; k < flakes.length; k++) {
      var fl = flakes[k];
      game.draw.line(fl.x, fl.y, fl.x + 2, fl.y + fl.l * 0.4, C.white + 'aa', 2);
    }
  }

  function drawLamp(s, r, st) {
    var p = lampXY(s, r);
    if (p.y < 380 || p.y > H * 0.755) return;
    var col = st === 'lit' ? C.amber : st === 'out' ? C.gray : C.dim;
    var x = p.x, y = p.y, top = y - LANT;
    gline(x, y, x, top + 26, col, 3);
    gline(x - 24, y, x + 24, y, col, 3);
    // ランタン(六角の枠)
    gline(x - 18, top + 26, x + 18, top + 26, col, 2);
    gline(x - 18, top + 26, x - 24, top - 4, col, 2);
    gline(x + 18, top + 26, x + 24, top - 4, col, 2);
    gline(x - 24, top - 4, x - 12, top - 22, col, 2);
    gline(x + 24, top - 4, x + 12, top - 22, col, 2);
    gline(x - 12, top - 22, x + 12, top - 22, col, 2);
    if (st === 'lit') {
      var pr = 34 + beatPulse * 6;
      ring(x, top, pr, C.amber + '88', 2, 16);
      ring(x, top, pr + 22, C.amber + '44', 2, 18);
      // 水面に映る灯り
      var rx = s ? CANAL_R - 50 : CANAL_L + 50;
      for (var d = 0; d < 4; d++) game.draw.line(rx - 26 + d * 4, y - 50 + d * 26, rx + 26 - d * 4, y - 50 + d * 26, C.amber + '77', 2);
    } else if (st === 'out') {
      game.draw.line(x - 10, top - 8, x + 10, top + 12, C.red + 'aa', 3);
      game.draw.line(x + 10, top - 8, x - 10, top + 12, C.red + 'aa', 3);
    }
  }

  // 次に向かう的(光のとまる街灯)
  function pendingTarget() {
    for (var i = 4; i < nBeats; i++) if (tState[i] === 0) return i;
    return -1;
  }

  function drawLight() {
    if (!running && !demoMode) return;
    var t = game.time.elapsed;
    var i = Math.max(3, beatN);
    var pending = pendingTarget();
    var at = pending >= 0 ? path[pending] : null;
    if (beatN < 3) at = path[3];
    if (over && won) {
      var p0 = lampXY(path[nBeats - 1].s, path[nBeats - 1].r);
      var up = (OUTRO - outroT) * 700;
      ring(p0.x, p0.y - LANT - up, 20 + (OUTRO - outroT) * 30, C.amber, 3, 10, true);
      return;
    }
    if (!at) return;
    var to = lampXY(at.s, at.r);
    var x = to.x, y = to.y - LANT;
    if (hopT > 0 && i >= 3 && pending === i + 1) {
      var fromP = path[i];
      var fp = lampXY(fromP.s, fromP.r);
      var k = 1 - hopT / 0.14;
      var hx = fp.x + (to.x - fp.x) * k, hy = (fp.y - LANT) + (y - (fp.y - LANT)) * k - Math.sin(k * Math.PI) * 120;
      gline(fp.x, fp.y - LANT, hx, hy, C.amber, 2);
      x = hx; y = hy;
    }
    var spin = t * 5;
    ring(x, y, 14, C.white, 3, 10, true);
    ring(x, y, 24 + Math.sin(t * 12) * 3, C.amber, 2, 12, true);
    for (var s = 0; s < 6; s++) {
      var a = spin + s * Math.PI / 3;
      gline(x + Math.cos(a) * 30, y + Math.sin(a) * 30, x + Math.cos(a) * 46, y + Math.sin(a) * 46, C.amber, 2);
    }
    // 拍の頭で閉じる輪(的の予告)
    if (pending >= 0 && beatN >= 3) {
      var until = beatT[pending] + FLICK_LAG - songT;
      var rr = 50 + 110 * Math.max(0, Math.min(1, until / (60 / beatBpm[pending])));
      ring(to.x, to.y - LANT, rr, C.white + 'cc', 3, 22);
    }
  }

  function drawLamplighter() {
    var t = game.time.elapsed;
    var sv = lpS(), rv = lpR();
    var side = sv < 0.5 ? 0 : 1;
    var bx = LX + (RX - LX) * sv + (side ? -78 : 78);
    var by = BASE_Y - (rv - camRow) * ROW_H;
    var air = lp.mt < 1 ? Math.sin(Math.min(1, lp.mt) * Math.PI) * (lp.kind === 'slip' ? 30 : 90) : 0;
    var frozen = stopT > 0;
    var art = air > 4 ? LL_LEAP : (Math.floor(t * 4) % 2 ? LL_A : LL_B);
    var px = frozen ? 10 : 8;
    // 足もとの影(線)
    game.draw.line(bx - 40, by + 4, bx + 40, by + 4, C.cyan + '55', 3);
    game.draw.sprite(art, frozen ? LL_HIT : LL_PAL, bx, by - 52 - air, px, { anchor: 'center', flipX: lp.face < 0 });
    // 点灯棒(先に小さな火)
    var dirx = side ? 1 : -1;
    var hx = bx + dirx * 20, hy = by - 70 - air;
    var tx = bx + dirx * 70, ty = by - 170 - air;
    gline(hx, hy, tx, ty, C.white, 2);
    ring(tx, ty, 6 + beatPulse * 3, C.amber, 2, 8);
    if (frozen) ring(bx, by - 52, 90, C.red, 3, 18, true);
  }

  // ---- 親指ゾーン: 羅針(向きの矢印) + メトロノーム + 段の灯 ----
  function drawConsole() {
    var t = game.time.elapsed;
    gline(40, H * 0.76, W - 40, H * 0.76, C.cyan, 2);
    var k = pendingTarget();
    var want = k >= 4 && (beatN >= 3 || demoMode) ? dirOf(path[k - 1], path[k]) : '';
    if (state === S.PLAYING && !over) {
      var prompt = !want ? '灯りを追ってフリック' : Math.abs(songT - FLICK_LAG - beatT[k]) <= GOOD_W ? '今！ ' + DIR_NAMES[want] + 'へ' : '輪が縮んだら ' + DIR_NAMES[want] + 'へ';
      txt(prompt, COMP_X, H * 0.785, 44, C.white);
    }
    var dirs = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];
    for (var d = 0; d < 4; d++) {
      var dd = dirs[d], on = dd[0] === want;
      var cx = COMP_X + dd[1] * 120, cy = COMP_Y + dd[2] * 120;
      var col = on ? C.amber : C.dim;
      var px = -dd[2], py = dd[1];            // 矢の横向き
      var tipX = cx + dd[1] * 40, tipY = cy + dd[2] * 40;
      if (on) { gline(cx - px * 40 - dd[1] * 10, cy - py * 40 - dd[2] * 10, tipX, tipY, col, 4); gline(cx + px * 40 - dd[1] * 10, cy + py * 40 - dd[2] * 10, tipX, tipY, col, 4); }
      else { game.draw.line(cx - px * 40 - dd[1] * 10, cy - py * 40 - dd[2] * 10, tipX, tipY, col, 3); game.draw.line(cx + px * 40 - dd[1] * 10, cy + py * 40 - dd[2] * 10, tipX, tipY, col, 3); }
    }
    ring(COMP_X, COMP_Y, 46 + beatPulse * 10, beatPulse > 0.5 ? C.white : C.cyan, 3, 16, beatPulse > 0.5);
    // メトロノーム(拍ごとに振れる)
    var mx = 150, my = COMP_Y + 120;
    var sw = swing * (0.45 - curBeatFrac() * 0.9);      // 拍の頭で端に届く
    gline(mx - 60, my, mx + 60, my, C.cyan, 2);
    gline(mx - 60, my, mx - 20, my - 230, C.cyan, 2);
    gline(mx + 60, my, mx + 20, my - 230, C.cyan, 2);
    gline(mx, my - 20, mx + Math.sin(sw) * 200, my - 20 - Math.cos(sw) * 200, C.amber, 3);
    // 段の灯(4つ) + テンポの数字
    var cur = beatN >= 0 ? beatStage[Math.max(0, beatN)] : -1;
    for (var s = 0; s < 4; s++) {
      var sx = W - 250 + s * 60, sy = COMP_Y - 110;
      var blink = announceStage === s && stageFlash > 0 && Math.floor(t * 14) % 2 === 0;
      var col2 = s <= cur ? C.amber : blink ? C.white : C.dim;
      ring(sx, sy, 20, col2, 3, 10, s <= cur || blink);
    }
    var bpmNow = beatN >= 0 ? beatBpm[Math.max(0, beatN)] : BPMS[0];
    txt('' + bpmNow, W - 160, COMP_Y + 10, 72, C.amber);
    // 拍の点(4つ)
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) ring(W - 250 + b * 60, COMP_Y + 120, 12, b === inBar ? C.white : C.dim, 3, 8, b === inBar);
  }

  function drawHud(showPlay) {
    gline(0, 228, W, 228, C.cyan, 2);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 64, 50, C.cyan, 'left');
    txt('BEST ' + prevBest, 40, 128, 32, C.amber, 'left');
    var total = nBeats - 4;
    txt(lit + ' / ' + total, W - 40, 64, 50, C.amber, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 56, my = 140;
      var col = m < misses ? C.red : C.dim;
      game.draw.line(mx - 16, my, mx + 16, my, col, 3); game.draw.line(mx, my - 16, mx, my + 16, col, 3);
      game.draw.line(mx - 11, my - 11, mx + 11, my + 11, col, 3); game.draw.line(mx + 11, my - 11, mx - 11, my + 11, col, 3);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 196, 34, C.cyan);
    // 進み具合(街灯の数の線)
    var pw = (W - 80) * Math.min(1, (lit + misses) / total);
    game.draw.line(40, 214, 40 + pw, 214, C.amber, 4);
  }

  function drawScene() {
    drawWorld();
    drawLight();
    drawLamplighter();
    drawConsole();
    if (judgeT > 0) txt(judgeW, W / 2, Math.round(H * 0.42), 72, judgeC);
  }

  // ---- ATTRACT: 光を拍の頭ごとに弾いて追い、6回目だけ逆に弾いて見失う ----
  var demo = { t: 0, press: 0, dir: '' };
  function demoLen() { var t = 0; for (var g = 0; g < DEMO_SCHED.length; g++) t += DEMO_SCHED[g][1] * 60 / DEMO_SCHED[g][0]; return t + 0.6; }
  var DEMO_LEN = demoLen();
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; demo.dir = ''; }
    for (var i = 4; i < nBeats; i++) {
      if (tState[i] !== 0) continue;
      if (songT >= beatT[i] + FLICK_LAG - 0.005 && songT < beatT[i] + 0.08) {
        var want = dirOf(path[i - 1], path[i]);
        var dir = i === 9 ? (want === 'up' ? 'down' : want === 'left' ? 'right' : 'left') : want;
        demo.dir = dir; demo.press = 0.16;
        flick(dir);
      }
      break;
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }
  function demoHand() {
    var dx = 0, dy = 0;
    if (demo.dir === 'up') dy = -1; else if (demo.dir === 'down') dy = 1; else if (demo.dir === 'left') dx = -1; else if (demo.dir === 'right') dx = 1;
    var k = demo.press > 0 ? 1 - demo.press / 0.16 : 0;
    return { x: COMP_X + dx * 130 * k, y: COMP_Y + dy * 130 * k + 20, press: demo.press > 0 };
  }

  // ---- 入力: 弾いた向き(指が60px動いた瞬間に発火) ----
  var touch = null;
  function fire(dir, x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return 'none';
    return flick(dir);
  }
  function sparkCol(r) { return r === 'hit' ? C.amber : r === 'wrong' ? C.red : C.dim; }
  function dirFrom(dx, dy) { return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || y < 230) return;
    touch = { x0: x, y0: y, fired: false };
    game.audio.tone(880, 0.03, { wave: 'triangle', volume: 0.03 });
  });
  game.onMove(function (x, y) {
    if (!touch || touch.fired) return;
    var dx = x - touch.x0, dy = y - touch.y0;
    if (dx * dx + dy * dy >= 60 * 60) {
      touch.fired = true;
      var r = fire(dirFrom(dx, dy), x, y);
      game.fx.burst(x, y, { color: sparkCol(r), count: r === 'hit' ? 6 : 3, speed: 150 });
    }
  });
  game.onRelease(function (x, y) {
    if (!touch) return;
    if (!touch.fired) {
      var dx = x - touch.x0, dy = y - touch.y0;
      if (dx * dx + dy * dy >= 28 * 28) game.fx.burst(x, y, { color: sparkCol(fire(dirFrom(dx, dy), x, y)), count: 4, speed: 150 });
      else if (state === S.PLAYING) game.fx.burst(x, y, { color: C.dim, count: 3, speed: 70 });
    }
    touch = null;
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      drawHud(false);
      var hd = demoHand();
      game.draw.hand(hd.x, hd.y, { press: hd.press, scale: 14 });
      txt(TITLE, W / 2, 84 + Math.sin(t * 3) * 4, 88, C.amber);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 38, C.cyan);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, MSG_Y, 52, C.amber);
      else txt('TAP TO START', W / 2, MSG_Y, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 820, C.bg0, 0.9);
      gline(70, 300, W - 70, 300, C.cyan, 2); gline(70, 1120, W - 70, 1120, C.cyan, 2);
      gline(70, 300, 70, 1120, C.cyan, 2); gline(W - 70, 300, W - 70, 1120, C.cyan, 2);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 100, won ? C.amber : C.red);
      txt('SCORE ' + score, W / 2, 520, 64, C.white);
      txt(lit + ' / ' + (nBeats - 4), W / 2, 615, 60, C.amber);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 710, 36, C.cyan);
      txt(maxCombo + ' COMBO   ' + topBpm, W / 2, 790, 42, C.cyan);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 885, 60, C.amber);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 885, 46, C.amber);
      if (!won) txt('あと' + Math.max(1, nBeats - 4 - lit - misses) + '灯', W / 2, 975, 56, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1065, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, lit: lit, total: nBeats - 4, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, topBpm: topBpm };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MSG_Y, 120, C.amber);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, MSG_Y, 110, won ? C.amber : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
