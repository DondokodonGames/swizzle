// K-X-0002v3-woodcutter-stump-relay.js
// 木こり小屋の切り株便り — 森の仲間から一定の速さで飛んでくる「まる鳥」と「葉の輪」を見分け、裏拍で切り株の真ん中か縁を叩いて合図を返す
// 操作: 下の画面の切り株(上から見た図)を直接押す。真ん中の明るい円=中央、外側の苔の輪=縁。上の画面の森の仲間が、丸い小鳥(中央の合図)か葉の輪(縁の合図)を放ち、2拍かけて切り株へ飛んでくる。小鳥は真ん中、葉の輪は縁の上端に降りる。降りるのは必ず拍の裏(8分の裏)で、その瞬間に同じ面を叩くとPERFECT/GOOD(拍の裏からのずれで判定)。面違い・遅れ・見送り、合図の無い時(拍の頭など)に叩くのはMISS。降りる0.6秒前から降りる所に影が濃くなる。仲間の手元に次の合図が先に見え、画面の継ぎ目の点列にもその小節の裏拍の合図が並ぶ
// 終わり: 112BPM・前奏1小節+6小節(約15秒、合図18回)をMISS4回以内で終えればCLEAR(判定点+連続)。MISS5回でGAME OVER
// @mechanic: judge
// @theme: woodcutter_stump_relay
// 世界観: 森の奥の木こり小屋の前で、木こりが森の仲間から飛んでくる小鳥と葉の輪を見分け、裏拍ごとに切り株の中央か縁を木槌で叩き分けて合図を返す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・返せた合図の数(中央/縁)・PERFECT/GOOD/MISS数・最大連続
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: foliage
var STYLE = { bg: ['#fdf3e7', '#e3f1ec'], main: ['#9cd5b4', '#f7c3a1', '#c8b5e6'], accent: ['#8a6450', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: 白縁の丸い形・パステル。上の画面=森と情報、下の画面=切り株(2画面の名残)
  var CREAM = STYLE.bg[0], PALE = STYLE.bg[1], MINT = STYLE.main[0], PEACH = STYLE.main[1], LAV = STYLE.main[2];
  var BARK = STYLE.accent[0], WHITE = STYLE.accent[1];
  var INK = '#5a4038', CORAL = '#ee8a86', MOSS = '#7fbf9a', HEART = '#fbe0c4';

  var TITLE = 'STUMP RELAY';
  var BPM = 112;
  var SPB = 60 / BPM;              // 1拍 約0.536秒
  var E8 = SPB / 2;
  var BAR = 4 * SPB;
  var BARS = 7;                    // 前奏1小節+6小節
  var TRAVEL = 2 * SPB;            // 合図は2拍かけて飛んでくる(一定の速さ)
  // 合図: [小節, 拍(0〜3), 種類] — 降りるのは その拍の裏(拍+0.5)
  var SPEC = [
    [1, 1, 'c'], [1, 3, 'c'],
    [2, 1, 'r'], [2, 3, 'c'],
    [3, 0, 'c'], [3, 1, 'r'], [3, 3, 'r'],
    [4, 0, 'r'], [4, 2, 'c'], [4, 3, 'r'],
    [5, 0, 'c'], [5, 1, 'c'], [5, 2, 'r'], [5, 3, 'c'],
    [6, 0, 'r'], [6, 1, 'c'], [6, 2, 'r'], [6, 3, 'r']
  ];
  var DEMO_SPEC = [[0, 1, 'c'], [0, 3, 'r'], [1, 1, 'r'], [1, 2, 'c'], [1, 3, 'c']];
  var DEMO_TRAP = 3;               // デモはこの合図の前に拍の頭で叩いてしまう(MISS)→裏で叩き直す
  var PERFECT_W = 0.055, GOOD_W = 0.12, NEAR_W = 0.2;
  var MAX_MISS = 5, HIT_STOP = 0.34, LEAD = 0.06;
  var TIME_LIMIT = 15.6;           // 7小節 = 15.0秒。放置でも READY 0.8 + 15.6 + 余韻 1.6 = 18秒で終わる
  var TOP_END = Math.round(H * 0.484), BOT_START = Math.round(H * 0.516);   // 930 / 990
  var CX = 540, CY = Math.round(H * 0.79), R_IN = 150, R_OUT = 320;          // 切り株
  var RIM_LY = CY - (R_IN + R_OUT) / 2;
  var FRIEND_X = [200, 540, 880], FRIEND_Y = 820;

  // 伴奏(オリジナル): 拍の頭にだけ音を置き、裏は木槌のために空けておく
  var MEL = [
    ['F4', 'A4', 'C5', 'A4'], ['D5', 'C5', 'A4', 'C5'], ['F5', 'E5', 'D5', 'C5'], ['A4', 'C5', 'D5', 'F5'],
    ['G5', 'F5', 'D5', 'C5'], ['D5', 'F5', 'G5', 'A5'], ['C6', 'A5', 'G5', 'F5']
  ];
  var BASS = ['F2', 'D2', 'A#2', 'C3', 'F2', 'A#2', 'C3'];

  // ---- スプライト ----
  var PAL = { P: PEACH, W: WHITE, K: INK, O: '#f2a65a', L: LAV, B: BARK, S: '#f9d7bd', M: MINT, G: MOSS };
  var BIRD_A = ['...PPPP...', '.PPPPPPPP.', 'PPPKPPKPPP', 'PPPPOOPPPP', 'PPWWWWWWPP', 'LPWWWWWWPL', 'PPWWWWWWPP', '.PPPPPPPP.', '...O..O...'];
  var BIRD_B = ['...PPPP...', 'LPPPPPPPPL', 'PPPKPPKPPP', 'PPPPOOPPPP', 'PPWWWWWWPP', 'PPWWWWWWPP', 'PPWWWWWWPP', '.PPPPPPPP.', '...O..O...'];
  var CUTTER = [
    '...LLLLLL...', '..LLLLLLLL..', '..SSSSSSSS..', '..SKSSSSKS..', '..SSSSSSSS..', '..BSSBBSSB..', '...BBBBBB...',
    '.PPPPPPPPPP.', 'PPPMPPPPMPPP', 'PPPPPPPPPPPP', 'SS.PPPPPP.SS', '...BBBBBB...', '...BB..BB...', '..KKK..KKK..'
  ];
  var CUTTER_HIT = CUTTER.slice(0, 7).concat(['SPPPPPPPPPPS', 'SPPMPPPPMPPS', '.PPPPPPPPPP.', '..PPPPPPPP..']).concat(CUTTER.slice(11));
  var CUTTER_OOPS = CUTTER.slice(0, 3).concat(['..KKSSSSKK..', '..SSSSSSSS..', '..BSKKKSSB..']).concat(CUTTER.slice(6));
  var FRIEND = ['.LLLL.', 'LLLLLL', '.SKKS.', '.SSSS.', 'PPPPPP', 'PPPPPP', '.B..B.'];
  var FRIEND_UP = ['SLLLL.', 'SLLLLL', 'PSKKS.', 'PSSSS.', 'PPPPPP', '.PPPPP', '.B..B.'];
  var MALLET = ['.BBBBBB.', 'BBBBBBBB', '.BBBBBB.', '...SS...', '...SS...', '...SS...'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, sigs, firstT, lastT, running, songT, halfN, schedBar, readyT, beatPulse, headIdx;
  var mallet, stopT, stopSig, stopX, stopY, oopsT, judgeW, judgeT, judgeX, judgeY, waves, waveFriend;
  var score, perfects, goods, misses, centerOk, rimOk, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    bars = demoMode ? 2 : BARS;
    var spec = demoMode ? DEMO_SPEC : SPEC;
    sigs = [];
    for (var i = 0; i < spec.length; i++) {
      sigs.push({ t: spec[i][0] * BAR + (spec[i][1] + 0.5) * SPB, kind: spec[i][2], bar: spec[i][0], pos: spec[i][1], src: (i * 2 + spec[i][0]) % 3, res: '', idx: i });
    }
    firstT = sigs[0].t; lastT = sigs[sigs.length - 1].t;
    running = false; songT = 0; halfN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; headIdx = -1;
    mallet = null; stopT = 0; stopSig = null; stopX = CX; stopY = CY; oopsT = 0;
    judgeW = ''; judgeT = 0; judgeX = CX; judgeY = 1100; waves = []; waveFriend = [0, 0, 0];
    score = 0; perfects = 0; goods = 0; misses = 0; centerOk = 0; rimOk = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var m = MEL[b % MEL.length], mel = [], bass = [];
    for (var i = 0; i < 4; i++) { mel.push([m[i], 0.5]); mel.push(['R', 0.5]); bass.push([BASS[b % BASS.length], 0.5]); bass.push(['R', 0.5]); }
    game.audio.melody(mel, { tempo: BPM, wave: 'triangle', volume: 0.08, bass: bass, bassWave: 'square', bassVolume: 0.05 });
  }

  // ---- 拍クロック(1本だけ。8分で数える: 偶数=拍の頭、奇数=拍の裏)。ヒットストップ中も止めない ----
  function onHalf(h) {
    if (h % 2 === 0) { beatPulse = 1; headIdx = (h / 2) % 4; }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (halfN + 1) * E8) { halfN++; onHalf(halfN); }
  }

  function landPoint(s) { return s.kind === 'c' ? { x: CX, y: CY } : { x: CX, y: RIM_LY }; }
  function sigPos(s) {
    var p = 1 - (s.t - songT) / TRAVEL;
    var sx = FRIEND_X[s.src], sy = FRIEND_Y - 90, lp = landPoint(s);
    if (p < 0) return { x: sx, y: sy + Math.sin(game.time.elapsed * 6 + s.idx) * 6, p: p };
    var q = Math.min(1, p);
    return { x: sx + (lp.x - sx) * q, y: sy + (lp.y - sy) * q - Math.sin(q * Math.PI) * 160, p: p };
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = x; judgeY = y; }

  function addHit(s, perfect) {
    s.res = 'ok';
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    if (s.kind === 'c') centerOk++; else rimOk++;
    score += perfect ? 100 + combo * 5 : 50 + combo * 3;
    var lp = landPoint(s);
    say(perfect ? 'PERFECT' : 'GOOD', CX, BOT_START + 70);
    waves.push({ x: lp.x, y: lp.y, r: 40, a: 1, col: s.kind === 'c' ? PEACH : MINT });
    waveFriend[s.src] = 0.5;
    if (!demoMode) game.feedback.good(lp.x, lp.y, { text: null, color: s.kind === 'c' ? PEACH : MINT, count: perfect ? 12 : 7, volume: 0.22 });
    else game.fx.burst(lp.x, lp.y, { color: s.kind === 'c' ? PEACH : MINT, count: 8, speed: 220 });
    var ok = centerOk + rimOk;
    if (!milestone && ok >= Math.ceil(sigs.length / 2)) {
      milestone = true;
      if (!demoMode) {
        game.audio.play('se_milestone', 0.4);
        game.fx.popup(ok + ' / ' + sigs.length, W / 2, 520, { color: INK, size: 70 });
      }
    }
    if (!demoMode && combo >= 10 && !comboMile) {
      comboMile = true;
      game.fx.popup(combo + ' COMBO', W / 2, 420, { color: LAV, size: 64 });
    }
  }
  function addMiss(s, x, y) {
    misses++; combo = 0;
    if (s) s.res = 'miss';
    stopT = HIT_STOP; stopSig = s; stopX = x; stopY = y; oopsT = 0.6;
    say('MISS', CX, BOT_START + 70);
    sfx(150, 0.18, { wave: 'sawtooth', volume: 0.07, slide: -60 });
  }

  // ---- 木槌で切り株を叩く ----
  function knock(face, x, y) {
    if (!running || over) return 'none';
    var mx = face === 'c' ? CX : x, my = face === 'c' ? CY : y;
    mallet = { x: mx, y: my, t: 0.16, face: face };
    if (face === 'c') { sfx(196, 0.09, { wave: 'triangle', volume: 0.16 }); sfx(98, 0.12, { wave: 'sine', volume: 0.12 }); }
    else { sfx(1046, 0.04, { wave: 'square', volume: 0.06 }); sfx(523, 0.05, { wave: 'triangle', volume: 0.07 }); }
    if (songT < firstT - SPB) return 'free';
    var n = null, bd = 99;
    for (var i = 0; i < sigs.length; i++) {
      if (sigs[i].res) continue;
      var d = Math.abs(songT - sigs[i].t);
      if (d < bd) { bd = d; n = sigs[i]; }
    }
    if (n && bd <= GOOD_W && n.kind === face) { addHit(n, bd <= PERFECT_W); return 'ok'; }
    if (n && bd <= NEAR_W) { var lp = landPoint(n); addMiss(n, lp.x, lp.y); return 'miss'; }
    addMiss(null, mx, my);
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 60;
      game.audio.play('se_success', 0.55);
      game.fx.flash(WHITE, 0.2);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 1700), { color: [PEACH, MINT, LAV][i % 3], count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (mallet) { mallet.t -= dt; if (mallet.t <= 0) mallet = null; }
    for (var f = 0; f < 3; f++) if (waveFriend[f] > 0) waveFriend[f] -= dt;
    for (var w = waves.length - 1; w >= 0; w--) {
      waves[w].r += dt * 600; waves[w].a -= dt * 2;
      if (waves[w].a <= 0) waves.splice(w, 1);
    }
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(stopX, stopY - 60, { text: null, shake: 9 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < sigs.length; i++) {
      var s = sigs[i];
      if (!s.res && songT > s.t + NEAR_W) { var lp = landPoint(s); addMiss(s, lp.x, lp.y); }
    }
    if (!demoMode && songT >= lastT + 0.4) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.07)), back = col === WHITE ? INK : WHITE;
    game.draw.text(str, x - o, y, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y - o, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function bubble(x, y, r, col) {
    game.draw.circle(x, y + 6, r + 8, INK, 0.12);
    game.draw.circle(x, y, r + 8, WHITE);
    game.draw.circle(x, y, r, col);
  }
  function leafRing(x, y, r, spin, col, white) {
    for (var k = 0; k < 8; k++) {
      var a = spin + k / 8 * Math.PI * 2;
      game.draw.circle(x + Math.cos(a) * r, y + Math.sin(a) * r, 19, WHITE);
    }
    for (var k2 = 0; k2 < 8; k2++) {
      var a2 = spin + k2 / 8 * Math.PI * 2;
      game.draw.circle(x + Math.cos(a2) * r, y + Math.sin(a2) * r, 13, white ? WHITE : col);
    }
  }
  function drawSignal(s, x, y, scale, white) {
    var sc = scale || 1;
    if (s.kind === 'c') {
      game.draw.circle(x, y, 50 * sc, WHITE);
      var fr = Math.floor(game.time.elapsed * 8 + s.idx) % 2 ? BIRD_A : BIRD_B;
      game.draw.sprite(fr, white ? { P: WHITE, W: WHITE, K: WHITE, O: WHITE, L: WHITE } : PAL, x, y, 8 * sc, { anchor: 'center' });
    } else {
      leafRing(x, y, 40 * sc, game.time.elapsed * 3 + s.idx, MOSS, white);
    }
  }

  function drawTopScreen() {
    var t = game.time.elapsed;
    game.draw.gradient(0, TOP_END, [[0, '#f6e9f4'], [0.5, CREAM], [1, PALE]]);
    // 遠くの山と森(白縁の丸い木が揺れる)
    for (var m = 0; m < 4; m++) bubble(140 + m * 270, 640, 170, m % 2 ? '#d7ecdf' : '#cde7d6');
    for (var tr = 0; tr < 7; tr++) {
      var tx = 80 + tr * 155, sw = Math.sin(t * 1.4 + tr) * 5;
      game.draw.rect(tx - 12, 700, 24, 120, BARK);
      bubble(tx + sw, 640 - (tr % 2) * 30, 70 + (tr % 3) * 10, tr % 2 ? MINT : MOSS);
    }
    game.draw.rect(0, 800, W, TOP_END - 800, '#bfe3c9');
    // 森の仲間(合図を放つ。返せた時は手を振る)
    for (var f = 0; f < 3; f++) {
      var fx = FRIEND_X[f], bob = Math.sin(t * 3 + f) * 4 + (headIdx >= 0 ? beatPulse * 5 : 0);
      game.draw.circle(fx, FRIEND_Y + 48, 50, INK, 0.12);
      game.draw.sprite(waveFriend[f] > 0 ? FRIEND_UP : FRIEND, PAL, fx, FRIEND_Y - bob, 14, { anchor: 'center' });
    }
    // 画面の枠
    game.draw.rect(0, 230, 16, TOP_END - 230, WHITE);
    game.draw.rect(W - 16, 230, 16, TOP_END - 230, WHITE);
  }

  function drawHinge() {
    game.draw.rect(0, TOP_END, W, BOT_START - TOP_END, '#e9dfd6');
    game.draw.rect(0, TOP_END, W, 6, WHITE);
    game.draw.rect(0, BOT_START - 6, W, 6, WHITE);
    // 拍の点列: 大きい点=拍の頭(順に灯る)、間の小さい点=拍の裏(この小節で降りる合図の形が並ぶ)
    var cb = running && songT >= 0 ? Math.floor(songT / BAR) : 0;
    for (var i = 0; i < 4; i++) {
      var hx = 250 + i * 170, hy = (TOP_END + BOT_START) / 2;
      var lit = running && headIdx === i && beatPulse > 0.05;
      game.draw.circle(hx, hy, lit ? 20 + beatPulse * 6 : 16, lit ? LAV : WHITE);
      var ax = hx + 85;
      var s = null;
      for (var k = 0; k < sigs.length; k++) if (sigs[k].bar === cb && sigs[k].pos === i) { s = sigs[k]; break; }
      if (s) {
        var c = s.res === 'ok' ? WHITE : (s.res === 'miss' ? CORAL : (s.kind === 'c' ? PEACH : MOSS));
        if (s.kind === 'c') { game.draw.circle(ax, hy, 15, INK, 0.2); game.draw.circle(ax, hy, 13, c); }
        else { game.draw.circle(ax, hy, 15, c); game.draw.circle(ax, hy, 7, '#e9dfd6'); }
      } else game.draw.circle(ax, hy, 5, WHITE);
    }
  }

  function drawBottomScreen() {
    var t = game.time.elapsed;
    game.draw.gradient(BOT_START, H, [[0, '#d9efe0'], [1, '#c3e4cf']]);
    for (var g = 0; g < 14; g++) {
      var gx = (g * 83 + 30) % W, gy = BOT_START + 60 + (g * 137) % 820;
      game.draw.rect(gx, gy + Math.sin(t * 2 + g) * 3, 8, 22, MOSS);
      game.draw.rect(gx + 12, gy + 6 + Math.sin(t * 2 + g) * 3, 8, 16, MOSS);
    }
    // 小屋の軒先(左上)
    game.draw.rect(16, BOT_START + 6, 260, 30, BARK);
    game.draw.rect(36, BOT_START + 36, 220, 60, '#c79b7c');
    for (var log = 0; log < 5; log++) {
      var lx = W - 75 - (log % 3) * 54;
      var ly = BOT_START + 104 - Math.floor(log / 3) * 36;
      game.draw.circle(lx, ly, 31, BARK);
      game.draw.circle(lx, ly, 25, '#e7c3a3');
      game.draw.circle(lx, ly, 12, PEACH);
    }
    // 切り株(上から)
    var flashC = mallet && mallet.face === 'c', flashR = mallet && mallet.face === 'r';
    game.draw.circle(CX, CY + 14, R_OUT + 18, INK, 0.14);
    game.draw.circle(CX, CY, R_OUT + 12, WHITE);
    game.draw.circle(CX, CY, R_OUT, flashR ? '#c7ead5' : MOSS);
    for (var b = 0; b < 18; b++) {
      var ba = b / 18 * Math.PI * 2 + 0.2;
      game.draw.line(CX + Math.cos(ba) * (R_OUT - 20), CY + Math.sin(ba) * (R_OUT - 20),
        CX + Math.cos(ba + 0.04) * (R_OUT - 4), CY + Math.sin(ba + 0.04) * (R_OUT - 4), BARK, 6);
      game.draw.circle(CX + Math.cos(ba) * (R_OUT - 40), CY + Math.sin(ba) * (R_OUT - 40), 16, flashR ? WHITE : MINT);
    }
    game.draw.circle(CX, CY, R_IN + 22, '#e7c3a3');
    game.draw.circle(CX, CY, R_IN + 8, WHITE);
    game.draw.circle(CX, CY, R_IN, flashC ? WHITE : HEART);
    // 年輪(拍の頭で外へ広がる)
    var rr = 40 + (1 - beatPulse) * 90;
    game.draw.circle(CX, CY, Math.min(R_IN - 6, rr + 10), PEACH, 0.35 + beatPulse * 0.4);
    game.draw.circle(CX, CY, Math.min(R_IN - 16, rr), flashC ? WHITE : HEART);
    game.draw.circle(CX, CY, 22, PEACH);
    // 降りる所の影(0.6秒前から濃くなる)
    for (var i = 0; i < sigs.length; i++) {
      var s = sigs[i];
      if (s.res) continue;
      var lead = s.t - songT;
      if (lead > 0.6 || lead < -NEAR_W) continue;
      var lp = landPoint(s), k = 1 - Math.max(0, lead) / 0.6;
      game.draw.circle(lp.x, lp.y, 30 + k * 26, INK, 0.1 + k * 0.25);
    }
    // 木こり(左)
    var bob = beatPulse * 6 + Math.sin(t * 2) * 3;
    var art = oopsT > 0 ? CUTTER_OOPS : mallet ? CUTTER_HIT : CUTTER;
    game.draw.circle(170, 1300, 70, INK, 0.12);
    game.draw.sprite(art, PAL, 170, 1220 - bob, 11, { anchor: 'center' });
    // 木槌(叩いた所に一瞬)
    if (mallet) game.draw.sprite(MALLET, PAL, mallet.x, mallet.y - 40, 14, { anchor: 'center' });
    for (var w = 0; w < waves.length; w++) {
      var wv = waves[w];
      for (var z = 0; z < 16; z++) {
        var za = z / 16 * Math.PI * 2;
        game.draw.circle(wv.x + Math.cos(za) * wv.r, wv.y + Math.sin(za) * wv.r, 9, wv.col, Math.max(0, wv.a));
      }
    }
  }

  function drawSignals() {
    for (var i = sigs.length - 1; i >= 0; i--) {
      var s = sigs[i];
      if (stopT > 0 && stopSig === s) { var lp = landPoint(s); drawSignal(s, lp.x, lp.y, 1.25, true); continue; }
      if (s.res) continue;
      var pos = sigPos(s);
      if (pos.p < -0.5 || pos.p > 1.3) continue;
      drawSignal(s, pos.x, pos.y, pos.p < 0 ? 0.8 : 1, false);
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, WHITE);
    game.draw.rect(0, 222, W, 8, LAV);
    if (!showPlay) return;
    txt('SCORE ' + score, 44, 76, 50, INK, 'left');
    txt('BEST ' + prevBest, 44, 140, 32, BARK, 'left');
    txt((centerOk + rimOk) + ' / ' + sigs.length, W - 44, 76, 46, INK, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 50;
      game.draw.circle(mx, 146, 18, WHITE);
      game.draw.circle(mx, 146, 14, m < MAX_MISS - misses ? PEACH : CORAL);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 200, 32, LAV);
  }

  function drawScene() {
    drawTopScreen();
    drawHinge();
    drawBottomScreen();
    drawSignals();
    if (state === S.PLAYING && !over) {
      var canHit = running && sigs.some(function (signal) { return !signal.res && Math.abs(songT - signal.t) <= GOOD_W; });
      txt(canHit ? '今、降りた場所を叩く！' : '小鳥は中央、葉の輪は縁', W / 2, H * 0.954, 42, canHit ? LAV : INK);
    }
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, judgeW === 'MISS' ? 72 : 62, judgeW === 'MISS' ? CORAL : LAV);
  }

  // ---- ATTRACT: ゴーストが裏拍で小鳥=真ん中、葉の輪=縁を叩く。1回だけ拍の頭で叩いてMISS ----
  var DEMO_LEN = 2 * BAR + 0.9;
  var demo = { t: 0, i: 0, press: 0, trapDone: false, hx: CX, hy: CY };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.press = 0; demo.trapDone = false; }
    var s = sigs[demo.i];
    if (s) {
      var lp = landPoint(s);
      demo.hx += (lp.x + 30 - demo.hx) * Math.min(1, dt * 10);
      demo.hy += (lp.y + 30 - demo.hy) * Math.min(1, dt * 10);
      if (demo.i === DEMO_TRAP && !demo.trapDone && songT >= s.t - E8) { knock(s.kind, lp.x, lp.y); demo.press = 0.15; demo.trapDone = true; }
      if (songT >= s.t && !s.res) { knock(s.kind, lp.x, lp.y); demo.press = 0.15; demo.i++; }
      else if (s.res) demo.i++;
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var d = Math.hypot(x - CX, y - CY);
    if (d <= R_IN + 14) knock('c', x, y);
    else if (d <= R_OUT + 40) knock('r', x, y);
    else { game.audio.tone(260, 0.03, { wave: 'square', volume: 0.03 }); game.fx.burst(x, y, { color: MINT, count: 3, speed: 90 }); }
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
      game.draw.hand(demo.hx, demo.hy + (demo.press > 0 ? 0 : -24), { press: demo.press > 0, scale: 15 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 90, PEACH);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 182, 38, INK);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 50, 46, INK);
      else txt('TAP TO START', W / 2, H - 50, 42, LAV);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(80, 280, W - 160, 880, WHITE);
      game.draw.rect(96, 296, W - 192, 848, CREAM);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 100, won ? LAV : CORAL);
      txt('SCORE ' + score, W / 2, 520, 62, INK);
      txt((centerOk + rimOk) + ' / ' + sigs.length, W / 2, 620, 56, INK);
      bubble(W / 2 - 170, 712, 22, PEACH);
      txt('' + centerOk, W / 2 - 110, 730, 44, INK, 'left');
      leafRing(W / 2 + 90, 712, 22, 0, MOSS, false);
      txt('' + rimOk, W / 2 + 150, 730, 44, INK, 'left');
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 830, 36, INK);
      txt(maxCombo + ' COMBO', W / 2, 910, 42, LAV);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, 1010, 62, Math.floor(t * 6) % 2 ? PEACH : LAV);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1010, 46, BARK);
      if (!won) {
        var left = 0;
        for (var i = 0; i < sigs.length; i++) if (!sigs[i].res) left++;
        txt('あと' + Math.max(1, left) + '回', W / 2, 1100, 52, INK);
      }
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 50, 40, INK);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, answered: centerOk + rimOk, total: sigs.length, center: centerOk, rim: rimOk, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; halfN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 480, 120, LAV);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 480, 104, won ? LAV : CORAL);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
