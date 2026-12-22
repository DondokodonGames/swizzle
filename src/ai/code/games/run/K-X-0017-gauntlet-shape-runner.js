// K-X-0017-gauntlet-shape-runner.js
// 決め振り回廊 — あらかじめ決まった振り付けの障害物回廊を、形に合わせて跳ぶ・くぐる・かわす
// 操作: 迫る障害物の形を見て、低い塊は上へ、頭上の梁は下へ、左右の壁はその場から離れる方向へスワイプする
// 終わり: 決められた9個の障害物すべてを正しい動作でこなせば成功。1回でも動作を外せば失敗。開始から26秒で時間切れ
// @mechanic: camera_run
// @theme: fixed_choreography_gauntlet
// 世界観: 工房地下に組まれた一本道の試練回廊。あらかじめ決められた9つの障害物の並びを、駆け抜ける配達係が形どおりの動きでこなしていく
// 残るもの: 正誤(CLEAR/GAME OVER) + こなせた個数
// スタイル: 90s 16bit
// @art-direction: metal

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 中彩度4色+金属グレー
  var C = {
    bg: '#20283a', bg2: '#121824', lane: '#2c3650', laneEdge: '#465070',
    ob: '#e0a83a', obDark: '#8a6018', runner: '#5ad1ff', runnerDark: '#1c7aa0',
    good: '#63ffa8', bad: '#ff5c5c', gold: '#ffd85c', white: '#f2f7ff', ink: '#050810',
  };

  var GAME_TITLE = 'GAUNTLET RUN';
  var DX = W * 0.5, RY = H * 0.70;
  var TOP_Y = H * 0.22;
  var FALL_T = 1.3;
  var TYPES = ['up', 'down', 'left', 'right', 'up', 'left', 'down', 'right', 'up'];
  var GAPS = [1.9, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2];
  var TOTAL = TYPES.length;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var RUNNER_A = ['....nnn....', '...nnnnn...', '...nsssn...', '....sks....', '..bbbbbbg..', '.sbbbbbbgg.', '..bbbbbbgg.', '...nnnn....', '..nn..nn...', '.ww....ww..'];
  var RUNNER_JUMP = ['s...nnn...s', '.b.nnnnn.b.', '..bnsssnb..', '...bsksb...', '...bbbbg...', '...bbbbg...', '...nnnn....', '..nn..nn...', '..ww..ww...'];
  var RUNNER_DUCK = ['...nnnn....', '..nsssn.g..', '...sksbbgg.', '..bbbbbngg.', '.ww....ww..'];
  var UNIFORM = { n: '#25344b', s: '#e5ad89', k: '#231f32', b: '#5397ab', g: '#db9f59', w: '#fff2cb' };
  var ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };
  var ACTIONS = { up: 'ジャンプ', down: 'しゃがむ', left: '左へかわす', right: '右へかわす' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#172436'], [0.53, '#3d5264'], [1, '#15212f']]);
    game.draw.line(DX - 158, TOP_Y - 100, DX - 385, H, '#8198a5', 11);
    game.draw.line(DX + 158, TOP_Y - 100, DX + 385, H, '#8198a5', 11);
    var scroll = (game.time.elapsed * 2.8) % 1;
    for (var i = 0; i < 8; i++) {
      var depth = (i + scroll) / 8;
      var y = TOP_Y + depth * depth * (H - TOP_Y);
      var width = 153 + depth * depth * 201;
      game.draw.line(DX - width, y, DX + width, y, '#718495', 3 + depth * 3);
      if (i % 2 === 0) {
        game.draw.rect(DX - width - 53, y - 32, 40, 22, '#e0b773');
        game.draw.rect(DX + width + 12, y - 32, 40, 22, '#e0b773');
      }
    }
    for (var side = -1; side <= 1; side += 2) {
      var pipe = DX + side * 437;
      game.draw.line(pipe, H * 0.26, pipe, H * 0.84, '#0c1624', 29);
      game.draw.line(pipe - 5, H * 0.26, pipe - 5, H * 0.84, '#56717b', 9);
    }
  }

  function buildSchedule() {
    var q = [];
    var t = 0;
    for (var i = 0; i < TOTAL; i++) {
      q.push({ type: TYPES[i], spawnAt: t, resolved: false, r: 0 });
      t += GAPS[i] || 1.2;
    }
    return q;
  }

  var events, evIdx, curEvent, cleared, done, endWait, finished, ready, nextMilestone, dodgeX, actionT, action, failText;

  var readyStartT = 0;
  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    events = buildSchedule(); evIdx = 0; curEvent = null; cleared = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; readyStartT = 0; nextMilestone = 4; dodgeX = 0; action = ''; actionT = 0; ok = false; failText = '';
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function resolveOK(type) {
    cleared++;
    game.feedback.good(DX, RY, { text: 'CLEAR', color: C.good });
    game.audio.tone(820, 0.12, { wave: 'triangle', volume: 0.1 });
    if (cleared >= nextMilestone && nextMilestone < TOTAL) {
      game.fx.popup(cleared + ' / ' + TOTAL, DX, RY - 260, { color: C.gold, size: 34 });
      game.audio.play('se_milestone', 0.35);
      nextMilestone += 4;
    }
    if (cleared >= TOTAL) { ok = true; finished = true; finish(); }
  }

  function resolveFail(reason) {
    failText = reason;
    game.feedback.bad(DX, RY, { text: reason });
    game.audio.play('se_bad', 0.4);
    ok = false; finished = true; finish();
  }

  function onSwipeInput(dir) {
    if (state !== S.PLAYING || ready > 0 || done || finished || !curEvent || curEvent.resolved) return;
    curEvent.resolved = true;
    if (dir === curEvent.type) game.audio.tone(520, 0.07, { wave: 'sine', volume: 0.10 });
    else resolveFail('方向が違う');
  }
  game.onSwipe(onSwipeInput);

  var mouseStart = null;
  game.onPress(function(x, y, id) {
    if (id === 'mouse') mouseStart = { x: x, y: y };
  });
  game.onRelease(function(x, y, id) {
    if (id !== 'mouse' || !mouseStart) return;
    var dx = x - mouseStart.x, dy = y - mouseStart.y;
    mouseStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 60) return;
    var dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    onSwipeInput(dir);
  });

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function stepEvents(dt) {
    if (!curEvent && evIdx < events.length && (game.time.elapsed - readyStartT) >= events[evIdx].spawnAt) {
      curEvent = events[evIdx]; curEvent.r = 0; curEvent.resolved = false;
      evIdx++;
    }
    if (!curEvent) return;
    var prev = curEvent.r;
    curEvent.r += dt / FALL_T;
    if (prev < 0.60 && curEvent.r >= 0.60 && !curEvent.resolved) {
      game.audio.tone(625, 0.11, { wave: 'triangle', volume: 0.09 });
    }
    if (curEvent.resolved && curEvent.r >= 0.84 && !curEvent.acted) {
      curEvent.acted = true;
      startAction(curEvent.type);
    }
    if (curEvent.r >= 1) {
      if (!curEvent.resolved) resolveFail('スワイプが間に合わなかった');
      else {
        resolveOK(curEvent.type);
        curEvent = null;
      }
    }
  }

  function startAction(type) {
    action = type;
    dodgeX = 0;
    actionT = 0.42;
    if (type === 'left') dodgeX = -180;
    if (type === 'right') dodgeX = 180;
    if (type === 'up') game.audio.play('se_jump', 0.29);
    else game.audio.tone(type === 'down' ? 240 : 370, 0.12, { wave: 'triangle', volume: 0.12, slide: -115 });
  }

  function obstacleY(r) { return TOP_Y + (RY - TOP_Y) * r; }

  function drawObstacle(ev) {
    var y = obstacleY(ev.r);
    var scale = 0.48 + Math.min(1, ev.r) * 0.52;
    var width = (ev.type === 'up' ? 242 : ev.type === 'down' ? 470 : 195) * scale;
    var offset = (ev.type === 'left' ? 125 : ev.type === 'right' ? -125 : 0) * scale;
    var height = (ev.type === 'down' ? 53 : ev.type === 'up' ? 62 : 192) * scale;
    var x = DX + offset - width / 2;
    var top = y - (ev.type === 'down' ? 185 : 70) * scale;
    var col = ev.resolved && !done ? C.good : C.gold;
    game.draw.rect(x - 5, top - 5, width + 10, height + 10, '#121a27');
    game.draw.rect(x, top, width, height, '#795f40');
    game.draw.rect(x + 8, top + 8, width - 16, 13 * scale, '#d9ac68');
    for (var i = 0; i < 4; i++) {
      var sx = x + (i + 0.3) * width / 4;
      game.draw.line(sx, top + height - 6, sx + width * 0.1, top + height - 21 * scale, col, 7 * scale);
    }
    game.draw.circle(x + 11 * scale, top + 13 * scale, 4 * scale, '#32313e');
    game.draw.circle(x + width - 11 * scale, top + 13 * scale, 4 * scale, '#32313e');
  }

  function drawRunner() {
    var frame = RUNNER_A;
    var elapsed = 1 - actionT / 0.42;
    var movement = actionT > 0 ? Math.sin(Math.PI * elapsed) : 0;
    var rise = 0;
    if (actionT > 0 && action === 'up') { frame = RUNNER_JUMP; rise = 158 * movement; }
    if (actionT > 0 && action === 'down') { frame = RUNNER_DUCK; rise = -34; }
    var x = DX + dodgeX * movement;
    game.draw.circle(x, RY + 76, 46 - rise * 0.13, '#00000045');
    game.draw.sprite(frame, UNIFORM, x, RY - 14 - rise + Math.sin(game.time.elapsed * 21) * 5, 18, { anchor: 'center' });
  }

  function drawCue(ev) {
    var label = '障害物に合わせてスワイプ';
    var col = C.white;
    if (ev) {
      label = ARROWS[ev.type] + ' ' + ACTIONS[ev.type];
      col = ev.resolved ? C.good : C.gold;
    }
    game.draw.rect(W * 0.14, H * 0.811, W * 0.72, 116, '#172538');
    txt(label, DX, H * 0.842, 50, col);
    if (ev) game.draw.rect(W * 0.19, H * 0.864, W * 0.62 * Math.max(0, 1 - ev.r), 7, col);
  }

  var demo = { t: 0, gx: DX, gy: RY, press: false, swipeDir: '' };
  var demoTypes = ['up', 'left', 'down', 'right'];
  var demoIdx = 0, demoEv = null, demoElapsed = 0;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 5.6;
    if (cyc < dt || demo.t <= dt) { demoIdx = 0; demoElapsed = 0; demoEv = null; curEvent = null; dodgeX = 0; actionT = 0; }
    demoElapsed += dt;
    if (!demoEv && demoIdx < demoTypes.length && demoElapsed >= demoIdx * 1.3 + 0.2) {
      demoEv = { type: demoTypes[demoIdx], r: 0, resolved: false }; curEvent = demoEv; demoIdx++;
    }
    demo.press = false;
    if (demoEv) {
      demoEv.r += dt / FALL_T;
      if (demoEv.r > 0.75 && !demoEv.resolved) {
        demoEv.resolved = true;
        startAction(demoEv.type);
      }
      demo.press = demoEv.resolved;
      if (demoEv.r >= 1) { curEvent = null; demoEv = null; }
    }
    demo.gx = DX + (action === 'left' ? -1 : action === 'right' ? 1 : 0) * (demo.press ? 155 : 0);
    demo.gy = RY + (action === 'up' ? -1 : action === 'down' ? 1 : 0) * (demo.press ? 115 : 0);
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft = ROUND_DEADLINE;

  game.onUpdate(function(dt) {
    if (actionT > 0) actionT = Math.max(0, actionT - dt);
    if (state === S.ATTRACT) {
      roundTimeLeft = ROUND_DEADLINE;
      if (events === undefined) initGame();
      bg();
      stepDemo(dt);
      if (curEvent) drawObstacle(curEvent);
      drawRunner();
      drawCue(curEvent);
      game.draw.hand(demo.gx, demo.gy + 180, { press: demo.press, scale: 22 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.gold);
      else txt('INSERT COIN', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawRunner();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(cleared + ' / ' + TOTAL, W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt(failText, W / 2, H * 0.17, 36, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.white);
      return;
    }

    if (state === S.PLAYING && !done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) resolveFail('時間切れ');
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(cleared, { cleared: cleared, total: TOTAL });
        else game.end.failure({ cleared: cleared, total: TOTAL });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) { readyStartT = game.time.elapsed; game.audio.play('se_tap'); }
    } else if (!finished) {
      stepEvents(dt);
    }

    bg();
    if (curEvent) drawObstacle(curEvent);
    drawRunner();
    if (!done) drawCue(curEvent);

    txt(cleared + ' / ' + TOTAL, W / 2, H * 0.06, 30, C.white);
    var barW = W - 120;
    game.draw.rect(60, 150, barW, 14, C.ink, 0.5);
    game.draw.rect(60, 150, barW * (cleared / TOTAL), 14, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
    if (state === S.PLAYING) {
      game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
      game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    }
  });

  game.onStart(function() {
    game.audio.melody([['D3', 0.25], ['F3', 0.25], ['A3', 0.25], ['D4', 0.4]], { tempo: 150, wave: 'square', volume: 0.06, loop: true, bass: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
