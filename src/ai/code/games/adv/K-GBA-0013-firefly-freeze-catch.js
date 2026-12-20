// K-GBA-0013-firefly-freeze-catch.js
// ホタル待ち伏せ — 枝先で休むホタルを、翅が震えて飛び立つ直前の一瞬だけタップして捕まえる
// 操作: ホタルが休んでいる間は待ち、翅が震え始めたその一瞬でタップする(早すぎ/遅すぎは失敗)
// 終わり: 規定数(5匹)を全て正しく捕まえれば成功。1回でも早押し/逃せば失敗
// @mechanic: cooldown_tap
// @theme: night_marsh_firefly
// 世界観: 夜の湿地の一本の枝。休むホタルを驚かせず、飛び立つ直前の翅の震えだけを狙って網を振る採集者
// 残るもの: 正誤(CLEAR/GAME OVER) + 捕まえた匹数
// スタイル: 90s 16bit
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 多色・高彩度、2〜3層の背景で奥行き
  var C = {
    sky1: '#0a1230', sky2: '#141c3c', hill: '#0d1a1a', hill2: '#122622',
    branch: '#3a2418', leaf: '#1e4020', firefly: '#3a4a2a', fireflyLit: '#c8ff5a',
    accent: '#7affd6', good: '#4dff8a', bad: '#ff4d5e', gold: '#ffe86a',
    white: '#f0fff0', ink: '#04100a',
  };

  var GAME_TITLE = 'FIREFLY WAIT';
  var TOTAL = 5;
  var PX = W * 0.5, PY = H * 0.42;
  var REST_T = [0.95, 0.85, 0.75, 0.65, 0.6];
  var TWITCH_T = 0.5;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var FIREFLY_SPRITE = [
    '....n....', '...nnn...', '..wbbbw..', '.wwbbbww.', '..wwgww..', '...ggg...', '....g....'
  ];
  var COLLECTOR = [
    '.....hhh....', '....hhhhh...', '...hhhhhhh..', '....hsss....', '....hsks....',
    '...rttts....', '..rtttttss..', '..rrttttt.s.', '...ttttt....', '....bbb.....',
    '...bb.bb....', '..cc...cc...'
  ];
  var COAT = { h: '#584e51', s: '#d5a484', k: '#302938', r: '#92666a', t: '#4b7277', b: '#263c4f', c: '#182b38' };

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  function bg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, '#111930'], [0.48, '#254455'], [1, '#0e2630']]);
    game.draw.circle(W * 0.73, H * 0.235, 74, '#cad9c6', 0.76);
    game.draw.circle(W * 0.76, H * 0.215, 64, '#24384b');
    for (var i = 0; i < 8; i++) {
      var x = i * W / 7;
      game.draw.circle(x, H * 0.474 + Math.sin(i * 3) * 49, 119 + i % 3 * 38, '#1a3540');
    }
    game.draw.gradient(H * 0.49, H * 0.80, [[0, '#244451'], [1, '#172e3b']]);
    for (var r = 0; r < 24; r++) {
      var wx = r * 173 % W + Math.sin(t * 0.9 + r) * 12;
      var wy = H * 0.51 + (r * 97 % 486);
      game.draw.line(wx, wy, wx + 32 + r % 4 * 20, wy, '#9fc3af', 4, 0.12 + r % 4 * 0.05);
    }
    for (var reed = 0; reed < 64; reed++) {
      var rx = reed * 127 % W;
      var ry = H * (0.68 + (reed % 4) * 0.065);
      var lean = Math.sin(t + reed) * 17 + (reed % 3 - 1) * 31;
      var height = 52 + reed % 7 * 19;
      var stalk = reed % 3 ? '#244c48' : '#54715b';
      game.draw.line(rx, ry + 94, rx + lean, ry - height, stalk, reed % 3 + 4);
      if (reed % 5 === 0) game.draw.line(rx + lean, ry - height, rx + lean - 3, ry - height - 23, '#514737', 10);
    }
    game.draw.line(24, PY + 150, PX - 118, PY + 28, '#292628', 39);
    game.draw.line(PX - 118, PY + 28, PX + 112, PY - 3, '#533d37', 25);
    game.draw.line(PX - 112, PY + 18, PX + 108, PY - 12, '#8a6350', 5);
    for (var leaf = 0; leaf < 5; leaf++) {
      var lx = PX - 220 + leaf * 65, ly = PY + 35 - leaf * 8;
      game.draw.line(lx, ly, lx + 38, ly - 49, '#4f705c', 8);
      game.draw.line(lx + 29, ly - 39, lx + 65, ly - 63, '#6d8a69', 14);
    }
  }

  var caught, round, phase, phaseT, twitch, swing, escape, reason;
  var done, endWait, finished;
  var ready, hitStop;

  function newFirefly() {
    phase = 'rest'; phaseT = 0; twitch = 0;
  }

  function initGame() {
    caught = 0; round = 0; swing = 0; escape = 0; reason = ''; ok = false;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0;
    newFirefly();
  }

  function resolveTap() {
    if (finished || done || ready > 0 || hitStop > 0 || phase === 'caught') return;
    if (phase === 'twitch') {
      swing = 0.32;
      caught++; hitStop = 0.12;
      game.feedback.good(PX, PY, { text: 'GOT IT', color: C.good });
      game.fx.burst(PX, PY, { color: C.fireflyLit, count: 16, speed: 280 });
      game.audio.tone(932, 0.20, { wave: 'triangle', volume: 0.12 });
      if (caught === Math.ceil(TOTAL / 2)) game.fx.popup(caught + ' / ' + TOTAL, PX, PY - 180, { color: C.gold, size: 40 });
      phase = 'caught';
      if (caught >= TOTAL) { ok = true; finished = true; finish(); }
    } else {
      miss('早すぎた');
    }
  }

  function miss(message) {
    reason = message;
    phase = 'escaped'; escape = 0;
    game.feedback.bad(PX, PY, { text: message });
    game.audio.tone(391, 0.23, { wave: 'triangle', volume: 0.12, slide: -210 });
    ok = false; finished = true; finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state !== S.PLAYING) return;
    resolveTap();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function stepGame(dt) {
    if (finished) return;
    var rest = REST_T[Math.min(round, REST_T.length - 1)];
    phaseT += dt;
    if (phase === 'rest') {
      if (phaseT >= rest) {
        phase = 'twitch'; phaseT = 0;
        game.audio.tone(1245, 0.12, { wave: 'sine', volume: 0.12 });
      }
    } else if (phase === 'twitch') {
      twitch = Math.sin(phaseT * 40) * 6;
      if (phaseT >= TWITCH_T) miss('飛び立った');
    } else if (phase === 'caught' && swing <= 0) {
      round++; newFirefly();
    }
  }

  function drawFirefly() {
    if (phase === 'caught' || phase === 'done' || escape > 0.85) return;
    var lit = phase === 'twitch' || phase === 'escaped';
    var fx = PX + (lit ? twitch : 0) + escape * 470;
    var fy = PY - 52 - escape * 490;
    var glow = lit ? 74 : 39;
    game.draw.circle(fx, fy + 12, glow, C.fireflyLit, lit ? 0.28 : 0.12);
    game.draw.circle(fx, fy + 12, glow * 0.66, '#eaff9c', 0.25);
    if (lit) {
      var flap = 28 + Math.abs(Math.sin(game.time.elapsed * 36)) * 29;
      game.draw.line(fx - flap, fy - 18, fx - 8, fy, '#d2f5d9', 9);
      game.draw.line(fx + flap, fy - 18, fx + 8, fy, '#d2f5d9', 9);
    }
    game.draw.sprite(FIREFLY_SPRITE, { n: '#1d3039', b: '#4b6c4c', w: '#96b9a0', g: lit ? '#edff9c' : '#a1c657' }, fx, fy, 11, { anchor: 'center' });
  }

  function drawCollector() {
    var x = W * 0.23, y = H * 0.738;
    var reach = swing > 0 ? Math.sin(Math.PI * swing / 0.32) : 0;
    var hx = W * 0.35 + reach * W * 0.14, hy = H * 0.58 - reach * H * 0.18;
    game.draw.sprite(COLLECTOR, COAT, x, y, 18, { anchor: 'center' });
    game.draw.line(x + 72, y - 26, hx, hy, '#ba9771', 12);
    game.draw.circle(hx, hy, 64, '#b4d9cc', 0.2);
    for (var i = 0; i < 16; i++) {
      var a = i * Math.PI / 8, b = a + Math.PI / 8;
      game.draw.line(hx + Math.cos(a) * 66, hy + Math.sin(a) * 66, hx + Math.cos(b) * 66, hy + Math.sin(b) * 66, '#c5dcd4', 5);
    }
    for (var m = -2; m <= 2; m++) {
      game.draw.line(hx - 42, hy + m * 17 - 18, hx + 42, hy + m * 17 + 18, '#b4d9cc', 2, 0.53);
    }
  }

  function drawCue() {
    if (done) return;
    var lit = phase === 'twitch';
    var label = phase === 'rest' ? '翅が震えるまで待つ' : lit ? 'いまタップ' : '網ですくった';
    game.draw.rect(W * 0.15, H * 0.81, W * 0.7, 99, '#172b3a');
    txt(label, PX, H * 0.837, 44, lit ? C.fireflyLit : C.white);
    if (lit) game.draw.rect(W * 0.21, H * 0.854, W * 0.58 * Math.max(0, 1 - phaseT / TWITCH_T), 8, C.fireflyLit);
  }

  var demo = { t: 0, gx: PX, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.3;
    if (cyc < dt || demo.t <= dt) { phase = 'rest'; phaseT = 0; round = 0; swing = 0; }
    phaseT += dt;
    var restD = 1.1;
    if (phase === 'rest') {
      demo.gx = PX; demo.gy = H * 0.86; demo.press = false;
      if (phaseT >= restD) { phase = 'twitch'; phaseT = 0; }
    } else if (phase === 'twitch') {
      twitch = Math.sin(phaseT * 40) * 6;
      if (phaseT < dt) { demo.gx = PX; demo.gy = PY - 30; }
      demo.press = phaseT < 0.22;
      if (phaseT >= TWITCH_T) { phase = 'done'; swing = 0.32; }
    } else {
      demo.press = false;
    }
  }

  game.onUpdate(function(dt) {
    swing = Math.max(0, (swing || 0) - dt);
    if (phase === 'escaped') escape += dt;
    if (state === S.ATTRACT) {
      if (phase === undefined) initGame();
      bg();
      stepDemo(dt);
      drawFirefly();
      drawCollector();
      drawCue();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 24 });
      txt(GAME_TITLE, W / 2, H * 0.1, 44, C.white);
      txt('BEST ' + (game.best > 0 ? game.best + '/' + TOTAL : '-'), W / 2, H * 0.14, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawFirefly();
      drawCollector();
      drawCue();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.1, 50, ok ? C.good : C.bad);
      txt(caught + ' / ' + TOTAL, W / 2, H * 0.16, 32, C.gold);
      if (!ok) txt(reason, W / 2, H * 0.21, 36, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.white);
      return;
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
    } else {
      stepGame(dt);
    }

    bg();
    drawFirefly();
    drawCollector();
    drawCue();

    txt(caught + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 14, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (caught / TOTAL), 14, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    game.audio.bgm('bgm_dark', 0.06);
    state = S.ATTRACT;
    initGame();
  });
})(game);
