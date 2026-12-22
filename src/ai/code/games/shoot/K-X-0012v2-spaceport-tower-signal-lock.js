// K-X-0012v2-spaceport-tower-signal-lock.js
// 宇宙港の裏拍ロック — 管制塔から8つの航路へ放たれる呼びかけ信号のうち、船の本物の応答だけを、狙いの輪に入る裏拍でタップして捉え、船を港へ誘導する
// 操作: 中央の管制塔から8本の航路へ光の信号が飛ぶ。信号は拍の頭で放たれ、1拍半後の裏拍(拍と拍のあいだ)にその航路の狙いの輪(内側か外側)へ入る。外側の点線の輪が縮み切る裏拍にその狙いの輪をタップすると捉えてPERFECT/GOOD、航路の先で待つ船が港へ入ってくる。拍の頭で押すのは早すぎてMISS、捉え損ね・遅れもMISS。赤いトゲの信号(漂う残骸からの偽の反射)は放たれた瞬間から狙いの輪が赤く点滅するので、触らずに見送る(捉えるとMISS)。後半は本物と偽物が同じ裏拍に二本飛ぶ。何もない所を押しても罰なし。下の拍の帯は四角=拍の頭、丸=裏拍で、金の丸がこの小節に捉える裏拍
// 終わり: 120BPM・前奏1小節+7小節(32拍・16秒・本物24隻・偽7本)を通してMISS 4回以内ならCLEAR(判定点+連続+誘導した船の数)。MISS 5回で管制席を交代させられてGAME OVER
// @mechanic: aim_shoot
// @theme: spaceport_tower_signal_lock
// 世界観: 夜の宇宙港の管制塔で、ヘッドセットの若い管制官が、8つの航路から寄ってくる貨物船や連絡船の本物の応答信号だけを裏拍で捉え、港の発着台へ一隻ずつ誘導する
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・誘導した船の数・PERFECT/GOOD/MISS数・見送った偽信号の数・最大コンボ
// スタイル: PIXEL HD
// @art-direction: metal
var STYLE = { bg: ['#090b26', '#211247', '#3b1d5e'], main: ['#3ee6d8', '#ffd25a', '#7d8cff'], accent: ['#ff4a6a', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // PIXEL HD: 多色+光。光源は左上の恒星ひとつに統一(全ての物体の左上にハイライト、右下に影)
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], sky2: STYLE.bg[2],
    teal: STYLE.main[0], gold: STYLE.main[1], violet: STYLE.main[2],
    red: STYLE.accent[0], white: STYLE.accent[1],
    tealDark: '#13807c', tealDeep: '#0b3442', ink: '#05061a', steel: '#4c5680', steelLite: '#aab4e0',
    sun: '#fff0b8', planet: '#5a3c8c', planetLit: '#9a7ad0', redDark: '#8a1830'
  };

  var TITLE = 'PORT LOCK';
  var BPM = 120;
  var SPB = 60 / BPM;              // 1拍 0.5秒
  var E8 = SPB / 2;                // 8分(裏拍は奇数の8分)
  var BAR = 4 * SPB;
  var BARS = 8;                    // 前奏1小節+7小節
  var TRAVEL = 1.5 * SPB;          // 拍の頭で放たれ、1拍半後の裏拍に狙いの輪へ入る(偽信号の予告は0.75秒前)
  var TIME_LIMIT = 16.4;           // 32拍=16秒。放置でも READY 0.8 + 16.4 + 余韻 1.6 = 18.8秒で終わる
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, NEAR_W = 0.3;
  var MAX_MISS = 5;
  var HIT_STOP = 0.36;
  var CX = 540, CY = 860, R_IN = 220, R_OUT = 350, R_RIM = 450, RET_R = 58, TAP_R = 105;

  // [到着する裏拍の拍番号k(到着=k拍+半拍), 航路0-7(0=上から時計回り), 輪(0=内/1=外), 偽信号]
  var SPEC = [
    [4, 0, 0, 0], [6, 3, 1, 0],
    [8, 6, 0, 0], [9, 1, 1, 0], [10, 4, 0, 1], [11, 5, 1, 0],
    [12, 2, 0, 0], [13, 7, 1, 1], [14, 7, 0, 0], [15, 4, 1, 0],
    [16, 1, 0, 0], [16, 5, 0, 1], [17, 6, 1, 0], [18, 3, 1, 0], [18, 0, 1, 1], [19, 0, 0, 0],
    [20, 2, 1, 0], [21, 6, 1, 1], [21, 5, 0, 0], [22, 7, 1, 0], [23, 3, 0, 0],
    [24, 4, 1, 0], [24, 1, 1, 1], [25, 0, 1, 0], [26, 6, 0, 0], [27, 2, 0, 1], [27, 3, 1, 0],
    [28, 7, 0, 0], [29, 1, 1, 0], [30, 5, 0, 0], [31, 0, 1, 0]
  ];
  var DEMO_SPEC = [[1, 0, 0, 0], [2, 5, 1, 1], [3, 2, 1, 0], [4, 6, 0, 0], [5, 3, 0, 1], [6, 7, 1, 0]];
  var DEMO_TRAP = 1;               // デモはこの偽信号を捉えてしまう(MISSの実演)

  // 伴奏(オリジナル): 表拍のベースと、裏拍だけに置いた和音の刻み(裏拍が「捉える」拍)
  var MEL = [
    ['R', 'A4', 'R', 'A4', 'R', 'A4', 'R', 'C5'],
    ['R', 'D5', 'R', 'F5', 'R', 'D5', 'R', 'A4'],
    ['R', 'C5', 'R', 'E5', 'R', 'G5', 'R', 'E5'],
    ['R', 'A#4', 'R', 'D5', 'R', 'F5', 'R', 'D5'],
    ['R', 'A4', 'R', 'C#5', 'R', 'E5', 'R', 'A5']
  ];
  var BASS = [['D3', 'D3', 'A2', 'A2'], ['D3', 'F2', 'A2', 'D3'], ['C3', 'G2', 'C3', 'E3'], ['A#2', 'F2', 'A#2', 'D3'], ['A2', 'E2', 'A2', 'C#3']];

  // ---- スプライト(左上光源のハイライト l、右下の影 d) ----
  var OP_PAL = { k: '#120c22', h: '#3a2a5a', l: '#6a58a0', s: '#f2c49a', d: '#c08a68', w: '#ffffff', e: '#1a1030', g: '#8a94b8', m: '#ff4a6a', b: '#2f6fd0', n: '#1d4690', y: '#ffd25a', r: '#b0405a' };
  var OP_IDLE = [
    '....kkkkkk....',
    '...kllhhhhk...',
    '..kllhhhhhhk..',
    '.gkhssssssshkg',
    '.gksswssswsskg',
    '.gksseksseskg.',
    '..kssssssddk..',
    '..mmssrrsddk..',
    '...kksssddkk..',
    '..kbbkkkkbnk..',
    '.kbbbbyybbnnk.',
    'kbbbbbyybbbnnk',
    'kbbbbbbbbbnnnk',
    'kkkkkkkkkkkkkk'
  ];
  var OP_CALL = OP_IDLE.slice(0, 5).concat(['.gksseksseskg.', '..kssssssddk..', '..mmsrrrrsdk..', '...kksrrsdkk..']).concat(OP_IDLE.slice(9));
  var OP_OOPS = OP_IDLE.slice(0, 4).concat(['.gkswwssswwskg', '.gkswesswesk..', '..kssssssddk..', '..mmssrrsddk..', '...kkrrrrdkk..']).concat(OP_IDLE.slice(9));
  var OP_NOD = ['..............'].concat(OP_IDLE.slice(0, 13));
  var SHIP_PAL = { k: '#120c22', w: '#ffffff', c: '#8af0ff', b: '#3ee6d8', d: '#13807c', o: '#ffd25a', e: '#05061a' };
  var SHIP_A = [
    '....kkkkk....',
    '...kwccccbk..',
    '..kwcekcekbk.',
    'kkkbbbbbbbddk',
    'kobbbbbbbbbok',
    '.kkddddddddk.',
    '...kk...kk...'
  ];
  var SHIP_B = SHIP_A.slice(0, 4).concat(['kwbbbbbbbbbwk', '.kkddddddddk.', '..o.k...k.o..']);
  var JUNK_PAL = { r: '#ff4a6a', k: '#2a0a14', d: '#8a1830', x: '#ffb0c0' };
  var JUNK = [
    'r...r...r',
    '.rkkkkkr.',
    '.kdxdddk.',
    'rkdddddkr',
    '.kddddrk.',
    '.rkkkkkr.',
    'r...r...r'
  ];
  var TOWER_PAL = { k: '#120c22', s: '#aab4e0', d: '#4c5680', g: '#3ee6d8', y: '#ffd25a', w: '#ffffff' };
  var TOWER = [
    '....kkk....',
    '...kywyk...',
    '.kkkkkkkkk.',
    'kggwggggggk',
    'kgwgggggddk',
    '.kkkkkkkkk.',
    '...ksddk...',
    '...ksddk...',
    '..kssdddk..',
    '.kkkkkkkkk.'
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, evs, endT, running, songT, halfN, schedBar, readyT, beatPulse, offPulse;
  var stopT, failX, failY, failEv, oopsT, opAct, judgeW, judgeT, judgeX, judgeY;
  var score, perfects, goods, misses, locks, passed, combo, maxCombo, over, won, outroT, prevBest, mile8, mile16, comboMile, realTotal;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var spec = demoMode ? DEMO_SPEC : SPEC;
    evs = []; realTotal = 0;
    for (var i = 0; i < spec.length; i++) {
      var arr = (spec[i][0] + 0.5) * SPB;
      evs.push({ k: spec[i][0], sp: spec[i][1], ring: spec[i][2], fake: !!spec[i][3], arr: arr, launch: arr - TRAVEL, res: '', resT: 0, idx: i });
      if (!spec[i][3]) realTotal++;
    }
    endT = demoMode ? 8 * SPB : BARS * BAR;
    running = false; songT = 0; halfN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; offPulse = 0;
    stopT = 0; failX = CX; failY = CY; failEv = null; oopsT = 0; opAct = 0;
    judgeW = ''; judgeT = 0; judgeX = CX; judgeY = CY;
    score = 0; perfects = 0; goods = 0; misses = 0; locks = 0; passed = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; mile8 = false; mile16 = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= BARS) return;
    var m = b === 0 ? MEL[0] : (b === BARS - 1 ? MEL[4] : MEL[1 + ((b - 1) % 3)]);
    var bs = b === 0 ? BASS[0] : (b === BARS - 1 ? BASS[4] : BASS[1 + ((b - 1) % 3)]);
    var mel = [], bass = [];
    for (var i = 0; i < 8; i++) mel.push([m[i], 0.5]);
    for (var j = 0; j < 4; j++) bass.push([bs[j], 1]);
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.05, bass: bass, bassWave: 'triangle', bassVolume: 0.14 });
  }

  // ---- 拍クロック(1本だけ。8分で数える: 偶数=拍の頭、奇数=裏拍)。ヒットストップ中も止めない ----
  function onHalf(h) {
    if (h % 2 === 0) beatPulse = 1;
    else offPulse = 1;
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < BARS && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (halfN + 1) * E8) { halfN++; onHalf(halfN); }
  }

  function angOf(sp) { return -Math.PI / 2 + sp * Math.PI / 4; }
  function retPos(e) {
    var a = angOf(e.sp), r = e.ring ? R_OUT : R_IN;
    return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r };
  }
  function rimPos(sp, r) {
    var a = angOf(sp);
    return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r };
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.45; judgeX = x; judgeY = y; }

  function addHit(perfect, e, x, y) {
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    locks++;
    var pts = perfect ? 100 + combo * 10 : 50 + combo * 5;
    score += pts;
    e.res = 'ok'; e.resT = songT;
    opAct = 0.22;
    say(perfect ? 'PERFECT' : 'GOOD', x, y - 92);
    if (!demoMode) game.feedback.good(x, y, { text: '+' + pts, color: perfect ? C.gold : C.teal, count: perfect ? 14 : 8, volume: 0.5 });
    else game.fx.burst(x, y, { color: C.teal, count: 10, speed: 300 });
    var chime = 520 + Math.min(combo, 12) * 40;
    sfx(chime, 0.12, { wave: 'triangle', volume: 0.09 });
    sfx(chime * 1.5, 0.06, { wave: 'sine', volume: 0.04 });
    if (demoMode) return;
    if (!mile8 && locks >= 8) {
      mile8 = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(locks + ' / ' + realTotal, CX, CY - 40, { color: C.gold, size: 84 });
    } else if (!mile16 && locks >= 16) {
      mile16 = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(locks + ' / ' + realTotal, CX, CY - 40, { color: C.gold, size: 84 });
    }
    if (!comboMile && combo >= 10) {
      comboMile = true;
      game.audio.play('se_powerup', 0.4);
      game.fx.popup('10 COMBO', CX, CY + 60, { color: C.teal, size: 72 });
    }
  }

  function addMiss(e, x, y) {
    misses++; combo = 0;
    stopT = HIT_STOP; failX = x; failY = y; failEv = e; oopsT = 0.7;
    if (e) { e.resT = songT; }
    say('MISS', x, y - 92);
    sfx(140, 0.18, { wave: 'sawtooth', volume: 0.07, slide: -50 });
  }

  // ---- 狙いの輪をタップして捉える(実ゲームとデモで共通) ----
  function tryLock(x, y) {
    if (!running || over) return 'none';
    opAct = 0.15;
    var best = null, bd = 1e9;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.res) continue;
      var off = songT - e.arr;
      if (off < -NEAR_W || off > GOOD_W) continue;
      var p = retPos(e), d = Math.hypot(x - p.x, y - p.y);
      if (d > TAP_R) continue;
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) {
      sfx(880, 0.03, { wave: 'triangle', volume: 0.04 });
      return 'free';
    }
    var off2 = songT - best.arr, p2 = retPos(best);
    if (best.fake) { best.res = 'bad'; addMiss(best, p2.x, p2.y); return 'miss'; }
    if (Math.abs(off2) <= GOOD_W) { addHit(Math.abs(off2) <= PERFECT_W, best, p2.x, p2.y); return 'ok'; }
    best.res = 'early';
    addMiss(best, p2.x, p2.y);
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 80 + locks * 10;
      game.audio.play('se_success', 0.55);
      game.fx.flash(C.teal, 0.18);
      for (var i = 0; i < 7; i++) game.fx.burst(game.random(160, 920), game.random(420, 1300), { color: i % 2 ? C.gold : C.teal, count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (offPulse > 0) offPulse = Math.max(0, offPulse - dt * 5);
    if (judgeT > 0) judgeT -= dt;
    if (opAct > 0) opAct -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(failX, failY, { text: null, shake: 10 });
        else { game.fx.shake(6, 0.15); game.fx.burst(failX, failY, { color: C.red, count: 8, speed: 200 }); }
        failEv = null;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.res || songT <= e.arr + GOOD_W) continue;
      var p = retPos(e);
      if (e.fake) {
        e.res = 'pass'; e.resT = songT; passed++;
        game.fx.burst(p.x, p.y, { color: C.steelLite, count: 6, speed: 140 });
        sfx(1200, 0.04, { wave: 'triangle', volume: 0.03, slide: -600 });
      } else {
        e.res = 'lost';
        addMiss(e, p.x, p.y);
      }
    }
    if (!demoMode && songT >= endT + 0.15 && stopT <= 0) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT + 0.6) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, sz * 0.06);
    game.draw.text(str, x + o, y + o, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function dotRing(x, y, r, n, col, sz, alpha) {
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      game.draw.circle(x + Math.cos(a) * r, y + Math.sin(a) * r, sz, col, alpha);
    }
  }

  function drawSpace() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.sky0], [0.55, C.sky1], [1, C.sky2]]);
    // 遠景1: 星(ゆっくり流れて瞬く)
    for (var i = 0; i < 46; i++) {
      var sx = ((i * 233 + t * 6) % (W + 40)) - 20, sy = 236 + ((i * 397) % 1180);
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i));
      game.draw.rect(sx, sy, i % 5 === 0 ? 6 : 3, i % 5 === 0 ? 6 : 3, C.white, tw * 0.8);
    }
    // 光源: 左上の恒星
    game.draw.circle(110, 330, 120, C.sun, 0.06);
    game.draw.circle(110, 330, 70, C.sun, 0.12);
    game.draw.circle(110, 330, 34, C.sun, 0.9);
    // 遠景2: 星雲の帯
    for (var n = 0; n < 6; n++) game.draw.circle(((n * 260 + t * 12) % (W + 400)) - 200, 520 + (n % 3) * 70, 150, C.violet, 0.05);
    // 中景: 環のある惑星(左上から照らされる)
    var px = 900 - (t * 3) % 40, py = 380;
    game.draw.circle(px + 6, py + 6, 104, C.ink, 0.5);
    game.draw.circle(px, py, 100, C.planet);
    game.draw.circle(px - 22, py - 22, 72, C.planetLit, 0.7);
    game.draw.circle(px - 40, py - 40, 26, C.white, 0.18);
    for (var a = 0; a < 40; a++) {
      var ang = a / 40 * Math.PI * 2, rx = Math.cos(ang) * 170, ry = Math.sin(ang) * 30;
      if (ry < 0 && Math.abs(rx) < 96) continue;
      game.draw.rect(px + rx - 3, py + ry - 2, 6, 4, C.steelLite, 0.7);
    }
    // 近景: 宇宙港の発着台の並び(手前ほど速く流れる)
    for (var j = 0; j < 9; j++) {
      var bx = ((j * 150 - t * 18) % (W + 150) + W + 150) % (W + 150) - 75, bh = 60 + (j * 37) % 70;
      game.draw.rect(bx, 1350 - bh, 90, bh + 90, C.ink);
      game.draw.rect(bx, 1350 - bh, 8, bh + 90, C.steel, 0.6);
      game.draw.rect(bx + 9, 1353 - bh, 80, 6, C.steelLite, 0.55);
      for (var panel = 0; panel < 3; panel++) game.draw.rect(bx + 20 + panel * 21, 1384 - bh, 12, 22, C.teal, 0.17);
      if (Math.floor(t * 2 + j) % 3 === 0) game.draw.rect(bx + 40, 1350 - bh - 14, 10, 10, C.red);
      else game.draw.rect(bx + 40, 1350 - bh - 14, 10, 10, C.gold, 0.6);
    }
    game.draw.rect(0, 1400, W, 40, C.ink);
  }

  function drawRadar() {
    var t = game.time.elapsed;
    // 盤(左上が明るい)
    game.draw.circle(CX + 10, CY + 12, R_RIM + 26, C.ink, 0.6);
    game.draw.circle(CX, CY, R_RIM + 24, C.steel);
    game.draw.circle(CX - 8, CY - 8, R_RIM + 12, C.steelLite, 0.35);
    game.draw.circle(CX, CY, R_RIM + 6, C.tealDeep);
    game.draw.circle(CX, CY, R_OUT + 40, '#0e4450', 0.8);
    game.draw.circle(CX, CY, R_IN + 40, '#0f505c', 0.8);
    // 航路の線と、通る輪
    for (var sp = 0; sp < 8; sp++) {
      var o = rimPos(sp, R_RIM);
      game.draw.line(CX, CY, o.x, o.y, C.tealDark, 4);
    }
    dotRing(CX, CY, R_IN, 48, C.tealDark, 3);
    dotRing(CX, CY, R_OUT, 64, C.tealDark, 3);
    // 拍の頭: 塔から広がる波
    var wav = (1 - beatPulse) * R_RIM;
    if (running && beatPulse > 0) dotRing(CX, CY, 60 + wav, 56, C.teal, 4, beatPulse * 0.8);
    // 回る掃引線(雰囲気)
    var sa = t * 1.6;
    for (var k = 0; k < 6; k++) game.draw.line(CX, CY, CX + Math.cos(sa - k * 0.05) * R_RIM, CY + Math.sin(sa - k * 0.05) * R_RIM, C.teal + '18', 10);
  }

  function drawEvents() {
    var t = game.time.elapsed;
    // 待っている船・残骸(航路の先)と狙いの輪
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      var visFrom = e.launch - SPB;
      if (songT < visFrom) continue;
      var rp = retPos(e);
      var rim = rimPos(e.sp, R_RIM - 10);
      var frame = Math.floor(t * 6 + i) % 2;
      var failing = failEv === e && stopT > 0;
      if (!e.res || (e.res && songT - e.resT < 0.9)) {
        // 船/残骸の位置
        var bx = rim.x, by = rim.y + Math.sin(t * 3 + i) * 5;
        if (e.res === 'ok') {
          var u = Math.min(1, (songT - e.resT) / 0.8), q = rimPos(e.sp, (R_RIM - 10) * (1 - u));
          bx = q.x; by = q.y;
        } else if (e.res === 'lost' || e.res === 'early') {
          var v = Math.min(1, (songT - e.resT) / 0.9), q2 = rimPos(e.sp, R_RIM - 10 + v * 120);
          bx = q2.x; by = q2.y;
        }
        if (e.fake) {
          if (e.res !== 'pass') {
            game.draw.circle(bx + 5, by + 6, 30, C.ink, 0.4);
            game.draw.sprite(JUNK, JUNK_PAL, bx + Math.sin(t * 20 + i) * 3, by, 7, { anchor: 'center', alpha: failing ? 1 : 0.95 });
          }
        } else if (e.res !== 'lost' && e.res !== 'early' || songT - e.resT < 0.9) {
          var fade = (e.res === 'lost' || e.res === 'early') ? Math.max(0, 1 - (songT - e.resT) / 0.9) : 1;
          game.draw.circle(bx + 6, by + 8, 34, C.ink, 0.35 * fade);
          game.draw.sprite(frame ? SHIP_B : SHIP_A, SHIP_PAL, bx, by, 7, { anchor: 'center', alpha: fade });
        }
      }
      if (e.res && !failing) continue;
      // 狙いの輪(本物=青緑と金/偽=赤の点滅)
      var toArr = e.arr - songT;
      var col = e.fake ? C.red : C.teal;
      var blink = e.fake && songT >= e.launch ? (Math.floor(t * 10) % 2 === 0) : true;
      if (songT >= e.launch) {
        if (blink) dotRing(rp.x, rp.y, RET_R, 20, col, 6);
        game.draw.line(rp.x - RET_R - 16, rp.y, rp.x - RET_R + 14, rp.y, col, 5);
        game.draw.line(rp.x + RET_R - 14, rp.y, rp.x + RET_R + 16, rp.y, col, 5);
        game.draw.line(rp.x, rp.y - RET_R - 16, rp.x, rp.y - RET_R + 14, col, 5);
        game.draw.line(rp.x, rp.y + RET_R - 14, rp.x, rp.y + RET_R + 16, col, 5);
        if (e.fake) {
          game.draw.line(rp.x - 22, rp.y - 22, rp.x + 22, rp.y + 22, C.red, 8);
          game.draw.line(rp.x + 22, rp.y - 22, rp.x - 22, rp.y + 22, C.red, 8);
        } else if (Math.abs(toArr) <= GOOD_W) {
          dotRing(rp.x, rp.y, RET_R + 12, 24, C.gold, 8);
        }
        if (!e.fake && toArr > -GOOD_W) {
          // 縮む外側の輪: 裏拍でちょうど狙いの輪に重なる
          var rr = RET_R + Math.max(0, toArr) / TRAVEL * 150;
          dotRing(rp.x, rp.y, rr, 24, C.gold, 5, 0.9);
        }
      } else {
        dotRing(rp.x, rp.y, RET_R * 0.6, 10, col, 3, 0.5);
      }
      // 信号の玉(中心から航路を外へ)
      if (songT >= e.launch && songT <= e.arr + GOOD_W + 0.05) {
        var pr = Math.min(1, (songT - e.launch) / TRAVEL);
        var R = e.ring ? R_OUT : R_IN;
        var sp2 = rimPos(e.sp, 46 + (R - 46) * pr);
        if (e.fake) {
          var jx = Math.sin(t * 40 + i) * 6;
          for (var s = 0; s < 6; s++) {
            var sa = s / 6 * Math.PI * 2 + t * 6;
            game.draw.line(sp2.x + jx, sp2.y, sp2.x + jx + Math.cos(sa) * 38, sp2.y + Math.sin(sa) * 38, C.red, 6);
          }
          game.draw.circle(sp2.x + jx, sp2.y, 20, C.redDark);
          game.draw.circle(sp2.x + jx - 5, sp2.y - 5, 9, C.red);
        } else {
          game.draw.circle(sp2.x, sp2.y, 34, C.teal, 0.25);
          game.draw.circle(sp2.x, sp2.y, 20, C.teal);
          game.draw.circle(sp2.x - 6, sp2.y - 6, 8, C.white);
        }
      }
      if (failing) {
        game.draw.circle(rp.x, rp.y, RET_R * 1.5, C.white, 0.85);
        game.draw.circle(rp.x, rp.y, RET_R * 0.9, e.fake ? C.red : C.tealDark);
      }
    }
    // 管制塔(中央の港)
    var tb = beatPulse * 6;
    game.draw.circle(CX + 6, CY + 10, 62, C.ink, 0.5);
    game.draw.circle(CX, CY, 58 + tb, C.teal, 0.25);
    game.draw.sprite(TOWER, TOWER_PAL, CX, CY - tb * 0.5, 10, { anchor: 'center' });
    game.draw.circle(CX, CY - 40 - tb * 0.5, 10 + beatPulse * 10, C.gold, 0.6 * beatPulse + 0.2);
  }

  function drawConsole() {
    var t = game.time.elapsed;
    // 管制卓(親指ゾーン)
    game.draw.gradient(1440, H, [[0, '#2a2f55'], [1, '#12142e']]);
    game.draw.rect(0, 1440, W, 8, C.steelLite);
    game.draw.rect(0, 1448, W, 4, C.ink);
    // 拍の帯: 四角=拍の頭、丸=裏拍。この小節で捉える裏拍は金、偽信号の裏拍は赤
    var cb = running && songT >= 0 ? Math.floor(songT / BAR) : 0;
    var x0 = 150, step = 110, yb = 1530;
    game.draw.rect(x0 - 70, yb - 58, step * 7 + 140, 116, C.ink, 0.7);
    for (var i = 0; i < 8; i++) {
      var x = x0 + i * step;
      if (i % 2 === 0) {
        var on = running && halfN >= 0 && halfN % 8 === i && beatPulse > 0.4;
        game.draw.rect(x - 22, yb - 22, 44, 44, on ? C.white : C.steel);
        game.draw.rect(x - 22, yb - 22, 44, 8, C.steelLite, 0.6);
      } else {
        var k = cb * 4 + (i - 1) / 2, real = false, fake = false;
        for (var j = 0; j < evs.length; j++) if (evs[j].k === k) { if (evs[j].fake) fake = true; else real = true; }
        var lit = running && halfN >= 0 && halfN % 8 === i && offPulse > 0.4;
        game.draw.circle(x, yb, 26, C.ink);
        game.draw.circle(x, yb, 20, real ? C.gold : '#3a4070');
        if (fake) dotRing(x, yb, 30, 10, C.red, 4);
        if (lit) game.draw.circle(x, yb, 30, C.white, 0.6);
      }
    }
    if (running && songT >= 0) {
      var ph = (songT % BAR) / BAR;
      game.draw.rect(x0 - 40 + ph * (step * 8), yb - 54, 8, 108, C.teal);
    }
    // 管制官(左下)と画面
    var bob = stopT > 0 ? 0 : beatPulse * 8 + Math.sin(t * 2) * 3;
    var art = oopsT > 0 ? OP_OOPS : (opAct > 0 ? OP_CALL : (beatPulse > 0.6 ? OP_NOD : OP_IDLE));
    game.draw.rect(60, 1838, 300, 20, C.ink, 0.5);
    game.draw.sprite(art, OP_PAL, 200, 1740 - bob, 12, { anchor: 'center' });
    for (var s = 0; s < 3; s++) {
      var sx = 420 + s * 210;
      game.draw.rect(sx, 1660, 180, 130, C.ink);
      game.draw.rect(sx + 8, 1668, 164, 114, C.tealDeep);
      game.draw.rect(sx + 8, 1668, 164, 10, C.teal, 0.3);
      for (var l = 0; l < 4; l++) game.draw.rect(sx + 20, 1692 + l * 22, 40 + ((l * 53 + s * 31 + Math.floor(t * 3)) % 100), 8, s === 1 ? C.gold : C.teal, 0.7);
    }
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#1a1638'], [1, '#0c0c24']]);
    game.draw.rect(0, 226, W, 4, C.teal);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 82, 52, C.white, 'left');
    txt('BEST ' + prevBest, 40, 146, 32, C.gold, 'left');
    txt(locks + ' / ' + realTotal, W - 40, 82, 50, C.teal, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 50;
      game.draw.circle(mx, 150, 17, C.ink);
      game.draw.circle(mx, 150, 13, m >= MAX_MISS - misses ? C.red : C.tealDark);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 206, 34, C.gold);
  }

  function scanlines() { for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.08); }

  function drawScene() {
    drawSpace();
    drawRadar();
    drawEvents();
    drawConsole();
    if (state === S.PLAYING && !over) txt('輪が重なったら押す　× は見送る', W / 2, H - 47, 42, C.white);
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, judgeW === 'MISS' ? 64 : 56, judgeW === 'MISS' ? C.red : (judgeW === 'PERFECT' ? C.gold : C.teal));
  }

  // ---- ATTRACT: ゴーストが本物を裏拍で捉え、1回だけ偽信号を捉えてMISSを見せる ----
  var DEMO_LEN = 8 * SPB + 0.6;
  var demo = { t: 0, gx: CX, gy: CY + 300, press: 0, next: 0 };
  function demoTargets() {
    var list = [];
    for (var i = 0; i < evs.length; i++) if (!evs[i].fake || evs[i].idx === DEMO_TRAP) list.push(evs[i]);
    return list;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.next = 0; demo.press = 0; }
    var list = demoTargets();
    var tg = list[demo.next];
    if (tg) {
      var p = retPos(tg);
      demo.gx += (p.x - demo.gx) * Math.min(1, dt * 7);
      demo.gy += (p.y + 20 - demo.gy) * Math.min(1, dt * 7);
      if (songT >= tg.arr - 0.01 && !tg.res) { demo.gx = p.x; demo.gy = p.y + 20; tryLock(p.x, p.y); demo.press = 0.16; demo.next++; }
      else if (tg.res) demo.next++;
    } else {
      demo.gx += (CX - demo.gx) * Math.min(1, dt * 3);
      demo.gy += (CY + 300 - demo.gy) * Math.min(1, dt * 3);
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var r = tryLock(x, y);
    if (r === 'free') game.fx.burst(x, y, { color: C.steelLite, count: 4, speed: 90 });
    else if (r === 'none') game.audio.play('se_tap', 0.15);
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
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      var ly = 96 + Math.sin(t * 3) * 5;
      txt(TITLE, W / 2 + 4, ly + 4, 104, C.violet);
      txt(TITLE, W / 2, ly, 104, C.teal);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 186, 38, C.gold);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 46, C.gold);
      else txt('TAP TO START', W / 2, H * 0.975, 42, C.white);
      scanlines();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, H * 0.2 - 10, W - 140, H * 0.47 + 20, C.ink, 0.85);
      game.draw.rect(70, H * 0.2 - 10, W - 140, 8, won ? C.teal : C.red);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 104, won ? C.teal : C.red);
      txt('SCORE ' + score, W / 2, H * 0.33, 62, C.white);
      txt(locks + ' / ' + realTotal, W / 2, H * 0.385, 56, C.gold);
      for (var i = 0; i < Math.min(locks, 24); i++) game.draw.sprite(SHIP_A, SHIP_PAL, 170 + (i % 12) * 67, H * 0.41 + Math.floor(i / 12) * 44, 4, { anchor: 'center' });
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.475, 36, C.white);
      txt(maxCombo + ' COMBO', W / 2, H * 0.515, 42, C.teal);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.57, 62, Math.floor(t * 6) % 2 ? C.gold : C.white);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.57, 46, C.gold);
      if (!won) txt('あと' + Math.max(1, Math.ceil((endT - Math.max(0, songT)) / SPB)) + '拍', W / 2, H * 0.63, 54, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.white);
      scanlines();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, ships: locks, total: realTotal, perfect: perfects, good: goods, misses: misses, fakesPassed: passed, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.05; halfN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, CY + 30, 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, CY + 30, 104, won ? C.gold : C.red);
    scanlines();
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
