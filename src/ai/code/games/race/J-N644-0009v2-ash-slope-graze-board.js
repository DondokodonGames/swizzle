// J-N644-0009v2-ash-slope-graze-board.js
// アッシュスロープグレイズ — 灰の斜面をジグザグに滑り、突き出た岩の脇をすれすれにかすめて麓へ戻る
// 操作: 画面に触れるたびに板の向きが左右に切り替わる(ジグザグ滑走)。ぶつかる向きの岩は赤く点滅するので、ぎりぎりまで引きつけてから切り返すほど高得点
// 終わり: 20秒滑り切って麓の観測小屋に着けば成功(かすめ得点の合計がスコア)。岩にぶつかると柔らかい灰に転がり込んで失敗
// @mechanic: near_miss
// @theme: volcanic_ash_slope_graze
// 世界観: 噴煙のおさまった火山の灰の斜面で、観測所の新人研究員が板に乗って滑り降り、突き出た岩の脇すれすれをかすめながら麓の観測小屋へ戻る
// 残るもの: 正誤(CLEAR/GAME OVER) + かすめ得点・PERFECT数・最接近(cm)
// スタイル: 90s LOW POLY
// @art-direction: stone
var STYLE = { bg: ['#4a4252', '#9a8e92', '#c9bdb0'], main: ['#6e6670', '#3a343e', '#e8e0d4'], accent: ['#ff7a2a', '#3ad0ff'] };

