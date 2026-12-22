// D-20172021-0071-tide-tendril-dodge.js
// タイド・テンドリル・ドッジ — 発光体が体を伸ばしながら、漂う岩をホールド移動でかわして生き延びる
// 操作: 画面を押したまま左右にドラッグして本体を動かし、上から漂ってくる岩を避け続ける
// 終わり: 規定時間かわし続ければ成功。岩に触れれば失敗
// @mechanic: dodge
// @theme: deepsea_tendril_dodge
// 世界観: 深海の発光生物が、体を伸ばしながら潮に流されて漂う岩塊をかわし続け、規定時間このまま群れの底で生き延びる
// 残るもの: 正誤(CLEAR/GAME OVER) + 生存タイム
// スタイル: MODE7 PSEUDO
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODE7 PSEUDO: 横1pxストリップで奥ほど圧縮、地平グラデ、速度感はスクロール量
  var STYLE = { bg: ['#031428', '#000810'], main: ['#1a6a8a', '#0a3a5a'], accent: ['#3dffe0', '#ff4d5e'] };
  var C = {
    bg: STYLE.bg[0], bg2: STYLE.bg[1], body: '#3dffe0', bodyDark: '#1a9a8a',
    rock: '#4a3a2a', rockWarn: '#ff4d5e',
    good: '#2bd67b', bad: '#ff4d5e', gold: '#ffd24d', ink: '#dff8ff', white: '#ffffff',
  };

  var GAME_TITLE = 'TIDE TENDRIL';
  var LANE_Y = H * 0.62;
  var TIME_LIMIT = 18;
  var BODY_R = 34;
  var ROCK_R = 46;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#000000', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var HEAD = [
    '.....sssss.....', '...sshhhhsss...', '..shhffffhdds..', '.shffeffefhdds.',
    '.shffeffeffdds.', '.shffffffffdds.', '..sddffhfddds..', '...sddddddds...',
    '....sd.d.ds....', '....s..d..s....'
  ];
  var STONE = [
    '......sss......', '...ssshhsss....', '..smmhhhmmms...', '.shmmmdmmmms...',
    '.smmdddmmmmds..', 'smmmddmmmmddds.', 'smmmddddmdddds.', '.sdddddddddds..',
    '..ssddddddss...', '....ssssss.....'
  ];
  var headColors = { s: '#0e5361', h: '#ddfff1', f: '#56e9c4', e: '#143957', d: '#249eae' };
  var stoneColors = { s: '#201829', h: '#deac9a', m: '#88596c', d: '#503e57' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#194969'], [0.48, C.bg], [1, C.bg2]]);
    for (var shelf = 0; shelf < 8; shelf++) {
      var yShelf = H * 0.70 + shelf * 102;
      var spread = 45 + shelf % 4 * 20;
      game.draw.circle(spread - 85, yShelf, 100 + shelf % 3 * 24, '#10293e');
      game.draw.circle(W + 75 - spread, yShelf + 64, 106 + shelf % 4 * 19, '#10293e');
    }
    for (var beam = 0; beam < 4; beam++) {
      var origin = 120 + beam * 200;
      for (var layer = 0; layer < 4; layer++) {
        game.draw.line(origin, 0, origin + 138, H * (0.27 + layer * 0.06),
          'rgba(114,226,218,0.014)', 26 + layer * 28);
      }
    }
    for (var i = 0; i < 20; i++) {
      var x = (i * 233 + Math.sin(game.time.elapsed + i) * 26 + W) % W;
      var y = (i * 141 - game.time.elapsed * (12 + i % 5) + H * 100) % H;
      game.draw.circle(x, y, 2 + i % 4, '#8de8ed', 0.17);
    }
    game.draw.line(80, LANE_Y, W - 80, LANE_Y, 'rgba(146,240,235,0.2)', 3);
  }

  var bodyX, targetX, dragId, segs, rocks, spawnT, timeSurv, done, endWait, finished, ready, hitStop, shake, milestone50;

  function initGame() {
    bodyX = W * 0.5; targetX = bodyX; dragId = null;
    segs = [];
    for (var i = 0; i < 10; i++) segs.push({ x: W * 0.5, y: LANE_Y });
    rocks = [];
    spawnT = 0.9; timeSurv = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; milestone50 = false;
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function spawnRock() {
    var x = game.random(120, W - 120);
    if (state === S.ATTRACT) {
      if (!rocks.length) rocks.push({ x: W * 0.25, y: 430, vy: 490 });
      return;
    }
    rocks.push({ x: x, y: -60, vy: game.random(420, 560) });
  }

  function updatePlay(dt) {
    timeSurv += dt;
    bodyX += (targetX - bodyX) * (1 - Math.exp(-11 * dt));

    for (var j = segs.length - 1; j > 0; j--) {
      var follow = segs[j - 1].x;
      segs[j].x += (follow - segs[j].x) * (1 - Math.exp(-17 * dt));
    }
    segs[0].x = bodyX;

    spawnT -= dt;
    if (spawnT <= 0) { spawnRock(); spawnT = Math.max(0.55, 0.95 - timeSurv * 0.02); }

    for (var i = rocks.length - 1; i >= 0; i--) {
      var r = rocks[i];
      r.y += r.vy * dt;
      if (game.hit.circle(bodyX, LANE_Y, BODY_R, r.x, r.y, ROCK_R * 0.7)) {
        ok = false; finished = true;
        hitStop = 0.4; shake = 0.3;
        game.feedback.bad(bodyX, LANE_Y, { text: 'MISS' });
        if (state === S.PLAYING) game.audio.tone(150, 0.22, { wave: 'triangle', slide: -70, volume: 0.23 });
        finish();
        return;
      }
      if (r.y > H + 80) rocks.splice(i, 1);
    }

    if (!milestone50 && timeSurv >= TIME_LIMIT * 0.5) {
      milestone50 = true;
      game.fx.popup('NICE', bodyX, LANE_Y - 200, { color: C.gold, size: 32 });
      game.audio.play('se_milestone', 0.3);
    }

    if (timeSurv >= TIME_LIMIT) {
      ok = true; finished = true; hitStop = 0.3;
      game.feedback.good(bodyX, LANE_Y, { text: 'CLEAR', color: C.good });
      game.audio.play('se_success', 0.5);
      finish();
    }
  }

  function drawScene() {
    for (var i = 0; i < rocks.length; i++) {
      var r = rocks[i];
      var arrival = (LANE_Y - r.y) / r.vy;
      if (arrival >= 0 && arrival < 0.75) {
        game.draw.line(r.x, r.y + 50, r.x, LANE_Y, 'rgba(249,124,137,0.4)', 3);
        game.draw.circle(r.x, LANE_Y, ROCK_R, C.rockWarn, 0.13 + 0.17 * (1 - arrival / 0.75));
        game.draw.line(r.x - 22, LANE_Y - 15, r.x, LANE_Y + 8, C.rockWarn, 6);
        game.draw.line(r.x, LANE_Y + 8, r.x + 22, LANE_Y - 15, C.rockWarn, 6);
      }
      game.draw.sprite(STONE, stoneColors, r.x, r.y, 7, { anchor: 'center' });
    }
    for (var s = segs.length - 1; s >= 1; s--) {
      var a = segs[s];
      var y = LANE_Y + s * 14;
      var x = a.x + Math.sin(game.time.elapsed * 4 - s * 0.58) * s * 2;
      game.draw.circle(x, y, BODY_R * (1 - s / 12), C.bodyDark, 0.64);
      game.draw.circle(x, y, 6, C.body, 0.67);
    }
    game.draw.circle(bodyX, LANE_Y, 65, C.body, 0.17);
    game.draw.sprite(HEAD, headColors, bodyX, LANE_Y, 6, { anchor: 'center' });
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin');
      game.audio.melody([['A2', 1.5], ['E3', 1], ['B3', 0.75], ['G3', 1.5]],
        { tempo: 68, wave: 'sine', volume: 0.047, loop: true });
      state = S.PLAYING;
      initGame();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || finished || dragId !== null) return;
    dragId = id;
    targetX = Math.max(80, Math.min(W - 80, x));
    if (ready <= 0) {
      game.audio.tone(320, 0.16, { wave: 'sine', slide: 220, volume: 0.16 });
      game.fx.burst(bodyX, LANE_Y, { color: C.body, count: 6, speed: 120 });
    }
  });
  game.onMove(function(x, y, id) {
    if (state === S.PLAYING && !finished && id === dragId) targetX = Math.max(80, Math.min(W - 80, x));
  });
  game.onRelease(function(x, y, id) {
    if (id === dragId) dragId = null;
  });

  var demo = { t: 0, gx: W * 0.5, gy: LANE_Y, press: true };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.2;
    if (cyc < dt || demo.t <= dt) { initGame(); spawnT = 0; }
    targetX = W * (cyc < 0.92 ? 0.25 : 0.25 + 0.49 * Math.min(1, (cyc - 0.92) / 0.38));
    demo.gx = targetX; demo.gy = LANE_Y; demo.press = true;
    if (!finished) updatePlay(dt);
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (bodyX === undefined) initGame();
      bg();
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy + 52, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      txt('TAP TO START', W / 2, H * 0.92, 36, C.ink);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene();
      var scoreT = Math.floor(timeSurv * 10);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 46, ok ? C.good : C.bad);
      txt(scoreT, W / 2, H * 0.14, 30, C.gold);
      txt('BEST ' + Math.max(game.best || 0, ok ? scoreT : 0), W / 2, H * 0.18, 24, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.95, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var score = Math.floor(timeSurv * 10);
        if (ok) game.end.success(score, { survived: timeSurv.toFixed(1) });
        else game.end.failure({ survived: timeSurv.toFixed(1) });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      updatePlay(dt);
    }
    if (shake > 0) shake -= dt;

    bg();
    drawScene();

    txt(Math.floor(timeSurv * 10), W / 2, H * 0.06, 30, C.ink);
    var tbW = W - 120;
    var lowTime = (TIME_LIMIT - timeSurv) < 3 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, 150, tbW, 16, '#000000', 0.4);
    game.draw.rect(60, 150, tbW * Math.min(1, timeSurv / TIME_LIMIT), 16, lowTime ? C.gold : C.body);
    var notches = 5;
    for (var nI = 0; nI < notches; nI++) {
      var reached = timeSurv / TIME_LIMIT >= (nI + 1) / notches;
      game.draw.circle(80 + nI * 220, 190, 10, reached ? C.gold : '#0a3a5a');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
