// J-N641-0003-festival-limbo-duck.js
// 祭り度胸試しの限界くぐり — 徐々に下がってくる横木に触れないよう指でかがませ耐えた時間を競う
// 操作: 画面をホールドすると踊り子がかがむ。横木が低い間はホールドし続け、上がったら離して息を整える
// 終わり: 目標時間ぴったり耐えれば成功。早く離したり、長押しし続けて息が切れたりして横木に触れると失敗
// @mechanic: dodge
// @theme: festival_limbo_duck
// 世界観: 夏祭りの度胸試しに挑む踊り子が、じわじわ下がってくる横木にかがんでくぐり抜け、耐え抜いた時間を競う
// 残るもの: 正誤(CLEAR/GAME OVER) + 耐えた秒数
// スタイル: 2000s ARCADE POP
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s ARCADE POP: 原色+白縁、光の柱、祝祭演出
  var C = {
    bg: '#ff6a3a', bg2: '#ff2f6e', pole: '#ffffff', poleD: '#ffd400',
    bar: '#3ac0ff', barD: '#1a80c0', dancer: '#ffd400', dancerD: '#d89a00',
    good: '#39e07a', badc: '#ff2f4e', gold: '#ffffff', ink: '#2a0a1a',
  };

  var GAME_TITLE = 'LIMBO DUCK';
  var GOAL_TIME = 17;
  var BAR_X = W * 0.5;
  var BAR_HIGH_Y = H * 0.40;
  var BAR_LOW_Y = H * 0.72;
  var CYCLE = 2.3;
  var LOW_ZONE = 0.62;
  var HEAD_Y = H * 0.798 - 255;
  var BREATH = 1.52;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 1, y + 2, { size: sz, color: '#1a0006', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var STAND = ['....hhhh....','...hhhhhh...','...hsssh....','....sks.....','....sss.....','...rrrrr....','..rrrrrrr...','..srrwrrs...','...bbbbbb...','...bb.bb....','..cc...cc...'];
  var DUCK = ['...hhhh.....','..hsssh.....','...sksrrr...','....srrrrss.','.....bbbb...','....cc..cc..'];
  var COSTUME = { h: '#4a2e44', s: '#e7a780', k: '#38263c', r: '#ce6657', w: '#f2d4ac', b: '#3c536a', c: '#f1e1bf' };

  function bg(t) {
    game.draw.gradient(0, H, [[0, '#3d3153'], [0.57, '#a26069'], [1, '#372d4b']]);
    for (var i = 0; i < 10; i++) {
      var x = i * W / 9;
      var y = H * 0.27 + Math.sin(i * Math.PI / 9) * 76;
      game.draw.circle(x, y + 24, 35, '#f8b778', 0.20);
      game.draw.rect(x - 16, y, 32, 54, '#d18b65');
      game.draw.rect(x - 8, y + 7, 16, 40, '#f6c088');
    }
    for (var c = 0; c < 14; c++) {
      var px = c * W / 13, py = H * 0.58 + (c * 31 % 51) + Math.sin(t * 2 + c) * 6;
      game.draw.circle(px, py, 24, '#5c405a');
      game.draw.circle(px, py + 49, 39, '#5c405a');
    }
    game.draw.rect(0, H * 0.793, W, H * 0.207, '#795161');
    for (var board = 0; board < 6; board++) {
      game.draw.line(0, H * 0.797 + board * board * 13, W, H * 0.797 + board * board * 13, '#a47274', 4);
    }
  }

  function barYAt(elapsed) {
    var ph = (elapsed % CYCLE) / CYCLE;
    // ease down then hold then up
    var y;
    if (ph < LOW_ZONE) {
      var t = ph / LOW_ZONE;
      y = BAR_HIGH_Y + (BAR_LOW_Y - BAR_HIGH_Y) * Math.min(1, t * 1.6);
    } else {
      var t2 = (ph - LOW_ZONE) / (1 - LOW_ZONE);
      y = BAR_LOW_Y - (BAR_LOW_Y - BAR_HIGH_Y) * t2;
    }
    return y;
  }
  function dangerAt(elapsed) {
    return barYAt(elapsed) + 10 >= HEAD_Y;
  }
  function warnAt(elapsed) {
    return !dangerAt(elapsed) && dangerAt(elapsed + 0.21);
  }

  function drawScene(barY, ducking, warn) {
    var danger = barY + 10 >= HEAD_Y;
    for (var side = -1; side <= 1; side += 2) {
      var x = BAR_X + side * W * 0.34;
      game.draw.rect(x - 18, H * 0.35, 36, H * 0.45, '#755560');
      game.draw.rect(x - 14, H * 0.35, 8, H * 0.45, '#cc9d88');
      for (var mark = 0; mark < 8; mark++) game.draw.rect(x - 15, H * 0.4 + mark * 87, 27, 6, '#4f3e57');
    }
    var floor = H * 0.798;
    game.draw.sprite(ducking ? DUCK : STAND, COSTUME, BAR_X, floor - (ducking ? 57 : 133), ducking ? 19 : 24, { anchor: 'center' });
    var col = danger ? '#df776d' : warn ? '#ffd18f' : '#acd9d3';
    game.draw.rect(W * 0.16, barY - 11, W * 0.68, 22, '#413245');
    game.draw.rect(W * 0.16 + 10, barY - 7, W * 0.68 - 20, 12, col);
    game.draw.circle(W * 0.16, barY, 15, '#d6a57d');
    game.draw.circle(W * 0.84, barY, 15, '#d6a57d');
    if (!done) {
      var prompt = danger ? '長押しでかがむ' : warn ? '棒が下がる　長押し' : ducking ? '棒が上がった　指を離す' : '棒が高い間は待つ';
      game.draw.rect(W * 0.13, H * 0.838, W * 0.74, 105, '#3d3047');
      txt(prompt, BAR_X, H * 0.864, 43, col);
      game.draw.rect(W * 0.2, H * 0.884, W * 0.6, 8, '#684d61');
      game.draw.rect(W * 0.2, H * 0.884, W * 0.6 * breath / BREATH, 8, '#c8e3c7');
    }
  }

  var elapsed, ducking, survived, milestoneCalled, breath, duckId;
  var done, endWait, finished, ready, hitStop, shake;

  function initGame() {
    elapsed = 0; ducking = false; survived = 0; milestoneCalled = false; breath = BREATH; duckId = null; ok = false;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0;
  }

  function setDuck(v) {
    if (finished || ready > 0) return;
    if (v === ducking) return;
    ducking = v;
    if (state === S.PLAYING) game.audio.tone(v ? 310 : 420, 0.11, { wave: 'triangle', volume: 0.10 });
  }

  function checkContact() {
    var barY = barYAt(elapsed);
    var danger = dangerAt(elapsed);
    if (danger && !ducking) {
      shake = 0.25; hitStop = 0.3; finished = true; ok = false;
      game.feedback.bad(W * 0.5, barY, { text: '棒に触れた' });
      game.audio.play('se_failure', 0.5);
      finish();
    }
  }

  function winRun() {
    if (finished) return;
    survived = GOAL_TIME;
    finished = true; ok = true; hitStop = 0.15;
    game.fx.burst(W * 0.5, H * 0.7, { color: C.gold, count: 24, speed: 400 });
    game.audio.play('se_success', 0.5);
    finish();
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || finished || duckId !== null || breath <= 0) return;
    duckId = id;
    setDuck(true);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== duckId) return;
    duckId = null;
    setDuck(false);
  });

  function updateBreath(dt) {
    breath = Math.max(0, Math.min(BREATH, breath + dt * (ducking ? -1 : 3.2)));
    if (ducking && breath <= 0) setDuck(false);
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 6.4;
    if (cyc < dt || demo.t <= dt) { initGame(); ready = 0; }
    elapsed += dt;
    var danger = dangerAt(elapsed);
    var wantDuck = danger || warnAt(elapsed);
    if (wantDuck !== ducking) setDuck(wantDuck);
    demo.press = ducking;
    updateBreath(dt);
    if (!finished) {
      checkContact();
      survived += dt;
      if (survived >= GOAL_TIME) winRun();
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (elapsed === undefined) initGame();
      stepDemo(dt);
      bg(game.time.elapsed);
      drawScene(barYAt(elapsed), ducking, warnAt(elapsed));
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.09, 38, C.ink);
      var bestTenths = game.best;
      txt('BEST ' + (bestTenths > 0 ? (bestTenths / 10).toFixed(1) + 's' : '-'), W / 2, H * 0.13, 22, '#ffffff');
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, '#ffffff');
      else txt('TAP TO START', W / 2, H * 0.94, 28, C.ink);
      return;
    }

    if (state === S.RESULT) {
      bg(game.time.elapsed);
      drawScene(barYAt(elapsed), ducking, false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 44, ok ? C.good : C.badc);
      txt(survived.toFixed(1) + 's', W / 2, H * 0.14, 30, '#ffffff');
      if (!ok) txt('あと' + Math.max(0, (GOAL_TIME - survived)).toFixed(1) + '秒!', W / 2, H * 0.18, 24, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(Math.round(survived * 10), { survived: survived.toFixed(1) });
        else game.end.failure({ survived: survived.toFixed(1) });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      var wasWarning = warnAt(elapsed);
      elapsed += dt;
      if (!wasWarning && warnAt(elapsed)) game.audio.tone(625, 0.14, { wave: 'sine', volume: 0.11 });
      updateBreath(dt);
      checkContact();
      if (!finished) {
        survived += dt;
        if (!milestoneCalled && survived >= GOAL_TIME * 0.5) {
          milestoneCalled = true;
          game.fx.popup('NICE', W * 0.5, H * 0.3, { color: '#ffffff', size: 32 });
          game.audio.play('se_milestone', 0.3);
        }
        if (survived >= GOAL_TIME) winRun();
      }
    }
    if (shake > 0) shake -= dt;

    bg(game.time.elapsed);
    drawScene(barYAt(elapsed), ducking, warnAt(elapsed));

    txt(survived.toFixed(1) + ' / ' + GOAL_TIME.toFixed(1) + 's', W / 2, H * 0.06, 30, '#ffffff');
    var tbW = W - 120;
    game.draw.rect(60, 150, tbW, 16, '#ffffff', 0.3);
    game.draw.rect(60, 150, tbW * Math.min(1, survived / GOAL_TIME), 16, C.good);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, '#ffffff');
  });

  game.onStart(function() {
    game.audio.melody([['A4', 0.2], ['C5', 0.2], ['E5', 0.2], ['A5', 0.4]], { tempo: 150, wave: 'square', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
