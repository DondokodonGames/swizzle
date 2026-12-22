// K-X-0027v2-bookshop-shelf-split.js
// 古本屋の左右振り分け — 天井の投げ込み口から拍ごとに帳場へ落ちてくる本を、灯った側の本棚へ指で滑らせ、ちょうど次の拍の頭で棚の縁を越えさせて収める。3段階でテンポが上がる
// 操作: 本が帳場に落ちたら画面のどこかを押してそのまま左右へドラッグ(本が指と同じだけ動く)。上のランプと光の柱が灯った側の本棚の縁(縮む輪が閉じる位置)を、落ちた次の拍の頭で本が越えるように滑らせる。縁を越えた瞬間が判定(PERFECT/GOOD)。早く越えすぎると棚に弾かれて帳場へ戻る(押し直せば間に合う)。灯っていない側へ入れる・次の拍を過ぎても収めない は本が床に落ちてMISS
// 終わり: 9小節(90→110→130BPMと3小節ごとに加速、加速の2拍前に柱時計が光り「»」と鈴の上昇音で予告。約20秒・本17冊)を振り分け切ればCLEAR(判定点×速さ倍率+連続)。MISS4回でGAME OVER
// @mechanic: drag_sort
// @theme: used_bookshop_shelf_split
// 世界観: 町の古本屋の帳場で、店主が天井の投げ込み口から届く古本を、ランプが灯った側の本棚へ拍に乗って滑らせて振り分け、左右の棚を埋めていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・収めた冊数・PERFECT/GOOD/MISS数・最大コンボ・到達テンポ
// スタイル: 2000s ARCADE POP
// @art-direction: wood

