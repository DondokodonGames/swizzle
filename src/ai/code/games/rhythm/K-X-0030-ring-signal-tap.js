// K-X-0030-ring-signal-tap.js
// リングシグナルタップ — 八方から迫る光の粒を、中央リングに触れる瞬間だけ弾く
// 操作: 中央のリングに光の粒が重なった一瞬(判定窓)でどこでもよいのでタップする
// 終わり: 規定8個を全て弾ければ成功。判定窓を外せば(早押し/見送り)失敗。開始から26秒で時間切れ
// @mechanic: timing_window
// @theme: signal_ring_operator
// 世界観: 高台の信号塔に一人立つ通信士。八方から届く光の粒信号を、中央の受信リングに重なる瞬間だけ弾いて送り返す
// 残るもの: 正誤(CLEAR/GAME OVER) + 弾けた個数とコンボ倍率
// スタイル: 80s NEON
// @art-direction: metal

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s NEON: 黒背景に発光する原色のライン、太いネオン管のような縁取り
  var C = {
    bg: '#08001a', bg2: '#160034', ring: '#2a1050', ringGlow: '#ff2e88',
    note: '#00e5ff', noteGlow: '#0a3a44', good: '#39ff6a', bad: '#ff3355',
    gold: '#ffe600', white: '#ffffff', ink: '#050008',
  };

  var GAME_TITLE = 'RING SIGNAL';
  var TOTAL = 8;
  var CX = W * 0.5, CY = H * 0.44;
  var R_TARGET = 210;
  var R_OUTER = 620;
  var WINDOW_PX = 78;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var caught, combo, bestCombo, done, endWait, finished;
  var ready, hitStop, note, round, noteDur;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var OPERATOR = ['..hhhh..', '.hhhhhh.', 'hhsssshh', 'hhskskhh', '..ssss..', '.jjjjjj.', 'jjjwwjjj', '..jjjj..'];

  function bg() {
    game.draw.gradient(0, H, [[0, '#100926'], [0.57, '#322654'], [1, '#11182b']]);
    for (var i = 0; i < 16; i++) {
      var x = i * 70, roof = H * 0.64 + (i * 43) % 179;
      game.draw.rect(x, roof, 65, H - roof, '#222541');
      for (var y = roof + 27; y < H * 0.83; y += 65) game.draw.rect(x + 18, y, 8, 18, '#c6977d', 0.75);
    }
    for (var dir = -1; dir <= 1; dir += 2) {
      game.draw.line(CX + dir * 205, H * 0.94, CX + dir * 89, CY + 160, '#1b1e3e', 26);
      game.draw.line(CX + dir * 198, H * 0.938, CX + dir * 82, CY + 160, '#686985', 6);
    }
    for (var row = 0; row < 5; row++) {
      var y = CY + 234 + row * 124, width = 200 + row * 42;
      game.draw.rect(CX - width / 2, y, width, 12, '#343955');
    }
    var deck = H * 0.846;
    game.draw.rect(CX - 164, deck, 328, 89, '#161829');
    game.draw.rect(CX - 164, deck, 328, 10, '#997994');
    game.draw.sprite(OPERATOR, {h:'#29233a',s:'#dda68d',k:C.ink,j:'#786aa5',w:'#bcdbee'}, CX, deck - 61, 17, { anchor: 'center' });
    for (var k = 0; k < TOTAL; k++) game.draw.rect(CX - 136 + k * 35, deck + 38, 21, 16, k < caught ? C.note : '#363951');
  }

  function drawRing(active) {
    for (var i = 0; i < 64; i++) {
      var a = i * Math.PI / 32, b = (i + 1) * Math.PI / 32;
      game.draw.line(CX + Math.cos(a) * R_TARGET, CY + Math.sin(a) * R_TARGET,
        CX + Math.cos(b) * R_TARGET, CY + Math.sin(b) * R_TARGET, '#532a66', 19);
      game.draw.line(CX + Math.cos(a) * R_TARGET, CY + Math.sin(a) * R_TARGET,
        CX + Math.cos(b) * R_TARGET, CY + Math.sin(b) * R_TARGET, active ? C.white : C.ringGlow, 6);
    }
    game.draw.circle(CX, CY, 11, active ? C.white : C.note);
  }

  function newNote(dur) {
    var a = game.random(0, Math.PI * 2);
    return { angle: a, t: 0, dur: dur, resolved: false };
  }

  function noteR(n) {
    var p = n.t / n.dur;
    return R_OUTER + (R_TARGET - R_OUTER) * p;
  }

  function inWindow(n) {
    return Math.abs(noteR(n) - R_TARGET) <= WINDOW_PX;
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    caught = 0; combo = 0; bestCombo = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; round = 0; noteDur = 1.3;
    note = newNote(noteDur);
  }

  function nextRound(success) {
    round++;
    if (success) noteDur = Math.max(0.7, noteDur - 0.07);
    note = newNote(noteDur);
  }

  function resolveTap(x, y) {
    if (state !== S.PLAYING || !note || note.resolved || ready > 0 || hitStop > 0 || done || finished) return;
    note.resolved = true;
    game.audio.play('se_tap', 0.15);
    if (inWindow(note)) {
      caught++; combo++; if (combo > bestCombo) bestCombo = combo;
      hitStop = 0.1;
      var nx = CX + Math.cos(note.angle) * R_TARGET, ny = CY + Math.sin(note.angle) * R_TARGET;
      game.feedback.good(nx, ny, { text: combo >= 4 ? 'PERFECT' : 'GOOD', color: C.good });
      game.fx.burst(nx, ny, { color: C.gold, count: 14, speed: 300 });
      game.audio.tone(540 + caught * 36, 0.14, { wave: 'triangle', volume: 0.19 });
      if (combo === 4) game.fx.popup('COMBO x2!', CX, CY - 260, { color: C.gold, size: 40 });
      if (caught >= TOTAL) { ok = true; finished = true; finish(); return; }
      nextRound(true);
    } else {
      combo = 0; hitStop = 0.35;
      game.feedback.bad(x, y, { text: 'MISS' });
      game.audio.play('se_bad', 0.4);
      ok = false; finished = true; finish(); return;
    }
  }

  game.onPress(resolveTap);

  game.onTap(function() {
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

  function drawNote(n) {
    if (!n) return;
    var r = noteR(n);
    var x = CX + Math.cos(n.angle) * r, y = CY + Math.sin(n.angle) * r;
    var trailR = Math.min(R_OUTER, r + 70);
    game.draw.line(x, y, CX + Math.cos(n.angle) * trailR, CY + Math.sin(n.angle) * trailR, C.note, 5);
    game.draw.circle(x, y, 33, C.note, 0.25);
    game.draw.circle(x, y, 17, C.note);
    game.draw.circle(x, y, 8, C.white);
  }

  var demo = { t: 0, gx: CX, gy: CY - R_TARGET - 60, press: false, n: null, dur: 1.0 };
  function stepDemo(dt) {
    demo.t += dt;
    if (round === undefined || round === null) initGame();
    if (!demo.n) { demo.n = newNote(demo.dur); }
    demo.n.t += dt;
    note = demo.n;
    var r = noteR(demo.n);
    var nx = CX + Math.cos(demo.n.angle) * r, ny = CY + Math.sin(demo.n.angle) * r;
    demo.gx = nx; demo.gy = ny;
    if (inWindow(demo.n) && !demo.n.telegraphed2) {
      demo.n.telegraphed2 = true;
      demo.press = true;
      game.feedback.good(nx, ny, { text: 'GOOD', color: C.good });

    }
    demo.press = inWindow(demo.n);
    if (noteR(demo.n) < R_TARGET - WINDOW_PX) {
      demo.n = null; demo.press = false;
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawRing(inWindow(note));
      txt('リングが白くなったら押す', CX, H * 0.92, 38, C.white);
      if (note) drawNote(note);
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
      bg();
      drawRing(false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(caught + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - caught) + '個!', W / 2, H * 0.18, 26, C.white);
      else txt('MAX COMBO ' + bestCombo, W / 2, H * 0.18, 26, C.white);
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
        if (ok) game.end.success(caught * 10 + bestCombo, { caught: caught, total: TOTAL, combo: bestCombo });
        else game.end.failure({ caught: caught, total: TOTAL, combo: bestCombo });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      var wasOpen = inWindow(note);
      note.t += dt;
      if (!wasOpen && inWindow(note)) game.audio.tone(460, 0.075, { wave: 'sine', volume: 0.14 });
      if (noteR(note) < R_TARGET - WINDOW_PX && !note.resolved) {
        // 判定窓を見送った(見逃し)
        note.resolved = true;
        combo = 0; hitStop = 0.35;
        var nx = CX + Math.cos(note.angle) * R_TARGET, ny = CY + Math.sin(note.angle) * R_TARGET;
        game.feedback.bad(nx, ny, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        ok = false; finished = true; finish();
      }
    }

    bg();
    drawRing(inWindow(note) && !finished);
    if (!finished) drawNote(note);

    txt(caught + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    if (combo >= 2) txt('COMBO ' + combo, W / 2, H * 0.90, 26, C.gold);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (caught / TOTAL), 16, C.gold);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
