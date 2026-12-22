// K-DS-0059v2-sled-dog-start-dash.js
// 犬ぞりの号令待ち — フェイントの合図が拍の頭で鳴るあいだ指を押し続けて走り出す力を溜め、本物の合図が半拍食い込んで灯った瞬間にちょうど離して一気に駆け出す
// 操作: 下の大きなパッドを押し続けると先頭の犬が身を低くして力が溜まる(下の溜めゲージ: 1つ目の線で走れる、2つ目の線まで溜めるとPERFECTが出せる)。スタート台の旗手は拍の頭で旗を半分上げて短い角笛と黄色の灯(フェイント)、本物は拍の頭より半拍早い裏で旗を振り下ろし長い角笛と緑の灯。緑の瞬間に指を離すと駆け出す(離した瞬間で判定)。合図は下の帯を右から流れてきて0.7秒前に見える(黄の半旗=フェイント、緑の旗=本物)。フェイントや合図前に離すとフライングでMISS、緑を過ぎても押しっぱなし・押していない・溜めが1つ目の線に届かないのもMISS
// 終わり: 前奏1小節+5本のスタート(140BPM・34拍・約14.6秒)を走り出してCLEAR(判定点+溜め+連続+残りMISS)。MISS 2回でGAME OVER
// @mechanic: hold_charge
// @theme: sled_dog_start_dash
// 世界観: 雪原の犬ぞりレースのスタート地点で、先頭の犬がそりを引く仲間と身を低くして力を溜め、旗手のフェイントに釣られず、食い込んで鳴る本物の角笛と旗の振り下ろしでちょうど飛び出す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・走り出せた本数・PERFECT/GOOD/MISS数・一番近かったずれ(ミリ秒)・最大連続
// スタイル: 90s LOW POLY
// @art-direction: ice
var STYLE = { bg: ['#93a9c2', '#dfe7ee'], main: ['#f2f4f6', '#8796ab', '#4a5568'], accent: ['#f0a830', '#58c46a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s LOW POLY: 面はベタ塗りの三角形(横ストリップで塗る)、輪郭は line、頂点を毎フレームわずかに揺らし、遠景はフォグで潰す
  var SKY = STYLE.bg[0], FOG = STYLE.bg[1];
  var SNOW = STYLE.main[0], ROCK = STYLE.main[1], DEEP = STYLE.main[2];
  var AMB = STYLE.accent[0], GRN = STYLE.accent[1];
  var RED = '#d9503a', INK = '#1d2430';

  var GAME_TITLE = 'SLED DASH';
  var BPM = 140;
  var SPB = 60 / BPM;              // 1拍 約0.43秒
  var LEAD = 0.05;
  var PERFECT_W = 0.05, GOOD_W = 0.11;
  var READY_T = 0.8;
  var TOTAL_BEATS = 34;            // 前奏4拍 + 6拍×5本 = 34拍 = 約14.6秒
  var TIME_LIMIT = 15;
  var MISS_MAX = 2;
  var MIN_CHARGE = 1, FULL_CHARGE = 2;   // 溜めの拍数
  var GROUND_Y = 1150, LINE_X = 640;
  var TRACK_Y = 1300, NOW_X = 180, PXB = 420;   // 合図の帯: 1拍=420px、右から1.6拍(約0.7秒)先まで見える

  // スタート [始まり, フェイントの拍頭..., 本物, 終わり](単位: 拍)。本物はいつも強拍(小節の頭か3拍目)の半拍前に食い込む。
  // 4本目だけは長く溜めて、フェイント4回のあとの次の小節頭の食いで出る
  var HEATS = [
    { s: 4, f: [6], g: 7.5, e: 10 },
    { s: 10, f: [11, 13], g: 13.5, e: 16 },
    { s: 16, f: [17, 18, 19], g: 19.5, e: 22 },
    { s: 22, f: [23, 24, 25, 26], g: 27.5, e: 28 },
    { s: 28, f: [29, 30, 31], g: 31.5, e: 34 }
  ];
  // デモ: 1本目は2拍溜めて緑でPERFECT、2本目は2つ目のフェイントで離してフライング
  var DEMO_HEATS = [
    { s: 0, f: [2], g: 3.5, e: 6 },
    { s: 6, f: [7, 9], g: 9.5, e: 12, fail: 9 }
  ];
  var DEMO_BEATS = 12;

  // ---- スプライト ----
  var DOG_A = [
    '...........dd.',
    '..........dwwd',
    'd........dwewd',
    '.d......ddwwwk',
    '..dddddddddww.',
    '..dwwwwwwwwd..',
    '..ddwwwwwwdd..',
    '...d.d..d.d...',
    '...d.d..d.d...'
  ];
  var DOG_C = [
    '..............',
    '..............',
    '...........dd.',
    'd.........dwwd',
    '.dd......dwewd',
    '..ddddddddwwwk',
    '..dwwwwwwwwdd.',
    '..ddwwwwwwdd..',
    '.dd.dd..dd.dd.'
  ];
  var DOG_R1 = [
    '...........dd.',
    '..........dwwd',
    'dd.......dwewd',
    '..d.....ddwwwk',
    '..dddddddddww.',
    '..dwwwwwwwwd..',
    '.ddwwwwwwwwdd.',
    'd.d.......d.dd',
    '..............'
  ];
  var DOG_R2 = [
    '...........dd.',
    '..........dwwd',
    '.........dwewd',
    'ddd.....ddwwwk',
    '..dddddddddww.',
    '..dwwwwwwwwd..',
    '..ddwwwwwwdd..',
    '...dd....dd...',
    '...d......d...'
  ];
  var DOG_PAL = { d: DEEP, w: SNOW, e: INK, k: INK };
  var MUSHER = [
    '..hhh....',
    '.hhhhh...',
    '.hssse...',
    '..ss.....',
    '.rrrr....',
    'rrrrrrr..',
    '.rrrr.r..',
    '.rr.r..r.',
    '.dd.d..r.',
    'bbbbbbbbb',
    'b.......b'
  ];
  var MUSHER_PAL = { h: DEEP, s: '#e9c9a8', e: INK, r: RED, d: DEEP, b: '#6b4a32' };
  var STARTER = [
    '..hhh..',
    '.hhhhh.',
    '.sesse.',
    '..sss..',
    '.ggggg.',
    'gggggg.',
    'g.ggg..',
    '..ggg..',
    '..d.d..',
    '..d.d..'
  ];
  var STARTER_PAL = { h: '#2f3a4a', s: '#e9c9a8', e: INK, g: '#3e6fa8', d: DEEP };
  var PAW = ['.p.p.', 'p.p.p', '.....', '.ppp.', 'ppppp', '.ppp.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, heats, endBeat, running, songT, schedB, beatN, eighthN, readyT, realT, hitStop;
  var score, combo, maxCombo, perfects, goods, misses, starts, bestMs;
  var over, won, outroT, prevBest, holding, pressT, teamX, teamV, flagT, flagKind, lampT, lampKind, failFx, puffs, ms3, beatPulse, offPulse;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function beatPos() { return songT / SPB; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var src = demoMode ? DEMO_HEATS : HEATS;
    heats = [];
    for (var i = 0; i < src.length; i++) {
      var h = src[i];
      heats.push({ s: h.s, f: h.f.slice(), g: h.g, e: h.e, fail: h.fail, res: '', fired: {}, goFired: false, idx: i });
    }
    endBeat = demoMode ? DEMO_BEATS : TOTAL_BEATS;
    running = demoMode; songT = 0; schedB = 0; beatN = -1; eighthN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; starts = 0; bestMs = 999;
    over = false; won = false; outroT = 0; prevBest = game.best;
    holding = false; pressT = 0; teamX = 0; teamV = 0;
    flagT = 0; flagKind = ''; lampT = 0; lampKind = ''; failFx = null; puffs = []; ms3 = false;
    beatPulse = 0; offPulse = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function curHeat() {
    var bp = beatPos();
    for (var i = 0; i < heats.length; i++) if (bp >= heats[i].s && bp < heats[i].e) return heats[i];
    return null;
  }
  function chargeBeats() { return holding ? (songT - pressT) / SPB : 0; }

  // ---- 伴奏(オリジナル・Aマイナー)。ベースと旋律が小節の頭・3拍目の半拍前に食い込む ----
  var BASS = [
    [['A2', 0.5], ['R', 0.5]], [['R', 0.5], ['C3', 0.5]], [['R', 0.5], ['R', 0.5]], [['E2', 0.5], ['G2', 0.5]]
  ];
  var MEL = [
    [['E5', 0.5], ['R', 0.5]], [['G5', 0.5], ['A5', 0.5]], [['R', 0.5], ['G5', 0.5]], [['E5', 0.5], ['D5', 0.5]],
    [['C5', 0.5], ['R', 0.5]], [['D5', 0.5], ['E5', 0.5]], [['R', 0.5], ['C5', 0.5]], [['B4', 0.5], ['E5', 0.5]]
  ];
  function playBeat(b) {
    if (demoMode) return;
    var ib = b % 4, intro = b < 4;
    game.audio.melody(MEL[b % 8], { tempo: BPM, wave: 'square', volume: intro ? 0.012 : 0.022, bass: BASS[ib], bassWave: 'triangle', bassVolume: 0.13 });
    game.audio.melody([[2900, 0.06], ['R', 0.44], [2300, 0.05], ['R', 0.45]], { tempo: BPM, wave: 'square', volume: 0.012 });
    if (ib === 0 || ib === 2) game.audio.tone(80, 0.12, { wave: 'triangle', volume: 0.2, slide: -30 });
    if (intro) game.audio.tone(ib === 0 ? 1320 : 990, 0.05, { wave: 'triangle', volume: 0.06 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < endBeat && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < endBeat && songT >= (beatN + 1) * SPB) { beatN++; beatPulse = 1; }
    var e8 = Math.floor(songT / (SPB / 2));
    if (e8 > eighthN) { eighthN = e8; if (e8 % 2 === 1) offPulse = 1; }
    var bp = beatPos();
    for (var i = 0; i < heats.length; i++) {
      var h = heats[i];
      if (bp >= h.s && !h.lined) { h.lined = true; if (teamV <= 0) teamX = -520; sfx(660, 0.06, { wave: 'triangle', volume: 0.06 }); }
      for (var k = 0; k < h.f.length; k++) {
        if (!h.fired[k] && bp >= h.f[k]) {
          h.fired[k] = true;
          if (!h.res) { flagT = 0.3; flagKind = 'fake'; lampT = 0.3; lampKind = 'fake'; sfx(330, 0.08, { wave: 'square', volume: 0.06 }); }
        }
      }
      if (!h.goFired && bp >= h.g) {
        h.goFired = true;
        if (!h.res) { flagT = 0.6; flagKind = 'go'; lampT = 0.6; lampKind = 'go'; sfx(440, 0.4, { wave: 'square', volume: 0.07 }); sfx(660, 0.4, { wave: 'triangle', volume: 0.05 }); }
      }
      if (!h.res && songT > h.g * SPB + GOOD_W + 0.02) {
        failHeat(h, holding ? 'held' : 'none');
        if (over || hitStop > 0) return;
      }
    }
    if (bp >= endBeat + 0.2) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  // ---- 入力(本番の指もATTRACTのゴーストも同じ関数) ----
  function startHold() {
    if (!running || hitStop > 0 || over || holding) return;
    holding = true; pressT = songT;
    sfx(180, 0.08, { wave: 'triangle', volume: 0.06, slide: 60 });
  }
  function releaseHold() {
    if (!holding) return;
    var charge = chargeBeats();
    holding = false;
    if (!running || hitStop > 0 || over) return;
    var h = curHeat();
    if (!h || h.res || beatPos() < h.s + 1) {
      // 整列中・走り出した後の離しは何も起きない(力が抜けるだけ)
      sfx(150, 0.06, { wave: 'triangle', volume: 0.04 });
      return;
    }
    var d = songT - h.g * SPB;
    if (d < -GOOD_W) { failHeat(h, 'early'); return; }
    if (d > GOOD_W) { failHeat(h, 'late'); return; }
    if (charge < MIN_CHARGE) { failHeat(h, 'weak'); return; }
    var w = (Math.abs(d) <= PERFECT_W && charge >= FULL_CHARGE) ? 'PERFECT' : 'GOOD';
    dash(h, w, d, charge);
  }

  function dash(h, w, d, charge) {
    h.res = w;
    starts++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    var ms = Math.round(Math.abs(d) * 1000);
    if (ms < bestMs) bestMs = ms;
    score += (w === 'PERFECT' ? 300 : 150) + Math.round(Math.min(charge, 3) * 30) + Math.min(combo, 5) * 40;
    teamV = w === 'PERFECT' ? 2300 : 1600;
    for (var i = 0; i < 10; i++) puffs.push({ x: 300 + i * 30, y: GROUND_Y + 10, vx: -200 - i * 40, vy: -120 - (i % 3) * 60, life: 0.6 });
    if (demoMode) game.fx.popup(w, LINE_X, 820, { color: w === 'PERFECT' ? AMB : SNOW, size: 56 });
    else game.feedback.good(LINE_X, 820, { text: w, color: w === 'PERFECT' ? AMB : SNOW, size: w === 'PERFECT' ? 60 : 48, count: 14, volume: 0.12 });
    game.fx.burst(LINE_X - 40, GROUND_Y - 30, { color: w === 'PERFECT' ? GRN : SNOW, count: 14, speed: 360 });
    if (!demoMode) game.audio.play('se_jump', 0.4);
    sfx(w === 'PERFECT' ? 1046 : 784, 0.12, { wave: 'square', volume: 0.05, slide: 300 });
    if (!demoMode && starts === 3 && !ms3) {
      ms3 = true;
      game.audio.play('se_milestone', 0.55);
      game.fx.popup('NICE 3', W / 2, 560, { color: GRN, size: 84 });
    }
  }

  function failHeat(h, why) {
    if (h.res) return;
    h.res = 'miss';
    misses++; combo = 0;
    hitStop = 0.45;
    failFx = { t: 0.45, why: why };
    if (why === 'early') { flagT = 0.9; flagKind = 'stop'; lampT = 0.9; lampKind = 'stop'; }
    sfx(120, 0.32, { wave: 'sawtooth', volume: 0.06, slide: -40 });
    var x = 600 + teamX, y = 980;
    if (demoMode) { game.fx.popup('MISS', x, y - 60, { color: RED, size: 58 }); game.fx.shake(5, 0.22); }
    else game.feedback.bad(x, y - 60, { text: 'MISS', shake: 10, flashColor: SNOW });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.3; running = false; holding = false;
    if (ok) {
      score += Math.max(0, MISS_MAX - misses) * 200;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(120 + i * 140, 420 + (i % 3) * 150, { color: [GRN, AMB, SNOW][i % 3], count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (failFx) failFx.t = hitStop;
      if (hitStop <= 0) failFx = null;
      return;
    }
    stepPlay(dt);
    physics(dt);
  }

  function physics(dt) {
    if (teamV > 0) {
      teamX += teamV * dt; teamV += 600 * dt;
      // 画面の右へ走り抜けたら、次のスタートのために左から整列し直す
      if (teamX > 1300) { teamX = -520; teamV = 0; }
    } else teamX += (0 - teamX) * Math.min(1, dt * 7);
    if (flagT > 0) flagT -= dt;
    if (lampT > 0) lampT -= dt;
    var ch = chargeBeats();
    if (holding && Math.random() < dt * (4 + ch * 6)) puffs.push({ x: 560 + Math.random() * 60, y: GROUND_Y + 8, vx: -60 - Math.random() * 80, vy: -60 - Math.random() * 80, life: 0.5 });
    for (var i = puffs.length - 1; i >= 0; i--) {
      var p = puffs[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt;
      if (p.life <= 0) puffs.splice(i, 1);
    }
  }

  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    game.audio.tone(240, 0.05, { wave: 'triangle', volume: 0.04 });
    game.fx.burst(560, GROUND_Y + 10, { color: SNOW, count: 4, speed: 120 });
    startHold();
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !holding) return;
    game.audio.tone(520, 0.04, { wave: 'square', volume: 0.03 });
    releaseHold();
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画: ローポリ ----
  function jit(i) { return Math.sin(game.time.elapsed * 31 + i * 1.7) * 1.4; }
  function tri(x1, y1, x2, y2, x3, y3, col, a) {
    // 横ストリップで三角形を塗る
    var p = [[x1, y1], [x2, y2], [x3, y3]].sort(function(m, n) { return m[1] - n[1]; });
    var top = p[0], mid = p[1], bot = p[2];
    function xAt(pa, pb, y) { return pb[1] === pa[1] ? pa[0] : pa[0] + (pb[0] - pa[0]) * (y - pa[1]) / (pb[1] - pa[1]); }
    for (var y = Math.ceil(top[1]); y < bot[1]; y += 2) {
      var xa = xAt(top, bot, y);
      var xb = y < mid[1] ? xAt(top, mid, y) : xAt(mid, bot, y);
      var l = Math.min(xa, xb), r = Math.max(xa, xb);
      game.draw.rect(l, y, r - l + 1, 2, col, a);
    }
  }
  function triEdge(x1, y1, x2, y2, x3, y3, col) {
    game.draw.line(x1, y1, x2, y2, col, 2); game.draw.line(x2, y2, x3, y3, col, 2); game.draw.line(x3, y3, x1, y1, col, 2);
  }
  var PEAKS = [
    [-80, 900, 180, 470, 420, 900], [260, 900, 520, 520, 760, 900], [600, 900, 860, 430, 1160, 900]
  ];
  function drawWorld() {
    game.draw.gradient(230, 900, [[0, SKY], [1, FOG]]);
    // 遠い山(稜線で明暗を分けた面)
    for (var i = 0; i < PEAKS.length; i++) {
      var m = PEAKS[i];
      var px = m[2] + jit(i), py = m[3] + jit(i + 3);
      tri(m[0], m[1], px, py, (m[0] + m[4]) / 2 + 40, m[1], ROCK);
      tri((m[0] + m[4]) / 2 + 40, m[1], px, py, m[4], m[5], DEEP);
      tri(px - (px - m[0]) * 0.28, py + (m[1] - py) * 0.28, px, py, px + (m[4] - px) * 0.22, py + (m[1] - py) * 0.22, SNOW);
      triEdge(m[0], m[1], px, py, m[4], m[5], INK);
    }
    // フォグ
    game.draw.rect(0, 640, W, 260, FOG, 0.45);
    game.draw.rect(0, 780, W, 120, FOG, 0.4);
    // 雪原(三角の面を並べる)
    game.draw.rect(0, 900, W, TRACK_Y - 900, SNOW);
    for (var k = 0; k < 6; k++) {
      var x0 = k * 200 - 40;
      tri(x0, 900, x0 + 200, 900, x0 + 100 + jit(k + 7), 1010, k % 2 ? '#e3e9ef' : '#d4dce6');
      tri(x0 + 100, 1010, x0 + 300, 1010, x0 + 200 + jit(k + 9), 900, '#eef2f5', 0.8);
    }
    // そりの道(奥へ細くなる帯)と轍
    tri(0, 1080, W, 1060, W, 1250, '#cfd8e2');
    tri(0, 1080, 0, 1270, W, 1250, '#c3cdd9');
    game.draw.line(0, 1190, W, 1176, ROCK, 3);
    game.draw.line(0, 1222, W, 1208, ROCK, 3);
    // 針葉樹(三角2枚)
    for (var t = 0; t < 4; t++) {
      var tx = 80 + t * 120, ty = 1000 - (t % 2) * 20;
      tri(tx - 40, ty, tx + 40, ty, tx + jit(t + 20), ty - 120, '#3f6b5a');
      tri(tx, ty, tx + 40, ty, tx + jit(t + 20), ty - 120, '#2c4d41');
      game.draw.rect(tx - 6, ty, 12, 20, '#5b4636');
    }
    // スタートのゲート(柱と市松の横幕)と白線
    game.draw.rect(LINE_X - 10, 820, 20, 330, DEEP);
    game.draw.rect(1010, 820, 20, 330, DEEP);
    for (var c = 0; c < 10; c++) game.draw.rect(LINE_X + 10 + c * 37, 820 + (c % 2) * 18, 37, 18, c % 2 ? INK : SNOW);
    for (var c2 = 0; c2 < 10; c2++) game.draw.rect(LINE_X + 10 + c2 * 37, 838 - (c2 % 2) * 18, 37, 18, c2 % 2 ? SNOW : INK);
    tri(LINE_X - 6, 1060, LINE_X + 14, 1060, LINE_X + 22, 1260, RED, 0.85);
    tri(LINE_X - 6, 1060, LINE_X + 2, 1262, LINE_X + 22, 1260, RED, 0.85);
  }

  function drawStarterAndLamps() {
    var t = game.time.elapsed;
    // 旗手(台の上)
    tri(800, 1040, 920, 1040, 860, 1000, '#7d5b42');
    game.draw.rect(800, 1040, 120, 60, '#6b4a32');
    var shake = flagKind === 'stop' && flagT > 0 ? Math.sin(t * 40) * 10 : 0;
    game.draw.sprite(STARTER, STARTER_PAL, 860 + shake, 960, 9, { anchor: 'center' });
    // 旗: ふだんは高く掲げ、フェイントで半分揺らし、本物で振り下ろす
    var hx = 890 + shake, hy = 920;
    var ang;
    if (flagKind === 'go' && flagT > 0) ang = 0.3;
    else if (flagKind === 'fake' && flagT > 0) ang = -0.6 + Math.sin(t * 30) * 0.15;
    else ang = -1.45;
    var px = hx + Math.cos(ang) * 150, py = hy + Math.sin(ang) * 150;
    game.draw.line(hx, hy, px, py, '#5b4636', 7);
    var fc = flagKind === 'go' && flagT > 0 ? GRN : (flagKind === 'stop' && flagT > 0 ? RED : AMB);
    var nx = Math.cos(ang + 1.57) * 60, ny = Math.sin(ang + 1.57) * 60;
    var bx = hx + Math.cos(ang) * 90, by = hy + Math.sin(ang) * 90;
    tri(px, py, bx, by, px + nx, py + ny, fc);
    tri(bx, by, bx + nx, by + ny, px + nx, py + ny, fc);
    triEdge(px, py, bx, by, px + nx, py + ny, INK);
    // 合図の灯の塔
    game.draw.rect(1000, 520, 70, 230, DEEP);
    game.draw.rect(1028, 750, 14, 70, DEEP);
    var fakeOn = lampKind === 'fake' && lampT > 0;
    var goOn = lampKind === 'go' && lampT > 0;
    var stopOn = lampKind === 'stop' && lampT > 0 && Math.floor(t * 10) % 2 === 0;
    game.draw.circle(1035, 565, 26, stopOn ? RED : '#5a3a34');
    game.draw.circle(1035, 635, 26, fakeOn ? AMB : '#5a4a2a');
    game.draw.circle(1035, 705, 26, goOn ? GRN : '#2f4a34');
    if (fakeOn) game.draw.circle(1035, 635, 40, AMB, 0.35);
    if (goOn) game.draw.circle(1035, 705, 48, GRN, 0.4);
  }

  function drawTeam() {
    var t = game.time.elapsed;
    var ch = chargeBeats();
    var running2 = teamV > 0;
    var crouch = holding ? Math.min(1, ch / FULL_CHARGE) : 0;
    var white = failFx && failFx.t > 0;
    var ox = teamX + (holding ? -crouch * 14 + Math.sin(t * 40) * crouch * 2 : 0);
    var dogs = [560, 440, 320];
    // 引き綱(溜めるほど張る)
    var sag = running2 ? 0 : 18 * (1 - crouch);
    game.draw.line(170 + ox, 1100, 340 + ox, 1098 + sag, '#6b4a32', 4);
    game.draw.line(340 + ox, 1098 + sag, 560 + ox, 1096 + sag * 0.5, '#6b4a32', 4);
    for (var i = 0; i < dogs.length; i++) {
      var art = running2 ? (Math.floor(t * 12 + i) % 2 ? DOG_R1 : DOG_R2) : (holding ? DOG_C : DOG_A);
      var bob = running2 ? 0 : (beatPulse > 0.6 && !holding ? -6 : 0);
      var pal = DOG_PAL;
      var sc = 9;
      if (white && i === 0) { pal = { d: '#ffffff', w: '#ffffff', e: '#ffffff', k: '#ffffff' }; sc = 9 * (1.25 + (0.45 - failFx.t)); }
      game.draw.circle(dogs[i] + ox, GROUND_Y + 34, 46, DEEP, 0.18);
      game.draw.sprite(art, pal, dogs[i] + ox, GROUND_Y - 4 + bob + crouch * 6, sc, { anchor: 'center' });
      game.draw.rect(dogs[i] + ox - 10, GROUND_Y - 6 + crouch * 6, 20, 6, ['#dd8368', '#87b8b4', '#e8bc72'][i]);
    }
    game.draw.sprite(MUSHER, MUSHER_PAL, 160 + ox, GROUND_Y - 8, 10, { anchor: 'center' });
    for (var p = 0; p < puffs.length; p++) game.draw.circle(puffs[p].x + (running2 ? 0 : ox), puffs[p].y, 10, SNOW, clamp(puffs[p].life * 1.6, 0, 1));
    if (running2) for (var s = 0; s < 6; s++) game.draw.line(0, 1000 + s * 30, 260 + (s % 3) * 80, 1000 + s * 30, SNOW, 3);
  }

  // 合図の帯: 拍の刻み(長=拍の頭、短=裏)と、黄の半旗(フェイント)・緑の旗(本物)が右から流れて左の線に重なる
  function drawTrack() {
    game.draw.rect(0, TRACK_Y - 10, W, 150, INK, 0.88);
    game.draw.rect(0, TRACK_Y - 10, W, 4, ROCK);
    var bp = beatPos();
    var ahead = 1.6;
    for (var b8 = Math.floor(bp * 2) - 1; b8 <= Math.ceil((bp + ahead) * 2) + 1; b8++) {
      if (b8 < 0) continue;
      var x = NOW_X + (b8 / 2 - bp) * PXB;
      if (x < 20 || x > W - 20) continue;
      var head = b8 % 2 === 0;
      game.draw.rect(x - 2, TRACK_Y + (head ? 10 : 40), 4, head ? 100 : 40, head ? SNOW : ROCK, head ? 0.6 : 0.5);
    }
    for (var i = 0; i < heats.length; i++) {
      var h = heats[i];
      for (var k = 0; k < h.f.length; k++) drawMark(h.f[k], bp, false, h.res !== '' && h.f[k] > bp);
      drawMark(h.g, bp, true, h.res !== '');
    }
    game.draw.rect(NOW_X - 4, TRACK_Y - 6, 8, 142, AMB);
    game.draw.sprite(PAW, { p: SNOW }, NOW_X - 70, TRACK_Y + 60, 8, { anchor: 'center', alpha: holding ? 1 : 0.5 });
  }
  function drawMark(at, bp, real, faded) {
    var dx = at - bp;
    if (dx > 1.6 || dx < -0.4) return;
    var x = NOW_X + dx * PXB, y = TRACK_Y + 60;
    var a = (faded ? 0.25 : 1) * clamp((1.6 - dx) * 2.5, 0, 1);
    game.draw.line(x, y - 46, x, y + 46, SNOW, 4);
    if (real) {
      tri(x, y - 46, x + 60, y - 30, x, y - 4, GRN, a);
      triEdge(x, y - 46, x + 60, y - 30, x, y - 4, INK);
    } else {
      tri(x, y - 46, x + 36, y - 38, x, y - 26, AMB, a);
      game.draw.line(x + 36, y - 38, x, y - 26, INK, 2);
    }
  }

  // 親指ゾーン: 大きな溜めパッドと溜めゲージ(1つ目の線=走れる、2つ目の線=PERFECTが出せる)
  function drawPad() {
    game.draw.gradient(1440, H, [[0, DEEP], [1, INK]]);
    var lit = holding;
    tri(50, 1470, 1030, 1470, 50, 1890, lit ? '#5d7290' : '#4a5a72');
    tri(1030, 1470, 1030, 1890, 50, 1890, lit ? '#52657f' : '#3f4e63');
    triEdge(50, 1470, 1030, 1470, 1030, 1890, ROCK);
    game.draw.line(50, 1470, 50, 1890, ROCK, 2); game.draw.line(50, 1890, 1030, 1890, ROCK, 2);
    var ch = chargeBeats();
    var heat = curHeat();
    if (running && !over && heat && !heat.res) {
      var inWindow = lit && ch >= MIN_CHARGE && Math.abs(songT - heat.g * SPB) <= GOOD_W;
      label(inWindow ? '指をはなす' : '長押しでためる', W / 2, 1849, 37, inWindow ? GRN : SNOW, 'center');
    }
    var squash = holding ? 0.8 : 1;
    game.draw.sprite(PAW, { p: lit ? SNOW : ROCK }, W / 2, 1630 + (holding ? 10 : 0), 24 * squash, { anchor: 'center' });
    var gx = 120, gw = 840, gy = 1770, gh = 44;
    game.draw.rect(gx, gy, gw, gh, INK);
    var fill = clamp(ch / 3, 0, 1);
    var full = ch >= FULL_CHARGE;
    game.draw.rect(gx, gy, gw * fill, gh, full ? (Math.floor(game.time.elapsed * 10) % 2 ? GRN : SNOW) : (ch >= MIN_CHARGE ? AMB : ROCK));
    game.draw.rect(gx + gw * (MIN_CHARGE / 3) - 3, gy - 14, 6, gh + 28, SNOW);
    game.draw.rect(gx + gw * (FULL_CHARGE / 3) - 3, gy - 14, 6, gh + 28, GRN);
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, INK], [1, DEEP]]);
    game.draw.rect(0, 226, W, 4, ROCK);
    label('SCORE ' + score, 44, 70, 44, SNOW, 'left');
    label('BEST ' + prevBest, 44, 122, 28, AMB, 'left');
    label(starts + ' / ' + heats.length, W - 44, 70, 44, SNOW, 'right');
    for (var i = 0; i < MISS_MAX; i++) game.draw.sprite(PAW, { p: i < MISS_MAX - misses ? AMB : '#3a4454' }, W - 180 + i * 70, 124, 7, { anchor: 'center' });
    // 拍ランプ: 大=拍の頭、小=裏(本物の合図はここに食い込む)
    var cur = beatN >= 0 ? beatN % 4 : -1;
    var curE = eighthN >= 0 ? eighthN % 8 : -1;
    for (var b = 0; b < 4; b++) {
      var lx = 320 + b * 130;
      var on = b === cur;
      game.draw.circle(lx, 182, on ? 20 + beatPulse * 6 : 16, on ? SNOW : ROCK);
      var oon = curE === b * 2 + 1;
      game.draw.circle(lx + 65, 182, oon ? 11 + offPulse * 5 : 8, oon ? GRN : '#56657a');
    }
    if (combo >= 2) label(combo + ' COMBO', W - 44, 190, 28, GRN, 'right');
    var progress = clamp(songT / (endBeat * SPB), 0, 1);
    game.draw.rect(0, 220, W * progress, 6, AMB);
  }
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: INK, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function drawScene() {
    drawWorld();
    drawStarterAndLamps();
    drawTeam();
    drawTrack();
    drawPad();
  }

  function drawResult(t) {
    var y0 = H * 0.25, hh = H * 0.37;
    tri(70, y0, W - 70, y0, 70, y0 + hh, INK, 0.92);
    tri(W - 70, y0, W - 70, y0 + hh, 70, y0 + hh, INK, 0.92);
    triEdge(70, y0, W - 70, y0, W - 70, y0 + hh, won ? GRN : RED);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 90, won ? GRN : RED);
    label('SCORE ' + score, W / 2, H * 0.36, 56, SNOW);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 32, ROCK);
    label(starts + ' / ' + heats.length, W / 2, H * 0.45, 50, SNOW);
    label((bestMs < 999 ? bestMs + 'ms' : '-') + '   COMBO ' + maxCombo, W / 2, H * 0.49, 36, AMB);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.54, 56, Math.floor(t * 6) % 2 ? AMB : GRN);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 40, AMB);
    if (!won) label('あと' + Math.max(1, heats.length - starts) + '回', W / 2, H * 0.215, 56, RED);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 34, SNOW);
  }

  // ---- ATTRACT: 実ロジックで溜めて緑で離す。2本目は2つ目のフェイントで離してフライング ----
  var demo = { t: 0, press: false };
  var DEMO_LEN = DEMO_BEATS * SPB + 1.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = false; }
    tickWorld(dt);
    if (!running || hitStop > 0) return;
    var h = curHeat();
    if (!h || h.res) return;
    var bp = beatPos();
    if (!holding && bp >= h.s + 0.5 && bp < h.g - 1.2) { startHold(); demo.press = true; }
    var relAt = h.fail !== undefined ? h.fail : h.g;
    if (holding && bp >= relAt - 0.02) { releaseHold(); demo.press = false; }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    offPulse = Math.max(0, offPulse - dt * 5);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(W / 2 + 40, (demo.press ? 1650 : 1600) + Math.sin(t * 3) * 6, { press: demo.press, scale: 15 });
      game.draw.gradient(0, 230, [[0, INK], [1, DEEP]]);
      game.draw.rect(0, 226, W, 4, ROCK);
      label(GAME_TITLE, W / 2, 104 + Math.sin(t * 3) * 4, 88, SNOW);
      label('HI-SCORE ' + game.best, W / 2, 186, 34, AMB);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.962, 44, AMB);
      else label('TAP TO START', W / 2, H * 0.962, 40, SNOW);
      return;
    }

    if (state === S.RESULT) {
      physics(dt);
      drawScene();
      drawHud();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    if (over) {
      outroT -= dt;
      if (hitStop > 0) { hitStop -= dt; if (failFx) failFx.t = hitStop; if (hitStop <= 0) failFx = null; }
      else physics(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, starts: starts, perfect: perfects, good: goods, miss: misses, bestMs: bestMs < 999 ? bestMs : null, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 3) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.4, W, 170, INK, 0.85);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4 + 92, 108, AMB);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.45, 100, won ? GRN : RED);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
