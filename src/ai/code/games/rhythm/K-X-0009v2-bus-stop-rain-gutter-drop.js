// K-X-0009v2-bus-stop-rain-gutter-drop.js
// 雨やどりの雨樋鳴らし — バス停の屋根のふちを拍ごとに跳ねて往復する雨粒が、音符の灯った雨樋の真上に着く拍の頭で落として鳴らす。テンポは3段で速まる
// 操作: 画面のどこでも押すと、屋根のふちの雨粒がその場から真下へ落ちる(押した瞬間で判定)。雨粒は拍の頭ごとに隣の雨樋の真上へ跳ね移り、9本の上を左右に往復する。音符が灯って輪が縮んでいく雨樋の真上に着いた拍の頭で押すとPERFECT/GOOD(雨樋がその高さの音で鳴る)。音符の無い雨樋に落とす・拍の合間に落として地面にはねる・音符の拍を見送るとMISS。テンポは 96→116→136 と2回上がる(1拍前にバスのクラクションが鳴り、停留所の札の数字が点滅して予告)
// 終わり: 前奏1小節+6小節(28拍・約15秒・音符17個)を通して MISS 4回以内ならCLEAR(判定点+連続+速い段の倍点)。MISS 5回でGAME OVER
// @mechanic: drop_timing
// @theme: rainy_bus_stop_gutter_chime
// 世界観: 雨の日のバス停の屋根の下で、バスを待つ少年が屋根のふちを跳ねる雨粒を拍ごとに9本の雨樋へ落として鳴らし、だんだん速まる雨音の中でバスが来るまで曲を奏でる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・鳴らせた音符の数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: 80s NEON
// @art-direction: water
var STYLE = { bg: ['#05021a', '#160a3c'], main: ['#00f0ff', '#ff2bd6', '#ffe14a'], accent: ['#ffffff', '#ff7a1a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s NEON: 濃紺〜黒のグラデ + 発光4色(シアン/マゼンタ/イエロー/白)。外周に薄い同色を重ねた疑似グロー、点滅
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], cyan: STYLE.main[0], mag: STYLE.main[1], yel: STYLE.main[2],
    white: STYLE.accent[0], orange: STYLE.accent[1], ink: '#020010', dim: '#2a2a5a', blue: '#3a5aff'
  };

  var TITLE = 'RAIN STOP';
  var STAGE_BPM = [96, 116, 136];
  var STAGE_START = [0, 12, 20];   // 拍で段が変わる(小節の頭)
  var END_BEAT = 28;
  var TIME_LIMIT = 15.6;           // 28拍 = 約15.2秒。放置でも READY 0.8 + 15.6 + 余韻 1.6 = 18秒で終わる
  var PERFECT_W = 0.05, GOOD_W = 0.11, NEAR_W = 0.2;
  var MAX_MISS = 5;
  var HIT_STOP = 0.35;
  var LEAD = 0.05;

  var PIPES = 9;
  var RAIL_Y = 560;
  var PIPE_X = [], PIPE_BOT = [], PIPE_HZ = [];
  var SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];
  for (var pi = 0; pi < PIPES; pi++) { PIPE_X.push(108 + pi * 108); PIPE_BOT.push(1180 - pi * 36); PIPE_HZ.push(SCALE[pi]); }
  var GROUND_Y = 1300;

  // 譜面: 音符の拍(雨粒はその拍に往復の位置の雨樋へ着く)
  var CHART = [4, 6, 8, 10, 12, 13, 15, 16, 18, 19, 20, 21, 23, 24, 26, 27, 28];
  var DEMO_CHART = [2, 4, 5, 7];
  var DEMO_WRONG = 8;              // デモは音符の無い拍でも落としてしまう
  var BASS = [['A2', 'A2', 'E3', 'A2'], ['F2', 'F2', 'C3', 'F2'], ['C3', 'C3', 'G2', 'C3'], ['G2', 'G2', 'D3', 'G2']];
  var ARP = [['A4', 'C5', 'E5', 'C5'], ['F4', 'A4', 'C5', 'A4'], ['E4', 'G4', 'C5', 'G4'], ['D4', 'G4', 'B4', 'G4']];

  // ---- スプライト ----
  var DROP = ['...w...', '..www..', '.wwwww.', 'wwkwkww', 'wwwwwww', 'wwwmwww', '.wwwww.', '..www..'];
  var DROP_FALL = ['...w...', '...w...', '..www..', '.wwwww.', 'wwkwkww', 'wwwwwww', '.wwwww.', '..www..'];
  var DROP_PAL = { w: '#9ff8ff', k: '#020010', m: '#ff2bd6' };
  var BOY = [
    '....yyyy....', '...yyyyyy...', '..yyyyyyyy..', '..ssssssss..', '..skssskss..', '..ssssssss..', '...ssmmss...',
    '..yyyyyyyy..', '.yyyyyyyyyy.', 'syyyyyyyyyys', '.yyyyyyyyyy.', '..yyyyyyyy..', '..bb....bb..', '..bb....bb..'
  ];
  var BOY_UP = ['s...yyyy...s', 's..yyyyyy..s', 'syyyyyyyyyys', '..ssssssss..', '..skssskss..', '..ssssssss..', '...smmmms...',
    '..yyyyyyyy..', '..yyyyyyyy..', '..yyyyyyyy..', '..yyyyyyyy..', '..yyyyyyyy..', '..bb....bb..', '..bb....bb..'];
  var BOY_OOPS = BOY.slice(0, 4).concat(['..skkskkss..', '..ssssssss..', '...smmmms...']).concat(BOY.slice(7));
  var BOY_PAL = { y: '#ffe14a', s: '#ffd0b0', k: '#020010', m: '#ff2bd6', b: '#3a5aff' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, notes, BEAT_T, running, songT, beatN, schedBar, readyT, beatPulse, stage, warnT, warnStage;
  var falls, stopT, stopFx, judgeW, judgeT, judgeX, judgeY, oopsT, happyT, coolT, popT, pipeRing;
  var score, perfects, goods, misses, hits, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pingpong(b) { var m = ((b % 16) + 16) % 16; return m <= 8 ? m : 16 - m; }
  function stageOf(b) { if (demoMode) return 0; return b >= STAGE_START[2] ? 2 : b >= STAGE_START[1] ? 1 : 0; }
  function spbOf(b) { return 60 / STAGE_BPM[stageOf(b)]; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var ch = demoMode ? DEMO_CHART : CHART;
    notes = [];
    BEAT_T = [0];
    for (var b = 0; b < 34; b++) BEAT_T.push(BEAT_T[b] + spbOf(b));
    for (var i = 0; i < ch.length; i++) notes.push({ b: ch[i], pipe: pingpong(ch[i]), res: '' });
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; stage = 0; warnT = 0; warnStage = 0;
    falls = []; stopT = 0; stopFx = null;
    judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = 440; oopsT = 0; happyT = 0; coolT = 0; popT = 0;
    pipeRing = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    score = 0; perfects = 0; goods = 0; misses = 0; hits = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // 小数の拍位置(拍クロックから)
  function songBeats() {
    if (beatN < 0) return songT / spbOf(0);
    return beatN + (songT - BEAT_T[beatN]) / spbOf(beatN);
  }

  // ---- 伴奏(1小節ずつ、その段のテンポで) ----
  function playBar(bar) {
    if (demoMode || over) return;
    var b0 = bar * 4;
    var bpm = STAGE_BPM[stageOf(b0)];
    if (b0 >= END_BEAT) {
      game.audio.melody([['A4', 1], ['E5', 1], ['A5', 2]], { tempo: bpm, wave: 'square', volume: 0.05, bass: [['A2', 4]], bassWave: 'sawtooth', bassVolume: 0.05 });
      return;
    }
    var mel = [], bass = [];
    var a = ARP[bar % 4], bs = BASS[bar % 4];
    for (var i = 0; i < 4; i++) { mel.push([a[i], 0.5]); mel.push([bar === 0 ? 'R' : a[(i + 2) % 4], 0.5]); }
    for (var j = 0; j < 4; j++) bass.push([bs[j], 1]);
    game.audio.melody(mel, { tempo: bpm, wave: 'square', volume: 0.035, bass: bass, bassWave: 'sawtooth', bassVolume: 0.05 });
  }

  // ---- 拍クロック(1本だけ。段ごとに1拍の長さが縮む) ----
  function onBeat(n) {
    beatPulse = 1;
    stage = stageOf(n);
    if (over || n > END_BEAT) return;
    sfx(n % 4 === 0 ? 1800 : 1400, 0.025, { wave: 'square', volume: n % 4 === 0 ? 0.03 : 0.018 });
    // テンポが上がる1拍前: クラクション + 札の数字が点滅
    if (!demoMode && (n === STAGE_START[1] - 1 || n === STAGE_START[2] - 1)) {
      warnT = 1.2; warnStage = n === STAGE_START[1] - 1 ? 1 : 2;
      sfx(392, 0.14, { wave: 'square', volume: 0.07 });
      sfx(330, 0.2, { wave: 'square', volume: 0.06 });
    }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < 8 && songT >= BEAT_T[schedBar * 4] - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= BEAT_T[beatN + 1]) { beatN++; onBeat(beatN); }
  }

  function dropPos() {
    var sb = Math.max(0, songBeats());
    var b0 = Math.floor(sb), f = sb - b0;
    var p0 = pingpong(b0), p1 = pingpong(b0 + 1);
    var u = f * f * (3 - 2 * f);
    return { x: PIPE_X[p0] + (PIPE_X[p1] - PIPE_X[p0]) * u, y: RAIL_Y - 24 - Math.sin(Math.PI * f) * 70, f: f };
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = x; judgeY = y; }

  function hit(nt, perfect) {
    nt.res = 'ok';
    hits++; combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    var pts = ((perfect ? 100 : 50) + combo * 10) * (1 + stageOf(nt.b) * 0.5);
    score += Math.round(pts);
    happyT = 0.35; pipeRing[nt.pipe] = 0.5;
    var x = PIPE_X[nt.pipe];
    say(perfect ? 'PERFECT' : 'GOOD', x, 420);
    sfx(PIPE_HZ[nt.pipe], 0.45, { wave: 'triangle', volume: 0.2 });
    sfx(PIPE_HZ[nt.pipe] * 2, 0.2, { wave: 'sine', volume: 0.06 });
    if (perfect) sfx(PIPE_HZ[nt.pipe] * 3, 0.055, { wave: 'sine', volume: 0.026 });
    game.fx.burst(x, PIPE_BOT[nt.pipe] + 20, { color: C.cyan, count: perfect ? 12 : 7, speed: 300 });
    if (!demoMode) game.feedback.good(x, RAIL_Y, { text: null, color: C.yel, count: 5, volume: 0.06 });
    if (!demoMode && !milestone && hits >= 9) {
      milestone = true;
      game.audio.play('se_milestone', 0.35);
      game.fx.popup(hits + ' / ' + notes.length, W / 2, 330, { color: C.mag, size: 72 });
    }
    if (!demoMode && !comboMile && combo >= 8) {
      comboMile = true;
      game.audio.play('se_powerup', 0.3);
      game.fx.popup('COMBO x' + combo, W / 2, 400, { color: C.yel, size: 64 });
    }
  }

  function miss(x, y, why) {
    misses++; combo = 0;
    stopT = HIT_STOP; stopFx = { x: x, y: y }; oopsT = 0.7;
    say('MISS', x, 420);
    if (why === 'skip') sfx(220, 0.25, { wave: 'triangle', volume: 0.07, slide: -120 });
    else if (why === 'wrong') sfx(150, 0.3, { wave: 'sawtooth', volume: 0.07, slide: 20 });
    else sfx(120, 0.18, { wave: 'square', volume: 0.07, slide: -40 });
  }

  // ---- 雨粒を落とす(入力の本体。ゴーストも同じ関数を呼ぶ) ----
  function release() {
    if (!running || over || coolT > 0) return 'none';
    coolT = 0.12;
    var dp = dropPos();
    falls.push({ x: dp.x, y: dp.y, vy: 400, t: 0 });
    popT = 0.15;
    var sb = songBeats();
    var nb = Math.round(sb);
    if (nb < 0) nb = 0;
    var d = songT - BEAT_T[nb];
    var nt = null;
    for (var i = 0; i < notes.length; i++) if (notes[i].b === nb && !notes[i].res) nt = notes[i];
    if (nt && Math.abs(d) <= GOOD_W) { hit(nt, Math.abs(d) <= PERFECT_W); return 'ok'; }
    if (nt && Math.abs(d) <= NEAR_W) { nt.res = 'miss'; miss(dp.x, GROUND_Y, 'late'); return 'miss'; }
    if (Math.abs(d) <= GOOD_W) { var p = pingpong(nb); sfx(PIPE_HZ[p] * 0.94, 0.3, { wave: 'sawtooth', volume: 0.05 }); miss(PIPE_X[p], PIPE_BOT[p], 'wrong'); return 'miss'; }
    miss(dp.x, GROUND_Y, 'splash');
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 400 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      game.fx.flash('#ffffff', 0.2);
      for (var i = 0; i < 9; i++) game.fx.burst(PIPE_X[i], PIPE_BOT[i], { color: [C.cyan, C.mag, C.yel][i % 3], count: 14, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (happyT > 0) happyT -= dt;
    if (coolT > 0) coolT -= dt;
    if (popT > 0) popT -= dt;
    if (warnT > 0) warnT -= dt;
    for (var r = 0; r < PIPES; r++) if (pipeRing[r] > 0) pipeRing[r] -= dt;
    for (var f = falls.length - 1; f >= 0; f--) {
      var fl = falls[f];
      fl.t += dt; fl.vy += 2600 * dt; fl.y += fl.vy * dt;
      if (fl.y > GROUND_Y || fl.t > 1) falls.splice(f, 1);
    }
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(stopFx.x, stopFx.y, { text: null, shake: 9 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < notes.length; i++) {
      var nt = notes[i];
      if (!nt.res && songT > BEAT_T[nt.b] + GOOD_W) { nt.res = 'miss'; miss(PIPE_X[nt.pipe], RAIL_Y + 40, 'skip'); }
    }
    if (!demoMode && songT >= BEAT_T[END_BEAT] + GOOD_W + 0.08) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画(疑似グロー) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function neon(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, col, w * 3);
    game.draw.line(x1, y1, x2, y2, C.bg0, w * 2);
    game.draw.line(x1, y1, x2, y2, col, w);
  }
  function glowDot(x, y, r, col) {
    game.draw.circle(x, y, r * 2.2, col, 0.12);
    game.draw.circle(x, y, r * 1.5, col, 0.25);
    game.draw.circle(x, y, r, col);
  }

  function drawStreet() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.3, C.bg1], [0.68, C.bg0], [1, C.ink]]);
    // 遠景のビル窓
    for (var b = 0; b < 8; b++) {
      var bx = b * 140 + 10, bh = 120 + (b * 53) % 140;
      game.draw.rect(bx, 470 - bh, 120, bh, '#0c0830');
      for (var w = 0; w < 3; w++) {
        var on = Math.floor(t * 0.7 + b * 3 + w) % 4 !== 0;
        game.draw.rect(bx + 16 + w * 34, 470 - bh + 24, 18, 14, on ? C.yel : C.dim, on ? 0.6 : 1);
      }
    }
    for (var pane = 0; pane < 3; pane++) {
      var paneX = pane * 360;
      game.draw.rect(paneX + 16, 542, 328, GROUND_Y - 542, '#353d68', 0.26);
      game.draw.line(paneX + 25, 1000, paneX + 280, 730, '#9ab3e0', 5, 0.2);
      game.draw.line(paneX + 346, 540, paneX + 346, GROUND_Y, '#66608c', 8);
    }
    // 雨すじ(段が上がるほど多く速く)
    var n = 26 + stage * 14, sp = 900 + stage * 400;
    for (var i = 0; i < n; i++) {
      var rx = (i * 83 + Math.floor(i / 3) * 29) % W;
      var ry = (i * 211 + t * sp) % 1500 + 230;
      game.draw.line(rx, ry, rx - 10, ry + 46, C.cyan, 2);
    }
    // 地面と水たまり
    game.draw.rect(0, GROUND_Y, W, H - GROUND_Y, '#08041e');
    neon(0, GROUND_Y, W, GROUND_Y, C.mag, 3);
    for (var p = 0; p < PIPES; p++) {
      var rr = pipeRing[p] > 0 ? (0.5 - pipeRing[p]) * 160 : 0;
      game.draw.rect(PIPE_X[p] - 44, GROUND_Y + 16, 88, 10, C.cyan, 0.3);
      if (rr > 0) { game.draw.rect(PIPE_X[p] - 30 - rr, GROUND_Y + 12, 60 + rr * 2, 4, C.cyan, 0.8); }
    }
    // 道路の反射とバス(最後の段で近づく)
    for (var l = 0; l < 6; l++) game.draw.rect(((l * 220 - t * 160) % 1320) - 120, 1560, 120, 10, C.yel, 0.5);
    var busK = demoMode ? 0 : clamp((songT - BEAT_T[STAGE_START[2]]) / (BEAT_T[END_BEAT] - BEAT_T[STAGE_START[2]]), 0, 1);
    if (!demoMode && running && songT > BEAT_T[STAGE_START[2]] - 0.5) {
      var bx2 = -520 + busK * 520;
      game.draw.rect(bx2, 1620, 520, 160, '#120a3a');
      neon(bx2, 1620, bx2 + 520, 1620, C.orange, 3);
      neon(bx2 + 520, 1620, bx2 + 520, 1780, C.orange, 3);
      for (var wi = 0; wi < 4; wi++) game.draw.rect(bx2 + 30 + wi * 120, 1650, 90, 60, C.yel, 0.5);
      game.draw.rect(bx2 + 20, 1735, 492, 14, C.orange, 0.6);
      for (var wheel = 0; wheel < 2; wheel++) {
        game.draw.circle(bx2 + 113 + wheel * 280, 1772, 28, C.ink);
        game.draw.circle(bx2 + 113 + wheel * 280, 1772, 10, '#726884');
      }
      glowDot(bx2 + 510, 1750, 16, C.white);
    }
  }

  function drawShelter() {
    var t = game.time.elapsed;
    // 屋根
    game.draw.rect(0, 470, W, 70, '#100838');
    neon(0, 470, W, 470, C.mag, 4);
    neon(0, 540, W, 540, C.mag, 4);
    // 雨樋(9本・長さで音の高さ)
    var nxt = null, nxt2 = null;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].res) continue;
      if (!nxt) nxt = notes[i]; else if (!nxt2) { nxt2 = notes[i]; break; }
    }
    for (var p = 0; p < PIPES; p++) {
      var x = PIPE_X[p];
      var isNext = nxt && nxt.pipe === p && running;
      var col = isNext ? C.yel : C.cyan;
      var flash = stopT > 0 && stopFx && Math.abs(stopFx.x - x) < 2 && stopFx.y < GROUND_Y;
      if (flash) col = C.white;
      neon(x - 22, RAIL_Y, x - 22, PIPE_BOT[p], col, flash ? 5 : 3);
      neon(x + 22, RAIL_Y, x + 22, PIPE_BOT[p], col, flash ? 5 : 3);
      neon(x - 30, PIPE_BOT[p], x + 30, PIPE_BOT[p], col, 3);
      if (pipeRing[p] > 0) game.draw.rect(x - 18, RAIL_Y, 36, PIPE_BOT[p] - RAIL_Y, C.yel, pipeRing[p]);
      // 音符(次=明るく、その次=うすく)
      if (isNext || (nxt2 && nxt2.pipe === p && running)) {
        var a = isNext ? 1 : 0.35;
        var ny = RAIL_Y + 90 + Math.sin(t * 6 + p) * 6;
        game.draw.circle(x - 6, ny + 26, 18, C.yel, a);
        game.draw.rect(x + 8, ny - 30, 6, 56, C.yel, a);
        game.draw.rect(x + 8, ny - 30, 22, 8, C.yel, a);
      }
    }
    if (state === S.PLAYING && !over) {
      var onBeat = nxt && running && Math.abs(BEAT_T[nxt.b] - songT) <= GOOD_W;
      txt(onBeat ? '今！ タップして落とす' : '光る雨樋の真上でタップ', W / 2, H - 42, 44, onBeat ? C.yel : C.white);
    }
    // 次の音符へ縮む輪(閉じる瞬間が拍の頭)
    if (nxt && running) {
      var k = clamp((BEAT_T[nxt.b] - songT) / (2 * spbOf(nxt.b)), 0, 1);
      var rr = 44 + k * 120;
      for (var s = 0; s < 20; s++) {
        var ang = s / 20 * Math.PI * 2;
        game.draw.circle(PIPE_X[nxt.pipe] + Math.cos(ang) * rr, RAIL_Y - 24 + Math.sin(ang) * rr * 0.6, 5, k < 0.12 ? C.white : C.yel);
      }
    }
  }

  function drawDropAndBoy() {
    var t = game.time.elapsed;
    // 落ちていく雨粒
    for (var f = 0; f < falls.length; f++) game.draw.sprite(DROP_FALL, DROP_PAL, falls[f].x, falls[f].y, 7, { anchor: 'center' });
    // 失敗の瞬間(白く拡大)
    if (stopT > 0 && stopFx) {
      game.draw.circle(stopFx.x, stopFx.y, 60, C.white, 0.3);
      game.draw.sprite(DROP, { w: '#ffffff', k: '#020010', m: '#ffffff' }, stopFx.x, stopFx.y, 14, { anchor: 'center' });
    }
    // 屋根のふちを跳ねる雨粒(主役)
    if (running || demoMode) {
      var dp = dropPos();
      var sc = popT > 0 ? 9 * (1 - popT / 0.15) + 3 : 12;
      glowDot(dp.x, dp.y, 30, C.cyan);
      game.draw.sprite(DROP, DROP_PAL, dp.x, dp.y, sc, { anchor: 'center' });
    }
    // 拍の灯(屋根の上)
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var on = running && inBar === b;
      glowDot(420 + b * 80, 500, on ? 14 + beatPulse * 6 : 9, on ? (b === 0 ? C.mag : C.white) : C.dim);
    }
    // 少年(ベンチ)と停留所の札
    var art = oopsT > 0 ? BOY_OOPS : happyT > 0 ? BOY_UP : BOY;
    var bob = stopT > 0 ? 0 : beatPulse * 10;
    game.draw.rect(760, 1380, 260, 20, C.dim);
    neon(760, 1380, 1020, 1380, C.mag, 2);
    game.draw.sprite(art, BOY_PAL, 890, 1300 - bob, 12, { anchor: 'center' });
    // 傘(閉じて持つ)
    game.draw.line(970, 1250 - bob, 990, 1390, C.mag, 6);
    game.draw.rect(960, 1240 - bob, 22, 30, C.mag);
    // 停留所の札(テンポの数字)
    var bpm = STAGE_BPM[warnT > 0 ? warnStage : stage];
    neon(150, 1310, 150, 1480, C.white, 3);
    var blink = warnT > 0 && Math.floor(t * 10) % 2 === 0;
    game.draw.circle(150, 1300, 86, blink ? C.yel : C.mag, blink ? 0.5 : 0.3);
    game.draw.circle(150, 1300, 70, C.bg0);
    txt('' + bpm, 150, 1320, 54, blink ? C.yel : C.white);
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, C.ink], [1, C.bg1]]);
    neon(0, 226, W, 226, C.cyan, 3);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 78, 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 140, 30, C.yel, 'left');
    txt(hits + ' / ' + notes.length, W - 40, 78, 46, C.cyan, 'right');
    for (var m = 0; m < MAX_MISS; m++) glowDot(W - 60 - m * 50, 150, 12, m < MAX_MISS - misses ? C.mag : C.dim);
    if (combo >= 3) txt('COMBO x' + combo, W / 2, 200, 32, C.yel);
  }

  function drawScene() {
    drawStreet();
    drawShelter();
    drawDropAndBoy();
    if (judgeT > 0) txt(judgeW, judgeX < 200 ? 200 : judgeX > 880 ? 880 : judgeX, judgeY, 60, judgeW === 'MISS' ? C.mag : judgeW === 'PERFECT' ? C.yel : C.cyan);
  }

  // ---- ATTRACT: 音符の雨樋に着いた拍で落として鳴らし、最後に音符の無い雨樋へ落としてMISS ----
  var demo = { t: 0, p: 0, i: 0 };
  var DEMO_CYC = 0;
  function stepDemo(dt) {
    demo.t += dt;
    if (!DEMO_CYC) DEMO_CYC = 10 * 60 / STAGE_BPM[0] + 0.6;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.p = 0; }
    var want = demo.i < notes.length ? notes[demo.i].b : (demo.i === notes.length ? DEMO_WRONG : -1);
    if (want >= 0 && songT >= BEAT_T[want]) {
      if (demo.i < notes.length && notes[demo.i].res) demo.i++;
      else { release(); demo.p = 0.15; demo.i++; }
    }
    if (demo.p > 0) demo.p -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var r = release();
    if (r === 'none') game.audio.tone(200, 0.03, { wave: 'square', volume: 0.03 });
    else game.fx.burst(x, y, { color: C.cyan, count: 3, speed: 90 });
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
      game.draw.hand(540, 1700 + (demo.p > 0 ? 0 : -30), { press: demo.p > 0, scale: 15 });
      txt(TITLE, W / 2, 90 + Math.sin(t * 3) * 4, 96, C.mag);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 36, C.cyan);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 44, C.yel);
      else txt('TAP TO START', W / 2, H * 0.975, 40, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(80, H * 0.2, W - 160, H * 0.44, C.ink, 0.92);
      neon(80, H * 0.2, W - 80, H * 0.2, won ? C.cyan : C.mag, 4);
      neon(80, H * 0.64, W - 80, H * 0.64, won ? C.cyan : C.mag, 4);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 100, won ? C.cyan : C.mag);
      txt('SCORE ' + score, W / 2, H * 0.33, 62, C.white);
      txt(hits + ' / ' + notes.length, W / 2, H * 0.385, 56, C.yel);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.43, 32, C.white);
      txt(maxCombo + ' COMBO', W / 2, H * 0.47, 40, C.mag);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.53, 62, C.yel);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.53, 44, C.yel);
      if (!won) txt('あと' + Math.max(1, notes.length - hits) + '個', W / 2, H * 0.59, 52, C.mag);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, notes: hits, total: notes.length, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 900, 120, C.yel);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 900, 108, won ? C.cyan : C.mag);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
