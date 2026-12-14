// I-GBA-0032-pond-catch-leap.js
// ポンドキャッチ — 池の水面すれすれで、落ちてくる木の実が着水する前に口を合わせて飲み込む
// 操作: 水面の魚を指でドラッグして左右に動かし、落ちてくる木の実の真下に口を合わせる
// 終わり: 規定数(8個)を着水前に飲み込めば成功。見逃しが3回になれば失敗
// @mechanic: drag_follow
// @theme: pond_fish_catch
// 世界観: 森の奥の池。丸々とした魚が、水面に降り注ぐ木の実を着水前に次々と飲み込んで腹を満たす
// 残るもの: 正誤(CLEAR/GAME OVER) + 飲み込めた個数
// スタイル: TOON SHADE
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: 太い輪郭を先に描き、内側を明暗2色だけで塗る
  var C = {
    sky: '#bfe8ff', sky2: '#8fd4ff', water: '#2f8fd1', waterDeep: '#1f5f95',
    fishBody: '#ffb23c', fishShade: '#e08a1a', fishOutline: '#12242c',
    nut: '#8a5a2c', nutShade: '#5c3a18',
    good: '#3ac37a', bad: '#ff4d5e', gold: '#ffe066', white: '#0c1e28', ink: '#ffffff',
  };

  var GAME_TITLE = 'POND CATCH';
  var GOAL = 8;
  var MAX_MISS = 3;
  var TIME_LIMIT = 18;
  var WATER_Y = H * 0.58;
  var CATCH_R = 90;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var fishX, dragId, caught, missed, timeLeft, spawnTimer, items;
  var done, endWait, finished;
  var ready, hitStop, shake;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#00000040', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var FISH_A = [
    '.....ssssss.....', '...ssfhhhhhss...', '..sfhhhhhfffs...', '.sfheffffehffs..',
    '.sfhffffffffffs.', '..sfhffffdddss..', '...ssddddsss....', '.....sssss......'
  ];
  var FISH_B = [
    '.....ssssss.....', '...ssfhhhhhss...', '..sfhhhhhfffs...', '.sfheffffehffs..',
    '.sfhffssssffffs.', '..sfhsbbbbddss..', '...ssddddsss....', '.....sssss......'
  ];
  var fishPalette = { s: '#263852', f: '#e78b42', h: '#ffc66e', e: '#2e3c52',
    d: '#b75b43', b: '#743852' };
  var nutSprite = [
    '..ll..', '.lggl.', 'lggggl', '.boob.', '.boob.', '..bb..'
  ];
  var nutPalette = { l: '#67513d', g: '#bc9260', b: '#7f4a38', o: '#e0a75c' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#214a69'], [0.52, '#6ea8a0'], [0.58, '#347d85'], [1, '#193952']]);
    for (var bank = 0; bank < 2; bank++) {
      var edge = bank ? W : 0;
      var side = bank ? -1 : 1;
      for (var i = 0; i < 6; i++) {
        var x = edge + side * (18 + i * 18);
        var y = WATER_Y + 18 - i * 12;
        game.draw.line(x, y, x + side * 37, y - 108 - i * 9, '#235761', 9);
        game.draw.circle(x, y + 28, 32 + 6 * (i % 3), '#2b6670');
      }
    }
    game.draw.line(92, WATER_Y, W - 92, WATER_Y, '#9cd4c4', 5);
    for (var j = 0; j < 10; j++) {
      var stripeX = (j * 181 + 25 + game.time.elapsed * 22) % W;
      var stripeY = WATER_Y + 53 + (j * 69) % (H - WATER_Y - 121);
      game.draw.line(stripeX, stripeY, stripeX + 46 + j * 8, stripeY, '#498c93', 4);
    }
  }

  function newItem(speedMul) {
    return { x: game.random(W * 0.18, W * 0.82), y: -40, vy: game.random(360, 460) * speedMul, resolved: false };
  }

  function initGame() {
    fishX = W * 0.5; dragId = null; caught = 0; missed = 0; timeLeft = TIME_LIMIT; spawnTimer = 0.6; items = [];
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0;
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function onDragTo(x) {
    if (state !== S.PLAYING || finished || ready > 0) return;
    fishX = Math.max(W * 0.12, Math.min(W * 0.88, x));
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || dragId !== null || finished) return;
    dragId = id;
    game.audio.tone(290, 0.08, { wave: 'sine', slide: 130, volume: 0.12 });
    onDragTo(x);
  });
  game.onMove(function(x, y, id) {
    if (id === dragId) onDragTo(x);
  });
  game.onRelease(function(x, y, id) {
    if (id === dragId) dragId = null;
  });

  function drawFish(x, mouthOpen, hurt) {
    var frame = mouthOpen ? FISH_B : FISH_A;
    game.draw.circle(x, WATER_Y, CATCH_R, hurt ? C.bad : '#285365', 0.6);
    game.draw.sprite(frame, fishPalette, x, WATER_Y + 9, 10, { anchor: 'center' });
  }

  function drawItems() {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.resolved) continue;
      var arrival = (WATER_Y - 10 - it.y) / it.vy;
      if (arrival < 0.80 && arrival > 0) {
        game.draw.line(it.x, it.y + 22, it.x, WATER_Y, 'rgba(255,224,128,0.38)', 4);
        game.draw.line(it.x - 28, WATER_Y, it.x + 28, WATER_Y, C.gold, 7);
      }
      game.draw.sprite(nutSprite, nutPalette, it.x, it.y, 9, { anchor: 'center' });
    }
  }

  function updateItems(dt) {
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      if (it.resolved) { items.splice(i, 1); continue; }
      it.y += it.vy * dt;
      if (it.y >= WATER_Y - 10) {
        if (Math.abs(it.x - fishX) < CATCH_R) {
          it.resolved = true; caught++;
          game.feedback.good(it.x, WATER_Y, { text: 'GOOD', color: C.good });
          game.fx.burst(it.x, WATER_Y, { color: C.gold, count: 12, speed: 260 });
          game.audio.tone(360 + caught * 37, 0.13, { wave: 'triangle', slide: 190, volume: 0.22 });
          if (caught === Math.ceil(GOAL / 2)) {
            game.fx.popup('HALFWAY!', W / 2, H * 0.32, { color: C.gold, size: 38 });
            game.audio.play('se_milestone', 0.5);
          }
          if (caught >= GOAL) { ok = true; finished = true; finish(); }
        } else {
          it.resolved = true; missed++;
          hitStop = 0.25;
          game.feedback.bad(it.x, WATER_Y, { text: 'MISS' });
          shake = 0.2;
          game.audio.play('se_bad', 0.35);
          if (missed >= MAX_MISS) { ok = false; finished = true; finish(); }
        }
      }
    }
  }

  var demo = { t: 0, gx: W * 0.5, gy: WATER_Y, press: false, it: null };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.4;
    if (cyc < dt || demo.t <= dt) { caught = 0; missed = 0; demo.it = null; }
    if (!demo.it) demo.it = { x: Math.floor(demo.t / 3.4) % 2 ? W * 0.68 : W * 0.32, y: WATER_Y - 460, vy: 360 };
    demo.it.y += dt * demo.it.vy;
    demo.gx = fishX; demo.gy = WATER_Y + 72; demo.press = demo.it.y > WATER_Y - 300;
    if (demo.press) fishX += (demo.it.x - fishX) * Math.min(1, dt * 8);
    if (demo.it.y >= WATER_Y - 10) {
      game.fx.burst(demo.it.x, WATER_Y, { color: C.gold, count: 12, speed: 230 });
      demo.it = null;
    }
    items = demo.it ? [demo.it] : [];
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawItems();
      drawFish(fishX, true, false);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.16, 34, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.16, 24, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawFish(fishX, false, !ok);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(caught + ' / ' + GOAL, W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt('あと' + Math.max(1, GOAL - caught) + '個!', W / 2, H * 0.18, 26, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(caught, { caught: caught, goal: GOAL, missed: missed });
        else game.end.failure({ caught: caught, goal: GOAL, missed: missed });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      timeLeft -= dt;
      spawnTimer -= dt;
      var speedMul = 1 + (TIME_LIMIT - timeLeft) / TIME_LIMIT * 0.5;
      if (spawnTimer <= 0) {
        items.push(newItem(speedMul));
        spawnTimer = Math.max(0.55, 1.15 - (TIME_LIMIT - timeLeft) * 0.03);
      }
      updateItems(dt);
      if (timeLeft <= 0 && !finished) {
        ok = caught >= GOAL; finished = true; finish();
      }
    }
    if (shake > 0) shake -= dt;

    bg();
    drawItems();
    drawFish(fishX, hitStop > 0, hitStop > 0);

    txt(caught + ' / ' + GOAL, W / 2, H * 0.06, 30, C.ink);
    game.draw.rect(60, 150, W - 120, 14, '#00000030', 1);
    game.draw.rect(60, 150, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 14, C.gold);
    for (var li = 0; li < MAX_MISS; li++) {
      game.draw.circle(W * 0.5 - 40 + li * 40, H * 0.86, 14, li < MAX_MISS - missed ? C.gold : '#00000030');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.32, 54, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['G4', 0.3], ['B4', 0.3], ['D5', 0.3], ['G5', 0.5]], { tempo: 120, wave: 'triangle', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
