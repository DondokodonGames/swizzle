// K-X-0025v3-dried-goods-heavy-bag.js
// 乾物屋の重いのはどっち — 食い込む8分の裏で二つの量り袋がばね秤に掛かり、重い方を次の拍の頭で選んで店主に答える
// 操作: 画面の左半分=左の札、右半分=右の札(押した瞬間で判定)。店主が左右から袋を1拍かけて滑らせ、拍の前の裏(食い込む8分)で二つ同時にばね秤へ掛ける。重い方の側を、その次の拍の頭(札のまわりの輪が縮みきる瞬間)に押す。ずれでPERFECT/GOOD。軽い方を押す・押し遅れ・拍の頭の0.3秒以内の早押しはMISS(重い方が白く光って正解を見せる)。重さはばねの伸び・袋の吊り下がる高さ・秤の針・袋の底の張りで読める。袋の大きさは当てにならず、終盤は大きくてふわふわの削り節と小さくて詰まった小豆のように見た目と重さが逆になる。上の8つの吊り灯りに今の小節の掛かる裏(袋の印)と答える拍(輪)が灯る
// 終わり: 6小節(100BPM・14.4秒・9問)を答え切ればCLEAR。MISS 3回でGAME OVER
// @mechanic: size_judge
// @theme: dried_goods_heavy_bag
// 世界観: 量り売りの乾物屋の帳場で、前掛けの見習いが、店主が食い込む拍で左右のばね秤に掛ける二つの量り袋を見比べ、重い方を次の拍で指して店主に答える
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・正解数・PERFECT/GOOD/MISS数・最大連続
// スタイル: HD POST 3D
// @art-direction: wood
var STYLE = { bg: ['#2a2018', '#5a4632'], main: ['#b89a74', '#8c6e4e', '#d8c4a0'], accent: ['#f0c070', '#1a140e'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HD POST 3D: 褐色寄りの低彩度、灯りのブルーム(半透明円の重ね)と四辺のビネット、一点透視の店内
  var C = {
    dark: STYLE.bg[0], wall: STYLE.bg[1], wood: STYLE.main[0], woodD: STYLE.main[1], paper: STYLE.main[2],
    lamp: STYLE.accent[0], ink: STYLE.accent[1],
    shelf: '#4a3a2a', shelfL: '#6e5a42', brass: '#b8964e', brassD: '#7a6232', steel: '#8a8a84',
    good: '#9ad08a', bad: '#e0685a', gold: '#f0c070', cream: '#efe2c8', gray: '#6a645c'
  };

  var TITLE = 'HEAVY PICK';
  var BPM = 100;
  var SPB = 60 / BPM;            // 0.6秒
  var BAR = SPB * 4;             // 2.4秒
  var LEAD = 0.06;
  var PERF = 0.05, GOOD = 0.12, EARLY = 0.3;
  var BARS = 6;
  var LANDS = [2.5, 5.5, 8.5, 10.5, 13.5, 15.5, 17.5, 19.5, 21.5];   // 掛かる裏(拍数)。答えは +0.5 の拍の頭
  var DEMO_LANDS = [2.5, 5.5, 8.5];
  var LIVES = 3;
  var TIME_LIMIT = 14.4;         // 6小節。放置でも READY 0.8 + 最長14.4 + 余韻1.5 で終わる
  var HIT_STOP = 0.38, OUTRO = 1.5;

  // 中身: 密度(重さ/かさ)と色
  var GOODS = [
    { d: 0.22, a: '#e8c8b0', b: '#c89878', name: 'flake' },   // 削り節(ふわふわ)
    { d: 0.38, a: '#8a5a3a', b: '#5a3a22', name: 'cap' },     // 干し椎茸
    { d: 0.7, a: '#3a4a2a', b: '#24301a', name: 'kelp' },     // 昆布
    { d: 0.95, a: '#b8c0c4', b: '#7a8488', name: 'fish' },    // 煮干し
    { d: 1.55, a: '#8a2a2a', b: '#5a1414', name: 'bean' },    // 小豆
    { d: 1.8, a: '#f4f0e6', b: '#cfc8b8', name: 'grain' }     // 米
  ];
  var SX = [330, 750];
  var BEAM_Y = Math.round(H * 0.37);
  var HOOK0 = BEAM_Y + 130;
  var TAG_Y = Math.round(H * 0.865);
  var LAMP_Y = Math.round(H * 0.15);

  // ---- スプライト ----
  var OWNER = [
    ['....hhhhh....', '...hhhhhhh...', '...hsssssh...', '...sksssks...', '...sssssss...', '....smmms....', '.....sss.....', '..aaaaaaaaa..',
     '.aaaawwwaaaa.', 'saaaawwwaaaas', 'saaaawwwaaaas', '.aaaawwwaaaa.'],
    ['....hhhhh....', '...hhhhhhh...', '...hsssssh...', '...sKsssKs...', '...sssssss...', '....sMMMs....', '.....sss..ss.', '..aaaaaaaasss',
     '.aaaawwwaaas.', 'saaaawwwaaa..', 'saaaawwwaaa..', '.aaaawwwaaaa.']
  ];
  var OWNER_PAL = { h: '#d8d0c4', s: '#d8a880', k: '#2a1e14', K: '#2a1e14', m: '#7a4a3a', M: '#5a2a22', a: '#4a5a6a', w: '#e8e0d0' };
  var PREN = [
    ['...hhhh...', '..hhhhhh..', '..hsssshh.', '..sksksh..', '...ssss...', '..bbbbbb..', '.bbbbbbbb.', '.sbwwwwbs.', '..wwwwww..', '..wwwwww..', '..nn..nn..'],
    ['...hhhh...', '..hhhhhh..', '..hsssshh.', '..sksksh..', 's..ssss..s', '.sbbbbbbs.', '..bbbbbb..', '..bwwwwb..', '..wwwwww..', '..wwwwww..', '..nn..nn..']
  ];
  var PREN_PAL = { h: '#2a1e14', s: '#d8a880', k: '#2a1e14', b: '#5a6a7a', w: '#3a4a6a', n: '#2a2420' };
  var WEIGHT_ICON = ['..kkk..', '..k.k..', '.kwwwk.', 'kwwwwwk', 'kwwwwwk', 'kkkkkkk'];
  var WEIGHT_PAL = { k: '#2a1e14', w: '#b8964e' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, qs, running, songT, beatN, schedBar, readyT, endT, nBars;
  var score, perfects, goods, misses, stumbles, correct, lives, combo, maxCombo, over, won, outroT, prevBest, milestone;
  var stopT, stopQ, nodT, beatPulse, tagFlash, pickSide, pickT, demoTaps, demoPress;

  function rint(n) { return Math.floor(game.random(0, n)) % n; }
  function rr(a, b) { return game.random(a, b); }

  // 1問ぶんの二袋。phase 0=同じ中身で大小 / 1=中身違い(大きさは目安になる) / 2=見た目と重さが逆
  function makePair(phase) {
    var A, B, tries = 0;
    do {
      tries++;
      if (phase === 0) {
        var ty = rint(GOODS.length), s1 = rr(0.75, 0.95), s2 = rr(1.1, 1.3);
        A = { g: ty, s: s1 }; B = { g: ty, s: s2 };
      } else if (phase === 1) {
        var g1 = rint(3), g2 = 3 + rint(3);
        A = { g: g1, s: rr(0.8, 1.0) }; B = { g: g2, s: rr(0.9, 1.2) };
      } else {
        A = { g: rint(2), s: rr(1.15, 1.3) }; B = { g: 4 + rint(2), s: rr(0.75, 0.88) };
      }
      A.w = GOODS[A.g].d * A.s * A.s; B.w = GOODS[B.g].d * B.s * B.s;
    } while (Math.max(A.w, B.w) / Math.min(A.w, B.w) < 1.5 && tries < 20);
    var heavyIsB = B.w > A.w;
    var flip = rint(2) === 1;
    var bags = flip ? [B, A] : [A, B];
    return { bags: bags, ans: (heavyIsB !== flip) ? 1 : 0 };
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    qs = [];
    var lands = demoMode ? DEMO_LANDS : LANDS;
    for (var i = 0; i < lands.length; i++) {
      var pr;
      if (demoMode) {
        if (i === 0) pr = { bags: [{ g: 3, s: 0.8 }, { g: 3, s: 1.25 }], ans: 1 };
        else if (i === 1) pr = { bags: [{ g: 5, s: 1.05 }, { g: 1, s: 0.95 }], ans: 0 };
        else pr = { bags: [{ g: 0, s: 1.28 }, { g: 4, s: 0.8 }], ans: 1 };
        for (var b = 0; b < 2; b++) pr.bags[b].w = GOODS[pr.bags[b].g].d * pr.bags[b].s * pr.bags[b].s;
      } else {
        pr = makePair(i < 3 ? 0 : i < 6 ? 1 : 2);
      }
      var wmax = Math.max(pr.bags[0].w, pr.bags[1].w);
      for (var k = 0; k < 2; k++) pr.bags[k].ext = 50 + 160 * (pr.bags[k].w / wmax);
      qs.push({ land: lands[i] * SPB, t: (lands[i] + 0.5) * SPB, start: (lands[i] - 1) * SPB, bags: pr.bags, ans: pr.ans, res: 0, outT: 0, cued: false, pick: -1 });
    }
    nBars = demoMode ? 3 : BARS;
    endT = nBars * BAR;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8;
    score = 0; perfects = 0; goods = 0; misses = 0; stumbles = 0; correct = 0; lives = LIVES; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    stopT = 0; stopQ = null; nodT = 0; beatPulse = 0; tagFlash = [0, 0]; pickSide = 0; pickT = 0;
    demoTaps = [];
    if (demoMode) {
      demoTaps.push({ t: qs[0].t, side: qs[0].ans, done: false });
      demoTaps.push({ t: qs[1].t, side: qs[1].ans, done: false });
      demoTaps.push({ t: qs[2].t, side: 1 - qs[2].ans, done: false });   // 3問目は大きい方につられて外す
    }
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏: 小節ごとに、袋が掛かる裏へ食い込むベースを組み立てて鳴らす ----
  var MEL = [
    [['A4', 1], ['C5', 0.5], ['D5', 0.5], ['E5', 1], ['D5', 1]],
    [['C5', 0.5], ['A4', 0.5], ['G4', 1], ['A4', 1.5], ['R', 0.5]],
    [['E5', 1], ['G5', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 1]],
    [['D5', 0.5], ['E5', 0.5], ['C5', 1], ['A4', 2]]
  ];
  function playBar(b) {
    if (demoMode || over || b >= nBars) return;
    var lands = [];
    for (var i = 0; i < qs.length; i++) {
      var lb = qs[i].land / SPB - b * 4;
      if (lb >= 0 && lb < 4) lands.push(lb);
    }
    var bass = [], pos = 0;
    while (pos < 3.99) {
      var isLand = false;
      for (var k = 0; k < lands.length; k++) if (Math.abs(lands[k] - pos) < 0.01) isLand = true;
      if (isLand) { bass.push(['E3', 0.5]); pos += 0.5; }
      else if (Math.abs(pos - Math.round(pos)) < 0.01) {
        var nextLand = false;
        for (var m = 0; m < lands.length; m++) if (Math.abs(lands[m] - (pos + 0.5)) < 0.01) nextLand = true;
        bass.push([pos === 0 ? 'A2' : 'E2', 0.5]); pos += 0.5;
        if (nextLand) continue;
        bass.push(['R', 0.5]); pos += 0.5;
      } else { bass.push(['R', 0.5]); pos += 0.5; }
    }
    game.audio.melody(MEL[b % 4], { tempo: BPM, wave: 'triangle', volume: 0.06, bass: bass, bassWave: 'square', bassVolume: 0.07 });
    game.audio.melody([['G6', 0.06], ['R', 0.94], ['D6', 0.06], ['R', 0.94], ['D6', 0.06], ['R', 0.94], ['D6', 0.06], ['R', 0.94]], { tempo: BPM, wave: 'square', volume: 0.02 });
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(n) { beatPulse = 1; nodT = 0.18; }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < nBars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB < endT) { beatN++; onBeat(beatN); }
    if (over) return;
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i];
      if (!q.cued && songT >= q.start) {
        q.cued = true;
        sfx(700, 0.35, { wave: 'triangle', volume: 0.03, slide: -400 });   // 袋が滑ってくる予告
      }
      if (q.res === 0 && songT > q.t + GOOD) missQ(q, 'late');
      if (q.res !== 0 && q.outT > 0 && !(stopT > 0 && stopQ === q)) q.outT = Math.max(0, q.outT - dt);
    }
  }

  function activeQ() {
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i];
      if (q.res === 0 && songT >= q.start) return q;
    }
    return null;
  }

  // ---- 答える(プレイヤーとゴーストが同じ関数を使う) ----
  function choose(side) {
    if (!running || over) return 'none';
    tagFlash[side] = 0.15; pickSide = side; pickT = 0.25;
    var q = activeQ();
    if (q) {
      var d = songT - q.t;
      if (Math.abs(d) <= GOOD) {
        q.pick = side;
        if (side === q.ans) { hitQ(q, Math.abs(d) <= PERF); return 'ok'; }
        missQ(q, 'wrong');
        return 'miss';
      }
      if (d < -GOOD && d >= -EARLY) { q.pick = side; missQ(q, 'early'); return 'miss'; }
      stumbles++; combo = 0;
      if (!demoMode) game.feedback.bad(side ? W * 0.75 : W * 0.25, TAG_Y - 220, { text: 'MISS', shake: 3, volume: 0.35 });
      return 'stumble';
    }
    sfx(side ? 392 : 440, 0.05, { wave: 'triangle', volume: 0.05 });
    return 'free';
  }

  function hitQ(q, perfect) {
    q.res = perfect ? 1 : 2; q.outT = 0.35;
    correct++; combo++;
    if (combo > maxCombo) maxCombo = combo;
    var gain = (perfect ? 100 : 60) + 15 * Math.min(8, combo - 1);
    score += gain;
    if (perfect) perfects++; else goods++;
    var x = SX[q.ans], y = hookY(q.bags[q.ans]) + 120;
    sfx(perfect ? 880 : 660, 0.1, { wave: 'triangle', volume: 0.08 });
    if (!demoMode) {
      game.feedback.good(x, y - 200, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.gold : C.good, volume: 0.3 });
      game.fx.popup('+' + gain, x, y - 300, { color: C.cream, size: 46 });
      if (!milestone && correct >= 5) {
        milestone = true;
        game.audio.play('se_milestone', 0.5);
        game.fx.popup('NICE', W / 2, Math.round(H * 0.3), { color: C.gold, size: 100 });
      }
    } else {
      game.fx.burst(x, y, { color: C.gold, count: 6, speed: 200 });
    }
  }

  function missQ(q, kind) {
    q.res = 3; q.outT = 0.35;
    misses++; lives--; combo = 0;
    stopT = HIT_STOP; stopQ = q;
    sfx(kind === 'late' ? 120 : 150, 0.22, { wave: 'square', volume: 0.07, slide: -60 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + lives * 100;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(140, 940), game.random(600, 1300), { color: i % 2 ? C.gold : C.cream, count: 14, speed: 320 });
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
        var x = SX[stopQ.ans], y = hookY(stopQ.bags[stopQ.ans]) + 100;
        if (!demoMode) game.feedback.bad(x, y - 160, { text: 'MISS', shake: 10 });
        else game.fx.shake(6, 0.15);
        if (!demoMode && lives <= 0) finish(false);
      }
    }
    if (tagFlash[0] > 0) tagFlash[0] -= dt;
    if (tagFlash[1] > 0) tagFlash[1] -= dt;
    if (pickT > 0) pickT -= dt;
    if (nodT > 0) nodT -= dt;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (!demoMode && !over && running && songT >= endT && stopT <= 0) finish(lives > 0);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(lives > 0);
  }

  // 掛かった後のばねの伸び(着地で少し行き過ぎて戻る)
  function stretch(q, bag) {
    var k = (songT - q.land) / 0.16;
    if (k < 0) return 18;
    if (k >= 1) return bag.ext;
    return bag.ext * (1 + Math.sin(k * Math.PI) * 0.18 * (1 - k)) * Math.min(1, k * 2.2) + 18 * (1 - Math.min(1, k * 2.2));
  }
  function hookY(bag) { return HOOK0 + (bag.ext || 0); }

  // ---- 描画ヘルパー ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function bloom(x, y, r, col) {
    for (var i = 3; i >= 1; i--) game.draw.circle(x, y, r * (1 + i * 0.6), col, 0.07 * (4 - i));
    game.draw.circle(x, y, r, col, 0.9);
  }
  function ring(x, y, r, col, w) {
    var px = x + r, py = y;
    for (var i = 1; i <= 18; i++) {
      var a = (i / 18) * Math.PI * 2, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      game.draw.line(px, py, nx, ny, col, w);
      px = nx; py = ny;
    }
  }

  function drawShop() {
    game.draw.gradient(230, H, [[0, C.dark], [0.45, C.wall], [0.7, '#3a2c1e'], [1, '#1e160e']]);
    // 一点透視: 奥の壁と左右の棚(縦ストリップで奥ほど狭く)
    var vx = W / 2, vy = Math.round(H * 0.33);
    game.draw.rect(vx - 230, vy - 140, 460, 300, '#3e3022');
    for (var sh = 0; sh < 4; sh++) game.draw.rect(vx - 230, vy - 120 + sh * 72, 460, 8, C.shelfL);
    for (var j = 0; j < 12; j++) game.draw.rect(vx - 210 + j * 36, vy - 108 + (j % 4) * 72, 24, 50, j % 3 ? '#6a5640' : '#7a6a50');
    for (var side = 0; side < 2; side++) {
      for (var s = 0; s < 10; s++) {
        var x0 = side ? vx + 230 + s * 30 : vx - 260 - s * 30;
        var top = vy - 140 - s * 34, bot = vy + 160 + s * 50;
        game.draw.rect(x0, top, 30, bot - top, s % 2 ? C.shelf : '#54422f');
        for (var b = 0; b < 4; b++) {
          var by = top + (bot - top) * (0.15 + b * 0.22);
          game.draw.rect(x0, by, 30, 6 + s * 0.6, C.shelfL);
          game.draw.rect(x0 + 4, by - 26 - s * 2, 22, 24 + s * 2, ['#8a6a48', '#6e7a5a', '#9a7a5a', '#7a5a42'][(s + b) % 4]);
        }
      }
    }
    // 床(奥へ収束する板目)
    var fy = Math.round(H * 0.72);
    for (var f = -6; f <= 6; f++) game.draw.line(vx + f * 40, vy + 160, vx + f * 260, H, '#2a2016', 3);
    // 天井の灯り(ブルーム)と吊り灯りの拍ランプ
    bloom(vx, 250, 40, '#ffe0a0');
    drawLamps();
  }

  // 帳場の台(店主の前)
  function drawCounter() {
    var fy = Math.round(H * 0.72);
    game.draw.rect(60, fy - 40, W - 120, 30, '#8a6a46');
    game.draw.rect(60, fy - 40, W - 120, 6, '#b08a5e');
    game.draw.rect(60, fy - 10, W - 120, 150, '#5a4230');
    for (var g = 0; g < 8; g++) game.draw.rect(80 + g * 120, fy + 10, 6, 110, '#4a3424');
  }

  // 8つの吊り灯り = 今の小節の8分。袋の掛かる裏に袋の印、答える拍に輪
  function drawLamps() {
    var b = running ? Math.max(0, Math.min(nBars - 1, Math.floor(songT / BAR))) : 0;
    var inBar = running ? (songT - b * BAR) / SPB : -1;
    for (var k = 0; k < 8; k++) {
      var x = 150 + k * 112, y = LAMP_Y + (k % 2 ? 26 : 0);
      var pos = k / 2;
      var land = false, ans = false;
      for (var i = 0; i < qs.length; i++) {
        var lb = qs[i].land / SPB - b * 4, ab = qs[i].t / SPB - b * 4;
        if (Math.abs(lb - pos) < 0.01) land = true;
        if (Math.abs(ab - pos) < 0.01) ans = true;
      }
      game.draw.line(x, 230, x, y - 30, '#3a2c1e', 3);
      var on = inBar >= pos && inBar < pos + 0.5;
      var col = land ? '#e89a50' : (k % 2 ? '#7a6a52' : '#a89270');
      if (on) bloom(x, y, k % 2 ? 22 : 30, '#fff0c0');
      else game.draw.circle(x, y, k % 2 ? 22 : 30, col);
      if (land) game.draw.rect(x - 10, y - 8, 20, 22, C.paper);
      if (ans) ring(x, y, 40, C.gold, 5);
    }
  }

  function drawOwner() {
    var x = W / 2, y = Math.round(H * 0.665);
    var fr = 0;
    for (var i = 0; i < qs.length; i++) if ((qs[i].res === 1 || qs[i].res === 2) && qs[i].outT > 0) fr = 1;
    var nod = nodT > 0 ? 6 : 0;
    game.draw.sprite(OWNER[fr], OWNER_PAL, x, y + nod, 12, { anchor: 'center' });
  }

  function drawBeam() {
    game.draw.rect(160, BEAM_Y - 18, W - 320, 26, '#6a5236');
    game.draw.rect(160, BEAM_Y - 18, W - 320, 6, '#8a6e4c');
    for (var p = 0; p < 2; p++) game.draw.rect(160 + p * (W - 340), 230, 20, BEAM_Y - 220, '#4a3826');
  }

  // ばね秤 + 袋
  function drawScale(side, q) {
    var x = SX[side];
    var bag = q ? q.bags[side] : null;
    var landed = q && songT >= q.land;
    var ext = landed ? stretch(q, bag) : 18;
    // 秤の目盛り盤
    var dy = BEAM_Y + 52;
    game.draw.rect(x - 4, BEAM_Y + 8, 8, 20, C.steel);
    bloom(x - 16, dy - 16, 6, '#fff4d0');
    game.draw.circle(x, dy, 44, C.brassD);
    game.draw.circle(x, dy, 38, C.cream);
    for (var tk = 0; tk < 7; tk++) {
      var a = Math.PI * (0.75 + tk * 0.25);
      game.draw.line(x + Math.cos(a) * 28, dy + Math.sin(a) * 28, x + Math.cos(a) * 36, dy + Math.sin(a) * 36, '#5a4a30', 3);
    }
    var na = Math.PI * 0.75 + Math.min(1.5, (ext - 18) / 160 * 1.5) * Math.PI;
    game.draw.line(x, dy, x + Math.cos(na) * 32, dy + Math.sin(na) * 32, '#a03020', 5);
    // ばね(伸びに合わせて巻きが開く)
    var top = dy + 44, hy = HOOK0 + ext - 18 + 40;
    var coils = 9, step = (hy - top) / coils;
    for (var c = 0; c < coils; c++) {
      game.draw.line(x - 22, top + c * step, x + 22, top + (c + 0.5) * step, C.steel, 5);
      game.draw.line(x + 22, top + (c + 0.5) * step, x - 22, top + (c + 1) * step, '#b0b0a8', 5);
    }
    game.draw.line(x, hy, x, hy + 16, C.steel, 6);
    game.draw.circle(x, hy + 22, 10, C.steel);
    if (!bag) return;
    // 袋: 掛かる前は横から滑ってくる
    var slideK = Math.min(1, Math.max(0, (songT - q.start) / (q.land - q.start)));
    var ease = 1 - (1 - slideK) * (1 - slideK);
    var bx = landed ? x : (side ? W + 160 : -160) + (x - (side ? W + 160 : -160)) * ease;
    var by = landed ? hy + 30 : HOOK0 + 70;
    var out = q.res !== 0 && q.outT <= 0 && !(stopT > 0 && stopQ === q);
    if (out) return;
    if (q.res === 1 || q.res === 2) {
      // 正解: 重い袋は店主の方へ持ち上がる
      if (side === q.ans) by -= (0.35 - q.outT) * 400;
    }
    var white = stopT > 0 && stopQ === q && side === q.ans;
    drawBag(bx, by, bag, white);
  }

  function drawBag(x, y, bag, white) {
    var g = GOODS[bag.g], s = bag.s * (white ? 1.2 : 1);
    var bw = 150 * s, bh = 185 * s;
    var heavy = bag.ext / 210;   // 0.3〜1: 重いほど底が張る
    var col = white ? '#ffffff' : C.paper, colD = white ? '#ffffff' : '#a89070';
    if (white) game.draw.circle(x, y + bh * 0.55, bw * 0.95, '#ffffff', 0.45);
    // 口ひも
    game.draw.line(x, y - 22, x, y + 4, '#6a5a40', 5);
    // 首(しぼり)と胴、底のふくらみ
    game.draw.rect(x - bw * 0.22, y, bw * 0.44, bh * 0.16, colD);
    game.draw.rect(x - bw / 2, y + bh * 0.14, bw, bh * 0.62, col);
    game.draw.circle(x, y + bh * 0.76, bw * (0.42 + heavy * 0.16), col);
    game.draw.rect(x - bw / 2, y + bh * 0.14, bw * 0.12, bh * 0.6, colD);
    if (heavy > 0.8 && !white) game.draw.rect(x - bw * 0.3, y + bh * 0.9 + heavy * 6, bw * 0.6, 4, '#7a6040');
    if (white) return;
    // 中身の見本窓: 詰まり具合(粒の数)で密度が見える
    var wx = x - bw * 0.3, wy = y + bh * 0.3, ww = bw * 0.6, wh = bh * 0.38;
    game.draw.rect(wx, wy, ww, wh, '#2a2016');
    var dots = Math.round(4 + g.d * 14);
    for (var i = 0; i < dots; i++) {
      var px = wx + 6 + ((i * 37) % 100) / 100 * (ww - 18);
      var py = wy + 6 + ((i * 53) % 100) / 100 * (wh - 18);
      var sz = g.d < 0.5 ? 12 * s : g.d < 1 ? 9 * s : 6 * s;
      if (g.name === 'kelp') game.draw.rect(px - 2, py - 6, 6, sz + 8, i % 2 ? g.a : g.b);
      else if (g.name === 'flake') game.draw.rect(px, py, sz, sz * 0.4, i % 2 ? g.a : g.b);
      else game.draw.circle(px + sz / 2, py + sz / 2, sz / 2, i % 2 ? g.a : g.b);
    }
    // 光の当たる縁(上の灯りから)
    game.draw.rect(x - bw / 2, y + bh * 0.14, bw, 5, '#fff4dc', 0.5);
  }

  function drawTags() {
    var q = activeQ();
    for (var sd = 0; sd < 2; sd++) {
      var x0 = sd ? W / 2 + 16 : 50, w = W / 2 - 66, cx = x0 + w / 2;
      var lift = pickT > 0 && pickSide === sd ? 30 : 0;
      var hot = tagFlash[sd] > 0;
      game.draw.line(cx - 120, TAG_Y - 180 - lift, cx - 60, TAG_Y - 130 - lift, '#6a5a40', 4);
      game.draw.line(cx + 120, TAG_Y - 180 - lift, cx + 60, TAG_Y - 130 - lift, '#6a5a40', 4);
      game.draw.rect(x0 - 6, TAG_Y - 136 - lift, w + 12, 292, C.ink);
      game.draw.rect(x0, TAG_Y - 130 - lift, w, 280, hot ? '#f4e6c8' : '#9a7a54');
      game.draw.rect(x0, TAG_Y - 130 - lift, w, 10, '#c4a478');
      game.draw.sprite(WEIGHT_ICON, WEIGHT_PAL, cx, TAG_Y - 10 - lift, 18, { anchor: 'center' });
      if (q && Math.abs(songT - q.t) < 0.7) {
        var k = Math.max(0, (q.t - songT) / 0.7);
        ring(cx, TAG_Y - 10, 110 + k * 120, C.gold, 6);
      }
    }
  }

  function drawPrentice() {
    var t = game.time.elapsed;
    var fr = pickT > 0 ? 1 : 0;
    game.draw.sprite(PREN[fr], PREN_PAL, W / 2, H - 62 + Math.sin(t * 2) * 3, 8, { anchor: 'center', flipX: pickSide === 0 && pickT > 0 });
  }

  function drawVignette() {
    for (var i = 0; i < 4; i++) {
      var d = 30 + i * 30;
      game.draw.rect(0, 230, d, H - 230, '#000000', 0.1);
      game.draw.rect(W - d, 230, d, H - 230, '#000000', 0.1);
      game.draw.rect(0, H - d, W, d, '#000000', 0.1);
    }
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#120c08'], [1, '#2a2018']]);
    game.draw.rect(0, 222, W, 8, C.brass);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, Math.round(H * 0.036), 50, C.cream, 'left');
    txt('BEST ' + prevBest, 40, 140, 32, C.gold, 'left');
    var done = 0;
    for (var i = 0; i < qs.length; i++) if (qs[i].res !== 0) done++;
    txt(done + ' / ' + qs.length, W - 50, 70, 54, C.cream, 'right');
    for (var l = 0; l < LIVES; l++) game.draw.sprite(WEIGHT_ICON, l < lives ? WEIGHT_PAL : { k: '#3a3028', w: '#4a4038' }, W - 300 + l * 90, 160, 8, { anchor: 'center' });
  }

  function currentQ() {
    var q = null;
    for (var i = 0; i < qs.length; i++) {
      var qi = qs[i];
      if (songT < qi.start) continue;
      if (qi.res !== 0 && qi.outT <= 0 && !(stopT > 0 && stopQ === qi)) continue;
      q = qi;
    }
    return q;
  }

  function drawScene() {
    drawShop();
    drawOwner();
    drawCounter();
    drawBeam();
    var q = running ? currentQ() : null;
    // 前の問いの袋が消える前に次が滑ってきたら両方描く
    var prev = null;
    if (running) {
      for (var i = 0; i < qs.length; i++) {
        var qi = qs[i];
        if (qi !== q && qi.res !== 0 && (qi.outT > 0 || (stopT > 0 && stopQ === qi))) prev = qi;
      }
    }
    for (var sd = 0; sd < 2; sd++) {
      if (prev) drawScale(sd, prev);
      else drawScale(sd, q);
      if (prev && q && q !== prev) {
        var x = SX[sd];
        var slideK = Math.min(1, Math.max(0, (songT - q.start) / (q.land - q.start)));
        var e = 1 - (1 - slideK) * (1 - slideK);
        if (songT < q.land) drawBag((sd ? W + 160 : -160) + (x - (sd ? W + 160 : -160)) * e, HOOK0 + 70, q.bags[sd], false);
      }
    }
    drawTags();
    drawPrentice();
    drawVignette();
  }

  // ---- ATTRACT: 2問は重い方を選び、3問目は大きい削り節につられてMISS ----
  var demo = { t: 0, press: 0, hx: W / 2, hy: TAG_Y };
  var DEMO_LEN = 3 * BAR + 0.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < demoTaps.length; i++) {
      var tp = demoTaps[i];
      if (!tp.done && songT >= tp.t) { tp.done = true; choose(tp.side); demo.press = 0.14; }
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    var tx = W / 2, ty = TAG_Y + 60;
    for (var n = 0; n < demoTaps.length; n++) {
      if (demoTaps[n].done) continue;
      if (demoTaps[n].t - songT < 0.45) { tx = demoTaps[n].side ? W * 0.75 : W * 0.25; ty = TAG_Y; }
      break;
    }
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 14);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 14);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var side = x < W / 2 ? 0 : 1;
    var r = choose(side);
    if (r === 'free') game.fx.burst(x, y, { color: C.paper, count: 4, speed: 110 });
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
      txt(TITLE, W / 2, 86 + Math.sin(t * 3) * 4, 96, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.cream);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, Math.round(H * 0.25), 52, C.gold);
      else txt('TAP TO START', W / 2, Math.round(H * 0.25), 48, C.cream);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 860, C.ink, 0.9);
      game.draw.rect(86, 316, W - 172, 828, '#3a2c1e', 0.95);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 104, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 530, 66, C.cream);
      txt(correct + ' / ' + qs.length, W / 2, 630, 64, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, C.cream);
      txt('x' + maxCombo, W / 2, 810, 52, C.gold);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 905, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 905, 46, C.gold);
      if (!won && qs.length - correct - misses > 0) txt('あと' + (qs.length - correct - misses) + '問', W / 2, 1000, 58, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1090, 42, C.cream);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, correct: correct, total: qs.length, perfect: perfects, good: goods, miss: misses, stumble: stumbles, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.25), 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.25), 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
