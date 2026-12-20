// K-X-0031-comet-arc-trace.js
// コメットアークトレース — 円周に沿って伸びる彗星の光の尾を、指でなぞって追う
// 操作: 円周上を伸びていく光の帯からはみ出さないよう、指でなぞり続ける
// 終わり: 折り返す彗星を最後まで追えば成功。帯の外に指がはみ出せば失敗。開始から26秒で時間切れ
// @mechanic: trace
// @theme: comet_arc_tracer
// 世界観: 丸いドームの天井を見上げる観測者。彗星が弧を描いて空を横切り、その光跡を指でなぞって記録する
// 残るもの: 正誤(CLEAR/GAME OVER) + なぞり切った進行度%
// スタイル: 70s VECTOR
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s VECTOR: 黒背景に細い発光ラインのみ。塗りは使わずワイヤーフレーム的に
  var C = {
    bg: '#000000', bg2: '#050014', line: '#00ffcc', lineDim: '#0a4a44',
    band: '#00ffcc', bandEdge: '#00ffff', good: '#39ff6a', bad: '#ff4455',
    gold: '#ffe066', white: '#ffffff', ink: '#000000',
  };

  var GAME_TITLE = 'COMET ARC';
  var CX = W * 0.5, CY = H * 0.46;
  var RADIUS = 380;
  var HALF = 70;
  var START_ANGLE = -Math.PI / 2;
  var TOTAL_ARC = Math.PI * 2 - 0.001;
  var ARC_DUR = 8.5; // 総所要(秒)。方向反転で緩急をつける

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var progress, cursorAngle, done, endWait, finished;
  var ready, fingerId, fingerX, fingerY;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var COMET = ['..#..', '.###.', '#####', '.###.', '..#..'];

  function bg() {
    game.draw.gradient(0, H, [[0, C.bg2], [1, C.bg]]);
    for (var i = 0; i < 40; i++) {
      var sx = (i * 137) % W, sy = (i * 89) % H;
      game.draw.rect(sx, sy, 2, 2, '#ffffff22');
    }
    for (var i = 0; i < 32; i++) {
      var a = i * Math.PI / 16;
      var p = ptAt(a), q = ptAt(a + Math.PI / 16);
      game.draw.line(CX + (p.x - CX) * 1.18, CY + (p.y - CY) * 1.18,
        CX + (q.x - CX) * 1.18, CY + (q.y - CY) * 1.18, '#254b59', 5);
      if (i % 4 === 0) game.draw.line(p.x, p.y, CX + (p.x - CX) * 1.18, CY + (p.y - CY) * 1.18, '#486576', 5);
    }
    game.draw.line(CX - 252, H * 0.78, CX + 252, H * 0.78, '#51788e', 8);
    game.draw.line(CX - 103, H * 0.78, CX - 138, H * 0.90, '#51788e', 6);
    game.draw.line(CX + 103, H * 0.78, CX + 138, H * 0.90, '#51788e', 6);
    game.draw.rect(CX - 137, H * 0.815, 274, 36, '#15364a');
    game.draw.rect(CX - 130, H * 0.82, 260 * progress, 13, C.line);
    game.draw.line(CX - 58, H * 0.76, CX + 18, H * 0.70, '#ffd8a5', 15);
    game.draw.line(CX - 27, H * 0.76, CX + 5, H * 0.78, '#51788e', 10);
  }

  // 目標角度: 0-1で往復せず、方向転換を含む累積角配列で「フェイント」を作る
  var TURNS = [
    { end: 0.42, dir: 1 },
    { end: 0.58, dir: -1 },
    { end: 1.0, dir: 1 },
  ];

  function targetAngle(p) {
    var prevEnd = 0;
    var acc = 0;
    for (var i = 0; i < TURNS.length; i++) {
      var seg = TURNS[i];
      var segLen = seg.end - prevEnd;
      if (p <= seg.end || i === TURNS.length - 1) {
        var local = Math.max(0, Math.min(segLen, p - prevEnd));
        acc += local * seg.dir;
        break;
      } else {
        acc += segLen * seg.dir;
      }
      prevEnd = seg.end;
    }
    return START_ANGLE + acc * TOTAL_ARC;
  }

  function ptAt(angle) { return { x: CX + Math.cos(angle) * RADIUS, y: CY + Math.sin(angle) * RADIUS }; }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    progress = 0; cursorAngle = START_ANGLE; done = false; endWait = 0; finished = false;
    ready = 0.8; fingerId = null;
  }

  function onDrag(x, y) {
    if (done || ready > 0 || finished) return;
    var dx = x - fingerX, dy = y - fingerY;
    var steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 20));
    for (var i = 1; i <= steps; i++) {
      var px = fingerX + dx * i / steps, py = fingerY + dy * i / steps;
      if (Math.abs(Math.hypot(px - CX, py - CY) - RADIUS) > HALF) {
        finished = true; ok = false;
        game.feedback.bad(px, py, { text: 'MISS' });
        game.audio.play('se_failure', 0.4);
        finish();
        return;
      }
    }
    fingerX = x; fingerY = y;
    cursorAngle = Math.atan2(y - CY, x - CX);
  }

  function follow(dt) {
    if (fingerId === null) return;
    var head = targetAngle(progress);
    var diff = Math.atan2(Math.sin(cursorAngle - head), Math.cos(cursorAngle - head));
    if (Math.abs(diff) > 0.36) return;
    var before = progress;
    progress = Math.min(1, progress + dt / ARC_DUR);
    if (Math.floor(before * 4) < Math.floor(progress * 4)) {
      game.audio.tone(330 + 380 * progress, 0.18, { wave: 'sine', volume: 0.20 });
    }
    if (progress < 1) return;
    finished = true; ok = true;
    var end = ptAt(targetAngle(1));
    game.feedback.good(end.x, end.y, { text: 'CLEAR', color: C.good });
    game.fx.burst(end.x, end.y, { color: C.gold, count: 20, speed: 380 });
    game.audio.play('se_success', 0.5);
    finish();
  }

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || done || ready > 0 || fingerId !== null) return;
    var head = ptAt(targetAngle(progress));
    if (Math.hypot(x - head.x, y - head.y) > HALF) return;
    fingerId = id; fingerX = x; fingerY = y;
    cursorAngle = Math.atan2(y - CY, x - CX);
    game.audio.tone(380, 0.06, { wave: 'triangle', volume: 0.13 });
  });
  game.onMove(function(x, y, id) {
    if (state === S.PLAYING && fingerId === id) onDrag(x, y);
  });
  game.onRelease(function(x, y, id) {
    if (fingerId === id) fingerId = null;
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function drawArc(headP) {
    var steps = 60;
    var prevA = null;
    for (var i = 0; i <= steps; i++) {
      var p = (i / steps) * Math.min(1, headP);
      var a = targetAngle(p);
      if (prevA !== null) {
        var p1 = ptAt(prevA), p2 = ptAt(a);
        game.draw.line(p1.x, p1.y, p2.x, p2.y, C.lineDim, HALF * 2);
        game.draw.line(p1.x, p1.y, p2.x, p2.y, C.band, 6);
      }
      prevA = a;
    }
    var start = ptAt(START_ANGLE);
    game.draw.circle(start.x, start.y, 20, C.gold);
    if (headP < 1) {
      var head = ptAt(targetAngle(headP));
      var tail = ptAt(targetAngle(Math.max(0, headP - 0.028)));
      game.draw.line(head.x, head.y, tail.x, tail.y, C.line, 24);
      game.draw.circle(head.x, head.y, 48, C.line, 0.19);
      game.draw.sprite(COMET, { '#': C.white }, head.x, head.y, 8, { anchor: 'center' });
    }
  }

  var demo = { t: 0, gx: 0, gy: 0, press: true };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.2;
    if (cyc < dt || demo.t <= dt) { progress = 0; }
    var target = Math.min(1, (cyc / 3.8));
    progress = Math.max(progress || 0, target);
    var a = targetAngle(target);
    var p = ptAt(a);
    demo.gx = p.x; demo.gy = p.y; demo.press = cyc < 3.8;
    cursorAngle = a;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (progress === undefined) initGame();
      bg();
      stepDemo(dt);
      drawArc(progress);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt('彗星を押さえ、折り返しも追う', CX, H * 0.91, 38, C.white);
      txt(GAME_TITLE, W / 2, H * 0.08, 46, C.white);
      txt('BEST ' + (game.best > 0 ? 'CLEAR' : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawArc(progress);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(Math.round(progress * 100) + ' / 100', W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (100 - Math.round(progress * 100)) + '%!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (!done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; finished = true; game.audio.play('se_failure', 0.4); finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var pct = Math.round(progress * 100);
        if (ok) game.end.success(pct, { pct: pct }); else game.end.failure({ pct: pct });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else {
      follow(dt);
    }

    bg();
    drawArc(progress);
    if (!finished && fingerId !== null) {
      var c = ptAt(cursorAngle);
      game.draw.circle(c.x, c.y, 16, C.white);
    }

    txt(Math.round(progress * 100) + ' / 100', W / 2, H * 0.06, 32, C.white);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.85, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
