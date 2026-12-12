// K-X-0017v2-snowpeak-gate-pose-slalom.js
// 雪山旗門の体勢合わせ — 拍ごとに奥から迫る旗門の穴の形(上が空く低いバー・下が空く横断幕・片側だけ空く板)を見て、跳ぶ・かがむ・横によけるの体勢札を拍の頭で押してすり抜ける
// 操作: 画面下の3枚の体勢札(左=跳ぶ: 低いバーの上を越える絵、中=かがむ: 横断幕の下をくぐる絵、右=横によける: 板の脇を抜ける絵)を押す。旗門は雪面に引かれた拍の線の上に立っていて、その線がスキーヤーの足元を通る拍の頭で、門の穴に合う札を押す(ずれでPERFECT/GOOD。横によけるは板の無い側へ自動で寄る)。旗門が1拍先に近づくと形ごとの合図音が鳴る。札違い・押し遅れ・押し忘れは旗門に引っかかって転ぶ(MISS)。門の無い拍の札押しは罰なし
// 終わり: 前奏1小節+7小節(100BPM・32拍・19.2秒・旗門21本: 2拍おき→3拍続き→毎拍)を滑り切ってゴールの門をくぐればCLEAR(判定点+連続+吹雪の門は倍点)。6小節目から吹雪で門の見え始めが遅くなる(1小節前から風の音と雪が強まり、地平線に霧が上がって予告)。3回転んだらGAME OVER
// @mechanic: gap_fit
// @theme: snowpeak_slalom_gate_pose
// 世界観: 雪山の滑降コースで、黄色いヘルメットのスキーヤーが、拍ごとに迫る旗門の形に合わせて跳ぶ・かがむ・横によけるの体勢を切り替え、吹雪の中もゴールの門まで滑り抜ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・抜けた旗門の数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 90s LOW POLY
// @art-direction: ice
var STYLE = { bg: ['#7fb8e8', '#e6f2ff'], main: ['#f2f6ff', '#2c5a8a', '#d8363a'], accent: ['#ffd23a', '#2f6a48'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s LOW POLY: 面は横ストリップ塗り、輪郭は線、頂点は毎フレーム微かに揺らす。遠景はフォグ色で潰す
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], snow: STYLE.main[0], shade: STYLE.main[1], red: STYLE.main[2],
    yel: STYLE.accent[0], tree: STYLE.accent[1], fog: '#dfe9f4', snow2: '#d4e2f2', course: '#fbfdff',
    ink: '#1a2030', dye: '#5a8ad0', rock: '#8a96a8', rockD: '#5c6678', treeD: '#1f4a32', mag: '#c83a9a', good: '#2fae5a'
  };
  var SPAL = { k: C.ink, y: C.yel, r: C.red, w: C.snow, b: C.shade, s: '#f0c8a0' };

  var TITLE = 'GATE POSE';
  var BPM = 100;
  var SPB = 60 / BPM;              // 1拍 0.6秒
  var BAR = SPB * 4;               // 1小節 2.4秒
  var LEAD = 0.06;
  var PERF_W = 0.05, GOOD_W = 0.12;
  var MAX_MISS = 3, HIT_STOP = 0.42, OUTRO = 1.7;
  var TIME_LIMIT = 19.2;           // 前奏1小節+7小節 = 32拍。放置でも READY0.8+19.2+余韻1.7 で終わる
  var NBARS = 8, END_BEAT = 32;
  var GATE_BEATS = [4, 6, 8, 10, 12, 13, 14, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
  var STORM_ANN = 20, STORM_BEAT = 24;
  var VIS_CLEAR = SPB * 2.4, VIS_STORM = SPB * 1.3;   // 門が見え始める先読み(秒)。吹雪でも0.78秒
  var DEMO_GATES = [[2, 'J', 1], [3, 'C', 1], [4, 'S', 1], [5, 'J', 1]];
  var DEMO_BEATS = 6;
  var POSES = ['J', 'C', 'S'];

  // ---- 画面配置(奥行き: 残り時間 lead 秒 → 縮尺) ----
  var HUD_H = Math.round(H * 0.12);
  var HOR = Math.round(H * 0.3);
  var FEET = Math.round(H * 0.72);
  var Z0 = 0.35;
  var GATE_HW = 380, COURSE_HW = 540;
  var PAD_TOP = Math.round(H * 0.765);
  var PAD_H = 300, PAD_W = 310;
  var PAD_X = [190, 540, 890];
  var STRIP = 2;

  // ---- 伴奏(オリジナル・まっすぐな8分) ----
  var BASS = [
    [['E2', 0.5], ['E3', 0.5], ['E2', 0.5], ['E3', 0.5], ['G2', 0.5], ['G3', 0.5], ['A2', 0.5], ['A3', 0.5]],
    [['C3', 0.5], ['C4', 0.5], ['C3', 0.5], ['C4', 0.5], ['D3', 0.5], ['D4', 0.5], ['B2', 0.5], ['B3', 0.5]]
  ];
  var RIFF = [
    [['E5', 1], ['G5', 0.5], ['A5', 0.5], ['B5', 1], ['A5', 0.5], ['G5', 0.5]],
    [['E5', 1], ['D5', 0.5], ['E5', 0.5], ['G5', 1.5], ['R', 0.5]],
    [['C6', 1], ['B5', 0.5], ['A5', 0.5], ['G5', 1], ['A5', 0.5], ['B5', 0.5]],
    [['E5', 1], ['G5', 1], ['E5', 1.5], ['R', 0.5]]
  ];
  var HAT = [['F#6', 0.1], ['R', 0.4], ['F#6', 0.1], ['R', 0.4], ['F#6', 0.1], ['R', 0.4], ['F#6', 0.1], ['R', 0.4], ['F#6', 0.1], ['R', 0.4], ['F#6', 0.1], ['R', 0.4], ['F#6', 0.1], ['R', 0.4], ['F#6', 0.1], ['R', 0.4]];

  // ---- スプライト(後ろ姿のスキーヤー。ゴールでは振り返って笑う) ----
  var SK_A = [
    '....kkkk....',
    '...kyyyyk...',
    '..kyyyyyyk..',
    '..kkkkkkkk..',
    '...kssssk...',
    '.kkrrrrrrkk.',
    'krrrrwwrrrrk',
    'krrrrwwrrrrk',
    '.krrrrrrrrk.',
    '..kbbbbbbk..',
    '..kbbkkbbk..',
    '..kbk..kbk..',
    '.kkkk..kkkk.'
  ];
  var SK_B = SK_A.slice(); SK_B[5] = '.kkrrrrrrkky'; SK_B[6] = 'krrrrwwrrrry';
  var SK_JUMP = [
    '....kkkk....',
    '...kyyyyk...',
    '..kyyyyyyk..',
    '..kkkkkkkk..',
    '...kssssk...',
    '.kkrrrrrrkk.',
    'krrrrwwrrrrk',
    '.krrrrrrrrk.',
    '..kbbbbbbk..',
    '.kkbbkkbbkk.',
    '.kkk....kkk.'
  ];
  var SK_CROUCH = [
    '....kkkk....',
    '...kyyyyk...',
    '..kyyyyyyk..',
    '..kkkkkkkk..',
    'kkrrrrrrrrkk',
    'krrrrwwrrrrk',
    '.kbbbbbbbbk.',
    '.kbbkkkkbbk.',
    'kkkk....kkkk'
  ];
  var SK_FALL = [
    '.kkk......kkkk..',
    'kyyyk...kkrrrrk.',
    'kyyyykkkrrwwrrrk',
    'kyyyk.kbbbbbbbk.',
    '.kkk..kbbkkbbbk.',
    '......kkkk.kkkk.'
  ];
  var SK_FACE = [
    '....kkkk....',
    '...kyyyyk...',
    '..kyyyyyyk..',
    '..kbbbbbbk..',
    '..kssssssk..',
    '..kskssksk..',
    '..kssrrssk..',
    '.kkrrrrrrkk.',
    'krrrrwwrrrrk',
    'krrrrwwrrrrk',
    '.krrrrrrrrk.',
    '..kbbbbbbk..',
    '..kbbkkbbk..',
    '..kbk..kbk..',
    '.kkkk..kkkk.'
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, gates, nBars, endT, running, songT, beatN, schedBar, readyT, beatPulse;
  var score, perfects, goods, misses, combo, maxCombo, cleared, over, won, outroT, prevBest, milestone;
  var pose, padDown, stopT, stopInfo, judgeW, judgeC, judgeT, fallT, windOn, flakes, nextSide;

  function rnd(a, b) { return game.random(a, b); }
  function rint(n) { return Math.min(n - 1, Math.floor(rnd(0, n))); }

  function buildGates() {
    var types = [];
    var first = ['J', 'C', 'S'];
    for (var i = 2; i > 0; i--) { var j = rint(i + 1); var tmp = first[i]; first[i] = first[j]; first[j] = tmp; }
    for (i = 0; i < GATE_BEATS.length; i++) {
      var t;
      if (i < 3) t = first[i];
      else {
        t = POSES[rint(3)];
        if (types[i - 1] === t && types[i - 2] === t) t = POSES[(POSES.indexOf(t) + 1 + rint(2)) % 3];
      }
      types.push(t);
    }
    var out = [];
    for (i = 0; i < GATE_BEATS.length; i++) out.push({ beat: GATE_BEATS[i], type: types[i], open: rnd(0, 1) < 0.5 ? -1 : 1 });
    return out;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var src = [];
    if (demoMode) for (var d = 0; d < DEMO_GATES.length; d++) src.push({ beat: DEMO_GATES[d][0], type: DEMO_GATES[d][1], open: DEMO_GATES[d][2], err: d === DEMO_GATES.length - 1 });
    else src = buildGates();
    gates = [];
    for (var i = 0; i < src.length; i++) {
      gates.push({ t: src[i].beat * SPB, beat: src[i].beat, type: src[i].type, open: src[i].open, st: 0, perf: false, warned: false, tried: false, err: !!src[i].err, storm: src[i].beat >= STORM_BEAT });
    }
    nBars = demoMode ? 2 : NBARS;
    endT = (demoMode ? DEMO_BEATS : END_BEAT) * SPB;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; cleared = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    pose = { type: '', t: 0, dir: 1 }; padDown = [0, 0, 0];
    stopT = 0; stopInfo = null; judgeW = ''; judgeC = C.ink; judgeT = 0; fallT = 0; windOn = false; nextSide = 1;
    if (!flakes) {
      flakes = [];
      for (var f = 0; f < 70; f++) flakes.push({ x: rnd(0, W), y: rnd(230, H), s: rnd(3, 8), v: rnd(60, 160) });
    }
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= nBars) return;
    var storm = b * 4 >= STORM_BEAT;
    game.audio.melody(b === 0 ? [['E5', 0.5], ['R', 0.5], ['E5', 0.5], ['R', 0.5], ['E5', 0.5], ['R', 0.5], ['B5', 1]] : RIFF[b % RIFF.length],
      { tempo: BPM, wave: storm ? 'sawtooth' : 'square', volume: storm ? 0.03 : 0.035, bass: BASS[b % 2], bassWave: 'triangle', bassVolume: 0.12 });
    game.audio.melody(HAT, { tempo: BPM, wave: 'square', volume: 0.012 });
  }

  function visLead() {
    var bt = songT / SPB;
    if (demoMode || bt < STORM_ANN) return VIS_CLEAR;
    if (bt >= STORM_BEAT) return VIS_STORM;
    return VIS_CLEAR + (VIS_STORM - VIS_CLEAR) * ((bt - STORM_ANN) / (STORM_BEAT - STORM_ANN));
  }

  // ---- 拍クロック(1本だけ・表拍)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < nBars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB <= endT) { beatN++; beatPulse = 1; }
    if (!demoMode && !windOn && songT >= STORM_ANN * SPB) {
      windOn = true;
      sfx(220, 1.2, { wave: 'sawtooth', volume: 0.04, slide: 320 });
      sfx(330, 1.0, { wave: 'triangle', volume: 0.04, slide: -200 });
    }
    for (var i = 0; i < gates.length; i++) {
      var g = gates[i];
      // 1拍前の合図音(形ごとに違う音)
      if (!g.warned && songT >= g.t - SPB) {
        g.warned = true;
        if (g.type === 'J') sfx(1047, 0.06, { wave: 'square', volume: 0.05, slide: 300 });
        else if (g.type === 'C') sfx(392, 0.08, { wave: 'square', volume: 0.06, slide: -120 });
        else { sfx(784, 0.04, { wave: 'square', volume: 0.05 }); sfx(784, 0.04, { wave: 'square', volume: 0.05 }); }
      }
      if (g.st === 0 && songT > g.t + GOOD_W) crash(g, 'late');
    }
  }

  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }

  function nearest(t) {
    var best = null, bd = 9;
    for (var i = 0; i < gates.length; i++) {
      var g = gates[i];
      if (g.st !== 0) continue;
      var d = Math.abs(t - g.t);
      if (d < bd) { bd = d; best = g; }
    }
    return best && bd <= GOOD_W ? { g: best, d: bd } : null;
  }

  function upcoming() {
    for (var i = 0; i < gates.length; i++) if (gates[i].st === 0) return gates[i];
    return null;
  }

  // ---- 体勢札を押す ----
  function press(p) {
    if (!running || over) return 'none';
    padDown[POSES.indexOf(p)] = 0.16;
    var n = nearest(songT);
    var u = n ? n.g : upcoming();
    var dir;
    if (u && u.type === 'S') dir = u.open;
    else { nextSide = -nextSide; dir = nextSide; }
    pose = { type: p, t: songT, dir: dir };
    if (!n) { sfx(p === 'J' ? 523 : p === 'C' ? 330 : 440, 0.05, { wave: 'triangle', volume: 0.05 }); return 'free'; }
    if (n.g.type !== p) { crash(n.g, 'wrong'); return 'wrong'; }
    passGate(n.g, n.d <= PERF_W);
    return 'hit';
  }

  function passGate(g, perfect) {
    if (stopT > 0) endStop();
    g.st = 1; g.perf = perfect;
    cleared++; combo++; if (combo > maxCombo) maxCombo = combo;
    score += ((perfect ? 100 : 60) + combo * 10) * (g.storm ? 2 : 1);
    if (perfect) perfects++; else goods++;
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.yel : C.good);
    var y = FEET - 220;
    if (!demoMode) game.feedback.good(W / 2, y, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.yel : C.good, count: perfect ? 12 : 7, volume: 0.3 });
    else game.fx.burst(W / 2, y, { color: C.yel, count: 10, speed: 240 });
    if (g.type === 'J' && !demoMode) game.audio.play('se_jump', 0.3);
    game.fx.burst(W / 2 + (g.type === 'S' ? g.open * 200 : 0), FEET, { color: C.snow, count: 10, speed: 260 });
    if (!demoMode && !milestone && cleared >= 11) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(cleared + ' / ' + gates.length, W / 2, HOR - 120, { color: C.red, size: 84 });
    }
  }

  function crash(g, kind) {
    if (stopT > 0) endStop();
    if (over) return;
    g.st = 2; g.kind = kind;
    misses++; combo = 0;
    stopT = HIT_STOP; stopInfo = { g: g }; fallT = HIT_STOP + 0.35;
    pose = { type: '', t: 0, dir: 1 };
    say('MISS', C.red);
    sfx(147, 0.3, { wave: 'sawtooth', volume: 0.08, slide: -60 });
  }

  function endStop() {
    if (!stopInfo) { stopT = 0; return; }
    stopT = 0; stopInfo = null;
    if (!demoMode) game.feedback.bad(W / 2, FEET - 140, { text: null, shake: 10 });
    else game.fx.shake(6, 0.14);
    game.fx.burst(W / 2, FEET, { color: C.snow, count: 18, speed: 380 });
    if (!demoMode && misses >= MAX_MISS) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 400 + (MAX_MISS - 1 - misses) * 150;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(rnd(120, 960), rnd(300, 1100), { color: i % 3 === 0 ? C.red : i % 3 === 1 ? C.yel : C.dye, count: 16, speed: 400 });
    } else if (!demoMode) {
      game.audio.stopBgm();
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (fallT > 0) fallT -= dt;
    for (var k = 0; k < 3; k++) if (padDown[k] > 0) padDown[k] -= dt;
    if (stopT > 0) { stopT -= dt; if (stopT <= 0) endStop(); }
    if (!demoMode && !over && running && songT >= endT && stopT <= 0 && !stopInfo) finish(misses < MAX_MISS);
    if (!demoMode && !over && songT > TIME_LIMIT + 1) finish(misses < MAX_MISS);
  }

  // ---- 疑似3D ----
  function sc(lead) { return Z0 / (Z0 + Math.max(lead, -Z0 * 0.55)); }
  function gy(s) { return HOR + (FEET - HOR) * s; }
  function gx(xw, s) { return W / 2 + xw * s; }
  function jit() { return rnd(-1.5, 1.5); }

  function tri(x1, y1, x2, y2, x3, y3, col, a) {
    var ax = x1, ay = y1, bx = x2, by = y2, cx = x3, cy = y3, tx, ty;
    if (by < ay) { tx = ax; ty = ay; ax = bx; ay = by; bx = tx; by = ty; }
    if (cy < ay) { tx = ax; ty = ay; ax = cx; ay = cy; cx = tx; cy = ty; }
    if (cy < by) { tx = bx; ty = by; bx = cx; by = cy; cx = tx; cy = ty; }
    if (cy - ay < 1) return;
    for (var y = Math.ceil(ay); y < cy; y += STRIP) {
      var xa = ax + (cx - ax) * (y - ay) / (cy - ay);
      var xb;
      if (y < by) xb = by - ay < 0.5 ? bx : ax + (bx - ax) * (y - ay) / (by - ay);
      else xb = cy - by < 0.5 ? bx : bx + (cx - bx) * (y - by) / (cy - by);
      var l = Math.min(xa, xb), r = Math.max(xa, xb);
      game.draw.rect(l, y, r - l + 1, STRIP, col, a);
    }
  }
  function quad(x1, y1, x2, y2, x3, y3, x4, y4, col, a) { tri(x1, y1, x2, y2, x3, y3, col, a); tri(x1, y1, x3, y3, x4, y4, col, a); }
  function outline(pts, col, w) {
    for (var i = 0; i < pts.length; i += 2) {
      var j = (i + 2) % pts.length;
      game.draw.line(pts[i], pts[i + 1], pts[j], pts[j + 1], col, w);
    }
  }

  function drawWorld() {
    var t = game.time.elapsed;
    var bt = songT / SPB;
    var storm = !demoMode && bt >= STORM_ANN;
    game.draw.gradient(0, HOR, [[0, C.sky0], [1, C.sky1]]);
    game.draw.gradient(HOR, H, [[0, C.fog], [0.3, C.snow2], [1, C.snow]]);
    // 遠景の山(ローポリ三角)
    var mts = [[-60, 330, 260], [220, 250, 300], [560, 300, 330], [860, 240, 280]];
    for (var m = 0; m < mts.length; m++) {
      var mx = mts[m][0], peak = HOR - mts[m][1], hw = mts[m][2];
      tri(mx - hw + jit(), HOR, mx + jit(), peak + jit(), mx + 20, HOR, '#9fb4cc');
      tri(mx + 20, HOR, mx + jit(), peak + jit(), mx + hw + jit(), HOR, '#c4d2e2');
      tri(mx - hw * 0.3, peak + mts[m][1] * 0.3, mx, peak, mx + hw * 0.3, peak + mts[m][1] * 0.3, C.snow);
      outline([mx - hw, HOR, mx, peak, mx + hw, HOR], '#7d90a8', 2);
    }
    // コース面
    var yb = H;
    var sb = (yb - HOR) / (FEET - HOR);
    quad(W / 2 - 6 + jit(), HOR, W / 2 + 6 + jit(), HOR, gx(COURSE_HW, sb) + jit(), yb, gx(-COURSE_HW, sb) + jit(), yb, C.course);
    game.draw.line(W / 2, HOR, gx(-COURSE_HW, sb), yb, C.shade, 3);
    game.draw.line(W / 2, HOR, gx(COURSE_HW, sb), yb, C.shade, 3);
    var vis = visLead();
    // 拍の線(染料の青い線。拍の頭でスキーヤーの足元を通る)
    var b0 = Math.floor(bt) - 1;
    for (var b = b0; b < b0 + 6; b++) {
      var lead = b * SPB - songT;
      if (lead < -0.18 || lead > vis + 0.2) continue;
      var s = sc(lead), y = gy(s);
      var fa = Math.max(0, Math.min(1, (vis + 0.2 - lead) / 0.4));
      game.draw.rect(gx(-COURSE_HW, s), y - 3 * s, COURSE_HW * 2 * s, Math.max(2, 8 * s), C.dye, 0.55 * fa);
    }
    // 木(コース脇。拍の線と同じ速さで流れる)
    var period = SPB / 2;
    var k0 = Math.floor(songT / period);
    for (var k = k0 + 7; k >= k0; k--) {
      var tl = k * period - songT;
      if (tl < -0.2) continue;
      var ts = sc(tl), tyy = gy(ts);
      var side = k % 2 ? 1 : -1;
      var tx = gx(side * (COURSE_HW + 90 + (k % 3) * 70), ts);
      var th = 260 * ts, tw = 90 * ts;
      var ta = Math.max(0, Math.min(1, (vis + 0.4 - tl) / 0.5));
      if (ta <= 0) continue;
      game.draw.rect(tx - 8 * ts, tyy - 30 * ts, 16 * ts, 30 * ts, '#6a4a2a', ta);
      tri(tx - tw, tyy - 30 * ts, tx + jit(), tyy - th + jit(), tx, tyy - 30 * ts, C.treeD, ta);
      tri(tx, tyy - 30 * ts, tx + jit(), tyy - th + jit(), tx + tw, tyy - 30 * ts, C.tree, ta);
    }
    // 霧(遠景を潰す。吹雪で手前まで上がる)
    var fogY = gy(sc(vis));
    for (var f = 0; f < 6; f++) game.draw.rect(0, HOR - 60, W, Math.max(0, fogY - HOR + 60) * (1 - f * 0.12), C.fog, 0.22);
    if (storm) game.draw.rect(0, 230, W, H - 230, '#ffffff', Math.min(0.18, (bt - STORM_ANN) * 0.05));
    // 雪
    var wind = storm ? 260 : 30;
    for (var i = 0; i < flakes.length; i++) {
      var fl = flakes[i];
      var fy = 230 + ((fl.y + t * fl.v * (storm ? 2.2 : 1)) % (H - 230));
      var fx = (fl.x - t * wind + W * 10) % W;
      if (!storm && i > 35) continue;
      game.draw.rect(fx, fy, fl.s, fl.s, '#ffffff', 0.85);
    }
  }

  function pole(x, base, h, s, col, a) {
    game.draw.rect(x - 7 * s, base - h, 14 * s, h, col, a);
    game.draw.rect(x - 7 * s, base - h, 14 * s, 8 * s, C.ink, a);
  }

  function drawGateAt(g, lead, flash) {
    var s = sc(lead) * (flash ? 1.12 : 1);
    var base = gy(sc(lead));
    var L = gx(-GATE_HW, s), R = gx(GATE_HW, s);
    var vis = visLead();
    var a = flash ? 1 : Math.max(0, Math.min(1, (vis - lead) / 0.35));
    if (a <= 0) return;
    var col = flash ? '#ffffff' : null;
    var near = !flash && lead < SPB && lead > -0.05 && g.st === 0;
    var edge = near && Math.floor(game.time.elapsed * 12) % 2 === 0;
    if (g.type === 'J') {
      pole(L, base, 150 * s, s, col || C.red, a); pole(R, base, 150 * s, s, col || C.red, a);
      var y1 = base - 110 * s, y2 = base - 60 * s;
      quad(L + jit(), y1, R + jit(), y1, R, y2, L, y2, col || '#ffffff', a);
      for (var sg = 0; sg < 6; sg++) {
        var sx0 = L + (R - L) * (sg / 6) + 4, sx1 = L + (R - L) * ((sg + 0.5) / 6);
        if (!col) quad(sx0, y1, sx1, y1, sx1, y2, sx0, y2, C.red, a);
      }
      outline([L, y1, R, y1, R, y2, L, y2], C.ink, 3);
      if (near) outline([L, base - 360 * s, R, base - 360 * s, R, y1 - 8 * s, L, y1 - 8 * s], edge ? '#ffffff' : C.yel, 5);
    } else if (g.type === 'C') {
      pole(L, base, 360 * s, s, col || C.shade, a); pole(R, base, 360 * s, s, col || C.shade, a);
      var c1 = base - 350 * s, c2 = base - 190 * s;
      quad(L + jit(), c1 + jit(), R + jit(), c1, R, c2 + jit(), L, c2, col || C.mag, a);
      quad(L, c2 - 30 * s, R, c2 - 30 * s, R, c2, L, c2, col || C.yel, a);
      for (var tt = 0; tt < 9; tt++) { var txx = L + (R - L) * (tt + 0.5) / 9; game.draw.line(txx, c2, txx, c2 + 26 * s, col || C.yel, Math.max(2, 5 * s)); }
      outline([L, c1, R, c1, R, c2, L, c2], C.ink, 3);
      if (near) outline([L, c2 + 34 * s, R, c2 + 34 * s, R, base - 4, L, base - 4], edge ? '#ffffff' : C.yel, 5);
    } else {
      var cx = W / 2;
      // open=+1 なら右が空く → 板は左半分
      var bx0 = g.open > 0 ? L : cx - 40 * s, bx1 = g.open > 0 ? cx + 40 * s : R;
      pole(L, base, 360 * s, s, col || C.red, a); pole(R, base, 360 * s, s, col || C.red, a);
      quad(bx0 + jit(), base - 360 * s, bx1 + jit(), base - 360 * s, bx1, base, bx0, base, col || C.rock, a);
      quad(bx0, base - 360 * s, bx1, base - 360 * s, bx1, base - 300 * s, bx0, base - 300 * s, col || C.rockD, a);
      outline([bx0, base - 360 * s, bx1, base - 360 * s, bx1, base, bx0, base], C.ink, 3);
      // 空いている側の旗
      var fx = g.open > 0 ? R : L;
      var fdir = g.open > 0 ? -1 : 1;
      tri(fx, base - 360 * s, fx, base - 260 * s, fx + fdir * 90 * s, base - 310 * s, col || C.yel, a);
      if (near) {
        var o0 = g.open > 0 ? cx + 50 * s : L + 10 * s, o1 = g.open > 0 ? R - 10 * s : cx - 50 * s;
        outline([o0, base - 350 * s, o1, base - 350 * s, o1, base - 4, o0, base - 4], edge ? '#ffffff' : C.yel, 5);
      }
    }
  }

  function drawGates() {
    // 奥から順に描く
    for (var i = gates.length - 1; i >= 0; i--) {
      var g = gates[i];
      if (stopInfo && stopInfo.g === g) continue;
      var lead = g.t - songT;
      if (lead > VIS_CLEAR + 0.3 || lead < -0.16) continue;
      if (lead < 0) continue;
      drawGateAt(g, lead, false);
    }
  }
  function drawGatesFront() {
    for (var i = gates.length - 1; i >= 0; i--) {
      var g = gates[i];
      if (stopInfo && stopInfo.g === g) continue;
      var lead = g.t - songT;
      if (lead >= 0 || lead < -0.16) continue;
      drawGateAt(g, lead, false);
    }
  }

  function drawFinishArch() {
    if (demoMode) return;
    var lead = endT - songT;
    if (lead > visLead() + 0.2 || lead < -0.16) return;
    var s = sc(lead), base = gy(s);
    var L = gx(-COURSE_HW, s), R = gx(COURSE_HW, s);
    pole(L, base, 420 * s, s, C.ink); pole(R, base, 420 * s, s, C.ink);
    for (var c = 0; c < 12; c++) {
      var x0 = L + (R - L) * c / 12, x1 = L + (R - L) * (c + 1) / 12;
      game.draw.rect(x0, base - 420 * s, x1 - x0, 40 * s, c % 2 ? C.ink : '#ffffff');
      game.draw.rect(x0, base - 380 * s, x1 - x0, 40 * s, c % 2 ? '#ffffff' : C.ink);
    }
  }

  function drawSkier() {
    var t = game.time.elapsed;
    var px = 14;
    var art = Math.floor(t * 6) % 2 ? SK_B : SK_A;
    var x = W / 2, y = FEET, lift = 0, dx = 0;
    var k = pose.type ? (songT - pose.t) / 0.4 : 9;
    var env = k < 0 ? 0 : k < 0.15 ? k / 0.15 : k < 0.7 ? 1 : k < 1 ? (1 - k) / 0.3 : 0;
    if (fallT > 0) art = SK_FALL;
    else if (over && won) art = SK_FACE;
    else if (env > 0 && pose.type === 'J') { art = SK_JUMP; lift = 170 * env; }
    else if (env > 0 && pose.type === 'C') art = SK_CROUCH;
    else if (env > 0 && pose.type === 'S') dx = pose.dir * 230 * env;
    x += dx + Math.sin(songT * Math.PI * (BPM / 60) / 2) * 14;
    // 接地影
    for (var e = 0; e < 3; e++) game.draw.rect(x - 90 + e * 14, y + 6 + e * 4, 180 - e * 28, 6, C.shade, 0.18 - lift / 1500);
    var wpx = art[0].length * px, hpx = art.length * px;
    if (art !== SK_FALL) {
      // スキー板と杖
      game.draw.rect(x - 50, y - 16 - lift, 22, 50, C.red);
      game.draw.rect(x + 28, y - 16 - lift, 22, 50, C.red);
      if (art !== SK_CROUCH) {
        game.draw.line(x - 80, y - 110 - lift, x - 120, y + 10 - lift, C.ink, 5);
        game.draw.line(x + 80, y - 110 - lift, x + 120, y + 10 - lift, C.ink, 5);
      }
    }
    game.draw.sprite(art, SPAL, x - wpx / 2, y - hpx - lift, px, { anchor: 'topleft' });
    if (art === SK_FALL) game.draw.circle(x + 70, y - 120, 18 + Math.sin(t * 20) * 4, C.yel, 0.8);
  }

  function drawStop() {
    if (!(stopT > 0 && stopInfo)) return;
    var blink = Math.floor(stopT * 20) % 2 === 0;
    drawGateAt(stopInfo.g, 0, blink);
    if (!blink) drawGateAt(stopInfo.g, 0.0, false);
  }

  function drawPads(active) {
    game.draw.gradient(PAD_TOP - 40, H, [[0, '#b8cce4'], [1, '#8aa6c8']]);
    game.draw.rect(0, PAD_TOP - 40, W, 6, C.shade);
    for (var i = 0; i < 3; i++) {
      var p = POSES[i];
      var cx = PAD_X[i], top = PAD_TOP + (padDown[i] > 0 ? 12 : 0);
      var l = cx - PAD_W / 2;
      game.draw.rect(l + 8, PAD_TOP + 14, PAD_W, PAD_H, C.shade, 0.6);
      game.draw.rect(l, top, PAD_W, PAD_H, padDown[i] > 0 ? C.yel : '#ffffff');
      outline([l, top, l + PAD_W, top, l + PAD_W, top + PAD_H, l, top + PAD_H], active ? C.shade : '#9ab0c8', 6);
      // 札の絵: 門の形 + その体勢の小さなスキーヤー
      var gb = top + PAD_H - 40;
      if (p === 'J') {
        game.draw.rect(l + 40, gb - 50, PAD_W - 80, 26, C.red);
        game.draw.rect(l + 30, gb - 70, 14, 70, C.red); game.draw.rect(l + PAD_W - 44, gb - 70, 14, 70, C.red);
        game.draw.sprite(SK_JUMP, SPAL, cx - 36, gb - 66 - 11 * 6 - 30, 6, { anchor: 'topleft' });
        game.draw.line(cx, gb - 76, cx, gb - 96, C.shade, 4);
      } else if (p === 'C') {
        game.draw.rect(l + 30, top + 30, PAD_W - 60, 60, C.mag);
        game.draw.rect(l + 30, top + 90, PAD_W - 60, 14, C.yel);
        game.draw.rect(l + 22, top + 24, 12, PAD_H - 64, C.shade); game.draw.rect(l + PAD_W - 34, top + 24, 12, PAD_H - 64, C.shade);
        game.draw.sprite(SK_CROUCH, SPAL, cx - 36, gb - 9 * 6, 6, { anchor: 'topleft' });
      } else {
        game.draw.rect(l + 30, top + 40, PAD_W / 2 - 30, PAD_H - 80, C.rock);
        game.draw.rect(l + 30, top + 40, PAD_W / 2 - 30, 20, C.rockD);
        game.draw.sprite(SK_A, SPAL, cx + 30, gb - 13 * 6, 6, { anchor: 'topleft' });
      }
      game.draw.rect(l, top + PAD_H - 16, PAD_W, 16, C.shade, 0.3);
    }
  }

  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, HUD_H, [[0, '#1e3a5e'], [1, '#2c5a8a']]);
    game.draw.rect(0, HUD_H - 4, W, 4, '#ffffff', 0.6);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 76, 48, '#ffffff', 'left');
    txt('BEST ' + prevBest, 40, 138, 30, C.yel, 'left');
    txt(cleared + ' / ' + gates.length, W - 40, 76, 48, '#ffffff', 'right');
    for (var m = 0; m < MAX_MISS; m++) game.draw.circle(W - 70 - m * 56, 140, 18, m < misses ? C.red : '#5a7aa0');
    // 進捗(コースの残り)
    var prog = Math.max(0, Math.min(1, songT / endT));
    game.draw.rect(60, 196, W - 120, 12, '#14284a');
    game.draw.rect(60, 196, (W - 120) * prog, 12, C.yel);
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) game.draw.circle(W / 2 - 90 + b * 60, 140, b === inBar ? 16 : 10, b === inBar ? '#ffffff' : '#5a7aa0');
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 90, 36, C.yel);
  }

  function drawScene(active) {
    drawWorld();
    drawFinishArch();
    drawGates();
    drawSkier();
    drawGatesFront();
    drawStop();
    drawPads(active);
    if (judgeT > 0) txt(judgeW, W / 2, Math.round(H * 0.42), 84, judgeC);
  }

  // ---- ATTRACT: 実ロジックで札を押してすり抜け、4つ目で札を間違えて転ぶ ----
  var demo = { t: 0, pad: 0, press: 0 };
  var DEMO_LEN = DEMO_BEATS * SPB + 0.9;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < gates.length; i++) {
      var g = gates[i];
      if (g.st !== 0 || g.tried) continue;
      var want = g.err ? 'C' : g.type;
      if (g.t - songT < SPB * 1.2) demo.pad = POSES.indexOf(want);
      if (songT >= g.t - 0.004) { g.tried = true; demo.press = 0.18; press(want); }
      break;
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    if (songT > DEMO_BEATS * SPB + 0.6) running = false;
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < PAD_TOP - 40) { game.fx.burst(x, y, { color: '#ffffff', count: 3, speed: 80 }); return; }
    var i = x < W / 3 ? 0 : x < (W * 2) / 3 ? 1 : 2;
    var r = press(POSES[i]);
    game.fx.burst(PAD_X[i], PAD_TOP + 40, { color: r === 'hit' ? C.yel : r === 'free' ? '#ffffff' : C.red, count: r === 'hit' ? 8 : 4, speed: 180 });
    if (r === 'free') game.audio.play('se_tap', 0.2);
  });

  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(true);
      drawHud(false);
      game.draw.hand(PAD_X[demo.pad], PAD_TOP + 150 + (demo.press > 0 ? 0 : 50), { press: demo.press > 0, scale: 13 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 4, 100, C.yel);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, '#ffffff');
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, HOR - 160, 54, C.red);
      else txt('TAP TO START', W / 2, HOR - 160, 50, C.shade);
      return;
    }

    if (state === S.RESULT) {
      drawScene(false);
      drawHud(false);
      game.draw.rect(70, 290, W - 140, 880, '#ffffff', 0.95);
      outline([70, 290, W - 70, 290, W - 70, 1170, 70, 1170], C.shade, 8);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.yel : C.red);
      txt('SCORE ' + score, W / 2, 530, 64, C.shade);
      txt(cleared + ' / ' + gates.length, W / 2, 625, 60, C.red);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 715, 36, C.shade);
      txt(maxCombo + ' COMBO', W / 2, 795, 44, C.tree);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 890, 62, C.yel);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 890, 46, C.shade);
      if (!won) txt('あと' + Math.max(1, gates.length - cleared - misses) + '門', W / 2, 985, 58, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1080, 42, C.shade);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, gates: cleared, total: gates.length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene(true);
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, HOR - 160, 120, C.red);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, HOR - 160, 110, won ? C.yel : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
