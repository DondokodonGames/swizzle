// K-X-0007v2-key-stair-grain-dodge.js
// 鍵盤大階段の音つぶよけ — 拍の頭ごとに5本の鍵のレーンを乗り移り、食い込んだ裏拍に降ってくる赤い音の粒をよけて、空いた鍵に立ち続けながら階段を上る
// 操作: 下の5つの鍵(または段の上の鍵)を押すと、小人がその鍵へ跳び移る(押した瞬間で判定)。音の粒は「2の裏・4の裏」など拍の頭より半拍食い込んだところに落ちてくる。落ちる0.75秒前から鍵が赤く点滅し、粒の影が鍵の上で濃く大きくなり、落ちる笛の音が下がっていく。小人のいる鍵を狙って降るので、その直前の拍の頭で空いた鍵へ跳ぶ(拍の頭からのずれでPERFECT/GOOD。拍から外れた跳びは得点なし)。粒が当たるとMISS(帽子が1つ減る)。となりの鍵に落ちたらかすりでNICE
// 終わり: 前奏1小節+7小節(100BPM・約19秒)。小節の頭ごとに1段上る。帽子が残ったまま7段上りきればCLEAR。3回当たるとGAME OVER。後半ほど1小節に落ちる粒と同時に落ちる鍵が増える
// @mechanic: dodge
// @theme: keyboard_staircase_note_grain_dodge
// 世界観: 夜の音楽堂の鍵盤の形をした大階段で、小さな帽子の小人の演奏家が、食い込んだ拍に降ってくる赤い音の粒をよけて白い鍵から鍵へ跳び移りながら、てっぺんの舞台まで渡っていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・上った段・よけた粒・かすり数・PERFECT/GOOD数・当たった数
// スタイル: 80s ISO
// @art-direction: fabric
var STYLE = { bg: ['#1a1238', '#3a2258'], main: ['#f4ecd8', '#2a2438', '#7a3048'], accent: ['#ffd04a', '#ff4a5a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s ISO: 菱形グリッドの段。高さは影の距離で示す。奥ほど小さくしない(等角)
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], ivory: STYLE.main[0], ebony: STYLE.main[1], wood: STYLE.main[2],
    gold: STYLE.accent[0], red: STYLE.accent[1],
    ivoryD: '#d8ccb0', ivoryS: '#bfb194', woodD: '#55203a', ink: '#120e20', green: '#4ab870', greenD: '#2e7a4a',
    skin: '#f2c49a', white: '#ffffff', good: '#6ae08a', star: '#fff6c0'
  };

  var TITLE = 'KEY STAIRS';
  var BPM = 100;
  var SPB = 60 / BPM;              // 1拍 0.6秒
  var BAR = SPB * 4;               // 1小節 2.4秒
  var EIGHTH = SPB / 2;
  var LEAD = 0.06;
  var LANES = 5;
  // 1小節の中で粒が落ちる8分の位置(奇数=裏拍に食い込む)と、同時に落ちる鍵の数
  var BARS = [
    [],
    [[3, 1], [7, 1]],
    [[3, 1], [7, 2]],
    [[1, 1], [3, 1], [7, 2]],
    [[3, 2], [5, 1], [7, 2]],
    [[1, 2], [3, 2], [7, 2]],
    [[1, 2], [3, 1], [5, 2], [7, 3]],
    [[1, 2], [3, 2], [5, 2], [7, 3]]
  ];
  var DEMO_BARS = [[], [[3, 1], [7, 1]], [[1, 1], [3, 1], [7, 2]]];
  var TIME_LIMIT = 19.2;           // 前奏+7小節。放置でも READY 0.8 + 19.2 + 余韻 1.6 = 21.6秒で終わる
  var FALL = 0.75;                 // 予告(落ちはじめから着地まで)
  var PERF_W = 0.06, GOOD_W = 0.12;
  var LIVES = 3, HIT_STOP = 0.45, OUTRO = 1.6;
  var PITCH = ['C5', 'D5', 'E5', 'G5', 'A5'];
  var PITCH_HZ = [523, 587, 659, 784, 880];

  // 等角の投影: x = OX + (u - v) * HW, y = OY + (u + v) * HH - z
  var HW = 112, HH = 56, RISE = 96;
  var OX = 150, OY = Math.round(H * 0.5);
  var KEY_Y = Math.round(H * 0.79);         // 親指ゾーンの鍵
  var PIP_Y = Math.round(H * 0.955);
  var MSG_Y = Math.round(H * 0.17);

  // 伴奏(オリジナル): ベースは3+3+2、旋律は裏から入って拍をまたぐ(食い)
  var MEL = [
    [['C5', 0.5], ['E5', 1], ['G5', 1], ['E5', 0.5], ['D5', 1]],
    [['A4', 0.5], ['C5', 1], ['E5', 1], ['D5', 0.5], ['C5', 1]],
    [['F5', 0.5], ['E5', 1], ['C5', 1], ['D5', 0.5], ['G4', 1]],
    [['E5', 0.5], ['G5', 1], ['A5', 1], ['G5', 0.5], ['C6', 1]]
  ];
  var BASS = [
    [['C3', 1.5], ['C3', 1.5], ['G2', 1]],
    [['A2', 1.5], ['A2', 1.5], ['E2', 1]],
    [['F2', 1.5], ['F2', 1.5], ['G2', 1]],
    [['C3', 1.5], ['E3', 1.5], ['G2', 1]]
  ];
  var TICKS = [['A6', 0.15], ['R', 0.85], ['E6', 0.15], ['R', 0.85], ['E6', 0.15], ['R', 0.85], ['E6', 0.15], ['R', 0.85]];

  // ---- スプライト ----
  var DW_A = ['...gg...', '..gggg..', '.gggggg.', '..ssss..', '..sese..', '..ssss..', '.yrrrry.', '.rrrrrr.', '..rrrr..', '..b..b..', '..b..b..', '.bb..bb.'];
  var DW_B = ['...gg...', '..gggg..', '.gggggg.', '..ssss..', '..sese..', '..ssss..', '.yrrrry.', '.rrrrrr.', '..rrrr..', '..b..b..', '.bb..bb.', '........'];
  var DW_HOP = ['...gg...', '..gggg..', '.gggggg.', '..ssss..', '..sese..', '..smms..', 'yrrrrrry', '.rrrrrr.', '..rrrr..', '.b....b.', 'bb....bb', '........'];
  var DW_HURT = ['..g..g..', '.g.gg.g.', '.gggggg.', '..ssss..', '..xsxs..', '..sOOs..', '.yrrrry.', '.rrrrrr.', '..rrrr..', '..b..b..', '..b..b..', '.bb..bb.'];
  var DW_PAL = { g: C.green, s: C.skin, e: C.ink, x: C.ink, m: '#b04050', O: C.ink, y: C.gold, r: '#3a6ad0', b: C.ink };
  var DW_WHITE = { g: '#ffffff', s: '#ffffff', e: C.red, x: C.red, m: '#ffffff', O: C.red, y: '#ffffff', r: '#ffffff', b: '#ffffff' };
  var GRAIN = ['...r...', '.r.r.r.', '..rrr..', 'rrrwrrr', '..rrr..', '.r.r.r.', '...r...'];
  var GRAIN_B = ['.r...r.', '..rrr..', '.rrrrr.', '.rrwrr.', '.rrrrr.', '..rrr..', '.r...r.'];
  var GR_PAL = { r: C.red, w: C.white };
  var GR_WHITE = { r: '#ffffff', w: C.red };
  var HAT = ['..g..', '.ggg.', 'ggggg'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, drops, grains, running, songT, beatN, schedBar, readyT, beatPulse, endT, nGrain;
  var score, perfects, goods, dodged, grazes, hits, lives, combo, maxCombo, climbed, over, won, outroT, prevBest, milestone;
  var lane, prevLane, hopT, climbOff, invT, stopT, stopGrain, hurtT, judgeW, judgeC, judgeT, flashLane, flashT, keyLitT;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    bars = demoMode ? DEMO_BARS : BARS;
    drops = [];
    for (var b = 0; b < bars.length; b++) {
      for (var i = 0; i < bars[b].length; i++) {
        var land = b * BAR + bars[b][i][0] * EIGHTH;
        drops.push({ land: land, spawn: land - FALL, count: bars[b][i][1], done: false, idx: drops.length });
      }
    }
    grains = [];
    endT = bars.length * BAR;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0; nGrain = 0;
    score = 0; perfects = 0; goods = 0; dodged = 0; grazes = 0; hits = 0; lives = LIVES; combo = 0; maxCombo = 0; climbed = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    lane = 2; prevLane = 2; hopT = 0; climbOff = 0; invT = 0; stopT = 0; stopGrain = null; hurtT = 0;
    judgeW = ''; judgeC = C.gold; judgeT = 0; flashLane = -1; flashT = 0; keyLitT = [0, 0, 0, 0, 0];
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= bars.length) return;
    if (b === 0) {
      game.audio.melody([['C5', 1], ['G4', 1], ['C5', 1], ['R', 1]], { tempo: BPM, wave: 'square', volume: 0.05, bass: [['C3', 2], ['G2', 2]], bassWave: 'triangle', bassVolume: 0.12 });
    } else {
      var m = (b - 1) % MEL.length;
      game.audio.melody(MEL[m], { tempo: BPM, wave: 'square', volume: 0.05, bass: BASS[m], bassWave: 'triangle', bassVolume: 0.13 });
    }
    game.audio.melody(TICKS, { tempo: BPM, wave: 'triangle', volume: 0.03 });
  }

  // ---- 拍クロック(1本だけ)。ヒットストップ中も止めない ----
  function onBeat(n) {
    beatPulse = 1;
    if (n % 4 === 0 && n > 0) onBar(n / 4);
    if (demoMode) demoBeat();
  }
  function onBar(b) {
    if (b >= bars.length) return;
    // 小節の頭で1段上る
    climbed++; climbOff = 1;
    score += 50;
    sfx(PITCH_HZ[lane] / 2, 0.08, { wave: 'square', volume: 0.05, slide: 200 });
    if (!demoMode && !milestone && climbed >= 4) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(climbed + ' / ' + (bars.length - 1), W / 2, MSG_Y + 120, { color: C.gold, size: 84 });
    }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars.length && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB < endT) { beatN++; onBeat(beatN); }
    // 粒を降らせる(落ちる0.75秒前に出現: 小人のいる鍵を狙う + ほかの鍵)
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      if (d.done || songT < d.spawn) continue;
      d.done = true;
      var used = [lane];
      while (used.length < d.count) {
        var c = Math.floor(game.random(0, LANES));
        if (c >= LANES) c = LANES - 1;
        if (used.indexOf(c) < 0) used.push(c);
      }
      for (var u = 0; u < used.length; u++) grains.push({ lane: used[u], land: d.land, spawn: d.spawn, id: nGrain++, drop: d.idx, gone: false, burstT: 0 });
      sfx(1900, FALL - 0.05, { wave: 'sine', volume: 0.025, slide: -1300 });
    }
    // 着地
    for (var g = 0; g < grains.length; g++) {
      var gr = grains[g];
      if (gr.gone || songT < gr.land) continue;
      gr.gone = true; gr.burstT = 0.3;
      land(gr);
    }
  }

  function land(gr) {
    var p = tileXY(gr.lane);
    sfx(PITCH_HZ[gr.lane], 0.22, { wave: 'triangle', volume: 0.08 });
    if (gr.lane === lane && invT <= 0 && !over) {
      // 当たり: ヒットストップ(粒と小人が白く光って膨らむ)
      hits++; lives--; combo = 0;
      stopT = HIT_STOP; stopGrain = gr; hurtT = 1.0; invT = 1.2;
      judgeW = 'MISS'; judgeC = C.red; judgeT = 0.6;
      sfx(110, 0.4, { wave: 'sawtooth', volume: 0.08, slide: -40 });
      return;
    }
    if (gr.lane !== lane) {
      dodged++;
      score += 20;
      if (Math.abs(gr.lane - lane) === 1) {
        grazes++; score += 40;
        if (!demoMode) game.feedback.good(p.x, p.y - 140, { text: 'NICE', color: C.gold, count: 6, volume: 0.4 });
        else game.fx.popup('NICE', p.x, p.y - 140, { color: C.gold, size: 52 });
      }
    }
    game.fx.burst(p.x, p.y, { color: C.red, count: 8, speed: 240 });
  }

  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.35; }

  // ---- 跳び移る ----
  function hop(to) {
    if (!running || over) return 'none';
    if (to === lane) {
      keyLitT[to] = 0.12;
      sfx(PITCH_HZ[to] / 2, 0.05, { wave: 'triangle', volume: 0.04 });
      return 'stay';
    }
    var s = Math.round(songT / SPB);
    var off = Math.abs(songT - s * SPB);
    prevLane = lane; lane = to; hopT = 0.16; keyLitT[to] = 0.15;
    sfx(PITCH_HZ[to], 0.12, { wave: 'triangle', volume: 0.1 });
    if (off <= GOOD_W && s * SPB < endT) {
      var perfect = off <= PERF_W;
      combo++; if (combo > maxCombo) maxCombo = combo;
      score += Math.round((perfect ? 50 : 25) * (1 + Math.min(10, combo) * 0.1));
      if (perfect) perfects++; else goods++;
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.gold : C.good);
      return perfect ? 'perfect' : 'good';
    }
    combo = 0;
    say('MISS', '#a8a0b8');
    return 'off';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + lives * 150;
      climbOff = 1; climbed = Math.max(climbed, bars.length - 1);
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 900), { color: i % 2 ? C.gold : C.ivory, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (hopT > 0) hopT -= dt;
    if (climbOff > 0) climbOff = Math.max(0, climbOff - dt * 4);
    if (invT > 0 && stopT <= 0) invT -= dt;
    if (hurtT > 0 && stopT <= 0) hurtT -= dt;
    for (var k = 0; k < LANES; k++) if (keyLitT[k] > 0) keyLitT[k] -= dt;
    for (var g = grains.length - 1; g >= 0; g--) {
      if (grains[g].gone) { grains[g].burstT -= dt; if (grains[g].burstT <= 0 && grains[g] !== stopGrain) grains.splice(g, 1); }
    }
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var p = tileXY(lane);
        if (!demoMode) game.feedback.bad(p.x, p.y - 60, { text: null, shake: 12 });
        else game.fx.shake(6, 0.15);
        stopGrain = null;
        if (!demoMode && lives <= 0) finish(false);
      }
    }
    if (!demoMode && !over && running && songT >= endT && stopT <= 0) finish(lives > 0);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(lives > 0);
  }

  // ---- 等角描画ヘルパー(面は横/縦の帯で塗る) ----
  function P(u, v, z, s) {
    var sh = s || 0;
    return { x: OX + (u - v + sh) * HW, y: OY + (u + v - sh) * HH - z - sh * RISE };
  }
  function diamond(cx, cy, hw, hh, col, alpha) {
    for (var dy = -hh; dy < hh; dy += 3) {
      var k = 1 - Math.abs(dy + 1.5) / hh;
      game.draw.rect(cx - hw * k, cy + dy, hw * k * 2, 3, col, alpha);
    }
  }
  function slantFace(x0, y0, x1, y1, h, col) {
    // 上辺が (x0,y0)→(x1,y1) の平行四辺形を縦の帯で塗る
    var step = 4, n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / step));
    for (var i = 0; i < n; i++) {
      var x = x0 + (x1 - x0) * (i / n);
      var y = y0 + (y1 - y0) * (i / n);
      game.draw.rect(Math.min(x, x + (x1 - x0) / n), y, Math.abs(x1 - x0) / n + 1, h, col);
    }
  }
  function ellipse(x, y, rx, ry, col, alpha) {
    for (var dy = -ry; dy <= ry; dy += 3) {
      var hw = rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
      game.draw.rect(x - hw, y + dy, hw * 2, 3, col, alpha);
    }
  }
  // 今いる段(s=0)の鍵の中心(上りの最中は段ごと動く)
  function tileXY(l) { var p = P(l + 0.5, 0.5, 0, climbOff); return { x: p.x, y: p.y }; }

  function drawStep(s, warn) {
    var sh = s + climbOff;
    var z = 0;
    // 右の側板(段の高さぶん)
    var a = P(5, -0, z, sh), b = P(5, 1, z, sh);
    slantFace(a.x, a.y, b.x, b.y, RISE, C.wood);
    // 蹴込み(黒鍵の色)
    var f0 = P(0, 1, z, sh), f1 = P(5, 1, z, sh);
    slantFace(f0.x, f0.y, f1.x, f1.y, RISE, C.ebony);
    for (var m = 0; m < 5; m++) {
      var q = P(m + 0.5, 1, z, sh);
      game.draw.rect(q.x - 3, q.y + 14, 6, RISE - 28, '#4a4258');
    }
    // 踏み板 = 白鍵(5つ)
    for (var l = 0; l < LANES; l++) {
      var c = P(l + 0.5, 0.5, z, sh);
      var col = (l + s) % 2 ? C.ivory : C.ivoryD;
      if (s === 0 && keyLitT[l] > 0) col = C.white;
      if (s === 0 && warn[l]) col = Math.floor(game.time.elapsed * 12) % 2 ? '#ff9aa4' : col;
      diamond(c.x, c.y, HW, HH, col);
      // 鍵の境目
      var e0 = P(l, 0, z, sh), e1 = P(l, 1, z, sh);
      game.draw.line(e0.x, e0.y, e1.x, e1.y, C.ivoryS, 3);
    }
    // 黒鍵の出っ張り(奥側)
    var blacks = [1, 2, 4];
    for (var k = 0; k < blacks.length; k++) {
      var bp = P(blacks[k], 0.22, 14, sh);
      diamond(bp.x, bp.y, 34, 17, C.ebony);
      slantFace(bp.x - 34, bp.y, bp.x, bp.y + 17, 14, '#1a1626');
    }
    // 手前の縁(金)
    game.draw.line(f0.x, f0.y, f1.x, f1.y, C.gold, 4);
  }

  function drawWorld() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg1], [0.6, C.bg0], [1, C.ink]]);
    // 音楽堂の窓と星
    for (var i = 0; i < 18; i++) {
      var sx = (i * 197) % W, sy = 260 + (i * 131) % 420;
      game.draw.rect(sx, sy, 4, 4, C.star, 0.4 + 0.4 * Math.sin(t * 2 + i));
    }
    for (var a = 0; a < 3; a++) {
      var ax = 90 + a * 160, ay = 300;
      game.draw.rect(ax, ay, 90, 200, '#2a1e4a');
      game.draw.circle(ax + 45, ay, 45, '#2a1e4a');
      game.draw.circle(ax + 45, ay, 35, '#aa7584', 0.45);
      game.draw.rect(ax + 10, ay, 70, 187, '#b0798f', 0.4);
      game.draw.rect(ax + 43, ay - 35, 4, 222, '#3a2c52');
      for (var pane = 0; pane < 4; pane++) game.draw.rect(ax + 9, ay + 29 + pane * 40, 72, 4, '#3a2c52');
      game.draw.rect(ax - 10, ay + 187, 110, 13, '#63516d');
      game.draw.rect(ax + 115, ay - 72, 18, 480, '#46305b', 0.72);
    }
    // 段: 奥(上)から手前(下)へ
    var warn = [0, 0, 0, 0, 0];
    for (var g = 0; g < grains.length; g++) if (!grains[g].gone) warn[grains[g].lane] = 1;
    for (var s = 6; s >= -3; s--) {
      if (s === 0) { drawStep(0, warn); drawShadows(); drawDwarf(); drawGrains(); }
      else drawStep(s, warn);
    }
    // てっぺんの舞台(最後の段の先)
    var top = bars.length - 1 - climbed;
    if (top >= 0 && top <= 6) {
      var tp = P(2.5, 0.5, 0, top + 1 + climbOff);
      game.draw.rect(tp.x - 10, tp.y - 220, 20, 200, C.gold);
      game.draw.sprite(['ff', 'fff', 'ffff', 'f'], { f: C.gold }, tp.x + 10, tp.y - 220, 12, { anchor: 'topleft' });
    }
  }

  function drawShadows() {
    for (var g = 0; g < grains.length; g++) {
      var gr = grains[g];
      if (gr.gone) continue;
      var p = tileXY(gr.lane);
      var k = Math.max(0, Math.min(1, (songT - gr.spawn) / FALL));
      ellipse(p.x, p.y, 16 + k * 40, 8 + k * 20, C.ink, 0.25 + k * 0.45);
    }
    // 小人の影(跳ぶと離れる)
    var dp = dwarfXY();
    ellipse(dp.gx, dp.gy, 40, 18, C.ink, 0.35);
  }

  function dwarfXY() {
    var to = tileXY(lane), from = tileXY(prevLane);
    var k = hopT > 0 ? 1 - hopT / 0.16 : 1;
    var x = from.x + (to.x - from.x) * k, gy = from.y + (to.y - from.y) * k;
    var air = hopT > 0 ? Math.sin(k * Math.PI) * 70 : 0;
    if (climbOff > 0) air += Math.sin((1 - climbOff) * Math.PI) * 40;
    return { x: x, y: gy - air, gx: x, gy: gy };
  }

  function drawDwarf() {
    var t = game.time.elapsed;
    var dp = dwarfXY();
    var frozen = stopT > 0;
    var art = frozen || hurtT > 0.5 ? DW_HURT : hopT > 0 || climbOff > 0 ? DW_HOP : (beatPulse > 0.5 ? DW_B : DW_A);
    if (invT > 0 && !frozen && Math.floor(t * 16) % 2 === 0) return;
    var px = frozen ? 11 : 8;
    game.draw.sprite(art, frozen ? DW_WHITE : DW_PAL, dp.x, dp.y - 50, px, { anchor: 'center', flipX: lane < prevLane });
    // 小さなバイオリン
    if (!frozen) {
      game.draw.rect(dp.x + 22, dp.y - 46, 14, 22, C.wood);
      game.draw.line(dp.x + 10, dp.y - 60, dp.x + 46, dp.y - 30 + beatPulse * 8, C.ivory, 3);
    }
  }

  function drawGrains() {
    var t = game.time.elapsed;
    for (var g = 0; g < grains.length; g++) {
      var gr = grains[g];
      var p = tileXY(gr.lane);
      if (gr === stopGrain && stopT > 0) {
        game.draw.circle(p.x, p.y - 40, 70, '#ffffff', 0.5);
        game.draw.sprite(GRAIN, GR_WHITE, p.x, p.y - 40, 14, { anchor: 'center' });
        continue;
      }
      if (gr.gone) continue;
      var k = Math.max(0, Math.min(1, (songT - gr.spawn) / FALL));
      var z = 900 * (1 - k * k);
      game.draw.sprite(Math.floor(t * 10) % 2 ? GRAIN : GRAIN_B, GR_PAL, p.x, p.y - 30 - z, 8, { anchor: 'center' });
      // 高さを示す影との縦線(等角の約束)
      if (z > 60) game.draw.line(p.x, p.y - 30 - z + 30, p.x, p.y - 10, C.red + '44', 2);
    }
  }

  // ---- 親指ゾーン: 5つの鍵 + 1小節の8分の点(粒の落ちる裏拍が赤) ----
  function drawKeys() {
    game.draw.gradient(H * 0.75, H, [[0, C.woodD], [1, C.ink]]);
    game.draw.rect(0, H * 0.75, W, 10, C.gold);
    var kw = W / LANES;
    var warn = [0, 0, 0, 0, 0];
    for (var g = 0; g < grains.length; g++) if (!grains[g].gone) warn[grains[g].lane] = 1;
    for (var l = 0; l < LANES; l++) {
      var x = l * kw + 10, lit = keyLitT[l] > 0;
      var col = lit ? C.white : C.ivory;
      if (warn[l]) col = Math.floor(game.time.elapsed * 8) % 2 ? '#ff9aa4' : '#e37d8b';
      game.draw.rect(x, KEY_Y - 70 + (lit ? 8 : 0), kw - 20, 230, C.ivoryS);
      game.draw.rect(x, KEY_Y - 80 + (lit ? 8 : 0), kw - 20, 230, col);
      if (l === lane) game.draw.sprite(HAT, { g: C.green }, x + (kw - 20) / 2, KEY_Y + 60, 14, { anchor: 'center' });
      if (warn[l]) {
        var center = x + (kw - 20) / 2;
        game.draw.line(center - 22, KEY_Y - 25, center + 22, KEY_Y + 19, '#782b3d', 8);
        game.draw.line(center + 22, KEY_Y - 25, center - 22, KEY_Y + 19, '#782b3d', 8);
      }
    }
    for (var b = 0; b < 4; b++) if (b !== 2) game.draw.rect((b + 1) * kw - 26, KEY_Y - 80, 52, 120, C.ebony);
    if (!demoMode && !over) {
      txt(warn[lane] ? '赤い鍵から移動！' : '赤い鍵を避けてのぼる', W / 2, KEY_Y - 132, 44, warn[lane] ? '#ffa6ad' : C.ivory);
    }
    // 8分の点: 拍の頭は大きい白、粒が落ちる位置は赤
    var bar = running ? Math.floor(songT / BAR) : 1;
    var inBar = running ? (songT - bar * BAR) / EIGHTH : -1;
    var pat = bars[Math.max(0, Math.min(bars.length - 1, bar))] || [];
    for (var e = 0; e < 8; e++) {
      var px = 120 + e * 120;
      var danger = false;
      for (var q = 0; q < pat.length; q++) if (pat[q][0] === e) danger = true;
      var cur = inBar >= e && inBar < e + 1;
      var r = e % 2 === 0 ? 18 : 12;
      if (cur) game.draw.circle(px, PIP_Y, r + 12, danger ? C.red : C.white, 0.4);
      game.draw.circle(px, PIP_Y, r, danger ? C.red : e % 2 === 0 ? C.ivory : '#6a6480');
    }
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, C.ink], [1, '#2a1e4a']]);
    game.draw.rect(0, 222, W, 8, C.gold);
    if (!showPlay) return;
    game.draw.text('SCORE ' + score, 40, 70, { size: 50, color: C.ivory, bold: true, align: 'left' });
    game.draw.text('BEST ' + prevBest, 40, 134, { size: 32, color: C.gold, bold: true, align: 'left' });
    for (var i = 0; i < LIVES; i++) game.draw.sprite(HAT, { g: i < lives ? C.green : '#4a4458' }, W - 70 - i * 90, 70, 16, { anchor: 'center' });
    game.draw.text(climbed + ' / ' + (bars.length - 1), W - 40, 160, { size: 44, color: C.gold, bold: true, align: 'right' });
    if (combo >= 3) game.draw.text(combo + ' COMBO', W / 2, 196, { size: 34, color: C.gold, bold: true });
  }

  function txt(str, x, y, sz, col) {
    game.draw.text(str, x + 4, y + 5, { size: sz, color: C.ink, bold: true });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true });
  }

  function drawScene() {
    drawWorld();
    drawKeys();
    if (judgeT > 0) { var dp = dwarfXY(); txt(judgeW, dp.x, dp.y - 190, judgeW === 'MISS' && judgeC === C.red ? 76 : 56, judgeC); }
  }

  // ---- ATTRACT: 狙ってくる粒を拍の頭で横の鍵へ跳んでよけ、3つ目だけ跳びそびれて当たる ----
  var demo = { t: 0, press: 0, x: W / 2, y: KEY_Y };
  var DEMO_LEN = DEMO_BARS.length * BAR + 0.4;
  function demoBeat() {
    // 次の拍の頭までに自分の鍵へ落ちる粒があれば、空いた鍵へ跳ぶ(3つ目の粒だけ見送る)
    var threat = null;
    for (var g = 0; g < grains.length; g++) {
      var gr = grains[g];
      if (!gr.gone && gr.lane === lane && gr.land - songT < SPB && gr.land > songT) threat = gr;
    }
    if (!threat || threat.id === 2) return;
    var best = -1, bd = 99;
    for (var l = 0; l < LANES; l++) {
      var busy = false;
      for (var q = 0; q < grains.length; q++) if (!grains[q].gone && grains[q].lane === l && grains[q].land - songT < SPB * 1.5) busy = true;
      if (busy || l === lane) continue;
      var d = Math.abs(l - lane) + (l === 2 ? -0.5 : 0);
      if (d < bd) { bd = d; best = l; }
    }
    if (best >= 0) {
      hop(best);
      demo.press = 0.14; demo.x = best * (W / LANES) + W / LANES / 2; demo.y = KEY_Y - 10;
    }
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    if (songT > DEMO_BARS.length * BAR + 0.3) running = false;
  }

  function laneAt(x, y) {
    if (y >= H * 0.75) return Math.max(0, Math.min(LANES - 1, Math.floor(x / (W / LANES))));
    var best = -1, bd = 1e9;
    for (var l = 0; l < LANES; l++) {
      var p = tileXY(l), d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) * 2;
      if (d < bd) { bd = d; best = l; }
    }
    return bd < 260 * 260 ? best : -1;
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var l = laneAt(x, y);
    if (l < 0) { game.audio.tone(200, 0.03, { wave: 'triangle', volume: 0.03 }); return; }
    var r = hop(l);
    var p = tileXY(l);
    game.fx.burst(p.x, p.y, { color: r === 'perfect' ? C.gold : r === 'good' ? C.good : C.ivory, count: r === 'perfect' ? 8 : 4, speed: 200 });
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
      game.draw.hand(demo.x, demo.y + (demo.press > 0 ? 0 : 30), { press: demo.press > 0, scale: 14 });
      txt(TITLE, W / 2, 86 + Math.sin(t * 3) * 4, 96, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.ivory);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, MSG_Y + 140, 52, C.gold);
      else txt('TAP TO START', W / 2, MSG_Y + 140, 48, C.ivory);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 840, C.ink, 0.9);
      game.draw.rect(86, 316, W - 172, 808, '#2a1e4a', 0.95);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 100, won ? C.good : C.red);
      txt('SCORE ' + score, W / 2, 520, 64, C.ivory);
      txt(climbed + ' / ' + (bars.length - 1), W / 2, 615, 60, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  NICE ' + grazes, W / 2, 710, 36, C.ivory);
      txt('MISS ' + hits + '   ' + dodged + ' / ' + (dodged + hits), W / 2, 790, 40, C.ivory);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 885, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 885, 46, C.gold);
      if (!won) txt('あと' + Math.max(1, bars.length - 1 - climbed) + '段', W / 2, 975, 56, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1070, 42, C.ivory);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, climbed: climbed, dodged: dodged, grazes: grazes, perfect: perfects, good: goods, hits: hits, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MSG_Y + 140, 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, MSG_Y + 140, 110, won ? C.good : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
