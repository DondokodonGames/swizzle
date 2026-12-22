// D-20222026-0052-forge-cooldown-temper.js
// フォージクールダウンテンパー — 熱ゲージが白く光った瞬間だけ叩いて装備を鍛え上げる
// 操作: 熱ゲージが冷めて再び白く光るまで待ち、光った瞬間だけタップして打つ。連打は無効
// 終わり: 規定回数を正しいタイミングで打てば成功。冷めている間に叩く/時間切れで失敗
// @mechanic: cooldown_tap
// @theme: forge_cooldown_temper
// 世界観: 遠征前の野営鍛冶場を任された鍛冶見習いが、焼き戻しの白熱が戻る一瞬だけを狙って装備を打ち鍛える
// 残るもの: 正誤(CLEAR/GAME OVER) + 打ち込めた回数
// スタイル: 8bit HOME
// @art-direction: fabric

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HOME: 濃いめの原色4色、粗いピクセル陰影
  var C = {
    bg: '#241414', bg2: '#140a0a', gauge: '#3a2020', gaugeCold: '#7a3a2a', gaugeHot: '#ffe23f',
    good: '#3fd67a', bad: '#ff4d5e', gold: '#ffd23f', ink: '#f5e8de',
  };

  var GAME_TITLE = 'FORGE TEMPER';
  var TIME_LIMIT = 13;
  var NEED = 6;
  var COOLDOWN = 1.3;
  var HOT_WINDOW = 0.35;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 1, y + 2, { size: sz, color: '#000000', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var SMITH_SPRITE = [
    '....hhhh....', '...hhhhhh...', '...hssss....', '...hskss....',
    '....sss.....', '...rrraag...', '..rrraaaag..', '..sraaaaa...',
    '..ssaaaaa...', '...bbbbb....', '...bb.bb....', '..bbb.bbb...'
  ];
  var SMITH_PAL = { h: '#422c35', s: '#e0a57e', k: '#291e28', r: '#9f523c', a: '#cbc0a5', g: '#d69c61', b: '#273345' };

  function bg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, '#1e2037'], [0.56, '#583440'], [1, '#1d1d30']]);
    game.draw.line(40, H * 0.56, W * 0.48, H * 0.21, '#b37b60', 14);
    game.draw.line(W * 0.48, H * 0.21, W - 48, H * 0.49, '#b37b60', 14);
    game.draw.line(100, H * 0.52, 100, H * 0.74, '#6e4b47', 23);
    game.draw.line(W - 106, H * 0.47, W - 106, H * 0.74, '#6e4b47', 23);
    game.draw.rect(0, H * 0.73, W, H * 0.27, '#302635');
    for (var row = 0; row < 4; row++) {
      for (var brick = 0; brick < 4; brick++) {
        var x = W * 0.66 + brick * 63 + row % 2 * 18, y = H * 0.56 + row * 61;
        game.draw.rect(x, y, 58, 53, row % 2 ? '#744a48' : '#8a534a');
      }
    }
    game.draw.rect(W * 0.70, H * 0.62, 181, 113, '#311e29');
    for (var coal = 0; coal < 6; coal++) {
      var cx = W * 0.71 + coal * 28, cy = H * 0.67 + Math.sin(t * 8 + coal) * 12;
      game.draw.circle(cx, cy, 20, '#f18246', 0.62);
      game.draw.circle(cx + 5, cy + 6, 11, '#f6c16e', 0.74);
    }
  }

  var hits, timeLeft, done, endWait, finished, ready, cd, swing, reason;

  function initGame() {
    hits = 0; timeLeft = TIME_LIMIT; cd = COOLDOWN;
    done = false; endWait = 0; finished = false;
    ready = 0.8; swing = 0; reason = ''; ok = false;
  }

  function isHot() { return cd <= HOT_WINDOW && cd > 0; }

  function drawScene() {
    var hot = isHot();
    var y = H * 0.61, x = W * 0.51;
    var heated = hot ? '#fff2c8' : cd > 0 ? '#c05e43' : '#665767';
    if (hot) game.draw.circle(x, y - 28, 135, '#ffd585', 0.13);
    game.draw.rect(x - 143, y - 21, 286, 44, '#a5a4ae');
    game.draw.rect(x - 93, y + 22, 186, 34, '#726d7e');
    game.draw.rect(x - 47, y + 56, 94, 48, '#535365');
    game.draw.rect(x - 104, y + 101, 208, 28, '#302b39');
    game.draw.rect(x - 84, y - 40, 168, 24, heated);
    game.draw.rect(x - 77, y - 48, 154, 8, hot ? '#fffdf1' : '#cf8c64');
    var sx = W * 0.27, sy = y - 65;
    game.draw.sprite(SMITH_SPRITE, SMITH_PAL, sx, sy, 20, { anchor: 'center' });
    var strike = swing > 0 ? Math.sin(swing / 0.30 * Math.PI) : 0;
    var hx = sx + 125 + strike * 98, hy = sy - 178 + strike * 196;
    game.draw.line(sx + 77, sy - 22, hx, hy, '#a77859', 18);
    game.draw.rect(hx - 42, hy - 16, 84, 32, '#c1bec2');
    game.draw.rect(hx - 42, hy - 16, 84, 6, '#eee3ce');

    if (!done) {
      var label = ready > 0 ? '白熱したらタップ' : hot ? 'いま叩く' : cd <= 0 ? '冷めた　次の白熱を待つ' : '白熱を待つ';
      game.draw.rect(W * 0.16, H * 0.782, W * 0.68, 120, '#291f31');
      txt(label, W / 2, H * 0.814, 43, hot ? '#fff5d6' : C.ink);
      var fraction = hot ? cd / HOT_WINDOW : Math.max(0, 1 - cd / COOLDOWN);
      game.draw.rect(W * 0.23, H * 0.837, W * 0.54 * fraction, 9, hot ? '#fff5d6' : '#bd6f58');
    }
  }

  function onStrike(x, y) {
    if (finished || ready > 0) return;
    if (isHot()) {
      hits++;
      swing = 0.30;
      cd = COOLDOWN;
      game.feedback.good(W * 0.51, H * 0.55, { text: 'GOOD', color: C.good });
      game.fx.burst(W * 0.51, H * 0.59, { color: '#ffce83', count: 13, speed: 340 });
      game.audio.tone(740, 0.16, { wave: 'triangle', volume: 0.15, slide: -330 });
      if (hits === Math.ceil(NEED / 2)) game.fx.popup('HALFWAY!', x, y - 100, { color: C.gold, size: 32 });
      if (hits >= NEED) {
        finished = true; ok = true;
        game.fx.burst(W * 0.5, H * 0.42, { color: C.gold, count: 26, speed: 440 });
        game.audio.play('se_success', 0.5);
        finish();
      }
    } else {
      finished = true; ok = false; reason = cd <= 0 ? '冷めていた' : '白熱する前に叩いた';
      game.feedback.bad(W * 0.51, H * 0.55, { text: reason });
      game.audio.play('se_bad', 0.4);
      finish();
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) onStrike(x, y);
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.61, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % (COOLDOWN * NEED + 0.6);
    if (cyc < dt || demo.t <= dt) initGame();
    var local = cyc % COOLDOWN;
    cd = COOLDOWN - local;
    demo.press = isHot() && local > (COOLDOWN - HOT_WINDOW) && local - dt <= COOLDOWN - HOT_WINDOW;
    if (demo.press && hits < NEED) {
      hits++;
      swing = 0.30;
      game.feedback.good(demo.gx, demo.gy, { text: 'GOOD', color: C.good });
      game.audio.play('se_powerup', 0.2);
    }
  }

  game.onUpdate(function(dt) {
    swing = Math.max(0, (swing || 0) - dt);
    if (state === S.ATTRACT) {
      if (hits === undefined) initGame();
      stepDemo(dt);
      bg();
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.09, 40, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.13, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 46, ok ? C.good : C.bad);
      txt(hits + ' / ' + NEED, W / 2, H * 0.14, 30, C.gold);
      if (!ok) txt(reason, W / 2, H * 0.18, 37, C.ink);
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
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      timeLeft -= dt;
      var wasHot = isHot();
      cd -= dt;
      if (!wasHot && isHot()) game.audio.tone(1050, 0.11, { wave: 'sine', volume: 0.12 });
      if (cd <= -0.4) cd = COOLDOWN; // missed hot window untouched: cycle re-heats
      if (timeLeft <= 0) {
        timeLeft = 0; finished = true; ok = false; reason = '時間切れ';
        game.feedback.bad(W / 2, H * 0.42, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        finish();
      }
    }

    bg();
    drawScene();

    txt(hits + ' / ' + NEED, W / 2, H * 0.06, 30, C.ink);
    var tbW = W - 120;
    var lowTime = timeLeft < 3 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, 150, tbW, 16, C.gauge, 1);
    game.draw.rect(60, 150, tbW * Math.max(0, timeLeft / TIME_LIMIT), 16, lowTime ? C.bad : C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['D3', 0.3], ['A3', 0.3], ['D4', 0.3], ['A4', 0.5]], { tempo: 116, wave: 'triangle', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
