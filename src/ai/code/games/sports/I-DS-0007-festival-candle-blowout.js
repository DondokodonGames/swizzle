// I-DS-0007-festival-candle-blowout.js
// フェスティバルキャンドルブロウ — 指を長押しして息を溜め、離した勢いで並んだ灯りを吹き消す
// 操作: 画面を長押しして息ゲージを溜め、離すと溜めた強さぶん遠くまで息が届いて灯りを吹き消す
// 終わり: 制限時間内に灯り3つを全て吹き消せば成功。時間切れなら失敗
// @mechanic: hold_charge
// @theme: festival_candle_blowout_stall
// 世界観: 縁日の出店。挑戦者が息を溜めて一気に吹き放ち、遠くの灯りほど強い一息でまとめて消す腕試し
// 残るもの: 正誤(CLEAR/GAME OVER) + 消せた灯りの数
// スタイル: 90s 16bit
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 背景2〜3層、大きめキャラ、暗色輪郭+ハイライト
  var C = {
    sky: '#2a1840', sky2: '#120a24', hillFar: '#3a2458', hillNear: '#221238',
    stall: '#7a4a2a', stallDark: '#4a2c18', flame: '#ffb020', flameCore: '#fff2a0',
    wick: '#5a4030', gust: '#bfe8ff', good: '#4dff8a', bad: '#ff4d5e',
    gold: '#ffd400', white: '#f4ecff', ink: '#0a0614',
  };

  var GAME_TITLE = 'CANDLE BLOW';
  var DUR = 12;
  var CHARGE_TIME = 1.1;
  var MOUTH_X = W * 0.5, MOUTH_Y = H * 0.86;
  var MAX_REACH = H * 0.60;
  var CANDLES = [
    { x: W * 0.30, y: H * 0.62 },
    { x: W * 0.70, y: H * 0.46 },
    { x: W * 0.50, y: H * 0.28 },
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var charge, holding, out, lit, timeLeft, milestoneShown, gustAnim;
  var done, endWait, finished, ready, pressId, gustReach, fullCue;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PERFORMER = [
    '....hhhh....', '...hhhhhh...', '..hhsssshh..', '..hsseeesh..',
    '..hssssssh..', '...ssooss...', '...sssss....', '..jjssssjj..',
    '.jjjjjjjjjj.', 'jjwjwjjwjwjj', 'jjwjwjjwjwjj', 'jjjjjbbjjjjj'
  ];
  var COSTUME = { h: '#23142b', s: '#f2ab78', o: '#77334e', e: '#421c32', j: '#253d78', w: '#acc8fe', b: '#f4b75c' };

  function bg() {
    game.draw.gradient(0, H, [[0, C.sky], [1, C.sky2]]);
    for (var i = 0; i < 34; i++) {
      game.draw.circle((i * 167 + 77) % W, H * 0.14 + (i * 53) % (H * 0.54), 2 + i % 3, '#e4c8ff', 0.45);
    }
    for (var side = 0; side < 2; side++) {
      var x = side ? W - 65 : 65;
      game.draw.rect(x - 16, H * 0.19, 32, H * 0.66, '#7a373c');
      for (var row = 0; row < 5; row++) {
        var y = H * (0.19 + row * 0.12);
        game.draw.circle(x, y, 47, '#ef6b4c', 0.13);
        game.draw.circle(x, y, 25, '#a83d45');
        game.draw.circle(x, y - 3, 17, '#ffc37b');
        game.draw.line(x - 19, y, x + 19, y, '#ac4650', 3);
      }
    }
    for (var plank = 0; plank < 15; plank++) {
      var y = H * 0.23 + plank * H * 0.047;
      var half = W * (0.16 + plank * 0.02);
      game.draw.rect(W / 2 - half, y, half * 2, H * 0.046, plank % 2 ? '#43283b' : '#533241');
      game.draw.line(W / 2 - half, y, W / 2 + half, y, '#754753', 3);
    }
  }

  function drawCandle(c, isOut) {
    var t = game.time.elapsed;
    var sway = Math.sin(t * 14 + c.x) * 5;
    var target = !isOut && charge * MAX_REACH >= MOUTH_Y - c.y;
    game.draw.line(c.x - 52, c.y + 76, c.x + 52, c.y + 76, '#a4684b', 11);
    game.draw.rect(c.x - 28, c.y, 56, 72, '#c98561');
    game.draw.rect(c.x - 20, c.y, 34, 66, '#f6cf9e');
    game.draw.rect(c.x - 24, c.y, 8, 44, '#fae5c7');
    game.draw.line(c.x, c.y, c.x, c.y - 15, C.wick, 6);
    if (!isOut) {
      game.draw.circle(c.x, c.y - 29, 72, C.flame, target ? 0.28 : 0.12);
      game.draw.line(c.x, c.y - 12, c.x + sway, c.y - 49, '#ff7842', 26);
      game.draw.circle(c.x + sway * 0.6, c.y - 23, 14, C.flameCore);
      if (target) txt('▼', c.x, c.y - 88, 33, C.good);
    } else if (gustAnim > 0) {
      game.draw.circle(c.x + (1 - gustAnim) * 44, c.y - 24 - (1 - gustAnim) * 80, 11, '#c9bbd1', gustAnim * 0.7);
    }
  }

  function drawPerformer() {
    game.draw.sprite(PERFORMER, COSTUME, MOUTH_X, H * 0.92, 23, { anchor: 'center' });
    if (gustAnim <= 0 || gustReach <= 0) return;
    var progress = Math.min(1, (1 - gustAnim) * 3);
    for (var i = 0; i < 15; i++) {
      var travel = progress * i / 15;
      var x = MOUTH_X + Math.sin(i * 2.4) * travel * W * 0.28;
      var y = MOUTH_Y - gustReach * travel;
      game.draw.circle(x, y, 9 + i % 4 * 4, C.gust, gustAnim * (0.7 - travel * 0.4));
    }
  }

  function drawCharge() {
    var x = W * 0.22, y = H * 0.77, width = W * 0.56;
    game.draw.rect(x, y, width, 30, C.ink, 0.85);
    game.draw.rect(x + 5, y + 5, (width - 10) * charge, 20, C.gust);
    for (var i = 0; i < CANDLES.length; i++) {
      var mark = x + width * (MOUTH_Y - CANDLES[i].y) / MAX_REACH;
      game.draw.line(mark, y - 5, mark, y + 35, out[i] ? '#72627f' : C.gold, 6);
    }
    if (!finished) txt(charge >= (MOUTH_Y - CANDLES[2].y) / MAX_REACH ? '離して吹く！' : '長押しで息をためる', W / 2, y - 33, 41, C.white);
  }

  function initGame() {
    charge = 0; holding = false; out = [false, false, false];
    lit = 0; timeLeft = DUR; milestoneShown = false; gustAnim = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; gustReach = 0; pressId = null; fullCue = false;
  }

  function doBlow() {
    var reach = charge * MAX_REACH;
    gustReach = reach;
    gustAnim = 1;
    if (state === S.PLAYING) game.audio.play('se_jump', 0.22);
    var hitAny = false;
    for (var i = 0; i < CANDLES.length; i++) {
      if (out[i]) continue;
      var dist = MOUTH_Y - CANDLES[i].y;
      if (reach >= dist) {
        out[i] = true; lit++;
        hitAny = true;
        game.feedback.good(CANDLES[i].x, CANDLES[i].y - 20, { text: lit + '/' + CANDLES.length, color: C.good });
        game.fx.burst(CANDLES[i].x, CANDLES[i].y - 20, { color: C.gold, count: 12, speed: 300 });
        game.audio.play('se_break', 0.35);
        if (!milestoneShown && lit >= Math.ceil(CANDLES.length / 2)) {
          milestoneShown = true;
          game.fx.popup('HALFWAY!', W / 2, H * 0.2, { color: C.gold, size: 36 });
          game.audio.play('se_milestone', 0.4);
        }
      }
    }
    if (!hitAny) {
      game.feedback.bad(MOUTH_X, MOUTH_Y - 60, { text: null, shake: false });
    } else {
      game.audio.play('se_powerup', 0.3);
    }
    if (state === S.PLAYING && lit >= CANDLES.length) { ok = true; finished = true; finish(); }
  }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || finished || holding) return;
    pressId = id;
    fullCue = false;
    holding = true;
    game.audio.play('se_tap', 0.08);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !holding || finished || id !== pressId) return;
    holding = false;
    doBlow();
    charge = 0;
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

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (out === undefined) initGame();
      bg();
      stepDemo(dt);
      for (var i = 0; i < CANDLES.length; i++) drawCandle(CANDLES[i], out[i]);
      if (gustAnim > 0) gustAnim = Math.max(0, gustAnim - dt * 1.6);
      drawPerformer();
      drawCharge();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.98, 34, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.98, 24, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      for (var j = 0; j < CANDLES.length; j++) drawCandle(CANDLES[j], out[j]);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 46, ok ? C.good : C.bad);
      txt(lit + ' / ' + CANDLES.length, W / 2, H * 0.12, 30, C.gold);
      if (!ok) txt('あと' + (CANDLES.length - lit) + '個!', W / 2, H * 0.16, 24, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.98, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(lit, { lit: lit, total: CANDLES.length }); else game.end.failure({ lit: lit, total: CANDLES.length });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      timeLeft -= dt;
      if (holding) {
        charge = Math.min(1, charge + dt / CHARGE_TIME);
        if (!fullCue && charge * MAX_REACH >= MOUTH_Y - CANDLES[2].y) {
          fullCue = true;
          game.audio.tone('A5', 0.13, { wave: 'triangle', volume: 0.16 });
        }
      }
      if (timeLeft <= 0) {
        ok = false; finished = true; holding = false;
        game.feedback.bad(MOUTH_X, MOUTH_Y - 100, { text: 'MISS' });
        finish();
      }
    }
    if (gustAnim > 0) gustAnim -= dt * 1.6;

    bg();
    for (var k = 0; k < CANDLES.length; k++) drawCandle(CANDLES[k], out[k]);
    drawPerformer();
    drawCharge();

    txt(lit + ' / ' + CANDLES.length, W / 2, H * 0.06, 43, C.white);
    game.draw.rect(W * 0.19, H * 0.12, W * 0.62, 14, '#543958');
    game.draw.rect(W * 0.19, H * 0.12, W * 0.62 * Math.max(0, timeLeft / DUR), 14, timeLeft < 3 ? C.bad : C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.46, 56, C.gold);
  });

  var demo = { t: 0, gx: MOUTH_X, gy: MOUTH_Y, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.4;
    if (cyc < dt || demo.t <= dt) { out = [false, false, false]; lit = 0; milestoneShown = false; charge = 0; gustAnim = 0; }
    if (cyc < 1.6) {
      charge = Math.min(1, cyc / 1.4);
      demo.press = true;
    } else if (cyc < 1.7) {
      demo.press = false;
      if (charge > 0.05) { doBlow(); charge = 0; }
    } else {
      demo.press = false;
    }
    demo.gx = MOUTH_X; demo.gy = MOUTH_Y;
  }

  game.onStart(function() {
    game.audio.melody([['D4', 0.25], ['F4', 0.25], ['A4', 0.25], ['D5', 0.5]], { tempo: 120, wave: 'triangle', volume: 0.06, loop: true, bass: [['D3', 1], ['A2', 1]] });
    state = S.ATTRACT;
    initGame();
  });
})(game);
