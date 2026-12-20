// K-X-0019v2-rain-garden-basin-ripple.js
// 手水鉢の波紋ワルツ — しずくが落ちた鉢を三拍子の1拍目に押さえ、広がる光の輪が鉢のふちに届く拍ぴったりで指を離す
// 操作: 下画面に大・中・小の3つの石の手水鉢。しずくが落ちる鉢は0.6秒前に水面へしずくの影が縮み、ふちが白く点滅して「ぽ」と鳴る。しずくが落ちる小節の1拍目の頭に、その鉢を押さえる(押した瞬間で判定)。押さえている間は水面の中心から光の輪が1拍ごとに同じ幅ずつ広がり、拍ごとに「ちん」と鳴る。輪が鉢のふちに届く拍の頭で指を離す(離した瞬間で判定)。小さい鉢は2拍、中は3拍(ちょうど1小節)、大は4拍で届く。押す・離すとも拍の頭からのずれでPERFECT/GOOD。違う鉢・押し遅れ・早離し(輪がふちに届かない)・押しすぎ(輪があふれる)はMISS。4回目からは椿の赤い花びらが別の鉢に1拍前に落ちて赤いとげの波紋を立てる(0.6秒前から赤い花びらが舞い落ちる)。その鉢を押すとMISS
// 終わり: 前奏1小節+10小節(144BPMの三拍子・約14秒・しずく5回)でMISSが3回未満ならCLEAR(押し・離しの判定点+連続)。MISS 3回でGAME OVER
// @mechanic: hold_duration
// @theme: rain_garden_basin_ripple
// 世界観: 雨上がりの日本庭園で、黄色い雨合羽の少女が楓の葉先から三拍子で落ちるしずくを待ち、しずくの落ちた手水鉢の水面に指を当て続けて、波紋がふちまで広がりきる拍で指を離して水面の輪を鉢いっぱいに描く
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・描けた輪の数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: water
var STYLE = { bg: ['#bfe6ff', '#ffd6e8'], main: ['#9ad8c8', '#c8b8f0', '#ffffff'], accent: ['#ff8fb0', '#ffd86a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: パステル、白縁の丸い形。画面を上下に分け、上に情報と情景、下に遊び(2画面の名残)
  var SKY = STYLE.bg[0], PINK_SKY = STYLE.bg[1];
  var MINT = STYLE.main[0], LAV = STYLE.main[1], WHITE = STYLE.main[2];
  var PINK = STYLE.accent[0], YEL = STYLE.accent[1];
  var INK = '#5a5070', WATER = '#a8dcf0', DEEP = '#7cc0e0', STONE = '#c8ccd8', STONE_D = '#a0a6b8', MOSS = '#b8e0a0', RED = '#f05070';

  var GAME_TITLE = 'RIPPLE WALTZ';
  var BPM = 144;
  var SPB = 60 / BPM;          // 1拍 約0.417秒(三拍子1小節 1.25秒)
  var HB = SPB / 2;
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, OFF_W = 0.2;
  var READY_T = 0.8;
  var BARS = 11;
  var TIME_LIMIT = 14;         // 11小節 × 1.25秒 = 13.75秒。放置でも READY 0.8 + 14 + 余韻 2.2 ≒ 17秒で終わる
  var MISS_MAX = 3;
  var V = 60;                  // 光の輪が1拍で広がる幅(px)
  var SPLIT = 880;             // 上画面と下画面の境
  var BASINS = [
    { x: 250, y: 1130, r: 120, n: 2 },
    { x: 785, y: 1130, r: 180, n: 3 },
    { x: 540, y: 1612, r: 240, n: 4 }
  ];
  var ROUNDS = [{ b: 1, bar: 1, d: -1 }, { b: 0, bar: 3, d: -1 }, { b: 2, bar: 5, d: -1 }, { b: 1, bar: 7, d: 2 }, { b: 2, bar: 9, d: 0 }];
  var DEMO_ROUNDS = [{ b: 1, bar: 0, d: -1 }, { b: 0, bar: 2, d: 2 }];
  var DEMO_FAIL = 1;           // デモ: 小さい鉢で早く離してしまい輪がふちに届かずMISS

  // ---- 伴奏(オリジナル、ニ長調のワルツ。1拍目に低音、2・3拍目に和音) ----
  var MEL = [
    ['R', 'R', 'A4'], ['D5', 'F#5', 'A5'], ['G5', 'F#5', 'E5'], ['F#5', 'A5', 'D6'], ['C#6', 'B5', 'A5'], ['B5', 'G5', 'E5'],
    ['A5', 'F#5', 'D5'], ['E5', 'G5', 'B5'], ['A5', 'G5', 'F#5'], ['G5', 'B5', 'E6'], ['D6', 'A5', 'F#5']
  ];
  var HARM = ['D', 'D', 'A', 'D', 'A', 'G', 'D', 'Em', 'A', 'G', 'D'];
  var ROOT = { D: 'D3', A: 'A2', G: 'G2', Em: 'E3' };
  var CHORD = { D: ['F#4', 'A4'], A: ['E4', 'C#5'], G: ['G4', 'B4'], Em: ['G4', 'B4'] };

  // ---- スプライト(黄色い雨合羽の少女・横向きでしゃがむ) ----
  var GIRL_A = [
    '...pp.......',
    '..hhhhh.....',
    '.hhhhhhh....',
    '.hhhssss....',
    '.hhsseses...',
    '.hhssssc....',
    '..hssss.....',
    '..yyyyyy....',
    '.yyyyyyyy...',
    '.yyyyyysy...',
    '.yyyyyyyy...',
    '..yyyyyyy...',
    '..bbbbbbb...',
    '..bb...bbb..'
  ];
  var GIRL_B = [
    '............',
    '...pp.......',
    '..hhhhh.....',
    '.hhhhhhh....',
    '.hhhssss....',
    '.hhsseses...',
    '.hhssssc....',
    '..yyyyyy....',
    '.yyyyyyyy...',
    '.yyyyyysy...',
    '.yyyyyyyy...',
    '..yyyyyyy...',
    '..bbbbbbb...',
    '..bb...bbb..'
  ];
  var GIRL_REACH = [
    '...pp.......',
    '..hhhhh.....',
    '.hhhhhhh....',
    '.hhhssss....',
    '.hhsseses...',
    '.hhssssc....',
    '..hssss.....',
    '..yyyyyy....',
    '.yyyyyyyyyy.',
    '.yyyyyyy..ss',
    '.yyyyyyy....',
    '..yyyyyyy...',
    '..bbbbbbb...',
    '..bb...bbb..'
  ];
  var GIRL_OOPS = [
    '..p..p......',
    '..hhhhh.....',
    '.hhhhhhh....',
    '.hhhssss....',
    '.hhseeee....',
    '.hhsssos....',
    '..hssss.....',
    '..yyyyyy.s..',
    '.yyyyyyyys..',
    '.yyyyyyyy...',
    '.yyyyyyyy...',
    '..yyyyyyy...',
    '..bbbbbbb...',
    '..bb...bbb..'
  ];
  var GIRL_PAL = { p: PINK, h: '#8a6048', s: '#ffe0c8', e: INK, c: PINK, o: '#c05070', y: YEL, b: '#7aa8d8' };
  var GIRL_FLASH = { p: WHITE, h: WHITE, s: WHITE, e: WHITE, c: WHITE, o: WHITE, y: WHITE, b: WHITE };
  var DROP = ['.w.', 'wbw', 'bbb', '.b.'];
  var PETAL = ['.rr.', 'rrrr', 'rrr.', '.r..'];
  var LEAF = ['..g..', '.ggg.', 'ggggg', '.ggg.', '..k..'];
  var FLOWER = ['.l.l.', 'lllll', '.lyl.', 'lllll', '.l.l.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, rounds, endT, totalH, running, songT, schedH, curB, readyT, realT, hitStop;
  var holdingId;
  var hold, girl, touch, score, combo, maxCombo, perfects, goods, misses, rings, over, won, outroT, prevBest, endSent, beatPulse, ripples;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var src = demoMode ? DEMO_ROUNDS : ROUNDS;
    rounds = [];
    for (var i = 0; i < src.length; i++) {
      var beat = src[i].bar * 3, b = BASINS[src[i].b];
      rounds.push({ basin: src[i].b, decoy: src[i].d, ts: beat * SPB, te: (beat + b.n) * SPB, dts: (beat - 1) * SPB, sBeat: beat, state: 'wait', stopR: 0, endT: 0, fade: 0 });
    }
    var bars = demoMode ? 3 : BARS;
    endT = bars * 3 * SPB;
    totalH = bars * 6;
    running = demoMode; songT = demoMode ? -0.8 : 0; schedH = 0; curB = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    hold = null; holdingId = null; touch = null;
    girl = { flashT: 0, cheer: 0 };
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; rings = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; endSent = false; beatPulse = 0;
    ripples = [];
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 半拍ごとの伴奏(拍クロックから先読み) ----
  function playHalf(h) {
    if (demoMode) return;
    var beat = h / 2;
    for (var i = 0; i < rounds.length; i++) {
      var rd = rounds[i];
      if (h === rd.sBeat * 2 - 3) game.audio.tone(1900, 0.07, { wave: 'sine', volume: 0.06, slide: 300 });            // しずくの予告「ぽ」
      if (h === rd.sBeat * 2) game.audio.tone(1300, 0.18, { wave: 'sine', volume: 0.12, slide: -800 });             // しずくが落ちる
      if (rd.decoy >= 0 && h === rd.sBeat * 2 - 5) game.audio.tone(900, 0.25, { wave: 'triangle', volume: 0.04, slide: -300 });   // 花びらが舞う
      if (rd.decoy >= 0 && h === rd.sBeat * 2 - 2) game.audio.tone(260, 0.12, { wave: 'sawtooth', volume: 0.04 });
    }
    if (h % 2) return;
    var bar = Math.floor(beat / 3), pos = beat % 3;
    if (bar >= BARS) return;
    var hm = HARM[bar];
    var o = { tempo: BPM, wave: 'triangle', volume: 0.07 };
    if (pos === 0) { o.bass = [[ROOT[hm], 1]]; o.bassWave = 'triangle'; o.bassVolume = 0.12; }
    game.audio.melody([[MEL[bar][pos], 0.9]], o);
    if (pos > 0) game.audio.melody([[CHORD[hm][0], 0.3], ['R', 0.6]], { tempo: BPM, wave: 'square', volume: 0.018, bass: [[CHORD[hm][1], 0.3]], bassWave: 'square', bassVolume: 0.018 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedH < totalH && songT >= schedH * HB - LEAD) { playHalf(schedH); schedH++; }
    while ((curB + 1) * SPB <= songT && curB + 1 < totalH / 2) { curB++; onBeat(curB); }
    for (var i = 0; i < rounds.length; i++) {
      var rd = rounds[i];
      if (rd.state === 'wait' && songT > rd.ts + GOOD_W + 0.02) { rd.state = 'fail'; rd.fade = 1; missAt(BASINS[rd.basin], 'skip'); if (over || hitStop > 0) return; }
    }
    if (hold && songT > hold.te + GOOD_W + 0.02) {
      var hr = hold; hold = null;
      hr.state = 'fail'; hr.stopR = BASINS[hr.basin].r + 30; hr.fade = 1;
      missAt(BASINS[hr.basin], 'over');
      if (over || hitStop > 0) return;
    }
    if (songT >= endT + 0.1) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  function onBeat(b) {
    beatPulse = 1;
    if (hold) {
      var releaseBeat = hold.te <= b * SPB + 0.001;
      sfx(releaseBeat ? 2349 : 1397, releaseBeat ? 0.13 : 0.055, { wave: 'sine', volume: 0.09 });
    }
  }

  function basinAt(x, y) {
    for (var i = 0; i < BASINS.length; i++) {
      var b = BASINS[i], dx = x - b.x, dy = y - b.y;
      if (dx * dx + dy * dy <= (b.r + 60) * (b.r + 60)) return i;
    }
    return -1;
  }

  function waitingRound() {
    for (var i = 0; i < rounds.length; i++) if (rounds[i].state === 'wait') return rounds[i];
    return null;
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function pressAt(x, y) {
    if (!running || over || hitStop > 0 || hold) return;
    var bi = basinAt(x, y);
    touch = { x: x, y: y };
    var rd = waitingRound();
    if (rd && Math.abs(songT - rd.ts) <= OFF_W && bi >= 0) {
      var d = Math.abs(songT - rd.ts);
      if (bi !== rd.basin || d > GOOD_W) { rd.state = 'fail'; rd.fade = 1; missAt(BASINS[bi], bi !== rd.basin ? 'wrong' : 'time'); return; }
      var r = d <= PERFECT_W ? 'PERFECT' : 'GOOD';
      rd.state = 'hold'; hold = rd;
      judgeGood(r, BASINS[bi], 0);
      return;
    }
    if (rd && rd.decoy >= 0 && bi === rd.decoy && songT >= rd.dts - 0.05 && songT < rd.ts) { missAt(BASINS[bi], 'decoy'); return; }
    // しずくの無い所: 小さな波紋だけ(罰なし)
    ripples.push({ x: x, y: y, t: 0 });
    sfx(1100, 0.05, { wave: 'sine', volume: 0.04 });
  }

  function releaseAt() {
    touch = null;
    if (!hold || over) return;
    var rd = hold; hold = null;
    var d = songT - rd.te, b = BASINS[rd.basin];
    rd.stopR = clamp((songT - rd.ts) / SPB * V, 0, b.r + 30);
    if (Math.abs(d) <= GOOD_W) {
      rd.state = 'done'; rd.stopR = b.r; rd.endT = songT;
      rings++;
      judgeGood(Math.abs(d) <= PERFECT_W ? 'PERFECT' : 'GOOD', b, 1);
      if (!demoMode && rings === 3) { game.audio.play('se_milestone', 0.5); game.fx.popup(rings + ' / ' + rounds.length, W / 2, 700, { color: PINK, size: 84 }); }
    } else {
      rd.state = 'fail'; rd.fade = 1;
      missAt(b, d < 0 ? 'short' : 'over');
    }
  }

  function judgeGood(r, b, isRelease) {
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (r === 'PERFECT') perfects++; else goods++;
    score += (r === 'PERFECT' ? 100 : 60) * (isRelease ? 1.5 : 1) + combo * 10;
    var py = b.y - b.r - 50;
    if (demoMode) game.fx.popup(r, b.x, py, { color: PINK, size: 52 });
    else game.feedback.good(b.x, py, { text: r, color: r === 'PERFECT' ? PINK : MINT, size: r === 'PERFECT' ? 56 : 46, count: isRelease ? 16 : 8 });
    game.fx.burst(b.x, b.y, { color: isRelease ? YEL : WHITE, count: isRelease ? 18 : 8, speed: isRelease ? 360 : 180 });
    sfx(isRelease ? 1568 : 1175, isRelease ? 0.18 : 0.06, { wave: 'triangle', volume: 0.08 });
    if (isRelease) sfx(2093, 0.22, { wave: 'sine', volume: 0.05 });
    if (!demoMode && combo === 6) game.fx.popup('COMBO ' + combo, W / 2, 560, { color: LAV, size: 64 });
  }

  function missAt(b, why) {
    misses++; combo = 0;
    hitStop = 0.4; girl.flashT = 0.45;
    var x = b ? b.x : W / 2, y = b ? b.y - b.r - 60 : 1200;
    game.fx.burst(x, y + 60, { color: why === 'decoy' ? RED : DEEP, count: 14, speed: 280 });
    sfx(why === 'over' ? 330 : 220, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -120 });
    if (demoMode) { game.fx.popup('MISS', x, y, { color: RED, size: 58 }); game.fx.shake(5, 0.2); }
    else game.feedback.bad(x, y, { text: 'MISS', shake: 10, flashColor: WHITE });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.2; running = false; hold = null;
    if (ok) {
      score += (MISS_MAX - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(140 + i * 130, 1000 + (i % 3) * 220, { color: [PINK, YEL, MINT, LAV][i % 4], count: 18, speed: 420 });
      girl.cheer = 0.01;
    } else game.audio.play('se_failure', 0.5);
  }

  function tickWorld(dt) {
    if (girl.flashT > 0) girl.flashT -= dt;
    if (hitStop > 0) { hitStop -= dt; return; }
    stepPlay(dt);
    for (var i = 0; i < rounds.length; i++) if (rounds[i].fade > 0) rounds[i].fade -= dt * 1.2;
    for (var j = ripples.length - 1; j >= 0; j--) { ripples[j].t += dt; if (ripples[j].t > 0.6) ripples.splice(j, 1); }
  }

  // ---- 入力: 押さえて、離す ----
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || over || y < SPLIT) return;
    if (readyT > 0) { game.audio.tone(880, 0.03, { wave: 'sine', volume: 0.03 }); return; }
    if (hold) return;
    pressAt(x, y);
    if (hold) holdingId = id;
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING) return;
    if (!hold) { touch = null; return; }
    if (id !== holdingId) return;
    holdingId = null;
    game.fx.burst(x, y, { color: WHITE, count: 4, speed: 80 });
    releaseAt();
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 3, { size: sz, color: WHITE, bold: true, align: align || 'center' });
    game.draw.text(str, x - 2, y - 2, { size: sz, color: WHITE, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function ring(x, y, r, col, w) {
    var n = Math.max(16, Math.min(56, Math.floor(r / 5)));
    for (var i = 0; i < n; i++) {
      var a1 = i / n * Math.PI * 2, a2 = (i + 1) / n * Math.PI * 2;
      game.draw.line(x + Math.cos(a1) * r, y + Math.sin(a1) * r, x + Math.cos(a2) * r, y + Math.sin(a2) * r, col, w);
    }
  }
  function roundRect(x, y, w, h, r, col) {
    game.draw.rect(x + r, y, w - r * 2, h, col);
    game.draw.rect(x, y + r, w, h - r * 2, col);
    game.draw.circle(x + r, y + r, r, col); game.draw.circle(x + w - r, y + r, r, col);
    game.draw.circle(x + r, y + h - r, r, col); game.draw.circle(x + w - r, y + h - r, r, col);
  }

  function drawTop() {
    var t = game.time.elapsed;
    // 上画面: 雨上がりの空と庭(情景と拍)
    game.draw.gradient(230, SPLIT, [[0, SKY], [1, PINK_SKY]]);
    for (var k = 0; k < 4; k++) ring(540, 980, 520 - k * 26, [PINK, YEL, MINT, LAV][k] + '50', 18);
    for (var g = 0; g < 19; g++) {
      var shrubX = g * 63;
      game.draw.circle(shrubX, SPLIT - 120 - (g * 13 % 42), 48 + g % 3 * 12, '#71a88d');
      game.draw.circle(shrubX - 14, SPLIT - 131 - (g * 13 % 42), 29, '#93bfa1');
    }
    game.draw.gradient(SPLIT - 120, SPLIT, [[0, '#b5d19f'], [1, '#608f78']]);
    for (var stone = 0; stone < 6; stone++) {
      var stoneX = 66 + stone * 180;
      roundRect(stoneX, SPLIT - 33 + stone % 2 * 10, 125, 24, 12, '#527971');
      roundRect(stoneX, SPLIT - 38 + stone % 2 * 10, 125, 20, 10, '#809d94');
    }
    // 石灯籠
    game.draw.rect(860, SPLIT - 300, 80, 180, STONE);
    roundRect(830, SPLIT - 340, 140, 50, 20, STONE_D);
    game.draw.rect(878, SPLIT - 270, 44, 40, YEL);
    // 楓の枝と葉先のしずく
    game.draw.line(0, 300, 520, 360, '#8a6048', 14);
    game.draw.line(260, 330, 420, 420, '#8a6048', 8);
    for (var l = 0; l < 7; l++) game.draw.sprite(LEAF, { g: l % 3 ? '#ff9a7a' : MINT, k: '#8a6048' }, 60 + l * 70, 360 + (l % 2) * 26 + Math.sin(t * 2 + l) * 4, 8, { anchor: 'center' });
    var rd = running && !over ? waitingRound() : null;
    if (rd) {
      var lead = rd.ts - songT;
      if (lead < 0.7 && lead > -0.05) {
        var dy = lead < 0.25 ? (1 - lead / 0.25) * 300 : 0;
        game.draw.sprite(DROP, { w: WHITE, b: DEEP }, 420, 450 + dy, 10 + (lead < 0.25 ? 0 : (0.7 - lead) * 10), { anchor: 'center' });
      }
    }
    // 手前の手水鉢のふちと少女
    roundRect(560, SPLIT - 170, 360, 110, 50, STONE);
    roundRect(590, SPLIT - 165, 300, 34, 17, WATER);
    var holding = hold || (demoMode && demo.press);
    var art = girl.flashT > 0 ? GIRL_OOPS : (holding ? GIRL_REACH : (Math.floor(Math.max(0, curB)) % 3 === 0 ? GIRL_A : GIRL_B));
    if (girl.cheer > 0) art = Math.floor(girl.cheer * 6) % 2 ? GIRL_A : GIRL_B;
    var flash = girl.flashT > 0 && Math.floor(girl.flashT * 20) % 2 === 0;
    var sc = girl.flashT > 0 ? 1.25 : 1;
    var sway = Math.sin((songT / SPB) * Math.PI * 2 / 3) * 6;
    roundRect(390, SPLIT - 78, 170, 18, 9, '#7aa070');
    game.draw.sprite(art, flash ? GIRL_FLASH : GIRL_PAL, 470 + sway, SPLIT - 160 - (girl.cheer > 0 ? Math.abs(Math.sin(girl.cheer * 8)) * 30 : 0), 13 * sc, { anchor: 'center' });
    // 三拍子の拍札(1拍目だけ大きい丸)
    roundRect(360, 250, 360, 96, 48, WHITE);
    var bi = curB >= 0 ? curB % 3 : -1;
    for (var i = 0; i < 3; i++) {
      var on = running && i === bi;
      var r = i === 0 ? 30 : 20;
      game.draw.circle(440 + i * 100, 298, r + 6, on ? PINK : LAV);
      game.draw.circle(440 + i * 100, 298, r, on ? YEL : WHITE);
    }
  }

  function drawHinge() {
    game.draw.rect(0, SPLIT, W, 40, '#e8e4f0');
    game.draw.rect(0, SPLIT, W, 6, WHITE);
    game.draw.rect(0, SPLIT + 34, W, 6, STONE_D);
    game.draw.circle(80, SPLIT + 20, 12, STONE_D);
    game.draw.circle(W - 80, SPLIT + 20, 12, STONE_D);
  }

  function drawBasin(i) {
    var b = BASINS[i];
    var t = game.time.elapsed;
    var rd = running && !over ? waitingRound() : null;
    var target = rd && rd.basin === i && rd.ts - songT < 0.62 && rd.ts - songT > -GOOD_W;
    var blink = target && Math.floor(t * 12) % 2 === 0;
    game.draw.circle(b.x, b.y + 14, b.r + 34, '#00000018');
    game.draw.circle(b.x, b.y, b.r + 34, blink ? PINK : WHITE);
    game.draw.circle(b.x, b.y, b.r + 26, STONE);
    game.draw.circle(b.x - b.r * 0.2, b.y - b.r * 0.2, b.r + 8, '#d8dce6');
    game.draw.circle(b.x, b.y, b.r + 6, STONE_D);
    game.draw.circle(b.x, b.y, b.r, WATER);
    game.draw.circle(b.x + b.r * 0.15, b.y + b.r * 0.15, b.r * 0.8, DEEP, 0.35);
    for (var streak = 0; streak < 4; streak++) {
      var ry = b.y - b.r * (0.38 - streak * 0.12);
      var rx = b.x - b.r * 0.54 + Math.sin(t * 2 + streak) * 7;
      roundRect(rx, ry, b.r * (0.52 - streak * 0.09), 4, 2, '#f5fff890');
    }
    for (var chip = 0; chip < 12; chip++) {
      var theta = chip * Math.PI / 6;
      var cx = b.x + Math.cos(theta) * (b.r + 15);
      var cy = b.y + Math.sin(theta) * (b.r + 15);
      game.draw.circle(cx, cy, chip % 3 + 2, '#798895');
    }
    // ふちの目印(輪が届く線)
    ring(b.x, b.y, b.r - 4, WHITE + 'a0', 4);
    // しずくの影(0.6秒前から縮む)
    if (target) {
      var lead = Math.max(0, rd.ts - songT);
      game.draw.circle(b.x, b.y, 14 + lead * 160, INK, 0.12);
      game.draw.circle(b.x, b.y, 12, WHITE, 0.8);
      ring(b.x, b.y, 24 + lead * 135, '#233d51', 5);
      game.draw.sprite(DROP, { w: WHITE, b: '#297d9d' }, b.x, b.y - lead * 160, 9, { anchor: 'center' });
      if (Math.abs(songT - rd.ts) <= GOOD_W) ring(b.x, b.y, b.r + 28, '#194d62', 10);
    }
    // 椿の花びら(にせのしずく・赤いとげの波紋)
    if (rd && rd.decoy === i) {
      var dl = rd.dts - songT;
      if (dl < 0.6 && dl > 0) game.draw.sprite(PETAL, { r: RED }, b.x + dl * 120, b.y - dl * 500, 10, { anchor: 'center' });
      else if (dl <= 0 && songT < rd.ts + 0.3) {
        var pr = clamp(-dl / SPB * V, 0, b.r);
        for (var s = 0; s < 12; s++) {
          var a = s / 12 * Math.PI * 2;
          game.draw.line(b.x + Math.cos(a) * pr * 0.8, b.y + Math.sin(a) * pr * 0.8, b.x + Math.cos(a) * (pr + 18), b.y + Math.sin(a) * (pr + 18), RED, 5);
        }
        game.draw.sprite(PETAL, { r: RED }, b.x, b.y, 10, { anchor: 'center' });
      }
    }
    // 光の輪
    for (var k = 0; k < rounds.length; k++) {
      var q = rounds[k];
      if (q.basin !== i) continue;
      if (q.state === 'hold') {
        var rr = clamp((songT - q.ts) / SPB * V, 0, b.r + 30);
        var near = 1 - clamp((b.r - rr) / V, 0, 1);
        game.draw.circle(b.x, b.y, rr, YEL, 0.15);
        ring(b.x, b.y, rr, YEL, 14);
        ring(b.x, b.y, rr, WHITE, 6);
        for (var p = 1; p < Math.floor(rr / V) + 1; p++) ring(b.x, b.y, p * V, WHITE + '60', 3);
        var releaseNow = Math.abs(songT - q.te) <= GOOD_W;
        ring(b.x, b.y, b.r + 2, releaseNow ? '#215c61' : PINK, 4 + near * 8);
        if (releaseNow) ring(b.x, b.y, b.r + 25, WHITE, 8);
      } else if (q.state === 'done' && songT - q.endT < 1.2) {
        var fa = 1 - (songT - q.endT) / 1.2;
        ring(b.x, b.y, b.r + (1 - fa) * 20, YEL, 12 * fa + 2);
        ring(b.x, b.y, b.r * 0.66, WHITE, 4 * fa + 1);
      } else if (q.state === 'fail' && q.fade > 0) {
        ring(b.x, b.y, Math.max(10, q.stopR), '#9098b0', 8);
      }
    }
  }

  function drawBottom() {
    // 下画面: 苔の庭を真上から見た3つの手水鉢(遊び)
    game.draw.gradient(SPLIT + 40, H, [[0, '#a9c8a2'], [1, '#648f79']]);
    var mossColors = ['#739b7b', '#98b88b', '#b4cea0'];
    for (var s = 0; s < 144; s++) {
      var x = (s * 173 + s * s * 11) % 1080;
      var y = SPLIT + 55 + (s * 97 + s * s * 13) % 985;
      game.draw.circle(x, y, 6 + (s % 5) * 5, mossColors[s % 3], 0.65);
      if (s % 12 === 0) game.draw.sprite(LEAF, { g: '#9c674e', k: '#5f5148' }, x, y, 4, { anchor: 'center' });
    }
    var ready = running && !over ? waitingRound() : null;
    var instruction = 'しずくの鉢を押し、輪がふちに届いたら離す';
    if (hold) instruction = Math.abs(songT - hold.te) <= GOOD_W ? 'いま離す' : '押し続ける';
    else if (ready && Math.abs(songT - ready.ts) <= GOOD_W) instruction = 'いま押す';
    else if (ready && ready.ts - songT < 0.62) instruction = 'しずくが落ちるまで待つ';
    roundRect(116, SPLIT + 28, W - 232, 54, 27, '#25483f');
    game.draw.text(instruction, W / 2, SPLIT + 55, { size: 30, color: WHITE, bold: true, align: 'center' });
    for (var i = 0; i < BASINS.length; i++) drawBasin(i);
    for (var j = 0; j < ripples.length; j++) ring(ripples[j].x, ripples[j].y, 20 + ripples[j].t * 120, WHITE + '90', 4);
    if (touch && hold) { game.draw.circle(touch.x, touch.y, 30, PINK, 0.5); game.draw.circle(touch.x, touch.y, 14, WHITE); }
  }

  function drawHud() {
    roundRect(0, -40, W, 270, 40, WHITE);
    roundRect(10, 10, W - 20, 206, 34, '#fff4f8');
    label('SCORE ' + score, 44, 76, 46, INK, 'left');
    label('BEST ' + prevBest, 44, 146, 30, PINK, 'left');
    var done = 0;
    for (var i = 0; i < rounds.length; i++) if (rounds[i].state === 'done') done++;
    label(done + ' / ' + rounds.length, W - 44, 76, 46, INK, 'right');
    for (var m = 0; m < MISS_MAX; m++) game.draw.sprite(DROP, m < MISS_MAX - misses ? { w: WHITE, b: DEEP } : { w: '#e0e0e8', b: '#d0d0dc' }, W - 210 + m * 70, 150, 10, { anchor: 'center' });
    var progress = clamp(songT / endT, 0, 1);
    roundRect(40, 196, W - 80, 16, 8, '#e8e4f0');
    if (progress > 0.02) roundRect(40, 196, (W - 80) * progress, 16, 8, MINT);
    for (var f = 0; f < rounds.length; f++) game.draw.sprite(FLOWER, rounds[f].state === 'done' ? { l: PINK, y: YEL } : { l: '#e0dcea', y: WHITE }, 400 + f * 56, 150, 6, { anchor: 'center' });
  }

  function drawScene() {
    drawTop();
    drawHinge();
    drawBottom();
  }

  function drawResult(t) {
    var y0 = H * 0.24, hh = H * 0.38;
    roundRect(70, y0, W - 140, hh, 50, WHITE);
    roundRect(86, y0 + 16, W - 172, hh - 32, 40, won ? '#fff4f8' : '#f0f0f6');
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 100, Math.floor(t * 4) % 2 ? (won ? PINK : RED) : LAV);
    label('SCORE ' + score, W / 2, H * 0.36, 60, INK);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, LAV);
    label(rings + ' / ' + rounds.length, W / 2, H * 0.455, 70, DEEP);
    label('COMBO ' + maxCombo, W / 2, H * 0.5, 40, PINK);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.55, 60, PINK);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.55, 44, PINK);
    if (!won) label('あと' + Math.max(1, rounds.length - rings) + '回', W / 2, H * 0.21, 60, RED);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.6, 36, INK);
  }

  // ---- ATTRACT: ゴーストの指がしずくの鉢を1拍目に押さえ、輪がふちに届く拍で離す。2回目は早く離してMISS(花びらの鉢は避ける) ----
  var demo = { t: 0, x: 540, y: 1400, press: false };
  var DEMO_LEN = 3 * 3 * SPB + 0.8 + 1.2;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = false; }
    tickWorld(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (!running || hitStop > 0) return;
    var rd = hold || waitingRound();
    if (!rd) { demo.press = false; return; }
    var b = BASINS[rd.basin];
    demo.x += (b.x + 30 - demo.x) * Math.min(1, dt * 6);
    demo.y += (b.y + 20 - demo.y) * Math.min(1, dt * 6);
    if (rd.state === 'wait' && songT >= rd.ts - 0.005) { demo.press = true; pressAt(b.x + 30, b.y + 20); }
    else if (rd === hold) {
      var rel = rd.te - (rounds.indexOf(rd) === DEMO_FAIL ? 0.32 : 0);
      if (songT >= rel - 0.005) { demo.press = false; releaseAt(); }
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 14 });
      roundRect(0, -40, W, 270, 40, WHITE);
      roundRect(10, 10, W - 20, 206, 34, '#fff4f8');
      label(GAME_TITLE, W / 2, 96 + Math.sin(t * 2.1) * 5, 92, Math.floor(t * 3) % 2 ? PINK : LAV);
      label('HI-SCORE ' + game.best, W / 2, 180, 34, DEEP);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.968, 46, PINK);
      else label('TAP TO START', W / 2, H * 0.968, 42, INK);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (over) {
      outroT -= dt;
      if (girl.flashT > 0) girl.flashT -= dt;
      if (hitStop > 0) hitStop -= dt;
      if (girl.cheer > 0) girl.cheer += dt;
      if (outroT <= 0 && !endSent) {
        endSent = true;
        state = S.RESULT;
        var stats = { score: score, rings: rings, total: rounds.length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 2.5) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      roundRect(140, H * 0.42, W - 280, 170, 60, WHITE);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 88, 110, PINK);
    }
    if (over && outroT > 1.1) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.44, 100, won ? PINK : RED);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
