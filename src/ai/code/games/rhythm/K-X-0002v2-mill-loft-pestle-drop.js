// K-X-0002v2-mill-loft-pestle-drop.js
// 水車小屋の杵落とし — 三拍子で往復する臼が床の落とし口の真下を通る1拍目へ、1拍前から丸い杵か二股の杵を落とし、臼の中身に合った所を搗き分ける
// 操作: 下の左パッド=丸い杵(臼の真ん中を搗く)、右パッド=二股の杵(臼の縁を搗く)。押した瞬間に杵が落ち、ちょうど1拍かけて臼の高さに届く(届いた瞬間で判定)。臼は1小節かけて片側の端まで行って戻り、毎小節の1拍目に落とし口の真下を通るので、3拍目(矢印の灯)に押すと1拍目に届く。中身が真ん中の山なら丸い杵、縁にこびりついた粒なら二股の杵。届いた時刻と1拍目のずれでPERFECT/GOOD。早すぎ・遅すぎ(臼が外れて床を打つ)・杵違い・粉袋の臼に落とす・搗かずに見送るはMISS。粉袋は見送るとNICE。中身は端の漏斗に2小節前から見え、上の帯にも並ぶ。粉袋の小節は押す0.65秒前に漏斗が赤く点滅し警告音
// 終わり: 160BPM・三拍子の前奏1小節+12小節(約14秒、搗く臼10+粉袋2)をMISS3回以内で終えればCLEAR(判定点+連続+見送りボーナス)。MISS4回でGAME OVER
// @mechanic: drop_timing
// @theme: mill_loft_pestle_drop
// 世界観: 水車小屋の屋根裏で、粉屋が床の落とし口の下を三拍子で往復する臼を見下ろし、真上に来る拍に合わせて中央用か縁用かの杵を落として麦を搗き分ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・搗けた臼の数・PERFECT/GOOD/MISS数・見送れた粉袋の数・最大連続
// スタイル: 8bit HOME
// @art-direction: water
var STYLE = { bg: ['#000000', '#2c1404'], main: ['#a0501c', '#f0b860', '#fcfcfc'], accent: ['#d82800', '#3cbcfc'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HOME: 粗いドット・輪郭線なし・タイル反復の背景。色は黒+茶/麦/白、差し色に赤と水色
  var K = STYLE.bg[0], DARK = STYLE.bg[1], BR = STYLE.main[0], TAN = STYLE.main[1], WH = STYLE.main[2];
  var RED = STYLE.accent[0], SKY = STYLE.accent[1], MID = '#5c2c0c';

  var TITLE = 'MILL LOFT';
  var BPM = 160;
  var SPB = 60 / BPM;              // 1拍 0.375秒
  var BAR = 3 * SPB;               // 三拍子の1小節 1.125秒
  var FALL = SPB;                  // 杵はちょうど1拍かけて落ちる
  var PATTERN = ['c', 'c', 'r', 'r', 'c', 's', 'r', 'c', 'r', 's', 'c', 'r'];
  var DEMO_PATTERN = ['c', 'r', 's', 'c'];
  var PERFECT_W = 0.05, GOOD_W = 0.11, NEAR_W = 0.22;
  var MAX_MISS = 4, HIT_STOP = 0.34, LEAD = 0.06, WARN = 0.65, RETRACT = 0.3;
  var TIME_LIMIT = 15.6;           // 13小節 = 14.6秒。放置でも READY 0.8 + 15.6 + 余韻 1.6 = 18秒で終わる
  var SLOT_X = 540, AMP = 360;
  var HEAD_Y0 = 640, MORT_Y = Math.round(H * 0.63), FLOOR_Y = Math.round(H * 0.686);   // 1210 / 1317
  var HOP_Y = 930;

  // 伴奏(オリジナルのワルツ): ズン・チャッ・チャッ のベース + 小節ごとの節
  var MEL = [
    [['G4', 1], ['B4', 1], ['D5', 1]],
    [['G5', 2], ['F#5', 1]],
    [['E5', 1], ['D5', 1], ['B4', 1]],
    [['C5', 2], ['E5', 1]],
    [['D5', 3]],
    [['B4', 1], ['C5', 1], ['D5', 1]],
    [['E5', 2], ['G5', 1]],
    [['F#5', 1], ['E5', 1], ['D5', 1]],
    [['A5', 3]],
    [['G5', 1], ['F#5', 1], ['E5', 1]],
    [['D5', 2], ['B4', 1]],
    [['C5', 1], ['A4', 1], ['F#4', 1]],
    [['G4', 2], ['D5', 1]],
    [['G5', 3]]
  ];
  var ROOT = [['G2', 'D3'], ['G2', 'D3'], ['E2', 'B2'], ['C3', 'G3'], ['D3', 'A3'], ['G2', 'D3'], ['C3', 'G3'], ['D3', 'A3'], ['D3', 'F#3'], ['E2', 'B2'], ['G2', 'D3'], ['D3', 'A3'], ['G2', 'D3'], ['G2', 'D3']];

  // ---- スプライト ----
  var PAL = { W: WH, T: TAN, B: BR, K: K, R: RED, M: MID, S: SKY };
  var MILLER = [
    '...WWWWWW...', '..WWWWWWWW..', '.WWWWWWWWWW.', '...TTTTTT...', '..TTKTTKTT..', '..TTTTTTTT..', '...TTBBTT...',
    '....TTTT....', '.BBBWWWWBBB.', 'BBBBWWWWBBBB', 'TT.BWWWWB.TT', '...BWWWWB...', '...BB..BB...', '..KKK..KKK..'
  ];
  var MILLER_B = MILLER.slice(0, 12).concat(['..BB....BB..', '.KKK....KKK.']);
  var MILLER_PULL = MILLER.slice(0, 8).concat(['TBBBWWWWBBBT', '.BBBWWWWBBB.', '...BWWWWB...', '...BWWWWB...', '...BB..BB...', '..KKK..KKK..']);
  var MILLER_OOPS = MILLER.slice(0, 4).concat(['..KKTTTTKK..', '..TTTTTTTT..', '...TTKKTT...']).concat(MILLER.slice(7));
  var ROUND_HEAD = ['.BBBBBB.', 'BTTBBBBB', 'BBBBBBBB', 'BBBBBBBB', 'BBBBBBBB', '.BBBBBB.'];
  var FORK_HEAD = ['.....TT.....', 'BBBBBBBBBBBB', 'BTTBBBBBBBBB', 'BB........BB', 'BB........BB', 'BB........BB'];
  var MORTAR = [
    'BB................BB', 'BBB..............BBB', 'BBBB............BBBB', '.BBBBB........BBBBB.', '.BTTBBBBBBBBBBBBBBB.',
    '..BBBBBBBBBBBBBBBB..', '...BBBBBBBBBBBBBB...', '....BBBBBBBBBBBB....', '.....MMMMMMMMMM.....', '....MMMMMMMMMMMM....'
  ];
  var HEAP = ['...TT...', '..TTTT..', '.TTTTTT.', 'TTTTTTTT'];
  var CLUMP = ['TT.', 'TTT', 'TT.'];
  var SACK = ['....RR....', '...WRRW...', '..WWWWWW..', '.WWWWWWWW.', 'WWWWWWWWWW', 'WWWWWWWWWW', 'WWWWWWWWWW', '.WWWWWWWW.', '..WWWWWW..'];
  var ARROW = ['.TT.', '.TT.', 'TTTT', '.TT.'];
  var PLANK = ['MMMMMMMMMMMMMMMK', 'MMMMMMMMMMMMMMMK', 'MMMMMMMMMMMMMMMK', 'KKKKKKKKKKKKKKKK'];
  var BRICK = ['MMMMMMMK', 'MMMMMMMK', 'KKKKKKKK', 'MMMKMMMM', 'MMMKMMMM', 'KKKKKKKK'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, tgs, firstT, lastT, running, songT, beatN, schedBar, readyT, beatPulse, beatIdx;
  var pest, padFlash, busyT, stopT, stopWhat, stopX, stopY, oopsT, judgeW, judgeT, judgeX, judgeY, warnT, warnSide;
  var score, perfects, goods, misses, pounds, nices, poundTotal, sackTotal, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var pat = demoMode ? DEMO_PATTERN : PATTERN;
    bars = pat.length + 1;
    tgs = [];
    poundTotal = 0; sackTotal = 0;
    for (var b = 1; b <= pat.length; b++) {
      tgs[b] = { b: b, t: b * BAR, kind: pat[b - 1], res: '', warned: false };
      if (pat[b - 1] === 's') sackTotal++; else poundTotal++;
    }
    firstT = BAR; lastT = pat.length * BAR;
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; beatIdx = -1;
    pest = null; padFlash = { c: 0, r: 0 }; busyT = { c: 0, r: 0 };
    stopT = 0; stopWhat = ''; stopX = SLOT_X; stopY = MORT_Y; oopsT = 0;
    judgeW = ''; judgeT = 0; judgeX = SLOT_X; judgeY = 1000; warnT = 0; warnSide = 1;
    score = 0; perfects = 0; goods = 0; misses = 0; pounds = 0; nices = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var r = ROOT[b % ROOT.length];
    game.audio.melody(MEL[b % MEL.length], {
      tempo: BPM, wave: 'square', volume: 0.06,
      bass: [[r[0], 1], [r[1], 1], [r[1], 1]], bassWave: 'triangle', bassVolume: 0.12
    });
  }

  // ---- 臼の位置: 1小節で片側の端まで行って戻る(一定の速さ)。毎小節の頭に落とし口の真下を通る ----
  function sideOf(k) { return ((k % 2) + 2) % 2 === 0 ? 1 : -1; }
  function mortarX(t) {
    var u = t / BAR, k = Math.floor(u), f = u - k;
    return SLOT_X + sideOf(k) * AMP * (1 - Math.abs(2 * f - 1));
  }
  // 臼に今入っている中身の小節(端で折り返した瞬間に次の小節ぶんが漏斗から入る)
  function shownBar(t) {
    var u = t / BAR, k = Math.floor(u);
    return u - k >= 0.5 ? k + 1 : k;
  }
  // 漏斗(左右)が次に入れる小節
  function hopperBar(side) {
    for (var b = 1; b < bars; b++) {
      if (sideOf(b - 1) !== side) continue;
      if ((b - 0.5) * BAR > songT) return b;
    }
    return 0;
  }

  // ---- 拍クロック(1本だけ)。ヒットストップ中も止めない ----
  function onBeat(n) {
    beatPulse = 1;
    beatIdx = ((n % 3) + 3) % 3;
    if (!demoMode && !over) {
      if (beatIdx === 0) sfx(1320, 0.03, { wave: 'square', volume: 0.025 });
    }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.45; judgeX = x; judgeY = y; }

  function addHit(perfect) {
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    pounds++;
    score += perfect ? 100 + combo * 10 : 60 + combo * 5;
    say(perfect ? 'PERFECT' : 'GOOD', SLOT_X, MORT_Y - 260);
    sfx(98, 0.14, { wave: 'square', volume: 0.12, slide: -30 });
    if (!demoMode) game.feedback.good(SLOT_X, MORT_Y, { text: null, color: WH, count: perfect ? 14 : 8, volume: 0.25 });
    else game.fx.burst(SLOT_X, MORT_Y, { color: WH, count: 10, speed: 260 });
    if (!milestone && pounds >= Math.ceil(poundTotal / 2)) {
      milestone = true;
      if (!demoMode) {
        game.audio.play('se_milestone', 0.4);
        game.fx.popup(pounds + ' / ' + poundTotal, W / 2, 560, { color: TAN, size: 72 });
      }
    }
    if (!demoMode && combo >= 6 && !comboMile) {
      comboMile = true;
      game.fx.popup(combo + ' COMBO', W / 2, 470, { color: WH, size: 64 });
    }
  }
  function addMiss(what, x, y) {
    misses++; combo = 0;
    stopT = HIT_STOP; stopWhat = what; stopX = x; stopY = y; oopsT = 0.7;
    say('MISS', SLOT_X, MORT_Y - 260);
    sfx(140, 0.18, { wave: 'sawtooth', volume: 0.08, slide: -70 });
  }

  // ---- 杵を落とす(押した瞬間に放す。届くのは1拍後) ----
  function dropPestle(type) {
    if (!running || over) return 'none';
    if (pest && songT < pest.t0 + FALL + RETRACT) {
      busyT[type] = 0.15;
      sfx(180, 0.04, { wave: 'square', volume: 0.04 });
      return 'busy';
    }
    pest = { type: type, t0: songT, landT: songT + FALL, landed: false, mx: SLOT_X, bad: false, onFloor: false };
    padFlash[type] = 0.18;
    sfx(880, 0.1, { wave: 'triangle', volume: 0.06, slide: -520 });
    return 'ok';
  }

  function land(p) {
    p.landed = true;
    var mx = mortarX(p.landT);
    p.mx = mx;
    p.onFloor = Math.abs(mx - SLOT_X) > 105;
    var k = Math.round(p.landT / BAR), off = p.landT - k * BAR;
    var tg = tgs[k];
    if (p.landT < firstT - NEAR_W) {
      // 前奏: 空の臼や床を打っても罰なし
      sfx(120, 0.08, { wave: 'square', volume: 0.06 });
      game.fx.burst(SLOT_X, p.onFloor ? FLOOR_Y : MORT_Y, { color: TAN, count: 4, speed: 120 });
      return;
    }
    if (!tg || tg.res || Math.abs(off) > NEAR_W) {
      p.bad = true;
      addMiss('pest', SLOT_X, p.onFloor ? FLOOR_Y : MORT_Y);
      return;
    }
    if (tg.kind === 's') {
      tg.res = 'miss'; p.bad = true;
      game.fx.burst(mx, MORT_Y - 20, { color: WH, count: 18, speed: 340 });
      addMiss('sack', mx, MORT_Y - 20);
      return;
    }
    if (Math.abs(off) <= GOOD_W && p.type === tg.kind) {
      tg.res = 'ok';
      addHit(Math.abs(off) <= PERFECT_W);
      return;
    }
    tg.res = 'miss'; p.bad = true;
    if (p.type !== tg.kind) game.fx.burst(mx, MORT_Y + 10, { color: TAN, count: 12, speed: 300 });
    addMiss('pest', SLOT_X, p.onFloor ? FLOOR_Y : MORT_Y);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 80 + nices * 50;
      game.audio.play('se_success', 0.55);
      game.fx.flash(WH, 0.18);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 1300), { color: i % 2 ? TAN : WH, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (warnT > 0) warnT -= dt;
    padFlash.c = Math.max(0, padFlash.c - dt); padFlash.r = Math.max(0, padFlash.r - dt);
    busyT.c = Math.max(0, busyT.c - dt); busyT.r = Math.max(0, busyT.r - dt);
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(stopX, stopY - 60, { text: null, shake: 10 });
        else game.fx.shake(6, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (pest && !pest.landed && songT >= pest.landT) land(pest);
    if (over) return;
    for (var b = 1; b < bars; b++) {
      var tg = tgs[b];
      // 粉袋の小節: 押すべき瞬間(1拍前)の0.65秒前に漏斗を赤く点滅させて警告
      if (tg.kind === 's' && !tg.warned && songT >= tg.t - FALL - WARN) {
        tg.warned = true; warnT = 0.6; warnSide = sideOf(b - 1);
        sfx(1180, 0.07, { wave: 'square', volume: 0.07 });
        sfx(590, 0.12, { wave: 'square', volume: 0.05 });
      }
      if (tg.res || songT <= tg.t + GOOD_W) continue;
      if (pest && !pest.landed && pest.landT <= tg.t + NEAR_W) continue;
      if (tg.kind === 's') {
        tg.res = 'skip'; nices++; score += 50;
        say('NICE', SLOT_X, MORT_Y - 260);
        sfx(1568, 0.08, { wave: 'triangle', volume: 0.07 });
        game.fx.burst(mortarX(songT), MORT_Y - 30, { color: SKY, count: 6, speed: 160 });
      } else {
        tg.res = 'miss';
        addMiss('mortar', mortarX(songT), MORT_Y + 30);
      }
    }
    if (!demoMode && songT >= lastT + 0.5 && (!pest || pest.landed)) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.07));
    game.draw.text(str, x + o, y + o, { size: sz, color: K, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function tile(art, px, x0, y0, w, h) {
    var tw = art[0].length * px, th = art.length * px;
    for (var y = y0; y < y0 + h; y += th) for (var x = x0; x < x0 + w; x += tw) game.draw.sprite(art, PAL, x, y, px, { anchor: 'topleft' });
  }

  function drawContent(kind, res, mx, scale) {
    var s = scale || 1;
    if (kind === 'c') {
      if (res === 'ok') game.draw.rect(mx - 60 * s, MORT_Y + 24 * s, 120 * s, 16 * s, WH);
      else game.draw.sprite(HEAP, PAL, mx, MORT_Y + 20 * s, 10 * s, { anchor: 'center' });
    } else if (kind === 'r') {
      if (res === 'ok') {
        game.draw.rect(mx - 80 * s, MORT_Y, 26 * s, 26 * s, WH);
        game.draw.rect(mx + 54 * s, MORT_Y, 26 * s, 26 * s, WH);
      } else {
        game.draw.sprite(CLUMP, PAL, mx - 80 * s, MORT_Y - 4, 10 * s, { anchor: 'topleft' });
        game.draw.sprite(CLUMP, PAL, mx + 50 * s, MORT_Y - 4, 10 * s, { anchor: 'topleft', flipX: true });
      }
    } else if (kind === 's') {
      game.draw.sprite(SACK, PAL, mx, MORT_Y - 12, 10 * s, { anchor: 'center' });
      if (res === 'skip') game.draw.rect(mx - 30, MORT_Y - 60, 60, 8, SKY);
    }
  }

  function drawIcon(kind, x, y, px) {
    if (kind === 'c') game.draw.sprite(HEAP, PAL, x, y, px, { anchor: 'center' });
    else if (kind === 'r') {
      game.draw.sprite(CLUMP, PAL, x - px * 3.5, y, px, { anchor: 'center' });
      game.draw.sprite(CLUMP, PAL, x + px * 3.5, y, px, { anchor: 'center', flipX: true });
    } else if (kind === 's') game.draw.sprite(SACK, PAL, x, y, px * 0.6, { anchor: 'center' });
  }

  function drawAttic() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, K], [0.5, DARK], [1, K]]);
    tile(PLANK, 8, 0, 232, W, 632);
    // 屋根の垂木(1方向に流れる埃で常に動く)
    game.draw.line(0, 560, 540, 240, K, 22);
    game.draw.line(1080, 560, 540, 240, K, 22);
    for (var d = 0; d < 7; d++) {
      var dx = (d * 173 + t * 22) % W, dy = 420 + ((d * 97 + t * 14) % 360);
      game.draw.rect(dx, dy, 6, 6, TAN, 0.5);
    }
    // 梁と滑車
    game.draw.rect(0, 286, W, 40, BR);
    game.draw.rect(0, 318, W, 8, K);
    game.draw.circle(SLOT_X, 306, 30, K);
    game.draw.circle(SLOT_X, 306, 14, TAN);
    // 拍の灯(三拍子: 大・小・小。3つ目は「ここで落とす」の矢印つき)
    for (var i = 0; i < 3; i++) {
      var lx = 110 + i * 120, sw = Math.sin(t * 2 + i) * 6;
      var lit = running && beatIdx === i && beatPulse > 0.05;
      var r = i === 0 ? 46 : 34;
      game.draw.line(lx, 326, lx + sw, 400, K, 6);
      game.draw.rect(lx + sw - r, 400, r * 2, r * 2 + 10, lit ? TAN : MID);
      game.draw.rect(lx + sw - r + 10, 410, r * 2 - 20, r * 2 - 10, lit ? WH : K);
      if (i === 2) game.draw.sprite(ARROW, { T: lit ? RED : TAN }, lx + sw, 400 + r + 5, 8, { anchor: 'center' });
    }
  }

  function pestleY() {
    if (!pest) return HEAD_Y0;
    if (!pest.landed) {
      var u = Math.max(0, Math.min(1, (songT - pest.t0) / FALL));
      return HEAD_Y0 + (MORT_Y - 30 - HEAD_Y0) * u * u;
    }
    var since = songT - pest.landT;
    var impact = pest.onFloor ? FLOOR_Y - 46 : MORT_Y - 30;
    if (since < 0.12 || (stopT > 0 && stopWhat === 'pest')) return impact;
    var v = Math.min(1, (since - 0.12) / (RETRACT - 0.12));
    return impact + (HEAD_Y0 - impact) * v;
  }

  function drawPestle(type, x, headY, white, scale) {
    var s = scale || 1;
    var pal = white ? { B: WH, T: WH } : PAL;
    game.draw.line(SLOT_X, 306, x, headY - 150, TAN, 4);
    game.draw.rect(x - 10 * s, headY - 150, 20 * s, 120, white ? WH : TAN);
    if (type === 'c') game.draw.sprite(ROUND_HEAD, pal, x, headY, 10 * s, { anchor: 'center' });
    else game.draw.sprite(FORK_HEAD, pal, x, headY, 15 * s, { anchor: 'center' });
  }

  function drawMiller() {
    var t = game.time.elapsed;
    var bob = beatPulse * 8 + Math.sin(t * 2) * 3;
    var art = oopsT > 0 ? MILLER_OOPS : (pest && !pest.landed) ? MILLER_PULL : (Math.floor(t * 3) % 2 ? MILLER : MILLER_B);
    game.draw.line(SLOT_X, 306, 790, 700 - bob, TAN, 4);
    game.draw.rect(820 - 70, 852, 140, 14, K, 0.5);
    game.draw.sprite(art, PAL, 820, 770 - bob, 12, { anchor: 'center' });
  }

  function drawFloor() {
    game.draw.rect(0, 862, W, 40, BR);
    game.draw.rect(0, 896, W, 6, K);
    game.draw.rect(SLOT_X - 130, 862, 260, 40, K);
    game.draw.rect(SLOT_X - 150, 820, 20, 82, MID);
    game.draw.rect(SLOT_X + 130, 820, 20, 82, MID);
  }

  function drawMillRoom() {
    var t = game.time.elapsed;
    tile(BRICK, 8, 0, 902, W, 520);
    game.draw.rect(0, 902, W, 520, K, 0.35);
    for (var beam = 0; beam < 3; beam++) {
      var bx = 28 + beam * 500;
      game.draw.rect(bx, 902, 24, 423, BR);
      game.draw.rect(bx + 4, 902, 4, 422, TAN, 0.5);
    }
    // 漏斗(左右の端の真上)。次に入れる中身を窓に見せる
    for (var sd = -1; sd <= 1; sd += 2) {
      var hx = SLOT_X + sd * AMP;
      var hb = hopperBar(sd);
      var flash = warnT > 0 && warnSide === sd && Math.floor(warnT * 12) % 2 === 0;
      game.draw.rect(hx - 110, HOP_Y, 220, 90, flash ? RED : BR);
      game.draw.rect(hx - 80, HOP_Y + 90, 160, 30, flash ? RED : BR);
      game.draw.rect(hx - 40, HOP_Y + 120, 80, 30, flash ? RED : MID);
      game.draw.line(hx - 100, HOP_Y + 8, hx - 72, HOP_Y + 112, TAN, 4);
      game.draw.line(hx + 100, HOP_Y + 8, hx + 72, HOP_Y + 112, K, 4);
      game.draw.rect(hx - 80, HOP_Y + 12, 160, 66, K);
      if (hb && tgs[hb]) drawIcon(tgs[hb].kind, hx, HOP_Y + 46, 6);
      // 注ぐ瞬間の粒
      if (hb && tgs[hb]) {
        var dtF = (hb - 0.5) * BAR - songT;
        if (dtF < 0.2 && dtF > 0) for (var g = 0; g < 4; g++) game.draw.rect(hx - 10 + (g % 2) * 14, HOP_Y + 160 + g * 18, 10, 10, tgs[hb].kind === 's' ? WH : TAN);
      }
    }
    // 落とし口の真下の目印
    game.draw.line(SLOT_X, 906, SLOT_X, 1080, TAN, 3);
    game.draw.rect(SLOT_X - 14, 1080, 28, 10, TAN, 0.6 + beatPulse * 0.4);
    // レールと水路(水は一方向に流れ続ける)
    game.draw.rect(0, FLOOR_Y, W, 16, BR);
    for (var s = 0; s < 12; s++) game.draw.rect(s * 96 + 20, FLOOR_Y + 16, 40, 10, MID);
    game.draw.rect(0, 1346, W, 74, '#1060a0');
    for (var w = 0; w < 8; w++) {
      var wx = W - ((w * 150 + t * 180) % (W + 160));
      game.draw.rect(wx, 1360 + (w % 3) * 18, 90, 8, SKY);
    }
  }

  function drawMortar() {
    var frozen = stopT > 0 && (stopWhat === 'mortar' || stopWhat === 'sack');
    var mx = frozen ? stopX : mortarX(songT);
    var sc = frozen ? 1.12 : 1;
    var sb = shownBar(songT);
    var tg = tgs[sb];
    // 台車
    game.draw.rect(mx - 110, FLOOR_Y - 18, 220, 20, frozen ? WH : MID);
    game.draw.circle(mx - 70, FLOOR_Y + 2, 16, K);
    game.draw.circle(mx + 70, FLOOR_Y + 2, 16, K);
    game.draw.sprite(MORTAR, frozen ? { B: WH, T: WH, M: WH } : PAL, mx - 100 * sc, MORT_Y - (sc - 1) * 50, 10 * sc, { anchor: 'topleft' });
    if (tg) drawContent(tg.kind, tg.res, mx, 1);
    else game.draw.rect(mx - 40, MORT_Y + 30, 80, 8, TAN, 0.5);
  }

  function drawPestles() {
    var flying = pest ? pest.type : '';
    var t = game.time.elapsed;
    // 吊られて待つ杵(左=丸い杵、右=二股の杵)
    if (flying !== 'c') drawPestle('c', 400, HEAD_Y0 + Math.sin(t * 2.2) * 6, false, 1);
    if (flying !== 'r') drawPestle('r', 690, HEAD_Y0 + Math.sin(t * 2.2 + 1) * 6, false, 1);
    if (pest) {
      var hitWhite = stopT > 0 && stopWhat === 'pest';
      drawPestle(pest.type, SLOT_X, pestleY(), hitWhite, hitWhite ? 1.15 : 1);
    }
  }

  function drawPads() {
    game.draw.rect(0, 1424, W, H - 1424, DARK);
    game.draw.rect(0, 1424, W, 8, K);
    var locked = pest && songT < pest.t0 + FALL + RETRACT;
    var defs = [{ k: 'c', x: 60 }, { k: 'r', x: 560 }];
    for (var i = 0; i < 2; i++) {
      var d = defs[i], on = padFlash[d.k] > 0, sh = busyT[d.k] > 0 ? Math.sin(game.time.elapsed * 60) * 6 : 0;
      game.draw.rect(d.x + sh, 1476, 460, 360, on ? TAN : (locked ? K : BR));
      game.draw.rect(d.x + 14 + sh, 1490, 432, 332, on ? WH : MID);
      var cx = d.x + 230 + sh;
      if (d.k === 'c') game.draw.sprite(ROUND_HEAD, PAL, cx, 1600, 12, { anchor: 'center' });
      else game.draw.sprite(FORK_HEAD, PAL, cx, 1600, 14, { anchor: 'center' });
      drawIcon(d.k, cx, 1740, 8);
      txt(d.k === 'c' ? '丸い杵' : '二股の杵', cx, 1802, 36, WH);
    }
  }

  function drawStrip() {
    var n = bars - 1, gap = Math.min(82, (W - 120) / n), x0 = W / 2 - gap * (n - 1) / 2;
    var cur = 0;
    for (var b = 1; b < bars; b++) if (!tgs[b].res) { cur = b; break; }
    for (var b2 = 1; b2 < bars; b2++) {
      var tg = tgs[b2], x = x0 + (b2 - 1) * gap, y = 190;
      if (b2 === cur) {
        game.draw.rect(x - 34, y - 30 - beatPulse * 4, 68, 60, TAN);
        game.draw.rect(x - 28, y - 24 - beatPulse * 4, 56, 48, K);
      }
      drawIcon(tg.kind, x, y - (b2 === cur ? beatPulse * 4 : 0), 4);
      if (tg.res === 'ok') game.draw.rect(x - 22, y + 20, 44, 8, WH);
      else if (tg.res === 'skip') game.draw.rect(x - 22, y + 20, 44, 8, SKY);
      else if (tg.res === 'miss') game.draw.rect(x - 22, y + 20, 44, 8, RED);
      if (tg.kind === 's' && !tg.res && warnT > 0 && b2 === cur && Math.floor(warnT * 12) % 2 === 0) game.draw.rect(x - 34, y - 30, 68, 60, RED, 0.6);
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, K);
    game.draw.rect(0, 226, W, 6, BR);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 46, WH, 'left');
    txt('BEST ' + prevBest, 40, 122, 30, TAN, 'left');
    txt(pounds + ' / ' + poundTotal, W - 40, 70, 46, WH, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 50;
      game.draw.rect(mx - 16, 108, 32, 32, m < MAX_MISS - misses ? TAN : RED);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 120, 34, TAN);
    drawStrip();
  }

  function drawScene() {
    drawAttic();
    drawMiller();
    drawMillRoom();
    drawMortar();
    drawFloor();
    drawPestles();
    drawPads();
    if (state === S.PLAYING && !over) {
      var target = tgs[Math.round((songT + FALL) / BAR)];
      var now = target && !target.res && Math.abs(songT + FALL - target.t) <= GOOD_W;
      var prompt = now && target.kind === 's' ? '粉袋は見送る' : now ? '今、中身に合う杵を落とす' : '臼の中身を見て、落とす拍を待つ';
      txt(prompt, W / 2, H * 0.957, 36, now ? TAN : WH);
    }
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, judgeW === 'MISS' ? 76 : 64, judgeW === 'MISS' ? RED : (judgeW === 'NICE' ? SKY : WH));
  }

  // ---- ATTRACT: ゴーストが3拍目に正しい杵を落として1拍目に搗く。粉袋の小節では落としてしまいMISS ----
  var DEMO_LEN = 5 * BAR + 0.9;
  var demo = { t: 0, i: 1, press: 0, hx: 290, hy: 1640 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 1; demo.press = 0; }
    var tg = tgs[demo.i];
    if (tg) {
      var want = tg.kind === 's' ? 'c' : tg.kind;
      demo.hx += ((want === 'c' ? 290 : 790) - demo.hx) * Math.min(1, dt * 8);
      if (songT >= tg.t - FALL) {
        dropPestle(want); demo.press = 0.18; demo.i++;
      }
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < 1424) { game.audio.tone(150, 0.03, { wave: 'square', volume: 0.03 }); return; }
    dropPestle(x < W / 2 ? 'c' : 'r');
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
      game.draw.hand(demo.hx, demo.hy + (demo.press > 0 ? 0 : -30), { press: demo.press > 0, scale: 16 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 92, TAN);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, WH);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, 1880, 46, TAN);
      else txt('TAP TO START', W / 2, 1880, 42, WH);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(72, 300, W - 144, 900, K);
      game.draw.rect(84, 312, W - 168, 876, DARK);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 420, 100, won ? TAN : RED);
      txt('SCORE ' + score, W / 2, 540, 62, WH);
      txt(pounds + ' / ' + poundTotal, W / 2, 640, 56, TAN);
      drawIcon('s', W / 2 - 80, 730, 6);
      txt(nices + ' / ' + sackTotal, W / 2 + 40, 750, 44, SKY);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 850, 36, WH);
      txt(maxCombo + ' COMBO', W / 2, 930, 42, WH);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, 1030, 62, Math.floor(t * 6) % 2 ? TAN : WH);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1030, 46, TAN);
      if (!won) txt('あと' + Math.max(1, Math.ceil((lastT - Math.max(0, songT)) / BAR) + 1) + '小節', W / 2, 1130, 52, WH);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1880, 40, WH);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, pounds: pounds, poundTotal: poundTotal, sacksSkipped: nices, sackTotal: sackTotal, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 560, 120, TAN);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 560, 104, won ? TAN : RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
