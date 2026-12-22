// J-N644-0010v2-dawn-market-box-cut.js
// 夜明けの荷さばき — 荷台から段々の荷置き台を跳ね落ちてくる段ボール箱のうち、重そうに跳ねる箱だけをカッターのひと引きで開ける
// 操作: 箱を横切るように素早く指で線を引くと箱が開く。果物が詰まった重い箱は段に落ちるとドスンと止まり、空箱はポンと高く弾んで傾く。重い箱を開ければ果物が店先へ並ぶ。空箱を開ける・重い箱を左の返品口へ流すとミス。1段目の着地を見てすぐ開けるとPERFECT(社内メモ。画面には出さない)
// 終わり: 重い箱を6箱開ければCLEAR。ミス3回か15秒の時間切れでGAME OVER
// @mechanic: slice
// @theme: dawn_market_heavy_box_cut
// 世界観: 夜明けの青果市場の荷さばき場で、仲卸の若い店員が、荷台から段々の荷置き台を滑り落ちてくる段ボール箱の跳ね方を見て、果物の詰まった重い箱だけをカッターで切り開き、中身を店先へ並べていく
// 残るもの: 正誤(CLEAR/GAME OVER) + 開けた重い箱の数・PERFECT数・空箱を開けた数・流した数のスコア
// スタイル: 70s VECTOR
// @art-direction: wood

