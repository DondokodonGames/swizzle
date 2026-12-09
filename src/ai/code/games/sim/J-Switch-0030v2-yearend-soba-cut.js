// J-Switch-0030v2-yearend-soba-cut.js
// 年越しそば切りそろえ — 左へ送られてくる畳み生地を、親方のお手本と同じ幅になる位置でひと振りずつ切りそろえる
// 操作: 生地を縦に素早くひと振りなぞると、その位置に包丁が下りて生地の左端から1本切れる。切った幅が上の棚のお手本の幅に近いほど良い。ゆっくりなぞると生地がつぶれ、斜めに切ると幅がそろわない。生地は左へ送られ続け、左の盛り板の赤いトゲ線まで届くとあふれてミス(社内メモ。画面には出さない)
// 終わり: 太・並・細の3注文×3本=9本を切りそろえればCLEAR。ミス3回か14秒の時間切れでGAME OVER
// @mechanic: slice
// @theme: yearend_soba_strip_cut
// 世界観: 大晦日の蕎麦屋の厨房で、蕎麦打ちの見習いが、左へ送られてくる畳んだ生地を親方が棚に置いたお手本と同じ幅に一振りずつ切りそろえ、年越しの注文に間に合わせる
// 残るもの: 正誤(CLEAR/GAME OVER) + 切りそろえた本数・PERFECT数・幅の精度%・最大連続のスコア
// スタイル: 70s MONO
// @art-direction: wood

