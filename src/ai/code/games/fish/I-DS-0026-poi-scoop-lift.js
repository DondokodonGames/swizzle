// I-DS-0026-poi-scoop-lift.js
// 紙すくい上げ — 指をなぞらせて池の生き物を紙のすくいで持ち上げる
// 操作: 指で水面をなぞって生き物にすくいを重ね、そのまま指で上のかごまで運ぶ
// 終わり: 規定数(3匹)をかごに運べれば成功。制限時間切れなら失敗
// @mechanic: drag_follow
// @theme: night_festival_pond
// 世界観: 夜店の縁日の水盆。すくいの紙を持った子どもが、泳ぐ生き物を破らないよう静かにかごへ運ぶ
// 残るもの: 正誤(CLEAR/GAME OVER) + すくえた数
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: 淡いパステル、丸み、柔らかい輪郭線
  var C = {
    bg: '#dff2ef', bg2: '#bfe4e0', water: '#8fd4d6', waterDeep: '#6bb9c0',
    poi: '#ffe1b0', poiRim: '#e8a15a', creature: '#ff9ecb', creatureAlt: '#9ec8ff',
    basket: '#c98a4a', basketDark: '#8a5a2c',
    good: '#5cd47a', bad: '#ff6b6b', gold: '#ffcf4a', white: '#fff0cc', ink: '#ffffff',
  };

  var GAME_TITLE = 'POI SCOOP';
  var TOTAL = 3;
  var TIME_LIMIT = 19;
  var PONDX0 = W * 0.14, PONDX1 = W * 0.86, PONDY0 = H * 0.30, PONDY1 = H * 0.70;
  var BASKETX = W * 0.5, BASKETY = H * 0.19, BASKETR = 90;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var caught, timeLeft, done, endWait, finished;
  var ready, hitStop, shake;
  var poiX, poiY, dragId, held, fish, snag, milestoneShown;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#00000055', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var FISH_SPRITE = [
    '.........rr...', '.....rrrrrhr..', 'r...rhhhrrhhrr', 'hrrrrhpperhhhr',
    'hrrrrrhhhrrr..', 'r...rrrrrr....', '......rrr.....'
  ];
  var WARM_FISH = { r: '#8e4464', h: '#ffadbb', p: '#fff1d3', e: '#3f3550' };
  var COOL_FISH = { r: '#3c657c', h: '#a7e0ef', p: '#fff1d3', e: '#2e3f5d' };
  var WEIGHT = [
    '........rr..', '.....rrrhhrr', '...rrrrhhhr.', '..rhhhrhhrr.',
    '.rhhhhrrrr..', 'rrhhrrr.....', '.rrrr.......'
  ];
  var snagPalette = { r: '#603f59', h: '#df827c' };

  function drawBasket() {
    var open = held ? '#f4d68e' : '#d6aa82';
    game.draw.circle(BASKETX, BASKETY + 14, BASKETR + 13, '#362f50');
    game.draw.circle(BASKETX, BASKETY, BASKETR + 5, open);
    game.draw.circle(BASKETX, BASKETY, BASKETR - 12, '#7a5864');
    for (var row = -2; row <= 2; row++) {
      var span = 70 - Math.abs(row) * 8;
      var y = BASKETY + 25 * row;
      game.draw.line(BASKETX - span, y, BASKETX + span, y, '#c59377', 7);
    }
    for (var i = 0; i < caught; i++) {
      game.draw.circle(BASKETX - 32 + i * 32, BASKETY + 6, 10, '#ffe6a3');
    }
  }

  function bg() {
    game.draw.gradient(0, H, [[0, '#272946'], [0.55, '#554363'], [1, '#292845']]);
    for (var side = 0; side < 2; side++) {
      var x = side === 0 ? 65 : W - 65;
      game.draw.line(x, 0, x, H * 0.26, '#352f4b', 9);
      for (var lamp = 0; lamp < 3; lamp++) {
        var y = 212 + lamp * 138;
        game.draw.circle(x, y, 55, '#e6ab82', 0.12);
        game.draw.circle(x, y, 30, '#dbbaa1', 0.83);
        game.draw.line(x - 21, y - 23, x + 21, y - 23, '#65516b', 5);
        game.draw.line(x - 18, y + 23, x + 18, y + 23, '#65516b', 5);
      }
    }
    game.draw.rect(PONDX0 - 22, PONDY0 - 22, PONDX1 - PONDX0 + 44, PONDY1 - PONDY0 + 44, '#b38580');
    game.draw.rect(PONDX0, PONDY0, PONDX1 - PONDX0, PONDY1 - PONDY0, '#386e81');
    game.draw.rect(PONDX0 + 12, PONDY0 + 12, PONDX1 - PONDX0 - 24, PONDY1 - PONDY0 - 24, '#508799');
    for (var j = 0; j < 10; j++) {
      var rx = PONDX0 + 24 + (j * 79 + game.time.elapsed * 18) % (PONDX1 - PONDX0 - 142);
      var ry = PONDY0 + 31 + j * 71;
      game.draw.line(rx, ry, rx + 45 + j * 4, ry, 'rgba(192,237,223,0.36)', 4);
    }
    drawBasket();
  }

  function drawScoop() {
    game.draw.line(poiX + 34, poiY + 37, poiX + 98, poiY + 104, '#58435a', 21);
    game.draw.line(poiX + 33, poiY + 36, poiX + 98, poiY + 103, '#ce987c', 12);
    game.draw.circle(poiX, poiY, 64, held ? '#f4d68e' : '#e8bda3');
    game.draw.circle(poiX, poiY, 52, '#edf0d0', held ? 0.90 : 0.72);
  }

  function drawFish() {
    if (!fish) return;
    game.draw.sprite(FISH_SPRITE, fish.alt ? COOL_FISH : WARM_FISH, fish.x, fish.y, 8,
      { anchor: 'center', flipX: fish.vx < 0 });
  }

  function drawSnag() {
    if (!snag) return;
    var opacity = snag.active ? 0.55 : 0.20 + 0.24 * Math.min(1, snag.t / snag.tel);
    game.draw.circle(snag.x, snag.y, 70, '#bc586d', opacity);
    game.draw.sprite(WEIGHT, snagPalette, snag.x, snag.y, snag.active ? 9 : 6, { anchor: 'center' });
  }

  function newFish() {
    return {
      x: game.random(PONDX0 + 60, PONDX1 - 60),
      y: game.random(PONDY0 + 60, PONDY1 - 60),
      vx: game.random(-70, 70), vy: game.random(-50, 50),
      alt: Math.random() < 0.5,
    };
  }
  function newSnag() {
    return { x: game.random(PONDX0 + 80, PONDX1 - 80), y: game.random(PONDY0 + 80, PONDY1 - 80), t: 0, tel: 0.6, active: false };
  }

  function initGame() {
    caught = 0; timeLeft = TIME_LIMIT; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0;
    poiX = W * 0.5; poiY = H * 0.5; dragId = null; held = false;
    fish = newFish(); snag = newSnag(); milestoneShown = false;
  }

  function dist(x1, y1, x2, y2) { return Math.hypot(x1 - x2, y1 - y2); }

  function updateFish(dt) {
    if (!fish || held) return;
    fish.x += fish.vx * dt; fish.y += fish.vy * dt;
    if (fish.x < PONDX0 + 40 || fish.x > PONDX1 - 40) fish.vx *= -1;
    if (fish.y < PONDY0 + 40 || fish.y > PONDY1 - 40) fish.vy *= -1;
    fish.x = Math.max(PONDX0 + 40, Math.min(PONDX1 - 40, fish.x));
    fish.y = Math.max(PONDY0 + 40, Math.min(PONDY1 - 40, fish.y));
  }

  function updateSnag(dt) {
    if (!snag) return;
    snag.t += dt;
    if (snag.t > snag.tel && !snag.active) snag.active = true;
    if (snag.active && held && dist(poiX, poiY, snag.x, snag.y) < 70) {
      // すくいが破れて生き物を逃す
      held = false; fish = newFish();
      hitStop = 0.3;
      game.feedback.bad(poiX, poiY, { text: 'MISS' });
      shake = 0.25;
      game.audio.play('se_bad', 0.4);
      snag = newSnag();
    }
    if (snag.t > snag.tel + 1.4) snag = newSnag();
  }

  function moveTo(x, y) {
    poiX = x; poiY = y;
    if (state !== S.PLAYING || ready > 0 || finished) return;
    if (!held && fish && dist(x, y, fish.x, fish.y) < 64) {
      held = true;
      game.audio.tone(420, 0.12, { wave: 'sine', slide: 280, volume: 0.22 });
      game.fx.burst(x, y, { color: C.creature, count: 8, speed: 160 });
    }
    if (held) {
      fish.x = poiX; fish.y = poiY;
      if (dist(x, y, BASKETX, BASKETY) < BASKETR) {
        held = false; caught++;
        game.feedback.good(BASKETX, BASKETY, { text: 'GET!', color: C.good });
        game.fx.burst(BASKETX, BASKETY, { color: C.gold, count: 16, speed: 320 });
        game.audio.tone(610 + caught * 90, 0.17, { wave: 'triangle', slide: 180, volume: 0.23 });
        if (!milestoneShown && caught >= Math.ceil(TOTAL / 2)) {
          milestoneShown = true;
          game.fx.popup('HALFWAY!', BASKETX, BASKETY - 120, { color: C.gold, size: 38 });
          game.audio.play('se_milestone', 0.4);
        }
        if (caught >= TOTAL) {
          fish = null;
          finished = true; ok = true; hitStop = 0.12;
          game.audio.play('se_success', 0.5);
          finish();
        } else {
          fish = newFish();
        }
      }
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin');
      game.audio.melody([['E4', 0.3], ['G4', 0.3], ['B4', 0.3], ['E5', 0.6]], { tempo: 110, wave: 'triangle', volume: 0.05, loop: true });
      state = S.PLAYING;
      initGame();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || dragId !== null || finished) return;
    dragId = id;
    moveTo(x, y);
  });
  game.onMove(function(x, y, id) {
    if (state === S.PLAYING && id === dragId) moveTo(x, y);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== dragId) return;
    dragId = null;
    if (held) {
      held = false;
      game.feedback.bad(x, y, { text: null, volume: 0.25 });
      fish = newFish();
    }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    if (!ok) game.audio.play('se_failure', 0.5);
    endWait = 1.3;
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.5, press: false };
  function stepDemo(dt) {
    var previous = demo.t % 3;
    demo.t += dt;
    var cycle = demo.t % 3;
    var sourceX = PONDX0 + 142, sourceY = PONDY0 + 180;
    var approach = Math.min(1, cycle / 0.55);
    var carry = Math.max(0, Math.min(1, (cycle - 0.72) / 1.05));
    caught = carry >= 1 ? 1 : 0;
    held = cycle >= 0.55 && carry < 1;
    poiX = sourceX + (1 - approach) * 130 + (BASKETX - sourceX) * carry;
    poiY = sourceY + (1 - approach) * 145 + (BASKETY - sourceY) * carry;
    fish = caught ? null : { x: held ? poiX : sourceX, y: held ? poiY : sourceY, vx: 0, alt: false };
    demo.gx = poiX; demo.gy = poiY + 34; demo.press = cycle < 1.77;
    if (previous < 1.77 && cycle >= 1.77) game.fx.burst(BASKETX, BASKETY, { color: C.gold, count: 14, speed: 300 });
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (caught === undefined) initGame();
      stepDemo(dt);
      bg();
      drawScoop();
      drawFish();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 46, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      txt('TAP TO START', W / 2, H * 0.92, 36, '#fff0cc');
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawFish();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(caught + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - caught) + '匹!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(caught, { caught: caught, total: TOTAL });
        else game.end.failure({ caught: caught, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      timeLeft -= dt;
      updateFish(dt);
      updateSnag(dt);
      if (timeLeft <= 0) {
        timeLeft = 0; finished = true; ok = false; hitStop = 0.3;
        game.feedback.bad(BASKETX, BASKETY, { text: 'TIME UP' });
        shake = 0.25;
        finish();
      }
    }
    if (shake > 0) shake -= dt;

    bg();
    drawSnag();
    if (!finished) drawScoop();
    drawFish();

    txt(caught + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.basketDark, 0.4);
    game.draw.rect(60, 150, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
