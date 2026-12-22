// I-GBA-0058-pole-plate-balance.js
// ポールプレート・バランス — 頭上のポールに乗せた皿が落ちないよう、左右タップで重心を保つ
// 操作: 皿が傾いた側と逆をタップして体重を移し、水平に戻し続ける
// 終わり: 規定時間、皿を落とさず保てれば成功。皿が落ちれば失敗
// @mechanic: balance
// @theme: pole_plate_balance
// 世界観: 大道芸の一座。頭に立てた細いポールの先で皿を回し続ける芸人が、風で傾く皿を落とさぬよう耐える
// 残るもの: 正誤(CLEAR/GAME OVER) + 保ち続けた時間
// スタイル: 70s VECTOR
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 夜の野外舞台をベクター風の輪郭で描く
  var C = {
    bg: '#15102b', line: '#86efe5', lineDim: '#353256', accent: '#ffd18b',
    bad: '#ff3355', white: '#e8ffe8',
  };

  var GAME_TITLE = 'PLATE BALANCE';
  var CX = W * 0.5, PERFORMER_Y = H * 0.62;
  var HOLD_TARGET = 10.5;
  var MAX_TILT = 40;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var tilt, tiltVel, wind, held, done, endWait, finished;
  var ready, lastMilestone;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PERFORMER_SPRITE = [
    '......aaa......', '.....aaaaa.....', '....aaaaaaa....',
    '......sss......', '......ses......', '......sss......',
    '.....rwwrr....a', 'a...rrwrrrr..aa', 'aarrrrwrrrrrrr.',
    '.rrrr.rwr.rrr..', '......rwr......', '.....rrrrr.....',
    '.....nn.nn.....', '.....nn.nn.....', '....aaa.aaa....'
  ];
  var COSTUME = { a: C.accent, s: '#f3ab83', e: '#3f2348', r: '#dd516e', w: '#fff0c6', n: '#475080' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#211638'], [0.7, C.bg], [1, '#0d101f']]);
    for (var i = 0; i < 15; i++) {
      var x = W * i / 14, y = H * 0.21 + Math.sin(i * Math.PI / 14) * 94;
      if (i < 14) game.draw.line(x, y, W * (i + 1) / 14, H * 0.21 + Math.sin((i + 1) * Math.PI / 14) * 94, '#8e687a', 4);
      game.draw.circle(x, y + 12, 21, '#ffad6f', 0.13);
      game.draw.circle(x, y + 12, 8, C.accent);
    }
    for (var plank = 0; plank < 9; plank++) {
      var floorY = H * 0.71 + plank * plank * 5;
      game.draw.line(0, floorY, W, floorY, '#57415b', 4);
    }
    for (var person = 0; person < 12; person++) {
      var px = person * W / 11;
      var py = H * 0.78 + (person * 17 % 44);
      game.draw.circle(px, py, 22, '#222039');
      game.draw.circle(px, py + 57, 43, '#222039');
    }
  }

  function drawPerformer(t) {
    var poleBaseX = CX + t * 0.7;
    var poleBaseY = PERFORMER_Y - 131;
    var poleTopX = poleBaseX + t * 4.5, poleTopY = PERFORMER_Y - 385;
    game.draw.sprite(PERFORMER_SPRITE, COSTUME, poleBaseX, PERFORMER_Y, 17, { anchor: 'center' });
    game.draw.line(poleBaseX, poleBaseY, poleTopX, poleTopY, '#9f6581', 14);
    game.draw.line(poleBaseX, poleBaseY, poleTopX, poleTopY, C.accent, 5);
    var angle = t * Math.PI / 180;
    var dx = Math.cos(angle) * 115, dy = Math.sin(angle) * 115;
    if (done && !ok) {
      var drop = state === S.RESULT ? 1 : Math.min(1, (1.3 - endWait) / 0.7);
      poleTopX += Math.sign(t) * drop * 156;
      poleTopY += drop * drop * 435;
    }
    game.draw.line(poleTopX - dx, poleTopY - dy, poleTopX + dx, poleTopY + dy, '#b7596d', 26);
    game.draw.line(poleTopX - dx, poleTopY - dy - 8, poleTopX + dx, poleTopY + dy - 8, Math.abs(t) > 27 ? C.bad : C.accent, 10);
    var glint = Math.sin(game.time.elapsed * 23) * 0.8;
    game.draw.circle(poleTopX + dx * glint, poleTopY + dy * glint - 11, 8, '#fff3da');
  }

  function drawControls() {
    var correction = Math.abs(tilt) > 5 ? Math.sign(tilt) : 0;
    for (var side = -1; side <= 1; side += 2) {
      var x = CX + side * W * 0.25;
      var color = side === -correction ? C.accent : C.line;
      game.draw.rect(x - 168, H * 0.842, 336, 99, '#272344');
      txt(side < 0 ? '◀ 左' : '右 ▶', x, H * 0.867, 42, color);
    }
    txt('傾いた皿と反対側をタップ', CX, H * 0.805, 34, C.white);
  }

  function initGame() {
    tilt = 0; tiltVel = 0; wind = 0; held = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; lastMilestone = 0; ok = false;
  }

  function push(side) {
    if (finished || done || ready > 0) return;
    game.audio.tone(side === 'left' ? 330 : 440, 0.08, { wave: 'triangle', volume: 0.10 });
    tiltVel += side === 'left' ? -34 : 34;
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) push(x < CX ? 'left' : 'right');
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function stepPhysics(dt) {
    var gust = Math.sin(held * 1.85 + 0.7) * (23 + held * 1.2);
    wind += (gust - wind) * Math.min(1, dt * 4);
    tiltVel += (wind + tilt * 3.1) * dt;
    tilt += tiltVel * dt;
    tiltVel *= Math.exp(-dt * 2.4);
    tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, tilt));
  }

  var demo = { t: 0, gx: CX - 150, gy: H * 0.85, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 5.0;
    if (cyc < dt || demo.t <= dt) { tilt = 0; tiltVel = 0; wind = 0; held = 0; }
    // 実ロジックを流用: 傾きに応じて逆側を軽くタップし続ける
    held = cyc;
    stepPhysics(dt);
    var anticipatedTilt = tilt + tiltVel * 0.22;
    var shouldTap = Math.abs(anticipatedTilt) > 7;
    if (shouldTap && Math.floor(cyc * 7) !== Math.floor((cyc - dt) * 7)) {
      var side = anticipatedTilt > 0 ? 'left' : 'right';
      tiltVel += side === 'left' ? -34 : 34;
      demo.gx = CX + (side === 'left' ? -150 : 150);
      demo.press = true;
      game.audio.play('se_tap', 0.08);
    } else {
      demo.press = false;
    }
    if (cyc > 4.6) tilt *= 0.9;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (tilt === undefined) initGame();
      bg();
      stepDemo(dt);
      drawPerformer(tilt);
      drawControls();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.line);
      txt('BEST ' + (game.best > 0 ? Math.round(game.best * 10) / 10 + 's' : '-'), W / 2, H * 0.12, 22, C.accent);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.accent);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 26, C.line);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawPerformer(ok ? 0 : tilt);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.line : C.bad);
      txt(held.toFixed(1) + ' / ' + HOLD_TARGET + 's', W / 2, H * 0.13, 28, C.accent);
      var rPct = Math.min(1, held / HOLD_TARGET);
      game.draw.rect(60, H * 0.16, W - 120, 16, C.lineDim);
      game.draw.rect(60, H * 0.16, (W - 120) * rPct, 16, ok ? C.line : C.accent);
      if (!ok) txt('皿を落とした', W / 2, H * 0.2, 34, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.line);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var heldR = Math.round(held * 10) / 10;
        if (ok) game.end.success(heldR, { held: heldR });
        else game.end.failure({ held: heldR });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      stepPhysics(dt);
      held += dt;
      if (Math.floor(held) > lastMilestone && held < HOLD_TARGET) {
        lastMilestone = Math.floor(held);
        if (lastMilestone === 5 || lastMilestone === 8) {
          game.audio.tone(660 + lastMilestone * 30, 0.15, { wave: 'sine', volume: 0.12 });
          game.fx.burst(CX, H * 0.18, { color: C.accent, count: 8, speed: 95 });
        }
      }
      if (Math.abs(tilt) >= MAX_TILT) {
        ok = false; finished = true;
        game.feedback.bad(CX, PERFORMER_Y - 220, { text: 'MISS' });
        game.audio.play('se_failure', 0.4);
        finish();
      } else if (held >= HOLD_TARGET) {
        ok = true; finished = true;
        game.feedback.good(CX, PERFORMER_Y - 220, { text: 'CLEAR', color: C.line });
        game.fx.burst(CX, PERFORMER_Y - 220, { color: C.accent, count: 20, speed: 380 });
        game.audio.play('se_success', 0.5);
        finish();
      }
    }

    bg();
    drawPerformer(tilt);
    if (!done) drawControls();

    txt(held.toFixed(1) + ' / ' + HOLD_TARGET + 's', W / 2, H * 0.06, 30, C.line);
    var tiltPct = 1 - Math.abs(tilt) / MAX_TILT;
    game.draw.rect(60, 150, W - 120, 16, C.lineDim);
    game.draw.rect(60, 150, (W - 120) * Math.max(0, tiltPct), 16, tiltPct < 0.3 ? C.bad : C.line);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.accent);
  });

  game.onStart(function() {
    game.audio.melody([['E4', 0.3], ['G4', 0.3], ['B4', 0.3], ['E5', 0.6]], { tempo: 100, wave: 'sine', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
