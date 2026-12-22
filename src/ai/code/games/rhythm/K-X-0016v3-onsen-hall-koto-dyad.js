// K-X-0016v3-onsen-hall-koto-dyad.js
// 湯宿広間の琴の二本押さえ — 師匠が跳ねる拍で弾いた手本のうち、二本の弦が同時に鳴った音だけを、次の小節の同じ跳ねる拍で二本指で二本同時に押さえて返す。一本だけ鳴った音は返さずに見送る
// 操作: 画面下の琴の5本の弦を指で押さえる(押した瞬間で判定)。上の師匠の琴が1小節の手本を弾く(長・短に跳ねる8分)。次の小節で手本の音が自分の琴に返ってくる: 鳴る1拍前から、その弦が震えて押さえ所に点の輪が縮んでいく。輪が二つ横棒で結ばれていたら、輪が閉じる跳ねた拍の頭で二本指で二本同時に押さえる(ずれでPERFECT/GOOD)。輪が一つだけの音は押さえずに見送る(見送るとNICE)。一つの輪を押さえる・二本のうち一本だけ・違う弦・押さえ漏れはMISS。音の無い時の押さえは罰なし
// 終わり: 前奏1小節+3ラウンド(手本1小節→返し1小節、120BPM・7小節・14秒・二本押さえ9回+見送り5回)を返し切ってMISS 3回以内ならCLEAR(判定点+連続+見送り+残り)。MISS 4回で師匠が撥を置いてGAME OVER
// @mechanic: pinch_zone
// @theme: mountain_inn_hall_koto_dyad
// 世界観: 山あいの温泉宿の広間で、湯上がりの客の前に座った若い琴の弾き手が、向かいの師匠が跳ねる拍で弾いた手本のうち二本同時に鳴った和音だけを聞き分け、次の小節で二本の弦を同時に押さえて返す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・返せた和音の数・見送れた単音の数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 70s MONO
// @art-direction: wood
var STYLE = { bg: ['#000000', '#0c0c0c'], main: ['#ffffff', '#ffb000', '#30d8ff'], accent: ['#ff3a6a', '#9a9a9a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s MONO: 黒地に白ドットだけで描き、画面の帯ごとに色セロハン(琥珀・水色)を重ねる。伴奏は矩形波、箏は三角波と短い倍音
  var C = {
    bk: STYLE.bg[0], bk2: STYLE.bg[1], wh: STYLE.main[0], amber: STYLE.main[1], cyan: STYLE.main[2],
    red: STYLE.accent[0], gy: STYLE.accent[1], dg: '#4a4a4a'
  };
  var PAL = { w: C.wh, g: C.gy, d: C.dg };

  var TITLE = 'KOTO PINCH';
  var BPM = 120;
  var SPB = 60 / BPM;              // 1拍 0.5秒
  var BAR = SPB * 4;               // 1小節 2秒
  var SWING = 2 / 3;               // 跳ねる8分: 拍の2/3のところが裏
  var LEAD = 0.06;
  var PERF_W = 0.05, GOOD_W = 0.1, PAIR_T = 0.1;
  var MAX_MISS = 4, HIT_STOP = 0.38, OUTRO = 1.6;
  var TIME_LIMIT = 14;             // 前奏1小節+6小節 = 14秒。放置でも READY0.8+14+余韻1.6 で終わる
  var NBARS = 7;
  var MODEL_BARS = [1, 3, 5];      // 手本の小節。返しはその次の小節
  // [拍, 0=表/1=跳ねた裏, 'D'=二本 'S'=一本]。裏の直後の表には音を置かない(窓が重ならない)
  var RHY = [
    [[0, 0, 'D'], [1, 0, 'S'], [2, 0, 'D'], [2, 1, 'S']],
    [[0, 0, 'D'], [0, 1, 'S'], [1, 1, 'D'], [3, 0, 'D'], [3, 1, 'S']],
    [[0, 0, 'D'], [0, 1, 'D'], [1, 1, 'S'], [2, 1, 'D'], [3, 1, 'D']]
  ];
  // ATTRACT: 二本は押さえ、一本は見送る。最後の二本を一本指で押さえて失敗して見せる
  var DEMO_RHY = [[0, 0, 'D', 1, 3], [1, 0, 'S', 2, -1], [2, 0, 'D', 0, 2], [2, 1, 'S', 4, -1], [3, 0, 'D', 2, 4]];
  var NSTR = 5;
  var SX = [180, 360, 540, 720, 900];
  var SCALE = ['D5', 'E5', 'F5', 'A5', 'Bb5'];
  var LOW = ['D4', 'E4', 'F4', 'A4', 'Bb4'];

  // ---- 画面配置 ----
  var T_Y = Math.round(H * 0.2);            // 師匠
  var TK_Y = Math.round(H * 0.31);          // 師匠の琴
  var BAND1 = Math.round(H * 0.39);         // 琥珀の帯の下端
  var GUEST_Y = Math.round(H * 0.47);
  var BAND2 = Math.round(H * 0.56);         // 水色の帯の上端
  var KOTO_TOP = Math.round(H * 0.57);
  var BRIDGE_Y = [1260, 1235, 1210, 1185, 1160];
  var PRESS_Y = Math.round(H * 0.83);
  var KOTO_BOT = H - 80;

  // ---- 伴奏(オリジナル): 跳ねる歩きベースと裏の鈴 ----
  var BASS = [
    [['D3', 0.667], ['A2', 0.333], ['D3', 0.667], ['F3', 0.333], ['A2', 0.667], ['D3', 0.333], ['A2', 0.667], ['C3', 0.333]],
    [['F2', 0.667], ['C3', 0.333], ['F2', 0.667], ['A2', 0.333], ['Bb2', 0.667], ['F3', 0.333], ['A2', 0.667], ['E3', 0.333]]
  ];
  var BELL = [
    ['A6', 0.08], ['R', 0.587], ['E6', 0.06], ['R', 0.273],
    ['A6', 0.08], ['R', 0.587], ['E6', 0.06], ['R', 0.273],
    ['A6', 0.08], ['R', 0.587], ['E6', 0.06], ['R', 0.273],
    ['A6', 0.08], ['R', 0.587], ['E6', 0.06], ['R', 0.273]
  ];
  var INTRO = [['D6', 0.667], ['A5', 0.333], ['F5', 0.667], ['E5', 0.333], ['D5', 1], ['R', 1]];

  // ---- スプライト(白ドット) ----
  function withRows(base, rows) {
    var out = base.slice();
    for (var k in rows) out[k] = rows[k];
    return out;
  }
  // 師匠: 結い髪の年配の弾き手(正面)
  var TE_A = [
    '.....gggg.....',
    '....gggggg....',
    '.....gggg.....',
    '...gggggggg...',
    '..gggwwwwggg..',
    '..ggwwwwwwgg..',
    '..ggw.ww.wgg..',
    '..ggwwwwwwgg..',
    '...gwww.wwg...',
    '....wwwwww....',
    '..gggwwwwggg..',
    '.ggggwwwwgggg.',
    '.gggggwwggggg.',
    'gggggggggggggg'
  ];
  var TE_BLINK = withRows(TE_A, { 6: '..ggwwwwwwgg..' });
  var TE_JOY = withRows(TE_A, { 6: '..ggwdwwdwgg..', 8: '...gw....wg...' });
  var TE_NO = withRows(TE_A, { 5: '..gg.wwww.gg..', 8: '...gwwwwwwg...' });
  // 湯上がりの客(浴衣)
  var GU_A = [
    '..gggg..',
    '.gwwwwg.',
    '.w.ww.w.',
    '.wwwwww.',
    '..wwww..',
    '.gdgdgd.',
    'gdgwwgdg',
    'gdgwwgdg',
    'gggggggg'
  ];
  var GU_JOY = withRows(GU_A, { 2: '.wdwwdw.', 3: '.ww..ww.' });
  var GU_SAD = withRows(GU_A, { 3: '.wwwwww.', 4: '..w..w..' });
  // 柱(琴柱)
  var JI = ['..w..', '.w.w.', 'w...w'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, models, evs, nBars, endT, running, songT, beatN, swingN, schedBar, readyT, beatPulse, offPulse;
  var score, perfects, goods, misses, combo, maxCombo, played, passed, over, won, outroT, prevBest, milestone;
  var pend, strDown, tLit, stopT, stopInfo, judgeW, judgeC, judgeT, joyT, sadT, redT;

  function rnd(a, b) { return game.random(a, b); }
  function rint(n) { return Math.min(n - 1, Math.floor(rnd(0, n))); }
  function pickPair() {
    var a = rint(NSTR), b = rint(NSTR - 1);
    if (b >= a) b++;
    return a < b ? [a, b] : [b, a];
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    models = []; evs = [];
    if (demoMode) {
      for (var d = 0; d < DEMO_RHY.length; d++) addEvent(0, DEMO_RHY[d][0], DEMO_RHY[d][1], DEMO_RHY[d][2], DEMO_RHY[d][3], DEMO_RHY[d][4], d === DEMO_RHY.length - 1);
    } else {
      for (var r = 0; r < MODEL_BARS.length; r++) {
        var keep = pickPair();
        for (var i = 0; i < RHY[r].length; i++) {
          var e = RHY[r][i];
          var pr = r === 0 ? keep : pickPair();
          if (e[2] === 'S') addEvent(MODEL_BARS[r], e[0], e[1], 'S', rint(NSTR), -1, false);
          else addEvent(MODEL_BARS[r], e[0], e[1], 'D', pr[0], pr[1], false);
        }
      }
    }
    nBars = demoMode ? 2 : NBARS;
    endT = nBars * BAR;
    running = demoMode; songT = 0; beatN = -1; swingN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0; offPulse = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; played = 0; passed = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    pend = null; strDown = [0, 0, 0, 0, 0]; tLit = [0, 0, 0, 0, 0];
    stopT = 0; stopInfo = null; judgeW = ''; judgeC = C.wh; judgeT = 0; joyT = 0; sadT = 0; redT = 0;
  }

  function addEvent(bar, beat, sub, type, a, b, demoErr) {
    var off = beat * SPB + sub * SWING * SPB;
    models.push({ t: bar * BAR + off, type: type, a: a, b: b, done: false });
    evs.push({ t: (bar + 1) * BAR + off, type: type, a: a, b: b, st: 0, perf: false, tried: false, err: demoErr });
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function pluck(k, vol) {
    var strength = vol || 1;
    sfx(SCALE[k], 0.24, { wave: 'triangle', volume: 0.10 * strength });
    sfx(LOW[k], 0.045, { wave: 'square', volume: 0.025 * strength });
  }

  function playBar(b) {
    if (demoMode || over || b >= nBars) return;
    var top = b === 0 ? INTRO : BELL;
    game.audio.melody(top, { tempo: BPM, wave: 'square', volume: b === 0 ? 0.035 : 0.018, bass: BASS[b % 2], bassWave: 'triangle', bassVolume: 0.11 });
  }

  // ---- 拍クロック(1本だけ・跳ねる8分)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < nBars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB < endT) { beatN++; beatPulse = 1; }
    while (songT >= (swingN + 1) * SPB + SWING * SPB && (swingN + 1) * SPB < endT) { swingN++; offPulse = 1; }
    var i;
    // 師匠の手本
    for (i = 0; i < models.length; i++) {
      var m = models[i];
      if (m.done || songT < m.t) continue;
      m.done = true;
      tLit[m.a] = 0.3; pluck(m.a, 0.9);
      if (m.type === 'D') { tLit[m.b] = 0.3; pluck(m.b, 0.9); }
    }
    if (pend && songT - pend.t > PAIR_T) { var p = pend; pend = null; lone(p); }
    for (i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.st !== 0 || songT <= e.t + GOOD_W) continue;
      if (pend && Math.abs(pend.t - e.t) <= GOOD_W) continue;
      if (e.type === 'S') passEv(e);
      else missEv(e, 'late', []);
    }
  }

  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }

  function nearest(t) {
    var best = null, bd = 9;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.st !== 0) continue;
      var d = Math.abs(t - e.t);
      if (d < bd) { bd = d; best = e; }
    }
    return best && bd <= GOOD_W ? { e: best, d: bd } : null;
  }

  // ---- 弦を押さえる(二本の指がPAIR_T以内にそろえば和音) ----
  function press(k, id) {
    if (!running || over) return 'none';
    strDown[k] = 0.16;
    pluck(k, 1);
    if (pend && pend.id !== id && pend.k !== k && songT - pend.t <= PAIR_T) {
      var p = pend; pend = null;
      return chord(p.k, k, (p.t + songT) / 2);
    }
    if (pend) { var q = pend; pend = null; lone(q); }
    pend = { k: k, t: songT, id: id };
    return 'wait';
  }

  function chord(a, b, t) {
    var n = nearest(t);
    if (!n) return 'free';
    var e = n.e;
    if (e.type === 'S') { missEv(e, 'feint', [a, b]); return 'feint'; }
    var ok = (e.a === a && e.b === b) || (e.a === b && e.b === a);
    if (!ok) { missEv(e, 'wrong', [a, b]); return 'wrong'; }
    hitEv(e, n.d <= PERF_W);
    return 'hit';
  }

  function lone(p) {
    var n = nearest(p.t);
    if (!n) return;
    missEv(n.e, n.e.type === 'S' ? 'feint' : 'one', [p.k]);
  }

  function hitEv(e, perfect) {
    if (stopT > 0) endStop();
    e.st = 1; e.perf = perfect;
    played++; combo++; if (combo > maxCombo) maxCombo = combo;
    score += (perfect ? 100 : 60) + combo * 10;
    if (perfect) perfects++; else goods++;
    joyT = 0.5;
    var mx = (SX[e.a] + SX[e.b]) / 2;
    if (!demoMode) game.feedback.good(mx, PRESS_Y - 170, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.amber : C.cyan, count: perfect ? 12 : 7, volume: 0.3 });
    else game.fx.burst(mx, PRESS_Y - 170, { color: C.wh, count: 10, speed: 240 });
    game.fx.burst(SX[e.a], PRESS_Y, { color: C.wh, count: 6, speed: 200 });
    game.fx.burst(SX[e.b], PRESS_Y, { color: C.wh, count: 6, speed: 200 });
    sfx(LOW[e.a], 0.32, { wave: 'triangle', volume: 0.07 });
    sfx(LOW[e.b], 0.32, { wave: 'triangle', volume: 0.07 });
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.amber : C.cyan);
    if (!demoMode && !milestone && played >= 5) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(played + ' / ' + countD(), W / 2, GUEST_Y - 40, { color: C.amber, size: 84 });
    }
  }

  function countD() {
    var n = 0;
    for (var i = 0; i < evs.length; i++) if (evs[i].type === 'D') n++;
    return n;
  }

  function passEv(e) {
    e.st = 3; passed++;
    score += 30;
    game.fx.burst(SX[e.a], PRESS_Y, { color: C.gy, count: 4, speed: 90 });
    say('NICE', C.wh);
    sfx(1760, 0.05, { wave: 'square', volume: 0.025 });
  }

  function missEv(e, kind, got) {
    if (stopT > 0) endStop();
    if (over) return;
    e.st = 2; e.kind = kind;
    misses++; combo = 0;
    var strs = e.type === 'D' ? [e.a, e.b] : [e.a];
    for (var i = 0; i < got.length; i++) if (strs.indexOf(got[i]) < 0) strs.push(got[i]);
    stopT = HIT_STOP; stopInfo = { strs: strs, e: e }; sadT = 0.9; redT = HIT_STOP;
    say('MISS', C.red);
    sfx(98, 0.3, { wave: 'sawtooth', volume: 0.07, slide: -30 });
  }

  function endStop() {
    if (!stopInfo) { stopT = 0; return; }
    var s = stopInfo;
    stopT = 0; stopInfo = null;
    var mx = 0;
    for (var i = 0; i < s.strs.length; i++) mx += SX[s.strs[i]];
    mx /= s.strs.length;
    if (!demoMode) game.feedback.bad(mx, PRESS_Y - 120, { text: null, shake: 8 });
    else game.fx.shake(5, 0.12);
    if (!demoMode && misses >= MAX_MISS) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(rnd(160, 920), rnd(300, 1100), { color: i % 2 ? C.amber : C.cyan, count: 16, speed: 380 });
    } else {
      sadT = OUTRO;
      if (!demoMode) { game.audio.stopBgm(); game.audio.play('se_failure', 0.5); }
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (offPulse > 0) offPulse = Math.max(0, offPulse - dt * 6);
    if (judgeT > 0) judgeT -= dt;
    if (joyT > 0) joyT -= dt;
    if (sadT > 0) sadT -= dt;
    if (redT > 0) redT -= dt;
    for (var k = 0; k < NSTR; k++) { if (strDown[k] > 0) strDown[k] -= dt; if (tLit[k] > 0) tLit[k] -= dt; }
    if (stopT > 0) { stopT -= dt; if (stopT <= 0) endStop(); }
    if (!demoMode && !over && running && songT >= endT + GOOD_W + 0.05 && stopT <= 0 && !stopInfo) finish(misses < MAX_MISS);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.2) finish(misses < MAX_MISS);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.dg, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function respBar() { var b = Math.floor(songT / BAR); return demoMode ? b === 1 : (b >= 2 && b % 2 === 0); }
  function inModel() { var b = Math.floor(songT / BAR); return demoMode ? b === 0 : (b >= 1 && b % 2 === 1); }

  function drawHall() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bk2], [0.5, C.bk], [1, C.bk2]]);
    // 障子の外には山稜と岩風呂。湯けむりは水面から立ち上る。
    game.draw.rect(72, 250, W - 144, 475, '#555b62');
    for (var x = 72; x < W - 72; x += 12) {
      var ridge = Math.round((395 + 60 * Math.sin(x * 0.008) - 30 * Math.sin(x * 0.017)) / 12) * 12;
      game.draw.rect(x, ridge, 12, 725 - ridge, '#262a30');
    }
    game.draw.rect(72, 628, W - 144, 97, '#707877');
    for (var r = 0; r < 6; r++) {
      var rippleX = 100 + ((r * 173 + t * 25) % 790);
      game.draw.rect(rippleX, 650 + r * 11, 84, 3, C.wh, 0.24);
    }
    for (var s = 0; s < 12; s++) {
      var rise = (t * 33 + s * 52) % 170;
      game.draw.circle(145 + s * 70 + Math.sin(t + s) * 16, 646 - rise, 10 + rise / 8, C.wh, 0.24 * (1 - rise / 170));
    }
    for (var c = 0; c <= 8; c++) game.draw.rect(72 + c * 117, 250, 5, 475, C.bk);
    for (var rail = 250; rail <= 725; rail += 95) game.draw.rect(72, rail, W - 139, 5, C.bk);
    // 畳の目
    for (var y = BAND1 + 20; y < BAND2; y += 26) game.draw.rect(0, y, W, 2, C.dg, 0.6);
  }

  function drawTeacher() {
    var t = game.time.elapsed;
    var art = sadT > 0 && over && !won ? TE_NO : joyT > 0 ? TE_JOY : (Math.floor(t * 1.1) % 6 === 0 ? TE_BLINK : TE_A);
    var sway = Math.sin(songT * Math.PI) * 6;
    var hot = inModel();
    if (hot) for (var g = 0; g < 3; g++) game.draw.circle(W / 2, T_Y + 20, 140 + g * 30, C.wh, 0.05 + beatPulse * 0.04);
    game.draw.sprite(art, PAL, W / 2 + sway, T_Y - beatPulse * 6, 14, { anchor: 'center' });
    // 師匠の琴(弦は自分の琴と同じ並び)
    game.draw.rect(120, TK_Y, W - 240, 110, C.dg);
    game.draw.rect(120, TK_Y, W - 240, 6, C.gy);
    for (var k = 0; k < NSTR; k++) {
      var lit = tLit[k] > 0;
      game.draw.line(SX[k], TK_Y + 8, SX[k], TK_Y + 104, lit ? C.wh : '#d0d0d0', lit ? 12 : 5);
      game.draw.sprite(JI, PAL, SX[k], TK_Y + 30 + k * 10, 6, { anchor: 'center' });
      if (lit) game.draw.circle(SX[k], TK_Y + 55, 30 + (0.3 - tLit[k]) * 160, C.wh, tLit[k] * 1.5);
    }
  }

  function drawGuests() {
    var t = game.time.elapsed;
    var gx = [110, 280, 800, 970];
    for (var i = 0; i < gx.length; i++) {
      var art = over && !won ? GU_SAD : (joyT > 0 || (over && won)) ? GU_JOY : (sadT > 0 ? GU_SAD : GU_A);
      var hop = (over && won) ? Math.abs(Math.sin(t * 12 + i)) * 20 : 0;
      var sway = Math.sin(songT * Math.PI + i) * 8 + (i % 2 ? beatPulse : offPulse) * 6;
      game.draw.sprite(art, PAL, gx[i] + sway, GUEST_Y - hop, 12, { anchor: 'center' });
    }
    // 卓と湯のみ
    game.draw.rect(420, GUEST_Y + 20, 240, 26, C.gy);
    game.draw.rect(450, GUEST_Y + 46, 14, 40, C.dg);
    game.draw.rect(616, GUEST_Y + 46, 14, 40, C.dg);
    game.draw.rect(480, GUEST_Y - 4, 30, 24, C.wh);
    game.draw.rect(570, GUEST_Y - 4, 30, 24, C.wh);
  }

  function ringDots(x, y, r, n, col, sz) {
    for (var a = 0; a < n; a++) {
      var an = (a / n) * Math.PI * 2;
      game.draw.rect(x + Math.cos(an) * r - sz / 2, y + Math.sin(an) * r * 0.7 - sz / 2, sz, sz, col);
    }
  }

  function drawKoto() {
    var t = game.time.elapsed;
    var resp = respBar();
    // 琴の胴
    game.draw.rect(60, KOTO_TOP, W - 120, KOTO_BOT - KOTO_TOP, '#a07752');
    game.draw.rect(80, KOTO_TOP + 20, W - 160, KOTO_BOT - KOTO_TOP - 40, '#533823');
    for (var gl = 0; gl < 12; gl++) game.draw.rect(90, KOTO_TOP + 60 + gl * 58, W - 180, 2, C.dg, 0.5);
    // 押さえ所の線(拍で明るく)
    game.draw.rect(80, PRESS_Y - 4, W - 160, 8, C.gy, 0.5 + beatPulse * 0.5);
    // 次の拍の予告: 弦の震え + 縮む輪
    var shake = [0, 0, 0, 0, 0];
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.st !== 0) continue;
      var lead = e.t - songT;
      if (lead > SPB || lead < -GOOD_W) continue;
      var k = Math.max(0, lead / SPB);
      var amp = 4 + (1 - k) * 16;
      shake[e.a] = Math.max(shake[e.a], amp);
      var rr = 46 + 110 * k;
      if (e.type === 'D') {
        shake[e.b] = Math.max(shake[e.b], amp);
        game.draw.rect(SX[e.a], PRESS_Y + 70, SX[e.b] - SX[e.a], 16, C.wh);
        game.draw.rect(SX[e.a] - 8, PRESS_Y + 40, 16, 46, C.wh);
        game.draw.rect(SX[e.b] - 8, PRESS_Y + 40, 16, 46, C.wh);
        ringDots(SX[e.a], PRESS_Y, rr, 22, C.wh, 12);
        ringDots(SX[e.b], PRESS_Y, rr, 22, C.wh, 12);
        ringDots(SX[e.a], PRESS_Y, rr + 18, 22, C.wh, 6);
        ringDots(SX[e.b], PRESS_Y, rr + 18, 22, C.wh, 6);
      } else {
        ringDots(SX[e.a], PRESS_Y, rr, 9, C.gy, 10);
      }
    }
    // 弦と柱
    for (var s = 0; s < NSTR; s++) {
      var x = SX[s];
      var down = strDown[s] > 0;
      var top = KOTO_TOP + 30, by = BRIDGE_Y[s];
      game.draw.line(x, top, x, by, C.gy, 3);
      if (shake[s] > 0) {
        var prevX = x, prevY = by;
        for (var y = by + 30; y <= KOTO_BOT - 30; y += 30) {
          var wx = x + Math.sin(y * 0.04 + t * 44) * shake[s] * Math.sin(((y - by) / (KOTO_BOT - 30 - by)) * Math.PI);
          game.draw.line(prevX, prevY, wx, y, C.wh, 5);
          prevX = wx; prevY = y;
        }
      } else game.draw.line(x, by, x, KOTO_BOT - 30, down ? C.wh : C.gy, down ? 8 : 4);
      game.draw.sprite(JI, PAL, x, by + 6, 10, { anchor: 'center' });
      // 押さえている指あと
      if (down) game.draw.circle(x, PRESS_Y, 40, C.wh, 0.6);
    }
    // 置いている指(二本そろうと結ばれる)
    var tc = state === S.PLAYING ? game.touches : [];
    var on = [];
    for (var j = 0; j < tc.length; j++) { var tk = strAt(tc[j].x, tc[j].y); if (tk >= 0) on.push(tk); }
    if (on.length >= 2) game.draw.line(SX[on[0]], PRESS_Y, SX[on[1]], PRESS_Y, C.wh, 10);
    if (!resp && running && !over) game.draw.rect(60, KOTO_TOP, W - 120, KOTO_BOT - KOTO_TOP, C.bk, 0.35);
  }

  function drawStop() {
    if (!(stopT > 0 && stopInfo)) return;
    var blink = Math.floor(stopT * 20) % 2 === 0;
    for (var i = 0; i < stopInfo.strs.length; i++) {
      var x = SX[stopInfo.strs[i]];
      game.draw.rect(x - 22, KOTO_TOP + 20, 44, KOTO_BOT - KOTO_TOP - 40, C.wh, blink ? 0.9 : 0.5);
      game.draw.circle(x, PRESS_Y, 90, C.wh, 0.8);
    }
    var e = stopInfo.e;
    if (e.type === 'D') game.draw.rect(SX[e.a], PRESS_Y + 70, SX[e.b] - SX[e.a], 22, C.wh);
  }

  function drawBands() {
    // 色セロハンの帯: 上=琥珀、下=水色。ミスの瞬間は下の帯が赤に
    game.draw.rect(0, 0, W, BAND1, C.amber, 0.38);
    game.draw.rect(0, BAND2, W, H - BAND2, redT > 0 ? C.red : C.cyan, 0.36);
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, C.bk, 0.22);
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, C.bk, 0.7);
    game.draw.rect(0, 226, W, 4, C.wh, 0.6);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 76, 48, C.wh, 'left');
    txt('BEST ' + prevBest, 40, 138, 30, C.wh, 'left');
    txt(played + ' / ' + countD(), W - 40, 76, 48, C.wh, 'right');
    for (var m = 0; m < MAX_MISS; m++) game.draw.rect(W - 80 - m * 50, 124, 30, 30, m < misses ? C.wh : C.dg);
    // 拍の点: 大=表、小=跳ねた裏
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var bx = W / 2 - 165 + b * 110;
      game.draw.rect(bx - (b === inBar ? 16 : 10), 186 - (b === inBar ? 16 : 10), b === inBar ? 32 : 20, b === inBar ? 32 : 20, b === inBar ? C.wh : C.gy);
      var sw = swingN >= 0 && swingN % 4 === b && offPulse > 0;
      game.draw.rect(bx + 110 * SWING - 6, 180, 12, 12, sw ? C.wh : C.dg);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 120, 36, C.wh);
  }

  function drawScene() {
    drawHall();
    drawTeacher();
    drawGuests();
    drawKoto();
    drawStop();
    if (running && !over && !demoMode) {
      var instruction = respBar() ? '二つの輪を同時に押す · 一つは見送る' : '手本を聴く';
      txt(instruction, W / 2, BAND2 - 30, 42, C.wh);
    }
    if (judgeT > 0) txt(judgeW, W / 2, PRESS_Y - 250, 80, judgeC);
  }

  // ---- ATTRACT: 二本の手で和音を押さえ、一つの輪は見送り、最後の和音を一本指で押さえてMISS ----
  var demo = { t: 0, press: 0, k1: 1, k2: 3 };
  var DEMO_LEN = 2 * BAR + 0.7;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i];
      if (e.st !== 0 || e.tried) continue;
      if (e.type === 'S') continue;
      if (e.t - songT < SPB * 1.3) { demo.k1 = e.a; demo.k2 = e.err ? -1 : e.b; }
      if (songT >= e.t - 0.004) {
        e.tried = true; demo.press = 0.16;
        if (e.err) press(e.a, 'ga');
        else { press(e.a, 'ga'); press(e.b, 'gb'); }
      }
      break;
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    if (songT > 2 * BAR + 0.5) running = false;
  }

  function strAt(x, y) {
    if (y < KOTO_TOP) return -1;
    for (var k = 0; k < NSTR; k++) if (Math.abs(x - SX[k]) <= 90) return k;
    return -1;
  }

  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var k = strAt(x, y);
    if (k < 0) { game.fx.burst(x, y, { color: C.dg, count: 3, speed: 80 }); return; }
    var r = press(k, id);
    game.fx.burst(SX[k], PRESS_Y - 60, { color: r === 'hit' ? C.wh : r === 'wait' ? C.gy : C.dg, count: r === 'hit' ? 6 : 3, speed: 140 });
    if (r === 'free') game.audio.play('se_tap', 0.15);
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
      var lift = demo.press > 0 ? 0 : 60;
      game.draw.hand(SX[demo.k1], PRESS_Y + lift, { press: demo.press > 0, scale: 12 });
      if (demo.k2 >= 0) game.draw.hand(SX[demo.k2], PRESS_Y + lift, { press: demo.press > 0, scale: 12 });
      drawBands();
      drawHud(false);
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 4, 100, C.wh);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, C.wh);
      txt('二つの輪を同時に押す · 一つは見送る', W / 2, BAND2 - 100, 42, C.wh);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, BAND2 - 30, 54, C.wh);
      else txt('TAP TO START', W / 2, BAND2 - 30, 50, C.gy);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawBands();
      drawHud(false);
      game.draw.rect(70, 290, W - 140, 880, C.bk, 0.94);
      game.draw.rect(70, 290, W - 140, 6, C.wh);
      game.draw.rect(70, 1164, W - 140, 6, C.wh);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.amber : C.red);
      txt('SCORE ' + score, W / 2, 530, 64, C.wh);
      txt(played + ' / ' + countD(), W / 2, 625, 60, C.cyan);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 715, 36, C.wh);
      txt('NICE ' + passed + '   ' + maxCombo + ' COMBO', W / 2, 795, 42, C.gy);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 890, 62, C.amber);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 890, 46, C.wh);
      if (!won) txt('あと' + Math.max(1, countD() - played) + '回', W / 2, 985, 58, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1080, 42, C.wh);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, chords: played, total: countD(), passed: passed, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; swingN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawBands();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, BAND2 - 30, 120, C.wh);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, BAND2 - 30, 110, won ? C.amber : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
