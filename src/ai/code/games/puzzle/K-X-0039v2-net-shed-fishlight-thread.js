// K-X-0039v2-net-shed-fishlight-thread.js
// 網小屋の漁火結び — 呼びかけの小節で沖の船が一瞬ずつ灯した漁火の順を覚え、返しの小節で拍ごとに同じ順に船を押して光の糸で結ぶ
// 操作: 1回は2小節(104BPM・前奏1小節つき)。呼びかけの小節では沖の8艘のうち数艘が拍ごとに一瞬だけ漁火を灯し、船ごとに違う高さの鈴が鳴る(見て聞くだけ。押しても何も起きない)。返しの小節で、灯った順の船を1拍に1艘ずつ拍の頭ちょうどに押す(タップ)。娘の提灯(1艘目)か前の船から光の糸が伸びて結ばれ、同じ鈴が返る。糸の端の点の輪が縮んで閉じる時が拍の頭。ずれでPERFECT/GOOD。違う船・ずれすぎ・押さずに拍を過ぎるとMISS(糸が切れ、正しい船が白く光って次の拍へ続く)。海だけを押しても罰なし。灯る時間は回ごとに短くなり、3・4回目は返しの小節で霧が船を隠す(0.6秒前に霧笛が鳴り水平線に霧の壁が立つ)ので覚えた位置を押す。4回目は最後に1艘目へ戻って網を閉じる
// 終わり: 4回(前奏+8小節・約21秒・糸15本)を通し終えてMISS 4回以内ならCLEAR(判定の点+連続+魚群ボーナス)。MISS 5回でGAME OVER
// @mechanic: connect
// @theme: net_shed_fishing_light_thread
// 世界観: 入り江の浜に建つ網小屋の屋根の上で、漁師の娘が沖の船団が一瞬だけ灯した漁火の順を覚え、拍に乗って同じ順に光の糸で結び、魚群の形を浜の衆へ描いて知らせる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・結んだ糸の本数・PERFECT/GOOD/MISS数・最大連続
// スタイル: PIXEL HD
// @art-direction: water
var STYLE = { bg: ['#070a22', '#1c2456', '#3a4a8a'], main: ['#ffd27a', '#7fb8ff', '#f4f0d8'], accent: ['#ff5a6e', '#7dffb2'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;
  // PIXEL HD: 光源は右上の月ひとつ(船体・浮き玉・岬・瓦の右上に明るい縁)。星→雲→岬→海→浜→屋根の層を別々の速さで揺らし、船・娘・魚は2〜4コマで動かす
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], sky2: STYLE.bg[2],
    lamp: STYLE.main[0], sea: STYLE.main[1], moon: STYLE.main[2],
    red: STYLE.accent[0], green: STYLE.accent[1],
    ink: '#05061a', white: '#ffffff', gold: '#ffe48a',
    sea0: '#1a2c64', sea1: '#0e1a44', sea2: '#081030', glint: '#9fc8ff',
    cape: '#121838', capeLit: '#2a3468', cloud: '#262f68', cloud2: '#323d7c', cloudLit: '#7484c0',
    sand: '#5a5670', sandLit: '#8a86a6', tile: '#2a2840', tile2: '#363452', tileLit: '#7a76a8',
    fog: '#b8c6e4', rope: '#a08868', pole: '#5a4030', net: '#7c7088',
    callGlass: '#5fa8e8', respGlass: '#f0a040',
  };

  var GAME_TITLE = 'ISARIBI THREAD';
  var BPM = 104;
  var SPB = 60 / BPM;                 // 1拍 約0.577秒
  var INTRO = 4;                      // 前奏1小節
  var ROUND_N = 4;
  var TOTAL_BEATS = INTRO + ROUND_N * 8;   // 36拍
  var TIME_LIMIT = 21;                // 36拍 × 0.577秒 = 20.8秒
  var PERFECT_W = 0.075;
  var GOOD_W = 0.16;
  var MISS_MAX = 5;
  var HIT_STOP = 0.4;
  var MEL_LEAD = 0.06;                // melody は呼んでから0.06秒後に鳴るので先回りして予約
  var FOG_WARN = 0.6;
  var LENS = [3, 4, 4, 3];            // 4回目は3艘+1艘目へ戻る
  var FLASH = [0.22, 0.16, 0.12, 0.08];
  var FOG_ROUND = [false, false, true, true];
  var TOTAL_THREADS = 15;
  var HORIZON = H * 0.245;
  var SHORE_Y = H * 0.655;            // 浜の始まり
  var ROOF_Y = H * 0.72;              // 網小屋の屋根の棟
  var MOON_X = 860, MOON_Y = H * 0.17;

  // 沖の船の泊まり(遠近つきで散らす。格子にしない)
  var BOATS = [
    { x: 250, y: 600 }, { x: 560, y: 565 }, { x: 860, y: 635 },
    { x: 390, y: 815 }, { x: 735, y: 860 },
    { x: 190, y: 1075 }, { x: 545, y: 1120 }, { x: 905, y: 1065 },
  ];
  var PENTA = [392, 440, 523, 587, 659, 784, 880, 1047];
  var DRAW_ORDER = [];
  (function () {
    var byX = [], i;
    for (i = 0; i < BOATS.length; i++) { byX.push(i); DRAW_ORDER.push(i); }
    byX.sort(function (a, b) { return BOATS[a].x - BOATS[b].x; });
    DRAW_ORDER.sort(function (a, b) { return BOATS[a].y - BOATS[b].y; });
    for (i = 0; i < BOATS.length; i++) {
      var b = BOATS[i];
      b.d = (b.y - 565) / 555;
      b.px = 4 + Math.round(b.d * 3);
      b.rad = 80 + b.d * 34;
      b.ph = i * 1.7;
      b.pitch = PENTA[byX.indexOf(i)];   // 左の船ほど低い鈴
    }
  })();

  // ---- ドット絵 ----
  var BOAT0 = [
    '..........o.......',
    '.........LLL......',
    '.........LYL......',
    '..........p.......',
    '...cccCC..p.......',
    '...cwwcC..p..nn...',
    '...cccCC..p.nnnn..',
    'hhhhhhhhhhhhhhhhhh',
    '.HHHHHHHHHHHHHHHrh',
    '..HHHHHHHHHHHHHrh.',
    '...hhhhhhhhhhhhh..',
  ];
  var BOAT1 = [
    '..........o.......',
    '..........LLL.....',
    '..........LYL.....',
    '..........p.......',
    '...cccCC..p.......',
    '...cwwcC..p..nn...',
    '...cccCC..p.nnnn..',
    'hhhhhhhhhhhhhhhhhh',
    '.HHHHHHHHHHHHHHrrh',
    '..HHHHHHHHHHHHHrh.',
    '...hhhhhhhhhhhhh..',
  ];
  var BOAT_PAL = { o: '#8a5a2a', L: '#ffb84a', Y: '#fff2b0', p: '#2a2030', c: '#3a3050', C: '#6c5c96', w: '#ffc860', n: '#4c4660', h: '#140e22', H: '#3a2c4c', r: '#8c7ab8' };
  var WHITE_PAL = { o: '#ffffff', L: '#ffffff', Y: '#ffffff', p: '#ffffff', c: '#ffffff', C: '#ffffff', w: '#ffffff', n: '#ffffff', h: '#ffffff', H: '#ffffff', r: '#ffffff' };

  var GIRL_I0 = [
    '....tttt........',
    '...ttttTt.......',
    '...kkkfff.......',
    '...kkfefs.......',
    '...kkffff.......',
    '....kkfs........',
    '.....ff.........',
    '....bbbBB.......',
    '...bbbbBBff.....',
    '...bbbbBB.p.....',
    '...rrrrrr.p.....',
    '...bbbbBBLLL....',
    '...bbbbBBLYL....',
    '....gggG.LLL....',
    '....gggGG.......',
    '....gg.GG.......',
    '....gg..GG......',
    '....gg...G......',
    '...zzz..zzz.....',
  ];
  var GIRL_I1 = [
    '....tttt........',
    '...ttttTtt......',
    '...kkkfff.......',
    '...kkfefs.......',
    '...kkffff.......',
    '....kkfs........',
    '.....ff.........',
    '....bbbBB.......',
    '...bbbbBBff.....',
    '...bbbbBB.p.....',
    '...rrrrrr..p....',
    '...bbbbBB.LLL...',
    '...bbbbBB.LYL...',
    '....gggG..LLL...',
    '....gggGG.......',
    '....gg.GG.......',
    '....gg..GG......',
    '....gg...G......',
    '...zzz..zzz.....',
  ];
  var GIRL_R0 = [
    '....tttt....o...',
    '...ttttTt..LLL..',
    '...kkkfff..LYL..',
    '...kkfefs..LLL..',
    '...kkffff...p...',
    '....kkfs...p....',
    '.....ff...f.....',
    '....bbbBBff.....',
    '...bbbbBBf......',
    '...bbbbBB.......',
    '...rrrrrr.......',
    '...bbbbBB.......',
    '...bbbbBB.......',
    '....gggG........',
    '....gggGG.......',
    '....gg.GG.......',
    '....gg..GG......',
    '....gg...G......',
    '...zzz..zzz.....',
  ];
  var GIRL_R1 = [
    '....tttt.....o..',
    '...ttttTtt..LLL.',
    '...kkkfff...LYL.',
    '...kkfefs...LLL.',
    '...kkffff...p...',
    '....kkfs...p....',
    '.....ff...f.....',
    '....bbbBBff.....',
    '...bbbbBBf......',
    '...bbbbBB.......',
    '...rrrrrr.......',
    '...bbbbBB.......',
    '...bbbbBB.......',
    '....gggG........',
    '....gggGG.......',
    '....gg.GG.......',
    '....gg..GG......',
    '....gg...G......',
    '...zzz..zzz.....',
  ];
  var GIRL_PAL = { t: '#e8eef8', T: '#a8b4d4', k: '#1e1630', f: '#f2c49c', s: '#c4906e', e: '#1e1630', b: '#2c3e8a', B: '#5a76c8', r: '#e0485a', g: '#3a3256', G: '#5c5084', z: '#c89a5a', p: '#7a5434', o: '#8a5a2a', L: '#ffb84a', Y: '#fff2b0' };
  var FISH0 = ['..sss..s', '.esSssss', '..sss..s'];
  var FISH1 = ['..sss.s.', '.esSssss', '..sss.s.'];
  var FISH_PAL = { s: '#c8dcf4', S: '#ffffff', e: '#1e1630' };
  var MOON = [
    '....mmmm....',
    '..mmmmmmmm..',
    '.mmmMmmmmmm.',
    '.mmmmmmmdmm.',
    'mmmmmmmmmmmm',
    'mmdmmmmmmmmm',
    'mmmmmmmMmmmm',
    'mmmmmmmmmmmm',
    '.mmmmmdmmmm.',
    '.mmmmmmmmmm.',
    '..mmmmmmmm..',
    '....mmmm....',
  ];
  var MOON_PAL = { m: '#f4f0d8', M: '#ffffff', d: '#cfc8a8' };

  // 背景の固定配置(決まった種で並べる)
  var STARS = [], GRASS = [];
  (function () {
    var seed = 11;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 46; i++) STARS.push({ x: rnd() * W, y: 240 + rnd() * (HORIZON - 260), z: rnd() < 0.2 ? 6 : 4, k: rnd() * 2 });
    for (var j = 0; j < 14; j++) GRASS.push({ x: 20 + rnd() * (W - 40), y: SHORE_Y + 20 + rnd() * 50 });
  })();
  var CLOUDS = [{ x: 0, y: H * 0.2, w: 260, v: 9 }, { x: 520, y: H * 0.155, w: 200, v: 6 }, { x: 900, y: H * 0.225, w: 320, v: 12 }];
  var CAPES = [
    { x: -60, w: 140, h: 120 }, { x: 70, w: 110, h: 96 }, { x: 170, w: 100, h: 70 }, { x: 260, w: 110, h: 40 }, { x: 360, w: 90, h: 16 },
    { x: 640, w: 90, h: 14 }, { x: 720, w: 100, h: 34 }, { x: 810, w: 120, h: 52 }, { x: 920, w: 200, h: 66 },
  ];
  var HOUSE_LIGHTS = [[96, 70], [150, 58], [212, 48], [760, 22], [850, 34], [905, 40], [985, 50], [1040, 44]];

  // ---- 伴奏(オリジナル)。小節の頭ごとに1小節ぶんを拍クロックから予約する ----
  var INTRO_MEL = [['A4', 1], ['E4', 0.5], ['G4', 0.5], ['A4', 1], ['R', 1]];
  var CALL_MEL = [['R', 0.5], ['E4', 0.5], ['R', 0.5], ['A4', 0.5], ['R', 0.5], ['E4', 0.5], ['R', 0.5], ['G4', 0.5]];
  var CALL_BASS = [['A2', 2], ['E2', 2]];
  var RESP_MEL = [['C5', 0.5], ['A4', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['A4', 1]];
  var RESP_BASS = [['A2', 1], ['E3', 1], ['F2', 1], ['G2', 1]];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, beatN, beatT, songT, readyT, cuedBar, hitStop, beatPulse;
  var ROUNDS = [], rs = [], flashT = [], flashMax = [], ripples = [], fishes = [], missFx = null, fogWarned = [], guide = [];
  var score, combo, maxCombo, perfects, goods, misses, threads, cleanRounds, over, won, outroT, prevBest, milestone;
  var wt = 0;   // 世界の時間(ヒットストップ中は止まる)

  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function makeRounds() {
    var out = [];
    for (var r = 0; r < ROUND_N; r++) {
      var seq = [], guard = 0;
      while (seq.length < LENS[r] && guard++ < 300) {
        var c = Math.min(BOATS.length - 1, Math.floor(game.random(0, BOATS.length)));
        if (seq.indexOf(c) >= 0) continue;
        seq.push(c);
      }
      if (r === ROUND_N - 1) seq.push(seq[0]);   // 1艘目へ戻って網を閉じる
      out.push(seq);
    }
    return out;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0; cuedBar = -1;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; beatPulse = 0;
    ROUNDS = makeRounds();
    rs = [];
    for (var r = 0; r < ROUND_N; r++) rs.push({ k: 0, marks: [], grow: [], clean: true, done: false, turnCued: false });
    flashT = []; flashMax = [];
    for (var i = 0; i < BOATS.length; i++) { flashT.push(0); flashMax.push(1); }
    ripples = []; fishes = []; missFx = null; fogWarned = [false, false, false, false]; guide = [];
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; threads = 0; cleanRounds = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (isDemo) startClock();
    else game.audio.tone(392, 0.08, { wave: 'triangle', volume: 0.12 });
  }

  function callStart(r) { return INTRO + r * 8; }
  function respStart(r) { return INTRO + r * 8 + 4; }
  function dueT(r, k) { return (respStart(r) + k) * SPB; }

  // ---- 拍クロック(1本だけ) ----
  function startClock() {
    running = true; beatN = 0; beatT = 0; songT = 0; cuedBar = 0;
    cueBar(0);
    onBeat(0);
  }

  function cueBar(bar) {
    if (bar * 4 >= TOTAL_BEATS) return;
    var v = demoMode ? 0.4 : 1;
    if (bar === 0) game.audio.melody(INTRO_MEL, { tempo: BPM, wave: 'triangle', volume: 0.05 * v, bass: CALL_BASS, bassWave: 'triangle', bassVolume: 0.08 * v });
    else if (bar % 2 === 1) game.audio.melody(CALL_MEL, { tempo: BPM, wave: 'sine', volume: 0.05 * v, bass: CALL_BASS, bassWave: 'triangle', bassVolume: 0.08 * v });
    else game.audio.melody(RESP_MEL, { tempo: BPM, wave: 'triangle', volume: 0.045 * v, bass: RESP_BASS, bassWave: 'triangle', bassVolume: 0.09 * v });
  }

  function onBeat(b) {
    beatPulse = 1;
    if (b >= TOTAL_BEATS) return;
    var v = demoMode ? 0.35 : 1;
    var inResp = b >= INTRO && ((b - INTRO) % 8) >= 4;
    if (b % 4 === 0) game.audio.tone(inResp ? 147 : 110, 0.16, { wave: 'sine', volume: 0.26 * v });
    else game.audio.tone(inResp ? 1318 : 1046, 0.03, { wave: 'triangle', volume: 0.05 * v });
    if (b < INTRO) return;
    var r = Math.floor((b - INTRO) / 8), k = (b - INTRO) % 8;
    if (k < 4 && k < ROUNDS[r].length) flashBoat(r, k);
  }

  function chime(bi, vol) {
    var f = BOATS[bi].pitch;
    game.audio.tone(f, 0.32, { wave: 'sine', volume: vol });
    game.audio.tone(f * 2, 0.08, { wave: 'triangle', volume: vol * 0.4 });
  }

  // 呼びかけ: 漁火が一瞬だけ灯る(回ごとに短く)
  function flashBoat(r, k) {
    var bi = ROUNDS[r][k];
    flashT[bi] = FLASH[r]; flashMax[bi] = FLASH[r];
    chime(bi, demoMode ? 0.07 : 0.18);
    if (r === 0 && k > 0) guide.push({ a: ROUNDS[r][k - 1], b: bi, t: 0.7 });   // 1回目だけ名残の糸を見せる
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; onBeat(beatN); }
    songT = beatN * SPB + beatT;
    var nb = Math.floor((songT + MEL_LEAD) / (4 * SPB));
    if (nb > cuedBar) { cuedBar = nb; cueBar(nb); }
    var v = demoMode ? 0.35 : 1;
    for (var r = 0; r < ROUND_N; r++) {
      var s = rs[r];
      if (!s.turnCued && songT >= (callStart(r) + 3.5) * SPB) {
        s.turnCued = true;   // 返しの小節が来る合図(娘が提灯を掲げる)
        game.audio.tone(523, 0.12, { wave: 'triangle', volume: 0.07 * v, slide: 260 });
      }
      if (FOG_ROUND[r] && !fogWarned[r] && songT >= respStart(r) * SPB - FOG_WARN) {
        fogWarned[r] = true;   // 霧笛(予告)
        game.audio.tone(98, 0.55, { wave: 'sawtooth', volume: 0.1 * v, slide: -12 });
        game.audio.tone(73, 0.6, { wave: 'sine', volume: 0.2 * v });
      }
      if (!s.done && s.k < ROUNDS[r].length && songT > dueT(r, s.k) + GOOD_W) {
        missAt(r, -1);
        if (over) return;
      }
    }
    if (!demoMode && !over && songT >= TOTAL_BEATS * SPB + 0.2) finish(misses < MISS_MAX);
  }

  // ---- 位置 ----
  function boatPos(i) {
    var b = BOATS[i];
    return { x: b.x + Math.sin(wt * 0.7 + b.ph) * 4, y: b.y + Math.sin(wt * 1.6 + b.ph) * (3 + b.d * 5) };
  }
  function boatFrame(i) { return Math.floor(wt * 3 + i) % 2; }
  function lanternPos(i) {
    var p = boatPos(i), px = BOATS[i].px;
    return { x: p.x + (1.5 + boatFrame(i)) * px, y: p.y - 3.5 * px };
  }
  var GX = 160, GY = H * 0.79, GPX = 10;
  function inRespWindow() {
    if (!running && !over) return false;
    for (var r = 0; r < ROUND_N; r++) {
      if (songT >= (respStart(r) - 0.5) * SPB && songT < (respStart(r) + 4) * SPB) return true;
    }
    return false;
  }
  function girlLantern() {
    var raised = inRespWindow(), f = Math.floor(wt * 3) % 2;
    var dx = raised ? (f ? 5.5 : 4.5) : (f ? 3.5 : 2.5), dy = raised ? -7 : 3;
    return { x: GX + dx * GPX, y: GY + dy * GPX };
  }
  function segFrom(r, k) { return k === 0 ? girlLantern() : lanternPos(ROUNDS[r][k - 1]); }

  function respRound() {
    for (var r = 0; r < ROUND_N; r++) {
      var a = respStart(r) * SPB - GOOD_W - 0.1, b = (respStart(r) + 4) * SPB;
      if (songT >= a && songT < b) return r;
    }
    return -1;
  }
  function boatAt(x, y) {
    var best = -1, bd = 1e9;
    for (var i = 0; i < BOATS.length; i++) {
      var p = boatPos(i), d = Math.hypot(x - p.x, y - (p.y - BOATS[i].px * 2));
      if (d < BOATS[i].rad && d < bd) { bd = d; best = i; }
    }
    return best;
  }

  // ---- 判定(実プレイとデモで共通) ----
  function tapAt(x, y) {
    var v = demoMode ? 0.4 : 1;
    ripples.push({ x: x, y: y, t: 0 });
    var r = running && !over ? respRound() : -1;
    var bi = boatAt(x, y);
    if (r < 0 || rs[r].k >= ROUNDS[r].length || bi < 0) {
      game.audio.tone(bi < 0 ? 330 : 660, 0.05, { wave: 'triangle', volume: 0.06 * v });   // 海だけ・呼びかけ中は罰なし
      return;
    }
    var s = rs[r], tgt = ROUNDS[r][s.k];
    var a = Math.abs(songT - dueT(r, s.k));
    if (bi === tgt && a <= GOOD_W) connect(r, a <= PERFECT_W ? 2 : 1);
    else missAt(r, bi);
  }

  function connect(r, grade) {
    var s = rs[r], k = s.k, bi = ROUNDS[r][k], p = lanternPos(bi);
    s.marks[k] = grade; s.grow[k] = 0; s.k++;
    combo++; threads++;
    if (combo > maxCombo) maxCombo = combo;
    if (grade === 2) { perfects++; score += 100 + Math.min(combo, 10) * 10; }
    else { goods++; score += 50 + Math.min(combo, 10) * 5; }
    chime(bi, demoMode ? 0.07 : 0.2);
    game.feedback.good(p.x, p.y - 80, { text: grade === 2 ? 'PERFECT' : 'GOOD', color: grade === 2 ? C.gold : C.green, size: grade === 2 ? 50 : 42, count: grade === 2 ? 12 : 7, volume: demoMode ? 0.1 : 0.22 });
    if (!demoMode && combo > 0 && combo % 6 === 0) {
      game.audio.play('se_milestone', 0.4);
      game.fx.popup('COMBO x' + combo, W / 2, H * 0.2, { color: C.gold, size: 70 });
    }
    if (s.k >= ROUNDS[r].length) endRound(r);
  }

  function missAt(r, bi) {
    var s = rs[r], k = s.k, tgt = ROUNDS[r][k], p = lanternPos(tgt);
    s.marks[k] = -1; s.grow[k] = 1; s.k++; s.clean = false;
    misses++; combo = 0;
    if (hitStop <= 0) hitStop = HIT_STOP;   // 連続MISSでも延長しない
    missFx = { boat: tgt, wrong: bi >= 0 && bi !== tgt ? bi : -1, t: HIT_STOP };
    game.audio.tone(1800, 0.06, { wave: 'square', volume: demoMode ? 0.03 : 0.08, slide: -1400 });   // 糸が切れる音
    game.feedback.bad(p.x, p.y - 80, { text: 'MISS', shake: demoMode ? 4 : 10, volume: demoMode ? 0.15 : 0.5 });
    if (!demoMode && misses >= MISS_MAX) { finish(false); return; }
    if (s.k >= ROUNDS[r].length) endRound(r);
  }

  function endRound(r) {
    var s = rs[r];
    if (s.done) return;
    s.done = true;
    if (s.clean) {
      cleanRounds++;
      var bonus = 200 + r * 50;
      score += bonus;
      spawnFish(r);
      game.audio.play('se_powerup', demoMode ? 0.12 : 0.35);
      var e = lanternPos(ROUNDS[r][ROUNDS[r].length - 1]);
      game.fx.popup('+' + bonus, e.x, e.y - 150, { color: C.gold, size: 54 });
    }
    if (!demoMode && r === 1 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('2 / ' + ROUND_N, W / 2, H * 0.27, { color: C.gold, size: 84 });
    }
  }

  // 魚群: 結べた糸の上を銀の魚が跳ねて渡る
  function spawnFish(r) {
    for (var k = 0; k < ROUNDS[r].length; k++) {
      var a = segFrom(r, k), b = lanternPos(ROUNDS[r][k]);
      for (var j = 0; j < 2; j++) fishes.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, t: -k * 0.1 - j * 0.14, dur: 0.6 });
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      score += cleanRounds * 100 + maxCombo * 20;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(520, 1150), { color: i % 2 ? C.lamp : C.moon, count: 18, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over) return;
    if (readyT > 0 || !running) { game.audio.tone(440, 0.04, { wave: 'triangle', volume: 0.05 }); return; }
    tapAt(x, y);
  });
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画の部品 ----
  function txt(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function pixLine(x1, y1, x2, y2, col, size, alpha, step) {
    var len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.floor(len / step));
    for (var i = 0; i <= n; i++) {
      var u = i / n;
      game.draw.rect(Math.round((x1 + (x2 - x1) * u) / 4) * 4 - size / 2, Math.round((y1 + (y2 - y1) * u) / 4) * 4 - size / 2, size, size, col, alpha);
    }
  }
  function pixRing(x, y, rx, ry, col, alpha) {
    var n = Math.max(14, Math.floor(rx / 5));
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      game.draw.rect(Math.round((x + Math.cos(a) * rx) / 4) * 4 - 4, Math.round((y + Math.sin(a) * ry) / 4) * 4 - 4, 8, 8, col, alpha);
    }
  }
  function thread(x1, y1, x2, y2, a) {
    game.draw.line(x1, y1, x2, y2, rgba(C.lamp, 0.22 * a), 22);
    pixLine(x1, y1, x2, y2, C.lamp, 8, 0.95 * a, 8);
    game.draw.line(x1, y1, x2, y2, rgba(C.white, 0.75 * a), 2);
    var u = (wt * 1.4) % 1;
    game.draw.rect(x1 + (x2 - x1) * u - 6, y1 + (y2 - y1) * u - 6, 12, 12, C.white, 0.9 * a);
  }

  // ---- 背景(層ごとに揺らす) ----
  function drawSky() {
    game.draw.gradient(0, HORIZON, [[0, C.sky0], [0.55, C.sky1], [1, C.sky2]]);
    var sw = Math.sin(wt * 0.25);
    for (var i = 0; i < STARS.length; i++) {
      var s = STARS[i], a = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(wt * (1.2 + s.k) + i));
      game.draw.rect(s.x + sw * 3, s.y, s.z, s.z, C.moon, a);
    }
    game.draw.circle(MOON_X, MOON_Y, 150, C.moon, 0.05);
    game.draw.circle(MOON_X, MOON_Y, 92, C.moon, 0.09);
    game.draw.sprite(MOON, MOON_PAL, MOON_X, MOON_Y, 8, { anchor: 'center' });
    for (var c = 0; c < CLOUDS.length; c++) {
      var cl = CLOUDS[c], x = ((cl.x + wt * cl.v) % (W + 400)) - 200 + sw * 8;
      game.draw.rect(x, cl.y, cl.w, 18, C.cloud, 0.9);
      game.draw.rect(x + 24, cl.y - 14, cl.w - 70, 16, C.cloud2, 0.9);
      game.draw.rect(x + 28, cl.y - 14, cl.w - 78, 4, C.cloudLit, 0.8);
      game.draw.rect(x + cl.w - 8, cl.y, 8, 18, C.cloudLit, 0.5);
    }
    var off = sw * 12;
    for (var k = 0; k < CAPES.length; k++) {
      var cp = CAPES[k];
      game.draw.rect(cp.x + off, HORIZON - cp.h, cp.w, cp.h + 2, C.cape);
      game.draw.rect(cp.x + off, HORIZON - cp.h, cp.w, 4, C.capeLit);
      game.draw.rect(cp.x + off + cp.w - 4, HORIZON - cp.h, 4, cp.h, C.capeLit, 0.6);
    }
    for (var h = 0; h < HOUSE_LIGHTS.length; h++) {
      var hl = HOUSE_LIGHTS[h];
      game.draw.rect(hl[0] + off, HORIZON - hl[1], 6, 6, C.lamp, 0.6 + 0.3 * Math.sin(wt * 3 + h * 1.7));
    }
  }

  function drawSea() {
    game.draw.gradient(HORIZON, SHORE_Y + 20, [[0, C.sea0], [0.5, C.sea1], [1, C.sea2]]);
    var off = Math.sin(wt * 0.25) * 14;
    for (var row = 0; row < 64; row++) {
      var y = HORIZON + 4 + row * 13;
      if (y > SHORE_Y) break;
      var d = row / 60;
      var len = 16 + d * 70;
      for (var i = 0; i < 4; i++) {
        var x = ((i * 293 + row * 157 + wt * (20 + d * 40)) % (W + 160)) - 80 + off * d;
        game.draw.rect(x, y, len, 3 + d * 3, C.glint, 0.1 + d * 0.1);
      }
      var gx = MOON_X + Math.sin(wt * 2.3 + row * 0.9) * (12 + d * 50), gw = 20 + d * 60;
      game.draw.rect(gx - gw / 2, y, gw, 3 + d * 3, C.moon, 0.16 + 0.18 * (0.5 + 0.5 * Math.sin(wt * 4 + row)));
    }
  }

  function drawBoat(i) {
    var b = BOATS[i], p = boatPos(i), px = b.px, lp = lanternPos(i);
    for (var j = 0; j < 4; j++) {
      game.draw.rect(lp.x - 6 + Math.sin(wt * 5 + j + i) * 4, p.y + px * 6 + j * px * 2.2, 12 - j * 2, px * 1.2, C.lamp, 0.22 - j * 0.04);
    }
    game.draw.rect(p.x - px * 9, p.y + px * 5.5, px * 18, px, C.glint, 0.18);
    game.draw.sprite(boatFrame(i) ? BOAT1 : BOAT0, BOAT_PAL, p.x, p.y, px, { anchor: 'center' });
    game.draw.circle(lp.x, lp.y, 10 + px * 2, C.lamp, 0.16);
  }

  function fogLevel() {
    var lv = 0, warn = 0;
    for (var r = 0; r < ROUND_N; r++) {
      if (!FOG_ROUND[r]) continue;
      var a = respStart(r) * SPB, b = (respStart(r) + 4) * SPB;
      if (songT >= a - FOG_WARN && songT < a) warn = Math.max(warn, 1 - (a - songT) / FOG_WARN);
      if (songT >= a && songT < b) { lv = Math.max(lv, Math.min(1, (songT - a) / 0.12)); warn = 1; }
      if (songT >= b && songT < b + 0.5) lv = Math.max(lv, 1 - (songT - b) / 0.5);
    }
    return { lv: lv, warn: warn };
  }

  function drawFog() {
    var f = fogLevel();
    if (f.warn > 0) {
      var hgt = 30 + 90 * f.warn;
      for (var i = 0; i < 12; i++) {
        var x = ((i * 97 + wt * 30) % (W + 120)) - 60;
        game.draw.circle(x, HORIZON - 6, hgt * (0.6 + 0.4 * Math.sin(i * 2.1 + wt)), C.fog, 0.2 * f.warn);
      }
      game.draw.rect(0, HORIZON - hgt * 0.5, W, hgt * 0.5 + 30, C.fog, 0.24 * f.warn);
    }
    if (f.lv > 0) {
      game.draw.rect(0, HORIZON - 40, W, SHORE_Y - HORIZON + 60, C.fog, 0.8 * f.lv);
      for (var j = 0; j < 9; j++) {
        var y = HORIZON + 40 + j * 90;
        var x2 = ((j * 211 + wt * (24 + j * 4)) % (W + 400)) - 200;
        game.draw.rect(x2, y, 380, 26, C.white, 0.12 * f.lv);
        game.draw.rect(x2 + 60, y + 30, 260, 18, C.white, 0.08 * f.lv);
      }
    }
  }

  function drawShoreAndRoof() {
    var off = Math.sin(wt * 0.25) * 4;
    // 浜(月明かりの砂)
    game.draw.gradient(SHORE_Y, ROOF_Y + 10, [[0, C.sandLit], [1, C.sand]]);
    for (var w = 0; w < 6; w++) {
      var wx = ((w * 190 + wt * 26) % (W + 200)) - 100;
      game.draw.rect(wx, SHORE_Y - 4 + Math.sin(wt * 1.4 + w) * 4, 140, 6, C.white, 0.35);
    }
    for (var g = 0; g < GRASS.length; g++) {
      var gr = GRASS[g], lean = Math.sin(wt * 1.8 + gr.x) * 5;
      game.draw.line(gr.x + off, gr.y, gr.x + off + lean, gr.y - 18, '#3a5a54', 4);
      game.draw.line(gr.x + off + 8, gr.y, gr.x + off + 10 + lean, gr.y - 14, '#5a8a7a', 4);
    }
    // 浜の網干し棚(右奥): 柱2本と揺れる網
    var nx0 = 700 + off, nx1 = 1030 + off, ny0 = SHORE_Y - 40, ny1 = ROOF_Y - 20;
    game.draw.rect(nx0 - 6, ny0, 12, ny1 - ny0 + 20, C.pole);
    game.draw.rect(nx1 - 6, ny0, 12, ny1 - ny0 + 20, C.pole);
    game.draw.rect(nx0 - 6, ny0, nx1 - nx0 + 12, 8, C.pole);
    var sway = Math.sin(wt * 1.2) * 8;
    for (var v = 0; v <= 16; v++) {
      var vx = nx0 + 10 + v * ((nx1 - nx0 - 20) / 16);
      game.draw.line(vx, ny0 + 8, vx + sway, ny1 - 30, C.net, 2);
    }
    for (var hz = 0; hz < 6; hz++) {
      var hy = ny0 + 22 + hz * ((ny1 - ny0 - 50) / 6), u = (hz + 1) / 7;
      game.draw.line(nx0 + 10 + sway * u, hy, nx1 - 10 + sway * u, hy, C.net, 2);
    }
    // 網小屋の屋根(瓦の段)
    for (var row = 0; row < 12; row++) {
      var y = ROOF_Y + row * 48;
      game.draw.rect(0, y, W, 48, row % 2 ? C.tile : C.tile2);
      for (var t = 0; t < 14; t++) {
        var tx = t * 80 + (row % 2) * 40 - 20;
        game.draw.rect(tx, y + 6, 8, 40, C.ink, 0.35);
        game.draw.rect(tx + 56, y + 2, 16, 6, C.tileLit, 0.55);
      }
    }
    game.draw.rect(0, ROOF_Y - 14, W, 20, '#3e3a5c');
    game.draw.rect(0, ROOF_Y - 14, W, 5, C.tileLit);
  }

  // 拍の浮き玉: 左の4つ=呼びかけ、右の4つ=返し(返しには判定の色が残る)
  function ropeY(x) { return H * 0.865 + 26 * Math.sin(Math.PI * (x - 290) / 745); }
  function drawFloats() {
    game.draw.rect(284, H * 0.83, 12, 150, C.pole);
    game.draw.rect(1029, H * 0.83, 12, 150, C.pole);
    for (var x = 290; x <= 1035; x += 12) game.draw.rect(x - 2, ropeY(x) - 2, 5, 5, C.rope);
    var pos = -1, r = -1;
    if (running || over) {
      if (beatN >= INTRO) { pos = (beatN - INTRO) % 8; r = Math.min(ROUND_N - 1, Math.floor((beatN - INTRO) / 8)); }
      else pos = beatN % 4;
    }
    for (var i = 0; i < 8; i++) {
      var fx = i < 4 ? 340 + i * 88 : 712 + (i - 4) * 88;
      var lit = i === pos, dip = lit ? beatPulse * 10 : 0;
      var fy = ropeY(fx) + 30 + dip;
      game.draw.line(fx, ropeY(fx), fx, fy - 26, C.rope, 3);
      game.draw.circle(fx, fy, 33, C.ink, 0.6);
      game.draw.circle(fx, fy, 29, i < 4 ? C.callGlass : C.respGlass, lit ? 1 : 0.5);
      if (r >= 0 && i >= 4) {
        var m = rs[r].marks[i - 4];
        if (m === 2) game.draw.circle(fx, fy, 15, C.gold);
        else if (m === 1) game.draw.circle(fx, fy, 15, C.green);
        else if (m === -1) game.draw.circle(fx, fy, 15, C.red);
      }
      game.draw.rect(fx + 6, fy - 18, 10, 8, C.white, lit ? 0.95 : 0.55);
      game.draw.line(fx - 29, fy, fx + 29, fy, C.rope, 2);
      if (lit) game.draw.circle(fx, fy, 44 + beatPulse * 10, C.white, 0.12 * beatPulse);
    }
  }

  function drawGirl() {
    var raised = inRespWindow(), f = Math.floor(wt * 3) % 2;
    var lp = girlLantern();
    game.draw.circle(lp.x, lp.y, 110 + beatPulse * 16, C.lamp, 0.08 + beatPulse * 0.06);
    game.draw.circle(lp.x, lp.y, 40, C.lamp, 0.25);
    game.draw.rect(GX - 50, GY + 9.5 * GPX - 6, 100, 12, C.ink, 0.45);
    game.draw.sprite(raised ? (f ? GIRL_R1 : GIRL_R0) : (f ? GIRL_I1 : GIRL_I0), GIRL_PAL, GX, GY, GPX, { anchor: 'center' });
  }

  function drawFlashes() {
    for (var i = 0; i < BOATS.length; i++) {
      if (flashT[i] <= 0) continue;
      var g = flashT[i] / flashMax[i], p = lanternPos(i);
      game.draw.circle(p.x, p.y, 40 + 70 * g, C.lamp, 0.22 * g);
      game.draw.circle(p.x, p.y, 26 + 10 * g, C.lamp, 0.9);
      game.draw.circle(p.x, p.y, 12, C.white);
      game.draw.rect(p.x - 56 * g, p.y - 3, 112 * g, 6, C.white, 0.9 * g);
      game.draw.rect(p.x - 3, p.y - 56 * g, 6, 112 * g, C.white, 0.9 * g);
    }
    for (var j = 0; j < guide.length; j++) {
      var gd = guide[j];
      if (gd.t <= 0) continue;
      var a = lanternPos(gd.a), b = lanternPos(gd.b);
      pixLine(a.x, a.y, b.x, b.y, C.lamp, 6, 0.5 * (gd.t / 0.7), 16);
    }
  }

  function drawThreads() {
    for (var r = 0; r < ROUND_N; r++) {
      var s = rs[r];
      if (s.k === 0) continue;
      var endT = (respStart(r) + 4) * SPB;
      var a = songT < endT ? 1 : Math.max(0, 1 - (songT - endT) / (SPB * 1.5));
      if (a <= 0) continue;
      for (var k = 0; k < s.k; k++) {
        var from = segFrom(r, k), to = lanternPos(ROUNDS[r][k]);
        if (s.marks[k] > 0) {
          var g = Math.min(1, s.grow[k]);
          var ex = from.x + (to.x - from.x) * g, ey = from.y + (to.y - from.y) * g;
          thread(from.x, from.y, ex, ey, a);
          if (g >= 1) {
            game.draw.rect(to.x - 10, to.y - 10, 20, 20, s.marks[k] === 2 ? C.gold : C.green, a);
            game.draw.rect(to.x - 4, to.y - 4, 8, 8, C.white, a);
          }
        } else {
          pixLine(from.x, from.y, to.x, to.y, C.red, 8, 0.6 * a, 22);
        }
      }
    }
  }

  // 糸の端の輪: 縮んで閉じる時が拍の頭
  function drawRing() {
    if (!running) return;
    for (var r = 0; r < ROUND_N; r++) {
      var s = rs[r];
      if (s.k >= ROUNDS[r].length) continue;
      var due = dueT(r, s.k);
      if (songT < due - SPB || songT > due + GOOD_W) continue;
      var p = segFrom(r, s.k), frac = Math.max(0, Math.min(1, (due - songT) / SPB));
      pixRing(p.x, p.y, 26 + 84 * frac, 26 + 84 * frac, frac < 0.15 ? C.white : C.lamp, 0.4 + 0.5 * (1 - frac));
      game.draw.rect(p.x - 8, p.y - 8, 16, 16, C.white, 0.9);
      break;
    }
  }

  function drawMissFx() {
    if (!missFx || missFx.t <= 0) return;
    var k = missFx.t / HIT_STOP, big = 1 + (1 - k) * 0.6;
    var b = BOATS[missFx.boat], p = boatPos(missFx.boat);
    game.draw.circle(p.x, p.y - b.px * 3, 70 * big, k > 0.4 ? C.white : C.red, 0.3 * k);
    game.draw.sprite(BOAT0, WHITE_PAL, p.x, p.y, b.px + Math.round(2 * big), { anchor: 'center', alpha: Math.min(1, k * 1.6) });
    if (missFx.wrong >= 0) {
      var q = boatPos(missFx.wrong), qx = q.x, qy = q.y - BOATS[missFx.wrong].px * 2;
      pixRing(qx, qy, 70, 70, C.red, 0.85 * k);
      game.draw.line(qx - 34, qy - 34, qx + 34, qy + 34, C.red, 10);
      game.draw.line(qx + 34, qy - 34, qx - 34, qy + 34, C.red, 10);
    }
  }

  function drawRipplesFish() {
    for (var i = 0; i < ripples.length; i++) {
      var rp = ripples[i], u = rp.t / 0.45;
      pixRing(rp.x, rp.y, 20 + u * 70, 8 + u * 26, C.glint, 0.7 * (1 - u));
    }
    for (var j = 0; j < fishes.length; j++) {
      var f = fishes[j];
      if (f.t < 0 || f.t > f.dur) continue;
      var v = f.t / f.dur;
      var x = f.ax + (f.bx - f.ax) * v, y = f.ay + (f.by - f.ay) * v - Math.sin(v * Math.PI) * 90;
      game.draw.sprite(Math.floor(wt * 10) % 2 ? FISH1 : FISH0, FISH_PAL, x, y, 6, { anchor: 'center', flipX: f.bx > f.ax });
    }
  }

  function stepFx(dt, wdt) {
    var r, k, i;
    if (rs) {
      for (r = 0; r < rs.length; r++) for (k = 0; k < rs[r].grow.length; k++) if (rs[r].grow[k] < 1) rs[r].grow[k] = Math.min(1, rs[r].grow[k] + dt * 8);
    }
    for (i = ripples.length - 1; i >= 0; i--) { ripples[i].t += wdt; if (ripples[i].t > 0.45) ripples.splice(i, 1); }
    for (i = fishes.length - 1; i >= 0; i--) { fishes[i].t += wdt; if (fishes[i].t > fishes[i].dur + 0.1) fishes.splice(i, 1); }
    for (i = guide.length - 1; i >= 0; i--) { guide[i].t -= dt; if (guide[i].t <= 0) guide.splice(i, 1); }
  }

  function drawScene() {
    drawSky();
    drawSea();
    for (var i = 0; i < DRAW_ORDER.length; i++) drawBoat(DRAW_ORDER[i]);
    drawFog();
    drawShoreAndRoof();
    drawFloats();
    drawGirl();
    drawFlashes();
    drawThreads();
    drawRing();
    drawMissFx();
    drawRipplesFish();
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 232, C.ink, 0.72);
    var progress = Math.min(1, songT / TIME_LIMIT);
    game.draw.rect(0, 226, W, 6, C.sky1);
    game.draw.rect(0, 226, W * progress, 6, C.lamp);
    txt('SCORE ' + score, 50, 92, 52, C.moon, 'left');
    txt('BEST ' + prevBest, 50, 164, 32, C.sea, 'left');
    var cur = running || over ? Math.max(1, Math.min(ROUND_N, Math.floor((beatN - INTRO) / 8) + 1)) : 1;
    txt(cur + ' / ' + ROUND_N, W - 50, 92, 56, C.lamp, 'right');
    for (var i = 0; i < MISS_MAX; i++) {
      var mx = W - 330 + i * 64;
      game.draw.circle(mx, 164, 22, C.ink, 0.6);
      game.draw.circle(mx, 162, 18, i < misses ? C.red : C.callGlass);
      game.draw.rect(mx + 4, 150, 7, 6, C.white, 0.7);
    }
    if (combo >= 2) txt('COMBO ' + combo, W / 2, 164, 34, C.gold);
  }

  // ---- ATTRACT: 実ロジックで1回目を結び切り、2回目は3艘目でわざと違う船を押してMISSを見せる ----
  var demo = { t: 0, hx: W * 0.62, hy: H * 0.74, press: 0 };
  var DEMO_LEN = (INTRO + 16) * SPB + 1.0;
  function demoPick(r, k) {
    var tgt = ROUNDS[r][k];
    if (r === 1 && k === 2) {
      for (var j = 1; j < BOATS.length; j++) {
        var c = (tgt + j) % BOATS.length;
        if (c !== ROUNDS[r][1] && c !== ROUNDS[r][3]) return c;
      }
    }
    return tgt;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) initGame(true);
    stepPlay(dt);
    var tx = W * 0.62 + Math.sin(wt * 1.3) * 30, ty = H * 0.74 + Math.cos(wt * 1.1) * 20;
    for (var r = 0; r < 2; r++) {
      var s = rs[r];
      if (s.k >= ROUNDS[r].length) continue;
      if (songT < respStart(r) * SPB - SPB * 0.9 || songT > (respStart(r) + 4) * SPB) continue;
      var bi = demoPick(r, s.k), p = boatPos(bi);
      tx = p.x; ty = p.y - BOATS[bi].px * 2;
      if (songT >= dueT(r, s.k)) { tapAt(tx, ty); demo.press = 0.16; }
      break;
    }
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 10);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 10);
    if (demo.press > 0) demo.press -= dt;
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    var wdt = hitStop > 0 ? 0 : dt;
    if (hitStop > 0) hitStop -= dt; else wt += dt;
    if (missFx && missFx.t > 0) missFx.t -= dt;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    for (var i = 0; i < BOATS.length; i++) if (flashT[i] > 0) flashT[i] -= dt;
    stepFx(dt, wdt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 15 });
      game.draw.rect(0, 0, W, 232, C.ink, 0.72);
      txt(GAME_TITLE, W / 2, 104, 76 + Math.sin(t * 3) * 3, C.lamp);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 184, 36, C.moon);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.955, 50, C.lamp);
      else txt('TAP TO START', W / 2, H * 0.955, 44, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      game.draw.rect(0, H * 0.25, W, H * 0.36, C.ink, 0.86);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 100, won ? C.lamp : C.red);
      txt('SCORE ' + score, W / 2, H * 0.37, 58, C.moon);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.42, 36, C.sea);
      txt('COMBO ' + maxCombo + '   ' + threads + ' / ' + TOTAL_THREADS, W / 2, H * 0.465, 38, C.green);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.515, 54, C.gold);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.515, 42, C.moon);
      if (!won) txt('あと' + Math.max(1, TOTAL_THREADS - threads - misses) + '本!', W / 2, H * 0.22, 60, C.gold);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.575, 38, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, threads: threads, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, cleanRounds: cleanRounds };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      var prevReady = readyT;
      readyT -= dt;
      if (prevReady > 0.35 && readyT <= 0.35) game.audio.tone(784, 0.1, { wave: 'triangle', volume: 0.14 });
      if (readyT <= 0) startClock();
    } else {
      stepPlay(dt);
    }

    drawScene();
    drawHud();
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4, 120, C.lamp);
    if (over && won) txt('FINISH', W / 2, H * 0.4, 110, C.lamp);
    if (over && !won) txt('GAME OVER', W / 2, H * 0.4, 96, C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
