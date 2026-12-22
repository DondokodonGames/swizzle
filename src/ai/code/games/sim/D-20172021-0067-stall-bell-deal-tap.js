// D-20172021-0067-stall-bell-deal-tap.js
// スタール・ベル・ディールタップ — 交渉の鈴が鳴った瞬間だけ握手して契約を成立させる
// 操作: 鈴が金色に光った瞬間だけタップする。灰色の間に押すと空振りになる
// 終わり: 規定件数の契約をまとめれば成功。ミスを3回重ねるか閉店(時間切れ)までに届かなければ失敗
// @mechanic: cooldown_tap
// @theme: stall_bell_deal
// 世界観: 目抜き通りの屋台商人が、値切り交渉の鈴が鳴った瞬間にだけ握手を交わして契約を成立させ、閉店までに規定件数をまとめる
// 残るもの: 正誤(CLEAR/GAME OVER) + まとめた契約数
// スタイル: MODERN AD-GAME
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODERN AD-GAME: 高彩度・高コントラスト、太い縁取り、飛ぶ数字
  var STYLE = { bg: ['#1a2a3a', '#0a141e'], main: ['#ff8c00', '#3dd6c8'], accent: ['#ffe000', '#ff2d55'] };
  var C = {
    bg: STYLE.bg[0], bg2: STYLE.bg[1], bell: '#3a4a5a', bellReady: '#ffe000', bellPre: '#8a7a2a',
    good: '#2bd67b', bad: '#ff4d5e', gold: '#ffe000', ink: '#ffffff', white: '#ffffff',
  };

  var GAME_TITLE = 'DEAL BELL';
  var CX = W * 0.5, CY = H * 0.42;
  var TARGET = 6;
  var MAX_MISS = 3;
  var TIME_LIMIT = 12;
  var READY_WIN = 0.38;
  var PRE_WARN = 0.18;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#000000', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PERSON = [
    '....hhhh....', '...hhhhhh...', '...hssssh...', '....sks.....', '....sss.....',
    '...rrrrr....', '..rrararr...', '..rrrarrs...', '...rrarr....', '...bbbbb....',
    '...bb.bb....', '..bbb.bbb...'
  ];
  var VENDOR_PAL = { h: '#513342', s: '#e7a97f', k: '#332737', r: '#2d817c', a: '#d0b07e', b: '#30414d' };
  var CUSTOMERS = [
    { h: '#503c43', s: '#f2b18d', k: '#332734', r: '#bd6262', a: '#e7b77d', b: '#59465a' },
    { h: '#3d3035', s: '#ac715d', k: '#281d26', r: '#6c6d9a', a: '#dce0bf', b: '#4e4c62' },
    { h: '#9b6b55', s: '#ebbb90', k: '#362c32', r: '#bc8453', a: '#f0cf8d', b: '#635164' }
  ];

  function bg() {
    game.draw.gradient(0, H, [[0, '#342637'], [0.5, '#716672'], [1, '#253644']]);
    for (var i = 0; i < 7; i++) {
      var x = i * 169;
      game.draw.rect(x, H * 0.3 - i % 3 * 44, 156, H * 0.3, '#534c61');
      game.draw.rect(x + 48, H * 0.36, 47, 73, '#d3a779');
      game.draw.line(x + 71, H * 0.36, x + 71, H * 0.36 + 73, '#69525b', 6);
    }
    for (var stripe = 0; stripe < 8; stripe++) {
      game.draw.rect(stripe * W / 8, H * 0.235, W / 8, 163, stripe % 2 ? '#e5bd8e' : '#b05054');
      game.draw.circle((stripe + 0.5) * W / 8, H * 0.235 + 154, W / 16, stripe % 2 ? '#e5bd8e' : '#b05054');
    }
    game.draw.rect(70, H * 0.323, 19, H * 0.43, '#8b645a');
    game.draw.rect(W - 89, H * 0.323, 19, H * 0.43, '#8b645a');
  }

  var deals, misses, timeLeft, done, endWait, finished, ready, shake, handoff, reason;
  var cyc, cycLen, bellState;

  function scheduleCycle() {
    cycLen = 0.9 + game.random(0, 0.5);
  }

  function initGame() {
    deals = 0; misses = 0; timeLeft = TIME_LIMIT;
    done = false; endWait = 0; finished = false;
    ready = 0.8; shake = 0; handoff = 0; ok = false; reason = '';
    cyc = 0; bellState = 'cool';
    scheduleCycle();
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function drawBell() {
    var active = bellState === 'ready' && !done;
    var waiting = bellState === 'pre';
    var hand = Math.min(1, handoff / 0.18);
    var tone = active ? '#ffe095' : waiting ? '#c9aa77' : '#8b8c92';
    var y = H * 0.63;
    var reach = 1 - hand;
    game.draw.sprite(PERSON, VENDOR_PAL, W * 0.26, H * 0.53, 24, { anchor: 'center' });
    var patron = Math.max(0, deals - (handoff > 0 ? 1 : 0));
    game.draw.sprite(PERSON, CUSTOMERS[patron % CUSTOMERS.length], W * 0.74 + shake * 38, H * 0.53, 24, { anchor: 'center', flipX: true });
    if (active || waiting || handoff > 0) {
      var hx = W * 0.63 - hand * 150;
      game.draw.line(W * 0.73, y - 112, hx + 30, y - 118, '#9f6f69', 23);
      game.draw.circle(hx + 21, y - 118, 15, '#e5a884');
      if (handoff > 0) {
        game.draw.line(W * 0.30, y - 108, CX - 15 - reach * 44, y - 118, '#558d86', 21);
        game.draw.circle(CX - 8 - reach * 44, y - 118, 16, '#e7a97f');
      }
    }
    game.draw.rect(96, y - 10, W - 192, 213, '#704957');
    game.draw.rect(81, y - 20, W - 162, 27, '#ce9d75');
    for (var panel = 0; panel < 7; panel++) {
      game.draw.rect(118 + panel * 123, y + 21, 108, 149, panel % 2 ? '#80565c' : '#79505a');
    }
    for (var fruit = 0; fruit < 7; fruit++) {
      var fx = W * 0.21 + fruit % 4 * 29, fy = y - 42 - Math.floor(fruit / 4) * 19;
      game.draw.circle(fx, fy, 20, fruit % 2 ? '#e58d4b' : '#cf7b53');
    }
    if (active) game.draw.circle(CX, y - 70, 114, '#ffd18a', 0.2);
    game.draw.circle(CX, y - 73, 62, tone);
    game.draw.rect(CX - 62, y - 75, 124, 53, tone);
    game.draw.rect(CX - 79, y - 29, 158, 16, '#55424d');
    game.draw.rect(CX - 19, y - 151, 38, 25, '#b58861');
    game.draw.line(CX - 41, y - 79, CX - 41, y - 44, '#fbdfae', 8);
    if (active) {
      game.draw.line(CX - 100, y - 109, CX - 129, y - 125, '#fff1b3', 7);
      game.draw.line(CX + 100, y - 109, CX + 129, y - 125, '#fff1b3', 7);
    }
    if (!done) {
      var label = handoff > 0 ? '取引成立' : active ? 'いまベルをタップ' : waiting ? '客が手を出した　待つ' : '鈴が金色になるまで待つ';
      game.draw.rect(W * 0.13, H * 0.805, W * 0.74, 111, '#282637');
      txt(label, CX, H * 0.831, 42, active ? C.gold : C.ink);
      if (active) game.draw.rect(W * 0.2, H * 0.853, W * 0.6 * (1 - (cyc - cycLen) / READY_WIN), 7, C.gold);
    }
  }

  function tickBell(dt) {
    cyc += dt;
    var readyStart = cycLen;
    var preStart = cycLen - PRE_WARN;
    if (cyc < preStart) bellState = 'cool';
    else if (cyc < readyStart) bellState = 'pre';
    else if (cyc < readyStart + READY_WIN) {
      if (bellState !== 'ready') { bellState = 'ready'; if (state === S.PLAYING) game.audio.tone(1175, 0.17, { wave: 'sine', volume: 0.13 }); }
    } else {
      bellState = 'cool';
      cyc = 0; scheduleCycle();
    }
  }

  function handleTap(x, y) {
    if (bellState === 'ready') {
      deals++;
      handoff = 0.32;
      game.feedback.good(x, y, { text: 'GOOD', color: C.good });
      game.fx.burst(x, y, { color: C.gold, count: 18, speed: 380 });
      game.audio.tone(739, 0.14, { wave: 'triangle', volume: 0.12 });
      if (deals === Math.ceil(TARGET / 2)) game.fx.popup('NICE', CX, CY - 220, { color: C.gold, size: 34 });
      cyc = 0; bellState = 'cool'; scheduleCycle();
      if (deals >= TARGET) {
        ok = true; finished = true;
        game.audio.play('se_success', 0.5);
        finish();
      }
    } else {
      misses++;
      shake = 0.25;
      game.feedback.bad(x, y, { text: 'MISS' });
      game.audio.play('se_bad', 0.35);
      if (misses >= MAX_MISS) { ok = false; finished = true; reason = '空振り3回'; finish(); }
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING && ready <= 0 && handoff <= 0 && !finished) handleTap(x, y);
  });

  var demo = { t: 0, gx: CX, gy: H * 0.95, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var loopCyc = demo.t % 3.4;
    if (loopCyc < dt || demo.t <= dt) initGame();
    if (handoff <= 0) tickBell(dt);
    demo.gx = CX; demo.gy = H * 0.63;
    demo.press = false;
    if (bellState === 'ready' && cyc > cycLen + 0.1 && deals < TARGET) {
      demo.press = true;
      handleTap(CX, CY);
    }
  }

  game.onUpdate(function(dt) {
    handoff = Math.max(0, (handoff || 0) - dt);
    shake = Math.max(0, (shake || 0) - dt);
    if (state === S.ATTRACT) {
      if (deals === undefined) initGame();
      stepDemo(dt);
      bg();
      drawBell();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.95, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.95, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawBell();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 46, ok ? C.good : C.bad);
      txt(deals + ' / ' + TARGET, W / 2, H * 0.14, 28, C.gold);
      if (!ok) txt(reason, W / 2, H * 0.18, 38, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.95, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(deals, { deals: deals, target: TARGET, misses: misses });
        else game.end.failure({ deals: deals, target: TARGET, misses: misses });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (handoff <= 0) tickBell(dt);
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0; ok = false; finished = true; reason = '閉店';
        game.feedback.bad(CX, CY, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        finish();
      }
    }

    bg();
    drawBell();

    txt(deals + ' / ' + TARGET, W / 2, H * 0.06, 30, C.ink);
    var tbW = W - 120;
    var lowTime = timeLeft < 3 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, 150, tbW, 16, '#0a141e', 1);
    game.draw.rect(60, 150, tbW * Math.max(0, timeLeft / TIME_LIMIT), 16, lowTime ? C.bad : C.gold);
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.circle(80 + m * 40, 190, 12, m < misses ? C.bad : '#0a141e');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['G3', 0.2], ['B3', 0.2], ['D4', 0.2], ['G4', 0.4]], { tempo: 150, wave: 'square', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
