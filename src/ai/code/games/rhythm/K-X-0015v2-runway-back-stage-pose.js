// K-X-0015v2-runway-back-stage-pose.js
// 舞台奥の止めポーズ — 曲の拍が流れる間はランウェイの奥でじっと立ち、曲が途切れた無音の拍の頭でカメラの上がった側へ決めポーズを取り、曲が戻る拍の頭でぴたりとほどく
// 操作: 画面の左半分/右半分を押すと、モデルがそちら向きの決めポーズを取る(押した瞬間で判定)。押している間ポーズを保ち、離すとほどく(離した瞬間で判定)。曲が途切れる0.75秒前に、奥の電飾が無音の拍の数だけ赤く点滅し、手前の左右どちらかの写真家たちがカメラを構える。無音の最初の拍の頭で、カメラの側を押してポーズ、曲が戻る拍の頭で離す。押し・離しそれぞれ拍のずれでPERFECT/GOOD。曲が流れている間に触る(身じろぎ)・逆の側・早くほどく・ほどき遅れ・ポーズの見送りはMISS
// 終わり: 120BPM・7小節(14秒、ポーズ5回=判定10回)をMISS4回未満で終えればCLEAR(判定点+連続+両方決めたポーズのボーナス)。MISS4回でGAME OVER
// @mechanic: freeze
// @theme: runway_back_stage_pose
// 世界観: ファッションショーの舞台の奥で、ランウェイを歩く仲間たちを背にしたモデルが、曲の拍が流れる間はあえて動かず、曲が途切れた無音の瞬間だけ写真家たちの方へ決めポーズを変え、曲が戻る拍でほどく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・両方決めたポーズの数・PERFECT/GOOD/MISS数・身じろぎの回数・最大連続
// スタイル: 2000s BILLBOARD 3D
// @art-direction: fabric
var STYLE = { bg: ['#1c1634', '#4a2c5c'], main: ['#d8d2e4', '#e2487c', '#46bede'], accent: ['#ffd65a', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s BILLBOARD 3D: 人物は板のスプライトを奥行きで拡大縮小、真下に接地影、奥ほど霞ませる
  var BG1 = STYLE.bg[0], BG2 = STYLE.bg[1], SILVER = STYLE.main[0], PINK = STYLE.main[1], CYAN = STYLE.main[2];
  var GOLD = STYLE.accent[0], WHITE = STYLE.accent[1];
  var INK = '#120e20', HAZE = '#6a5a86', RED = '#ff4a4a';

  var TITLE = 'BACKSTAGE POSE';
  var BPM = 120;
  var SPB = 60 / BPM;          // 0.5秒
  var BAR = 4 * SPB;           // 2秒
  // M=曲が流れる拍 / S=曲が途切れた無音の拍
  var PATTERN = ['MMMM', 'MMMS', 'MMSM', 'MMSS', 'MMMS', 'SSMM', 'MSSM'];
  var DEMO_PATTERN = ['MMSM', 'MMMS', 'SMMM'];
  var DEMO_FIDGET_BEAT = 5;    // デモは2小節目の2拍目(曲が流れている拍)に触ってしまいMISS
  var PERF_W = 0.05, GOOD_W = 0.1, NEAR_W = 0.2;
  var MAX_MISS = 4, HIT_STOP = 0.35, LEAD = 0.06, TELE = 0.75;
  var TIME_LIMIT = 14.6;       // 7小節 = 14秒。放置でも READY 0.8 + 14.6 + 余韻 1.6 = 17秒以内に終わる

  var VPY = Math.round(H * 0.29);       // 消失点の高さ
  var FRONT_Y = 1440;
  var BACK_D = 1;
  var MODEL_X = 540;
  var PAD_Y = Math.round(H * 0.85);

  // 伴奏(オリジナル): 4つ打ちの上に8分のシンセ。無音の拍は休符
  var STAB = [['A4', 'C5'], ['E5', 'C5'], ['G4', 'B4'], ['D5', 'B4'], ['F4', 'A4'], ['C5', 'A4'], ['E4', 'G#4'], ['B4', 'E5']];
  var ROOTS = ['A2', 'A2', 'G2', 'G2', 'F2', 'F2', 'E2', 'E2'];

  // ---- スプライト(板) ----
  var PAL = { H: '#2a1a24', S: '#e8bc9c', K: INK, D: PINK, B: GOLD, L: '#e8bc9c', C: '#3a3450', G: '#6a6a7a', W: WHITE, R: RED, T: CYAN, Y: SILVER };
  var MODEL = [
    '....HHHH....', '...HHHHHH...', '...HSSSSH...', '...HSKSKH...', '...HSSSSH...', '....HSSH....', '.....SS.....',
    '...DDDDDD...', '..DDDDDDDD..', '..SDDDDDDS..', '..S.DDDD.S..', '..S.BBBB.S..', '....DDDD....', '...DDDDDD...',
    '...DDDDDD...', '..DDDDDDDD..', '..DDDDDDDD..', '....L..L....', '....L..L....', '....L..L....', '....K..K....', '...KK..KK...'
  ];
  var MODEL_POSE = [
    '..S.HHHH....', '..SHHHHHH...', '...HSSSSH...', '...HSKSKH...', '...HSSSSH...', '....HSSH....', '.....SS.....',
    '...DDDDDD...', '..DDDDDDDDS.', '..DDDDDDDS..', '...DDDDDS...', '....BBBBS...', '....DDDD....', '...DDDDDD...',
    '..DDDDDDD...', '.DDDDDDDD...', '.DDDDDDDD...', '..L....L....', '.L.....L....', 'L......L....', 'K......K....', 'KK....KK....'
  ];
  var MODEL_WOBBLE = [
    '....HHHH....', '...HHHHHH...', '...HSSSSH...', '...HSKKKH...', '...HSSSSH...', '....HSSH....', '.....SS.....',
    'S..DDDDDD..S', '.SDDDDDDDDS.', '..DDDDDDDD..', '....DDDD....', '....BBBB....', '....DDDD....', '...DDDDDD...',
    '...DDDDDD...', '..DDDDDDDD..', '..DDDDDDDD..', '...L....L...', '...L....L...', '..L......L..', '..K......K..', '.KK......KK.'
  ];
  var WALK_A = [
    '...HHH...', '..HSSSH..', '..HSSSH..', '...SSS...', '..TTTTT..', '.STTTTTS.', '.S.TTT.S.', '...TTT...',
    '..TTTTT..', '..TTTTT..', '...L.L...', '..L...L.', '..K...K.'
  ];
  var WALK_B = [
    '...HHH...', '..HSSSH..', '..HSSSH..', '...SSS...', '..TTTTT..', '.STTTTTS.', '.S.TTT.S.', '...TTT...',
    '..TTTTT..', '..TTTTT..', '...L.L...', '...L.L...', '...K.K...'
  ];
  var HEAD = ['..HHHH..', '.HHHHHH.', 'HHHHHHHH', 'HHHHHHHH', '.HHHHHH.', 'CCCCCCCC', 'CCCCCCCC'];
  var CAMERA = ['..GG....', 'GGGGGGGG', 'GWWGGRGG', 'GWWGGGGG', 'GGGGGGGG'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, beats, poses, running, songT, schedBar, bars, readyT, headN, halfN, beatPulse;
  var hold, wobbleT, stopT, judgeW, judgeT, flashes, flashSide, fidgetT, teleDone;
  var score, perfects, goods, misses, cleanPoses, fidgets, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var pat = demoMode ? DEMO_PATTERN : PATTERN;
    bars = pat.length;
    beats = [];
    for (var b = 0; b < pat.length; b++) for (var k = 0; k < 4; k++) beats.push(pat[b].charAt(k));
    poses = [];
    var demoSides = [1, 0];
    for (var i = 0; i < beats.length; i++) {
      if (beats[i] === 'S' && (i === 0 || beats[i - 1] === 'M')) {
        var e = i;
        while (e < beats.length && beats[e] === 'S') e++;
        var side = demoMode ? demoSides[poses.length % 2] : (game.random(0, 1) < 0.5 ? 0 : 1);
        poses.push({ s: i, e: e, pressT: i * SPB, relT: e * SPB, side: side, pressRes: '', relRes: '', active: false, tele: false });
      }
    }
    running = demoMode; songT = 0; schedBar = 0; readyT = demoMode ? 0 : 0.8; headN = -1; halfN = -1; beatPulse = 0;
    hold = null; wobbleT = 0; stopT = 0; judgeW = ''; judgeT = 0; flashes = []; flashSide = -1; fidgetT = 0; teleDone = false;
    score = 0; perfects = 0; goods = 0; misses = 0; cleanPoses = 0; fidgets = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function beatAt(i) { return i >= 0 && i < beats.length ? beats[i] : 'M'; }
  function silentNow() { return running && headN >= 0 && headN < beats.length && beats[headN] === 'S'; }

  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var mel = [], bass = [];
    for (var k = 0; k < 4; k++) {
      var i = b * 4 + k;
      if (beats[i] === 'M') {
        var st = STAB[(b * 2 + (k >> 1)) % STAB.length];
        mel.push([st[0], 0.5]); mel.push([st[1], 0.5]);
        bass.push([ROOTS[(b * 2 + (k >> 1)) % ROOTS.length], 1]);
      } else { mel.push(['R', 1]); bass.push(['R', 1]); }
    }
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.04, bass: bass, bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本だけ)。無音の拍も数え続け、ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) {
      headN++;
      if (beatAt(headN) === 'M' && headN < beats.length) { beatPulse = 1; if (!over) sfx(95, 0.09, { wave: 'square', volume: 0.08, slide: -45 }); }
    }
    while (songT >= (halfN + 1) * SPB / 2) {
      halfN++;
      if (halfN % 2 === 1 && beatAt((halfN - 1) / 2) === 'M' && !over && halfN < beats.length * 2) sfx(5200, 0.02, { wave: 'square', volume: 0.012 });
    }
    // 予告: 無音の0.75秒前に電飾が赤く点滅、カメラが上がる、せり上がる音
    for (var p = 0; p < poses.length; p++) {
      var ps = poses[p];
      if (!ps.tele && songT >= ps.pressT - TELE) {
        ps.tele = true;
        if (!over) { sfx(330, TELE * 0.9, { wave: 'sawtooth', volume: 0.035, slide: 500 }); sfx(1760, 0.04, { wave: 'square', volume: 0.03 }); }
      }
    }
  }

  function say(w) { judgeW = w; judgeT = 0.45; }

  function gain(perfect) {
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 100 + combo * 10 : 50 + combo * 5;
    say(perfect ? 'PERFECT' : 'GOOD');
    if (!demoMode && !comboMile && combo >= 6) {
      comboMile = true;
      game.fx.popup(combo + ' COMBO', W / 2, Math.round(H * 0.2), { color: GOLD, size: 64 });
    }
  }

  function addMiss(kind) {
    misses++; combo = 0;
    if (kind === 'fidget') { fidgets++; fidgetT = 0.6; }
    stopT = HIT_STOP; wobbleT = 0.8;
    say('MISS');
    sfx(140, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -60 });
  }

  function camFlash(side, n) {
    flashSide = side;
    for (var i = 0; i < n; i++) flashes.push({ x: side === 0 ? game.random(60, 360) : game.random(720, 1020), y: game.random(1250, 1400), life: 0.25 + i * 0.05 });
    sfx(2100, 0.031, { wave: 'square', volume: 0.055, slide: -950 });
    sfx(380, 0.055, { wave: 'triangle', volume: 0.033 });
  }

  // ---- 押す=決めポーズ / 離す=ほどく(どちらも押し離しの瞬間で判定) ----
  function press(side, t, id) {
    if (!running || over) return 'none';
    if (hold) return 'none';
    var p = null, bd = 99;
    for (var i = 0; i < poses.length; i++) {
      if (poses[i].pressRes) continue;
      var d = Math.abs(t - poses[i].pressT);
      if (d < bd) { bd = d; p = poses[i]; }
    }
    hold = { id: id, side: side, pose: null };
    if (p && bd <= GOOD_W && side === p.side) {
      p.pressRes = bd <= PERF_W ? 'p' : 'g'; p.active = true; hold.pose = p;
      gain(bd <= PERF_W);
      camFlash(side, 5);
      if (!demoMode) game.feedback.good(MODEL_X, Math.round(H * 0.42), { text: null, color: GOLD, count: 10, volume: 0.25 });
      else game.fx.burst(MODEL_X, Math.round(H * 0.42), { color: GOLD, count: 8, speed: 220 });
      return 'ok';
    }
    if (p && bd <= NEAR_W) { p.pressRes = 'm'; p.relRes = 'void'; addMiss('pose'); return 'miss'; }
    addMiss('fidget');              // 曲が流れている間に動いた
    return 'miss';
  }

  function release(t, id) {
    if (!hold || (id !== undefined && hold.id !== undefined && id !== hold.id)) return 'none';
    var p = hold.pose;
    hold = null;
    if (!p || !p.active || over) return 'none';
    p.active = false;
    var off = t - p.relT;
    if (Math.abs(off) <= GOOD_W) {
      p.relRes = Math.abs(off) <= PERF_W ? 'p' : 'g';
      gain(Math.abs(off) <= PERF_W);
      if (p.pressRes !== 'm') {
        cleanPoses++; score += 60;
        if (!demoMode) game.audio.play('se_good', 0.3);
        if (!demoMode && !milestone && cleanPoses >= 3) {
          milestone = true;
          game.audio.play('se_milestone', 0.4);
          game.fx.popup(cleanPoses + ' / ' + poses.length, W / 2, Math.round(H * 0.26), { color: GOLD, size: 76 });
        }
      }
      return 'ok';
    }
    p.relRes = 'm';
    addMiss('early');               // 曲が戻る前にほどいた
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(140, 940), game.random(400, 1300), { color: i % 2 ? GOLD : PINK, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (wobbleT > 0) wobbleT -= dt;
    if (fidgetT > 0) fidgetT -= dt;
    for (var f = flashes.length - 1; f >= 0; f--) { flashes[f].life -= dt; if (flashes[f].life <= 0) flashes.splice(f, 1); }
    if (!running) return;
    // ポーズ中は無音の拍ごとにシャッター
    if (hold && hold.pose && hold.pose.active && silentNow() && Math.floor(songT / SPB * 2) !== hold.lastShot) {
      hold.lastShot = Math.floor(songT / SPB * 2);
      camFlash(hold.side, 2);
    }
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(MODEL_X, Math.round(H * 0.42), { text: null, shake: 10 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < poses.length; i++) {
      var p = poses[i];
      if (!p.pressRes && songT > p.pressT + NEAR_W) { p.pressRes = 'm'; p.relRes = 'void'; addMiss('skip'); }
      if (p.active && songT > p.relT + NEAR_W) { p.active = false; p.relRes = 'm'; if (hold) hold.pose = null; addMiss('late'); }
    }
    if (!demoMode && songT >= bars * BAR) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 奥行き: d=0 手前 → d=1 舞台の奥 ----
  function proj(d) {
    var s = 1 / (1 + 1.6 * d);
    return { y: VPY + (FRONT_Y - VPY) * s, s: s };
  }

  function shadow(x, y, w, a) {
    game.draw.rect(x - w / 2, y - w * 0.06, w, w * 0.12, INK, a);
    game.draw.rect(x - w * 0.35, y - w * 0.1, w * 0.7, w * 0.2, INK, a * 0.6);
  }

  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.06));
    game.draw.text(str, x - o, y, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function nextPose() {
    for (var i = 0; i < poses.length; i++) if (songT < poses[i].relT + NEAR_W) return poses[i];
    return null;
  }

  function drawVenue() {
    var t = game.time.elapsed;
    var quiet = silentNow();
    game.draw.gradient(0, H, [[0, BG1], [0.3, BG2], [0.75, '#2a1e3e'], [1, BG1]]);
    // 客席の奥の光の柱(奥ほど霞む)
    for (var c = 0; c < 6; c++) {
      var bx = 120 + c * 168;
      game.draw.rect(bx - 18, 240, 36, VPY + 300 - 240, quiet ? HAZE : (c % 2 ? PINK : CYAN), quiet ? 0.05 : 0.08 + beatPulse * 0.08);
    }
    for (var fold = 0; fold < 10; fold++) {
      var fx = 12 + fold * 24;
      var tint = fold % 2 ? '#533351' : '#3d2545';
      game.draw.rect(fx, 330, 23, 680, tint);
      game.draw.rect(W - fx - 23, 330, 23, 680, tint);
    }
    // 背景パネルと電飾(予告: 無音の拍の数だけ赤く点滅)
    var back = proj(BACK_D);
    game.draw.rect(250, 330, 580, back.y - 330, INK);
    game.draw.rect(262, 342, 556, back.y - 354, quiet ? '#2a2040' : '#3c2a5a');
    for (var r = 0; r < 5; r++) game.draw.rect(262, 420 + r * 70, 556, 6, quiet ? '#3a3050' : PINK, quiet ? 0.3 : 0.25 + beatPulse * 0.3);
    var np = nextPose();
    var teleOn = np && songT >= np.pressT - TELE && songT < np.pressT;
    var nS = np ? np.e - np.s : 0;
    for (var b = 0; b < 6; b++) {
      var lx = 300 + b * 96;
      var red = teleOn && b < nS;
      var on = red ? Math.floor(t * 12) % 2 === 0 : !quiet;
      game.draw.circle(lx, 370, 22, INK);
      game.draw.circle(lx, 370, 16, red ? (on ? RED : '#5a2020') : (on ? GOLD : '#4a4030'));
      if (on) game.draw.circle(lx, 370, 30, red ? RED : GOLD, 0.25);
    }
    // スピーカー(拍で膨らむ)
    for (var sp = 0; sp < 2; sp++) {
      var sx = sp ? 930 : 150;
      game.draw.rect(sx - 70, 430, 140, 340, INK);
      for (var cn = 0; cn < 2; cn++) {
        var cy = 520 + cn * 150, pr = quiet ? 0 : beatPulse * 10;
        game.draw.circle(sx, cy, 52 + pr, '#3a3450');
        game.draw.circle(sx, cy, 22 + pr * 0.5, '#5a5470');
      }
    }
    // ランウェイ(横1pxストリップを奥ほど狭く。奥ほど霞む)
    for (var y = Math.round(back.y); y < FRONT_Y; y += 4) {
      var s = (y - VPY) / (FRONT_Y - VPY);
      var hw = 330 * s;
      game.draw.rect(MODEL_X - hw, y, hw * 2, 4, SILVER);
      game.draw.rect(MODEL_X - hw, y, hw * 2, 4, HAZE, Math.max(0, (0.6 - s)) * 0.8);
    }
    // 縁の足元灯: 曲の拍で奥から手前へ流れる。無音の拍は消える
    var ph = headN >= 0 ? (songT - headN * SPB) / SPB : 1;
    for (var k = 0; k < 9; k++) {
      var d = k / 8, pj = proj(d), hw2 = 330 * pj.s;
      var lit = !quiet && running && Math.abs((1 - d) - ph) < 0.2;
      for (var side = -1; side <= 1; side += 2) {
        var lx2 = MODEL_X + side * (hw2 + 6);
        game.draw.circle(lx2, pj.y, 9 * pj.s + 3, lit ? CYAN : '#4a4460');
        if (lit) game.draw.circle(lx2, pj.y, 22 * pj.s + 6, CYAN, 0.3);
      }
    }
    if (!running) for (var g = 0; g < 9; g++) {
      var pg = proj(g / 8);
      game.draw.circle(MODEL_X + (330 * pg.s + 6), pg.y, 9 * pg.s + 3, Math.floor(t * 3 + g) % 3 === 0 ? CYAN : '#4a4460');
      game.draw.circle(MODEL_X - (330 * pg.s + 6), pg.y, 9 * pg.s + 3, Math.floor(t * 3 + g) % 3 === 0 ? CYAN : '#4a4460');
    }
  }

  function drawWalkers() {
    var t = game.time.elapsed;
    var quiet = silentNow();
    // 仲間のモデル2人: 曲の拍ごとに一歩ずつ手前へ。無音の拍は一緒に止まる
    var steps = Math.floor(t * 2);
    if (running) { steps = 0; for (var q = 0; q <= headN && q < beats.length; q++) if (beats[q] === 'M') steps++; }
    for (var w = 0; w < 2; w++) {
      var cyc = (steps + w * 6) % 12;
      var d = 0.92 - cyc * 0.05;
      var pj = proj(d);
      var x = MODEL_X + (w ? 1 : -1) * 200 * pj.s;
      var px = 18 * pj.s;
      var frame = quiet ? WALK_A : (cyc % 2 ? WALK_A : WALK_B);
      shadow(x, pj.y, 90 * pj.s, 0.35);
      var art = frame;
      game.draw.sprite(art, PAL, x, pj.y - art.length * px / 2, px, { anchor: 'center' });
      game.draw.rect(x - 5 * px, pj.y - art.length * px, 10 * px, art.length * px, HAZE, Math.max(0, d - 0.4) * 0.35);
    }
  }

  function drawModel() {
    var t = game.time.elapsed;
    var back = proj(BACK_D);
    var px = 26 * back.s;
    var posing = hold && hold.pose && hold.pose.active;
    var art = wobbleT > 0 ? MODEL_WOBBLE : (posing ? MODEL_POSE : MODEL);
    var flip = posing ? hold.side === 1 : false;
    // 立ち位置の台
    game.draw.rect(MODEL_X - 120, back.y - 8, 240, 26, INK);
    game.draw.rect(MODEL_X - 110, back.y - 4, 220, 10, GOLD, silentNow() ? 0.6 : 0.3);
    shadow(MODEL_X, back.y, 150, 0.5);
    var y = back.y - art.length * px / 2 - 4;
    if (!running) y += Math.sin(t * 2) * 3;
    if (stopT > 0) {
      // ヒットストップ: 身じろぎ・崩れたモデルを白く光らせて大きく見せる
      var wpx = px * 1.25;
      game.draw.circle(MODEL_X, y, 150, WHITE, 0.35);
      game.draw.sprite(art, { H: WHITE, S: WHITE, K: WHITE, D: WHITE, B: WHITE, L: WHITE }, MODEL_X, back.y - art.length * wpx / 2, wpx, { anchor: 'center', flipX: flip });
      return;
    }
    if (posing) game.draw.circle(MODEL_X, y, 140, GOLD, 0.12 + (silentNow() ? 0.1 : 0));
    game.draw.sprite(art, PAL, MODEL_X, y, px, { anchor: 'center', flipX: flip });
  }

  function drawCrowd() {
    var t = game.time.elapsed;
    var np = nextPose();
    var raise = np && songT >= np.pressT - TELE && songT < np.relT + NEAR_W;
    for (var side = 0; side < 2; side++) {
      var up = raise && np.side === side;
      for (var i = 0; i < 4; i++) {
        var x = side === 0 ? 80 + i * 90 : W - 80 - i * 90;
        var y = 1330 + (i % 2) * 40;
        var bob = Math.sin(t * 2 + i + side) * 3;
        shadow(x, y + 66, 90, 0.4);
        game.draw.sprite(HEAD, PAL, x, y + bob, 11, { anchor: 'center' });
        if (up) {
          game.draw.sprite(CAMERA, PAL, x, y - 64 + bob, 8, { anchor: 'center', flipX: side === 1 });
          if (Math.floor(t * 10) % 2 === 0) game.draw.circle(x + (side ? -12 : 12), y - 72 + bob, 8, RED);
        }
        if (fidgetT > 0) game.draw.circle(x, y - 70, 10, RED, fidgetT);
      }
    }
    for (var f = 0; f < flashes.length; f++) {
      var fl = flashes[f];
      game.draw.circle(fl.x, fl.y - 80, 60 * fl.life * 4, WHITE, Math.min(0.8, fl.life * 3));
    }
  }

  function drawPads(pressSide) {
    var t = game.time.elapsed;
    game.draw.rect(0, 1440, W, H - 1440, '#160f26');
    game.draw.rect(0, 1440, W, 10, PINK);
    var np = nextPose();
    for (var s = 0; s < 2; s++) {
      var x = s ? 810 : 270;
      var on = pressSide === s;
      var cue = np && songT >= np.pressT - TELE && songT < np.pressT + GOOD_W && np.side === s;
      var r = 150 + (on ? -10 : Math.sin(t * 3 + s) * 4);
      game.draw.circle(x, PAD_Y, r + 10, cue && Math.floor(t * 10) % 2 === 0 ? GOLD : INK);
      game.draw.circle(x, PAD_Y, r, on ? '#4a2c5c' : '#2a1e3e');
      game.draw.sprite(MODEL_POSE, PAL, x, PAD_Y, 9, { anchor: 'center', flipX: s === 1 });
      txt(s ? '右' : '左', x, PAD_Y + 113, 37, cue ? GOLD : WHITE);
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, INK);
    game.draw.rect(0, 222, W, 8, PINK);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 74, 46, WHITE, 'left');
    txt('BEST ' + prevBest, 40, 128, 30, GOLD, 'left');
    txt(cleanPoses + ' / ' + poses.length, W - 40, 74, 46, GOLD, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 54;
      game.draw.circle(mx, 132, 18, m < MAX_MISS - misses ? CYAN : RED);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 196, 34, GOLD);
  }

  function drawScene(pressSide) {
    drawVenue();
    drawWalkers();
    drawModel();
    drawCrowd();
    drawPads(pressSide);
    if (state === S.PLAYING && !over) {
      var p = nextPose();
      var prompt = hold && hold.pose ? (Math.abs(songT - hold.pose.relT) <= GOOD_W ? '今！ 指を離す' : '曲が戻るまでポーズを保つ') :
        p && !p.pressRes && Math.abs(songT - p.pressT) <= GOOD_W ? '今！ カメラ側を押す' : '曲が止まるまで待つ';
      txt(prompt, W / 2, H - 47, 43, WHITE);
    }
    if (judgeT > 0) txt(judgeW, MODEL_X, Math.round(H * 0.3), judgeW === 'MISS' ? 84 : 66, judgeW === 'MISS' ? RED : GOLD);
  }

  // ---- ATTRACT: ゴーストが無音の拍の頭でカメラ側を押してポーズ、曲が戻る拍で離す。2小節目は曲の拍に触ってMISS ----
  var DEMO_LEN = 3 * BAR + 0.6;
  var demo = { t: 0, i: 0, side: 0, pressing: false, fid: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.pressing = false; demo.fid = false; }
    var p = poses[demo.i];
    if (!demo.fid && songT >= DEMO_FIDGET_BEAT * SPB) {
      demo.fid = true; demo.side = 0;
      press(0, songT, 'g'); release(songT + 0.1, 'g'); demo.pressing = true; demo.fidT = 0.2;
    }
    if (p) {
      if (!demo.pressing && !p.pressRes && songT >= p.pressT) { demo.side = p.side; press(p.side, songT, 'g'); demo.pressing = true; demo.fidT = 0; }
      if (demo.pressing && p.active && songT >= p.relT) { release(songT, 'g'); demo.pressing = false; demo.i++; }
      if (p.pressRes && !p.active && demo.pressing && !(demo.fidT > 0)) { demo.pressing = false; demo.i++; }
    }
    if (demo.fidT > 0) { demo.fidT -= dt; if (demo.fidT <= 0) demo.pressing = false; }
    tickWorld(dt);
  }

  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < 230) { game.audio.tone(180, 0.03, { wave: 'square', volume: 0.03 }); return; }
    var r = press(x < W / 2 ? 0 : 1, songT, id);
    if (r === 'none') game.audio.tone(240, 0.03, { wave: 'triangle', volume: 0.03 });
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || !hold) return;
    var r = release(songT, id);
    if (r === 'ok') game.fx.burst(MODEL_X, Math.round(H * 0.42), { color: CYAN, count: 6, speed: 200 });
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(demo.pressing ? demo.side : -1);
      drawHud(false);
      var hx = demo.side ? 810 : 270;
      game.draw.hand(hx + 30, PAD_Y + (demo.pressing ? 0 : -40 + Math.sin(t * 4) * 6), { press: demo.pressing, scale: 16 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 84, GOLD);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, WHITE);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 46, 46, GOLD);
      else txt('TAP TO START', W / 2, H - 46, 42, WHITE);
      return;
    }

    if (state === S.RESULT) {
      drawScene(-1);
      drawHud(false);
      game.draw.rect(70, 280, W - 140, 960, INK, 0.94);
      game.draw.rect(84, 294, W - 168, 932, '#2a1e3e');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 420, 100, won ? GOLD : RED);
      txt('SCORE ' + score, W / 2, 540, 62, WHITE);
      txt(cleanPoses + ' / ' + poses.length, W / 2, 640, 56, GOLD);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, WHITE);
      game.draw.sprite(MODEL_WOBBLE, PAL, W / 2 - 110, 850, 5, { anchor: 'center' });
      txt('× ' + fidgets, W / 2 - 50, 866, 48, WHITE, 'left');
      txt(maxCombo + ' COMBO', W / 2, 970, 42, GOLD);
      if (won && score > prevBest) { if (Math.floor(t * 6) % 2) txt('NEW RECORD', W / 2, 1070, 64, GOLD); }
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1070, 46, GOLD);
      if (!won) txt('あと' + Math.max(1, poses.length - cleanPoses) + '回', W / 2, 1170, 52, WHITE);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 46, 40, WHITE);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, cleanPoses: cleanPoses, poses: poses.length, perfect: perfects, good: goods, misses: misses, fidgets: fidgets, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; headN = -1; halfN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene(hold ? hold.side : -1);
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.25), 120, GOLD);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.25), 104, won ? GOLD : RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