var STYLE = { bg: ['#000000', '#0b0905'], main: ['#f2f2f2', '#9a9a9a', '#ffb020'], accent: ['#3cff78', '#ff3a30'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s MONO: 白ドットの絵に、画面の帯ごとのカラーセロハン(上=琥珀 / 左の盛り板=赤 / 下=緑)
  var WHITE = STYLE.main[0], GRAY = STYLE.main[1], AMBER = STYLE.main[2];
  var GREEN = STYLE.accent[0], RED = STYLE.accent[1];
  var PINK = '#ffb0a8', DIM = '#383838';

  var GAME_TITLE = 'SOBA CUT';
  var TIME_LIMIT = 14;
  var NEEDED = 9;
  var MAX_MISS = 3;
  var ORDERS = [150, 108, 72];
  var PER_ORDER = 3;
  var PERFECT_TOL = 9, GOOD_TOL = 22;
  var SLOW_T = 0.42;
  var TOP_BAND = Math.round(H * 0.29);
  var BOARD_TOP = Math.round(H * 0.34);
  var BOARD_BOT = Math.round(H * 0.72);
  var DOUGH_TOP = Math.round(H * 0.40);
  var DOUGH_BOT = Math.round(H * 0.65);
  var DOUGH_MID = (DOUGH_TOP + DOUGH_BOT) / 2;
  var THUMB_Y = Math.round(H * 0.75);
  var TRAY_X = 300;
  var COMFORT_X = 760;
  var SAMPLE_CX = Math.round(W * 0.52), SAMPLE_Y = Math.round(H * 0.17), SAMPLE_H = 150;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var g = null;

  // ── スプライト(単色。セロハンの帯の色で塗る) ─────────────────
  var MASTER = [
    ['...XXXXXX...', '.XXXXXXXXXXX', '.XX......XX.', '.X..X..X..X.', '.X........X.', '.X..XXXX..X.', '.X........X.', '..XXXXXXXX..', '.XXXX..XXXX.', 'XXXXX..XXXXX', 'XX.XXXXXX.XX'],
    ['............', '...XXXXXX...', '.XXXXXXXXXXX', '.XX......XX.', '.X.XX..XX.X.', '.X........X.', '.X.X....X.X.', '.X..XXXX..X.', '..XXXXXXXX..', 'XXXXX..XXXXX', 'XX.XXXXXX.XX'],
    ['...XXXXXX...', '.XXXXXXXXXXX', '.XXX....XXX.', '.X..X..X..X.', '.X........X.', '.X...XX...X.', '.X..X..X..X.', '..XXXXXXXX..', '.XXXX..XXXX.', 'XXXXX..XXXXX', 'XX.XXXXXX.XX']
  ];
  var APPRENTICE = [
    ['..XXXXXX..', '.XXXXXXXX.', '.X......X.', '.X.X..X.X.', '.X......X.', '.X..XX..X.', '..XXXXXX..', '...XXXX...', '.XXXXXXXX.', 'X.XXXXXX.X', '..XX..XX..', '..XX..XX..'],
    ['..........', '..XXXXXX..', '.XXXXXXXX.', '.X......X.', '.X.X..X.X.', '.X......X.', '.X..XX..X.', '..XXXXXX..', '.XXXXXXXX.', 'X.XXXXXX.X', '..XX..XX..', '.XX....XX.'],
    ['X.XXXXXX.X', 'XXXXXXXXXX', '.X......X.', '.X.X..X.X.', '.X......X.', '.X.XXXX.X.', '..X....X..', '...XXXX...', '..XXXXXX..', '..XXXXXX..', '..XX..XX..', '..XX..XX..'],
    ['..........', '..........', '..XXXXXX..', '.XXXXXXXX.', '.X......X.', '.X.X..X.X.', '.X......X.', '.X.X..X.X.', '..XXXXXX..', 'XXXXXXXXXX', '..XX..XX..', '..XX..XX..']
  ];
  var BUNDLE = ['X.X.X.X', 'X.X.X.X', 'X.X.X.X', 'X.X.X.X', 'XXXXXXX', 'X.X.X.X', 'X.X.X.X'];
  var ALERT = ['.XX.', '.XX.', '.XX.', '.XX.', '....', '.XX.'];

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 4, { size: sz, color: '#000000', bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function initGame() {
    g = {
      edgeX: 600, scroll: 0, playT: 0, timeLeft: TIME_LIMIT, ready: 0.8,
      cuts: 0, perfects: 0, misses: 0, combo: 0, maxCombo: 0, score: 0, accSum: 0,
      grades: [], stroke: null, trail: null, flying: [], scraps: [], knife: null,
      hitStop: 0, hit: null, warn: false, warnT: 0, fast: false,
      finished: false, ok: false, endWait: 0, bestAtStart: game.best || 0,
      mood: 0, moodT: 0, firstHint: 1.1, dust: []
    };
    for (var i = 0; i < 14; i++) g.dust.push({ x: game.random(0, W), y: game.random(BOARD_TOP, BOARD_BOT), s: game.random(20, 50) });
  }

  function orderIdx() { return Math.min(ORDERS.length - 1, Math.floor(g.cuts / PER_ORDER)); }
  function target() { return ORDERS[orderIdx()]; }
  function feedSpeed() {
    var v = target() * (0.62 + 0.035 * g.playT);
    if (g.edgeX > COMFORT_X) v += (g.edgeX - COMFORT_X) * 2.6;
    return v;
  }
  function inBand(y) { return y >= DOUGH_TOP && y <= DOUGH_BOT; }

  function xAtY(pts, y) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
    }
    return null;
  }

  // ── 共通ロジック(本番の指とATTRACTのゴーストの両方が通る) ───────────
  function beginStroke(x, y) {
    var now = game.time.elapsed;
    g.stroke = { pts: [{ x: x, y: y }], done: false, inT: inBand(y) ? now : -1 };
  }

  // 戻り値: '' まだ / 'cut' 切れた / 'squash' つぶれ / 'whiff' 空振り
  function extendStroke(x, y) {
    var s = g.stroke;
    if (!s || s.done) return '';
    var now = game.time.elapsed;
    s.pts.push({ x: x, y: y });
    if (s.inT < 0 && inBand(y)) s.inT = now;
    var minY = 1e9, maxY = -1e9;
    for (var i = 0; i < s.pts.length; i++) { minY = Math.min(minY, s.pts[i].y); maxY = Math.max(maxY, s.pts[i].y); }
    if (minY <= DOUGH_TOP + 24 && maxY >= DOUGH_BOT - 24) { s.done = true; return resolveCut(s, now); }
    if (s.inT >= 0 && now - s.inT > SLOW_T && inBand(y) && x > g.edgeX + 10 && maxY - minY > 60) {
      s.done = true;
      squash(x);
      return 'squash';
    }
    return '';
  }

  function resolveCut(s, now) {
    var dur = s.inT >= 0 ? now - s.inT : 0;
    var xm = xAtY(s.pts, DOUGH_MID);
    if (xm === null) xm = s.pts[s.pts.length - 1].x;
    var xt = xAtY(s.pts, DOUGH_TOP + 30), xb = xAtY(s.pts, DOUGH_BOT - 30);
    if (xt === null) xt = xm;
    if (xb === null) xb = xm;
    if (xm < g.edgeX + 8) {
      game.audio.play('se_tap', 0.2);
      game.fx.burst(xm, DOUGH_MID, { color: GRAY, count: 5, speed: 160 });
      return 'whiff';
    }
    if (dur > SLOW_T) { squash(xm); return 'squash'; }
    var slant = Math.abs(xt - xb);
    var width = xm - g.edgeX;
    var err = Math.abs(width - target()) + Math.max(0, slant - 24) * 0.5;
    makeCut(xm, width, err);
    return 'cut';
  }

  function makeCut(xm, width, err) {
    var x0 = g.edgeX;
    g.knife = { x: xm, t: 0.24 };
    game.audio.tone(170, 0.05, { wave: 'square', volume: 0.12 });
    g.edgeX = xm;
    if (err > GOOD_TOL) {
      miss('width', x0, width);
      return;
    }
    var perfect = err <= PERFECT_TOL;
    var slot = g.cuts;
    g.cuts++;
    g.combo++;
    if (g.combo > g.maxCombo) g.maxCombo = g.combo;
    if (perfect) g.perfects++;
    g.accSum += Math.max(0, 1 - err / GOOD_TOL);
    g.grades.push(perfect ? 2 : 1);
    g.score += (perfect ? 300 : 150) + (g.combo - 1) * 40;
    g.flying.push({ x0: x0, w: width, t: 0, slot: slot, perfect: perfect });
    g.mood = 1; g.moodT = 0.6;
    game.feedback.good(x0 + width / 2, DOUGH_TOP - 60, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? AMBER : WHITE, count: perfect ? 16 : 9 });
    if (g.combo >= 3) game.fx.popup('x' + g.combo, x0 + width / 2 + 150, DOUGH_TOP - 130, { color: AMBER, size: 52 });
    if (g.cuts >= NEEDED) { finish(true); return; }
    if (g.cuts % PER_ORDER === 0) {
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(g.cuts + ' / ' + NEEDED, SAMPLE_CX, SAMPLE_Y + SAMPLE_H / 2, { color: AMBER, size: 76 });
    }
  }

  function squash(x) {
    game.audio.play('se_break', 0.4);
    miss('squash', x - 40, 80);
  }

  function miss(kind, x0, w) {
    if (g.hitStop > 0 || g.finished) return;
    g.misses++;
    g.combo = 0;
    g.hitStop = 0.45;
    g.hit = { kind: kind, x0: x0, w: w };
    g.mood = 2; g.moodT = 0.9;
    if (g.stroke) g.stroke.done = true;
    game.feedback.bad(x0 + w / 2, DOUGH_MID, { text: 'MISS', shake: kind === 'overflow' ? 12 : 8 });
  }

  function afterHit() {
    var h = g.hit;
    g.hit = null;
    if (h && h.kind === 'width') g.scraps.push({ x0: h.x0, w: h.w, t: 0 });
    if (h && h.kind === 'overflow') g.edgeX = TRAY_X + 300;
    if (g.misses >= MAX_MISS) finish(false);
  }

  function finish(win) {
    if (g.finished) return;
    g.finished = true; g.ok = win; g.stroke = null;
    if (win) g.score += Math.round(g.timeLeft * 60);
    if (state !== S.PLAYING) return;
    g.endWait = 2.6;
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      game.fx.burst(150, H * 0.5, { color: PINK, count: 30, speed: 480 });
      game.fx.burst(W * 0.5, H * 0.2, { color: AMBER, count: 30, speed: 520 });
      game.fx.flash(WHITE, 0.25);
    } else {
      game.audio.play('se_failure', 0.6);
    }
  }

  function animate(dt) {
    for (var i = g.flying.length - 1; i >= 0; i--) {
      g.flying[i].t += dt / 0.45;
      if (g.flying[i].t >= 1) { g.flying.splice(i, 1); game.audio.play('se_coin', 0.15); }
    }
    for (var j = g.scraps.length - 1; j >= 0; j--) {
      g.scraps[j].t += dt;
      if (g.scraps[j].t > 0.6) g.scraps.splice(j, 1);
    }
    if (g.knife) { g.knife.t -= dt; if (g.knife.t <= 0) g.knife = null; }
    if (g.trail) { g.trail.t -= dt; if (g.trail.t <= 0) g.trail = null; }
    if (g.moodT > 0) { g.moodT -= dt; if (g.moodT <= 0) g.mood = 0; }
    for (var d = 0; d < g.dust.length; d++) {
      var p = g.dust[d];
      p.y += p.s * dt; p.x += Math.sin(game.time.elapsed + d) * 10 * dt;
      if (p.y > BOARD_BOT) { p.y = BOARD_TOP; p.x = game.random(0, W); }
    }
  }

  function step(dt, live) {
    animate(dt);
    if (g.finished) return;
    if (g.hitStop > 0) {
      g.hitStop -= dt;
      if (g.hitStop <= 0) { g.hitStop = 0; afterHit(); }
      return;
    }
    if (g.ready > 0) {
      g.ready -= dt;
      if (g.ready <= 0) game.audio.play('se_jump', 0.3);
      return;
    }
    g.playT += dt;
    if (g.firstHint > 0) g.firstHint -= dt;
    var v = feedSpeed();
    g.edgeX -= v * dt;
    g.scroll += v * dt;
    // あふれの予告: 盛り板のトゲ線まで0.7秒を切ったら点滅+警告音
    var ttl = (g.edgeX - TRAY_X) / Math.max(1, v);
    g.warn = ttl < 0.7;
    if (g.warn) {
      g.warnT -= dt;
      if (g.warnT <= 0) { g.warnT = 0.16; game.audio.tone(150, 0.07, { wave: 'square', volume: 0.07 }); }
    }
    if (g.edgeX <= TRAY_X) {
      g.edgeX = TRAY_X;
      g.warn = false;
      game.audio.play('se_break', 0.35);
      miss('overflow', TRAY_X - 30, 120);
      return;
    }
    if (!live) return;
    g.timeLeft -= dt;
    if (!g.fast && g.timeLeft < 4) { g.fast = true; startMusic(176); }
    if (g.timeLeft <= 0) {
      g.timeLeft = 0;
      game.feedback.bad(W * 0.5, 196, { text: 'TIME UP', shake: 10 });
      finish(false);
    }
  }

  // ── 描画 ───────────────────────────────────────────────
  function drawBg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, STYLE.bg[1]], [0.3, '#050505'], [0.74, STYLE.bg[0]], [1, '#020a04']]);
    // 帯の境目(セロハンの縁)
    game.draw.rect(0, TOP_BAND, W, 3, AMBER, 0.35);
    game.draw.rect(0, THUMB_Y, W, 3, GREEN, 0.35);
    // 麺台(白ドットの輪郭と木目のドット列)
    game.draw.rect(20, BOARD_TOP, W - 40, 6, WHITE);
    game.draw.rect(20, BOARD_BOT - 6, W - 40, 6, WHITE);
    for (var gy = BOARD_TOP + 40; gy < BOARD_BOT - 20; gy += 46) {
      for (var gx = TRAY_X + 20 + ((gy * 7) % 30); gx < W - 30; gx += 60) game.draw.rect(gx, gy, 14, 4, DIM);
    }
    // 打ち粉の舞い
    for (var d = 0; d < g.dust.length; d++) game.draw.rect(g.dust[d].x, g.dust[d].y, 6, 6, WHITE, 0.35);
    // 壁の時計(大晦日の真夜中へ)
    var cx = W * 0.87, cy = H * 0.17;
    game.draw.circle(cx, cy, 88, AMBER);
    game.draw.circle(cx, cy, 78, '#000000');
    for (var k = 0; k < 12; k++) {
      var a = k / 12 * Math.PI * 2;
      game.draw.rect(cx + Math.sin(a) * 64 - 4, cy - Math.cos(a) * 64 - 4, 8, 8, AMBER);
    }
    var frac = state === S.PLAYING ? 1 - g.timeLeft / TIME_LIMIT : 0.5 + 0.5 * Math.sin(t * 0.5);
    var ha = (-0.5 + frac * 0.5) * Math.PI;
    game.draw.line(cx, cy, cx + Math.sin(ha) * 60, cy - Math.cos(ha) * 60, AMBER, 8);
    game.draw.line(cx, cy, cx + Math.sin(t * 6) * 40, cy - Math.cos(t * 6) * 40, AMBER, 3);
  }

  function drawMaster() {
    var t = game.time.elapsed;
    var f = g.mood === 1 ? 1 : g.mood === 2 ? 2 : (Math.floor(t * 1.5) % 4 === 0 ? 1 : 0);
    game.draw.sprite(MASTER[f], { X: AMBER }, W * 0.13 + Math.sin(t * 0.9) * 4, H * 0.18 + Math.sin(t * 2.2) * 3, 13, { anchor: 'center' });
    if (g.warn && Math.floor(t * 10) % 2 === 0) game.draw.sprite(ALERT, { X: AMBER }, W * 0.13 + 100, H * 0.12, 12, { anchor: 'center' });
  }

  function drawSample() {
    var t = game.time.elapsed;
    var w = target();
    var x0 = SAMPLE_CX - w / 2;
    // 棚
    game.draw.rect(SAMPLE_CX - 240, SAMPLE_Y + SAMPLE_H + 8, 480, 10, AMBER);
    // お手本の一本(畳み目の線つき)
    game.draw.rect(x0, SAMPLE_Y, w, SAMPLE_H, AMBER);
    for (var f = 1; f < 4; f++) game.draw.rect(x0, SAMPLE_Y + f * SAMPLE_H / 4 - 2, w, 4, '#7a5200');
    // 幅の目印(両端の縦線+横線)
    var by = SAMPLE_Y - 26;
    var pulse = 0.6 + 0.4 * Math.sin(t * 6);
    game.draw.line(x0, by, x0 + w, by, AMBER, 4);
    game.draw.line(x0, by - 18, x0, by + 18, AMBER, 4);
    game.draw.line(x0 + w, by - 18, x0 + w, by + 18, AMBER, 4);
    game.draw.rect(x0 - 6, SAMPLE_Y - 6, w + 12, 6, WHITE, pulse * 0.5);
    // 注文の並び(太・並・細)
    for (var i = 0; i < ORDERS.length; i++) {
      var cw = ORDERS[i] * 0.34, ccx = SAMPLE_CX - 90 + i * 90, cy = SAMPLE_Y + SAMPLE_H + 40;
      var cur = i === orderIdx();
      var done = g.cuts >= (i + 1) * PER_ORDER;
      game.draw.rect(ccx - cw / 2, cy, cw, 34, AMBER, done ? 1 : cur ? 0.9 : 0.3);
      if (cur && !done) game.draw.rect(ccx - cw / 2 - 6, cy + 40, cw + 12, 5, WHITE, pulse);
    }
  }

  function drawTray() {
    var t = game.time.elapsed;
    var tx = 36, ty = BOARD_TOP + 34, tw = TRAY_X - 56, th = BOARD_BOT - BOARD_TOP - 68;
    game.draw.rect(tx, ty, tw, 6, PINK);
    game.draw.rect(tx, ty + th - 6, tw, 6, PINK);
    game.draw.rect(tx, ty, 6, th, PINK);
    game.draw.rect(tx + tw - 6, ty, 6, th, PINK);
    for (var sy = ty + 40; sy < ty + th - 20; sy += 40) game.draw.rect(tx + 12, sy, tw - 24, 2, RED, 0.5);
    // 切りそろえた束(順に並ぶ)
    for (var i = 0; i < g.grades.length; i++) {
      if (isFlying(i)) continue;
      var p = slotPos(i);
      game.draw.sprite(BUNDLE, { X: g.grades[i] === 2 ? '#ffe0a0' : PINK }, p.x, p.y, 9, { anchor: 'center' });
    }
    // あふれ線(赤いトゲ)。予告中は点滅
    var blink = g.warn && Math.floor(t * 12) % 2 === 0;
    var col = blink ? WHITE : RED;
    for (var y = BOARD_TOP + 20; y < BOARD_BOT - 20; y += 36) {
      game.draw.rect(TRAY_X - 6, y, 6, 30, col, blink ? 1 : 0.8);
      game.draw.rect(TRAY_X, y + 9, 14, 12, col, blink ? 1 : 0.8);
      game.draw.rect(TRAY_X + 14, y + 13, 10, 4, col, blink ? 1 : 0.8);
    }
  }

  function isFlying(slot) {
    for (var i = 0; i < g.flying.length; i++) if (g.flying[i].slot === slot) return true;
    return false;
  }
  function slotPos(i) {
    return { x: 82 + (i % 3) * 68, y: BOARD_TOP + 110 + Math.floor(i / 3) * 190 };
  }

  function drawDough() {
    var x0 = Math.max(TRAY_X - 40, g.edgeX);
    var dh = DOUGH_BOT - DOUGH_TOP;
    var hl = g.hit && g.hitStop > 0;
    game.draw.rect(x0, DOUGH_TOP, W + 20 - x0, dh, WHITE);
    for (var f = 1; f < 4; f++) game.draw.rect(x0, DOUGH_TOP + f * dh / 4 - 2, W + 20 - x0, 4, GRAY);
    var off = g.scroll % 44;
    for (var yy = DOUGH_TOP + 22; yy < DOUGH_BOT - 10; yy += 30) {
      for (var xx = W + 44 - off; xx > x0 + 6; xx -= 44) game.draw.rect(xx - 2, yy, 5, 5, '#bdbdbd');
    }
    game.draw.rect(g.edgeX - 4, DOUGH_TOP - 8, 8, dh + 16, WHITE);
    // 失敗の瞬間: 当たった所を白く光らせて拡大
    if (hl) {
      var h = g.hit, k = 1 + (0.45 - g.hitStop) * 0.5;
      var cx = h.x0 + h.w / 2, hw = h.w * k, hh = dh * k;
      var c = Math.floor(game.time.elapsed * 14) % 2 === 0 ? WHITE : RED;
      game.draw.rect(cx - hw / 2 - 8, DOUGH_MID - hh / 2 - 8, hw + 16, hh + 16, c, 0.85);
      if (h.kind === 'width') {
        game.draw.rect(h.x0, DOUGH_TOP, h.w, dh, '#000000', 0.25);
        game.draw.line(h.x0 + target(), DOUGH_TOP - 30, h.x0 + target(), DOUGH_BOT + 30, AMBER, 6);
      } else if (h.kind === 'squash') {
        for (var s = 0; s < 5; s++) game.draw.rect(cx - 50 + s * 22, DOUGH_TOP + 40 + s * 70, 30, 40, GRAY);
      }
    }
    // つぶれ・幅違いの切れ端は下へ落ちる
    for (var j = 0; j < g.scraps.length; j++) {
      var sc = g.scraps[j];
      game.draw.rect(sc.x0, DOUGH_TOP + sc.t * sc.t * 1400, sc.w, dh, GRAY, Math.max(0, 1 - sc.t / 0.6));
    }
    // 盛り板へ飛ぶ一本
    for (var i = 0; i < g.flying.length; i++) {
      var fl = g.flying[i];
      var p = slotPos(fl.slot);
      var e = fl.t * fl.t * (3 - 2 * fl.t);
      var fx = fl.x0 + fl.w / 2 + (p.x - fl.x0 - fl.w / 2) * e;
      var fy = DOUGH_MID + (p.y - DOUGH_MID) * e - Math.sin(fl.t * Math.PI) * 180;
      var fw = fl.w * (1 - e * 0.55), fh = dh * (1 - e * 0.65);
      game.draw.rect(fx - fw / 2, fy - fh / 2, fw, fh, fl.perfect ? '#ffe0a0' : WHITE);
    }
    // 包丁(蕎麦切り包丁: 縦の刃と上の柄)
    if (g.knife) {
      var kk = Math.min(1, (0.24 - g.knife.t) / 0.1);
      var by = DOUGH_TOP - 60 + (dh + 80) * kk;
      game.draw.rect(g.knife.x - 9, DOUGH_TOP - 150, 18, by - DOUGH_TOP + 150, WHITE);
      game.draw.rect(g.knife.x - 60, DOUGH_TOP - 190, 120, 40, GRAY);
    }
    // 指の線
    var pts = g.stroke ? g.stroke.pts : (g.trail ? g.trail.pts : null);
    if (pts) for (var q = 1; q < pts.length; q++) game.draw.line(pts[q - 1].x, pts[q - 1].y, pts[q].x, pts[q].y, WHITE, g.stroke ? 6 : 3);
  }

  function drawThumb() {
    var t = game.time.elapsed;
    var f;
    if (g.finished && state !== S.ATTRACT) f = g.ok ? 2 : 3;
    else f = Math.floor(t * 2) % 2;
    var jump = g.finished && g.ok ? Math.abs(Math.sin(t * 8)) * 30 : 0;
    game.draw.sprite(APPRENTICE[f], { X: GREEN }, W * 0.13 + Math.sin(t * 1.1) * 6, H * 0.84 - jump + Math.sin(t * 2.6) * 4, 14, { anchor: 'center' });
    // 残りの束(進捗アイコン列)
    for (var i = 0; i < NEEDED; i++) {
      var ix = 330 + i * 78, iy = H * 0.80;
      var got = i < g.grades.length;
      game.draw.sprite(BUNDLE, { X: GREEN }, ix, iy, 8, { anchor: 'center', alpha: got ? 1 : 0.22 });
      if (got && g.grades[i] === 2) game.draw.rect(ix - 6, iy - 46, 12, 12, AMBER);
    }
  }

  function drawHud() {
    txt(g.cuts + ' / ' + NEEDED, 50, 80, 64, AMBER, 'left');
    txt('SCORE ' + g.score, W * 0.5, 80, 40, AMBER);
    for (var m = 0; m < MAX_MISS; m++) {
      var used = m < g.misses;
      var mx = W - 90 - m * 70;
      game.draw.rect(mx - 26, 56, 52, 40, used ? RED : AMBER, used ? 1 : 0.35);
      if (used) game.draw.line(mx - 26, 56, mx + 26, 96, '#000000', 6);
    }
    var low = g.timeLeft < 4 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(50, 190, W - 100, 20, DIM);
    game.draw.rect(50, 190, (W - 100) * Math.max(0, g.timeLeft / TIME_LIMIT), 20, low ? RED : AMBER);
  }

  function drawOverlay() {
    // セロハンの帯 + 8pxスキャンライン
    game.draw.rect(0, 0, W, TOP_BAND, AMBER, 0.05);
    game.draw.rect(0, BOARD_TOP, TRAY_X, BOARD_BOT - BOARD_TOP, RED, 0.07);
    game.draw.rect(0, THUMB_Y, W, H - THUMB_Y, GREEN, 0.05);
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.2);
    game.draw.rect(0, 0, W, H, WHITE, 0.015 + 0.015 * Math.sin(game.time.elapsed * 1.7));
  }

  function drawPanel() {
    var py = H * 0.3;
    game.draw.rect(70, py, W - 140, 660, '#000000', 0.9);
    game.draw.rect(70, py, W - 140, 6, WHITE);
    game.draw.rect(70, py + 654, W - 140, 6, WHITE);
    game.draw.rect(70, py, 6, 660, WHITE);
    game.draw.rect(W - 76, py, 6, 660, WHITE);
    var t = game.time.elapsed;
    var acc = g.cuts > 0 ? Math.round(g.accSum / g.cuts * 100) : 0;
    if (g.ok) txt('CLEAR', W / 2, py + 100 + Math.sin(t * 6) * 6, 128, GREEN);
    else txt('GAME OVER', W / 2, py + 100, 104, RED);
    txt('SCORE ' + g.score, W / 2, py + 230, 64, WHITE);
    txt(g.cuts + ' / ' + NEEDED + '   PERFECT ' + g.perfects, W / 2, py + 320, 44, WHITE);
    txt(acc + '%   x' + g.maxCombo, W / 2, py + 390, 44, AMBER);
    if (!g.ok) txt('あと' + Math.max(1, NEEDED - g.cuts) + '本!', W / 2, py + 480, 60, AMBER);
    if (g.ok && g.score > g.bestAtStart) {
      if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, py + 580, 60, AMBER);
    } else {
      txt('BEST ' + Math.max(g.bestAtStart, g.ok ? g.score : 0), W / 2, py + 580, 46, WHITE);
    }
  }

  function drawScene() {
    drawBg();
    drawMaster();
    drawSample();
    drawTray();
    drawDough();
    drawThumb();
  }

  // ── ATTRACTデモ(実ロジックをゴーストの指で回す) ─────────────────
  var DEMO_CYC = 5.6;
  var DEMO_PLAN = [{ at: 0.9, mult: 1.0 }, { at: 2.3, mult: 1.0 }, { at: 3.7, mult: 1.75 }];
  var demo = { t: 0, gx: W * 0.7, gy: DOUGH_TOP - 80, press: false, active: -1 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) {
      initGame();
      g.ready = 0;
      g.edgeX = 540;
      demo.active = -1;
    }
    step(dt, false);
    demo.press = false;
    for (var i = 0; i < DEMO_PLAN.length; i++) {
      var p = DEMO_PLAN[i];
      var tx = g.edgeX + target() * p.mult;
      if (cyc >= p.at - 0.5 && cyc < p.at) {
        demo.gx += (tx - demo.gx) * Math.min(1, dt * 10);
        demo.gy += (DOUGH_TOP - 70 - demo.gy) * Math.min(1, dt * 10);
      } else if (cyc >= p.at && cyc < p.at + 0.2) {
        var k = (cyc - p.at) / 0.2;
        if (demo.active !== i) {
          demo.active = i;
          demo.gx = tx;
          beginStroke(tx, DOUGH_TOP - 70);
        }
        if (g.stroke && !g.stroke.done) demo.gx = tx;
        demo.gy = DOUGH_TOP - 70 + (DOUGH_BOT - DOUGH_TOP + 140) * k;
        demo.press = true;
        extendStroke(demo.gx, demo.gy);
      } else if (demo.active === i && g.stroke) {
        g.trail = { pts: g.stroke.pts, t: 0.25 };
        g.stroke = null;
      }
    }
  }

  function startMusic(tempo) {
    game.audio.melody([
      ['D5', 0.5], ['E5', 0.5], ['G5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 0.5], ['D5', 0.5],
      ['B4', 1], ['D5', 0.5], ['E5', 0.5], ['G5', 1], ['R', 0.5], ['A5', 0.5],
      ['B5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 0.5], ['G5', 0.5], ['D5', 1.5], ['R', 0.5]
    ], { tempo: tempo || 132, wave: 'square', volume: 0.045, loop: true });
  }

  // ── 入力 ───────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame();
      startMusic(132);
      return;
    }
    if (state === S.RESULT) {
      game.audio.play('se_tap', 0.3);
      state = S.ATTRACT;
      initGame();
      demo.t = 0;
      return;
    }
  });

  game.onPress(function(x, y) {
    if (state !== S.PLAYING) return;
    if (g.finished || g.ready > 0 || g.hitStop > 0) { game.audio.play('se_tap', 0.06); return; }
    beginStroke(x, y);
    game.audio.play('se_tap', 0.1);
    game.fx.burst(x, y, { color: WHITE, count: 4, speed: 120 });
  });

  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !g.stroke) return;
    if (g.finished || g.hitStop > 0) { g.stroke = null; return; }
    var r = extendStroke(x, y);
    if (r === 'cut') game.fx.burst(x, DOUGH_MID, { color: WHITE, count: 6, speed: 200 });
  });

  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !g.stroke) return;
    var s = g.stroke;
    if (!s.done && !g.finished && g.hitStop <= 0) {
      var r = extendStroke(x, y);
      if (r === '') game.audio.tone(320, 0.04, { wave: 'square', volume: 0.05 });
    }
    g.trail = { pts: s.pts, t: 0.25 };
    g.stroke = null;
  });

  // ── メインループ(1本だけ) ───────────────────────────────
  game.onUpdate(function(dt) {
    if (!g) initGame();

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      var bob = Math.sin(game.time.elapsed * 2) * 8;
      txt(GAME_TITLE, W / 2, 90 + bob, 104, AMBER);
      txt('HI-SCORE ' + (game.best || 0), W / 2, 196, 38, AMBER);
      drawOverlay();
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.955, 50, GREEN);
      else txt('TAP TO START', W / 2, H * 0.955, 44, GREEN);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawOverlay();
      drawPanel();
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.955, 44, GREEN);
      return;
    }

    // PLAYING
    if (g.finished) {
      animate(dt);
      g.endWait -= dt;
      if (g.endWait <= 0) {
        state = S.RESULT;
        var acc = g.cuts > 0 ? Math.round(g.accSum / g.cuts * 100) : 0;
        var stats = { cuts: g.cuts, perfect: g.perfects, accuracy: acc, misses: g.misses, maxCombo: g.maxCombo };
        if (g.ok) game.end.success(g.score, stats);
        else game.end.failure(stats);
      }
    } else {
      step(dt, true);
    }

    drawScene();
    drawHud();
    // 開始時のお手本: 最初の一本を切る位置に手を一度だけ出す
    if (g.ready <= 0 && g.firstHint > 0 && g.cuts === 0 && !g.finished) {
      var hx = g.edgeX + target();
      game.draw.rect(hx - 3, DOUGH_TOP - 20, 6, DOUGH_BOT - DOUGH_TOP + 40, AMBER, 0.5 + 0.5 * Math.sin(game.time.elapsed * 16));
      game.draw.hand(hx, DOUGH_TOP - 40 + (1.1 - g.firstHint) * 300, { press: true, scale: 13, alpha: 0.7 });
    }
    drawOverlay();
    if (g.ready > 0) txt(g.ready > 0.35 ? 'READY?' : 'GO!', W / 2, DOUGH_MID, 130, AMBER);
    if (g.finished && g.endWait > 2.0) txt(g.ok ? 'FINISH' : (g.timeLeft <= 0 ? 'TIME UP' : 'GAME OVER'), W / 2, DOUGH_MID, 110, g.ok ? GREEN : RED);
    if (g.finished && g.endWait <= 2.0) drawPanel();
  });

  game.onStart(function() {
    startMusic(132);
    state = S.ATTRACT;
    initGame();
    demo.t = 0;
  });
})(game);