(function(game) {
  var STYLE = { bg: ['#fffaf0', '#ffd6ec', '#fff3a8'], main: ['#ff3d7f', '#2f8cff', '#ffcf1f'], accent: ['#ffffff', '#20c06a'] };
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s ARCADE POP: 明るい白〜パステルの背景、原色+太い白縁、光の柱と星の物量
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], bg2: STYLE.bg[2],
    pink: STYLE.main[0], blue: STYLE.main[1], yel: STYLE.main[2],
    white: STYLE.accent[0], green: STYLE.accent[1],
    wood: '#c8743a', woodD: '#8a4a20', ink: '#3a2140', dim: '#c9b6c8', bad: '#ff2a3a', purple: '#9b4dff'
  };
  var BOOK_COL = [C.pink, C.blue, C.yel, C.green, C.purple, '#ff8a1f'];

  var GAME_TITLE = 'BOOK SPLIT';
  var BPMS = [90, 110, 130];
  var STAGE_BEATS = 12;
  var TOTAL_BEATS = BPMS.length * STAGE_BEATS;   // 36拍・約20秒
  var TIME_LIMIT = 21;
  var PERFECT_W = 0.05, GOOD_W = 0.1;
  var MISS_LIMIT = 4;
  var LEAD = 0.06;
  // 本が帳場に落ちる拍(収めるのは次の拍の頭)と、灯る側(-1=左 / 1=右)
  var LAND = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34];
  var SIDE = [-1, 1, 1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, -1, 1, 1, -1];
  var DEMO_LAND = [2, 4, 6];
  var DEMO_SIDE = [-1, 1, -1];
  var DEMO_BEATS = 9;

  var CX = 540, COUNTER_Y = Math.round(H * 0.725), DROP_Y = 600;
  var EDGE = 240;                  // 帳場の中心から棚の縁まで
  var CASE_W = 270, CASE_TOP = 520, CASE_BOT = 1700;

  var LEADS = ['E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'G5', 'C6', 'A5'];
  var ROOTS = ['C3', 'A2', 'F2', 'G2'];
  var STABS = ['G4', 'E4', 'A4', 'B4'];

  // ---- スプライト ----
  var KEEP_A = [
    '....gggg....', '...gggggg...', '...ssssss...', '..soosoos...', '...ssssss...', '....smms....',
    '...vvvvvv...', '..vvwwwwvv..', '.svvwwwwvvs.', '..vvwwwwvv..', '..vvvvvvvv..', '..aaaaaaaa..', '..aaaaaaaa..'
  ];
  var KEEP_B = [
    '....gggg....', '...gggggg...', '...ssssss...', '..soosoos...', '...ssssss...', '....smms....',
    '...vvvvvv...', '..vvwwwwvvss', '.svvwwwwvv.s', '..vvwwwwvv..', '..vvvvvvvv..', '..aaaaaaaa..', '..aaaaaaaa..'
  ];
  var KEEP_PAL = { g: '#c4c4d6', s: '#ffcf9e', o: '#2a2030', m: '#8a8a9a', v: C.blue, w: C.white, a: C.pink };
  var STAR = ['..w..', '.wyw.', 'wyyyw', '.wyw.', '..w..'];
  var STAR_PAL = { w: C.white, y: C.yel };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, land, side, endBeat, beatT, running, songT, beatN, schedBeat, hitStop, pendingBad, endSent;
  var books, cur, grab, fing, score, perfects, goods, misses, shelvedN, combo, maxCombo, over, won, outroT, prevBest;
  var judgeW, judgeT, beatPulse, filled, bounceT, bounceSide, halfShown, stageShown, flashBad;

  function stageOf(b) { return Math.max(0, Math.min(BPMS.length - 1, Math.floor(b / STAGE_BEATS))); }
  function spbOf(b) { return 60 / BPMS[stageOf(b)]; }
  function buildBeats(n) {
    var t = [0];
    for (var b = 0; b < n + 2; b++) t.push(t[b] + spbOf(b));
    return t;
  }
  function bt(b) { return b < 0 ? b * spbOf(0) : beatT[Math.min(b, beatT.length - 1)]; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    land = demoMode ? DEMO_LAND : LAND;
    side = demoMode ? DEMO_SIDE : SIDE;
    endBeat = demoMode ? DEMO_BEATS : TOTAL_BEATS;
    beatT = buildBeats(TOTAL_BEATS);
    running = true;
    songT = demoMode ? -0.2 : -0.8;
    beatN = Math.floor(songT / spbOf(0));
    schedBeat = 0;
    hitStop = 0; pendingBad = null; endSent = false;
    books = [];
    for (var i = 0; i < land.length; i++) {
      books.push({ L: land[i], T: land[i] + 1, side: side[i], st: 'wait', x: CX, y: DROP_Y, fx: 0, fy: 0, ft: 0, vy: 0, col: BOOK_COL[(i * 5 + 2) % BOOK_COL.length], pat: i % 4, res: '' });
    }
    cur = 0; grab = null; fing = { down: false, x: CX, y: 1500, t: 0 };
    score = 0; perfects = 0; goods = 0; misses = 0; shelvedN = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best;
    judgeW = ''; judgeT = 0; beatPulse = 0; filled = { '-1': 0, '1': 0 }; bounceT = 0; bounceSide = 0;
    halfShown = false; stageShown = 0; flashBad = 0; finishLater = false;
  }

  function sfx(f, d, wave, vol, slide) {
    if (demoMode) return;
    game.audio.tone(f, d, { wave: wave, volume: vol, slide: slide || 0 });
  }

  // 伴奏: テンポが拍ごとに変わるので、1拍ずつそのテンポで予約する
  function playBeat(b) {
    if (demoMode || b < 0) return;
    if (b >= endBeat) {
      if (b === endBeat) game.audio.melody([['C5', 1], ['G5', 1], ['C6', 2]], { tempo: BPMS[BPMS.length - 1], wave: 'square', volume: 0.05, bass: [['C3', 4]], bassVolume: 0.1 });
      return;
    }
    var bar = Math.floor(b / 4), bpm = BPMS[stageOf(b)];
    game.audio.melody([[LEADS[b % LEADS.length], 0.5], [STABS[bar % 4], 0.5]], {
      tempo: bpm, wave: 'square', volume: 0.04, bass: [[ROOTS[bar % 4], 0.5], ['R', 0.5]], bassWave: 'triangle', bassVolume: 0.11
    });
  }

  function announceOn() {
    for (var s = 1; s < BPMS.length; s++) {
      var sb = s * STAGE_BEATS;
      if (beatN >= sb - 2 && beatN < sb && sb < endBeat) return s;
    }
    return 0;
  }

  function onBeat(b) {
    beatPulse = 1;
    if (b === -1) sfx(880, 0.05, 'square', 0.05);
    // 加速の予告: 2拍前から鈴の上昇音
    for (var s = 1; s < BPMS.length; s++) {
      var sb = s * STAGE_BEATS;
      if (b === sb - 2 || b === sb - 1) { sfx(b === sb - 1 ? 1320 : 990, 0.12, 'triangle', 0.07, 300); }
      if (b === sb && !demoMode && stageShown < s) {
        stageShown = s;
        game.fx.popup(BPMS[s] + '', CX, 470, { color: C.pink, size: 72 });
      }
    }
  }

  function showJudge(w) { judgeW = w; judgeT = 0.5; }

  function slotPos(sd, k) {
    var row = Math.floor(k / 2), col = k % 2;
    var y = CASE_TOP + 70 + row * 230;
    var x = sd < 0 ? CASE_W - 60 - col * 46 : W - CASE_W + 60 + col * 46;
    return { x: x, y: y + 92 };
  }

  function shelve(bk, w) {
    bk.st = 'fly'; bk.fx = bk.x; bk.fy = bk.y; bk.ft = 0; bk.res = w;
    var k = filled[bk.side]; filled[bk.side] = k + 1; bk.slot = k;
    var mult = [1, 1.5, 2][stageOf(bk.T)];
    combo++; if (combo > maxCombo) maxCombo = combo;
    shelvedN++;
    if (w === 'PERFECT') perfects++; else goods++;
    score += Math.round((w === 'PERFECT' ? 100 : 50) * mult) + combo * 10;
    showJudge(w);
    var ex = CX + bk.side * EDGE;
    if (demoMode) {
      game.fx.burst(ex, bk.y, { color: C.yel, count: 12, speed: 320 });
      game.fx.popup(w, ex, bk.y - 120, { color: w === 'PERFECT' ? C.pink : C.blue, size: 56 });
    } else {
      game.feedback.good(ex, bk.y - 60, { text: w, color: w === 'PERFECT' ? C.pink : C.blue, size: 60, count: w === 'PERFECT' ? 18 : 10, volume: 0.3 });
      sfx(w === 'PERFECT' ? 'C6' : 'G5', 0.1, 'square', 0.06);
      if (shelvedN === 9 && !halfShown) {
        halfShown = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup('NICE', CX, 820, { color: C.green, size: 80 });
      }
    }
  }

  function missBook(bk, why) {
    bk.st = 'fall'; bk.vy = why === 'wrong' ? -500 : -200; bk.res = 'MISS';
    misses++; combo = 0;
    showJudge('MISS');
    sfx(130, 0.18, 'sawtooth', 0.08, -50);
    flashBad = 0.4;
    if (hitStop <= 0) { hitStop = 0.35; pendingBad = { x: bk.x, y: bk.y - 80 }; }
    if (grab && grab.bk === bk) grab = null;
    cur++;
    if (!demoMode && misses >= MISS_LIMIT) finishLater = true;
  }
  var finishLater = false;

  function bounce(bk) {
    bk.st = 'back'; bk.fx = bk.x; bk.fy = bk.y; bk.ft = 0;
    bounceT = 0.3; bounceSide = bk.side;
    grab = null;
    sfx(200, 0.08, 'square', 0.07, 120);
  }

  // 本の中心が棚の縁を越えた瞬間を判定する
  function crossEdge(bk, sd, ct) {
    if (sd !== bk.side) { missBook(bk, 'wrong'); return 'miss'; }
    var off = ct - bt(bk.T), a = Math.abs(off);
    if (off < -GOOD_W) { bounce(bk); return 'early'; }
    if (a <= PERFECT_W) { shelve(bk, 'PERFECT'); grab = null; cur++; return 'ok'; }
    if (a <= GOOD_W) { shelve(bk, 'GOOD'); grab = null; cur++; return 'ok'; }
    missBook(bk, 'late');
    return 'miss';
  }

  function grabAt(x, y) {
    fing.down = true; fing.x = x; fing.y = y; fing.t = songT;
    var bk = books[cur];
    if (!bk || hitStop > 0 || !running) return false;
    if ((bk.st === 'counter' || bk.st === 'back') && songT >= bt(bk.L) - 0.05) {
      bk.st = 'drag';
      grab = { bk: bk, ox: bk.x - x, oy: bk.y - y, px: bk.x, pt: songT };
      return true;
    }
    return false;
  }
  function dragTo(x, y) {
    fing.x = x; fing.y = y;
    if (!grab || hitStop > 0) return 'none';
    var bk = grab.bk;
    var nx = x + grab.ox, ny = Math.max(1100, Math.min(1720, y + grab.oy));
    var px = grab.px, pt = grab.pt;
    bk.x = nx; bk.y = ny;
    grab.px = nx; grab.pt = songT;
    var le = CX - EDGE, re = CX + EDGE;
    if (px > le && nx <= le) return crossEdge(bk, -1, nx !== px ? pt + (songT - pt) * (le - px) / (nx - px) : songT);
    if (px < re && nx >= re) return crossEdge(bk, 1, nx !== px ? pt + (songT - pt) * (re - px) / (nx - px) : songT);
    return 'none';
  }
  function letGo() {
    fing.down = false;
    if (grab) { var bk = grab.bk; grab = null; if (bk.st === 'drag') { bk.st = 'back'; bk.fx = bk.x; bk.fy = bk.y; bk.ft = 0; } }
  }

  function tick(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0 && pendingBad) {
        var pb = pendingBad; pendingBad = null;
        game.feedback.bad(pb.x, pb.y, { text: 'MISS', color: C.bad, volume: demoMode ? 0 : 0.6 });
      }
      return;
    }
    if (finishLater && !over) { finishLater = false; finish(false); return; }
    if (judgeT > 0) judgeT -= dt;
    if (bounceT > 0) bounceT -= dt;
    if (flashBad > 0) flashBad -= dt;
    for (var i = 0; i < books.length; i++) {
      var b = books[i];
      if (b.st === 'fly' || b.st === 'back') {
        b.ft += dt;
        if (b.st === 'back') { var u = Math.min(1, b.ft / 0.18); b.x = b.fx + (CX - b.fx) * u; b.y = b.fy + (COUNTER_Y - b.fy) * u; if (u >= 1) b.st = 'counter'; }
        else if (b.ft >= 0.3) b.st = 'done';
      } else if (b.st === 'fall') {
        b.vy += 2600 * dt; b.y += b.vy * dt; b.x += (b.x < CX ? -120 : 120) * dt;
        if (b.y > H + 200) b.st = 'gone';
      }
    }
    if (!running) return;
    songT += dt;
    while (songT >= bt(schedBeat) - LEAD && schedBeat <= endBeat) { playBeat(schedBeat); schedBeat++; }
    while (songT >= bt(beatN + 1)) { beatN++; onBeat(beatN); }
    for (var j = cur; j < books.length; j++) {
      var bk = books[j];
      if (bk.st === 'wait' && songT >= bt(bk.L - 1)) bk.st = 'drop';
      if (bk.st === 'drop') {
        var p = Math.min(1, (songT - bt(bk.L - 1)) / (bt(bk.L) - bt(bk.L - 1)));
        bk.x = CX; bk.y = DROP_Y + (COUNTER_Y - DROP_Y) * p * p;
        if (p >= 1) { bk.st = 'counter'; sfx(330, 0.05, 'triangle', 0.06); game.fx.burst(CX, COUNTER_Y + 60, { color: C.white, count: 5, speed: 160 }); }
      }
    }
    var c = books[cur];
    if (c && c.st !== 'fly' && c.st !== 'done' && songT > bt(c.T) + GOOD_W) missBook(c, 'late');
    if (cur >= books.length && songT >= bt(endBeat) + 0.2) {
      running = false;
      if (!demoMode) finish(misses < MISS_LIMIT);
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 0.5) finish(misses < MISS_LIMIT);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false; grab = null;
    if (ok) {
      score += (MISS_LIMIT - misses) * 100 + maxCombo * 20;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(600, 1300), { color: BOOK_COL[i], count: 20, speed: 440 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over) return;
    var got = grabAt(x, y);
    game.audio.tone(got ? 520 : 260, 0.04, { wave: 'square', volume: 0.04 });
  });
  game.onMove(function(x, y) {
    if (state !== S.PLAYING || over) return;
    var r = dragTo(x, y);
    if (r === 'early') game.fx.shake(4, 0.1);
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING) return;
    if (grab) game.audio.tone(300, 0.04, { wave: 'triangle', volume: 0.03 });
    letGo();
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function popTxt(s, x, y, sz, col, align) {
    var o = { size: sz, color: C.white, bold: true, align: align || 'center' };
    game.draw.text(s, x - 4, y, o); game.draw.text(s, x + 4, y, o);
    game.draw.text(s, x, y - 4, o); game.draw.text(s, x, y + 4, o);
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function star(x, y, s, a) { game.draw.sprite(STAR, STAR_PAL, x, y, s, { anchor: 'center', alpha: a }); }

  function drawBook(x, y, col, pat, sc) {
    var w = 120 * sc, h = 160 * sc;
    game.draw.rect(x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, C.white);
    game.draw.rect(x - w / 2, y - h / 2, w, h, col);
    game.draw.rect(x - w / 2, y - h / 2, 14 * sc, h, '#00000030');
    if (pat === 0) game.draw.rect(x - w / 2 + 14 * sc, y - 14 * sc, w - 14 * sc, 28 * sc, C.white, 0.85);
    else if (pat === 1) { for (var i = 0; i < 3; i++) game.draw.circle(x + 6 * sc, y - 40 * sc + i * 40 * sc, 11 * sc, C.white, 0.85); }
    else if (pat === 2) { game.draw.line(x - 30 * sc, y - 20 * sc, x + 6 * sc, y + 16 * sc, C.white, 10 * sc); game.draw.line(x + 6 * sc, y + 16 * sc, x + 42 * sc, y - 20 * sc, C.white, 10 * sc); }
    else { game.draw.rect(x - w / 2 + 14 * sc, y - 50 * sc, w - 14 * sc, 12 * sc, C.white, 0.85); game.draw.rect(x - w / 2 + 14 * sc, y + 38 * sc, w - 14 * sc, 12 * sc, C.white, 0.85); }
  }

  function litSide() {
    var bk = books[cur];
    if (!bk || !running) return 0;
    if (bk.st === 'wait') return songT >= bt(bk.L - 1) - 0.05 ? bk.side : 0;
    return bk.side;
  }

  function drawCase(sd, lit) {
    var x0 = sd < 0 ? 16 : W - CASE_W - 16;
    var t = game.time.elapsed;
    if (lit) {
      game.draw.rect(x0 - 10, 0, CASE_W + 20, CASE_BOT, C.yel, 0.22 + beatPulse * 0.12);
      game.draw.rect(x0 + 40, 0, CASE_W - 80, CASE_BOT, C.white, 0.25);
    }
    game.draw.rect(x0 - 8, CASE_TOP - 8, CASE_W + 16, CASE_BOT - CASE_TOP + 16, C.white);
    game.draw.rect(x0, CASE_TOP, CASE_W, CASE_BOT - CASE_TOP, C.woodD);
    for (var r = 0; r < 5; r++) {
      var ry = CASE_TOP + 70 + r * 230;
      game.draw.rect(x0, ry + 186, CASE_W, 18, C.wood);
      // 先に並んでいる本の背(題字なし・色と帯だけ)
      var n = 4 + (r % 2);
      for (var k = 0; k < n; k++) {
        var bx = sd < 0 ? x0 + 10 + k * 34 : x0 + CASE_W - 44 - k * 34;
        var col = BOOK_COL[(r * 3 + k + (sd > 0 ? 2 : 0)) % BOOK_COL.length];
        var hh = 150 + ((r + k) % 3) * 14;
        game.draw.rect(bx, ry + 186 - hh, 30, hh, col);
        game.draw.rect(bx, ry + 186 - hh + 20, 30, 8, C.white, 0.8);
      }
    }
    // 収めた本と、次に入る空き(灯った側だけ光る)
    for (var s = 0; s < filled[sd]; s++) {
      var sp = slotPos(sd, s);
      game.draw.rect(sp.x - 20, sp.y - 92, 40, 168, C.white);
      game.draw.rect(sp.x - 16, sp.y - 88, 32, 160, BOOK_COL[(s * 2 + (sd > 0 ? 1 : 0)) % BOOK_COL.length]);
    }
    if (filled[sd] < 10) {
      var np = slotPos(sd, filled[sd]);
      game.draw.rect(np.x - 20, np.y - 92, 40, 168, lit ? C.yel : '#5a3018', lit ? 0.6 + Math.sin(t * 12) * 0.3 : 0.8);
    }
    // ランプ(灯った側が光る)
    var lx = x0 + CASE_W / 2;
    game.draw.circle(lx, CASE_TOP - 50, 40, C.white);
    game.draw.circle(lx, CASE_TOP - 50, 32, lit ? C.yel : C.dim);
    if (lit) {
      star(lx - 70, CASE_TOP - 70 + Math.sin(t * 8) * 6, 6, 1);
      star(lx + 72, CASE_TOP - 40 + Math.cos(t * 8) * 6, 5, 1);
    }
    if (bounceT > 0 && bounceSide === sd) {
      var ex = CX + sd * EDGE;
      game.draw.rect(ex - 10, COUNTER_Y - 140, 20, 280, C.white, bounceT * 3);
    }
  }

  function drawShop() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.55, C.bg1], [1, C.bg2]]);
    // 背景の光の柱(ゆっくり流れる)
    for (var i = 0; i < 5; i++) {
      var px = ((i * 260 + t * 40) % (W + 300)) - 150;
      game.draw.rect(px, 230, 90, H - 230, C.white, 0.35);
    }
    for (var s = 0; s < 8; s++) star((s * 157 + 60) % W, 260 + ((s * 233) % 260) + Math.sin(t * 2 + s) * 10, 4, 0.6 + Math.sin(t * 3 + s) * 0.3);
    var lit = litSide();
    drawCase(-1, lit === -1);
    drawCase(1, lit === 1);
    // 柱時計: 振り子が拍ごとに端へ振れる。加速の予告で光って「»」
    var ann = running ? announceOn() : 0;
    var cy = 330;
    if (ann) game.draw.circle(CX, cy, 120 + beatPulse * 20, C.yel, 0.5);
    game.draw.circle(CX, cy, 84, C.white);
    game.draw.circle(CX, cy, 74, ann ? C.pink : C.blue);
    game.draw.circle(CX, cy, 62, C.white);
    var b0 = Math.max(0, beatN), f = running ? Math.max(0, Math.min(1, (songT - bt(b0)) / (bt(b0 + 1) - bt(b0)))) : 0.5;
    var th = 0.5 * (b0 % 2 === 0 ? 1 : -1) * Math.cos(Math.PI * f);
    var stg = stageOf(Math.max(0, beatN));
    game.draw.line(CX, cy, CX + Math.sin(stg * 2.1 + 0.5) * 40, cy - Math.cos(stg * 2.1 + 0.5) * 40, C.ink, 8);
    game.draw.line(CX, cy, CX + 50, cy, C.ink, 5);
    var pxe = CX + Math.sin(th) * 150, pye = cy + 40 + Math.cos(th) * 150;
    game.draw.line(CX, cy + 40, pxe, pye, C.ink, 6);
    game.draw.circle(pxe, pye, 24 + beatPulse * 6, C.yel);
    game.draw.circle(pxe, pye, 14, C.white);
    if (ann) popTxt('»', CX + 150, cy, 90, C.pink);
    for (var p = 0; p < BPMS.length; p++) {
      game.draw.circle(CX - 50 + p * 50, cy + 110, 16, C.white);
      game.draw.circle(CX - 50 + p * 50, cy + 110, 11, p <= stg ? C.pink : C.dim);
    }
    // 投げ込み口
    game.draw.rect(CX - 110, DROP_Y - 40, 220, 50, C.white);
    game.draw.rect(CX - 98, DROP_Y - 30, 196, 30, C.ink);
    // 店主(灯った側を向いて腕を伸ばす)
    var bob = -beatPulse * 10 + Math.sin(t * 2.4) * 4;
    var keepTurn = lit !== 0 ? lit : 1;
    game.draw.sprite(grab ? KEEP_B : KEEP_A, KEEP_PAL, CX, 1130 + bob, 16, { anchor: 'center', flipX: keepTurn < 0 });
    // 帳場
    game.draw.rect(CX - 230, COUNTER_Y + 80, 460, 30, C.white);
    game.draw.rect(CX - 222, COUNTER_Y + 86, 444, 260, C.wood);
    game.draw.rect(CX - 222, COUNTER_Y + 86, 444, 22, C.yel);
    for (var k = 0; k < 4; k++) game.draw.rect(CX - 200 + k * 110, COUNTER_Y + 140, 70, 160, C.woodD);
    // 縁の線と縮む輪(灯った側。次の拍の頭で閉じる)
    var bk = books[cur];
    for (var sd = -1; sd <= 1; sd += 2) {
      var ex = CX + sd * EDGE;
      game.draw.line(ex, COUNTER_Y - 150, ex, COUNTER_Y + 80, lit === sd ? C.pink : C.dim, lit === sd ? 8 : 4);
    }
    if (bk && lit !== 0 && (bk.st === 'counter' || bk.st === 'drag' || bk.st === 'back' || bk.st === 'drop')) {
      var rem = bt(bk.T) - songT, span = bt(bk.T) - bt(bk.L - 1);
      if (rem > -0.05) {
        var rr = 46 + Math.max(0, rem / span) * 220;
        var ex2 = CX + lit * EDGE;
        for (var d = 0; d < 20; d++) {
          var a0 = d / 20 * Math.PI * 2, a1 = (d + 1) / 20 * Math.PI * 2;
          game.draw.line(ex2 + Math.cos(a0) * rr, COUNTER_Y + Math.sin(a0) * rr, ex2 + Math.cos(a1) * rr, COUNTER_Y + Math.sin(a1) * rr, C.pink, 6);
        }
        game.draw.circle(ex2, COUNTER_Y, 40, C.white, 0.6);
      }
    }
  }

  function drawBooks() {
    for (var i = 0; i < books.length; i++) {
      var b = books[i];
      if (b.st === 'drop' || b.st === 'counter' || b.st === 'drag' || b.st === 'back' || b.st === 'fall') {
        drawBook(b.x, b.y, (b.st === 'fall' && flashBad > 0) ? C.white : b.col, b.pat, b.st === 'drag' ? 1.08 : (b.st === 'fall' && flashBad > 0 ? 1.2 : 1));
      } else if (b.st === 'fly') {
        var sp = slotPos(b.side, b.slot), u = Math.min(1, b.ft / 0.3);
        drawBook(b.fx + (sp.x - b.fx) * u, b.fy + (sp.y - b.fy) * u, b.col, b.pat, 1 - u * 0.65);
      }
    }
  }

  function drawScene() {
    drawShop();
    drawBooks();
    if (judgeT > 0) popTxt(judgeW, CX, 960, judgeW === 'MISS' ? 72 : 80, judgeW === 'MISS' ? C.bad : (judgeW === 'PERFECT' ? C.pink : C.blue));
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 226, C.white, 0.7);
    popTxt('SCORE ' + score, 50, 76, 50, C.pink, 'left');
    popTxt('BEST ' + prevBest, 50, 140, 30, C.blue, 'left');
    popTxt(combo + ' COMBO', W - 50, 76, 42, C.blue, 'right');
    popTxt(shelvedN + ' / ' + books.length, W - 50, 140, 34, C.pink, 'right');
    for (var i = 0; i < MISS_LIMIT; i++) game.draw.circle(W / 2 - 75 + i * 50, 140, 15, i < misses ? C.bad : C.green);
    var progress = Math.max(0, Math.min(1, songT / bt(endBeat)));
    game.draw.rect(50, 196, W - 100, 12, C.dim);
    game.draw.rect(50, 196, (W - 100) * progress, 12, C.pink);
  }

  // ---- ATTRACT: 実ロジックで 1冊目は拍ぴったり、2冊目は早すぎて弾かれ押し直して収め、3冊目は灯っていない側へ入れてMISS ----
  var demo = { t: 0, plan: null, k: 0, x: CX, y: 1560, press: false, holdT: 0 };
  var DEMO_LEN = 9 * (60 / BPMS[0]) + 1.2;
  function demoPlan() {
    var p = [];
    var b0 = bt(DEMO_LAND[0]), t0 = bt(DEMO_LAND[0] + 1);
    p.push({ bi: 0, g: b0 + 0.08, c: t0, dir: -1 });
    var b1 = bt(DEMO_LAND[1]), t1 = bt(DEMO_LAND[1] + 1);
    p.push({ bi: 1, g: b1 + 0.05, c: b1 + 0.3, dir: 1 });
    p.push({ bi: 1, g: b1 + 0.42, c: t1, dir: 1 });
    var b2 = bt(DEMO_LAND[2]), t2 = bt(DEMO_LAND[2] + 1);
    p.push({ bi: 2, g: b2 + 0.08, c: t2, dir: 1 });
    return p;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.plan = demoPlan(); demo.k = 0; demo.press = false; demo.x = CX + 40; demo.y = 1560; }
    tick(dt);
    if (hitStop > 0) return;
    var a = demo.plan[demo.k];
    if (!a) { demo.press = false; demo.x += (CX + 40 - demo.x) * Math.min(1, dt * 6); demo.y += (1560 - demo.y) * Math.min(1, dt * 6); return; }
    if (!demo.press) {
      demo.x += (CX + 30 - demo.x) * Math.min(1, dt * 10); demo.y += (COUNTER_Y + 40 - demo.y) * Math.min(1, dt * 10);
      if (songT >= a.g && books[a.bi] && cur === a.bi) {
        demo.x = CX + 30; demo.y = COUNTER_Y + 40;
        if (grabAt(demo.x, demo.y)) demo.press = true;
      } else if (cur > a.bi) demo.k++;
      return;
    }
    var u = (songT - a.g) / (a.c - a.g);
    demo.x = CX + 30 + a.dir * (EDGE + 4) * u;
    var r = dragTo(demo.x, demo.y);
    if (r !== 'none' || !grab) { letGo(); demo.press = false; demo.k++; }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 3.5);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 15 });
      game.draw.rect(0, 0, W, 226, C.white, 0.7);
      popTxt(GAME_TITLE, W / 2, 96, 84 + Math.sin(t * 3) * 3, C.pink);
      popTxt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 36, C.blue);
      if (Math.floor(t * 2) % 2 === 0) popTxt('► 100円 投入 ◄', W / 2, H * 0.47, 54, C.pink);
      else popTxt('TAP TO START', W / 2, H * 0.47, 48, C.blue);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      game.draw.rect(80, H * 0.28, W - 160, H * 0.36, C.white, 0.94);
      game.draw.rect(80, H * 0.28, W - 160, 14, won ? C.yel : C.bad);
      popTxt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.33, 96, won ? C.pink : C.bad);
      popTxt('SCORE ' + score, W / 2, H * 0.39, 58, C.ink);
      popTxt(shelvedN + ' / ' + books.length, W / 2, H * 0.435, 52, C.blue);
      popTxt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.48, 34, C.ink);
      popTxt(maxCombo + ' COMBO  ' + BPMS[stageOf(Math.max(0, beatN))], W / 2, H * 0.515, 36, C.ink);
      if (won && score > prevBest) popTxt('NEW RECORD', W / 2, H * 0.56, 50, C.pink);
      else popTxt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.56, 40, C.blue);
      if (!won) popTxt('あと' + Math.max(1, books.length - cur) + '冊', W / 2, H * 0.25, 60, C.bad);
      if (Math.floor(t * 2) % 2 === 0) popTxt('TAP TO CONTINUE', W / 2, H * 0.605, 34, C.ink);
      if (!endSent) {
        endSent = true;
        var stats = { score: score, shelved: shelvedN, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, bpm: BPMS[stageOf(Math.max(0, beatN))] };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (hitStop > 0) hitStop -= dt;
      if (outroT <= 0) state = S.RESULT;
    } else {
      tick(dt);
    }

    drawScene();
    drawHud();
    if (songT < -0.3) popTxt('READY?', W / 2, 820, 110, C.blue);
    else if (songT < 0.15 && !over) popTxt('GO!', W / 2, 820, 120, C.pink);
    if (over) popTxt(won ? 'FINISH' : 'GAME OVER', W / 2, 820, 100, won ? C.pink : C.bad);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
