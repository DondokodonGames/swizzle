// K-3DS-0001v2-exchange-call-chain.js
// 交換台の呼び出し継ぎ — 主任が1小節で灯した呼び出しランプの並びを覚え、次の1小節で同じ拍・同じ回線の差し口へ栓を差して返す。ラウンドごとに並びの最後へ呼び出しが一つずつ足される
// 操作: 画面の下側(交換台から下)を縦4列に分けた1〜4番回線の栓を押して差す(押した瞬間で判定)。主任の小節(上の盤が青、ランプが鳴って光る)は見て聞くだけで差しても効かない。返しの小節(盤が橙、栓の列が光る)で主任と同じ8分の位置に同じ回線を差す。返しの盤には呼び出しの位置だけが灰色の縦帯で残り、回線は伏せられる。拍のずれでPERFECT/GOOD。回線違い・拍外れ・余計な一差し・差し漏れはMISS。3ラウンド目からは主任の小節でも前回までの呼び出しは灰色の縦帯とコツ音だけになり、新しく足された一つだけが光って鳴る(直前に盤が暗く点滅し下がる音で予告)
// 終わり: 前奏1小節+4ラウンド(お手本1小節→返し1小節、呼び出し2→3→4→5、120BPM・36拍・18秒・計14回)を返し切ってMISS 3回以内ならCLEAR(判定点+連続+きれいに返したラウンド)。MISS 4回で主任が首を振ってGAME OVER
// @mechanic: memory_sequence
// @theme: old_exchange_call_chain
// 世界観: 古い電話交換局の夜勤で、交換手見習いが主任の灯す呼び出しランプの並びを覚え、前の並びに一つずつ足されていく呼び出しを同じ拍のまま差し口へ繋ぎ返していく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・繋いだ数・PERFECT/GOOD/MISS数・最大コンボ・きれいに返したラウンド数
// スタイル: TOON SHADE
// @art-direction: light

