// K-X-0022v2-care-home-bell-wheel.js
// 色ベルのくるくる楽譜 — 回る丸い色楽譜から次々下りてくる色と形の音符の中から、自分の印(さんご色のハート)だけを見つけ、裏拍でそれだけを鳴らす
// 操作: 丸い色楽譜が時計回りに回り、内・中・外の3段に並んだ音符の札が1拍ごとに一列ずつ下の読み取り窓へ着く(着くのは必ず裏拍=拍と拍のまん中)。その列に自分のハートがあれば、窓に着いた裏拍の瞬間にそのハートの札をタップしてベルを鳴らす(ずれでPERFECT/GOOD)。青緑の丸・からし色の四角・藤色の三角はお年寄りたちの音符で、それぞれ自動で鳴る。他人の札・空いた段・表拍でのタップ、ハートの見逃しはMISS。読み取り窓の外のタップは罰なし。5小節目からは札が裏返しで回ってきて窓の1拍半前でめくれる(その0.65秒前にめくり音と楽譜の縁の点滅で予告)
// 終わり: 116BPM・前奏1小節+6小節(約14.5秒・ハート15枚)を MISS 3回以内で終えればCLEAR(判定点+連続+残りライフ)。MISS 4回でGAME OVER
// @mechanic: spot
// @theme: care_home_bell_wheel
// 世界観: 老人ホームの夕方の音楽会で、ハンドベル係の少女が、職員の弾く鍵盤に合わせて回る丸い色楽譜に並ぶお年寄りたちの色と形の音符の中から自分のハートの音符だけを見つけ、裏拍で鳴らしてみんなの合奏に加わる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・鳴らせたハートの数・PERFECT/GOOD/MISS数・最大連続
// スタイル: NEO-RETRO
// @art-direction: wood
var STYLE = { bg: ['#2b1d33', '#4a3352'], main: ['#f3e3c3', '#5fa8a0', '#d9a440'], accent: ['#ff4f6d', '#9a86c4'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // NEO-RETRO: 限られたパレット、大きいドット、差し色は自分のさんご色だけ
  var NIGHT = STYLE.bg[0], PLUM = STYLE.bg[1];
  var CREAM = STYLE.main[0], TEAL = STYLE.main[1], MUSTARD = STYLE.main[2];
  var CORAL = STYLE.accent[0], LAV = STYLE.accent[1];
  var INK = '#1a1020', SKIN = '#f6c9a8', GREY = '#cfc4cc', WOOD = '#6e4038', WHITE = '#fff8ee', PAPER2 = '#e6d0a8';

  var TITLE = 'BELL WHEEL';
  var BPM = 116;
  var SPB = 60 / BPM;               // 1拍 約0.517秒
  var BAR = 4 * SPB;
  var BARS = 7;                     // 前奏1小節 + 6小節
  var STEP = Math.PI / 4;           // 1拍で楽譜が回る角度(8列で1周=2小節)
  var OMEGA = STEP / SPB;
  var PERFECT_W = 0.045, GOOD_W = 0.1, NEAR_W = 0.15;
  var MAX_MISS = 4, HIT_STOP = 0.34, LEAD = 0.06, AHEAD = 4, FLIP_AT = 1.5, FLIP_FROM = 20;
  var TIME_LIMIT = 14.9;            // 7小節 = 14.5秒。放置でも READY 0.8 + 14.9 + 余韻 1.6 = 17.3秒で終わる
  var CX = 540, CY = Math.round(H * 0.365), R = 372;   // 楽譜はプレイフィールド中央
  var HUD_H = Math.round(H * 0.12), GIRL_Y = Math.round(H * 0.854);
  var SLOT_R = [142, 242, 338];     // 内・中・外の段

  // 列(=裏拍)ごとの札。Y=自分のハート / a=青緑の丸 / b=からし色の四角 / c=藤色の三角 / .=空き
  var PATTERN = [
    '...', '...', '...', '...',
    '.Y.', 'a..', '..Y', '.b.', 'Y.a', '.c.', '.Y.', 'b.c',
    'aY.', 'c.b', '.cY', 'Ya.', 'b.c', 'Y.b', '.aY', 'cb.',
    'cYa', '.Yb', 'a.c', 'bcY', 'Yc.', 'a.b', '.aY', 'Yab'
  ];
  var DEMO_PATTERN = ['.Y.', 'b..', 'Y.a', '.c.', '..Y', 'a.b', '.Y.', 'c..'];
  var DEMO_ACTS = [[0, 1], [2, 0], [4, 2], [5, 0], [6, 1]];   // 4つ目は青緑の丸を押してしまう失敗例

  // 伴奏(オリジナル): 職員の鍵盤が拍の頭を弾き、裏拍はベルのために空けておく
  var MEL = [
    ['C5', 'E5', 'G5', 'E5'], ['F5', 'E5', 'D5', 'C5'], ['D5', 'F5', 'A5', 'G5'], ['E5', 'G5', 'C6', 'B5'],
    ['A5', 'F5', 'G5', 'E5'], ['D5', 'E5', 'F5', 'D5'], ['E5', 'D5', 'C5', 'C5']
  ];
  var BASS = [['C3', 'G2'], ['F2', 'C3'], ['D3', 'A2'], ['C3', 'G2'], ['F2', 'C3'], ['G2', 'D3'], ['C3', 'G2']];

  // ---- スプライト ----
  var HEART = ['.HH...HH.', 'HHHH.HHHH', 'HHHHHHHHH', 'HHHHHHHHH', '.HHHHHHH.', '..HHHHH..', '...HHH...', '....H....'];
  var CIRCLE = ['..HHHHH..', '.HHHHHHH.', 'HHHHHHHHH', 'HHHHHHHHH', 'HHHHHHHHH', 'HHHHHHHHH', 'HHHHHHHHH', '.HHHHHHH.', '..HHHHH..'];
  var SQUARE = ['HHHHHHH', 'HHHHHHH', 'HHHHHHH', 'HHHHHHH', 'HHHHHHH', 'HHHHHHH', 'HHHHHHH'];
  var TRI = ['....H....', '...HHH...', '...HHH...', '..HHHHH..', '..HHHHH..', '.HHHHHHH.', '.HHHHHHH.', 'HHHHHHHHH'];
  var BACK = ['PPPPPPPPP', 'PPPPCPPPP', 'PPPCCCPPP', 'PPCCPCCPP', 'PCCPPPCCP', 'PPCCPCCPP', 'PPPCCCPPP', 'PPPPCPPPP', 'PPPPPPPPP'];
  var BELL = ['...W...', '..WWW..', '..BBB..', '.BBBBB.', '.BBBBB.', 'BBBBBBB', 'BBBBBBB', '...K...'];
  var RING = {
    Y: { col: CORAL, art: HEART, freq: 1319 },
    a: { col: TEAL, art: CIRCLE, freq: 1047 },
    b: { col: MUSTARD, art: SQUARE, freq: 784 },
    c: { col: LAV, art: TRI, freq: 880 }
  };
  var PAL = { T: TEAL, M: MUSTARD, L: LAV, S: SKIN, G: GREY, K: INK, W: WHITE, R: CORAL, C: '#3f7a74', H: '#5a2a3a', P: '#7a4a6a', O: '#ffe7c0' };

  function body(top, eyes, mouth, cloth) {
    return top.concat([eyes, '..SSSSSS..', mouth, '...SSSS...']).concat(cloth);
  }
  var CLOTH_A = ['.TTTTTTTT.', 'TTTWTTWTTT', 'TTTTTTTTTT', 'STTTTTTTTS', '.TTTTTTTT.', '.KK....KK.'];
  var CLOTH_B = ['.MMMMMMMM.', 'MMMMMMMMMM', 'MMMMMMMMMM', 'SMMMMMMMMS', '.MMMMMMMM.', '.KK....KK.'];
  var CLOTH_C = ['.LLLLLLLL.', 'LLLWLLWLLL', 'LLLLLLLLLL', 'SLLLLLLLLS', '.LLLLLLLL.', '.KK....KK.'];
  var TOP_A = ['..CCCCCC..', '.CCCCCCCCC', '..GSSSSG..'];
  var TOP_B = ['...GGGG...', '.GGGGGGGG.', '.GSSSSSSG.'];
  var TOP_C = ['...SSSS...', '..SSSSSS..', '.GSSSSSSG.'];
  var FOLK = {
    a: [body(TOP_A, '..SKSSKS..', '..SGGGGS..', CLOTH_A), body(TOP_A, '..KKSSKK..', '..GRRRRG..', CLOTH_A)],
    b: [body(TOP_B, '.GSKSSKSG.', '..SSRRSS..', CLOTH_B), body(TOP_B, '.GKKSSKKG.', '..SRRRRS..', CLOTH_B)],
    c: [body(TOP_C, '.GOKOOKOG.', '..SSKKSS..', CLOTH_C), body(TOP_C, '.GOOOOOOG.', '..SKKKKS..', CLOTH_C)]
  };
  var FOLK_POS = { a: [178, 1300], c: [362, 1352], b: [902, 1300] };
  var STAFF = ['..HHHHHH..', '.HHHHHHHH.', '.HSSSSSSH.', '.SSKSSKSS.', '..SSSSSS..', '..SSRRSS..', '...SSSS...', '.PPPPPPPP.', 'PPPWWWWPPP', 'PPPWWWWPPP'];
  var GIRL_TOP = ['...HHHHHH...', '..HHHHHHHHRR', '.HHHHHHHHHRR', '.HHSSSSSSHH.'];
  var GIRL_LOW = ['...SSSSSS...', '..PPWWWWPP..', '.PPPWWWWPPP.', '.SPPWWWWPPS.', '..PPWWWWPP..', '..PPPPPPPP..', '...KK..KK...'];
  var GIRL = GIRL_TOP.concat(['.HSKSSSSKSH.', '.HSSSSSSSSH.', '..SSSRRSSS..']).concat(GIRL_LOW);
  var GIRL_OOPS = GIRL_TOP.concat(['.HSKKSSKKSH.', '.HSSSSSSSSH.', '..SSSKKSSS..']).concat(GIRL_LOW);

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, spokes, mine, firstT, endT, running, songT, schedBar, headN, offN, readyT;
  var beatPulse, andPulse, warnT, warned, flipWarnT, stopT, stopRef, stopX, stopY, lockT, oopsT, girlRingT, judgeW, judgeT, folkRing;
  var score, perfects, goods, misses, found, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile, lastHitCard, lastHitT;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var pat = demoMode ? DEMO_PATTERN : PATTERN;
    spokes = []; mine = 0; firstT = -1;
    for (var k = 0; k < pat.length; k++) {
      var cards = [];
      for (var s = 0; s < 3; s++) {
        var ch = pat[k].charAt(s);
        cards.push(ch === '.' ? null : { who: ch, res: '' });
        if (ch === 'Y') { mine++; if (firstT < 0) firstT = (k + 0.5) * SPB; }
      }
      spokes.push({ t: (k + 0.5) * SPB, cards: cards, flip: !demoMode && k >= FLIP_FROM });
    }
    endT = demoMode ? 2 * BAR : BARS * BAR;
    flipWarnT = (FLIP_FROM + 0.5 - AHEAD - 0.25) * SPB - 0.65;
    running = demoMode; songT = 0; schedBar = 0; headN = -1; offN = -1;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; andPulse = 0; warnT = 0; warned = false;
    stopT = 0; stopRef = null; stopX = CX; stopY = CY; lockT = 0; oopsT = 0; girlRingT = 0; judgeW = ''; judgeT = 0;
    folkRing = { a: 0, b: 0, c: 0 };
    score = 0; perfects = 0; goods = 0; misses = 0; found = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    lastHitCard = null; lastHitT = -9;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function bellSound(f, v) {
    sfx(f, 0.38, { wave: 'triangle', volume: v });
    sfx(f * 2.01, 0.14, { wave: 'sine', volume: v * 0.35 });
    sfx(f * 3.13, 0.065, { wave: 'sine', volume: v * 0.13 });
  }

  function playBar(b) {
    if (demoMode || over || b >= BARS) return;
    var m = MEL[b], mel = [];
    for (var i = 0; i < 4; i++) { mel.push([m[i], 0.5]); mel.push(['R', 0.5]); }
    var r = BASS[b];
    var bass = [[r[0], 1], [r[1], 1], [r[0], 1], [r[1], 1]];
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.04, bass: bass, bassWave: 'triangle', bassVolume: 0.11 });
  }

  // ---- 拍クロック(1本だけ)。拍の頭=鍵盤、裏拍=札が窓に着いてベルが鳴る。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < BARS && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) { headN++; beatPulse = 1; }
    while (songT >= (offN + 1.5) * SPB) {
      offN++; andPulse = 1;
      var sp = spokes[offN];
      if (!sp) continue;
      for (var s = 0; s < 3; s++) {
        var c = sp.cards[s];
        if (c && c.who !== 'Y' && !c.res) { c.res = 'rung'; folkRing[c.who] = 0.42; bellSound(RING[c.who].freq, 0.06); }
      }
    }
    if (!demoMode && !warned && songT >= flipWarnT) {
      warned = true; warnT = 0.65;
      sfx(660, 0.08, { wave: 'square', volume: 0.06 });
      sfx(990, 0.12, { wave: 'square', volume: 0.05, slide: 200 });
    }
  }

  function cardPos(k, s) {
    var th = Math.PI / 2 - (spokes[k].t - songT) * OMEGA;
    return { x: CX + Math.cos(th) * SLOT_R[s], y: CY + Math.sin(th) * SLOT_R[s] };
  }
  function slotAt(x, y) {
    if (Math.abs(x - CX) > 92) return -1;
    var best = -1, bd = 999;
    for (var s = 0; s < 3; s++) {
      var d = Math.abs(y - (CY + SLOT_R[s]));
      if (d < bd) { bd = d; best = s; }
    }
    return bd <= 62 ? best : -1;
  }

  function say(w) { judgeW = w; judgeT = 0.45; }

  function addHit(card, perfect, s) {
    card.res = 'ok'; found++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 100 + combo * 6 : 50 + combo * 3;
    lastHitCard = card; lastHitT = songT;
    say(perfect ? 'PERFECT' : 'GOOD');
    bellSound(RING.Y.freq, 0.12);
    var y = CY + SLOT_R[s];
    if (!demoMode) game.feedback.good(CX, y, { text: null, color: CORAL, count: perfect ? 14 : 8, volume: 0.18 });
    else game.fx.burst(CX, y, { color: CORAL, count: 10, speed: 240 });
    if (!milestone && found >= Math.ceil(mine / 2)) {
      milestone = true;
      if (!demoMode) {
        game.audio.play('se_milestone', 0.4);
        game.fx.popup(found + ' / ' + mine, W / 2, 1150, { color: CORAL, size: 72 });
      }
    }
    if (!demoMode && combo >= 6 && !comboMile) {
      comboMile = true;
      game.fx.popup(combo + ' COMBO', W / 2, 330, { color: MUSTARD, size: 60 });
    }
  }

  function addMiss(card, s) {
    if (!demoMode && misses >= MAX_MISS) return;
    misses++; combo = 0;
    if (stopT <= 0) { stopT = HIT_STOP; stopRef = card; stopX = CX; stopY = CY + SLOT_R[Math.max(0, s)]; }
    lockT = 0.18; oopsT = 0.6;
    say('MISS');
    sfx(150, 0.2, { wave: 'sawtooth', volume: 0.08, slide: -60 });
  }

  // ---- 札をタップしてベルを鳴らす(読み取り窓の段で判定) ----
  function tapAt(s) {
    if (!running || over) return 'none';
    girlRingT = 0.3;
    if (songT < firstT - SPB) { sfx(520, 0.05, { wave: 'triangle', volume: 0.05 }); return 'free'; }
    var k = Math.round(songT / SPB - 0.5), off = songT - (k + 0.5) * SPB;
    var sp = spokes[k], card = sp ? sp.cards[s] : null;
    if (card && card === lastHitCard && songT - lastHitT < 0.15) return 'dup';
    if (Math.abs(off) > NEAR_W) { addMiss(null, s); return 'head'; }
    if (card && card.who === 'Y' && !card.res) {
      if (Math.abs(off) <= GOOD_W) { addHit(card, Math.abs(off) <= PERFECT_W, s); return 'ok'; }
      card.res = 'miss'; addMiss(card, s); return 'late';
    }
    addMiss(card, s);
    return 'wrong';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 80;
      game.audio.play('se_success', 0.55);
      game.fx.flash(CORAL, 0.16);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(320, 1300), { color: i % 2 ? CORAL : MUSTARD, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (andPulse > 0) andPulse = Math.max(0, andPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (girlRingT > 0) girlRingT -= dt;
    if (lockT > 0) lockT -= dt;
    if (warnT > 0) warnT -= dt;
    for (var w in folkRing) if (folkRing[w] > 0) folkRing[w] -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0; stopRef = null;
        if (!demoMode) game.feedback.bad(stopX, stopY, { text: null, shake: 8 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var k = 0; k < spokes.length; k++) {
      var sp = spokes[k];
      if (songT <= sp.t + NEAR_W) break;
      for (var s = 0; s < 3; s++) {
        var c = sp.cards[s];
        if (c && c.who === 'Y' && !c.res) { c.res = 'miss'; addMiss(c, s); }
      }
    }
    if (!demoMode && songT >= endT + 0.05) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.07));
    game.draw.text(str, x + o, y + o, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, NIGHT], [0.45, PLUM], [0.61, '#5a3a52'], [0.615, '#4a2a34'], [1, '#2a1820']]);
    // 壁の大きいドット模様
    for (var gy = 0; gy < 7; gy++) for (var gx = 0; gx < 9; gx++) {
      game.draw.rect(40 + gx * 124 + (gy % 2) * 62, 300 + gy * 124, 16, 16, CREAM, 0.06);
    }
    // The music room looks out over the home’s courtyard at dusk.
    for (var bay = 0; bay < 2; bay++) {
      var wx = bay === 0 ? 45 : W - 220;
      game.draw.rect(wx, 326, 175, 388, WOOD);
      game.draw.rect(wx + 8, 334, 159, 365, '#6b5371');
      game.draw.rect(wx + 8, 555, 159, 144, '#958077');
      game.draw.circle(wx + 61, 480, 37, '#e6b986', 0.85);
      for (var pane = 0; pane < 4; pane++) {
        var bx = wx + 13 + pane * 35, by = 611 - pane % 3 * 31;
        game.draw.rect(bx, by, 32, 699 - by, '#514751');
        game.draw.rect(bx + 6, by + 13, 9, 16, MUSTARD, 0.58);
      }
      game.draw.rect(wx + 83, 334, 7, 365, '#9d7569');
      game.draw.rect(wx + 8, 514, 159, 7, '#9d7569');
    }
    // 床の板目
    for (var p = 0; p < 6; p++) game.draw.rect(0, 1190 + p * 120, W, 6, INK, 0.3);
    // 紙花のガーランド
    var cols = [CORAL, MUSTARD, TEAL, LAV];
    for (var i = 0; i < 14; i++) {
      var fx = 30 + i * 80, fy = 268 + Math.sin(i * 0.9) * 10 + Math.sin(t * 1.6 + i) * 4;
      if (i > 0) game.draw.line(fx - 80, 268 + Math.sin((i - 1) * 0.9) * 10, fx, fy, CREAM, 3);
      game.draw.rect(fx - 14, fy - 14, 28, 28, cols[i % 4]);
      game.draw.rect(fx - 6, fy - 6, 12, 12, WHITE, 0.6);
    }
  }

  function spokeAngle(k) { return Math.PI / 2 - (spokes[k].t - songT) * OMEGA; }

  function drawWheel() {
    // 画架の脚
    game.draw.line(CX - 230, 1200, CX - 40, CY, WOOD, 18);
    game.draw.line(CX + 230, 1200, CX + 40, CY, WOOD, 18);
    game.draw.circle(CX + 12, CY + 16, R + 18, INK, 0.35);
    var rimBlink = warnT > 0 && Math.floor(warnT * 14) % 2 === 0;
    game.draw.circle(CX, CY, R + 16, rimBlink ? CORAL : WOOD);
    game.draw.circle(CX, CY, R, CREAM);
    game.draw.circle(CX, CY, 290, PAPER2);
    game.draw.circle(CX, CY, 192, CREAM);
    game.draw.circle(CX, CY, 92, PAPER2);
    // 列の線(楽譜と一緒に回る)
    for (var k = 0; k < spokes.length; k++) {
      var tau = spokes[k].t - songT;
      if (tau > (AHEAD + 1) * SPB || tau < -3 * SPB) continue;
      var th = spokeAngle(k);
      game.draw.line(CX + Math.cos(th) * 70, CY + Math.sin(th) * 70, CX + Math.cos(th) * (R - 6), CY + Math.sin(th) * (R - 6), '#d2b88e', 4);
    }
    // 読み取り窓(裏拍で光る)
    var index = Math.round(songT / SPB - 0.5);
    var column = spokes[index];
    var on = running && column && Math.abs(songT - column.t) <= GOOD_W;
    var wc = on ? CORAL : '#b0907a', y0 = CY + 84, y1 = CY + R + 26;
    game.draw.rect(CX - 86, y0, 172, y1 - y0, on ? CORAL : CREAM, on ? 0.16 : 0.06);
    game.draw.rect(CX - 92, y0, 10, y1 - y0, wc);
    game.draw.rect(CX + 82, y0, 10, y1 - y0, wc);
    game.draw.rect(CX - 92, y0, 34, 10, wc); game.draw.rect(CX + 58, y0, 34, 10, wc);
    game.draw.rect(CX - 92, y1 - 10, 34, 10, wc); game.draw.rect(CX + 58, y1 - 10, 34, 10, wc);
    for (var slot = 0; slot < 3; slot++) {
      var sy = CY + SLOT_R[slot];
      game.draw.rect(CX - 77, sy - 49, 154, 4, wc, 0.56);
      game.draw.rect(CX - 77, sy + 45, 154, 4, wc, 0.56);
    }
    // ハブ(拍の頭で光る)
    game.draw.circle(CX, CY, 62, PLUM);
    game.draw.circle(CX, CY, 40 + beatPulse * 12, MUSTARD, 0.6 + beatPulse * 0.4);
    game.draw.circle(CX, CY, 16, INK);
  }

  function drawCard(c, x, y, a, back, pop) {
    var info = RING[c.who];
    game.draw.circle(x + 4, y + 6, 50, INK, 0.3 * a);
    if (back) {
      game.draw.circle(x, y, 47, PLUM, a);
      game.draw.sprite(BACK, { P: PLUM, C: CREAM }, x, y, 9, { anchor: 'center', alpha: a });
      return;
    }
    game.draw.circle(x, y, 47, WHITE, a);
    game.draw.sprite(info.art, { H: info.col }, x, y, 9 * (0.75 + 0.25 * pop), { anchor: 'center', alpha: a });
    if (c.who === 'Y') game.draw.circle(x - 18, y - 18, 7, WHITE, 0.8 * a);
  }

  function drawCards() {
    for (var k = 0; k < spokes.length; k++) {
      var sp = spokes[k], tau = sp.t - songT;
      if (tau > (AHEAD + 0.25) * SPB || tau < -0.5 * SPB) continue;
      var a = tau > AHEAD * SPB ? Math.max(0, ((AHEAD + 0.25) * SPB - tau) / (0.25 * SPB)) : tau < 0 ? Math.max(0, 1 + tau / (0.5 * SPB)) : 1;
      for (var s = 0; s < 3; s++) {
        var c = sp.cards[s];
        if (!c || (stopT > 0 && c === stopRef)) continue;
        var p = cardPos(k, s);
        var back = sp.flip && tau > FLIP_AT * SPB;
        var pop = sp.flip ? Math.min(1, Math.max(0, (FLIP_AT * SPB - tau) / 0.12)) : 1;
        if (c.res === 'ok') game.draw.circle(p.x, p.y, 62, CORAL, 0.35 * a);
        if (c.res === 'rung') game.draw.circle(p.x, p.y, 58, RING[c.who].col, 0.3 * a);
        drawCard(c, p.x, p.y, c.res === 'ok' ? a * 0.7 : a, back, pop);
        // 自分のハートには窓に着くまでの縮む輪
        if (c.who === 'Y' && !c.res && !back && tau >= 0 && tau < SPB) {
          var rr = 50 + 70 * (tau / SPB);
          for (var d = 0; d < 12; d++) {
            var ang = d / 12 * Math.PI * 2 + game.time.elapsed;
            game.draw.rect(p.x + Math.cos(ang) * rr - 5, p.y + Math.sin(ang) * rr - 5, 10, 10, CORAL, 0.85);
          }
        }
      }
    }
    // ヒットストップ: 間違えた札(または空いた段)を白く大きく止める
    if (stopT > 0) {
      game.draw.circle(stopX, stopY, 64, WHITE);
      if (stopRef) game.draw.sprite(RING[stopRef.who].art, { H: WHITE }, stopX, stopY, 12, { anchor: 'center' });
      game.draw.circle(stopX, stopY, 64 + (HIT_STOP - stopT) * 120, CORAL, 0.3);
    }
  }

  function drawFolk() {
    var t = game.time.elapsed;
    for (var w in FOLK_POS) {
      var pos = FOLK_POS[w], ringing = folkRing[w] > 0;
      var sway = Math.sin(t * 1.8 + pos[0]) * 4 + beatPulse * 3;
      var x = pos[0], y = pos[1];
      // 椅子
      game.draw.rect(x - 62, y - 70, 124, 120, WOOD);
      game.draw.rect(x - 70, y + 40, 140, 22, '#8a5444');
      game.draw.rect(x - 60, y + 60, 12, 70, WOOD); game.draw.rect(x + 48, y + 60, 12, 70, WOOD);
      game.draw.sprite(FOLK[w][ringing ? 1 : 0], PAL, x + sway, y - 10, 10, { anchor: 'center' });
      // 持っているベル(鳴る時に掲げる)
      var by = ringing ? y - 120 : y + 20;
      game.draw.sprite(BELL, { W: WHITE, B: RING[w].col, K: INK }, x + 70 + sway, by, 7, { anchor: 'center' });
      if (ringing) {
        game.draw.circle(x + 70, by, 60 + (0.42 - folkRing[w]) * 120, RING[w].col, 0.2);
      }
      // 持ち主の印(色と形)
      game.draw.sprite(RING[w].art, { H: RING[w].col }, x, y - 112 + Math.sin(t * 2 + x) * 4, 4, { anchor: 'center' });
    }
    // 鍵盤を弾く職員
    var kx = 720, ky = 1330, hb = beatPulse * 8;
    game.draw.sprite(STAFF, PAL, kx, ky - 40 - hb * 0.4, 9, { anchor: 'center' });
    game.draw.rect(kx - 110, ky + 20, 220, 40, INK);
    for (var i = 0; i < 9; i++) game.draw.rect(kx - 104 + i * 24, ky + 24, 20, 30, WHITE);
    game.draw.rect(kx - 80 + (headN % 4 + 4) % 4 * 40, ky + 24, 20, 30, MUSTARD, beatPulse);
    game.draw.rect(kx - 96, ky + 60, 14, 80, INK); game.draw.rect(kx + 82, ky + 60, 14, 80, INK);
  }

  function drawGirl() {
    var t = game.time.elapsed;
    var gx = 540, gy = GIRL_Y - beatPulse * 8 + Math.sin(t * 2.2) * 3;
    game.draw.rect(gx - 120, 1772, 240, 22, INK, 0.35);
    game.draw.sprite(oopsT > 0 ? GIRL_OOPS : GIRL, PAL, gx, gy, 13, { anchor: 'center' });
    var up = girlRingT > 0;
    var bx = gx + (up ? 120 : 100), by = up ? gy - 120 : gy + 20;
    game.draw.sprite(BELL, { W: WHITE, B: CORAL, K: INK }, bx, by, 12, { anchor: 'center' });
    if (up) {
      game.draw.line(bx + 60, by - 40, bx + 100, by - 70, CORAL, 6);
      game.draw.line(bx + 66, by, bx + 116, by - 6, CORAL, 6);
    }
    game.draw.sprite(HEART, { H: CORAL }, gx, gy - 150 + Math.sin(t * 3) * 5, 6, { anchor: 'center' });
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, INK);
    game.draw.rect(0, 222, W, 8, CORAL);
    // 拍のランプ(大=拍の頭 / 小=裏拍)
    for (var i = 0; i < 4; i++) {
      var lx = 330 + i * 140;
      var headOn = running && headN >= 0 && headN % 4 === i && beatPulse > 0.2;
      var andOn = running && offN >= 0 && offN % 4 === i && andPulse > 0.2;
      game.draw.circle(lx, 192, 15, headOn ? MUSTARD : '#4a3352');
      game.draw.circle(lx + 70, 192, 11, andOn ? CORAL : '#4a3352');
    }
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 44, CREAM, 'left');
    txt('BEST ' + prevBest, 40, 122, 30, MUSTARD, 'left');
    game.draw.sprite(HEART, { H: CORAL }, W - 250, 60, 5, { anchor: 'center' });
    txt(found + ' / ' + mine, W - 40, 72, 44, CORAL, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.sprite(BELL, { W: WHITE, B: m < MAX_MISS - misses ? CORAL : '#5a3442', K: INK }, W - 60 - m * 56, 128, 5, { anchor: 'center' });
    }
    if (combo >= 3) txt(combo + ' COMBO', 40, 196, 28, MUSTARD, 'left');
  }

  function scanlines() { for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.12); }

  function drawScene() {
    drawRoom();
    drawWheel();
    drawCards();
    drawFolk();
    drawGirl();
    if (!over) {
      game.draw.rect(CX - 310, H * 0.923, 620, 50, INK, 0.75);
      txt('ハートが窓に入ったら押す', CX, H * 0.942, 40, CREAM);
    }
    if (judgeT > 0) txt(judgeW, CX, 1160, judgeW === 'MISS' ? 72 : 60, judgeW === 'MISS' ? CORAL : (judgeW === 'PERFECT' ? MUSTARD : CREAM));
    scanlines();
  }

  // ---- ATTRACT: ゴーストが窓に着くハートを裏拍でタップ。1回だけ青緑の丸を押してしまう(MISS) ----
  var DEMO_LEN = 2 * BAR + 0.7;
  var demo = { t: 0, i: 0, press: 0, hx: CX + 240, hy: 1200 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.press = 0; }
    var act = DEMO_ACTS[demo.i], tx = CX + 240, ty = 1200;
    if (act) {
      var p = cardPos(act[0], act[1]);
      tx = p.x; ty = p.y;
      if (songT >= spokes[act[0]].t) { tapAt(act[1]); demo.press = 0.16; demo.i++; }
    }
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 10);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 10);
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || !running) return;
    var s = slotAt(x, y);
    if (y < HUD_H || s < 0) {
      game.audio.tone(420, 0.04, { wave: 'triangle', volume: 0.04 });
      game.fx.burst(x, y, { color: CREAM, count: 4, speed: 120 });
      return;
    }
    if (lockT > 0) return;
    tapAt(s);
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
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 16 });
      game.draw.sprite(HEART, { H: CORAL }, W / 2 - 300, 92, 6, { anchor: 'center' });
      txt(TITLE, W / 2 + 30, 96 + Math.sin(t * 3) * 5, 88, CORAL);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 150, 34, CREAM);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 28, 46, CORAL);
      else txt('TAP TO START', W / 2, H - 28, 42, CREAM);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(72, 290, W - 144, 880, INK, 0.92);
      game.draw.rect(84, 302, W - 168, 856, '#3a2440');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? CORAL : LAV);
      txt('SCORE ' + score, W / 2, 530, 62, CREAM);
      game.draw.sprite(HEART, { H: CORAL }, W / 2 - 140, 618, 6, { anchor: 'center' });
      txt(found + ' / ' + mine, W / 2 + 30, 630, 56, CORAL);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, CREAM);
      txt(maxCombo + ' COMBO', W / 2, 820, 42, MUSTARD);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, 930, 62, Math.floor(t * 6) % 2 ? CORAL : MUSTARD);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 930, 46, MUSTARD);
      if (!won) txt('あと' + Math.max(1, mine - found) + '個', W / 2, 1040, 52, CREAM);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 28, 40, CREAM);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, hearts: found, total: mine, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.1; schedBar = 0; headN = -1; offN = -1; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 560, 120, CORAL);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 560, 104, won ? CORAL : LAV);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
