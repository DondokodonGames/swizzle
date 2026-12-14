// K-3DS-0001v3-antique-stall-newcomer.js
// 骨董市の新顔さがし — 三拍子の1小節ごとに風呂敷がござの品をさっと覆い、開くと品が一つ増えている。新しく混ざった一つを見つけ、次の一拍目の頭でタップする
// 操作: ござの品(3列×4段)を押して選ぶ(押した瞬間で判定)。1小節=3拍: 一拍目の頭が判定の拍→直後に風呂敷が覆う→二拍目の頭で開くと新しい品が一つ混ざっている→三拍目→次の一拍目の頭で新しい品を押す。右上の鈴の点線の輪が縮みきる時が一拍目。拍の頭からのずれでPERFECT/GOOD。前からあった品・空いた所・拍外れ・見逃しはMISS(正解の品が光って見せる)。一拍目の少し前より早い押しは品が揺れるだけで罰なし。4小節目からは風が吹いて(日除けがはためき口笛の音で0.6秒前に予告)覆うたびに品の並びが入れ替わり、7小節目からは前からある品と形が同じで色違いの品が混ざる
// 終わり: 8回(104BPM・3拍子・8小節+1拍・約14秒)を通してMISS 2回以内ならCLEAR(判定点+連続ボーナス)。MISS 3回でGAME OVER
// @mechanic: spot
// @theme: antique_stall_newcomer_waltz
// 世界観: 晴れた日の骨董市の露店で、店番の子がござに並んだ古道具に風呂敷をかけ直すたびに新しく加わる一品を、楽隊の三拍子に乗って見つけ出し値札の鈴を鳴らす
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・見つけた数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: 2000s ARCADE POP
// @art-direction: wood