var STYLE = { bg: ['#000005', '#020a1a'], main: ['#5effc8', '#e8fff8', '#1f5a4c'], accent: ['#ffcc55', '#ff5a6e'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s VECTOR: 黒地に発光する線画だけ。線を太さ違いで3回重ねて光らせる。塗りは使わない
  var GREEN = STYLE.main[0], WHITE = STYLE.main[1], DEEP = STYLE.main[2];
  var AMBER = STYLE.accent[0], RED = STYLE.accent[1];

  var GAME_TITLE = 'BOX CUTTER';
  var TIME_LIMIT = 15;
  var NEEDED = 6;
  var MAX_MISS = 3;
  var MIN_SPEED = 1000;
  var WARN_T = 0.7;
  var EXIT_X = 60;
  var TREADS = [
    { xl: 880, xr: 1200, y: Math.round(H * 0.22) },
    { xl: 660, xr: 880, y: Math.round(H * 0.33) },
    { xl: 440, xr: 660, y: Math.round(H * 0.44) },
    { xl: 220, xr: 440, y: Math.round(H * 0.55) },
    { xl: -400, xr: 220, y: Math.round(H * 0.66) }
  ];
  var HEAVY = { g: 3000, rest: 0.12 };
  var LIGHT = { g: 1500, rest: 0.6 };
  var SHOP_Y = Math.round(H * 0.79);

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var g = null;

  // ── スプライト(発光する1色の点描) ───────────────────────────
  var CLERK = [
    ['..XXXXXX..', '.XXXXXXXXX', '.X......X.', '.X.X..X.X.', '.X......X.', '.X..XX..X.', '..XXXXXX..', '.X......X.', 'X.X....X.X', '..X....X..', '..XX..XX..'],
    ['..........', '..XXXXXX..', '.XXXXXXXXX', '.X......X.', '.X.X..X.X.', '.X......X.', '.X..XX..X.', '..XXXXXX..', 'X.X....X.X', '..X....X..', '..XX..XX..'],
    ['X.XXXXXX.X', 'XXXXXXXXXX', '.X......X.', '.X.X..X.X.', '.X......X.', '.X.XXXX.X.', '..XXXXXX..', '..X....X..', '..X....X..', '..X....X..', '..XX..XX..'],
    ['..........', '..........', '..XXXXXX..', '.XXXXXXXXX', '.X......X.', '.X.X..X.X.', '.X......X.', '.X.X..X.X.', '..XXXXXX..', 'XX.X..X.XX', '..XX..XX..']
  ];
  var LOADER = [
    ['..XXXX..', '.X....X.', '.X.X.XX.', '.X....X.', '..XXXX..', 'XXX..X..', '..X..X..', '..X..X..', '.XX..XX.'],
    ['..XXXX..', '.X....X.', '.X.X.XX.', '.X....X.', '..XXXX..', '..X..XXX', '..X..X..', '..X..X..', '.XX..XX.']
  ];

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x, y + 3, { size: sz, color: rgba(col, 0.35), bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  }
  // 発光線: 太い薄線 → 中線 → 細い芯
  function vline(x1, y1, x2, y2, col, w, a) {
    var k = a === undefined ? 1 : a;
    var lw = w || 3;
    game.draw.line(x1, y1, x2, y2, rgba(col, 0.16 * k), lw * 4);
    game.draw.line(x1, y1, x2, y2, rgba(col, 0.42 * k), lw * 2);
    game.draw.line(x1, y1, x2, y2, rgba(col, k), lw);
  }
  function vpoly(pts, col, w, a) {
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length];
      vline(p[0], p[1], q[0], q[1], col, w, a);
    }
  }
  function vcircle(x, y, r, col, w, a) {
    var pts = [];
    for (var i = 0; i < 10; i++) pts.push([x + Math.cos(i / 10 * Math.PI * 2) * r, y + Math.sin(i / 10 * Math.PI * 2) * r]);
    vpoly(pts, col, w, a);
  }
  function segHitsRect(ax, ay, bx, by, cx, cy, hw, hh) {
    // 線分と矩形(中心cx,cy 半幅hw 半高hh)の交差。サンプリングで判定
    for (var i = 0; i <= 8; i++) {
      var t = i / 8, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      if (Math.abs(x - cx) <= hw && Math.abs(y - cy) <= hh) return true;
    }
    return false;
  }

  function buildDeck() {
    var rest = ['H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'L', 'L', 'L', 'L'];
    for (var i = rest.length - 1; i > 0; i--) {
      var j = Math.floor(game.random(0, i + 0.999));
      var t = rest[i]; rest[i] = rest[j]; rest[j] = t;
    }
    return ['H', 'L', 'H'].concat(rest);
  }

  function initGame(demoList) {
    g = {
      deck: demoList ? null : buildDeck(), demoList: demoList || null, deckI: 0, spawnT: 0.3, t: 0,
      boxes: [], fruits: [], papers: [], sparks: [], stroke: null, trails: [],
      opened: 0, perfects: 0, wrong: 0, lost: 0, misses: 0, combo: 0, score: 0,
      timeLeft: TIME_LIMIT, ready: 0.8, hitStop: 0, hitBox: null, gateWarn: false, warnT: 0,
      finished: false, ok: false, endWait: 0, bestAtStart: game.best || 0,
      mood: 0, moodT: 0, push: 0, half: false, fast: false
    };
  }

  function vx() { return 255 + 7 * g.t; }
  function treadAt(x) {
    for (var i = 0; i < TREADS.length; i++) if (x >= TREADS[i].xl && x < TREADS[i].xr) return TREADS[i];
    return TREADS[TREADS.length - 1];
  }

  function spawnBox(kind) {
    var big = game.random(0, 1) < 0.5;
    var w = big ? 150 : 116, h = big ? 112 : 88;
    g.boxes.push({ x: 1030, y: TREADS[0].y, vy: 0, w: w, h: h, heavy: kind === 'H', drops: 0, landT: 0,
      squash: 0, amp: 0, wob: 0, warned: false });
    g.push = 0.35;
  }

  // ── 共通ロジック(本番の指とATTRACTのゴーストが同じ関数を通る) ───────
  function beginStroke(x, y) {
    g.stroke = { pts: [{ x: x, y: y, t: game.time.elapsed }], cut: 0 };
  }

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
    if (spd < MIN_SPEED) return 0;
    var n = 0;
    for (var k = g.boxes.length - 1; k >= 0; k--) {
      var b = g.boxes[k];
      if (segHitsRect(a.x, a.y, x, y, b.x, b.y - b.h / 2, b.w / 2 + 8, b.h / 2 + 8)) {
        g.boxes.splice(k, 1);
        s.cut++;
        n++;
        openBox(b);
        if (g.hitStop > 0) break;
      }
    }
    return n;
  }

  function openBox(b) {
    var cx = b.x, cy = b.y - b.h / 2;
    game.audio.tone(1400, 0.04, { wave: 'square', volume: 0.06, slide: -900 });
    if (b.heavy) {
      var perfect = b.drops === 1 && b.landT > 0;
      g.opened++;
      g.combo++;
      if (perfect) g.perfects++;
      g.score += (perfect ? 160 : 100) + (g.combo - 1) * 20;
      for (var i = 0; i < 3; i++) {
        g.fruits.push({ x0: cx + (i - 1) * 30, y0: cy, slot: g.opened - 1, i: i, t: -i * 0.06 });
      }
      g.mood = 1; g.moodT = 0.5;
      game.feedback.good(cx, cy - 90, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? AMBER : GREEN, count: perfect ? 18 : 10 });
      if (g.combo >= 3) game.fx.popup('x' + g.combo, cx + 130, cy - 170, { color: AMBER, size: 54 });
      if (!g.half && g.opened === NEEDED / 2) {
        g.half = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(g.opened + ' / ' + NEEDED, W / 2, SHOP_Y - 140, { color: AMBER, size: 76 });
      }
      if (g.opened >= NEEDED) finish(true);
    } else {
      for (var p = 0; p < 4; p++) g.papers.push({ x: cx, y: cy, vx: game.random(-160, 160), vy: game.random(-420, -200), t: 1.0 });
      g.wrong++;
      miss(b, 'empty');
    }
  }

  function miss(b, kind) {
    if (g.hitStop > 0 || g.finished) return;
    g.misses++;
    g.combo = 0;
    g.hitStop = 0.45;
    g.hitBox = { x: b.x, y: b.y, w: b.w, h: b.h, kind: kind };
    g.mood = 2; g.moodT = 0.9;
    g.stroke = null;
    game.feedback.bad(b.x, b.y - b.h / 2, { text: 'MISS', shake: 9 });
  }

  function finish(win) {
    if (g.finished) return;
    g.finished = true; g.ok = win; g.stroke = null;
    if (win) g.score += Math.round(g.timeLeft * 50);
    if (state !== S.PLAYING) return;
    g.endWait = 2.6;
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      game.fx.burst(W * 0.6, SHOP_Y, { color: AMBER, count: 40, speed: 560 });
      game.fx.burst(W * 0.6, SHOP_Y, { color: GREEN, count: 30, speed: 420 });
      game.fx.flash(GREEN, 0.2);
    } else {
      game.audio.play('se_failure', 0.6);
    }
  }

  function land(b, v) {
    b.drops++;
    b.landT = 0.6;
    if (b.heavy) {
      b.squash = 0.14;
      game.audio.tone(80, 0.12, { wave: 'square', volume: 0.12 });
      game.fx.shake(3, 0.08);
      for (var i = 0; i < 6; i++) g.sparks.push({ x: b.x + (i - 2.5) * b.w / 5, y: b.y, vx: (i - 2.5) * 60, vy: -game.random(60, 160), t: 0.35 });
    } else {
      b.amp = 0.28; b.wob = 0;
      game.audio.tone(520 + Math.min(v, 800) * 0.4, 0.08, { wave: 'sine', volume: 0.09, slide: 260 });
    }
  }

  function moveBoxes(dt) {
    var v = vx();
    for (var i = g.boxes.length - 1; i >= 0; i--) {
      var b = g.boxes[i];
      var spec = b.heavy ? HEAVY : LIGHT;
      b.x -= v * dt;
      if (b.landT > 0) b.landT -= dt;
      if (b.squash > 0) b.squash -= dt;
      if (b.amp > 0.002) { b.wob += dt * 14; b.amp *= Math.pow(0.08, dt); } else b.amp = 0;
      var gy = treadAt(b.x).y;
      if (b.y < gy || b.vy < 0) {
        b.vy += spec.g * dt;
        b.y += b.vy * dt;
        if (b.y >= gy && b.vy > 0) {
          var hitV = b.vy;
          b.y = gy;
          if (b.vy > 360) land(b, hitV);
          b.vy = b.vy > 140 ? -b.vy * spec.rest : 0;
          if (Math.abs(b.vy) < 140) b.vy = 0;
        }
      }
      // 返品口(左のトゲ線)を越えた
      if (b.x < EXIT_X) {
        g.boxes.splice(i, 1);
        if (b.heavy) { g.lost++; miss(b, 'lost'); return; }
        game.audio.tone(300, 0.05, { wave: 'triangle', volume: 0.05 });
      }
    }
  }

  function animate(dt) {
    for (var i = g.fruits.length - 1; i >= 0; i--) {
      g.fruits[i].t += dt / 0.6;
      if (g.fruits[i].t >= 1) {
        if (g.fruits[i].i === 0) game.audio.play('se_coin', 0.18);
        g.fruits[i].done = true;
      }
    }
    for (var p = g.papers.length - 1; p >= 0; p--) {
      var pp = g.papers[p];
      pp.t -= dt; pp.x += pp.vx * dt; pp.y += pp.vy * dt; pp.vy += 500 * dt; pp.vx *= Math.pow(0.4, dt);
      if (pp.t <= 0) g.papers.splice(p, 1);
    }
    for (var s = g.sparks.length - 1; s >= 0; s--) {
      var sp = g.sparks[s];
      sp.t -= dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 600 * dt;
      if (sp.t <= 0) g.sparks.splice(s, 1);
    }
    for (var t = g.trails.length - 1; t >= 0; t--) { g.trails[t].t -= dt; if (g.trails[t].t <= 0) g.trails.splice(t, 1); }
    if (g.moodT > 0) { g.moodT -= dt; if (g.moodT <= 0) g.mood = 0; }
    if (g.push > 0) g.push -= dt;
  }

  function step(dt, live) {
    animate(dt);
    if (g.finished) return;
    if (g.hitStop > 0) {
      g.hitStop -= dt;
      if (g.hitStop <= 0) { g.hitStop = 0; g.hitBox = null; if (g.misses >= MAX_MISS) finish(false); }
      return;
    }
    if (g.ready > 0) {
      g.ready -= dt;
      if (g.ready <= 0) game.audio.play('se_jump', 0.3);
      return;
    }
    g.t += dt;
    if (g.demoList) {
      for (var d = 0; d < g.demoList.length; d++) {
        if (!g.demoList[d].done && g.t >= g.demoList[d].at) { g.demoList[d].done = true; spawnBox(g.demoList[d].kind); }
      }
    } else {
      g.spawnT -= dt;
      if (g.spawnT <= 0 && g.deckI < g.deck.length) {
        spawnBox(g.deck[g.deckI++]);
        g.spawnT = Math.max(0.8, 1.05 - g.t * 0.02);
      }
    }
    moveBoxes(dt);
    if (g.hitStop > 0) return;
    // 返品口の予告: どれかの箱が0.7秒以内に届くならトゲ線が点滅+警告音(重さは明かさない)
    var v = vx();
    g.gateWarn = false;
    for (var i = 0; i < g.boxes.length; i++) if ((g.boxes[i].x - EXIT_X) / v < WARN_T) g.gateWarn = true;
    if (g.gateWarn) {
      g.warnT -= dt;
      if (g.warnT <= 0) { g.warnT = 0.18; game.audio.tone(170, 0.06, { wave: 'square', volume: 0.06 }); }
    }
    if (!live) return;
    g.timeLeft -= dt;
    if (!g.fast && g.timeLeft < 4) { g.fast = true; startMusic(168); }
    if (g.timeLeft <= 0) {
      g.timeLeft = 0;
      game.feedback.bad(W / 2, 200, { text: 'TIME UP', shake: 8 });
      finish(false);
    }
  }

  // ── 描画 ───────────────────────────────────────────────
  function drawBg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, STYLE.bg[1]], [0.5, STYLE.bg[0]], [1, '#00040a']]);
    // 夜明けの地平線と市場の屋根の骨組み
    vline(0, 250, W, 250, AMBER, 2, 0.35);
    for (var r = 0; r < 6; r++) vline(r * 216, 250, r * 216 + 108, 300, DEEP, 2, 0.8);
    // 吊りランプ(ゆれる)
    var lx = W * 0.42 + Math.sin(t * 1.3) * 30;
    vline(W * 0.42, 240, lx, 330, DEEP, 2);
    vcircle(lx, 350, 22, AMBER, 2, 0.6 + 0.3 * Math.sin(t * 7));
    // 荷台(トラックの後ろ)
    var bedY = TREADS[0].y;
    vpoly([[860, bedY], [W - 10, bedY], [W - 10, bedY + 70], [860, bedY + 70]], DEEP, 3);
    vcircle(930, bedY + 100, 34, DEEP, 3);
    // 荷台の上の箱の山
    for (var p = 0; p < 3; p++) vpoly([[930 + p * 40, bedY - 120 - p * 10], [1040, bedY - 120 - p * 10], [1040, bedY - 40], [930 + p * 40, bedY - 40]], DEEP, 2);
    // 段々の荷置き台
    for (var i = 1; i < TREADS.length; i++) {
      var tr = TREADS[i];
      var xl = Math.max(0, tr.xl);
      vline(xl, tr.y, tr.xr, tr.y, GREEN, 3);
      vline(tr.xr, tr.y, tr.xr, TREADS[i - 1].y, GREEN, 3, 0.6);
      for (var s = xl + 30; s < tr.xr; s += 60) vline(s, tr.y + 6, s - 20, tr.y + 40, DEEP, 2);
    }
    // 店先の台(親指ゾーン)
    vline(260, SHOP_Y + 60, W - 30, SHOP_Y + 60, GREEN, 3);
    vline(280, SHOP_Y + 60, 280, SHOP_Y + 170, GREEN, 2, 0.6);
    vline(W - 50, SHOP_Y + 60, W - 50, SHOP_Y + 170, GREEN, 2, 0.6);
    for (var c = 0; c < NEEDED; c++) {
      var cx = 340 + c * 115;
      vpoly([[cx - 46, SHOP_Y - 10], [cx + 46, SHOP_Y - 10], [cx + 40, SHOP_Y + 56], [cx - 40, SHOP_Y + 56]], c < g.opened ? GREEN : DEEP, 2, c < g.opened ? 1 : 0.7);
    }
  }

  function drawGate() {
    var t = game.time.elapsed;
    var on = g.gateWarn && Math.floor(t * 12) % 2 === 0;
    var y0 = TREADS[4].y - 170, y1 = TREADS[4].y;
    var col = on ? WHITE : RED;
    vline(EXIT_X, y0, EXIT_X, y1, col, 3);
    for (var y = y0 + 10; y < y1; y += 34) vline(EXIT_X, y, EXIT_X + 26, y + 14, col, 3);
    vline(0, y1, EXIT_X, y1, RED, 3, 0.5);
    vline(0, y1 + 50, EXIT_X + 20, y1 + 50, RED, 2, 0.4);
  }

  function boxCorners(b, scale) {
    var sc = scale || 1;
    var sy = b.squash > 0 ? 1 - 0.22 * (b.squash / 0.14) : 1;
    var sx = b.squash > 0 ? 1 + 0.12 * (b.squash / 0.14) : 1;
    var hw = b.w / 2 * sx * sc, hh = b.h / 2 * sy * sc;
    var cx = b.x, cy = b.y - hh;
    var a = b.amp > 0 ? Math.sin(b.wob) * b.amp : 0;
    var ca = Math.cos(a), sa = Math.sin(a);
    var pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    var out = [];
    for (var i = 0; i < 4; i++) out.push([cx + pts[i][0] * ca - pts[i][1] * sa, cy + pts[i][0] * sa + pts[i][1] * ca]);
    return { pts: out, cx: cx, cy: cy, a: a, hw: hw, hh: hh };
  }

  function drawBox(b, col, scale, alpha) {
    var bc = boxCorners(b, scale);
    vpoly(bc.pts, col, 3, alpha);
    // ふたの合わせ目とテープ
    var p = bc.pts;
    var mx0 = (p[0][0] + p[1][0]) / 2, my0 = (p[0][1] + p[1][1]) / 2;
    var mx1 = (p[3][0] + p[2][0]) / 2, my1 = (p[3][1] + p[2][1]) / 2;
    vline(mx0, my0, mx0 + (mx1 - mx0) * 0.35, my0 + (my1 - my0) * 0.35, col, 2, alpha);
    var lx0 = p[0][0] + (p[3][0] - p[0][0]) * 0.3, ly0 = p[0][1] + (p[3][1] - p[0][1]) * 0.3;
    var lx1 = p[1][0] + (p[2][0] - p[1][0]) * 0.3, ly1 = p[1][1] + (p[2][1] - p[1][1]) * 0.3;
    vline(lx0, ly0, lx1, ly1, col, 1.5, (alpha || 1) * 0.6);
  }

  function drawBoxes() {
    for (var i = 0; i < g.boxes.length; i++) drawBox(g.boxes[i], WHITE);
    if (g.hitBox && g.hitStop > 0) {
      var hb = g.hitBox, k = 1 + (0.45 - g.hitStop) * 0.9;
      var fake = { x: hb.x, y: hb.y, w: hb.w, h: hb.h, squash: 0, amp: 0 };
      drawBox(fake, WHITE, k * 1.08, 1);
      drawBox(fake, RED, k, 1);
      if (hb.kind === 'empty') {
        for (var z = 0; z < 3; z++) vline(hb.x - 40 + z * 30, hb.y - hb.h * 0.5 - 10, hb.x - 25 + z * 30, hb.y - hb.h * 0.5 + 20, WHITE, 2);
      }
    }
    for (var s = 0; s < g.sparks.length; s++) {
      var sp = g.sparks[s];
      vline(sp.x, sp.y, sp.x - sp.vx * 0.05, sp.y - sp.vy * 0.05, GREEN, 2, sp.t / 0.35);
    }
    for (var p = 0; p < g.papers.length; p++) {
      var pp = g.papers[p];
      vpoly([[pp.x - 18, pp.y - 8], [pp.x + 6, pp.y - 14], [pp.x + 18, pp.y + 6], [pp.x - 8, pp.y + 12]], WHITE, 2, pp.t);
    }
  }

  function slotPos(slot, i) {
    return { x: 340 + slot * 115 + (i - 1) * 26, y: SHOP_Y + 22 - (i === 1 ? 22 : 0) };
  }

  function drawFruits() {
    // 並んだ果物(開けた箱の数だけ)
    for (var s = 0; s < g.opened; s++) {
      for (var i = 0; i < 3; i++) {
        var flying = false;
        for (var f = 0; f < g.fruits.length; f++) if (g.fruits[f].slot === s && g.fruits[f].i === i && !g.fruits[f].done) flying = true;
        if (flying) continue;
        var p = slotPos(s, i);
        vcircle(p.x, p.y, 18, AMBER, 2);
        vline(p.x, p.y - 18, p.x + 8, p.y - 30, GREEN, 2);
      }
    }
    for (var k = 0; k < g.fruits.length; k++) {
      var fr = g.fruits[k];
      if (fr.done || fr.t < 0) continue;
      var q = slotPos(fr.slot, fr.i);
      var e = fr.t;
      var x = fr.x0 + (q.x - fr.x0) * e, y = fr.y0 + (q.y - fr.y0) * e - Math.sin(e * Math.PI) * 260;
      vcircle(x, y, 22, AMBER, 3);
    }
  }

  function drawCharacters() {
    var t = game.time.elapsed;
    var f;
    if (g.finished && state !== S.ATTRACT) f = g.ok ? 2 : 3;
    else if (g.mood === 2) f = 3;
    else if (g.mood === 1) f = 2;
    else f = Math.floor(t * 2) % 2;
    var jump = g.finished && g.ok ? Math.abs(Math.sin(t * 8)) * 30 : 0;
    game.draw.sprite(CLERK[f], { X: GREEN }, W * 0.12, H * 0.86 - jump + Math.sin(t * 2.4) * 4, 13, { anchor: 'center' });
    game.draw.sprite(LOADER[g.push > 0 ? 1 : 0], { X: AMBER }, W * 0.93, TREADS[0].y - 180 + Math.sin(t * 2) * 3, 10, { anchor: 'center' });
  }

  function drawStroke() {
    for (var i = 0; i < g.trails.length; i++) {
      var tr = g.trails[i], a = tr.t / 0.3;
      for (var p = 1; p < tr.pts.length; p++) vline(tr.pts[p - 1].x, tr.pts[p - 1].y, tr.pts[p].x, tr.pts[p].y, tr.ok ? AMBER : WHITE, 2, a);
    }
    var s = g.stroke;
    if (!s) return;
    for (var q = 1; q < s.pts.length; q++) vline(s.pts[q - 1].x, s.pts[q - 1].y, s.pts[q].x, s.pts[q].y, WHITE, 3);
    // 指先のカッター(作業用の刃)
    var e = s.pts[s.pts.length - 1];
    vpoly([[e.x + 10, e.y + 10], [e.x + 70, e.y + 70], [e.x + 56, e.y + 84], [e.x - 4, e.y + 24]], AMBER, 2);
    vline(e.x, e.y, e.x + 10, e.y + 10, WHITE, 3);
  }

  function drawHud() {
    txt(g.opened + ' / ' + NEEDED, 50, 80, 64, GREEN, 'left');
    txt('SCORE ' + g.score, W * 0.56, 80, 40, GREEN);
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 80 - m * 70, used = m < g.misses;
      vpoly([[mx - 24, 58], [mx + 24, 58], [mx + 24, 100], [mx - 24, 100]], used ? RED : DEEP, 2);
      if (used) { vline(mx - 24, 58, mx + 24, 100, RED, 3); vline(mx + 24, 58, mx - 24, 100, RED, 3); }
    }
    var low = g.timeLeft < 4 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    vline(50, 180, W - 50, 180, DEEP, 2);
    vline(50, 180, 50 + (W - 100) * Math.max(0, g.timeLeft / TIME_LIMIT), 180, low ? RED : GREEN, 5);
  }

  function drawPanel() {
    var t = game.time.elapsed;
    var py = H * 0.25;
    game.draw.rect(80, py, W - 160, 620, '#000000', 0.88);
    vpoly([[80, py], [W - 80, py], [W - 80, py + 620], [80, py + 620]], g.ok ? GREEN : RED, 3);
    if (g.ok) txt('CLEAR', W / 2, py + 100 + Math.sin(t * 6) * 6, 128, GREEN);
    else txt('GAME OVER', W / 2, py + 100, 104, RED);
    txt('SCORE ' + g.score, W / 2, py + 230, 64, WHITE);
    txt(g.opened + ' / ' + NEEDED + '   PERFECT ' + g.perfects, W / 2, py + 320, 44, AMBER);
    txt('MISS ' + g.wrong + ' + ' + g.lost, W / 2, py + 390, 40, RED);
    if (!g.ok) txt('あと' + Math.max(1, NEEDED - g.opened) + '箱!', W / 2, py + 480, 60, AMBER);
    if (g.ok && g.score > g.bestAtStart) {
      if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, py + 560, 58, AMBER);
    } else {
      txt('BEST ' + Math.max(g.bestAtStart, g.ok ? g.score : 0), W / 2, py + 560, 44, WHITE);
    }
  }

  function drawScanlines() {
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.22);
  }

  function drawScene() {
    drawBg();
    drawGate();
    drawBoxes();
    drawFruits();
    drawCharacters();
    drawStroke();
  }

  // ── ATTRACTデモ(空箱は高く弾むので見送り → 重い箱がドスンと落ちたら開ける → 最後は空箱を開けてしまう失敗例) ──
  var DEMO_CYC = 4.7;
  var demo = { t: 0, gx: W * 0.7, gy: H * 0.4, press: false, plan: -1 };
  var DEMO_CUTS = [{ at: 2.2, heavy: true }, { at: 3.0, heavy: false }];
  function findBox(heavy) {
    for (var i = 0; i < g.boxes.length; i++) if (g.boxes[i].heavy === heavy) return g.boxes[i];
    return null;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) {
      initGame([{ at: 0.0, kind: 'L', done: false }, { at: 0.95, kind: 'H', done: false }]);
      g.ready = 0;
      demo.plan = -1;
    }
    step(dt, false);
    demo.press = false;
    var acted = false;
    for (var i = 0; i < DEMO_CUTS.length; i++) {
      var c = DEMO_CUTS[i];
      var b = findBox(c.heavy);
      if (cyc >= c.at - 0.45 && cyc < c.at && b) {
        demo.gx += (b.x - 170 - demo.gx) * Math.min(1, dt * 9);
        demo.gy += (b.y - b.h / 2 - 150 - demo.gy) * Math.min(1, dt * 9);
        acted = true;
      } else if (cyc >= c.at && cyc < c.at + 0.16) {
        var k = (cyc - c.at) / 0.16;
        if (demo.plan !== i && b) { demo.plan = i; demo.sx = b.x - 170; demo.sy = b.y - b.h / 2 - 150; beginStroke(demo.sx, demo.sy); }
        demo.gx = demo.sx + 340 * k;
        demo.gy = demo.sy + 300 * k;
        demo.press = true;
        strokeTo(demo.gx, demo.gy);
        acted = true;
      } else if (demo.plan === i && g.stroke && cyc >= c.at + 0.16) {
        g.trails.push({ pts: g.stroke.pts, t: 0.3, ok: g.stroke.cut > 0 });
        g.stroke = null;
      }
    }
    if (!acted) {
      // 見ているだけの間は、手が弾む箱の上をなぞるように追う
      var watch = g.boxes.length ? g.boxes[0] : null;
      var tx = watch ? watch.x : W * 0.6, ty = watch ? watch.y - 220 : H * 0.35;
      demo.gx += (tx - demo.gx) * Math.min(1, dt * 4);
      demo.gy += (ty - demo.gy) * Math.min(1, dt * 4);
    }
  }

  function startMusic(tempo) {
    game.audio.melody([
      ['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['C5', 1],
      ['D5', 0.5], ['F5', 0.5], ['A5', 0.5], ['F5', 0.5], ['E5', 1], ['R', 1],
      ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['B5', 0.5], ['A5', 1.5], ['R', 0.5]
    ], {
      tempo: tempo || 126, wave: 'square', volume: 0.04, loop: true,
      bass: [['A2', 2], ['A2', 2], ['D3', 2], ['E3', 2], ['C3', 2], ['E3', 2]]
    });
  }

  // ── 入力 ───────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame(null);
      startMusic(126);
      return;
    }
    if (state === S.RESULT) {
      game.audio.play('se_tap', 0.3);
      state = S.ATTRACT;
      initGame([]);
      demo.t = 0;
      return;
    }
  });

  game.onPress(function(x, y) {
    if (state !== S.PLAYING) return;
    if (g.finished || g.ready > 0 || g.hitStop > 0) { game.audio.play('se_tap', 0.06); return; }
    beginStroke(x, y);
    game.audio.play('se_tap', 0.1);
    game.fx.burst(x, y, { color: GREEN, count: 4, speed: 120 });
  });

  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !g.stroke) return;
    if (g.finished || g.hitStop > 0) { g.stroke = null; return; }
    var n = strokeTo(x, y);
    if (n > 0) game.fx.burst(x, y, { color: WHITE, count: 4 + n * 2, speed: 220 });
  });

  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !g.stroke) return;
    if (!g.finished && g.hitStop <= 0) strokeTo(x, y);
    var s = g.stroke;
    if (s) {
      g.trails.push({ pts: s.pts, t: 0.3, ok: s.cut > 0 });
      if (s.cut === 0) game.audio.tone(900, 0.03, { wave: 'square', volume: 0.04, slide: -400 });
    }
    g.stroke = null;
  });

  // ── メインループ(1本だけ) ───────────────────────────────
  game.onUpdate(function(dt) {
    if (!g) initGame([]);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      var bob = Math.sin(game.time.elapsed * 2) * 8;
      txt(GAME_TITLE, W / 2, 90 + bob, 104, GREEN);
      txt('HI-SCORE ' + (game.best || 0), W / 2, 190, 38, AMBER);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.955, 50, AMBER);
      else txt('TAP TO START', W / 2, H * 0.955, 46, GREEN);
      drawScanlines();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawPanel();
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.955, 44, GREEN);
      drawScanlines();
      return;
    }

    // PLAYING
    if (g.finished) {
      animate(dt);
      g.endWait -= dt;
      if (g.endWait <= 0) {
        state = S.RESULT;
        var stats = { opened: g.opened, perfect: g.perfects, wrongCuts: g.wrong, lost: g.lost };
        if (g.ok) game.end.success(g.score, stats);
        else game.end.failure(stats);
      }
    } else {
      step(dt, true);
    }

    drawScene();
    drawHud();
    // 開始時のお手本: 最初の重い箱がドスンと落ちたら、その上に手を一度だけ出す
    if (!g.finished && g.opened === 0 && g.t < 2.2) {
      var hb = findBox(true);
      if (hb && hb.drops >= 1) game.draw.hand(hb.x, hb.y - hb.h / 2, { press: true, scale: 13, alpha: 0.6 });
    }
    if (g.ready > 0) txt(g.ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.45, 130, GREEN);
    if (g.finished && g.endWait > 2.0) txt(g.ok ? 'FINISH' : (g.timeLeft <= 0 ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.45, 110, g.ok ? GREEN : RED);
    if (g.finished && g.endWait <= 2.0) drawPanel();
    drawScanlines();
  });

  game.onStart(function() {
    startMusic(126);
    state = S.ATTRACT;
    initGame([]);
    demo.t = 0;
  });
})(game);
