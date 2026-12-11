// I-DS-0002-porthole-wipe.js
// ポートホール・ワイプ — 潜水艇の丸窓にびっしり付いた藻を、指でこすり続けて時間内に払い落とす
// 操作: 窓ガラスの上を指で素早く往復させてこする。動かし続けるほど藻が落ちる。止まっている間は落ちない
// 終わり: 時間内に窓を全部きれいにできれば成功。酸素(残り時間)が尽きれば失敗
// @mechanic: rub
// @theme: submarine_porthole_algae
// 世界観: 深海を進む小さな潜水艇。丸窓びっしりに藻が付いて外が見えない。乗員がガラスをこすって、窓の奥で光る深海魚を見つけようとする
// 残るもの: 正誤(CLEAR/GAME OVER・TIME UP) + 窓の清掃到達度%
// スタイル: TOON SHADE
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: くっきり太縁+ベタ塗り2〜3階調、彩度高め
  var C = {
    seaTop: '#1a5a8a', seaBot: '#052034', hull: '#3a4a5a', hullDark: '#22303c',
    glass: '#0a2a3a', algae: '#3a7a3a', algaeDark: '#245024',
    fish: '#ffb347', fishDark: '#c47a1a', good: '#5dffb0', bad: '#ff4d5e',
    gold: '#ffe14d', white: '#ffffff', ink: '#04141c',
  };

  var GAME_TITLE = 'PORTHOLE WIPE';
  var PX0 = W * 0.20, PX1 = W * 0.80, PY0 = H * 0.28, PY1 = H * 0.62;
  var COLS = 8, ROWS = 6;
  var CW = (PX1 - PX0) / COLS, CH = (PY1 - PY0) / ROWS;
  var RUB_RADIUS = 115, WEAR_RATE = 8.4, TIME_LIMIT = 11, CLEAR_GOAL = 97;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false, failReason = 'GAME OVER';

  var cells, clearedPct, lastX, lastY, finger, hasLast, timeLeft, done, endWait, finished, milestoneShown;
  var ready, hitStop, shake, wiperDir, wiperFlash;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var FISH = [
    '....ggggg.......', '..ggllllgg...g..', '.glwllllllggglg.', 'gldwlllllllllllg',
    '.gllllllbbggglg.', '..ggbbbbbgg..g..', '....ggggg.......'
  ];
  var fishPalette = { g: '#4e5970', l: '#f0b274', w: '#ffdda1', d: '#333c57', b: '#c67f73' };

  function seaBg() {
    game.draw.gradient(0, H, [[0, '#253e57'], [0.25, '#46586b'], [0.65, '#344b60'], [1, '#26374e']]);
    for (var i = 0; i < 10; i++) {
      var y = H * 0.18 + i * 130;
      game.draw.line(16, y, W - 16, y, '#4d6070', 5);
      game.draw.circle(48, y + 21, 8, '#9aa9ab');
      game.draw.circle(W - 48, y + 21, 8, '#9aa9ab');
    }
  }

  function cellClamp(cx, cy) {
    var dx = Math.abs(cx - (PX0 + PX1) / 2) / ((PX1 - PX0) / 2);
    var dy = Math.abs(cy - (PY0 + PY1) / 2) / ((PY1 - PY0) / 2);
    return Math.hypot(dx, dy) <= 1.08;
  }

  function initGame() {
    cells = [];
    for (var r = 0; r < ROWS; r++) {
      cells[r] = [];
      for (var c = 0; c < COLS; c++) {
        var cx = PX0 + (c + 0.5) * CW, cy = PY0 + (r + 0.5) * CH;
        cells[r][c] = { x: cx, y: cy, wear: cellClamp(cx, cy) ? 0 : 1 };
      }
    }
    clearedPct = 0; hasLast = false; finger = null; timeLeft = TIME_LIMIT; milestoneShown = false;
    done = false; endWait = 0; finished = false; ready = 0.8; hitStop = 0; shake = 0;
    ok = false; failReason = 'GAME OVER'; wiperDir = 0; wiperFlash = 0;
  }

  function drawPorthole() {
    var cx = (PX0 + PX1) / 2, cy = (PY0 + PY1) / 2;
    var radius = (PX1 - PX0) / 2;
    game.draw.circle(cx, cy + 12, radius + 46, '#26354c');
    game.draw.circle(cx, cy, radius + 35, '#ac866e');
    game.draw.circle(cx, cy, radius + 15, '#24384e');
    game.draw.circle(cx, cy, radius + 1, '#306878');
    for (var bolt = 0; bolt < 12; bolt++) {
      var a = bolt * Math.PI / 6;
      var x = cx + Math.cos(a) * (radius + 25), y = cy + Math.sin(a) * (radius + 25);
      game.draw.circle(x, y, 8, '#e1ba94');
      game.draw.line(x - 4, y - 1, x + 4, y + 1, '#705a65', 2);
    }
    var swim = game.time.elapsed * 0.88;
    game.draw.sprite(FISH, fishPalette, cx + Math.sin(swim) * 125, cy + Math.cos(swim) * 96,
      15, { anchor: 'center', flipX: Math.cos(swim) > 0 });
    for (var i = 0; i < 6; i++) {
      var yy = cy + 168 - (i * 101 + game.time.elapsed * 33) % 340;
      game.draw.circle(cx + (i * 87) % 180 - 90, yy, 5 + i * 2, '#adccc4', 0.45);
    }
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var cell = cells[r][c];
        if (cell.wear >= 0.98) continue;
        var fade = 1 - cell.wear;
        game.draw.circle(cell.x, cell.y, 42 + (c + r) % 3 * 4, '#567b62', fade * 0.84);
        game.draw.circle(cell.x - 11, cell.y + 6, 23, '#91a57a', fade * 0.7);
        game.draw.circle(cell.x + 15, cell.y - 12, 12, '#a9b18a', fade * 0.68);
      }
    }
  }

  function drawWiper(x, y, flash) {
    game.draw.circle(x, y, 38, '#4f435a');
    game.draw.circle(x + wiperDir * 7, y - 5, 32, flash > 0 ? '#fff0b8' : '#e9c582');
    game.draw.line(x - 20, y - 13, x + 18, y - 21, '#fbdfa2', 8);
  }

  function applyRub(x, y, dist) {
    var gain = WEAR_RATE * Math.min(1, dist / 26) * (1 / 60);
    var sum = 0, cnt = 0;
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var cell = cells[r][c];
        var d = Math.hypot(cell.x - x, cell.y - y);
        if (d < RUB_RADIUS) cell.wear = Math.min(1, cell.wear + gain * (1 - d / RUB_RADIUS));
        if (cellClamp(cell.x, cell.y)) { sum += cell.wear; cnt++; }
      }
    }
    clearedPct = cnt > 0 ? (sum / cnt) * 100 : 0;
  }

  function rubStroke(x, y) {
    var previous = clearedPct;
    if (hasLast) {
      var dist = Math.hypot(x - lastX, y - lastY);
      wiperDir = x >= lastX ? 1 : -1;
      if (dist > 4) {
        var steps = Math.ceil(dist / 28);
        for (var i = 1; i <= steps; i++) {
          applyRub(lastX + (x - lastX) * i / steps, lastY + (y - lastY) * i / steps, dist / steps);
        }
      }
    }
    lastX = x; lastY = y; hasLast = true;
    return clearedPct > previous + 0.1;
  }

  function onRubMove(x, y) {
    if (done || ready > 0 || finished) return;
    if (rubStroke(x, y) && wiperFlash <= 0) {
      wiperFlash = 0.12;
      game.audio.tone(185 + clearedPct * 3.4, 0.05, { wave: 'triangle', slide: 62, volume: 0.09 });
    }
    if (!milestoneShown && clearedPct >= 50) {
      milestoneShown = true;
      game.fx.popup('50 / ' + 100, x, y - 70, { color: C.gold, size: 36 });
      game.audio.play('se_milestone', 0.4);
    }
    if (clearedPct >= CLEAR_GOAL) {
      finished = true; ok = true; hitStop = 0.1;
      game.feedback.good(x, y, { text: 'CLEAR', color: C.good });
      game.fx.burst((PX0 + PX1) / 2, (PY0 + PY1) / 2, { color: C.gold, count: 20, speed: 380 });
      game.audio.play('se_success', 0.5);
      finish();
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || done || ready > 0 || finished || finger !== null) return;
    finger = id;
    hasLast = false;
    game.audio.play('se_tap', 0.06);
    game.fx.burst(x, y, { color: C.white, count: 4, speed: 90 });
    lastX = x; lastY = y; hasLast = true;
  });
  game.onMove(function(x, y, id) {
    if (state === S.PLAYING && id === finger) onRubMove(x, y);
  });
  game.onRelease(function(x, y, id) {
    if (id !== finger) return;
    finger = null;
    hasLast = false;
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  var demo = { t: 0, gx: (PX0 + PX1) / 2, gy: PY0 + 20, press: false, dir: 1 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.2;
    if (cyc < dt || demo.t <= dt) { initGame(); }
    demo.press = cyc < 3.6;
    if (demo.press) {
      var rowT = Math.min(1, cyc / 3.4);
      var y = PY0 + 20 + rowT * (PY1 - PY0 - 40);
      var x = (PX0 + PX1) / 2 + Math.sin(cyc * 16) * ((PX1 - PX0) / 2 - 20);
      rubStroke(x, y);
      demo.gx = x; demo.gy = y;
    } else {
      hasLast = false;
    }
    if (!milestoneShown && clearedPct >= 50) { milestoneShown = true; game.audio.play('se_milestone', 0.25); }
    if (clearedPct >= CLEAR_GOAL) {
      game.feedback.good(demo.gx, demo.gy, { text: 'CLEAR', color: C.good });
      demo.t = -1.0;
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (cells === undefined) initGame();
      seaBg();
      if (demo.t >= 0) stepDemo(dt); else demo.t += dt;
      drawPorthole();
      drawWiper(demo.gx, demo.gy, 0);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.10, 42, C.white);
      txt('BEST ' + (game.best > 0 ? game.best + '%' : '-'), W / 2, H * 0.145, 24, C.gold);
      txt('TAP TO START', W / 2, H * 0.91, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      seaBg();
      drawPorthole();
      txt(ok ? 'CLEAR' : failReason, W / 2, H * 0.10, 46, ok ? C.good : C.bad);
      var pctR = Math.round(clearedPct);
      txt(pctR + ' / ' + 100, W / 2, H * 0.145, 30, C.gold);
      if (!ok && pctR >= 70) txt('あと少し!', W / 2, H * 0.19, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.90, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var pct = Math.round(clearedPct);
        if (ok) game.end.success(pct, { pct: pct }); else game.end.failure({ pct: pct });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        finished = true; ok = false; failReason = 'TIME UP'; hitStop = 0.2; shake = 0.15;
        game.feedback.bad((PX0 + PX1) / 2, (PY0 + PY1) / 2, { text: 'TIME UP' });
        game.audio.play('se_failure', 0.4);
        finish();
      }
    }
    if (shake > 0) shake -= dt;
    if (wiperFlash > 0) wiperFlash -= dt;

    seaBg();
    drawPorthole();
    if (!finished && hasLast) drawWiper(lastX, lastY, wiperFlash);

    txt(Math.round(clearedPct) + ' / ' + 100, W / 2, H * 0.08, 32, C.white);
    game.draw.rect(60, H * 0.68, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, H * 0.68, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 16, timeLeft < 3 ? C.bad : C.good);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.80, 58, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['C4', 0.2], ['E4', 0.2], ['G4', 0.2], ['C5', 0.4]], { tempo: 120, wave: 'sine', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
