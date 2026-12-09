// J-3DSDSDSTOP10-0005v2-booth-bird-tally.js
// 映写室の鳥影かぞえ — 試写の幕に一瞬ずつ映っては消える影の中から鳥の影だけを数え、映写が止まったら帳面に正の字を書いて判を押す
// 操作: 映写中は見て数えるだけ(帳面は閉じている)。映写が止まって帳面が開いたら、帳面をタップした回数だけ正の字の線が増え、消しゴムで1本消し、判子のタップで提出(社内メモ。画面には出さない)
// 終わり: 3巻の試写のうち2巻をぴったり当てればCLEAR。2巻外す/持ち時間(映写+記帳)切れでGAME OVER
// @mechanic: counting
// @theme: cinema_booth_bird_shadow_tally
// 世界観: 古い名画座の映写室で、映写技師の助手が、試写のスクリーンに一瞬ずつ映っては消える影の中から鳥の影が出た回数を数え、帳面に正の字で書き留めて老技師に判をもらう
// 残るもの: 正誤(CLEAR/GAME OVER) + ぴったり当てた巻数・記帳の速さのスコア
// スタイル: 70s MONO
// @art-direction: fabric

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s MONO: 黒地に白ドット、画面の帯ごとに単色のセロハン(上=琥珀/客席=白/映写室=水色/机=緑)
  var STYLE = { bg: ['#000000', '#141414'], main: ['#f4f4ee', '#ffb43c', '#58d8ff'], accent: ['#6cff7a', '#ff5a4a'] };
  var C = {
    black: STYLE.bg[0], dim: STYLE.bg[1], white: STYLE.main[0], amber: STYLE.main[1], cyan: STYLE.main[2],
    green: STYLE.accent[0], red: STYLE.accent[1], screen: '#e6e6dc', grey: '#6a6a66', cyanD: '#1d5a70', greenD: '#1f6a2c'
  };

  var GAME_TITLE = 'BIRD REEL';
  var TIME_LIMIT = 15;            // 映写+記帳の持ち時間(合計)
  var NEEDED = 2;
  var REELS = 3;
  var REEL_LEN = [2.0, 2.4, 2.8];
  var LEADER_T = 0.6, STOP_T = 0.4, REVEAL_T = 1.1;
  var SCR = { x: 150, y: 330, w: 780, h: 500 };
  var NOTE = { x: 210, y: 1490, w: 640, h: 330 };
  var ERASER = { x: 118, y: 1655, w: 120, h: 150 };
  var STAMP = { x: 958, y: 1655, r: 92 };
  var LENS = { x: 330, y: 1120 };
  var MAX_TALLY = 15;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var phase, ready, outro, ok, timeLeft, timeUp, reelN, sub, subT, reelT, ansT, items, answer, tally;
  var hits, misses, score, sumAns, lastOk, lastDiff, noteFlash, stampT, marks, halfShown, prevBest, clatterT;

  // 影絵(黒で幕に映る)。数えるのは鳥だけ
  var SH = {
    bird: [
      ['#...........#', '##.........##', '.##.......##.', '..###...###..', '...###.###...', '....#####....', '.....###.....', '......#......'],
      ['.............', '.............', '###.......###', '.####...####.', '...#######...', '....#####....', '.....###.....', '......#......']
    ],
    leaf: [['....##....', '...####...', '..######..', '.########.', '.########.', '..######..', '...####...', '....#.....', '.....#....']],
    moth: [['##.....##', '###...###', '####.####', '.#######.', '..#####..', '.###.###.', '##.....##']],
    bat: [['.....#.#.....', '#....###....#', '##..#####..##', '#############', '.###########.', '..#.#####.#..', '.....###.....']],
    plane: [['#...........', '####........', '.#######....', '..##########', '.#######....', '####........', '#...........']]
  };
  var SH_PAL = { '#': '#000000' };
  var BIRD_ICON = SH.bird[0];

  var OLD = [
    '...cccccc...', '..cccccccc..', 'cccccccccc..', '...ssssss...', '..skssss....', '.ssssssss...',
    '..mmmsss....', '...ssss.....', '..jjjjjjj...', '.jjjjjjjjj..', '.jjaaaajjj..', '.jjaaaajjj..', '.jjjjjjjjj..', '..jj...jj...'
  ];
  var OLD_UP = [
    '...cccccc...', '..cccccccc..', 'cccccccccc..', '...ssssss...', '..skssss..s.', '.ssssssss.s.',
    '..mmmsss..s.', '...ssss..aj.', '..jjjjjjjj..', '.jjjjjjjjj..', '.jjjjjjjjj..', '.jjjjjjjjj..', '.jjjjjjjjj..', '..jj...jj...'
  ];
  var OLD_PAL = { c: C.cyan, s: C.white, k: C.black, m: C.cyan, j: C.cyanD, a: C.white };
  var AIDE = [
    ['...hhhh...', '..hhhhhh..', '..hhhhhh.p', '..hhhhhh.p', '...ssss...', '.vvvvvvvv.', 'vvvvvvvvvv', 'vvvvvvvvvs', 'vvvvvvvvvs'],
    ['...hhhh...', '..hhhhhh..', '..hhhhhh.p', '..hhhhhh.p', '...ssss...', '.vvvvvvvv.', 'vvvvvvvvvv', 'vvvvvvvvv.', 'vvvvvvvvvs']
  ];
  var AIDE_PAL = { h: C.cyan, s: C.white, p: C.white, v: C.cyanD };

  // 正の字の5画(グループ中心からの相対座標)
  var SEI = [[-34, -34, 34, -34], [0, -34, 0, 34], [0, 0, 26, 0], [-22, 4, -22, 34], [-40, 34, 40, 34]];

  function label(s, x, y, sz, col, align) {
    game.draw.text(s, x + 4, y + 4, { size: sz, color: C.black, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function ring(x, y, r, col, w) {
    var n = 28;
    for (var i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      game.draw.line(x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r, col, w);
    }
  }

  function box(x, y, w, h, col, lw) {
    game.draw.line(x, y, x + w, y, col, lw); game.draw.line(x + w, y, x + w, y + h, col, lw);
    game.draw.line(x + w, y + h, x, y + h, col, lw); game.draw.line(x, y + h, x, y, col, lw);
  }

  // ── 1巻ぶんの影を組む(鳥+紛らわしい影)。3巻目は2つ同時に映る瞬間が混じる ──
  var DECOYS = [['leaf', 'leaf'], ['leaf', 'moth', 'bat'], ['bat', 'plane', 'moth', 'bat']];
  function buildReel(n, demoMode) {
    var len = REEL_LEN[n];
    var nb = demoMode ? [4, 5, 6][n] : [3, 5, 6][n] + Math.min(2, Math.floor(game.random(0, 3)));
    var kinds = [];
    for (var i = 0; i < nb; i++) kinds.push('bird');
    for (var d = 0; d < DECOYS[n].length; d++) kinds.push(DECOYS[n][d]);
    for (var k = kinds.length - 1; k > 0; k--) {
      var j = Math.min(k, Math.floor(game.random(0, k + 1)));
      var tmp = kinds[k]; kinds[k] = kinds[j]; kinds[j] = tmp;
    }
    var on0 = [0.28, 0.22, 0.18][n];
    var step = (len - on0 - 0.12) / Math.max(1, kinds.length - 1);
    var on = Math.min(on0, step - 0.03);
    items = [];
    for (var m = 0; m < kinds.length; m++) {
      items.push({
        kind: kinds[m], t0: Math.max(0.02, 0.06 + step * m + game.random(-0.02, 0.02)), on: on,
        x: game.random(SCR.x + 110, SCR.x + SCR.w - 110), y: game.random(SCR.y + 90, SCR.y + SCR.h - 120),
        flip: game.random(0, 1) < 0.5, seen: false
      });
    }
    if (n === 2) {
      for (var q = 3; q < items.length; q += 4) {
        items[q].t0 = items[q - 1].t0;
        if (Math.abs(items[q].x - items[q - 1].x) < 280) items[q].x = items[q - 1].x > W / 2 ? SCR.x + 150 : SCR.x + SCR.w - 150;
      }
    }
    answer = nb;
  }

  function startLeader(demoMode) {
    buildReel(reelN, demoMode);
    sub = 'leader'; subT = LEADER_T; tally = 0; ansT = 0; reelT = 0;
  }

  function initGame() {
    phase = 'ready'; ready = 0.8; outro = 0; ok = false; timeLeft = TIME_LIMIT; timeUp = false;
    reelN = 0; hits = 0; misses = 0; score = 0; sumAns = 0; marks = [0, 0, 0]; halfShown = false; prevBest = game.best;
    noteFlash = 0; stampT = 0; lastOk = false; lastDiff = 0; clatterT = 0;
    startLeader(state === S.ATTRACT);
  }

  function stepRound(dt, demoMode) {
    if (noteFlash > 0) noteFlash -= dt;
    if (stampT > 0) stampT -= dt;
    if (sub === 'leader') {
      var before = subT;
      subT -= dt;
      if (!demoMode && subT > 0 && Math.floor(before / 0.2) !== Math.floor(subT / 0.2)) game.audio.tone(1000, 0.04, { wave: 'square', volume: 0.05 });
      if (subT <= 0) { sub = 'reel'; reelT = 0; if (!demoMode) game.audio.tone(1500, 0.08, { wave: 'square', volume: 0.05 }); }
    } else if (sub === 'reel') {
      reelT += dt;
      clatterT -= dt;
      if (!demoMode && clatterT <= 0) { clatterT = 0.1; game.audio.tone(90, 0.02, { wave: 'square', volume: 0.012 }); }
      for (var i = 0; i < items.length; i++) {
        if (!items[i].seen && reelT >= items[i].t0) { items[i].seen = true; if (!demoMode) game.audio.tone(240, 0.03, { wave: 'square', volume: 0.03 }); }
      }
      if (reelT >= REEL_LEN[reelN]) {
        sub = 'answer'; ansT = 0; tally = 0;
        if (!demoMode) game.audio.tone(660, 0.06, { wave: 'square', volume: 0.06, slide: 220 });
      }
    } else if (sub === 'answer') {
      ansT += dt;
    } else if (sub === 'stop') {
      // hit-stop: 帳面を白く光らせて止める(入力は受け付けない=延長されない)
      subT -= dt;
      if (subT <= 0) {
        sub = 'reveal'; subT = REVEAL_T;
        game.feedback.bad(NOTE.x + NOTE.w * 0.7, NOTE.y + 80, { text: 'MISS', flashColor: C.red });
      }
    } else if (sub === 'reveal') {
      subT -= dt;
      if (subT <= 0) nextReel(demoMode);
    }
  }

  function tallyPos(i) {
    var g = Math.floor(i / 5), s = SEI[i % 5];
    var cx = NOTE.x + 390 + g * 100, cy = NOTE.y + 205;
    return { x: cx + s[2], y: cy + s[3] };
  }

  function addTally(demoMode) {
    if (tally >= MAX_TALLY) { game.audio.tone(150, 0.05, { wave: 'square', volume: 0.05 }); return; }
    tally++;
    var p = tallyPos(tally - 1);
    game.audio.tone(820 + tally * 25, 0.03, { wave: 'square', volume: demoMode ? 0.02 : 0.06 });
    game.fx.burst(p.x, p.y, { color: C.green, count: 4, speed: 90 });
  }

  function eraseTally() {
    if (tally <= 0) { game.audio.tone(150, 0.05, { wave: 'square', volume: 0.05 }); return; }
    var p = tallyPos(tally - 1);
    tally--;
    game.audio.tone(320, 0.05, { wave: 'triangle', volume: 0.06, slide: -120 });
    game.fx.burst(p.x, p.y, { color: C.white, count: 5, speed: 120 });
  }

  // 判を押して提出(本番・デモ共用)
  function submit(demoMode) {
    if (sub !== 'answer') return;
    stampT = 0.4;
    var right = tally === answer;
    lastOk = right; lastDiff = tally - answer;
    marks[reelN] = right ? 1 : -1;
    if (right) {
      hits++;
      sub = 'reveal'; subT = REVEAL_T;
      var word = ansT < 1.6 ? 'PERFECT' : 'GOOD';
      var pts = 300 + Math.max(0, Math.round((3 - ansT) * 60));
      if (!demoMode) { score += pts; sumAns += ansT; }
      game.feedback.good(NOTE.x + NOTE.w * 0.7, NOTE.y + 60, { text: word + ' +' + pts, color: C.green, count: 16 });
      if (!demoMode && !halfShown) {
        halfShown = true;
        game.audio.play('se_milestone', 0.5);
        game.fx.popup(hits + ' / ' + NEEDED, W / 2, SCR.y + SCR.h + 90, { color: C.white, size: 72 });
      }
    } else {
      misses++;
      sub = 'stop'; subT = STOP_T; noteFlash = 1;
      game.audio.play('se_break', demoMode ? 0.15 : 0.45);
    }
  }

  function nextReel(demoMode) {
    reelN++;
    if (demoMode) {
      if (reelN >= 2) { reelN = 0; hits = 0; misses = 0; marks = [0, 0, 0]; }
      startLeader(true);
      return;
    }
    if (misses >= 2 || reelN >= REELS) { finish(hits >= NEEDED); return; }
    startLeader(false);
  }

  function finish(win) {
    if (phase !== 'play') return;
    ok = win; phase = 'outro'; outro = 1.6;
    if (win) score += Math.round(timeLeft * 20) + (hits === REELS ? 300 : 0);
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(SCR.x, SCR.x + SCR.w), game.random(SCR.y, SCR.y + SCR.h), { color: i % 2 ? C.white : C.amber, count: 18, speed: 380 });
    } else game.audio.play('se_failure', 0.6);
  }

  // ── 入力 ──
  function inNote(x, y) { return x >= NOTE.x && x <= NOTE.x + NOTE.w && y >= NOTE.y - 30 && y <= NOTE.y + NOTE.h + 30; }
  function inEraser(x, y) { return Math.abs(x - ERASER.x) <= ERASER.w / 2 + 20 && Math.abs(y - ERASER.y) <= ERASER.h / 2 + 30; }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.6); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (phase !== 'play' || sub !== 'answer') {
      game.audio.tone(130, 0.04, { wave: 'square', volume: 0.03 });
      game.fx.burst(x, y, { color: C.grey, count: 3, speed: 60 });
      return;
    }
    if (Math.hypot(x - STAMP.x, y - STAMP.y) <= STAMP.r + 30) { game.audio.play('se_tap', 0.4); submit(false); return; }
    if (inEraser(x, y)) { eraseTally(); return; }
    if (inNote(x, y)) { addTally(false); return; }
    game.audio.tone(130, 0.04, { wave: 'square', volume: 0.03 });
  });

  // ── ATTRACT: 実ロジックで1巻目は指で鳥を追って正の字→判(正解)、2巻目は1本足りずに判を押して外す ──
  var demo = { t: 0, gx: W * 0.7, gy: H * 0.6, press: 0, tapT: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt) { initGame(); demo.gx = W * 0.7; demo.gy = H * 0.6; }
    stepRound(dt, true);
    if (demo.press > 0) demo.press -= dt;
    var tx = demo.gx, ty = demo.gy, k = Math.min(1, dt * 9);
    if (sub === 'reel') {
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (it.kind === 'bird' && reelT >= it.t0 && reelT < it.t0 + it.on + 0.12) { tx = it.x + 30; ty = it.y + 80; }
      }
      k = Math.min(1, dt * 16);
    } else if (sub === 'answer') {
      var want = reelN === 0 ? answer : answer - 1;
      demo.tapT -= dt;
      if (tally < want) {
        tx = NOTE.x + NOTE.w * 0.7; ty = NOTE.y + NOTE.h * 0.62;
        if (demo.tapT <= 0 && ansT > 0.35) { addTally(true); demo.press = 0.1; demo.tapT = 0.2; }
      } else {
        tx = STAMP.x; ty = STAMP.y + 20;
        if (demo.tapT <= 0 && Math.hypot(demo.gx - tx, demo.gy - ty) < 40) { submit(true); demo.press = 0.14; demo.tapT = 0.5; }
      }
    } else if (sub === 'leader') { tx = W * 0.72; ty = SCR.y + SCR.h + 60; }
    demo.gx += (tx - demo.gx) * k; demo.gy += (ty - demo.gy) * k;
  }

  // ── 描画 ──
  function drawHall() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.black], [0.5, C.dim], [1, C.black]]);
    // 客席の奥(白の帯): 幕、緞帳、座席の背
    for (var cx = 60; cx < SCR.x - 8; cx += 18) game.draw.line(cx, 270, cx + Math.sin(t + cx) * 3, 900, C.grey, 6);
    for (var cx2 = SCR.x + SCR.w + 14; cx2 < W - 50; cx2 += 18) game.draw.line(cx2, 270, cx2 + Math.sin(t + cx2) * 3, 900, C.grey, 6);
    for (var v = 0; v < 26; v++) game.draw.circle(60 + v * 38, 276, 22, C.grey);
    var lit = sub === 'reel' || sub === 'leader' || sub === 'reveal';
    var flick = lit ? 0.92 + Math.sin(t * 50) * 0.04 : 0.35;
    game.draw.rect(SCR.x - 10, SCR.y - 10, SCR.w + 20, SCR.h + 20, C.grey);
    game.draw.rect(SCR.x, SCR.y, SCR.w, SCR.h, C.screen, flick);
    if (sub === 'reel') {
      for (var d = 0; d < 14; d++) game.draw.rect(SCR.x + game.random(0, SCR.w), SCR.y + game.random(0, SCR.h), 6, 6, C.black, 0.5);
      var sx = SCR.x + ((Math.floor(t * 7) * 173) % SCR.w);
      game.draw.line(sx, SCR.y, sx + 6, SCR.y + SCR.h, C.grey, 2);
    }
    for (var r = 0; r < 2; r++) {
      for (var s = 0; s < 11; s++) {
        var x = 80 + s * 92 + r * 46, y = 890 + r * 56;
        game.draw.rect(x, y, 70, 44, C.grey);
        game.draw.circle(x + 35, y, 35, C.grey);
      }
    }
  }

  function drawItems() {
    if (sub !== 'reel') return;
    var t = game.time.elapsed;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var p = reelT - it.t0;
      if (p < 0 || p > it.on) continue;
      var frames = SH[it.kind];
      var f = frames[Math.floor(t * 10) % frames.length];
      var fade = Math.min(1, Math.min(p, it.on - p) / 0.05);
      game.draw.sprite(f, SH_PAL, it.x + 6, it.y + 4, 16, { anchor: 'center', flipX: it.flip, alpha: fade * 0.25 });
      game.draw.sprite(f, SH_PAL, it.x, it.y, 16, { anchor: 'center', flipX: it.flip, alpha: fade });
    }
  }

  // リーダー(開始の予告): 円と回る針と 3・2・1
  function drawLeader() {
    if (sub !== 'leader') return;
    var cx = SCR.x + SCR.w / 2, cy = SCR.y + SCR.h / 2;
    var p = 1 - subT / LEADER_T;
    var num = Math.max(1, 3 - Math.floor(p * 3));
    ring(cx, cy, 170, C.black, 8);
    ring(cx, cy, 130, C.black, 4);
    game.draw.line(cx - 260, cy, cx + 260, cy, C.black, 3);
    game.draw.line(cx, cy - 220, cx, cy + 220, C.black, 3);
    var a = (p * 3 % 1) * Math.PI * 2 - Math.PI / 2;
    game.draw.line(cx, cy, cx + Math.cos(a) * 170, cy + Math.sin(a) * 170, C.black, 10);
    game.draw.text(String(num), cx, cy + 6, { size: 150, color: C.black, bold: true });
  }

  // 正解発表: 本当の鳥の数を1羽ずつ並べて数え直す
  function drawReveal() {
    if (sub !== 'reveal' && sub !== 'stop') return;
    var shown = sub === 'stop' ? 0 : Math.min(answer, Math.floor((1 - subT / REVEAL_T) * 1.5 * answer) + 1);
    for (var i = 0; i < shown; i++) {
      var col = i % 4, row = Math.floor(i / 4);
      game.draw.sprite(BIRD_ICON, SH_PAL, SCR.x + 130 + col * 175, SCR.y + 90 + row * 120, 10, { anchor: 'center' });
    }
    if (shown > 0) game.draw.text(String(shown), SCR.x + SCR.w - 90, SCR.y + SCR.h - 80, { size: 110, color: C.black, bold: true });
    if (sub === 'reveal' && shown >= answer) {
      var mx = SCR.x + 110, my = SCR.y + SCR.h - 90;
      if (lastOk) { ring(mx, my, 60, C.black, 12); }
      else { game.draw.line(mx - 55, my - 55, mx + 55, my + 55, C.black, 14); game.draw.line(mx + 55, my - 55, mx - 55, my + 55, C.black, 14); }
    }
  }

  function drawBooth() {
    var t = game.time.elapsed;
    var running = sub === 'reel' || sub === 'leader';
    // 映写窓の枠(水色の帯)
    game.draw.rect(0, 1000, W, 440, C.black);
    box(30, 250, W - 60, 750, C.cyan, 6);
    box(42, 262, W - 84, 726, C.cyanD, 3);
    // 光の束
    if (running) {
      var a = 0.1 + Math.sin(t * 40) * 0.03;
      game.draw.line(LENS.x, LENS.y, SCR.x, SCR.y, C.white, 3);
      game.draw.line(LENS.x, LENS.y, SCR.x + SCR.w, SCR.y, C.white, 3);
      game.draw.line(LENS.x, LENS.y, SCR.x, SCR.y + SCR.h, C.white, 3);
      game.draw.line(LENS.x, LENS.y, SCR.x + SCR.w, SCR.y + SCR.h, C.white, 3);
      for (var b = 0; b < 6; b++) game.draw.line(LENS.x, LENS.y, SCR.x + SCR.w * (0.15 + b * 0.14), SCR.y + SCR.h * 0.5, C.white, 10 - b);
      game.draw.circle(LENS.x, LENS.y, 40, C.white, a * 3);
    }
    // 映写機(2つのリールが回る)
    var spin = running ? t * 9 : t * 0.3;
    var reels = [{ x: 150, y: 1090 }, { x: 250, y: 1250 }];
    for (var i = 0; i < 2; i++) {
      var R = reels[i];
      ring(R.x, R.y, 74, C.cyan, 6);
      ring(R.x, R.y, 20, C.cyan, 4);
      for (var s = 0; s < 3; s++) {
        var sa = spin + s * Math.PI * 2 / 3;
        game.draw.line(R.x + Math.cos(sa) * 22, R.y + Math.sin(sa) * 22, R.x + Math.cos(sa) * 70, R.y + Math.sin(sa) * 70, C.cyan, 6);
      }
    }
    box(150, 1150, 200, 110, C.cyan, 6);
    box(350, 1095, 50, 50, C.cyan, 5);
    game.draw.line(150, 1260, 120, 1400, C.cyanD, 8);
    game.draw.line(350, 1260, 380, 1400, C.cyanD, 8);
    // 壁に貼った見本札(鳥の形)
    box(820, 1035, 180, 130, C.cyan, 4);
    game.draw.sprite(BIRD_ICON, { '#': C.cyan }, 910, 1100, 10, { anchor: 'center' });
    game.draw.circle(910, 1035, 9, C.white);
    // 老技師(AI): 映写中は腕組み、発表でうなずく/首を振る、CLEARで親指
    var spr = OLD, oy = 1330, flip = false;
    if (sub === 'reveal' && subT < REVEAL_T - 0.4) {
      if (lastOk) oy += Math.abs(Math.sin(t * 12)) * 14;
      else flip = Math.floor(t * 8) % 2 === 0;
    }
    if (phase === 'outro' && ok) { spr = OLD_UP; oy -= Math.abs(Math.sin(t * 8)) * 16; }
    game.draw.sprite(spr, OLD_PAL, 900, oy, 11, { anchor: 'center', flipX: flip });
    // 助手(自分): 記帳中は鉛筆が動く
    var af = sub === 'answer' ? Math.floor(t * 8) % 2 : 0;
    game.draw.sprite(AIDE[af], AIDE_PAL, 600, 1380, 10, { anchor: 'center' });
  }

  function drawDesk() {
    var t = game.time.elapsed;
    var open = sub === 'answer' || sub === 'stop' || sub === 'reveal';
    var x0 = NOTE.x, y0 = NOTE.y;
    var grow = noteFlash > 0 ? 1 + noteFlash * 0.06 : 1;
    var cx = x0 + NOTE.w / 2, cy = y0 + NOTE.h / 2;
    var w = NOTE.w * grow, h = NOTE.h * grow;
    var nx = cx - w / 2, ny = cy - h / 2;
    if (noteFlash > 0) game.draw.rect(nx - 20, ny - 20, w + 40, h + 40, C.white, noteFlash * 0.8);
    if (!open) {
      game.draw.rect(nx, ny, w, h, C.greenD, 0.6);
      box(nx, ny, w, h, C.green, 5);
      for (var c = 0; c < 6; c++) game.draw.line(nx + 20, ny + 40 + c * 50, nx + w - 20, ny + 40 + c * 50, C.greenD, 3);
      game.draw.sprite(BIRD_ICON, { '#': C.green }, cx, cy, 12, { anchor: 'center', alpha: 0.5 });
    } else {
      var pulse = sub === 'answer' ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
      box(nx - 8, ny - 8, w + 16, h + 16, C.white, 3 + pulse * 3);
      box(nx, ny, w, h, C.green, 5);
      game.draw.line(cx, ny, cx, ny + h, C.green, 4);
      for (var l = 1; l < 6; l++) {
        game.draw.line(nx + 20, ny + l * 55, cx - 20, ny + l * 55, C.greenD, 2);
        game.draw.line(cx + 20, ny + l * 55, nx + w - 20, ny + l * 55, C.greenD, 2);
      }
      game.draw.sprite(BIRD_ICON, { '#': C.green }, x0 + 150, y0 + 95, 10, { anchor: 'center' });
      game.draw.text(String(tally), x0 + 150, y0 + 235, { size: 120, color: C.green, bold: true });
      for (var i = 0; i < tally; i++) {
        var g = Math.floor(i / 5), s = SEI[i % 5];
        var gx = x0 + 390 + g * 100, gy = y0 + 205;
        game.draw.line(gx + s[0], gy + s[1], gx + s[2], gy + s[3], i === tally - 1 && sub === 'answer' ? C.white : C.green, 9);
      }
      if (sub === 'reveal' && !lastOk) label((lastDiff > 0 ? '+' : '') + lastDiff, x0 + NOTE.w - 60, y0 + 50, 56, C.red);
    }
    // 消しゴム
    var act = sub === 'answer' ? 1 : 0.35;
    var ex = ERASER.x - ERASER.w / 2, ey = ERASER.y - ERASER.h / 2;
    game.draw.rect(ex, ey, ERASER.w, ERASER.h, C.greenD, act * 0.6);
    box(ex, ey, ERASER.w, ERASER.h, C.green, 4);
    game.draw.line(ex, ey + 50, ex + ERASER.w, ey + 50, C.green, 4);
    for (var e = 0; e < 3; e++) game.draw.circle(ERASER.x - 30 + e * 30, ey - 22, 6, C.green, act);
    // 判子(押すと沈む+印影)
    var sy = STAMP.y + (stampT > 0 ? 18 : 0);
    if (sub === 'answer') ring(STAMP.x, sy, STAMP.r + 14 + Math.sin(t * 6) * 6, C.white, 3);
    ring(STAMP.x, sy, STAMP.r, C.green, 6);
    game.draw.rect(STAMP.x - 34, sy - 80, 68, 70, C.greenD, act);
    box(STAMP.x - 34, sy - 80, 68, 70, C.green, 4);
    game.draw.circle(STAMP.x, sy - 96, 26, C.green, act);
    ring(STAMP.x, sy + 30, 40, C.green, 5);
    game.draw.sprite(BIRD_ICON, { '#': C.green }, STAMP.x, sy + 30, 4, { anchor: 'center', alpha: act });
    if (sub === 'reveal' && lastOk) {
      ring(x0 + NOTE.w - 90, y0 + 90, 56, C.red, 6);
      game.draw.sprite(BIRD_ICON, { '#': C.red }, x0 + NOTE.w - 90, y0 + 90, 5, { anchor: 'center' });
    }
  }

  function drawHud() {
    var t = game.time.elapsed;
    game.draw.rect(0, 0, W, 230, C.black);
    game.draw.line(0, 228, W, 228, C.amber, 4);
    label(String(score), 50, Math.round(H * 0.04), 64, C.amber, 'left');
    for (var i = 0; i < REELS; i++) {
      var rx = 680 + i * 120, ry = 78;
      ring(rx, ry, 42, C.amber, 5);
      if (marks[i] === 1) game.draw.circle(rx, ry, 30, C.amber);
      else if (marks[i] === -1) { game.draw.line(rx - 26, ry - 26, rx + 26, ry + 26, C.red, 8); game.draw.line(rx + 26, ry - 26, rx - 26, ry + 26, C.red, 8); }
      else if (i === reelN) game.draw.circle(rx, ry, 12, C.amber, 0.5 + 0.5 * Math.sin(t * 8));
    }
    label(hits + ' / ' + NEEDED, 540, 80, 48, C.amber);
    var p = Math.max(0, timeLeft / TIME_LIMIT);
    var warn = p < 0.2 && Math.floor(t * 8) % 2 === 0;
    game.draw.rect(50, 170, W - 100, 24, C.dim);
    game.draw.rect(50, 170, (W - 100) * p, 24, warn ? C.red : C.amber);
  }

  function scan() {
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, C.black, 0.18);
    game.draw.rect(0, 230, W, 770, C.white, 0.02);
    game.draw.rect(0, 1000, W, 440, C.cyan, 0.03);
    game.draw.rect(0, 1440, W, H - 1440, C.green, 0.03);
  }

  function drawAll() {
    drawHall(); drawItems(); drawLeader(); drawReveal(); drawBooth(); drawDesk();
  }

  function scoreFinal() { return score; }

  // ── メインループ ──
  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      if (phase === undefined) initGame();
      stepDemo(dt);
      drawAll();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 230, C.black);
      game.draw.line(0, 228, W, 228, C.amber, 4);
      label(GAME_TITLE, W / 2, 92 + Math.sin(t * 2) * 5, 92, Math.floor(t * 3) % 2 ? C.amber : C.white);
      label('HI-SCORE ' + game.best, W / 2, 184, 38, C.amber);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H - 50, 44, C.green);
      else label('INSERT COIN', W / 2, H - 50, 40, C.white);
      scan();
      return;
    }

    if (state === S.RESULT) {
      drawHall(); drawBooth(); drawDesk(); drawHud();
      game.draw.rect(0, SCR.y, W, 470, C.black, 0.85);
      label(ok ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, SCR.y + 90, 100, ok ? C.white : C.red);
      label('SCORE ' + scoreFinal(), W / 2, SCR.y + 190, 56, C.white);
      label(hits + ' / ' + REELS, W / 2, SCR.y + 270, 52, C.amber);
      if (scoreFinal() > prevBest && prevBest > 0) label('NEW RECORD', W / 2, SCR.y + 360, 54, C.amber);
      else label('BEST ' + Math.max(prevBest, scoreFinal()), W / 2, SCR.y + 360, 42, C.white);
      if (!ok) label('あと' + Math.max(1, NEEDED - hits) + '巻!', W / 2, SCR.y + 430, 46, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H - 50, 40, C.white);
      scan();
      return;
    }

    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (sub === 'reel' || sub === 'answer') {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0; timeUp = true;
          if (hits >= NEEDED) finish(true);
          else { noteFlash = 0.6; game.feedback.bad(NOTE.x + NOTE.w * 0.7, NOTE.y + 80, { text: 'TIME UP', flashColor: C.red }); finish(false); }
        }
      }
      if (phase === 'play') stepRound(dt, false);
    } else if (phase === 'outro') {
      outro -= dt;
      if (noteFlash > 0) noteFlash -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { reels: hits, misses: misses, avgAnswer: hits > 0 ? Math.round(sumAns / hits * 10) / 10 : 0 };
        if (ok) game.end.success(scoreFinal(), stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawAll(); drawHud();
    if (phase === 'ready') label(ready > 0.35 ? 'READY?' : 'GO!', W / 2, SCR.y + SCR.h / 2, 120, C.amber);
    if (phase === 'outro') {
      game.draw.rect(0, SCR.y + 120, W, 260, C.black, 0.85);
      label(ok ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, SCR.y + 200, 100, ok ? C.white : C.red);
      label('SCORE ' + scoreFinal(), W / 2, SCR.y + 300, 50, C.amber);
    }
    scan();
  });

  game.onStart(function() {
    // 名画座の幕間オルガン(オリジナル)。矩形波の単音、間を残す
    game.audio.melody([
      ['A4', 1], ['C5', 0.5], ['E5', 0.5], ['A5', 1], ['G5', 0.5], ['E5', 0.5], ['F5', 1], ['R', 1],
      ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['B4', 1], ['G#4', 1], ['A4', 2], ['R', 2]
    ], { tempo: 132, wave: 'square', volume: 0.035, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
