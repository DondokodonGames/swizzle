// J-N6434-0008v2-aquarium-oddfish-ruler.js
// 大水槽の色ちがい数え — 渦を巻いて散っては集まる小魚の群れに混じった、色も形も縞もちがう魚の数を数え、記録板の目盛りをなぞって書き留める
// 操作: 群れを見ながら、下の目盛り(魚の形が10個並ぶ)に指を置いてなぞると数が伸び、指を離したところの数で記録する(社内メモ。画面には出さない)
// 終わり: 3つの群れを続けてぴったり数えればCLEAR。数をまちがえる/持ち時間(3つの群れで共通)切れでGAME OVER
// @mechanic: counting
// @theme: aquarium_school_oddfish_count
// 世界観: 水族館の大水槽の前で、新人の飼育員が、渦を巻いて回遊しては散り散りになり、また集まる小魚の群れに混じった色ちがいの魚の数を数え、記録板の目盛りに書き留めて先輩に見せる
// 残るもの: 正誤(CLEAR/GAME OVER) + 続けて当てた群れの数・記録の速さのスコア
// スタイル: 70s VECTOR
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s VECTOR: 黒地に発光する線画のみ。太い暗色線の上に細い明色線を重ねて発光させる(塗りは使わない)
  var STYLE = { bg: ['#000000', '#02121c'], main: ['#3cf0ff', '#ffb02e', '#eafcff'], accent: ['#ff4fa0', '#7dff8a'] };
  var C = {
    black: STYLE.bg[0], deep: STYLE.bg[1], cyan: STYLE.main[0], cyanG: '#0a3f48', amber: STYLE.main[1], amberG: '#4a2c06',
    white: STYLE.main[2], whiteG: '#25363c', pink: STYLE.accent[0], pinkG: '#4a0c2a', green: STYLE.accent[1], greenG: '#123f18'
  };

  var GAME_TITLE = 'ODD FISH';
  var TIME_LIMIT = 14;            // 3つの群れで共通の持ち時間(泳いでいる間だけ減る)
  var NEEDED = 3;
  var TANK = { x: 60, y: 270, w: 960, h: 900 };
  var RULER = { x: 90, y: Math.round(H * 0.78), w: 900, h: 180, n: 10 };
  var ENTER_T = 0.7, STOP_T = 0.45, REVEAL_T = 1.2;
  var CFG = [
    { norm: 16, odd: [3, 4], w: 0.9, sc: [2.2], split: false },
    { norm: 22, odd: [4, 6], w: 1.2, sc: [1.3, 3.4], split: false },
    { norm: 28, odd: [5, 7], w: 1.5, sc: [1.0, 2.6, 4.2], split: true }
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var phase, ready, outro, ok, timeLeft, timeUp, tankN, sub, subT, swimT, fish, answer, val, drag, streak, score, sumT;
  var okLast, lastDiff, slotFlash, prevBest, halfShown, marks;

  // 魚の線画(頭が +x)。ふつうの魚=丸い胴・二股の尾/色ちがい=角ばった胴・高い背びれ・四角い尾・2本の縞
  var NORM = [[1, 0], [0.4, -0.38], [-0.35, -0.32], [-0.7, 0], [-0.35, 0.32], [0.4, 0.38], [1, 0]];
  var NORM_TAIL = [[-0.7, 0], [-1.15, -0.4], [-1.0, 0], [-1.15, 0.4], [-0.7, 0]];
  var ODD = [[1, 0], [0.1, -0.5], [-0.15, -1.0], [-0.4, -0.42], [-0.75, 0], [-0.35, 0.45], [0.1, 0.5], [1, 0]];
  var ODD_TAIL = [[-0.75, 0], [-1.15, -0.38], [-1.15, 0.38], [-0.75, 0]];
  var ODD_STRIPES = [[0.3, -0.36, 0.3, 0.36], [-0.12, -0.42, -0.12, 0.42]];

  // 飼育員(輪郭だけのドット=線画風)。新人は記録板を抱え、先輩は腕を上げて喜ぶ
  var ME = [
    ['...ccccc...', '..c.....c..', '.ccccccccc.', '..c.k.k.c..', '..c.....c..', '...c.m.c...', '....ccc....', '..ccc.ccc..',
      '.c..bbbb.c.', '.c..b..b.c.', '.c..bbbb.c.', '..c.....c..', '..c..c..c..', '..c..c..c..', '..c..c..c..', '.cc.....cc.'],
    ['...ccccc...', '..c.....c..', '.ccccccccc.', '..c.k.k.c..', '..c.....c..', '...c.m.c...', '....ccc....', '..ccc.ccc..',
      '.c..bbbbpc.', '.c..b..bpc.', '.c..bbbb.c.', '..c.....c..', '..c..c..c..', '..c..c..c..', '..c..c..c..', '.cc.....cc.']
  ];
  var SENIOR = [
    ['....ccc....', '...c...c...', '..c.....c..', '..cgg.ggc..', '..c.....c..', '...c.m.c...', '....ccc....', '.ccc...ccc.',
      'c..c...c..c', 'c..c...c..c', '...c...c...', '...ccccc...', '...c...c...', '...c...c...', '...c...c...', '..cc...cc..'],
    ['c...ccc...c', 'c..c...c..c', '.cc.....cc.', '..cgg.ggc..', '..c.....c..', '...c.m.c...', '....ccc....', '...c...c...',
      '...c...c...', '...c...c...', '...c...c...', '...ccccc...', '...c...c...', '...c...c...', '...c...c...', '..cc...cc..']
  ];
  var ME_PAL = { c: C.cyan, k: C.white, m: C.white, b: C.amber, p: C.white };
  var SENIOR_PAL = { c: C.green, g: C.white, m: C.white };

  function label(s, x, y, sz, col, align) {
    game.draw.text(s, x, y, { size: sz + 6, color: C.deep, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function vl(x1, y1, x2, y2, col, glow, w) {
    game.draw.line(x1, y1, x2, y2, glow, (w || 3) + 9);
    game.draw.line(x1, y1, x2, y2, col, w || 3);
  }

  function vring(x, y, r, col, glow, w, n) {
    var k = n || 20;
    for (var i = 0; i < k; i++) {
      var a0 = i / k * Math.PI * 2, a1 = (i + 1) / k * Math.PI * 2;
      vl(x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r, col, glow, w);
    }
  }

  function vbox(x, y, w, h, col, glow, lw) {
    vl(x, y, x + w, y, col, glow, lw); vl(x + w, y, x + w, y + h, col, glow, lw);
    vl(x + w, y + h, x, y + h, col, glow, lw); vl(x, y + h, x, y, col, glow, lw);
  }

  // ── 群れ ──
  function buildSchool(n, demoMode) {
    var cfg = CFG[n];
    var span = cfg.odd[1] - cfg.odd[0];
    var nOdd = demoMode ? [4, 5, 6][n] : cfg.odd[0] + Math.min(span, Math.floor(game.random(0, span + 1)));
    var total = cfg.norm + nOdd;
    fish = [];
    for (var i = 0; i < total; i++) {
      fish.push({
        odd: false, a: game.random(0, Math.PI * 2), r: 80 + game.random(0, 280), ph: game.random(0, 6.28),
        sa: game.random(0, 6.28), grp: i % 2, x: TANK.x - 80 - game.random(0, 200), y: TANK.y + game.random(200, TANK.h - 200), vx: 200, vy: 0
      });
    }
    var per = total / nOdd;
    for (var k = 0; k < nOdd; k++) fish[Math.min(total - 1, Math.floor(k * per + game.random(0, per - 1)))].odd = true;
    answer = 0;
    for (var j = 0; j < total; j++) if (fish[j].odd) answer++;
    sub = 'enter'; subT = ENTER_T; swimT = 0; val = 0; drag = null;
  }

  function centre() {
    return { x: TANK.x + TANK.w / 2 + Math.sin(swimT * 0.5) * 120, y: TANK.y + TANK.h * 0.5 + Math.sin(swimT * 0.37) * 80 };
  }

  function scatterAmt() {
    var sc = 0, list = CFG[tankN].sc;
    for (var i = 0; i < list.length; i++) {
      var p = (swimT - list[i]) / 1.4;
      if (p > 0 && p < 1) sc = Math.max(sc, Math.sin(p * Math.PI));
    }
    return sc;
  }

  function stepSchool(dt) {
    swimT += dt;
    var cfg = CFG[tankN];
    var c = centre();
    var sc = scatterAmt();
    var split = cfg.split ? 0.5 + 0.5 * Math.sin(swimT * 1.1) : 0;
    for (var i = 0; i < fish.length; i++) {
      var f = fish[i];
      f.a += cfg.w * (1.35 - f.r / 480) * dt;
      var R = f.r * (1 + 0.1 * Math.sin(swimT * 2 + f.ph));
      var gx = c.x + (f.grp ? 1 : -1) * 210 * split;
      var tx = gx + Math.cos(f.a) * R + Math.cos(f.sa) * 320 * sc;
      var ty = c.y + Math.sin(f.a) * R * 0.55 + Math.sin(f.sa) * 280 * sc;
      tx = Math.max(TANK.x + 50, Math.min(TANK.x + TANK.w - 50, tx));
      ty = Math.max(TANK.y + 80, Math.min(TANK.y + TANK.h - 70, ty));
      var k = Math.min(1, dt * 3.5);
      var nx = f.x + (tx - f.x) * k, ny = f.y + (ty - f.y) * k;
      if (dt > 0) {
        f.vx += ((nx - f.x) / dt - f.vx) * Math.min(1, dt * 6);
        f.vy += ((ny - f.y) / dt - f.vy) * Math.min(1, dt * 6);
      }
      f.x = nx; f.y = ny;
    }
  }

  function initGame() {
    phase = 'ready'; ready = 0.8; outro = 0; ok = false; timeLeft = TIME_LIMIT; timeUp = false;
    tankN = 0; streak = 0; score = 0; sumT = 0; okLast = false; lastDiff = 0; slotFlash = 0; prevBest = game.best;
    halfShown = false; marks = [0, 0, 0];
    buildSchool(0, state === S.ATTRACT);
  }

  function slotW() { return RULER.w / RULER.n; }
  function slotX(v) { return RULER.x + (v - 0.5) * slotW(); }
  function valAt(x) { return Math.max(1, Math.min(RULER.n, 1 + Math.floor((x - RULER.x) / slotW()))); }

  function beginDrag(x, demoMode) {
    if (sub !== 'swim') return false;
    drag = { x: x }; val = valAt(x);
    game.audio.tone(300 + val * 60, 0.04, { wave: 'square', volume: demoMode ? 0.015 : 0.06 });
    return true;
  }
  function moveDrag(x, demoMode) {
    if (!drag) return;
    drag.x = x;
    var nv = valAt(x);
    if (nv !== val) { val = nv; game.audio.tone(300 + val * 60, 0.03, { wave: 'square', volume: demoMode ? 0.015 : 0.05 }); }
  }
  function endDrag(demoMode) {
    if (!drag) return;
    drag = null;
    commit(val, demoMode);
  }

  // 記録(本番・デモ共用)
  function commit(v, demoMode) {
    if (sub !== 'swim') return;
    lastDiff = v - answer;
    var sx = slotX(Math.max(1, v));
    if (v === answer) {
      streak++; okLast = true; marks[tankN] = 1;
      var word = swimT < 2.6 ? 'PERFECT' : 'GOOD';
      var pts = 300 + Math.max(0, Math.round((4.5 - swimT) * 60)) + (streak - 1) * 100;
      if (!demoMode) { score += pts; sumT += swimT; }
      game.feedback.good(sx, RULER.y - 60, { text: word + ' +' + pts, color: C.green, count: 16 });
      if (!demoMode && streak === 2 && !halfShown) {
        halfShown = true;
        game.audio.play('se_milestone', 0.5);
        game.fx.popup(streak + ' / ' + NEEDED, W / 2, TANK.y + 120, { color: C.amber, size: 76 });
      }
      sub = 'reveal'; subT = REVEAL_T;
    } else {
      okLast = false; marks[tankN] = -1; slotFlash = 1;
      sub = 'stop'; subT = STOP_T;
      game.audio.play('se_break', demoMode ? 0.15 : 0.45);
    }
  }

  function stepRound(dt, demoMode) {
    if (slotFlash > 0 && sub !== 'stop') slotFlash = Math.max(0, slotFlash - dt * 2);
    if (sub === 'enter') {
      stepSchool(dt * 0.6);
      subT -= dt;
      if (subT <= 0) { sub = 'swim'; swimT = 0; if (!demoMode) game.audio.tone(880, 0.06, { wave: 'square', volume: 0.05, slide: 300 }); }
    } else if (sub === 'swim') {
      stepSchool(dt);
    } else if (sub === 'stop') {
      // hit-stop: 群れも止める。間違えた目盛りを白く光らせて拡大(入力は受け付けない)
      subT -= dt;
      if (subT <= 0) {
        sub = 'reveal'; subT = REVEAL_T;
        game.feedback.bad(slotX(Math.max(1, Math.min(RULER.n, answer + lastDiff))), RULER.y - 60, { text: timeUp ? 'TIME UP' : 'MISS', flashColor: C.pink });
      }
    } else if (sub === 'reveal') {
      subT -= dt;
      if (subT <= 0) afterReveal(demoMode);
    }
  }

  function afterReveal(demoMode) {
    if (demoMode) {
      if (okLast && tankN === 0) { tankN = 1; buildSchool(1, true); }
      else { tankN = 0; streak = 0; marks = [0, 0, 0]; buildSchool(0, true); }
      return;
    }
    if (!okLast) { finish(false); return; }
    tankN++;
    if (tankN >= NEEDED) { finish(true); return; }
    buildSchool(tankN, false);
  }

  function finish(win) {
    if (phase !== 'play') return;
    ok = win; phase = 'outro'; outro = 1.6;
    if (win) score += Math.round(timeLeft * 25);
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(TANK.x + 100, TANK.x + TANK.w - 100), game.random(TANK.y + 100, TANK.y + TANK.h - 100), { color: i % 2 ? C.cyan : C.amber, count: 18, speed: 400 });
    } else game.audio.play('se_failure', 0.6);
  }

  // ── 入力 ──
  function inRuler(y) { return y >= RULER.y - 140 && y <= RULER.y + RULER.h + 120; }
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.6); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (phase !== 'play' || !inRuler(y)) game.audio.play('se_tap', 0.08);
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || phase !== 'play') return;
    if (inRuler(y) && beginDrag(x, false)) game.fx.burst(slotX(val), RULER.y + RULER.h / 2, { color: C.amber, count: 4, speed: 80 });
    else game.audio.tone(140, 0.04, { wave: 'square', volume: 0.03 });
  });
  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !drag) return;
    var before = val;
    moveDrag(x, false);
    if (val !== before) game.fx.burst(slotX(val), RULER.y + RULER.h / 2, { color: C.amber, count: 2, speed: 50 });
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !drag) return;
    if (phase === 'play') { game.audio.play('se_tap', 0.3); endDrag(false); }
    else drag = null;
  });

  // ── ATTRACT: 実ロジックで1つ目の群れは色ちがいを指でさして数え、目盛りをなぞって正解。2つ目は1つ多くなぞって外す ──
  var demo = { t: 0, gx: W * 0.6, gy: H * 0.7 };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt) { initGame(); demo.gx = W * 0.6; demo.gy = H * 0.7; }
    stepRound(dt, true);
    var tx = demo.gx, ty = demo.gy, k = Math.min(1, dt * 8);
    if (sub === 'swim') {
      if (swimT < 2.2 && !drag) {
        var odds = [];
        for (var i = 0; i < fish.length; i++) if (fish[i].odd) odds.push(fish[i]);
        var f = odds[Math.min(odds.length - 1, Math.floor(swimT / (2.2 / odds.length)))];
        tx = f.x + 20; ty = f.y + 60; k = Math.min(1, dt * 12);
      } else {
        var want = tankN === 0 ? answer : answer + 1;
        if (!drag) {
          tx = slotX(1); ty = RULER.y + RULER.h * 0.6;
          if (Math.hypot(demo.gx - tx, demo.gy - ty) < 30) beginDrag(demo.gx, true);
        } else {
          tx = Math.min(slotX(want), demo.gx + 520 * dt); ty = RULER.y + RULER.h * 0.6; k = 1;
          moveDrag(tx, true);
          if (val === want && Math.abs(tx - slotX(want)) < 6) endDrag(true);
        }
      }
    }
    demo.gx += (tx - demo.gx) * k; demo.gy += (ty - demo.gy) * k;
  }

  // ── 描画 ──
  function fishPts(shape, f, s, t) {
    var ang = Math.atan2(f.vy, f.vx);
    var ca = Math.cos(ang), sa = Math.sin(ang);
    var mir = ca < 0 ? -1 : 1;
    var out = [];
    for (var i = 0; i < shape.length; i++) {
      var u = shape[i][0], v = shape[i][1] * mir;
      out.push([f.x + (u * ca - v * sa) * s, f.y + (u * sa + v * ca) * s]);
    }
    return out;
  }

  function drawPoly(pts, col, w) {
    for (var i = 1; i < pts.length; i++) game.draw.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], col, w);
  }

  function fishShapes(f, t) {
    var wag = Math.sin(t * 12 + f.ph) * 0.14;
    var s = 36 * (0.82 + 0.22 * Math.sin(f.a));
    var tail = f.odd ? ODD_TAIL : NORM_TAIL;
    var tw = [];
    for (var i = 0; i < tail.length; i++) tw.push([tail[i][0], tail[i][1] + (i === 0 || i === tail.length - 1 ? 0 : wag)]);
    var res = [fishPts(f.odd ? ODD : NORM, f, s, t), fishPts(tw, f, s, t)];
    if (f.odd) {
      for (var k = 0; k < ODD_STRIPES.length; k++) {
        var st = ODD_STRIPES[k];
        res.push(fishPts([[st[0], st[1]], [st[2], st[3]]], f, s, t));
      }
    }
    return res;
  }

  function drawSchool() {
    var t = game.time.elapsed;
    var shapes = [];
    for (var i = 0; i < fish.length; i++) shapes.push(fishShapes(fish[i], t));
    for (var p = 0; p < 2; p++) {
      for (var j = 0; j < fish.length; j++) {
        var odd = fish[j].odd;
        var col = p === 0 ? (odd ? C.amberG : C.cyanG) : (odd ? C.amber : C.cyan);
        var w = p === 0 ? 10 : 3;
        for (var q = 0; q < shapes[j].length; q++) drawPoly(shapes[j][q], col, w);
      }
    }
  }

  function drawManta() {
    if (sub !== 'swim' && sub !== 'enter') return;
    var list = CFG[tankN].sc;
    for (var i = 0; i < list.length; i++) {
      var p = (swimT - list[i] + 0.9) / 1.8;
      if (p < 0 || p > 1) continue;
      var x = TANK.x - 160 + (TANK.w + 320) * p, y = TANK.y + 170 + Math.sin(p * 6) * 30;
      var flap = Math.sin(game.time.elapsed * 6) * 30;
      var pts = [[x + 120, y], [x, y - 110 - flap], [x - 60, y], [x, y + 110 + flap], [x + 120, y]];
      drawPoly(pts, C.whiteG, 11);
      drawPoly(pts, C.white, 3);
      vl(x - 60, y, x - 230, y + 14, C.white, C.whiteG, 2);
    }
  }

  function drawTank() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.black], [0.35, C.deep], [0.7, C.black], [1, C.black]]);
    // 遠景: 水槽の奥の岩と海藻(暗い線)
    for (var r = 0; r < 5; r++) {
      var rx = TANK.x + 80 + r * 200;
      vl(rx, TANK.y + TANK.h, rx + 60, TANK.y + TANK.h - 90 - (r % 2) * 50, C.whiteG, C.black, 3);
      vl(rx + 60, TANK.y + TANK.h - 90 - (r % 2) * 50, rx + 150, TANK.y + TANK.h, C.whiteG, C.black, 3);
    }
    for (var s = 0; s < 4; s++) {
      var sx = TANK.x + 140 + s * 250;
      for (var k = 0; k < 6; k++) {
        var y0 = TANK.y + TANK.h - k * 45, y1 = y0 - 45;
        vl(sx + Math.sin(t * 1.5 + k + s) * 16, y0, sx + Math.sin(t * 1.5 + k + 1 + s) * 16, y1, C.green, C.greenG, 2);
      }
    }
    // 泡
    for (var b = 0; b < 10; b++) {
      var by = TANK.y + TANK.h - ((t * 90 + b * 97) % (TANK.h - 40));
      vring(TANK.x + 60 + ((b * 211) % (TANK.w - 120)), by, 7 + (b % 3) * 3, C.whiteG, C.black, 2, 8);
    }
    // 水面
    var prev = null;
    for (var wx = TANK.x; wx <= TANK.x + TANK.w; wx += 40) {
      var wy = TANK.y + 40 + Math.sin(t * 2 + wx * 0.02) * 8;
      if (prev) vl(prev[0], prev[1], wx, wy, C.cyan, C.cyanG, 2);
      prev = [wx, wy];
    }
    vbox(TANK.x, TANK.y, TANK.w, TANK.h, C.cyan, C.cyanG, 4);
    vbox(TANK.x - 16, TANK.y - 16, TANK.w + 32, TANK.h + 32, C.cyanG, C.black, 2);
  }

  function drawReveal() {
    if (sub !== 'reveal' && sub !== 'stop') return;
    var t = game.time.elapsed;
    var shown = sub === 'stop' ? 0 : Math.min(answer, Math.floor((1 - subT / REVEAL_T) * 1.6 * answer) + 1);
    var n = 0;
    for (var i = 0; i < fish.length; i++) {
      if (!fish[i].odd) continue;
      n++;
      if (n > shown) break;
      vring(fish[i].x, fish[i].y, 54 + Math.sin(t * 10) * 4, C.white, C.whiteG, 3, 16);
      label(String(n), fish[i].x, fish[i].y - 80, 48, C.white);
    }
  }

  function drawFloor() {
    var t = game.time.elapsed;
    vl(0, 1250, W, 1250, C.whiteG, C.black, 3);
    vl(0, 1280, W, 1280, C.cyanG, C.black, 2);
    var cheer = (sub === 'reveal' && okLast) || (phase === 'outro' && ok);
    var sad = (sub === 'reveal' && !okLast) || (phase === 'outro' && !ok);
    var mf = drag ? Math.floor(t * 8) % 2 : 0;
    game.draw.sprite(ME[mf], ME_PAL, 190, 1340 + Math.sin(t * 3) * 4, 9, { anchor: 'center' });
    var sf = cheer ? 1 : 0;
    var sy = 1340 - (cheer ? Math.abs(Math.sin(t * 9)) * 18 : 0);
    game.draw.sprite(SENIOR[sf], SENIOR_PAL, 890, sy, 9, { anchor: 'center', flipX: sad && Math.floor(t * 8) % 2 === 0 });
    // 記録板の数(なぞっている数 / 発表で当たった数)
    var show = drag ? val : (sub === 'reveal' || sub === 'stop' ? answer + lastDiff : 0);
    if (show > 0) label(String(show), W / 2, 1350, 130, sub === 'stop' || (sub === 'reveal' && !okLast) ? C.pink : C.amber);
    if (sub === 'reveal' && !okLast) label((lastDiff > 0 ? '+' : '') + lastDiff, W / 2 + 150, 1310, 54, C.pink);
  }

  function oddIcon(x, y, s, col, glow) {
    var f = { x: x, y: y, vx: 1, vy: 0 };
    var parts = [fishPts(ODD, f, s, 0), fishPts(ODD_TAIL, f, s, 0)];
    for (var i = 0; i < parts.length; i++) { drawPoly(parts[i], glow, 8); drawPoly(parts[i], col, 3); }
  }

  function drawRuler() {
    var t = game.time.elapsed;
    var active = sub === 'swim' && phase !== 'outro';
    var sw = slotW();
    if (active && !drag) vbox(RULER.x - 14, RULER.y - 14, RULER.w + 28, RULER.h + 28, C.white, C.whiteG, 2 + Math.round(1 + Math.sin(t * 6)));
    var lit = drag ? val : (sub === 'reveal' || sub === 'stop' ? Math.max(0, answer + lastDiff) : 0);
    for (var i = 1; i <= RULER.n; i++) {
      var x = RULER.x + (i - 1) * sw;
      var on = i <= lit;
      var flash = sub === 'stop' && i === answer + lastDiff ? slotFlash : 0;
      var grow = flash > 0 ? 14 : 0;
      vbox(x + 8 - grow, RULER.y + 20 - grow, sw - 16 + grow * 2, RULER.h - 60 + grow * 2, flash > 0 ? C.white : (on ? C.amber : C.whiteG), on ? C.amberG : C.black, on ? 4 : 2);
      oddIcon(x + sw / 2, RULER.y + 20 + (RULER.h - 60) / 2, on ? 26 : 22, on ? C.amber : C.whiteG, on ? C.amberG : C.black);
      game.draw.text(String(i), x + sw / 2, RULER.y + RULER.h - 10, { size: 34, color: on ? C.amber : C.whiteG, bold: true });
    }
    if (sub === 'reveal' && okLast) vring(slotX(answer), RULER.y + 20 + (RULER.h - 60) / 2, 56, C.green, C.greenG, 4, 16);
  }

  function drawHud() {
    var t = game.time.elapsed;
    vl(0, 228, W, 228, C.cyan, C.cyanG, 2);
    label(String(score), 50, Math.round(H * 0.045), 62, C.cyan, 'left');
    for (var i = 0; i < NEEDED; i++) {
      var rx = 700 + i * 110, ry = 86;
      vring(rx, ry, 36, marks[i] === -1 ? C.pink : C.cyan, marks[i] === -1 ? C.pinkG : C.cyanG, 3, 14);
      if (marks[i] === 1) oddIcon(rx, ry, 18, C.amber, C.amberG);
      else if (i === tankN && phase === 'play') vring(rx, ry, 10 + Math.sin(t * 8) * 4, C.white, C.whiteG, 2, 8);
    }
    var p = Math.max(0, timeLeft / TIME_LIMIT);
    var warn = p < 0.2 && Math.floor(t * 8) % 2 === 0;
    vl(50, 180, W - 50, 180, C.whiteG, C.black, 2);
    if (p > 0) vl(50, 180, 50 + (W - 100) * p, 180, warn ? C.pink : C.cyan, warn ? C.pinkG : C.cyanG, 8);
  }

  function scan() { for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, C.black, 0.18); }

  function drawAll() {
    drawTank(); drawManta(); drawSchool(); drawReveal(); drawFloor(); drawRuler();
  }

  // ── メインループ ──
  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      if (phase === undefined) initGame();
      stepDemo(dt);
      drawAll();
      game.draw.hand(demo.gx, demo.gy, { press: !!drag, scale: 14 });
      vl(0, 228, W, 228, C.cyan, C.cyanG, 2);
      label(GAME_TITLE, W / 2, 96 + Math.sin(t * 2) * 5, 96, Math.floor(t * 3) % 2 ? C.amber : C.cyan);
      label('HI-SCORE ' + game.best, W / 2, 184, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H - 56, 44, C.amber);
      else label('TAP TO START', W / 2, H - 56, 42, C.cyan);
      scan();
      return;
    }

    if (state === S.RESULT) {
      drawTank(); drawFloor(); drawHud();
      vbox(110, 420, W - 220, 520, C.cyan, C.cyanG, 3);
      label(ok ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, 510, 100, ok ? C.amber : C.pink);
      label('SCORE ' + score, W / 2, 620, 58, C.white);
      label(streak + ' / ' + NEEDED, W / 2, 705, 52, C.cyan);
      if (score > prevBest && prevBest > 0) label('NEW RECORD', W / 2, 800, 54, C.amber);
      else label('BEST ' + Math.max(prevBest, score), W / 2, 800, 42, C.white);
      if (!ok) label('あと' + Math.max(1, NEEDED - streak) + '群!', W / 2, 885, 46, C.pink);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H - 56, 40, C.white);
      scan();
      return;
    }

    if (phase === 'ready') {
      ready -= dt;
      stepRound(dt * 0.5, false);
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (sub === 'swim') {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0; timeUp = true; drag = null; okLast = false; lastDiff = 0; marks[tankN] = -1;
          sub = 'stop'; subT = STOP_T; slotFlash = 1;
          game.audio.play('se_break', 0.45);
        }
      }
      stepRound(dt, false);
    } else if (phase === 'outro') {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { schools: streak, avgSec: streak > 0 ? Math.round(sumT / streak * 10) / 10 : 0 };
        if (ok) game.end.success(score, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawAll(); drawHud();
    if (phase === 'ready') label(ready > 0.35 ? 'READY?' : 'GO!', W / 2, TANK.y + TANK.h * 0.45, 120, C.amber);
    if (phase === 'outro') {
      vbox(110, 560, W - 220, 260, C.cyan, C.cyanG, 3);
      label(ok ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, 650, 100, ok ? C.amber : C.pink);
      label('SCORE ' + score, W / 2, 760, 50, C.white);
    }
    scan();
  });

  game.onStart(function() {
    // 回遊のワルツ(オリジナル)。三角波の分散和音で水の揺れ
    game.audio.melody([
      ['D5', 1], ['F#5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 1], ['F#5', 1], ['D5', 0.5], ['B4', 0.5],
      ['C#5', 1], ['E5', 1], ['D5', 2], ['R', 1]
    ], { tempo: 126, wave: 'triangle', volume: 0.05, loop: true, bass: [['D3', 3], ['B2', 3], ['G2', 3], ['A2', 3]] });
    state = S.ATTRACT;
    initGame();
  });
})(game);
