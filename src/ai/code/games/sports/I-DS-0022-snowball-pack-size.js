// I-DS-0022-snowball-pack-size.js
// スノーボールパック — 両手で挟んだ雪玉を押し固め、示された大きさまでちょうど縮める
// 操作: 画面を長押しすると雪玉が縮んでいく。示された目標サイズの輪に収まった瞬間に指を離す
// 終わり: 3球連続で目標の輪の中で離せば成功。小さすぎ/大きすぎで離す、または輪を通り過ぎると失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: snow_pack_contest
// 世界観: 雪祭りの玉投げ大会前の準備場。選手が審査員の示す規格の輪に合わせて雪玉を握り固め、投擲用に仕上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + 規格通りに仕上げた球数
// スタイル: 90s BIG SPRITE
// @art-direction: ice

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s BIG SPRITE: 画面の1/3を占める巨大キャラ、床に楕円影、背景は横1層
  var C = {
    bg: '#8fd0ff', bg2: '#cdeeff', snow: '#ffffff', snowShade: '#d6ecff',
    ring: '#ff8a3d', ringOk: '#3ddc84', ringBad: '#ff4d5e',
    good: '#3ddc84', bad: '#ff4d5e', gold: '#ffcc33', white: '#ffffff', ink: '#123a5e',
  };

  var GAME_TITLE = 'SNOW PACK';
  var CX = W * 0.5, CY = H * 0.46;
  var ROUNDS = 3;
  var START_R = 210;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var round, cleared, targetR, tol, curR, holding, done, endWait, finished, ready, hitStop, pressId, inRange;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#00000030', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var MITTEN = [
    '...llll.', '..lllll.', '.llllll.', 'lllllll.', 'llwwlll.',
    'llwwlll.', '.llllldd', '.llllldd', '..llll..'
  ];
  var RIGHT_MITTEN = MITTEN.map(function(row) { return row.split('').reverse().join(''); });
  var MITTEN_COLORS = { l: '#bc3d46', w: '#f5d395', d: '#772c43' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#294870'], [0.54, C.bg], [1, '#eaf8ff']]);
    game.draw.circle(W * 0.78, H * 0.19, 71, '#fff3d8');
    for (var i = -1; i < 10; i++) {
      var x = i * W / 8;
      var y = H * (0.36 - (i % 3) * 0.025);
      for (var branch = 0; branch < 5; branch++) {
        var width = 15 + branch * 12;
        var tip = y + branch * 25;
        game.draw.line(x - width, tip + 36, x, tip, '#254f62', 22);
        game.draw.line(x, tip, x + width, tip + 36, '#254f62', 22);
        game.draw.line(x, tip, x + width * 0.8, tip + 23, '#cadeec', 9);
      }
    }
    game.draw.gradient(H * 0.56, H, [[0, '#d6ecf7'], [1, '#f5fbff']]);
    for (var flag = 0; flag < 9; flag++) {
      var fx = 45 + flag * 125;
      var fy = H * 0.2 + Math.sin(flag * Math.PI / 8) * 46;
      game.draw.line(fx, fy, fx + 125, H * 0.2 + Math.sin((flag + 1) * Math.PI / 8) * 46, '#d8e9f5', 4);
      game.draw.rect(fx + 20, fy + 5, 44, 62, flag % 2 ? '#cf5555' : '#ffc260');
    }
    var t = game.time.elapsed;
    for (var flake = 0; flake < 34; flake++) {
      game.draw.circle((flake * 193 + Math.sin(t + flake) * 20 + W) % W,
        (flake * 97 + t * (22 + flake % 9)) % H, 3 + flake % 4, C.white, 0.64);
    }
  }

  function newTarget(r) {
    return 175 - r * 50;
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    round = 0; cleared = 0; done = false; endWait = 0; finished = false; holding = false;
    ready = 0.8; hitStop = 0; pressId = null; inRange = false;
    targetR = newTarget(0); tol = 22; curR = START_R;
  }

  function drawBall(r, color) {
    game.draw.circle(CX + r * 0.1, CY + r * 0.12, r, '#35597a', 0.22);
    game.draw.circle(CX, CY, r, '#7aa7c8');
    game.draw.circle(CX - r * 0.04, CY - r * 0.06, r * 0.92, C.snowShade);
    game.draw.circle(CX - r * 0.17, CY - r * 0.2, r * 0.73, color);
    for (var i = 0; i < 52; i++) {
      var angle = i * 2.39996;
      var spread = r * 0.82 * Math.sqrt(i / 52);
      game.draw.circle(CX + Math.cos(angle) * spread, CY + Math.sin(angle) * spread,
        r * (0.014 + i % 4 * 0.007), i % 3 ? '#82a9c8' : '#ffffff', 0.35);
    }
  }

  function drawStation(pressed) {
    drawBall(curR, C.snow);
    var color = inRange ? '#116745' : C.ring;
    for (var i = 0; i < 64; i++) {
      var a = i * Math.PI / 32;
      var b = a + Math.PI / 36;
      var r = i % 2 ? targetR - tol : targetR + tol;
      game.draw.line(CX + Math.cos(a) * r, CY + Math.sin(a) * r,
        CX + Math.cos(b) * r, CY + Math.sin(b) * r, color, inRange ? 8 : 5);
    }
    var gap = curR + (pressed ? 75 : 115);
    game.draw.sprite(MITTEN, MITTEN_COLORS, CX - gap, CY + 42, 19, { anchor: 'center' });
    game.draw.sprite(RIGHT_MITTEN, MITTEN_COLORS, CX + gap, CY + 42, 19, { anchor: 'center' });
    txt(inRange ? 'いま離す！' : '長押しで雪玉を輪に合わせる', CX, H * 0.67, 48, inRange ? '#116745' : C.ink);
  }

  function evalRelease(x, y) {
    if (done || ready > 0 || finished) return;
    var diff = Math.abs(curR - targetR);
    if (diff <= tol) {
      cleared++;
      game.feedback.good(x, y, { text: 'NICE', color: C.good });
      game.fx.burst(CX, CY, { color: C.gold, count: 16, speed: 320 });
      game.audio.play('se_powerup', 0.4);
      if (cleared === 2) game.fx.popup('あと1個!', CX, CY - 220, { color: C.gold, size: 34 });
      hitStop = 0.12;
      round++;
      if (round >= ROUNDS) { ok = true; finished = true; finish(); return; }
      targetR = newTarget(round); curR = START_R; inRange = false;
    } else {
      game.feedback.bad(x, y, { text: diff > 0 && curR > targetR ? 'BIG' : 'SMALL' });
      game.audio.play('se_bad', 0.4);
      hitStop = 0.3;
      ok = false; finished = true; finish();
    }
  }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || done || ready > 0 || hitStop > 0 || holding) return;
    pressId = id;
    holding = true;
    game.audio.play('se_tap', 0.06);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !holding || id !== pressId) return;
    holding = false;
    evalRelease(x, y);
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

  var demo = { t: 0, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cycle = demo.t % 3.2;
    targetR = 125;
    var squeeze = Math.min(1, cycle / 1.15);
    curR = START_R + (targetR - START_R) * squeeze;
    demo.press = cycle < 1.55;
    inRange = Math.abs(curR - targetR) <= tol;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (round === undefined) initGame();
      bg();
      stepDemo(dt);
      drawStation(demo.press);
      txt(GAME_TITLE, W / 2, H * 0.08, 64, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 38, C.ink);
      } else {
        txt('TAP TO START', W / 2, H * 0.92, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawBall(curR, ok ? C.good : C.bad);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(cleared + ' / ' + ROUNDS, W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt('あと' + (ROUNDS - cleared) + '個!', W / 2, H * 0.17, 24, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.ink);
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
        if (ok) game.end.success(cleared, { cleared: cleared, total: ROUNDS });
        else game.end.failure({ cleared: cleared, total: ROUNDS });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (holding && !finished) {
      curR = Math.max(30, curR - dt * 90);
      var fits = Math.abs(curR - targetR) <= tol;
      if (fits && !inRange) game.audio.tone('D6', 0.13, { wave: 'triangle', volume: 0.16 });
      inRange = fits;
      if (curR < targetR - tol) {
        game.feedback.bad(CX, CY, { text: 'SMALL' });
        game.audio.play('se_bad', 0.4); hitStop = 0.3;
        holding = false; ok = false; finished = true; finish();
      }
    }
    bg();
    drawStation(holding);

    txt(cleared + ' / ' + ROUNDS, W / 2, H * 0.06, 42, C.white);
    game.draw.rect(60, 150, W - 120, 16, '#00000018', 1);
    game.draw.rect(60, 150, (W - 120) * (cleared / ROUNDS), 16, C.gold);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['G4', 0.4], ['B4', 0.4], ['D5', 0.4], ['G5', 0.6]], { tempo: 120, wave: 'square', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
