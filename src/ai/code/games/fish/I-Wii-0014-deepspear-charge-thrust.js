// I-Wii-0014-deepspear-charge-thrust.js
// ディープスピア・チャージスラスト — 銛を押し続けて溜め、深度の的に合わせて前へ突き出す
// 操作: 押し続けると銛のバネが溜まる(溜めすぎると失速)。深度ゲージの光る帯に合わせて指を離して突く
// 終わり: 3投中、深度の帯に合わせられた回数が全3回なら成功。1回でも外せば失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: deep_sea_spear_diver
// 世界観: 深海の銛突き潜水士。光る深度ゲージの帯に合わせて銛を溜めて突き、闇に潜むちょうちんアンコウを仕留める
// 残るもの: 正誤(CLEAR/GAME OVER) + 突けた回数
// スタイル: 1BIT INK
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 1BIT INK: 白黒2値。線の太さで語る。危険のみ紅一色を例外使用
  var C = {
    bg: '#050508', bg2: '#0c0c14', ink0: '#f4f4f4', ink1: '#9a9aa4', ink2: '#3a3a44',
    danger: '#ff3344', gold: '#f4f4f4', ink: '#000000',
  };

  var GAME_TITLE = 'SPEAR THRUST';
  var SHOTS = 3;
  var CHARGE_MAX = 1.0;
  var CX = W * 0.5, DIVER_Y = H * 0.72;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var shotIdx, hits, charging, chargeT, thrown, thrownPower, target, tol, finger, cuePlayed;
  var done, endWait, finished, ready, hitStop, shake;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var DIVER_SPRITE = [
    '......wwww......', '....wwggggww....', '...wggbbbbggw...', '...wgwbbbbwgw...',
    '...wggggggggw...', '....wwggggww....', '.....wggggw.....', '...wwggggggww...',
    '..wggggwwggggw..', '...wggggggggw...', '....wgg..ggw....', '...wwgw..wgww...'
  ];
  var FISH_SPRITE = [
    '........ww.......', '.......w..w......', '......w..........',
    '.....wggggw...w..', '...wwggggggw.wgw.', '..wggwbbggggwggw.',
    '..wgggggggggggw..', '...wwggggggww.w..', '.....wwwwww......'
  ];
  var inkPalette = { w: '#f4f4f4', g: '#9696a1', b: '#272734' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#20202d'], [0.46, '#12121c'], [1, '#050508']]);
    for (var i = 0; i < 9; i++) {
      var y = H * 0.34 + i * 127;
      var bank = 92 + i % 4 * 28;
      game.draw.line(0, y - 49, bank, y + 32, '#343441', 23);
      game.draw.line(W, y + 10, W - bank, y + 78, '#242430', 28);
      var drift = (i * 153 + 90) % W;
      var bubble = (H * 2 + i * 261 - game.time.elapsed * 33) % H;
      game.draw.circle(drift, bubble, 3 + i % 4, '#90909e', 0.28);
    }
  }

  function depthY(power) { return DIVER_Y - power * (DIVER_Y - H * 0.20); }

  function newShot() {
    charging = false; chargeT = 0; thrown = false; cuePlayed = false; finger = null; thrownPower = 0;
    target = game.random(0.28, 0.82);
    tol = Math.max(0.09, 0.16 - shotIdx * 0.02);
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    shotIdx = 0; hits = 0; finished = false; done = false; endWait = 0;
    ready = 0.8; hitStop = 0; shake = 0;
    newShot();
  }

  function startCharge() {
    if (done || ready > 0 || hitStop > 0 || finished || thrown || charging) return false;
    charging = true; chargeT = 0;
    game.audio.play('se_tap', 0.1);
    return true;
  }

  function releaseCharge() {
    if (!charging) return;
    charging = false;
    thrown = true;
    thrownPower = Math.min(1, chargeT / CHARGE_MAX);
    resolveShot(thrownPower);
  }

  function resolveShot(power) {
    var hit = Math.abs(power - target) <= tol;
    hitStop = hit ? 0.14 : 0.3;
    var y = depthY(Math.min(1, power));
    if (hit) {
      hits++;
      game.feedback.good(CX, y, { text: 'HIT', color: C.ink0 });
      game.fx.burst(CX, y, { color: C.ink0, count: 16, speed: 320 });
      game.audio.tone(470 + hits * 105, 0.17, { wave: 'sine', slide: 190, volume: 0.25 });
      if (shotIdx === Math.floor(SHOTS / 2)) {
        game.fx.popup('HALFWAY!', CX, H * 0.16, { color: C.gold, size: 38 });
        game.audio.play('se_milestone', 0.5);
      }
    } else {
      game.feedback.bad(CX, y, { text: 'MISS' });
      shake = 0.25;
      game.audio.play('se_bad', 0.4);
    }
    if (!hit) { ok = false; finished = true; finish(); return; }
    shotIdx++;
    if (shotIdx >= SHOTS) { ok = hits >= SHOTS; finished = true; finish(); return; }
    newShot();
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); game.audio.bgm('bgm_dark', 0.06); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state === S.PLAYING && startCharge()) finger = id;
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== finger) return;
    finger = null;
    releaseCharge();
  });

  function stepPlay(dt) {
    if (charging) {
      chargeT += dt;
      if (!cuePlayed && chargeT / CHARGE_MAX >= target - tol) {
        cuePlayed = true;
        game.audio.tone(780, 0.08, { wave: 'sine', volume: 0.2 });
      }
      if (chargeT > CHARGE_MAX + 0.45) {
        charging = false; thrown = true; thrownPower = 1;
        resolveShot(1.3); // オーバーチャージは的を大きく外す
      }
    }
  }

  function drawGauge() {
    var x = CX + 164;
    var near = depthY(Math.max(0, target - tol));
    var far = depthY(Math.min(1, target + tol));
    game.draw.line(x, depthY(0), x, depthY(1), '#383848', 12);
    game.draw.line(x, near, x, far, '#adadb8', 22);
    game.draw.line(x - 21, depthY(target), x + 28, depthY(target), C.ink0, 4);
    if (charging || thrown) {
      var power = charging ? Math.min(1, chargeT / CHARGE_MAX) : thrownPower;
      var y = depthY(power);
      var inBand = Math.abs(power - target) <= tol;
      game.draw.circle(x, y, 19, inBand ? C.ink0 : C.ink1);
      game.draw.line(CX, DIVER_Y + 8, CX, y, inBand ? '#d9d9e1' : '#7d7d8d', 4);
      game.draw.line(CX - 20, y + 14, CX, y, C.ink0, 5);
      game.draw.line(CX, y, CX + 20, y + 14, C.ink0, 5);
    }
  }

  function drawDiver() {
    game.draw.sprite(DIVER_SPRITE, inkPalette, CX, DIVER_Y + 68, 14, { anchor: 'center' });
  }

  function drawTarget() {
    var y = depthY(target);
    var drift = 18 * Math.sin(game.time.elapsed * 3);
    game.draw.circle(CX, y, 104, '#8e8e9d', 0.15);
    game.draw.sprite(FISH_SPRITE, inkPalette, CX + drift, y, 15, { anchor: 'center' });
  }

  var demo = { t: 0, gx: CX, gy: DIVER_Y + 180, press: false };
  function stepDemo(dt) {
    var before = demo.t % 2.5;
    demo.t += dt;
    var cycle = demo.t % 2.5;
    target = Math.floor(demo.t / 2.5) % 2 ? 0.37 : 0.66; tol = 0.14;
    var release = 0.22 + target * CHARGE_MAX;
    charging = cycle >= 0.22 && cycle < release;
    chargeT = Math.max(0, cycle - 0.22);
    thrown = cycle >= release && cycle < 1.75;
    thrownPower = target;
    demo.gy = DIVER_Y + 180 - (charging ? 215 * chargeT : 0);
    demo.press = charging;
    if (before < release && cycle >= release) {
      game.fx.burst(CX, depthY(target), { color: C.ink0, count: 12, speed: 260 });
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawTarget();
      drawGauge();
      drawDiver();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.ink0);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.ink1);
      txt('TAP TO START', W / 2, H * 0.92, 36, C.ink0);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawDiver();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, C.ink0);
      txt(hits + ' / ' + SHOTS, W / 2, H * 0.13, 32, C.ink1);
      if (!ok) txt('あと' + Math.max(1, SHOTS - hits) + '本!', W / 2, H * 0.18, 26, C.danger);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink1);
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
        if (ok) game.end.success(hits, { hits: hits, total: SHOTS });
        else game.end.failure({ hits: hits, total: SHOTS });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      stepPlay(dt);
    }
    if (shake > 0) shake -= dt;

    bg();
    drawTarget();
    drawGauge();
    drawDiver();

    txt(hits + ' / ' + SHOTS, W / 2, H * 0.06, 32, C.ink0);
    game.draw.rect(60, 150, W - 120, 16, C.ink2, 0.6);
    game.draw.rect(60, 150, (W - 120) * (shotIdx / SHOTS), 16, C.ink0);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.45, 56, C.ink0);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
