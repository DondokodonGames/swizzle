// K-X-0015v3-neon-calligraphy-stage-ma.js
// 光る墨の実演舞台 — 曲の型の拍が続く間は筆を止めて我慢し、拍の裏に食い込む「間」の印でだけ一筆を決める。続けて打つと筆が乾いて墨が崩れる
// 操作: 画面のどこでも押すと一筆を入れる(押した瞬間で判定)。上の光る輪を針が1小節で一周し、大きい目盛り=型の拍(打つと崩れる)、拍の間の印=食い込む間(押すとPERFECT/GOOD)。次の小節の印は内側の輪に1小節前から見えている。打った後は筆に墨が戻るまで(約1.3拍。輪の上に灰色の帯が針の先に伸びる)は打てず、その間に打つと墨が崩れてMISS。1拍違いで並んだ印は片方しか打てないので、どちらを自分の間にするか選ぶ(遅い方まで待って決めるとNICE)。型の拍・印の無い所・ずれすぎ・並んだ印をどちらも見送るとMISS
// 終わり: 120BPM・7小節(14秒、間の印の組8つ)をMISS4回未満で書き上げればCLEAR(判定点+連続+待って決めたNICEのボーナス)。MISS4回でGAME OVER
// @mechanic: cooldown_tap
// @theme: neon_calligraphy_stage_ma
// 世界観: 暗転した書の実演舞台で、蛍光の墨を含ませた大筆を持つ書家が、曲の型の拍が続く間は筆を止め、拍の裏に食い込む自分の間でだけ大きな紙に一筆ずつ決めて、文字ではない光の模様を書き上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・決めた間の数・PERFECT/GOOD/MISS数・待って決めたNICEの数・墨が崩れた回数・最大連続
// スタイル: 80s NEON
// @art-direction: light
var STYLE = { bg: ['#04021a', '#160a3c'], main: ['#00eeff', '#ff2ad4', '#fff23a'], accent: ['#ff8a1a', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s NEON: 濃紺〜黒のグラデに発光4色。外周に薄い同色を重ねた疑似グロー、点滅が命
  var BG1 = STYLE.bg[0], BG2 = STYLE.bg[1], CYAN = STYLE.main[0], MAG = STYLE.main[1], YEL = STYLE.main[2];
  var ORANGE = STYLE.accent[0], WHITE = STYLE.accent[1];
  var DIM = '#3a3a5a', INK = '#02010c';

  var TITLE = 'NEON BRUSH';
  var BPM = 120;
  var SPB = 60 / BPM;          // 0.5秒
  var EIGHTH = SPB / 2;        // 0.25秒
  var BAR = 4 * SPB;           // 2秒
  var BARS = 7;
  // 食い込む間の印(8分の位置。奇数=拍の裏)。1拍違いで並ぶ印は「どちらか一方」の組になる
  var MARKS = [15, 19, 23, 27, 29, 37, 39, 43, 45, 47, 51, 55];
  var DEMO_MARKS = [3, 5, 11, 13];
  var DEMO_BARS = 2;
  var PERF_W = 0.045, GOOD_W = 0.09, NEAR_W = 0.16;
  var COOL = 0.65;             // 打った後、筆に墨が戻るまで(約1.3拍)
  var MAX_MISS = 4, HIT_STOP = 0.35, LEAD = 0.06;
  var TIME_LIMIT = 14.6;       // 7小節 = 14秒。放置でも READY 0.8 + 14.6 + 余韻 1.6 = 17秒以内に終わる

  var RX = 540, RY = Math.round(H * 0.275), RR = 220, RIN = 150;
  var PAPER = { x: 80, y: Math.round(H * 0.47), w: 760, h: 440 };
  var POT_X = 540, POT_Y = Math.round(H * 0.85);

  // 伴奏(オリジナル): 拍の頭の型(ベースと手拍子)+ 印の位置で食い込むシンセの一撃
  var ROOTS = [['D3', 'D3'], ['D3', 'A2'], ['B2', 'B2'], ['G2', 'A2'], ['D3', 'D3'], ['B2', 'G2'], ['A2', 'A2']];
  var ACC = ['F#5', 'A5', 'D6', 'E5', 'B5', 'A5', 'F#5', 'D6'];

  // ---- スプライト ----
  var PAL = { H: '#2a2a3a', S: '#c8a088', K: INK, A: '#1a1440', B: MAG, C: CYAN, W: WHITE, Y: YEL };
  var SHODOKA = [
    '....HHHH....', '...HHHHHH...', '...HSSSSH...', '...HSKSKH...', '....SSSS....', '.....SS.....', '..WWWWWWWW..',
    '.WWWAAAAWWW.', '.WWAAAAAAWW.', '.SWAABBAAWS.', '..WAAAAAAW..', '..AAAAAAAA..', '.AAAAAAAAAA.', '.AAAAAAAAAA.',
    'AAAAAAAAAAAA', 'AAAA....AAAA', '.KK......KK.'
  ];
  var SHODOKA_STRIKE = [
    '....HHHH....', '...HHHHHH...', '...HSSSSH...', '...HSKSKH...', '....SSSS....', '.....SS....S', '..WWWWWWWWS.',
    '.WWWAAAAWWS.', '.WWAAAAAAW..', '..WAABBAAW..', '..WAAAAAAW..', '..AAAAAAAA..', '.AAAAAAAAAA.', 'AAAAAAAAAAA.',
    'AAAAAAAAAAAA', 'AAAA....AAAA', 'KK........KK'
  ];
  var SHODOKA_OOPS = [
    '............', '....HHHH....', '...HHHHHH...', '...HSKKSH...', '....SSSS....', 'S....SS....S', '.SWWWWWWWWS.',
    '..WWAAAAWW..', '.WWAAAAAAWW.', '..WAABBAAW..', '..WAAAAAAW..', '..AAAAAAAA..', '.AAAAAAAAAA.', '.AAAAAAAAAA.',
    'AAAAAAAAAAAA', 'AAAA....AAAA', '.KK......KK.'
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, marks, clusters, running, songT, schedBar, bars, readyT, headN, beatPulse;
  var coolFrom, coolUntil, strikeT, oopsT, stopT, stopBlot, judgeW, judgeT, strokes, blots;
  var score, perfects, goods, misses, nices, blotCount, clustersHit, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var src = demoMode ? DEMO_MARKS : MARKS;
    bars = demoMode ? DEMO_BARS : BARS;
    marks = []; clusters = [];
    for (var i = 0; i < src.length; i++) {
      var m = { pos: src[i], t: src[i] * EIGHTH, res: '', cl: null };
      var last = clusters[clusters.length - 1];
      if (last && m.t - last.marks[last.marks.length - 1].t < COOL + GOOD_W) last.marks.push(m);
      else { last = { marks: [m], hit: false, done: false }; clusters.push(last); }
      m.cl = last;
      marks.push(m);
    }
    running = demoMode; songT = 0; schedBar = 0; readyT = demoMode ? 0 : 0.8; headN = -1; beatPulse = 0;
    coolFrom = -9; coolUntil = -9; strikeT = 0; oopsT = 0; stopT = 0; stopBlot = null; judgeW = ''; judgeT = 0;
    strokes = []; blots = [];
    score = 0; perfects = 0; goods = 0; misses = 0; nices = 0; blotCount = 0; clustersHit = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var mel = [], r = ROOTS[b % ROOTS.length];
    for (var e = 0; e < 8; e++) {
      var pos = b * 8 + e, isMark = false;
      for (var i = 0; i < marks.length; i++) if (marks[i].pos === pos) isMark = true;
      if (isMark) mel.push([ACC[(b + e) % ACC.length], 0.5]);
      else mel.push([e % 2 === 0 ? 'D4' : 'R', 0.5]);
    }
    var bass = [[r[0], 1], [r[0], 1], [r[1], 1], [r[1], 1]];
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.045, bass: bass, bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本だけ)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) {
      headN++; beatPulse = 1;
      if (!over && headN < bars * 4) {
        sfx(90, 0.08, { wave: 'square', volume: 0.08, slide: -40 });                       // 型の拍
        if (headN % 2 === 1) sfx(1800, 0.04, { wave: 'sawtooth', volume: 0.025, slide: -800 }); // 2・4拍の手拍子
      }
    }
  }

  function say(w) { judgeW = w; judgeT = 0.45; }
  function angOf(t) { return ((t % BAR) / BAR) * Math.PI * 2 - Math.PI / 2; }

  // 光の模様(文字ではない抽象の一筆)を紙の次の場所へ
  function addStroke(perfect) {
    var n = strokes.length;
    var cx = PAPER.x + 120 + (n % 4) * 175, cy = PAPER.y + 120 + Math.floor(n / 4) % 2 * 200;
    var kind = n % 4, col = [CYAN, MAG, YEL, ORANGE][n % 4];
    strokes.push({ x: cx + game.random(-20, 20), y: cy + game.random(-14, 14), kind: kind, col: col, grow: 0, big: perfect ? 1.1 : 0.9 });
  }

  function addHit(m, perfect) {
    m.res = 'ok';
    var cl = m.cl, first = !cl.hit;
    cl.hit = true;
    if (first) clustersHit++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 100 + combo * 10 : 50 + combo * 5;
    var waited = first && cl.marks.length > 1 && cl.marks[cl.marks.length - 1] === m;
    if (waited) { nices++; score += 60; say('NICE'); } else say(perfect ? 'PERFECT' : 'GOOD');
    addStroke(perfect);
    var st = strokes[strokes.length - 1];
    if (!demoMode) game.feedback.good(st.x, st.y, { text: null, color: st.col, count: perfect ? 14 : 8, volume: 0.25 });
    else game.fx.burst(st.x, st.y, { color: st.col, count: 10, speed: 240 });
    if (!demoMode && waited) game.audio.play('se_powerup', 0.25);
    if (!demoMode && !milestone && clustersHit >= Math.ceil(clusters.length / 2)) {
      milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup(clustersHit + ' / ' + clusters.length, W / 2, Math.round(H * 0.45), { color: YEL, size: 76 });
    }
    if (!demoMode && !comboMile && combo >= 6) {
      comboMile = true;
      game.fx.popup(combo + ' COMBO', W / 2, Math.round(H * 0.4), { color: CYAN, size: 60 });
    }
  }

  function addMiss(kind, x, y) {
    misses++; combo = 0;
    if (kind === 'blot') blotCount++;
    stopT = HIT_STOP; oopsT = 0.7;
    var bx = x !== undefined ? x : PAPER.x + game.random(140, PAPER.w - 140);
    var by = y !== undefined ? y : PAPER.y + game.random(100, PAPER.h - 100);
    stopBlot = { x: bx, y: by };
    blots.push({ x: bx, y: by, s: kind === 'blot' ? 1.2 : 0.8 });
    say('MISS');
    sfx(140, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -60 });
  }

  // ---- 一筆を入れる(押した瞬間の時刻で判定) ----
  function strike(t) {
    if (!running || over) return 'none';
    strikeT = 0.3;
    if (t < coolUntil) {
      // 筆が乾いたまま続けて打った → 墨が崩れる
      coolFrom = t; coolUntil = t + COOL;
      sfx(220, 0.08, { wave: 'square', volume: 0.07 });
      addMiss('blot');
      return 'miss';
    }
    coolFrom = t; coolUntil = t + COOL;
    sfx(980, 0.108, { wave: 'triangle', volume: 0.085, slide: -573 });
    sfx(235, 0.075, { wave: 'sine', volume: 0.07, slide: -108 });
    var best = null, bd = 99;
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      if (m.res) continue;
      var d = Math.abs(t - m.t);
      if (d < bd) { bd = d; best = m; }
    }
    if (best && bd <= GOOD_W) { addHit(best, bd <= PERF_W); return 'ok'; }
    if (best && bd <= NEAR_W) { best.res = 'miss'; addMiss('off'); return 'miss'; }
    addMiss('beat');                 // 型の拍・印の無い所で打った
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(140, 940), game.random(400, 1300), { color: [CYAN, MAG, YEL][i % 3], count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (strikeT > 0) strikeT -= dt;
    for (var s = 0; s < strokes.length; s++) if (strokes[s].grow < 1) strokes[s].grow = Math.min(1, strokes[s].grow + dt * 6);
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var sb = stopBlot || { x: W / 2, y: PAPER.y + 200 };
        if (!demoMode) game.feedback.bad(sb.x, sb.y, { text: null, shake: 10 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      if (!m.res && songT > m.t + NEAR_W) m.res = 'pass';
    }
    for (var c = 0; c < clusters.length; c++) {
      var cl = clusters[c];
      var lastM = cl.marks[cl.marks.length - 1];
      if (!cl.done && songT > lastM.t + NEAR_W) {
        cl.done = true;
        if (!cl.hit) addMiss('skip');      // 並んだ間をどちらも見送った
      }
    }
    if (!demoMode && songT >= bars * BAR) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 3, y + 3, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  // 疑似グロー: 同じ色を半透明(8桁の色指定)で太く重ねてから芯を描く
  function glowLine(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, col + '38', w * 3.2);
    game.draw.line(x1, y1, x2, y2, col + '70', w * 1.8);
    game.draw.line(x1, y1, x2, y2, col, w);
    game.draw.line(x1, y1, x2, y2, WHITE, Math.max(1, w * 0.3));
  }
  function glowDot(x, y, r, col, a) {
    var al = a === undefined ? 1 : a;
    game.draw.circle(x, y, r * 2, col, 0.15 * al);
    game.draw.circle(x, y, r * 1.4, col, 0.3 * al);
    game.draw.circle(x, y, r, col, al);
  }
  function diamond(x, y, r, col, a) {
    for (var k = -r; k <= r; k += 3) {
      var hw = r - Math.abs(k);
      game.draw.rect(x - hw, y + k, hw * 2, 3, col, a);
    }
  }

  function drawStage() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, BG1], [0.45, BG2], [1, BG1]]);
    for (var truss = 0; truss < 6; truss++) {
      var x = 21 + truss * 193;
      game.draw.line(x, 249, x + 80, 308, '#504270', 5, 0.68);
      game.draw.line(x + 80, 308, x + 160, 249, '#504270', 5, 0.68);
      game.draw.rect(x + 62, 302, 37, 15, truss % 2 ? MAG : CYAN, 0.58);
    }
    // 遠景: 客席の奥のブラックライトの帯と星のような点
    for (var i = 0; i < 24; i++) {
      var sx = (i * 137) % W, sy = 260 + (i * 71) % 520;
      game.draw.circle(sx, sy, 2, i % 2 ? CYAN : MAG, 0.3 + 0.3 * Math.sin(t * 2 + i));
    }
    for (var b = 0; b < 2; b++) game.draw.rect(b ? W - 40 : 0, 240, 40, 1200, b ? MAG : CYAN, 0.08 + beatPulse * 0.1);
  }

  function ringPt(a, r) { return { x: RX + Math.cos(a) * r, y: RY + Math.sin(a) * r }; }

  function drawRing() {
    var t = game.time.elapsed;
    var barIdx = Math.floor(Math.max(0, songT) / BAR);
    // 外の輪と目盛り
    var seg = 48;
    for (var k = 0; k < seg; k++) {
      var a1 = k / seg * Math.PI * 2, a2 = (k + 1) / seg * Math.PI * 2;
      var p1 = ringPt(a1, RR), p2 = ringPt(a2, RR);
      game.draw.line(p1.x, p1.y, p2.x, p2.y, CYAN + '30', 30);
      game.draw.line(p1.x, p1.y, p2.x, p2.y, CYAN, 8);
    }
    for (var e = 0; e < 8; e++) {
      var a = e / 8 * Math.PI * 2 - Math.PI / 2;
      var onBeat = e % 2 === 0;
      var inner = ringPt(a, RR - (onBeat ? 44 : 18)), outer = ringPt(a, RR + (onBeat ? 26 : 10));
      var cur = running && headN >= 0 && onBeat && headN % 4 === e / 2;
      glowLine(inner.x, inner.y, outer.x, outer.y, cur ? WHITE : (onBeat ? CYAN : DIM), onBeat ? 10 : 4);
    }
    game.draw.circle(RX, RY, RIN + 12, DIM, 0.35);
    game.draw.circle(RX, RY, RIN - 4, BG1);
    // 墨が戻るまでの灰色の帯(針の先へ伸びる。中の印は打てない)
    if (running && songT < coolUntil) {
      var from = Math.max(songT, coolFrom), steps = 14;
      for (var c = 0; c <= steps; c++) {
        var tt = from + (coolUntil - from) * c / steps;
        var pc = ringPt(angOf(tt), RR);
        game.draw.circle(pc.x, pc.y, 22, '#8a8aa0', 0.55);
      }
    }
    // 印: 今の小節は外の輪、次の小節は内の輪に予告
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      var mb = Math.floor(m.pos / 8);
      var a2m = angOf(m.t);
      if (mb === barIdx && running) {
        var pm = ringPt(a2m, RR);
        var blocked = m.t < coolUntil && !m.res;
        var pair = m.cl.marks.length > 1;
        if (m.res === 'ok') { glowDot(pm.x, pm.y, 16, YEL); continue; }
        if (m.res) { diamond(pm.x, pm.y, 18, DIM, 0.8); continue; }
        var near = Math.max(0, 1 - Math.abs(m.t - songT) / 0.5);
        var blink = Math.floor(t * 10) % 2 === 0;
        if (!blocked) game.draw.circle(pm.x, pm.y, 40 + near * 14, MAG, 0.2 + near * 0.25);
        diamond(pm.x, pm.y, 26 + near * 6, blocked ? '#6a6a80' : (near > 0.7 && blink ? WHITE : MAG), 1);
        if (pair && !blocked) game.draw.circle(pm.x, pm.y, 8, YEL);
      } else if (mb === barIdx + 1 || (!running && mb === 0)) {
        var pn = ringPt(a2m, RIN - 30);
        diamond(pn.x, pn.y, 16, MAG, 0.55);
      }
    }
    // 並んだ印(どちらか一方)をつなぐ弧
    for (var q = 0; q < clusters.length; q++) {
      var cl = clusters[q];
      if (cl.marks.length < 2 || cl.done) continue;
      for (var z = 0; z + 1 < cl.marks.length; z++) {
        var ma = cl.marks[z], mz = cl.marks[z + 1];
        if (Math.floor(ma.pos / 8) !== barIdx && Math.floor(mz.pos / 8) !== barIdx) continue;
        for (var u = 1; u < 6; u++) {
          var pu = ringPt(angOf(ma.t + (mz.t - ma.t) * u / 6), RR + 46);
          game.draw.circle(pu.x, pu.y, 5, YEL, 0.8);
        }
      }
    }
    // 針
    var ah = running ? angOf(songT) : -Math.PI / 2 + Math.sin(t) * 0.2;
    var tip = ringPt(ah, RR + 20);
    glowLine(RX, RY, tip.x, tip.y, YEL, 8);
    glowDot(RX, RY, 20, YEL);
  }

  function strokeShape(s) {
    var g = s.grow, sc = s.big;
    if (s.kind === 0) {           // 大きく払う弧
      for (var i = 0; i <= 14 * g; i++) {
        var u = i / 14, a = -Math.PI * 0.9 + u * Math.PI * 1.1;
        glowDot(s.x + Math.cos(a) * 80 * sc, s.y + Math.sin(a) * 60 * sc, (16 - u * 10) * sc, s.col, 0.9);
      }
    } else if (s.kind === 1) {    // 斜めの払い
      for (var j = 0; j <= 12 * g; j++) {
        var v = j / 12;
        glowDot(s.x - 80 * sc + v * 160 * sc, s.y - 60 * sc + v * 110 * sc + Math.sin(v * 3) * 10, (18 - v * 12) * sc, s.col, 0.9);
      }
    } else if (s.kind === 2) {    // 打ち込みの点の連なり
      for (var k = 0; k < Math.ceil(3 * g); k++) glowDot(s.x - 60 * sc + k * 60 * sc, s.y + (k % 2 ? 20 : -20) * sc, (22 - k * 4) * sc, s.col, 0.9);
    } else {                       // 縦に落ちてはねる
      for (var h = 0; h <= 12 * g; h++) {
        var w = h / 12;
        var hx = w < 0.8 ? s.x : s.x + (w - 0.8) * 300 * sc;
        var hy = w < 0.8 ? s.y - 80 * sc + w * 200 * sc : s.y + 80 * sc - (w - 0.8) * 200 * sc;
        glowDot(hx, hy, (18 - w * 10) * sc, s.col, 0.9);
      }
    }
  }

  function drawPaper() {
    var t = game.time.elapsed;
    var P = PAPER;
    game.draw.rect(P.x - 14, P.y - 14, P.w + 28, P.h + 28, MAG, 0.25 + beatPulse * 0.15);
    game.draw.rect(P.x - 6, P.y - 6, P.w + 12, P.h + 12, MAG);
    game.draw.rect(P.x, P.y, P.w, P.h, '#0c0828');
    for (var r = 0; r < 6; r++) game.draw.rect(P.x, P.y + 40 + r * 70, P.w, 2, '#1a1440');
    for (var fiber = 0; fiber < 36; fiber++) {
      var fx = P.x + 16 + fiber * 103 % (P.w - 48);
      var fy = P.y + 14 + fiber * 73 % (P.h - 30);
      game.draw.line(fx, fy, fx + 13 + fiber % 5 * 3, fy + 2, '#5b4272', 2, 0.28);
    }
    for (var s = 0; s < strokes.length; s++) strokeShape(strokes[s]);
    for (var b = 0; b < blots.length; b++) {
      var bl = blots[b];
      game.draw.circle(bl.x, bl.y, 40 * bl.s, '#5a1a3a');
      game.draw.circle(bl.x + 30 * bl.s, bl.y - 20 * bl.s, 18 * bl.s, '#5a1a3a');
      game.draw.circle(bl.x - 26 * bl.s, bl.y + 24 * bl.s, 14 * bl.s, '#5a1a3a');
      game.draw.circle(bl.x + 6, bl.y + 4, 10 * bl.s, '#8a2a5a');
    }
    if (stopT > 0 && stopBlot) {
      // ヒットストップ: 崩れた墨を白く光らせて大きく見せる
      game.draw.circle(stopBlot.x, stopBlot.y, 70, WHITE);
      game.draw.circle(stopBlot.x + 50, stopBlot.y - 30, 30, WHITE);
      game.draw.circle(stopBlot.x - 44, stopBlot.y + 38, 24, WHITE);
    }
    // 書家(紙の右下に立つ)。打つと大筆を振り下ろす
    var bob = beatPulse * 4 + Math.sin(t * 2) * 3;
    var art = oopsT > 0 ? SHODOKA_OOPS : (strikeT > 0 ? SHODOKA_STRIKE : SHODOKA);
    var kx = 945, ky = P.y + P.h - 60;
    game.draw.circle(kx, ky + 110, 70, MAG, 0.15);
    game.draw.sprite(art, PAL, kx, ky - bob, 13, { anchor: 'center' });
    var last = strokes.length ? strokes[strokes.length - 1] : null;
    var bx = strikeT > 0 && last ? last.x + 40 : kx - 140, by = strikeT > 0 && last ? last.y : ky - 150 - bob;
    glowLine(kx - 40, ky - 40 - bob, bx, by, ORANGE, 8);
    glowDot(bx, by, 16, coolUntil > songT && running ? DIM : CYAN);
  }

  function drawPot(pressing) {
    var t = game.time.elapsed;
    game.draw.rect(0, 1440, W, H - 1440, INK);
    glowLine(0, 1444, W, 1444, CYAN, 4);
    // 墨壺: 墨が戻るまで中の光が減って、戻ると満ちる
    var full = running ? Math.max(0, Math.min(1, 1 - (coolUntil - songT) / COOL)) : 1;
    var r = 130 + (pressing ? -8 : Math.sin(t * 3) * 4);
    game.draw.circle(POT_X, POT_Y, r + 16, full >= 1 ? CYAN : DIM, 0.3);
    game.draw.circle(POT_X, POT_Y, r, '#0c0828');
    game.draw.circle(POT_X, POT_Y, (r - 16) * full, full >= 1 ? CYAN : '#5a5a7a', 0.6);
    game.draw.circle(POT_X, POT_Y, 26, full >= 1 ? WHITE : DIM);
    // 筆置き(左右)
    for (var k = 0; k < 2; k++) {
      var sx = k ? 860 : 220;
      glowLine(sx - 80, POT_Y + 70, sx + 80, POT_Y + 70, MAG, 6);
      glowDot(sx, POT_Y + 40, 10, ORANGE, 0.8);
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, INK);
    glowLine(0, 226, W, 226, MAG, 4);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 74, 46, WHITE, 'left');
    txt('BEST ' + prevBest, 40, 128, 30, YEL, 'left');
    txt(clustersHit + ' / ' + clusters.length, W - 40, 74, 46, YEL, 'right');
    for (var m = 0; m < MAX_MISS; m++) glowDot(W - 60 - m * 54, 132, 14, m < MAX_MISS - misses ? CYAN : MAG, m < MAX_MISS - misses ? 1 : 0.4);
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 196, 34, CYAN);
  }

  function drawScene(pressing) {
    drawStage();
    drawRing();
    drawPaper();
    drawPot(pressing);
    if (state === S.PLAYING && !over) {
      var dry = songT < coolUntil;
      var canPaint = !dry && running && marks.some(function (m) { return !m.res && Math.abs(songT - m.t) <= GOOD_W; });
      var cue = dry ? '墨が戻るまで待つ' : canPaint ? '今！ 一筆入れる' : '針が間の印に来たら押す';
      txt(cue, W / 2, H - 46, 45, canPaint ? YEL : WHITE);
    }
    if (judgeT > 0) txt(judgeW, RX, RY + 20, judgeW === 'MISS' ? 80 : 64, judgeW === 'MISS' ? MAG : (judgeW === 'NICE' ? CYAN : YEL));
  }

  // ---- ATTRACT: ゴーストが並んだ印の遅い方まで待って決め(NICE)、次の組では続けて打って墨が崩れる(MISS) ----
  var DEMO_LEN = DEMO_BARS * BAR + 0.6;
  var DEMO_TAPS = [5, 11, 13];
  var demo = { t: 0, i: 0, ht: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.ht = 0; }
    if (demo.i < DEMO_TAPS.length && songT >= DEMO_TAPS[demo.i] * EIGHTH) {
      strike(songT);
      demo.i++; demo.ht = 0.18;
    }
    if (demo.ht > 0) demo.ht -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < 230) { game.audio.tone(180, 0.03, { wave: 'square', volume: 0.03 }); return; }
    var r = strike(songT);
    if (r === 'ok') game.fx.burst(x, y, { color: CYAN, count: 5, speed: 160 });
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(demo.ht > 0);
      drawHud(false);
      game.draw.hand(POT_X + 30, POT_Y + (demo.ht > 0 ? 0 : -36 + Math.sin(t * 4) * 6), { press: demo.ht > 0, scale: 16 });
      if (Math.floor(t * 4) % 4 !== 0) txt(TITLE, W / 2, 100, 96, MAG);
      else txt(TITLE, W / 2, 100, 96, CYAN);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 182, 38, YEL);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 46, 46, YEL);
      else txt('TAP TO START', W / 2, H - 46, 42, WHITE);
      return;
    }

    if (state === S.RESULT) {
      drawScene(false);
      drawHud(false);
      game.draw.rect(70, 280, W - 140, 960, INK, 0.94);
      game.draw.rect(78, 288, W - 156, 944, MAG, 0.3);
      game.draw.rect(88, 298, W - 176, 924, '#0c0828');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 420, 100, won ? YEL : MAG);
      txt('SCORE ' + score, W / 2, 540, 62, WHITE);
      txt(clustersHit + ' / ' + clusters.length, W / 2, 640, 56, YEL);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, WHITE);
      txt('NICE ' + nices, W / 2 - 170, 850, 44, CYAN);
      game.draw.circle(W / 2 + 90, 836, 26, '#8a2a5a');
      txt('× ' + blotCount, W / 2 + 130, 850, 44, WHITE, 'left');
      txt(maxCombo + ' COMBO', W / 2, 950, 42, CYAN);
      if (won && score > prevBest) { if (Math.floor(t * 6) % 2) txt('NEW RECORD', W / 2, 1050, 64, YEL); }
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1050, 46, YEL);
      if (!won) txt('あと' + Math.max(1, clusters.length - clustersHit) + '筆', W / 2, 1150, 52, WHITE);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 46, 40, WHITE);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, ma: clustersHit, total: clusters.length, strokes: strokes.length, perfect: perfects, good: goods, misses: misses, nice: nices, blots: blotCount, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; headN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene(game.input.pressing);
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.28), 120, YEL);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.28), 104, won ? YEL : MAG);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
