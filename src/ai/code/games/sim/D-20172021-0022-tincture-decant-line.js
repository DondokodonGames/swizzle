// D-20172021-0022-tincture-decant-line.js
// ティンクチャー・デキャントライン — 混ざった香油を注ぎ皿の目印いっぱいまで注ぎ、澄んだ色だけを瓶に残す
// 操作: 画面下を押し続けると瓶から香油が注ぎ皿に流れる。目印の線でぴったり指を離して止める
// 終わり: 3本とも目印の許容範囲内で止めれば成功。早すぎ/注ぎすぎ(線を越える)で失敗
// @mechanic: hold_charge
// @theme: tincture_decant_line
// 世界観: 香水工房の見習い調香師が、濁った香油の上澄みだけを注ぎ皿の目印いっぱいまで丁寧に注ぎ、瓶に澄んだ一色だけを残す
// 残るもの: 正誤(CLEAR/GAME OVER) + 澄ませた瓶の本数
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: パステル、白縁の丸い形
  var C = {
    bg: '#ffe9f2', bg2: '#ffd6e8', glass: '#ffffff', glassEdge: '#e3b8cf',
    dish: '#fff3f8', dishEdge: '#e3b8cf', mark: '#ff8fc0',
    good: '#4ad18f', bad: '#ff5d78', gold: '#ffb64a', ink: '#5a3048',
  };
  var TOP_COLORS = ['#b08cff', '#7ac8ff', '#ff9a6a'];
  var BASE_COLORS = ['#ffe38a', '#8affc4', '#ffb0e0'];

  var GAME_TITLE = 'DECANT LINE';
  var TIME_LIMIT = 14;
  var NEEDED = 3;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 1, y + 2, { size: sz, color: '#3a1c2c', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var BOTTLE_X = W * 0.32, BOTTLE_Y = H * 0.42, BOTTLE_W = 200, BOTTLE_H = 360;
  var DISH_X = W * 0.68, DISH_Y = H * 0.55, DISH_W = 260, DISH_H = 220;

  var round, targetFrac, pouredFrac, phase, wasPressing, done, endWait, finished, ready, hitStop, timeLeft, halfCalled, roundTimer, wasInBand;
  var ROUND_TIMEOUT = 3.5, MIN_FILL = 0.86;

  function bg() {
    game.draw.gradient(0, H, [[0, '#b9a2b4'], [0.49, '#eed1c6'], [1, '#bd8e9e']]);
    var shelfY = H * 0.27;
    for (var shelf = 0; shelf < 2; shelf++) {
      for (var jar = 0; jar < 9; jar++) {
        var x = 56 + jar * 118;
        var y = shelfY + shelf * 173;
        var h = 60 + (shelf + jar * 7) % 5 * 14;
        var hue = ['#995f82', '#769d9a', '#c38a63'][jar % 3];
        game.draw.rect(x + 14, y - h - 15, 28, 20, '#6c5060');
        game.draw.circle(x + 28, y - h + 18, 31, hue);
        game.draw.rect(x, y - h + 18, 56, h - 18, hue);
        game.draw.rect(x + 8, y - 42, 40, 20, '#e9d5c6', 0.8);
      }
      game.draw.line(21, shelfY + shelf * 173, W - 21, shelfY + shelf * 173, '#7f5a64', 18);
    }
    game.draw.gradient(H * 0.52, H, [[0, '#e4b9aa'], [1, '#80647e']]);
    for (var tile = 0; tile < 8; tile++) {
      game.draw.line(W * 0.17 + tile * 102, H * 0.52, tile * W / 7, H, '#a57982', 4);
    }
  }

  function newRound() {
    targetFrac = 0.35 + Math.random() * 0.4;
    pouredFrac = 0;
    phase = 'top'; // 'top' = contaminant draining, 'base' = pure liquid overflow
    roundTimer = ROUND_TIMEOUT; wasInBand = false;
  }

  function drawScene() {
    var idx = Math.min(round, NEEDED - 1);
    var topCol = TOP_COLORS[idx], baseCol = BASE_COLORS[idx];
    var bottom = DISH_Y + DISH_H / 2 - 10;
    var fluidHeight = DISH_H - 50;
    var ratio = pouredFrac / targetFrac;
    var aligned = ratio >= MIN_FILL && phase === 'top';
    var pouring = !done && (state === S.ATTRACT ? demo.press : wasPressing);
    var neckX = BOTTLE_X + (pouring ? 110 : 0), neckY = BOTTLE_Y - BOTTLE_H / 2 - 24 + (pouring ? 65 : 0);
    game.draw.circle(BOTTLE_X, BOTTLE_Y - BOTTLE_H / 2 + 53, BOTTLE_W / 2, '#ecd5d8');
    game.draw.rect(BOTTLE_X - BOTTLE_W / 2, BOTTLE_Y - BOTTLE_H / 2 + 54, BOTTLE_W, BOTTLE_H - 54, '#dfbac7');
    game.draw.rect(BOTTLE_X - BOTTLE_W / 2 + 10, BOTTLE_Y - BOTTLE_H / 2 + 57, BOTTLE_W - 20, BOTTLE_H - 67, '#fff2e9');
    game.draw.line(BOTTLE_X, BOTTLE_Y - BOTTLE_H / 2 + 42, neckX, neckY, '#ffe6d9', 53);
    game.draw.line(neckX - 29, neckY, neckX + 29, neckY, '#95677d', 14);
    var baseH = Math.max(0, (1 - Math.max(targetFrac, pouredFrac)) * (BOTTLE_H - 88));
    var topH = Math.max(0, targetFrac - pouredFrac) * (BOTTLE_H - 88);
    var sourceBottom = BOTTLE_Y + BOTTLE_H / 2 - 12;
    game.draw.rect(BOTTLE_X - 87, sourceBottom - baseH, 174, baseH, baseCol);
    game.draw.rect(BOTTLE_X - 87, sourceBottom - baseH - topH, 174, topH, topCol);
    game.draw.line(BOTTLE_X - 66, sourceBottom - 13, BOTTLE_X - 66, sourceBottom - 235, '#fffaf2', 7);
    game.draw.rect(BOTTLE_X - 61, sourceBottom - 118, 122, 67, '#f6e6d3', 0.88);
    game.draw.line(BOTTLE_X - 37, sourceBottom - 85, BOTTLE_X + 37, sourceBottom - 85, '#b28190', 5);

    var left = DISH_X - DISH_W / 2, right = DISH_X + DISH_W / 2;
    game.draw.rect(left, DISH_Y - DISH_H / 2, DISH_W, DISH_H, '#ad8093');
    game.draw.rect(left + 9, DISH_Y - DISH_H / 2 + 9, DISH_W - 18, DISH_H - 18, '#fff1e7');
    var fillH = Math.min(1.16, ratio) * fluidHeight;
    game.draw.rect(left + 12, bottom - fillH, DISH_W - 24, fillH, phase === 'base' ? baseCol : topCol);
    game.draw.rect(left + 1, bottom - fluidHeight, DISH_W - 2, fluidHeight * (1 - MIN_FILL), '#429468', 0.28);
    game.draw.line(left - 16, bottom - fluidHeight, right + 16, bottom - fluidHeight, aligned ? '#2b7958' : '#955d77', 7);
    if (pouring) {
      var color = phase === 'base' ? baseCol : topCol;
      var endY = bottom - fillH;
      var bendX = neckX + (DISH_X - neckX) * 0.68;
      game.draw.line(neckX, neckY + 8, bendX, neckY + 65, color, 14);
      game.draw.line(bendX, neckY + 65, DISH_X, endY, color, 12);
      game.draw.circle(DISH_X, endY, 18 + Math.sin(game.time.elapsed * 31) * 5, '#fff7e8', 0.5);
    }
    if (!done && state !== S.RESULT) {
      var cue = phase === 'base' ? '注ぎすぎ！' : aligned ? 'いま離す！' : '長押しして、液面を緑の帯へ';
      txt(cue, W / 2, H * 0.75, 45, aligned ? '#caffd1' : '#fff6eb');
    }
  }

  function initGame() {
    round = 0; halfCalled = false;
    newRound();
    done = false; endWait = 0; finished = false; ready = 0.8; hitStop = 0; wasInBand = false;
    timeLeft = TIME_LIMIT; wasPressing = false;
  }

  function updatePour(dt) {
    if (ready > 0 || finished) return;
    var pressing = game.input.pressing;
    if (pressing && !wasPressing) game.audio.play('se_tap', 0.1);
    if (pressing) {
      pouredFrac += dt * (targetFrac / 1.1);
      var aligned = pouredFrac >= targetFrac * MIN_FILL && pouredFrac <= targetFrac;
      if (aligned && !wasInBand) game.audio.tone('F6', 0.12, { wave: 'triangle', volume: 0.14 });
      wasInBand = aligned;
      if (pouredFrac > targetFrac && phase === 'top') {
        phase = 'base';
      }
      if (phase === 'base' && pouredFrac > targetFrac * 1.18) {
        finished = true; ok = false; hitStop = 0.3;
        game.feedback.bad(DISH_X, DISH_Y, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        finish();
      }
    } else if (wasPressing) {
      // released
      if (pouredFrac >= targetFrac * MIN_FILL && phase === 'top') {
        round++;
        game.feedback.good(DISH_X, DISH_Y, { text: 'GOOD', color: C.good });
        game.audio.play('se_powerup', 0.35);
        if (round === Math.ceil(NEEDED / 2) && !halfCalled) {
          halfCalled = true;
          game.fx.popup('NICE', DISH_X, DISH_Y - 160, { color: C.gold, size: 34 });
          game.audio.play('se_milestone', 0.3);
        }
        if (round >= NEEDED) {
          finished = true; ok = true; hitStop = 0.3;
          game.feedback.good(DISH_X, DISH_Y, { text: 'CLEAR', color: C.good });
          game.fx.burst(DISH_X, DISH_Y, { color: C.gold, count: 22, speed: 400 });
          game.audio.play('se_success', 0.5);
          finish();
        } else {
          newRound();
        }
      } else {
        finished = true; ok = false; hitStop = 0.3;
        game.feedback.bad(DISH_X, DISH_Y, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        finish();
      }
    }
    wasPressing = pressing;
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.86, press: false, resolved: false };
  function resetDemo() { initGame(); demo.resolved = false; }
  var DEMO_CYCLE = 1.6, DEMO_POUR = 1.05;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYCLE;
    if (cyc < dt || demo.t <= dt) resetDemo();
    if (cyc < DEMO_POUR) {
      demo.gx = DISH_X; demo.gy = H * 0.86;
      demo.press = true;
      pouredFrac = (cyc / DEMO_POUR) * targetFrac;
    } else {
      // ゆっくり円を描いて次のポーズへ戻る(常時わずかに動かし続ける = attract死角対策)
      var t2 = (cyc - DEMO_POUR) / (DEMO_CYCLE - DEMO_POUR);
      demo.gx = DISH_X + Math.cos(t2 * Math.PI * 2) * 26;
      demo.gy = H * 0.86 + Math.sin(t2 * Math.PI * 2) * 18;
      demo.press = false;
      if (!demo.resolved) {
        demo.resolved = true;
        game.feedback.good(DISH_X, DISH_Y, { text: 'GOOD', color: C.good });
      }
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (targetFrac === undefined) initGame();
      stepDemo(dt);
      bg();
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 26, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 44, ok ? C.good : C.bad);
      txt(round + ' / ' + NEEDED, W / 2, H * 0.13, 26, C.gold);
      if (!ok) txt('あと' + (NEEDED - round) + '本!', W / 2, H * 0.17, 22, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(round, { bottles: round, total: NEEDED });
        else game.end.failure({ bottles: round, total: NEEDED });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      timeLeft -= dt;
      updatePour(dt);
      if (!finished) {
        roundTimer -= dt;
        if (roundTimer <= 0) {
          finished = true; ok = false; hitStop = 0.3;
          game.feedback.bad(DISH_X, DISH_Y, { text: 'MISS' });
          game.audio.play('se_bad', 0.4);
          finish();
        }
      }
      if (!finished && timeLeft <= 0) {
        timeLeft = 0; finished = true; ok = false; hitStop = 0.3;
        game.feedback.bad(DISH_X, DISH_Y, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        finish();
      }
    }

    bg();
    drawScene();

    txt(round + ' / ' + NEEDED, W / 2, H * 0.06, 28, C.ink);
    var tbW = W - 120;
    var lowTime = timeLeft < 3 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, 150, tbW, 16, C.dishEdge, 1);
    game.draw.rect(60, 150, tbW * Math.max(0, timeLeft / TIME_LIMIT), 16, lowTime ? C.bad : C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 52, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['F4', 0.3], ['A4', 0.3], ['C5', 0.3], ['F5', 0.5]], { tempo: 110, wave: 'sine', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
