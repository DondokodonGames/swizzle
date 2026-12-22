// J-N6434-0001v2-polar-base-pizza.js
// 越冬基地のピザ当番 — 注文札の絵の順番どおりに、回る具材台から具材を一つずつ引きずって生地の上へ並べていく
// 操作: 下でゆっくり回る具材台の器から、札で光っている次の具材を指でつまみ、上の生地まで運んで離す。台は途中で回る向きが変わる(赤い矢印の点滅が予告)(社内メモ。画面には出さない)
// 終わり: 3枚の注文(3・3・4品)を順番どおりに仕上げればCLEAR。順番違い3回か時間切れでGAME OVER
// @mechanic: drag_sort
// @theme: polar_base_pizza_order
// 世界観: 吹雪の夜の南極の観測基地の調理室で、越冬隊の調理担当が、端末から刷り出される隊員たちの絵の注文札どおりの順番で、回る具材台から具材を取ってピザ生地へ並べ、3人分を焼き窯へ送り出す
// 残るもの: 正誤(CLEAR/GAME OVER) + 仕上げた枚数・並べた具材の数・順番違いのスコア
// スタイル: 8bit PC MONITOR
// @art-direction: ice

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit PC MONITOR: 8色ベタ・細線とテキスト枠のUI・市松ディザで中間色
  var STYLE = { bg: ['#000000', '#101048'], main: ['#2828d8', '#28d8d8', '#f0f0f0'], accent: ['#e8e828', '#e02828'] };
  var P = { K: '#000000', B: '#2828d8', R: '#e02828', M: '#d828d8', G: '#28d828', C: '#28d8d8', Y: '#e8e828', W: '#f0f0f0', F: '#e8c8a0' };

  var GAME_TITLE = 'POLAR PIZZA';
  var TIME_LIMIT = 22;
  var ORDERS = [3, 3, 4];
  var NEEDED = 10;
  var MAX_MISS = 3;
  var DX = 540, DY = 1010, DR = 250;
  var CX = 540, CY = 1640, RX = 300, RY = 170, BOWL_R = 72;
  var LIFT = 70;

  var ICONS = [
    ['...GG...', '.RRGGRR.', 'RRRRRRRR', 'RRWRRRRR', 'RRRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..'],
    ['......YY', '....YYYY', '..YYYYKY', 'YYYYYYYY', 'YKYYYYYY', 'YYYYKYYY', 'YYYYYYYY', '........'],
    ['..WWWW..', '.WWWWWW.', 'WWWWWWWW', 'WWKWWKWW', '...WW...', '...WW...', '...WW...', '..WWWW..'],
    ['..GGGG..', '.GG..GG.', 'GG....GG', 'G......G', 'G......G', 'GG....GG', '.GG..GG.', '..GGGG..'],
    ['..MMMM..', '.MMWMMM.', 'MMMMMWMM', 'MWMMMMMM', 'MMMMWMMM', 'MMWMMMMM', '.MMMMWM.', '..MMMM..'],
    ['........', '..CCCC.C', '.CKCCCCC', 'CCCCCCCC', '.CCCCCCC', '..CCCC.C', '........', '........']
  ];
  var DITHER = (function () { var r = []; for (var y = 0; y < 16; y++) { var s = ''; for (var x = 0; x < 16; x++) s += (x + y) % 2 ? 'x' : '.'; r.push(s); } return r; })();
  function face(mood) {
    var f = ['..WWWWWW..', '.WHHHHHHW.', 'WHFFFFFFHW', 'WHFKFFKFHW', 'WHFFFFFFHW', 'WHFFRRFFHW', '.WHFFFFHW.', '..HHHHHH..', '.HHHHHHHH.', 'HHHHHHHHHH'];
    if (mood === 1) { f[4] = 'WHFRFFRFHW'; f[5] = 'WHFFRRFFHW'; f[3] = 'WHFKFFKFHW'; f[5] = 'WHFRRRRFHW'; }
    if (mood === 2) { f[2] = 'WHKKFFKKHW'; f[5] = 'WHFFKKFFHW'; }
    return f;
  }
  var CREW = [face(0), face(1), face(2)];
  var CREW_HOOD = ['#e02828', '#2828d8', '#28d828'];
  var COOK = [
    ['..WWWWWW..', '.WWWWWWWW.', '..WWWWWW..', '..FFFFFF..', '..FKFFKF..', '..FFFFFF..', '...FRRF...', '.BBBBBBBB.', 'BBBWWWWBBB', 'F.BWWWWB.F', '..BWWWWB..', '..BBBBBB..', '..K....K..', '.KK....KK.'],
    ['..WWWWWW..', '.WWWWWWWW.', '..WWWWWW..', '..FFFFFF..', '..FKFFKF..', '..FFFFFF..', '..FRRRRF..', 'FBBBBBBBBF', '.BBWWWWBB.', '..BWWWWB..', '..BWWWWB..', '..BBBBBB..', '.K......K.', 'KK......KK']
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var orderIdx, ticket, nextI, layers, held, returning, placedN, misses, score, finalScore, timeLeft;
  var rot, spin, dir, revT, revWarn, serveT, doughIn, wrongFx, crewMood, moodT, cookT, phase, ready, hitStop, outro, ok, tense, lastTick, hintT, snow;

  function txt(s, x, y, sz, col, al) {
    game.draw.text(s, x + 3, y + 3, { size: sz, color: P.B, bold: true, align: al || 'center', font: 'monospace' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: al || 'center', font: 'monospace' });
  }
  function frame(x, y, w, h, col, th) {
    var k = th || 2;
    game.draw.rect(x, y, w, k, col); game.draw.rect(x, y + h - k, w, k, col);
    game.draw.rect(x, y, k, h, col); game.draw.rect(x + w - k, y, k, h, col);
  }
  function dither(x, y, w, h, col) {
    for (var yy = y; yy < y + h; yy += 64) for (var xx = x; xx < x + w; xx += 64) game.draw.sprite(DITHER, { x: col }, xx, yy, 4);
  }
  function ellipseFill(cx, cy, rx, ry, col) {
    for (var dy = -ry; dy < ry; dy += 4) {
      var w = rx * Math.sqrt(Math.max(0, 1 - Math.pow((dy + 2) / ry, 2)));
      game.draw.rect(cx - w, cy + dy, w * 2, 4, col);
    }
  }

  function newTicket() {
    var len = ORDERS[orderIdx];
    var kinds = [0, 1, 2, 3, 4, 5];
    for (var k = kinds.length - 1; k > 0; k--) { var z = Math.floor(game.random(0, k + 1)) % (k + 1); var tmp = kinds[k]; kinds[k] = kinds[z]; kinds[z] = tmp; }
    ticket = kinds.slice(0, len);
    nextI = 0; layers = []; crewMood = 0;
  }

  function initGame() {
    orderIdx = 0; newTicket();
    held = null; returning = []; placedN = 0; misses = 0; score = 0; finalScore = 0; timeLeft = TIME_LIMIT;
    rot = game.random(0, Math.PI * 2); spin = 0.45; dir = 1; revT = 3.2; revWarn = 0;
    serveT = 0; doughIn = 0; wrongFx = null; moodT = 0; cookT = 0;
    phase = 'ready'; ready = 0.8; hitStop = 0; outro = 0; ok = false; tense = false; lastTick = -1; hintT = 1.2;
    if (!snow) { snow = []; for (var i = 0; i < 24; i++) snow.push({ x: game.random(800, 1040), y: game.random(250, 470), s: game.random(60, 160) }); }
  }

  function bowlPos(i) {
    var a = rot + i * Math.PI / 3;
    return { x: CX + Math.cos(a) * RX, y: CY + Math.sin(a) * RY };
  }
  function bowlAt(x, y) {
    var best = -1, bd = BOWL_R + 30;
    for (var i = 0; i < 6; i++) { var b = bowlPos(i); var d = Math.hypot(x - b.x, y - b.y); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  // ── 実ロジック: 具材を(x,y)に離す(デモも同じ関数) ──
  function dropIng(h, x, y, isDemo) {
    var onDough = Math.hypot(x - DX, y - DY) < DR + 20 && serveT <= 0;
    if (!onDough) {
      returning.push({ kind: h.kind, bowl: h.bowl, x: x, y: y, t: 0.3 });
      if (!isDemo) game.audio.play('se_tap', 0.3);
      return;
    }
    var want = ticket[nextI];
    if (h.kind === want) {
      var dx = x - DX, dy = y - DY, d = Math.hypot(dx, dy);
      if (d > DR - 70) { dx *= (DR - 70) / d; dy *= (DR - 70) / d; }
      layers.push({ kind: h.kind, x: dx, y: dy, pop: 1 });
      nextI++; placedN++; cookT = 0.6;
      if (isDemo) { game.fx.burst(x, y, { color: P.Y, count: 10, speed: 260 }); return; }
      score += 100;
      game.feedback.good(x, y - 40, { text: 'GOOD', color: P.C });
      if (nextI >= ticket.length) serve();
      return;
    }
    // 順番違い: 具材をはじき、札の正しい絵を点滅させる
    wrongFx = { kind: h.kind, bowl: h.bowl, x: x, y: y, t: 0.38 };
    crewMood = 2; moodT = 1.0;
    if (isDemo) { game.fx.burst(x, y, { color: P.R, count: 10, speed: 240 }); game.audio.tone('D3', 0.12, { wave: 'square', volume: 0.04 }); return; }
    misses++;
    hitStop = 0.38;
    game.feedback.bad(x, y, { text: 'MISS' });
    if (misses >= MAX_MISS) finish(false);
  }

  function serve() {
    crewMood = 1; moodT = 1.2;
    score += 150 + Math.round(Math.max(0, timeLeft) * 4);
    orderIdx++;
    if (orderIdx >= ORDERS.length) { finish(true); return; }
    game.audio.play('se_milestone', 0.6);
    game.fx.popup(orderIdx + ' / ' + ORDERS.length, DX, DY - 320, { color: P.Y, size: 76 });
    serveT = 0.7;
    spin = [0.45, 0.62, 0.8][orderIdx];
  }

  function finish(win) {
    if (phase === 'stop' || phase === 'outro') return;
    ok = win; phase = 'stop'; hitStop = 0.5; held = null;
    game.audio.stopBgm();
    if (win) {
      score += Math.round(timeLeft * 30);
      cookT = 4;
      game.fx.flash(P.Y, 0.3);
      game.audio.play('se_success', 0.7);
      for (var i = 0; i < 5; i++) game.fx.burst(DX - 300 + i * 150, DY, { color: [P.R, P.Y, P.G, P.C, P.M][i], count: 14, speed: 480 });
    } else {
      crewMood = 2; moodT = 4;
      game.feedback.bad(DX, DY, { text: timeLeft <= 0 ? 'TIME UP' : 'GAME OVER' });
      game.audio.play('se_failure', 0.6);
    }
    finalScore = score;
  }

  function startBgm(fast) {
    game.audio.melody([
      ['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 1],
      ['F5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5], ['C5', 0.5], ['A4', 1]
    ], { tempo: fast ? 176 : 140, wave: 'square', volume: 0.05, loop: true, bass: [['A2', 2], ['F2', 2], ['D3', 2], ['E2', 2]] });
  }

  // ── 入力 ──
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.6); state = S.PLAYING; initGame(); startBgm(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.4); state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || phase !== 'play' || hitStop > 0 || held) return;
    var b = bowlAt(x, y);
    if (b >= 0) {
      held = { kind: b, bowl: b, x: x, y: y - LIFT };
      game.audio.play('se_jump', 0.35);
      game.fx.burst(x, y, { color: P.W, count: 6, speed: 150 });
    } else {
      game.audio.tone('C3', 0.05, { wave: 'square', volume: 0.03 });
      game.fx.burst(x, y, { color: P.B, count: 3, speed: 80 });
    }
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || !held) return;
    var wasOn = Math.hypot(held.x - DX, held.y - DY) < DR;
    held.x = x; held.y = y - LIFT;
    if (!wasOn && Math.hypot(held.x - DX, held.y - DY) < DR) game.audio.tone('G5', 0.03, { wave: 'triangle', volume: 0.03 });
  });
  game.onRelease(function (x, y) {
    if (state !== S.PLAYING || !held) return;
    var h = held;
    held = null;
    if (phase !== 'play') { game.audio.play('se_tap', 0.2); return; }
    dropIng(h, x, y - LIFT, false);
  });

  // ── 回る具材台(向きの反転は 0.7 秒前に予告) ──
  function stepCarousel(dt, allowRev) {
    rot += spin * dir * dt;
    if (!allowRev) return;
    revT -= dt;
    if (revT <= 0.7 && revWarn <= 0 && revT > 0) { revWarn = 0.7; game.audio.tone('A5', 0.1, { wave: 'square', volume: 0.05, slide: -200 }); }
    if (revWarn > 0) revWarn -= dt;
    if (revT <= 0) { dir = -dir; revT = 3.2; revWarn = 0; game.audio.tone('E4', 0.08, { wave: 'square', volume: 0.05 }); }
  }

  // ── ATTRACT ゴースト実演(実ロジック): 札の1番目を生地へ / 違う具材を生地へ→はじかれる / 札の2番目を生地へ ──
  var demo = { t: 0, gx: W / 2, gy: H * 0.8, press: false, cur: -1, bowl: 0, done: -1 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 6.4;
    if (cyc < dt || demo.t <= dt) { initGame(); phase = 'demo'; demo.cur = -1; demo.done = -1; spin = 0.35; }
    stepCarousel(dt, false);
    demo.press = false;
    var k = Math.floor((cyc - 0.5) / 1.6);
    if (cyc < 0.5 || k > 2) {
      held = null;
      demo.gx += (W * 0.5 - demo.gx) * Math.min(1, dt * 3); demo.gy += (H * 0.68 - demo.gy) * Math.min(1, dt * 3);
      return;
    }
    if (demo.cur !== k) {
      demo.cur = k;
      var want = ticket[nextI];
      demo.bowl = k === 1 ? (want + 2) % 6 : want;
    }
    var f = (cyc - 0.5 - k * 1.6) / 1.6;
    var bp = bowlPos(demo.bowl);
    var ex = DX + (k - 1) * 120, ey = DY + (k === 1 ? -60 : 50) + LIFT;
    if (f < 0.3) {
      demo.gx += (bp.x - demo.gx) * Math.min(1, dt * 14); demo.gy += (bp.y - demo.gy) * Math.min(1, dt * 14);
    } else if (f < 0.82) {
      if (!held) { held = { kind: demo.bowl, bowl: demo.bowl, x: demo.gx, y: demo.gy - LIFT }; demo.sx = demo.gx; demo.sy = demo.gy; }
      var e = (f - 0.3) / 0.52; e = e * e * (3 - 2 * e);
      demo.gx = demo.sx + (ex - demo.sx) * e; demo.gy = demo.sy + (ey - demo.sy) * e;
      demo.press = true;
      held.x = demo.gx; held.y = demo.gy - LIFT;
    } else if (demo.done < k && held) {
      demo.done = k;
      var h = held; held = null;
      dropIng(h, ex, ey - LIFT, true);
    }
  }

  function tickAnim(dt) {
    if (moodT > 0) { moodT -= dt; if (moodT <= 0) crewMood = 0; }
    if (cookT > 0) cookT -= dt;
    if (wrongFx) { wrongFx.t -= dt; if (wrongFx.t <= 0) { returning.push({ kind: wrongFx.kind, bowl: wrongFx.bowl, x: wrongFx.x, y: wrongFx.y, t: 0.3 }); wrongFx = null; } }
    for (var i = returning.length - 1; i >= 0; i--) {
      var r = returning[i], b = bowlPos(r.bowl);
      r.x += (b.x - r.x) * Math.min(1, dt * 12); r.y += (b.y - r.y) * Math.min(1, dt * 12);
      r.t -= dt; if (r.t <= 0) returning.splice(i, 1);
    }
    for (var l = 0; l < layers.length; l++) if (layers[l].pop > 0) layers[l].pop = Math.max(0, layers[l].pop - dt * 3);
    if (serveT > 0) {
      serveT -= dt;
      if (serveT <= 0) { newTicket(); doughIn = 0.4; }
    }
    if (doughIn > 0) doughIn = Math.max(0, doughIn - dt);
    for (var s = 0; s < snow.length; s++) {
      var f = snow[s];
      f.x -= f.s * dt; f.y += f.s * 0.6 * dt;
      if (f.x < 800 || f.y > 470) { f.x = 1040; f.y = 250 + (f.y - 250) % 220 * 0.5; }
    }
  }

  // ── 描画 ──
  function drawKitchen(t) {
    game.draw.gradient(0, H, [[0, P.K], [0.5, '#101048'], [1, P.K]]);
    dither(0, 228, W, 260, P.B);
    // 窓の外: 吹雪とオーロラ
    game.draw.rect(800, 250, 240, 220, P.K);
    for (var a = 0; a < 2; a++) {
      var col = a === 0 ? P.G : P.C;
      for (var x = 800; x < 1040; x += 16) {
        var y1 = 300 + a * 26 + Math.sin(x * 0.03 + t * 1.5 + a) * 18, y2 = 300 + a * 26 + Math.sin((x + 16) * 0.03 + t * 1.5 + a) * 18;
        game.draw.line(x, y1, x + 16, y2, col, 3);
      }
    }
    game.draw.rect(800, 430, 240, 40, P.W);
    for (var s = 0; s < snow.length; s++) game.draw.rect(snow[s].x, snow[s].y, 5, 5, P.W);
    frame(800, 250, 240, 220, P.W, 3);
    game.draw.rect(918, 250, 3, 220, P.W);
    // 調理台
    game.draw.rect(150, 720, W - 300, 580, P.B);
    dither(150, 720, W - 300, 580, P.K);
    frame(150, 720, W - 300, 580, P.C, 2);
  }

  function drawTicket(t) {
    game.draw.rect(40, 250, 740, 220, P.K);
    game.draw.rect(40, 250, 740, 30, P.B);
    for (var q = 0; q < 3; q++) game.draw.rect(700 + q * 24, 258, 14, 14, q === orderIdx % 3 ? P.Y : P.W);
    frame(40, 250, 740, 220, P.W, 2);
    var hood = {};
    for (var k in P) hood[k] = P[k];
    hood.H = CREW_HOOD[orderIdx % 3];
    var bob = crewMood === 1 ? Math.abs(Math.sin(t * 10)) * 10 : 0;
    game.draw.sprite(CREW[crewMood], hood, 64, 300 - bob, 15);
    if (serveT > 0) return;
    for (var i = 0; i < ticket.length; i++) {
      var x = 250 + i * 132, y = 330;
      var isNext = i === nextI, done = i < nextI;
      game.draw.sprite(ICONS[ticket[i]], P, x, y, 11);
      if (done) { dither(x - 4, y - 4, 96, 96, P.K); game.draw.line(x + 20, y + 50, x + 40, y + 74, P.G, 6); game.draw.line(x + 40, y + 74, x + 80, y + 18, P.G, 6); }
      if (isNext) {
        var on = Math.floor(t * 5) % 2 === 0 || (wrongFx && Math.floor(t * 16) % 2 === 0);
        frame(x - 10, y - 10, 108, 108, wrongFx ? P.R : (on ? P.Y : P.W), wrongFx ? 6 : 4);
      }
      if (i < ticket.length - 1) { game.draw.line(x + 102, y + 30, x + 116, y + 44, P.W, 3); game.draw.line(x + 116, y + 44, x + 102, y + 58, P.W, 3); }
      game.draw.text(String(i + 1), x + 44, y + 118, { size: 24, color: P.C, bold: true, align: 'center', font: 'monospace' });
    }
  }

  function drawPizza(t) {
    var oy = 0, sc = 1;
    if (serveT > 0) { var k = 1 - serveT / 0.7; oy = -k * 640; sc = 1 - k * 0.6; }
    if (doughIn > 0) oy = (doughIn / 0.4) * 500;
    var cx = DX, cy = DY + oy, r = DR * sc;
    if (serveT <= 0 && doughIn <= 0) {
      // 生地のまわりの受け皿の光(置き場)
      var glow = held ? 0.35 + 0.25 * Math.sin(t * 10) : 0.12;
      game.draw.circle(cx, cy, r + 28, P.C, glow);
    }
    game.draw.circle(cx, cy, r, P.Y);
    game.draw.circle(cx, cy, r - 26 * sc, P.W);
    for (var l = 0; l < layers.length; l++) {
      var L = layers[l];
      var ps = 1 + L.pop * 0.25;
      if (L.kind === 0) game.draw.circle(cx, cy, (r - 40 * sc) * ps, P.R);
      else if (L.kind === 1) {
        for (var c = 0; c < 14; c++) {
          var a = c * 2.4, rr = (40 + (c * 37) % 150) * sc;
          game.draw.rect(cx + Math.cos(a) * rr - 24 * sc, cy + Math.sin(a) * rr - 14 * sc, 48 * sc * ps, 28 * sc * ps, P.Y);
        }
      } else {
        var offs = [[0, 0], [-60, 40], [55, -45]];
        for (var o = 0; o < 3; o++) game.draw.sprite(ICONS[L.kind], P, cx + (L.x + offs[o][0]) * sc, cy + (L.y + offs[o][1]) * sc, 7 * sc * ps, { anchor: 'center' });
      }
    }
  }

  function drawCarousel(t) {
    ellipseFill(CX, CY + 24, RX + 110, RY + 70, '#101048');
    ellipseFill(CX, CY, RX + 110, RY + 70, P.B);
    for (var k = 0; k < 40; k++) {
      var a1 = k / 40 * Math.PI * 2, a2 = (k + 1) / 40 * Math.PI * 2;
      game.draw.line(CX + Math.cos(a1) * (RX + 110), CY + Math.sin(a1) * (RY + 70), CX + Math.cos(a2) * (RX + 110), CY + Math.sin(a2) * (RY + 70), P.W, 2);
    }
    ellipseFill(CX, CY, 90, 52, P.K);
    // 回る向きの矢印(反転の予告で赤く点滅)
    var warn = revWarn > 0 && Math.floor(t * 12) % 2 === 0;
    for (var m = 0; m < 4; m++) {
      var am = rot + Math.PI / 6 + m * Math.PI / 2;
      var ax = CX + Math.cos(am) * (RX + 70), ay = CY + Math.sin(am) * (RY + 44);
      var tx = -Math.sin(am) * dir, ty = Math.cos(am) * dir * 0.57;
      var tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
      var col = warn ? P.R : P.C, w = warn ? 6 : 3;
      game.draw.line(ax - tx * 24, ay - ty * 24, ax + tx * 24, ay + ty * 24, col, w);
      game.draw.line(ax + tx * 24, ay + ty * 24, ax + tx * 6 - ty * 14, ay + ty * 6 + tx * 14, col, w);
      game.draw.line(ax + tx * 24, ay + ty * 24, ax + tx * 6 + ty * 14, ay + ty * 6 - tx * 14, col, w);
    }
    var order = [0, 1, 2, 3, 4, 5].sort(function (a, b) { return bowlPos(a).y - bowlPos(b).y; });
    var want = ticket[nextI];
    for (var j = 0; j < 6; j++) {
      var i = order[j], b = bowlPos(i);
      game.draw.circle(b.x, b.y + 8, BOWL_R, P.K);
      game.draw.circle(b.x, b.y, BOWL_R, P.W);
      game.draw.circle(b.x, b.y, BOWL_R - 8, P.K);
      var bob = Math.sin(t * 3 + i) * 4;
      game.draw.sprite(ICONS[i], P, b.x, b.y + bob, 10, { anchor: 'center' });
      if (state === S.PLAYING && phase === 'play' && i === want && hintT > 0) frame(b.x - BOWL_R - 6, b.y - BOWL_R - 6, BOWL_R * 2 + 12, BOWL_R * 2 + 12, P.Y, 4);
    }
  }

  function drawFloating(t) {
    for (var i = 0; i < returning.length; i++) game.draw.sprite(ICONS[returning[i].kind], P, returning[i].x, returning[i].y, 9, { anchor: 'center', alpha: 0.8 });
    if (held) {
      game.draw.circle(held.x + 16, held.y + 40, 40, P.K, 0.5);
      game.draw.sprite(ICONS[held.kind], P, held.x, held.y, 13, { anchor: 'center' });
    }
    if (wrongFx) {
      var fl = Math.floor(t * 20) % 2 === 0;
      if (fl) game.draw.rect(wrongFx.x - 70, wrongFx.y - 70, 140, 140, P.W);
      game.draw.sprite(ICONS[wrongFx.kind], P, wrongFx.x, wrongFx.y, 15, { anchor: 'center' });
      frame(wrongFx.x - 74, wrongFx.y - 74, 148, 148, P.R, 6);
    }
  }

  function drawCook(t) {
    var y = H * 0.9 + Math.sin(t * 2.4) * 4 - (cookT > 0 ? Math.abs(Math.sin(t * 9)) * 20 : 0);
    game.draw.sprite(COOK[cookT > 0 ? 1 : Math.floor(t * 1.5) % 2 === 0 ? 0 : 0], P, 96, y, 10, { anchor: 'center' });
    game.draw.circle(96 + Math.sin(t * 3) * 6, y - 110 - (t * 30) % 40, 6, P.W, 0.5);
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 226, P.K);
    frame(8, 8, W - 16, 210, P.C, 2);
    txt(orderIdx + ' / ' + ORDERS.length, 50, 80, 68, P.Y, 'left');
    txt('SCORE ' + score, 50, 152, 34, P.W, 'left');
    for (var m = 0; m < MAX_MISS; m++) {
      var used = m < misses;
      game.draw.rect(560 + m * 80, 56, 56, 48, used ? P.R : P.B);
      frame(560 + m * 80, 56, 56, 48, P.W, 2);
    }
    var low = timeLeft < 5 && Math.floor(t * 8) % 2 === 0;
    game.draw.rect(560, 150, 460, 26, P.B);
    game.draw.rect(560, 150, 460 * Math.max(0, timeLeft / TIME_LIMIT), 26, low ? P.R : P.G);
    frame(560, 150, 460, 26, P.W, 2);
  }

  function drawResultPanel(t) {
    game.draw.rect(70, H * 0.3, W - 140, H * 0.36, P.K, 0.94);
    frame(70, H * 0.3, W - 140, H * 0.36, ok ? P.Y : P.R, 6);
    game.draw.rect(70, H * 0.3, W - 140, 34, ok ? P.B : P.R);
    txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.355, 100, ok ? P.Y : P.R);
    txt(orderIdx + ' / ' + ORDERS.length, W / 2, H * 0.42, 64, P.W);
    txt('MISS ' + misses + '  ' + placedN + ' / ' + NEEDED, W / 2, H * 0.47, 42, P.C);
    txt('SCORE ' + finalScore, W / 2, H * 0.52, 52, P.W);
    if (ok && finalScore > game.best) {
      if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, H * 0.58, 56, P.Y);
    } else txt('BEST ' + Math.max(game.best, ok ? finalScore : 0), W / 2, H * 0.58, 44, P.Y);
    if (!ok) txt('あと' + Math.max(1, ORDERS.length - orderIdx) + '枚!', W / 2, H * 0.63, 52, P.Y);
  }

  function drawScene(t) {
    drawKitchen(t);
    drawTicket(t);
    drawPizza(t);
    drawCarousel(t);
    drawCook(t);
    drawFloating(t);
  }

  function drawTitle(t) {
    game.draw.rect(0, 0, W, 226, P.K);
    frame(8, 8, W - 16, 210, P.C, 2);
    var y = H * 0.048;
    game.draw.text(GAME_TITLE, W / 2 + 5, y + 5, { size: 92, color: P.B, bold: true, align: 'center', font: 'monospace' });
    game.draw.text(GAME_TITLE, W / 2, y, { size: 92, color: Math.floor(t * 3) % 2 === 0 ? P.Y : P.W, bold: true, align: 'center', font: 'monospace' });
    game.draw.text('HI-SCORE ' + game.best, W / 2, 180, { size: 38, color: P.C, bold: true, align: 'center', font: 'monospace' });
    if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.705, 46, P.Y);
    else txt('TAP TO START', W / 2, H * 0.705, 44, P.W);
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (state === S.ATTRACT) {
      if (ticket === undefined) initGame();
      stepDemo(dt);
      tickAnim(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      drawTitle(t);
      return;
    }
    if (state === S.RESULT) { drawScene(t); drawHud(t); drawResultPanel(t); return; }

    tickAnim(dt);
    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (hitStop > 0) hitStop -= dt;
      else {
        timeLeft -= dt; hintT -= dt;
        stepCarousel(dt, orderIdx >= 1);
        if (held && serveT <= 0) {
          // つまんだまま放置: 3秒で器へ戻る
          held.age = (held.age || 0) + dt;
          if (held.age > 3) { returning.push({ kind: held.kind, bowl: held.bowl, x: held.x, y: held.y, t: 0.3 }); held = null; game.audio.play('se_tap', 0.2); }
        }
        if (timeLeft < 5 && !tense) { tense = true; startBgm(true); }
        if (timeLeft < 5 && Math.ceil(timeLeft) !== lastTick) { lastTick = Math.ceil(timeLeft); game.audio.tone('B5', 0.06, { wave: 'square', volume: 0.05 }); }
        if (timeLeft <= 0) { timeLeft = 0; finish(false); }
      }
    } else if (phase === 'stop') {
      hitStop -= dt;
      if (hitStop <= 0) { phase = 'outro'; outro = 1.8; }
    } else if (phase === 'outro') {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        drawScene(t); drawHud(t); drawResultPanel(t);
        var stats = { served: orderIdx, orders: ORDERS.length, placed: placedN, misses: misses };
        if (ok) game.end.success(finalScore, stats); else game.end.failure(stats);
        return;
      }
    }

    drawScene(t);
    drawHud(t);
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.52, 120, P.Y);
    if (phase === 'play' && hintT > 0 && !held) {
      // 開始時お手本: 札で光る具材の器から生地へ一度だけ引き上げて見せる
      var b = bowlPos(ticket[nextI]);
      var k = 1 - hintT / 1.2;
      game.draw.hand(b.x + (DX - b.x) * k, b.y + (DY + LIFT - b.y) * k, { press: true, scale: 12, alpha: 0.7 });
    }
    if (phase === 'outro') drawResultPanel(t);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame();
    startBgm(false);
  });
})(game);
