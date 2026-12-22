// K-X-0033-lane-flag-dispatch.js
// レーンフラッグ発信 — 光る側のレールへ、素早く指を払って旗を振り分ける
// 操作: 左右どちらかのレールが光ったら、光った側へ指を払う(左右スワイプ)
// 終わり: 規定7回を光った側へ振り分けられれば成功。逆側へ払えば/間に合わなければ失敗
// @mechanic: swipe_direction
// @theme: rail_lane_dispatcher
// 世界観: 分岐駅の操車係。左右どちらかのレールが光って合図を出すたび、旗を光った側へ払って列車を導く
// 残るもの: 正誤(CLEAR/GAME OVER) + 振り分けられた回数
// スタイル: 2000s ARCADE POP
// @art-direction: metal

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s ARCADE POP: 明るい原色、太いアウトライン、光沢っぽいハイライト帯
  var C = {
    bg: '#101830', bg2: '#1c2850', rail: '#2a3a66', railLit: '#ffdd33',
    laneL: '#ff5588', laneR: '#33ccff', flag: '#ffffff',
    good: '#39ff6a', bad: '#ff4455', gold: '#ffe066', white: '#ffffff', ink: '#04040c',
  };

  var GAME_TITLE = 'LANE FLAG';
  var TOTAL = 7;
  var CX = W * 0.5, CY = H * 0.44;
  var LANE_L_X = W * 0.26, LANE_R_X = W * 0.74;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var solved, done, endWait, finished, cue, cueDur, round, flagLean;
  var ready, hitStop, gesture, trainSide, depart;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var DISPATCHER = ['..yyyyyy..', '.ykkkkkky.', '..ssssss..', '..ksksks..', '...ssss...', '..jjjjjj..', '.jjjjjjjj.', 'jjjjjjjjjj', '..jjjjjj..', '..kk..kk..'];

  function bg() {
    game.draw.gradient(0, H, [[0, '#2f3963'], [0.60, '#283455'], [1, '#17253d']]);
    game.draw.rect(0, H * 0.21, W, H * 0.57, '#343d53');
    for (var lane = 0; lane < 2; lane++) {
      var x = lane ? LANE_R_X : LANE_L_X;
      game.draw.rect(x - 105, H * 0.17, 210, H * 0.53, '#292f3f');
      for (var tie = 0; tie < 13; tie++) {
        game.draw.rect(x - 86, H * 0.18 + tie * 72, 172, 20, '#6c554c');
      }
      for (var rail = -1; rail <= 1; rail += 2) {
        var rx = x + rail * 60;
        game.draw.line(rx, H * 0.17, rx, H * 0.66, '#9ca8b6', 12);
        game.draw.line(rx, H * 0.66, CX + rail * 60, H * 0.84, '#9ca8b6', 12);
      }
      game.draw.rect(x - 92, H * 0.16, 184, 74, '#172237');
      game.draw.rect(x - 84, H * 0.16 + 8, 168, 58, lane ? '#20607f' : '#833c64');
      txt(lane ? '右' : '左', x, H * 0.16 + 42, 40, C.white);
    }
    game.draw.rect(0, H * 0.88, W, H * 0.12, '#152035');
    game.draw.rect(0, H * 0.88, W, 8, '#f1bf68');
    for (var tile = 0; tile < 12; tile++) game.draw.rect(tile * 91, H * 0.88 + 10, 8, 47, '#516279');
  }

  function drawTrain() {
    var progress = depart > 0 ? 1 - depart / 0.24 : 0;
    var dest = trainSide < 0 ? LANE_L_X : LANE_R_X;
    var x = CX + (dest - CX) * progress;
    var y = H * 0.79 - progress * H * 0.30;
    var color = trainSide < 0 ? C.laneL : trainSide > 0 ? C.laneR : '#ecd19e';
    game.draw.rect(x - 59, y - 87, 118, 160, C.ink);
    game.draw.rect(x - 51, y - 80, 102, 142, color);
    game.draw.rect(x - 39, y - 59, 78, 45, '#283754');
    game.draw.rect(x - 34, y - 55, 68, 9, '#a4c1d5');
    game.draw.rect(x - 47, y + 38, 94, 14, '#354658');
    game.draw.circle(x - 32, y + 26, 11, C.gold);
    game.draw.circle(x + 32, y + 26, 11, C.gold);
  }

  function newCue(dur) { return { side: Math.random() < 0.5 ? -1 : 1, t: 0, dur: dur, resolved: false, expired: false }; }

  function initGame() {
    solved = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; gesture = null; trainSide = 0; depart = 0; round = 0; cueDur = 1.1; flagLean = 0;
    cue = newCue(cueDur);
  }

  function resolveSwipe(side) {
    if (!cue || cue.resolved || ready > 0 || hitStop > 0 || done || finished) return;
    cue.resolved = true;
    var correct = side === cue.side;
    var laneX = cue.side < 0 ? LANE_L_X : LANE_R_X;
    if (correct) {
      solved++; hitStop = 0.24; depart = 0.24; trainSide = cue.side; flagLean = cue.side * 88;
      game.feedback.good(laneX, CY, { text: 'GOOD', color: C.good });
      game.fx.burst(laneX, CY, { color: C.gold, count: 14, speed: 300 });
      game.audio.tone(cue.side < 0 ? 311 : 415, 0.17, { wave: 'triangle', volume: 0.20 });
      if (solved >= TOTAL) { ok = true; finished = true; finish(); return; }
      round++; cueDur = Math.max(0.6, cueDur - 0.06);
      cue = newCue(cueDur);
    } else {
      hitStop = 0.35;
      game.feedback.bad(laneX, CY, { text: 'MISS' });
      game.audio.play('se_bad', 0.4);
      ok = false; finished = true; finish();
    }
  }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || hitStop > 0 || done || gesture) return;
    gesture = { id: id, x: x, y: y, sent: false };
  });
  game.onMove(function(x, y, id) {
    if (!gesture || gesture.id !== id || gesture.sent) return;
    var dx = x - gesture.x, dy = y - gesture.y;
    if (Math.abs(dx) >= 65 && Math.abs(dx) > Math.abs(dy)) {
      gesture.sent = true;
      resolveSwipe(dx < 0 ? -1 : 1);
    }
  });
  game.onRelease(function(x, y, id) {
    if (!gesture || gesture.id !== id) return;
    var dx = x - gesture.x, dy = y - gesture.y;
    if (!gesture.sent && Math.abs(dx) >= 65 && Math.abs(dx) > Math.abs(dy)) resolveSwipe(dx < 0 ? -1 : 1);
    gesture = null;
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

  function drawCue(c) {
    if (!c) return;
    var laneX = c.side < 0 ? LANE_L_X : LANE_R_X;
    var left = Math.max(0, 1 - c.t / c.dur);
    game.draw.line(laneX, H * 0.23, laneX, H * 0.65, C.gold, 9);
    game.draw.circle(laneX, CY, 84, c.side < 0 ? C.laneL : C.laneR, 0.35);
    game.draw.circle(laneX, CY, 59, C.ink);
    game.draw.line(laneX - c.side * 34, CY, laneX + c.side * 39, CY, C.gold, 12);
    game.draw.line(laneX + c.side * 39, CY, laneX + c.side * 11, CY - 25, C.gold, 12);
    game.draw.line(laneX + c.side * 39, CY, laneX + c.side * 11, CY + 25, C.gold, 12);
    game.draw.rect(laneX - 82, CY + 104, 164, 14, C.ink);
    game.draw.rect(laneX - 82, CY + 104, 164 * left, 14, C.gold);
  }

  function drawDispatcher(lean) {
    var x = CX, y = H * 0.57;
    game.draw.rect(x - 99, y + 78, 198, 35, '#1b273d');
    game.draw.rect(x - 94, y + 77, 188, 9, '#d7a45e');
    game.draw.sprite(DISPATCHER, { y: C.gold, k: C.ink, s: '#dfad7e', j: '#537192' }, x, y, 19, { anchor: 'center' });
    var flagX = x + lean, flagY = y - 113, side = lean < 0 ? -1 : 1;
    game.draw.line(x, y + 7, flagX, flagY, C.white, 8);
    for (var row = 0; row < 6; row++) {
      var span = 58 - row * 4;
      game.draw.rect(flagX + (side < 0 ? -span : 0), flagY + row * 8, span, 8, lean < -4 ? C.laneL : lean > 4 ? C.laneR : C.flag);
    }
  }

  var demo = { t: 0, gx: CX, gy: H * 0.86, press: false, c: null };
  function stepDemo(dt) {
    demo.t += dt;
    if (round === undefined || round === null) initGame();
    if (!demo.c) { demo.c = newCue(0.9); }
    demo.c.t += dt;
    cue = demo.c;
    var p = demo.c.t / demo.c.dur;
    if (p > 0.5 && p < 0.62 && !demo.c.telegraphed) {
      demo.c.telegraphed = true;
      var laneX = demo.c.side < 0 ? LANE_L_X : LANE_R_X;
      demo.gx = laneX; demo.press = true; flagLean = demo.c.side * 88; depart = 0.24; trainSide = demo.c.side;
      game.feedback.good(laneX, CY, { text: 'GOOD', color: C.good });
    }
    if (p >= 1) { demo.c = null; demo.press = false; demo.gx = CX; flagLean = 0; }
  }

  game.onUpdate(function(dt) {
    depart = Math.max(0, depart - dt);
    if (depart <= 0) trainSide = 0;
    if (flagLean !== 0 && state === S.PLAYING) flagLean *= 0.9;

    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawDispatcher(flagLean);
      drawTrain();
      txt('光った方へ指を払う', CX, H * 0.91, 39, C.white);
      drawCue(cue);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 46, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawDispatcher(0);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(solved + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - solved) + '回!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(solved * 12, { solved: solved, total: TOTAL });
        else game.end.failure({ solved: solved, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      cue.t += dt;
      if (cue.t / cue.dur >= 1 && !cue.resolved) {
        cue.resolved = true;
        var laneX = cue.side < 0 ? LANE_L_X : LANE_R_X;
        hitStop = 0.35;
        game.feedback.bad(laneX, CY, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        ok = false; finished = true; finish();
      }
    }

    bg();
    drawDispatcher(flagLean);
    drawTrain();
    if (!finished && ready <= 0 && hitStop <= 0) {
      drawCue(cue);
      txt('光った方へ指を払う', CX, H * 0.92, 39, C.white);
    }

    txt(solved + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (solved / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
