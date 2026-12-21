// I-Switch2-0002-ring-stare-down.js
// リングステアダウン — 向かい合った相手と仕切り、見られている間は動かず合図で立ち合う
// 操作: 相手に見られている(視線マーカー点灯)間はボタンに触れず我慢し、視線が外れた合図の瞬間だけタップする
// 終わり: 規定回数(3回)すべて合図の瞬間だけ動ければ成功。見られている間に動くか反応漏れで失敗
// @mechanic: freeze
// @theme: ring_face_off
// 世界観: 土俵際で向かい合う二人の力士(自分とAIの相手)。仕切り線で見つめ合い、視線が外れた合図の瞬間にだけ立ち合う
// 残るもの: 正誤(CLEAR/GAME OVER) + 立ち合い成功回数
// スタイル: VOXEL BLOCK
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // VOXEL BLOCK: 立方体の集合で表現、平坦色+輪郭、ブロック単位の陰影
  var C = {
    bg: '#2a1c14', bg2: '#3a2818', ring: '#c89050', ringEdge: '#8a5a2a', ringLine: '#f0d0a0',
    player: '#3fa0ff', rival: '#ff6040', eyeOn: '#ffe14a', eyeOff: '#5a5040',
    good: '#4dff8a', bad: '#ff4d5e', gold: '#ffd400', white: '#fff4e0', ink: '#100a06',
  };

  var GAME_TITLE = 'STARE DOWN';
  var TOTAL = 3;
  var PX = W * 0.32, RX = W * 0.68, FY = H * 0.571;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var won, done, endWait, finished;
  var ready, chargeT, reason;
  var round, watching, watchT, watchDur, cueOn, resolved;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var RIKISHI = [
    '.....hhh.....','....hhhhh....','....ssskss...','....sssss....',
    '..sssssss....','.ssssssssss..','.ss.ssssss.s.','....ssssss...',
    '...mmmmmmm...','...sssssss...','...ss...ss...','..ss.....ss..'
  ];
  var PAL = { h: '#413040', s: '#cd946c', k: '#3b2634', m: '#457490' };
  var RIVAL_PAL = { h: '#3b293b', s: '#dfab82', k: '#382933', m: '#a75659' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#251d34'], [0.5, '#553b4a'], [1, '#30253c']]);
    for (var row = 0; row < 3; row++) {
      var y = H * 0.29 + row * 89;
      for (var seat = 0; seat < 12; seat++) {
        var x = seat * W / 11 + row % 2 * 22;
        var yy = y + (seat * 37 % 33);
        game.draw.circle(x, yy, 21, row % 2 ? '#64516a' : '#59445d');
        game.draw.circle(x, yy + 35, 33, '#584459');
      }
    }
    game.draw.rect(60, H * 0.195, W - 120, 16, '#966364');
    game.draw.rect(80, H * 0.197, W - 160, 6, '#cf9677');
    for (var lamp = 0; lamp < 5; lamp++) {
      var lx = 119 + lamp * 210;
      game.draw.rect(lx, H * 0.212, 49, 74, '#865b60');
      game.draw.rect(lx + 9, H * 0.222, 31, 40, '#cd9c79');
    }
    game.draw.circle(W / 2, H * 0.605 + 24, 402, '#503641');
    game.draw.circle(W / 2, H * 0.605, 400, '#a97561');
    game.draw.circle(W / 2, H * 0.605, 377, '#bd8a70');
    game.draw.circle(W / 2, H * 0.605, 360, '#a77966');
    for (var bale = 0; bale < 42; bale++) {
      var a = bale * Math.PI / 21;
      game.draw.circle(W / 2 + Math.cos(a) * 371, H * 0.605 + Math.sin(a) * 371, 12, '#d5ab7f');
    }
    game.draw.line(W * 0.44, H * 0.635, W * 0.44, H * 0.694, '#e9cda1', 13);
    game.draw.line(W * 0.56, H * 0.635, W * 0.56, H * 0.694, '#e9cda1', 13);
  }

  function newRound(r) {
    watching = true; watchT = 0;
    watchDur = 1.0 + game.random(0.4, 1.1) - r * 0.05;
    cueOn = false; resolved = false;
  }

  function initGame() {
    won = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; chargeT = 0; reason = ''; ok = false;
    round = 0;
    newRound(0);
  }

  function onTapRing(x, y) {
    if (state !== S.PLAYING || ready > 0 || finished || resolved) return;
    if (watching) {
      fail('視線が外れる前に動いた');
      return;
    }
    if (cueOn) {
      resolved = true;
      won++;
      chargeT = 0.32;
      game.feedback.good(PX, FY, { text: 'PERFECT', color: C.good });
      game.fx.burst(PX, FY, { color: C.gold, count: 16, speed: 320 });
      game.audio.tone(237, 0.13, { wave: 'triangle', volume: 0.13, slide: -76 });
      if (won === Math.ceil(TOTAL / 2)) game.fx.popup('HALFWAY!', W / 2, H * 0.16, { color: C.gold, size: 40 });
      if (won >= TOTAL) { ok = true; finished = true; finish(); return; }
      round++;
      newRound(round);
      ready = 0.34;
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) { game.audio.play('se_tap', 0.04); onTapRing(x, y); }
  });

  function fail(message) {
    reason = message;
    resolved = true; ok = false; finished = true;
    game.feedback.bad(PX, FY, { text: message });
    game.audio.play('se_bad', 0.4);
    finish();
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawFighters() {
    var charge = Math.sin(chargeT / 0.32 * Math.PI) * 108;
    var face = watching ? 0 : 16;
    var y = FY + (watching ? Math.sin(watchT * 6) * 3 : 0);
    game.draw.circle(PX + charge, y + 113, 86, '#5c454c', 0.52);
    game.draw.circle(RX - charge, y + 113, 86, '#5c454c', 0.52);
    game.draw.sprite(RIKISHI, PAL, PX + charge, y, 21, { anchor: 'center' });
    game.draw.sprite(RIKISHI, RIVAL_PAL, RX - charge, y, 21, { anchor: 'center', flipX: true });
    var eyeX = RX - charge - 50 + face;
    game.draw.rect(eyeX - 11, y - 72, 23, 11, watching ? '#f8d2ac' : '#d58d72');
    game.draw.circle(eyeX + (watching ? -4 : 4), y - 67, 5, '#30293b');
    if (watching && !done) {
      for (var i = 0; i < 5; i++) game.draw.line(eyeX - 31 - i * 24, y - 66, eyeX - 42 - i * 24, y - 66, '#ffd0aa', 4, 0.6);
    }
    if (!done) {
      var hint = chargeT > 0 ? '立ち合い成功' : cueOn ? '視線が外れた　タップ' : 'にらみ合い　待つ';
      game.draw.rect(W * 0.13, H * 0.813, W * 0.74, 110, '#3f2d43');
      txt(hint, W / 2, H * 0.839, 48, cueOn ? '#e5f3bd' : C.white);
      if (cueOn) game.draw.rect(W * 0.2, H * 0.86, W * 0.6 * Math.max(0, 1 - watchT / 0.45), 8, '#c8e1ad');
    }
  }

  var demo = { t: 0, gx: PX, gy: H * 0.85, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.0;
    if (cyc < dt || demo.t <= dt) { round = 0; newRound(0); watchDur = 1.4; }
    watching = cyc < watchDur;
    cueOn = cyc >= watchDur && cyc < watchDur + 0.35;
    demo.press = false;
    watchT = watching ? cyc : cyc - watchDur;
    if (cueOn && cyc >= watchDur + 0.17 && cyc - dt < watchDur + 0.17) {
      chargeT = 0.32;
      demo.press = true;
      game.feedback.good(PX, FY, { text: 'PERFECT', color: C.good });
      game.audio.play('se_good', 0.2);
    }
  }

  game.onUpdate(function(dt) {
    chargeT = Math.max(0, (chargeT || 0) - dt);
    if (state === S.ATTRACT) {
      if (round === undefined) initGame();
      bg();
      stepDemo(dt);
      drawFighters();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 26, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawFighters();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 46, ok ? C.good : C.bad);
      txt(won + ' / ' + TOTAL, W / 2, H * 0.13, 28, C.gold);
      if (!ok) txt(reason, W / 2, H * 0.18, 36, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(won, { won: won, total: TOTAL });
        else game.end.failure({ won: won, total: TOTAL });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      watchT += dt;
      if (watching && watchT >= watchDur) {
        watching = false; cueOn = true; watchT = 0;
        game.audio.tone(840, 0.13, { wave: 'sine', volume: 0.13 });
      } else if (cueOn && watchT > 0.45 && !resolved) {
        fail('合図に間に合わなかった');
      }
    }

    bg();
    drawFighters();

    txt(won + ' / ' + TOTAL, W / 2, H * 0.06, 30, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (won / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.26, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.bgm('bgm_tense', 0.06);
    state = S.ATTRACT;
    initGame();
  });
})(game);
