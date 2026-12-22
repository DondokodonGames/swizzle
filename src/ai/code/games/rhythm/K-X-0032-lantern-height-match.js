// K-X-0032-lantern-height-match.js
// ランタン高さ合わせ — 指を上下にドラッグしてランタンを操り、渡ってくる灯りの高さに重ねる
// 操作: 画面を指で押さえたまま上下にドラッグし、ランタン(手元の灯)の高さを近づく灯りに合わせる
// 終わり: 規定6個の灯りに重ねられれば成功。合わせ損ねて灯りが通過すれば失敗
// @mechanic: drag_follow
// @theme: lighthouse_lantern_keeper
// 世界観: 断崖の灯台守。沖から届く連絡船の灯りの高さを読み、自分のランタンを同じ高さに掲げて応答信号を送る
// 残るもの: 正誤(CLEAR/GAME OVER) + 合わせられた灯りの数
// スタイル: 90s BIG SPRITE
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s BIG SPRITE: 大きく見やすいドットキャラ、太いアウトライン、はっきりした色面
  var C = {
    bg: '#0a1830', bg2: '#142a4a', sea: '#0d2244', cliff: '#1c2f42',
    lantern: '#ffcf4d', lanternGlow: '#7a5a10', boat: '#5ecbff', boatDim: '#0f3a55',
    good: '#39ff6a', bad: '#ff4455', gold: '#ffe066', white: '#ffffff', ink: '#050510',
  };

  var GAME_TITLE = 'LANTERN HEIGHT';
  var TOTAL = 6;
  var LANE_X_PLAYER = W * 0.22, LANE_X_BOAT = W * 0.82;
  var FIELD_TOP = H * 0.20, FIELD_BOT = H * 0.72;
  var CONTACT_X = LANE_X_PLAYER + 40;
  var TOL = 90;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var caught, done, endWait, finished, playerY, boat, speed, round;
  var ready, hitStop, fingerId;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var KEEPER = ['..hhhh..', '.hhhhhh.', '..ssss..', '..sks...', '..ssss..', '.jjjjjj.', 'jjjjjjjj', '..jjjj..', '..kk....'];

  function bg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, '#131b36'], [0.60, '#425974'], [1, '#182f4b']]);
    game.draw.circle(W * 0.79, H * 0.22, 75, '#eacfb8', 0.65);
    var sea = FIELD_BOT + 22;
    game.draw.rect(0, sea, W, H - sea, C.sea);
    for (var i = 0; i < 20; i++) {
      var x = (i * 223 + t * 28) % (W + 160) - 80;
      var y = sea + 22 + i * 29;
      game.draw.line(x, y, x + 42 + i % 4 * 19, y, i % 4 ? '#314f6c' : '#66839a', 4);
    }
    for (var row = 0; row < 9; row++) {
      var edge = 200 + Math.sin(row * 1.2) * 25 + row * 15;
      game.draw.rect(0, sea - 42 + row * 72, edge, 72, row % 2 ? '#333d50' : '#263348');
    }
    game.draw.rect(80, FIELD_TOP - 69, 144, sea - FIELD_TOP + 44, '#53586d');
    for (var stripe = 0; stripe < 9; stripe++) {
      game.draw.rect(80, FIELD_TOP + stripe * 103, 144, 45, stripe % 2 ? '#867475' : '#a39788');
    }
    game.draw.rect(67, FIELD_TOP - 101, 170, 48, '#232d41');
    game.draw.rect(127, FIELD_TOP - 166, 55, 68, '#b8925d');
    game.draw.rect(LANE_X_PLAYER - 7, FIELD_TOP, 14, FIELD_BOT - FIELD_TOP, '#a39583');
  }

  function newBoat(spd) {
    return { y: game.random(FIELD_TOP + 60, FIELD_BOT - 60), x: LANE_X_BOAT, warned: false, spd: spd };
  }

  function initGame() {
    caught = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; fingerId = null; round = 0; speed = 210;
    playerY = (FIELD_TOP + FIELD_BOT) / 2;
    boat = newBoat(speed);
    if (Math.abs(boat.y - playerY) <= TOL) boat.y = playerY + (boat.y < playerY ? -1 : 1) * (TOL + 54);
  }

  function onDragY(y) {
    if (done || ready > 0 || finished) return;
    playerY = Math.max(FIELD_TOP, Math.min(FIELD_BOT, y));
  }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || done || fingerId !== null) return;
    fingerId = id;
    game.audio.tone(270, 0.06, { wave: 'triangle', volume: 0.12 });
    onDragY(y);
  });
  game.onMove(function(x, y, id) {
    if (state === S.PLAYING && id === fingerId) onDragY(y);
  });
  game.onRelease(function(x, y, id) {
    if (id === fingerId) fingerId = null;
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

  function drawScene() {
    var x = LANE_X_PLAYER, sea = FIELD_BOT + 96;
    game.draw.rect(x - 93, playerY + 66, 196, 16, '#242d40');
    game.draw.sprite(KEEPER, { h: '#342f3f', s: '#d6a487', k: '#394454', j: '#6d87a1' }, x - 38, playerY - 2, 15, { anchor: 'center' });
    game.draw.line(x - 29, playerY + 15, x + 15, playerY - 14, '#7895ab', 13);
    game.draw.circle(x + 17, playerY, 78, C.lantern, 0.19);
    game.draw.rect(x - 4, playerY - 29, 42, 58, '#322d40');
    game.draw.rect(x + 4, playerY - 20, 26, 39, C.lantern);
    if (!boat) return;
    var p = boat;
    var aligned = Math.abs(playerY - p.y) <= TOL;
    game.draw.rect(CONTACT_X - 4, p.y - TOL, 8, TOL * 2, aligned ? C.lantern : C.boat);
    for (var dash = CONTACT_X; dash < p.x - 25; dash += 52) {
      game.draw.rect(dash, p.y - 2, 31, 4, aligned ? C.lantern : C.boat, 0.78);
    }
    game.draw.circle(p.x, p.y, 38, C.boat, 0.26);
    game.draw.circle(p.x, p.y, 17, aligned ? C.lantern : C.boat);
    game.draw.rect(p.x - 74, sea - 17, 145, 39, '#27334d');
    game.draw.rect(p.x - 37, sea - 51, 69, 36, '#6b7c94');
    game.draw.rect(p.x - 25, sea - 44, 26, 15, '#e7b971');
    game.draw.line(p.x + 66, sea + 21, p.x + 153, sea + 21, '#607898', 5);
  }

  var demo = { t: 0, gx: LANE_X_PLAYER, gy: H * 0.5, press: true, b: null };
  function stepDemo(dt) {
    demo.t += dt;
    if (round === undefined || round === null) initGame();
    if (!demo.b) { demo.b = newBoat(320); }
    demo.b.x -= demo.b.spd * dt * 1.4;
    boat = demo.b;
    if (demo.b.x < CONTACT_X + 200 && !demo.b.telegraphed2) {
      demo.b.telegraphed2 = true;
      playerY += (demo.b.y - playerY) * 0.9;
    }
    playerY += (demo.b.y - playerY) * Math.min(1, dt * 3);
    demo.gx = LANE_X_PLAYER; demo.gy = playerY; demo.press = true;
    if (demo.b.x <= CONTACT_X) {
      game.feedback.good(demo.b.x, demo.b.y, { text: 'GOOD', color: C.good });
      demo.b = null;
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt('上下にドラッグして灯りを合わせる', W / 2, H * 0.88, 39, C.white);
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
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(caught + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - caught) + '隻!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(caught * 15, { caught: caught, total: TOTAL });
        else game.end.failure({ caught: caught, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      boat.x -= boat.spd * dt;
      if (!boat.warned && boat.x <= CONTACT_X + 170) {
        boat.warned = true;
        game.audio.tone(295, 0.17, { wave: 'sine', volume: 0.2 });
      }
      if (boat.x <= CONTACT_X) {
        var hit = Math.abs(boat.y - playerY) <= TOL;
        if (hit) {
          caught++; hitStop = 0.1;
          game.feedback.good(boat.x, boat.y, { text: 'GOOD', color: C.good });
          game.fx.burst(LANE_X_PLAYER, playerY, { color: C.gold, count: 14, speed: 300 });
          game.audio.tone(440 + caught * 42, 0.22, { wave: 'triangle', volume: 0.18 });
          if (caught === Math.ceil(TOTAL / 2)) game.fx.popup('HALFWAY!', W / 2, H * 0.3, { color: C.gold, size: 40 });
          if (caught >= TOTAL) { ok = true; finished = true; finish(); }
          else { round++; speed = Math.min(420, speed + 25); boat = newBoat(speed); }
        } else {
          hitStop = 0.35;
          game.feedback.bad(boat.x, boat.y, { text: 'MISS' });
          game.audio.play('se_bad', 0.4);
          ok = false; finished = true; finish();
        }
      }
    }

    bg();
    drawScene();

    txt(caught + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
