// J-N644-0004-lantern-freeze-landing.js
// ランタンフリーズランディング — 灯りが揺れている間は動かず我慢し、消えた瞬間だけ足場へ飛び乗る
// 操作: 灯りが灯っている(揺れる)間はタップ禁止。灯りが消えた瞬間にタップして足場へ飛び乗る
// 終わり: 3回連続で正しいタイミングで飛び乗れれば成功。早すぎ/遅すぎのタップが1回でもあれば失敗
// @mechanic: freeze
// @theme: lantern_freeze_landing
// 世界観: 夜市の軽業師が、揺れるランタンの灯りが消えた一瞬だけを見極めて、縮んでいく次の足場へ飛び乗り続ける
// 残るもの: 正誤(CLEAR/GAME OVER) + 飛び乗れた回数
// スタイル: TOON SHADE
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: 太い輪郭を先に描き、内側は明暗2色だけ
  var C = {
    bg: '#2a1b3d', bg2: '#1a0f28', outline: '#100816',
    lit: '#ffd166', litDark: '#e0a83a', dim: '#5a4a70',
    plat: '#f2f0ff', platDark: '#b9b2d9',
    good: '#5ce08a', bad: '#ff5c7a', gold: '#ffd166', ink: '#f2f0ff',
  };

  var GAME_TITLE = 'LANTERN LEAP';
  var NEEDED = 3;
  var CX = W * 0.5, CY = H * 0.46;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.outline, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PERF_SPRITE = ['....hhhh....','...hhhhhh...','...hsssh....','....sks.....','....sss.....','...ttttt....','..sttttts...','...twwtt....','...bbbbb....','..bb..bb....','..cc..cc....'];
  var COSTUME = { h: '#5d3e50', s: '#e2a181', k: '#382c3d', t: '#637c94', w: '#d38b64', b: '#424662', c: '#decc9a' };
  var START_X = W * 0.26, LAND_X = W * 0.74, STAGE_Y = H * 0.68;
  var LEAP_T = 0.48;

  function bg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, '#28243d'], [0.55, '#6a495d'], [1, '#25283d']]);
    for (var roof = 0; roof < 7; roof++) {
      var x = roof * 181 - 33, y = H * 0.41 + roof % 3 * 82;
      game.draw.rect(x, y, 146, H * 0.22, '#51445c');
      game.draw.line(x - 10, y + 8, x + 60, y - 42, '#3d354e', 17);
      game.draw.line(x + 60, y - 42, x + 154, y + 5, '#3d354e', 17);
      game.draw.rect(x + 37, y + 40, 29, 64, '#b88978');
    }
    for (var lamp = 0; lamp < 9; lamp++) {
      var lx = lamp * W / 8 + Math.sin(t * 0.8 + lamp) * 4;
      var ly = H * 0.285 + Math.sin(lamp * Math.PI / 8) * 80;
      game.draw.rect(lx - 11, ly - 12, 22, 30, '#946873');
      game.draw.rect(lx - 6, ly - 8, 12, 21, '#c39b7e');
    }
    game.draw.rect(0, STAGE_Y + 98, W, H - STAGE_Y - 98, '#302f46');
    for (var r = 0; r < 14; r++) {
      var rx = r * W / 13, ry = STAGE_Y + 141 + (r * 31 % 58);
      game.draw.circle(rx, ry, 28, '#47394e');
      game.draw.circle(rx, ry + 53, 48, '#47394e');
    }
  }

  var P = { WANDER: 0, WINDOW: 1, LEAP: 2 };
  var round, phase, phaseT, wanderDur, done, endWait, finished, ready, platR, failReason;
  function windowTime() { return 0.70 - round * 0.12; }

  function newRound() {
    phase = P.WANDER; phaseT = 0;
    wanderDur = game.random(1.1, 1.9);
    platR = 190 - round * 40;
  }

  function initGame() {
    round = 0; newRound();
    done = false; endWait = 0; finished = false; ok = false; failReason = '';
    ready = 0.8;
  }

  function attemptTap() {
    if (finished || phase === P.LEAP) return;
    if (phase === P.WINDOW) {
      phase = P.LEAP; phaseT = 0;
      game.audio.play('se_jump', 0.34);
    } else {
      fail('灯りがまだ点いていた');
    }
  }

  function land() {
    round++;
    var landedX = round % 2 ? LAND_X : START_X;
    game.feedback.good(landedX, STAGE_Y - 88, { text: '着地', color: C.good });
    game.fx.burst(landedX, STAGE_Y - 15, { color: C.gold, count: 16, speed: 260 });
    game.audio.tone(531, 0.11, { wave: 'triangle', volume: 0.10, slide: -150 });
    if (round >= NEEDED) {
      ok = true; finished = true;
      game.audio.play('se_success', 0.5);
      finish();
    } else newRound();
  }

  function fail(reason) {
    failReason = reason;
    ok = false; finished = true;
    game.feedback.bad(CX, STAGE_Y - 84, { text: reason });
    game.audio.play('se_bad', 0.45);
    finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING && ready <= 0) attemptTap();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function stepPlay(dt) {
    phaseT += dt;
    if (phase === P.WANDER && phaseT >= wanderDur) {
      phase = P.WINDOW; phaseT = 0;
      game.audio.tone(620, 0.12, { wave: 'sine', volume: 0.13 });
    } else if (phase === P.WINDOW && phaseT >= windowTime()) {
      fail('飛び乗る間を逃した');
    } else if (phase === P.LEAP && phaseT >= LEAP_T) {
      land();
    }
  }

  function platform(x, size, target) {
    game.draw.rect(x - size + 8, STAGE_Y, size * 2 - 16, 105, '#6b4958');
    game.draw.rect(x - size, STAGE_Y, size * 2, 25, target ? '#e1a87f' : '#bc8880');
    for (var plank = x - size + 21; plank < x + size - 12; plank += 39) {
      game.draw.line(plank, STAGE_Y + 27, plank, STAGE_Y + 97, '#8a606b', 4);
    }
    game.draw.line(x - size + 9, STAGE_Y + 46, x + size - 9, STAGE_Y + 46, '#c3937d', 5);
  }

  function drawScene() {
    var lit = phase === P.WANDER;
    var near = lit && wanderDur - phaseT < 0.45;
    var scale = phase === P.LEAP ? Math.min(1, phaseT / LEAP_T) : 0;
    var sway = lit ? Math.sin(game.time.elapsed * (near ? 10 : 4)) * 38 : 0;
    var index = ok && done ? round - 1 : round;
    var from = index % 2 ? LAND_X : START_X;
    var to = index % 2 ? START_X : LAND_X;
    var lx = to + sway, ly = CY - 160;
    game.draw.line(to, H * 0.22, lx, ly - 51, '#d0a491', 6);
    if (lit) game.draw.circle(lx, ly, 112, '#f9c486', near ? 0.19 : 0.3);
    game.draw.rect(lx - 41, ly - 52, 82, 104, '#563849');
    game.draw.rect(lx - 33, ly - 41, 66, 82, lit ? '#f7b974' : '#65566c');
    for (var rib = -1; rib <= 1; rib++) game.draw.line(lx + rib * 17, ly - 37, lx + rib * 17, ly + 36, lit ? '#b57b5c' : '#4f415b', 4);
    platform(from, round ? Math.min(190, platR + 40) : 135, false);
    platform(to, platR, true);
    var x = from + (to - from) * scale;
    var y = STAGE_Y - 107 - Math.sin(scale * Math.PI) * 205;
    game.draw.sprite(PERF_SPRITE, COSTUME, x, y, 19, { anchor: 'center' });
    if (!done) {
      var hint = lit ? (near ? 'もうすぐ消灯　待つ' : '灯りが消えるまで待つ') : phase === P.WINDOW ? 'いまタップで飛び乗る' : '着地中';
      game.draw.rect(W * 0.12, H * 0.81, W * 0.76, 110, '#30283f');
      txt(hint, CX, H * 0.837, 43, phase === P.WINDOW ? '#d4f0bd' : C.ink);
      if (phase === P.WINDOW) game.draw.rect(W * 0.19, H * 0.857, W * 0.62 * Math.max(0, 1 - phaseT / windowTime()), 8, '#d4f0bd');
    }
  }

  var demo = { t: 0, gx: CX, gy: CY + 250, press: false };
  function resetDemo() { initGame(); }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.0;
    if (cyc < dt || demo.t <= dt) resetDemo();
    if (cyc < 1.6) { phase = P.WANDER; phaseT = cyc; wanderDur = 1.6; demo.press = false; }
    else if (cyc < 1.93) {
      phase = P.WINDOW; phaseT = cyc - 1.6; demo.press = false;
    } else {
      phase = P.LEAP; phaseT = cyc - 1.93; demo.press = cyc < 2.07;
    }
    demo.gx = CX; demo.gy = CY + 100;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (round === undefined) initGame();
      bg();
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.09, 40, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.13, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 26, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 46, ok ? C.good : C.bad);
      txt(round + ' / ' + NEEDED, W / 2, H * 0.14, 28, C.gold);
      if (!ok) txt(failReason, W / 2, H * 0.18, 37, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(round, { round: round, needed: NEEDED });
        else game.end.failure({ round: round, needed: NEEDED });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      stepPlay(dt);
    }

    bg();
    drawScene();

    txt(round + ' / ' + NEEDED, W / 2, H * 0.06, 30, C.ink);
    var tbW = W - 120;
    game.draw.rect(60, 150, tbW, 16, C.outline, 0.4);
    game.draw.rect(60, 150, tbW * Math.max(0, round / NEEDED), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.62, 54, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['F4', 0.3], ['A4', 0.3], ['C5', 0.3], ['F5', 0.6]], { tempo: 120, wave: 'triangle', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
