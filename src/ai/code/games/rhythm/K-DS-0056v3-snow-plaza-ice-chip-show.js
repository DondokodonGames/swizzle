// K-DS-0056v3-snow-plaza-ice-chip-show.js
// 雪像広場の氷けずりショー — 助手が放る氷片が届く拍の頭でのみを当てるたび客席の歓声の倍率が上がり、外すと倍率が戻る。拍の型が二度切り替わっても乗り続けるほど見せ場が伸びる
// 操作: 画面のどこを押しても彫刻家がのみを当てる(押した瞬間で判定)。小さい氷片は届く拍の頭で押すだけ。大きい氷塊は届く拍の頭で押してそのまま押し続けて削り、まわりの輪が縮み切る拍の頭で離す。下の帯に流れてくる印(ひし形=押す、長い枠=押し続けて離す)と、氷片の弧・縮む輪で拍が見える。成功ごとに倍率+1(最大x8でFEVER)、拍外れ・押し漏らし・早離し/離し遅れはMISSで倍率x1に戻る。型が変わる1小節前に上の看板の印が点滅し、小節の最後の拍で氷の鈴の上り音が予告。4拍の行進→3拍子のワルツ→8分の二度打ちへ切り替わる。型が変わった最初の一打を倍率x3以上のまま当てると引き継ぎBONUS
// 終わり: 前奏1小節+7小節(120BPM・約15秒・判定29回)を終えてMISS 4回以内ならCLEAR(得点=判定点×その時の倍率の合計+BONUS)。MISS 5回で客が帰ってしまいGAME OVER
// @mechanic: jackpot_combo
// @theme: snow_plaza_ice_chip_show
// 世界観: 雪まつりの夜の雪像広場の特設舞台で、氷彫刻家が助手の放り上げる氷片を拍ごとにのみで削って星や雪の結晶に変えて見せ、拍に乗るほど客席の歓声と手が高く上がっていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア(倍率込み)・最大倍率・PERFECT/GOOD/MISS数・仕上げた氷細工の数・引き継ぎBONUS数
// スタイル: 70s VECTOR
// @art-direction: ice
var STYLE = { bg: ['#000208', '#061026'], main: ['#7ff6ff', '#ffffff', '#b7a6ff'], accent: ['#ff5ab4', '#ffe066'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s VECTOR: 黒地に発光する線画だけ。塗りは使わず、太さ違いの線を重ねて発光を作る。物体は多角形の輪郭
  var INK0 = STYLE.bg[0], INK1 = STYLE.bg[1], CYAN = STYLE.main[0], WHITE = STYLE.main[1], LILAC = STYLE.main[2];
  var PINK = STYLE.accent[0], GOLD = STYLE.accent[1];

  var GAME_TITLE = 'FROST SHOW';
  var BPM = 120;
  var SPB = 60 / BPM;
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.1, OFF_W = 0.16;
  var READY_T = 0.8;
  var TIME_LIMIT = 15;                 // 曲は約15秒。放置でも READY 0.8 + 15 + 余韻 2.4 ≒ 18秒で終わる
  var MISS_MAX = 5;
  var MULT_MAX = 8;
  var FLY = 0.75;                      // 助手の手から のみの先まで
  var CHX = 560, CHY = 900;            // のみの先(氷片が届く点)
  var TOSS_X = 250, TOSS_Y = 930;
  var HITX = 220, LANE_Y = 1580, LANE_V = 430;
  var LAMP_Y = 1790;
  // 型: 0=4拍の行進 1=3拍子のワルツ 2=8分の二度打ち
  var BARS = [
    { n: 4, part: 0, notes: [] },
    { n: 4, part: 0, notes: [[0, 0], [1, 0], [2, 0], [3, 0]] },
    { n: 4, part: 0, notes: [[0, 0], [1, 0], [2, 1]] },
    { n: 3, part: 1, notes: [[0, 1], [2, 0]] },
    { n: 3, part: 1, notes: [[0, 1], [2, 0]] },
    { n: 3, part: 1, notes: [[0, 0], [1, 0], [2, 0]] },
    { n: 4, part: 2, notes: [[0, 0], [0.5, 0], [1, 0], [2, 0], [2.5, 0], [3, 0]] },
    { n: 4, part: 2, notes: [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 2]] }
  ];
  var DEMO_BARS = [
    { n: 4, part: 0, notes: [[1, 0], [2, 0], [3, 0]] },
    { n: 3, part: 1, notes: [[0, 1], [2, 0]] }
  ];
  var DEMO_LATE = 4;                   // デモで遅れて押す音符の番号(0始まり)

  // ---- 線画スプライト(輪郭だけ) ----
  var SCULPTOR = [
    '...oooooo...',
    '..o.o..o.o..',
    '..oooooooo..',
    '..o......o..',
    '.o.oo..oo.o.',
    '.o.oo..oo.o.',
    '..o......o..',
    '...o.oo.o...',
    '....oooo....',
    '..oooooooo..',
    '.o..o..o..o.',
    'o...o..o...o',
    '....o..o....',
    '....oooo....',
    '...o....o...',
    '..oo....oo..'
  ];
  var SCULPTOR_B = [
    '...oooooo...',
    '..o.o..o.o..',
    '..oooooooo..',
    '..o......o..',
    '.o.oooooo.o.',
    '.o........o.',
    '..o......o..',
    '...o.oo.o...',
    '....oooo....',
    '..oooooooo..',
    '.o..o..o..o.',
    'o...o..o...o',
    '....o..o....',
    '....oooo....',
    '...o....o...',
    '..oo....oo..'
  ];
  var HELPER = [
    '...oooo...',
    '..o....o..',
    '.o.o..o.o.',
    '.o......o.',
    '..o.oo.o..',
    '...oooo...',
    'oooooooooo',
    '..o....o..',
    '..o....o..',
    '..oooooo..',
    '..o....o..',
    '.oo....oo.'
  ];
  var FAN = ['.ooo.', 'o.o.o', 'o...o', '.ooo.'];
  var FAN_JOY = ['.ooo.', 'o...o', 'o.o.o', '.ooo.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, notes, barT, nBeatsTot, beatList, endT, running, songT, schedB, beatN, readyT, realT, hitStop;
  var holdNote, holdId, pieces, lastPart, chisel, helper, crowdJoy, pulse, signFlash, feverT;
  var score, mult, maxMult, perfects, goods, misses, judged, bonuses, made, over, won, outroT, prevBest, demoPress;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function buildSong(list) {
    bars = list; notes = []; barT = []; beatList = [];
    var t = 0;
    for (var b = 0; b < list.length; b++) {
      barT.push(t);
      for (var i = 0; i < list[b].n; i++) beatList.push({ t: t + i * SPB, bar: b, i: i, n: list[b].n, part: list[b].part });
      for (var k = 0; k < list[b].notes.length; k++) {
        var e = list[b].notes[k];
        var nt = t + e[0] * SPB;
        notes.push({ t: nt, len: e[1] * SPB, hold: e[1] > 0, part: list[b].part, bar: b, st: 'wait', res: '', endT: 0, flash: 0, rot: 0, idx: notes.length });
      }
      t += list[b].n * SPB;
    }
    barT.push(t);
    nBeatsTot = beatList.length;
    endT = t + SPB;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong(demoMode ? DEMO_BARS : BARS);
    running = demoMode; songT = demoMode ? -0.2 : 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    holdNote = null; holdId = null; pieces = []; lastPart = -1;
    chisel = { hit: 0, oops: 0, flash: 0 };
    helper = { toss: 0 };
    crowdJoy = 0; pulse = 0; signFlash = 0; feverT = 0;
    score = 0; mult = 1; maxMult = 1; perfects = 0; goods = 0; misses = 0; judged = 0; bonuses = 0; made = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; demoPress = false;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function partChangeAt(b) { return b > 0 && b < bars.length && bars[b].part !== bars[b - 1].part; }

  // ---- 伴奏(オリジナル。行進=ハ長調の四分、ワルツ=イ短調のズン・チャッ・チャッ、二度打ち=8分の刻み) ----
  var MEL_A = ['E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'G5', 'C6', 'G5'];
  var MEL_B = ['A5', 'C6', 'B5', 'A5', 'E5', 'E5', 'G5', 'F5', 'E5'];
  var MEL_C = [['A5', 'A5'], ['G5', 'E5'], ['D5', 'E5'], ['G5', 'R'], ['A5', 'C6'], ['B5', 'A5'], ['G5', 'E5'], ['A5', 'R']];
  var ROOT_A = ['C3', 'G2', 'C3'], ROOT_B = ['A2', 'E2', 'A2'], ROOT_C = ['F2', 'G2'];
  function playBeat(n) {
    if (demoMode) return;
    var b = beatList[n];
    var bar = b.bar;
    if (bar === 0) {
      game.audio.melody([[b.i === 0 ? 'A6' : 'E6', 0.2], ['R', 0.8]], { tempo: BPM, wave: 'sine', volume: 0.07 });
    } else if (b.part === 0) {
      var ka = (bar - 1) * 4 + b.i;
      game.audio.melody([[MEL_A[ka % MEL_A.length], 0.9], ['R', 0.1]], { tempo: BPM, wave: 'square', volume: 0.035,
        bass: b.i % 2 === 0 ? [[ROOT_A[(bar - 1) % 3], 0.6], ['R', 0.4]] : [[1800, 0.1], ['R', 0.9]], bassWave: b.i % 2 === 0 ? 'triangle' : 'square', bassVolume: b.i % 2 === 0 ? 0.15 : 0.03 });
    } else if (b.part === 1) {
      var kb = (bar - 3) * 3 + b.i;
      var oom = b.i === 0;
      game.audio.melody([[MEL_B[kb % MEL_B.length], 1]], { tempo: BPM, wave: 'triangle', volume: 0.06,
        bass: oom ? [[ROOT_B[(bar - 3) % 3], 1]] : [['E4', 0.35], ['R', 0.65]], bassWave: oom ? 'triangle' : 'square', bassVolume: oom ? 0.16 : 0.03 });
    } else {
      var kc = ((bar - 6) * 4 + b.i) % MEL_C.length;
      game.audio.melody([[MEL_C[kc][0], 0.5], [MEL_C[kc][1], 0.5]], { tempo: BPM, wave: 'square', volume: 0.035,
        bass: [[ROOT_C[(bar - 6) % 2], 0.4], ['R', 0.1], [ROOT_C[(bar - 6) % 2], 0.4], ['R', 0.1]], bassWave: 'triangle', bassVolume: 0.13 });
      game.audio.melody([['R', 0.5], [2400, 0.08], ['R', 0.42]], { tempo: BPM, wave: 'square', volume: 0.02 });
    }
    // 型が変わる直前の拍: 氷の鈴の上り音
    if (b.i === b.n - 1 && partChangeAt(bar + 1)) game.audio.melody([['E6', 0.25], ['G6', 0.25], ['B6', 0.25], ['E7', 0.25]], { tempo: BPM, wave: 'sine', volume: 0.06 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < nBeatsTot && songT >= beatList[schedB].t - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < nBeatsTot && songT >= beatList[beatN + 1].t) { beatN++; onBeat(beatN); }
    for (var i = 0; i < notes.length; i++) {
      var nt = notes[i];
      if (!nt.tossed && songT >= nt.t - FLY) { nt.tossed = true; helper.toss = 0.22; sfx(nt.hold ? 330 : 660, 0.07, { wave: 'triangle', volume: 0.035, slide: 260 }); }
      if (nt.st === 'wait' && songT > nt.t + GOOD_W) { missNote(nt, 'pass'); if (over || hitStop > 0) return; }
      else if (nt.st === 'hold' && songT > nt.t + nt.len + GOOD_W) { missNote(nt, 'long'); if (over || hitStop > 0) return; }
    }
    if (songT >= endT) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  function onBeat(n) {
    pulse = 1;
    var b = beatList[n];
    if (b.i === 0 && partChangeAt(b.bar)) {
      signFlash = 1;
      game.fx.burst(540, 330, { color: CYAN, count: 16, speed: 360 });
      if (!demoMode) game.audio.play('se_powerup', 0.35);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function pressAt(t, id) {
    if (!running || over || hitStop > 0) return;
    if (holdNote) return;
    chisel.hit = 0.14;
    var best = null, bd = 9;
    for (var i = 0; i < notes.length; i++) {
      var nt = notes[i];
      if (nt.st !== 'wait') continue;
      var d = Math.abs(t - nt.t);
      if (d < bd) { bd = d; best = nt; }
    }
    if (!best || bd > OFF_W) { sfx(1500, 0.03, { wave: 'square', volume: 0.02 }); return; }
    if (bd > GOOD_W) { missNote(best, 'off'); return; }
    if (best.hold) {
      best.st = 'hold'; holdNote = best; holdId = id;
      hitJudge(best, bd, false);
    } else {
      best.st = 'done';
      hitJudge(best, bd, true);
    }
  }
  function releaseAt(t, id) {
    if (!holdNote || over || hitStop > 0) return;
    if (id !== undefined && holdId !== undefined && id !== holdId) return;
    var nt = holdNote;
    var d = Math.abs(t - (nt.t + nt.len));
    if (d > GOOD_W) { missNote(nt, t < nt.t + nt.len ? 'early' : 'late'); return; }
    nt.st = 'done';
    holdNote = null;
    hitJudge(nt, d, true);
  }

  function hitJudge(nt, d, finished) {
    var w = d <= PERFECT_W ? 'PERFECT' : 'GOOD';
    if (w === 'PERFECT') perfects++; else goods++;
    judged++;
    var crossing = nt.part !== lastPart && lastPart >= 0;
    lastPart = nt.part;
    if (crossing && mult >= 3) {
      bonuses++; score += 300;
      game.fx.popup('BONUS', 540, 470, { color: GOLD, size: 70 });
      if (!demoMode) game.audio.play('se_milestone', 0.45);
    }
    mult = Math.min(MULT_MAX, mult + 1);
    if (mult > maxMult) maxMult = mult;
    score += (w === 'PERFECT' ? 100 : 60) * mult;
    chisel.hit = 0.16; crowdJoy = 0.5;
    if (finished) {
      made++;
      pieces.push({ x: CHX, y: CHY, big: nt.hold, t: 0, rot: nt.rot });
    }
    var cy = CHY - 170;
    if (demoMode) game.fx.popup(w, CHX, cy, { color: w === 'PERFECT' ? GOLD : WHITE, size: 50 });
    else game.feedback.good(CHX, cy, { text: w, color: w === 'PERFECT' ? GOLD : WHITE, size: w === 'PERFECT' ? 56 : 46, count: 10 });
    game.fx.burst(CHX, CHY, { color: CYAN, count: nt.hold ? 16 : 9, speed: nt.hold ? 380 : 260 });
    game.fx.popup('x' + mult, 900, 300, { color: mult >= MULT_MAX ? PINK : CYAN, size: 50 + mult * 4 });
    sfx(1320 + mult * 110, 0.05, { wave: 'square', volume: 0.05 });
    sfx(2640 + mult * 220, 0.08, { wave: 'sine', volume: 0.04 });
    if (mult === 4 && !demoMode) { game.fx.popup('NICE', 540, 560, { color: CYAN, size: 64 }); game.audio.play('se_milestone', 0.4); }
    if (mult === MULT_MAX && feverT <= 0) {
      feverT = 0.01;
      game.fx.popup('FEVER', 540, 560, { color: PINK, size: 84 });
      if (!demoMode) game.audio.play('se_powerup', 0.5);
    }
  }

  function missNote(nt, why) {
    nt.st = 'miss'; nt.res = why; nt.endT = songT; nt.flash = 0.45;
    if (holdNote === nt) { holdNote = null; holdId = null; }
    misses++;
    var lost = mult;
    mult = 1; feverT = 0;
    lastPart = nt.part;
    hitStop = 0.36; chisel.oops = 0.8; chisel.flash = 0.36;
    sfx(140, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -50 });
    var my = CHY - 190;
    var txt = lost >= 3 ? 'x' + lost + ' → x1' : 'MISS';
    if (demoMode) { game.fx.popup(txt, CHX, my, { color: PINK, size: 58 }); game.fx.shake(5, 0.2); }
    else game.feedback.bad(CHX, my, { text: txt, shake: 10, flashColor: WHITE });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.4; running = false; holdNote = null;
    if (ok) {
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(140 + i * 135, 420 + (i % 3) * 170, { color: [GOLD, CYAN, PINK, WHITE][i % 4], count: 18, speed: 440 });
      game.fx.flash(CYAN, 0.2);
    } else {
      game.audio.play('se_failure', 0.5);
    }
    if (ok && score > prevBest && prevBest > 0) {
      game.fx.popup('NEW RECORD', W / 2, 640, { color: GOLD, size: 80 });
      game.audio.play('se_milestone', 0.6);
    }
  }

  function tickWorld(dt) {
    if (chisel.flash > 0) chisel.flash -= dt;
    if (hitStop > 0) { hitStop -= dt; return; }
    if (chisel.hit > 0) chisel.hit -= dt;
    if (chisel.oops > 0) chisel.oops -= dt;
    if (helper.toss > 0) helper.toss -= dt;
    if (crowdJoy > 0) crowdJoy -= dt;
    if (signFlash > 0) signFlash = Math.max(0, signFlash - dt * 1.4);
    if (feverT > 0) feverT += dt;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].flash > 0) notes[i].flash -= dt;
      if (notes[i].st === 'hold') notes[i].rot += dt * 7;
      else notes[i].rot += dt * 2.2;
    }
    for (var p = 0; p < pieces.length; p++) pieces[p].t += dt;
    stepPlay(dt);
  }

  // ---- 入力: 押す=のみを当てる / 大きい氷塊は押し続けて離す ----
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || over || y < 230) return;
    game.audio.tone(900, 0.02, { wave: 'triangle', volume: 0.02 });
    if (readyT > 0) return;
    pressAt(songT, id);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !holdNote) return;
    game.audio.tone(600, 0.02, { wave: 'triangle', volume: 0.02 });
    releaseAt(songT, id);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画ヘルパー(線だけ) ----
  function beam(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, col + '26', w * 3.4);
    game.draw.line(x1, y1, x2, y2, col + '70', w * 1.9);
    game.draw.line(x1, y1, x2, y2, col, w);
  }
  function path(pts, col, w, closed) {
    for (var i = 0; i + 1 < pts.length; i++) beam(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, w);
    if (closed) beam(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1], col, w);
  }
  function ringV(x, y, r, col, w, n) {
    var pts = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    path(pts, col, w, true);
  }
  function cube(x, y, s, rot, col, w) {
    var pts = [];
    for (var i = 0; i < 6; i++) { var a = rot + i / 6 * Math.PI * 2; pts.push([x + Math.cos(a) * s, y + Math.sin(a) * s * 0.9]); }
    path(pts, col, w, true);
    for (var k = 0; k < 3; k++) beam(x, y, pts[k * 2][0], pts[k * 2][1], col, w * 0.7);
  }
  function star(x, y, r, rot, col, w) {
    var pts = [];
    for (var i = 0; i < 10; i++) { var a = rot - Math.PI / 2 + i / 10 * Math.PI * 2, rr = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    path(pts, col, w, true);
  }
  function flake(x, y, r, rot, col, w) {
    for (var i = 0; i < 6; i++) {
      var a = rot + i / 6 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      beam(x, y, x + ca * r, y + sa * r, col, w);
      var mx = x + ca * r * 0.55, my = y + sa * r * 0.55;
      beam(mx, my, mx + Math.cos(a + 0.7) * r * 0.3, my + Math.sin(a + 0.7) * r * 0.3, col, w * 0.8);
      beam(mx, my, mx + Math.cos(a - 0.7) * r * 0.3, my + Math.sin(a - 0.7) * r * 0.3, col, w * 0.8);
    }
  }
  function glowSprite(art, col, x, y, px, flip) {
    game.draw.sprite(art, { o: col }, x, y, px * 1.1, { anchor: 'center', alpha: 0.25, flipX: !!flip });
    game.draw.sprite(art, { o: col }, x, y, px, { anchor: 'center', flipX: !!flip });
  }
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x, y + 4, { size: sz, color: col + '44', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function chunkPos(nt) {
    var u = (songT - (nt.t - FLY)) / FLY;
    if (nt.st === 'hold' || (nt.hold && nt.st === 'done')) return { x: CHX, y: CHY };
    if (u <= 1) {
      var k = Math.max(0, u);
      return { x: TOSS_X + (CHX - TOSS_X) * k, y: TOSS_Y + (CHY - TOSS_Y) * k - 4 * 360 * k * (1 - k) };
    }
    var v = u - 1;
    return { x: CHX + (CHX - TOSS_X) * v, y: CHY + 900 * v * v + 260 * v };
  }

  // ---- 背景 ----
  function drawPlaza() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, INK1], [0.5, INK0], [1, INK0]]);
    for (var s = 0; s < 22; s++) {
      var sx = (s * 263 + 70) % 1020 + 30, sy = 250 + (s * 137) % 360;
      if (Math.floor(t * 1.7 + s) % 5 !== 0) game.draw.line(sx - 4, sy, sx + 4, sy, WHITE + '99', 2);
    }
    // 月(三日月の輪郭)
    ringV(930, 300, 46, LILAC, 2, 16);
    // 雪像: 左に雪の城、右に雪のふくろう
    var cx0 = 60;
    path([[cx0, 860], [cx0, 640], [cx0 + 40, 640], [cx0 + 40, 600], [cx0 + 80, 600], [cx0 + 80, 640], [cx0 + 120, 640], [cx0 + 120, 540], [cx0 + 150, 490], [cx0 + 180, 540], [cx0 + 180, 640], [cx0 + 220, 640], [cx0 + 220, 600], [cx0 + 260, 600], [cx0 + 260, 860]], CYAN, 2.5, false);
    path([[cx0 + 120, 860], [cx0 + 120, 790], [cx0 + 150, 760], [cx0 + 180, 790], [cx0 + 180, 860]], CYAN, 2, false);
    var ox = 900, oy = 700;
    ringV(ox, oy, 120, CYAN, 2.5, 14);
    ringV(ox - 45, oy - 40, 28, CYAN, 2, 10); ringV(ox + 45, oy - 40, 28, CYAN, 2, 10);
    var blink = Math.floor(t * 0.7) % 6 === 0;
    if (!blink) { ringV(ox - 45, oy - 40, 8, WHITE, 2, 6); ringV(ox + 45, oy - 40, 8, WHITE, 2, 6); }
    path([[ox - 12, oy - 10], [ox, oy + 12], [ox + 12, oy - 10]], GOLD, 2, false);
    path([[ox - 80, oy - 95], [ox - 60, oy - 140], [ox - 40, oy - 105]], CYAN, 2, false);
    path([[ox + 80, oy - 95], [ox + 60, oy - 140], [ox + 40, oy - 105]], CYAN, 2, false);
    beam(0, 860, W, 860, CYAN + '', 1.5);
    // 舞台
    path([[120, 1070], [960, 1070], [1010, 1120], [70, 1120]], LILAC, 2.5, true);
    for (var p = 0; p < 8; p++) beam(140 + p * 115, 1120, 120 + p * 120, 1160, LILAC, 1.2);
    // 回し台(大きい氷塊を乗せる)
    beam(CHX, CHY + 70, CHX, 1070, LILAC, 2);
    path([[CHX - 70, CHY + 70], [CHX + 70, CHY + 70], [CHX + 50, CHY + 86], [CHX - 50, CHY + 86]], LILAC, 2, true);
    // FEVER のサーチライト
    if (feverT > 0) {
      var sw = Math.sin(feverT * 2.5);
      beam(120, 1070, 400 + sw * 300, 250, GOLD, 2);
      beam(960, 1070, 680 - sw * 300, 250, PINK, 2);
    }
  }

  function drawSign() {
    // 看板: 今の拍の型の印。次の型は1小節前から点滅で予告
    var bar = beatN >= 0 ? beatList[beatN].bar : 0;
    var cur = bars[Math.min(bar, bars.length - 1)].part;
    var nxt = bar + 1 < bars.length && partChangeAt(bar + 1) ? bars[bar + 1].part : -1;
    var show = cur;
    if (nxt >= 0 && Math.floor(game.time.elapsed * 6) % 2 === 0) show = nxt;
    var col = show === cur ? CYAN : PINK;
    var x = 540, y = 330;
    path([[x - 170, y - 70], [x + 170, y - 70], [x + 170, y + 70], [x - 170, y + 70]], col, 2.5, true);
    beam(x - 130, y - 70, x - 160, y - 110, col, 1.5); beam(x + 130, y - 70, x + 160, y - 110, col, 1.5);
    if (signFlash > 0) ringV(x, y, 120 + (1 - signFlash) * 160, WHITE, 3 * signFlash + 0.5, 20);
    if (show === 0) for (var i = 0; i < 4; i++) ringV(x - 105 + i * 70, y, 18, col, 3, 8);
    else if (show === 1) { ringV(x, y - 30, 18, col, 3, 8); ringV(x - 55, y + 30, 18, col, 3, 8); ringV(x + 55, y + 30, 18, col, 3, 8); }
    else for (var j = 0; j < 4; j++) { ringV(x - 120 + j * 80, y, 11, col, 3, 6); ringV(x - 96 + j * 80, y, 11, col, 3, 6); }
  }

  function drawPeople() {
    var t = game.time.elapsed;
    // 助手(左)
    var tossUp = helper.toss > 0;
    glowSprite(HELPER, LILAC, 200, 990, 10, false);
    beam(230, 960, tossUp ? 270 : 260, tossUp ? 880 : 1010, LILAC, 3);
    beam(170, 960, tossUp ? 140 : 150, tossUp ? 890 : 1010, LILAC, 3);
    // 彫刻家(右)とのみ
    var fl = chisel.flash > 0 && Math.floor(chisel.flash * 20) % 2 === 0;
    var col = fl ? WHITE : (chisel.oops > 0 ? PINK : CYAN);
    var sc = chisel.flash > 0 ? 1.18 : 1;
    var bob = Math.sin(t * 3) * 3;
    var art = Math.floor(t * 0.8) % 5 === 0 ? SCULPTOR_B : SCULPTOR;
    glowSprite(art, col, 730, 960 + bob, 10 * sc, false);
    var hitting = chisel.hit > 0 || (holdNote !== null) || demoPress;
    var tipX = hitting ? CHX + 40 : 640, tipY = hitting ? CHY + 4 : 820;
    beam(690, 940 + bob, tipX + 40, tipY + 20, col, 3);
    beam(tipX + 40, tipY + 20, tipX, tipY, GOLD, 4);
    if (holdNote) {
      var sp = game.time.elapsed * 30;
      for (var k = 0; k < 3; k++) beam(CHX + 40, CHY, CHX + 40 + Math.cos(sp + k * 2) * 60, CHY - 30 + Math.sin(sp + k * 2) * 40, WHITE, 1.5);
    }
  }

  function drawChunks() {
    for (var i = 0; i < notes.length; i++) {
      var nt = notes[i];
      if (!nt.tossed) continue;
      if (nt.st === 'done') continue;
      if (nt.st === 'miss' && songT - nt.endT > 0.9) continue;
      var p = chunkPos(nt);
      if (nt.st === 'miss' && nt.res !== 'pass') p = { x: CHX, y: CHY + (songT - nt.endT) * 500 };
      if (p.y > 1150) continue;
      var fl = nt.flash > 0 && Math.floor(nt.flash * 20) % 2 === 0;
      var sz = (nt.hold ? 74 : 40) * (nt.flash > 0 ? 1.3 : 1);
      var col = fl ? WHITE : (nt.st === 'miss' ? PINK : CYAN);
      if (nt.st === 'hold') {
        var prog = clamp((songT - nt.t) / nt.len, 0, 1);
        cube(p.x, p.y, sz * (1 - prog * 0.35), nt.rot, col, 2.5);
        star(p.x, p.y, sz * 0.9 * prog + 10, -nt.rot * 0.5, GOLD, 2);
      } else {
        cube(p.x, p.y, sz, nt.rot, col, nt.hold ? 2.5 : 2);
      }
    }
  }

  function drawRings() {
    for (var i = 0; i < notes.length; i++) {
      var nt = notes[i];
      if (nt.st === 'wait' && nt.tossed) {
        var k = clamp((nt.t - songT) / FLY, 0, 1);
        var entry = running && !over && hitStop <= 0 && !holdNote && Math.abs(nt.t - songT) <= GOOD_W;
        if (k > 0 || entry) ringV(CHX, CHY, (nt.hold ? 90 : 56) + k * 180, entry ? CYAN : nt.hold ? GOLD : WHITE, entry ? 6 : 2, 18);
      }
      if (nt.st === 'hold') {
        var k2 = clamp((nt.t + nt.len - songT) / nt.len, 0, 1);
        ringV(CHX, CHY, 100 + k2 * 150, GOLD, 3, 20);
        var exit = running && !over && hitStop <= 0 && Math.abs(nt.t + nt.len - songT) <= GOOD_W;
        ringV(CHX, CHY, 100, exit ? CYAN : PINK, exit ? 7 : 2, 20);
      }
    }
  }

  function drawPieces() {
    // 仕上げた氷細工: 星(小)と雪の結晶(大)が舞台の縁に並ぶ
    for (var i = 0; i < pieces.length; i++) {
      var pc = pieces[i];
      var tx = 130 + i * 34, ty = 1096;
      var k = clamp(pc.t / 0.45, 0, 1);
      var x = CHX + (tx - CHX) * k, y = CHY + (ty - CHY) * k - Math.sin(k * Math.PI) * 220;
      if (pc.big) flake(x, y, 17 + (1 - k) * 55, pc.rot, WHITE, 2);
      else star(x, y, 15 + (1 - k) * 33, pc.rot, GOLD, 2);
    }
  }

  function drawCrowd() {
    var t = game.time.elapsed;
    var level = (mult - 1) / (MULT_MAX - 1);
    for (var r = 0; r < 3; r++) {
      var y = 1215 + r * 75;
      for (var c = 0; c < 9; c++) {
        var x = 80 + c * 115 + (r % 2) * 55;
        if (x > 1040) continue;
        var seat = (c + r) % 3;
        var up = level > seat / 3 || crowdJoy > 0.25;
        var hop = up ? Math.abs(Math.sin(t * 6 + c)) * 10 * (0.4 + level) : 0;
        var col = r === 0 ? LILAC : CYAN + '99';
        game.draw.sprite(up ? FAN_JOY : FAN, { o: col }, x, y - hop, 9, { anchor: 'center' });
        if (up) { game.draw.line(x - 16, y + 20 - hop, x - 34, y - 30 - hop, col, 2); game.draw.line(x + 16, y + 20 - hop, x + 34, y - 30 - hop, col, 2); }
        else { game.draw.line(x - 16, y + 24, x - 26, y + 44, col, 2); game.draw.line(x + 16, y + 24, x + 26, y + 44, col, 2); }
      }
    }
  }

  function drawLane() {
    // 親指ゾーン: 流れる印(ひし形=押す、長い枠=押し続けて離す)、小節線(型が変わる小節は桃色)、判定の縦線
    beam(40, LANE_Y - 70, W - 40, LANE_Y - 70, LILAC, 1.5);
    beam(40, LANE_Y + 70, W - 40, LANE_Y + 70, LILAC, 1.5);
    beam(HITX, LANE_Y - 90, HITX, LANE_Y + 90, pulse > 0.5 ? WHITE : CYAN, 3);
    for (var b = 0; b < barT.length; b++) {
      var bx = HITX + (barT[b] - songT) * LANE_V;
      if (bx < 40 || bx > W - 40) continue;
      var ch = partChangeAt(b);
      game.draw.line(bx, LANE_Y - 60, bx, LANE_Y + 60, ch ? PINK : LILAC + '88', ch ? 4 : 2);
    }
    for (var i = 0; i < notes.length; i++) {
      var nt = notes[i];
      if (nt.st === 'done' || nt.st === 'miss') continue;
      var x = HITX + (nt.t - songT) * LANE_V;
      if (nt.hold) {
        var x2 = HITX + (nt.t + nt.len - songT) * LANE_V;
        if (x2 < 40 || x > W) continue;
        var xa = nt.st === 'hold' ? HITX : Math.max(40, x);
        path([[xa, LANE_Y - 34], [x2, LANE_Y - 34], [x2, LANE_Y + 34], [xa, LANE_Y + 34]], GOLD, 2.5, true);
        if (nt.st === 'hold') beam(xa, LANE_Y, x2, LANE_Y, GOLD, 4);
      } else {
        if (x < 40 || x > W - 30) continue;
        path([[x, LANE_Y - 34], [x + 30, LANE_Y], [x, LANE_Y + 34], [x - 30, LANE_Y]], WHITE, 2.5, true);
      }
    }
    if (running && !over) {
      var upcoming = notes.find(function(n) { return n.st === 'wait' && Math.abs(n.t - songT) <= GOOD_W; });
      var hint = holdNote ? (Math.abs(holdNote.t + holdNote.len - songT) <= GOOD_W ? 'いま離す' : '押したまま削る') :
        upcoming && hitStop <= 0 ? (upcoming.hold ? 'いま押し続ける' : 'いまタップ') : '氷片が届く拍で押す';
      label(hint, W / 2, LANE_Y - 137, 39, WHITE);
    }
    // 拍の灯(今の小節の拍の数だけ)
    var cb = beatN >= 0 ? beatList[beatN] : { n: 4, i: -1 };
    for (var j = 0; j < cb.n; j++) {
      var lx = W / 2 + (j - (cb.n - 1) / 2) * 180;
      var on = running && j === cb.i;
      ringV(lx, LAMP_Y, j === 0 ? 52 : 40, on ? GOLD : LILAC, on ? 4 : 2, 14);
      if (on) { ringV(lx, LAMP_Y, (j === 0 ? 52 : 40) + 14 + pulse * 16, WHITE, 2, 14); ringV(lx, LAMP_Y, 16, GOLD, 4, 8); }
    }
  }

  function drawScene() {
    drawPlaza();
    drawSign();
    drawCrowd();
    drawPeople();
    drawRings();
    drawChunks();
    drawPieces();
    drawLane();
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, '#000000', 0.18);
  }

  function drawHud() {
    beam(0, 226, W, 226, CYAN, 1.5);
    label('SCORE ' + score, 40, 92, 52, WHITE, 'left');
    label('BEST ' + prevBest, 40, 160, 32, GOLD, 'left');
    var mc = mult >= MULT_MAX ? PINK : (mult >= 4 ? GOLD : CYAN);
    label('x' + mult, W - 50, 120, 84 + (mult >= MULT_MAX ? Math.sin(game.time.elapsed * 12) * 6 : 0), mc, 'right');
    // 歓声の倍率メーター
    for (var i = 0; i < MULT_MAX; i++) {
      var x = 640 + i * 22;
      var on = i < mult;
      game.draw.line(x, 190, x, 190 - 12 - i * 5, on ? mc : LILAC + '55', 8);
    }
    for (var m = 0; m < MISS_MAX; m++) flake(70 + m * 52, 200, 14, 0, m < MISS_MAX - misses ? CYAN : PINK + '66', 1.5);
    var progress = clamp(songT / endT, 0, 1);
    game.draw.line(0, 226, W * progress, 226, GOLD, 5);
  }

  function drawResult(t) {
    var y0 = H * 0.24, hh = H * 0.37;
    game.draw.rect(64, y0, W - 128, hh, INK0, 0.9);
    path([[64, y0], [W - 64, y0], [W - 64, y0 + hh], [64, y0 + hh]], won ? CYAN : PINK, 2.5, true);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 96, won ? GOLD : PINK);
    label('SCORE ' + score, W / 2, H * 0.36, 60, WHITE);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, CYAN);
    label('COMBO x' + maxMult + '   ' + made + ' / ' + notes.length, W / 2, H * 0.45, 46, WHITE);
    label('BONUS x' + bonuses, W / 2, H * 0.495, 40, GOLD);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.545, 58, GOLD);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.545, 42, GOLD);
    if (!won) label('あと' + Math.max(1, notes.length - made) + '個', W / 2, H * 0.21, 60, PINK);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 36, WHITE);
  }

  // ---- ATTRACT: ゴーストが行進の三打(倍率が上がる)→看板が点滅してワルツへ→大きい氷塊を押し続けて離す→最後の一打は遅れてMISSで倍率が戻る ----
  var demo = { t: 0, x: 560, y: 1460, plan: [] };
  var DEMO_LEN = 3.5 + 1.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) {
      initGame(true);
      demo.plan = [];
      for (var i = 0; i < notes.length; i++) {
        var late = i === DEMO_LATE ? 0.13 : 0;
        demo.plan.push({ on: notes[i].t + late, off: notes[i].hold ? notes[i].t + notes[i].len : notes[i].t + late + 0.12, st: 0, hold: notes[i].hold });
      }
    }
    tickWorld(dt);
    var want = false;
    for (var k = 0; k < demo.plan.length; k++) {
      var pl = demo.plan[k];
      if (pl.st === 0 && songT >= pl.on - 0.004 && hitStop <= 0) { pl.st = 1; pressAt(songT, 'ghost'); }
      if (pl.st === 1 && songT >= pl.off - 0.004 && hitStop <= 0) { pl.st = 2; if (pl.hold) releaseAt(songT, 'ghost'); }
      if (pl.st === 1) want = true;
    }
    demoPress = want;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    pulse = Math.max(0, pulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y + (demoPress ? 30 : 0), { press: demoPress, scale: 14 });
      game.draw.rect(0, 0, W, 226, INK0);
      beam(0, 226, W, 226, CYAN, 1.5);
      label(GAME_TITLE, W / 2, 124 + Math.sin(t * 3) * 4, 100, Math.floor(t * 3) % 2 ? CYAN : WHITE);
      label('HI-SCORE ' + game.best, W / 2, 202, 34, GOLD);
      label('x' + mult, W - 60, 300, 70, mult >= 3 ? GOLD : CYAN, 'right');
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.94, 46, WHITE);
      else label('TAP TO START', W / 2, H * 0.94, 42, CYAN);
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
    if (over) {
      outroT -= dt;
      if (hitStop > 0) hitStop -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, maxMult: maxMult, made: made, notes: notes.length, perfect: perfects, good: goods, miss: misses, bonus: bonuses };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 2) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.4, W, 170, INK0, 0.85);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4 + 118, 110, GOLD);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.5, 100, won ? GOLD : PINK);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
