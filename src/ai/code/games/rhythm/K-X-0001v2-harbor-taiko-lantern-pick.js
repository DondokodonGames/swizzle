// K-X-0001v2-harbor-taiko-lantern-pick.js
// 提灯見比べ打ち — 天井の綱から左右二つずつ吊り下ろされる大小の紙提灯を見比べ、太鼓の皮の高さに着く拍の頭で、大きい方が下りた側の皮を打つ
// 操作: 画面の左半分=横置き太鼓の左の皮、右半分=右の皮(押した瞬間で判定)。提灯は着く2拍前に天井から現れ、皮のまわりの点線の輪が縮みきる拍の頭に皮の高さへ着く。大きい方の側を打てばPERFECT/GOOD。小さい方の側・拍外れ・打ち逃しはMISS(大きい方が光って正解を見せる)。提灯が近くにない時の空打ちは罰なし。6小節目からは綱が左右に交差して提灯が途中で入れ替わる組が混ざる(現れた時から綱が赤白に点滅し、きしむ音で予告)
// 終わり: 前奏1小節+6小節(116BPM・28拍・約14.5秒・20組: 2拍ごと4組→毎拍8組→毎拍+交差8組)を通してMISS 3回以内ならCLEAR(判定点+連続ボーナス+差の小さい組ほど加点)。MISS 4回でGAME OVER。組が進むほど大小の差は小さくなる
// @mechanic: size_judge
// @theme: harbor_taiko_class_lantern_pick
// 世界観: 港町の和太鼓教室で、入門したての生徒が稽古場の天井から左右に吊り下ろされる大小の紙提灯を見比べ、拍の頭で大きい方が下りた側の皮を打って打ち分けを身につける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・正しく打てた組数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: MODERN AD-GAME
// @art-direction: light

