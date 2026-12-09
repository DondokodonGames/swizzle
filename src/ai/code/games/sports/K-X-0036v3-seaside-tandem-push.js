// K-X-0036v3-seaside-tandem-push.js
// 海沿いタンデムの食い踏み — 前の相方が肩越しに送る踏み込みの合図が、後ろのペダルの輪にぴったり重なる食い込んだ拍(裏)の一点だけを狙って踏み、二人のペダルを合わせる
// 操作: 画面の左半分=左ペダル、右半分=右ペダルを踏む(押した瞬間で判定)。前の相方が振り返って片手を上げると、その側の肩から光の合図が車体の外側を伝って後ろのペダルの輪へ降りてくる(1.5拍、終盤は1拍)。合図が輪に重なるのは拍の頭より半拍食い込んだ裏(2拍目の裏・4拍目の裏)。その一点で同じ側のペダルを踏むとPERFECT/GOOD。早踏み・遅れ・逆の足・合図のないところでの空踏み(表拍につられた踏み込み)はMISSで、ペダルが空回りして車体がふらつく
// 終わり: 120BPM・前奏1小節+6小節(14秒・合図9回)を走り切って岬の灯台に着けばCLEAR(判定点+連続+残りのベル)。MISS3回でGAME OVER
// @mechanic: timing_one_shot
// @theme: seaside_tandem_bicycle_sync
// 世界観: 夕暮れの海沿いの道を走る二人乗り自転車で、後ろの乗り手が前の乗り手の肩越しの合図に合わせ、食い込んだ拍の一点でペダルを踏み込んで二人の脚をそろえ、岬の灯台まで漕ぎ切る
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・合わせた踏み込みの数・PERFECT/GOOD/MISS数・最大連続
// スタイル: MODE7 PSEUDO
// @art-direction: water
var STYLE = { bg: ['#ffa860', '#5a3a78'], main: ['#3c3e5c', '#2a6aa8', '#7aa848'], accent: ['#ffe84a', '#ff4a62'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODE7 PSEUDO: 少色。地平線より上は夕焼けのグラデ、下は横ストリップの床(奥ほど横を圧縮)。速さはストリップの流れで見せる
  var C = {
    sky0: STYLE.bg[1], sky1: STYLE.bg[0], road0: STYLE.main[0], road1: '#4a4c6c', sea0: STYLE.main[1], sea1: '#3a82c0',
    grass0: STYLE.main[2], grass1: '#5e8a3a', spark: STYLE.accent[0], red: STYLE.accent[1],
    line: '#f4ecd8', rail0: '#f4ecd8', rail1: '#d84a4a', sun: '#fff0a8', ink: '#1a1028', white: '#ffffff',
    hud: '#2a1a40', dim: '#5a4a72', good: '#7af0a0', cliff: '#3a2a50', haze: '#ffc890'
  };

  var GAME_TITLE = 'TANDEM COAST';
  var BPM = 120;
  var SPB = 60 / BPM;               // 0.5秒
  var READY_T = 0.8;
  var TIME_LIMIT = 14;              // 前奏1小節 + 6小節 = 28拍
  var LEAD = 0.06;
  var PERFECT_W = 0.06, GOOD_W = 0.13, EARLY_W = 0.3;
  var LIVES = 3;
  var END_B = 28;
  // 合図: b = 輪に重なる拍(x.5 = 裏)。lead = 相方が手を上げてから重なるまでの拍数
  var CUES = [
    { b: 7.5, s: 1, lead: 1.5 }, { b: 11.5, s: 1, lead: 1.5 }, { b: 13.5, s: -1, lead: 1.5 },
    { b: 17.5, s: 1, lead: 1.5 }, { b: 19.5, s: -1, lead: 1.5 }, { b: 21.5, s: -1, lead: 1.5 },
    { b: 23.5, s: 1, lead: 1 }, { b: 25.5, s: -1, lead: 1 }, { b: 27.5, s: 1, lead: 1 }
  ];
  var DEMO_CUES = [{ b: 7.5, s: 1, lead: 1.5 }, { b: 9.5, s: -1, lead: 1.5 }, { b: 11.5, s: 1, lead: 1.5 }];
  var DEMO_END_B = 13;
  var DEMO_EARLY_B = 9.5;           // デモはこの合図だけ表拍につられて早踏みする

  // 画面配置
  var CX = W * 0.5;
  var HOR = Math.round(H * 0.36);  // 地平線
  var KF = 600;                     // 床の投影係数
  var RW = 250;                     // 道の半幅(奥行き1のとき)
  var RING_Y = Math.round(H * 0.755);
  var RING_DX = 132;
  var PAD_Y = Math.round(H * 0.87);
  var FRONT_Y = 1000, REAR_Y = 1306;
  var RPX = 14, FPX = 9;

  // ── スプライト(背中から見た二人) ─────────────────────
  var REAR_TOP = [
    '....rrrr....',
    '...rrrrrr...',
    '..rrrrrrrr..',
    '..hhhhhhhh..',
    '...hhhhhh...',
    '....ssss....',
    '.bbbwwwwbbb.',
    'sbbbwwwwbbbs',
    's.bbwwwwbb.s',
    '..bbwwwwbb..',
    '..kkkkkkkk..'
  ];
  var LEG_L = ['..kkk..kkk..', '..sss..sss..', '..sss..eee..', '..sss.......', '..eee.......'];
  var LEG_R = ['..kkk..kkk..', '..sss..sss..', '..eee..sss..', '.......sss..', '.......eee..'];
  var FRONT_BACK = [
    '....yyyy....',
    '...yyyyyy...',
    '...hhhhhh...',
    '...hhhhhh...',
    '....hhh.....',
    '....ss......',
    '.gggggggggg.',
    'sggggggggggs',
    's.gggggggg.s',
    '..gggggggg..',
    '..kkkkkkkk..'
  ];
  var FRONT_LOOK = [
    '....yyyy...s',
    '...yyyyyy..s',
    '...hhhsse..s',
    '...hhhssss.s',
    '....hhsmm.gs',
    '....ss....gg',
    '.ggggggggggg',
    'sggggggggggg',
    's.gggggggg..',
    '..gggggggg..',
    '..kkkkkkkk..'
  ];
  var FRONT_OOPS = [
    '....yyyy....',
    '...yyyyyy...',
    '...hssssh...',
    '...hesseh...',
    '....smms....',
    '....ss......',
    'sgggggggggs.',
    'sggggggggggs',
    '..gggggggg.s',
    '..gggggggg..',
    '..kkkkkkkk..'
  ];
  var CHEER = [
    's..yyyy...s.',
    's.yyyyyy..s.',
    'g.hhhhhh..g.',
    'g.hhhhhh..g.',
    'gg.hhh...gg.',
    '.g..ss...g..',
    '.gggggggggg.',
    '..gggggggg..',
    '..gggggggg..',
    '..gggggggg..',
    '..kkkkkkkk..'
  ];
  var PAL = { r: '#e84a4a', h: '#4a2a1a', s: '#f4c09a', b: '#3a6ad8', w: '#f4f4f4', k: '#2a2a3a', e: '#1a1a1a', y: '#ffd84a', g: '#4ab86a', m: '#e86a7a' };
  var PAL_FLASH = { r: '#fff', h: '#fff', s: '#fff', b: '#fff', w: '#fff', k: '#fff', e: '#fff', y: '#fff', g: '#fff', m: '#fff' };
  var GULL_A = ['w.....w', '.w...w.', '..www..'];
  var GULL_B = ['.......', 'www.www', '...w...'];
  var LIGHTHOUSE = ['..yy..', '.kkkk.', '.rrrr.', '.wwww.', '.rrrr.', '.wwww.', 'rrrrrr', 'wwwwww', 'rrrrrr', 'wwwwww', 'rrrrrr', 'kkkkkk'];
  var BELL = ['..y..', '.yyy.', '.yyy.', 'yyyyy', '..k..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var run = null;
  var resultT = 0;

  function newRun(isDemo) {
    var src = isDemo ? DEMO_CUES : CUES;
    var cues = [];
    for (var i = 0; i < src.length; i++) {
      cues.push({ b: src[i].b, side: src[i].s, lead: src[i].lead, t: src[i].b * SPB, res: 0, launched: false });
    }
    return {
      demo: isDemo, cues: cues, endB: isDemo ? DEMO_END_B : END_B,
      clock: isDemo ? 0 : -READY_T, realT: 0, cueB: -1, lastBeat: -1, next: 0,
      score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0,
      hitStop: 0, flash: 0, wobble: 0, pendingBad: null, beatPulse: 0,
      over: false, won: false, outroT: 0, ended: false, prevBest: game.best || 0,
      lastTapT: -9, lastResT: -9, stampCD: 0, look: null, oops: 0, kickL: 0, kickR: 0,
      speed: 2.2, dist: 0, bend: 0, ringFlash: 0, ringSide: 1, milestone: false, cheer: 0
    };
  }

  function sfx(f, d, o) { if (!run.demo) game.audio.tone(f, d, o); }

  // ── 伴奏(オリジナル): 裏に食い込む旋律 + 表のベース。拍クロックに合わせて1拍ずつ予約する ──
  var MEL = [
    ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R'],
    ['F4', 'R', 'A4', 'C5', 'R', 'A4', 'R', 'D5'],
    ['C5', 'R', 'A4', 'F4', 'R', 'G4', 'R', 'E5'],
    ['F4', 'R', 'A4', 'D5', 'R', 'C5', 'A4', 'R'],
    ['Bb4', 'R', 'D5', 'F5', 'R', 'D5', 'R', 'G5'],
    ['A4', 'R', 'C5', 'F5', 'R', 'C5', 'R', 'E5'],
    ['G4', 'R', 'Bb4', 'E5', 'R', 'C5', 'R', 'F5']
  ];
  var BASS = [
    ['F2', 'F2', 'C3', 'C3'], ['F2', 'F2', 'C3', 'F2'], ['C3', 'C3', 'G2', 'C3'], ['D3', 'D3', 'A2', 'D3'],
    ['Bb2', 'Bb2', 'F2', 'Bb2'], ['F2', 'F2', 'C3', 'F2'], ['C3', 'C3', 'G2', 'C3']
  ];
  function cueAudio() {
    for (var b = run.cueB + 1; b < run.endB; b++) {
      if (run.clock + LEAD < b * SPB) break;
      run.cueB = b;
      if (run.demo || run.over) continue;
      var k = Math.min(6, Math.floor(b / 4)), q = b % 4;
      var m1 = MEL[k][q * 2], m2 = MEL[k][q * 2 + 1];
      game.audio.melody([[m1, 0.5], [m2, 0.5]], {
        tempo: BPM, wave: 'square', volume: 0.035,
        bass: [[BASS[k][q], 0.45], ['R', 0.55]], bassWave: 'triangle', bassVolume: 0.12
      });
    }
  }

  function onBeat(b) {
    run.beatPulse = 1;
    if (run.over) return;
    // 表拍のチッ(小節頭は低いドン)。合図の裏と食い違って聞こえるのが狙い
    sfx(b % 4 === 0 ? 110 : 1700, b % 4 === 0 ? 0.08 : 0.02, { wave: b % 4 === 0 ? 'triangle' : 'square', volume: b % 4 === 0 ? 0.12 : 0.025 });
  }

  // ── 判定(本番の指もATTRACTのゴーストも同じ関数) ──────────
  function stomp(side) {
    if (run.over || run.hitStop > 0 || run.clock < 0) return 'none';
    if (run.clock - run.lastTapT < 0.1) return 'none';
    run.lastTapT = run.clock;
    if (side < 0) run.kickL = 0.2; else run.kickR = 0.2;
    sfx(190, 0.05, { wave: 'square', volume: 0.06 });
    var c = run.cues[run.next];
    if (c && c.launched) {
      var d = run.clock - c.t;
      if (d >= -EARLY_W && d <= GOOD_W) {
        if (d < -GOOD_W) { missCue(c, side); return 'miss'; }
        if (side !== c.side) { missCue(c, side); return 'miss'; }
        hitCue(c, Math.abs(d) <= PERFECT_W ? 1 : 2);
        return 'hit';
      }
    }
    // 合図のないところでの空踏み(直前の判定の余韻と前奏の間は数えない)
    if (run.clock - run.lastResT < 0.35 || run.stampCD > 0) return 'none';
    var firstLaunch = run.cues[0].t - run.cues[0].lead * SPB;
    if (run.clock < firstLaunch || !c) return 'none';
    run.stampCD = SPB;
    missCue(null, side);
    return 'miss';
  }

  function ringX(side) { return CX + side * RING_DX + wobbleX(); }
  function wobbleX() { return Math.sin(game.time.elapsed * 38) * run.wobble * 26; }

  function hitCue(c, grade) {
    c.res = grade;
    run.next++;
    run.lastResT = run.clock;
    run.combo++; run.maxCombo = Math.max(run.maxCombo, run.combo);
    if (grade === 1) run.perfect++; else run.good++;
    var gain = (grade === 1 ? 100 : 60) + Math.min(8, run.combo) * 10;
    run.score += gain;
    run.speed = Math.min(4.6, run.speed + 0.35);
    run.ringFlash = 0.3; run.ringSide = c.side;
    var x = ringX(c.side);
    // チェーンの澄んだ音(連続で高くなる)
    sfx(523 * Math.pow(1.06, Math.min(10, run.combo)), 0.12, { wave: 'sine', volume: 0.12 });
    game.feedback.good(x, RING_Y - 90, {
      text: grade === 1 ? 'PERFECT' : 'GOOD', color: grade === 1 ? C.spark : C.good, size: grade === 1 ? 56 : 46,
      count: grade === 1 ? 14 : 8, volume: run.demo ? 0 : 0.18
    });
    if (!run.demo && !run.milestone && run.next === 5) {
      run.milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('NICE', CX, HOR - 120, { color: C.spark, size: 88 });
    }
  }

  function missCue(c, side) {
    if (c) { c.res = 3; run.next++; }
    run.lastResT = run.clock;
    run.miss++; run.combo = 0;
    if (run.hitStop <= 0) run.hitStop = 0.4;
    run.flash = 0.4; run.wobble = 1; run.oops = 1.0;
    run.speed = 1.0;
    run.pendingBad = { x: ringX(side), y: RING_Y - 90 };
    // ペダルの空回り(ジャラッ)
    sfx(140, 0.26, { wave: 'sawtooth', volume: 0.08, slide: -60 });
  }

  function flushBad() {
    if (!run.pendingBad) return;
    var pb = run.pendingBad;
    run.pendingBad = null;
    game.feedback.bad(pb.x, pb.y, { text: 'MISS', color: C.red, flashColor: C.haze, shake: run.demo ? 3 : 12, volume: run.demo ? 0 : 0.5 });
    if (!run.demo && run.miss >= LIVES) finishRun(false);
  }

  function stepRun(dt) {
    run.clock += dt;
    cueAudio();
    var bi = Math.floor(run.clock / SPB);
    while (run.lastBeat < bi && run.lastBeat < run.endB) { run.lastBeat++; onBeat(run.lastBeat); }
    // 合図の発射(相方が振り返って手を上げる)
    for (var i = run.next; i < run.cues.length; i++) {
      var c = run.cues[i];
      if (!c.launched && run.clock >= c.t - c.lead * SPB) {
        c.launched = true;
        run.look = { side: c.side, until: c.t + 0.15 };
        sfx(560, 0.09, { wave: 'triangle', volume: 0.1, slide: 320 });
      }
    }
    if (run.over) return;
    var n = run.cues[run.next];
    if (n && run.clock > n.t + GOOD_W) { missCue(n, n.side); return; }
    if (!n && run.clock >= run.endB * SPB && !run.demo) finishRun(run.miss < LIVES);
  }

  function finishRun(ok) {
    if (run.over) return;
    run.over = true; run.won = ok; run.outroT = 2.0;
    if (run.demo) return;
    game.audio.stopBgm();
    if (ok) {
      run.score += (LIVES - run.miss) * 150 + 300;
      run.cheer = 2.0;
      for (var i = 0; i < 6; i++) game.fx.burst(160 + i * 150, HOR - 80 - (i % 2) * 90, { color: i % 2 ? C.spark : C.red, count: 18, speed: 420 });
      game.fx.flash(C.sun, 0.25);
      game.audio.play('se_success', 0.55);
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function endGame() {
    var stats = { score: run.score, pushes: run.perfect + run.good, perfect: run.perfect, good: run.good, miss: run.miss, maxCombo: run.maxCombo };
    if (run.won) game.end.success(run.score, stats); else game.end.failure(stats);
  }

  // ── 入力 ─────────────────────────────────────────
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; run = newRun(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; run = newRun(true); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || y < 230) return;
    var r = stomp(x < W / 2 ? -1 : 1);
    if (r === 'none') game.audio.tone(260, 0.03, { wave: 'triangle', volume: 0.04 });
  });

  // ── 描画 ─────────────────────────────────────────
  function label(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawSky() {
    var t = game.time.elapsed;
    game.draw.gradient(0, HOR, [[0, C.sky0], [0.62, '#c0607a'], [1, C.sky1]]);
    // 沈む太陽(海側)
    var sx = 230, sy = HOR - 70;
    game.draw.circle(sx, sy, 150, C.sun, 0.12);
    game.draw.circle(sx, sy, 105, C.sun, 0.22);
    game.draw.circle(sx, sy, 72, C.sun, 0.95);
    for (var k = 0; k < 4; k++) game.draw.rect(sx - 90, sy - 26 + k * 18, 180, 5, C.sky1, 0.55);
    // 岬の崖と灯台(進むほど大きくなる)
    var prog = Math.max(0, Math.min(1, run.clock / (run.endB * SPB)));
    var lx = CX + 150 + run.bend * 260;
    game.draw.rect(lx - 220, HOR - 40 - prog * 50, 520, 40 + prog * 50, C.cliff);
    game.draw.rect(lx - 160, HOR - 70 - prog * 70, 340, 30, C.cliff);
    var px = 4 + prog * 7;
    var lamp = run.beatPulse > 0.5 ? C.spark : '#806030';
    game.draw.sprite(LIGHTHOUSE, { y: lamp, k: C.ink, r: C.red, w: C.line }, lx, HOR - 70 - prog * 70 - 6 * px, px, { anchor: 'center' });
    if (run.beatPulse > 0.5) game.draw.circle(lx, HOR - 70 - prog * 70 - 11 * px, 26 + px * 3, C.spark, 0.25 * run.beatPulse);
    // カモメ
    for (var g = 0; g < 3; g++) {
      var gx = ((t * (40 + g * 14) + g * 360) % (W + 200)) - 100;
      var gy = 330 + g * 70 + Math.sin(t * 2 + g) * 16;
      game.draw.sprite(Math.floor(t * 4 + g) % 2 ? GULL_A : GULL_B, { w: C.line }, gx, gy, 6, { anchor: 'center' });
    }
  }

  function drawFloor() {
    var t = game.time.elapsed;
    for (var y = HOR; y < H;) {
      var st = 2 + Math.floor((y - HOR) / 150);
      var dy = y + st * 0.5 - HOR;
      var z = KF / dy, s = dy / KF;
      var f = Math.max(0, 1 - s);
      var cx = CX + run.bend * f * f * 420;
      var zz = z + run.dist;
      var band = Math.floor(zz * 1.4) % 2 === 0;
      var rl = cx - RW * s, rr = cx + RW * s, gl = cx - RW * 1.16 * s;
      var wave = Math.floor(z * 2.4 + run.dist * 0.5 + t * 0.6) % 2 === 0;
      game.draw.rect(0, y, Math.max(0, gl), st, wave ? C.sea0 : C.sea1);
      game.draw.rect(gl, y, rl - gl, st, Math.floor(zz * 3) % 2 === 0 ? C.rail0 : C.rail1);
      game.draw.rect(rl, y, rr - rl, st, band ? C.road0 : C.road1);
      if (Math.floor(zz * 2.6) % 2 === 0) game.draw.rect(cx - 7 * s, y, 14 * s, st, C.line);
      game.draw.rect(rr, y, W - rr, st, band ? C.grass0 : C.grass1);
      y += st;
    }
    // 夕日の照り返し(海面のきらめき)
    for (var k = 0; k < 9; k++) {
      var gy = HOR + 12 + k * k * 9;
      var gw = 40 + k * 22;
      var on = Math.floor(t * 3 + k) % 2 === 0;
      game.draw.rect(230 - gw / 2 + Math.sin(t * 2 + k) * 10, gy, gw, 4 + k, C.sun, on ? 0.55 : 0.25);
    }
    // 地平のもや
    game.draw.gradient(HOR - 6, HOR + 90, [[0, 'rgba(255,200,144,0.85)'], [1, 'rgba(255,200,144,0)']]);
  }

  function spritePal() { return run.flash > 0 ? PAL_FLASH : PAL; }

  function drawBike() {
    var wx = wobbleX();
    var t = game.time.elapsed;
    var leg = (run.lastBeat >= 0 ? run.lastBeat : Math.floor(t * 2)) % 2 === 0;
    if (run.kickL > 0) leg = true;
    if (run.kickR > 0) leg = false;
    // 影
    game.draw.rect(CX - 110 + wx, 1572, 220, 16, C.ink, 0.35);
    // 前の相方
    var fspr = FRONT_BACK, flip = false;
    if (run.cheer > 0) fspr = CHEER;
    else if (run.oops > 0) fspr = FRONT_OOPS;
    else if (run.look && run.clock < run.look.until) { fspr = FRONT_LOOK; flip = run.look.side < 0; }
    game.draw.sprite(fspr, spritePal(), CX + wx * 0.6, FRONT_Y, FPX, { anchor: 'center', flipX: flip });
    game.draw.sprite(leg ? LEG_R : LEG_L, spritePal(), CX + wx * 0.6, FRONT_Y + 11 * FPX / 2 + 2.5 * FPX, FPX, { anchor: 'center' });
    // 車体(上管)とハンドル
    game.draw.line(CX + wx * 0.6, FRONT_Y + 60, CX + wx, REAR_Y - 20, '#c0c0d8', 10);
    game.draw.rect(CX - 100 + wx, REAR_Y + 34, 200, 12, '#c0c0d8');
    // 後ろの乗り手(自分)
    var bob = run.cheer > 0 ? Math.abs(Math.sin(t * 10)) * -20 : 0;
    game.draw.sprite(REAR_TOP, spritePal(), CX + wx, REAR_Y + bob, RPX, { anchor: 'center' });
    var legY = REAR_Y + 11 * RPX / 2 + 2.5 * RPX + bob;
    game.draw.sprite(leg ? LEG_L : LEG_R, spritePal(), CX + wx, legY, RPX, { anchor: 'center' });
    // 後輪(いちばん手前)
    game.draw.rect(CX - 14 + wx, REAR_Y + 40, 28, 1580 - REAR_Y - 40, C.ink);
    game.draw.rect(CX - 5 + wx, REAR_Y + 50, 10, 1560 - REAR_Y - 50, '#6a6a8a');
    // クランクとペダル(足から外へ伸びる)
    var dl = run.kickL > 0 ? 18 : 0, dr = run.kickR > 0 ? 18 : 0;
    game.draw.line(CX - 42 + wx, legY + 28, CX - RING_DX + wx, RING_Y + dl, '#2a2a3a', 10);
    game.draw.line(CX + 42 + wx, legY + 28, CX + RING_DX + wx, RING_Y + dr, '#2a2a3a', 10);
    game.draw.rect(CX - RING_DX - 34 + wx, RING_Y - 9 + dl, 68, 18, '#2a2a3a');
    game.draw.rect(CX + RING_DX - 34 + wx, RING_Y - 9 + dr, 68, 18, '#2a2a3a');
  }

  function bez(side, u) {
    var x0 = CX + side * 70, y0 = FRONT_Y - 10, x1 = CX + side * 250, y1 = 1180, x2 = CX + side * RING_DX, y2 = RING_Y;
    var a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
    return { x: a * x0 + b * x1 + c * x2 + wobbleX(), y: a * y0 + b * y1 + c * y2 };
  }

  function drawSignals() {
    var t = game.time.elapsed;
    // ペダルの輪(判定点)
    for (var s = -1; s <= 1; s += 2) {
      var x = ringX(s);
      var lit = run.ringFlash > 0 && run.ringSide === s;
      game.draw.circle(x, RING_Y, 52, lit ? C.spark : C.white, lit ? 0.9 : 0.55);
      game.draw.circle(x, RING_Y, 42, C.ink, 0.85);
      game.draw.circle(x, RING_Y, 14, C.white, 0.35);
    }
    var c = run.cues[run.next];
    if (!c || !c.launched || run.over) return;
    var t0 = c.t - c.lead * SPB;
    var u = Math.max(0, Math.min(1, (run.clock - t0) / (c.t - t0)));
    // 合図の通り道(点線)
    for (var k = 0; k <= 12; k++) {
      var p = bez(c.side, k / 12);
      game.draw.circle(p.x, p.y, 5, C.spark, k / 12 <= u ? 0.15 : 0.45);
    }
    // 迫る輪(重なる瞬間に輪と同じ大きさ)
    var rx = ringX(c.side);
    game.draw.circle(rx, RING_Y, 52 + (1 - u) * 130, C.spark, 0.12 + u * 0.15);
    // 光の合図(尾を引く)
    for (var q = 4; q >= 0; q--) {
      var pq = bez(c.side, Math.max(0, u - q * 0.05));
      game.draw.circle(pq.x, pq.y, 30 - q * 4, C.spark, 0.18 + (4 - q) * 0.12);
    }
    var pp = bez(c.side, u);
    game.draw.circle(pp.x, pp.y, 18, C.white, 0.9 + 0.1 * Math.sin(t * 30));
  }

  function drawPads() {
    var c = run.cues[run.next];
    var want = c && c.launched && !run.over ? c.side : 0;
    for (var s = -1; s <= 1; s += 2) {
      var x0 = s < 0 ? 50 : 570;
      var pressed = (s < 0 ? run.kickL : run.kickR) > 0;
      var on = want === s;
      game.draw.rect(x0, PAD_Y - 90 + (pressed ? 10 : 0), 460, 200, C.ink, 0.75);
      game.draw.rect(x0 + 10, PAD_Y - 80 + (pressed ? 10 : 0), 440, 180, on ? '#6a5a20' : C.hud, 0.9);
      for (var g = 0; g < 5; g++) game.draw.rect(x0 + 50 + g * 76, PAD_Y - 50 + (pressed ? 10 : 0), 40, 120, on ? C.spark : C.dim, on ? 0.9 : 0.6);
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, C.hud, 0.92);
    game.draw.rect(0, 224, W, 6, C.spark, 0.6);
    label('SCORE ' + run.score, 40, 84, 46, C.white, 'left');
    if (run.combo >= 2) label('x' + run.combo, 40, 150, 40, C.spark, 'left');
    for (var i = 0; i < LIVES; i++) {
      var on = i < LIVES - run.miss;
      game.draw.sprite(BELL, { y: on ? C.spark : C.dim, k: C.ink }, W - 70 - i * 80, 64, 11, { anchor: 'center' });
    }
    // 拍の帯: 1小節8コマ(表=高いコマ、裏=低いコマ)。合図が重なるコマは橙で予告
    var beatsIn = run.clock >= 0 ? run.clock / SPB : -1;
    var bar = beatsIn >= 0 ? Math.floor(beatsIn / 4) : 0;
    var slot = beatsIn >= 0 ? Math.floor(beatsIn * 2) % 8 : -1;
    var x0 = CX - 4 * 74 + 37;
    for (var k = 0; k < 8; k++) {
      var head = k % 2 === 0;
      var hh = head ? 56 : 32;
      var cueHere = false;
      for (var j = 0; j < run.cues.length; j++) {
        var cb = run.cues[j].b;
        if (Math.floor(cb / 4) === bar && Math.round((cb - bar * 4) * 2) === k && run.cues[j].res === 0) cueHere = true;
      }
      var col = k === slot ? (cueHere ? C.spark : C.white) : cueHere ? '#c07a20' : C.dim;
      game.draw.rect(x0 + k * 74 - 26, 196 - hh, 52, hh, col, k === slot ? 1 : 0.8);
    }
    // 進み具合(灯台まで)
    var prog = Math.max(0, Math.min(1, run.clock / (run.endB * SPB)));
    game.draw.rect(40, 210, (W - 80) * prog, 8, C.sun, 0.8);
  }

  function drawScanlines() {
    for (var s = 230; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.1);
  }

  function drawScene() {
    drawSky();
    drawFloor();
    drawBike();
    drawSignals();
    drawScanlines();
  }

  function drawResult(showTap) {
    var y0 = H * 0.26, hh = H * 0.42;
    game.draw.rect(60, y0, W - 120, hh, C.ink, 0.88);
    game.draw.rect(72, y0 + 12, W - 144, 8, C.spark, 0.8);
    label(run.won ? 'CLEAR' : 'GAME OVER', CX, H * 0.32, 96, run.won ? C.spark : C.red);
    label('SCORE ' + run.score, CX, H * 0.39, 60, C.white);
    label((run.perfect + run.good) + ' / ' + run.cues.length, CX, H * 0.445, 64, C.sun);
    label('PERFECT ' + run.perfect + '  GOOD ' + run.good + '  MISS ' + run.miss, CX, H * 0.495, 34, C.white);
    label('COMBO ' + run.maxCombo, CX, H * 0.535, 40, C.good);
    if (run.won && run.score > run.prevBest) label('NEW RECORD', CX, H * 0.59, 62, C.spark);
    else label('BEST ' + Math.max(run.prevBest, run.won ? run.score : 0), CX, H * 0.59, 46, C.spark);
    if (!run.won) label('あと' + Math.max(1, run.cues.length - run.next) + '回!', CX, H * 0.64, 52, C.red);
    if (showTap && Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', CX, H * 0.665 + 40, 38, C.white);
  }

  // ── ATTRACT: 実ロジックで3回の合図。2回目は表拍につられて早踏み(MISS)の例 ──
  var demo = { t: 0, press: 0, hx: 800 };
  function ghost(dt) {
    demo.press = Math.max(0, demo.press - dt);
    var c = run.cues[run.next];
    if (!c || run.hitStop > 0 || run.over) return;
    var tx = c.side < 0 ? 280 : 800;
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 8);
    var at = c.t - (c.b === DEMO_EARLY_B ? 0.25 : 0);
    if (c.launched && run.clock + dt / 2 >= at) { demo.press = 0.18; stomp(c.side); }
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % (DEMO_END_B * SPB + 2.2);
    if (cyc < dt || demo.t <= dt) run = newRun(true);
    if (run.hitStop > 0) { run.hitStop -= dt; if (run.hitStop <= 0) flushBad(); return; }
    if (run.clock < DEMO_END_B * SPB + 1.5) stepRun(dt);
    ghost(dt);
  }

  function tickFx(dt) {
    run.beatPulse = Math.max(0, run.beatPulse - dt * 4);
    run.flash = Math.max(0, run.flash - dt);
    run.wobble = Math.max(0, run.wobble - dt * 1.4);
    run.oops = Math.max(0, run.oops - dt);
    run.kickL = Math.max(0, run.kickL - dt);
    run.kickR = Math.max(0, run.kickR - dt);
    run.ringFlash = Math.max(0, run.ringFlash - dt);
    run.cheer = Math.max(0, run.cheer - dt);
    run.stampCD = Math.max(0, run.stampCD - dt);
    if (run.hitStop <= 0) {
      run.speed += (2.2 + Math.min(8, run.combo) * 0.2 - run.speed) * Math.min(1, dt * 0.8);
      run.dist += run.speed * dt;
    }
    run.bend = Math.sin(run.dist * 0.07) * 0.8;
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (!run) run = newRun(true);
    tickFx(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      drawPads();
      game.draw.hand(demo.hx, PAD_Y + 20, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 230, C.hud, 0.92);
      label(GAME_TITLE, CX + 4, 108 + Math.sin(t * 3) * 6, 92, C.red);
      label(GAME_TITLE, CX, 104 + Math.sin(t * 3) * 6, 92, C.spark);
      label('HI-SCORE ' + game.best, CX, 192, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', CX, H * 0.96, 50, C.spark);
      else label('TAP TO START', CX, H * 0.96, 44, C.white);
      return;
    }

    if (state === S.RESULT) {
      resultT += dt;
      drawScene();
      drawHud();
      drawResult(true);
      if (resultT > 8) { state = S.ATTRACT; run = newRun(true); demo.t = 0; }
      return;
    }

    // ── PLAYING ──
    run.realT += dt;
    if (!run.over && run.realT >= READY_T + TIME_LIMIT + 2.5) { run.hitStop = 0; run.pendingBad = null; finishRun(run.miss < LIVES); }
    if (run.hitStop > 0) {
      run.hitStop -= dt;
      if (run.hitStop <= 0) flushBad();
    } else if (run.over) {
      run.outroT -= dt;
      if (run.outroT <= 0 && !run.ended) { run.ended = true; state = S.RESULT; resultT = 0; endGame(); }
    } else {
      var wasReady = run.clock < -0.35;
      stepRun(dt);
      if (wasReady && run.clock >= -0.35) game.audio.play('se_tap', 0.4);
    }

    drawScene();
    drawPads();
    drawHud();
    if (run.clock < 0) {
      game.draw.rect(0, H * 0.42, W, 170, C.ink, 0.8);
      label(run.clock < -0.35 ? 'READY?' : 'GO!', CX, H * 0.42 + 118, 110, C.spark);
    }
    if (run.over && run.hitStop <= 0 && run.outroT < 1.2) drawResult(false);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    run = newRun(true);
    demo.t = 0;
  });
})(game);
