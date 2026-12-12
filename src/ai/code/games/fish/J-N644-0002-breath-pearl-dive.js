// J-N644-0002-breath-pearl-dive.js
// ブレスパールダイブ — 息が続く限り潜って真珠を集め、限界が来る前に自分の意思で浮上する
// 操作: 押し続けると潜って真珠を集める(酸素が減っていく)。規定数を集めたら指を離して浮上する
// 終わり: 離した時点で規定数以上の真珠を集めていれば成功。酸素切れまで潜り続けると失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: freedive_pearl_breath
// 世界観: 素潜り漁師が、限られた酸素だけを頼りに海底の真珠を集められるだけ集め、限界の直前で自ら判断して浮上する
// 残るもの: 正誤(CLEAR/GAME OVER) + 集めた真珠数
// スタイル: 90s HANDHELD COLOR
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s HANDHELD COLOR: 低彩度・少色、小画面前提の太い形
  var C = {
    bg: '#3a6ea5', bg2: '#1f4068', surface: '#7ec8e3',
    diver: '#f4d58d', diverDark: '#c99b3f', pearl: '#fef6e4', pearlShade: '#e8c766',
    good: '#8fd694', bad: '#e06c6c', gold: '#fef6e4', ink: '#0d1b2a', white: '#ffffff',
  };

  var GAME_TITLE = 'PEARL BREATH';
  var MAX_BREATH = 9.0;
  var TIME_LIMIT = MAX_BREATH;
  var PEARL_INTERVAL = 0.85;
  var NEEDED = 6;
  var DANGER_LEAD = 0.8;
  var CX = W * 0.5, SURF_Y = H * 0.30, DEEP_Y = H * 0.82;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var DIVER = [
    '.....ssssss.....', '...ssmmmmmmss...', '..smmhhhhmmbbs..',
    '..smhgggggmbbs..', '..smhgggggmmms..', '...ssmmmmmmsss..',
    '....sccccccs....', '..ssccccccccss..', '.sccccccccccccs.',
    '..sscccssccss...', '....scc..ccs....', '..ssscs..scss...'
  ];
  var diverPalette = { s: '#293250', m: '#bd8298', h: '#f2c7ad', b: '#eee1c4', g: '#507997', c: '#a37795' };
  var SHELL = [
    '..........rr..', '.......rrrrhr.', '....rrrhhhhhhr', '.rrrhhhhwhhhrr',
    'rhhhhwwwhhhrr.', '.rrrhhhhrrr...', '...rrrrr......'
  ];
  var shellPalette = { r: '#694a75', h: '#b987a5', w: '#f4dbc4' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#42688a'], [0.28, '#669ca8'], [0.31, '#3b7a91'],
      [0.62, '#315475'], [1, '#292c53']]);
    game.draw.line(0, SURF_Y, W, SURF_Y, '#b8ded5', 7);
    for (var i = 0; i < 11; i++) {
      var bx = (i * 193 + 21) % W;
      var by = SURF_Y + (H + i * 127 - (game.time.elapsed * (27 + i * 3)) % H) % (H - SURF_Y);
      game.draw.circle(bx, by, 4 + i % 5 * 3, '#a5cfd4', 0.31);
    }
    for (var k = 0; k < 8; k++) {
      var x = k * W / 7;
      var y = H * 0.95 + Math.cos(k * 1.54) * 50;
      game.draw.circle(x, y + 87, 112, '#3e3a63');
      game.draw.line(x - 59, y + 30, x + 28, y - 8, '#655077', 12);
    }
  }

  var pearls, charging, chargeT, danger, done, endWait, finished, ready, hitStop, shake, halfCalled, finger, rise;

  function initGame() {
    pearls = 0; charging = false; chargeT = 0; danger = false;
    done = false; endWait = 0; finished = false; halfCalled = false;
    ready = 0.8; hitStop = 0; shake = 0; finger = null; rise = 0;
  }

  function diverY() { return SURF_Y + Math.min(1, chargeT / MAX_BREATH) * (DEEP_Y - SURF_Y) * (1 - rise); }

  function startDive() {
    if (done || ready > 0 || hitStop > 0 || finished || charging) return false;
    charging = true;
    game.audio.tone(340, 0.16, { wave: 'sine', slide: -165, volume: 0.19 });
    return true;
  }

  function surfaceUp() {
    if (!charging || finished) return;
    charging = false;
    var y = diverY();
    if (pearls >= NEEDED) {
      ok = true; finished = true; hitStop = 0.2;
      game.feedback.good(CX, y, { text: 'CLEAR', color: C.good });
      game.fx.burst(CX, y, { color: C.gold, count: 22, speed: 380 });
      game.audio.play('se_success', 0.5);
    } else {
      ok = false; finished = true; hitStop = 0.25; shake = 0.2;
      game.feedback.bad(CX, y, { text: 'MISS' });
      game.audio.play('se_failure', 0.4);
    }
    finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state === S.PLAYING && startDive()) finger = id;
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== finger) return;
    finger = null;
    surfaceUp();
  });

  function stepPlay(dt) {
    if (!charging) return;
    var before = Math.floor(chargeT / PEARL_INTERVAL);
    chargeT += dt;
    var after = Math.floor(chargeT / PEARL_INTERVAL);
    if (after > before) {
      pearls++;
      var y = diverY();
      game.feedback.good(CX, y, { text: '+1', color: C.pearl });
      game.fx.burst(CX, y, { color: C.pearl, count: 10, speed: 260 });
      game.audio.tone(470 + Math.min(pearls, NEEDED) * 55, 0.14, { wave: 'triangle', slide: 190, volume: 0.22 });
      if (pearls === Math.ceil(NEEDED / 2) && !halfCalled) {
        halfCalled = true;
        game.fx.popup('NICE', CX, y - 120, { color: C.gold, size: 32 });
        game.audio.play('se_milestone', 0.35);
      }
    }
    if (!danger && chargeT >= MAX_BREATH - DANGER_LEAD) {
      danger = true;
      game.audio.tone(240, 0.3, { wave: 'triangle', slide: -135, volume: 0.23 });
    }
    if (chargeT >= MAX_BREATH) {
      charging = false; ok = false; finished = true; hitStop = 0.3; shake = 0.3;
      game.feedback.bad(CX, diverY(), { text: 'MISS' });
      game.audio.play('se_bad', 0.45);
      finish();
    }
  }

  function drawScene() {
    var y = diverY();
    var wobble = Math.sin(game.time.elapsed * 4) * 6;
    for (var i = 0; i < NEEDED; i++) {
      var shellX = CX + (i % 2 ? 112 : -112);
      var shellY = SURF_Y + (i + 1) * PEARL_INTERVAL / MAX_BREATH * (DEEP_Y - SURF_Y);
      if (i >= pearls) {
        game.draw.sprite(SHELL, shellPalette, shellX, shellY, 7, { anchor: 'center', flipX: i % 2 === 0 });
      }
      var markX = CX - (NEEDED - 1) * 27 + i * 54;
      game.draw.circle(markX, H * 0.21, 17, i < pearls ? '#f9ebc9' : '#3d5272');
      if (i < pearls) game.draw.circle(markX - 4, H * 0.21 - 4, 6, '#fff9e5');
    }
    game.draw.sprite(DIVER, diverPalette, CX + wobble, y, 14, { anchor: 'center' });
    if (danger) game.draw.circle(CX, y, 108, C.bad, 0.23);
    else if (charging && pearls >= NEEDED) {
      game.draw.line(CX + 119, y + 15, CX + 147, y - 14, '#f9ebc9', 7);
      game.draw.line(CX + 147, y - 14, CX + 175, y + 15, '#f9ebc9', 7);
    }
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  var demo = { t: 0, gx: CX + 142, gy: SURF_Y + 80, press: false };
  function stepDemo(dt) {
    var before = demo.t % 3.65;
    demo.t += dt;
    var cycle = demo.t % 3.65;
    var diveTime = Math.max(0, Math.min(NEEDED * PEARL_INTERVAL, (cycle - 0.25) * 2.7));
    var releaseAt = 0.25 + NEEDED * PEARL_INTERVAL / 2.7 + 0.22;
    chargeT = diveTime;
    pearls = Math.min(NEEDED, Math.floor((chargeT + 1e-8) / PEARL_INTERVAL));
    charging = cycle >= 0.25 && cycle < releaseAt;
    rise = Math.max(0, Math.min(1, (cycle - releaseAt) / 0.7));
    demo.press = charging;
    demo.gy = diverY() + 62;
    if (before < releaseAt && cycle >= releaseAt) {
      game.fx.burst(CX, diverY(), { color: C.pearl, count: 14, speed: 260 });
    }
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft = ROUND_DEADLINE;

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      roundTimeLeft = ROUND_DEADLINE;
      if (pearls === undefined) initGame();
      bg();
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      txt(GAME_TITLE, W / 2, H * 0.09, 40, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.13, 22, C.gold);
      txt('TAP TO START', W / 2, H * 0.94, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 46, ok ? C.good : C.bad);
      txt(pearls + ' / ' + NEEDED, W / 2, H * 0.14, 28, C.gold);
      if (!ok) txt('あと' + Math.max(1, NEEDED - pearls) + '個!', W / 2, H * 0.18, 22, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.white);
      return;
    }

    if (state === S.PLAYING && !done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; finished = true; finish(); }
    }
    if (done) {
      if (ok) rise = Math.min(1, rise + dt / 0.7);
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(pearls, { pearls: pearls, needed: NEEDED });
        else game.end.failure({ pearls: pearls, needed: NEEDED });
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
    drawScene();

    txt(pearls + ' / ' + NEEDED, W / 2, H * 0.06, 30, C.white);
    var bw = W - 120;
    var pct = Math.min(1, chargeT / MAX_BREATH);
    game.draw.rect(60, 150, bw, 16, C.ink, 0.35);
    game.draw.rect(60, 150, bw * (1 - pct), 16, danger ? C.bad : C.surface);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 54, C.gold);
    if (state === S.PLAYING) {
      game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
      game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    }
  });

  game.onStart(function() {
    game.audio.melody([['A3', 0.4], ['C4', 0.4], ['E4', 0.4], ['A4', 0.8]], { tempo: 100, wave: 'sine', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
