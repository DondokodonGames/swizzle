// I-Wii-0005-umbrella-juggle-wait.js
// 傘上げ玉待ち構え — 頭上に傘を構え、玉が落ちてくる合図まで連打せずじっと待ってタップする
// 操作: 玉が傘に近づく光の合図が出るまで指を我慢し、合図が出た瞬間だけタップして弾き返す
// 終わり: 規定回数(6回)を正しいタイミングで弾き返せれば成功。合図前に押せば即失敗。開始から26秒で時間切れ
// @mechanic: cooldown_tap
// @theme: street_umbrella_juggler
// 世界観: 大道芸の辻。頭上に傘を掲げた曲芸師が、落ちてくる玉を我慢強く待ち、合図の瞬間だけ弾き返し続ける
// 残るもの: 正誤(CLEAR/GAME OVER) + 弾き返せた回数
// スタイル: HYPERCASUAL 3D
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HYPERCASUAL 3D: 明るい単色背景、太い縁取り、疑似ボリュームのグラデ玉
  var C = {
    bg: '#5ac8e8', bg2: '#3aa8d0', umbrella: '#ff6b6b', umbrellaDark: '#c83c3c',
    performer: '#ffe066', ball: '#ffd23a', ballDark: '#e0a800',
    good: '#2ecc71', bad: '#ff4757', gold: '#ffd23a', white: '#ffffff', ink: '#12222c',
  };

  var GAME_TITLE = 'BRELLA WAIT';
  var TOTAL = 6;
  var CX = W * 0.5, CY = H * 0.46;
  var DROP_TIMES = [1.25, 0.98, 1.42, 0.87, 1.34, 1.08];
  var CATCH_WINDOW = 0.30;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var done, endWait, finished, caught, milestoneShown;
  var ready, hitStop, shake;
  var cdT, cdReady, ballDrop;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PERFORMER_SPRITE = [
    '....iiii....', '...iwwwwi...', '...issssi...', '....sees....',
    '.....ss.....', '..ttttttt..s', '.ttwttttt.ss', '...tttttts..',
    '...tttttt...', '...pppppp...', '...pp..pp...', '..iii..iii..'
  ];
  var COAT_COLORS = { i: '#1d2236', w: '#ffdf85', s: '#eaaa83', e: '#352b40', t: '#314969', p: '#412e4f' };
  var BALL_Y = CY - 269;

  function shadow(x, y, rx, ry, color, alpha) {
    for (var offset = -ry + 2; offset < ry; offset += 4) {
      var span = rx * Math.sqrt(1 - Math.pow(offset / ry, 2));
      game.draw.rect(x - span, y + offset, span * 2, 4, color, alpha);
    }
  }

  function paintPerformer(open) {
    shadow(CX, CY + 185, 204, 30, '#30253a', 0.26);
    game.draw.rect(CX - 174, CY + 133, 348, 44, '#713e57');
    shadow(CX, CY + 132, 174, 26, '#c48d83', 1);
    game.draw.line(CX - 147, CY + 158, CX + 146, CY + 158, '#e8b287', 6);
    game.draw.sprite(PERFORMER_SPRITE, COAT_COLORS, CX, CY, 23, { anchor: 'center' });
    game.draw.line(CX + 101, CY + 10, CX + 101, CY - 191, '#394357', 14);
    for (var y = 0; y < 72; y += 4) {
      var w = 169 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - y / 72, 2)));
      game.draw.rect(CX + 101 - w, BALL_Y + 28 + y, w * 2, 4, y < 23 ? '#f3ad81' : open ? '#f1b94e' : '#cc5565');
    }
    game.draw.line(CX - 68, BALL_Y + 99, CX + 270, BALL_Y + 99, '#65394d', 10);
  }

  function paintBall(progress) {
    var y = BALL_Y - (1 - progress * progress) * 406;
    game.draw.circle(CX + 101, y, 28, '#754842');
    game.draw.circle(CX + 101, y - 4, 23, '#efba65');
    game.draw.circle(CX + 93, y - 13, 7, '#fff4cb');
  }

  function bg() {
    game.draw.gradient(0, H, [[0, C.bg], [1, C.bg2]]);
    game.draw.rect(0, H * 0.60, W, H * 0.40, '#967b79');
    for (var row = 0; row < 8; row++) {
      var y = H * 0.60 + row * row * 15;
      game.draw.line(0, y, W, y, '#5d5665', 5);
    }
    for (var side = 0; side < 3; side++) {
      var x = [25, 285, 780][side];
      game.draw.rect(x, 470, 208, 687, ['#b67970', '#e0a27b', '#9a7886'][side]);
      for (var j = 0; j < 3; j++) {
        game.draw.rect(x + 32, 530 + 171 * j, 144, 105, '#625676');
        game.draw.line(x + 30, 635 + 171 * j, x + 180, 635 + 171 * j, '#eddabc', 9);
      }
    }
    shadow(CX, CY + 160, 278, 55, '#385870', 0.38);
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    caught = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; milestoneShown = false;
    cdT = 0; cdReady = false; ballDrop = 0;
  }

  function tapBrella(x, y) {
    if (finished || ready > 0 || done) return;
    if (!cdReady) {
      finished = true; ok = false; hitStop = 0.3;
      game.feedback.bad(CX, CY - 150, { text: 'EARLY!' });
      shake = 0.28;
      game.audio.play('se_bad', 0.4);
      finish();
      return;
    }
    caught++;
    cdReady = false; cdT = 0; ballDrop = 0;
    game.feedback.good(CX, CY - 150, { text: 'NICE', color: C.good });
    game.fx.burst(CX, CY - 150, { color: C.gold, count: 12, speed: 280 });
    game.audio.tone('E5', 0.14, { wave: 'sine', volume: 0.20, slide: 160 });
    if (!milestoneShown && caught >= Math.ceil(TOTAL / 2)) {
      milestoneShown = true;
      game.fx.popup('HALFWAY!', CX, CY - 260, { color: C.gold, size: 38 });
      game.audio.play('se_milestone', 0.4);
    }
    if (caught >= TOTAL) {
      finished = true; ok = true;
      game.audio.play('se_success', 0.5);
      finish();
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) tapBrella(x, y);
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    if (!ok) game.audio.play('se_failure', 0.5);
    endWait = 1.3;
  }

  function updateCooldown(dt) {
    cdT += dt;
    var drop = DROP_TIMES[caught];
    ballDrop = Math.min(1, cdT / drop);
    if (cdT >= drop && !cdReady) {
      cdReady = true;
      game.audio.tone('C6', 0.08, { wave: 'triangle', volume: 0.13 });
    }
    if (cdT > drop + CATCH_WINDOW) {
      finished = true; ok = false;
      game.feedback.bad(CX + 101, BALL_Y, { text: 'LATE!' });
      finish();
    }
  }

  var demo = { t: 0, gx: CX, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.0;
    if (cyc < dt || demo.t <= dt) { cdT = 0; cdReady = false; ballDrop = 0; demo.tapped = false; }
    cdT += dt;
    var drop = DROP_TIMES[0];
    cdReady = cdT >= drop && cdT <= drop + CATCH_WINDOW;
    var rebound = Math.max(0, Math.min(1, (cdT - drop) / 0.8));
    ballDrop = cdT < drop ? cdT / drop : 1 - Math.sin(rebound * Math.PI) * 0.78;
    demo.press = cdReady;
    if (cdReady && !demo.tapped) {
      demo.tapped = true;
      game.fx.burst(CX + 101, BALL_Y, { color: C.gold, count: 10, speed: 260 });
      game.audio.tone('E5', 0.14, { wave: 'sine', volume: 0.13, slide: 160 });
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (cdT === undefined) initGame();
      bg();
      stepDemo(dt);
      paintPerformer(cdReady);
      paintBall(ballDrop);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.ink);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 40, C.ink);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      paintPerformer(false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(caught + ' / ' + TOTAL, W / 2, H * 0.13, 30, C.ink);
      if (!ok) txt('あと' + (TOTAL - caught) + '回!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.white);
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
        if (ok) game.end.success(caught, { caught: caught, total: TOTAL });
        else game.end.failure({ caught: caught, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      updateCooldown(dt);
    }
    if (shake > 0) shake -= dt;

    bg();
    paintPerformer(cdReady && !finished);
    if (!finished) paintBall(ballDrop);
    if (!finished && ready <= 0) {
      txt(cdReady ? '今！' : '玉が傘に届くまで待つ', CX, H * 0.82, cdReady ? 91 : 53, cdReady ? '#fff2a1' : C.white);
      if (cdReady) game.draw.line(CX - 66, H * 0.85, CX + 66, H * 0.85, '#fff2a1', 13);
    }

    txt(caught + ' / ' + TOTAL, W / 2, H * 0.06, 48, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (caught / TOTAL), 16, C.gold);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.72, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['G3', 0.3], ['B3', 0.3], ['D4', 0.3], ['G4', 0.6]], { tempo: 122, wave: 'square', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
