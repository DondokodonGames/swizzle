// D-20092012-0023-rooftop-courier-dash.js
// ルーフトップ・クーリエ・ダッシュ — 自動で走り続ける配達人が、迫る障害物をタップで跳び越え/突き抜ける
// 操作: 画面をタップすると次の障害物を跳躍または突進で処理する(接近を見て早すぎず遅すぎず)
// 終わり: 規定本数の障害物を全てクリアすれば成功。1つでも処理し損ねれば失敗
// @mechanic: camera_run
// @theme: rooftop_courier
// 世界観: 屋根伝いに荷物を届ける配達人が、夕暮れの屋上を自動で走り続け、迫る障害物をタップ一つで跳躍/突進して切り抜ける
// 残るもの: 正誤(CLEAR/GAME OVER) + クリアした障害物数
// スタイル: 90s 16bit
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: くっきりした中間色、複数レイヤーの背景、はっきりした縁取り
  var C = {
    sky1: '#ff9d5c', sky2: '#3a3f7a', roofFar: '#2b2f55', roofNear: '#4a3f66',
    ok: '#4dff8a', bad: '#ff4d5e', gold: '#ffe066', white: '#fff6e8', ink: '#1a1020',
  };

  var GAME_TITLE = 'ROOFTOP DASH';
  var TOTAL = 6;
  var PX = W * 0.28, PY = H * 0.68;
  var OPEN = 0.62, CLOSE = 0.94;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var cleared, done, endWait, ready, speed, runFrame, runAnimT, jumpT, dashT, failureText;
  var obs;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var RUN_A = [
    '.....nnn....', '....nnnnn...', '....nsssn...', '.....sks....',
    '.gg.rrrr....', '.ggrrrrrr...', '.gg.rrrss...', '....nnnn....',
    '...nn..nn...', '..nn....nn..', '..ww.....ww.'
  ];
  var RUN_B = RUN_A.slice(0, 8).concat(['.....nn.....', '....nnn.....', '...ww.ww....']);
  var JUMP_S = RUN_A.slice(0, 8).concat(['...nnnn.....', '..nn..nn....', '..ww...ww...']);
  var COURIER = { n: '#252a47', s: '#f4b989', k: '#201d2d', g: '#ba7d52', r: '#ed6958', w: '#fff0ce' };

  function skyline(offset, wide, base, col, detail) {
    for (var i = -1; i < 8; i++) {
      var x = i * wide - offset % wide;
      var h = 130 + ((i + Math.floor(offset / wide) + 251) * 117 % 271);
      game.draw.rect(x, base - h, wide - 12, h, col);
      game.draw.rect(x + wide * 0.32, base - h - 22, wide * 0.38, 22, col);
      if (!detail) continue;
      if (i % 2 === 0) game.draw.line(x + wide * 0.56, base - h - 22, x + wide * 0.56, base - h - 84, col, 7);
      for (var row = 0; row < 4; row++) {
        for (var column = 0; column < 3; column++) {
          if (29 + row * 46 >= h || (row + column + i) % 4 === 0) continue;
          game.draw.rect(x + 21 + column * 36, base - h + 24 + row * 46, 17, 23, '#d59b78', 0.46);
        }
      }
    }
  }

  function bg(o) {
    var scroll = runAnimT * 270;
    game.draw.gradient(0, H, [[0, '#342b55'], [0.43, C.sky1], [0.8, C.sky2], [1, '#221e37']]);
    game.draw.circle(W * 0.7, H * 0.33, 131, '#ffe1a7');
    for (var cloud = 0; cloud < 5; cloud++) {
      game.draw.rect((cloud * 243 - scroll * 0.07) % W, H * (0.27 + cloud % 3 * 0.045), 220, 12, '#ffe4b8', 0.35);
    }
    skyline(scroll * 0.12, 181, H * 0.65, '#77708b', false);
    skyline(scroll * 0.33, 154, H * 0.91, C.roofFar, true);
    if (o && o.kind === 'gap') {
      var gapX = obstacleX(o);
      roofSection(0, gapX - 55, scroll);
      roofSection(gapX + 55, W, scroll);
    } else {
      roofSection(0, W, scroll);
    }
  }

  function roofSection(left, right, scroll) {
    left = Math.max(0, left); right = Math.min(W, right);
    if (right <= left) return;
    game.draw.rect(left, PY, right - left, H - PY, '#44334e');
    game.draw.rect(left, PY, right - left, 18, '#ebae83');
    game.draw.rect(left, PY + 18, right - left, 15, '#93677b');
    for (var i = left + 22 - scroll % 86; i < right; i += 86) {
      if (i < left + 4 || i > right - 15) continue;
      game.draw.rect(i, PY + 57, 13, 79, '#655069');
    }
  }

  function obstacleX(o) {
    return W + 105 + (PX - W - 105) * Math.min(1.23, o.t / o.dur);
  }

  function newObstacle(idx) {
    var kind = idx % 2 === 0 ? 'gap' : 'wall';
    var dur = Math.max(1.0, 1.7 - idx * 0.06);
    return { kind: kind, t: 0, dur: dur, telegraphed: false, resolved: false, hit: false };
  }

  function initGame() {
    cleared = 0; done = false; endWait = 0; ok = false;
    ready = 0.8; speed = 1; failureText = '';
    runAnimT = 0; runFrame = 0; jumpT = 0; dashT = 0;
    obs = newObstacle(0);
  }

  function resolveTap() {
    if (!obs || obs.resolved || ready > 0 || done) return;
    var p = obs.t / obs.dur;
    if (p >= OPEN && p <= CLOSE) {
      obs.resolved = true;
      game.audio.tone(550, 0.06, { wave: 'triangle', volume: 0.1 });
    } else {
      fail(p < OPEN ? '早すぎ' : '遅すぎ');
    }
  }

  function clearObstacle() {
    cleared++;
    var gap = obs.kind === 'gap';
    game.feedback.good(PX, PY - 205, { text: gap ? 'JUMP' : 'DASH' });
    game.fx.burst(PX, PY - 50, { color: gap ? '#ffe0a6' : '#e5937f', count: 14, speed: 320 });
    if (!gap) game.audio.play('se_break', 0.35);
    speed = 1 + cleared * 0.06;
  }

  function fail(reason) {
    failureText = reason;
    obs.hit = true;
    game.feedback.bad(PX, PY - 145, { text: reason });
    ok = false;
    finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) resolveTap();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawRunner(x, y, jumping) {
    var frame = jumping ? JUMP_S : (runFrame === 0 ? RUN_A : RUN_B);
    var rise = jumping ? Math.sin(Math.min(1, jumpT / 0.36) * Math.PI) * 132 : Math.abs(Math.sin(runAnimT * 12)) * 8;
    if (dashT > 0) {
      for (var i = 0; i < 4; i++) game.draw.line(x - 164, y - 55 - i * 18, x - 48, y - 55 - i * 18, C.gold, 4);
    }
    var falls = done && !ok && obs.kind === 'gap' && obs.t >= obs.dur;
    var fall = falls ? Math.min(1, (1.3 - endWait) / 0.7) : 0;
    game.draw.sprite(frame, COURIER, x, y - 104 - rise + fall * fall * 495, 19, { anchor: 'center' });
  }

  function drawObstacle(o) {
    if (!o) return;
    var p = o.t / o.dur, x = obstacleX(o);
    if (o.kind === 'wall' && p < 1) {
      game.draw.rect(x - 48, PY - 119, 96, 119, '#8d534d');
      for (var row = 0; row < 4; row++) {
        game.draw.rect(x - 48, PY - 119 + row * 30, 96, 5, '#edaa80');
        game.draw.rect(x - 13 + row % 2 * 22, PY - 119 + row * 30, 4, 30, '#edaa80');
      }
    }
    if (done) return;
    var active = p >= OPEN && p <= CLOSE;
    var label = o.resolved ? 'そのまま' : (active ? 'いまタップ' : (p > CLOSE ? '遅すぎ' : '障害物を待つ'));
    var title = o.kind === 'gap' ? '屋根の切れ目をジャンプ' : '低い壁をダッシュで突破';
    txt(title, W / 2, H * 0.79, 42, C.white);
    game.draw.rect(W * 0.16, H * 0.842, W * 0.68, 22, '#271c38');
    game.draw.rect(W * (0.16 + 0.68 * OPEN), H * 0.842, W * 0.68 * (CLOSE - OPEN), 22, '#5fbd9c');
    game.draw.circle(W * (0.16 + 0.68 * Math.min(1, p)), H * 0.842 + 11, 15, C.white);
    txt(label, W / 2, H * 0.895, 46, active ? C.ok : C.white);
  }

  var demo = { t: 0, gx: PX, gy: H * 0.86, press: false };
  var demoObs = null, demoCleared = 0;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.6;
    if (cyc < dt || demo.t <= dt) { demoObs = newObstacle(0); demoCleared = 0; demo.press = false; }
    if (demoObs) {
      demoObs.t += dt;
      var p = demoObs.t / demoObs.dur;
      if (p > 0.76 && !demoObs.telegraphed) {
        demoObs.telegraphed = true;
        demo.press = true;
        game.feedback.good(PX, PY - 60, { text: demoObs.kind === 'gap' ? 'JUMP' : 'DASH' });
        game.audio.play('se_jump', 0.2);
        demoObs.resolved = true;
        if (demoObs.kind === 'gap') jumpT = 0.36; else dashT = 0.25;
        demoCleared++;
      }
      if (p >= 1.19) { demoObs = newObstacle(demoCleared % 4); demo.press = false; }
    }
    obs = demoObs;
  }

  game.onUpdate(function(dt) {
    runAnimT += dt;
    if (Math.floor(runAnimT * 8) % 2 === 0) runFrame = 0; else runFrame = 1;
    if (jumpT > 0) jumpT -= dt;
    if (dashT > 0) dashT -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      bg(obs);
      drawObstacle(obs);
      drawRunner(PX, PY, jumpT > 0);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 46, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg(obs);
      drawObstacle(obs);
      drawRunner(PX, PY, false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.ok : C.bad);
      txt(cleared + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt(failureText, W / 2, H * 0.18, 38, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(cleared, { cleared: cleared, total: TOTAL });
        else game.end.failure({ cleared: cleared, total: TOTAL });
      }
    } else if (ready > 0) {
      ready -= dt;
    } else {
      var prev = obs.t / obs.dur;
      obs.t += dt * speed;
      var p = obs.t / obs.dur;
      if (prev < OPEN && p >= OPEN) game.audio.tone(780, 0.10, { wave: 'sine', volume: 0.1 });
      if (obs.resolved && obs.kind === 'gap' && prev < CLOSE && p >= CLOSE) {
        jumpT = 0.36;
        game.audio.play('se_jump', 0.35);
      }
      if (prev < 1 && p >= 1) {
        if (!obs.resolved) fail('タップが間に合わなかった');
        else {
          if (obs.kind === 'wall') dashT = 0.25;
          clearObstacle();
        }
      }
      if (!done && p >= 1.19) {
        if (cleared === TOTAL) { ok = true; finish(); }
        else obs = newObstacle(cleared);
      }
    }

    bg(obs);
    drawObstacle(obs);
    drawRunner(PX, PY, jumpT > 0);

    txt(cleared + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (cleared / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['E4', 0.25], ['G4', 0.25], ['A4', 0.25], ['C5', 0.5]], { tempo: 150, wave: 'square', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
