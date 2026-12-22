// K-X-0020-conduit-line-trace.js
// コンジットライントレース — 浮かび上がる導線を、火花をそのままなぞって指でスライドさせる
// 操作: パネルに浮かぶ一本の導線を、始点から終点まで指でなぞって電流を通す
// 終わり: 終点まで通電すれば成功。導線から外れれば失敗。時間切れも失敗
// @mechanic: trace
// @theme: circuit_conduit_trace
// 世界観: 制御パネルの保守技師。浮かび上がった一本の導線を指でなぞり、火花を終点まで導いて回路を復旧させる
// 残るもの: 正誤(CLEAR/GAME OVER) + 到達した進行度%
// スタイル: 2010s FLAT MOBILE
// @art-direction: foliage

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2010s FLAT MOBILE: 明るいフラットカラー、太いベタ塗り、影は最小限
  var C = {
    bg: '#eef3f9', bg2: '#dbe6f4', path: '#c3d5ec', pathEdge: '#9fb7d9',
    accent: '#ff7a45', good: '#2ecc71', bad: '#ff4d4f', gold: '#ffb020',
    white: '#ffffff', ink: '#1c2b3a',
  };

  var GAME_TITLE = 'WIRE TRACE';
  var MAX_TIME = 11;
  var HALF_WIDE = 72, HALF_TIGHT = 44;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var PTS = [
    { x: W * 0.22, y: H * 0.82 },
    { x: W * 0.22, y: H * 0.66 },
    { x: W * 0.78, y: H * 0.60 },
    { x: W * 0.78, y: H * 0.44 },
    { x: W * 0.30, y: H * 0.38 },
    { x: W * 0.30, y: H * 0.22 },
    { x: W * 0.70, y: H * 0.16 },
  ];
  var SEG_LEN = [], TOTAL_LEN = 0;
  for (var i = 1; i < PTS.length; i++) {
    var d = Math.hypot(PTS[i].x - PTS[i - 1].x, PTS[i].y - PTS[i - 1].y);
    SEG_LEN.push(d); TOTAL_LEN += d;
  }

  var progress, cursorX, cursorY, done, endWait, finished, playT, halfPopped;
  var ready, fingerId;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var SPARK = ['.#.', '###', '.#.'];

  function panelBg() {
    game.draw.gradient(0, H, [[0, C.bg2], [1, C.bg]]);
    game.draw.rect(95, H * 0.13, W - 190, H * 0.74, '#1c3a3a');
    game.draw.rect(109, H * 0.135, W - 218, H * 0.725, '#356458');
    for (var r = 0; r < 12; r++) {
      var y = H * 0.16 + r * 117, x = r % 2 ? 147 : W - 147;
      game.draw.line(x, y, x, y + 62, '#74917b', 5);
      game.draw.circle(x, y, 9, '#9bac87');
    }
    var active = progress >= TOTAL_LEN - 16;
    game.draw.rect(W * 0.42, H * 0.855, 240, 130, '#282d44');
    game.draw.rect(W * 0.42 + 25, H * 0.855 + 28, 190, 62, active ? '#7ee2a0' : '#537268');
    for (var led = 0; led < 4; led++) {
      game.draw.circle(W * 0.42 + 46 + led * 44, H * 0.855 + 58, 9, progress / TOTAL_LEN > led / 4 ? C.gold : '#24493c');
    }
  }

  function drawPath() {
    var distance = 0;
    for (var j = 1; j < PTS.length; j++) {
      var a = PTS[j - 1], b = PTS[j];
      var width = j > 3 ? HALF_TIGHT : HALF_WIDE;
      game.draw.line(a.x, a.y, b.x, b.y, '#173430', width * 2 + 10);
      game.draw.line(a.x, a.y, b.x, b.y, '#78a28c', width * 2);
      game.draw.line(a.x, a.y, b.x, b.y, '#c2b389', 13);
      var fill = Math.max(0, Math.min(1, (progress - distance) / SEG_LEN[j - 1]));
      if (fill > 0) game.draw.line(a.x, a.y, a.x + (b.x - a.x) * fill, a.y + (b.y - a.y) * fill, '#f4ed9a', 18);
      distance += SEG_LEN[j - 1];
    }
    var end = PTS[PTS.length - 1];
    game.draw.circle(PTS[0].x, PTS[0].y, 40, C.accent);
    game.draw.circle(end.x, end.y, 45, '#213d37');
    game.draw.circle(end.x, end.y, 31, C.gold);
  }

  function distToSeg(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay;
    var wx = px - ax, wy = py - ay;
    var len2 = vx * vx + vy * vy;
    var t = len2 > 0 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
    var cx = ax + vx * t, cy = ay + vy * t;
    return { dist: Math.hypot(px - cx, py - cy), t: t };
  }

  function evalPoint(px, py) {
    var best = 1e9, bestLen = 0, acc = 0, tolerance = HALF_WIDE;
    for (var i = 1; i < PTS.length; i++) {
      var r = distToSeg(px, py, PTS[i - 1].x, PTS[i - 1].y, PTS[i].x, PTS[i].y);
      if (r.dist < best) { best = r.dist; bestLen = acc + r.t * SEG_LEN[i - 1]; tolerance = i > 3 ? HALF_TIGHT : HALF_WIDE; }
      acc += SEG_LEN[i - 1];
    }
    return { dist: best, len: bestLen, tolerance: tolerance };
  }

  function initGame() {
    progress = 0; cursorX = PTS[0].x; cursorY = PTS[0].y;
    done = false; endWait = 0; finished = false; playT = 0; halfPopped = false;
    ready = 0.8; fingerId = null;
  }

  function onDrag(x, y) {
    if (done || ready > 0 || finished) return;
    var dx = x - cursorX, dy = y - cursorY;
    var steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 15));
    for (var i = 1; i <= steps; i++) {
      var px = cursorX + dx * i / steps, py = cursorY + dy * i / steps;
      var r = evalPoint(px, py);
      if (r.dist > r.tolerance) {
        cursorX = px; cursorY = py;
        finished = true; ok = false;
        game.feedback.bad(px, py, { text: 'MISS' });
        finish();
        return;
      }
      progress = Math.max(progress, r.len);
    }
    if (!halfPopped && progress >= TOTAL_LEN / 2) {
      halfPopped = true;
      game.audio.tone(466, 0.16, { wave: 'triangle', volume: 0.20 });
    }
    cursorX = x; cursorY = y;
    if (progress >= TOTAL_LEN - 16) {
      finished = true; ok = true; progress = TOTAL_LEN;
      var fast = playT < 5.5;
      game.feedback.good(x, y, { text: fast ? 'PERFECT' : 'CLEAR', color: fast ? C.gold : C.good });
      game.fx.burst(x, y, { color: C.gold, count: 18, speed: 380 });
      finish();
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || done || ready > 0 || fingerId !== null) return;
    if (Math.hypot(x - cursorX, y - cursorY) > 46) return;
    fingerId = id;
    game.audio.tone(280, 0.09, { wave: 'triangle', volume: 0.14 });
    onDrag(x, y);
  });
  game.onMove(function(x, y, id) {
    if (state === S.PLAYING && id === fingerId) onDrag(x, y);
  });
  game.onRelease(function(x, y, id) {
    if (id === fingerId) fingerId = null;
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  var demo = { t: 0, gx: PTS[0].x, gy: PTS[0].y, press: true };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.6;
    if (cyc < dt || demo.t <= dt) { progress = 0; }
    var target = Math.min(TOTAL_LEN, (cyc / 2.3) * TOTAL_LEN);
    var acc = 0, px = PTS[0].x, py = PTS[0].y;
    for (var i = 1; i < PTS.length; i++) {
      if (target <= acc + SEG_LEN[i - 1]) {
        var t = SEG_LEN[i - 1] > 0 ? (target - acc) / SEG_LEN[i - 1] : 0;
        px = PTS[i - 1].x + (PTS[i].x - PTS[i - 1].x) * t;
        py = PTS[i - 1].y + (PTS[i].y - PTS[i - 1].y) * t;
        break;
      }
      acc += SEG_LEN[i - 1];
    }
    demo.gx = px + Math.sin(game.time.elapsed * 2.5) * 6;
    demo.gy = py + Math.cos(game.time.elapsed * 2.1) * 6;
    demo.press = cyc < 2.3;
    progress = Math.max(progress || 0, target);
    cursorX = px; cursorY = py;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (progress === undefined) initGame();
      panelBg();
      stepDemo(dt);
      drawPath();
      game.draw.sprite(SPARK, { '#': C.accent }, cursorX, cursorY, 8, { anchor: 'center' });
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt('火花を押さえて配線をなぞる', W / 2, H * 0.916, 38, C.ink);
      txt(GAME_TITLE, W / 2, H * 0.08, 46, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best + '%' : '-'), W / 2, H * 0.12, 24, C.accent);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.accent);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      panelBg();
      drawPath();
      game.draw.sprite(SPARK, { '#': ok ? C.good : C.bad }, cursorX, cursorY, 8, { anchor: 'center' });
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(Math.round((progress / TOTAL_LEN) * 100) + ' / 100', W / 2, H * 0.13, 30, C.accent);
      if (!ok) txt('あと' + (100 - Math.round((progress / TOTAL_LEN) * 100)) + '%!', W / 2, H * 0.18, 24, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var pct = Math.round((progress / TOTAL_LEN) * 100);
        if (ok) game.end.success(pct, { pct: pct }); else game.end.failure({ pct: pct });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      playT += dt;
      if (playT > MAX_TIME) {
        finished = true; ok = false;
        game.feedback.bad(cursorX, cursorY, { text: 'MISS' });
        finish();
      }
    }

    panelBg();
    drawPath();
    if (!finished) game.draw.sprite(SPARK, { '#': C.accent }, cursorX, cursorY, 9, { anchor: 'center' });

    txt(Math.round((progress / TOTAL_LEN) * 100) + ' / 100', W / 2, H * 0.06, 32, C.ink);
    game.draw.rect(60, 150, W - 120, 16, '#ffffffb0', 1);
    game.draw.rect(60, 150, (W - 120) * Math.max(0, (MAX_TIME - playT) / MAX_TIME), 16, C.accent);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.50, 58, C.accent);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