(function (game) {
  var W = game.canvas.width, H = game.canvas.height;
  // 90s LOW POLY: 輪郭は line、面は横ストリップ塗り。頂点ジッター、遠景はフォグで潰す
  var FOG = STYLE.bg[1], ASH = STYLE.bg[2], ROCK_L = STYLE.main[0], ROCK_D = STYLE.main[1], INK = '#221e26';
  var ORANGE = STYLE.accent[0], SKY = STYLE.accent[1], RED = '#ff3a3a', GOLD = '#ffd84a';

  var TIME_LIMIT = 20;
  var VX = W / 2, HY = H * 0.3, RY = H * 0.7;
  var HALF = 470;
  var RIDER_R = 0.07;
  var CM_PER_UNIT = 300;
  var WARN_T = 0.75;

  var RIDER_A = [
    '....hhhh....', '...hhhhhh...', '...hggggh...', '....ssss....', '..oooooooo..', '.oooowwoooo.',
    'oo.oooooo.oo', 's..oooooo..s', '...pppppp...', '...pp..pp...', '..ppp..ppp..', '..kk....kk..'
  ];
  var RIDER_B = [
    '............', '....hhhh....', '...hhhhhh...', '...hggggh...', '....ssss....', '.oooooooooo.',
    'oo.oowwooo.o', 's..oooooo..s', '...pppppp...', '..pppppppp..', '..ppp..ppp..', '..kk....kk..'
  ];
  var RIDER_LEAN = [
    '.....hhhh...', '....hhhhhh..', '....hggggh..', '.....ssss...', '...oooooooo.', '..oooowwooos',
    '.oo.oooooo..', 's...oooooo..', '....pppppp..', '...pp...pp..', '..ppp...ppp.', '..kk.....kk.'
  ];
  var TUMBLE_A = ['..oooo..', '.ohhhho.', 'ohhgghho', 'oossssoo', 'oppppppo', '.oppppo.', '..oooo..'];
  var TUMBLE_B = ['..oooo..', '.oppppo.', 'oppppppo', 'oossssoo', 'ohhgghho', '.ohhhho.', '..oooo..'];
  var RIDER_PAL = { h: '#f2f2f2', g: SKY, s: '#f0c8a0', o: ORANGE, w: '#ffffff', p: '#3a4a7a', k: INK };
  var RIDER_HL = { h: '#ffffff', g: '#ffffff', s: '#ffffff', o: '#ffffff', w: '#ffffff', p: '#ffffff', k: '#ffffff' };
  var CHEV_L = ['...#', '..##', '.###', '####', '.###', '..##', '...#'];
  var CHEV_R = ['#...', '##..', '###.', '####', '###.', '##..', '#...'];
  var HUT_ICON = ['..##..', '.####.', '######', '#o##o#', '#o##o#', '######'];

  var MODE = 'ATTRACT';
  var w = null;
  var resultT = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function proj(p) { var e = p * p; return { y: HY + (RY - HY) * e, s: 0.05 + 0.95 * e }; }
  function sx(xw, s) { return VX + xw * HALF * s; }
  function jit() { return game.random(-1.5, 1.5); }

  function fresh() {
    return {
      rx: 0, dir: 1, lean: 0, rocks: [], spawnT: 0.5, spawned: 0, scroll: 0,
      score: 0, chain: 0, perfects: 0, grazes: 0, closest: 999, clock: TIME_LIMIT, elapsed: 0,
      phase: 'ready', readyT: 0.8, stopT: 0, tumbleT: 0, partyT: 0, won: false, culprit: null,
      halfDone: false, padFlash: 0, failCm: 0
    };
  }

  function prog() { return clamp(w.elapsed / TIME_LIMIT, 0, 1); }
  function latSpeed() { return 0.95 + 0.4 * prog(); }
  function approach() { return 1.7 - 0.6 * prog(); }

  function predictX(tArr, dir) { return clamp(w.rx + dir * latSpeed() * tArr, -1, 1); }

  function spawnRock() {
    var tA = approach();
    var r = game.random(0.11, 0.17);
    var x;
    if (w.spawned % 3 !== 2) x = clamp(predictX(tA, w.dir) + game.random(-0.08, 0.08), -0.95, 0.95);
    else x = game.random(-0.9, 0.9);
    w.rocks.push({ x: x, p: 0, r: r, warned: false, done: false, botFlip: false, shade: game.random(0, 1) });
    w.spawned++;
  }

  function flip() {
    if (w.phase !== 'run') return;
    w.dir = -w.dir;
    w.lean = w.dir;
    w.padFlash = 0.18;
    game.audio.play('se_jump', 0.25);
    game.fx.burst(sx(w.rx, 1), RY + 30, { color: ASH, count: 6, speed: 220 });
  }

  function judge(rk) {
    rk.done = true;
    var gap = Math.abs(w.rx - rk.x) - (rk.r + RIDER_R);
    if (gap < 0) { crash(rk, gap); return; }
    var cm = Math.round(gap * CM_PER_UNIT);
    var x = sx(rk.x, 1), y = RY - 80;
    if (cm <= 100) {
      var word = cm <= 20 ? 'PERFECT' : cm <= 50 ? 'GOOD' : 'NICE';
      var base = cm <= 20 ? 400 : cm <= 50 ? 200 : 80;
      w.chain++;
      w.grazes++;
      if (cm <= 20) w.perfects++;
      if (cm < w.closest) w.closest = cm;
      var mult = w.chain >= 6 ? 3 : w.chain >= 3 ? 2 : 1;
      w.score += base * mult;
      game.feedback.good(x, y, { text: word, color: cm <= 20 ? GOLD : '#ffffff', size: 50 });
      game.fx.popup('あと' + cm + 'cm', x, y - 70, { color: SKY, size: 38 });
      if (mult > 1) game.fx.popup('x' + mult, sx(w.rx, 1), RY - 230, { color: ORANGE, size: 48 });
      if (w.chain === 5) { game.fx.popup('5 COMBO', W / 2, H * 0.24, { color: GOLD, size: 60 }); game.audio.play('se_milestone', 0.4); }
    } else if (rk.warned) {
      w.chain = 0;
      game.audio.tone(220, 0.05, { wave: 'triangle', volume: 0.04 });
    }
  }

  function crash(rk, gap) {
    w.phase = 'stop';
    w.stopT = 0.45;
    w.culprit = rk;
    w.failCm = Math.max(1, Math.round(-gap * CM_PER_UNIT));
    w.chain = 0;
    game.fx.flash('#ffffff', 0.14);
    game.audio.play('se_break', 0.5);
  }

  function advance(dt) {
    w.elapsed += dt;
    w.clock -= dt;
    w.scroll = (w.scroll + dt * (1 / approach()) * 0.9) % 1;
    if (w.padFlash > 0) w.padFlash -= dt;
    w.lean *= Math.max(0, 1 - dt * 5);
    w.rx = clamp(w.rx + w.dir * latSpeed() * dt, -1, 1);

    if (w.clock > 1.7) {
      w.spawnT -= dt;
      if (w.spawnT <= 0) { spawnRock(); w.spawnT = 0.9 - 0.35 * prog(); }
    }
    var spd = 1 / approach();
    for (var i = 0; i < w.rocks.length; i++) {
      var rk = w.rocks[i];
      rk.p += spd * dt;
      if (!rk.done) {
        var tArr = (1 - rk.p) / spd;
        var hit = Math.abs(predictX(tArr, w.dir) - rk.x) < rk.r + RIDER_R;
        if (!rk.warned && hit && tArr <= WARN_T) {
          rk.warned = true;
          game.audio.tone(470, 0.11, { wave: 'triangle', volume: 0.13, slide: -170 });
        }
        rk.hot = hit && tArr <= WARN_T;
        if (rk.p >= 1) { judge(rk); if (w.phase !== 'run') return; }
      }
    }
    var keep = [];
    for (var k = 0; k < w.rocks.length; k++) if (w.rocks[k].p < 1.35) keep.push(w.rocks[k]);
    w.rocks = keep;

    if (!w.halfDone && w.elapsed >= TIME_LIMIT / 2) {
      w.halfDone = true;
      game.fx.popup('10 / 20', W / 2, H * 0.2, { color: '#ffffff', size: 56 });
      game.audio.play('se_milestone', 0.4);
    }
    if (w.clock <= 0) {
      w.clock = 0;
      w.phase = 'party';
      w.partyT = 1.0;
      w.won = true;
      game.fx.burst(W / 2, HY + 200, { color: GOLD, count: 34, speed: 480 });
      game.audio.play('se_powerup', 0.5);
    }
  }

  function settle() {
    var stats = { grazes: w.grazes, perfect: w.perfects, closestCm: w.closest === 999 ? 0 : w.closest, time: Math.round(w.elapsed * 10) / 10 };
    MODE = 'RESULT';
    resultT = 0;
    if (w.won) { game.audio.play('se_success', 0.6); game.end.success(w.score, stats); }
    else { game.audio.play('se_failure', 0.6); game.end.failure(stats); }
  }

  function stepPlay(dt) {
    if (w.phase === 'ready') {
      w.readyT -= dt;
      w.scroll = (w.scroll + dt * 0.4) % 1;
      if (w.readyT <= 0) { w.phase = 'run'; game.audio.tone(988, 0.09, { wave: 'square', volume: 0.06 }); }
    } else if (w.phase === 'run') {
      advance(dt);
    } else if (w.phase === 'stop') {
      w.stopT -= dt;
      if (w.stopT <= 0) {
        w.phase = 'tumble';
        w.tumbleT = 0.75;
        game.feedback.bad(sx(w.culprit.x, 1), RY - 60, { text: 'MISS', size: 60, flashColor: '#ff6a2a' });
      }
    } else if (w.phase === 'tumble') {
      w.tumbleT -= dt;
      if (Math.floor(w.tumbleT * 12) % 3 === 0) game.fx.burst(sx(w.rx, 1), RY + 20, { color: ASH, count: 4, speed: 200 });
      if (w.tumbleT <= 0) { w.phase = 'over'; if (MODE === 'PLAYING') settle(); }
    } else if (w.phase === 'party') {
      w.partyT -= dt;
      w.scroll = (w.scroll + dt * 0.2) % 1;
      if (Math.floor(w.partyT * 10) % 3 === 0) game.fx.burst(game.random(300, 780), game.random(HY, HY + 300), { color: [GOLD, SKY, ORANGE][Math.floor(game.random(0, 3))], count: 6, speed: 300 });
      if (w.partyT <= 0) { w.phase = 'over'; if (MODE === 'PLAYING') settle(); }
    }
  }

  // ── 描画(ローポリ) ─────────────────────────────────
  function fillTri(ax, ay, bx, by, cx, cy, col, alpha) {
    var t;
    if (ay > by) { t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; }
    if (ay > cy) { t = ax; ax = cx; cx = t; t = ay; ay = cy; cy = t; }
    if (by > cy) { t = bx; bx = cx; cx = t; t = by; by = cy; cy = t; }
    var tall = Math.max(1e-6, cy - ay);
    for (var y = Math.floor(ay); y < cy; y += 2) {
      var xl = ax + (cx - ax) * (y - ay) / tall;
      var xr = y < by ? ax + (bx - ax) * (y - ay) / Math.max(1e-6, by - ay) : bx + (cx - bx) * (y - by) / Math.max(1e-6, cy - by);
      if (xl > xr) { t = xl; xl = xr; xr = t; }
      game.draw.rect(xl, y, xr - xl + 1, 2, col, alpha);
    }
  }

  function drawWorld() {
    var t = game.time.elapsed;
    game.draw.gradient(0, HY, [[0, STYLE.bg[0]], [1, FOG]]);
    // 火山(ストリップ塗りの円錐 + 細い噴煙)
    var ax = W * 0.64 + jit(), ay = HY - 250 + jit();
    fillTri(ax, ay, W * 0.18, HY, ax, HY, '#7d7280');
    fillTri(ax, ay, ax, HY, W * 1.1, HY, '#5e5562');
    game.draw.line(ax, ay, W * 0.18, HY, INK, 2);
    game.draw.line(ax, ay, W * 1.1, HY, INK, 2);
    for (var p = 0; p < 5; p++) {
      var py = ay - 30 - p * 50 - (t * 20 % 50);
      game.draw.circle(ax + Math.sin(t + p) * 14 + p * 10, py, 22 + p * 7, '#b8aeb4', 0.25 - p * 0.04);
    }
    // 遠景の丘
    fillTri(-40, HY, W * 0.2, HY - 90 + jit(), W * 0.42, HY, '#8a7f8a');
    // 斜面
    game.draw.gradient(HY, H, [[0, FOG], [0.45, ASH], [1, '#a89c92']]);
    // 斜面の帯(速度感)
    for (var k = 0; k < 14; k++) {
      var pp = ((k / 14) + w.scroll) % 1;
      var d = proj(pp);
      game.draw.rect(0, d.y, W, 2 + 10 * d.s, '#8e8378', 0.12 + 0.25 * d.s);
    }
    // コースの縁(灰の土手)
    var nearY = H * 0.86, nearHalf = HALF * 1.35;
    fillTri(VX, HY, VX - nearHalf - 200, nearY, -60, nearY, '#857a80', 0.9);
    fillTri(VX, HY, VX + nearHalf + 200, nearY, W + 60, nearY, '#796e74', 0.9);
    game.draw.line(VX, HY, VX - nearHalf, nearY, INK, 3);
    game.draw.line(VX, HY, VX + nearHalf, nearY, INK, 3);
    game.draw.rect(0, HY - 6, W, 18, FOG, 0.7);
    // 麓の観測小屋(終盤にフォグから現れる)
    var hutP = clamp((w.elapsed - (TIME_LIMIT - 2.2)) / 2.2, 0, 1);
    if (hutP > 0 || w.won) drawHut(w.won ? 1 : hutP * 0.75);
  }

  function drawHut(p) {
    var d = proj(Math.max(0.08, p));
    var x = VX, y = d.y, s = d.s * 520;
    fillTri(x - s * 0.5, y, x - s * 0.5, y - s * 0.5, x + s * 0.1, y, '#c08a5a');
    fillTri(x - s * 0.5, y - s * 0.5, x + s * 0.1, y - s * 0.5, x + s * 0.1, y, '#c08a5a');
    fillTri(x + s * 0.1, y, x + s * 0.1, y - s * 0.5, x + s * 0.5, y - s * 0.1, '#8a5e3c');
    fillTri(x + s * 0.1, y - s * 0.5, x + s * 0.5, y - s * 0.6, x + s * 0.5, y - s * 0.1, '#8a5e3c');
    fillTri(x - s * 0.6, y - s * 0.48, x - s * 0.05, y - s * 0.95, x + s * 0.18, y - s * 0.5, '#c04a3a');
    fillTri(x - s * 0.05, y - s * 0.95, x + s * 0.55, y - s * 0.62, x + s * 0.18, y - s * 0.5, '#8e2e26');
    game.draw.rect(x - s * 0.3, y - s * 0.38, s * 0.18, s * 0.16, GOLD, 0.6 + 0.4 * Math.sin(game.time.elapsed * 6));
    game.draw.line(x - s * 0.5, y, x + s * 0.1, y, INK, 2);
    game.draw.line(x - s * 0.05, y - s * 0.95, x + s * 0.18, y - s * 0.5, INK, 2);
  }

  function drawRock(rk, hl) {
    var d = proj(rk.p);
    var x = sx(rk.x, d.s), y = d.y;
    var R = rk.r * HALF * d.s * (hl ? 1.25 : 1), Hh = R * 1.5;
    var alpha = clamp(rk.p * 1.8, 0.15, 1);
    var apx = x + R * (0.15 + rk.shade * 0.2) + jit(), apy = y - Hh + jit();
    var fx = x - R * 0.1 + jit(), fy = y + R * 0.22;
    game.draw.circle(x, y + R * 0.2, R * 1.1, '#000000', 0.12 * alpha);
    var hot = rk.hot && !rk.done && Math.floor(game.time.elapsed * 14) % 2 === 0;
    var cl = hl ? '#ffffff' : hot ? '#ff7a6a' : ROCK_L, cd = hl ? '#f0f0f0' : hot ? '#c83a30' : ROCK_D;
    fillTri(x - R + jit(), y, apx, apy, fx, fy, cl, alpha);
    fillTri(fx, fy, apx, apy, x + R + jit(), y - R * 0.1, cd, alpha);
    var oc = hot ? RED : INK;
    game.draw.line(x - R, y, apx, apy, oc, hot ? 4 : 2);
    game.draw.line(apx, apy, x + R, y - R * 0.1, oc, hot ? 4 : 2);
    game.draw.line(fx, fy, apx, apy, oc, 1);
    if (rk.hot && !rk.done) {
      // 危険予告: 進路上の地面に赤い印
      var dangerX = sx(rk.x, 1), width = (rk.r + RIDER_R) * HALF;
      game.draw.line(dangerX - width, RY + 50, dangerX + width, RY + 50, RED, 7);
      game.draw.line(dangerX - width, RY + 34, dangerX - width, RY + 66, RED, 7);
      game.draw.line(dangerX + width, RY + 34, dangerX + width, RY + 66, RED, 7);
    }
  }

  function drawRider(hl) {
    var x = sx(w.rx, 1), y = RY;
    game.draw.circle(x, y + 36, 70, '#000000', 0.18);
    // 板(ストリップ塗りの平行四辺形)
    var tilt = w.dir * 14;
    fillTri(x - 90, y + 26 - tilt, x + 90, y + 26 + tilt, x + 90, y + 40 + tilt, hl ? '#ffffff' : SKY);
    fillTri(x - 90, y + 26 - tilt, x + 90, y + 40 + tilt, x - 90, y + 40 - tilt, hl ? '#ffffff' : '#2a8ab0');
    game.draw.line(x - 90, y + 26 - tilt, x + 90, y + 26 + tilt, INK, 2);
    for (var grit = 0; grit < 7; grit++) {
      var gx = x - w.dir * ((grit * 29 + game.time.elapsed * 210) % 140);
      var gy = y + 40 + (grit * 43 + game.time.elapsed * 220) % 93;
      game.draw.circle(gx, gy, 3 + grit % 4, ASH, 0.45);
    }
    if (w.phase === 'tumble' || (w.phase === 'over' && !w.won)) {
      var tf = Math.floor(game.time.elapsed * 10) % 2 === 0 ? TUMBLE_A : TUMBLE_B;
      game.draw.sprite(tf, RIDER_PAL, x + 40, y + 10, 12, { anchor: 'center' });
      return;
    }
    var art = Math.abs(w.lean) > 0.35 ? RIDER_LEAN : (Math.floor(game.time.elapsed * 6) % 2 ? RIDER_A : RIDER_B);
    if (w.won && w.phase !== 'run') art = Math.floor(game.time.elapsed * 8) % 2 ? RIDER_A : RIDER_B;
    game.draw.sprite(art, hl ? RIDER_HL : RIDER_PAL, x, y - 40 + (w.won ? Math.sin(game.time.elapsed * 16) * 10 : 0), 11, { anchor: 'center', flipX: w.lean < -0.35 });
  }

  function drawPads() {
    var y = H * 0.9;
    game.draw.rect(0, H * 0.84, W, H * 0.16, INK, 0.35);
    var lOn = w.dir < 0, rOn = w.dir > 0;
    game.draw.sprite(CHEV_L, { '#': lOn ? ORANGE : '#d8d0c8' }, W * 0.3, y, 18, { anchor: 'center', alpha: lOn ? 1 : 0.35 });
    game.draw.sprite(CHEV_R, { '#': rOn ? ORANGE : '#d8d0c8' }, W * 0.7, y, 18, { anchor: 'center', alpha: rOn ? 1 : 0.35 });
    game.draw.circle(W * 0.5, y, 60 + (w.padFlash > 0 ? 24 : 0), '#ffffff', w.padFlash > 0 ? 0.4 : 0.12);
  }

  function drawStage(hl) {
    drawWorld();
    var order = w.rocks.slice().sort(function (a, b) { return a.p - b.p; });
    var riderDrawn = false;
    for (var i = 0; i < order.length; i++) {
      if (!riderDrawn && order[i].p > 1.0) { drawRider(hl && !!w.culprit); riderDrawn = true; }
      if (!(hl && order[i] === w.culprit)) drawRock(order[i], false);
    }
    if (!riderDrawn) drawRider(hl && !!w.culprit);
    if (hl && w.culprit) drawRock(w.culprit, true);
    drawPads();
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.08);
  }

  function label(s, x, y, size, color, align) {
    game.draw.text(s, x + 3, y + 3, { size: size, color: INK, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: size, color: color, bold: true, align: align || 'center' });
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 210, INK, 0.45);
    label('SCORE ' + w.score, 40, 70, 46, '#ffffff', 'left');
    label(Math.ceil(w.clock) + ' / ' + TIME_LIMIT, W - 40, 70, 42, SKY, 'right');
    // 麓までの進捗(小屋アイコンへ伸びるゲージ)
    var progress = prog();
    game.draw.rect(60, 140, W - 220, 22, '#2a262e', 0.8);
    game.draw.rect(60, 140, (W - 220) * progress, 22, w.clock < 4 ? GOLD : ORANGE);
    game.draw.sprite(HUT_ICON, { '#': '#c04a3a', o: GOLD }, W - 110, 150, 9, { anchor: 'center' });
    if (w.chain >= 3) label('x' + (w.chain >= 6 ? 3 : 2), W / 2, 150, 40, GOLD);
  }

  // ── ATTRACT(実ロジック+ボット) ─────────────────────
  var demo = { t: 0, press: 0, quit: false };
  function runDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 7.4;
    if (cyc < dt || demo.t <= dt) { w = fresh(); w.phase = 'run'; w.spawnT = 0.2; demo.quit = false; }
    if (demo.press > 0) demo.press -= dt;
    if (cyc > 2.9) demo.quit = true;
    if (w.phase === 'run' && !demo.quit) {
      // 進路上の岩を、切り返し後のすき間がぎりぎり残る瞬間まで引きつけて切り返す
      var spd = 1 / approach();
      for (var i = 0; i < w.rocks.length; i++) {
        var rk = w.rocks[i];
        if (rk.done || rk.botFlip || rk.p < 0.3) continue;
        var tArr = (1 - rk.p) / spd;
        if (Math.abs(predictX(tArr, w.dir) - rk.x) >= rk.r + RIDER_R) continue;
        var post = predictX(tArr, -w.dir);
        if (Math.abs(post - rk.x) <= rk.r + RIDER_R + 0.06 || tArr < 0.12) {
          rk.botFlip = true;
          demo.press = 0.18;
          flip();
          break;
        }
      }
    }
    stepPlay(dt);
  }

  function begin() {
    w = fresh();
    MODE = 'PLAYING';
    game.audio.play('se_coin', 0.5);
  }

  game.onTap(function () {
    if (MODE === 'ATTRACT') { begin(); return; }
    if (MODE === 'RESULT') { game.audio.play('se_tap', 0.3); MODE = 'ATTRACT'; w = fresh(); demo.t = 0; return; }
  });
  game.onPress(function () {
    if (MODE !== 'PLAYING' || !w) return;
    if (w.phase === 'run') flip();
    else game.audio.play('se_tap', 0.1);
  });

  game.onUpdate(function (dt) {
    if (!w) w = fresh();
    if (MODE === 'ATTRACT') {
      runDemo(dt);
      drawStage(w.phase === 'stop');
      game.draw.hand(W * 0.5, H * 0.9, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 30, W, 190, INK, 0.4);
      label('ASH GRAZE', W / 2, 105, 96, ORANGE);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 185, 34, '#ffffff');
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.965, 40, GOLD);
      else label('TAP TO START', W / 2, H * 0.965, 36, '#ffffff');
      return;
    }
    if (MODE === 'RESULT') {
      resultT += dt;
      drawStage(false);
      game.draw.rect(0, H * 0.3, W, H * 0.29, INK, 0.75);
      label(w.won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.35, 88, w.won ? GOLD : RED);
      label('SCORE ' + w.score, W / 2, H * 0.42, 52, '#ffffff');
      label('PERFECT ' + w.perfects + '   ' + (w.closest === 999 ? 0 : w.closest) + 'cm', W / 2, H * 0.47, 36, SKY);
      if (!w.won) label('あと' + w.failCm + 'cm', W / 2, H * 0.52, 50, GOLD);
      else if (w.score > game.best) label('NEW RECORD', W / 2, H * 0.52, 50, GOLD);
      else label('BEST ' + game.best, W / 2, H * 0.52, 40, '#ffffff');
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.965, 34, '#ffffff');
      if (resultT > 9) { MODE = 'ATTRACT'; w = fresh(); demo.t = 0; }
      return;
    }
    stepPlay(dt);
    drawStage(w.phase === 'stop');
    drawHud();
    if (w.phase === 'ready') label(w.readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 96, GOLD);
  });

  game.onStart(function () {
    game.audio.melody([
      ['A4', 0.5], ['C5', 0.25], ['E5', 0.25], ['D5', 0.5], ['C5', 0.25], ['B4', 0.25],
      ['G4', 0.5], ['A4', 0.5], ['E5', 0.75], ['G5', 0.25], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5], ['B4', 0.5], ['A4', 1],
    ], { tempo: 152, wave: 'triangle', volume: 0.055, loop: true, bass: [['A2', 1], ['F2', 1], ['G2', 1], ['E2', 1]] });
    MODE = 'ATTRACT';
    w = fresh();
    demo.t = 0;
  });
})(game);