(function (game) {
  var STYLE = { bg: ['#38c8ff', '#0a5aa8'], main: ['#ffb020', '#ff5a3a', '#7a3a1a'], accent: ['#ffffff', '#ffe600'] };
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODERN AD-GAME: 高彩度・高コントラスト、太い縁取り、大きいアイコン、飛ぶ数字
  var C = {
    sky0: STYLE.bg[0], sky1: '#8ae4ff', sea: STYLE.bg[1], seaL: '#3a8ad8', orange: STYLE.main[0], coral: STYLE.main[1], wood: STYLE.main[2],
    woodL: '#b8683a', woodD: '#4a2410', white: STYLE.accent[0], yellow: STYLE.accent[1], ink: '#1a1024', wall: '#ffe8c0', wallD: '#f0c890',
    floor: '#d08a4a', floorD: '#a8622a', paper: '#fff4d6', paperD: '#f0c88a', rib: '#d88a3a', head: '#f6e2b8', headD: '#d8b880',
    good: '#3ae070', bad: '#ff3a4a', mint: '#3ae0c0'
  };

  var TITLE = 'LANTERN DRUM';
  var BPM = 116;
  var SPB = 60 / BPM;              // 1拍 約0.517秒
  var FALL = 2 * SPB;              // 提灯は着く2拍前に現れる(約1.03秒)
  var TOTAL_BEATS = 28;            // 前奏1小節+6小節
  var TIME_LIMIT = 14.7;           // 28拍 = 14.5秒。放置でも READY 0.8 + 14.7 + 余韻 1.7 = 17.2秒で終わる
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, NEAR_W = 0.2;
  var MAX_MISS = 4;
  var HIT_STOP = 0.34;
  var LX = 262, RX = 818;          // 左右の皮(提灯の着く位置)
  var RAIL_Y = 262, TOP_Y = 360, LAND_Y = 1040, HEAD_Y = 1246;
  var CROSS_A = 0.48, CROSS_B = 0.76; // 交差する組は落ちる途中のこの区間で入れ替わる

  // 伴奏(オリジナル): 五音の笛の節 + 表拍のベース
  var MEL = [
    ['D5', 'R', 'F5', 'G5', 'A5', 'R', 'G5', 'F5'],
    ['A5', 'R', 'C6', 'A5', 'G5', 'R', 'F5', 'D5'],
    ['F5', 'G5', 'A5', 'R', 'C6', 'A5', 'G5', 'R'],
    ['G5', 'F5', 'D5', 'R', 'C5', 'D5', 'R', 'R']
  ];
  var BASS = [['D3', 'D3', 'A2', 'C3'], ['F2', 'F2', 'C3', 'A2'], ['G2', 'G2', 'D3', 'C3'], ['A2', 'A2', 'C3', 'D3']];

  // ---- スプライト ----
  var STU = [
    '....hhhhhh....', '...hhhhhhhh...', '..rrrrrrrrrr..', '..hssssssssh..', '..ssesssesss..', '..ssssssssss..', '..sssmmmmsss..',
    '...ssssssss...', '.....ssss.....', '..kkkkkkkkkk..', '.kkkwkkkkwkkk.', 'kkkkwkkkkwkkkk', 'kkkkwkkkkwkkkk', '..bbbbbbbbbb..',
    '..pppp..pppp..', '..pppp..pppp..'
  ];
  var STU_HIT = STU.slice(0, 6).concat(['..ssssoossss..']).concat(STU.slice(7));
  var STU_OOPS = STU.slice(0, 4).concat(['..ssssssssss..', '..seessseess..', '..ssssmmssss..']).concat(STU.slice(7));
  var STU_PAL = { h: '#2a1a12', r: '#ff3a3a', s: '#ffd2a8', e: '#1a1a24', m: '#c0402a', o: '#7a1a1a', k: '#3a4aa8', w: '#ffffff', b: '#ffb020', p: '#2a2a3a' };
  var STU_INK = {};
  for (var sk in STU_PAL) STU_INK[sk] = C.ink;
  var FISH = ['..cc....', '.cccc..c', 'cwcccccc', '.cccc..c', '..cc....'];
  var GULL = ['w.....w', '.w...w.', '..www..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, pairs, endT, running, songT, beatN, schedBar, readyT, beatPulse, creakDone;
  var armL, armR, padL, padR, stopT, stopSide, stopPair, showT, showPair, oopsT, judgeW, judgeT, judgeX, judgeY;
  var score, perfects, goods, misses, okCount, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function other(s) { return s === 'L' ? 'R' : 'L'; }
  function sideX(s) { return s === 'L' ? LX : RX; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // 組の並び: [着く拍, 大小の比, 交差]
  function buildSpec() {
    var spec = [];
    var a = [4, 6, 8, 10];
    for (var i = 0; i < a.length; i++) spec.push([a[i], 1.75 - i * 0.03, false]);
    for (var j = 0; j < 8; j++) spec.push([12 + j, 1.5 - j * 0.02, false]);
    for (var k = 0; k < 8; k++) spec.push([20 + k, 1.32 - k * 0.018, k % 2 === 1]);
    return spec;
  }
  var DEMO_SPEC = [[2, 1.7, false], [4, 1.5, false], [5, 1.45, false], [6, 1.4, true], [7, 1.35, false]];
  var DEMO_TRAP = 4;               // デモは最後の組で小さい方を打ってしまう

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var spec = demoMode ? DEMO_SPEC : buildSpec();
    pairs = [];
    var prev = 'R';
    for (var i = 0; i < spec.length; i++) {
      var big = demoMode ? (i % 2 ? 'R' : 'L') : (game.random(0, 1) < 0.5 ? 'L' : 'R');
      if (!demoMode && i > 1 && big === prev && pairs[i - 2] && pairs[i - 2].big === big) big = other(big);
      prev = big;
      var sb = demoMode ? 1.1 : game.random(1.0, 1.18);
      pairs.push({ t: spec[i][0] * SPB, big: big, sb: sb, ss: sb / spec[i][1], ratio: spec[i][1], cross: spec[i][2], res: '', creak: false });
    }
    endT = (demoMode ? 8 : TOTAL_BEATS) * SPB;
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; creakDone = 0;
    armL = 0; armR = 0; padL = 0; padR = 0; stopT = 0; stopSide = 'L'; stopPair = null; showT = 0; showPair = null; oopsT = 0;
    judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = 700;
    score = 0; perfects = 0; goods = 0; misses = 0; okCount = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= TOTAL_BEATS / 4) return;
    var m = MEL[b % 4], mel = [], bass = [];
    for (var i = 0; i < 8; i++) mel.push([b === 0 ? 'R' : m[i], 0.5]);
    for (var j = 0; j < 4; j++) bass.push([BASS[b % 4][j], 1]);
    game.audio.melody(mel, { tempo: BPM, wave: 'triangle', volume: 0.075, bass: bass, bassWave: 'square', bassVolume: 0.06 });
  }

  // ---- 拍クロック(1本だけ。表拍)。ヒットストップ中も止めない ----
  function onBeat(n) {
    beatPulse = 1;
    if (over || n >= TOTAL_BEATS) return;
    sfx(n % 4 === 0 ? 1760 : 1320, 0.03, { wave: 'square', volume: n % 4 === 0 ? 0.035 : 0.02 });
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < TOTAL_BEATS / 4 && songT >= schedBar * 4 * SPB - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    // 交差する組の予告: 現れた瞬間にきしむ音(入れ替わりの約0.5秒前)
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      if (p.cross && !p.creak && songT >= p.t - FALL) { p.creak = true; sfx(300, 0.35, { wave: 'sawtooth', volume: 0.04, slide: 260 }); }
    }
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = x; judgeY = y; }

  function hit(perfect, p) {
    var x = sideX(p.big);
    okCount++; combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    var pts = (perfect ? 100 : 50) + combo * 10 + Math.round((1.8 - p.ratio) * 100);
    score += pts;
    say(perfect ? 'PERFECT' : 'GOOD', x, 860);
    game.fx.popup('+' + pts, x, LAND_Y - 120, { color: C.yellow, size: 64 });
    game.fx.burst(x, LAND_Y, { color: perfect ? C.yellow : C.orange, count: perfect ? 16 : 9, speed: 380 });
    if (!demoMode) game.feedback.good(x, HEAD_Y, { text: null, color: C.yellow, count: 6, volume: 0.1 });
    if (!demoMode && !milestone && okCount >= 10) {
      milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup(okCount + ' / ' + pairs.length, W / 2, 620, { color: C.coral, size: 80 });
    }
    if (!demoMode && !comboMile && combo >= 8) {
      comboMile = true;
      game.audio.play('se_powerup', 0.3);
      game.fx.popup('COMBO x' + combo, W / 2, 720, { color: C.yellow, size: 72 });
    }
  }
  function missAt(side, p) {
    misses++; combo = 0;
    stopT = HIT_STOP; stopSide = side; stopPair = p; oopsT = 0.7;
    showT = 0.9; showPair = p;
    say('MISS', sideX(side), 860);
    sfx(140, 0.2, { wave: 'sawtooth', volume: 0.08, slide: -50 });
  }

  // ---- 皮を打つ(入力の本体。ゴーストも同じ関数を呼ぶ) ----
  function strike(side) {
    if (!running || over) return 'none';
    if (side === 'L') { armL = 0.16; padL = 0.16; } else { armR = 0.16; padR = 0.16; }
    sfx(side === 'L' ? 98 : 123, 0.18, { wave: 'sine', volume: 0.22, slide: -40 });
    sfx(side === 'L' ? 196 : 247, 0.06, { wave: 'triangle', volume: 0.06 });
    var n = null, bd = 99;
    for (var i = 0; i < pairs.length; i++) {
      if (pairs[i].res) continue;
      var d = Math.abs(songT - pairs[i].t);
      if (d < bd) { bd = d; n = pairs[i]; }
    }
    if (!n || bd > NEAR_W) return 'free';
    if (bd <= GOOD_W && n.big === side) { n.res = 'ok'; hit(bd <= PERFECT_W, n); return 'ok'; }
    n.res = 'miss';
    missAt(side, n);
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.7;
    if (ok) {
      score += 400 + (MAX_MISS - 1 - misses) * 120;
      game.audio.play('se_success', 0.55);
      game.fx.flash('#ffffff', 0.25);
      for (var i = 0; i < 8; i++) game.fx.burst(game.random(140, 940), game.random(500, 1200), { color: [C.yellow, C.coral, C.mint, C.orange][i % 4], count: 18, speed: 440 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (armL > 0) armL -= dt;
    if (armR > 0) armR -= dt;
    if (padL > 0) padL -= dt;
    if (padR > 0) padR -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (showT > 0) showT -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(sideX(stopSide), HEAD_Y, { text: null, shake: 9 });
        else game.fx.shake(5, 0.15);
        stopPair = null;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      if (!p.res && songT > p.t + GOOD_W) { p.res = 'miss'; missAt(p.big, p); }
    }
    if (!demoMode && songT >= endT + 0.15) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT + 0.6) finish(false);
  }

  // ---- 描画(太い縁取り) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, sz * 0.07);
    game.draw.text(str, x - o, y, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y - o, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y + o + 2, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function orect(x, y, w, h, col, o) {
    var k = o === undefined ? 7 : o;
    game.draw.rect(x - k, y - k, w + k * 2, h + k * 2, C.ink);
    game.draw.rect(x, y, w, h, col);
  }
  function ellipse(cx, cy, rx, ry, col, a) {
    for (var dy = -ry; dy < ry; dy += 4) {
      var k = 1 - ((dy + 2) / ry) * ((dy + 2) / ry);
      if (k <= 0) continue;
      var hw = rx * Math.sqrt(k);
      game.draw.rect(cx - hw, cy + dy, hw * 2, 4, col, a);
    }
  }
  function dotRing(cx, cy, rx, ry, col, n, sz) {
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      game.draw.circle(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, sz, col);
    }
  }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.sky0], [0.3, C.sky1], [0.36, C.seaL], [0.46, C.sea], [0.47, C.wall], [0.62, C.wallD], [0.63, C.floor], [1, C.floorD]]);
    // 遠景: 港のクレーンと船(ゆっくり動く)、かもめ
    for (var c = 0; c < 3; c++) {
      var cx = 120 + c * 380;
      game.draw.rect(cx, 520, 24, 180, '#24507a');
      game.draw.rect(cx - 30, 690, 84, 14, '#24507a');
      game.draw.line(cx + 12, 530, cx + 170, 450, '#24507a', 14);
      game.draw.line(cx + 160, 456, cx + 160, 560, C.ink, 3);
      game.draw.rect(cx + 146, 560, 28, 22, C.orange);
    }
    var sx = ((t * 30) % 1400) - 200;
    orect(sx, 780, 220, 50, C.white, 5);
    orect(sx + 40, 740, 90, 40, C.coral, 5);
    for (var g = 0; g < 3; g++) game.draw.sprite(GULL, { w: C.white }, ((g * 330 + t * (40 + g * 12)) % 1200) - 60, 400 + g * 60 + Math.sin(t * 3 + g) * 12, 8, { anchor: 'center' });
    for (var wake = 0; wake < 7; wake++) {
      var wx = sx - wake * 28;
      game.draw.line(wx, 820 + wake * 6, wx + 60 + wake * 8, 820 + wake * 6, C.white, 3, 0.52 - wake * 0.06);
    }
    for (var mast = 0; mast < 4; mast++) {
      var mx = 105 + mast * 255;
      game.draw.line(mx, 465, mx, 670, '#24507a', 4, 0.5);
      game.draw.line(mx - 20, 505, mx + 20, 505, '#24507a', 3, 0.5);
    }
    // 窓枠
    game.draw.rect(0, 236, W, 24, C.wood);
    game.draw.rect(0, 880, W, 26, C.wood);
    game.draw.rect(528, 236, 24, 650, C.wood);
    // 拍の灯(壁の4つ。小節の頭は大きい)
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var on = running && inBar === b;
      var r = (b === 0 ? 22 : 16) + (on ? beatPulse * 10 : 0);
      game.draw.circle(420 + b * 80, 950, r + 6, C.ink);
      game.draw.circle(420 + b * 80, 950, r, on ? C.yellow : '#c8a070');
    }
    // 床板
    for (var f = 0; f < 7; f++) game.draw.rect(0, 1215 + f * 100, W, 5, C.floorD);
    // 天井の綱の棒
    orect(40, RAIL_Y - 14, W - 80, 28, C.wood, 6);
  }

  function lanternState(p, isBig) {
    var land = isBig ? p.big : other(p.big);
    var start = p.cross ? other(land) : land;
    var k = (songT - (p.t - FALL)) / FALL;
    var x = sideX(land);
    if (p.cross) {
      var u = clamp((k - CROSS_A) / (CROSS_B - CROSS_A), 0, 1);
      u = u * u * (3 - 2 * u);
      x = sideX(start) + (sideX(land) - sideX(start)) * u;
    }
    return { x: x, y: TOP_Y + clamp(k, 0, 1.04) * (LAND_Y - TOP_Y), s: isBig ? p.sb : p.ss, k: k };
  }

  function drawLantern(x, y, s, flash, warn) {
    var w = 104 * s, h = 132 * s;
    var t = game.time.elapsed;
    var strCol = warn ? (Math.floor(t * 12) % 2 === 0 ? C.bad : C.white) : C.ink;
    game.draw.line(x, RAIL_Y + 12, x, y - h / 2 - 20 * s, C.ink, warn ? 10 : 5);
    if (warn) game.draw.line(x, RAIL_Y + 12, x, y - h / 2 - 20 * s, strCol, 5);
    var sc = flash ? 1.25 : 1;
    w *= sc; h *= sc;
    orect(x - w * 0.32, y - h / 2 - 20 * s, w * 0.64, 22 * s, C.woodD, 6);
    orect(x - w * 0.32, y + h / 2 - 2, w * 0.64, 22 * s, C.woodD, 6);
    orect(x - w / 2, y - h / 2, w, h, flash ? C.white : C.paper, 7);
    if (!flash) {
      game.draw.rect(x - w / 2, y - h / 2, w * 0.2, h, C.paperD);
      game.draw.rect(x + w * 0.3, y - h / 2, w * 0.2, h, C.paperD);
      for (var i = 1; i < 5; i++) game.draw.rect(x - w / 2, y - h / 2 + h * i / 5 - 2, w, 5, C.rib);
      game.draw.sprite(FISH, { c: C.coral, w: C.white }, x, y, Math.max(5, 9 * s), { anchor: 'center' });
    }
  }

  function drawLanterns() {
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      var showing = showT > 0 && showPair === p;
      if (p.res && !showing && stopPair !== p) continue;
      if (songT < p.t - FALL) continue;
      var t = game.time.elapsed;
      var warn = p.cross && !p.res && (p.t - songT) > FALL * (1 - CROSS_B);
      for (var b = 0; b < 2; b++) {
        var isBig = b === 0;
        var ls = lanternState(p, isBig);
        var land = isBig ? p.big : other(p.big);
        var flash = (stopPair === p && stopT > 0 && land === stopSide) || (showing && isBig && Math.floor(t * 10) % 2 === 0);
        drawLantern(ls.x, ls.y, ls.s, flash, warn);
      }
      // 交差の印(棒の上の×)
      if (warn) {
        var mid = (LX + RX) / 2;
        game.draw.line(mid - 40, RAIL_Y - 40, mid + 40, RAIL_Y + 40, C.bad, 12);
        game.draw.line(mid + 40, RAIL_Y - 40, mid - 40, RAIL_Y + 40, C.bad, 12);
      }
    }
  }

  function drawDrumAndStudent() {
    var t = game.time.elapsed;
    // 生徒(太鼓の後ろに立つ)
    var art = oopsT > 0 ? STU_OOPS : (armL > 0 || armR > 0) ? STU_HIT : STU;
    var bob = stopT > 0 ? 0 : beatPulse * 10;
    var sy = 1010 - bob;
    for (var d = 0; d < 4; d++) game.draw.sprite(art, STU_INK, 540 + (d === 0 ? -6 : d === 1 ? 6 : 0), sy + (d === 2 ? -6 : d === 3 ? 6 : 0), 14, { anchor: 'center' });
    game.draw.sprite(art, STU_PAL, 540, sy, 14, { anchor: 'center' });
    // 腕と撥
    var arms = [['L', armL], ['R', armR]];
    for (var a = 0; a < 2; a++) {
      var side = arms[a][0], on = arms[a][1] > 0, dir = side === 'L' ? -1 : 1;
      var shx = 540 + dir * 80, shy = sy + 20;
      var hx = on ? sideX(side) - dir * 60 : 540 + dir * 190, hy = on ? HEAD_Y - 40 : sy - 60 + Math.sin(t * 5 + a) * 8;
      game.draw.line(shx, shy, hx, hy, C.ink, 30);
      game.draw.line(shx, shy, hx, hy, '#ffd2a8', 18);
      var tx = on ? sideX(side) - dir * 4 : hx + dir * 40, ty = on ? HEAD_Y : hy - 110;
      game.draw.line(hx, hy, tx, ty, C.ink, 18);
      game.draw.line(hx, hy, tx, ty, C.orange, 9);
    }
    // 横置きの太鼓(胴と左右の皮)
    var hitL = stopT > 0 && stopSide === 'L', hitR = stopT > 0 && stopSide === 'R';
    orect(300, 1120, 480, 250, C.woodL, 8);
    game.draw.rect(300, 1290, 480, 80, C.wood);
    for (var k = 0; k < 9; k++) {
      game.draw.circle(330 + k * 52, 1140, 7, C.ink);
      game.draw.circle(330 + k * 52, 1350, 7, C.ink);
    }
    var heads = [['L', hitL, padL], ['R', hitR, padR]];
    for (var h = 0; h < 2; h++) {
      var hs = heads[h][0], hit = heads[h][1], struck = heads[h][2] > 0;
      var x = sideX(hs), sc = hit ? 1.18 : 1;
      ellipse(x, HEAD_Y, 98 * sc + 8, 150 * sc + 8, C.ink);
      ellipse(x, HEAD_Y, 98 * sc, 150 * sc, hit ? C.white : C.woodD);
      ellipse(x, HEAD_Y, 82 * sc, 132 * sc, hit ? C.white : struck ? C.yellow : C.head);
      if (!hit && !struck) ellipse(x + (hs === 'L' ? -14 : 14), HEAD_Y + 20, 50, 90, C.headD, 0.6);
      // 着く拍への輪(縮みきると拍の頭)
      var next = null;
      for (var i = 0; i < pairs.length; i++) {
        var p = pairs[i];
        if (!p.res && p.t - songT < FALL && p.t - songT > -GOOD_W) { next = p; break; }
      }
      if (next && running) {
        var kk = clamp((next.t - songT) / FALL, 0, 1);
        dotRing(x, HEAD_Y, 98 * (1 + kk * 0.9), 150 * (1 + kk * 0.9), kk < 0.15 ? C.white : C.yellow, 22, 9);
      }
    }
    // 台の脚
    game.draw.line(360, 1370, 300, 1440, C.ink, 22);
    game.draw.line(720, 1370, 780, 1440, C.ink, 22);
  }

  function drawPads() {
    var canStrike = running && !over && pairs.some(function (pair) {
      return !pair.res && Math.abs(songT - pair.t) <= GOOD_W;
    });
    var pads = [['L', padL], ['R', padR]];
    if (state === S.PLAYING && !over) {
      txt(canStrike ? '今、大きい提灯の側を打つ' : '大きい提灯が皮の高さに来るまで待つ', W / 2, 1503, 37, canStrike ? C.yellow : C.white);
    }
    for (var i = 0; i < 2; i++) {
      var x = sideX(pads[i][0]), on = pads[i][1] > 0;
      var r = 150 + (on ? 14 : beatPulse * 8);
      game.draw.circle(x, 1680, r + 10, C.ink);
      game.draw.circle(x, 1680, r, on ? C.yellow : C.white, on ? 1 : 0.85);
      ellipse(x, 1680, 52, 84, C.ink);
      ellipse(x, 1680, 42, 72, on ? C.orange : C.head);
      txt(i === 0 ? '左の皮' : '右の皮', x, 1810, 37, C.white);
    }
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#ff7a3a'], [1, '#ffb020']]);
    game.draw.rect(0, 222, W, 8, C.ink);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 74, 54, C.white, 'left');
    txt('BEST ' + prevBest, 40, 142, 34, C.yellow, 'left');
    txt(okCount + ' / ' + pairs.length, W - 40, 74, 50, C.white, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.circle(W - 60 - m * 54, 150, 22, C.ink);
      game.draw.circle(W - 60 - m * 54, 150, 16, m < MAX_MISS - misses ? C.coral : '#8a6a5a');
    }
    if (combo >= 3) txt('COMBO x' + combo, W / 2, 200, 36, C.yellow);
  }

  function drawScene() {
    drawRoom();
    drawDrumAndStudent();
    drawLanterns();
    drawPads();
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, 66, judgeW === 'MISS' ? C.bad : judgeW === 'PERFECT' ? C.yellow : C.white);
  }

  // ---- ATTRACT: 5組を実演(交差する組も当てる)。最後の組で小さい方を打ってMISS ----
  var DEMO_CYC = 8 * SPB + 1.2;
  var demo = { t: 0, x: RX, p: 0, i: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.p = 0; }
    var p = pairs[demo.i];
    if (p) {
      var side = demo.i === DEMO_TRAP ? other(p.big) : p.big;
      if (songT > p.t - 0.35) demo.x += (sideX(side) - demo.x) * Math.min(1, dt * 12);
      if (songT >= p.t && !p.res) { strike(side); demo.p = 0.15; demo.i++; }
      else if (p.res) demo.i++;
    }
    if (demo.p > 0) demo.p -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var side = x < W / 2 ? 'L' : 'R';
    var r = strike(side);
    if (r === 'free') game.fx.burst(sideX(side), 1680, { color: C.white, count: 4, speed: 120 });
    else if (r === 'none') game.audio.tone(140, 0.04, { wave: 'square', volume: 0.03 });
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
      game.draw.hand(demo.x, 1700 + (demo.p > 0 ? 0 : -30), { press: demo.p > 0, scale: 15 });
      txt(TITLE, W / 2, 92 + Math.sin(t * 3) * 4, 92, C.white);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, C.yellow);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 46, C.yellow);
      else txt('TAP TO START', W / 2, H * 0.975, 42, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      orect(90, H * 0.2, W - 180, H * 0.44, '#2a1a3a', 10);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 108, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, H * 0.33, 66, C.white);
      txt(okCount + ' / ' + pairs.length, W / 2, H * 0.385, 58, C.yellow);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.43, 34, C.white);
      txt(maxCombo + ' COMBO', W / 2, H * 0.47, 42, C.orange);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.53, 64, C.yellow);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.53, 46, C.yellow);
      if (!won) txt('あと' + Math.max(1, pairs.length - okCount) + '組', W / 2, H * 0.59, 54, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, correct: okCount, total: pairs.length, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.05; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 700, 124, C.yellow);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 700, 112, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
