// K-DS-0056v2-fruit-stall-toss-slice.js
// 朝市の拍切り — 加速する太鼓の拍の頭で、果物売りが放り上げた果物が頂点に止まる一瞬に一線を引いて切り分ける。並んで上がる二つは一本の線でまとめて切る
// 操作: 画面を指でなぞると果物包丁が線を引く(線の跡は細い点線)。果物は屋台のおばさんの手から左・中・右の三つの頂点へ放り上がり、拍の頭でちょうど頂点に止まる(頂点の点線の輪が縮み切る瞬間)。その瞬間に果物を横切る線を引けばPERFECT/GOOD。並んで上がる二つは一本の線で両方切ると一筆BONUS。早すぎ・遅すぎで切るとつぶれてMISS、切らずに頂点を過ぎて落とすとMISS(果物の無い所の空振りは罰なし)。太鼓は100→120→144BPMと段階的に速くなる(1小節前から上の太鼓の灯が点滅し、小節の最後の2拍で太鼓の連打が予告)
// 終わり: 前奏1小節+6小節(約14.5秒・果物18個)を終えてMISS 3回以内ならCLEAR(判定点+連続+一筆BONUS+残りのかご)。MISS 4回で果物かごが空になりGAME OVER
// @mechanic: slice
// @theme: fruit_stall_toss_slice
// 世界観: 南国の朝市の果物屋台で、果物売りのおばさんが太鼓の拍ごとに放り上げるマンゴーや竜の実を、店番の少年が果物包丁で頂点の一瞬に切り分けて試食皿に並べていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・切り分けた果物の数・一筆切りの数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 90s 16bit
// @art-direction: wood
var STYLE = { bg: ['#3fa9f5', '#ffd27a'], main: ['#2b1a12', '#ff8a2a', '#2fae5a'], accent: ['#ff3d6e', '#ffe14d'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 空グラデ+遠景の丘とヤシ+中景の市場の日よけ+手前の屋台の3層。暗色の輪郭+ハイライトの大きめキャラ、高彩度
  var SKY = STYLE.bg[0], HAZE = STYLE.bg[1], INK = STYLE.main[0], ORANGE = STYLE.main[1], LEAF = STYLE.main[2];
  var PINK = STYLE.accent[0], SUN = STYLE.accent[1];
  var WHITE = '#ffffff', CREAM = '#fff4d6', WOOD = '#a0582a', WOODL = '#d08848', WOODD = '#6a3418', SAND = '#f0cf8e', SKIN = '#e8a070', RED = '#e8303a';

  var GAME_TITLE = 'FRUIT SNAP';
  var STAGES = [{ bpm: 100, bars: 3 }, { bpm: 120, bars: 2 }, { bpm: 144, bars: 2 }];
  // [拍番号, 頂点の列(0=左 1=中 2=右)]  二つ並びは一本の線で
  var NOTES = [[4, [1]], [6, [0]], [8, [2]], [10, [1]],
    [12, [0]], [13, [1]], [14, [2]], [16, [2]], [17, [1]], [18, [0, 1]],
    [20, [1]], [21, [0]], [22, [2]], [24, [0, 1]], [26, [1, 2]]];
  var DEMO_STAGES = [{ bpm: 100, bars: 1 }, { bpm: 120, bars: 1 }];
  var DEMO_NOTES = [[2, [1]], [4, [0, 1]], [6, [2]]];
  var LEAD = 0.06;
  var RISE = 0.7;                         // 手から頂点までの秒数(どのテンポでも同じ)
  var PERFECT_W = 0.065, GOOD_W = 0.13, OFF_W = 0.26;
  var READY_T = 0.8;
  var TIME_LIMIT = 15;                    // 曲は約14.5秒。放置でも READY 0.8 + 14.5 + 余韻 2.4 ≒ 18秒で終わる
  var MISS_MAX = 4;
  var COLS = [250, 540, 830];
  var APEX_Y = 700;
  var HAND_X = 540, HAND_Y = 1190;
  var FR = 62, HIT_R = 84;
  var LAMP_Y = 1730;

  // ---- スプライト(暗い輪郭+左上のハイライト) ----
  var VENDOR_A = [
    '...kkkkkk...',
    '..krryrryrk.',
    '..krrrrrrrk.',
    '..kssssssk..',
    '..ksessesk..',
    '..kssssssk..',
    '...ksmmsk...',
    '..kggaaggk..',
    '.kgggaagggk.',
    'ksgg.aa.ggsk',
    'ks..kaak..sk',
    '....kaak....',
    '...kbbbbk...',
    '...kbbbbk...',
    '...kb..bk...',
    '...kk..kk...'
  ];
  var VENDOR_B = [
    'ks.kkkkkk.sk',
    'ksgkrryrkgsk',
    '.kgkrrrrkgk.',
    '..kssssssk..',
    '..ksessesk..',
    '..kssssssk..',
    '...ksoosk...',
    '..kggaaggk..',
    '..kggaaggk..',
    '...kgaagk...',
    '....kaak....',
    '....kaak....',
    '...kbbbbk...',
    '...kbbbbk...',
    '...kb..bk...',
    '...kk..kk...'
  ];
  var VENDOR_OOPS = [
    '...kkkkkk...',
    '..krryrryrk.',
    '..krrrrrrrk.',
    '..kssssssk..',
    '..ksossosk..',
    '..kssssssk..',
    '...kssssk...',
    '..kggaaggk..',
    '.kgggaagggk.',
    'kgggkaakgggk',
    'ks..kaak..sk',
    '....kaak....',
    '...kbbbbk...',
    '...kbbbbk...',
    '...kb..bk...',
    '...kk..kk...'
  ];
  var VEN_PAL = { k: INK, r: RED, y: SUN, s: SKIN, e: INK, m: PINK, o: INK, g: LEAF, a: CREAM, b: '#3a5ac8' };
  var FLASH_PAL = { k: WHITE, r: WHITE, y: WHITE, s: WHITE, e: WHITE, m: WHITE, o: WHITE, g: WHITE, a: WHITE, b: WHITE };
  var BOY_A = [
    '..kkkkkk..',
    '.kccccccck',
    'kccccccckk',
    '.kssssssk.',
    '.ksesseskk',
    '.kssssssk.',
    '..ksmmsk..',
    '.kwwwwwwk.',
    'kswwwwwwsk',
    '.kwwwwwwk.',
    '..knnnnk..',
    '..kn..nk..',
    '..kk..kk..'
  ];
  var BOY_JOY = [
    'k.kkkkkk.k',
    'kskcccccks',
    '.kccccccck',
    '.kssssssk.',
    '.ksesseskk',
    '.kssssssk.',
    '..ksoosk..',
    '.kwwwwwwk.',
    '.kwwwwwwk.',
    '.kwwwwwwk.',
    '..knnnnk..',
    '..kn..nk..',
    '..kk..kk..'
  ];
  var BOY_PAL = { k: INK, c: ORANGE, s: SKIN, e: INK, m: PINK, o: INK, w: WHITE, n: '#2a7a4a' };
  var DRUMMER_A = [
    '..kkkk..',
    '.kssssk.',
    '.ksesek.',
    '.kssssk.',
    'kyyyyyyk',
    'ksyyyysk',
    '.s....s.',
    'kddddddk',
    'kdwwwwdk',
    '.kddddk.'
  ];
  var DRUMMER_B = [
    '..kkkk..',
    '.kssssk.',
    '.ksesek.',
    '.kssssk.',
    'kyyyyyyk',
    '.kyyyyk.',
    'ks....sk',
    'kddddddk',
    'kdwwwwdk',
    '.kddddk.'
  ];
  var DRUM_PAL = { k: INK, s: '#c07a4a', e: INK, y: SUN, d: WOOD, w: CREAM };
  var KNIFE = [
    '.........ww',
    '........wwg',
    '.......wwg.',
    '......wwg..',
    '.....wwg...',
    '....kkg....',
    '...bbk.....',
    '..bbb......',
    '.bbb.......',
    '.bb........'
  ];
  var KNIFE_PAL = { w: '#e8eef6', g: '#8a96a8', k: INK, b: WOODL };
  var HALF = [
    'kffffffffffk',
    'kffsfffsfffk',
    '.krffffffrk.',
    '..krrrrrrk..',
    '...kkkkkk...'
  ];
  var LEAF_SPR = ['..gg', '.gg.', 'gg..', 'k...'];
  var KINDS = [
    { body: '#ffb020', hi: '#ffe070', rim: '#ff7a1a', half: { k: INK, f: '#ffd040', s: '#ffb020', r: '#ff8a2a' } },   // マンゴー
    { body: '#ff3d9e', hi: '#ff9ad0', rim: '#c81a6a', half: { k: INK, f: '#ffffff', s: INK, r: '#ff3d9e' } },        // 竜の実
    { body: '#2fae5a', hi: '#8ee69a', rim: '#1a6a30', half: { k: INK, f: '#ff4a5a', s: INK, r: '#2f9e4a' } }         // 小玉すいか
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bt, bstage, stageBeat, nBeats, endT, fruits, running, songT, schedB, beatN, readyT, realT, hitStop;
  var stroke, trail, halves, ven, boy, drumHit, beatPulse, stageNow, stageFlash;
  var score, combo, maxCombo, perfects, goods, misses, cuts, twins, over, won, outroT, prevBest;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function buildSong(stages, notes) {
    bt = []; bstage = []; stageBeat = [];
    var t = 0, n = 0;
    for (var s = 0; s < stages.length; s++) {
      stageBeat.push(n);
      var spb = 60 / stages[s].bpm;
      for (var k = 0; k < stages[s].bars * 4; k++) { bt.push(t); bstage.push(s); t += spb; n++; }
    }
    bt.push(t); bstage.push(stages.length - 1);
    nBeats = n; endT = t;
    fruits = [];
    for (var i = 0; i < notes.length; i++) {
      var b = notes[i][0], cols = notes[i][1];
      for (var c = 0; c < cols.length; c++) {
        fruits.push({ b: b, col: cols[c], grp: i, twin: cols.length > 1, apexT: bt[b], t0: bt[b] - RISE, kind: (b + cols[c]) % 3,
          tossed: false, st: 'wait', res: '', endT: 0, flash: 0, x0: HAND_X + (c - (cols.length - 1) / 2) * 40 });
      }
    }
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong(demoMode ? DEMO_STAGES : STAGES, demoMode ? DEMO_NOTES : NOTES);
    running = demoMode; songT = demoMode ? -0.2 : 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    stroke = null; trail = []; halves = [];
    ven = { tossT: 0, oops: 0, flash: 0, joy: 0 };
    boy = { joy: 0 };
    drumHit = 0; beatPulse = 0; stageNow = 0; stageFlash = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; cuts = 0; twins = 0;
    over = false; won = false; outroT = 0; prevBest = game.best;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function spbAt(n) { return bt[Math.min(n + 1, nBeats)] - bt[Math.min(n, nBeats - 1)]; }
  function isStageStart(n) { for (var i = 1; i < stageBeat.length; i++) if (stageBeat[i] === n) return i; return 0; }
  function nextStageIn(n) {   // 次の段の頭まであと何拍か(無ければ 99)
    for (var i = 1; i < stageBeat.length; i++) if (stageBeat[i] > n) return stageBeat[i] - n;
    return 99;
  }

  // ---- 伴奏(オリジナル、ハ長調ペンタの跳ねる市場の歌。スチールパン風の三角波+低い太鼓+シェイカー) ----
  var MEL = [['E5', 'G5'], ['A5', 'G5'], ['E5', 'D5'], ['C5', 'R'],
    ['D5', 'E5'], ['G5', 'E5'], ['D5', 'C5'], ['A4', 'R'],
    ['C5', 'E5'], ['G5', 'A5'], ['C6', 'A5'], ['G5', 'R'],
    ['A5', 'G5'], ['E5', 'D5'], ['C5', 'D5'], ['C5', 'R']];
  var ROOT = ['C3', 'G2', 'F2', 'G2'], FIFTH = ['G3', 'D3', 'C3', 'D3'];
  function playBeat(n) {
    if (demoMode) return;
    var bpm = 60 / spbAt(n);
    var bar = Math.floor(n / 4), i = n % 4;
    var intro = bar === 0;
    var m = MEL[n % 16];
    var mel = intro ? [['R', 1]] : [[m[0], 0.5], [m[1], 0.5]];
    game.audio.melody(mel, { tempo: bpm, wave: 'triangle', volume: 0.06,
      bass: [[i % 2 === 0 ? ROOT[bar % 4] : FIFTH[bar % 4], 0.5], ['R', 0.5]], bassWave: 'triangle', bassVolume: 0.13 });
    // 低い太鼓(拍の頭)とシェイカー(裏)
    game.audio.melody([[i === 0 ? 98 : 131, 0.25], ['R', 0.25], [3200, 0.08], ['R', 0.42]], { tempo: bpm, wave: 'sine', volume: i === 0 ? 0.16 : 0.1 });
    // 段が変わる直前の2拍は太鼓の連打で予告
    var left = nextStageIn(n);
    if (left <= 2) game.audio.melody([[196, 0.25], [247, 0.25], [294, 0.25], [392, 0.25]], { tempo: bpm, wave: 'square', volume: 0.04 });
  }

  // ---- 拍クロック(1本だけ。段ごとに1拍の長さが縮む) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < nBeats && songT >= bt[schedB] - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < nBeats && songT >= bt[beatN + 1]) { beatN++; onBeat(beatN); }
    for (var i = 0; i < fruits.length; i++) {
      var f = fruits[i];
      if (!f.tossed && songT >= f.t0) {
        f.tossed = true; ven.tossT = 0.22;
        sfx(520, 0.08, { wave: 'triangle', volume: 0.05, slide: 380 });
      }
      if (f.st === 'wait' && f.tossed && songT > f.apexT + OFF_W) {
        missFruit(f, 'drop');
        if (over || hitStop > 0) return;
      }
    }
    if (songT >= endT + 0.2) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  function onBeat(n) {
    beatPulse = 1; drumHit = 0.16;
    var s = isStageStart(n);
    if (s > 0) {
      stageNow = s; stageFlash = 1;
      var bpm = Math.round(60 / spbAt(n));
      game.fx.popup('► ' + bpm + ' ◄', W / 2, 520, { color: SUN, size: 72 });
      if (!demoMode) game.audio.play('se_powerup', 0.4);
    }
  }

  // ---- 果物の位置(放物線: 手→頂点で減速、頂点から落ちる) ----
  function fruitPos(f) {
    var cx = COLS[f.col];
    var u = (songT - f.t0) / RISE;
    if (u <= 1) {
      var k = Math.max(0, u);
      return { x: f.x0 + (cx - f.x0) * k, y: HAND_Y + (APEX_Y - HAND_Y) * (1 - (1 - k) * (1 - k)) };
    }
    var v = u - 1;
    return { x: cx + (cx - f.x0) * v * 0.4, y: APEX_Y + (HAND_Y - APEX_Y) * v * v * 1.3 };
  }

  function segDist(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
    var t = l2 > 0 ? clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1) : 0;
    var dx = ax + vx * t - px, dy = ay + vy * t - py;
    return Math.sqrt(dx * dx + dy * dy);
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function strokeStart(x, y, id) {
    stroke = { id: id, lx: x, ly: y, len: 0, hits: [], grp: -1 };
    trail.push({ x: x, y: y, t: 0 });
  }
  function strokeMove(x, y) {
    if (!stroke) return;
    var ax = stroke.lx, ay = stroke.ly;
    var dx = x - ax, dy = y - ay, seg = Math.sqrt(dx * dx + dy * dy);
    stroke.len += seg;
    if (seg > 2) {
      var steps = Math.max(1, Math.floor(seg / 30));
      for (var s = 1; s <= steps; s++) trail.push({ x: ax + dx * s / steps, y: ay + dy * s / steps, t: 0 });
    }
    if (seg > 2 && running && !over && hitStop <= 0) {
      for (var i = 0; i < fruits.length; i++) {
        var f = fruits[i];
        if (f.st !== 'wait' || !f.tossed) continue;
        var d = songT - f.apexT;
        if (Math.abs(d) > OFF_W) continue;
        var p = fruitPos(f);
        if (segDist(p.x, p.y, ax, ay, x, y) <= HIT_R) judgeCut(f, d, p);
        if (!stroke) return;
        if (over || hitStop > 0) break;
      }
    }
    stroke.lx = x; stroke.ly = y;
  }
  function strokeEnd(x, y) {
    if (!stroke) return;
    strokeMove(x, y);
    var cut = stroke && stroke.hits.length > 0;
    stroke = null;
    return cut;
  }

  function judgeCut(f, d, p) {
    var ad = Math.abs(d);
    if (ad > GOOD_W) { missFruit(f, d < 0 ? 'early' : 'late'); return; }
    var w = ad <= PERFECT_W ? 'PERFECT' : 'GOOD';
    f.st = 'cut'; f.res = w; f.endT = songT;
    cuts++; combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += (w === 'PERFECT' ? 100 : 60) + combo * 10 + stageNow * 20;
    halves.push({ x: p.x, y: p.y, vy: -500, sep: 0, kind: f.kind, t: 0 });
    boy.joy = 0.4; ven.joy = 0.3;
    if (demoMode) game.fx.popup(w, p.x, p.y - 130, { color: w === 'PERFECT' ? SUN : WHITE, size: 52 });
    else game.feedback.good(p.x, p.y - 130, { text: w, color: w === 'PERFECT' ? SUN : WHITE, size: w === 'PERFECT' ? 56 : 46, count: 12 });
    game.fx.burst(p.x, p.y, { color: KINDS[f.kind].half.f, count: 8, speed: 220 });
    sfx(1760, 0.04, { wave: 'square', volume: 0.06 });
    sfx(880, 0.06, { wave: 'triangle', volume: 0.05, slide: 600 });
    if (stroke) {
      stroke.hits.push(f);
      var prev = stroke.hits.length >= 2 ? stroke.hits[stroke.hits.length - 2] : null;
      if (f.twin && prev && prev.grp === f.grp) {
        twins++; score += 150;
        game.fx.popup('BONUS', (COLS[f.col] + COLS[prev.col]) / 2, APEX_Y - 230, { color: PINK, size: 66 });
        game.fx.burst(p.x, p.y, { color: SUN, count: 18, speed: 420 });
        if (!demoMode) game.audio.play('se_milestone', 0.4);
      }
    }
    if (!demoMode && combo > 0 && combo % 8 === 0) {
      game.fx.popup(combo + ' COMBO', W / 2, 400, { color: SUN, size: 70 });
      game.audio.play('se_milestone', 0.5);
    }
  }

  function missFruit(f, why) {
    var p = fruitPos(f);
    f.st = 'miss'; f.res = why; f.endT = songT; f.flash = 0.45;
    misses++; combo = 0;
    hitStop = 0.32; ven.oops = 0.9; ven.flash = 0.35;
    var txt = 'MISS';
    if (why === 'drop') sfx(90, 0.22, { wave: 'sine', volume: 0.1, slide: -30 });
    else sfx(160, 0.2, { wave: 'sawtooth', volume: 0.05, slide: -60 });
    if (demoMode) { game.fx.popup(txt, p.x, p.y - 140, { color: PINK, size: 60 }); game.fx.shake(5, 0.2); }
    else game.feedback.bad(p.x, p.y - 140, { text: txt, shake: 10, flashColor: WHITE });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.4; running = false; stroke = null;
    if (ok) {
      score += (MISS_MAX - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(140 + i * 135, 520 + (i % 3) * 180, { color: [SUN, PINK, ORANGE, LEAF][i % 4], count: 18, speed: 440 });
      game.fx.flash(SUN, 0.25);
    } else {
      game.audio.play('se_failure', 0.5);
    }
    if (ok && score > prevBest && prevBest > 0) {
      game.fx.popup('NEW RECORD', W / 2, 600, { color: SUN, size: 80 });
      game.audio.play('se_milestone', 0.6);
    }
  }

  function tickWorld(dt) {
    if (ven.flash > 0) ven.flash -= dt;
    for (var q = trail.length - 1; q >= 0; q--) { trail[q].t += dt; if (trail[q].t > 0.28) trail.splice(q, 1); }
    if (hitStop > 0) { hitStop -= dt; return; }
    if (ven.tossT > 0) ven.tossT -= dt;
    if (ven.oops > 0) ven.oops -= dt;
    if (ven.joy > 0) ven.joy -= dt;
    if (boy.joy > 0) boy.joy -= dt;
    if (drumHit > 0) drumHit -= dt;
    if (stageFlash > 0) stageFlash = Math.max(0, stageFlash - dt * 1.5);
    for (var i = 0; i < fruits.length; i++) if (fruits[i].flash > 0) fruits[i].flash -= dt;
    for (var h = halves.length - 1; h >= 0; h--) {
      var hv = halves[h];
      hv.t += dt; hv.vy += 2400 * dt; hv.y += hv.vy * dt; hv.sep = Math.min(70, hv.sep + 320 * dt);
      if (hv.y > 1420) halves.splice(h, 1);
    }
    stepPlay(dt);
  }

  // ---- 入力: なぞる=包丁の線 ----
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || over || stroke || y < 230) return;
    strokeStart(x, y, id);
    if (readyT <= 0) game.audio.tone(2400, 0.02, { wave: 'square', volume: 0.025 });
  });
  game.onMove(function(x, y, id) {
    if (state !== S.PLAYING || !stroke || stroke.id !== id) return;
    var was = stroke.len;
    strokeMove(x, y);
    // 包丁が風を切る音(一筆に1回)
    if (stroke && was < 120 && stroke.len >= 120 && readyT <= 0) game.audio.tone(1300, 0.05, { wave: 'triangle', volume: 0.025, slide: -700 });
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !stroke || stroke.id !== id) return;
    var hit = strokeEnd(x, y);
    // 何も切らずに包丁を引いた時は小さく刃を返す音
    if (!hit && readyT <= 0 && !over) game.audio.tone(700, 0.03, { wave: 'square', volume: 0.015 });
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: INK, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function dashRing(x, y, r, col, w) {
    for (var i = 0; i < 16; i++) {
      var a1 = i / 16 * Math.PI * 2, a2 = (i + 0.55) / 16 * Math.PI * 2;
      game.draw.line(x + Math.cos(a1) * r, y + Math.sin(a1) * r, x + Math.cos(a2) * r, y + Math.sin(a2) * r, col, w);
    }
  }
  function palm(x, base, h, sway) {
    var sx = x + sway * 30;
    game.draw.line(x, base, x + sway * 10, base - h * 0.5, '#5a3a20', 16);
    game.draw.line(x + sway * 10, base - h * 0.5, sx, base - h, '#5a3a20', 14);
    for (var i = 0; i < 6; i++) {
      var a = -Math.PI / 2 + (i - 2.5) * 0.55 + sway * 0.2;
      var ex = sx + Math.cos(a) * 130, ey = base - h + Math.sin(a) * 60 + 50;
      game.draw.line(sx, base - h, ex, ey, '#1f7a44', 14);
      game.draw.line(sx, base - h - 4, ex, ey - 4, '#3fb064', 5);
    }
  }

  function drawWorld() {
    var t = game.time.elapsed;
    // 第0層: 空と朝の太陽
    game.draw.gradient(230, 960, [[0, SKY], [0.6, '#9fe0ff'], [1, HAZE]]);
    game.draw.circle(860, 400, 120, SUN, 0.18);
    game.draw.circle(860, 400, 78, SUN, 0.4);
    game.draw.circle(860, 400, 56, '#fff6b0');
    for (var c = 0; c < 3; c++) {
      var cx = ((c * 420 + t * 18) % 1400) - 160;
      game.draw.circle(cx, 330 + c * 60, 46, WHITE, 0.8); game.draw.circle(cx + 50, 320 + c * 60, 56, WHITE, 0.8); game.draw.circle(cx + 110, 335 + c * 60, 40, WHITE, 0.8);
    }
    // 第1層: 遠い丘とヤシ
    for (var hx = 0; hx < 7; hx++) game.draw.circle(hx * 190 - 40, 900, 170 - (hx % 2) * 40, hx % 2 ? '#4fb07e' : '#3e9a6e');
    var sw = Math.sin(t * 1.3);
    palm(110, 900, 300, sw); palm(980, 900, 340, -sw * 0.8); palm(720, 900, 220, sw * 0.6);
    // 第2層: 市場の日よけの列
    game.draw.rect(0, 880, W, 90, '#c06a3a');
    for (var a = 0; a < 9; a++) {
      var ax = a * 130 - 20;
      var cA = a % 2 ? '#ff5a4a' : '#3f8ad8';
      for (var st = 0; st < 4; st++) game.draw.rect(ax + st * 30, 860, 30, 40, st % 2 ? WHITE : cA);
      for (var sc = 0; sc < 4; sc++) game.draw.circle(ax + 15 + sc * 30, 900, 15, sc % 2 ? WHITE : cA);
      if (a % 3 === 1) { for (var bn = 0; bn < 3; bn++) game.draw.rect(ax + 40 + bn * 14, 920, 10, 34, SUN); game.draw.rect(ax + 38, 916, 46, 8, '#8a6a20'); }
    }
    // 地面(朝市の石畳)
    game.draw.gradient(960, 1330, [[0, SAND], [1, '#d8a868']]);
    for (var p = 0; p < 16; p++) game.draw.rect((p * 151) % 1040, 1000 + (p * 83) % 300, 60, 8, '#c8945a', 0.6);
  }

  function drawStall() {
    // 屋台の柱と屋根の縁
    game.draw.rect(40, 1000, 24, 340, WOODD); game.draw.rect(40, 1000, 8, 340, WOODL);
    game.draw.rect(1016, 1000, 24, 340, WOODD); game.draw.rect(1016, 1000, 8, 340, WOODL);
    // 台(手前)
    game.draw.rect(0, 1330, W, 110, WOOD);
    game.draw.rect(0, 1330, W, 12, WOODL);
    game.draw.rect(0, 1430, W, 10, WOODD);
    // 果物かご(左右)= 残りのかご(MISSで空く)
    for (var k = 0; k < 2; k++) {
      var bx = k === 0 ? 270 : 810;
      game.draw.rect(bx - 90, 1300, 180, 60, '#b07a3a');
      for (var r = 0; r < 4; r++) game.draw.rect(bx - 90, 1306 + r * 14, 180, 4, '#7a4a1a');
      var lives = MISS_MAX - misses;
      for (var j = 0; j < 2; j++) {
        if (k * 2 + j < lives) {
          var kd = KINDS[(k * 2 + j) % 3];
          game.draw.circle(bx - 36 + j * 72, 1290, 36, INK);
          game.draw.circle(bx - 36 + j * 72, 1290, 31, kd.body);
          game.draw.circle(bx - 46 + j * 72, 1279, 10, kd.hi);
        }
      }
    }
  }

  function drawFruit(f) {
    if (!f.tossed) return;
    if (f.st === 'cut') return;
    var p = fruitPos(f);
    if (f.st === 'miss' && (songT - f.endT > 1.2 || p.y > 1320)) return;
    var kd = KINDS[f.kind];
    var sc = f.flash > 0 ? 1.3 : 1;
    var r = FR * sc;
    if (f.st === 'miss' && f.res !== 'drop') {
      // つぶれた果物(白フラッシュ+横に潰れた形)
      var fl = f.flash > 0 && Math.floor(f.flash * 20) % 2 === 0;
      game.draw.rect(p.x - r - 6, p.y - r * 0.45 - 6, r * 2 + 12, r * 0.9 + 12, INK);
      game.draw.rect(p.x - r, p.y - r * 0.45, r * 2, r * 0.9, fl ? WHITE : kd.half.f);
      game.draw.rect(p.x - r, p.y - r * 0.45, r * 2, 10, fl ? WHITE : kd.rim);
      return;
    }
    var fw = f.flash > 0 && Math.floor(f.flash * 20) % 2 === 0;
    game.draw.circle(p.x + 10, p.y + 12, r, INK, 0.25);
    game.draw.circle(p.x, p.y, r + 6, INK);
    game.draw.circle(p.x, p.y, r, fw ? WHITE : kd.body);
    if (f.kind === 1) {   // 竜の実のうろこ
      for (var s = 0; s < 5; s++) {
        var a = s / 5 * Math.PI * 2 + 0.3;
        game.draw.line(p.x + Math.cos(a) * r * 0.5, p.y + Math.sin(a) * r * 0.5, p.x + Math.cos(a) * (r + 18), p.y + Math.sin(a) * (r + 18), LEAF, 8);
      }
    } else if (f.kind === 2) {   // すいかの縞
      for (var z = -2; z <= 2; z++) game.draw.line(p.x + z * 22, p.y - r * 0.85 + Math.abs(z) * 8, p.x + z * 22, p.y + r * 0.85 - Math.abs(z) * 8, '#1a6a30', 8);
    } else {
      game.draw.circle(p.x + r * 0.3, p.y + r * 0.25, r * 0.45, '#ff5a3a', 0.5);
    }
    game.draw.circle(p.x - r * 0.35, p.y - r * 0.35, r * 0.28, kd.hi);
    game.draw.circle(p.x - r * 0.42, p.y - r * 0.42, r * 0.1, WHITE);
    game.draw.sprite(LEAF_SPR, { g: LEAF, k: INK }, p.x + 10, p.y - r - 14, 9, { anchor: 'center' });
  }

  function drawRings() {
    // 頂点の点線の輪 = 拍の頭へ縮む(縮み切った瞬間が切りどき)
    for (var i = 0; i < fruits.length; i++) {
      var f = fruits[i];
      if (f.st !== 'wait' || songT < f.t0 - 0.05) continue;
      var k = clamp((f.apexT - songT) / RISE, 0, 1);
      var cx = COLS[f.col];
      var cutNow = running && !over && hitStop <= 0 && Math.abs(songT - f.apexT) <= GOOD_W;
      var col = cutNow ? SUN : f.twin ? PINK : WHITE;
      game.draw.circle(cx, APEX_Y, FR + 8, col, 0.12);
      dashRing(cx, APEX_Y, FR + 14 + k * 170, col, 7);
      if (cutNow) dashRing(cx, APEX_Y, FR + 14, SUN, 11);
    }
    if (running && !over) label('輪が光ったら果物を横切る', W / 2, APEX_Y - 226, 37, WHITE);
    // 二つ並びは一本の線で: 二つの頂点を結ぶ点線
    for (var j = 0; j + 1 < fruits.length; j++) {
      var a = fruits[j], b = fruits[j + 1];
      if (!a.twin || a.grp !== b.grp || a.st !== 'wait' || b.st !== 'wait' || songT < a.t0) continue;
      var x1 = COLS[a.col], x2 = COLS[b.col];
      for (var d = x1 + 70; d < x2 - 70; d += 40) game.draw.line(d, APEX_Y, d + 20, APEX_Y, PINK, 6);
    }
  }

  function drawHalves() {
    for (var i = 0; i < halves.length; i++) {
      var h = halves[i], kd = KINDS[h.kind];
      game.draw.sprite(HALF, kd.half, h.x - h.sep * 0.6, h.y - h.sep * 0.3, 11, { anchor: 'center', flipY: true });
      game.draw.sprite(HALF, kd.half, h.x + h.sep * 0.6, h.y + h.sep * 0.3, 11, { anchor: 'center' });
    }
  }

  function drawPeople() {
    var t = game.time.elapsed;
    var bob = Math.sin(t * 4) * 4;
    var spr = ven.oops > 0 ? VENDOR_OOPS : (ven.tossT > 0 ? VENDOR_B : VENDOR_A);
    var vs = ven.flash > 0 ? 1.15 : 1;
    game.draw.sprite(spr, ven.flash > 0 && Math.floor(ven.flash * 20) % 2 === 0 ? FLASH_PAL : VEN_PAL, HAND_X, 1240 + bob - (ven.joy > 0 ? 14 : 0), 12 * vs, { anchor: 'center' });
    // 太鼓の子(左)
    game.draw.sprite(drumHit > 0 ? DRUMMER_B : DRUMMER_A, DRUM_PAL, 150, 1262, 11, { anchor: 'center' });
    if (drumHit > 0) { game.draw.line(110, 1300, 80, 1280, SUN, 5); game.draw.line(190, 1300, 220, 1280, SUN, 5); }
    // 店番の少年(右)
    game.draw.sprite(boy.joy > 0 ? BOY_JOY : BOY_A, BOY_PAL, 930, 1262 - (boy.joy > 0 ? 18 : 0) + Math.sin(t * 3 + 1) * 3, 11, { anchor: 'center' });
  }

  function drawTrail() {
    for (var i = 1; i < trail.length; i++) {
      if (i % 2) continue;
      var a = trail[i - 1], b = trail[i];
      var al = 1 - b.t / 0.28;
      game.draw.line(a.x, a.y, b.x, b.y, CREAM, 6 * al + 1);
    }
  }
  function drawKnife(x, y) { game.draw.sprite(KNIFE, KNIFE_PAL, x - 26, y + 34, 9, { anchor: 'center' }); }

  function drawThumb() {
    // 親指ゾーン: 屋台の前板+試食皿(切った数)+拍の灯
    game.draw.gradient(1440, H, [[0, '#ffcf7a'], [1, '#e89a4a']]);
    for (var s = 0; s < 12; s++) game.draw.rect(s * 90, 1440, 45, 28, s % 2 ? RED : WHITE);
    var total = fruits.length;
    game.draw.rect(70, 1500, W - 140, 120, '#2f8a4a');
    game.draw.rect(70, 1500, W - 140, 10, '#6fd08a');
    for (var i = 0; i < total; i++) {
      var col = i % 9, row = Math.floor(i / 9);
      var x = 140 + col * 100, y = 1540 + row * 52;
      if (i < cuts) game.draw.sprite(HALF, KINDS[i % 3].half, x, y, 6, { anchor: 'center' });
      else game.draw.circle(x, y, 14, '#1f6a34');
    }
    // 拍の灯(4つ=1小節、今の拍が光る)+次の段の予告
    var cur = beatN < 0 ? -1 : beatN % 4;
    var warn = beatN >= 0 && nextStageIn(beatN) <= 4 && nextStageIn(beatN) > 0;
    for (var b = 0; b < 4; b++) {
      var lx = 240 + b * 200;
      var on = running && b === cur;
      game.draw.circle(lx + 6, LAMP_Y + 8, 58, '#8a4a1a', 0.5);
      game.draw.circle(lx, LAMP_Y, 58, INK);
      game.draw.circle(lx, LAMP_Y, 48, on ? (warn ? PINK : SUN) : '#a8682a');
      game.draw.circle(lx - 16, LAMP_Y - 16, 12, WHITE, on ? 0.9 : 0.3);
      if (on) dashRing(lx, LAMP_Y, 70 + beatPulse * 18, WHITE, 5);
    }
    // 拍の進み(棒が灯から灯へ)
    if (running && beatN >= 0 && beatN < nBeats) {
      var frac = clamp((songT - bt[beatN]) / spbAt(beatN), 0, 1);
      var px = 240 + (cur + frac) * 200;
      game.draw.rect(px - 5, LAMP_Y + 76, 10, 40, INK);
    }
  }

  function drawScene() {
    drawWorld();
    drawStall();
    drawPeople();
    drawRings();
    for (var i = 0; i < fruits.length; i++) drawFruit(fruits[i]);
    drawHalves();
    drawTrail();
    drawThumb();
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, '#000000', 0.05);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, INK);
    game.draw.rect(0, 222, W, 8, '#5a3a20');
    label('SCORE ' + score, 40, 92, 52, WHITE, 'left');
    label('BEST ' + prevBest, 40, 160, 32, SUN, 'left');
    // 速さの段(太鼓3つ)。次の段は1小節前から点滅
    var nextIn = beatN >= 0 ? nextStageIn(beatN) : 99;
    for (var s = 0; s < 3; s++) {
      var x = 640 + s * 90, lit = s <= stageNow;
      var blink = s === stageNow + 1 && nextIn <= 4 && Math.floor(game.time.elapsed * 8) % 2 === 0;
      game.draw.rect(x - 32, 60, 64, 54, INK);
      game.draw.rect(x - 28, 64, 56, 46, lit || blink ? (blink ? PINK : ORANGE) : '#4a2a14');
      game.draw.rect(x - 28, 64, 56, 10, lit || blink ? CREAM : '#6a4a2a');
      if (s === stageNow && stageFlash > 0) game.draw.circle(x, 87, 50 + stageFlash * 30, SUN, stageFlash * 0.4);
    }
    for (var i = 0; i < MISS_MAX; i++) {
      var kd = KINDS[i % 3], on = i < MISS_MAX - misses;
      game.draw.circle(660 + i * 90, 170, 26, INK);
      game.draw.circle(660 + i * 90, 170, 21, on ? kd.body : '#4a3a30');
    }
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 222, W * progress, 8, SUN);
  }

  function drawResult(t) {
    var y0 = H * 0.24, hh = H * 0.37;
    game.draw.rect(64, y0, W - 128, hh, INK, 0.92);
    game.draw.rect(64, y0, W - 128, 8, won ? SUN : PINK);
    game.draw.rect(64, y0 + hh - 8, W - 128, 8, ORANGE);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 96, won ? SUN : PINK);
    label('SCORE ' + score, W / 2, H * 0.36, 60, WHITE);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, CREAM);
    label(cuts + ' / ' + fruits.length, W / 2, H * 0.45, 54, WHITE);
    label('BONUS x' + twins + '   COMBO ' + maxCombo, W / 2, H * 0.495, 38, SUN);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.545, 58, SUN);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.545, 42, SUN);
    if (!won) label('あと' + Math.max(1, fruits.length - cuts) + '個', W / 2, H * 0.21, 60, PINK);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 36, WHITE);
  }

  // ---- ATTRACT: ゴーストが頂点の一瞬に一本、二つ並びを一本でまとめて、最後は遅れて切ってつぶすMISS ----
  var demo = { t: 0, x: 540, y: 1100, press: false, plan: [] };
  var DEMO_LEN = 4.4 + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) {
      initGame(true);
      demo.plan = [];
      for (var i = 0; i < DEMO_NOTES.length; i++) {
        var b = DEMO_NOTES[i][0], cols = DEMO_NOTES[i][1];
        var late = i === DEMO_NOTES.length - 1 ? 0.24 : 0;
        var xl = COLS[cols[0]] - 170, xr = COLS[cols[cols.length - 1]] + 170;
        demo.plan.push({ t: bt[b] + late, x1: xl, x2: xr, y1: APEX_Y + 50, y2: APEX_Y - 40, dur: 0.16, st: 0 });
      }
    }
    tickWorld(dt);
    if (hitStop > 0) return;
    demo.press = false;
    var aim = null;
    for (var k = 0; k < demo.plan.length; k++) if (demo.plan[k].st < 2) { aim = demo.plan[k]; break; }
    if (!aim) { demo.x += (540 - demo.x) * Math.min(1, dt * 4); demo.y += (1150 - demo.y) * Math.min(1, dt * 4); return; }
    var u = (songT - (aim.t - aim.dur / 2)) / aim.dur;
    if (u < 0) {
      demo.x += (aim.x1 - demo.x) * Math.min(1, dt * 8); demo.y += (aim.y1 - demo.y) * Math.min(1, dt * 8);
      return;
    }
    var k2 = clamp(u, 0, 1);
    var gx = aim.x1 + (aim.x2 - aim.x1) * k2, gy = aim.y1 + (aim.y2 - aim.y1) * k2;
    if (aim.st === 0) { aim.st = 1; strokeStart(demo.x, demo.y); }
    demo.x = gx; demo.y = gy; demo.press = true;
    strokeMove(gx, gy);
    if (u >= 1) { aim.st = 2; strokeEnd(gx, gy); demo.press = false; }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      if (demo.press) drawKnife(demo.x, demo.y);
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 14 });
      game.draw.rect(0, 0, W, 230, INK);
      game.draw.rect(0, 222, W, 8, '#5a3a20');
      label(GAME_TITLE, W / 2, 124 + Math.sin(t * 3) * 4, 100, Math.floor(t * 3) % 2 ? SUN : ORANGE);
      label('HI-SCORE ' + game.best, W / 2, 202, 34, CREAM);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.94, 46, WHITE);
      else label('TAP TO START', W / 2, H * 0.94, 42, SUN);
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
      for (var q = trail.length - 1; q >= 0; q--) { trail[q].t += dt; if (trail[q].t > 0.28) trail.splice(q, 1); }
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, cut: cuts, fruits: fruits.length, twin: twins, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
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
    if (stroke) drawKnife(stroke.lx, stroke.ly);
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.4, W, 170, INK, 0.85);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4 + 118, 110, SUN);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.5, 100, won ? SUN : PINK);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
