// J-N644-0023v2-garden-cake-bubble-swipe.js
// ケーキ番のシャボン玉払い — 四方の子どもが吹き寄せるシャボン玉を、指の素早い一線でまとめて割り、真ん中のケーキに触れさせない
// 操作: 画面を素早くひと払いすると、線に触れたシャボン玉がまとめて割れる(1本の線で多く割るほど高得点)。ゆっくりなでても玉はぷよんと揺れるだけで割れない。玉がケーキに触れるとロウソクが1本消える。四隅の子が棒の輪を光らせた方向から次の玉が来る(社内メモ。画面には出さない)
// 終わり: 14秒間ロウソクを1本でも残し切ればCLEAR。ロウソク3本が全部消えたらGAME OVER
// @mechanic: slice
// @theme: birthday_garden_bubble_guard
// 世界観: 誕生日パーティーの庭で、ケーキ番を任された兄が、四方からいたずらっ子たちが吹き寄せるシャボン玉を指の一振りでまとめて割り、テーブルの真ん中のケーキに一つも触れさせずにロウソクを守り抜く
// 残るもの: 正誤(CLEAR/GAME OVER) + 割った数・一振りの最多割り数・残ったロウソクのスコア
// スタイル: 2010s FLAT MOBILE
// @art-direction: foliage