(function (game) {
  var STYLE = { bg: ['#22325a', '#10182e'], main: ['#c47a3a', '#efe0bc', '#2f6a5e'], accent: ['#ffd23a', '#ff6a4a'] };
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: 一回り大きい黒で輪郭を先に描き、内側は明・暗の2色だけで塗る(中間調なし)
  var C = {
    wall0: STYLE.bg[0], wall1: STYLE.bg[1], wood: STYLE.main[0], woodD: '#7c4622', cream: STYLE.main[1], creamD: '#c4ad80',
    teal: STYLE.main[2], tealD: '#1d443b', lamp: STYLE.accent[0], coral: STYLE.accent[1], ink: '#0b0b12', white: '#ffffff',
    grey: '#9096a6', greyD: '#4c5262', brass: '#e8b84a', brassD: '#9c722a', good: '#6ae08a', bad: '#ff4a5a',
    callBg: '#2a4a7a', callBgD: '#1a3058', respBg: '#8a5426', respBgD: '#5c361a'
  };
  var LINE_COL = ['#ffd23a', '#ff6a4a', '#5ad0a0', '#6ab8ff'];
  var LINE_DK = ['#b48c18', '#b23c2c', '#2a8a64', '#3468a8'];
  var LINE_F = [523, 659, 784, 1047];

  var TITLE = 'CALL CHAIN';
  var BPM = 120;
  var SPB = 60 / BPM;              // 1拍 0.5秒
  var BAR = 4 * SPB;               // 1小節 2秒
  var ROUNDS = 4;
  var SLOTS = [0, 2, 4, 5, 6];     // 呼び出しの8分のコマ(0=1拍目の頭、5=3拍目の裏)
  var LENS = [2, 3, 4, 5];         // ラウンドごとの並びの長さ(前の並び+1)
  var HIDE_FROM = 2;               // 3ラウンド目から主任の小節でも前の呼び出しの回線を伏せる
  var TIME_LIMIT = 18.2;           // 9小節 = 18秒。放置でも READY 0.8 + 18.2 + 余韻 1.7 = 20.7秒で終わる
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, NEAR_W = 0.2;
  var MAX_MISS = 4;
  var HIT_STOP = 0.35;
  var COLX = [135, 405, 675, 945];
  var GX = 330, GW = 690, GY = 286, GRH = 92;
  var LAMP_Y = 800, PLATE_Y = 872, JACK_Y = 972, PLUG_Y = 1560;
  var APP_X = 540, APP_Y = 1300;
  var SUP_X = 150, SUP_Y = 520;

  // 伴奏(オリジナル): 表拍のベースと裏拍の和音の刻み
  var BASS = [['C3', 'G2', 'C3', 'G2'], ['A2', 'E3', 'A2', 'E3'], ['F2', 'C3', 'F2', 'C3'], ['G2', 'D3', 'G2', 'B2']];
  var PAH = [['E4', 'G4'], ['C4', 'E4'], ['A3', 'C4'], ['B3', 'D4']];

  // ---- スプライト ----
  var SUP = [
    '...hhhhhh...', '..hHHHHHHh..', '.hHHhhhhHHh.', '.hsssssssSh.', 'MhgggsgggShM', 'MhgegsgegShM', '.hsssssssSh.',
    '.hssSmmSssh.', '..hsssssSh..', '....sSSs....', '..cccCCccc..', '.ccccCCcccc.', 'cccccCCccccc', 'cccccCCccccc'
  ];
  var SUP_TALK = SUP.slice(0, 7).concat(['.hssSooSssh.']).concat(SUP.slice(8));
  var SUP_PAL = { h: '#3a2626', H: '#6a4636', s: '#f2c8a0', S: '#c8946a', g: '#20202a', e: '#20202a', m: '#b04a3a', o: '#5a1a1a', M: '#2a2a34', c: C.teal, C: C.tealD };
  var APP = [
    '...hhhhhh...', '..hhhhhhhh..', '.hhHHHHHHhh.', '.hHsssssSHh.', 'MhsesssesShM', 'MhsesssesShM', '.hsssssssSh.',
    '.hsssmmssSh.', '..hsssssSh..', '....sSSs....', '..vvvVVvvv..', '.vvvvVVvvvv.', 'vvvvvVVvvvvv', 'vvvvvVVvvvvv'
  ];
  var APP_BLINK = APP.slice(0, 4).concat(['MhsssssssShM', 'MheesssseShM']).concat(APP.slice(6));
  var APP_OOPS = APP.slice(0, 4).concat(['MhsssssssShM', 'MheessseeShM', '.hsssssssSh.', '.hssoooosSh.']).concat(APP.slice(8));
  var APP_PAL = { h: '#2a1e1a', H: '#5a3e2e', s: '#f6d0a8', S: '#cc9a70', e: '#1a1a22', m: '#c0503a', o: '#5a1a1a', M: '#2a2a34', v: C.wood, V: C.woodD };
  function inkOf(pal) { var o = {}; for (var k in pal) o[k] = C.ink; return o; }
  var SUP_INK = inkOf(SUP_PAL), APP_INK = inkOf(APP_PAL);

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, intro, rounds, lens, hideFrom, chain, calls, resps, roundDone, totalBars, endT;
  var running, songT, halfN, schedBar, readyT, beatPulse, dimWarned, dimWarnT;
  var lampT = [0, 0, 0, 0], plugT = [0, 0, 0, 0];
  var lastLine, stopT, stopLine, oopsT, supTalk, judgeW, judgeT, judgeX, judgeY;
  var score, perfects, goods, misses, okCount, combo, maxCombo, cleanRounds, over, won, outroT, prevBest, milestone;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    intro = demoMode ? 0 : 1;
    rounds = demoMode ? 2 : ROUNDS;
    lens = demoMode ? [2, 3] : LENS;
    hideFrom = demoMode ? 1 : HIDE_FROM;
    chain = [];
    if (demoMode) chain = [1, 3, 0];
    else {
      for (var i = 0; i < SLOTS.length; i++) {
        var l = Math.min(3, Math.floor(game.random(0, 4)));
        if (i > 0 && l === chain[i - 1]) l = (l + 1 + Math.min(2, Math.floor(game.random(0, 3)))) % 4;
        chain.push(l);
      }
    }
    calls = []; resps = []; roundDone = [];
    for (var r = 0; r < rounds; r++) {
      roundDone.push(false);
      for (var k = 0; k < lens[r]; k++) {
        var t = ((intro + r * 2) * 4 + SLOTS[k] / 2) * SPB;
        calls.push({ t: t, line: chain[k], r: r, k: k, hidden: r >= hideFrom && k < lens[r] - 1, fired: false });
        resps.push({ t: t + BAR, line: chain[k], r: r, k: k, res: '', got: -1 });
      }
    }
    totalBars = intro + rounds * 2;
    endT = totalBars * BAR;
    running = false; songT = 0; halfN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; dimWarned = false; dimWarnT = 0;
    for (var j = 0; j < 4; j++) { lampT[j] = 0; plugT[j] = 0; }
    lastLine = 1; stopT = 0; stopLine = 0; oopsT = 0; supTalk = 0;
    judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = 700;
    score = 0; perfects = 0; goods = 0; misses = 0; okCount = 0; combo = 0; maxCombo = 0; cleanRounds = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function barInfo(t) {
    var b = Math.floor(t / BAR);
    if (!running || t < 0 || b < intro || b >= totalBars) return { bar: b, round: -1, phase: -1, t0: b * BAR };
    var k = b - intro;
    return { bar: b, round: Math.floor(k / 2), phase: k % 2, t0: b * BAR };
  }

  function turnSoon() {
    if (!running) return false;
    for (var r = 0; r < rounds; r++) {
      var s = (intro + r * 2 + 1) * BAR;
      if (songT >= s - 0.5 && songT < s) return true;
    }
    return false;
  }

  function playBar(b) {
    if (demoMode || over || b >= totalBars) return;
    var bs = BASS[b % 4], ph = PAH[b % 4], mel = [], bass = [];
    var resp = b >= intro && (b - intro) % 2 === 1;
    for (var i = 0; i < 4; i++) { mel.push(['R', 0.5]); mel.push([ph[i % 2], 0.5]); }
    for (var j = 0; j < 4; j++) bass.push([bs[j], 1]);
    game.audio.melody(mel, { tempo: BPM, wave: 'triangle', volume: resp ? 0.07 : 0.045, bass: bass, bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本だけ。8分で数える)。ヒットストップ中も止めない ----
  function onHalf(h) {
    if (h % 2 !== 0) return;
    beatPulse = 1;
    var b = Math.floor(h / 8), inBar = (h / 2) % 4;
    if (b >= totalBars || over) return;
    sfx(inBar === 0 ? 1760 : 1320, 0.025, { wave: 'square', volume: inBar === 0 ? 0.035 : 0.02 });
    if (inBar === 0 && b >= intro && (b - intro) % 2 === 1) sfx(1568, 0.12, { wave: 'triangle', volume: 0.06 });
  }
  function fireCall(c) {
    supTalk = 0.22;
    if (c.hidden) { sfx(320, 0.05, { wave: 'triangle', volume: 0.09 }); return; }
    lampT[c.line] = 0.32;
    sfx(LINE_F[c.line], 0.09, { wave: 'square', volume: 0.07 });
    sfx(LINE_F[c.line] * 2, 0.06, { wave: 'triangle', volume: 0.04 });
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < totalBars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (halfN + 1) * SPB / 2) { halfN++; onHalf(halfN); }
    for (var i = 0; i < calls.length; i++) if (!calls[i].fired && songT >= calls[i].t) { calls[i].fired = true; fireCall(calls[i]); }
    // 伏せが始まる直前の予告(盤が暗く点滅+下がる音)
    if (!dimWarned && hideFrom < rounds && songT >= (intro + hideFrom * 2) * BAR - 0.6) {
      dimWarned = true; dimWarnT = 0.6;
      sfx(880, 0.5, { wave: 'triangle', volume: 0.06, slide: -520 });
    }
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = x; judgeY = y; }

  function addHit(perfect, line) {
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 100 + combo * 10 : 50 + combo * 5;
    say(perfect ? 'PERFECT' : 'GOOD', COLX[line], JACK_Y - 150);
    game.fx.burst(COLX[line], JACK_Y, { color: LINE_COL[line], count: perfect ? 12 : 7, speed: 300 });
    if (!demoMode) game.feedback.good(COLX[line], JACK_Y - 60, { text: null, color: LINE_COL[line], count: 5, volume: 0.1 });
    if (!demoMode && !milestone && okCount >= 7) {
      milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup(okCount + ' / ' + resps.length, W / 2, 740, { color: C.lamp, size: 70 });
    }
  }
  function addMiss(line) {
    misses++; combo = 0;
    stopT = HIT_STOP; stopLine = line; oopsT = 0.7;
    say('MISS', COLX[line], JACK_Y - 150);
    sfx(140, 0.18, { wave: 'sawtooth', volume: 0.08, slide: -50 });
  }

  // ---- 栓を差す(入力の本体。ゴーストも同じ関数を呼ぶ) ----
  function plug(line) {
    if (!running || over) return 'none';
    var n = null, bd = 99;
    for (var i = 0; i < resps.length; i++) {
      if (resps[i].res) continue;
      var d = Math.abs(songT - resps[i].t);
      if (d < bd) { bd = d; n = resps[i]; }
    }
    var info = barInfo(songT);
    if ((!n || bd > NEAR_W) && info.phase !== 1) {
      sfx(200, 0.04, { wave: 'triangle', volume: 0.05 });
      return 'free';
    }
    plugT[line] = 0.2; lastLine = line;
    sfx(LINE_F[line], 0.08, { wave: 'square', volume: 0.06 });
    sfx(2200, 0.02, { wave: 'square', volume: 0.04 });
    if (n && bd <= NEAR_W) {
      n.got = line;
      if (bd <= GOOD_W && n.line === line) {
        n.res = 'ok'; okCount++;
        addHit(bd <= PERFECT_W, line);
        return 'ok';
      }
      n.res = 'miss';
      addMiss(line);
      return 'miss';
    }
    addMiss(line);
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.7;
    if (ok) {
      score += 300 + Math.max(0, MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      game.fx.flash(C.lamp, 0.18);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(140, 940), game.random(760, 1100), { color: LINE_COL[i % 4], count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (supTalk > 0) supTalk -= dt;
    if (dimWarnT > 0) dimWarnT -= dt;
    for (var j = 0; j < 4; j++) { if (lampT[j] > 0) lampT[j] -= dt; if (plugT[j] > 0) plugT[j] -= dt; }
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(COLX[stopLine], JACK_Y, { text: null, shake: 8 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    // 差し漏れ
    for (var i = 0; i < resps.length; i++) {
      var n = resps[i];
      if (!n.res && songT > n.t + GOOD_W) { n.res = 'miss'; addMiss(n.line); }
    }
    // ラウンドの返し終わり: 全部きれいならボーナス
    for (var r = 0; r < rounds; r++) {
      if (roundDone[r]) continue;
      var all = true, clean = true;
      for (var q = 0; q < resps.length; q++) {
        if (resps[q].r !== r) continue;
        if (!resps[q].res) all = false; else if (resps[q].res !== 'ok') clean = false;
      }
      if (!all) continue;
      roundDone[r] = true;
      if (clean) {
        cleanRounds++;
        score += 150 * (r + 1);
        if (!demoMode) game.audio.play('se_good', 0.4);
        game.fx.popup('NICE', W / 2, 740, { color: C.good, size: 72 });
      }
    }
    if (!demoMode && songT >= endT + 0.15) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT + 0.6) finish(false);
  }

  // ---- 描画ヘルパー(トゥーン: 黒い輪郭 → 明 → 暗) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function trect(x, y, w, h, lit, dark, ol) {
    var o = ol === undefined ? 6 : ol;
    if (o > 0) game.draw.rect(x - o, y - o, w + o * 2, h + o * 2, C.ink);
    game.draw.rect(x, y, w, h, lit);
    game.draw.rect(x, y + h * 0.62, w, h * 0.38, dark);
  }
  function tcirc(x, y, r, lit, dark, ol) {
    game.draw.circle(x, y, r + (ol === undefined ? 6 : ol), C.ink);
    game.draw.circle(x, y, r, dark);
    game.draw.circle(x - r * 0.16, y - r * 0.16, r * 0.76, lit);
  }
  function tsprite(art, pal, ink, x, y, px, opts) {
    var o = Math.max(4, px * 0.45);
    game.draw.sprite(art, ink, x - o, y, px, opts);
    game.draw.sprite(art, ink, x + o, y, px, opts);
    game.draw.sprite(art, ink, x, y - o, px, opts);
    game.draw.sprite(art, ink, x, y + o, px, opts);
    game.draw.sprite(art, pal, x, y, px, opts);
  }
  function cell(col, row, lit, dk, age) {
    var cw = GW / 8, pop = age < 0.15 ? (0.15 - age) * 40 : 0;
    trect(GX + col * cw + 8 - pop, GY + row * GRH + 10 - pop, cw - 16 + pop * 2, GRH - 20 + pop * 2, lit, dk, 4);
  }
  function band(col, lit, dk, age) {
    var cw = GW / 8, pop = age < 0.15 ? (0.15 - age) * 30 : 0;
    trect(GX + col * cw + 22 - pop, GY + 8, cw - 44 + pop * 2, GRH * 4 - 16, lit, dk, 3);
  }

  function drawWall() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.wall0], [0.6, C.wall1], [1, '#080c18']]);
    // 遠景: 奥に並ぶ別の交換台の小さなランプ(不規則にまたたく)
    for (var i = 0; i < 18; i++) {
      var x = 30 + i * 60, on = Math.sin(t * (1.3 + (i % 5) * 0.7) + i * 2.1) > 0.55;
      game.draw.rect(x, 694, 40, 16, '#16203a');
      if (on) game.draw.circle(x + 20, 702, 5, LINE_COL[i % 4], 0.85);
    }
    for (var j = 0; j < 6; j++) game.draw.rect(0, 1196 + j * 42, W, 3, '#0a0f1e');
  }

  function drawCallPanel() {
    var info = barInfo(songT);
    var resp = info.phase === 1;
    var blink = dimWarnT > 0 && Math.floor(dimWarnT * 12) % 2 === 0;
    var lit = resp ? C.respBg : C.callBg, dk = resp ? C.respBgD : C.callBgD;
    if (!resp && info.round >= hideFrom) { lit = '#203458'; dk = '#14223e'; }
    if (blink) { lit = '#0e1426'; dk = '#0a0e1c'; }
    trect(270, GY - 30, 780, GRH * 4 + 56, lit, dk, 7);
    var cw = GW / 8;
    for (var c = 0; c <= 8; c++) {
      var x = GX + c * cw, head = c % 2 === 0;
      game.draw.rect(x - (head ? 3 : 1), GY - 10, head ? 6 : 2, GRH * 4 + 16, C.ink, head ? 0.7 : 0.35);
    }
    for (var r = 0; r < 4; r++) {
      game.draw.rect(GX, GY + r * GRH + GRH - 2, GW, 2, C.ink, 0.3);
      tcirc(300, GY + r * GRH + GRH / 2, 15, LINE_COL[r], LINE_DK[r], 4);
    }
    if (info.round < 0) return;
    txt(resp ? '同じ拍で回線をつなぐ' : '主任の回線を覚える', 645, GY - 78, 45, C.white);
    var r0 = info.round;
    if (!resp) {
      for (var i = 0; i < calls.length; i++) {
        var cc = calls[i];
        if (cc.r !== r0 || !cc.fired) continue;
        if (cc.hidden) band(SLOTS[cc.k], C.grey, C.greyD, songT - cc.t);
        else cell(SLOTS[cc.k], cc.line, LINE_COL[cc.line], LINE_DK[cc.line], songT - cc.t);
      }
    } else {
      for (var j = 0; j < resps.length; j++) {
        var n = resps[j];
        if (n.r !== r0) continue;
        var col = SLOTS[n.k];
        if (n.res === 'ok') cell(col, n.line, LINE_COL[n.line], LINE_DK[n.line], songT - n.t);
        else if (n.res === 'miss') { if (n.got >= 0) cell(col, n.got, C.bad, '#a02a34', 1); else band(col, C.bad, '#a02a34', 1); }
        else band(col, C.grey, C.greyD, 1);
      }
    }
    var px = GX + ((songT - info.t0) / BAR) * GW;
    game.draw.rect(px - 6, GY - 24, 12, GRH * 4 + 40, C.ink);
    game.draw.rect(px - 3, GY - 22, 6, GRH * 4 + 36, resp ? C.lamp : C.white);
  }

  function drawSupervisor() {
    var t = game.time.elapsed;
    trect(36, 262, 210, 240, '#1c2a52', '#121c3a', 5);
    for (var s = 0; s < 7; s++) {
      var a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + s * 1.9));
      game.draw.circle(56 + (s * 53) % 170, 282 + (s * 71) % 150, 4, C.cream, a);
    }
    game.draw.rect(137, 262, 8, 240, C.ink);
    var info = barInfo(songT);
    var shaking = over && !won;
    var bob = beatPulse * (info.phase === 0 ? 8 : 3);
    var art = supTalk > 0 ? SUP_TALK : SUP;
    tsprite(art, SUP_PAL, SUP_INK, SUP_X + (shaking ? Math.sin(t * 30) * 8 : 0), SUP_Y - bob, 14, { anchor: 'center', flipX: shaking && Math.floor(t * 8) % 2 === 0 });
    // 主任の机
    trect(30, 630, 230, 50, C.wood, C.woodD, 5);
    if (info.phase === 0 && !over) {
      var tipY = GY + 40 + Math.sin(t * 6) * 8;
      game.draw.line(SUP_X + 70, SUP_Y + 50 - bob, 268, tipY, C.ink, 12);
      game.draw.line(SUP_X + 70, SUP_Y + 50 - bob, 268, tipY, C.cream, 5);
    }
  }

  function drawCabinet() {
    trect(24, 726, W - 48, 384, C.wood, C.woodD, 7);
    trect(10, 1112, W - 20, 52, C.cream, C.creamD, 6);
    for (var i = 0; i < 4; i++) {
      var x = COLX[i];
      var lit = lampT[i] > 0 || plugT[i] > 0;
      var hit = stopT > 0 && stopLine === i;
      var lc = hit ? C.white : lit ? LINE_COL[i] : '#5a4030';
      if (lampT[i] > 0) game.draw.circle(x, LAMP_Y, 76, LINE_COL[i], 0.3);
      tcirc(x, LAMP_Y, hit ? 50 : 38 + (lampT[i] > 0 ? 6 : 0), lc, hit ? C.white : lit ? LINE_DK[i] : '#3a2a20', 6);
      trect(x - 44, PLATE_Y - 28, 88, 56, C.brass, C.brassD, 4);
      game.draw.text(String(i + 1), x, PLATE_Y + 14, { size: 40, color: C.ink, bold: true, align: 'center' });
      tcirc(x, JACK_Y, hit ? 58 : 44, hit ? C.white : C.brass, hit ? C.white : C.brassD, 6);
      game.draw.circle(x, JACK_Y, hit ? 26 : 20, C.ink);
    }
  }

  function drawApprentice() {
    var t = game.time.elapsed;
    var bob = stopT > 0 ? 0 : beatPulse * 10;
    var blink = (t * 0.7) % 4 < 0.12;
    var art = oopsT > 0 ? APP_OOPS : blink ? APP_BLINK : APP;
    var cy = APP_Y - bob;
    // 腕: 差した列の栓へ伸ばす
    var reach = plugT[lastLine] > 0;
    var hx = reach ? COLX[lastLine] : APP_X + (lastLine < 2 ? -150 : 150), hy = reach ? PLUG_Y - 20 : APP_Y + 150;
    var sx = APP_X + (hx < APP_X ? -70 : 70);
    game.draw.line(sx, cy + 70, hx, hy, C.ink, 30);
    game.draw.line(sx, cy + 70, hx, hy, C.wood, 18);
    game.draw.circle(hx, hy, 20, C.ink);
    game.draw.circle(hx, hy, 14, '#f6d0a8');
    tsprite(art, APP_PAL, APP_INK, APP_X, cy, 15, { anchor: 'center' });
  }

  function drawPlugs() {
    var t = game.time.elapsed;
    var info = barInfo(songT);
    var turn = info.phase === 1, soon = turnSoon();
    trect(0, 1440, W, 480, C.teal, C.tealD, 0);
    game.draw.rect(0, 1436, W, 8, C.ink);
    for (var i = 0; i < 4; i++) {
      var x = COLX[i], p = plugT[i] > 0, hit = stopT > 0 && stopLine === i;
      var y = PLUG_Y + (p ? 26 : 0);
      if (turn || soon) {
        var a = turn ? 0.16 : (Math.floor(t * 12) % 2 === 0 ? 0.35 : 0.05);
        game.draw.rect(x - 126, 1452, 252, 450, C.lamp, a);
      }
      game.draw.line(x, y - 20, x, JACK_Y + 44, C.ink, p ? 16 : 12);
      game.draw.line(x, y - 20, x, JACK_Y + 44, p ? LINE_COL[i] : LINE_DK[i], p ? 8 : 5);
      var s = hit ? 1.2 : 1;
      trect(x - 50 * s, y, 100 * s, 200 * s, hit ? C.white : LINE_COL[i], hit ? C.white : LINE_DK[i], 6);
      tcirc(x, y, 34 * s, hit ? C.white : C.brass, hit ? C.white : C.brassD, 6);
      txt(String(i + 1), x, y + 111, 58, C.ink);
      for (var rib = 0; rib < 3; rib++) game.draw.line(x - 34, y + 157 + rib * 10, x + 34, y + 157 + rib * 10, LINE_DK[i], 4);
    }
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#0e1426'], [1, '#1c2a4a']]);
    game.draw.rect(0, 222, W, 8, C.ink);
    game.draw.rect(0, 224, W, 4, C.lamp);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 135, 32, C.cream, 'left');
    for (var m = 0; m < MAX_MISS; m++) game.draw.circle(W - 60 - m * 50, 60, 16, m < MAX_MISS - misses ? C.coral : C.greyD);
    txt(okCount + ' / ' + resps.length, W - 40, 150, 44, C.lamp, 'right');
    // ラウンドごとの並びの長さ(今のラウンドが光る)
    var info = barInfo(songT), bx = 400;
    for (var r = 0; r < rounds; r++) {
      for (var k = 0; k < lens[r]; k++) {
        var on = r === info.round, done = roundDone[r];
        game.draw.rect(bx, 186, 14, 24, on ? C.lamp : done ? C.good : C.greyD);
        bx += 18;
      }
      bx += 14;
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 150, 34, C.lamp);
  }

  function drawScene() {
    drawWall();
    drawCallPanel();
    drawSupervisor();
    drawCabinet();
    drawApprentice();
    drawPlugs();
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, 58, judgeW === 'MISS' ? C.bad : judgeW === 'PERFECT' ? C.lamp : C.white);
  }

  // ---- ATTRACT: 2ラウンド実演。2ラウンド目は前の呼び出しが伏せられ、最後の一つで違う回線を差してMISS ----
  var DEMO_LEN = 4 * BAR;
  var DEMO_TRAP = 4;
  var demo = { t: 0, x: COLX[1], p: 0, i: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % (DEMO_LEN + 1);
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.p = 0; }
    var n = resps[demo.i];
    if (n) {
      var line = demo.i === DEMO_TRAP ? (n.line + 2) % 4 : n.line;
      if (songT > n.t - 0.45) demo.x += (COLX[line] - demo.x) * Math.min(1, dt * 14);
      if (songT >= n.t && !n.res) { plug(line); demo.p = 0.15; demo.i++; }
      else if (n.res) demo.i++;
    }
    if (demo.p > 0) demo.p -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 1440) return;
    var line = Math.max(0, Math.min(3, Math.floor(x / (W / 4))));
    var r = plug(line);
    if (r === 'free') game.fx.burst(COLX[line], PLUG_Y, { color: C.cream, count: 4, speed: 100 });
    else if (r === 'none') game.audio.tone(140, 0.04, { wave: 'square', volume: 0.03 });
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
      game.draw.hand(demo.x, PLUG_Y + 70 + (demo.p > 0 ? 0 : -26), { press: demo.p > 0, scale: 14 });
      txt(TITLE, W / 2, 92 + Math.sin(t * 3) * 4, 92, C.lamp);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 46, C.lamp);
      else txt('TAP TO START', W / 2, H * 0.975, 42, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      trect(80, H * 0.2, W - 160, H * 0.46, '#24365e', '#182646', 8);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 104, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, H * 0.33, 62, C.white);
      txt(okCount + ' / ' + resps.length, W / 2, H * 0.385, 56, C.lamp);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.43, 34, C.white);
      txt(maxCombo + ' COMBO   NICE ' + cleanRounds + ' / ' + rounds, W / 2, H * 0.47, 38, C.cream);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.53, 60, C.lamp);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.53, 44, C.cream);
      if (!won) txt('あと' + Math.max(1, resps.length - okCount) + '回', W / 2, H * 0.59, 52, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, connected: okCount, total: resps.length, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo, cleanRounds: cleanRounds };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.1; halfN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 1240, 120, C.lamp);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 1240, 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
