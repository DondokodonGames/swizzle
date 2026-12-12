// J-N644-0002v2-asteroid-shard-airlock.js
// シャードエアロック — 残り空気を見ながら光る石を拾い集め、尽きる寸前にエアロックへ駆け戻る
// 操作: 地表をタップするとその地点へ跳ねて移動し、通り道の光る石を拾う。画面下のエアロック側をタップすると戻り始める。ゲージの赤い印は「戻るのに要る空気」
// 終わり: 3回の出撃で毎回空気が尽きる前に戻れば成功(拾った石×戻り際のぎりぎり倍率の合計がスコア)。外で空気が尽きると命綱で回収されて失敗
// @mechanic: near_miss
// @theme: asteroid_air_shard_return
// 世界観: 小惑星の表面で、観測基地の技術者が宇宙服の空気の残りを見ながら光る石のかけらを拾い集め、尽きる寸前にエアロックへ駆け戻る
// 残るもの: 正誤(CLEAR/GAME OVER) + 石の得点・PERFECT帰還数・最小残り空気(秒)
// スタイル: 80s NEON
// @art-direction: light
var STYLE = { bg: ['#000014', '#0a0040'], main: ['#00f0ff', '#ff2bd6', '#fff23a'], accent: ['#ff8a00', '#ffffff'] };

