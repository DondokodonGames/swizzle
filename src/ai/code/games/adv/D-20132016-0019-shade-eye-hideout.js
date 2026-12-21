// D-20132016-0019-shade-eye-hideout.js
// シェイドハイド — 影に沈んだ廃墟を進む小さな影法師が、見張りの目が来た瞬間だけ指を押さえ続けて息を潜める
// 操作: 見張りの目が光る直前に指を画面に押し当て、目が去るまで離さず潜み続ける
// 終わり: 規定回数すべて見つからずやり過ごせば成功。目が来た瞬間に指を離しているか、目が去っても長押しを続けると失敗
// @mechanic: freeze
// @theme: ruined_shadow_hideout
// 世界観: 影に沈んだ廃墟を進む小さな影法師。徘徊する見張りの目に照らされる瞬間だけ息を潜め、見つからずに奥へ進む
// 残るもの: 正誤(CLEAR/GAME OVER) + やり過ごした回数
// スタイル: 70s MONO
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s MONO: 白ドット + カラーセロハンの帯
  var C = {
    bg1: '#141414', bg2: '#050505', ruin: '#2a2a2a', ruinDark: '#1a1a1a',
    eye: '#ff3344', eyeDim: '#5a1018', shadow: '#e8e8e8',
    good: '#e8e8e8', bad: '#ff3344', gold: '#ffe08a', white: '#f0f0f0', ink: '#000000',
  };

  var GAME_TITLE = 'SHADE HIDE';
  var TOTAL = 4;
  var CX = W * 0.5, CY = H * 0.5;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var cleared, holding, done, endWait, finished;
  var ready, hitStop, round, gaze, holdId, stalled, failReason;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  function bg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, '#171528'], [0.52, '#40374f'], [1, '#1b2033']]);
    game.draw.circle(W * 0.72, H * 0.24, 91, '#e9cbb6', 0.78);
    for (var ridge = 0; ridge < 10; ridge++) {
      var x = ridge * 112, y = H * 0.45 + ridge % 4 * 30;
      game.draw.rect(x, y, 98, H * 0.21, '#332a42');
      game.draw.rect(x + 11, y - 22, 38, 25, '#332a42');
    }
    for (var side = 0; side < 2; side++) {
      var sx = side ? W - 155 : 0;
      for (var row = 0; row < 9; row++) {
        var sy = H * 0.31 + row * 94;
        game.draw.rect(sx, sy, 155, 86, row % 2 ? '#534758' : '#484356');
        game.draw.line(sx + 12, sy + 5, sx + 129, sy + 5, '#716271', 3);
      }
    }
    for (var slab = 0; slab < 9; slab++) {
      var sy = H * 0.62 + slab * 62 + cleared * 9;
      game.draw.line(120, sy, W - 120, sy + (slab % 3) * 9, '#5a596b', 7);
      game.draw.line(251 + slab * 131 % 420, sy + 5, 235 + slab * 131 % 420, sy + 60, '#292b41', 5);
    }
    for (var mote = 0; mote < 16; mote++) {
      var mx = mote * 173 % W, my = H * 0.28 + (mote * 71 + t * 12) % (H * 0.5);
      game.draw.circle(mx, my, 3, '#d7b69c', 0.4);
    }
    game.draw.rect(W * 0.43, H * 0.35, W * 0.14, H * 0.17, '#756574');
    game.draw.rect(W * 0.455, H * 0.365, W * 0.09, H * 0.155, cleared === TOTAL ? '#efc693' : '#29263b');
  }

  // gaze phase: 'wait' -> 'telegraph'(0.6s) -> 'active'(1.0s) -> 完了で次round or 判定
  function newGaze() { return { phase: 'wait', t: Math.max(0.7, 1.5 - round * 0.08) }; }

  function initGame() {
    cleared = 0; holding = false; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; holdId = null; stalled = 0; failReason = ''; ok = false;
    round = 0; gaze = newGaze();
  }

  function drawShadow() {
    var y = H * 0.69 - Math.min(TOTAL, cleared) * 100;
    var t = game.time.elapsed;
    var bob = holding ? 0 : Math.sin(t * 7) * 8;
    var frames = holding ? ['....hh....','..hhhhhh..','.hheehhhh.','..hhhhhh..'] :
      ['....hh....','...hhhh...','..hheehh..','..hhhhhh..','...hhhh...','..hh..hh..','..h....h..'];
    game.draw.circle(CX, y + 28, 60, '#171a2c', 0.72);
    game.draw.sprite(frames, { h: holding ? '#3c3b55' : '#7e7895', e: '#f4ddad' }, CX, y - 33 + bob, 18, { anchor: 'center' });
  }

  function drawGaze() {
    if (gaze.phase === 'wait') return;
    var awake = gaze.phase === 'active';
    var col = awake ? '#dc7e8b' : '#e5af86';
    var x = CX + Math.sin(game.time.elapsed * 4) * (awake ? 142 : 58);
    var y = H * 0.26;
    if (awake) {
      for (var beam = -6; beam <= 6; beam++) {
        game.draw.line(x, y + 18, CX + beam * 48, H * 0.78 + beam * 5, col, 10, 0.11);
      }
    }
    var open = awake ? 48 : 13;
    for (var i = -7; i <= 7; i++) {
      var xx = x + i * 13;
      var hh = open * Math.sqrt(1 - (i / 7.5) * (i / 7.5));
      game.draw.line(xx, y - hh, xx, y + hh, '#513447', 18);
      game.draw.circle(xx, y - hh, 5, col);
      game.draw.circle(xx, y + hh, 5, col);
    }
    game.draw.circle(x, y, awake ? 25 : 9, col);
    game.draw.circle(x + 4, y, awake ? 11 : 4, '#261f33');
  }

  function drawCue() {
    if (done) return;
    var label = gaze.phase === 'wait' ? (holding ? '指を離して先へ進む' : '目が近づくまで進む') :
      gaze.phase === 'telegraph' ? 'まもなく見回り　長押し' : '指を離さず隠れる';
    game.draw.rect(W * 0.11, H * 0.808, W * 0.78, 111, '#24263a');
    txt(label, CX, H * 0.839, 45, gaze.phase === 'wait' ? C.white : '#ffcca4');
  }

  function resolveRoundSuccess() {
    cleared++;
    hitStop = 0.1;
    game.feedback.good(CX, CY, { text: 'GOOD', color: C.good });
    game.audio.play('se_good', 0.4);
    if (cleared === Math.ceil(TOTAL / 2)) { game.fx.popup(cleared + ' / ' + TOTAL, CX, H * 0.3, { color: C.gold, size: 40 }); game.audio.play('se_milestone', 0.4); }
    if (cleared >= TOTAL) { ok = true; finished = true; game.audio.play('se_success', 0.5); finish(); return; }
    round++;
    gaze = newGaze(); stalled = 0;
  }

  function caught(px, py, reason) {
    if (finished || done) return;
    hitStop = 0.35;
    failReason = reason || '見つかった';
    game.feedback.bad(px, py, { text: failReason });
    game.audio.play('se_bad', 0.4);
    ok = false; finished = true; finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || done || finished || ready > 0 || holdId !== null) return;
    holdId = id;
    holding = true;
    game.audio.play('se_tap', 0.06);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== holdId) return;
    holdId = null;
    if (done || finished || ready > 0) return;
    holding = false;
    if (gaze.phase === 'active') caught(x, y);
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    if (!ok) game.audio.play('se_failure', 0.5);
    endWait = 1.3;
  }

  function tickGaze(dt) {
    if (done || finished) return;
    if (gaze.phase === 'wait' && holding) {
      stalled += dt;
      if (stalled >= 2.4) caught(CX, H * 0.67, '出口へ進めなかった');
      return;
    }
    gaze.t -= dt;
    if (gaze.phase === 'wait' && gaze.t <= 0) { gaze.phase = 'telegraph'; gaze.t = 0.6; if (state === S.PLAYING) game.audio.tone(540, 0.18, { wave: 'sine', volume: 0.13 }); }
    else if (gaze.phase === 'telegraph' && gaze.t <= 0) { gaze.phase = 'active'; gaze.t = 0.9; if (!holding) caught(CX, H * 0.67); }
    else if (gaze.phase === 'active') {
      if (!holding) { caught(CX, CY); return; }
      if (gaze.t <= 0) { resolveRoundSuccess(); }
    }
  }

  var demo = { t: 0, gx: CX, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.6;
    if (cyc < dt || demo.t <= dt) { initGame(); }
    tickGaze(dt);
    var wantHold = gaze.phase === 'telegraph' || gaze.phase === 'active';
    demo.press = wantHold;
    if (wantHold && !holding) holding = true;
    if (!wantHold && holding) holding = false;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (cleared === undefined) initGame();
      bg();
      stepDemo(dt);
      drawGaze();
      drawShadow();
      drawCue();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.06, 42, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.11, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.gold);
      else txt('INSERT COIN', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (state === S.RESULT) {
      bg(); drawShadow();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.06, 46, ok ? C.good : C.bad);
      txt(cleared + ' / ' + TOTAL, W / 2, H * 0.11, 28, C.gold);
      if (!ok) txt(failReason, W / 2, H * 0.16, 34, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(cleared, { cleared: cleared, total: TOTAL });
        else game.end.failure({ cleared: cleared, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      tickGaze(dt);
    }

    bg();
    drawGaze();
    drawShadow();
    drawCue();

    txt(cleared + ' / ' + TOTAL, W / 2, H * 0.06, 30, C.white);
    game.draw.rect(60, H * 0.90, W - 120, 16, '#00000040');
    game.draw.rect(60, H * 0.90, (W - 120) * (cleared / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['D3', 0.6], ['F3', 0.6], ['A3', 0.6], ['D4', 1.2]], { tempo: 84, wave: 'sine', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
