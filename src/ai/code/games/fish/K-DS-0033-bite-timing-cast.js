// K-DS-0033-bite-timing-cast.js
// バイトタイミングキャスト — 浮きが沈んだ瞬間だけ竿を上げる。早合わせも遅れも禁物
// 操作: 静かに浮かぶ浮きが不意に沈んだ瞬間にタップして竿を上げる。沈む前のタップは早合わせで失敗
// 終わり: 規定尾数(5尾)を全て釣り上げれば成功。1回でも外せば失敗
// @mechanic: reaction_duel
// @theme: bite_timing_cast
// 世界観: 独自デザインの釣り人が静かな池に糸を垂らす。浮きが沈む一瞬の合図だけを頼りに竿を上げる真剣勝負
// 残るもの: 正誤(CLEAR/GAME OVER) + 釣り上げた尾数
// スタイル: 90s PRE-RENDER
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s PRE-RENDER: 光沢のあるグラデーション、くっきりしたハイライトで質感を出す
  var C = {
    sky: '#a8d8e8', sky2: '#6ab0c8', water: '#2a6a8a', waterDeep: '#123a52',
    float: '#ff4a4a', floatDim: '#7a1a1a', good: '#3adf8a', bad: '#ff3a4a',
    gold: '#ffd23a', white: '#ffffff', ink: '#0a1822',
  };

  var GAME_TITLE = 'BITE TIMING';
  var TOTAL = 5;
  var FX = W * 0.5, FY = H * 0.42;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var caught, done, endWait, finished;
  var ready, hitStop, shake, round, phase, phaseT, waitDur, biteDur, bob;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var ANGLER = [
    '.....hhhhhh....', '...hhhhhhhhhh..', '....sssffss....', '.....fffff.....',
    '....vvvffvv....', '...vvvvvdvf....', '...vvddvvvfff..', '....vvvddd.....',
    '.....ddddd.....', '.....dd.dd.....', '....sss.sss....'
  ];
  var anglerPalette = { h: '#c4ae79', f: '#edb593', s: '#423a4d', v: '#658db0', d: '#2d4d67' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#102943'], [0.24, '#486e82'], [0.34, '#b6c7ad'],
      [0.36, '#4c7a7b'], [0.66, '#2a5f69'], [1, '#233852']]);
    for (var i = 0; i < 11; i++) {
      var px = i * W / 10;
      var foot = H * 0.35 + Math.sin(i * 2) * 27;
      var crown = foot - 72 - (i * 29) % 85;
      game.draw.line(px, foot, px + 13, crown, '#45606a', 18);
      game.draw.circle(px + 13, crown, 49 + i % 3 * 7, '#3d6071');
      game.draw.circle(px - 12, crown + 22, 34, '#486c77');
      game.draw.circle(px + 38, crown + 21, 33, '#4d7380');
    }
    for (var j = 0; j < 13; j++) {
      var x = (j * 119 + game.time.elapsed * 15) % W;
      var y = H * 0.45 + j * 45;
      game.draw.line(x, y, x + 42 + j * 8, y, '#81a7a2', 3);
    }
    game.draw.circle(W * 0.24, H * 0.79, 137, '#3e4b57');
    game.draw.line(W * 0.13, H * 0.757, W * 0.35, H * 0.757, '#8a8a78', 13);
  }

  function newWaitDur() {
    return 0.8 + Math.random() * 1.0;
  }
  function newBiteDur() {
    var n = Math.min(round, TOTAL - 1);
    return Math.max(0.42, 0.72 - n * 0.06);
  }

  function initGame() {
    caught = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; round = 0; bob = 0;
    phase = 'wait'; phaseT = 0; waitDur = newWaitDur(); biteDur = newBiteDur();
  }

  function resolveReel() {
    if (finished || ready > 0 || done) return;
    game.audio.play('se_tap', 0.05);
    if (phase === 'bite') {
      caught++; hitStop = 0.08;
      game.feedback.good(FX, FY, { text: 'CATCH!', color: C.good });
      game.fx.burst(FX, FY, { color: C.gold, count: 16, speed: 320 });
      game.audio.tone(405 + caught * 92, 0.16, { wave: 'triangle', slide: 180, volume: 0.23 });
      if (caught === Math.ceil(TOTAL / 2)) game.fx.popup('BIG HAUL!', FX, FY - 220, { color: C.gold, size: 36 });
      if (caught >= TOTAL) { ok = true; finished = true; finish(); return; }
      round++;
      phase = 'wait'; phaseT = 0; waitDur = newWaitDur(); biteDur = newBiteDur();
    } else {
      failReel('TOO SOON');
    }
  }

  function failReel(label) {
    hitStop = 0.3;
    game.feedback.bad(FX, FY, { text: label });
    shake = 0.28;
    game.audio.play('se_bad', 0.4);
    ok = false; finished = true; finish();
  }

  game.onPress(function() {
    if (state === S.PLAYING) resolveReel();
  });

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); game.audio.bgm('bgm_tense', 0.05); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawScene(ph) {
    var biting = ph === 'bite';
    var lifted = ph === 'reel' || state === S.PLAYING && hitStop > 0 && caught > 0 && (!finished || ok);
    var floatY = FY + (biting ? 43 : lifted ? -101 : Math.sin(game.time.elapsed * 3) * 5);
    game.draw.sprite(ANGLER, anglerPalette, W * 0.24, H * 0.698, 20, { anchor: 'center' });
    var tipX = FX - 70, tipY = FY + (lifted ? -142 : -95);
    game.draw.line(W * 0.34, H * 0.70, tipX, tipY, '#5b423b', 8);
    game.draw.line(tipX, tipY, FX, floatY, '#eee2b9', 3);
    if (biting) {
      game.draw.line(FX - 86, FY + 16, FX - 34, FY + 10, '#e6f4da', 8);
      game.draw.line(FX + 34, FY + 10, FX + 86, FY + 16, '#e6f4da', 8);
      game.draw.line(FX - 32, FY + 57, FX + 32, FY + 57, '#bfe5d9', 5);
    }
    game.draw.circle(FX, floatY, 32, '#203750');
    game.draw.circle(FX, floatY, 26, biting ? '#ea6b51' : '#ef9676');
    game.draw.circle(FX - 5, floatY - 9, 11, '#fff4d5', biting ? 0.62 : 1);
  }

  var demo = { t: 0, gx: FX, gy: FY + 80, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.4;
    phase = cyc < 0.7 ? 'wait' : cyc < 0.89 ? 'bite' : 'reel';
    demo.gy = FY + (phase === 'wait' ? 110 : 43);
    demo.press = cyc >= 0.89 && cyc <= 1.29;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawScene(phase);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 20 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      txt('TAP TO START', W / 2, H * 0.92, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene('wait');
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(caught + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - caught) + '尾!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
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
    } else if (!finished) {
      phaseT += dt;
      if (phase === 'wait' && phaseT >= waitDur) { phase = 'bite'; phaseT = 0; game.audio.tone(520, 0.13, { wave: 'sine', slide: -300, volume: 0.25 }); }
      else if (phase === 'bite' && phaseT >= biteDur) failReel('MISS');
    }
    if (shake > 0) shake -= dt;

    bg();
    drawScene(phase);

    txt(caught + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (caught / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.7, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