(function (game) {
  var W = game.canvas.width, H = game.canvas.height;
  // 80s NEON: 濃紺グラデ + 発光4色。外周に薄い同色を重ねた疑似グロー。点滅で語る
  var CY = STYLE.main[0], MG = STYLE.main[1], YL = STYLE.main[2], OR = STYLE.accent[0], WT = STYLE.accent[1];
  var NAVY = '#06062a';

  var TITLE = 'SHARD AIRLOCK';
  var SORTIES = 3;
  var AIR = [6.0, 5.5, 5.0];
  var TIME_LIMIT = 21;
  var SPEED = 560;
  var CXF = W / 2, CYF = H * 0.42, RAD = 470;
  var DOOR = { x: W / 2, y: H * 0.69 };
  var EXIT = { x: W / 2, y: H * 0.6 };
  var HOME_Y = H * 0.66;
  var WARN_T = 0.7;
  var GAUGE_X = 90, GAUGE_W = W - 180, GAUGE_Y = H * 0.8;

  var TECH_A = ['..wwww..', '.wccccw.', '.wcyycw.', '.wccccw.', 'owwwwwwo', 'owwwwwwo', '.ww..ww.', '.ww..ww.', 'ww....ww'];
  var TECH_B = ['..wwww..', '.wccccw.', '.wcyycw.', '.wccccw.', 'owwwwwwo', 'owwwwwwo', '.wwwwww.', '..w..w..', '..ww.ww.'];
  var TECH_C = ['..wwww..', '.wccccw.', '.wcccc w', '.wccccw.', 'wwwwwwo.', 'owwwwwwo', '.ww..ww.', '.ww..ww.', 'ww....ww'];
  var TECH_PAL = { w: '#e8f4ff', c: CY, y: WT, o: OR };
  var TECH_HL = { w: '#ffffff', c: '#ffffff', y: '#ffffff', o: '#ffffff' };
  var SHARD = ['..#..', '.#*#.', '#***#', '.#*#.', '..#..'];
  var BAG_ICON = ['.#.', '###', '.#.'];
  var DOOR_ICON = ['########', '#..##..#', '#..##..#', '#..##..#', '#..##..#', '########'];

  var MODE = 'ATTRACT';
  var w = null;
  var resultT = 0;
  var STARS = [];
  for (var si = 0; si < 60; si++) STARS.push({ x: (si * 197) % W, y: (si * 331) % (H * 0.75), p: si * 0.7 });

  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function fresh() {
    return {
      sortie: 0, air: AIR[0], airMax: AIR[0], tx: DOOR.x, ty: DOOR.y, gx: DOOR.x, gy: DOOR.y, homing: false,
      shards: [], bag: 0, score: 0, perfects: 0, edge: 99, returns: 0, trickle: 1.3, beepT: 0, clock: TIME_LIMIT,
      phase: 'ready', readyT: 0.8, exitT: 0, refillT: 0, stopT: 0, recallT: 0, partyT: 0, won: false, short: 0, hop: 0
    };
  }

  function addShard(minR, maxR, upper) {
    for (var tries = 0; tries < 12; tries++) {
      var a = upper ? game.random(Math.PI * 1.1, Math.PI * 1.9) : game.random(0, Math.PI * 2);
      var r = game.random(minR, maxR) * RAD;
      var x = CXF + Math.cos(a) * r, y = CYF + Math.sin(a) * r * 0.92;
      if (y > HOME_Y - 90) continue;
      var ok = true;
      for (var i = 0; i < w.shards.length; i++) if (dist(x, y, w.shards[i].x, w.shards[i].y) < 120) ok = false;
      if (!ok) continue;
      var dd = dist(x, y, DOOR.x, DOOR.y);
      w.shards.push({ x: x, y: y, v: dd > 760 ? 3 : dd > 480 ? 2 : 1, tw: game.random(0, 6) });
      return;
    }
  }

  function startSortie(i, air) {
    w.sortie = i;
    w.airMax = air;
    w.air = air;
    w.bag = 0;
    w.homing = false;
    w.tx = DOOR.x; w.ty = DOOR.y; w.gx = EXIT.x; w.gy = EXIT.y;
    w.shards = [];
    addShard(0.15, 0.4, false); addShard(0.2, 0.5, false);
    addShard(0.45, 0.7, false); addShard(0.5, 0.75, true); addShard(0.75, 0.92, true);
    w.trickle = 1.3;
    w.phase = 'exit';
    w.exitT = 0.35;
    game.audio.tone(392, 0.08, { wave: 'square', volume: 0.05, slide: 200 });
  }

  function returnCost() { return dist(w.tx, w.ty, DOOR.x, DOOR.y) / SPEED; }

  function act(x, y) {
    if (w.phase !== 'out') return;
    if (y > HOME_Y) {
      if (!w.homing) {
        w.homing = true;
        game.audio.play('se_jump', 0.3);
      } else game.audio.play('se_tap', 0.2);
      w.gx = DOOR.x; w.gy = DOOR.y;
      return;
    }
    var dx = x - CXF, dy = (y - CYF) / 0.92;
    var r = Math.sqrt(dx * dx + dy * dy);
    if (r > RAD * 0.93) { x = CXF + dx / r * RAD * 0.93; y = CYF + dy / r * RAD * 0.93 * 0.92; }
    w.homing = false;
    w.gx = x; w.gy = y;
    game.audio.play('se_tap', 0.3);
    game.fx.burst(x, y, { color: CY, count: 5, speed: 160 });
  }

  function grade() {
    var a = Math.max(0, w.air);
    var mult = 1, word = null, col = WT;
    if (a <= 0.4) { mult = 3; word = 'PERFECT'; col = YL; w.perfects++; }
    else if (a <= 1.0) { mult = 2; word = 'GOOD'; col = CY; }
    else if (a <= 2.0) { mult = 1.5; word = 'NICE'; col = MG; }
    var pts = Math.round(w.bag * 100 * mult);
    w.score += pts;
    w.returns++;
    if (a < w.edge) w.edge = a;
    if (word) game.feedback.good(DOOR.x, DOOR.y - 140, { text: word, color: col, size: 56 });
    else game.audio.play('se_good', 0.3);
    game.fx.popup('あと' + a.toFixed(1) + '秒', DOOR.x, DOOR.y - 230, { color: col, size: 44 });
    game.fx.popup('+' + pts + '  x' + mult, DOOR.x, DOOR.y - 300, { color: WT, size: 40 });
    if (w.returns === 2) { game.fx.popup('2 / ' + SORTIES, W / 2, H * 0.22, { color: MG, size: 64 }); game.audio.play('se_milestone', 0.5); }
    if (w.sortie + 1 >= SORTIES) {
      w.phase = 'party';
      w.partyT = 1.0;
      w.won = true;
      game.audio.play('se_powerup', 0.5);
    } else {
      w.phase = 'refill';
      w.refillT = 0.9;
    }
  }

  function airOut() {
    w.phase = 'stop';
    w.stopT = 0.45;
    w.short = returnCost();
    game.fx.flash('#ffffff', 0.14);
    game.audio.play('se_break', 0.45);
  }

  function advance(dt) {
    w.air -= dt;
    w.clock -= dt;
    if (w.beepT > 0) w.beepT -= dt;
    var d = dist(w.tx, w.ty, w.gx, w.gy);
    if (d > 1) {
      var st = Math.min(d, SPEED * dt);
      w.tx += (w.gx - w.tx) / d * st;
      w.ty += (w.gy - w.ty) / d * st;
      w.hop += dt;
    }
    for (var i = w.shards.length - 1; i >= 0; i--) {
      var s = w.shards[i];
      if (dist(w.tx, w.ty, s.x, s.y) < 64) {
        w.bag += s.v;
        w.shards.splice(i, 1);
        game.audio.play('se_coin', 0.4);
        game.fx.burst(s.x, s.y, { color: s.v === 3 ? MG : s.v === 2 ? YL : CY, count: 10, speed: 260 });
        game.fx.popup('+' + s.v, s.x, s.y - 50, { color: WT, size: 40 });
        if (w.bag >= 6 && w.bag - s.v < 6) { game.fx.popup('6', w.tx, w.ty - 140, { color: YL, size: 56 }); game.audio.play('se_milestone', 0.3); }
      }
    }
    w.trickle -= dt;
    if (w.trickle <= 0) { w.trickle = 1.3; if (w.shards.length < 6) addShard(0.6, 0.92, true); }
    if (w.homing && dist(w.tx, w.ty, DOOR.x, DOOR.y) < 6) { grade(); return; }
    var margin = w.air - returnCost();
    w.warn = margin <= WARN_T;
    if (w.warn && w.beepT <= 0) {
      w.beepT = margin <= 0 ? 0.12 : 0.22;
      game.audio.tone(margin <= 0 ? 1240 : 980, 0.05, { wave: 'square', volume: 0.05 });
    }
    if (w.air <= 0) { w.air = 0; airOut(); }
  }

  function settle() {
    var stats = { returns: w.returns, perfect: w.perfects, minAirLeft: w.edge === 99 ? 0 : Math.round(w.edge * 10) / 10 };
    MODE = 'RESULT';
    resultT = 0;
    if (w.won) { game.audio.play('se_success', 0.6); game.end.success(w.score, stats); }
    else { game.audio.play('se_failure', 0.6); game.end.failure(stats); }
  }

  function stepPlay(dt) {
    if (w.phase === 'ready') {
      w.readyT -= dt;
      if (w.readyT <= 0) startSortie(0, AIR[0]);
    } else if (w.phase === 'exit') {
      w.exitT -= dt;
      var k = 1 - Math.max(0, w.exitT) / 0.35;
      w.tx = DOOR.x; w.ty = DOOR.y + (EXIT.y - DOOR.y) * k;
      if (w.exitT <= 0) { w.phase = 'out'; w.gx = EXIT.x; w.gy = EXIT.y; }
    } else if (w.phase === 'out') {
      advance(dt);
    } else if (w.phase === 'refill') {
      w.refillT -= dt;
      w.air = Math.min(AIR[w.sortie + 1], w.air + dt * 9);
      w.airMax = AIR[w.sortie + 1];
      if (w.refillT <= 0) startSortie(w.sortie + 1, AIR[w.sortie + 1]);
    } else if (w.phase === 'stop') {
      w.stopT -= dt;
      if (w.stopT <= 0) {
        w.phase = 'recall';
        w.recallT = 1.0;
        game.feedback.bad(w.tx, w.ty - 60, { text: 'MISS', size: 60 });
      }
    } else if (w.phase === 'recall') {
      w.recallT -= dt;
      w.tx += (DOOR.x - w.tx) * Math.min(1, dt * 3);
      w.ty += (DOOR.y - w.ty) * Math.min(1, dt * 3);
      if (w.recallT <= 0) { w.phase = 'over'; if (MODE === 'PLAYING') settle(); }
    } else if (w.phase === 'party') {
      w.partyT -= dt;
      if (Math.floor(w.partyT * 10) % 3 === 0) game.fx.burst(game.random(200, 880), game.random(H * 0.25, H * 0.55), { color: [CY, MG, YL][Math.floor(game.random(0, 3))], count: 8, speed: 320 });
      if (w.partyT <= 0) { w.phase = 'over'; if (MODE === 'PLAYING') settle(); }
    }
  }

  // ── 描画(ネオン) ──────────────────────────────────
  function glowLine(x1, y1, x2, y2, col, wd) {
    game.draw.line(x1, y1, x2, y2, col, wd * 3);
    game.draw.line(x1, y1, x2, y2, NAVY, wd * 1.6);
    game.draw.line(x1, y1, x2, y2, col, wd);
  }
  function glowRing(x, y, r, col, wd, alpha) {
    game.draw.circle(x, y, r + wd * 1.5, col, 0.18 * alpha);
    game.draw.circle(x, y, r + wd * 0.5, col, alpha);
    game.draw.circle(x, y, r - wd * 0.5, NAVY);
  }

  function drawField() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, STYLE.bg[0]], [0.6, STYLE.bg[1]], [1, '#000008']]);
    for (var i = 0; i < STARS.length; i++) {
      var s = STARS[i];
      game.draw.rect(s.x, s.y, 4, 4, WT, 0.3 + 0.5 * Math.abs(Math.sin(t * 1.3 + s.p)));
    }
    // 小惑星の地表(多角形の発光輪郭)
    var N = 16, pts = [];
    for (var k = 0; k < N; k++) {
      var a = k / N * Math.PI * 2;
      var r = RAD * (0.98 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7));
      pts.push({ x: CXF + Math.cos(a) * r, y: CYF + Math.sin(a) * r * 0.92 });
    }
    game.draw.circle(CXF, CYF, RAD * 0.98, '#12124a', 0.9);
    for (var j = 0; j < N; j++) {
      var p1 = pts[j], p2 = pts[(j + 1) % N];
      glowLine(p1.x, p1.y, p2.x, p2.y, MG, 3);
    }
    // 地表の格子とクレーター
    for (var g = -3; g <= 3; g++) game.draw.line(CXF + g * 130, CYF - RAD * 0.8, CXF + g * 130, CYF + RAD * 0.8, CY, 1);
    for (var g2 = -3; g2 <= 3; g2++) game.draw.line(CXF - RAD * 0.85, CYF + g2 * 120, CXF + RAD * 0.85, CYF + g2 * 120, CY, 1);
    var cr = [[-220, -180, 70], [180, -260, 50], [240, 120, 80], [-260, 160, 46]];
    for (var c = 0; c < cr.length; c++) glowRing(CXF + cr[c][0], CYF + cr[c][1], cr[c][2], MG, 4, 0.6);
  }

  function drawAirlock() {
    var t = game.time.elapsed;
    var open = w.phase === 'exit' || w.phase === 'refill' || (w.homing && dist(w.tx, w.ty, DOOR.x, DOOR.y) < 160) || w.phase === 'recall';
    game.draw.rect(DOOR.x - 230, DOOR.y - 40, 460, 150, '#0c0c3a');
    glowLine(DOOR.x - 230, DOOR.y - 40, DOOR.x + 230, DOOR.y - 40, CY, 4);
    glowLine(DOOR.x - 230, DOOR.y - 40, DOOR.x - 230, DOOR.y + 110, CY, 4);
    glowLine(DOOR.x + 230, DOOR.y - 40, DOOR.x + 230, DOOR.y + 110, CY, 4);
    var gap = open ? 70 : 4;
    game.draw.rect(DOOR.x - 90, DOOR.y - 20, 90 - gap, 110, w.homing ? YL : '#2a2a7a');
    game.draw.rect(DOOR.x + gap, DOOR.y - 20, 90 - gap, 110, w.homing ? YL : '#2a2a7a');
    for (var l = 0; l < 4; l++) game.draw.circle(DOOR.x - 190 + l * 126 + (l > 1 ? 0 : 0), DOOR.y + 40, 10, Math.floor(t * 4 + l) % 4 === 0 ? OR : CY, 0.9);
  }

  function drawTether(hl) {
    var n = 14;
    var col = hl ? YL : CY;
    for (var i = 1; i < n; i++) {
      var k = i / n;
      var x = DOOR.x + (w.tx - DOOR.x) * k + Math.sin(k * Math.PI) * 30 * Math.sin(game.time.elapsed * 2);
      var y = DOOR.y + (w.ty - DOOR.y) * k;
      game.draw.circle(x, y, hl ? 7 : 4, col, hl ? 0.95 : 0.55);
    }
  }

  function drawShards() {
    var t = game.time.elapsed;
    for (var i = 0; i < w.shards.length; i++) {
      var s = w.shards[i];
      var col = s.v === 3 ? MG : s.v === 2 ? YL : CY;
      var pulse = 1 + 0.12 * Math.sin(t * 6 + s.tw);
      game.draw.circle(s.x, s.y, (26 + s.v * 10) * pulse, col, 0.18);
      game.draw.sprite(SHARD, { '#': col, '*': WT }, s.x, s.y, (6 + s.v * 3) * pulse, { anchor: 'center' });
    }
  }

  function drawTech(hl) {
    if (w.phase === 'refill' || (w.phase === 'party')) return;
    var moving = dist(w.tx, w.ty, w.gx, w.gy) > 2 && w.phase === 'out';
    var f = moving ? (Math.floor(w.hop * 8) % 2 ? TECH_A : TECH_B) : (Math.floor(game.time.elapsed * 1.5) % 3 === 0 ? TECH_C : TECH_A);
    var bounce = moving ? -Math.abs(Math.sin(w.hop * 8)) * 26 : Math.sin(game.time.elapsed * 3) * 4;
    game.draw.circle(w.tx, w.ty + 50, 40, '#000000', 0.4);
    game.draw.sprite(f, hl ? TECH_HL : TECH_PAL, w.tx, w.ty + bounce, hl ? 13 : 10, { anchor: 'center', flipX: w.gx < w.tx });
    // 空気のリング(24粒)。赤い粒=戻るのに要る分
    var n = 24, lit = Math.ceil(n * clamp(w.air / w.airMax, 0, 1)), need = Math.ceil(n * clamp(returnCost() / w.airMax, 0, 1));
    var blink = w.warn && Math.floor(game.time.elapsed * 10) % 2 === 0;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i / n * Math.PI * 2;
      var col = i >= lit ? '#202050' : i < need ? (blink ? WT : MG) : CY;
      game.draw.circle(w.tx + Math.cos(a) * 100, w.ty + Math.sin(a) * 100, 7, col, i >= lit ? 0.5 : 0.95);
    }
  }

  function drawGauge(hl) {
    var y = GAUGE_Y, hh = hl ? 110 : 80, yy = y - (hh - 80) / 2;
    game.draw.rect(GAUGE_X - 10, yy - 10, GAUGE_W + 20, hh + 20, CY, 0.25);
    game.draw.rect(GAUGE_X, yy, GAUGE_W, hh, '#0a0a30');
    var frac = clamp(w.air / w.airMax, 0, 1);
    var cost = clamp(returnCost() / w.airMax, 0, 1);
    var blink = w.warn && Math.floor(game.time.elapsed * 10) % 2 === 0;
    game.draw.rect(GAUGE_X, yy, GAUGE_W * frac, hh, hl ? WT : blink ? OR : CY, 0.9);
    game.draw.rect(GAUGE_X, yy, GAUGE_W * Math.min(cost, frac), hh, MG, 0.55);
    var mx = GAUGE_X + GAUGE_W * cost;
    glowLine(mx, yy - 24, mx, yy + hh + 24, MG, 4);
    label(Math.max(0, w.air).toFixed(1), GAUGE_X + GAUGE_W - 10, yy - 44, 40, hl ? WT : CY, 'right');
    // 帰還ボタン(エアロック側)
    game.draw.sprite(DOOR_ICON, { '#': w.homing ? YL : CY }, W / 2, H * 0.905, 14, { anchor: 'center', alpha: 0.9 });
    for (var b = 0; b < SORTIES; b++) game.draw.circle(W / 2 - 300 + b * 60 + (b > 0 ? 0 : 0), H * 0.905, 16, b < w.returns ? YL : b === w.sortie ? CY : '#202050');
  }

  function label(s, x, y, size, color, align) {
    game.draw.text(s, x, y, { size: size, color: color, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: size, color: '#ffffff', bold: true, align: align || 'center' });
    game.draw.text(s, x - 1, y - 1, { size: size, color: color, bold: true, align: align || 'center' });
  }

  function drawStage(hl) {
    drawField();
    drawShards();
    drawAirlock();
    if (w.phase !== 'refill' && w.phase !== 'ready') drawTether(w.phase === 'recall' || hl);
    drawTech(hl);
    drawGauge(hl);
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.16);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 210, '#000010', 0.7);
    label('SCORE ' + w.score, 40, 70, 46, YL, 'left');
    label((w.sortie + 1) + ' / ' + SORTIES, W - 40, 70, 44, CY, 'right');
    for (var i = 0; i < Math.min(w.bag, 12); i++) game.draw.sprite(BAG_ICON, { '#': MG }, 60 + i * 44, 150, 9, { anchor: 'center' });
    var progress = clamp(w.clock / TIME_LIMIT, 0, 1);
    game.draw.rect(W - 380, 140, 340, 14, '#202050');
    game.draw.rect(W - 380, 140, 340 * progress, 14, OR);
  }

  // ── ATTRACT(実ロジック+ボット) ─────────────────────
  var demo = { t: 0, hx: W / 2, hy: H * 0.5, press: 0, pend: null, greedy: false, stage: 0 };
  function botThink() {
    if (w.phase !== 'out' || demo.pend) return;
    if (!demo.greedy) {
      var reach = dist(demo.hx, demo.hy, W / 2, H * 0.9) / 2600;
      if (!w.homing && w.air - returnCost() <= 0.3 + reach) { demo.pend = { x: W / 2, y: H * 0.9 }; return; }
      if (dist(w.tx, w.ty, w.gx, w.gy) < 4 && !w.homing) {
        var best = null, bd = 1e9;
        for (var i = 0; i < w.shards.length; i++) {
          var s = w.shards[i];
          var go = dist(w.tx, w.ty, s.x, s.y) / SPEED, back = dist(s.x, s.y, DOOR.x, DOOR.y) / SPEED;
          if (go + back < w.air - 0.35 && go < bd) { bd = go; best = s; }
        }
        if (best) demo.pend = { x: best.x, y: best.y };
      }
    } else if (dist(w.tx, w.ty, w.gx, w.gy) < 4 && w.shards.length) {
      var far = w.shards[0];
      for (var j = 1; j < w.shards.length; j++) if (w.shards[j].y < far.y) far = w.shards[j];
      demo.pend = { x: far.x, y: far.y };
    }
  }
  function runDemo(dt) {
    demo.t += dt;
    demo.cyc = (demo.cyc || 0) + dt;
    if (w.phase === 'over') demo.overT = (demo.overT || 0) + dt;
    if (demo.t <= dt || demo.overT > 1.0 || demo.cyc > 14) {
      w = fresh();
      demo.cyc = 0;
      startSortie(0, 3.0);
      demo.greedy = false; demo.stage = 0; demo.overT = 0; demo.pend = null;
    }
    if (w.phase === 'refill' && demo.stage === 0) {
      w.refillT -= dt;
      if (w.refillT <= 0) { startSortie(1, 2.4); demo.greedy = true; demo.stage = 1; }
      return;
    }
    if (w.phase === 'party' && demo.stage === 0) { w.phase = 'refill'; w.refillT = 0.9; return; }
    botThink();
    if (demo.press > 0) demo.press -= dt;
    if (demo.pend) {
      var d = dist(demo.hx, demo.hy, demo.pend.x, demo.pend.y);
      var st = Math.min(d, 2600 * dt);
      if (d > 1) { demo.hx += (demo.pend.x - demo.hx) / d * st; demo.hy += (demo.pend.y - demo.hy) / d * st; }
      if (d < 20) { act(demo.pend.x, demo.pend.y); demo.press = 0.2; demo.pend = null; }
    }
    stepPlay(dt);
  }

  function begin() {
    w = fresh();
    MODE = 'PLAYING';
    game.audio.play('se_coin', 0.5);
  }

  game.onTap(function (x, y) {
    if (MODE === 'ATTRACT') { begin(); return; }
    if (MODE === 'RESULT') { game.audio.play('se_tap', 0.3); MODE = 'ATTRACT'; w = fresh(); demo.t = 0; return; }
    if (w.phase === 'out') act(x, y);
    else game.audio.tone(300, 0.04, { wave: 'triangle', volume: 0.03 });
  });

  game.onUpdate(function (dt) {
    if (!w) w = fresh();
    if (MODE === 'ATTRACT') {
      runDemo(dt);
      drawStage(w.phase === 'stop');
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 20, W, 200, '#000010', 0.6);
      label(TITLE, W / 2, 95, 84, MG);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 34, CY);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.965, 40, YL);
      else label('INSERT COIN', W / 2, H * 0.965, 36, CY);
      return;
    }
    if (MODE === 'RESULT') {
      resultT += dt;
      drawStage(false);
      game.draw.rect(0, H * 0.27, W, H * 0.3, '#000010', 0.85);
      label(w.won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.32, 88, w.won ? YL : MG);
      label('SCORE ' + w.score, W / 2, H * 0.39, 52, WT);
      label('PERFECT ' + w.perfects + '   ' + w.returns + ' / ' + SORTIES, W / 2, H * 0.44, 36, CY);
      if (!w.won) label('あと' + w.short.toFixed(1) + '秒', W / 2, H * 0.5, 52, YL);
      else if (w.score > game.best) label('NEW RECORD', W / 2, H * 0.5, 52, YL);
      else label('BEST ' + game.best, W / 2, H * 0.5, 40, WT);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.965, 34, WT);
      if (resultT > 9) { MODE = 'ATTRACT'; w = fresh(); demo.t = 0; }
      return;
    }
    stepPlay(dt);
    if (w.phase === 'out' || w.phase === 'refill') {
      if (w.phase === 'refill') w.clock -= dt;
      if (w.clock <= 0 && w.phase === 'out') { w.clock = 0; airOut(); }
    }
    drawStage(w.phase === 'stop');
    drawHud();
    if (w.phase === 'ready') label(w.readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42, 96, YL);
  });

  game.onStart(function () {
    game.audio.melody([
      ['E5', 0.5], ['B4', 0.5], ['G5', 0.75], ['F#5', 0.25], ['E5', 0.5], ['D5', 0.5],
      ['B4', 1], ['R', 0.5], ['A4', 0.25], ['B4', 0.25], ['D5', 0.5], ['E5', 0.5], ['G5', 0.5], ['B5', 1.5],
    ], { tempo: 118, wave: 'sawtooth', volume: 0.04, loop: true, bass: [['E2', 1], ['E2', 1], ['C3', 1], ['D3', 1]] });
    MODE = 'ATTRACT';
    w = fresh();
    demo.t = 0;
  });
})(game);
