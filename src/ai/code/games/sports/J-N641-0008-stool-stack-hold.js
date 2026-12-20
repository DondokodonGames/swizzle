// J-N641-0008-stool-stack-hold.js
// スツールタワー・ホールド — 積み上げた木製スツールの頂点でバランス芸を披露し、崩れず耐えた秒数を競う
// 操作: 台が左右どちらかに傾いたら、傾いた側と逆のボタンをタップして重心を戻す
// 終わり: 規定時間バランスを保てば成功。傾きが限界を超えて崩れれば失敗
// @mechanic: balance
// @theme: stool_tower_balance
// 世界観: サーカス見習いの曲芸師が積み上げた木製スツールの頂点に立ち、風にあおられても崩れずバランス芸を見せ切る
// 残るもの: 正誤(CLEAR/GAME OVER) + 耐えた秒数
// スタイル: 2000s ARCADE POP
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s ARCADE POP: 原色+白縁、光の柱、祝祭演出
  var C = {
    bg: '#fff3d6', bg2: '#ffd76b', pole: '#8a5a2b', poleDark: '#5e3a18',
    stool: '#e8592a', stoolDark: '#a8391a', performer: '#2a6be8', performerDark: '#173f8f',
    good: '#2bd67b', bad: '#ff4d5e', gold: '#ffd400', ink: '#3a2410', white: '#ffffff',
  };

  var GAME_TITLE = 'STOOL BALANCE';
  var HOLD_TARGET = 12;
  var TILT_FAIL = 60;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 1, y + 2, { size: sz, color: '#7a4a12', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PERFORMER = [
    '......hh......', '.....hhhh.....', '.....ssss.....', '.....sess.....',
    'a.....ss.....a', 'aa...wwww...aa', '.rrrrwwwwrrrr.',
    '...rrrwwrrr...', '.....rwwr.....', '.....rrrr.....',
    '.....b..b.....', '....bb..bb....', '....aa..aa....'
  ];
  var COSTUME = { h: '#83383e', s: '#eaa775', e: '#32253a', a: '#ffd27b', r: '#2f7181', w: '#fff2cd', b: '#203a50' };

  var STOOL_TOP_Y = H * 0.42;
  var STOOL_W = 210, STOOL_H = 122;
  var N_STOOLS = 5;

  var tilt, tiltVel, timeHeld, gustTimer, gustDir, gustWarn;
  var done, endWait, finished, ready;

  function bg() {
    game.draw.gradient(0, H, [[0, '#ba594e'], [0.32, '#f5b86d'], [0.78, '#fff0ce'], [1, '#c48154']]);
    for (var panel = 0; panel < 8; panel++) {
      var x = (panel + 0.5) * W / 8;
      game.draw.line(W / 2, 0, x, H * 0.73, '#943e43', 7, 0.16);
      game.draw.line(W / 2, 0, x + W / 16, H * 0.73, '#fff1be', 5, 0.26);
    }
    for (var i = 0; i < 13; i++) {
      var px = i * W / 12;
      var py = H * 0.24 + Math.sin(i * Math.PI / 12) * 70;
      game.draw.circle(px, py, 13, '#ffe6a3');
    }
    game.draw.rect(0, H * 0.81, W, H * 0.19, '#ad6548');
    for (var plank = 0; plank < 6; plank++) {
      var y = H * 0.81 + plank * plank * 14;
      game.draw.line(0, y, W, y, '#925443', 5);
    }
  }

  function drawTower(tiltVal) {
    var baseX = W / 2, baseY = H * 0.81;
    var offsetPerLevel = tiltVal / TILT_FAIL * 44;
    var fall = done && !ok ? (state === S.RESULT ? 1 : Math.min(1, (1.3 - endWait) / 0.75)) : 0;
    game.draw.rect(baseX - 148, baseY, 296, 28, C.poleDark);
    for (var i = 0; i < N_STOOLS; i++) {
      var level = i + 1;
      var y = baseY - level * STOOL_H + fall * fall * i * 105;
      var x = baseX + offsetPerLevel * level + fall * Math.sign(tiltVal) * i * 28;
      var col = i % 2 === 0 ? '#b96540' : '#955138';
      game.draw.line(x - 73, y + 22, x - 100 - offsetPerLevel, y + STOOL_H, C.poleDark, 25);
      game.draw.line(x + 73, y + 22, x + 100 - offsetPerLevel, y + STOOL_H, col, 25);
      game.draw.line(x - 92 - offsetPerLevel, y + 87, x + 92 - offsetPerLevel, y + 87, '#744633', 14);
      game.draw.rect(x - STOOL_W / 2, y, STOOL_W, 27, col);
      game.draw.rect(x - STOOL_W / 2, y, STOOL_W, 8, '#efb572');
      game.draw.circle(x - 76, y + 16, 4, '#51372f');
      game.draw.circle(x + 76, y + 16, 4, '#51372f');
    }
    var topX = baseX + offsetPerLevel * N_STOOLS + fall * Math.sign(tiltVal) * 156;
    var topY = baseY - N_STOOLS * STOOL_H + fall * fall * 425;
    game.draw.sprite(PERFORMER, COSTUME, topX, topY - 117, 18, { anchor: 'center' });
  }

  function drawControls() {
    var lean = tilt + tiltVel * 0.24;
    for (var side = -1; side <= 1; side += 2) {
      var x = W / 2 + side * W / 4;
      var active = Math.abs(lean) > 16 && side === -Math.sign(lean);
      game.draw.rect(x - 170, H * 0.852, 340, 95, active ? '#215d66' : '#633a3b');
      txt(side < 0 ? '◀ 左' : '右 ▶', x, H * 0.876, 40, C.white);
    }
    txt('傾いた側と逆をタップ', W / 2, H * 0.765, 35, C.ink);
  }

  function drawGust() {
    if (gustWarn <= 0) return;
    var x = W / 2 - gustDir * (380 - (0.7 - gustWarn) * 170);
    for (var i = 0; i < 4; i++) {
      var y = H * 0.37 + 82 * i;
      game.draw.line(x, y, x + gustDir * 110, y, '#9a683e', 8);
      game.draw.line(x + gustDir * 110, y, x + gustDir * 85, y - 18, '#9a683e', 8);
    }
  }

  function initGame() {
    tilt = 0; tiltVel = 0; timeHeld = 0;
    gustTimer = 1.2; gustDir = 0; gustWarn = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; ok = false;
  }

  function counterPush(side) {
    if (finished || ready > 0) return;
    tiltVel += side * 88;
    game.audio.tone(side < 0 ? 247 : 330, 0.10, { wave: 'triangle', volume: 0.12 });
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) {
      var side = x < W / 2 ? -1 : 1;
      counterPush(side);
    }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function stepPhysics(dt) {
    // gust logic
    gustTimer -= dt;
    if (gustWarn > 0) {
      gustWarn -= dt;
      if (gustWarn <= 0) {
        tiltVel += gustDir * 112;
        game.audio.tone(145, 0.22, { wave: 'sine', volume: 0.12, slide: -45 });
      }
    } else if (gustTimer <= 0) {
      gustDir = Math.random() < 0.5 ? -1 : 1;
      gustWarn = 0.7;
      gustTimer = 1.6 + Math.random() * 0.8;
    }
    tiltVel = (tiltVel + tilt * 2.1 * dt) * Math.exp(-dt * 2.15);
    tilt += tiltVel * dt;
    tilt = Math.max(-90, Math.min(90, tilt));
    if (Math.abs(tilt) >= TILT_FAIL) {
      finished = true; ok = false;
      game.feedback.bad(W / 2, STOOL_TOP_Y, { text: 'MISS' });
      game.audio.play('se_break', 0.5);
      finish();
      return;
    }
    timeHeld += dt;
    if (Math.floor(timeHeld) > Math.floor(timeHeld - dt) && Math.floor(timeHeld) === Math.floor(HOLD_TARGET / 2)) {
      game.fx.popup('NICE', W / 2, STOOL_TOP_Y - 100, { color: C.gold, size: 34 });
      game.audio.play('se_milestone', 0.3);
    }
    if (timeHeld >= HOLD_TARGET) {
      finished = true; ok = true;
      game.feedback.good(W / 2, STOOL_TOP_Y, { text: 'CLEAR', color: C.good });
      game.fx.burst(W / 2, STOOL_TOP_Y, { color: C.gold, count: 22, speed: 420 });
      game.audio.play('se_success', 0.5);
      finish();
    }
  }

  var demo = { t: 0, gx: W * 0.2, gy: H * 0.86, press: false };
  var demoTilt = 0, demoVel = 0;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.0;
    if (cyc < dt || demo.t <= dt) { demoTilt = 0; demoVel = 30; }
    demoVel *= Math.pow(0.6, dt);
    demoTilt += demoVel * dt;
    if (Math.abs(demoTilt) > 24) { demoVel = -demoVel * 0.9; demo.press = true; }
    else demo.press = false;
    tilt = demoTilt;
    tiltVel = demoVel;
    demo.gx = demoTilt > 0 ? W * 0.22 : W * 0.78;
    demo.gy = H * 0.88;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (tilt === undefined) initGame();
      stepDemo(dt);
      bg();
      drawTower(tilt);
      drawControls();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.09, 40, C.ink);
      txt('BEST ' + (game.best > 0 ? Math.floor(game.best) + 's' : '-'), W / 2, H * 0.13, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawTower(tilt);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 46, ok ? C.good : C.bad);
      txt(timeHeld.toFixed(1) + 's' + ' / ' + HOLD_TARGET + 's', W / 2, H * 0.14, 26, C.gold);
      if (!ok) txt('あと' + Math.max(0, (HOLD_TARGET - timeHeld)).toFixed(1) + 's!', W / 2, H * 0.18, 22, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(Math.round(timeHeld * 10), { heldSec: Number(timeHeld.toFixed(1)) });
        else game.end.failure({ heldSec: Number(timeHeld.toFixed(1)) });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      stepPhysics(dt);
    }
    bg();
    if (!done) drawGust();
    drawTower(tilt);
    if (!done) drawControls();

    txt(timeHeld.toFixed(1) + 's' + ' / ' + HOLD_TARGET + 's', W / 2, H * 0.06, 28, C.ink);
    var barW = W - 120;
    var pct = Math.min(1, Math.abs(tilt) / TILT_FAIL);
    game.draw.rect(60, 150, barW, 16, '#e8c98a', 1);
    game.draw.rect(60, 150, barW * (1 - pct), 16, pct > 0.65 ? C.bad : C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['C4', 0.25], ['E4', 0.25], ['G4', 0.25], ['C5', 0.5]], { tempo: 132, wave: 'triangle', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
