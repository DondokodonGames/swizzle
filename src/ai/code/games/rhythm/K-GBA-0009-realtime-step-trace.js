// K-GBA-0009-realtime-step-trace.js
// リアルタイムステップトレース — 音頭のリズムに合わせて動く足型を、その場でなぞり続ける
// 操作: 円を巡って動く光る足型に指を重ね続け、輪から離れないよう最後までなぞる
// 終わり: 一周なぞりきれば成功。光る足型から指が離れすぎれば失敗
// @mechanic: trace
// @theme: circle_dance_festival
// 世界観: 縁日の輪踊り。音頭のリズムで巡る足型の光点を、今まさにその瞬間になぞって輪から遅れずついていく
// 残るもの: 正誤(CLEAR/GAME OVER) + なぞりきった進行度%
// スタイル: HYPERCASUAL 3D
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HYPERCASUAL 3D: 明るい単純な塗り、太い縁取り、視認性最優先の3色+アクセント2色
  var C = {
    bg: '#ffd85a', bg2: '#ffb830', ringOut: '#8a5a1a', ringIn: '#ffedb0',
    dot: '#ff5a3c', dotDark: '#a5301a', good: '#28c878', bad: '#e0304a',
    gold: '#ffffff', white: '#3a2408', ink: '#3a2408',
  };

  var GAME_TITLE = 'STEP TRACE';
  var CX = W * 0.5, CY = H * 0.5, R = 320;
  var DUR = 9.0;
  var TOL = 100;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var progress, done, endWait, ready, offTime;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#00000055', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var SANDAL = ['..RR..', '.RTTR.', '.RTTR.', '..RR..', '..RR..', '..RR..'];
  var SANDAL_PAL = { R: '#442432', T: '#fff0aa' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#171c37'], [0.42, '#4f344c'], [1, '#2b2337']]);
    for (var i = 0; i < 9; i++) {
      var x = 64 + i * (W - 128) / 8;
      var y = 310 + Math.sin(i * Math.PI / 8) * 48;
      game.draw.circle(x, y, 49, '#ff994a', 0.18);
      game.draw.circle(x, y, 30, '#ff6550');
      game.draw.line(x - 21, y, x + 21, y, '#963854', 4);
      game.draw.rect(x - 15, y - 34, 30, 6, '#f7c991');
    }
    for (var j = 0; j < 64; j++) {
      var mark = targetPos(j / 64);
      game.draw.circle(mark.x, mark.y, 23, C.ringOut, 0.85);
    }
    game.draw.rect(CX - 130, CY - 60, 260, 115, '#7c3f42');
    for (var board = 0; board < 5; board++) {
      var plank = CX - 124 + board * 50;
      game.draw.line(plank, CY - 58, plank, CY + 53, '#cf8058', 3);
    }
    game.draw.circle(CX, CY - 39, 69, '#341b32');
    game.draw.circle(CX, CY - 46, 55, '#e4ac6d');
  }

  function targetPos(p) {
    var a = -Math.PI / 2 + p * Math.PI * 2;
    return { x: CX + Math.cos(a) * R, y: CY + Math.sin(a) * R * 0.9, a: a };
  }

  function initGame() {
    progress = 0; done = false; endWait = 0;
    ready = 1.6; offTime = 0; ok = false;
  }

  function failTrace(x, y) {
    game.feedback.bad(x, y, { text: 'MISS' });
    game.audio.play('se_failure', 0.4);
    finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function drawPath(p) {

    var pos = targetPos(p);
    var lookAhead = targetPos(Math.min(1, p + 0.06));
    game.draw.circle(lookAhead.x, lookAhead.y, 30, C.dotDark, 0.4);
    game.draw.circle(pos.x, pos.y, 46, C.dotDark);
    game.draw.circle(pos.x, pos.y, 34, C.dot);
    game.draw.sprite(SANDAL, SANDAL_PAL, pos.x - 13, pos.y - 5, 6, { anchor: 'center' });
    game.draw.sprite(SANDAL, SANDAL_PAL, pos.x + 13, pos.y + 5, 6, { anchor: 'center' });
    if (state === S.PLAYING && !done) {
      game.draw.circle(pos.x, pos.y, TOL, offTime > 0 ? C.bad : '#ffd081', 0.2);
    }
  }

  var demo = { t: 0, gx: 0, gy: 0, press: true };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.6;
    if (cyc < dt || demo.t <= dt) { progress = 0; }
    var p = Math.min(1, (cyc / 3.2));
    var pos = targetPos(p);
    demo.gx = pos.x; demo.gy = pos.y; demo.press = cyc < 3.2;
    progress = p * DUR;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawPath(Math.min(1, progress / DUR));
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 60, C.gold);
      txt('BEST ' + (game.best > 0 ? 'CLEAR' : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 40, C.dotDark);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 28, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawPath(Math.min(1, progress / DUR));
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(Math.round((progress / DUR) * 100) + ' / 100', W / 2, H * 0.13, 42, C.gold);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var pct = Math.round((progress / DUR) * 100);
        if (ok) game.end.success(pct, { pct: pct }); else game.end.failure({ pct: pct });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else {
      var pos = targetPos(progress / DUR);
      var onTrack = game.input.pressing && Math.hypot(game.input.x - pos.x, game.input.y - pos.y) <= TOL;
      offTime = onTrack ? 0 : offTime + dt;
      var previous = progress;
      if (onTrack) progress = Math.min(DUR, progress + dt);
      if (offTime > 0.15) {
        failTrace(pos.x, pos.y);
      } else if (progress >= DUR) {
        ok = true;
        var fp = targetPos(1);
        game.feedback.good(fp.x, fp.y, { text: 'CLEAR', color: C.good });
        game.fx.burst(fp.x, fp.y, { color: C.dot, count: 18, speed: 380 });
        game.audio.play('se_success', 0.5);
        finish();
      } else if (previous < DUR * 0.5 && progress >= DUR * 0.5) {
        game.fx.popup('HALFWAY!', CX, CY - R - 40, { color: C.dotDark, size: 36 });
        game.audio.play('se_milestone', 0.3);
      }
    }

    bg();
    drawPath(Math.min(1, progress / DUR));

    txt(Math.round((progress / DUR) * 100) + ' / 100', W / 2, H * 0.08, 42, C.gold);
    if (!done) txt(ready > 0 ? '光る足型に指を重ねる' : '足型に指を重ねたまま一周', CX, H * 0.8, 42, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['D4', 0.25], ['F4', 0.25], ['A4', 0.25], ['D5', 0.25]], { tempo: 112, wave: 'square', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
