// D-20222026-0055-ruin-critter-catch.js
// 廃墟クリッターキャッチ — 逃げ回る小さな生き物を連続タップで追い詰めて捕獲する
// 操作: 跳ね回る生き物を連続タップで追いかけ、規定回数命中させて弱らせ最後に捕獲する
// 終わり: 規定回数タップに成功すれば捕獲成功。空振りが続く/時間切れで失敗
// @mechanic: chase
// @theme: ruin_critter_catch
// 世界観: 蔦に覆われた遺跡を進む探検見習いが、跳ね回る小さな生き物を連続タップで追い詰め、最後に手を伸ばして捕らえる
// 残るもの: 正誤(CLEAR/GAME OVER) + 命中回数
// スタイル: 90s PRE-RENDER
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s PRE-RENDER: くすんだ質感、強めの陰影グラデ
  var C = {
    bg: '#2a3a24', bg2: '#141d10', ink: '#e8f0dc',
    good: '#8fd66a', bad: '#ff5a5a', gold: '#ffd23f', critter: '#c98f3f',
  };

  var GAME_TITLE = 'CRITTER CATCH';
  var TIME_LIMIT = 18;
  var NEED = 6;
  var MISS_LIMIT = 3;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 1, y + 2, { size: sz, color: '#000000', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var CRITTER_SPRITE = [
    '..ss.....ss..', '.soos...soos.', '.sohos.sohos.', '..sosssssos..',
    '..sooooooos..', '.shdhooldohs.', '.shwdooodwhs.', '.shooobooohs.',
    '..sohwwwhos..', '.sosswwwssos.', '.ss..sss..ss.'
  ];
  var critterPalette = { s: '#332943', o: '#eea960', h: '#f8cf88', w: '#fff0b6',
    d: '#543850', l: '#fce6a2', b: '#864d51' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#152d2a'], [0.47, '#2f4b3d'], [1, '#111e26']]);
    for (var side = -1; side <= 1; side += 2) {
      var wallX = side < 0 ? 0 : W - 121;
      for (var row = 0; row < 12; row++) {
        var y = row * 160 + (side < 0 ? 28 : 81);
        var depth = 48 + row * 7;
        game.draw.rect(wallX, y, 121, 143, row % 2 ? '#30443d' : '#3f5548');
        game.draw.line(wallX, y + 8, wallX + 121, y + 8, '#597458', 7);
        game.draw.line(wallX + depth, y, wallX + depth - side * 14, y + 77, '#222d30', 7);
        game.draw.line(wallX + 35, y, wallX + 7, y + 160, '#678450', 5);
        game.draw.circle(wallX + 22, y + 63, 13, '#647f4e');
        game.draw.circle(wallX + 17, y + 103, 9, '#799458');
      }
    }
    for (var j = 0; j < 7; j++) {
      var floorY = H * 0.63 + j * 93;
      game.draw.line(124, floorY, W - 124, floorY + 28, '#30443f', 6);
    }
  }

  var cx, cy, vx, vy, hopT, hits, misses, timeLeft;
  var done, endWait, finished, ready, hitStop, shake, halfCalled;

  function newHop() {
    var a = game.random(0, Math.PI * 2);
    var speed = 420 + hits * 30;
    vx = Math.cos(a) * speed; vy = Math.sin(a) * speed;
    hopT = 0.5;
  }

  function initGame() {
    cx = W * 0.5; cy = H * 0.42;
    hits = 0; misses = 0; timeLeft = TIME_LIMIT;
    newHop();
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; halfCalled = false;
  }

  function drawScene(caught) {
    var bob = Math.sin(game.time.elapsed * 6) * 6;
    game.draw.circle(cx, cy, 90, caught ? '#eac27d' : '#16312e', 0.63);
    game.draw.sprite(CRITTER_SPRITE, critterPalette, cx, cy + bob, caught ? 16 : 12,
      { anchor: 'center', flipX: vx < 0 });
    if (caught) {
      game.draw.line(cx - 75, cy - 78, cx - 40, cy - 103, C.gold, 5);
      game.draw.line(cx + 75, cy - 78, cx + 40, cy - 103, C.gold, 5);
    }
  }

  function onStrike(x, y) {
    if (finished || ready > 0) return;
    var d = Math.hypot(x - cx, y - cy);
    if (d < 90) {
      hits++;
      game.feedback.good(cx, cy, { text: 'GOOD', color: C.good });
      game.audio.tone(365 + hits * 62, 0.11, { wave: 'triangle', slide: 95, volume: 0.22 });
      if (hits === Math.ceil(NEED / 2)) game.fx.popup('HALFWAY!', cx, cy - 90, { color: C.gold, size: 32 });
      if (hits >= NEED) {
        finished = true; ok = true; hitStop = 0.35;
        game.fx.burst(cx, cy, { color: C.gold, count: 26, speed: 440 });
        game.audio.play('se_success', 0.5);
        finish();
        return;
      }
      newHop();
    } else {
      misses++;
      game.feedback.bad(x, y, { text: 'MISS' });
      game.audio.play('se_tap', 0.2);
      if (misses >= MISS_LIMIT) {
        finished = true; ok = false; hitStop = 0.3; shake = 0.25;
        game.feedback.bad(x, y, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        finish();
      }
    }
  }

  game.onPress(function(x, y) {
    if (state === S.PLAYING) onStrike(x, y);
  });

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.42, press: false };
  function stepTarget(dt) {
    hopT -= dt;
    if (hopT <= 0) newHop();
    cx = Math.max(W * 0.15, Math.min(W * 0.85, cx + vx * dt));
    cy = Math.max(H * 0.24, Math.min(H * 0.58, cy + vy * dt));
    if (cx === W * 0.15 || cx === W * 0.85) vx *= -1;
    if (cy === H * 0.24 || cy === H * 0.58) vy *= -1;
  }

  function stepDemo(dt) {
    var period = 0.46;
    var before = Math.floor(demo.t / period);
    demo.t += dt;
    if (demo.t >= period * NEED + 0.9) { demo.t = 0; initGame(); return; }
    if (hits < NEED) stepTarget(dt);
    demo.gx = cx; demo.gy = cy;
    if (Math.floor(demo.t / period) > before && hits < NEED) {
      hits++;
      game.fx.burst(cx, cy, { color: C.good, count: 7, speed: 220 });
      newHop();
    }
    demo.press = demo.t >= period && demo.t % period < 0.16;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (cx === undefined) initGame();
      stepDemo(dt);

      bg();
      drawScene(hits === NEED);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.09, 40, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.13, 22, C.gold);
      txt('TAP TO START', W / 2, H * 0.92, 36, C.ink);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene(ok);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 46, ok ? C.good : C.bad);
      txt(hits + ' / ' + NEED, W / 2, H * 0.14, 30, C.gold);
      if (!ok) txt('あと' + (NEED - hits) + ' HIT', W / 2, H * 0.18, 24, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(hits, { hits: hits, need: NEED });
        else game.end.failure({ hits: hits, need: NEED });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      timeLeft -= dt;
      stepTarget(dt);
      if (timeLeft <= 0) {
        timeLeft = 0; finished = true; ok = false; hitStop = 0.3; shake = 0.2;
        game.feedback.bad(cx, cy, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        finish();
      }
    }
    if (shake > 0) shake -= dt;

    bg();
    drawScene(finished && ok);

    txt(hits + ' / ' + NEED, W / 2, H * 0.06, 30, C.ink);
    var tbW = W - 120;
    var lowTime = timeLeft < 4 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, 150, tbW, 16, '#1e2a18', 1);
    game.draw.rect(60, 150, tbW * Math.max(0, timeLeft / TIME_LIMIT), 16, lowTime ? C.bad : C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['B3', 0.25], ['D4', 0.25], ['F4', 0.25], ['B4', 0.4]], { tempo: 130, wave: 'triangle', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
