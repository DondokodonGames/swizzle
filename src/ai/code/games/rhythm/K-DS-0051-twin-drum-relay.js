// K-DS-0051-twin-drum-relay.js
// ツインドラム・リレー — 左右交互に灯る太鼓を、合図の光に合わせて交互に叩き続ける
// 操作: 光った側の太鼓(左または右)を、光ったタイミングでタップして叩く。左右交互に来る
// 終わり: 規定回数(10回)を交互に外さず叩ければ成功。3回外せば失敗
// @mechanic: alternate_tap
// @theme: twin_drum_shrine
// 世界観: 祭りの櫓に据えられた対の太鼓。左右交互に灯る合図の光に合わせて、太鼓打ちが交互打ちで囃子を刻む
// 残るもの: 正誤(CLEAR/GAME OVER) + 打てた回数
// スタイル: 8bit HOME
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HOME: 16色相当の平坦色、大きめピクセル境界、控えめグラデ
  var C = {
    bg: '#1a1030', bg2: '#2c1c48', yagura: '#3a2858', yaguraDark: '#241638',
    drumL: '#ff5a3d', drumR: '#3dc8ff', drumDark: '#3a1a10', lit: '#ffe14d',
    good: '#4dff8a', bad: '#ff4d5e', gold: '#ffd400', white: '#ffffff', ink: '#0a0618',
  };

  var GAME_TITLE = 'DRUM RELAY';
  var TOTAL = 10;
  var MAX_MISS = 3;
  var LX = W * 0.28, RX = W * 0.72, DY = H * 0.5;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var OPEN = 0.25, CLOSE = 0.85;
  var DRUMMER = [
    '...hhhhhh...', '..hhhhhhhh..', '...wwwwww...', '...sissis...',
    '...ssssss...', '....ssss....', '..jjjjjjjj..', '.jjjwwjjjjj.',
    'ssjjwwjjjjss', '..jjjjjjjj..', '...nnnnnn...', '...nn..nn...'
  ];
  var PAL = { h: '#342237', w: '#ffe4ab', s: '#f2ad80', i: '#492b41', j: '#a13950', n: '#3e3458' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#241938'], [0.62, '#64415a'], [1, '#28243d']]);
    for (var roof = 0; roof < 9; roof++) {
      game.draw.rect(55 + roof * 28, 300 - roof * 12, W - 110 - roof * 56, 22, roof % 2 ? '#33283f' : '#514056');
    }
    game.draw.rect(82, 322, W - 164, 35, '#8c5749');
    for (var lamp = 0; lamp < 7; lamp++) {
      var x = 128 + lamp * 137;
      game.draw.line(x, 357, x, 420, '#e1aa74', 5);
      game.draw.circle(x, 448, 63, '#c35d4d', 0.3);
      game.draw.rect(x - 31, 419, 62, 58, lamp % 2 ? '#f2a65f' : '#df7555');
      game.draw.line(x - 30, 447, x + 30, 447, '#ffcc9b', 5);
    }
    for (var col of [122, W - 122]) {
      game.draw.rect(col - 19, 354, 38, 1040, '#5b3e49');
      game.draw.rect(col - 11, 354, 9, 1040, '#a36b56');
    }
    game.draw.rect(0, 1280, W, H - 1280, '#422d43');
    for (var slat = 0; slat < 9; slat++) {
      game.draw.line(0, 1306 + slat * 67, W, 1306 + slat * 67, '#72504f', 4);
    }
    game.draw.sprite(DRUMMER, PAL, W / 2, DY + 120, 23, { anchor: 'center' });
  }

  var hits, missCount, done, endWait, finished;
  var ready, hitStop;
  var side, beatT, beatDur, resolved, hitFlashL, hitFlashR;

  function newBeat(idx) {
    beatDur = Math.max(0.5, 0.92 - idx * 0.045);
    beatT = 0; resolved = false;
  }

  function initGame() {
    hits = 0; missCount = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0;
    side = 'L'; hitFlashL = 0; hitFlashR = 0;
    newBeat(0);
  }

  function resolveHit(tapSide) {
    if (resolved || ready > 0 || hitStop > 0 || done || finished) return;
    resolved = true;
    var p = beatT / beatDur;
    var correctSide = (tapSide === side);
    var inWindow = p > OPEN && p < CLOSE;
    var good = correctSide && inWindow;
    hitStop = good ? 0.06 : 0.26;
    if (tapSide === 'L') hitFlashL = 0.15; else hitFlashR = 0.15;
    if (good) {
      hits++;
      game.feedback.good(tapSide === 'L' ? LX : RX, DY, { text: 'HIT', color: C.good });
      game.fx.burst(tapSide === 'L' ? LX : RX, DY, { color: C.gold, count: 10, speed: 260 });
      drumSound(tapSide, 1);
      if (hits === Math.ceil(TOTAL / 2)) game.fx.popup('HALFWAY!', W * 0.5, H * 0.3, { color: C.gold, size: 40 });
    } else {
      missCount++;
      game.feedback.bad(tapSide === 'L' ? LX : RX, DY, { text: 'MISS' });
      game.audio.play('se_bad', 0.35);
    }
    if (missCount >= MAX_MISS) { ok = false; finished = true; finish(); return; }
    if (hits >= TOTAL) { ok = true; finished = true; finish(); return; }
    side = (side === 'L') ? 'R' : 'L';
    newBeat(hits);
  }

  game.onPress(function(x, y) {
    if (state !== S.PLAYING) return;
    var tapSide = x < W * 0.5 ? 'L' : 'R';
    game.audio.play('se_tap', 0.05);
    resolveHit(tapSide);
  });

  game.onTap(function(x, y) {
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

  function drumSound(lane, volume) {
    var pitch = lane === 'L' ? 126 : 191;
    game.audio.tone(pitch, 0.22, { wave: 'triangle', slide: -68, volume: 0.22 * volume });
    game.audio.tone(pitch * 4, 0.06, { wave: 'sine', slide: -120, volume: 0.14 * volume });
  }

  function drawDrum(x, isNext, flash, color) {
    var phase = beatT / beatDur;
    var lit = isNext && hitStop <= 0 && phase > OPEN && phase < CLOSE;
    var y = DY + (flash > 0 ? 13 : 0);
    game.draw.line(x - 122, y + 100, x - 171, y + 265, '#593b43', 23);
    game.draw.line(x + 122, y + 100, x + 171, y + 265, '#593b43', 23);
    game.draw.rect(x - 145, y - 54, 290, 205, '#703b43');
    for (var i = -4; i <= 4; i++) {
      var px = x + i * 31;
      game.draw.line(px, y - 40, x + i * 23, y + 141, '#d09165', 5);
    }
    if (lit) game.draw.circle(x, y - 62, 174, C.lit, 0.22);
    game.draw.circle(x, y - 62, 149, color);
    game.draw.circle(x, y - 62, 128, flash > 0 || lit ? '#fff0b9' : '#d9ae83');
    game.draw.circle(x, y - 62, 86, lit ? C.lit : '#a77466', 0.38);
    txt(x === LX ? '左' : '右', x, y - 48, 63, '#40253d');
    if (isNext) txt(lit ? 'いま叩く' : '次', x, y + 335, 45, lit ? C.lit : C.white);
  }

  var demo = { t: 0, gx: LX, gy: DY - 80, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.0;
    if (cyc < dt || demo.t <= dt) { hits = 0; side = 'L'; newBeat(0); }
    beatT += dt;
    var p = Math.min(1, beatT / beatDur);
    var tx = side === 'L' ? LX : RX;
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 7);
    demo.gy = DY - 80;
    if (p > OPEN && p < 0.5 && !demo.hit) {
      demo.hit = true;
      demo.press = true;
      if (side === 'L') hitFlashL = 0.15; else hitFlashR = 0.15;
      game.feedback.good(tx, DY, { text: 'HIT', color: C.good, sound: false });
      drumSound(side, 0.5);
    }
    if (p >= 1) { side = side === 'L' ? 'R' : 'L'; newBeat(1); demo.hit = false; demo.press = false; }
  }

  game.onUpdate(function(dt) {
    if (hitFlashL > 0) hitFlashL -= dt;
    if (hitFlashR > 0) hitFlashR -= dt;

    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawDrum(LX, side === 'L', hitFlashL, C.drumL);
      drawDrum(RX, side === 'R', hitFlashR, C.drumR);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawDrum(LX, false, 0, C.drumL);
      drawDrum(RX, false, 0, C.drumR);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(hits + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - hits) + '回!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(hits, { hits: hits, misses: missCount });
        else game.end.failure({ hits: hits, misses: missCount });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      beatT += dt;
      if (beatT / beatDur >= 1 && !resolved) {
        resolved = true;
        missCount++;
        hitStop = 0.26;
        game.feedback.bad(side === 'L' ? LX : RX, DY, { text: 'MISS' });
        game.audio.play('se_bad', 0.35);
        if (missCount >= MAX_MISS) { ok = false; finished = true; finish(); }
        else { side = side === 'L' ? 'R' : 'L'; newBeat(hits); }
      }
    }

    bg();
    drawDrum(LX, !finished && ready <= 0 && side === 'L', hitFlashL, C.drumL);
    drawDrum(RX, !finished && ready <= 0 && side === 'R', hitFlashR, C.drumR);

    txt(hits + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (hits / TOTAL), 16, C.gold);
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.circle(W - 60 - m * 34, 210, 12, m < missCount ? C.bad : '#ffffff40');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
