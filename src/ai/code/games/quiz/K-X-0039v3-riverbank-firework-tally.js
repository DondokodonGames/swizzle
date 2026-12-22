// K-X-0039v3-riverbank-firework-tally.js
// 河原の花火かぞえ — 一斉に開いて一瞬で消えた花火の数を覚え、消えた後に拍ごとに画面を押して同じ数まで数え上げる。拍型が 行進(4拍子)→ワルツ(3拍子)→倍速(8分) と途中で切り替わる
// 操作: 1回は「見る小節+数える小節」。見る小節の1拍目に川の台船から花火玉が1本の光の筋で上がり(ひゅうと鳴る)、2拍目の頭で何発かが夜空に同時に開いて一瞬で消える(開く音は1発ぶんだけ)。次の小節(ワルツは2小節)の頭から、見た数だけ1拍に1回(倍速では8分に1回)画面のどこかを押し、数え終わったら止める。押すたびに子どものうちわが上がり、吊り提灯が1つ灯って大きな数字が飛ぶ。今の拍の提灯は白い輪が縮んで閉じる。拍の頭からのずれでPERFECT/GOOD。押し止め(数が足りない)・多すぎ・拍外れ・同じ拍の二度押しはMISS。見る小節で押しても罰なし。数える小節が終わると夜空に花火の名残が番号つきで浮かんで答え合わせ。拍型が変わる前の小節では呼び子の笛が鳴り、次の吊り方(大4つ/3つ×2/小8つ)の提灯の影が点滅し、変わる瞬間に提灯が掛け替わって空の色が変わる
// 終わり: 3回(行進・ワルツ・倍速 各1回、120BPM・25拍・約13秒)を答えてMISS 1回以内ならCLEAR(判定の点+数えた数+倍速ボーナス)。MISS 2回でGAME OVER
// @mechanic: counting
// @theme: riverbank_fireworks_flash_tally
// 世界観: 夏の河原の花火大会の見物席で、うちわを持った浴衣の子どもが、一斉に開いて一瞬で消えた花火の数を目に焼き付け、拍に乗ってうちわを振りながら吊り提灯を灯して同じ数まで数え上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・数え当てた回数・PERFECT/GOOD/MISS数・最大連続
// スタイル: MODERN AD-GAME
// @art-direction: light
var STYLE = { bg: ['#0b1446', '#5a2a8a'], main: ['#ff3d6e', '#ffd23f', '#3de8ff'], accent: ['#7cff6b', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;
  // MODERN AD-GAME: 高彩度・高コントラスト。形はすべて太い黒縁、大きなアイコン(提灯・うちわ)、飛ぶ数字。3秒で「見る→数える→押す」が伝わる画面
  var OUT = '#1a0b2e';
  var C = {
    pink: STYLE.main[0], yellow: STYLE.main[1], cyan: STYLE.main[2], green: STYLE.accent[0], white: STYLE.accent[1],
    red: '#ff2a4a', river0: '#14307a', river1: '#081038', bank: '#160c34', grass0: '#2a7a52', grass1: '#123222',
    mat0: '#ffd88a', mat1: '#e8b45a', bamboo: '#4fc25a', bambooD: '#2a7a3a', lantOff: '#b02458', lantOn: '#ffe66b',
    skin: '#ffcfa0', yukata: '#3d7bff', fan: '#ff3d6e',
  };
  var FIRE = ['#ff3d6e', '#ffd23f', '#3de8ff', '#7cff6b', '#c56bff', '#ff8a3d'];
  var SKY = [
    ['#0b1446', '#2a1a6e', '#5a2a8a'],   // 行進
    ['#1a0b3e', '#4a1666', '#8a2a7a'],   // ワルツ
    ['#031e3a', '#0a4a6e', '#16808a'],   // 倍速
  ];

  var GAME_TITLE = 'HANABI COUNT';
  var BPM = 120;
  var SPB = 60 / BPM;          // 1拍 0.5秒
  var TIME_LIMIT = 13;         // 25拍 × 0.5秒 = 12.5秒
  var MISS_MAX = 2;
  var HIT_STOP = 0.4;
  var MEL_LEAD = 0.06;         // melody は呼んでから0.06秒後に鳴るので先回りして予約
  var METER_BEATS = [4, 3, 4];
  // show=見る小節の拍数 / slots=数える枠の数 / sb=枠の間隔(拍) / vis=花火が見えている秒数
  var DEF = [
    { meter: 0, show: 4, slots: 4, sb: 1, nMin: 3, nMax: 4, vis: 0.4 },
    { meter: 1, show: 3, slots: 6, sb: 1, nMin: 4, nMax: 6, vis: 0.32 },
    { meter: 2, show: 4, slots: 8, sb: 0.5, nMin: 5, nMax: 7, vis: 0.26 },
  ];
  var ROUND_N = DEF.length;
  var T0 = [], BARS = [], TOTAL_BEATS = 0;
  (function () {
    var b = 0;
    for (var r = 0; r < ROUND_N; r++) {
      var d = DEF[r], mb = METER_BEATS[d.meter], ans = d.slots * d.sb;
      T0.push(b);
      BARS.push({ b: b, meter: d.meter, kind: 0 });
      for (var a = 0; a < ans; a += mb) BARS.push({ b: b + d.show + a, meter: d.meter, kind: a === 0 ? 1 : 2 });
      b += d.show + ans;
    }
    TOTAL_BEATS = b;   // 25拍
  })();

  // ---- 伴奏(オリジナル)。拍型ごとに 見る小節 / 数える小節 の1小節ぶんを拍クロックから予約 ----
  var OOMPAH = [['C3', 1], ['G2', 1], ['C3', 1], ['G2', 1]];
  var WALTZ_B1 = [['F2', 1], ['C3', 1], ['C3', 1]];
  var WALTZ_B2 = [['C2', 1], ['G2', 1], ['G2', 1]];
  var EIGHTS = [['G2', 0.5], ['D3', 0.5], ['G2', 0.5], ['D3', 0.5], ['G2', 0.5], ['D3', 0.5], ['G2', 0.5], ['D3', 0.5]];
  var MEL = [
    [{ m: [['G4', 0.5], ['C5', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['G4', 1]], b: OOMPAH }, { m: [['E5', 2], ['D5', 2]], b: OOMPAH }],
    [{ m: [['A4', 1.5], ['C5', 0.5], ['F5', 1]], b: WALTZ_B1 }, { m: [['E5', 3]], b: WALTZ_B1 }, { m: [['G5', 2], ['E5', 1]], b: WALTZ_B2 }],
    [{ m: [['D5', 0.5], ['B4', 0.5], ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['G5', 0.5], ['F#5', 0.5], ['D5', 0.5]], b: EIGHTS }, { m: [['G5', 2], ['A5', 2]], b: EIGHTS }],
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, beatN, beatT, songT, readyT, nextBar, lastHalf, hitStop, beatPulse, tapAnim;
  var rs = [], flyNums = [], missFx = null, reveal = null, pose = { kind: 'idle', t: 0 }, lastMiss = null;
  var score, combo, maxCombo, perfects, goods, misses, corrects, over, won, outroT, prevBest, milestone;
  var wt = 0;   // 世界の時間(ヒットストップ中は止まる)

  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, a)) + ')';
  }
  function mix(h1, h2, u) {
    var a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
    var r = Math.round(((a >> 16) & 255) * (1 - u) + ((b >> 16) & 255) * u);
    var g = Math.round(((a >> 8) & 255) * (1 - u) + ((b >> 8) & 255) * u);
    var bl = Math.round((a & 255) * (1 - u) + (b & 255) * u);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  function randInt(a, b) { return Math.min(b, a + Math.floor(game.random(0, b - a + 1))); }

  function makeBursts(n) {
    var out = [], tries = 0, minD = 215, c0 = randInt(0, FIRE.length - 1);
    while (out.length < n && tries < 900) {
      tries++;
      if (tries % 150 === 0) minD -= 25;
      var x = game.random(170, 910), y = game.random(H * 0.19, H * 0.43), ok = true;
      for (var i = 0; i < out.length; i++) if (Math.hypot(x - out[i].x, y - out[i].y) < minD) { ok = false; break; }
      if (!ok) continue;
      var k = out.length;
      out.push({ x: x, y: y, r: game.random(64, 100), col: FIRE[(c0 + k) % FIRE.length], col2: FIRE[(c0 + k + 3) % FIRE.length], rot: game.random(0, 6.28), petals: 10 + (k % 3) * 2 });
    }
    return out;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0; nextBar = 0; lastHalf = 0;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; beatPulse = 0; tapAnim = 0;
    rs = [];
    var prevN = -1;
    for (var r = 0; r < ROUND_N; r++) {
      var d = DEF[r], n = randInt(d.nMin, d.nMax);
      if (n === prevN) n = n < d.nMax ? n + 1 : n - 1;
      if (isDemo && r === 1) n = Math.min(n, d.slots - 1);   // デモの2回目(ワルツ)は1つ多く押してMISSを見せるので枠を1つ残す
      prevN = n;
      rs.push({ n: n, bursts: makeBursts(n), k: 0, lit: [], done: false, miss: false, correct: false, streaked: false, burst: false, ann1: false, ann2: false, switched: false });
    }
    flyNums = []; missFx = null; reveal = null; pose = { kind: 'idle', t: 0 }; lastMiss = null;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; corrects = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (isDemo) startClock();
    else game.audio.tone(392, 0.08, { wave: 'square', volume: 0.1 });
  }

  function burstT(r) { return (T0[r] + 1) * SPB; }
  function ansStart(r) { return T0[r] + DEF[r].show; }
  function slotT(r, j) { return (ansStart(r) + j * DEF[r].sb) * SPB; }
  function winEnd(r) { return (ansStart(r) + DEF[r].slots * DEF[r].sb) * SPB; }
  function gw(r) { return DEF[r].sb < 1 ? 0.1 : 0.14; }
  function pw(r) { return DEF[r].sb < 1 ? 0.055 : 0.07; }
  function roundAt(t) {
    for (var r = ROUND_N - 1; r >= 0; r--) if (t >= T0[r] * SPB - 0.0001) return r;
    return 0;
  }
  function barAtBeat(b) {
    var i = 0;
    while (i + 1 < BARS.length && BARS[i + 1].b <= b) i++;
    return BARS[i];
  }
  function switchesAfter(r) { return r + 1 < ROUND_N && DEF[r + 1].meter !== DEF[r].meter; }

  // ---- 拍クロック(1本だけ。倍速の拍型では裏の8分も同じ時計から刻む) ----
  function startClock() {
    running = true; beatN = 0; beatT = 0; songT = 0; nextBar = 0; lastHalf = 0;
    cueBar(0); nextBar = 1;
    onBeat(0);
  }
  function cueBar(i) {
    var bar = BARS[i], v = demoMode ? 0.4 : 1;
    var set = MEL[bar.meter], mm = set[Math.min(bar.kind, set.length - 1)];
    game.audio.melody(mm.m, { tempo: BPM, wave: bar.kind ? 'triangle' : 'square', volume: (bar.kind ? 0.035 : 0.045) * v, bass: mm.b, bassWave: 'triangle', bassVolume: 0.09 * v });
  }
  function onBeat(b) {
    beatPulse = 1;
    if (b >= TOTAL_BEATS) return;
    var v = demoMode ? 0.35 : 1, bar = barAtBeat(b);
    if (b === bar.b) game.audio.tone(bar.meter === 1 ? 98 : 110, 0.16, { wave: 'sine', volume: 0.28 * v });
    else game.audio.tone(bar.meter === 1 ? 1175 : 1046, 0.03, { wave: 'triangle', volume: 0.05 * v });
  }
  function onHalf(h) {
    var b = Math.floor(h / 2);
    if (b >= TOTAL_BEATS) return;
    if (barAtBeat(b).meter === 2) game.audio.tone(1568, 0.02, { wave: 'triangle', volume: demoMode ? 0.015 : 0.04 });
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; onBeat(beatN); }
    songT = beatN * SPB + beatT;
    var h = Math.floor(songT / (SPB / 2));
    if (h > lastHalf) { lastHalf = h; if (h % 2 === 1) onHalf(h); }
    while (nextBar < BARS.length && songT >= BARS[nextBar].b * SPB - MEL_LEAD) { cueBar(nextBar); nextBar++; }
    var v = demoMode ? 0.35 : 1;
    for (var r = 0; r < ROUND_N; r++) {
      var s = rs[r];
      if (!s.switched && r > 0 && DEF[r].meter !== DEF[r - 1].meter && songT >= T0[r] * SPB) {
        s.switched = true;   // 拍型が切り替わった瞬間: 提灯の掛け替え
        game.audio.tone(330, 0.22, { wave: 'sawtooth', volume: 0.06 * v, slide: 660 });
      }
      if (!s.streaked && songT >= T0[r] * SPB) {
        s.streaked = true;   // 予告: 花火玉が1本の筋で上がる
        game.audio.tone(520, 0.46, { wave: 'sine', volume: 0.12 * v, slide: 1100 });
      }
      if (!s.burst && songT >= burstT(r)) {
        s.burst = true;      // 開く音は何発でも1発ぶん(音では数えられない)
        game.audio.tone(62, 0.38, { wave: 'sine', volume: 0.42 * v });
        game.audio.tone(150, 0.14, { wave: 'square', volume: 0.1 * v, slide: -80 });
        game.audio.tone(2400, 0.05, { wave: 'square', volume: 0.03 * v });
      }
      if (switchesAfter(r)) {
        var a0 = winEnd(r) - METER_BEATS[DEF[r].meter] * SPB;
        if (!s.ann1 && songT >= a0 + 1.5 * SPB) { s.ann1 = true; whistle(0.3 * v, 0.24); }
        if (!s.ann2 && songT >= winEnd(r) - 0.5 * SPB) { s.ann2 = true; whistle(0.3 * v, 0.1); }
      }
      if (!s.done && s.k < s.n && songT > slotT(r, s.k) + gw(r)) { missRound(r, s.k, 'short', 0); if (over) return; }
      if (!s.done && songT >= winEnd(r)) resolveRound(r);
    }
    if (!demoMode && !over && songT >= TOTAL_BEATS * SPB + 0.15) finish(misses < MISS_MAX);
  }
  function whistle(vol, len) {
    game.audio.tone(2093, len, { wave: 'square', volume: vol * 0.25, slide: 120 });
    game.audio.tone(1568, 0.06, { wave: 'triangle', volume: vol * 0.3 });
  }

  // ---- 提灯の吊り方(拍型ごと) ----
  var ROPE_Y = H * 0.655;
  function ropeY(x) { return ROPE_Y + 40 * Math.sin(Math.PI * (x - 60) / 960); }
  function slotX(meter, j) {
    if (meter === 0) return { x: 210 + j * 220, r: 62 };
    if (meter === 1) return { x: j < 3 ? 170 + j * 135 : 640 + (j - 3) * 135, r: 52 };
    return { x: 140 + j * 114, r: 42 };
  }
  function lanternXY(meter, j) {
    var s = slotX(meter, j);
    return { x: s.x + Math.sin(wt * 1.6 + j) * 4, y: ropeY(s.x) + 40 + s.r, r: s.r };
  }

  // ---- 数える(実プレイとデモで共通) ----
  function countTap() {
    var v = demoMode ? 0.4 : 1;
    tapAnim = 0.16;
    var r = -1;
    for (var i = 0; i < ROUND_N; i++) {
      if (songT >= slotT(i, 0) - gw(i) - 0.08 && songT < winEnd(i)) { r = i; break; }
    }
    if (r < 0 || rs[r].done) {
      game.audio.tone(520, 0.05, { wave: 'triangle', volume: 0.06 * v });   // 見る小節では罰なし
      return;
    }
    var s = rs[r], d = DEF[r];
    var j = Math.max(0, Math.min(d.slots - 1, Math.round((songT / SPB - ansStart(r)) / d.sb)));
    var a = Math.abs(songT - slotT(r, j));
    if (a > gw(r)) { missRound(r, j, 'timing', a - gw(r)); return; }
    if (s.k >= s.n) { missRound(r, j, 'over', 0); return; }
    if (j !== s.k) { missRound(r, j, 'timing', 0); return; }
    var grade = a <= pw(r) ? 2 : 1, mult = d.sb < 1 ? 1.5 : 1;
    s.lit[j] = grade; s.k++;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (grade === 2) perfects++; else goods++;
    var pts = Math.round(((grade === 2 ? 100 : 50) + Math.min(combo, 10) * 5) * mult);
    score += pts;
    var p = lanternXY(d.meter, j);
    flyNums.push({ n: s.k, x: p.x, y: p.y - p.r - 40, t: 0 });
    game.audio.tone(523 * Math.pow(2, Math.min(s.k, 8) / 8), 0.09, { wave: 'square', volume: 0.08 * v });
    game.feedback.good(p.x, p.y + p.r + 50, { text: grade === 2 ? 'PERFECT' : 'GOOD', color: grade === 2 ? C.yellow : C.green, size: grade === 2 ? 44 : 38, count: grade === 2 ? 12 : 7, volume: demoMode ? 0.08 : 0.18 });
    if (!demoMode && combo % 5 === 0) {
      game.audio.play('se_milestone', 0.35);
      game.fx.popup('COMBO x' + combo, W / 2, H * 0.47, { color: C.cyan, size: 74 });
    }
  }

  function missRound(r, j, type, diff) {
    var s = rs[r];
    if (s.done) return;
    s.done = true; s.miss = true;
    misses++; combo = 0;
    if (type === 'short') lastMiss = { type: 'short', diff: s.n - s.k };
    else if (type === 'timing' && diff > 0) lastMiss = { type: 'timing', diff: diff };
    else lastMiss = { type: type, diff: 0 };
    if (hitStop <= 0) hitStop = HIT_STOP;   // 連続MISSでも延長しない
    missFx = { r: r, j: j, t: HIT_STOP };
    reveal = { r: r, t: revealLen(r) };
    pose = { kind: 'slump', t: 0.8 };
    var p = lanternXY(DEF[r].meter, j);
    game.feedback.bad(p.x, p.y - p.r - 60, { text: 'MISS', shake: demoMode ? 4 : 12, volume: demoMode ? 0.15 : 0.5 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  // 答え合わせは次の花火が開く前に必ず消す(数える邪魔をしない)
  function revealLen(r) {
    var until = r + 1 < ROUND_N ? burstT(r + 1) - 0.08 : songT + 1.2;
    return Math.max(0.3, Math.min(1.2, until - songT));
  }

  function resolveRound(r) {
    var s = rs[r];
    if (s.done) return;
    s.done = true; s.correct = true; corrects++;
    var mult = DEF[r].sb < 1 ? 1.5 : 1, bonus = Math.round((150 + 50 * s.n) * mult);
    score += bonus;
    reveal = { r: r, t: revealLen(r) };
    pose = { kind: 'cheer', t: 0.8 };
    game.audio.play('se_powerup', demoMode ? 0.12 : 0.4);
    game.fx.popup('+' + bonus, W / 2, H * 0.47, { color: C.yellow, size: 86 });
    for (var j = 0; j < s.n; j++) {
      var p = lanternXY(DEF[r].meter, j);
      game.fx.burst(p.x, p.y, { color: FIRE[j % FIRE.length], count: 8, speed: 260 });
    }
    if (!demoMode && corrects === 2 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('NICE x2', W / 2, H * 0.15, { color: C.green, size: 80 });
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      score += corrects * 100 + maxCombo * 10;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 8; i++) game.fx.burst(game.random(140, 940), game.random(H * 0.18, H * 0.45), { color: FIRE[i % FIRE.length], count: 22, speed: 460 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over) return;
    if (readyT > 0 || !running) { game.audio.tone(440, 0.04, { wave: 'triangle', volume: 0.05 }); return; }
    countTap();
  });
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 太い縁取りの部品 ----
  function otext(str, x, y, sz, col, align, outCol) {
    var oc = outCol || OUT, o = Math.max(3, Math.round(sz * 0.07)), al = align || 'center';
    var opt = { size: sz, color: oc, bold: true, align: al };
    game.draw.text(str, x - o, y, opt); game.draw.text(str, x + o, y, opt);
    game.draw.text(str, x, y - o, opt); game.draw.text(str, x, y + o, opt);
    game.draw.text(str, x - o, y - o, opt); game.draw.text(str, x + o, y + o, opt);
    game.draw.text(str, x + o, y - o, opt); game.draw.text(str, x - o, y + o, opt);
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: al });
  }
  function orect(x, y, w, h, col, ow) {
    var o = ow || 6;
    game.draw.rect(x - o, y - o, w + o * 2, h + o * 2, OUT);
    game.draw.rect(x, y, w, h, col);
  }
  function oline(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, OUT, w + 12);
    game.draw.line(x1, y1, x2, y2, col, w);
  }

  // ---- ドット絵: 見物席の子ども(後ろ姿) ----
  var CHILD0 = [
    '......oooo......',
    '.....ohhhho.....',
    '....oohhhhoo....',
    '...ohhhhhhfho...',
    '..ohhhHHhhhhho..',
    '..ohhhhhhhhhho..',
    '..ohhhhhhhhhho..',
    '...ohhhhhhhho...',
    '....oossssoo....',
    '..ooyyyyyyyyoo..',
    '.oyyypyyyyyyyyo.',
    '.oyyyyyyyypyyyo.',
    '.oyyobbbbbboyyo.',
    '.oyyoBbbbbBoyyo.',
    '.oyyyobBBbooyyo.',
    '.oypyybbbbyyyyo.',
    'oyyyyyyyyyyypyyo',
    'oooooooooooooooo',
  ];
  var CHILD1 = [
    '......oooo......',
    '.....ohhhho.....',
    '....oohhhhoo....',
    '...ohhhhhhfho...',
    '..ohhhhHHhhhho..',
    '..ohhhhhhhhhho..',
    '..ohhhhhhhhhho..',
    '...ohhhhhhhho...',
    '....oossssoo....',
    '..ooyyyyyyyyoo..',
    '.oyyypyyyyyyyyo.',
    '.oyyyyyyyypyyyo.',
    '.oyyobbbbbboyyo.',
    '.oyyobBbbBboyyo.',
    '.oyyyoBbbBooyyo.',
    '.oypyybbbbyyyyo.',
    'oyyyyyyyyyyypyyo',
    'oooooooooooooooo',
  ];
  var CHILD_PAL = { o: OUT, h: '#2a1a3a', H: '#6a4a9a', f: '#ffd23f', s: '#ffcfa0', y: '#3d7bff', p: '#ffffff', b: '#ff3d6e', B: '#ffb0c8' };
  var CX = 540, CY = H * 0.865, CPX = 13;

  function drawFan(x, y, up) {
    var fx = x + 14, fy = y - 56 - up * 10;
    oline(x, y, fx, fy, '#c8863a', 8);
    game.draw.circle(fx, fy - 30, 58, OUT);
    game.draw.circle(fx, fy - 30, 50, C.fan);
    game.draw.circle(fx, fy - 30, 30, C.white);
    game.draw.circle(fx - 6, fy - 36, 14, C.cyan);
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + (i - 2) * 0.5;
      game.draw.line(fx, fy - 4, fx + Math.cos(a) * 48, fy - 30 + Math.sin(a) * 48, rgba(OUT, 0.35), 3);
    }
  }

  function drawChild() {
    var bob = Math.sin(wt * 2.4) * 4 + beatPulse * 5;
    var sx = CX, sy = CY + bob;
    var lsh = { x: sx - 70, y: sy - 18 }, rsh = { x: sx + 70, y: sy - 18 };
    var lh, rh, up = 0;
    if (pose.kind === 'cheer' && pose.t > 0) { lh = { x: sx - 160, y: sy - 160 }; rh = { x: sx + 160, y: sy - 160 }; up = 1; }
    else if (pose.kind === 'slump' && pose.t > 0) { lh = { x: sx - 86, y: sy + 70 }; rh = { x: sx + 92, y: sy + 70 }; }
    else { up = tapAnim > 0 ? tapAnim / 0.16 : 0; lh = { x: sx - 110, y: sy + 70 }; rh = { x: sx + 120 + 60 * up, y: sy + 60 - 230 * up }; }
    game.draw.circle(sx, sy + 96, 130, OUT, 0.25);
    var slump = pose.kind === 'slump' && pose.t > 0 ? 14 : 0;
    game.draw.sprite(Math.floor(wt * 2.5) % 2 ? CHILD1 : CHILD0, CHILD_PAL, sx, sy - 30 + slump, CPX, { anchor: 'center' });
    oline(lsh.x, lsh.y, lh.x, lh.y, C.yukata, 26);
    oline(rsh.x, rsh.y, rh.x, rh.y, C.yukata, 26);
    game.draw.circle(lh.x, lh.y, 20, OUT); game.draw.circle(lh.x, lh.y, 14, C.skin);
    game.draw.circle(rh.x, rh.y, 20, OUT); game.draw.circle(rh.x, rh.y, 14, C.skin);
    drawFan(rh.x, rh.y, up);
  }

  // ---- 背景 ----
  function skyColors() {
    var r = running || over ? roundAt(songT) : 0, m = DEF[r].meter;
    var u = 1;
    if (r > 0 && DEF[r - 1].meter !== m) u = Math.min(1, (songT - T0[r] * SPB) / 0.6);
    var pm = r > 0 && u < 1 ? DEF[r - 1].meter : m;
    return [mix(SKY[pm][0], SKY[m][0], u), mix(SKY[pm][1], SKY[m][1], u), mix(SKY[pm][2], SKY[m][2], u)];
  }

  function drawBackdrop() {
    var sk = skyColors();
    game.draw.gradient(0, H * 0.5, [[0, sk[0]], [0.6, sk[1]], [1, sk[2]]]);
    for (var i = 0; i < 24; i++) {
      var sx = (i * 173) % W, sy = 250 + ((i * 97) % 330);
      game.draw.rect(sx, sy, 6, 6, C.white, 0.25 + 0.3 * Math.sin(wt * 2 + i));
    }
    // 拍型が変わる前の小節: 地平に次の空の色が点滅(予告)
    var r = running ? roundAt(songT) : -1;
    if (r >= 0 && switchesAfter(r)) {
      var a0 = winEnd(r) - METER_BEATS[DEF[r].meter] * SPB;
      if (songT >= a0) {
        var nm = DEF[r + 1].meter, bl = 0.5 + 0.5 * Math.sin(wt * 14);
        game.draw.rect(0, H * 0.44, W, H * 0.06, SKY[nm][2], 0.35 + 0.35 * bl);
      }
    }
    // 対岸(屋台の灯と土手の木)
    game.draw.rect(0, H * 0.497, W, H * 0.04, C.bank);
    for (var t = 0; t < 10; t++) game.draw.circle(t * 120 + 30, H * 0.5, 46 + (t % 3) * 12, C.bank);
    for (var l = 0; l < 18; l++) {
      game.draw.circle(30 + l * 60, H * 0.522, 9, OUT);
      game.draw.circle(30 + l * 60, H * 0.522, 6, l % 3 === 0 ? C.pink : C.yellow, 0.6 + 0.4 * Math.sin(wt * 3 + l));
    }
    // 川
    game.draw.gradient(H * 0.535, H * 0.625, [[0, C.river0], [1, C.river1]]);
    for (var w = 0; w < 9; w++) {
      var wx = ((w * 233 + wt * (40 + w * 6)) % (W + 200)) - 100;
      game.draw.rect(wx, H * 0.545 + w * 18, 110 + (w % 3) * 40, 6, C.cyan, 0.22);
    }
    // 台船(打ち上げ場所)
    orect(470, H * 0.553, 140, 24, '#3a2a5a', 5);
    game.draw.rect(530, H * 0.553 - 26, 20, 26, OUT);
    game.draw.circle(540, H * 0.553 - 30, 10 + beatPulse * 6, C.yellow, 0.8);
    // 手前の土手と見物席のござ
    game.draw.gradient(H * 0.625, H, [[0, C.grass0], [1, C.grass1]]);
    for (var g = 0; g < 20; g++) {
      var gx = (g * 59) % W, gy = H * 0.64 + (g * 37) % 120;
      game.draw.line(gx, gy, gx + Math.sin(wt * 1.6 + g) * 6, gy - 22, '#5ad08a', 5);
    }
    game.draw.rect(0, H * 0.79 - 8, W, 8, OUT);
    for (var m = 0; m < 12; m++) game.draw.rect(0, H * 0.79 + m * 36, W, 36, m % 2 ? C.mat1 : C.mat0);
    // 隣の見物客(影)
    game.draw.circle(110, H * 0.84, 70, OUT); game.draw.rect(30, H * 0.86, 160, 300, OUT);
    game.draw.circle(980, H * 0.85, 64, OUT); game.draw.rect(905, H * 0.87, 150, 300, OUT);
  }

  // ---- 花火 ----
  function drawBurst(b, sc, al) {
    var R = b.r * sc;
    for (var i = 0; i < b.petals; i++) {
      var a = b.rot + (i / b.petals) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      var x1 = b.x + ca * R * 0.32, y1 = b.y + sa * R * 0.32, x2 = b.x + ca * R, y2 = b.y + sa * R;
      game.draw.line(x1, y1, x2, y2, rgba(OUT, al), 18);
      game.draw.line(x1, y1, x2, y2, rgba(b.col, al), 9);
      game.draw.circle(x2, y2, 13, OUT, al);
      game.draw.circle(x2, y2, 9, b.col, al);
      game.draw.circle(x2 - 3, y2 - 3, 3, C.white, al);
    }
    game.draw.circle(b.x, b.y, R * 0.3 + 6, OUT, al);
    game.draw.circle(b.x, b.y, R * 0.3, b.col2, al);
    game.draw.circle(b.x, b.y, R * 0.14, C.white, al);
  }

  function drawFireworks() {
    if (!running && !over) return;
    for (var r = 0; r < ROUND_N; r++) {
      var s = rs[r], st = T0[r] * SPB, bt = burstT(r);
      // 予告の光の筋(1本だけ上がる)
      if (songT >= st && songT < bt) {
        var u = (songT - st) / (bt - st), hy = H * 0.55 - (H * 0.55 - H * 0.3) * u;
        for (var k = 0; k < 8; k++) game.draw.circle(540 + Math.sin(k + wt * 20) * 3, hy + k * 22, 10 - k, C.yellow, 0.9 - k * 0.1);
        game.draw.circle(540, hy, 14, C.white);
      }
      var age = songT - bt, vis = DEF[r].vis;
      if (age >= 0 && age < vis + 0.07) {
        if (age < 0.15) game.draw.rect(0, 232, W, H * 0.5 - 232, C.white, 0.18 * (1 - age / 0.15));
        var sc = age < vis ? 0.55 + 0.45 * Math.min(1, age / 0.06) : 1.08;
        var al = age < vis ? 1 : 1 - (age - vis) / 0.07;
        for (var i = 0; i < s.bursts.length; i++) {
          drawBurst(s.bursts[i], sc, al);
          game.draw.rect(s.bursts[i].x - 24, H * 0.545, 48, 90, s.bursts[i].col, 0.3 * al);
        }
      }
    }
    // 答え合わせ: 名残に番号
    if (reveal && reveal.t > 0) {
      var rr = rs[reveal.r], a = Math.min(1, reveal.t / 0.2);
      for (var j = 0; j < rr.bursts.length; j++) {
        var b = rr.bursts[j];
        game.draw.circle(b.x, b.y, b.r * 0.62, b.col, 0.28 * a);
        otext(String(j + 1), b.x, b.y, 68, rgba(C.white, a), 'center', rgba(OUT, a));
      }
    }
  }

  // ---- 吊り提灯(数える枠) ----
  function drawLantern(x, y, r, lit, ringFrac, hot) {
    game.draw.line(x, y - r - 40, x, y - r, OUT, 5);
    if (lit) {
      game.draw.circle(x, y, r * 2.1, C.lantOn, 0.16);
      game.draw.circle(x, y, r * 1.5, C.lantOn, 0.22);
    }
    orect(x - r * 0.5, y - r - 14, r, 14, '#2a1a3a', 5);
    orect(x - r * 0.5, y + r - 2, r, 12, '#2a1a3a', 5);
    game.draw.circle(x, y, r + 7, OUT);
    game.draw.circle(x, y, r, lit ? (lit === 2 ? C.white : C.lantOn) : (hot ? C.pink : C.lantOff));
    for (var i = -1; i <= 1; i++) game.draw.line(x - r * 0.92, y + i * r * 0.45, x + r * 0.92, y + i * r * 0.45, rgba(OUT, 0.3), 3);
    if (lit) game.draw.circle(x, y, r * 0.55, C.lantOn, 0.9);
    game.draw.circle(x - r * 0.38, y - r * 0.38, r * 0.2, C.white, 0.6);
    if (ringFrac >= 0) {
      var rad = r + 16 + 80 * ringFrac, n = 22, col = ringFrac < 0.2 ? C.white : C.cyan;
      for (var k = 0; k < n; k++) {
        var aa = (k / n) * Math.PI * 2;
        game.draw.circle(x + Math.cos(aa) * rad, y + Math.sin(aa) * rad, 9, OUT);
        game.draw.circle(x + Math.cos(aa) * rad, y + Math.sin(aa) * rad, 6, col);
      }
    }
  }

  function drawLanterns() {
    oline(60, ROPE_Y - 60, 60, H * 0.8, C.bamboo, 18);
    oline(1020, ROPE_Y - 60, 1020, H * 0.8, C.bamboo, 18);
    for (var x = 60; x < 1020; x += 40) game.draw.line(x, ropeY(x), x + 40, ropeY(x + 40), OUT, 6);
    var r = running || over ? roundAt(songT) : 0, s = rs[r], d = DEF[r];
    // 予告: 次の吊り方の影が点滅
    if (running && switchesAfter(r) && songT >= winEnd(r) - METER_BEATS[d.meter] * SPB) {
      var nm = DEF[r + 1].meter, bl = 0.5 + 0.5 * Math.sin(wt * 14);
      for (var g = 0; g < DEF[r + 1].slots; g++) {
        var q = lanternXY(nm, g);
        game.draw.circle(q.x, q.y + 30, q.r + 7, C.white, 0.2 + 0.35 * bl);
        game.draw.circle(q.x, q.y + 30, q.r, OUT, 0.5);
      }
    }
    var drop = 0;
    if (r > 0 && DEF[r - 1].meter !== d.meter) {
      var age = songT - T0[r] * SPB;
      if (age >= 0 && age < 0.35) drop = -180 * Math.pow(1 - age / 0.35, 2);
    }
    var jNow = -1, frac = -1;
    if (running && !s.done && songT >= slotT(r, 0) - d.sb * SPB) {
      for (var j = 0; j < d.slots; j++) {
        if (songT <= slotT(r, j) + gw(r) * 0.5) { jNow = j; frac = Math.max(0, Math.min(1, (slotT(r, j) - songT) / (d.sb * SPB))); break; }
      }
    }
    for (var i = 0; i < d.slots; i++) {
      var p = lanternXY(d.meter, i);
      var bounce = songT < slotT(r, 0) - d.sb * SPB ? beatPulse * 10 : 0;
      var hot = missFx && missFx.t > 0 && missFx.r === r && missFx.j === i;
      if (hot) {
        var big = 1 + (1 - missFx.t / HIT_STOP) * 0.5;
        game.draw.circle(p.x, p.y, p.r * 1.6 * big, C.white, 0.6);
        drawLantern(p.x, p.y + drop, p.r * big, 2, -1, false);
        continue;
      }
      drawLantern(p.x, p.y + drop + bounce, p.r, s.lit[i] || 0, i === jNow ? frac : -1, i === jNow);
      if (s.lit[i]) otext(String(i + 1), p.x, p.y + drop + 4, p.r * 0.9, OUT, 'center', C.white);
    }
  }

  function drawFly() {
    for (var i = 0; i < flyNums.length; i++) {
      var f = flyNums[i], u = f.t / 0.7, sc = u < 0.15 ? 0.6 + u / 0.15 * 0.6 : 1.2 - (u - 0.15) * 0.3;
      otext(String(f.n), f.x, f.y - u * 160, 110 * sc, rgba(C.yellow, 1 - u * u), 'center', rgba(OUT, 1 - u * u));
    }
  }

  function drawScene() {
    drawBackdrop();
    drawFireworks();
    drawLanterns();
    drawChild();
    drawFly();
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 232, OUT, 0.82);
    var progress = Math.min(1, songT / TIME_LIMIT);
    game.draw.rect(0, 222, W, 10, '#3a2a5a');
    game.draw.rect(0, 222, W * progress, 10, C.yellow);
    otext('SCORE ' + score, 46, 88, 56, C.white, 'left');
    otext('BEST ' + prevBest, 46, 166, 34, C.cyan, 'left');
    var cur = running || over ? roundAt(songT) + 1 : 1;
    otext(cur + ' / ' + ROUND_N, W - 46, 88, 60, C.yellow, 'right');
    for (var i = 0; i < MISS_MAX; i++) {
      var mx = W - 180 + i * 80;
      game.draw.circle(mx, 166, 28, OUT);
      game.draw.circle(mx, 166, 22, i < misses ? C.red : C.green);
      if (i < misses) { game.draw.line(mx - 12, 154, mx + 12, 178, OUT, 6); game.draw.line(mx + 12, 154, mx - 12, 178, OUT, 6); }
    }
    if (combo >= 3) otext('COMBO x' + combo, W / 2, 166, 40, C.pink);
  }

  // ---- ATTRACT: 実ロジックで 行進の回を正しく数え、拍型が切り替わったワルツの回は1つ多く押してMISSを見せる ----
  var demo = { t: 0, press: 0 };
  var DEMO_LEN = T0[2] * SPB + 1.2;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) initGame(true);
    stepPlay(dt);
    for (var r = 0; r < 2; r++) {
      var s = rs[r], want = r === 1 ? s.n + 1 : s.n;
      if (s.done || s.k >= want || s.k >= DEF[r].slots) continue;
      if (songT >= slotT(r, s.k) && songT < winEnd(r)) { countTap(); demo.press = 0.12; }
      break;
    }
    if (demo.press > 0) demo.press -= dt;
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    var wdt = hitStop > 0 ? 0 : dt;
    if (hitStop > 0) hitStop -= dt; else wt += dt;
    if (missFx && missFx.t > 0) missFx.t -= dt;
    if (reveal && reveal.t > 0) reveal.t -= dt;
    if (pose.t > 0) pose.t -= wdt;
    if (tapAnim > 0) tapAnim -= wdt;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    for (var i = flyNums.length - 1; i >= 0; i--) { flyNums[i].t += dt; if (flyNums[i].t > 0.7) flyNums.splice(i, 1); }

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      var hx = CX + 260 + Math.sin(t * 2) * 16, hy = H * 0.8 + Math.cos(t * 2) * 10 + (demo.press > 0 ? 18 : 0);
      game.draw.hand(hx, hy, { press: demo.press > 0, scale: 15 });
      game.draw.rect(0, 0, W, 232, OUT, 0.82);
      otext(GAME_TITLE, W / 2, 100, 84 + Math.sin(t * 3) * 4, C.yellow);
      otext('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 182, 38, C.cyan);
      if (Math.floor(t * 2) % 2 === 0) otext('► 100円 投入 ◄', W / 2, H * 0.955, 52, C.yellow);
      else otext('TAP TO START', W / 2, H * 0.955, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      game.draw.rect(0, H * 0.25, W, H * 0.36, OUT, 0.88);
      otext(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 104, won ? C.yellow : C.red);
      otext('SCORE ' + score, W / 2, H * 0.37, 60, C.white);
      otext('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.42, 36, C.cyan);
      otext('COMBO ' + maxCombo + '   ' + corrects + ' / ' + ROUND_N, W / 2, H * 0.465, 40, C.green);
      if (won && score > prevBest) otext('NEW RECORD', W / 2, H * 0.515, 58, C.yellow);
      else otext('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.515, 44, C.white);
      if (!won && lastMiss) {
        var near = lastMiss.type === 'short' && lastMiss.diff > 0 ? 'あと' + lastMiss.diff + '発!' :
          lastMiss.type === 'timing' && lastMiss.diff > 0 ? 'あと' + lastMiss.diff.toFixed(2) + '秒!' : 'あと' + Math.max(1, ROUND_N - corrects) + '回!';
        otext(near, W / 2, H * 0.22, 64, C.yellow);
      }
      if (Math.floor(t * 2) % 2 === 0) otext('TAP TO CONTINUE', W / 2, H * 0.575, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, corrects: corrects, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      var prevReady = readyT;
      readyT -= dt;
      if (prevReady > 0.35 && readyT <= 0.35) game.audio.tone(784, 0.1, { wave: 'square', volume: 0.12 });
      if (readyT <= 0) startClock();
    } else {
      stepPlay(dt);
    }

    drawScene();
    drawHud();
    if (readyT > 0) otext(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.38, 130, C.yellow);
    if (over && won) otext('FINISH', W / 2, H * 0.38, 120, C.yellow);
    if (over && !won) otext('GAME OVER', W / 2, H * 0.38, 100, C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
