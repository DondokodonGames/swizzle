// D-20092012-0024-tidepool-bloom.js
// タイドプール・ブルーム — 潮だまりの微生物を指で誘導し、自分より小さな粒を飲み込んで育つ
// 操作: 指で押さえた位置に向かって微生物がゆっくり追従する。小さい粒に触れれば吸収、大きい粒に触れれば失敗
// 終わり: 規定数を吸収すれば成功。自分より大きな粒に触れれば失敗
// @mechanic: drag_follow
// @theme: tidepool_microbe
// 世界観: 満潮の岩だまりに浮かぶ小さな微生物が、漂う粒を飲み込みながら少しずつ大きく育っていく短い成長劇
// 残るもの: 正誤(CLEAR/GAME OVER) + 吸収した粒の数
// スタイル: TOON SHADE
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: 柔らかいグラデーションと太い輪郭線、丸みのある形
  var C = {
    water1: '#8fe3d8', water2: '#2a8f9e', ripple: '#c8fff2',
    self: '#ffe08a', selfEdge: '#e0a020', prey: '#a0f0c0', preyEdge: '#4fae7a',
    danger: '#ff7a8a', dangerEdge: '#c23a4e', gold: '#ffe066', good: '#4dff8a', bad: '#ff4d5e',
    white: '#f4fffb', ink: '#0c2a28',
  };

  var GAME_TITLE = 'TIDEPOOL BLOOM';
  var TOTAL = 6;
  var ROUND_TIME = 20;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var selfX, selfY, selfR, eaten, timeLeft, done, endWait, finished, ready, hitStop, shake, dots;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  function bg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, '#739caa'], [0.38, '#328d92'], [1, '#164759']]);
    for (var i = 0; i < 18; i++) {
      var side = i % 2;
      var x = side ? W - (12 + i * 11 % 74) : 12 + i * 21 % 81;
      var y = H * 0.16 + i * 86;
      game.draw.circle(x, y + 12, 48 + i % 4 * 11, '#365961');
      game.draw.circle(x - 7, y, 42 + i % 4 * 11, '#547979');
      game.draw.circle(x - 16, y - 18, 9, '#77958a');
    }
    for (var ray = 0; ray < 31; ray++) {
      var rx = (ray * 173 + t * 22) % (W + 90) - 45;
      var ry = H * 0.20 + ray * 121 % Math.round(H * 0.62);
      game.draw.line(rx, ry, rx + 56 + ray % 4 * 22, ry + Math.sin(t * 1.3 + ray) * 15, '#c0eee0', 4, 0.12);
    }
    for (var kelp = 0; kelp < 12; kelp++) {
      var kx = (kelp * 83) % W, ky = H * 0.91;
      game.draw.line(kx, ky, kx + Math.sin(t + kelp) * 26, ky - 54 - kelp % 3 * 25, '#307578', 7);
    }
  }

  function spawnDot(preyOnly, forceDanger) {
    var isPrey = !forceDanger && (preyOnly || Math.random() < 0.65);
    var r = isPrey ? game.random(18, selfR * 0.8) : selfR * game.random(1.18, 1.42);
    var angle = game.random(0, Math.PI * 2);
    var best = null, bestGap = -Infinity;
    for (var i = 0; i < 18; i++) {
      var a = angle + i * Math.PI / 9;
      var span = i % 2 ? 480 : 350;
      var x = Math.max(92, Math.min(W - 92, selfX + Math.cos(a) * span));
      var y = Math.max(H * 0.23, Math.min(H * 0.81, selfY + Math.sin(a) * span));
      var gap = Math.hypot(x - selfX, y - selfY) - selfR - r - 86;
      for (var j = 0; j < dots.length; j++) {
        if (!dots[j].alive) continue;
        gap = Math.min(gap, Math.hypot(x - dots[j].x, y - dots[j].y) - r - dots[j].r);
      }
      if (gap > bestGap) { bestGap = gap; best = { x: x, y: y }; }
    }
    return { x: best.x, y: best.y, r: r, vx: game.random(-20, 20), vy: game.random(-20, 20), alive: true };
  }

  function initGame() {
    selfX = W * 0.5; selfY = H * 0.55; selfR = 46;
    eaten = 0; ok = false; holdId = null; holdX = null; holdY = null; timeLeft = ROUND_TIME; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0;
    dots = [];
    for (var i = 0; i < 4; i++) dots.push(spawnDot(true));
    dots.push(spawnDot(false, true));
  }

  function hitTest(px, py) {
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      if (!d.alive) continue;
      if (game.hit.circle(px, py, selfR, d.x, d.y, d.r)) return d;
    }
    return null;
  }

  var holdX = null, holdY = null, holdId = null;

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || finished || holdId !== null) return;
    holdId = id;
    holdX = x; holdY = y;
    game.audio.play('se_tap', 0.06);
    game.fx.burst(x, y, { color: C.white, count: 4, speed: 120 });
  });
  game.onMove(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || finished || id !== holdId) return;
    holdX = x; holdY = y;
  });
  game.onRelease(function(x, y, id) {
    if (id !== holdId) return;
    holdId = null;
    holdX = null; holdY = null;
    if (state === S.PLAYING) game.audio.play('se_tap', 0.03);
  });

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function stepGame(dt, tx, ty) {
    if (tx !== null) {
      selfX += (tx - selfX) * Math.min(1, dt * 4);
      selfY += (ty - selfY) * Math.min(1, dt * 4);
    }
    selfX = Math.max(selfR, Math.min(W - selfR, selfX));
    selfY = Math.max(H * 0.18, Math.min(H * 0.86, selfY));

    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      if (!d.alive) continue;
      d.x += d.vx * dt; d.y += d.vy * dt;
      if ((d.x < 92 && d.vx < 0) || (d.x > W - 92 && d.vx > 0)) d.vx *= -1;
      if ((d.y < H * 0.23 && d.vy < 0) || (d.y > H * 0.81 && d.vy > 0)) d.vy *= -1;
    }

    var hit = hitTest(selfX, selfY);
    if (hit) {
      if (hit.r < selfR) {
        hit.alive = false;
        eaten++;
        selfR = Math.min(120, selfR + 6);
        game.feedback.good(hit.x, hit.y, { text: 'GOOD' });
        game.fx.burst(hit.x, hit.y, { color: C.gold, count: 10, speed: 250 });
        game.audio.tone(430 + eaten * 64, 0.14, { wave: 'sine', volume: 0.12, slide: 100 });
        if (eaten === Math.ceil(TOTAL / 2)) game.fx.popup('HALFWAY!', selfX, selfY - 140, { color: C.gold, size: 38 });
        if (state === S.PLAYING && eaten >= TOTAL) { ok = true; finished = true; hitStop = 0.1; finish(); }
        else {
          var hasFood = dots.some(function(dot) { return dot.alive && dot.r < selfR; });
          dots.push(spawnDot(state === S.ATTRACT || !hasFood || Math.random() < 0.7));
        }
      } else {
        hitStop = 0.35;
        game.feedback.bad(hit.x, hit.y, { text: 'HIT' });
        shake = 0.3;
        game.audio.play('se_bad', 0.4);
        ok = false; finished = true; finish();
      }
    }

    if (!finished) {
      if (state === S.ATTRACT) return;
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; ok = false; finished = true; finish(); }
    }
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.86, press: false };
  var demoState = null;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.2;
    if (cyc < dt || demo.t <= dt) {
      selfX = W * 0.5; selfY = H * 0.55; selfR = 46; eaten = 0;
      dots = [];
      dots.push(spawnDot(true));
      dots.push(spawnDot(true));
      demoState = { target: dots[0] };
    }
    demo.press = true;
    var tgt = demoState.target;
    if (!tgt || !tgt.alive) {
      var alive = null;
      for (var i = 0; i < dots.length; i++) if (dots[i].alive) { alive = dots[i]; break; }
      if (!alive) { dots.push(spawnDot(true)); alive = dots[dots.length - 1]; }
      demoState.target = alive;
      tgt = alive;
    }
    demo.gx = tgt.x; demo.gy = tgt.y;
    stepGame(dt, tgt.x, tgt.y);
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      if (!dots) initGame();
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(eaten + ' / ' + TOTAL, W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt('あと' + (TOTAL - eaten) + '個!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(eaten, { eaten: eaten, total: TOTAL });
        else game.end.failure({ eaten: eaten, total: TOTAL });
      }
      bg(); drawScene();
      txt(eaten + ' / ' + TOTAL, W / 2, H * 0.06, 30, C.white);
      return;
    }

    if (hitStop > 0) { hitStop -= dt; }
    else if (ready > 0) { ready -= dt; if (ready <= 0) game.audio.play('se_tap'); }
    else if (!finished) { stepGame(dt, holdX, holdY); }
    if (shake > 0) shake -= dt;

    bg();
    drawScene();

    txt(eaten + ' / ' + TOTAL, W / 2, H * 0.06, 30, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (Math.max(0, timeLeft) / ROUND_TIME), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  function drawScene() {
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      if (!d.alive) continue;
      var edible = d.r < selfR;
      var edge = edible ? '#285d64' : '#743e63';
      var fill = edible ? '#9bd9bf' : '#d98296';
      if (!edible) {
        for (var tooth = 0; tooth < 10; tooth++) {
          var a = tooth * Math.PI / 5;
          game.draw.line(d.x + Math.cos(a) * (d.r - 3), d.y + Math.sin(a) * (d.r - 3), d.x + Math.cos(a) * (d.r + 14), d.y + Math.sin(a) * (d.r + 14), edge, 7);
        }
      }
      game.draw.circle(d.x, d.y, d.r, edge);
      game.draw.circle(d.x, d.y, d.r - 5, fill);
      game.draw.circle(d.x - d.r * 0.22, d.y - d.r * 0.25, d.r * 0.24, '#f4edd5', 0.72);
      if (!edible) txt('!', d.x, d.y + 7, 42, C.white);
    }
    var tx = state === S.ATTRACT ? demo.gx : holdX;
    var ty = state === S.ATTRACT ? demo.gy : holdY;
    if (tx !== null && !done) {
      var dx = tx - selfX, dy = ty - selfY, len = Math.hypot(dx, dy);
      for (var i = selfR + 14; i < len - 24; i += 28) {
        game.draw.circle(selfX + dx * i / len, selfY + dy * i / len, 4, '#e5f8dc', 0.6);
      }
      game.draw.circle(tx, ty, 22, '#d5f0dd', 0.28);
    }
    game.draw.circle(selfX, selfY, selfR, '#805e55');
    game.draw.circle(selfX, selfY, selfR - 6, '#f0b978');
    game.draw.circle(selfX - selfR * 0.15, selfY - selfR * 0.12, selfR * 0.66, '#f6d398');
    game.draw.circle(selfX + selfR * 0.18, selfY + selfR * 0.16, selfR * 0.26, '#b47e70');
    game.draw.circle(selfX - selfR * 0.28, selfY - selfR * 0.31, selfR * 0.13, '#fff1ca');
    if (!done) {
      game.draw.rect(W * 0.1, H * 0.891, W * 0.8, 73, '#194b57');
      txt('ドラッグで小さい粒を吸収　大きい粒は避ける', W / 2, H * 0.907, 32, C.white);
    }
  }

  game.onStart(function() {
    game.audio.bgm('bgm_cute', 0.07);
    state = S.ATTRACT;
    initGame();
  });
})(game);
