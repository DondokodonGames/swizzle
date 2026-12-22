// J-N644-0019-tidepool-hook-cast.js
// タイドプールフックキャスト — 引いて放った釣り針で、波間を漂う光る貝殻だけを釣り上げる
// 操作: 手前の浮きを指で引いて離す(スリングショット)。狙いと強さは引いた分だけ。貝殻は左右に漂う
// 終わり: 持ち球(5投)以内に光る貝殻を全て釣り上げれば成功。投げ尽くせば失敗。開始から26秒で時間切れ
// @mechanic: slingshot
// @theme: tidepool_hook_cast
// 世界観: 岩場の潮だまりに座る見習い釣り人が、波間を漂いながら流れていく光る貝殻を、引いて放つ釣り針だけで狙い澄まして釣り上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + 釣り上げた個数
// スタイル: 90s HANDHELD COLOR
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s HANDHELD COLOR: 低彩度パステル、太めの輪郭線、限定色パレット
  var C = {
    bg: '#a8d8e8', bg2: '#6ab0cc', water: '#3a8ab0', waterDark: '#286a8a',
    shell: '#ffd8a0', shellGlow: '#fff0c8', hook: '#5a4a3a', line: '#e8e0d0',
    good: '#5adf8a', bad: '#ff6a5a', gold: '#ffcf40', white: '#fffaf0', ink: '#1a2a30',
  };

  var GAME_TITLE = 'TIDE CAST';
  var SHOTS_TOTAL = 5;
  var LAUNCH = { x: W * 0.5, y: H * 0.84 };
  var PULL_MAX = 210;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var ANGLER = [
    '....hhhhhh....', '..hhhhhhhhhh..', '....ssss......', '....sksk......',
    '.....sss......', '...cccccss....', '..scccccc.....', '...cccccc.....',
    '....ddd.dd....', '...ddd..ddd...'
  ];
  var anglerPalette = { h: '#e8bc79', k: '#463e56', s: '#f2c298', c: '#aa6c87', d: '#5b596e' };
  var SHELL = ['....ll....', '..llgll...', '.lgwgllg..', 'lgwglgllg.', 'lglglgllgl', '.gggggggg.'];
  var shellPalette = { l: '#ffda96', g: '#af776f', w: '#fff1ce' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#28456b'], [0.26, '#497f97'], [0.63, '#306c82'], [1, '#28465f']]);
    for (var i = 0; i < 13; i++) {
      var y = H * 0.19 + i * 93;
      var x = (i * 163 + game.time.elapsed * 29) % W;
      game.draw.line(x, y, x + 54 + i * 5, y, 'rgba(187,226,217,0.26)', 4);
    }
    for (var k = 0; k < 9; k++) {
      var bankX = k * W / 8;
      var bankY = H * 0.905 + Math.cos(k * 0.95) * 41;
      game.draw.circle(bankX, bankY + 52, 97, '#3c5067');
      game.draw.line(bankX - 45, bankY + 8, bankX + 22, bankY - 4, '#778396', 10);
    }
  }

  function makeShells() {
    var arr = [];
    var ys = [H * 0.24, H * 0.34, H * 0.44, H * 0.54];
    for (var i = 0; i < ys.length; i++) {
      arr.push({ x: W * (0.25 + (i % 2) * 0.5), y: ys[i], r: 34, alive: true, phase: game.random(0, 6), speed: 0.6 + i * 0.12 });
    }
    return arr;
  }

  function shellX(s, delay) { return s.x + Math.sin((game.time.elapsed + (delay || 0)) * s.speed + s.phase) * 130; }

  var shells, shots, caught, hook, pulling, finger, pullX, pullY, done, endWait, finished, ready, hitStop, shake, halfShown;

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    shells = makeShells();
    shots = SHOTS_TOTAL; caught = 0;
    hook = null; pulling = false; finger = null; pullX = LAUNCH.x; pullY = LAUNCH.y;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; halfShown = false;
  }

  function velocity(px, py) {
    var dx = LAUNCH.x - px, dy = LAUNCH.y - py;
    var d = Math.hypot(dx, dy);
    if (d < 20) return null;
    var speed = 700 + Math.min(d, PULL_MAX) * 3.2;
    return { x: dx / d * speed, y: dy / d * speed };
  }

  function launchHook(px, py) {
    var direction = velocity(px, py);
    if (!direction) return;
    hook = { x: LAUNCH.x, y: LAUNCH.y, vx: direction.x, vy: direction.y, age: 0 };
    shots--;
    if (state === S.PLAYING) game.audio.tone(310, 0.14, { wave: 'triangle', slide: 265, volume: 0.22 });
  }

  function resolveHit(shell, hx, hy) {
    shell.alive = false;
    caught++;
    game.feedback.good(hx, hy, { text: 'HIT', color: C.good });
    game.fx.burst(hx, hy, { color: C.gold, count: 16, speed: 340 });
    if (state === S.PLAYING) game.audio.tone(450 + caught * 90, 0.15, { wave: 'sine', slide: 180, volume: 0.22 });
    if (!halfShown && caught >= Math.ceil(shells.length / 2)) {
      halfShown = true;
      game.fx.popup('HALFWAY!', hx, hy - 70, { color: C.gold, size: 34 });
      game.audio.play('se_milestone', 0.3);
    }
    hook = null;
    checkEnd();
  }

  function checkEnd() {
    if (finished || done) return;
    var remain = 0;
    for (var i = 0; i < shells.length; i++) if (shells[i].alive) remain++;
    if (remain === 0) {
      finished = true; ok = true; hitStop = 0.15;
      finish();
    } else if (shots <= 0 && !hook) {
      finished = true; ok = false; hitStop = 0.3; shake = 0.25;
      finish();
    }
  }

  function stepHook(dt) {
    if (!hook) return;
    hook.age += dt;
    hook.x += hook.vx * dt; hook.y += hook.vy * dt;
    if (hook.x < 30) { hook.x = 30; hook.vx *= -1; }
    if (hook.x > W - 30) { hook.x = W - 30; hook.vx *= -1; }
    for (var i = 0; i < shells.length; i++) {
      var s = shells[i];
      if (!s.alive) continue;
      if (game.hit.circle(hook.x, hook.y, 14, shellX(s), s.y, s.r)) {
        resolveHit(s, hook.x, hook.y);
        return;
      }
    }
    if (hook.y < H * 0.08 || hook.y > H || hook.age >= 2.2) {
      hook = null;
      game.feedback.bad(LAUNCH.x, H * 0.4, { text: 'MISS' });
      game.audio.play('se_bad', 0.25);
      checkEnd();
    }
  }

  function drawShells() {
    for (var i = 0; i < shells.length; i++) {
      var s = shells[i];
      if (!s.alive) continue;
      var sx = shellX(s);
      game.draw.circle(sx, s.y, s.r + 6, C.shellGlow, 0.4 + Math.sin(game.time.elapsed * 4 + s.phase) * 0.15);
      game.draw.sprite(SHELL, shellPalette, sx, s.y, 7, { anchor: 'center' });
    }
  }

  function drawHookAndSling() {
    var bx = Math.cos(game.time.elapsed * 2) * 3;
    game.draw.sprite(ANGLER, anglerPalette, LAUNCH.x + bx, LAUNCH.y + 103, 17, { anchor: 'center' });
    if (pulling) {
      var direction = velocity(pullX, pullY);
      if (direction) {
        for (var i = 1; i <= 13; i++) {
          var x = LAUNCH.x + direction.x * i * 0.055;
          var y = LAUNCH.y + direction.y * i * 0.055;
          if (x < 30 || x > W - 30 || y < H * 0.08 || y > H) break;
          game.draw.circle(x, y, i % 3 === 0 ? 8 : 5, '#d5f2eb', 0.78);
        }
      }
      game.draw.line(LAUNCH.x, LAUNCH.y, pullX, pullY, C.line, 8);
      game.draw.circle(pullX, pullY, 16, C.gold);
    } else if (!hook && !done) {
      game.draw.circle(LAUNCH.x, LAUNCH.y, 16, C.gold);
    }
    if (hook) game.draw.circle(hook.x, hook.y, 14, C.gold);
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || done || finished || hook || finger !== null) return;
    var d = Math.hypot(x - LAUNCH.x, y - LAUNCH.y);
    if (d < 120) { finger = id; pulling = true; pullX = x; pullY = y; game.audio.play('se_tap', 0.15); }
  });
  game.onMove(function(x, y, id) {
    if (state !== S.PLAYING || !pulling || id !== finger) return;
    var dx = x - LAUNCH.x, dy = y - LAUNCH.y;
    var d = Math.hypot(dx, dy);
    if (d > PULL_MAX) { dx = dx / d * PULL_MAX; dy = dy / d * PULL_MAX; }
    pullX = LAUNCH.x + dx; pullY = LAUNCH.y + dy;
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !pulling || id !== finger) return;
    finger = null;
    pulling = false;
    if (done || finished) return;
    launchHook(pullX, pullY);
  });

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  var demo = { t: 0, gx: LAUNCH.x, gy: LAUNCH.y, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.2;
    if (cyc < dt || demo.t <= dt) { shells = makeShells(); shots = SHOTS_TOTAL; caught = 0; hook = null; halfShown = false; }
    var target = null;
    for (var i = 0; i < shells.length; i++) if (shells[i].alive) { target = shells[i]; break; }
    if (cyc < 1.2) {
      var p = cyc / 1.2;
      var aimX = target ? shellX(target, Math.hypot(LAUNCH.x - shellX(target), LAUNCH.y - target.y) / 1180) : LAUNCH.x;
      var aimY = target ? target.y : LAUNCH.y * 0.5;
      var pdx = (LAUNCH.x - aimX), pdy = (LAUNCH.y - aimY);
      var pd = Math.hypot(pdx, pdy);
      var nx = pd > 0 ? pdx / pd : 0, ny = pd > 0 ? pdy / pd : -1;
      demo.gx = LAUNCH.x + nx * 150 * p;
      demo.gy = LAUNCH.y + ny * 150 * p;
      demo.press = true;
      pullX = demo.gx; pullY = demo.gy; pulling = true;
    } else if (cyc < 1.35) {
      if (pulling) { pulling = false; launchHook(pullX, pullY); }
      demo.press = false;
    } else {
      stepHook(dt);
      demo.gx = LAUNCH.x + Math.sin(game.time.elapsed * 2.2) * 70;
      demo.gy = LAUNCH.y + Math.cos(game.time.elapsed * 1.6) * 30;
      demo.press = false;
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (shells === undefined) initGame();
      bg();
      stepDemo(dt);
      drawShells();
      drawHookAndSling();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 24 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      txt('TAP TO START', W / 2, H * 0.93, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawShells();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(caught + ' / ' + shells.length, W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt('あと' + Math.max(0, shells.length - caught) + '個!', W / 2, H * 0.18, 24, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.ink);
      return;
    }

    if (!done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(caught, { caught: caught, total: shells.length, shots: SHOTS_TOTAL - shots });
        else game.end.failure({ caught: caught, total: shells.length });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      stepHook(dt);
    }
    if (shake > 0) shake -= dt;

    bg();
    drawShells();
    drawHookAndSling();

    txt(caught + ' / ' + shells.length, W / 2, H * 0.06, 30, C.ink);
    for (var i = 0; i < SHOTS_TOTAL; i++) {
      var sx = W * 0.5 - (SHOTS_TOTAL - 1) * 22 + i * 44;
      game.draw.circle(sx, H * 0.145, 10, i < shots ? C.gold : C.water);
    }
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42, 54, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['D4', 0.3], ['F4', 0.3], ['A4', 0.3], ['D5', 0.6]], { tempo: 112, wave: 'triangle', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
