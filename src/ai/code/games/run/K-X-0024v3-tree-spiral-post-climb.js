// K-X-0024v3-tree-spiral-post-climb.js
// 大樹のらせん便 — ホタルが光らせた四方の足場の順を覚え、返しの小節で同じ順に拍に乗って踏み、大樹の螺旋階段を一段ずつ登る。途中で拍型が4つ打ちから「タタ・ン・タタ・ン」に切り替わる
// 操作: 下の4つの丸ボタン(上=奥の段/右/下=手前の段/左。頭上の四方の段を直接押しても同じ)。1回は2小節(120BPM)。1小節目(手本)はホタルが拍に乗って四方の段を1つずつ光らせる(段ごとに色と音の高さが違う。上の拍の帯の点がその色に一瞬光ってから白に戻る)。2小節目(返し)で、同じ順・同じ拍に段を押すと一段登る(拍の頭からのずれでPERFECT/GOOD)。違う段を押すと段が折れて登れない、押し遅れも登れない(MISS)。拍から外れた空押しはつまずき(連続が切れるだけ)。前半2回は4つ打ち(1・2・3・4拍)、切り替えの小節(0.7秒前に鐘と帯の点滅、背景の光が夕焼け色に変わり、拍木が新しい型を2回鳴らす)のあと後半2回は「タタ・ン・タタ・ン」(1拍目と表裏・3拍目と表裏)で踏む
// 終わり: 9小節(18秒・段16)で11段登って幹の郵便受けに届けばCLEAR。登れなかった段が6つになった時点でGAME OVER
// @mechanic: camera_climb
// @theme: tree_spiral_post_climb
// 世界観: 森の大樹の幹に巻きついた螺旋階段で、緑の帽子の森の郵便屋が、道しるべのホタルが光らせた段の順に拍に乗って一段ずつ踏み登り、梢の家の郵便受けへ手紙を届ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・登った段数・PERFECT/GOOD/MISS数・最大連続
// スタイル: MODERN AD-GAME
// @art-direction: foliage
var STYLE = { bg: ['#4fd2ff', '#c6ff8a'], main: ['#3d7bff', '#ffcc00', '#ff4d6d', '#2ed47a'], accent: ['#ffffff', '#1a1036'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODERN AD-GAME: 高彩度・太い黒縁・大きいアイコン・飛ぶ数字。3秒で「光った順に押して登る」が伝わる画面
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], white: STYLE.accent[0], ink: STYLE.accent[1],
    dusk0: '#ff8a5c', dusk1: '#ffe07a', bark: '#a8622e', barkD: '#6e3a17', barkL: '#d48a4a',
    leaf: '#27c46b', leafD: '#14894a', plank: '#e0a35c', plankD: '#9c6228', gold: '#ffd400',
    good: '#2ed47a', bad: '#ff3355', gray: '#8a8aa0', mail: '#ff3b3b'
  };
  var DIRS = [
    { col: STYLE.main[0], note: 'G5', hz: 784 },   // 0 上 = 奥の段
    { col: STYLE.main[1], note: 'E5', hz: 659 },   // 1 右
    { col: STYLE.main[2], note: 'C5', hz: 523 },   // 2 下 = 手前の段
    { col: STYLE.main[3], note: 'A4', hz: 440 }    // 3 左
  ];

  var TITLE = 'SPIRAL POST';
  var BPM = 120;
  var SPB = 60 / BPM;            // 0.5秒
  var BAR = SPB * 4;             // 2秒
  var LEAD = 0.06;
  var PERF = 0.05, GOOD = 0.12;
  var PATS = { A: [0, 1, 2, 3], B: [0, 0.5, 2, 2.5] };   // 4つ打ち / タタ・ン・タタ・ン
  var PLAN = ['C0', 'R0', 'C1', 'R1', 'S', 'C2', 'R2', 'C3', 'R3'];
  var DEMO_PLAN = ['C0', 'R0', 'S', 'C1', 'R1'];
  var TOTAL = 16, NEEDED = 11;
  var TIME_LIMIT = 18;           // 9小節。放置でも READY 0.8 + 最長18 + 余韻1.6 で終わる
  var HIT_STOP = 0.32, OUTRO = 1.6;

  var BASE_Y = Math.round(H * 0.7);      // 郵便屋の立つ段
  var LEVEL_H = 300;
  var PAD_CX = W / 2, PAD_CY = Math.round(H * 0.885), PAD_R = 100;
  var STRIP_Y = Math.round(H * 0.16);
  var PADS = [{ x: PAD_CX, y: PAD_CY - 120 }, { x: PAD_CX + 190, y: PAD_CY }, { x: PAD_CX, y: PAD_CY + 120 }, { x: PAD_CX - 190, y: PAD_CY }];

  // ---- スプライト ----
  var ARROW_UP = ['...k...', '..kwk..', '.kwwwk.', 'kwwwwwk', '..kwk..', '..kwk..', '..kkk..'];
  var ARROW_L = ['...k...', '..kk...', '.kwkkkk', 'kwwwwwk', '.kwkkkk', '..kk...', '...k...'];
  var ARROW_PAL = { k: C.ink, w: C.white };
  var POST = [
    ['...gggg...', '..gggggg..', '.kkkkkkkk.', '...ssss...', '...sksk...', '...ssss...', '..yyyyyy..', '.syyyyyys.',
     '.s.ybby.s.', '...ybby...', '...nnnn...', '...n..n...', '..kk..kk..'],
    ['...gggg...', '..gggggg..', '.kkkkkkkk.', '...ssss...', '...sksk...', 's..ssss..s', '.syyyyyys.', '..yyyyyy..',
     '...ybby...', '...yyyy...', '..nnnnnn..', '.nn....nn.', 'kk......kk']
  ];
  var POST_PAL = { g: '#1f9e4a', k: C.ink, s: '#ffcf9a', y: '#ff9f1a', b: '#ffffff', n: '#3a3a6a' };
  var POST_WHITE = { g: '#ffffff', k: '#ffffff', s: '#ffffff', y: '#ffffff', b: '#ffffff', n: '#ffffff' };
  var FLY = [['.w.w.', 'wwkww', '.kyk.', '..y..'], ['w...w', '.wkw.', '.kyk.', '..y..']];
  var FLY_PAL = { w: '#e8fbff', k: C.ink, y: '#fff27a' };
  var LETTER = ['wwwwww', 'wkwwkw', 'wwkkww', 'wwwwww'];
  var LETTER_PAL = { w: '#ffffff', k: '#ff3b3b' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, plan, rounds, steps, running, songT, beatN, schedBar, readyT, endT;
  var score, perfects, goods, misses, stumbles, lost, climbed, combo, maxCombo, over, won, outroT, prevBest, milestone, goalHit;
  var level, camY, curX, hopT, stopT, stopDir, stopLevel, lit, padFlash, beatPulse, cueT, switchCued, fly, demoTaps, demoPress;

  function rint(n) { return Math.floor(game.random(0, n)) % n; }
  function makeSeq() {
    var s = [], prev = -1;
    for (var i = 0; i < 4; i++) {
      var d = rint(4);
      if (d === prev) d = (d + 1 + rint(3)) % 4;
      s.push(d); prev = d;
    }
    return s;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    plan = demoMode ? DEMO_PLAN : PLAN;
    rounds = [];
    if (demoMode) {
      rounds.push({ pat: 'A', seq: [2, 1, 0, 3] });
      rounds.push({ pat: 'B', seq: [3, 0, 1, 2] });
    } else {
      rounds.push({ pat: 'A', seq: makeSeq() }); rounds.push({ pat: 'A', seq: makeSeq() });
      rounds.push({ pat: 'B', seq: makeSeq() }); rounds.push({ pat: 'B', seq: makeSeq() });
    }
    steps = [];
    for (var b = 0; b < plan.length; b++) {
      var tk = plan[b];
      if (tk === 'S') continue;
      var ri = parseInt(tk.charAt(1), 10), r = rounds[ri];
      if (tk.charAt(0) === 'C') { r.callBar = b; continue; }
      r.respBar = b;
      var offs = PATS[r.pat];
      for (var i = 0; i < 4; i++) steps.push({ t: b * BAR + offs[i] * SPB, dir: r.seq[i], round: ri, k: i, res: 0 });
    }
    endT = plan.length * BAR;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8;
    score = 0; perfects = 0; goods = 0; misses = 0; stumbles = 0; lost = 0; climbed = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; goalHit = false;
    level = 0; camY = 0; curX = W / 2; hopT = 0; stopT = 0; stopDir = 0; stopLevel = 1;
    lit = [0, 0, 0, 0]; padFlash = [0, 0, 0, 0]; beatPulse = 0; cueT = 0; switchCued = false;
    fly = { x: W / 2, y: BASE_Y - 400, tx: W / 2, ty: BASE_Y - 400 };
    demoTaps = [];
    if (demoMode) {
      for (var s = 0; s < steps.length; s++) {
        var st = steps[s];
        var d = st.dir;
        if (st.round === 1 && st.k === 2) d = (d + 2) % 4;   // 2回目の3つ目は違う段を押してしまう
        demoTaps.push({ t: st.t, dir: d, done: false });
      }
    }
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(小節頭に合わせて1小節ずつ) ----
  var A_BASS = [['C3', 1], ['G2', 1], ['F2', 1], ['G2', 1]];
  var A_HAT = [['R', 0.5], ['C7', 0.5], ['R', 0.5], ['C7', 0.5], ['R', 0.5], ['C7', 0.5], ['R', 0.5], ['C7', 0.5]];
  var A_MEL = [['E5', 0.5], ['G5', 0.5], ['C6', 0.5], ['G5', 0.5], ['A5', 0.5], ['F5', 0.5], ['G5', 1]];
  var A_RBASS = [['C3', 1], ['E3', 1], ['F3', 1], ['G2', 1]];
  var B_BASS = [['F2', 0.5], ['F3', 0.5], ['R', 0.5], ['F2', 0.5], ['C3', 0.5], ['C3', 0.5], ['R', 0.5], ['C3', 0.5]];
  var B_MEL = [['A5', 0.5], ['C6', 0.5], ['R', 1], ['G5', 0.5], ['A5', 0.5], ['R', 1]];
  var SW_BLOCK = [['E6', 0.5], ['E6', 0.5], ['R', 1], ['E6', 0.5], ['E6', 0.5], ['R', 1]];
  var SW_BASS = [['F2', 1], ['R', 1], ['C3', 0.5], ['C3', 0.5], ['C3', 0.5], ['C3', 0.5]];
  function playBar(b) {
    if (demoMode || over || b >= plan.length) return;
    var tk = plan[b];
    if (tk === 'S') {
      game.audio.melody(SW_BLOCK, { tempo: BPM, wave: 'square', volume: 0.07, bass: SW_BASS, bassWave: 'triangle', bassVolume: 0.14 });
      game.audio.melody([['C7', 0.25], ['G6', 0.25], ['R', 3.5]], { tempo: BPM, wave: 'triangle', volume: 0.09 });
      return;
    }
    var r = rounds[parseInt(tk.charAt(1), 10)];
    var pb = r.pat === 'B';
    if (tk.charAt(0) === 'C') {
      game.audio.melody(A_HAT, { tempo: BPM, wave: 'square', volume: 0.02, bass: pb ? B_BASS : A_BASS, bassWave: 'triangle', bassVolume: 0.12 });
      var offs = PATS[r.pat], line = [];
      for (var i = 0; i < 4; i++) {
        var nx = i < 3 ? offs[i + 1] : 4;
        line.push([DIRS[r.seq[i]].note, nx - offs[i]]);
      }
      game.audio.melody(line, { tempo: BPM, wave: 'sine', volume: 0.2 });
    } else {
      game.audio.melody(pb ? B_MEL : A_MEL, { tempo: BPM, wave: 'square', volume: 0.045, bass: pb ? B_BASS : A_RBASS, bassWave: 'triangle', bassVolume: 0.12 });
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(n) {
    beatPulse = 1;
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < plan.length && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB < endT) { beatN++; onBeat(beatN); }
    // ホタルの道しるべ(手本の小節)
    var b = Math.floor(songT / BAR), tk = plan[b];
    if (tk && tk.charAt(0) === 'C') {
      var r = rounds[parseInt(tk.charAt(1), 10)], offs = PATS[r.pat];
      var inBar = (songT - b * BAR) / SPB;
      for (var i = 0; i < 4; i++) {
        if (inBar >= offs[i] && !r['lit' + i]) {
          r['lit' + i] = true;
          lit[r.seq[i]] = 0.32;
          var p = boardPos(level + 1, r.seq[i]);
          fly.tx = p.x; fly.ty = p.y - 60;
          game.fx.burst(p.x, p.y, { color: DIRS[r.seq[i]].col, count: 6, speed: 180 });
        }
      }
    } else {
      fly.tx = W / 2 + Math.sin(game.time.elapsed * 1.7) * 220; fly.ty = BASE_Y - 560 + Math.sin(game.time.elapsed * 2.3) * 40;
    }
    // 切り替えの予告(0.7秒前)
    var si = plan.indexOf('S');
    if (si >= 0 && !switchCued && songT >= si * BAR - 0.7) {
      switchCued = true; cueT = 0.7 + BAR;
      sfx(1568, 0.3, { wave: 'triangle', volume: 0.08 });
      sfx(2093, 0.4, { wave: 'triangle', volume: 0.06 });
    }
    // 押し遅れ
    for (var s = 0; s < steps.length && !over; s++) {
      var st = steps[s];
      if (st.res !== 0) continue;
      if (st.t > songT) break;
      if (songT > st.t + GOOD) failStep(st, st.dir, 'late');
    }
  }

  function boardPos(L, d) {
    var ry = BASE_Y - (L * LEVEL_H - camY);
    if (d === 0) return { x: W / 2, y: ry - 92, w: 220, h: 76 };
    if (d === 1) return { x: W / 2 + 285, y: ry, w: 250, h: 88 };
    if (d === 2) return { x: W / 2, y: ry + 92, w: 280, h: 96 };
    return { x: W / 2 - 285, y: ry, w: 250, h: 88 };
  }

  function nextPending() {
    for (var s = 0; s < steps.length; s++) if (steps[s].res === 0) return steps[s];
    return null;
  }
  function respStart(st) { return rounds[st.round].respBar * BAR; }

  // ---- 踏む(プレイヤーとゴーストが同じ関数を使う) ----
  function pressDir(d) {
    if (!running || over) return 'none';
    padFlash[d] = 0.15;
    var st = nextPending();
    if (st && Math.abs(songT - st.t) <= GOOD) {
      if (d === st.dir) { climb(st, Math.abs(songT - st.t) <= PERF); return 'ok'; }
      failStep(st, d, 'wrong');
      return 'miss';
    }
    if (st && songT >= respStart(st) - GOOD) {
      // 返しの小節の中の空押し: つまずき(連続が切れる)
      stumbles++; combo = 0;
      var p = PADS[d];
      if (!demoMode) game.feedback.bad(p.x, p.y - 120, { text: 'MISS', shake: 4, volume: 0.4 });
      return 'stumble';
    }
    sfx(DIRS[d].hz, 0.12, { wave: 'sine', volume: 0.08 });
    var q = boardPos(level + 1, d);
    game.fx.burst(q.x, q.y, { color: DIRS[d].col, count: 3, speed: 120 });
    return 'free';
  }

  function climb(st, perfect) {
    st.res = perfect ? 1 : 2;
    var p = boardPos(level + 1, st.dir);
    level++; climbed++; combo++;
    if (combo > maxCombo) maxCombo = combo;
    curX = p.x; hopT = 0.18;
    var mult = 1 + Math.floor(combo / 4);
    var gain = (perfect ? 100 : 60) * mult;
    score += gain;
    if (perfect) perfects++; else goods++;
    sfx(DIRS[st.dir].hz, 0.18, { wave: 'sine', volume: 0.18 });
    if (!demoMode) {
      game.feedback.good(p.x, p.y - 60, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.gold : C.good, volume: 0.3 });
      game.fx.popup('+' + gain, p.x + (p.x < W / 2 ? 150 : -150), p.y - 150, { color: C.white, size: 60 });
      if (combo >= 4 && combo % 4 === 0) game.fx.popup('x' + mult, W / 2, Math.round(H * 0.45), { color: C.gold, size: 90 });
      if (!milestone && climbed >= 8) {
        milestone = true;
        game.audio.play('se_milestone', 0.5);
        game.fx.popup('8 / ' + NEEDED, W / 2, Math.round(H * 0.38), { color: C.gold, size: 84 });
      }
      if (!goalHit && climbed >= NEEDED) {
        goalHit = true;
        game.audio.play('se_powerup', 0.45);
        game.fx.popup('NICE', W / 2, Math.round(H * 0.33), { color: C.gold, size: 110 });
      }
    } else {
      game.fx.burst(p.x, p.y, { color: C.gold, count: 6, speed: 220 });
    }
  }

  function failStep(st, d, kind) {
    st.res = 3;
    lost++; misses++; combo = 0;
    stopT = HIT_STOP; stopDir = d; stopLevel = level + 1;
    sfx(kind === 'wrong' ? 150 : 120, 0.22, { wave: 'square', volume: 0.07, slide: -70 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 500 + climbed * 20;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(400, 1300), { color: DIRS[i % 4].col, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var p = boardPos(stopLevel, stopDir);
        if (!demoMode) game.feedback.bad(p.x, p.y, { text: 'MISS', shake: 12 });
        else game.fx.shake(6, 0.15);
        game.fx.burst(p.x, p.y, { color: C.plankD, count: 12, speed: 340 });
        if (!demoMode && lost > TOTAL - NEEDED) finish(false);
      }
    } else {
      camY += (level * LEVEL_H - camY) * Math.min(1, dt * 7);
      if (hopT > 0) hopT = Math.max(0, hopT - dt);
    }
    for (var i = 0; i < 4; i++) {
      if (lit[i] > 0) lit[i] = Math.max(0, lit[i] - dt);
      if (padFlash[i] > 0) padFlash[i] = Math.max(0, padFlash[i] - dt);
    }
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (cueT > 0) cueT -= dt;
    fly.x += (fly.tx - fly.x) * Math.min(1, dt * 12);
    fly.y += (fly.ty - fly.y) * Math.min(1, dt * 12);
    if (!demoMode && !over && running && songT >= endT && stopT <= 0) finish(climbed >= NEEDED);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(climbed >= NEEDED);
  }

  // ---- 描画ヘルパー(太い黒縁) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    for (var i = 0; i < 4; i++) {
      var ox = i % 2 ? 5 : -5, oy = i < 2 ? -5 : 5;
      game.draw.text(str, x + ox, y + oy, { size: sz, color: C.ink, bold: true, align: a });
    }
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function box(x, y, w, h, col, edge) {
    game.draw.rect(x - w / 2 - edge, y - h / 2 - edge, w + edge * 2, h + edge * 2, C.ink);
    game.draw.rect(x - w / 2, y - h / 2, w, h, col);
  }
  function blob(x, y, r, col) {
    game.draw.circle(x, y, r + 8, C.ink);
    game.draw.circle(x, y, r, col);
  }

  function partB() {
    var b = running ? Math.floor(songT / BAR) : 0;
    var si = plan.indexOf('S');
    return b >= si ? Math.min(1, (songT - si * BAR) / BAR) : 0;
  }

  function drawBackground() {
    var t = game.time.elapsed;
    var k = partB();
    game.draw.gradient(230, H, [[0, k > 0.5 ? C.dusk0 : C.sky0], [1, k > 0.5 ? C.dusk1 : C.sky1]]);
    if (k > 0 && k < 1) game.draw.rect(0, 230, W, H - 230, '#ffffff', Math.sin(k * Math.PI) * 0.5);
    // 遠くの木々(視差 0.25)
    for (var i = 0; i < 7; i++) {
      var bx = i * 170 + 20, by = ((i * 337 + camY * 0.25) % 1900) + 120;
      blob(bx, by, 70 + (i % 3) * 20, k > 0.5 ? '#ffb070' : '#9ff0b0');
    }
    // 手前の葉の房(視差 0.6)
    for (var j = 0; j < 6; j++) {
      var lx = j % 2 ? W - 40 : 40, ly = ((j * 410 + camY * 0.6) % 2100) + 80 + Math.sin(t * 1.5 + j) * 10;
      blob(lx, ly, 110, C.leaf);
      game.draw.circle(lx + (j % 2 ? -30 : 30), ly - 30, 40, C.leafD);
    }
  }

  function drawTrunk() {
    game.draw.rect(W / 2 - 112, 230, 224, H - 230, C.ink);
    game.draw.rect(W / 2 - 100, 230, 200, H - 230, C.bark);
    game.draw.rect(W / 2 - 100, 230, 40, H - 230, C.barkL);
    game.draw.rect(W / 2 + 60, 230, 40, H - 230, C.barkD);
    for (var i = 0; i < 12; i++) {
      var y = ((i * 190 + camY) % 2280) - 120;
      game.draw.rect(W / 2 - 60, y, 70, 10, C.barkD);
      game.draw.rect(W / 2 + 10, y + 70, 50, 10, C.barkD);
    }
  }

  // 上の段(飾り): 螺旋に沿って一段ずつ回り込む板
  function drawSpiral(front) {
    for (var L = level + 2; L <= level + 6; L++) {
      var ang = L * 1.15;
      var dz = Math.cos(ang);
      if ((dz >= 0) !== front) continue;
      var ry = BASE_Y - (L * LEVEL_H - camY);
      if (ry < 180 || ry > H) continue;
      var x = W / 2 + Math.sin(ang) * 230;
      box(x, ry + dz * 50, 190 - (1 - dz) * 30, 50, front ? C.plank : C.plankD, 6);
    }
    // 11段目の郵便受け(ゴール)
    var gy = BASE_Y - (NEEDED * LEVEL_H - camY);
    if (front && gy > 330 && gy < H) drawMailbox(W / 2 + 300, gy - 170);
  }
  function drawMailbox(x, y) {
    game.draw.rect(x - 6, y, 12, 90, C.ink);
    box(x, y - 10, 110, 80, C.mail, 7);
    game.draw.rect(x - 40, y - 20, 80, 10, C.ink);
    game.draw.sprite(LETTER, LETTER_PAL, x, y - 70 + Math.sin(game.time.elapsed * 4) * 6, 8, { anchor: 'center' });
  }

  function drawBoards() {
    var L = level + 1;
    var order = [0, 3, 1, 2];   // 奥 → 左右 → 手前
    for (var o = 0; o < 4; o++) {
      var d = order[o], p = boardPos(L, d);
      if (p.y < 200 || p.y > H) continue;
      var broken = stopT > 0 && stopLevel === L && stopDir === d;
      if (broken) {
        game.draw.rect(p.x - p.w * 0.65, p.y - p.h * 0.65, p.w * 1.3, p.h * 1.3, '#ffffff');
        continue;
      }
      var glow = lit[d] > 0;
      if (glow) game.draw.circle(p.x, p.y, p.w * 0.75, DIRS[d].col, 0.45);
      box(p.x, p.y, p.w, p.h, glow ? DIRS[d].col : C.plank, 8);
      game.draw.rect(p.x - p.w / 2, p.y + p.h / 2 - 12, p.w, 12, glow ? C.white : C.plankD);
      // 色の縁と矢印(押す方向)
      game.draw.rect(p.x - p.w / 2, p.y - p.h / 2, 16, p.h, DIRS[d].col);
      game.draw.rect(p.x + p.w / 2 - 16, p.y - p.h / 2, 16, p.h, DIRS[d].col);
      var ar = d === 0 || d === 2 ? ARROW_UP : ARROW_L;
      game.draw.sprite(ar, ARROW_PAL, p.x, p.y - 4, 8, { anchor: 'center', flipY: d === 2, flipX: d === 1 });
    }
    // 今立っている段
    var cy = BASE_Y - (level * LEVEL_H - camY);
    if (level === 0) {
      box(W / 2, cy + 70, 760, 80, C.leaf, 8);
      game.draw.rect(W / 2 - 380, cy + 30, 760, 14, C.leafD);
    } else {
      box(curX, cy + 26, 200, 56, C.plank, 8);
    }
  }

  function drawCourier() {
    var cy = BASE_Y - (level * LEVEL_H - camY);
    var hk = hopT > 0 ? Math.sin((1 - hopT / 0.18) * Math.PI) : 0;
    var bob = stopT > 0 ? 0 : beatPulse * 8;
    var x = curX, y = cy - 6 - hk * 90 - bob;
    game.draw.circle(x, cy + 6, 50, C.ink, 0.25);
    var fr = hopT > 0 ? 1 : 0;
    game.draw.sprite(POST[fr], stopT > 0 ? POST_WHITE : POST_PAL, x, y - 60, 10, { anchor: 'center' });
  }

  function drawFly() {
    var t = game.time.elapsed;
    game.draw.circle(fly.x, fly.y, 46 + Math.sin(t * 9) * 6, '#fff27a', 0.3);
    game.draw.circle(fly.x, fly.y, 26, '#fff27a', 0.5);
    game.draw.sprite(FLY[Math.floor(t * 12) % 2], FLY_PAL, fly.x, fly.y, 9, { anchor: 'center' });
  }

  // ---- 上の拍の帯(8分8コマ。踏む点だけ大きい) ----
  function drawStrip() {
    var t = game.time.elapsed;
    var b = running ? Math.max(0, Math.min(plan.length - 1, Math.floor(songT / BAR))) : 0;
    var tk = plan[b];
    var si = plan.indexOf('S');
    var showSwitch = tk === 'S' || cueT > BAR;
    var ri = tk === 'S' ? Math.min(rounds.length - 1, parseInt(plan[b + 1].charAt(1), 10)) : parseInt(tk.charAt(1), 10);
    var r = rounds[ri];
    var pat = PATS[r.pat];
    var inBar = running ? (songT - b * BAR) / SPB : -1;
    var blink = cueT > 0 && Math.floor(t * 10) % 2 === 0;
    box(W / 2, STRIP_Y, W - 100, 150, blink ? C.gold : (tk && tk.charAt(0) === 'R' ? '#ffe9c2' : '#e8f4ff'), 8);
    for (var s = 0; s < 8; s++) {
      var x = 150 + s * 112, y = STRIP_Y;
      var bt = s / 2, mark = -1;
      for (var i = 0; i < 4; i++) if (pat[i] === bt) mark = i;
      if (mark < 0) { game.draw.circle(x, y, 10, C.gray); continue; }
      var col = '#ffffff';
      if (tk && tk.charAt(0) === 'C' && inBar >= bt && inBar < bt + 0.6) col = DIRS[r.seq[mark]].col;
      if (tk && tk.charAt(0) === 'R') {
        var st = null;
        for (var q = 0; q < steps.length; q++) if (steps[q].round === ri && steps[q].k === mark) st = steps[q];
        if (st.res === 1) col = C.gold; else if (st.res === 2) col = C.good; else if (st.res === 3) col = '#55556a';
        if (st.res === 0 && songT > st.t - 0.6) {
          var kk = Math.max(0, (st.t - songT) / 0.6);
          game.draw.circle(x, y, 40 + kk * 60, C.ink, 0.25);
        }
      }
      if (tk === 'S' && Math.floor(inBar * 4) % 2 === 0) col = C.gold;
      blob(x, y, 34 + (Math.abs(inBar - bt) < 0.15 ? 8 : 0), col);
      if (col === '#55556a') { game.draw.line(x - 20, y - 20, x + 20, y + 20, C.bad, 8); game.draw.line(x + 20, y - 20, x - 20, y + 20, C.bad, 8); }
    }
    if (inBar >= 0 && inBar < 4) {
      var hx = 150 + inBar * 224;
      game.draw.rect(hx - 4, STRIP_Y - 66, 8, 132, C.ink);
    }
    // 切り替えの小節: 真ん中に新しい拍型の札
    if (showSwitch && si >= 0) {
      var bounce = Math.abs(Math.sin(t * 8)) * 14;
      box(W / 2, Math.round(H * 0.4), 640, 200, C.gold, 10);
      var nb = PATS.B;
      for (var n = 0; n < 4; n++) {
        var nx = W / 2 - 240 + nb[n] * 140;
        var on = tk === 'S' && inBar >= nb[n] && inBar < nb[n] + 0.3;
        blob(nx, Math.round(H * 0.4) - (on ? bounce + 20 : 0), on ? 44 : 34, on ? C.white : C.ink);
      }
    }
  }

  function drawPads() {
    for (var d = 0; d < 4; d++) {
      var p = PADS[d];
      var hot = padFlash[d] > 0;
      game.draw.circle(p.x, p.y + 10, PAD_R + 10, C.ink);
      game.draw.circle(p.x, p.y, PAD_R + (hot ? 8 : 0), DIRS[d].col);
      game.draw.circle(p.x - 30, p.y - 34, 26, '#ffffff', 0.45);
      var ar = d === 0 || d === 2 ? ARROW_UP : ARROW_L;
      game.draw.sprite(ar, ARROW_PAL, p.x, p.y, 13, { anchor: 'center', flipY: d === 2, flipX: d === 1 });
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, C.ink);
    game.draw.rect(0, 222, W, 8, C.gold);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, Math.round(H * 0.036), 52, C.white, 'left');
    txt('BEST ' + prevBest, 40, 150, 34, C.gold, 'left');
    txt(climbed + ' / ' + NEEDED, W - 60, 70, 60, climbed >= NEEDED ? C.gold : C.white, 'right');
    var left = TOTAL - NEEDED + 1 - lost;
    for (var i = 0; i < TOTAL - NEEDED + 1; i++) {
      game.draw.sprite(LETTER, i < left ? LETTER_PAL : { w: '#55556a', k: '#33334a' }, W - 470 + i * 72, 160, 8, { anchor: 'center' });
    }
    // 高さの進み
    var prog = Math.min(1, climbed / NEEDED);
    game.draw.rect(W - 30, 250, 18, 1100, C.ink, 0.4);
    game.draw.rect(W - 30, 250 + 1100 * (1 - prog), 18, 1100 * prog, C.gold);
  }

  function drawScene() {
    drawBackground();
    drawSpiral(false);
    drawTrunk();
    drawSpiral(true);
    drawBoards();
    drawCourier();
    drawFly();
    drawStrip();
    drawPads();
  }

  // ---- ATTRACT: 4つ打ちを全部踏んで登り、切り替え後の型で1つ違う段を押して折る ----
  var demo = { t: 0, press: 0, hx: PAD_CX, hy: PAD_CY };
  var DEMO_LEN = DEMO_PLAN.length * BAR + 0.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < demoTaps.length; i++) {
      var tp = demoTaps[i];
      if (!tp.done && songT >= tp.t) { tp.done = true; pressDir(tp.dir); demo.press = 0.12; }
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    var tx = PAD_CX, ty = PAD_CY;
    for (var n = 0; n < demoTaps.length; n++) {
      if (demoTaps[n].done) continue;
      if (demoTaps[n].t - songT < 0.6) { tx = PADS[demoTaps[n].dir].x; ty = PADS[demoTaps[n].dir].y; }
      break;
    }
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 16);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 16);
  }

  function dirAt(x, y) {
    if (y > Math.round(H * 0.77)) {
      var dx = x - PAD_CX, dy = y - PAD_CY;
      if (Math.abs(dy) > Math.abs(dx)) return dy < 0 ? 0 : 2;
      return dx < 0 ? 3 : 1;
    }
    for (var d = 0; d < 4; d++) {
      var p = boardPos(level + 1, d);
      if (Math.abs(x - p.x) < p.w * 0.6 + 20 && Math.abs(y - p.y) < p.h * 0.6 + 26) return d;
    }
    return -1;
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var d = dirAt(x, y);
    if (d >= 0) { pressDir(d); return; }
    game.fx.burst(x, y, { color: C.white, count: 3, speed: 90 });
    game.audio.tone(330, 0.04, { wave: 'triangle', volume: 0.04 });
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
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 15 });
      txt(TITLE, W / 2, 86 + Math.sin(t * 3) * 4, 100, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, Math.round(H * 0.29), 56, C.gold);
      else txt('TAP TO START', W / 2, Math.round(H * 0.29), 52, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 860, C.ink, 0.9);
      game.draw.rect(86, 316, W - 172, 828, '#2a1f5a', 0.95);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 104, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 530, 66, C.white);
      txt(climbed + ' / ' + TOTAL, W / 2, 630, 64, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, C.white);
      txt('x' + maxCombo, W / 2, 810, 52, C.gold);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 905, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 905, 46, C.gold);
      if (!won && climbed < NEEDED) txt('あと' + (NEEDED - climbed) + '段', W / 2, 1000, 58, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1090, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, climbed: climbed, total: TOTAL, perfect: perfects, good: goods, miss: misses, stumble: stumbles, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.4), 130, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.4), 120, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
