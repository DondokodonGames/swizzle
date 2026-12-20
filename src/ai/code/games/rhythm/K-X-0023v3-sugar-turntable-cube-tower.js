// K-X-0023v3-sugar-turntable-cube-tower.js
// 回る飾り台の角砂糖の塔 — 三人の職人が囲む回る飾り台。自分の前に皿が回ってくる三拍子の一拍目にだけ角砂糖を落とし、皿ごとの塔を目印の高さまで積む。ずれた分だけ塔が傾く
// 操作: スコア欄より下を押すと、自分の持ち場の注ぎ口から角砂糖が一粒落ちる(押した瞬間で判定)。台は1小節で1/3回り、三拍子の一拍目ごとに3枚の皿のどれかが注ぎ口の真下に来る。一拍目の頭で押すとPERFECT/GOOD。押したずれは皿の上の位置のずれ(px表示)になり、塔の平均の傾きが大きすぎると上の2粒が崩れてMISS。二拍目・三拍目(皿の無い時)に落とす・一拍目を外す・積み足りない皿を見送るとMISS。目印の高さまで積んだ皿は右奥の職人が砂糖の花を載せ、次に回ってきたら落とさずに見送るとNICE(花の皿は0.6秒前から赤く点滅し警告音)。崩れた塔は次に回ってきた時に積み直せる
// 終わり: 150BPM・三拍子の前奏1小節+12小節(約15.6秒・3枚の塔で角砂糖9粒)を MISS 3回以内で終えればCLEAR(判定点+連続+塔の完成+まっすぐボーナス)。MISS 4回でGAME OVER
// @mechanic: drop_timing
// @theme: sugar_turntable_cube_tower
// 世界観: 祭りの前夜の砂糖菓子工房で、回る飾り台を囲む三人の菓子職人の一人が、ワルツに乗って自分の前に回ってきた皿へ一拍目ごとに角砂糖を落とし、皿ごとの角砂糖の塔を目印の高さまで積み上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・積んだ角砂糖の数・完成した塔の数・PERFECT/GOOD/MISS数・見送れた花の皿の数・最大連続
// スタイル: VOXEL BLOCK
// @art-direction: stone
var STYLE = { bg: ['#fde9d2', '#e9b98f'], main: ['#ff9fb8', '#9fe3c8', '#ffe28a'], accent: ['#ff5a5a', '#5a3a2a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // VOXEL BLOCK: 立方体を上面/左面/右面の3明度で描き、等角に積む。影は落とさず明度差だけで立体を出す
  var CREAM = STYLE.bg[0], PEACH = STYLE.bg[1];
  var RED = STYLE.accent[0], INK = STYLE.accent[1];
  var WHITE = '#ffffff';
  var F_PINK = ['#ffc8d6', STYLE.main[0], '#d9728f'];
  var F_MINT = ['#cdf5e5', STYLE.main[1], '#6cb89c'];
  var F_LEMON = ['#fff3c0', STYLE.main[2], '#d6b55a'];
  var F_PLATE = ['#ffffff', '#e6e0ea', '#bdb4c6'];
  var F_WOOD = ['#e0a874', '#b47a4a', '#8a5a34'];
  var F_SHELF = ['#f2c9a0', '#d9a06a', '#b07a4a'];
  var F_HOPPER = ['#d8dde6', '#a9b2c2', '#7d879a'];

  var TITLE = 'SUGAR TOWER';
  var BPM = 150;
  var SPB = 60 / BPM;               // 1拍 0.4秒
  var BAR = 3 * SPB;                // 三拍子 1小節 1.2秒
  var BARS = 13;                    // 前奏1小節 + 12小節
  var PERFECT_W = 0.045, GOOD_W = 0.1, NEAR_W = 0.15;
  var MAX_MISS = 4, HIT_STOP = 0.4, LEAD = 0.06, WARN = 0.6, LEAN_MAX = 24;
  var TIME_LIMIT = 16.0;            // 13小節 = 15.6秒。放置でも READY 0.8 + 16.0 + 余韻 1.6 = 18.4秒で終わる
  var TX = 540, TY = Math.round(H * 0.575), TRX = 330, TRY = 165, PRX = 240, PRY = 120;
  var SPEED = PRX * (2 * Math.PI / 3) / BAR;   // 手前を通る皿の横の速さ(px/秒)。押したずれ×これが置いた位置のずれ
  var CUBE = 72, SIDE = 40;
  var CHUTE_Y = Math.round(H * 0.465);
  // 皿: 0=桃 1=薄緑 2=レモン。小節 b の一拍目に手前に来る皿は b % 3
  var TARGETS = [3, 2, 4];
  var FACES = [F_PINK, F_MINT, F_LEMON];

  // 伴奏(オリジナルのワルツ): 主旋律 + 一拍目のベース + 二・三拍目の刻み
  var LEADMEL = [
    [['C5', 2], ['E5', 1]], [['G5', 2], ['E5', 1]], [['F5', 1], ['E5', 1], ['D5', 1]], [['C5', 2], ['G4', 1]],
    [['A4', 1], ['C5', 1], ['F5', 1]], [['E5', 2], ['C5', 1]], [['D5', 1], ['F5', 1], ['A5', 1]], [['G5', 3]],
    [['E5', 2], ['G5', 1]], [['C6', 2], ['B5', 1]], [['A5', 1], ['F5', 1], ['D5', 1]], [['G5', 2], ['B4', 1]], [['C5', 3]]
  ];
  var ROOT = ['C3', 'C3', 'G2', 'C3', 'F2', 'C3', 'D3', 'G2', 'C3', 'A2', 'F2', 'G2', 'C3'];
  var PAH = [['E4', 'G4'], ['E4', 'G4'], ['B3', 'D4'], ['E4', 'G4'], ['A3', 'C4'], ['E4', 'G4'], ['F4', 'A4'], ['B3', 'D4'], ['E4', 'G4'], ['C4', 'E4'], ['A3', 'C4'], ['B3', 'D4'], ['E4', 'G4']];

  // ---- スプライト ----
  var PAL = { W: WHITE, G: '#d8d0e0', S: '#f4c8a4', K: INK, R: RED, P: '#ff8fb0', Y: '#ffd84a', M: '#5fbf9a', B: '#6a8ad8', O: '#ff9a4a' };
  var CHEF_TOP = ['..WWWWWW..', '.WWWWWWWW.', '.WWWWWWWW.', '..GGGGGG..', '..SSSSSS..'];
  var CHEF_LOW = ['..SSSSSS..', '...SSSS...', '.XXXXXXXX.', 'WWWWWWWWWW', 'WWWWGWWWWW', 'WWWWWWWWWW', '.WWWWWWWW.', '.KK....KK.'];
  function chef(eyes, mouth, scarf) {
    var low = CHEF_LOW.slice();
    low[0] = mouth; low[2] = low[2].replace(/X/g, scarf);
    return CHEF_TOP.concat([eyes]).concat(low);
  }
  var ME = chef('.SKSSKSSS.', '..SSRRSS..', 'R');
  var ME_JOY = chef('.KKSSKKSS.', '..SRRRRS..', 'R');
  var ME_OOPS = chef('.SKSSKSSS.', '...SKKS...', 'R');
  var CHEF_L = chef('..SKSSKS..', '..SSRRSS..', 'B');
  var CHEF_R = chef('..SKSSKS..', '..SSRRSS..', 'O');
  var FLOWER = ['..P.P..', '.PPPPP.', 'PPPYPPP', '.PPPPP.', '..P.P..', '...M...', '..MMM..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, plates, passes, need, endT, freeUntil, running, songT, schedBar, headN, readyT, demoStart;
  var beatPulse, oneT, stopT, stopP, joyT, oopsT, tipT, judgeW, judgeT, dxW, dxT, armL, armR, warned;
  var score, perfects, goods, misses, placed, towers, nices, combo, maxCombo, over, won, outroT, prevBest, milestone;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    plates = [];
    for (var p = 0; p < 3; p++) plates.push({ cubes: [], target: TARGETS[p], topper: false, done: false, dots: 0, sprinkle: 0 });
    if (demoMode) {
      // デモ: 1小節目の皿は途中、2小節目の皿は完成済み(花つき)、3小節目の皿は空
      plates[1].target = 3; plates[1].cubes = [{ dx: 4, age: 9 }];
      plates[2].target = 2; plates[2].cubes = [{ dx: -3, age: 9 }, { dx: 5, age: 9 }]; plates[2].done = true; plates[2].topper = true;
      plates[0].target = 2;
    }
    passes = [];
    for (var b = 0; b < BARS; b++) passes.push({ t: b * BAR, p: b % 3, res: b === 0 ? 'free' : '' });
    need = 0;
    for (var q = 0; q < 3; q++) need += plates[q].target - plates[q].cubes.length;
    endT = BARS * BAR;
    freeUntil = demoMode ? -1 : BAR - NEAR_W - 0.05;
    demoStart = BAR - 0.5;
    running = demoMode; songT = demoMode ? demoStart : 0; schedBar = demoMode ? BARS : 0; headN = demoMode ? Math.floor(demoStart / SPB) : -1;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; oneT = 0; stopT = 0; stopP = -1; joyT = 0; oopsT = 0; tipT = 0; judgeW = ''; judgeT = 0; dxW = ''; dxT = 0; armL = 0; armR = 0; warned = {};
    score = 0; perfects = 0; goods = 0; misses = 0; placed = 0; towers = 0; nices = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= BARS) return;
    game.audio.melody(LEADMEL[b], { tempo: BPM, wave: 'triangle', volume: 0.08, bass: [[ROOT[b], 1], ['R', 2]], bassWave: 'triangle', bassVolume: 0.14 });
    game.audio.melody([['R', 1], [PAH[b][0], 1], [PAH[b][1], 1]], { tempo: BPM, wave: 'square', volume: 0.025 });
  }

  // ---- 台の回転: 皿 p は小節 p, p+3, ... の一拍目に手前(φ=π/2)に来る ----
  function plateAngle(p) { return Math.PI / 2 - (2 * Math.PI / 3) * (songT / BAR - p); }
  function platePos(p) {
    var a = plateAngle(p);
    return { x: TX + Math.cos(a) * PRX, y: TY + Math.sin(a) * PRY };
  }
  function full(pl) { return pl.cubes.length >= pl.target; }
  function avgDx(pl) {
    if (!pl.cubes.length) return 0;
    var s = 0;
    for (var i = 0; i < pl.cubes.length; i++) s += pl.cubes[i].dx;
    return s / pl.cubes.length;
  }

  // ---- 拍クロック(1本だけ)。一拍目=皿が注ぎ口の真下 / 他の職人も一拍目に飾る ----
  function stepClock(dt) {
    if (!running || over) return;
    songT += dt;
    while (schedBar < BARS && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) {
      headN++; beatPulse = 1;
      if (headN % 3 === 0) {
        oneT = 1; armL = 0.3; armR = 0.3;
        var bar = headN / 3;
        var pr = plates[(bar + 2) % 3];            // 右奥の職人の前の皿(1小節前に手前を通った皿)
        if (pr.done && !pr.topper) { pr.topper = true; sfx(1568, 0.12, { wave: 'triangle', volume: 0.07 }); game.fx.burst(TX + PRX * 0.87, TY - PRY * 0.5 - 60, { color: '#ff8fb0', count: 8, speed: 180 }); }
        else pr.sprinkle = Math.min(10, pr.sprinkle + 2);
        var pl = plates[(bar + 1) % 3];            // 左奥の職人の前の皿
        pl.dots = Math.min(8, pl.dots + 1);
      }
    }
    // 花の皿が手前に来る0.6秒前の警告音
    for (var b = 0; b < passes.length; b++) {
      var ps = passes[b];
      if (ps.res || warned[b] || ps.t - songT > WARN || ps.t < songT) continue;
      if (full(plates[ps.p])) { warned[b] = true; sfx(880, 0.06, { wave: 'square', volume: 0.05 }); sfx(660, 0.08, { wave: 'square', volume: 0.05 }); }
    }
  }

  function say(w) { judgeW = w; judgeT = 0.45; }

  function addMiss(p) {
    if (!demoMode && misses >= MAX_MISS) return;
    misses++; combo = 0;
    if (stopT <= 0) { stopT = HIT_STOP; stopP = p; }
    oopsT = 0.7;
    say('MISS');
    sfx(200, 0.22, { wave: 'sawtooth', volume: 0.08, slide: -100 });
    sfx(520, 0.08, { wave: 'square', volume: 0.04, slide: -260 });
  }

  // ---- 角砂糖を落とす ----
  function drop() {
    if (!running || over) return 'none';
    tipT = 0.18;
    if (songT < freeUntil) { sfx(900, 0.05, { wave: 'square', volume: 0.04 }); return 'free'; }
    var b = Math.round(songT / BAR), off = songT - b * BAR, ps = passes[b];
    if (!ps || ps.res || Math.abs(off) > NEAR_W) {
      // 皿の無い所に落とした(二拍目・三拍目・同じ皿にもう一粒)
      if (ps && ps.res === 'ok' && songT - ps.t < 0.15) return 'dup';
      addMiss(-1);
      return 'stray';
    }
    var pl = plates[ps.p];
    if (full(pl)) { ps.res = 'over'; addMiss(ps.p); return 'over'; }
    if (Math.abs(off) > GOOD_W) { ps.res = 'miss'; addMiss(ps.p); return 'edge'; }
    var dx = -off * SPEED;
    pl.cubes.push({ dx: dx, age: 0 });
    var lean = avgDx(pl);
    if (pl.cubes.length >= 2 && Math.abs(lean) > LEAN_MAX) {
      // 傾きすぎ: 上の2粒が崩れる
      pl.cubes.splice(Math.max(0, pl.cubes.length - 2), 2);
      ps.res = 'fall';
      addMiss(ps.p);
      game.fx.burst(TX, TY + PRY - 120, { color: '#ffffff', count: 10, speed: 260 });
      return 'fall';
    }
    ps.res = 'ok'; placed++;
    var perfect = Math.abs(off) <= PERFECT_W;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 120 + combo * 8 : 60 + combo * 4;
    joyT = 0.5;
    say(perfect ? 'PERFECT' : 'GOOD');
    dxW = (dx >= 0 ? '+' : '') + Math.round(dx); dxT = 0.6;
    sfx(perfect ? 2149 : 1637, 0.045, { wave: 'triangle', volume: 0.11 });
    sfx(313, 0.035, { wave: 'triangle', volume: 0.09, slide: -66 });
    var top = TY + PRY - SIDE * pl.cubes.length - 20;
    if (!demoMode) game.feedback.good(TX, top, { text: null, color: FACES[ps.p][1], count: perfect ? 14 : 8, volume: 0.15 });
    else game.fx.burst(TX, top, { color: FACES[ps.p][1], count: 10, speed: 240 });
    if (full(pl)) {
      pl.done = true; towers++;
      var straight = true;
      for (var i = 0; i < pl.cubes.length; i++) if (Math.abs(pl.cubes[i].dx) > 14) straight = false;
      score += 150 + (straight ? 100 : 0);
      if (!demoMode) {
        if (!milestone) { milestone = true; game.audio.play('se_milestone', 0.4); }
        game.fx.popup(straight ? 'PERFECT' : towers + ' / 3', TX, top - 90, { color: straight ? '#ff8fb0' : INK, size: 64 });
      }
    }
    return 'ok';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + nices * 50 + (MAX_MISS - 1 - misses) * 80;
      game.audio.play('se_success', 0.55);
      game.fx.flash('#ffffff', 0.18);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 1300), { color: FACES[i % 3][1], count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (oneT > 0) oneT = Math.max(0, oneT - dt * 3);
    if (joyT > 0) joyT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (tipT > 0) tipT -= dt;
    if (judgeT > 0) judgeT -= dt;
    if (dxT > 0) dxT -= dt;
    if (armL > 0) armL -= dt;
    if (armR > 0) armR -= dt;
    for (var p = 0; p < 3; p++) for (var c = 0; c < plates[p].cubes.length; c++) plates[p].cubes[c].age += dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(TX, CHUTE_Y + 200, { text: null, shake: 9 });
        else game.fx.shake(5, 0.15);
        stopP = -1;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var b = 1; b < passes.length; b++) {
      var ps = passes[b];
      if (ps.res || songT <= ps.t + NEAR_W) continue;
      if (full(plates[ps.p])) {
        ps.res = 'nice'; nices++; score += 50;
        say('NICE');
        sfx(1319, 0.08, { wave: 'triangle', volume: 0.06 });
      } else { ps.res = 'pass'; addMiss(ps.p); }
    }
    if (!demoMode && songT >= endT + 0.05) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- ボクセル描画 ----
  function cube(x, y, w, sh, f, a) {
    var hw = w / 2, hh = w / 4, st = 4, i, al = a === undefined ? 1 : a;
    for (i = 0; i < hw; i += st) {
      game.draw.rect(x - hw + i, y + (i / hw) * hh, st + 0.6, sh, f[1], al);
      game.draw.rect(x + i, y + hh - ((i + st) / hw) * hh, st + 0.6, sh + st * 0.5, f[2], al);
    }
    for (var dy = -hh; dy < hh; dy += 3) {
      var half = hw * (1 - Math.abs(dy + 1.5) / hh);
      game.draw.rect(x - half, y + dy, half * 2, 3.6, f[0], al);
    }
  }
  function sugar(x, y, f, a, face) {
    cube(x, y, CUBE, SIDE, f, a);
    if (face) {
      for (var grain = 0; grain < 8; grain++) {
        var gx = x + 5 + (grain * 13) % 24;
        var gy = y + 18 + (grain * 11) % 23;
        game.draw.rect(gx, gy, 3, 3, WHITE, 0.38 * a);
      }
      game.draw.rect(x - CUBE * 0.36, y + 18, 6, 8, INK, a);
      game.draw.rect(x - CUBE * 0.18, y + 26, 6, 8, INK, a);
    }
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.07));
    game.draw.text(str, x - o, y, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, CREAM], [0.45, PEACH], [0.7, '#d9a47a'], [1, '#b07a52']]);
    // Festival lanterns are visible beyond the workshop's central window.
    game.draw.rect(328, 242, 424, 466, '#89654c');
    var sky = ['#2a314a', '#383a56', '#514967', '#765878', '#926785'];
    for (var band = 0; band < sky.length; band++) game.draw.rect(336, 253 + band * 88, 408, 88, sky[band]);
    game.draw.rect(328, 242, 424, 13, '#89654c');
    game.draw.rect(328, 690, 424, 18, '#89654c');
    for (var l = 0; l < 5; l++) {
      var lx = 372 + l * 83, ly = 345 + Math.sin(l * 0.8) * 35;
      game.draw.line(lx, 254, lx, ly, '#c5ad99', 4);
      game.draw.circle(lx, ly, 36, '#ffd569', 0.11);
      game.draw.rect(lx - 17, ly - 18, 34, 42, l % 2 ? '#e98683' : '#ffc467', 0.85 + 0.1 * Math.sin(t * 3 + l));
      game.draw.rect(lx - 12, ly + 24, 24, 5, '#b87b58');
    }
    game.draw.rect(535, 250, 10, 450, '#89654c');
    game.draw.rect(329, 471, 423, 9, '#89654c');
    for (var r = 0; r < 2; r++) {
      var sy = 370 + r * 186;
      for (var side = 0; side <= 1; side++) {
        var shelf = 155 + side * 770;
        cube(shelf, sy + 73, 280, 22, F_SHELF);
        for (var j = 0; j < 3; j++) {
          var jx = shelf - 78 + j * 78, f = FACES[(j + r) % 3];
          cube(jx, sy - j % 2 * 12, 54, 55, f, 0.93);
          cube(jx, sy - j % 2 * 12 - 14, 38, 12, F_WOOD);
          game.draw.rect(jx - 18, sy + 22, 27, 15, '#f9e7cd', 0.9);
        }
      }
    }
    // 床の市松
    var fy = Math.round(H * 0.7);
    for (var gy = 0; gy < 6; gy++) for (var gx = 0; gx < 9; gx++) {
      if ((gx + gy) % 2) game.draw.rect(gx * 120, fy + gy * 100, 120, 100, '#000000', 0.06);
    }
  }

  function drawChef(art, x, y, px, armTo, armOn) {
    game.draw.sprite(art, PAL, x, y, px, { anchor: 'center' });
    if (armTo) {
      var hx = x + (armTo[0] - x) * (armOn ? 0.75 : 0.45), hy = y + 20 + (armTo[1] - y - 20) * (armOn ? 0.75 : 0.45);
      game.draw.line(x, y + 20, hx, hy, WHITE, 22);
      game.draw.rect(hx - 10, hy - 10, 20, 20, PAL.S);
    }
  }

  function drawTable() {
    // 台(段差のある楕円をボクセルの縁で)
    for (var dy = -TRY; dy <= TRY; dy += 6) {
      var half = Math.round(TRX * Math.sqrt(Math.max(0, 1 - (dy * dy) / (TRY * TRY))) / 18) * 18;
      game.draw.rect(TX - half, TY + dy + 44, half * 2, 6, F_WOOD[2]);
    }
    for (var dy2 = -TRY; dy2 <= TRY; dy2 += 6) {
      var half2 = Math.round(TRX * Math.sqrt(Math.max(0, 1 - (dy2 * dy2) / (TRY * TRY))) / 18) * 18;
      game.draw.rect(TX - half2, TY + dy2, half2 * 2, 6, dy2 < 0 ? F_WOOD[0] : F_WOOD[1]);
    }
    // 回っていることが分かる縁の飴粒
    for (var k = 0; k < 9; k++) {
      var a = Math.PI / 2 - (2 * Math.PI / 3) * (songT / BAR) + k * Math.PI * 2 / 9;
      var cx = TX + Math.cos(a) * (TRX - 26), cy = TY + Math.sin(a) * (TRY - 14);
      game.draw.rect(cx - 7, cy - 5, 14, 10, FACES[k % 3][2]);
    }
    // 自分の持ち場の印(一拍目で光る)
    var my = TY + TRY + 70;
    cube(TX, my, 60 + oneT * 16, 18, oneT > 0.3 ? ['#ff9a9a', RED, '#c03a3a'] : F_SHELF);
  }

  function drawPlate(p) {
    var pl = plates[p], pos = platePos(p), t = game.time.elapsed;
    var white = stopT > 0 && stopP === p;
    cube(pos.x, pos.y, 136, 16, white ? [WHITE, WHITE, WHITE] : F_PLATE);
    // 左奥の職人の生クリームの点と、右奥の職人のふりかけ
    for (var d = 0; d < pl.dots; d++) {
      var da = d / 8 * Math.PI * 2;
      game.draw.rect(pos.x + Math.cos(da) * 54 - 5, pos.y + Math.sin(da) * 22 - 4, 10, 8, WHITE);
    }
    for (var s = 0; s < pl.sprinkle; s++) game.draw.rect(pos.x - 50 + (s * 37) % 100, pos.y - 10 + (s * 13) % 22, 6, 4, FACES[s % 3][2]);
    var f = white ? [WHITE, WHITE, WHITE] : FACES[p];
    var lean = avgDx(pl), wob = Math.abs(lean) > 14 && Math.floor(t * 10) % 2 === 0;
    // 目印の高さ(未完成の段は薄い立方体)
    for (var g = pl.cubes.length; g < pl.target; g++) {
      sugar(pos.x, pos.y - SIDE * (g + 1), f, 0.22, false);
    }
    for (var i = 0; i < pl.cubes.length; i++) {
      var c = pl.cubes[i], fall = Math.max(0, 1 - c.age / 0.12) * 160;
      var cf = wob && i === pl.cubes.length - 1 ? ['#ffb0b0', RED, '#c03a3a'] : f;
      sugar(pos.x + c.dx, pos.y - SIDE * (i + 1) - fall, cf, 1, i === pl.cubes.length - 1);
    }
    if (pl.topper) {
      var ty = pos.y - SIDE * pl.cubes.length - 40;
      var tx = pos.x + (pl.cubes.length ? pl.cubes[pl.cubes.length - 1].dx : 0);
      game.draw.sprite(FLOWER, PAL, tx, ty, 8, { anchor: 'center' });
      // 花の皿が手前に来る前は赤く点滅(落とさない)
      for (var b = 1; b < passes.length; b++) {
        var ps = passes[b];
        if (ps.p === p && !ps.res && ps.t - songT < WARN && ps.t - songT > -0.1 && Math.floor(t * 12) % 2 === 0) {
          game.draw.rect(tx - 50, ty - 50, 100, 8, RED); game.draw.rect(tx - 50, ty + 42, 100, 8, RED);
          game.draw.rect(tx - 50, ty - 50, 8, 100, RED); game.draw.rect(tx + 42, ty - 50, 8, 100, RED);
        }
      }
    }
  }

  function drawChute() {
    var x = TX, y = CHUTE_Y, tip = tipT > 0 ? 14 : 0;
    game.draw.rect(x - 6, 236, 12, y - 290, '#7d879a');
    cube(x, y - 60, 120, 50, F_HOPPER);
    cube(x, y + tip * 0.5, 70, 30, F_HOPPER);
    if (tipT <= 0) sugar(x, y - 74, FACES[(Math.round(songT / BAR) % 3 + 3) % 3], 1, true);
    // The landing guide follows the same window used to judge the drop.
    if (!running || over) return;
    var pass = passes[Math.round(songT / BAR)];
    if (!pass || pass.res) return;
    var until = pass.t - songT;
    var blocked = full(plates[pass.p]);
    var open = Math.abs(until) <= GOOD_W;
    var rr = 63 + 140 * Math.max(0, until) / BAR;
    var ink = blocked ? RED : open ? '#337961' : '#805439';
    for (var d = 0; d < 12; d++) {
      var angle = d * Math.PI / 6;
      game.draw.rect(x + Math.cos(angle) * rr - 6, TY + PRY + Math.sin(angle) * rr * 0.5 - 6, 12, 12, ink);
    }
    if (blocked && Math.abs(until) <= WARN) txt('花の皿は見送る', TX, H * 0.93, 46, '#ffc4aa');
    else if (open) txt('今、落とす', TX, H * 0.93, 46, '#e7ffd6');
  }

  function drawScene() {
    drawRoom();
    var lp = { x: TX - PRX * 0.87, y: TY - PRY * 0.5 }, rp = { x: TX + PRX * 0.87, y: TY - PRY * 0.5 };
    var bobL = Math.sin(game.time.elapsed * 2) * 4 + (armL > 0 ? -8 : 0), bobR = Math.cos(game.time.elapsed * 2) * 4 + (armR > 0 ? -8 : 0);
    drawChef(CHEF_L, 150, TY - 250 + bobL, 11, [lp.x, lp.y - 30], armL > 0);
    drawChef(CHEF_R, 930, TY - 250 + bobR, 11, [rp.x, rp.y - 30], armR > 0);
    drawTable();
    var order = [0, 1, 2].sort(function (a, b) { return platePos(a).y - platePos(b).y; });
    for (var i = 0; i < 3; i++) drawPlate(order[i]);
    drawChute();
    // 自分(右手前の職人。注ぎ口の柄を握る)
    var mx = 880, my = Math.round(H * 0.79) + Math.sin(game.time.elapsed * 2.2) * 3 - (joyT > 0 ? 10 : 0);
    var art = oopsT > 0 ? ME_OOPS : joyT > 0 ? ME_JOY : ME;
    game.draw.line(TX + 40, CHUTE_Y + 10, mx - 40, my - 30, '#7d879a', 14);
    drawChef(art, mx, my, 14, [TX + 60, CHUTE_Y + 20], tipT > 0);
    if (judgeT > 0) txt(judgeW, TX, Math.round(H * 0.34), judgeW === 'MISS' ? 80 : 64, judgeW === 'MISS' ? RED : (judgeW === 'NICE' ? '#5fbf9a' : '#ff8fb0'));
    if (dxT > 0) txt(dxW, TX - 200, TY + PRY - 140, 44, WHITE);
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, Math.round(H * 0.12), INK);
    game.draw.rect(0, 222, W, 8, '#ff8fb0');
    // 拍のランプ(大=一拍目)
    for (var i = 0; i < 3; i++) {
      var on = running && headN >= 0 && headN % 3 === i && beatPulse > 0.2;
      var r = i === 0 ? 20 : 12;
      game.draw.circle(420 + i * 120, 192, r, on ? (i === 0 ? RED : '#ffd84a') : '#7a5a4a');
    }
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 44, WHITE, 'left');
    txt('BEST ' + prevBest, 40, 122, 30, '#ffd84a', 'left');
    cube(W - 280, 50, 40, 22, F_PINK);
    txt(placed + ' / ' + need, W - 40, 72, 44, '#ffd84a', 'right');
    for (var m = 0; m < MAX_MISS; m++) cube(W - 60 - m * 52, 118, 32, 18, m < MAX_MISS - misses ? F_MINT : ['#c06060', '#a04040', '#803030']);
    if (combo >= 3) txt(combo + ' COMBO', 40, 196, 28, '#ffd84a', 'left');
  }

  // ---- ATTRACT: ゴーストが一拍目に落として積む。1回だけ花の皿にも落としてしまう(MISS) ----
  var DEMO_LEN = 2 * BAR + 1.1;
  var DEMO_DROPS = [1, 2, 3];       // 2つ目(花の皿)は失敗例
  var demo = { t: 0, i: 0, press: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.press = 0; }
    var b = DEMO_DROPS[demo.i];
    if (b !== undefined && songT >= b * BAR) { drop(); demo.press = 0.16; demo.i++; }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || !running) return;
    if (y < 230) { game.audio.tone(150, 0.03, { wave: 'square', volume: 0.03 }); return; }
    if (stopT > HIT_STOP - 0.15) { game.fx.burst(x, y, { color: RED, count: 3, speed: 100 }); return; }
    drop();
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
      game.draw.hand(TX + 150, CHUTE_Y + 120 + (demo.press > 0 ? 0 : -30), { press: demo.press > 0, scale: 16 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 88, '#ff8fb0');
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 156, 34, WHITE);
      txt('皿が真下に来たら押す', TX, H - 72, 38, WHITE);
      txt('TAP TO START', TX, H - 25, 36, '#ff8fb0');
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(72, 290, W - 144, 900, INK, 0.92);
      game.draw.rect(84, 302, W - 168, 876, '#7a4a3a');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? '#ffd84a' : RED);
      txt('SCORE ' + score, W / 2, 530, 62, WHITE);
      cube(W / 2 - 150, 600, 50, 26, F_PINK);
      txt(placed + ' / ' + need, W / 2 + 30, 630, 56, '#ffd84a');
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, WHITE);
      game.draw.sprite(FLOWER, PAL, W / 2 - 170, 802, 6, { anchor: 'center' });
      txt(towers + ' / 3', W / 2 - 60, 815, 42, WHITE);
      txt('NICE ' + nices, W / 2 + 160, 815, 42, WHITE);
      txt(maxCombo + ' COMBO', W / 2, 900, 42, '#ffd84a');
      if (won && score > prevBest) txt('NEW RECORD', W / 2, 1000, 62, Math.floor(t * 6) % 2 ? '#ffd84a' : '#ff8fb0');
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1000, 46, '#ffd84a');
      if (!won) txt('あと' + Math.max(1, need - placed) + '個', W / 2, 1100, 52, WHITE);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 50, 40, WHITE);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, cubes: placed, needed: need, towers: towers, perfect: perfects, good: goods, misses: misses, patienceNice: nices, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.1; schedBar = 0; headN = -1; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.3), 120, '#ff8fb0');
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.3), 104, won ? '#ffd84a' : RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
