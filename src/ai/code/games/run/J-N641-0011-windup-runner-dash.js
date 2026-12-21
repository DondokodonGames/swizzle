// J-N641-0011-windup-runner-dash.js
// ぜんまいランナー・ダッシュ — ぜんまい仕掛けの走者をぎりぎりまで巻き上げてから放ち、規定距離を走らせてタイムを競う
// 操作: 画面を長押ししてぜんまいを巻き上げ、ゲージが黄金帯に入ったところで指を離して走者を放つ
// 終わり: 放った走者が規定距離まで到達すれば成功。巻きすぎてゼンマイが壊れる/距離不足なら失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: windup_runner_dash
// 世界観: 機械仕掛け工房の見習い職人が、ぜんまい仕掛けの走者を絶妙な力加減で巻き上げて放ち、規定距離を走らせてタイムを競う
// 残るもの: 正誤(CLEAR/GAME OVER) + 到達距離とタイム
// スタイル: SKEUOMORPH
// @art-direction: metal

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // SKEUOMORPH: 木目・フェルト・光沢ボタン、gradientで厚みを作る質感
  var C = {
    bg: '#5a3a1e', bg2: '#3a2410', felt: '#8a4a2a', feltDark: '#5a2e14',
    gauge: '#c89050', gaugeGlow: '#ffd400', runner: '#d0a060', runnerDark: '#8a5a2a',
    good: '#3ad06a', bad: '#ff4d5e', gold: '#ffd400', ink: '#2a1a0a', white: '#fff3e0',
  };

  var GAME_TITLE = 'WINDUP DASH';
  var CHARGE_TIME = 1.6;
  var ZONE_LO = 0.68, ZONE_HI = 0.92;
  var TARGET_DIST = 100;
  var RUN_TIME = 4.5;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#1a0e04', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var RUNNER_A = ['....nnnn....','...nhhhn....','...nhennd...','...nnnn.....','..nnccnn....','.nhnccnnh...','...nccn.....','...nnnn.....','..nn..nn....','.dd....dd...'];
  var RUNNER_B = RUNNER_A.slice(0, 8).concat(['....nnn.....','...dd.dd....']);
  var PAL = { n: '#574855', h: '#d7ac76', e: '#f7e3b2', d: '#947282', c: '#78a3a0' };
  var phase, charge, runDist, runSpeed, runClock, halfCalled, broke, chargeId;
  var done, endWait, finished, ready, hitStop, shake;

  function bg() {
    game.draw.gradient(0, H, [[0, '#3f3045'], [0.50, '#a67867'], [1, '#382d40']]);
    for (var i = 0; i < 4; i++) {
      var x = 57 + i * 259;
      game.draw.rect(x, H * 0.24, 172, 240, '#684e5d');
      game.draw.rect(x + 9, H * 0.245, 154, 221, '#b88f81');
      game.draw.line(x + 86, H * 0.245, x + 86, H * 0.245 + 221, '#7c5c62', 10);
      game.draw.line(x + 12, H * 0.3, x + 159, H * 0.3, '#795a60', 10);
    }
    game.draw.rect(0, H * 0.661, W, 132, '#6e4b4c');
    game.draw.rect(0, H * 0.662, W, 15, '#c49a79');
    for (var tick = 0; tick <= 10; tick++) {
      var gx = W * (0.15 + 0.06 * tick);
      game.draw.line(gx, H * 0.679, gx, H * 0.7, '#d5a991', 4);
    }
    game.draw.line(W * 0.75, H * 0.648, W * 0.75, H * 0.508, '#d4ad89', 10);
    game.draw.rect(W * 0.75 + 4, H * 0.51, 89, 48, '#b36369');
    txt('100m', W * 0.819, H * 0.522, 27, C.white);
  }

  function drawRunner(frameA, x) {
    var bob = phase === 'run' && !done ? Math.abs(Math.sin(game.time.elapsed * 14)) * 14 : 0;
    var y = H * 0.605 - bob;
    game.draw.sprite(frameA || phase !== 'run' ? RUNNER_A : RUNNER_B, PAL, x, y, 22, { anchor: 'center' });
    var angle = phase === 'run' ? runClock * -12 : charge * 9;
    var kx = x - 89, ky = y - 8;
    game.draw.line(kx - Math.cos(angle) * 29, ky - Math.sin(angle) * 29, kx + Math.cos(angle) * 29, ky + Math.sin(angle) * 29, broke ? '#8e4f5b' : '#deb680', 10);
    game.draw.circle(kx, ky, 12, '#d8ab79');
  }

  function drawGauge(c) {
    var gx = W * 0.5, gy = H * 0.78, gw = W * 0.7, gh = 46;
    game.draw.rect(gx - gw / 2, gy, gw, gh, C.feltDark);
    game.draw.rect(gx - gw / 2 + ZONE_LO * gw, gy, (ZONE_HI - ZONE_LO) * gw, gh, C.gaugeGlow, 0.5);
    game.draw.rect(gx - gw / 2, gy, gw * Math.min(1, c), gh, C.gauge, 0.24);
    var hint = c > ZONE_HI ? '巻きすぎ' : c >= ZONE_LO ? '金の帯　いま離す' : '長押しでぜんまいを巻く';
    txt(hint, gx, gy - 45, 40, c >= ZONE_LO && c <= ZONE_HI ? C.gold : C.white);
    game.draw.rect(gx - gw / 2 + Math.min(1, c) * gw - 4, gy - 8, 8, gh + 16, C.white);
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    phase = 'charge';
    charge = 0; chargeId = null; ok = false; runDist = 0; runSpeed = 0; runClock = 0; halfCalled = false; broke = false;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0;
  }

  function startRun(fromCharge) {
    var inZone = fromCharge >= ZONE_LO && fromCharge <= ZONE_HI;
    runSpeed = (TARGET_DIST / RUN_TIME) * (inZone ? 0.55 + fromCharge * 1.05 : Math.min(0.94, 0.55 + fromCharge * 0.65));
    phase = 'run';
    if (inZone) {
      game.feedback.good(W / 2, H * 0.62, { text: 'GOOD', color: C.good });
      game.audio.play('se_powerup', 0.3);
      game.fx.popup('NICE', W / 2, H * 0.5, { color: C.gold, size: 32 });
    } else {
      game.audio.play('se_jump', 0.25);
    }
  }

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || done || ready > 0 || phase !== 'charge' || chargeId !== null) return;
    chargeId = id;
    game.audio.tone(285, 0.08, { wave: 'triangle', volume: 0.1 });
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || done || id !== chargeId || phase !== 'charge') return;
    chargeId = null;
    startRun(charge);
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.78, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.5;
    if (cyc < dt || demo.t <= dt) { initGame(); }
    if (phase === 'charge') {
      if (cyc < 1.4) { charge = Math.min(1, cyc / CHARGE_TIME); demo.press = true; }
      else if (!finished) { startRun(charge); demo.press = false; }
    } else if (phase === 'run') {
      runClock += dt;
      runDist += runSpeed * dt;
      if (runDist >= TARGET_DIST) { runDist = TARGET_DIST; }
      demo.press = false;
    }
    demo.gx = W * 0.5; demo.gy = H * 0.78;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (phase === undefined) initGame();
      stepDemo(dt);
      bg();
      drawRunner(Math.sin(demo.t * 10) > 0, W * (0.15 + 0.6 * Math.min(1, runDist / TARGET_DIST)));
      drawGauge(charge);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.09, 40, C.white);
      txt('BEST ' + (game.best > 0 ? Math.floor(game.best) + 'm' : '-'), W / 2, H * 0.13, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawRunner(true, W * (0.15 + 0.6 * Math.min(1, runDist / TARGET_DIST)));
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 44, ok ? C.good : C.bad);
      txt(Math.floor(runDist) + 'm' + ' / ' + TARGET_DIST + 'm', W / 2, H * 0.14, 26, C.gold);
      if (ok) txt(runClock.toFixed(1) + '秒', W / 2, H * 0.18, 31, C.white);
      else txt(broke ? 'ぜんまいが壊れた' : roundTimeLeft <= 0 ? '時間切れ' : 'あと' + Math.max(0, TARGET_DIST - Math.floor(runDist)) + 'm', W / 2, H * 0.18, 22, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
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
        if (ok) game.end.success(Math.floor(runDist), { distance: Math.floor(runDist), time: Number(runClock.toFixed(1)) });
        else game.end.failure({ distance: Math.floor(runDist) });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (phase === 'charge') {
        if (chargeId !== null) {
          var prev = charge;
          charge += dt / CHARGE_TIME;
          if (prev < ZONE_LO && charge >= ZONE_LO) game.audio.tone(790, 0.12, { wave: 'sine', volume: 0.12 });
          if (charge >= 1.15) {
            broke = true; ok = false; finished = true; hitStop = 0.4; shake = 0.35;
            game.feedback.bad(W / 2, H * 0.78, { text: 'MISS' });
            game.audio.play('se_break', 0.5);
            finish();
          }
        }
      } else if (phase === 'run') {
        runClock += dt;
        runDist += runSpeed * dt;
        if (!halfCalled && runDist >= TARGET_DIST * 0.5) {
          halfCalled = true;
          game.fx.popup('NICE', W / 2, H * 0.4, { color: C.gold, size: 30 });
          game.audio.play('se_milestone', 0.3);
        }
        if (runDist >= TARGET_DIST) {
          runDist = TARGET_DIST;
          ok = true; finished = true; hitStop = 0.25;
          game.feedback.good(W * 0.8, H * 0.62, { text: 'CLEAR', color: C.good });
          game.fx.burst(W * 0.8, H * 0.62, { color: C.gold, count: 20, speed: 400 });
          game.audio.play('se_success', 0.5);
          finish();
        } else if (runClock >= RUN_TIME) {
          ok = false; finished = true; hitStop = 0.3; shake = 0.2;
          game.feedback.bad(W * (0.15 + 0.6 * (runDist / TARGET_DIST)), H * 0.62, { text: 'MISS' });
          game.audio.play('se_bad', 0.4);
          finish();
        }
      }
    }
    if (shake > 0) shake -= dt;

    bg();
    var runnerX = W * (0.15 + 0.6 * Math.min(1, runDist / TARGET_DIST));
    drawRunner(Math.sin(game.time.elapsed * 12) > 0, runnerX);
    if (phase === 'charge') drawGauge(charge);

    txt(Math.floor(runDist) + 'm' + ' / ' + TARGET_DIST + 'm', W / 2, H * 0.06, 28, C.white);
    var barW = W - 120;
    var pct = Math.min(1, runDist / TARGET_DIST);
    game.draw.rect(60, 150, barW, 16, '#2a1a0a', 1);
    game.draw.rect(60, 150, barW * pct, 16, C.gold);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 54, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['A3', 0.2], ['C4', 0.2], ['E4', 0.2], ['A4', 0.4]], { tempo: 128, wave: 'triangle', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