(function (game) {
  var STYLE = { bg: ['#fff4fb', '#bfe6ff'], main: ['#ff3a5a', '#3a7aff', '#ffcc00'], accent: ['#ffffff', '#2ad06a'] };
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s ARCADE POP: 白〜パステルの明るい背景、原色+白縁、光の柱と星の物量
  var C = {
    sky0: STYLE.bg[0], sky1: '#ffd6ee', sky2: STYLE.bg[1], red: STYLE.main[0], blue: STYLE.main[1], yellow: STYLE.main[2],
    white: STYLE.accent[0], green: STYLE.accent[1], ink: '#2a1a3a', mat: '#e8c878', matD: '#c8a050', cloth: '#9a5aff', clothD: '#6a3ad0',
    pink: '#ff7ac0', good: '#2ad06a', bad: '#ff3a5a', ground: '#ffe6b0', groundD: '#f0c890'
  };

  var TITLE = 'STALL WALTZ';
  var BPM = 104;
  var SPB = 60 / BPM;              // 1拍 約0.577秒
  var BAR = 3 * SPB;               // 3拍子の1小節 約1.73秒
  var ROUNDS = 8;
  var START_ITEMS = 3;
  var SHUF_FROM = 3, LOOK_FROM = 6;
  var COVER_IN = 0.13, COVER_SHUT = 0.25, COVER_OUT = SPB - 0.12;
  var PERFECT_W = 0.06, GOOD_W = 0.12, NEAR_W = 0.24;
  var MAX_MISS = 3;
  var HIT_STOP = 0.36;
  var LEAD = 0.06;
  var TIME_LIMIT = 14.2;           // 8小節+1拍 ≈ 13.9秒。放置でも READY 0.8 + 14.2 + 余韻 1.7 = 16.7秒で終わる
  var COLS = 3, ROWS = 4;
  var MAT_X = 120, MAT_Y = 690, CW = 280, CH = 196;
  var KEEP_X = 540, KEEP_Y = 588, BELL_X = 860, BELL_Y = 590;

  // 伴奏(オリジナルのワルツ): 旋律 + ベースの「ズン・チャッ・チャッ」
  var MEL = [
    [['G4', 1], ['B4', 1], ['D5', 1]], [['E5', 2], ['D5', 1]], [['C5', 1], ['E5', 1], ['G5', 1]], [['F5', 2], ['E5', 1]],
    [['D5', 1], ['F5', 1], ['A5', 1]], [['G5', 1.5], ['F5', 0.5], ['E5', 1]], [['D5', 1], ['C5', 1], ['B4', 1]], [['C5', 3]]
  ];
  var OOM = [['G2', 'B3', 'D4'], ['C3', 'E4', 'G4'], ['C3', 'E4', 'G4'], ['F2', 'A3', 'C4'], ['D3', 'F3', 'A3'], ['G2', 'B3', 'D4'], ['G2', 'B3', 'F4'], ['C3', 'E4', 'G4']];

  // ---- 品のスプライト(10x10)。a=地色 b=影/台 c=模様 w=照り ----
  var SPR = [
    ['..........', '.aaaaaaaa.', '.awaaaaaa.', '.aaaacaaa.', '.aaacccaa.', '.aaaacaaa.', '.aaaaaaaa.', '..aaaaaa..', '...bbbb...', '..bbbbbb..'],
    ['...cccc...', '....aa....', '...aaaa...', '..aaaaaa..', '.awaaaaaa.', '.aacccaaa.', '.aacccaaa.', '..aaaaaa..', '...aaaa...', '..bbbbbb..'],
    ['...bbbb...', '..b....b..', '..b.cc.b..', '..aaaaaa..', '.awaaaaaac', 'aaaaaaaac.', 'aaaaaaaac.', 'aaaaaaaa..', '.aaaaaa...', '..bbbb....'],
    ['...bbbb...', '..bwwwwb..', '.bwwwcwwb.', '.bwwwcwwb.', '.bwwwccwb.', '.bwwwwwwb.', '..bwwwwb..', '...bbbb...', '..aaaaaa..', '.aaaaaaaa.'],
    ['....cc....', '...cwwc...', '...cwwc...', '..aaaaaa..', '.awaaaaaa.', '..aaaaaa..', '....bb....', '....bb....', '...bbbb...', '..bbbbbb..'],
    ['.aaaaaaaa.', 'aaccaaccaa', 'aaaaaaaaaa', '.aaaaaaaa.', '..aaaaaa..', '...aaaa...', '....bb....', '....bb....', '....bb....', '...bbbb...'],
    ['....bb....', '...b..b...', '...aaaa...', '..awaaaa..', '..aaaaaa..', '.aaaaaaaa.', '.aaaaaaaa.', 'aaccccccaa', 'aaaaaaaaaa', '....cc....'],
    ['....bb....', '....bb....', '..aaaaaa..', '.awaaaaaa.', 'cccccccccc', 'aaaaaaaaaa', '.cccccccc.', '..aaaaaa..', '....aa....', '....bb....'],
    ['..bbbbbb..', '.bwwwwccb.', '.bwwwccwb.', '.bwwccwwb.', '.bwwwwwwb.', '..bbbbbb..', '....aa....', '....aa....', '....aa....', '...aaaa...'],
    ['...bbbb...', '..aaaaaa..', '.aaaaaaaa.', 'aawaaaaaaa', 'aaaccccaaa', 'aaaaaaaaaa', 'aaaccccaaa', '.aaaaaaaa.', '..aaaaaa..', '...bbbb...']
  ];
  // [地色の通常, 色違い] 形は同じで色だけ違う
  var PALS = [
    [{ a: '#3a7aff', b: '#1a3a9a', c: '#ffffff', w: '#bfe0ff' }, { a: '#ff4a4a', b: '#a01a2a', c: '#ffffff', w: '#ffd0d0' }],
    [{ a: '#ffcc00', b: '#c07a00', c: '#ff3a6a', w: '#fff6b0' }, { a: '#2ad06a', b: '#0a7a3a', c: '#ff3a6a', w: '#c0ffd0' }],
    [{ a: '#4a4a5e', b: '#22222e', c: '#ff8a1a', w: '#a0a0b8' }, { a: '#c06a2a', b: '#6a3010', c: '#3a7aff', w: '#ffc890' }],
    [{ a: '#c05a1a', b: '#7a2a0a', c: '#1a1a2a', w: '#ffffff' }, { a: '#3a7aff', b: '#1a3a9a', c: '#1a1a2a', w: '#ffffff' }],
    [{ a: '#2ac0a0', b: '#0a6a5a', c: '#ff6a1a', w: '#ffe680' }, { a: '#ff5ab0', b: '#9a2a6a', c: '#ff6a1a', w: '#ffe680' }],
    [{ a: '#ff5ab0', b: '#7a2a1a', c: '#ffe600', w: '#ffffff' }, { a: '#7a5aff', b: '#3a2a8a', c: '#ffe600', w: '#ffffff' }],
    [{ a: '#ffd000', b: '#a06a00', c: '#ff3a3a', w: '#ffffff' }, { a: '#b8bcd0', b: '#60647a', c: '#3a7aff', w: '#ffffff' }],
    [{ a: '#ff3a3a', b: '#7a3a1a', c: '#ffe600', w: '#ffffff' }, { a: '#3a7aff', b: '#7a3a1a', c: '#2ad06a', w: '#ffffff' }],
    [{ a: '#c07a2a', b: '#ff5ab0', c: '#ffffff', w: '#bfe8ff' }, { a: '#c07a2a', b: '#2ad06a', c: '#ffffff', w: '#bfe8ff' }],
    [{ a: '#7a5aff', b: '#3a2a8a', c: '#ffe600', w: '#d8d0ff' }, { a: '#ff8a1a', b: '#a04a0a', c: '#3a7aff', w: '#ffe0b0' }]
  ];
  var WPAL = { a: '#ffffff', b: '#ffffff', c: '#ffffff', w: '#ffffff' };
  var HPAL = { a: '#ffffff', b: '#ffe600', c: '#ffe600', w: '#ffffff' };

  // 店番の子(帽子とエプロン)
  var KEEP = [
    '...rrrrrr...', '..rrwrrrrr..', '.RRRRRRRRRR.', '..hsssssSh..', '..sesssesS..', '..sssssssS..', '..sspmmpsS..',
    '...sssssS...', '....sSSs....', '..aaaaaaaa..', '.ttaaaaaatt.', 'tttaaaaaattt', 'tttaaccaattt', 'tttaaaaaattt'
  ];
  var KEEP_HAPPY = KEEP.slice(0, 6).concat(['..sspoopsS..']).concat(KEEP.slice(7));
  var KEEP_OOPS = KEEP.slice(0, 4).concat(['..seesseeS..', '..sssssssS..', '..sssoossS..']).concat(KEEP.slice(7));
  var KEEP_PAL = { r: '#ff3a3a', w: '#ffffff', R: '#c01a2a', h: '#4a2a1a', s: '#ffd8b0', S: '#e0a878', e: '#1a1a2a', p: '#ff9ab0', m: '#c03a3a', o: '#7a1a1a', t: '#3a7aff', a: '#ffe680', c: '#ff8a1a' };
  var KEEP_W = {};
  for (var kk in KEEP_PAL) KEEP_W[kk] = '#ffffff';
  var CAT = ['.k.....k..', '.kk...kk..', '.kkkkkkk..', '.kekkkekk.', '.kkkpkkkkt', '..kkkkkkt.', '..kkkkkkk.', '..kk..kk..'];
  var CAT_B = CAT.slice(0, 4).concat(['.kkkpkkkk.', '..kkkkkkkt', '..kkkkkkkt']).concat(CAT.slice(7));

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, rounds, shufFrom, lookFrom, order, nextBase, twin, items, target, nextChange, gustBar;
  var running, songT, beatN, schedBar, readyT, beatPulse, popT, bellT, gustT, endT;
  var stopT, stopItem, showT, showItem, oopsT, happyT, judgeW, judgeT, judgeX, judgeY, pillarX, pillarT, results;
  var score, perfects, goods, misses, found, combo, maxCombo, over, won, outroT, prevBest, milestone;

  function slotXY(s) { return { x: MAT_X + (s % COLS) * CW + CW / 2, y: MAT_Y + Math.floor(s / COLS) * CH + CH / 2 }; }
  function rint(n) { return Math.min(n - 1, Math.floor(game.random(0, n))); }
  function perm(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(i);
    for (var j = n - 1; j > 0; j--) { var k = rint(j + 1); var tmp = a[j]; a[j] = a[k]; a[k] = tmp; }
    return a;
  }
  function itemAt(slot) {
    for (var i = 0; i < items.length; i++) if (items[i].slot === slot) return items[i];
    return null;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    rounds = demoMode ? 3 : ROUNDS;
    shufFrom = demoMode ? 2 : SHUF_FROM;
    lookFrom = demoMode ? 99 : LOOK_FROM;
    order = perm(SPR.length); nextBase = 0; twin = {};
    items = [];
    var sl = perm(COLS * ROWS);
    for (var i = 0; i < START_ITEMS; i++) items.push({ spr: order[nextBase++], pal: 0, slot: sl[i], wob: 0 });
    target = null; nextChange = 0; gustBar = shufFrom;
    endT = rounds * BAR;
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; popT = 0; bellT = 0; gustT = 0;
    stopT = 0; stopItem = null; showT = 0; showItem = null; oopsT = 0; happyT = 0;
    judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = 700; pillarX = W / 2; pillarT = 0;
    results = [];
    score = 0; perfects = 0; goods = 0; misses = 0; found = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b > rounds) return;
    var m = b === rounds ? [['C5', 1], ['G5', 0.5], ['C6', 1.5]] : MEL[b % 8];
    var o = OOM[b === rounds ? 7 : b % 8];
    game.audio.melody(m, { tempo: BPM, wave: 'triangle', volume: 0.085, bass: [[o[0], 1], [o[1], 1], [o[2], 1]], bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本だけ。3拍子)。ヒットストップ中も止めない ----
  function onBeat(n) {
    beatPulse = 1;
    var inBar = n % 3, b = Math.floor(n / 3);
    if (b > rounds || over) return;
    if (inBar === 0) { bellT = 0.25; sfx(1319, 0.08, { wave: 'triangle', volume: 0.06 }); }
    else if (inBar === 1 && b < rounds) { popT = 0.2; sfx(880, 0.05, { wave: 'square', volume: 0.04 }); }
    else sfx(1568, 0.03, { wave: 'square', volume: 0.025 });
  }

  // 風呂敷が閉じきった瞬間に一品足す(4小節目からは並びも入れ替える)
  function change(b) {
    var stage = b >= lookFrom ? 2 : b >= shufFrom ? 1 : 0;
    var it = null;
    if (stage === 2) {
      var cand = [];
      for (var i = 0; i < items.length; i++) if (items[i].pal === 0 && !twin[items[i].spr]) cand.push(items[i]);
      if (cand.length) { var src = cand[rint(cand.length)]; twin[src.spr] = true; it = { spr: src.spr, pal: 1, wob: 0 }; }
    }
    if (!it) it = { spr: order[Math.min(SPR.length - 1, nextBase++)], pal: 0, wob: 0 };
    if (stage >= 1) {
      var sl = perm(COLS * ROWS);
      for (var j = 0; j < items.length; j++) items[j].slot = sl[j];
      it.slot = sl[items.length];
    } else {
      var empty = [];
      for (var s = 0; s < COLS * ROWS; s++) if (!itemAt(s)) empty.push(s);
      it.slot = empty[rint(empty.length)];
    }
    items.push(it);
    target = { item: it, t: (b + 1) * BAR, res: '', round: b };
    sfx(220, 0.1, { wave: 'sawtooth', volume: 0.03, slide: -80 });
  }

  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar <= rounds && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    if (nextChange < rounds && songT >= nextChange * BAR + COVER_SHUT) { change(nextChange); nextChange++; }
    // 風の予告(入れ替えのある覆いの0.62秒前): 日除けがはためき口笛が上がる
    if (gustBar < rounds && songT >= gustBar * BAR + COVER_IN - 0.62) {
      gustT = 0.62; gustBar++;
      sfx(900, 0.45, { wave: 'triangle', volume: 0.05, slide: 700 });
    }
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = x; judgeY = y; }

  function hit(perfect, it) {
    var p = slotXY(it.slot);
    found++; combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 150 + combo * 20 : 80 + combo * 10;
    results.push('ok');
    happyT = 0.5; pillarX = p.x; pillarT = 0.5;
    say(perfect ? 'PERFECT' : 'GOOD', p.x, p.y - 110);
    game.fx.burst(p.x, p.y, { color: perfect ? C.yellow : C.pink, count: perfect ? 14 : 8, speed: 320 });
    if (!demoMode) {
      game.feedback.good(p.x, p.y - 40, { text: null, color: C.yellow, count: 6, volume: 0.1 });
      sfx(1568, 0.06, { wave: 'square', volume: 0.05 });
    }
    if (!demoMode && !milestone && found >= 4) {
      milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup(found + ' / ' + rounds, W / 2, 640, { color: C.red, size: 76 });
    }
  }
  function missAt(it, x, y) {
    misses++; combo = 0;
    results.push('miss');
    stopT = HIT_STOP; stopItem = it; oopsT = 0.8;
    showT = 1.0; showItem = target ? target.item : null;
    say('MISS', x, y - 110);
    sfx(150, 0.18, { wave: 'sawtooth', volume: 0.08, slide: -60 });
  }

  // ---- 品を選ぶ(入力の本体。ゴーストも同じ関数を呼ぶ) ----
  function pick(slot) {
    if (!running || over) return 'none';
    var it = itemAt(slot), p = slotXY(slot);
    if (it) it.wob = 0.25;
    var tg = target && !target.res ? target : null;
    if (!tg || songT < tg.t - NEAR_W) { sfx(620, 0.03, { wave: 'triangle', volume: 0.04 }); return 'free'; }
    var off = Math.abs(songT - tg.t);
    if (it && it === tg.item && off <= GOOD_W) { tg.res = 'ok'; hit(off <= PERFECT_W, it); return 'ok'; }
    tg.res = 'miss';
    missAt(it, p.x, p.y);
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.7;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 120;
      game.audio.play('se_success', 0.55);
      game.fx.flash('#ffffff', 0.25);
      for (var i = 0; i < 8; i++) game.fx.burst(game.random(140, 940), game.random(700, 1400), { color: [C.red, C.blue, C.yellow, C.green][i % 4], count: 18, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (popT > 0) popT -= dt;
    if (bellT > 0) bellT -= dt;
    if (gustT > 0) gustT -= dt;
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (happyT > 0) happyT -= dt;
    if (pillarT > 0) pillarT -= dt;
    if (showT > 0) showT -= dt;
    for (var i = 0; i < items.length; i++) if (items[i].wob > 0) items[i].wob -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var p = stopItem ? slotXY(stopItem.slot) : { x: W / 2, y: 1000 };
        if (!demoMode) game.feedback.bad(p.x, p.y, { text: null, shake: 8 });
        else game.fx.shake(5, 0.15);
        stopItem = null;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    // 見逃し
    if (target && !target.res && songT > target.t + GOOD_W) {
      target.res = 'miss';
      var q = slotXY(target.item.slot);
      missAt(target.item, q.x, q.y);
    }
    if (!demoMode && songT >= endT + 0.3) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT + 0.6) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, sz * 0.06);
    game.draw.text(str, x - o, y, { size: sz, color: C.white, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: C.white, bold: true, align: a });
    game.draw.text(str, x, y - o, { size: sz, color: C.white, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: C.white, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function wsprite(art, pal, wpal, x, y, px, opts) {
    var o = Math.max(4, px * 0.4);
    game.draw.sprite(art, wpal, x - o, y, px, opts);
    game.draw.sprite(art, wpal, x + o, y, px, opts);
    game.draw.sprite(art, wpal, x, y - o, px, opts);
    game.draw.sprite(art, wpal, x, y + o, px, opts);
    game.draw.sprite(art, pal, x, y, px, opts);
  }
  function popRect(x, y, w, h, col) {
    game.draw.rect(x - 6, y - 6, w + 12, h + 12, C.white);
    game.draw.rect(x, y, w, h, col);
  }

  function drawStall() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.sky2], [0.3, C.sky1], [0.62, C.sky0], [0.78, C.ground], [1, C.groundD]]);
    // 光の柱(常時ゆっくり流れる)
    for (var i = 0; i < 5; i++) {
      var x = ((i * 260 + t * 60) % 1300) - 110;
      game.draw.rect(x, 230, 70, 1250, C.white, 0.18);
    }
    // 星のきらめき
    for (var s = 0; s < 12; s++) {
      var a = 0.3 + 0.7 * Math.abs(Math.sin(t * 2.3 + s * 1.7));
      var sx = 40 + (s * 97) % 1000, sy = 250 + (s * 151) % 400;
      game.draw.rect(sx - 2, sy - 10, 4, 20, C.white, a);
      game.draw.rect(sx - 10, sy - 2, 20, 4, C.white, a);
    }
    // 遠景: 隣の露店の屋根
    popRect(-20, 520, 200, 60, C.blue);
    popRect(900, 500, 200, 60, C.green);
    // 日除け(風の予告ではためく)
    var flap = gustT > 0 ? Math.sin(t * 40) * 14 : Math.sin(t * 2) * 3;
    for (var k = 0; k < 9; k++) {
      var sx2 = 30 + k * 115;
      game.draw.rect(sx2, 236, 115, 120 + (k % 2 ? flap : -flap), k % 2 ? C.white : C.red);
    }
    game.draw.rect(30, 230, 1020, 12, C.white);
    // 拍の提灯(1・2・3拍目。一拍目は大きい)
    var inBar = beatN >= 0 ? beatN % 3 : -1;
    for (var l = 0; l < 3; l++) {
      var lx = 330 + l * 210, ly = 420, r = l === 0 ? 46 : 34;
      var on = running && inBar === l;
      game.draw.line(lx, 360, lx, ly - r, C.ink, 4);
      game.draw.circle(lx, ly, r + 6 + (on ? beatPulse * 10 : 0), C.white);
      game.draw.circle(lx, ly, r + (on ? beatPulse * 10 : 0), on ? C.yellow : l === 0 ? C.red : C.pink);
      game.draw.rect(lx - r * 0.6, ly - 3, r * 1.2, 6, C.white, 0.6);
    }
    // 風の筋
    if (gustT > 0) {
      for (var g = 0; g < 7; g++) {
        var gx = ((1 - gustT / 0.62) * 1400 + g * 170) % 1300 - 120;
        game.draw.rect(gx, 500 + g * 130, 220, 8, C.white, 0.8);
      }
    }
  }

  function drawKeeper() {
    var t = game.time.elapsed;
    var sway = Math.sin(((songT % BAR) / BAR) * Math.PI * 2) * 10;
    var art = oopsT > 0 ? KEEP_OOPS : happyT > 0 ? KEEP_HAPPY : KEEP;
    var bob = stopT > 0 ? 0 : beatPulse * 8;
    wsprite(art, KEEP_PAL, KEEP_W, KEEP_X + sway, KEEP_Y - bob, 12, { anchor: 'center' });
    // 手元の鈴と一拍目への輪(縮みきると一拍目の頭)
    var u = running ? ((songT % BAR) + BAR) % BAR / BAR : (t % 1);
    var r = 50 + (1 - u) * 130;
    var near = target && !target.res && running && Math.abs(songT - target.t) <= NEAR_W;
    for (var i = 0; i < 20; i++) {
      var a = i / 20 * Math.PI * 2;
      game.draw.circle(BELL_X + Math.cos(a) * r, BELL_Y + Math.sin(a) * r, 8, near ? C.white : C.red);
    }
    var ring = bellT > 0 ? Math.sin(t * 50) * 8 : 0;
    wsprite(SPR[6], PALS[6][0], WPAL, BELL_X + ring, BELL_Y, 7, { anchor: 'center' });
    game.draw.line(KEEP_X + 70 + sway, KEEP_Y + 30, BELL_X - 30, BELL_Y + 20, C.ink, 14);
    game.draw.line(KEEP_X + 70 + sway, KEEP_Y + 30, BELL_X - 30, BELL_Y + 20, '#ffd8b0', 8);
  }

  function coverRange() {
    if (!running || songT < 0) return null;
    var b = Math.floor(songT / BAR), tb = songT - b * BAR;
    if (b >= rounds || tb < COVER_IN || tb > SPB) return null;
    var full = MAT_X + COLS * CW + 50, left = MAT_X - 50;
    if (tb < COVER_SHUT) { var k = (tb - COVER_IN) / (COVER_SHUT - COVER_IN); return [left, left + (full - left) * k]; }
    if (tb < COVER_OUT) return [left, full];
    var k2 = (tb - COVER_OUT) / (SPB - COVER_OUT);
    return [left + (full - left) * k2, full];
  }

  function drawMat() {
    var t = game.time.elapsed;
    popRect(MAT_X - 30, MAT_Y - 30, COLS * CW + 60, ROWS * CH + 60, C.mat);
    for (var st = 0; st < ROWS * 4; st++) game.draw.rect(MAT_X - 30, MAT_Y - 30 + st * (ROWS * CH + 60) / (ROWS * 4), COLS * CW + 60, 6, C.matD, 0.5);
    // 三拍子の列の光(1拍目=左の列、2拍目=中、3拍目=右)
    var inBar = running && beatN >= 0 ? beatN % 3 : -1;
    if (inBar >= 0) game.draw.rect(MAT_X + inBar * CW, MAT_Y, CW, ROWS * CH, C.white, 0.12 + beatPulse * 0.2);
    for (var c = 1; c < COLS; c++) game.draw.rect(MAT_X + c * CW - 2, MAT_Y, 4, ROWS * CH, C.matD);
    // 光の柱(見つけた品)
    if (pillarT > 0) game.draw.rect(pillarX - 90, 230, 180, MAT_Y + ROWS * CH - 230, C.yellow, pillarT * 0.7);
    var cov = coverRange();
    for (var i = 0; i < items.length; i++) {
      var it = items[i], p = slotXY(it.slot);
      var hitNow = stopT > 0 && stopItem === it;
      var showing = showT > 0 && showItem === it && Math.floor(showT * 10) % 2 === 0;
      var bob = popT > 0 ? popT * 60 : 0;
      var wob = it.wob > 0 ? Math.sin(it.wob * 60) * 10 : 0;
      var px = hitNow ? 16 : 13;
      if (showing) game.draw.circle(p.x, p.y, 112, C.yellow, 0.8);
      game.draw.rect(p.x - 70, p.y + 62, 140, 14, C.matD);
      game.draw.line(p.x - 52, p.y + 74, p.x + 53, p.y + 74, '#9c735e', 4);
      wsprite(SPR[it.spr], hitNow ? WPAL : showing ? HPAL : PALS[it.spr][it.pal], WPAL, p.x + wob, p.y - bob, px, { anchor: 'center' });
    }
    // 風呂敷
    if (cov) {
      var x0 = cov[0], x1 = cov[1];
      popRect(x0, MAT_Y - 50, x1 - x0, ROWS * CH + 100, C.cloth);
      for (var d = 0; d < 40; d++) {
        var dx = MAT_X + (d % 5) * 190 + ((Math.floor(d / 5)) % 2) * 95, dy = MAT_Y + Math.floor(d / 5) * 110;
        if (dx > x0 + 30 && dx < x1 - 30) {
          game.draw.circle(dx, dy, 22, C.clothD);
          game.draw.circle(dx, dy, 10, C.cloth);
          game.draw.circle(dx - 3, dy - 3, 4, C.white);
        }
      }
      game.draw.circle(x1 - 10, MAT_Y - 40, 40, C.white);
      game.draw.circle(x1 - 10, MAT_Y - 40, 32, C.clothD);
    }
  }

  function drawGround() {
    var t = game.time.elapsed;
    // 8回の進み(見つけた=緑、MISS=赤、今=点滅)
    if (state === S.PLAYING && running && !over && target && !target.res && !coverRange()) {
      var accepting = Math.abs(songT - target.t) <= GOOD_W;
      txt(accepting ? '今、新しい品をタップ' : '増えた品を見つける', W / 2, 1540, 45, C.blue);
    }
    var n = rounds;
    for (var i = 0; i < n; i++) {
      var x = W / 2 - (n - 1) * 56 + i * 112, y = 1590;
      var r = results[i];
      var cur = !r && i === results.length && running;
      var col = r === 'ok' ? C.green : r === 'miss' ? C.bad : cur && Math.floor(t * 6) % 2 === 0 ? C.yellow : '#d8c8e8';
      popRect(x - 36, y - 24, 72, 48, col);
      game.draw.circle(x - 22, y, 7, C.white);
    }
    // 昼寝の猫(見つけるたびにしっぽを振る)
    var art = happyT > 0 || Math.floor(t * 1.2) % 2 === 0 ? CAT : CAT_B;
    wsprite(art, { k: '#ff9a3a', e: C.ink, p: C.pink, t: '#ff9a3a' }, { k: '#ffffff', e: '#ffffff', p: '#ffffff', t: '#ffffff' }, 160, 1760 - (happyT > 0 ? 20 : 0), 12, { anchor: 'center' });
    popRect(700, 1700, 300, 120, C.blue);
    popRect(720, 1650, 260, 50, C.yellow);
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#ff7ac0'], [1, '#ffb8d8']]);
    game.draw.rect(0, 222, W, 8, C.white);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 74, 52, C.red, 'left');
    txt('BEST ' + prevBest, 40, 140, 34, C.blue, 'left');
    txt(found + ' / ' + rounds, W - 40, 74, 50, C.blue, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.circle(W - 60 - m * 56, 150, 22, C.white);
      game.draw.circle(W - 60 - m * 56, 150, 16, m < MAX_MISS - misses ? C.red : '#c8b8d8');
    }
    if (combo >= 2) txt(combo + ' COMBO', W / 2, 200, 34, C.yellow);
  }

  function drawScene() {
    drawStall();
    drawKeeper();
    drawMat();
    drawGround();
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, 64, judgeW === 'MISS' ? C.bad : judgeW === 'PERFECT' ? C.red : C.blue);
  }

  // ---- ATTRACT: 3回実演。2回は拍の頭で新顔を当て、並びが入れ替わる3回目は前からの品を押してMISS ----
  var DEMO_CYC = 3 * BAR + 1.6;
  var DEMO_TRAP = 2;
  var demo = { t: 0, x: W / 2, y: 1000, p: 0, trap: -1 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.p = 0; demo.trap = -1; }
    var tg = target && !target.res ? target : null;
    var gx = W / 2 + Math.sin(demo.t * 1.7) * 300, gy = 1080 + Math.cos(demo.t * 1.3) * 260;
    if (tg && songT > tg.t - 0.5) {
      var sl = tg.item.slot;
      if (tg.round === DEMO_TRAP) {
        if (demo.trap < 0) for (var i = 0; i < items.length; i++) if (items[i] !== tg.item) { demo.trap = items[i].slot; break; }
        sl = demo.trap;
      }
      var p = slotXY(sl); gx = p.x; gy = p.y;
      if (songT >= tg.t) { pick(sl); demo.p = 0.18; }
    }
    demo.x += (gx - demo.x) * Math.min(1, dt * 10);
    demo.y += (gy - demo.y) * Math.min(1, dt * 10);
    if (demo.p > 0) demo.p -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var c = Math.floor((x - MAT_X) / CW), r = Math.floor((y - MAT_Y) / CH);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) { game.fx.burst(x, y, { color: C.white, count: 3, speed: 80 }); return; }
    var res = pick(r * COLS + c);
    if (res === 'free') game.fx.burst(x, y, { color: C.pink, count: 3, speed: 90 });
    else if (res === 'none') game.audio.tone(140, 0.04, { wave: 'square', volume: 0.03 });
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
      game.draw.hand(demo.x, demo.y + (demo.p > 0 ? 0 : -26), { press: demo.p > 0, scale: 14 });
      txt(TITLE, W / 2, 92 + Math.sin(t * 3) * 4, 92, C.red);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, C.blue);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 46, C.red);
      else txt('TAP TO START', W / 2, H * 0.975, 42, C.blue);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      popRect(90, H * 0.2, W - 180, H * 0.44, '#fff0f8');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 104, won ? C.green : C.bad);
      txt('SCORE ' + score, W / 2, H * 0.33, 64, C.red);
      txt(found + ' / ' + rounds, W / 2, H * 0.385, 56, C.blue);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.43, 34, C.ink);
      txt(maxCombo + ' COMBO', W / 2, H * 0.47, 40, C.yellow);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.53, 62, C.red);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.53, 44, C.blue);
      if (!won) txt('あと' + Math.max(1, rounds - results.length) + '回', W / 2, H * 0.59, 52, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.blue);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, found: found, total: rounds, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.05; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 1720, 120, C.red);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 1720, 110, won ? C.green : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
