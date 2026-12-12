// K-X-0021v3-terrace-inlet-crank-count.js
// 棚田の水口まわし — 拍の打点ごとに円盤を一目盛りずつ指でなぞって回し、水口の板を札の数ぴったりだけ上げて田へ水を通す。拍型が4分→8分→3連と途中で切り替わる
// 操作: 下の円盤の縁を指で時計回りになぞって回す。上の三角の印を円盤の突起が1つ越えるごとに1目盛り(45度)。目盛りを越える瞬間が打点(下の札の点。前半は4分、中盤は8分、後半は3連)の頭ちょうどならPERFECT、少しずれるとGOOD、板が1段上がる。打点から外れた目盛りは空回り(板は上がらない)。逆回しは歯止めで止まる(罰なし)。1枚の田は1小節: 札の数字と柱の赤いリボンの段まで上げたら手を止める。上げすぎ(リボンを越える)は水があふれてMISS、小節の終わりに足りなければ水が足りずMISS。拍型が変わる小節の後半に、札がめくれて鈴が鳴り、拍木が次の拍型を鳴らして聞かせる
// 終わり: 96BPM・前奏1小節+6小節(約17.5秒・田6枚: 3/2→5/4→4/5段)を終えてMISSの田が2枚以内ならCLEAR(判定の点×連続+水の入った田のボーナス)。MISSの田3枚でGAME OVER
// @mechanic: count_exact
// @theme: terrace_paddy_inlet_crank_count_medley
// 世界観: 山あいの棚田の朝、麦わら帽子の農夫が水口の円盤の取っ手を拍に乗って回し、田ごとに決まった段数だけ板を上げて上の田から下の田へ水を分けていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・水の入った田の数・PERFECT/GOOD数・空回りと失敗の数・最大連続
// スタイル: HYPERCASUAL 3D
// @art-direction: wood
var STYLE = { bg: ['#fbfaf4', '#e6f2e2'], main: ['#5cc98a', '#4aa8ff', '#ffb547'], accent: ['#ff5a5f', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HYPERCASUAL 3D: 白に近い淡い背景、単色の丸い塊、真下に柔らかい影(半透明の楕円)。当たり判定は見た目の円盤そのもの
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], green: STYLE.main[0], water: STYLE.main[1], wood: STYLE.main[2],
    red: STYLE.accent[0], white: STYLE.accent[1],
    ink: '#3c4a46', soft: '#a8b8b0', greenD: '#3fa86c', greenL: '#a6e6bc', waterD: '#2a86e0', waterL: '#a8d8ff',
    woodD: '#d9902a', dry: '#d8bc8c', gold: '#ffc83c', good: '#3cc47a', hill: '#cfe8c8', hill2: '#b8dcb4', sky: '#eaf6ff'
  };

  var TITLE = 'WATER GATE';
  var BPM = 96;
  var SPB = 60 / BPM;              // 1拍 0.625秒
  var BAR = SPB * 4;               // 1小節 2.5秒
  var LEAD = 0.06;
  var PERF_W = 0.06, GOOD_W = 0.12;
  var TIME_LIMIT = 18;             // 前奏1小節 + 田6枚×1小節 = 7小節 = 17.5秒。放置でも READY 0.8 + 17.5 + 余韻 1.6 = 19.9秒
  var FAIL_MAX = 3;
  var HIT_STOP = 0.4, OUTRO = 1.6;
  var PAT = {
    A: { offs: [0, 1, 2, 3], col: '#4aa8ff' },                                  // 4分
    B: { offs: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], col: '#ff9f43' },              // 8分
    C: { offs: [0, 2 / 3, 4 / 3, 2, 8 / 3, 10 / 3], col: '#a66cff' }            // 3連(2拍に3つ)
  };
  var PLAN = ['', 'A', 'A', 'B', 'B', 'C', 'C'];
  var TARGET = [0, 3, 2, 5, 4, 4, 5];
  var DEMO_PLAN = ['', 'A', 'A'];
  var DEMO_TARGET = [0, 3, 2];

  var WX = 540, WY = Math.round(H * 0.8), WR = 185;            // 円盤
  var GL = 400, GR = 680, GBOT = Math.round(H * 0.52), RUNG = 58;  // 水口の柱と板
  var CARD_Y = Math.round(H * 0.625);
  var TERR_Y = Math.round(H * 0.137);
  var BANNER_Y = Math.round(H * 0.4);

  // 伴奏(オリジナル): 拍型ごとに刻みが変わる。打点は拍木で軽く鳴らす
  var MEL = {
    A: [['C5', 1], ['E5', 1], ['G5', 1], ['E5', 1]],
    B: [['G5', 0.5], ['E5', 0.5], ['C5', 0.5], ['E5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 1]],
    C: [['E5', 2 / 3], ['G5', 2 / 3], ['A5', 2 / 3], ['G5', 2 / 3], ['E5', 2 / 3], ['D5', 2 / 3]],
    I: [['C5', 2], ['G4', 2]]
  };
  var BASS = {
    A: [['C3', 1], ['G2', 1], ['A2', 1], ['G2', 1]],
    B: [['F2', 0.5], ['F3', 0.5], ['F2', 0.5], ['F3', 0.5], ['G2', 0.5], ['G3', 0.5], ['G2', 0.5], ['G3', 0.5]],
    C: [['A2', 2], ['E2', 2]],
    I: [['C3', 1], ['G2', 1], ['C3', 1], ['G2', 1]]
  };

  // ---- スプライト(麦わら帽子の農夫) ----
  var FARMER = [
    '....hhhh....', '..hhhhhhhh..', 'hhhhrrrrhhhh', '...ssssss...', '...sEssEs...', '...pssssp...', '....smms....',
    '..bbbbbbbb..', '.sbbbbbbbbs.', '.s.bbbbbb.s.', '...bbbbbb...', '...nn..nn...', '...kk..kk...'
  ];
  var FARMER_JOY = [
    '....hhhh....', '..hhhhhhhh..', 'hhhhrrrrhhhh', 's..ssssss..s', 's..sEssEs..s', '.s.pssssp.s.', '..ssmmmmss..',
    '...bbbbbb...', '...bbbbbb...', '...bbbbbb...', '...bbbbbb...', '..nn....nn..', '..kk....kk..'
  ];
  var FARMER_OOPS = FARMER.slice();
  FARMER_OOPS[4] = '...sOssOs...';
  FARMER_OOPS[6] = '....sOOs....';
  var FPAL = { h: '#ffd36b', r: '#ff5a5f', s: '#ffd2b0', E: '#3c4a46', O: '#3c4a46', p: '#ffa8a8', m: '#e06060', b: '#5a7ad8', n: '#3c4a8a', k: '#6a4a3a' };
  var FWHITE = { h: '#ffffff', r: '#ffffff', s: '#ffffff', E: '#ffffff', O: '#ffffff', p: '#ffffff', m: '#ffffff', b: '#ffffff', n: '#ffffff', k: '#ffffff' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, plan, target, gates, endT, running, songT, beatN, schedBar, readyT, beatPulse;
  var wh, pressing, handA;
  var over, won, outroT, score, perfects, goods, slips, fails, watered, combo, maxCombo, prevBest, milestone;
  var judgeW, judgeC, judgeT, stopT, stopKind, flipT, cueBar, level, splashT, flowT, joyT, oopsT, tickT;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    plan = demoMode ? DEMO_PLAN : PLAN;
    target = demoMode ? DEMO_TARGET : TARGET;
    gates = [null];
    for (var g = 1; g < plan.length; g++) gates.push({ key: plan[g], N: target[g], count: 0, used: {}, res: '', perfAll: true });
    endT = plan.length * BAR;
    running = demoMode; songT = demoMode ? 2.4 * SPB : 0; beatN = demoMode ? 2 : -1; schedBar = demoMode ? 99 : 0;
    readyT = demoMode ? 0 : 0.8; beatPulse = 0;
    wh = { a: null, acc: 0, notches: 0 }; pressing = false; handA = -90;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; slips = 0; fails = 0; watered = 0;
    combo = 0; maxCombo = 0; prevBest = game.best || 0; milestone = false;
    judgeW = ''; judgeC = C.ink; judgeT = 0; stopT = 0; stopKind = ''; flipT = 0; cueBar = -1; level = 0;
    splashT = 0; flowT = 0; joyT = 0; oopsT = 0; tickT = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }
  function barOf(t) { return Math.floor(t / BAR); }
  function curGate() {
    var g = Math.max(1, Math.min(plan.length - 1, barOf(songT + GOOD_W)));
    return gates[g];
  }
  function gateIdx() { return Math.max(1, Math.min(plan.length - 1, barOf(songT + GOOD_W))); }
  function cardKey() {
    var b = Math.max(0, barOf(songT));
    var k = plan[Math.max(1, b)] || 'A';
    var inBar = songT / SPB - b * 4;
    if (b >= 1 && plan[b + 1] && plan[b + 1] !== plan[b] && inBar >= 2) k = plan[b + 1];   // 予告: 後半で次の拍型
    if (b === 0) k = plan[1];
    return k;
  }

  // ---- 伴奏 ----
  function clickLine(offs, from, to, hi, lo) {
    var line = [], t = from;
    for (var i = 0; i < offs.length; i++) {
      var o = offs[i];
      if (o < from - 0.001 || o >= to - 0.001) continue;
      if (o > t + 0.001) line.push(['R', o - t]);
      line.push([o % 1 === 0 ? hi : lo, 0.08]);
      t = o + 0.08;
    }
    if (to > t + 0.001) line.push(['R', to - t]);
    return line;
  }
  function playBar(b) {
    if (demoMode || over || b >= plan.length) return;
    var k = plan[b] || 'I';
    game.audio.melody(MEL[k], { tempo: BPM, wave: 'triangle', volume: 0.06, bass: BASS[k], bassWave: 'triangle', bassVolume: 0.12 });
    var offs = PAT[plan[b] || 'A'].offs;
    var nk = plan[b + 1];
    if (b >= 1 && nk && nk !== plan[b]) {
      // 拍型の予告: 前半は今の拍木、後半(3・4拍目)は次の拍型を高い拍木で聞かせる
      var nOffs = PAT[nk].offs.map(function (o) { return o + 2; });
      game.audio.melody(clickLine(offs, 0, 2, 'G5', 'D5'), { tempo: BPM, wave: 'square', volume: 0.035 });
      game.audio.melody([['R', 2]].concat(clickLine(nOffs, 2, 4, 'E6', 'B5').slice(0)), { tempo: BPM, wave: 'square', volume: 0.05 });
    } else {
      game.audio.melody(clickLine(offs, 0, 4, 'G5', 'D5'), { tempo: BPM, wave: 'square', volume: 0.035 });
    }
  }

  // ---- 拍クロック(1本) ----
  function onBeat(n) {
    beatPulse = 1;
    if (over) return;
    var b = Math.floor(n / 4), ib = n % 4;
    if (b === 0) sfx(ib === 0 ? 'C6' : 'G5', 0.04, { wave: 'square', volume: 0.05 });
    if (ib === 2 && b >= 1 && plan[b + 1] && plan[b + 1] !== plan[b]) {
      flipT = 0.3; cueBar = b;
      sfx('A6', 0.18, { wave: 'triangle', volume: 0.07 });
      sfx('E6', 0.25, { wave: 'triangle', volume: 0.05 });
    }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < plan.length && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB <= endT + 0.001) { beatN++; onBeat(beatN); }
    if (over) return;
    for (var g = 1; g < plan.length; g++) {
      var G = gates[g];
      if (G.res || songT < (g + 1) * BAR - GOOD_W) continue;
      resolveGate(g);
    }
  }

  function resolveGate(g) {
    var G = gates[g];
    if (G.res) return;
    if (G.count === G.N) {
      G.res = 'ok'; watered++;
      score += 200 + (G.perfAll ? 100 : 0);
      flowT = 1.0; joyT = 0.8;
      game.fx.burst(W / 2, GBOT + 140, { color: C.water, count: 14, speed: 320 });
      if (!demoMode) {
        game.audio.play('se_powerup', 0.4);
        if (!milestone && watered >= 3) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup(watered + ' / ' + (plan.length - 1), W / 2, TERR_Y + 140, { color: C.waterD, size: 80 });
        }
      }
    } else {
      failGate(G, 'short');
    }
  }
  function failGate(G, kind) {
    G.res = kind; fails++; combo = 0;
    stopT = HIT_STOP; stopKind = kind; oopsT = 1.0;
    say('MISS', C.red);
    if (kind === 'over') { splashT = 0.9; sfx(900, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -700 }); }
    else sfx(160, 0.35, { wave: 'triangle', volume: 0.09, slide: -60 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO; pressing = false;
    if (ok) {
      score += watered * 100;
      joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(300, 1200), { color: i % 2 ? C.water : C.green, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 1目盛り(突起が印を越えた瞬間)の判定 ----
  function notch(te) {
    tickT = 0.12;
    var g = barOf(te + GOOD_W);
    var G = g >= 1 && g < plan.length ? gates[g] : null;
    if (!G || G.res) {
      sfx('D5', 0.03, { wave: 'square', volume: 0.04 });
      return 'free';
    }
    if (G.count >= G.N) { failGate(G, 'over'); return 'over'; }
    var offs = PAT[G.key].offs, best = -1, bd = 9;
    for (var i = 0; i < offs.length; i++) {
      if (G.used[i]) continue;
      var d = Math.abs(te - (g * 4 + offs[i]) * SPB);
      if (d < bd) { bd = d; best = i; }
    }
    if (best >= 0 && bd <= GOOD_W) {
      var perfect = bd <= PERF_W;
      G.used[best] = true; G.count++;
      if (!perfect) G.perfAll = false;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      score += (perfect ? 100 : 60) + Math.min(10, combo) * 5;
      if (perfect) perfects++; else goods++;
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.gold : C.good);
      var ry = GBOT - G.count * RUNG;
      if (demoMode) game.fx.burst(W / 2, ry, { color: C.waterL, count: 6, speed: 200 });
      else {
        game.feedback.good(W / 2, ry, { text: null, color: perfect ? C.gold : C.good, count: perfect ? 10 : 6, volume: 0.35 });
        sfx(['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'][Math.min(7, G.count - 1)], 0.08, { wave: 'triangle', volume: 0.07 });
        if (G.count === G.N) sfx('C6', 0.15, { wave: 'triangle', volume: 0.06, slide: 200 });
      }
      return 'hit';
    }
    G.perfAll = false; slips++; combo = 0;
    say('MISS', C.soft);
    sfx(300, 0.06, { wave: 'square', volume: 0.04, slide: -120 });
    return 'slip';
  }

  // ---- 円盤を回す(本番もデモも同じ) ----
  function feedAngle(x, y) {
    var dx = x - WX, dy = y - WY, r = Math.sqrt(dx * dx + dy * dy);
    if (r < 50 || r > 470) { wh.a = null; return 'none'; }
    var a = Math.atan2(dy, dx) * 180 / Math.PI;
    handA = a;
    if (wh.a === null) { wh.a = a; return 'start'; }
    var d = a - wh.a;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    wh.a = a;
    if (d < 0) { wh.acc = Math.max(wh.notches * 45 - 20, wh.acc + d); return 'back'; }
    wh.acc += d;
    var res = 'move';
    var guard = 0;
    while (wh.acc >= (wh.notches + 1) * 45 && guard++ < 4) { wh.notches++; res = notch(songT); }
    return res;
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (flipT > 0) flipT -= dt;
    if (splashT > 0) splashT -= dt;
    if (flowT > 0) flowT -= dt;
    if (joyT > 0) joyT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (tickT > 0) tickT -= dt;
    var G = curGate();
    var lv = G ? G.count : 0;
    level += (lv - level) * Math.min(1, dt * 14);
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(W / 2, GBOT - level * RUNG, { text: null, shake: 10 });
          if (fails >= FAIL_MAX) finish(false);
        } else {
          game.fx.shake(6, 0.15);
        }
      }
    }
    if (!demoMode && !over && running && gates[plan.length - 1].res && stopT <= 0) finish(fails < FAIL_MAX);
    if (!demoMode && !over && songT > TIME_LIMIT + 1) finish(fails < FAIL_MAX);
  }

  // ---- 描画(丸い塊 + 真下の柔らかい影) ----
  function circ(x, y, r, col, a) { if (r > 0) game.draw.circle(x, y, r, col, a); }
  function ell(x, y, rx, ry, col, a) {
    for (var dy = -ry; dy <= ry; dy += 4) {
      var hw = rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
      game.draw.rect(x - hw, y + dy, hw * 2, 4, col, a);
    }
  }
  function shadow(x, y, rx) { ell(x, y, rx, rx * 0.26, '#2a3a30', 0.12); }
  function rrect(x, y, w, h, r, col) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    game.draw.rect(x + r, y, w - 2 * r, h, col);
    game.draw.rect(x, y + r, w, h - 2 * r, col);
    circ(x + r, y + r, r, col); circ(x + w - r, y + r, r, col);
    circ(x + r, y + h - r, r, col); circ(x + w - r, y + h - r, r, col);
  }
  function blob(x, y, r, col) {
    circ(x, y, r, col);
    circ(x - r * 0.35, y - r * 0.35, r * 0.32, '#ffffff', 0.35);
  }
  function txt(str, x, y, sz, col, align) {
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function drawBackground() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.sky], [0.35, C.bg0], [1, C.bg1]]);
    // 遠くの山と段々の畦(丸い塊)
    for (var m = 0; m < 5; m++) blob(m * 260 + 40, 470 + (m % 2) * 30, 200, m % 2 ? C.hill : C.hill2);
    for (var c = 0; c < 3; c++) {
      var cx = ((c * 400 + t * 14) % 1400) - 160, cy = 380 + c * 30;
      circ(cx, cy, 34, '#ffffff', 0.9); circ(cx + 40, cy + 6, 26, '#ffffff', 0.9);
    }
  }

  function drawTerraces() {
    var gi = gateIdx();
    for (var g = 1; g < plan.length; g++) {
      var x = 70 + (g - 1) * 160, y = TERR_Y + (g - 1) * 10;
      var G = gates[g];
      var col = G.res === 'ok' ? C.water : G.res ? C.dry : C.greenL;
      shadow(x + 65, y + 66, 70);
      rrect(x, y, 130, 56, 22, col);
      if (G.res === 'ok') circ(x + 40, y + 20, 8, '#ffffff', 0.7);
      if (g === gi && !G.res && running) {
        game.draw.rect(x + 20, y + 64, 90, 8, PAT[G.key].col);
        circ(x + 65, y - 22 - beatPulse * 6, 12, PAT[G.key].col);
      }
    }
  }

  function drawGate() {
    var t = game.time.elapsed;
    var gi = gateIdx(), G = gates[gi];
    var N = G ? G.N : 0;
    var gap = level * RUNG;
    // 奥の水路(板の下の隙間から見える)
    rrect(GL + 20, GBOT - 420, GR - GL - 40, 420, 30, C.water);
    for (var w = 0; w < 5; w++) game.draw.rect(GL + 40 + ((w * 70 + t * 60) % 200), GBOT - 360 + w * 60, 50, 6, C.waterL);
    // 手前の田(水が入ると青く光る)
    shadow(W / 2, GBOT + 196, 470);
    rrect(40, GBOT + 40, W - 80, 150, 60, C.greenD);
    rrect(56, GBOT + 50, W - 112, 124, 52, C.green);
    var fill = G && G.res === 'ok' ? 1 : Math.min(1, level / Math.max(1, N)) * 0.6;
    if (fill > 0.02) rrect(W / 2 - 300 * fill, GBOT + 66, 600 * fill, 90, 40, C.waterL);
    for (var s = 0; s < 9; s++) circ(110 + s * 110, GBOT + 150 + (s % 2) * 8, 10, C.greenL);   // 苗
    // 板の下から流れ出る水
    if (gap > 4) {
      rrect(GL + 30, GBOT - gap, GR - GL - 60, gap + 60, 20, C.water);
      for (var f = 0; f < 4; f++) circ(GL + 70 + f * 60, GBOT + 50 + ((t * 120 + f * 30) % 50), 10, C.waterL);
    }
    // あふれ(上げすぎ)
    if (splashT > 0) {
      for (var p = 0; p < 7; p++) blob(W / 2 + Math.cos(p) * 260 * (1 - splashT * 0.6), GBOT - 40 - Math.abs(Math.sin(p * 1.7)) * 160 * splashT, 30 + p * 3, C.water);
    }
    // 柱(段の目盛り) + 赤いリボン(目標の段)
    shadow(GL, GBOT + 30, 46); shadow(GR, GBOT + 30, 46);
    rrect(GL - 30, GBOT - 560, 60, 590, 26, C.woodD);
    rrect(GR - 30, GBOT - 560, 60, 590, 26, C.woodD);
    for (var r = 1; r <= 7; r++) {
      var ry = GBOT - r * RUNG;
      game.draw.rect(GL - 30, ry - 3, 60, 6, r <= Math.round(level) ? C.white : '#b87420');
      game.draw.rect(GR - 30, ry - 3, 60, 6, r <= Math.round(level) ? C.white : '#b87420');
    }
    if (N > 0) {
      var ty = GBOT - N * RUNG;
      var reached = G.count >= N;
      blob(GL - 56, ty, 22, reached ? C.good : C.red);
      game.draw.rect(GL - 90, ty + 10, 30, 40, reached ? C.good : C.red);
      // 数字の札
      shadow(GR + 110, GBOT - 380, 60);
      rrect(GR + 50, GBOT - 520, 120, 120, 30, C.white);
      txt('' + N, GR + 110, GBOT - 460, 90, reached ? C.good : C.red);
    }
    // 板(ヒットストップで白く光って膨らむ)
    var white = stopT > 0;
    var big = white ? 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.15 : 1;
    var bw = (GR - GL + 40) * big, bh = 250 * big;
    var by = GBOT - gap - bh;
    rrect(W / 2 - bw / 2, by, bw, bh, 30, white ? C.white : C.wood);
    if (!white) {
      game.draw.rect(W / 2 - bw / 2 + 30, by + 60, bw - 60, 10, C.woodD);
      game.draw.rect(W / 2 - bw / 2 + 30, by + 150, bw - 60, 10, C.woodD);
      circ(W / 2, by + 30, 14, C.woodD);
    }
  }

  function drawFarmer() {
    var hop = joyT > 0 ? Math.abs(Math.sin(game.time.elapsed * 12)) * 30 : beatPulse * 8;
    var x = 190, y = GBOT - 150 - hop;
    shadow(x, GBOT - 40, 80);
    var art = oopsT > 0 ? FARMER_OOPS : joyT > 0 ? FARMER_JOY : FARMER;
    game.draw.sprite(art, stopT > 0 ? FWHITE : FPAL, x, y, 13, { anchor: 'center' });
  }

  // ---- 拍型の札: 4拍の箱に打点。札の数だけ色付き、残りは白抜き(止める打点) ----
  function drawCard() {
    var k = cardKey(), p = PAT[k];
    var flip = flipT > 0 ? 1 - Math.abs(flipT / 0.3 - 0.5) * 2 : 0;
    var gi = gateIdx(), G = gates[gi];
    var b = barOf(songT);
    var showNext = k !== (plan[Math.max(1, b)] || 'A') && b >= 1;
    var y0 = CARD_Y, hgt = 120 * (1 - flip * 0.8);
    shadow(W / 2, y0 + 140, 460);
    rrect(60, y0 + (120 - hgt) / 2, W - 120, hgt, 36, flipT > 0 && Math.floor(game.time.elapsed * 16) % 2 ? C.gold : C.white);
    game.draw.rect(100, y0 + (120 - hgt) / 2, W - 200, 10, p.col);
    if (flipT > 0.05) return;
    var inBar = songT / SPB - b * 4;
    for (var i = 0; i < p.offs.length; i++) {
      var o = p.offs[i], x = 130 + o * 205, y = y0 + 68;
      var col = p.col, hollow = false;
      if (!showNext && G && b === gi) {
        if (G.used[i]) col = C.good;
        else if (i >= G.N) hollow = true;
      } else if (showNext || b === 0) {
        hollow = i >= (b === 0 ? target[1] : target[Math.min(plan.length - 1, b + 1)]);
      }
      var on = running && inBar >= o && inBar < o + 0.18;
      circ(x, y, on ? 28 : 22, col);
      if (hollow) circ(x, y, 14, C.white);
    }
    if (running && inBar >= 0 && inBar < 4) game.draw.rect(130 + inBar * 205 - 3, y0 + 26, 6, 80, C.ink);
  }

  function drawWheel() {
    var t = game.time.elapsed;
    shadow(WX, WY + WR + 30, WR + 30);
    circ(WX, WY, WR + 16, C.soft);
    circ(WX, WY, WR, C.white);
    circ(WX, WY, WR * 0.55, '#f2f6f0');
    var rot = wh.acc * Math.PI / 180;
    var G = curGate();
    var pc = G ? PAT[G.key].col : C.water;
    for (var i = 0; i < 8; i++) {
      var a = rot + i * Math.PI / 4 - Math.PI / 2 + Math.PI / 8;
      blob(WX + Math.cos(a) * (WR - 34), WY + Math.sin(a) * (WR - 34), 20, i === 0 ? C.wood : pc);
    }
    // 上の三角の印(突起がここを越えると1目盛り)
    var py = WY - WR - 24;
    circ(WX, py, tickT > 0 ? 26 : 20, tickT > 0 ? C.gold : C.red);
    game.draw.rect(WX - 4, py, 8, 34, tickT > 0 ? C.gold : C.red);
    // 取っ手
    var ha = handA * Math.PI / 180;
    var hx = WX + Math.cos(ha) * (WR + 6), hy = WY + Math.sin(ha) * (WR + 6);
    if (!pressing && !demoMode) { hx = WX + Math.cos(rot - Math.PI / 2) * (WR + 6); hy = WY + Math.sin(rot - Math.PI / 2) * (WR + 6); }
    shadow(hx, hy + 40, 34);
    blob(hx, hy, 34 + (pressing ? 4 : Math.sin(t * 6) * 3), C.wood);
    circ(WX, WY, 30, C.soft);
  }

  function drawHud(play) {
    game.draw.gradient(0, 230, [[0, '#ffffff'], [1, '#eef6ea']]);
    game.draw.rect(0, 224, W, 6, C.greenL);
    if (!play) return;
    txt('SCORE ' + score, 40, 64, 48, C.ink, 'left');
    txt('BEST ' + prevBest, 40, 124, 30, C.woodD, 'left');
    txt(watered + ' / ' + (plan.length - 1), W - 50, 64, 46, C.waterD, 'right');
    for (var m = 0; m < FAIL_MAX; m++) circ(W - 200 + m * 56, 130, 18, m < fails ? C.red : '#dde6dc');
    var progress = running ? Math.max(0, Math.min(1, songT / endT)) : 0;
    rrect(40, 176, W - 80, 20, 10, '#dde6dc');
    if (progress > 0.02) rrect(40, 176, (W - 80) * progress, 20, 10, C.green);
    if (combo >= 3) txt('COMBO ' + combo, W / 2, 124, 34, C.woodD);
  }

  function drawScene() {
    drawBackground();
    drawTerraces();
    drawGate();
    drawFarmer();
    drawCard();
    drawWheel();
    if (judgeT > 0) txt(judgeW, W / 2, BANNER_Y - 120, 66, judgeC);
  }

  // ---- ATTRACT: 1枚目は3段ぴったりで水を通し、2枚目は勢いで3段回してあふれさせる(MISS) ----
  var demo = { t: 0, x: WX, y: WY - WR };
  var DEMO_CR = [4, 5, 6, 8, 9, 10];   // 目盛りを越える拍(1枚目3つ、2枚目は2つ+上げすぎ1つ)
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > endT + 0.9) initGame(true);
    var beat = songT / SPB, j = 0;
    while (j < DEMO_CR.length && DEMO_CR[j] <= beat) j++;
    var acc;
    if (j < DEMO_CR.length) {
      var next = DEMO_CR[j], prev = j > 0 ? DEMO_CR[j - 1] : -9, lead = Math.min(0.9, next - prev);
      var k = Math.max(0, Math.min(1, (beat - (next - lead)) / lead));
      acc = 45 * j + 3 + 43 * k;
    } else acc = 45 * j + 3;
    var a = (-90 + acc) * Math.PI / 180;
    var x = WX + Math.cos(a) * (WR + 6), y = WY + Math.sin(a) * (WR + 6);
    if (wh.a === null) feedAngle(WX + Math.cos(-Math.PI / 2) * WR, WY - WR);
    feedAngle(x, y);
    demo.x = x; demo.y = y;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    pressing = true;
    var r = feedAngle(x, y);
    if (r === 'none') game.audio.tone('C4', 0.05, { wave: 'triangle', volume: 0.05 });
    else game.audio.tone('E5', 0.03, { wave: 'triangle', volume: 0.04 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || over || !pressing || readyT > 0) return;
    var r = feedAngle(x, y);
    if (r === 'back') game.audio.tone('A3', 0.02, { wave: 'square', volume: 0.02 });
    else if (r === 'over') game.fx.burst(W / 2, GBOT - 200, { color: C.water, count: 10, speed: 300 });
  });
  game.onRelease(function () {
    if (state !== S.PLAYING) return;
    if (pressing && !over) game.audio.tone('G4', 0.03, { wave: 'triangle', volume: 0.03 });
    pressing = false; wh.a = null;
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
      game.draw.hand(demo.x, demo.y, { press: true, scale: 12 });
      txt(TITLE, W / 2, 84 + Math.sin(t * 3) * 4, 92, C.waterD);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 174, 38, C.woodD);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 52, C.red);
      else txt('TAP TO START', W / 2, H * 0.965, 48, C.ink);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      shadow(W / 2, 1210, 420);
      rrect(70, 300, W - 140, 880, 60, C.white);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.good : C.red);
      txt('SCORE ' + score, W / 2, 540, 66, C.ink);
      txt(watered + ' / ' + (plan.length - 1), W / 2, 640, 64, C.waterD);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + (slips + fails), W / 2, 740, 36, C.ink);
      txt('COMBO ' + maxCombo, W / 2, 820, 48, C.woodD);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.woodD);
      if (!won && watered < 4) txt('あと' + (4 - watered) + '枚', W / 2, 1020, 58, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1110, 42, C.ink);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, watered: watered, total: plan.length - 1, perfect: perfects, good: goods, slip: slips, fail: fails, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, BANNER_Y, 120, C.waterD);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, BANNER_Y, 110, won ? C.good : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
