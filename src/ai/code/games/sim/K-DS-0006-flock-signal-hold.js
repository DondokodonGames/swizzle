// K-DS-0006-flock-signal-hold.js
// フロックシグナル — 渡り鳥の羽ばたき周期を見極め、合図を送って隊列を保たせる
// 操作: 合図灯がフルチャージになった瞬間だけタップして群れに合図を送る。早押しは連打禁止
// 終わり: 規定回数(8回)正しく合図を送れば成功。3回早押し/送り損ねれば隊列が乱れて失敗
// @mechanic: cooldown_tap
// @theme: migratory_flock_guide
// 世界観: 渡り鳥の群れを先導する誘導灯係。羽ばたきの周期に合わせて合図灯を送り、隊列の乱れを防ぐ
// 残るもの: 正誤(CLEAR/GAME OVER) + 正しく送れた合図の回数
// スタイル: 90s 16bit
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 彩度高めの空、輪郭のあるスプライト
  var C = {
    sky1: '#7ec8ff', sky2: '#c8ecff', cloud: '#ffffff',
    bird: '#3a3a48', birdWing: '#5a5a70', lead: '#ffb020',
    signal: '#ffe066', signalDim: '#8a6a1a',
    good: '#3ddc6a', bad: '#ff4d5e', gold: '#ffd400', white: '#ffffff', ink: '#151515',
  };

  var GAME_TITLE = 'FLOCK SIGNAL';
  var TOTAL = 8;
  var MISS_LIMIT = 3;
  var LATE_WINDOW = 0.55;
  var CX = W * 0.5, CY = H * 0.42;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var BIRD = [
    ['w.........w', 'ww.......ww', '.ww..n..ww.', '..wwbnbww..', '...wbbbw...', '....bbb....', '.....b.....'],
    ['.....n.....', '...wwnww...', '.wwwbbbwww.', 'ww..bbb..ww', '....bbb....', '.....b.....']
  ];
  var FLOCK_PAL = { w: '#5a677d', n: '#efc997', b: '#263b53' };
  var LEAD_PAL = { w: '#a16d67', n: '#ffe6a4', b: '#794d57' };

  function bg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, '#adc4cf'], [0.45, '#edd0a0'], [0.7, '#7aa4a2'], [1, '#456b80']]);
    game.draw.circle(W * 0.77, H * 0.29, 98, '#fce0a5', 0.83);
    for (var i = 0; i < 16; i++) {
      var x = (i * 225 + t * 13) % (W + 260) - 130;
      var y = H * (0.17 + i % 5 * 0.06);
      game.draw.line(x, y, x + 125 + i % 4 * 21, y, '#f8e3c8', 7, 0.45);
    }
    for (var hill = 0; hill < 8; hill++) {
      var hx = hill * 170;
      game.draw.circle(hx, H * 0.65 + (hill * 31 % 70), 121 + hill % 3 * 22, '#6d8e91');
      game.draw.circle(hx + 55, H * 0.717 + (hill * 39 % 80), 123, '#5a8186');
    }
    game.draw.rect(0, H * 0.74, W, H * 0.26, '#557e8b');
    for (var wake = 0; wake < 27; wake++) {
      var wx = (wake * 169 + t * 44) % W;
      var wy = H * 0.755 + wake * 53 % 387;
      game.draw.line(wx, wy, wx + 37 + wake % 4 * 23, wy, '#a9c6bb', 4, 0.46);
    }
  }

  var round, misses, cdT, cooldown, ready, resolved, tight, flapPhase, done, endWait, finished, readyIn, hitStop, shake, flashOk, flashT;

  function newCooldown() { return 0.75 + Math.random() * 0.4; }

  function initGame() {
    round = 0; misses = 0; cdT = newCooldown(); cooldown = cdT; ready = false; resolved = false;
    tight = 1; flapPhase = 0; ok = false;
    done = false; endWait = 0; finished = false;
    readyIn = 0.8; hitStop = 0; shake = 0; flashOk = true; flashT = 0;
  }

  function scatter(amount) { tight = Math.max(0.15, tight - amount); }
  function converge(amount) { tight = Math.min(1, tight + amount); }

  function signal() {
    if (readyIn > 0 || done || finished || hitStop > 0) return;
    if (ready && !resolved) {
      resolved = true; round++;
      hitStop = 0.08;
      flashOk = true; flashT = 0.15;
      converge(0.35);
      game.feedback.good(CX, CY - 200, { text: 'GOOD' });
      game.audio.tone(720, 0.16, { wave: 'triangle', volume: 0.10, slide: 120 });
      if (round === Math.floor(TOTAL / 2)) { game.fx.popup(round + ' / ' + TOTAL, CX, CY - 260, { color: C.gold, size: 36 }); game.audio.play('se_milestone', 0.3); }
      if (round >= TOTAL) { ok = true; finished = true; finish(); return; }
      cdT = newCooldown(); cooldown = cdT; ready = false; resolved = false;
    } else if (!ready) {
      misses++;
      hitStop = 0.22; shake = 0.15;
      flashOk = false; flashT = 0.2;
      scatter(0.45);
      game.feedback.bad(CX, CY - 200, { text: 'EARLY' });
      game.audio.play('se_bad', 0.3);
      if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); return; }
      cdT = newCooldown(); cooldown = cdT; ready = false; resolved = false;
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) signal();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.2;
  }

  function stepRound(dt) {
    flapPhase += dt * 3;
    if (!ready) {
      cdT -= dt;
      if (cdT <= 0) { ready = true; resolved = false; cdT = 0; game.audio.tone(1010, 0.12, { wave: 'sine', volume: 0.12 }); }
    } else {
      cdT += dt;
      if (cdT >= LATE_WINDOW && !resolved) {
        resolved = true; misses++;
        hitStop = 0.22; shake = 0.15;
        flashOk = false; flashT = 0.2;
        scatter(0.4);
        game.feedback.bad(CX, CY - 200, { text: 'MISS' });
        game.audio.play('se_bad', 0.3);
        if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); return; }
        cdT = newCooldown(); cooldown = cdT; ready = false; resolved = false;
      }
    }
    converge(dt * 0.05);
  }

  var demo = { t: 0, gx: CX, gy: CY - 200, press: false, cdT: 0.9, ready: false, resolved: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.6;
    if (cyc < dt || demo.t <= dt) { demo.cdT = 0.9; cooldown = 0.9; demo.ready = false; demo.resolved = false; }
    flapPhase += dt * 3;
    demo.press = false;
    if (!demo.ready) {
      demo.cdT -= dt;
      if (demo.cdT <= 0) { demo.ready = true; demo.resolved = false; demo.cdT = 0; }
    } else if (demo.cdT > 0.12 && !demo.resolved) {
      demo.resolved = true; demo.press = true;
      game.feedback.good(CX, CY - 200, { text: 'GOOD' });
      flashOk = true; flashT = 0.15;
    }
    if (demo.ready) demo.cdT += dt;
    if (demo.cdT >= LATE_WINDOW) { demo.ready = false; demo.cdT = 0.9; }
    flashT = Math.max(0, flashT - dt);
    ready = demo.ready; cdT = demo.cdT;
  }

  function drawFlock() {
    var spread = 104 + (1 - tight) * 49;
    for (var i = -2; i <= 2; i++) {
      var loose = (1 - tight) * 125;
      var bx = CX + i * spread * 1.53 + Math.sin(flapPhase * 0.65 + i * 3) * loose * 0.45;
      var by = CY + Math.abs(i) * 94 + Math.sin(flapPhase * 1.5 + i) * (8 + loose) + Math.abs(i) * loose * 0.22;
      var frame = Math.floor(flapPhase * 2.4 + Math.abs(i) * 0.4) % BIRD.length;
      game.draw.sprite(BIRD[frame], i === 0 ? LEAD_PAL : FLOCK_PAL, bx, by, i === 0 ? 17 : 14, { anchor: 'center' });
    }
    var armed = ready && !done;
    var ly = CY - 200;
    game.draw.circle(CX, ly, 70, armed ? '#fff1a7' : '#52687a', armed ? 0.45 : 0.24);
    game.draw.rect(CX - 37, ly - 36, 74, 72, '#364856');
    game.draw.rect(CX - 27, ly - 24, 54, 46, armed ? '#ffed9d' : '#869293');
    if (flashT > 0 && flashOk) {
      var reach = (1 - flashT / 0.15) * 210;
      for (var r = -3; r <= 3; r++) game.draw.line(CX + r * reach * 0.28, ly + reach * 0.89, CX + r * reach * 0.26, ly + reach, '#fff0b0', 5, 0.72);
    }
    if (done) return;
    game.draw.rect(W * 0.14, H * 0.795, W * 0.72, 115, '#273d4d');
    var label = armed ? 'いまタップ　群れに合図' : '誘導灯が光るまで待つ';
    txt(label, CX, H * 0.823, 44, armed ? '#ffe7a2' : C.white);
    var fraction = armed ? Math.max(0, 1 - cdT / LATE_WINDOW) : Math.min(1, Math.max(0, 1 - cdT / cooldown));
    game.draw.rect(W * 0.2, H * 0.847, W * 0.6 * fraction, 9, armed ? '#ffe7a2' : '#9fc6bb');
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawFlock();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.ink);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawFlock();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(round + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.ink);
      if (!ok && TOTAL - round <= 3) txt('あと' + (TOTAL - round) + '回!', W / 2, H * 0.18, 26, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(round, { signals: round, total: TOTAL, misses: misses });
        else game.end.failure({ signals: round, total: TOTAL, misses: misses });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (readyIn > 0) {
      readyIn -= dt;
      if (readyIn <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      stepRound(dt);
    }
    if (flashT > 0) flashT -= dt;
    if (shake > 0) shake -= dt;

    bg();
    drawFlock();
    if (flashT > 0) game.draw.circle(CX, CY - 200, 60, flashOk ? C.good : C.bad, 0.3);

    txt(round + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.ink);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.35);
    game.draw.rect(60, 150, (W - 120) * (round / TOTAL), 16, C.gold);
    for (var m = 0; m < MISS_LIMIT; m++) {
      game.draw.circle(W - 60 - m * 34, 190, 10, m < misses ? C.bad : '#00000030');
    }
    if (readyIn > 0) txt(readyIn > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.68, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['A4', 0.3], ['C5', 0.3], ['E5', 0.4]], { tempo: 110, wave: 'triangle', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
