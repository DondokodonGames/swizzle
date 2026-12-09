// J-GC4-0004v2-dawn-rink-figure.js
// 朝練の図形すべり — コーチが一瞬すべって見せたお手本の図形を覚え、消えた氷の上に指一本の一筆でなぞり描く
// 操作: コーチが図形をすべって見せる→線が消える→光る始点に指を置き、離さずに覚えた図形をなぞって始点へ戻る。離すとそこで採点(社内メモ。画面には出さない)
// 終わり: 3つの図形をすべり終えればCLEAR(一致率68%未満はMISS)。MISS2回か時間切れでGAME OVER
// @mechanic: trace
// @theme: dawn_rink_compulsory_figure
// 世界観: 早朝の誰もいないスケートリンクで、フィギュアスケートの選手が、コーチがすっと一度だけすべって見せたお手本の図形を目に焼き付け、跡の消えた氷の上に一筆ですべってなぞり描き、朝練の課題を3つ仕上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + 図形ごとの一致率(%)と合計スコア
// スタイル: 90s LOW POLY
// @art-direction: ice

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s LOW POLY: 輪郭は line、面は横ストリップのベタ塗り。頂点ジッターとフォグ、テクスチャなし
  var STYLE = { bg: ['#1a1840', '#4a3a78', '#e8a070'], main: ['#cfe8ff', '#7fa8d8', '#3a4a8a'], accent: ['#ff7a5a', '#5af0ff'] };
  var C = {
    ice: '#cfe8ff', ice2: '#b4d2f2', board: '#3a4a8a', rail: '#ff7a5a', seat1: '#4a3a88', seat2: '#5a4a9a', seat3: '#6a5aaa',
    win: '#ffb070', fog: '#8a7ab0', guide: '#5af0ff', white: '#ffffff', red: '#ff4a5a', ink: '#141030', gold: '#ffd84a', line: '#7fa8d8'
  };

  var GAME_TITLE = 'ICE FIGURES';
  var TIME_LIMIT = 15;
  var NEEDED = 3;
  var MAX_MISS = 2;
  var FCX = 540, FCY = 985, SC = 300;
  var NPT = 90, TOL = 70, DRAW_TIME = 3.0, START_R = 100;
  var PASS = 68, PERFECT = 88;
  var TIERS = [['circle', 'oval'], ['eightH', 'eightV'], ['trefoil', 'star']];

  var SKATER = [
    ['...hhh....', '..hhhhh...', '..hffffh..', '..fkffk...', '...fmf....', '..pppp....', '.pppppp...', 'f.pppp.f..', '..ssss....', '.ssssss...', '..l..l....', '..l..l....', '.bb..bb...'],
    ['...hhh....', '..hhhhh...', '..hffffh..', '..fkffk...', '...fmf....', 'f.pppp..f.', '.pppppppp.', '..pppp....', '..ssss....', '.ssssss...', '..l...ll..', '..l.....ll', '.bb.......']
  ];
  var SPAL = { h: '#3a2418', f: '#ffd6b8', k: '#141030', m: '#d04060', p: '#d83a8a', s: '#ff8ac0', l: '#ffd6b8', b: '#ffffff' };
  var COACH = [
    ['..rrrr....', '.rrrrrr...', '..ffff....', '..kffk....', '..ffff....', '.jjjjjj...', 'jjjwjjjj..', 'f.jjjj.f..', '..jjjj....', '..nnnn....', '..n..n....', '..n..n....', '.bb..bb...'],
    ['..rrrr....', '.rrrrrr...', '..ffff....', '..kffk....', '..fmmf....', 'fjjjjjjf..', '.jjjwjj...', '..jjjj....', '..jjjj....', '..nnnn....', '..n...n...', '..n....n..', '.bb....bb.']
  ];
  var CPAL = { r: '#3a4a8a', f: '#ffd6b8', k: '#141030', m: '#d04060', j: '#ff7a5a', w: '#ffd84a', n: '#2a2a50', b: '#ffffff' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var figs, figIdx, model, modelLen, phase, phT, showDur, holdDur, drawT, stroke, judge, results;
  var misses, passes, score, finalScore, timeLeft, ready, hitStop, outro, ok, coach, skater, badT, tense, lastTick, demoMode;

  function txt(s, x, y, sz, col, al) {
    game.draw.text(s, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: al || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: al || 'center' });
  }

  // ── 図形(単位座標、u=0..1 で一周して始点へ戻る) ──
  function figPoint(name, u) {
    var a, t;
    if (name === 'circle') { a = Math.PI / 2 + u * Math.PI * 2; return { x: Math.cos(a) * 0.95, y: Math.sin(a) * 0.95 }; }
    if (name === 'oval') { a = Math.PI / 2 + u * Math.PI * 2; return { x: Math.cos(a) * 1.15, y: Math.sin(a) * 0.72 }; }
    if (name === 'eightH') { t = u * Math.PI * 2; return { x: Math.sin(t) * 1.15, y: Math.sin(t) * Math.cos(t) * 0.95 }; }
    if (name === 'eightV') { t = u * Math.PI * 2; return { x: Math.sin(t) * Math.cos(t) * 1.05, y: Math.sin(t) * 1.15 }; }
    if (name === 'trefoil') { a = u * Math.PI; var r = Math.cos(3 * a) * 1.05; return { x: r * Math.cos(a), y: r * Math.sin(a) }; }
    // star: 一筆の星
    var seg = Math.min(4, Math.floor(u * 5)), f = u * 5 - seg;
    var a0 = -Math.PI / 2 + seg * Math.PI * 4 / 5, a1 = -Math.PI / 2 + (seg + 1) * Math.PI * 4 / 5;
    return { x: Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * f, y: Math.sin(a0) + (Math.sin(a1) - Math.sin(a0)) * f };
  }
  function buildModel(name) {
    var pts = [];
    for (var i = 0; i <= NPT; i++) { var p = figPoint(name, i / NPT); pts.push({ x: FCX + p.x * SC, y: FCY + p.y * SC }); }
    modelLen = 0;
    for (var k = 1; k < pts.length; k++) modelLen += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
    return pts;
  }

  function initGame() {
    figs = [];
    for (var i = 0; i < 3; i++) figs.push(TIERS[i][Math.floor(game.random(0, 2)) % 2]);
    results = []; misses = 0; passes = 0; score = 0; finalScore = 0; timeLeft = TIME_LIMIT;
    ready = 0.8; hitStop = 0; outro = 0; ok = false; badT = 0; tense = false; lastTick = -1; demoMode = false;
    coach = { x: 170, y: 520, hx: 170, hy: 520, vx: 0 };
    skater = { x: FCX, y: FCY, vx: 1 };
    setupFigure(0);
    phase = 'ready';
  }

  function setupFigure(i) {
    figIdx = i;
    model = buildModel(figs[i]);
    phase = 'show'; phT = 0;
    showDur = [1.0, 0.85, 0.75][i]; holdDur = [0.5, 0.35, 0.25][i];
    stroke = null; judge = null; drawT = 0;
    skater.x = model[0].x; skater.y = model[0].y + 40;
  }

  // ── なぞり(実プレイ・デモ共用) ──
  function beginStroke(x, y) {
    var cov = [];
    for (var j = 0; j <= NPT; j++) cov.push(false);
    stroke = { trail: [], cov: cov, covN: 0, nearN: 0, len: 0 };
    pushPoint(x, y);
  }
  function pushPoint(x, y) {
    var near = false;
    for (var j = 0; j <= NPT; j++) {
      var d = Math.hypot(x - model[j].x, y - model[j].y);
      if (d < TOL) { near = true; if (!stroke.cov[j]) { stroke.cov[j] = true; stroke.covN++; } }
    }
    if (near) stroke.nearN++;
    stroke.trail.push({ x: x, y: y, near: near });
    skater.vx = stroke.trail.length > 1 ? x - stroke.trail[stroke.trail.length - 2].x : skater.vx;
    skater.x = x; skater.y = y;
  }
  function addPoint(x, y) {
    if (!stroke) return;
    var last = stroke.trail[stroke.trail.length - 1];
    var d = Math.hypot(x - last.x, y - last.y);
    if (d < 9) return;
    var steps = Math.ceil(d / 14);
    for (var s = 1; s <= steps; s++) pushPoint(last.x + (x - last.x) * s / steps, last.y + (y - last.y) * s / steps);
    stroke.len += d;
    if (stroke.len > modelLen * 0.9 && Math.hypot(x - model[0].x, y - model[0].y) < 80 && stroke.covN > NPT * 0.6) endStroke();
    else if (stroke.len > modelLen * 1.7) endStroke();
  }
  function accuracy() {
    if (!stroke || stroke.trail.length < 4) return 0;
    var cov = stroke.covN / (NPT + 1), prec = stroke.nearN / stroke.trail.length;
    return Math.round(100 * (cov * 0.6 + prec * 0.4));
  }
  function worstPoint() {
    var best = 0, bd = -1;
    for (var j = 0; j <= NPT; j += 3) {
      var md = 1e9;
      if (stroke) for (var i = 0; i < stroke.trail.length; i += 2) { var d = Math.hypot(stroke.trail[i].x - model[j].x, stroke.trail[i].y - model[j].y); if (d < md) md = d; }
      if (md > bd) { bd = md; best = j; }
    }
    return model[best];
  }
  function endStroke() {
    if (phase !== 'draw') return;
    var acc = accuracy();
    var grade = acc >= PERFECT ? 'PERFECT' : acc >= PASS ? 'GOOD' : 'MISS';
    judge = { acc: acc, grade: grade, worst: worstPoint(), t: 0 };
    results.push(acc);
    phase = 'judge'; phT = 0;
    var c = { x: FCX, y: FCY - 380 };
    if (demoMode) {
      game.fx.burst(skater.x, skater.y, { color: grade === 'MISS' ? C.red : C.gold, count: 12, speed: 280 });
      game.fx.popup(grade, c.x, c.y, { color: grade === 'MISS' ? C.red : C.gold, size: 72 });
      return;
    }
    if (grade === 'MISS') {
      misses++;
      hitStop = 0.45;
      game.feedback.bad(judge.worst.x, judge.worst.y, { text: 'MISS' });
    } else {
      passes++;
      score += acc * 10 + (grade === 'PERFECT' ? 300 : 0);
      game.feedback.good(skater.x, skater.y - 60, { text: grade, color: C.gold });
      if (passes === 2) game.audio.play('se_milestone', 0.6);
    }
    game.fx.popup(acc + '%', c.x, c.y + 90, { color: grade === 'MISS' ? C.red : C.white, size: 64 });
  }

  function finish(win) {
    if (phase === 'stop' || phase === 'outro') return;
    ok = win; phase = 'stop'; hitStop = 0.5;
    game.audio.stopBgm();
    if (win) {
      score += Math.round(timeLeft * 20);
      game.fx.flash(C.white, 0.35);
      game.audio.play('se_success', 0.7);
      for (var i = 0; i < 6; i++) game.fx.burst(FCX + Math.cos(i) * 300, FCY + Math.sin(i * 1.7) * 260, { color: [C.gold, C.guide, C.rail][i % 3], count: 14, speed: 480 });
    } else {
      game.feedback.bad(skater.x, skater.y, { text: timeLeft <= 0 ? 'TIME UP' : 'GAME OVER' });
      game.audio.play('se_failure', 0.6);
    }
    finalScore = score;
  }

  // 1図形ぶんの進行(show → fade → draw → judge)
  function stepRound(dt) {
    phT += dt;
    if (phase === 'show') {
      var u = Math.min(1, phT / showDur);
      var p = model[Math.min(NPT, Math.floor(u * NPT))];
      coach.vx = p.x - coach.x; coach.x = p.x; coach.y = p.y;
      if (phT >= showDur + holdDur) { phase = 'fade'; phT = 0; if (!demoMode) game.audio.play('se_tap', 0.4); }
    } else if (phase === 'fade') {
      if (phT >= 0.25) { phase = 'draw'; phT = 0; drawT = 0; }
    } else if (phase === 'draw') {
      drawT += dt;
      if (!demoMode && drawT > DRAW_TIME - 1 && Math.ceil((DRAW_TIME - drawT) * 4) !== lastTick) { lastTick = Math.ceil((DRAW_TIME - drawT) * 4); game.audio.tone('E6', 0.03, { wave: 'square', volume: 0.04 }); }
      if (drawT >= DRAW_TIME) endStroke();
    } else if (phase === 'judge') {
      if (phT >= 0.75) {
        if (demoMode) { if (figIdx >= 1) { restartDemo(); return; } setupFigure(figIdx + 1); return; }
        if (misses >= MAX_MISS) finish(false);
        else if (figIdx >= NEEDED - 1) finish(true);
        else setupFigure(figIdx + 1);
      }
    }
    if (phase !== 'show') {
      coach.x += (coach.hx - coach.x) * Math.min(1, dt * 4); coach.vx = coach.hx - coach.x; coach.y += (coach.hy - coach.y) * Math.min(1, dt * 4);
    }
  }

  function startBgm(fast) {
    game.audio.melody([
      ['D5', 1], ['F#5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 1],
      ['F#5', 0.5], ['E5', 0.5], ['D5', 0.5], ['B4', 0.5], ['C#5', 1], ['A4', 1]
    ], { tempo: fast ? 150 : 118, wave: 'triangle', volume: 0.06, loop: true, bass: [['D3', 2], ['B2', 2], ['G2', 2], ['A2', 2]] });
  }

  // ── 入力 ──
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.6); state = S.PLAYING; initGame(); startBgm(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.4); state = S.ATTRACT; restartDemo(); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || phase !== 'draw' || hitStop > 0 || stroke) return;
    if (Math.hypot(x - model[0].x, y - model[0].y) < START_R) {
      beginStroke(x, y);
      game.audio.play('se_jump', 0.4);
      game.fx.burst(x, y, { color: C.white, count: 8, speed: 180 });
    } else {
      // 始点以外から描き始めようとした: 始点を赤く光らせて知らせる(ミスには数えない)
      badT = 0.4;
      game.audio.tone('C3', 0.08, { wave: 'square', volume: 0.04 });
      game.fx.burst(x, y, { color: C.red, count: 4, speed: 100 });
    }
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || phase !== 'draw' || !stroke) return;
    var before = stroke.covN;
    addPoint(x, y);
    if (stroke && stroke.covN > before && stroke.covN % 10 === 0) game.audio.tone(520 + stroke.covN * 6, 0.03, { wave: 'triangle', volume: 0.03 });
  });
  game.onRelease(function (x, y) {
    if (state !== S.PLAYING || !stroke || phase !== 'draw') return;
    addPoint(x, y);
    game.audio.tone('G4', 0.05, { wave: 'triangle', volume: 0.04 });
    endStroke();
  });

  // ── ATTRACT ゴースト実演(実ロジック): 円をきれいになぞってPERFECT / 8の字を小さくゆがめてMISS ──
  var demo = { t: 0, gx: W * 0.8, gy: H * 0.8, press: false, u: 0 };
  function restartDemo() {
    initGame();
    figs = ['circle', 'eightH', 'trefoil'];
    demoMode = true;
    setupFigure(0);
    demo.u = 0;
  }
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || figs === undefined || !demoMode) restartDemo();
    stepRound(dt);
    demo.press = false;
    if (phase === 'draw') {
      var s = model[0];
      if (!stroke) {
        demo.gx += (s.x - demo.gx) * Math.min(1, dt * 10); demo.gy += (s.y - demo.gy) * Math.min(1, dt * 10);
        if (drawT > 0.35) { beginStroke(demo.gx, demo.gy); demo.u = 0; }
      } else {
        demo.press = true;
        demo.u = Math.min(1, demo.u + dt / 1.25);
        var p = model[Math.min(NPT, Math.floor(demo.u * NPT))];
        var x = p.x, y = p.y;
        if (figIdx === 0) { x += Math.sin(demo.u * 23) * 10; y += Math.cos(demo.u * 17) * 10; }
        else { x = FCX + (p.x - FCX) * 0.5 + 40; y = FCY + (p.y - FCY) * 0.5 + 70; }
        demo.gx = x; demo.gy = y;
        addPoint(x, y);
        if (demo.u >= 1 && phase === 'draw') endStroke();
      }
    } else if (phase !== 'judge') {
      demo.gx += (W * 0.82 - demo.gx) * Math.min(1, dt * 3); demo.gy += (H * 0.78 - demo.gy) * Math.min(1, dt * 3);
    }
  }

  // ── 描画(ローポリ) ──
  function fillPoly(pts, col, a) {
    var minY = 1e9, maxY = -1e9, i;
    for (i = 0; i < pts.length; i++) { if (pts[i][1] < minY) minY = pts[i][1]; if (pts[i][1] > maxY) maxY = pts[i][1]; }
    for (var y = Math.floor(minY); y < maxY; y += 5) {
      var yy = y + 2.5, xl = 1e9, xr = -1e9;
      for (i = 0; i < pts.length; i++) {
        var p = pts[i], q = pts[(i + 1) % pts.length];
        if ((p[1] <= yy && q[1] > yy) || (q[1] <= yy && p[1] > yy)) {
          var x = p[0] + (yy - p[1]) / (q[1] - p[1]) * (q[0] - p[0]);
          if (x < xl) xl = x; if (x > xr) xr = x;
        }
      }
      if (xr > xl) game.draw.rect(xl, y, xr - xl, 5, col, a);
    }
  }
  function strokePoly(pts, col, w) {
    for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; game.draw.line(p[0], p[1], q[0], q[1], col, w); }
  }
  function jit(t, i) { return Math.sin(t * 31 + i * 7.3) * 1.6; }
  function polyCircle(cx, cy, r, n, col, w, t) {
    var pts = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; pts.push([cx + Math.cos(a) * r + jit(t, i), cy + Math.sin(a) * r * 0.9 + jit(t, i + 3)]); }
    strokePoly(pts, col, w);
  }

  function drawArena(t) {
    game.draw.gradient(0, H, [[0, STYLE.bg[0]], [0.12, STYLE.bg[1]], [0.22, STYLE.bg[2]], [0.23, C.seat1], [1, C.board]]);
    // 高窓の朝焼け(三角の光)
    for (var w = 0; w < 4; w++) {
      var wx = 90 + w * 260;
      fillPoly([[wx, 236], [wx + 160, 236], [wx + 140, 290], [wx + 20, 290]], C.win, 0.85);
    }
    // 観客席(フラットシェードの台形3段)
    var tiers = [[300, 340, C.seat1], [340, 382, C.seat2], [382, 420, C.seat3]];
    for (var k = 0; k < 3; k++) {
      var tr = tiers[k], inset = (2 - k) * 30;
      fillPoly([[inset + jit(t, k), tr[0]], [W - inset + jit(t, k + 1), tr[0]], [W - inset + 30, tr[1]], [inset - 30, tr[1]]], tr[2]);
      game.draw.line(inset, tr[0], W - inset, tr[0], C.fog, 2);
    }
    // 氷面(八角形)+ 頂点ジッター
    var ice = [[120, 440], [960, 440], [1040, 520], [1040, 1490], [960, 1570], [120, 1570], [40, 1490], [40, 520]];
    var j = [];
    for (var i = 0; i < ice.length; i++) j.push([ice[i][0] + jit(t, i), ice[i][1] + jit(t, i + 9)]);
    fillPoly([[j[0][0] - 24, j[0][1] - 24], [j[1][0] + 24, j[1][1] - 24], [j[2][0] + 24, j[2][1]], [j[3][0] + 24, j[3][1]], [j[4][0] + 24, j[4][1] + 24], [j[5][0] - 24, j[5][1] + 24], [j[6][0] - 24, j[6][1]], [j[7][0] - 24, j[7][1]]], C.board);
    fillPoly(j, C.ice);
    fillPoly([[j[0][0], j[0][1]], [j[1][0], j[1][1]], [j[2][0], j[2][1]], [j[3][0], j[3][1] - 500], [40, 940]], C.ice2, 0.55);
    // 窓からの光の筋(平面の三角)
    fillPoly([[250 + jit(t, 2), 440], [420, 440], [700, 1570], [430, 1570]], C.white, 0.12);
    fillPoly([[700, 440], [800, 440], [980, 1300], [830, 1300]], C.white, 0.1);
    strokePoly(j, C.rail, 6);
    // 氷のライン(低ポリの円)
    game.draw.line(40, FCY, 1040, FCY, C.line, 3);
    polyCircle(FCX, FCY, 120, 10, C.line, 3, t);
    polyCircle(220, 700, 70, 8, C.line, 2, t);
    polyCircle(860, 1300, 70, 8, C.line, 2, t);
    // フォグ(遠景をつぶす)
    game.draw.rect(0, 228, W, 120, C.fog, 0.35);
    game.draw.rect(0, 228, W, 60, C.fog, 0.3);
  }

  function polyline(pts, n, col, w) { for (var i = 1; i <= n && i < pts.length; i++) game.draw.line(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, col, w); }
  function glowGuide(n, alpha, col) {
    var c = col || C.guide;
    polyline(model, n, 'rgba(90,240,255,' + (0.25 * alpha) + ')', 34);
    polyline(model, n, alpha >= 1 ? c : 'rgba(90,240,255,' + alpha + ')', 10);
  }

  function drawFigure(t) {
    if (phase === 'show') {
      var n = Math.min(NPT, Math.floor(Math.min(1, phT / showDur) * NPT));
      glowGuide(n, 1);
    } else if (phase === 'fade') {
      glowGuide(NPT, Math.max(0, 1 - phT / 0.25));
    } else if (phase === 'judge' || phase === 'stop' || phase === 'outro') {
      if (judge) {
        var flash = judge.grade === 'MISS' && (hitStop > 0 || phase === 'stop') && Math.floor(t * 16) % 2 === 0;
        glowGuide(NPT, 1, flash ? C.white : null);
      }
    }
    if (stroke) {
      for (var i = 1; i < stroke.trail.length; i++) {
        var a = stroke.trail[i - 1], b = stroke.trail[i];
        game.draw.line(a.x, a.y, b.x, b.y, b.near ? C.white : C.red, 8);
      }
    }
    if (phase === 'draw') {
      var s = model[0];
      var pulse = 0.5 + 0.5 * Math.sin(t * 10);
      var col = badT > 0 && Math.floor(t * 20) % 2 === 0 ? C.red : C.white;
      if (!stroke) {
        polyCircle(s.x, s.y, 44 + pulse * 16, 8, col, 6, t);
        game.draw.circle(s.x, s.y, 16, C.gold);
      }
      // 残り時間: 始点を囲んで減っていく低ポリのリング
      var left = Math.max(0, 1 - drawT / DRAW_TIME), segs = 16, on = Math.ceil(left * segs);
      for (var k = 0; k < on; k++) {
        var a1 = -Math.PI / 2 + k / segs * Math.PI * 2, a2 = -Math.PI / 2 + (k + 1) / segs * Math.PI * 2;
        game.draw.line(s.x + Math.cos(a1) * 92, s.y + Math.sin(a1) * 92, s.x + Math.cos(a2) * 92, s.y + Math.sin(a2) * 92, left < 0.3 ? C.red : C.gold, 8);
      }
    }
    if (judge && (phase === 'judge' || phase === 'stop' || phase === 'outro') && judge.grade === 'MISS') {
      var wsz = 60 + (hitStop > 0 ? 30 * Math.sin(t * 20) : 0);
      polyCircle(judge.worst.x, judge.worst.y, wsz, 6, C.red, 8, t);
    }
  }

  function drawPeople(t) {
    var cf = Math.floor(t * 6) % 2;
    game.draw.sprite(COACH[phase === 'show' ? cf : (judge && judge.grade !== 'MISS' && phase === 'judge' ? 1 : 0)], CPAL, coach.x, coach.y - 50, 8, { anchor: 'center', flipX: coach.vx < 0 });
    if (phase === 'judge' && judge && judge.grade === 'MISS') {
      var sh = Math.sin(t * 30) * 8;
      game.draw.line(coach.x - 30 + sh, coach.y - 120, coach.x + 30 + sh, coach.y - 120, C.red, 6);
    }
    var showSk = phase === 'draw' || phase === 'judge' || phase === 'stop' || phase === 'outro' || phase === 'ready' || phase === 'fade';
    if (!showSk) return;
    var fr = stroke ? Math.floor(t * 8) % 2 : 0;
    var lean = ok && (phase === 'stop' || phase === 'outro') ? -Math.abs(Math.sin(t * 8)) * 24 : 0;
    var down = !ok && (phase === 'stop' || phase === 'outro');
    game.draw.circle(skater.x, skater.y + 6, 26, C.board, 0.25);
    game.draw.sprite(SKATER[fr], SPAL, skater.x, skater.y - 46 + lean + (down ? 30 : 0), 8, { anchor: 'center', flipX: skater.vx < 0, flipY: down });
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 226, C.ink);
    txt((Math.min(figIdx + 1, NEEDED)) + ' / ' + NEEDED, 50, 76, 64, C.white, 'left');
    txt('SCORE ' + score, 50, 150, 34, C.gold, 'left');
    for (var i = 0; i < NEEDED; i++) {
      var x = 470 + i * 110, r = results[i];
      var col = r === undefined ? C.fog : (r >= PASS ? C.gold : C.red);
      polyCircle(x, 74, 34, 6, col, 6, t);
      if (r !== undefined) game.draw.text(String(r), x, 76, { size: 28, color: col, bold: true, align: 'center' });
    }
    for (var m = 0; m < MAX_MISS; m++) game.draw.circle(860 + m * 80, 74, 24, m < misses ? C.red : '#3a3060');
    if (stroke && phase === 'draw') txt(accuracy() + '%', W - 60, 150, 44, C.guide, 'right');
    var low = timeLeft < 4 && Math.floor(t * 8) % 2 === 0;
    game.draw.rect(470, 186, 560, 18, '#3a3060');
    game.draw.rect(470, 186, 560 * Math.max(0, timeLeft / TIME_LIMIT), 18, low ? C.red : C.guide);
  }

  function drawResultPanel(t) {
    game.draw.rect(70, H * 0.3, W - 140, H * 0.36, C.ink, 0.93);
    strokePoly([[70, H * 0.3], [W - 70, H * 0.3], [W - 70, H * 0.66], [70, H * 0.66]], ok ? C.gold : C.red, 8);
    txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.35, 100, ok ? C.gold : C.red);
    var parts = [];
    for (var i = 0; i < results.length; i++) parts.push(results[i] + '%');
    txt(parts.join('  '), W / 2, H * 0.42, 52, C.white);
    txt('MISS ' + misses, W / 2, H * 0.47, 42, C.white);
    txt('SCORE ' + finalScore, W / 2, H * 0.52, 52, C.white);
    if (ok && finalScore > game.best) {
      if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, H * 0.58, 56, C.gold);
    } else txt('BEST ' + Math.max(game.best, ok ? finalScore : 0), W / 2, H * 0.58, 44, C.gold);
    if (!ok) {
      var lastAcc = results.length ? results[results.length - 1] : 0;
      if (misses >= MAX_MISS) txt('あと' + Math.max(1, PASS - lastAcc) + '%!', W / 2, H * 0.63, 52, C.gold);
      else txt('あと' + Math.max(1, NEEDED - passes) + '個!', W / 2, H * 0.63, 52, C.gold);
    }
  }

  function drawTitle(t) {
    game.draw.rect(0, 0, W, 226, C.ink);
    var y = H * 0.046 + Math.sin(t * 2) * 5;
    for (var k = 5; k >= 1; k--) game.draw.text(GAME_TITLE, W / 2 + k * 2, y + k * 2, { size: 92, color: k > 2 ? C.board : C.line, bold: true, align: 'center' });
    game.draw.text(GAME_TITLE, W / 2, y, { size: 92, color: C.ice, bold: true, align: 'center' });
    game.draw.text('HI-SCORE ' + game.best, W / 2, 182, { size: 38, color: C.gold, bold: true, align: 'center' });
    if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.86, 46, C.rail);
    else txt('TAP TO START', W / 2, H * 0.86, 44, C.white);
  }

  function drawScene(t) { drawArena(t); drawFigure(t); drawPeople(t); }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (badT > 0) badT -= dt;
    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      drawTitle(t);
      return;
    }
    if (state === S.RESULT) { drawScene(t); drawHud(t); drawResultPanel(t); return; }

    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'show'; phT = 0; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'stop') {
      hitStop -= dt;
      if (hitStop <= 0) { phase = 'outro'; outro = 1.8; }
    } else if (phase === 'outro') {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        drawScene(t); drawHud(t); drawResultPanel(t);
        var stats = { figures: results.length, passes: passes, misses: misses, accuracy: results.join('/') };
        if (ok) game.end.success(finalScore, stats); else game.end.failure(stats);
        return;
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else {
      if (phase !== 'judge') timeLeft -= dt;
      if (timeLeft < 4 && !tense) { tense = true; startBgm(true); }
      if (timeLeft <= 0) { timeLeft = 0; if (stroke && phase === 'draw') endStroke(); finish(false); }
      else stepRound(dt);
    }

    drawScene(t);
    drawHud(t);
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4, 120, C.rail);
    if (phase === 'outro') drawResultPanel(t);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    restartDemo();
    startBgm(false);
  });
})(game);