var STYLE = { bg: ['#8fd3ff', '#7ed957'], main: ['#ffffff', '#ff7eb6', '#3a86ff'], accent: ['#ffd23f', '#ff4d6d'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2010s FLAT MOBILE: 影もグラデも使わないベタ塗り。丸い形、大きい余白、アイコン的なキャラ
  var SKY = STYLE.bg[0], LAWN = STYLE.bg[1], WHITE = STYLE.main[0], PINK = STYLE.main[1], BLUE = STYLE.main[2];
  var YELLOW = STYLE.accent[0], RED = STYLE.accent[1];
  var LAWN2 = '#8ee067', NAVY = '#1d3557', BUB = '#a8ecff', CREAM = '#fff4f8';

  var GAME_TITLE = 'BUBBLE GUARD';
  var TIME_LIMIT = 14;
  var MAX_CANDLES = 3;
  var MIN_SPEED = 900;
  var WARN_T = 0.7;
  var TELE_T = 0.65;
  var CX = W * 0.5, CY = Math.round(H * 0.5);
  var CAKE_R = 105, TABLE_R = 190;
  var SIDES = {
    T: { kx: CX, ky: Math.round(H * 0.155), sx: CX, sy: Math.round(H * 0.19), hair: '#6b3e26', shirt: '#3a86ff' },
    B: { kx: CX, ky: Math.round(H * 0.84), sx: CX, sy: Math.round(H * 0.805), hair: '#222222', shirt: '#ff9f1c' },
    L: { kx: 74, ky: CY, sx: 150, sy: CY, hair: '#e09f3e', shirt: '#9b5de5' },
    R: { kx: W - 74, ky: CY, sx: W - 150, sy: CY, hair: '#8d5524', shirt: '#00bbf9' }
  };
  // [出る時刻, 方向, 個数, 並び, 到着までの秒]
  var WAVES = [
    [0.5, 'T', 3, 'row', 3.0],
    [2.0, 'R', 3, 'row', 2.8],
    [3.4, 'B', 4, 'row', 2.8],
    [4.6, 'L', 3, 'col', 2.6],
    [5.9, 'T', 3, 'row', 2.6], [5.9, 'B', 3, 'row', 2.6],
    [7.5, 'L', 3, 'row', 2.4], [7.5, 'R', 4, 'row', 2.4],
    [9.0, 'T', 5, 'row', 2.4],
    [9.9, 'R', 3, 'col', 2.3], [9.9, 'B', 3, 'row', 2.3],
    [11.0, 'T', 2, 'row', 2.2], [11.0, 'B', 2, 'row', 2.2], [11.0, 'L', 2, 'row', 2.2], [11.0, 'R', 2, 'row', 2.2]
  ];
  var DEMO_WAVES = [[0.65, 'T', 3, 'row', 2.2], [2.0, 'R', 2, 'row', 1.4]];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var g = null;

  // ── スプライト(フラットなアイコン顔) ─────────────────────────
  var GUEST = [
    ['..hhhh..', '.hhhhhh.', '.hssssh.', '.sesses.', '.ssssss.', '.ssssss.', '..smms..', '.cccccc.', 'cccccccc', '.cc..cc.'],
    ['..hhhh..', '.hhhhhh.', '.hssssh.', '.sesses.', 'ssssssss', '.ssmmss.', '..smms..', '.cccccc.', 'cccccccc', '.cc..cc.']
  ];
  var BROTHER = [
    ['..hhhhhh..', '.hhhhhhhh.', '.hssssssh.', '.sesssses.', '.ssssssss.', '.ssmmmmss.', '..ssssss..', '.bbbbbbbb.', 'bbbbbbbbbb', 'bb.bbbb.bb', '..nn..nn..', '..nn..nn..'],
    ['..........', '..hhhhhh..', '.hhhhhhhh.', '.hssssssh.', '.sesssses.', '.ssssssss.', '.ssmmmmss.', '..ssssss..', '.bbbbbbbb.', 'bb.bbbb.bb', '..nn..nn..', '..nn..nn..'],
    ['s.hhhhhh.s', 'shhhhhhhhs', 'shssssssh.', 'bsesssses.', 'bssssssssb', '.ssmmmmssb', '.bsmmmmsb.', '.bbbbbbbb.', '..bbbbbb..', '..bbbbbb..', '..nn..nn..', '..nn..nn..'],
    ['..hhhhhh..', '.hhhhhhhh.', '.hssssssh.', '.eessssee.', '.eessssee.', '.ssssssss.', '..ssmmss..', '.bbbbbbbb.', 'bbbbbbbbbb', 'bb.bbbb.bb', '..nn..nn..', '..nn..nn..']
  ];
  var BDAY = [
    ['....y.....', '....pp....', '...ppp....', '...pyp....', '..pppppp..', '..hhhhhh..', '.hssssssh.', '.sesssses.', '.ssmmmmss.', '..ssssss..', '.dddddddd.', 'dddddddddd', '..dd..dd..'],
    ['.....y....', '....pp....', '....ppp...', '....pyp...', '..pppppp..', '..hhhhhh..', '.hssssssh.', '.sesssses.', '.ssmmmmss.', '..ssssss..', '.dddddddd.', 'dddddddddd', '..dd..dd..']
  ];
  var FLAME = ['.y.', 'yoy', 'yoy', '.y.'];
  var SKIN = '#ffd6b0';

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }
  function ring(x, y, r, col, w) {
    var n = 20, px = x + r, py = y;
    for (var i = 1; i <= n; i++) {
      var a = i / n * Math.PI * 2, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      game.draw.line(px, py, nx, ny, col, w);
      px = nx; py = ny;
    }
  }
  function pill(x, y, w, h, col) {
    game.draw.rect(x + h / 2, y, Math.max(0, w - h), h, col);
    game.draw.circle(x + h / 2, y + h / 2, h / 2, col);
    game.draw.circle(x + Math.max(h / 2, w - h / 2), y + h / 2, h / 2, col);
  }
  function segDist(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
    var t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2)) : 0;
    return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
  }

  function initGame(waves) {
    g = {
      waves: waves || WAVES, tele: [], spawned: [], t: 0,
      bubbles: [], stroke: null, trails: [], rings: [],
      candles: MAX_CANDLES, popped: 0, bestLine: 0, score: 0,
      timeLeft: TIME_LIMIT, ready: 0.8, hitStop: 0, hitB: null,
      finished: false, ok: false, endWait: 0, bestAtStart: game.best || 0,
      kids: { T: 0, B: 0, L: 0, R: 0 }, lanes: { T: 0, B: 0, L: 0, R: 0 },
      nice: false, half: false, mood: 0, moodT: 0, fast: false
    };
  }

  // ── 共通ロジック(本番の指とATTRACTのゴーストが同じ関数を通る) ───────
  function spawnWave(side, n, shape, travel) {
    var sp = SIDES[side];
    var dx = CX - sp.sx, dy = CY - sp.sy, dist = Math.hypot(dx, dy);
    var ux = dx / dist, uy = dy / dist;
    var speed = (dist - CAKE_R) / travel;
    for (var i = 0; i < n; i++) {
      var off = i - (n - 1) / 2;
      var b = {
        sx: sp.sx, sy: sp.sy, ux: ux, uy: uy, dist: dist, speed: speed, r: 44 + ((i * 7 + n) % 3) * 6,
        lat: shape === 'row' ? off * 112 : off * 26, d: 0, wait: shape === 'col' ? i * 0.38 : 0,
        ph: i * 1.7, warn: false, x: sp.sx, y: sp.sy, grow: 0, squish: 0
      };
      placeBubble(b);
      g.bubbles.push(b);
    }
    game.audio.tone(380, 0.12, { wave: 'sine', volume: 0.07, slide: 300 });
  }

  function placeBubble(b) {
    var k = Math.max(0, Math.min(1, b.d / (b.dist - CAKE_R)));
    var lat = b.lat * (1 - k * 0.85) + Math.sin(b.ph) * 16;
    b.x = b.sx + b.ux * b.d - b.uy * lat;
    b.y = b.sy + b.uy * b.d + b.ux * lat;
  }

  function beginStroke(x, y) {
    g.stroke = { pts: [{ x: x, y: y, t: game.time.elapsed }], pops: 0, lx: x, ly: y };
  }

  // 1区間ぶん線を伸ばし、速ければ線に触れた玉をまとめて割る。戻り値=この区間で割った数
  function strokeTo(x, y) {
    var s = g.stroke;
    if (!s) return 0;
    var now = game.time.elapsed;
    var a = s.pts[s.pts.length - 1];
    var seg = Math.hypot(x - a.x, y - a.y);
    if (seg < 4) return 0;
    s.pts.push({ x: x, y: y, t: now });
    var j = s.pts.length - 2, len = seg;
    while (j > 0 && now - s.pts[j].t < 0.1) {
      len += Math.hypot(s.pts[j].x - s.pts[j - 1].x, s.pts[j].y - s.pts[j - 1].y);
      j--;
    }
    var spd = len / Math.max(1 / 60, now - s.pts[j].t);
    var fast = spd >= MIN_SPEED;
    var n = 0;
    for (var k = g.bubbles.length - 1; k >= 0; k--) {
      var b = g.bubbles[k];
      if (b.wait > 0) continue;
      if (segDist(b.x, b.y, a.x, a.y, x, y) < b.r + 12) {
        if (fast) { popBubble(k, s); n++; }
        else if (b.squish <= 0) {
          b.squish = 0.35;
          game.audio.tone(200, 0.09, { wave: 'sine', volume: 0.08, slide: -60 });
        }
      }
    }
    return n;
  }

  function popBubble(k, s) {
    var b = g.bubbles[k];
    g.bubbles.splice(k, 1);
    s.pops++;
    s.lx = b.x; s.ly = b.y;
    g.popped++;
    g.score += 10 * s.pops;
    if (s.pops > g.bestLine) g.bestLine = s.pops;
    g.rings.push({ x: b.x, y: b.y, r: b.r, t: 0.3 });
    if (s.pops === 1) game.feedback.good(b.x, b.y, { text: '+10', color: BLUE, count: 10 });
    else {
      game.fx.burst(b.x, b.y, { color: BUB, count: 10, speed: 320 });
      game.audio.tone(520 + s.pops * 90, 0.07, { wave: 'triangle', volume: 0.1 });
    }
    g.mood = 1; g.moodT = 0.4;
    if (!g.nice && g.popped >= 20) {
      g.nice = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('NICE 20', CX, CY - 260, { color: YELLOW, size: 76 });
    }
  }

  function endStroke() {
    var s = g.stroke;
    g.stroke = null;
    if (!s) return;
    g.trails.push({ pts: s.pts, t: 0.3, ok: s.pops > 0 });
    if (s.pops >= 3) {
      game.audio.play('se_powerup', 0.4);
      game.fx.popup('x' + s.pops, s.lx, s.ly - 80, { color: PINK, size: 64 + s.pops * 6 });
    } else if (s.pops === 2) {
      game.fx.popup('x2', s.lx, s.ly - 70, { color: BLUE, size: 58 });
    }
  }

  function hitCake(b, k) {
    if (g.hitStop > 0 || g.finished) return;
    g.candles--;
    g.hitStop = 0.45;
    g.hitB = { x: b.x, y: b.y, r: b.r };
    g.bubbles.splice(k, 1);
    // しぶきで、ケーキのすぐそばの玉も一緒に消える(得点なし)
    for (var i = g.bubbles.length - 1; i >= 0; i--) {
      var o = g.bubbles[i];
      if (Math.hypot(o.x - CX, o.y - CY) < CAKE_R + 90) g.bubbles.splice(i, 1);
    }
    g.mood = 2; g.moodT = 1.0;
    g.stroke = null;
    game.feedback.bad(b.x, b.y, { text: 'MISS', shake: 10 });
  }

  function finish(win) {
    if (g.finished) return;
    g.finished = true; g.ok = win; g.stroke = null;
    if (win) g.score += g.candles * 100;
    if (state !== S.PLAYING) return;
    g.endWait = 2.6;
    game.audio.stopBgm();
    if (win) {
      for (var i = 0; i < g.bubbles.length; i++) game.fx.burst(g.bubbles[i].x, g.bubbles[i].y, { color: BUB, count: 8, speed: 260 });
      g.bubbles = [];
      game.audio.play('se_success', 0.6);
      game.fx.burst(CX, CY - 60, { color: YELLOW, count: 40, speed: 600 });
      game.fx.burst(CX, CY - 60, { color: PINK, count: 30, speed: 450 });
      game.fx.flash(WHITE, 0.25);
    } else {
      game.audio.play('se_failure', 0.6);
    }
  }

  function animate(dt) {
    for (var i = g.trails.length - 1; i >= 0; i--) { g.trails[i].t -= dt; if (g.trails[i].t <= 0) g.trails.splice(i, 1); }
    for (var r = g.rings.length - 1; r >= 0; r--) { g.rings[r].t -= dt; if (g.rings[r].t <= 0) g.rings.splice(r, 1); }
    for (var s in g.kids) { if (g.kids[s] > 0) g.kids[s] -= dt; if (g.lanes[s] > 0) g.lanes[s] -= dt; }
    if (g.moodT > 0) { g.moodT -= dt; if (g.moodT <= 0) g.mood = 0; }
  }

  function step(dt, live) {
    animate(dt);
    if (g.finished) return;
    if (g.hitStop > 0) {
      g.hitStop -= dt;
      if (g.hitStop <= 0) { g.hitStop = 0; g.hitB = null; if (g.candles <= 0) finish(false); }
      return;
    }
    if (g.ready > 0) {
      g.ready -= dt;
      if (g.ready <= 0) game.audio.play('se_jump', 0.3);
      return;
    }
    g.t += dt;
    // 予告: 吹く子が輪を光らせ、来る方向の道に矢印が点滅する
    for (var w = 0; w < g.waves.length; w++) {
      var wv = g.waves[w];
      if (!g.tele[w] && g.t >= wv[0] - TELE_T) {
        g.tele[w] = true;
        g.kids[wv[1]] = TELE_T + 0.3;
        g.lanes[wv[1]] = TELE_T + 0.4;
        game.audio.tone(300, 0.1, { wave: 'square', volume: 0.05, slide: 200 });
      }
      if (!g.spawned[w] && g.t >= wv[0]) { g.spawned[w] = true; spawnWave(wv[1], wv[2], wv[3], wv[4]); }
    }
    for (var i = g.bubbles.length - 1; i >= 0; i--) {
      var b = g.bubbles[i];
      if (b.squish > 0) b.squish -= dt;
      if (b.wait > 0) { b.wait -= dt; continue; }
      b.grow = Math.min(1, b.grow + dt * 5);
      b.d += b.speed * dt;
      b.ph += dt * 3;
      placeBubble(b);
      var cd = Math.hypot(b.x - CX, b.y - CY);
      var gap = cd - CAKE_R - b.r * 0.45;
      if (!b.warn && gap / b.speed < WARN_T) {
        b.warn = true;
        game.audio.tone(880, 0.05, { wave: 'square', volume: 0.05 });
      }
      if (gap <= 0) { hitCake(b, i); return; }
    }
    if (!live) return;
    g.timeLeft -= dt;
    if (!g.half && g.timeLeft <= TIME_LIMIT / 2) {
      g.half = true;
      game.audio.play('se_milestone', 0.3);
      game.fx.popup('7', CX, 300, { color: WHITE, size: 90 });
    }
    if (!g.fast && g.timeLeft < 4) { g.fast = true; startMusic(190); }
    if (g.timeLeft <= 0) { g.timeLeft = 0; finish(true); }
  }

  // ── 描画 ───────────────────────────────────────────────
  function drawBg() {
    var t = game.time.elapsed;
    // フラットな空と芝(ハードストップの帯)
    game.draw.gradient(0, H, [[0, SKY], [0.125, SKY], [0.125, LAWN], [1, LAWN]]);
    for (var s = 0; s < 14; s++) game.draw.rect(0, 250 + s * 120, W, 60, LAWN2);
    // 柵と旗飾り
    for (var f = 0; f < 18; f++) game.draw.rect(12 + f * 60, 198, 30, 52, WHITE);
    game.draw.rect(0, 216, W, 10, WHITE);
    game.draw.line(0, 120, W, 150, WHITE, 4);
    var cols = [PINK, YELLOW, BLUE, '#9b5de5'];
    for (var k = 0; k < 9; k++) {
      var fx = 40 + k * 120, fy = 122 + k * 3.3 + Math.sin(t * 3 + k) * 3;
      for (var r = 0; r < 5; r++) game.draw.rect(fx + r * 4, fy + r * 9, 40 - r * 8, 9, cols[k % 4]);
    }
    // 風船(柵に結ばれてゆれる)
    var bx = [150, 930];
    for (var q = 0; q < 2; q++) {
      var by = 330 + Math.sin(t * 1.4 + q * 2) * 12;
      game.draw.line(bx[q], by + 46, bx[q] + Math.sin(t + q) * 8, 250, NAVY, 2);
      game.draw.circle(bx[q], by, 46, q ? YELLOW : PINK);
      game.draw.circle(bx[q] - 14, by - 16, 9, WHITE);
    }
    // 花
    for (var p = 0; p < 10; p++) {
      var px = (p * 263) % W, py = 1320 + (p * 97) % 140;
      game.draw.circle(px, py, 10, p % 2 ? WHITE : YELLOW);
    }
  }

  function drawLanes() {
    var t = game.time.elapsed;
    for (var s in SIDES) {
      if (g.lanes[s] <= 0) continue;
      var sp = SIDES[s];
      var dx = CX - sp.sx, dy = CY - sp.sy, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
      var on = Math.floor(t * 10) % 2 === 0;
      for (var c = 0; c < 4; c++) {
        var cx = sp.sx + ux * (90 + c * 70), cy = sp.sy + uy * (90 + c * 70);
        var lx = -uy * 28, ly = ux * 28;
        game.draw.line(cx - ux * 22 + lx, cy - uy * 22 + ly, cx, cy, on ? YELLOW : WHITE, 10);
        game.draw.line(cx - ux * 22 - lx, cy - uy * 22 - ly, cx, cy, on ? YELLOW : WHITE, 10);
      }
    }
  }

  function drawKids() {
    var t = game.time.elapsed;
    for (var s in SIDES) {
      var sp = SIDES[s];
      var blowing = g.kids[s] > 0;
      var bob = Math.sin(t * 2.4 + sp.kx) * 5;
      var pal = { h: sp.hair, s: SKIN, e: NAVY, m: '#c94f6d', c: sp.shirt };
      game.draw.sprite(GUEST[blowing ? 1 : 0], pal, sp.kx, sp.ky + bob, 11, { anchor: 'center', flipX: s === 'R' });
      // 輪の棒(吹く前に光る)
      var dx = CX - sp.kx, dy = CY - sp.ky, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
      var wx = sp.kx + ux * 70 + (s === 'T' || s === 'B' ? 40 : 0), wy = sp.ky + uy * 70 + bob;
      game.draw.line(sp.kx + (s === 'T' || s === 'B' ? 40 : 0), sp.ky + bob + 20, wx, wy, NAVY, 5);
      var glow = blowing && Math.floor(t * 12) % 2 === 0;
      if (glow) game.draw.circle(wx, wy, 32, YELLOW);
      ring(wx, wy, 20, glow ? WHITE : PINK, 6);
    }
  }

  function drawCake() {
    var t = game.time.elapsed;
    game.draw.circle(CX, CY, TABLE_R, WHITE);
    game.draw.circle(CX, CY, TABLE_R - 14, '#e9f7ff');
    var hl = g.hitStop > 0;
    game.draw.circle(CX, CY, CAKE_R, hl && Math.floor(t * 14) % 2 === 0 ? WHITE : PINK);
    game.draw.circle(CX, CY, CAKE_R - 24, CREAM);
    for (var b = 0; b < 8; b++) {
      var a = b / 8 * Math.PI * 2;
      game.draw.circle(CX + Math.cos(a) * (CAKE_R - 12), CY + Math.sin(a) * (CAKE_R - 12), 9, RED);
    }
    // ロウソク(残機)
    var danger = false;
    for (var i = 0; i < g.bubbles.length; i++) if (g.bubbles[i].warn) danger = true;
    for (var c = 0; c < MAX_CANDLES; c++) {
      var cx = CX - 44 + c * 44, cy = CY - 30;
      game.draw.rect(cx - 8, cy - 10, 16, 60, c % 2 ? BLUE : YELLOW);
      if (c < g.candles) {
        var fl = danger ? Math.sin(t * 30 + c) * 5 : Math.sin(t * 8 + c) * 2;
        game.draw.sprite(FLAME, { y: YELLOW, o: '#ff8c00' }, cx + fl, cy - 30, 8, { anchor: 'center' });
      } else {
        game.draw.circle(cx, cy - 36 - (t * 40 % 40), 8, '#c8d0d8', 0.7);
      }
    }
  }

  function drawBubbles() {
    var t = game.time.elapsed;
    for (var i = 0; i < g.bubbles.length; i++) {
      var b = g.bubbles[i];
      if (b.wait > 0) continue;
      var sq = b.squish > 0 ? Math.sin(b.squish * 40) * 8 : 0;
      var r = b.r * (0.4 + 0.6 * b.grow) + sq;
      var red = b.warn;
      game.draw.circle(b.x, b.y, r, red ? '#ffc2cf' : BUB, 0.62);
      ring(b.x, b.y, r, red ? RED : WHITE, 8);
      game.draw.circle(b.x - r * 0.38, b.y - r * 0.38, r * 0.17, WHITE);
      if (red) {
        var on = Math.floor(t * 12) % 2 === 0;
        for (var k = 0; k < 8; k++) {
          var a = k / 8 * Math.PI * 2 + t;
          game.draw.rect(b.x + Math.cos(a) * (r + 10) - 6, b.y + Math.sin(a) * (r + 10) - 6, 12, 12, on ? RED : WHITE);
        }
      }
    }
    for (var q = 0; q < g.rings.length; q++) {
      var rg = g.rings[q], k2 = 1 - rg.t / 0.3;
      ring(rg.x, rg.y, rg.r * (1 + k2 * 0.8), rgba(WHITE, 1 - k2), 6);
    }
    if (g.hitB && g.hitStop > 0) {
      var hb = g.hitB, kk = 1 + (0.45 - g.hitStop) * 1.2;
      game.draw.circle(hb.x, hb.y, hb.r * kk, WHITE, 0.9);
      ring(hb.x, hb.y, hb.r * kk + 6, RED, 10);
    }
  }

  function drawStroke() {
    for (var i = 0; i < g.trails.length; i++) {
      var tr = g.trails[i], a = tr.t / 0.3;
      for (var p = 1; p < tr.pts.length; p++) game.draw.line(tr.pts[p - 1].x, tr.pts[p - 1].y, tr.pts[p].x, tr.pts[p].y, rgba(tr.ok ? WHITE : NAVY, a * 0.8), 18 * a + 2);
    }
    var s = g.stroke;
    if (s) for (var q = 1; q < s.pts.length; q++) game.draw.line(s.pts[q - 1].x, s.pts[q - 1].y, s.pts[q].x, s.pts[q].y, WHITE, 18);
  }

  function drawFront() {
    var t = game.time.elapsed;
    var bf;
    if (g.finished && state !== S.ATTRACT) bf = g.ok ? 2 : 3;
    else if (g.mood === 2) bf = 3;
    else if (g.mood === 1) bf = 2;
    else bf = Math.floor(t * 2) % 2;
    var jump = g.finished && g.ok ? Math.abs(Math.sin(t * 8)) * 30 : 0;
    game.draw.sprite(BROTHER[bf], { h: '#3d2b1f', s: SKIN, e: NAVY, m: '#c94f6d', b: '#06d6a0', n: NAVY }, W * 0.86, H * 0.885 - jump, 12, { anchor: 'center' });
    var kf = Math.floor(t * 3) % 2;
    game.draw.sprite(BDAY[kf], { y: YELLOW, p: PINK, h: '#5a3825', s: SKIN, e: NAVY, m: '#c94f6d', d: '#9b5de5' }, W * 0.14, H * 0.885 + Math.sin(t * 3) * 6, 12, { anchor: 'center' });
  }

  function drawHud() {
    pill(30, 40, 330, 96, WHITE);
    txt('SCORE ' + g.score, 195, 88, 40, NAVY);
    pill(W - 300, 40, 270, 96, WHITE);
    for (var c = 0; c < MAX_CANDLES; c++) {
      var cx = W - 235 + c * 70;
      game.draw.rect(cx - 9, 72, 18, 46, c < g.candles ? YELLOW : '#c8d0d8');
      if (c < g.candles) game.draw.sprite(FLAME, { y: YELLOW, o: '#ff8c00' }, cx, 60, 6, { anchor: 'center' });
    }
    txt('' + g.popped, W * 0.5, 88, 56, NAVY);
    var low = g.timeLeft < 4 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    pill(40, 160, W - 80, 30, WHITE);
    pill(46, 165, Math.max(20, (W - 92) * (g.timeLeft / TIME_LIMIT)), 20, low ? RED : BLUE);
  }

  function drawPanel() {
    var t = game.time.elapsed;
    var py = H * 0.28;
    game.draw.rect(90, py, W - 180, 640, WHITE);
    game.draw.rect(90, py, W - 180, 150, g.ok ? BLUE : RED);
    txt(g.ok ? 'CLEAR' : 'GAME OVER', W / 2, py + 76 + (g.ok ? Math.sin(t * 6) * 6 : 0), g.ok ? 116 : 96, WHITE);
    txt('SCORE ' + g.score, W / 2, py + 230, 64, NAVY);
    txt(g.popped + '   x' + g.bestLine, W / 2, py + 320, 52, PINK);
    for (var c = 0; c < MAX_CANDLES; c++) {
      game.draw.rect(W / 2 - 75 + c * 60, py + 390, 20, 54, c < g.candles ? YELLOW : '#c8d0d8');
    }
    if (!g.ok) txt('あと' + Math.max(1, Math.ceil(g.timeLeft)) + '秒!', W / 2, py + 500, 60, RED);
    if (g.ok && g.score > g.bestAtStart) {
      if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, py + 570, 58, BLUE);
    } else {
      txt('BEST ' + Math.max(g.bestAtStart, g.ok ? g.score : 0), W / 2, py + 580, 44, NAVY);
    }
  }

  function drawScene() {
    drawBg();
    drawLanes();
    drawKids();
    drawCake();
    drawBubbles();
    drawStroke();
    drawFront();
  }

  // ── ATTRACTデモ(実ロジック: 上の列をひと払いで3つ割る → 右の玉は見逃してロウソクが消える) ──
  var DEMO_CYC = 5.0;
  var demo = { t: 0, gx: W * 0.8, gy: H * 0.62, press: false, stroking: false, sy: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) {
      initGame(DEMO_WAVES);
      g.ready = 0;
      demo.stroking = false;
    }
    step(dt, false);
    demo.press = false;
    if (cyc >= 1.1 && cyc < 1.6) {
      var ty = g.bubbles.length ? g.bubbles[0].y : CY - 300;
      demo.gx += (CX - 320 - demo.gx) * Math.min(1, dt * 9);
      demo.gy += (ty - demo.gy) * Math.min(1, dt * 9);
      demo.sy = ty;
    } else if (cyc >= 1.6 && cyc < 1.8) {
      var k = (cyc - 1.6) / 0.2;
      if (!demo.stroking) { demo.stroking = true; beginStroke(CX - 320, demo.sy); }
      demo.gx = CX - 320 + 640 * k;
      demo.gy = demo.sy;
      demo.press = true;
      strokeTo(demo.gx, demo.gy);
    } else {
      if (demo.stroking) { demo.stroking = false; endStroke(); }
      demo.gx += (W * 0.8 - demo.gx) * Math.min(1, dt * 3);
      demo.gy += (H * 0.66 - demo.gy) * Math.min(1, dt * 3);
    }
  }

  function startMusic(tempo) {
    game.audio.melody([
      ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['F5', 1], ['A5', 1],
      ['G5', 0.5], ['E5', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 1.5], ['R', 0.5],
      ['A4', 0.5], ['C5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 1], ['G5', 1],
      ['E5', 0.5], ['D5', 0.5], ['C5', 1], ['R', 1]
    ], {
      tempo: tempo || 150, wave: 'triangle', volume: 0.05, loop: true,
      bass: [['C3', 2], ['F3', 2], ['C3', 2], ['G3', 2], ['F3', 2], ['G3', 2], ['C3', 2], ['G3', 2]]
    });
  }

  // ── 入力 ───────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame(WAVES);
      startMusic(150);
      return;
    }
    if (state === S.RESULT) {
      game.audio.play('se_tap', 0.3);
      state = S.ATTRACT;
      initGame(DEMO_WAVES);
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
    var n = strokeTo(x, y);
    if (n > 0) game.fx.burst(x, y, { color: WHITE, count: 3 + n * 2, speed: 200 });
  });

  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !g.stroke) return;
    if (!g.finished && g.hitStop <= 0) strokeTo(x, y);
    var popped = g.stroke ? g.stroke.pops : 0;
    endStroke();
    if (popped === 0) game.audio.tone(330, 0.04, { wave: 'sine', volume: 0.05 });
  });

  // ── メインループ(1本だけ) ───────────────────────────────
  game.onUpdate(function(dt) {
    if (!g) initGame(DEMO_WAVES);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      var bob = Math.sin(game.time.elapsed * 2) * 8;
      pill(W / 2 - 400, 30 + bob, 800, 120, WHITE);
      txt(GAME_TITLE, W / 2, 90 + bob, 92, PINK);
      txt('HI-SCORE ' + (game.best || 0), W / 2, 196, 38, NAVY);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.955, 50, NAVY);
      else txt('TAP TO START', W / 2, H * 0.955, 46, WHITE);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawPanel();
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.955, 44, NAVY);
      return;
    }

    // PLAYING
    if (g.finished) {
      animate(dt);
      g.endWait -= dt;
      if (g.endWait <= 0) {
        state = S.RESULT;
        var stats = { popped: g.popped, bestLine: g.bestLine, candles: g.candles };
        if (g.ok) game.end.success(g.score, stats);
        else game.end.failure(stats);
      }
    } else {
      step(dt, true);
    }

    drawScene();
    drawHud();
    // 開始時のお手本: 最初の列の横を、手が一度だけ素早く払って見せる
    if (!g.finished && g.t > 0.9 && g.t < 1.6 && g.bubbles.length) {
      var k = (g.t - 0.9) / 0.7;
      var hy = g.bubbles[0].y;
      game.draw.hand(CX - 320 + 640 * k, hy, { press: true, scale: 13, alpha: 0.6 });
    }
    if (g.ready > 0) txt(g.ready > 0.35 ? 'READY?' : 'GO!', W / 2, CY - 300, 130, PINK);
    if (g.finished && g.endWait > 2.0) txt(g.ok ? 'FINISH' : 'GAME OVER', W / 2, CY - 300, 110, g.ok ? BLUE : RED);
    if (g.finished && g.endWait <= 2.0) drawPanel();
  });

  game.onStart(function() {
    startMusic(150);
    state = S.ATTRACT;
    initGame(DEMO_WAVES);
    demo.t = 0;
  });
})(game);
