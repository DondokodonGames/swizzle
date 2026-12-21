// K-DS-0008-hoe-swing-count.js
// 耕しカウント — 一定のリズムで鍬を振り下ろし、示された回数ちょうどで止める畑仕事
// 操作: 鍬が自動で振り下ろされる拍に合わせ、回数表示が目標とちょうど一致した瞬間にタップして止める
// 終わり: 規定回数(6区画)ちょうど止めれば成功。2回外せば失敗
// @mechanic: count_exact
// @theme: furrow_tilling_rhythm
// 世界観: 早朝の畑。鍬を一定のリズムで振り下ろし続け、区画ごとに示された回数ぴったりで手を止めて次の畝へ進む農作業
// 残るもの: 正誤(CLEAR/GAME OVER) + ちょうど止められた区画数
// スタイル: 70s MONO
// @art-direction: foliage

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s MONO: 褐色〜アンバーの単色調、差し色は1つだけ
  var C = {
    bg: '#2b2114', bg2: '#19130c', soil: '#4a3820', soilDark: '#302410', soilTilled: '#6a4e28',
    farmer: '#d8c090', hoe: '#8a6a3a',
    good: '#8fbf6a', bad: '#c85a4a', gold: '#e8b84a', white: '#efe6d4', ink: '#120e08',
  };

  var GAME_TITLE = 'FURROW COUNT';
  var NEEDED = 6;
  var MISS_LIMIT = 2;
  var PERIOD = 0.55;
  var CX = W * 0.5, CY = H * 0.46;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var FARMER_UP = ['....hhhh....','...hhhhhh...','..hhhhhhhh..','....ssks....','....sss.....','...rrrrr....','..rrraarr...','..srrarrs...','...bbbbb....','...bb.bb....','..cc...cc...'];
  var FARMER_DOWN = FARMER_UP.slice(0, 7).concat(['...srarrss..','...bbbbb....','...bb..bb...','..cc....cc..']);
  var PAL = { h: '#b38550', s: '#dda580', k: '#42343a', r: '#59797a', a: '#c8aaa0', b: '#433e4d', c: '#c3aa8b' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#544151'], [0.45, '#dba179'], [0.72, '#6f6a53'], [1, '#302c35']]);
    game.draw.circle(W * 0.78, H * 0.355, 109, '#ffcf91');
    for (var i = 0; i < 7; i++) {
      var x = i * W / 6;
      game.draw.circle(x, H * 0.54 + i % 3 * 22, 170, '#777465');
      game.draw.circle(x + 63, H * 0.62 + i % 2 * 32, 148, '#586352');
    }
    for (var row = 0; row < 10; row++) {
      var y = H * 0.62 + row * 81;
      for (var grass = 0; grass < 9; grass++) {
        var gx = grass * 119 + row * 71 % 95;
        game.draw.line(gx, y, gx + 14, y - 21 - grass % 3 * 9, '#929071', 5, 0.68);
      }
    }
  }

  var round, cleared, misses, target, tally, swingT, judged, judgeGood, judgeT;
  var done, endWait, finished, readyIn, hitStop, shake;

  function newRound() {
    round++;
    target = 3 + Math.floor(Math.random() * 6);
    tally = 0; swingT = PERIOD; judged = false; judgeT = 0;
  }

  function initGame() {
    round = -1; cleared = 0; misses = 0;
    done = false; endWait = 0; finished = false;
    readyIn = 0.8; hitStop = 0; shake = 0; ok = false;
    newRound();
  }

  function stop() {
    if (done || readyIn > 0 || hitStop > 0 || finished || judged) return;
    judged = true; judgeT = 0.5;
    var exact = tally === target;
    hitStop = 0.14;
    if (exact) {
      cleared++; judgeGood = true;
      game.feedback.good(CX, CY, { text: 'GOOD' });
      game.audio.play('se_good', 0.3);
      if (cleared === Math.floor(NEEDED / 2)) { game.fx.popup(cleared + ' / ' + NEEDED, CX, H * 0.18, { color: C.gold, size: 36 }); game.audio.play('se_milestone', 0.3); }
      if (cleared >= NEEDED) { ok = true; finished = true; finish(); return; }
    } else {
      misses++; judgeGood = false;
      game.feedback.bad(CX, CY, { text: tally < target ? '早すぎた' : '振りすぎた' });
      shake = 0.18;
      game.audio.play('se_bad', 0.3);
      if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); return; }
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) stop();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.2;
  }

  function stepSwing(dt) {
    swingT -= dt;
    if (swingT <= 0) {
      swingT += PERIOD;
      tally++;
      game.audio.tone(tally === target ? 529 : 164, 0.10, { wave: 'triangle', volume: 0.12, slide: -70 });
      game.fx.burst(CX + 96, CY + 14, { color: '#d7ab73', count: 8, speed: 125 });
      if (tally > target && !judged) {
        judged = true; judgeT = 0.5; misses++; judgeGood = false;
        game.feedback.bad(CX, CY, { text: tally < target ? '早すぎた' : '振りすぎた' });
        shake = 0.18;
        game.audio.play('se_bad', 0.3);
        if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); }
      }
    }
  }

  var demo = { t: 0, gx: CX, gy: CY + 120, press: false, target: 5, tally: 0, swingT: PERIOD, judged: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.7;
    if (cyc < dt || demo.t <= dt) { demo.target = 5; demo.tally = 0; demo.swingT = PERIOD; demo.judged = false; }
    if (!demo.judged) demo.swingT -= dt;
    if (demo.swingT <= 0) { demo.swingT += PERIOD; demo.tally++; }
    demo.press = false;
    if (demo.tally === demo.target && !demo.judged) {
      demo.judged = true; demo.press = true;
      game.feedback.good(CX, CY, { text: 'GOOD' });
      game.audio.play('se_good', 0.15);
    }
    judged = demo.judged; judgeGood = demo.judged;
    target = demo.target; tally = demo.tally; swingT = demo.swingT;
  }

  function drawScene(downPhase, swingPhase) {
    bg();
    var fieldY = CY + 12;
    game.draw.rect(CX - 381, fieldY, 762, 472, '#4f3d3c');
    game.draw.rect(CX - 369, fieldY + 10, 738, 444, '#81654b');
    for (var i = 0; i < 8; i++) {
      var x = CX - 338 + i * 93;
      var tilled = i < tally;
      game.draw.line(x, fieldY + 20, x - (3.5 - i) * 12, fieldY + 411, tilled ? '#ab8058' : '#6e5245', tilled ? 36 : 22);
      for (var grit = 0; grit < 7; grit++) {
        var gy = fieldY + 32 + grit * 52;
        var gx = x - (3.5 - i) * grit * 1.8;
        game.draw.line(gx - 14, gy, gx + 14, gy - 5, tilled ? '#5f4440' : '#95765b', 4);
      }
    }
    var bob = Math.sin(swingPhase * Math.PI) * 14;
    var angle = -1.8 + swingPhase * 2.4;
    if (downPhase) angle = 0.72;
    var handX = CX + 20, handY = CY - 172 - bob;
    var tipX = handX + Math.sin(angle) * 205, tipY = handY + Math.cos(angle) * 205;
    game.draw.sprite(downPhase ? FARMER_DOWN : FARMER_UP, PAL, CX - 50, CY - 135 - bob, 23, { anchor: 'center' });
    game.draw.line(handX, handY, tipX, tipY, '#ba8857', 14);
    game.draw.line(tipX - 23, tipY + 8, tipX + 38, tipY - 7, '#bac2bd', 19);
    game.draw.circle(handX, handY, 15, '#dda580');

    var match = tally === target && target > 0;
    game.draw.rect(W * 0.19, H * 0.181, W * 0.62, 140, '#493c48');
    txt('目標 ' + target, W * 0.36, H * 0.217, 49, C.gold);
    txt('現在 ' + tally, W * 0.65, H * 0.217, 49, match ? '#d7efac' : C.white);
    if (!done) {
      var label = judged ? (judgeGood ? 'ぴったり' : '回数が合わなかった') : match ? 'いまタップして止める' : '回数がそろうまで待つ';
      game.draw.rect(W * 0.14, H * 0.791, W * 0.72, 103, '#493c48');
      txt(label, CX, H * 0.819, 44, match ? '#d7efac' : C.white);
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(demo.swingT > PERIOD * 0.6, 1 - demo.swingT / PERIOD);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 26 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 38, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 26, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      drawScene(false, 0);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 46, ok ? C.good : C.bad);
      txt(cleared + ' / ' + NEEDED, W / 2, H * 0.13, 30, C.gold);
      if (!ok && NEEDED - cleared <= 2) txt('あと' + (NEEDED - cleared) + '区画!', W / 2, H * 0.18, 24, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(cleared, { cleared: cleared, total: NEEDED, misses: misses });
        else game.end.failure({ cleared: cleared, total: NEEDED, misses: misses });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (readyIn > 0) {
      readyIn -= dt;
      if (readyIn <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (!judged) stepSwing(dt);
      else { judgeT -= dt; if (judgeT <= 0) newRound(); }
    }
    if (shake > 0) shake -= dt;

    drawScene(swingT > PERIOD * 0.6, 1 - swingT / PERIOD);

    txt(cleared + ' / ' + NEEDED, W / 2, H * 0.06, 30, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (cleared / NEEDED), 16, C.gold);
    for (var m = 0; m < MISS_LIMIT; m++) {
      game.draw.circle(W - 60 - m * 34, 190, 10, m < misses ? C.bad : '#ffffff20');
    }
    if (readyIn > 0) txt(readyIn > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.74, 54, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['D3', 0.4], ['F3', 0.4], ['A3', 0.4]], { tempo: 92, wave: 'triangle', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
