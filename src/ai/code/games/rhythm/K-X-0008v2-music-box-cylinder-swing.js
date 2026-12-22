// K-X-0008v2-music-box-cylinder-swing.js
// オルゴール円筒のスウィング回し — 跳ねる拍に合わせて1拍に1周の速さでクランクを回し続け、ピンの並んだ円筒に櫛歯を弾かせて曲をつなぐ
// 操作: 下のクランク車のまわりに指を置き、離さずに時計回りの円を描いて回す(指の回した角度だけ取っ手が進む。逆回しは歯止めで止まる)。クランク1周=1拍、歯車で円筒が少しずつ回り、ピンが上から櫛歯の線へ降りてくる。取っ手が真上の印を通る拍の頭に大きいピンが櫛歯を弾けばPERFECT/GOOD。3小節目からは跳ねる裏(1拍の2/3、取っ手が左下の印を通る時)に小さいピンも混ざり、1周の中の速さのむらも出る。早回しで先に弾く・遅れる・止まるとMISS(ピンが空振る)。半拍以上ずれると円筒がすべって1拍ぶん位置が戻る。薄い桃色の影の取っ手が「今いるべき角度」を回っている
// 終わり: 前奏1小節+4小節(88BPM・20拍・約13.6秒・ピン25本)を回し切って MISS 5回以内ならCLEAR(判定点+連続+裏のピン加点)。MISS 6回でGAME OVER
// @mechanic: rotate_gesture
// @theme: music_box_workshop_swing_crank
// 世界観: 古いオルゴール工房の作業台で、職人がスウィングの拍の速さでクランクを回し続け、ピンの並んだ真鍮の円筒に櫛歯を弾かせて跳ねる曲を一曲つないで鳴らし切る
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・鳴らせたピン数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: NEO-RETRO
// @art-direction: metal
var STYLE = { bg: ['#24142c', '#4a2a3e'], main: ['#8c5532', '#f3e2c0', '#d9a640'], accent: ['#ff4f7b', '#58d6c0'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // NEO-RETRO: 限定パレット(葡萄色の闇・木・生成り・真鍮)+ 強い差し色は桃色1色。大きいドット(12px格子)
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], wood: STYLE.main[0], cream: STYLE.main[1], brass: STYLE.main[2],
    pink: STYLE.accent[0], mint: STYLE.accent[1], ink: '#1b1020', woodD: '#5a3320', brassD: '#8a6424', steel: '#b8aec8', steelD: '#6e6482'
  };

  var TITLE = 'PIN DRUM SWING';
  var BPM = 88;
  var SPB = 60 / BPM;              // 1拍 約0.68秒 = クランク1周
  var SWING = 2 / 3;               // 跳ねる裏は拍の2/3の位置(長・短)
  var END_BEAT = 20;               // 前奏4拍 + 4小節
  var TIME_LIMIT = 14.4;           // 20拍 = 13.6秒。放置でも READY 0.8 + 14.4 + 余韻 1.6 = 16.8秒で終わる
  var PERFECT_W = 0.06, GOOD_W = 0.14;
  var MAX_MISS = 6;
  var HIT_STOP = 0.3;
  var LEAD = 0.06;
  var TAU = Math.PI * 2;

  var HUB_X = 540, HUB_Y = 1660, CRANK_R = 168, WHEEL_R = 214, GRAB_R = 420;
  var CYL_X0 = 150, CYL_X1 = 930, CYL_CY = 760, CYL_R = 230;
  var COMB_PHI = Math.PI / 6;      // 櫛歯が触れる円筒の角度
  var RAD_PER_BEAT = Math.PI / 3;  // 歯車比: クランク1周で円筒は60度
  var COMB_Y = Math.round(CYL_CY + CYL_R * Math.sin(COMB_PHI));
  var COMB_BASE = 1040;
  var TOOTH_X = [], TOOTH_HZ = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
  for (var ti = 0; ti < 7; ti++) TOOTH_X.push(216 + ti * 108);

  // 曲(オリジナル): 表のピン(拍4..20)と跳ねる裏のピン(拍12..19 の 2/3)
  var MAIN_LANES = [2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 5];
  var SWING_LANES = [3, 4, 5, 6, 5, 4, 3, 2];
  var BASS = [['C3', 'E3', 'G3', 'A3'], ['C3', 'E3', 'G3', 'E3'], ['G2', 'B2', 'D3', 'G2'], ['F2', 'A2', 'C3', 'A2'], ['G2', 'B2', 'D3', 'B2']];
  var STAB = ['E4', 'E4', 'B3', 'A3', 'B3'];

  // ---- スプライト(12px格子の大きいドット) ----
  var CRAFT = [
    '....cccccc....', '...cccccccc...', '..cccccccccc..', '..ssssssssss..', '..sgggssgggs..', '..sgegssgegs..',
    '..ssssnsssss..', '..sbbbbbbbbs..', '...bbbmmbbb...', '....bbbbbb....', '..aaaaaaaaaa..', '.aaaaaaaaaaaa.',
    'ssaaaaaaaaaass', '..aaaaaaaaaa..', '..pp......pp..', '..pp......pp..'
  ];
  var CRAFT_HAPPY = CRAFT.slice(0, 8).concat(['...bbmmmmbb...']).concat(CRAFT.slice(9));
  var CRAFT_OOPS = CRAFT.slice(0, 4).concat(['..sgggssgggs..', '..sgggssgggs..', '..ssssnsssss..', '..sbbbbbbbbs..', '...bbbmmbbb...', '....bmmmmb....']).concat(CRAFT.slice(10));
  var CRAFT_PAL = { c: '#5a3320', s: '#f3e2c0', g: '#d9a640', e: '#1b1020', n: '#8c5532', b: '#b8aec8', m: '#ff4f7b', a: '#8c5532', p: '#1b1020' };
  var BIRD_A = ['...kkk....', '..kkkkk...', '..kekkkyy.', '..kkkkk...', '.kkkwwkk..', 'kkkwwwkkk.', '.kkkkkkk..', '...b.b....', '..bbbbb...'];
  var BIRD_B = ['...kkk....', '..kkkkk...', '..kekkkyy.', 'wwkkkkkww.', 'wkkkkkkkw.', '.kkkkkkk..', '..kkkkk...', '...b.b....', '..bbbbb...'];
  var BIRD_PAL = { k: '#f3e2c0', e: '#1b1020', y: '#ff4f7b', w: '#d9a640', b: '#8a6424' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, pins, running, songT, beatN, swN, schedBar, readyT, beatPulse, swPulse;
  var crankBeats, grabId, lastA, spinT, ratchetT, slipT, stopT, stopPin, frozenVis, toothLit;
  var judgeW, judgeT, judgeX, judgeY, oopsT, happyT, swingOn, announceT;
  var score, perfects, goods, misses, hits, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function q(v) { return Math.round(v / 12) * 12; }

  function buildPins(demo) {
    var list = [], i;
    if (demo) {
      var dm = [2, 3, 4, 3, 2, 1, 2, 4];
      for (i = 0; i < dm.length; i++) list.push({ p: 2 + i, lane: dm[i], sw: false, res: '' });
      var ds = [5, 6, 4];
      for (i = 0; i < ds.length; i++) list.push({ p: 5 + i + SWING, lane: ds[i], sw: true, res: '' });
    } else {
      for (i = 0; i < MAIN_LANES.length; i++) list.push({ p: 4 + i, lane: MAIN_LANES[i], sw: false, res: '' });
      for (i = 0; i < SWING_LANES.length; i++) list.push({ p: 12 + i + SWING, lane: SWING_LANES[i], sw: true, res: '' });
    }
    list.sort(function (a, b) { return a.p - b.p; });
    return list;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    pins = buildPins(demoMode);
    running = false; songT = 0; beatN = -1; swN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; swPulse = 0;
    crankBeats = 0; grabId = null; lastA = 0; spinT = 0; ratchetT = 0; slipT = 0;
    stopT = 0; stopPin = null; frozenVis = 0; toothLit = [0, 0, 0, 0, 0, 0, 0];
    judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = COMB_Y - 140; oopsT = 0; happyT = 0;
    swingOn = demoMode; announceT = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; hits = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(1小節ずつ拍クロックから鳴らす): 歩くベース + 跳ねる裏の和音 ----
  function playBar(b) {
    if (demoMode || over) return;
    if (b >= 5) {
      game.audio.melody([['C5', 1], ['R', 1]], { tempo: BPM, wave: 'triangle', volume: 0.06, bass: [['C3', 2]], bassWave: 'triangle', bassVolume: 0.1 });
      return;
    }
    var mel = [];
    for (var i = 0; i < 4; i++) { mel.push(['R', SWING]); mel.push([STAB[b], 1 - SWING]); }
    var bass = [];
    for (var j = 0; j < 4; j++) bass.push([BASS[b][j], 1]);
    game.audio.melody(mel, { tempo: BPM, wave: 'triangle', volume: 0.05, bass: bass, bassWave: 'triangle', bassVolume: 0.1 });
  }

  // ---- 拍クロック(1本だけ)。表拍と跳ねる裏(2/3)の刻み。ヒットストップ中も止めない ----
  function onBeat(n) {
    beatPulse = 1;
    if (over || n > END_BEAT) return;
    sfx(n % 4 === 0 ? 2400 : 1900, 0.025, { wave: 'square', volume: n % 4 === 0 ? 0.035 : 0.022 });
    // 裏のピンが混ざる1小節目の2拍前に、鈴と鳥の宙返りで予告
    if (!demoMode && n === 10) {
      swingOn = true; announceT = 1.2;
      sfx(1568, 0.3, { wave: 'sine', volume: 0.12 });
      sfx(2093, 0.4, { wave: 'sine', volume: 0.08 });
    }
  }
  function onSwing(n) {
    swPulse = 1;
    if (over || n >= END_BEAT) return;
    sfx(2900, 0.018, { wave: 'square', volume: swingOn ? 0.02 : 0.012 });
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < 6 && songT >= schedBar * 4 * SPB - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    while (songT >= (swN + 1 + SWING) * SPB) { swN++; onSwing(swN); }
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = x; judgeY = y; }

  // ---- ピンが櫛歯を弾いた瞬間の判定(拍の頭/跳ねる裏からのずれ) ----
  function pluck(pn) {
    var d = songT - pn.p * SPB;
    var x = TOOTH_X[pn.lane];
    toothLit[pn.lane] = 0.3;
    if (Math.abs(d) <= GOOD_W) {
      pn.res = 'ok';
      var perfect = Math.abs(d) <= PERFECT_W;
      hits++; combo++; if (combo > maxCombo) maxCombo = combo;
      if (perfect) perfects++; else goods++;
      var pts = (perfect ? 100 : 50) + combo * 10 + (pn.sw ? 30 : 0);
      score += pts;
      happyT = 0.3;
      say(perfect ? 'PERFECT' : 'GOOD', x, COMB_Y - 150);
      sfx(TOOTH_HZ[pn.lane], 0.55, { wave: 'sine', volume: 0.22 });
      sfx(TOOTH_HZ[pn.lane] * 2, 0.12, { wave: 'triangle', volume: 0.05 });
      sfx(TOOTH_HZ[pn.lane] * 3, 0.045, { wave: 'sine', volume: 0.03 });
      game.fx.burst(x, COMB_Y, { color: perfect ? C.pink : C.brass, count: perfect ? 10 : 6, speed: 260 });
      if (!demoMode) game.feedback.good(x, COMB_Y - 40, { text: null, color: C.cream, count: 4, volume: 0.06 });
      if (!demoMode && !milestone && hits >= 12) {
        milestone = true;
        game.audio.play('se_milestone', 0.35);
        game.fx.popup(hits + ' / ' + pins.length, W / 2, 500, { color: C.pink, size: 72 });
      }
      if (!demoMode && !comboMile && combo >= 10) {
        comboMile = true;
        game.audio.play('se_powerup', 0.3);
        game.fx.popup('COMBO x' + combo, W / 2, 590, { color: C.brass, size: 64 });
      }
    } else {
      missPin(pn, d < 0 ? 'early' : 'late');
    }
  }

  function missPin(pn, why) {
    pn.res = 'miss';
    misses++; combo = 0;
    stopT = HIT_STOP; stopPin = pn; frozenVis = crankBeats; oopsT = 0.7;
    say('MISS', TOOTH_X[pn.lane], COMB_Y - 150);
    if (why === 'early') sfx(160, 0.12, { wave: 'square', volume: 0.08, slide: -60 });
    else sfx(110, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -30 });
  }

  // ---- クランクを回す(入力の本体。ゴーストも同じ関数を呼ぶ) ----
  function turnCrank(dRad) {
    if (!running || over || dRad <= 0) return;
    var prev = crankBeats;
    crankBeats += Math.min(dRad, 1.2) / TAU;
    spinT = 0.12;
    for (var i = 0; i < pins.length; i++) {
      var pn = pins[i];
      if (pn.res || pn.p <= prev || pn.p > crankBeats) continue;
      pluck(pn);
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    grabId = null;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 80;
      game.audio.play('se_success', 0.55);
      game.fx.flash('#ffffff', 0.2);
      for (var i = 0; i < 8; i++) game.fx.burst(game.random(150, 930), game.random(450, 1050), { color: [C.pink, C.brass, C.cream, C.mint][i % 4], count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (swPulse > 0) swPulse = Math.max(0, swPulse - dt * 5);
    if (judgeT > 0) judgeT -= dt;
    if (spinT > 0) spinT -= dt;
    if (ratchetT > 0) ratchetT -= dt;
    if (slipT > 0) slipT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (happyT > 0) happyT -= dt;
    if (announceT > 0) announceT -= dt;
    for (var t = 0; t < 7; t++) if (toothLit[t] > 0) toothLit[t] -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(stopPin ? TOOTH_X[stopPin.lane] : W / 2, COMB_Y, { text: null, shake: 8 });
        else game.fx.shake(5, 0.15);
        stopPin = null;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    var sb = songT / SPB;
    // すべり止め: 半拍以上ずれたら円筒が1拍ぶんすべって位置が戻る(取っ手の角度は変わらない)
    if (crankBeats < sb - 0.5) { crankBeats += 1; slipT = 0.25; sfx(90, 0.1, { wave: 'square', volume: 0.06 }); }
    else if (crankBeats > sb + 0.5) { crankBeats -= 1; slipT = 0.25; sfx(90, 0.1, { wave: 'square', volume: 0.06 }); }
    for (var i = 0; i < pins.length; i++) {
      var pn = pins[i];
      if (!pn.res && songT > pn.p * SPB + GOOD_W) missPin(pn, 'late');
    }
    if (!demoMode && songT >= END_BEAT * SPB + GOOD_W + 0.12) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function block(x, y, w, h, col, a) { game.draw.rect(q(x), q(y), Math.max(12, q(w)), Math.max(12, q(h)), col, a); }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.45, C.bg1], [0.7, C.bg0], [1, C.ink]]);
    for (var p = 0; p < 9; p++) game.draw.rect(p * 120 + 48, 230, 12, 1210, C.ink, 0.25);
    // 窓(暖かい光が脈打つ)
    var glow = 0.5 + 0.5 * Math.sin(t * 1.3);
    block(780, 252, 228, 180, C.woodD);
    block(792, 264, 204, 156, C.brass, 0.35 + glow * 0.2);
    game.draw.rect(888, 264, 12, 156, C.woodD);
    game.draw.rect(792, 336, 204, 12, C.woodD);
    // 棚と小箱
    block(60, 372, 300, 24, C.woodD);
    for (var b = 0; b < 4; b++) {
      block(72 + b * 72, 312 + (b % 2) * 12, 60, 60 - (b % 2) * 12, b % 2 ? C.wood : C.brassD);
      block(84 + b * 72, 324 + (b % 2) * 12, 36, 12, C.cream, 0.5);
    }
    // 舞う埃
    for (var d = 0; d < 10; d++) {
      var dx = (d * 113 + t * (14 + d * 3)) % 1080;
      var dy = 300 + ((d * 97 + t * 22) % 1100);
      game.draw.rect(q(dx), q(dy), 12, 12, C.cream, 0.12 + 0.1 * Math.sin(t * 2 + d));
    }
    // 作業台
    game.draw.rect(0, 1188, W, 252, C.woodD);
    for (var g = 0; g < 5; g++) {
      var y = 1212 + g * 48;
      game.draw.rect(0, y, W, 6, C.ink, 0.3);
      for (var knot = 0; knot < 5; knot++) {
        var x = 35 + knot * 212 + g % 2 * 38;
        game.draw.line(x, y + 20, x + 130, y + 24, C.wood, 3, 0.54);
        game.draw.line(x + 27, y + 26, x + 175, y + 27, C.wood, 2, 0.34);
      }
    }
  }

  function drawBox() {
    var t = game.time.elapsed;
    // 開いた蓋と背板
    block(96, 420, 888, 60, C.wood);
    block(108, 432, 864, 36, C.woodD);
    block(108, 480, 864, 540, C.woodD);
    for (var hinge = 0; hinge < 2; hinge++) {
      var hx = 156 + hinge * 672;
      game.draw.rect(hx, 442, 96, 52, C.brassD);
      game.draw.rect(hx + 5, 452, 86, 22, C.brass);
      game.draw.circle(hx + 15, 462, 5, C.ink);
      game.draw.circle(hx + 81, 462, 5, C.ink);
    }
    // 蓋の上の小鳥(跳ねる拍: 表で大きく、裏で小さく跳ぶ)
    var hop = beatPulse * 30 + swPulse * 14;
    var bf = (beatPulse > 0.5 || swPulse > 0.5) ? BIRD_B : BIRD_A;
    var by = 372 - hop;
    if (announceT > 0) by -= Math.sin(announceT * 8) * 24;
    game.draw.rect(504, 408, 72, 12, C.brassD);
    game.draw.sprite(bf, BIRD_PAL, 540, by, 12, { anchor: 'center', flipX: Math.floor(t * 0.8) % 2 === 0 });
  }

  function cylVis() { return stopT > 0 ? frozenVis : crankBeats; }

  function drawCylinder() {
    var vis = cylVis();
    var shake = slipT > 0 ? Math.sin(slipT * 80) * 8 : 0;
    // 帯で塗る円筒(上が明るく縁が暗い)
    for (var y = CYL_CY - CYL_R; y < CYL_CY + CYL_R; y += 12) {
      var s = (y + 6 - CYL_CY) / CYL_R;
      var c = Math.sqrt(Math.max(0, 1 - s * s));
      var col = c > 0.8 && s < 0.1 ? C.cream : c > 0.5 ? C.steel : C.steelD;
      game.draw.rect(CYL_X0 + shake, y, CYL_X1 - CYL_X0, 12, col);
    }
    // 回転の目盛り(拍の線=濃い、跳ねる裏の線=薄い)
    for (var k = Math.floor(vis) - 3; k <= Math.floor(vis) + 4; k++) {
      for (var h = 0; h < 2; h++) {
        var pos = k + (h ? SWING : 0);
        var phi = COMB_PHI - (pos - vis) * RAD_PER_BEAT;
        if (phi < -Math.PI / 2 + 0.05 || phi > Math.PI / 2 - 0.05) continue;
        var ly = CYL_CY + CYL_R * Math.sin(phi);
        game.draw.rect(CYL_X0 + shake, q(ly), CYL_X1 - CYL_X0, h ? 4 : 8, C.steelD, h ? (swingOn ? 0.5 : 0.2) : 0.8);
      }
    }
    // 端の真鍮の縁
    game.draw.rect(CYL_X0 - 24 + shake, CYL_CY - CYL_R + 12, 24, CYL_R * 2 - 24, C.brass);
    game.draw.rect(CYL_X1 + shake, CYL_CY - CYL_R + 12, 24, CYL_R * 2 - 24, C.brass);
    // ピン
    for (var i = 0; i < pins.length; i++) {
      var pn = pins[i];
      if (pn.res && pn !== stopPin) continue;
      var ph = COMB_PHI - (pn.p - vis) * RAD_PER_BEAT;
      if (ph < -Math.PI / 2 + 0.08 || ph > Math.PI / 2 - 0.05) continue;
      var py = CYL_CY + CYL_R * Math.sin(ph);
      var sz = pn.sw ? 32 : 48;
      var hh = Math.max(8, sz * Math.cos(ph));
      var x = TOOTH_X[pn.lane] + shake;
      if (pn === stopPin && stopT > 0) {
        game.draw.rect(x - sz, COMB_Y - sz, sz * 2, sz * 2, C.ink);
        game.draw.rect(x - sz + 6, COMB_Y - sz + 6, sz * 2 - 12, sz * 2 - 12, '#ffffff');
        continue;
      }
      game.draw.rect(x - sz / 2 - 6, py - hh / 2 - 6, sz + 12, hh + 12, C.ink);
      game.draw.rect(x - sz / 2, py - hh / 2, sz, hh, pn.sw ? C.pink : C.brass);
      game.draw.rect(x - sz / 2, py - hh / 2, sz, Math.max(4, hh * 0.3), C.cream, 0.6);
    }
  }

  function drawComb() {
    // 櫛歯の線(ここをピンが通る瞬間が拍)
    game.draw.rect(CYL_X0, COMB_Y - 3, CYL_X1 - CYL_X0, 6, C.pink, 0.55 + beatPulse * 0.4);
    for (var i = 0; i < 7; i++) {
      var lit = toothLit[i] > 0;
      var wob = lit ? Math.sin(toothLit[i] * 90) * 4 : 0;
      game.draw.rect(TOOTH_X[i] - 30 + wob, COMB_Y + 6, 60, COMB_BASE - COMB_Y - 6, C.ink);
      game.draw.rect(TOOTH_X[i] - 24 + wob, COMB_Y + 6, 48, COMB_BASE - COMB_Y - 6, lit ? C.cream : C.brass);
      game.draw.rect(TOOTH_X[i] - 24 + wob, COMB_Y + 6, 12, COMB_BASE - COMB_Y - 6, lit ? '#ffffff' : C.brassD, lit ? 1 : 0.6);
    }
    block(156, COMB_BASE, 768, 48, C.brass);
    block(156, COMB_BASE + 36, 768, 12, C.brassD);
  }

  function drawPanel() {
    var t = game.time.elapsed;
    block(96, 1092, 888, 96, C.wood);
    // 拍の灯(表4つ+跳ねる裏の小灯)
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var on = running && inBar === b;
      var lx = 300 + b * 160;
      game.draw.rect(lx - 30, 1110, 60, 60, C.ink);
      game.draw.rect(lx - 22, 1118, 44, 44, on ? (b === 0 ? C.pink : C.cream) : C.woodD);
      var son = running && swN >= 0 && swN % 4 === b && swPulse > 0.2;
      game.draw.rect(lx + 50, 1130, 24, 24, son ? C.mint : C.woodD, swingOn ? 1 : 0.5);
    }
    // 歯車(クランクの角度で回る)
    var ang = (crankBeats % 1) * TAU;
    var gx = [168, 912];
    for (var g = 0; g < 2; g++) {
      var dir = g ? -1 : 1;
      game.draw.circle(gx[g], 1140, 40, C.ink);
      game.draw.circle(gx[g], 1140, 32, C.brass);
      for (var k = 0; k < 6; k++) {
        var a = ang * dir * 1.5 + k * TAU / 6;
        game.draw.rect(q(gx[g] + Math.cos(a) * 40) - 6, q(1140 + Math.sin(a) * 40) - 6, 12, 12, C.brassD);
      }
      game.draw.circle(gx[g], 1140, 10, C.ink);
    }
    // シャフト(クランクから箱へ)
    game.draw.rect(528, 1188, 24, HUB_Y - 1188 - WHEEL_R + 10, C.brassD);
    // 職人
    var art = oopsT > 0 ? CRAFT_OOPS : happyT > 0 ? CRAFT_HAPPY : CRAFT;
    var bob = (stopT > 0 ? 0 : beatPulse * 12 + swPulse * 6);
    game.draw.sprite(art, CRAFT_PAL, 190, 1320 - bob + Math.sin(t * 2) * 3, 12, { anchor: 'center' });
    // 右の小物(ぜんまい鍵)
    var kx = 890, ky = 1330 + Math.sin(t * 1.7) * 6;
    block(kx - 12, ky - 60, 24, 84, C.brassD);
    block(kx - 48, ky - 96, 96, 36, C.brass);
    block(kx - 24, ky - 84, 48, 12, C.ink, 0.5);
  }

  function handlePos(a, r) { return { x: HUB_X + Math.sin(a) * r, y: HUB_Y - Math.cos(a) * r }; }

  function drawCrank() {
    var t = game.time.elapsed;
    var sb = songT / SPB;
    var ang = (crankBeats % 1) * TAU;
    var onPace = running && !over && Math.abs(crankBeats - sb) < 0.08 && sb > 0.3;
    // つかめる範囲(明るい縁)
    game.draw.circle(HUB_X, HUB_Y, WHEEL_R + 40, onPace ? C.mint : C.cream, onPace ? 0.25 : 0.08 + 0.04 * Math.sin(t * 3));
    game.draw.circle(HUB_X, HUB_Y, WHEEL_R + 12, C.ink);
    game.draw.circle(HUB_X, HUB_Y, WHEEL_R, C.wood);
    game.draw.circle(HUB_X, HUB_Y, WHEEL_R - 48, C.woodD);
    for (var s = 0; s < 4; s++) {
      var sa = ang + s * Math.PI / 2;
      var e = handlePos(sa, WHEEL_R - 20);
      game.draw.line(HUB_X, HUB_Y, e.x, e.y, C.wood, 20);
    }
    // 固定の印: 真上=拍の頭(大)、240度=跳ねる裏(小)
    var top = handlePos(0, WHEEL_R + 34);
    game.draw.rect(top.x - 24, top.y - 18, 48, 36, C.ink);
    game.draw.rect(top.x - 18, top.y - 12, 36, 24, beatPulse > 0.5 ? '#ffffff' : C.pink);
    var sw = handlePos(SWING * TAU, WHEEL_R + 30);
    game.draw.rect(sw.x - 18, sw.y - 18, 36, 36, C.ink);
    game.draw.rect(sw.x - 12, sw.y - 12, 24, 24, swPulse > 0.5 ? '#ffffff' : swingOn ? C.mint : C.steelD);
    if (!demoMode && !over) {
      var cue = grabId === null ? '指を置いて時計回り' : '桃色の印を追って 1拍で1周';
      txt(cue, W / 2, H - 33, 38, onPace ? C.mint : C.cream);
    }
    // 今いるべき角度(桃色の影の取っ手)
    if (running && !over) {
      var ga = (sb % 1) * TAU;
      if (sb < 0) ga = 0;
      var gp = handlePos(ga, CRANK_R);
      game.draw.circle(gp.x, gp.y, 50, C.pink, 0.22);
      game.draw.circle(gp.x, gp.y, 33, C.pink, 0.68);
      game.draw.circle(gp.x, gp.y, 21, C.woodD);
      var tail = handlePos(ga - 0.4, CRANK_R);
      game.draw.line(tail.x, tail.y, gp.x, gp.y, C.pink, 7, 0.74);
    } else if (readyT > 0) {
      var rp = handlePos(0, CRANK_R);
      game.draw.circle(rp.x, rp.y, 50, C.pink, 0.22 + 0.2 * Math.sin(t * 10));
    }
    // 取っ手(プレイヤー)
    var hp = handlePos(ang, CRANK_R);
    game.draw.line(HUB_X, HUB_Y, hp.x, hp.y, C.ink, 30);
    game.draw.line(HUB_X, HUB_Y, hp.x, hp.y, C.brass, 16);
    game.draw.circle(hp.x, hp.y, 46, C.ink);
    game.draw.circle(hp.x, hp.y, 38, spinT > 0 ? C.cream : C.brass);
    game.draw.circle(hp.x - 10, hp.y - 10, 12, '#ffffff', 0.6);
    if (ratchetT > 0) game.draw.circle(hp.x, hp.y, 56, C.pink, 0.4);
    game.draw.circle(HUB_X, HUB_Y, 34, C.ink);
    game.draw.circle(HUB_X, HUB_Y, 26, C.brass);
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, C.ink], [1, C.bg0]]);
    game.draw.rect(0, 218, W, 12, C.brass);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 52, C.cream, 'left');
    txt('BEST ' + prevBest, 40, 136, 32, C.brass, 'left');
    txt(hits + ' / ' + pins.length, W - 40, 70, 48, C.cream, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.rect(W - 76 - m * 48, 128, 36, 36, C.ink);
      game.draw.rect(W - 70 - m * 48, 134, 24, 24, m < MAX_MISS - misses ? C.pink : C.steelD);
    }
    if (combo >= 3) txt('COMBO x' + combo, W / 2, 196, 34, C.brass);
  }

  function drawScene() {
    drawRoom();
    drawBox();
    drawCylinder();
    drawComb();
    drawPanel();
    drawCrank();
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, 60, judgeW === 'MISS' ? C.pink : judgeW === 'PERFECT' ? C.cream : C.mint);
  }

  // ---- ATTRACT: ゴーストが拍の速さで回し、表と跳ねる裏のピンを鳴らす。8拍目の手前で手が止まってMISS ----
  var DEMO_CYC = 10.5 * SPB + 0.8;
  var demo = { t: 0, stall: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) initGame(true);
    tickWorld(dt);
    var sb = songT / SPB;
    demo.stall = sb > 7.72 && sb < 8.45;
    if (!demo.stall && running && !over && sb < 10) {
      var want = sb + 0.01 - crankBeats;
      if (want > 0) turnCrank(Math.min(want, 0.2) * TAU);
    }
  }

  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var dx = x - HUB_X, dy = y - HUB_Y;
    if (dx * dx + dy * dy > GRAB_R * GRAB_R) {
      game.audio.tone(200, 0.04, { wave: 'square', volume: 0.03 });
      return;
    }
    grabId = id;
    lastA = Math.atan2(dx, -dy);
    game.audio.tone(440, 0.03, { wave: 'square', volume: 0.04 });
  });
  game.onMove(function (x, y, id) {
    if (state !== S.PLAYING || grabId === null || id !== grabId || over) return;
    var dx = x - HUB_X, dy = y - HUB_Y;
    if (dx * dx + dy * dy < 36 * 36) return;
    var a = Math.atan2(dx, -dy);
    var d = a - lastA;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    lastA = a;
    if (d > 0) turnCrank(d);
    else if (d < -0.12 && ratchetT <= 0) {
      ratchetT = 0.12;
      game.audio.tone(260, 0.02, { wave: 'square', volume: 0.04 });
    }
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || id !== grabId) return;
    grabId = null;
    game.audio.tone(330, 0.03, { wave: 'triangle', volume: 0.03 });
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
      var hp = handlePos((crankBeats % 1) * TAU, CRANK_R);
      game.draw.hand(hp.x + 6, hp.y + (demo.stall ? -40 : 6), { press: !demo.stall, scale: 15 });
      txt(TITLE, W / 2, 84 + Math.sin(t * 3) * 4, 84, C.cream);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 168, 36, C.pink);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 44, C.brass);
      else txt('TAP TO START', W / 2, H * 0.975, 40, C.cream);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      block(84, H * 0.2, W - 168, H * 0.44, C.ink, 0.92);
      block(96, H * 0.2 + 12, W - 192, 12, C.pink);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 100, won ? C.mint : C.pink);
      txt('SCORE ' + score, W / 2, H * 0.33, 62, C.cream);
      txt(hits + ' / ' + pins.length, W / 2, H * 0.385, 56, C.brass);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.43, 32, C.cream);
      txt(maxCombo + ' COMBO', W / 2, H * 0.47, 40, C.brass);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.53, 62, C.pink);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.53, 44, C.brass);
      if (!won) txt('あと' + Math.max(1, pins.length - hits) + '個', W / 2, H * 0.59, 52, C.pink);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.cream);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, hits: hits, total: pins.length, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; swN = -1; schedBar = 0; crankBeats = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 640, 120, C.pink);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 640, 108, won ? C.mint : C.pink);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
