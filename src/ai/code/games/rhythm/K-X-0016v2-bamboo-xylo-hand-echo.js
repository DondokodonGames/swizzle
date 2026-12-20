// K-X-0016v2-bamboo-xylo-hand-echo.js
// 竹琴工房の左右返し — 師匠が竹琴を打った左右の手の順を覚え、打ち終わった直後の同じ長さで、左右の竹を同じ順・同じ拍に乗せて打ち返す。手本は半小節→1小節へ倍に伸び、後半は両手打ちが混ざる
// 操作: 画面の下半分の左側=左の竹、右側=右の竹を叩く(押した瞬間で判定)。師匠の番(上の竹琴が鳴り、竹の物差しに竹札が表向きで吊るされていく)は見て聞くだけで、叩いても音が鈍るだけ。弟子の番の1拍前に拍子木が鳴って下の竹が明るくなり、竹札がすべて裏返る。裏返った竹札の並ぶ拍に、師匠と同じ手(左/右、竹札が両側黒なら二本指で左右同時)を打つ。拍の頭からのずれでPERFECT/GOOD。手違い・片手だけ・拍外れ・打ち漏れ・弟子の番の余計な一打はMISS
// 終わり: 前奏1小節+4ラウンド(半小節の手本→半小節の返しを2回、1小節→1小節を2回。112BPM・28拍・15秒・14打)を返し切ってMISS 3回以内ならCLEAR(判定点+連続+きれいに返したラウンド+残り)。MISS 4回で師匠が首を振ってGAME OVER
// @mechanic: memory_sequence
// @theme: bamboo_xylophone_workshop_hand_echo
// 世界観: 竹琴の工房で、弟子が師匠の打った左右の竹の順を覚え、打ち終わった直後に同じ順・同じ拍で自分の竹琴を打ち返して音合わせの稽古をつける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・返せた打数・PERFECT/GOOD/MISS数・きれいに返したラウンド数・最大連続
// スタイル: 8bit HANDHELD
// @art-direction: foliage
var STYLE = { bg: ['#9bbc0f', '#8bac0f'], main: ['#0f380f', '#306230', '#8bac0f'], accent: ['#9bbc0f', '#306230'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HANDHELD: 黄緑寄りの4階調だけで描く。外周に携帯機の画面枠、動く物には残像、低コントラスト
  var C = {
    d0: STYLE.main[0], d1: STYLE.main[1], d2: STYLE.main[2], d3: STYLE.bg[0],
    bez: '#3a3a44', bez2: '#50505c', bezD: '#22222a'
  };
  var PAL = { a: C.d0, b: C.d1, c: C.d2, d: C.d3 };

  var TITLE = 'BAMBOO ECHO';
  var BPM = 112;
  var SPB = 60 / BPM;              // 1拍 約0.536秒
  var E8 = SPB / 2;                // 8分
  var BAR = SPB * 4;
  var LEAD = 0.06;
  var PERF_W = 0.06, GOOD_W = 0.13, PAIR_T = 0.1;
  var MAX_MISS = 4, HIT_STOP = 0.38, OUTRO = 1.6;
  var TIME_LIMIT = 15;             // 前奏1小節+6小節 = 28拍 = 15.0秒。放置でも READY0.8+15+余韻1.6 で終わる
  var END_BEAT = 28, NBARS = 7;
  // ラウンド: [手本の頭の拍, 手本の拍数]。返しは手本の直後に同じ拍数
  var ROUNDS = [[4, 2], [8, 2], [12, 4], [20, 4]];
  // 8分のコマ位置(手本の頭=0)
  var RHY = [
    [[0, 2]],
    [[0, 1, 2], [0, 2, 3], [0, 1, 3]],
    [[0, 2, 4, 6], [0, 2, 3, 6], [0, 2, 4, 5]],
    [[0, 1, 2, 4, 6], [0, 2, 3, 4, 6], [0, 2, 4, 5, 6]]
  ];
  // ATTRACT: 1回目はきれいに返し、2回目の2打目を逆の手で打って失敗して見せる
  var DEMO = [
    { start: 0, len: 2, list: [[0, 'L'], [2, 'R']], err: -1 },
    { start: 4, len: 2, list: [[0, 'R'], [1, 'L'], [2, 'R']], err: 1 }
  ];
  var DEMO_BEATS = 8;
  var PITCH = { L: 'D5', R: 'A5' };
  var CLICK = { L: 1175, R: 1760 };

  // ---- 画面配置 ----
  var MASTER_Y = Math.round(H * 0.24);
  var XYLO_Y = Math.round(H * 0.33);
  var RAIL_Y = Math.round(H * 0.44);
  var RX0 = 150, RX1 = 1000;
  var APP_Y = Math.round(H * 0.66);
  var PAD_Y = Math.round(H * 0.8);
  var PAD_H = 220, PAD_W = 440;
  var PAD_X = { L: 60, R: 580 };
  var TOUCH_Y = Math.round(H * 0.52);

  // ---- 伴奏(オリジナル): 三角波のベースが表拍、拍子木の刻みが裏まで ----
  var BASS = [
    [['D3', 1], ['A2', 1], ['D3', 1], ['A2', 1]],
    [['G2', 1], ['D3', 1], ['G2', 1], ['D3', 1]],
    [['A2', 1], ['E3', 1], ['A2', 1], ['C3', 1]],
    [['D3', 1], ['A2', 1], ['F3', 0.5], ['E3', 0.5], ['D3', 1]]
  ];
  var TICK = [
    ['G6', 0.12], ['R', 0.38], ['D6', 0.08], ['R', 0.42],
    ['G6', 0.12], ['R', 0.38], ['D6', 0.08], ['R', 0.42],
    ['G6', 0.12], ['R', 0.38], ['D6', 0.08], ['R', 0.42],
    ['G6', 0.12], ['R', 0.38], ['D6', 0.08], ['R', 0.42]
  ];
  var INTRO_TOP = [['A5', 0.25], ['R', 0.75], ['A5', 0.25], ['R', 0.75], ['A5', 0.25], ['R', 0.75], ['D6', 0.25], ['R', 0.75]];

  // ---- スプライト ----
  function withRows(base, rows) {
    var out = base.slice();
    for (var k in rows) out[k] = rows[k];
    return out;
  }
  // 師匠: 鉢巻きと白いあごひげ(正面)
  var MS_A = [
    '....aaaa....',
    '..aaaaaaaa..',
    '..abbbbbba..',
    '..acccccca..',
    '..acaccaca..',
    '..acccccca..',
    '..adddddda..',
    '...adddda...',
    '..abbbbbba..',
    '.abbbbbbbba.',
    '.abbbccbbba.',
    '.abbbbbbbba.'
  ];
  var MS_BLINK = withRows(MS_A, { 4: '..acccccca..', 5: '..abaccaba..' });
  var MS_JOY = withRows(MS_A, { 4: '..abaccaba..', 6: '..adaaaada..' });
  var MS_NO = withRows(MS_A, { 3: '..abccccba..', 6: '..addaadda..' });
  // 弟子: 後ろ姿(手ぬぐいの結び目が拍で揺れる)
  var AP_A = [
    '...aaaaaa...',
    '..aaaaaaaa..',
    '..aaaaaaaa..',
    '..abbbbbbab.',
    '..aaaaaaaabb',
    '...acccca...',
    '..abbbbbba..',
    '.abbbbbbbba.',
    '.abbbabbbba.',
    '.abbbabbbba.',
    '.aaaaaaaaaa.'
  ];
  var AP_B = withRows(AP_A, { 3: '..abbbbbbabb', 4: '..aaaaaaaab.' });
  var AP_JOY = withRows(AP_A, { 6: 'aabbbbbbbbaa', 7: '.abbbbbbbba.' });

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, rounds, calls, notes, nBars, endT, running, songT, beatN, schedBar, readyT, beatPulse;
  var score, perfects, goods, misses, combo, maxCombo, hits, cleanRounds, over, won, outroT, prevBest, milestone;
  var pend, padDown, padLit, armT, stopT, stopInfo, judgeW, judgeT, joyT, sadT, nodT, trail;

  function rnd(a, b) { return game.random(a, b); }
  function pick(arr) { return arr[Math.min(arr.length - 1, Math.floor(rnd(0, arr.length)))]; }

  function buildRounds() {
    var out = [];
    for (var i = 0; i < ROUNDS.length; i++) {
      var rh = pick(RHY[i]);
      var list = [];
      for (var k = 0; k < rh.length; k++) list.push([rh[k], rnd(0, 1) < 0.5 ? 'L' : 'R']);
      var same = true;
      for (k = 1; k < list.length; k++) if (list[k][1] !== list[0][1]) same = false;
      if (same) list[list.length - 1][1] = list[0][1] === 'L' ? 'R' : 'L';
      var nB = i === 2 ? 1 : i === 3 ? (rnd(0, 1) < 0.5 ? 1 : 2) : 0;
      var placed = 0, guard = 0;
      while (placed < nB && guard++ < 30) {
        var idx = 1 + Math.min(list.length - 2, Math.floor(rnd(0, list.length - 1)));
        if (list[idx][1] !== 'B') { list[idx][1] = 'B'; placed++; }
      }
      out.push({ start: ROUNDS[i][0], len: ROUNDS[i][1], list: list, err: -1 });
    }
    return out;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var src = demoMode ? DEMO : buildRounds();
    rounds = []; calls = []; notes = [];
    for (var i = 0; i < src.length; i++) {
      var r = { idx: i, start: src[i].start, len: src[i].len, resp: src[i].start + src[i].len, miss: 0, cued: false, closed: false, err: src[i].err };
      rounds.push(r);
      for (var k = 0; k < src[i].list.length; k++) {
        var p = src[i].list[k][0], s = src[i].list[k][1];
        calls.push({ r: i, k: k, p: p, s: s, t: r.start * SPB + p * E8, played: false, popT: 0 });
        notes.push({ r: i, k: k, p: p, s: s, t: r.resp * SPB + p * E8, st: 0, got: '', flipT: 0, perf: false, tried: false });
      }
    }
    nBars = demoMode ? 2 : NBARS;
    endT = (demoMode ? DEMO_BEATS : END_BEAT) * SPB;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; hits = 0; cleanRounds = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    pend = null; padDown = { L: 0, R: 0 }; padLit = { L: 0, R: 0 }; armT = { L: 0, R: 0 };
    stopT = 0; stopInfo = null; judgeW = ''; judgeT = 0; joyT = 0; sadT = 0; nodT = 0; trail = [];
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function bamboo(side, vol) {
    var v = vol || 1;
    if (side === 'B') { bamboo('L', 0.8 * v); bamboo('R', 0.8 * v); return; }
    sfx(PITCH[side], 0.16, { wave: 'triangle', volume: 0.12 * v });
    sfx(CLICK[side], 0.04, { wave: 'sine', volume: 0.054 * v, slide: -270 });
  }

  function playBar(b) {
    if (demoMode || over || b >= nBars) return;
    var top = b === 0 ? INTRO_TOP : TICK;
    game.audio.melody(top, { tempo: BPM, wave: 'square', volume: b === 0 ? 0.04 : 0.022, bass: BASS[b % BASS.length], bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本だけ)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < nBars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB < endT) { beatN++; beatPulse = 1; }
    var i;
    // 師匠が打つ
    for (i = 0; i < calls.length; i++) {
      var c = calls[i];
      if (!c.played && songT >= c.t) { c.played = true; c.popT = 0.25; masterStrike(c.s); }
    }
    // 弟子の番の1拍前: 拍子木 + 下の竹が明るくなる(予告)
    for (i = 0; i < rounds.length; i++) {
      var r = rounds[i];
      if (!r.cued && songT >= (r.resp - 1) * SPB) {
        r.cued = true; padLit.L = SPB + 0.1; padLit.R = SPB + 0.1;
        sfx(1568, 0.04, { wave: 'square', volume: 0.06 }); sfx(1976, 0.05, { wave: 'square', volume: 0.05 });
      }
      if (!r.closed && songT > (r.resp + r.len) * SPB + GOOD_W + 0.05) closeRound(r);
    }
    // 片手だけのまま相方が来なかった押し
    if (pend && songT - pend.t > PAIR_T) { var p = pend; pend = null; resolveOne(p); }
    // 打ち漏れ
    for (i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.st !== 0 || songT <= n.t + GOOD_W) continue;
      if (pend && Math.abs(pend.t - n.t) <= GOOD_W) continue;
      missNote(n, 'late', '');
    }
  }

  function masterStrike(side) {
    if (side === 'B') { armT.L = 0.2; armT.R = 0.2; } else armT[side] = 0.2;
    bamboo(side, 1);
  }

  function closeRound(r) {
    r.closed = true;
    if (r.miss === 0) {
      cleanRounds++; nodT = 0.6;
      score += 150;
      if (!demoMode) {
        game.fx.popup('NICE', W / 2, RAIL_Y - 120, { color: C.d0, size: 64 });
        game.audio.play('se_good', 0.25);
      }
    }
  }

  function nearest(t) {
    var best = null, bd = 9;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.st !== 0) continue;
      var d = Math.abs(t - n.t);
      if (d < bd) { bd = d; best = n; }
    }
    return best && bd <= GOOD_W ? { note: best, d: bd } : null;
  }

  function respRoundAt(t) {
    for (var i = 0; i < rounds.length; i++) {
      var r = rounds[i];
      if (t >= r.resp * SPB - GOOD_W && t <= (r.resp + r.len) * SPB) return r;
    }
    return null;
  }

  // ---- 叩く(左右がPAIR_T以内にそろえば両手打ち) ----
  function press(side, id) {
    if (!running || over) return 'none';
    padDown[side] = 0.14;
    bamboo(side, 0.9);
    if (pend && pend.s !== side && songT - pend.t <= PAIR_T) {
      var p = pend; pend = null;
      return judge('B', (p.t + songT) / 2, side);
    }
    if (pend) {
      var q = pend; pend = null;
      resolveOne(q);
      if (q.s === side) return 'wrong';
    }
    var n = nearest(songT);
    if (n && n.note.s === 'B') { pend = { s: side, t: songT, id: id }; return 'wait'; }
    return judge(side, songT, side);
  }

  function judge(kind, t, side) {
    var n = nearest(t);
    if (!n) return extraHit(side, t);
    if (n.note.s !== kind) { missNote(n.note, 'wrong', kind); return 'wrong'; }
    hitNote(n.note, n.d <= PERF_W);
    return 'hit';
  }

  function resolveOne(p) {
    var n = nearest(p.t);
    if (n && n.note.s === 'B') missNote(n.note, 'one', p.s);
    else if (n) judge(p.s, p.t, p.s);
    else extraHit(p.s, p.t);
  }

  function extraHit(side, t) {
    var r = respRoundAt(t);
    if (!r) { padDown[side] = 0.08; return 'rest'; }
    misses++; r.miss++; combo = 0;
    beginStop({ kind: 'pad', side: side, x: PAD_X[side] + PAD_W / 2, y: PAD_Y });
    judgeW = 'MISS'; judgeT = 0.45; sadT = 0.8;
    sfx(110, 0.25, { wave: 'sawtooth', volume: 0.07, slide: -30 });
    return 'extra';
  }

  function slotX(r, p) { return RX0 + p * (RX1 - RX0) / (r.len * 2); }

  function hitNote(n, perfect) {
    if (stopT > 0) endStop();
    n.st = 1; n.got = n.s; n.flipT = 0.2; n.perf = perfect;
    hits++; combo++; if (combo > maxCombo) maxCombo = combo;
    score += (perfect ? 100 : 60) + combo * 10;
    if (perfect) perfects++; else goods++;
    joyT = 0.35;
    judgeW = perfect ? 'PERFECT' : 'GOOD'; judgeT = 0.45;
    var r = rounds[n.r];
    var x = slotX(r, n.p), y = RAIL_Y + 110;
    if (!demoMode) game.feedback.good(x, y, { text: perfect ? 'PERFECT' : 'GOOD', color: C.d0, count: perfect ? 10 : 6, volume: 0.3 });
    else game.fx.burst(x, y, { color: C.d1, count: 8, speed: 220 });
    if (n.s === 'B') { game.fx.burst(PAD_X.L + PAD_W / 2, PAD_Y, { color: C.d3, count: 6, speed: 200 }); game.fx.burst(PAD_X.R + PAD_W / 2, PAD_Y, { color: C.d3, count: 6, speed: 200 }); }
    else game.fx.burst(PAD_X[n.s] + PAD_W / 2, PAD_Y, { color: C.d3, count: 6, speed: 200 });
    if (!demoMode && !milestone && hits >= 7) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(hits + ' / ' + notes.length, W / 2, RAIL_Y - 200, { color: C.d0, size: 80 });
    }
  }

  function missNote(n, kind, got) {
    if (over) return;
    n.st = 2; n.got = got; n.kind = kind; n.flipT = 0.2;
    misses++; combo = 0; rounds[n.r].miss++;
    var r = rounds[n.r];
    beginStop({ kind: 'slip', note: n, x: slotX(r, n.p), y: RAIL_Y + 110 });
    judgeW = 'MISS'; judgeT = 0.45; sadT = 0.8;
    sfx(123, 0.28, { wave: 'sawtooth', volume: 0.07, slide: -30 });
  }

  function beginStop(info) {
    if (stopT > 0) endStop();
    stopT = HIT_STOP; stopInfo = info;
  }

  function endStop() {
    if (!stopInfo) { stopT = 0; return; }
    var s = stopInfo;
    stopT = 0; stopInfo = null;
    if (!demoMode) game.feedback.bad(s.x, s.y, { text: null, shake: 8 });
    else game.fx.shake(5, 0.12);
    if (!demoMode && misses >= MAX_MISS) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      nodT = OUTRO; joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(rnd(160, 920), rnd(400, 1300), { color: i % 2 ? C.d0 : C.d3, count: 14, speed: 360 });
    } else {
      sadT = OUTRO;
      if (!demoMode) { game.audio.stopBgm(); game.audio.play('se_failure', 0.5); }
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (joyT > 0) joyT -= dt;
    if (sadT > 0) sadT -= dt;
    if (nodT > 0) nodT -= dt;
    var sides = ['L', 'R'];
    for (var s = 0; s < 2; s++) {
      var k = sides[s];
      if (padDown[k] > 0) padDown[k] -= dt;
      if (padLit[k] > 0) padLit[k] -= dt;
      if (armT[k] > 0) armT[k] -= dt;
    }
    for (var i = 0; i < calls.length; i++) if (calls[i].popT > 0) calls[i].popT -= dt;
    for (i = 0; i < notes.length; i++) if (notes[i].flipT > 0) notes[i].flipT -= dt;
    if (stopT > 0) { stopT -= dt; if (stopT <= 0) endStop(); }
    if (!demoMode && !over && running && songT >= endT + GOOD_W + 0.1 && stopT <= 0 && !stopInfo) finish(misses < MAX_MISS);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.2) finish(misses < MAX_MISS);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.d2, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function tube(x, y, w, h, fill, alpha) {
    var r = h / 2;
    game.draw.rect(x + r, y, w - 2 * r, h, C.d0, alpha);
    game.draw.circle(x + r, y + r, r, C.d0, alpha);
    game.draw.circle(x + w - r, y + r, r, C.d0, alpha);
    game.draw.rect(x + r, y + 6, w - 2 * r, h - 12, fill, alpha);
    game.draw.circle(x + r, y + r, r - 6, fill, alpha);
    game.draw.circle(x + w - r, y + r, r - 6, fill, alpha);
    var nodes = Math.max(1, Math.round(w / 150));
    for (var i = 1; i <= nodes; i++) {
      var nx = x + (w * i) / (nodes + 1);
      game.draw.rect(nx - 4, y + 4, 8, h - 8, C.d0, alpha);
    }
    game.draw.rect(x + r, y + h * 0.22, w - 2 * r, 6, C.d3, 0.5 * (alpha === undefined ? 1 : alpha));
  }

  function drawWorkshop() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.d3], [0.55, C.d3], [0.56, C.d2], [1, C.d3]]);
    // 壁に吊るした竹筒(長さ違い)
    for (var i = 0; i < 11; i++) {
      var hx = 60 + i * 96, hh = 120 + ((i * 37) % 5) * 26;
      game.draw.rect(hx, 250, 30, hh, C.d2);
      game.draw.rect(hx + 4, 257, 5, hh - 14, C.d1, 0.52);
      for (var node = 294; node < 250 + hh - 11; node += 48) {
        game.draw.rect(hx, node, 30, 4, C.d1, 0.64);
      }
      game.draw.rect(hx, 250, 30, 6, C.d1);
      game.draw.rect(hx, 250 + hh - 6, 30, 6, C.d1);
      game.draw.line(hx + 15, 236, hx + 15, 250, C.d1, 3);
    }
    game.draw.rect(40, 232, W - 80, 6, C.d1);
    // 格子窓
    game.draw.rect(W - 230, 420, 160, 150, C.d2);
    for (var g = 0; g < 4; g++) game.draw.rect(W - 230 + g * 52, 420, 6, 150, C.d1);
    for (g = 0; g < 4; g++) game.draw.rect(W - 230, 420 + g * 48, 160, 6, C.d1);
    // 床の削りくず
    for (var s = 0; s < 14; s++) {
      var sx = (s * 173 + 40) % W, sy = 1080 + (s * 97) % 300;
      game.draw.rect(sx, sy + Math.sin(t + s) * 2, 26, 6, C.d1, 0.6);
    }
  }

  function drawMaster() {
    var t = game.time.elapsed;
    var bob = beatPulse * 8;
    var art = sadT > 0 && over && !won ? MS_NO : (nodT > 0 || (over && won)) ? MS_JOY : (Math.floor(t * 1.3) % 5 === 0 ? MS_BLINK : MS_A);
    var shakeX = over && !won ? Math.sin(t * 22) * 10 : 0;
    var nod = nodT > 0 ? Math.abs(Math.sin(t * 12)) * 14 : 0;
    game.draw.circle(W / 2, MASTER_Y + 30, 170, C.d2, 0.5 + beatPulse * 0.2);
    game.draw.sprite(art, PAL, W / 2 + shakeX, MASTER_Y - bob + nod, 16, { anchor: 'center' });
    // 師匠の竹琴(左右2本)とバチ
    tube(250, XYLO_Y, 260, 70, C.d2);
    tube(570, XYLO_Y, 260, 70, C.d2);
    var sides = ['L', 'R'];
    for (var i = 0; i < 2; i++) {
      var sd = sides[i];
      var hx = sd === 'L' ? W / 2 - 80 : W / 2 + 80, hy = MASTER_Y + 70;
      var down = armT[sd] > 0;
      var tx = sd === 'L' ? 380 : 700, ty = down ? XYLO_Y + 10 : XYLO_Y - 90;
      // 残像(前の位置を薄く)
      if (down) game.draw.line(hx, hy, tx, XYLO_Y - 90, C.d1, 10);
      game.draw.line(hx, hy, tx, ty, C.d0, 14);
      game.draw.circle(tx, ty, 22, C.d0);
      game.draw.circle(tx - 6, ty - 6, 7, C.d2);
      if (down) game.draw.circle(tx, XYLO_Y + 35, 50, C.d3, 0.5);
    }
  }

  function curRound() {
    var cur = rounds[0];
    for (var i = 0; i < rounds.length; i++) if (songT >= rounds[i].start * SPB - 0.25) cur = rounds[i];
    return cur;
  }

  function drawSlip(x, y, sx, face, side, alpha, big) {
    var sw = (big ? 130 : 88) * Math.max(0.06, sx), sh = big ? 190 : 140;
    var a = alpha === undefined ? 1 : alpha;
    game.draw.line(x, RAIL_Y + 8, x, y - sh / 2, C.d0, 4);
    game.draw.rect(x - sw / 2 - 5, y - sh / 2 - 5, sw + 10, sh + 10, C.d0, a);
    if (face === 'down') {
      game.draw.rect(x - sw / 2, y - sh / 2, sw, sh, C.d1, a);
      game.draw.rect(x - sw / 2, y - sh * 0.15, sw, 6, C.d0, a);
      game.draw.rect(x - sw / 2, y + sh * 0.25, sw, 6, C.d0, a);
      return;
    }
    game.draw.rect(x - sw / 2, y - sh / 2, sw, sh, C.d3, a);
    if (side === 'L' || side === 'B') game.draw.rect(x - sw / 2, y - sh / 2, sw / 2 - (side === 'B' ? 4 : 0), sh, C.d0, a);
    if (side === 'R' || side === 'B') game.draw.rect(x + (side === 'B' ? 4 : 0), y - sh / 2, sw / 2 - (side === 'B' ? 4 : 0), sh, C.d0, a);
    if (side === 'B') { game.draw.circle(x - sw / 4, y, sw * 0.12, C.d2, a); game.draw.circle(x + sw / 4, y, sw * 0.12, C.d2, a); }
    else if (side === 'L') game.draw.circle(x - sw / 4, y, sw * 0.14, C.d2, a);
    else if (side === 'R') game.draw.circle(x + sw / 4, y, sw * 0.14, C.d2, a);
  }

  function drawRail() {
    var r = curRound();
    var S2 = r.len * 2;
    var callT0 = r.start * SPB, respT0 = r.resp * SPB, respT1 = (r.resp + r.len) * SPB;
    var inResp = songT >= respT0 - GOOD_W;
    // 竹の物差し
    tube(RX0 - 60, RAIL_Y - 22, RX1 - RX0 + 120, 44, inResp ? C.d2 : C.d3);
    for (var p = 0; p < S2; p++) {
      var x = slotX(r, p);
      var head = p % 2 === 0;
      game.draw.rect(x - (head ? 6 : 3), RAIL_Y - (head ? 40 : 28), head ? 12 : 6, head ? 80 : 56, C.d0);
    }
    game.draw.rect(RX1 - 4, RAIL_Y - 56, 8, 112, C.d1);
    // 再生位置(残像つき)
    var frac;
    if (songT < callT0) frac = -1;
    else if (songT < respT0) frac = (songT - callT0) / (r.len * SPB);
    else frac = Math.min(1, (songT - respT0) / (r.len * SPB));
    if (frac >= 0) {
      var hx = RX0 + frac * (RX1 - RX0);
      trail.push(hx);
      if (trail.length > 6) trail.shift();
      for (var k = 0; k < trail.length; k++) game.draw.circle(trail[k], RAIL_Y - 70, 16, inResp ? C.d1 : C.d0, 0.12 * (k + 1));
      game.draw.circle(hx, RAIL_Y - 70, 20, inResp ? C.d1 : C.d0);
      game.draw.circle(hx, RAIL_Y - 70, 8, C.d3);
    }
    // 竹札
    var flipK = (songT - (respT0 - 0.12)) / 0.24;
    for (var i = 0; i < calls.length; i++) {
      var c = calls[i];
      if (c.r !== r.idx || songT < c.t) continue;
      var n = notes[i];
      var sx = slotX(r, c.p), y = RAIL_Y + 110 + (c.popT > 0 ? -c.popT * 60 : 0);
      if (stopInfo && stopInfo.kind === 'slip' && stopInfo.note === n) continue;
      if (flipK < 1) {
        var k1 = Math.max(0, flipK);
        drawSlip(sx, y, Math.abs(Math.cos(k1 * Math.PI)), k1 < 0.5 ? 'up' : 'down', c.s);
      } else if (n.st === 0) {
        var next = nearestPending() === n && inResp;
        drawSlip(sx, y + (next ? beatPulse * 6 : 0), 1, 'down', '');
        if (next) game.draw.rect(sx - 50, y + 80, 100, 8, C.d0, 0.5 + beatPulse * 0.5);
      } else {
        var k2 = 1 - Math.max(0, n.flipT) / 0.2;
        drawSlip(sx, y, Math.abs(Math.cos(k2 * Math.PI)), k2 < 0.5 ? 'down' : 'up', n.s);
        if (k2 >= 0.5 && n.st === 2) {
          game.draw.line(sx - 40, y - 60, sx + 40, y + 60, C.d0, 12);
          game.draw.line(sx + 40, y - 60, sx - 40, y + 60, C.d0, 12);
        } else if (k2 >= 0.5 && n.perf) game.draw.circle(sx, y - 90, 12, C.d0);
      }
    }
    if (songT > respT1 + 0.3 && songT < respT1 + 0.6) game.draw.rect(RX0 - 60, RAIL_Y - 22, RX1 - RX0 + 120, 44, C.d3, 0.4);
  }

  function nearestPending() {
    for (var i = 0; i < notes.length; i++) if (notes[i].st === 0) return notes[i];
    return null;
  }

  function drawApprentice() {
    var t = game.time.elapsed;
    var art = joyT > 0 || (over && won) ? AP_JOY : (beatN >= 0 && beatN % 2 ? AP_B : AP_A);
    var hop = joyT > 0 ? Math.abs(Math.sin(t * 14)) * 22 : beatPulse * 6;
    var shk = sadT > 0 ? Math.sin(t * 40) * 8 : 0;
    // バチを持つ腕(押した側が下りる)
    var sides = ['L', 'R'];
    for (var i = 0; i < 2; i++) {
      var sd = sides[i];
      var px = PAD_X[sd] + PAD_W / 2;
      var down = padDown[sd] > 0;
      var hx = W / 2 + (sd === 'L' ? -70 : 70), hy = APP_Y + 40;
      var tx = sd === 'L' ? px + 120 : px - 120, ty = down ? PAD_Y + 20 : PAD_Y - 110;
      game.draw.line(hx, hy, tx, ty, C.d0, 14);
      game.draw.circle(tx, ty, 22, C.d0);
    }
    game.draw.sprite(art, PAL, W / 2 + shk, APP_Y - hop, 14, { anchor: 'center' });
  }

  function drawPads() {
    var inResp = respRoundAt(songT) !== null;
    var sides = ['L', 'R'];
    for (var i = 0; i < 2; i++) {
      var sd = sides[i];
      var x = PAD_X[sd], down = padDown[sd] > 0 ? 12 : 0;
      var lit = padLit[sd] > 0 || inResp;
      var blink = padLit[sd] > 0 && Math.floor(game.time.elapsed * 10) % 2 === 0;
      if (lit) game.draw.rect(x - 14, PAD_Y - PAD_H / 2 - 14, PAD_W + 28, PAD_H + 28, blink ? C.d0 : C.d1, 0.5);
      game.draw.rect(x + 20, PAD_Y + PAD_H / 2 - 10, 24, 70, C.d0);
      game.draw.rect(x + PAD_W - 44, PAD_Y + PAD_H / 2 - 10, 24, 70, C.d0);
      tube(x, PAD_Y - PAD_H / 2 + down, PAD_W, PAD_H, lit ? C.d2 : C.d1);
      txt(sd === 'L' ? '左' : '右', x + PAD_W / 2, PAD_Y + down + 15, 51, C.d0);
    }
  }

  function drawFrame() {
    // 携帯機の画面枠
    game.draw.rect(0, 0, 18, H, C.bez);
    game.draw.rect(W - 18, 0, 18, H, C.bez);
    game.draw.rect(0, H - 60, W, 60, C.bez);
    game.draw.rect(18, 0, 4, H - 60, C.bezD);
    game.draw.rect(W - 22, 0, 4, H - 60, C.bezD);
    game.draw.rect(18, H - 64, W - 36, 4, C.bezD);
    game.draw.circle(80, H - 30, 10, C.bez2);
    game.draw.circle(80, H - 30, 6, beatPulse > 0.5 ? C.d2 : C.bezD);
    for (var s = 0; s < 6; s++) game.draw.rect(W - 230 + s * 30, H - 44, 8, 28, C.bez2);
    // 液晶の走査線
    for (var y = 232; y < H - 64; y += 8) game.draw.rect(22, y, W - 44, 2, C.d0, 0.05);
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, C.d1], [1, C.d0]]);
    if (!showPlay) return;
    txt('SCORE ' + score, 50, 78, 46, C.d3, 'left');
    txt('BEST ' + prevBest, 50, 140, 30, C.d2, 'left');
    txt(hits + ' / ' + notes.length, W - 50, 78, 46, C.d3, 'right');
    for (var m = 0; m < MAX_MISS; m++) game.draw.circle(W - 70 - m * 52, 140, 16, m < misses ? C.d3 : C.d1);
    // ラウンドの節
    var cr = curRound().idx;
    for (var r = 0; r < rounds.length; r++) {
      var rx = W / 2 - 150 + r * 100;
      game.draw.rect(rx - 36, 170, 72, 22, r < cr ? C.d2 : r === cr ? C.d3 : C.d1);
      game.draw.rect(rx + 34, 166, 6, 30, C.d0);
    }
    // 拍の点
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) game.draw.circle(W / 2 - 90 + b * 60, 120, b === inBar ? 16 : 9, b === inBar ? C.d3 : C.d1);
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 70, 34, C.d3);
  }

  function drawStop() {
    if (!(stopT > 0 && stopInfo)) return;
    game.draw.rect(22, 232, W - 44, H - 296, C.d0, 0.25);
    var blink = Math.floor(stopT * 20) % 2 === 0;
    if (stopInfo.kind === 'slip') {
      var n = stopInfo.note;
      drawSlip(stopInfo.x, stopInfo.y, 1, 'up', n.s, 1, true);
      if (n.got && n.got !== n.s) {
        var ox = stopInfo.x + 120, oy = stopInfo.y - 40;
        if (n.got === 'L' || n.got === 'B') game.draw.rect(ox - 24, oy, 22, 50, C.d0);
        if (n.got === 'R' || n.got === 'B') game.draw.rect(ox + 2, oy, 22, 50, C.d0);
        game.draw.rect(ox - 24, oy, 48, 50, C.d0, 0.3);
      }
      game.draw.circle(stopInfo.x, stopInfo.y, 130, blink ? C.d3 : C.d0, 0.3);
    } else {
      var px = PAD_X[stopInfo.side];
      game.draw.rect(px - 20, PAD_Y - PAD_H / 2 - 20, PAD_W + 40, PAD_H + 40, blink ? C.d3 : C.d0, 0.7);
    }
  }

  function drawScene() {
    drawWorkshop();
    drawMaster();
    drawRail();
    drawPads();
    drawApprentice();
    drawStop();
    if (state === S.PLAYING && !over) {
      var response = respRoundAt(songT);
      var cue = response ? '同じ順に叩く　両手は同時押し' : '師匠の手本を覚える';
      txt(cue, W / 2, H - 45, 42, C.d0);
    }
    if (judgeT > 0) txt(judgeW, W / 2, Math.round(H * 0.56), 78, C.d0);
  }

  // ---- ATTRACT: 実ロジックでゴーストが返す(1回目は成功、2回目の2打目を逆の手で失敗) ----
  var demo = { t: 0, side: 'L', press: 0, both: false };
  var DEMO_LEN = DEMO_BEATS * SPB + 0.9;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; demo.both = false; }
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.st !== 0 || n.tried) continue;
      var r = rounds[n.r];
      var wrong = r.err === n.k;
      var aim = n.s === 'B' ? 'L' : wrong ? (n.s === 'L' ? 'R' : 'L') : n.s;
      if (songT >= r.resp * SPB - SPB) { demo.side = aim; demo.both = n.s === 'B'; }
      if (songT >= n.t - 0.004) {
        n.tried = true; demo.press = 0.16;
        if (n.s === 'B') { press('L', 'g1'); press('R', 'g2'); }
        else press(aim, 'g1');
      }
      break;
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    if (songT > DEMO_BEATS * SPB + 0.6) running = false;
  }

  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < TOUCH_Y) { game.fx.burst(x, y, { color: C.d1, count: 3, speed: 80 }); return; }
    var side = x < W / 2 ? 'L' : 'R';
    var res = press(side, id);
    var cx = PAD_X[side] + PAD_W / 2;
    if (res === 'rest') { game.audio.play('se_tap', 0.2); game.fx.burst(cx, PAD_Y - 60, { color: C.d1, count: 2, speed: 60 }); }
    else game.fx.burst(cx, PAD_Y - 80, { color: res === 'hit' ? C.d3 : C.d0, count: res === 'hit' ? 6 : 3, speed: 150 });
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
      var lift = demo.press > 0 ? 0 : 70;
      game.draw.hand(PAD_X[demo.side] + PAD_W / 2, PAD_Y - 20 + lift, { press: demo.press > 0, scale: 13 });
      if (demo.both) game.draw.hand(PAD_X.R + PAD_W / 2, PAD_Y - 20 + lift, { press: demo.press > 0, scale: 13 });
      drawFrame();
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 4, 96, C.d3);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 36, C.d2);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, Math.round(H * 0.56), 54, C.d0);
      else txt('TAP TO START', W / 2, Math.round(H * 0.56), 50, C.d1);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 860, C.d0, 0.92);
      game.draw.rect(86, 316, W - 172, 828, C.d3);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 420, 100, C.d0);
      txt('SCORE ' + score, W / 2, 540, 62, C.d0);
      txt(hits + ' / ' + notes.length, W / 2, 630, 58, C.d1);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 720, 34, C.d0);
      txt('NICE ' + cleanRounds + ' / ' + rounds.length + '   ' + maxCombo + ' COMBO', W / 2, 795, 38, C.d1);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 890, 62, C.d0);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 890, 46, C.d1);
      if (!won) txt('あと' + Math.max(1, notes.length - hits) + '打', W / 2, 980, 58, C.d0);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1080, 42, C.d1);
      drawFrame();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, notes: hits, total: notes.length, perfect: perfects, good: goods, miss: misses, cleanRounds: cleanRounds, maxCombo: maxCombo };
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
    drawFrame();
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.56), 120, C.d0);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.56), 110, C.d0);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
