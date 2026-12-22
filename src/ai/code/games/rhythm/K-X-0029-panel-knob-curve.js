// K-X-0029-panel-knob-curve.js
// パネルノブカーブ — 音符に合わせてボタンを押しつつ、曲線部分では指でつまみの溝をなぞって回す
// 操作: 丸い音符はボタンが光った瞬間にタップ。曲線の溝が現れたら始点から終点まで指でなぞる
// 終わり: 全11区間(ボタン6+曲線5)を終え、見逃し3回未満なら成功
// @mechanic: guide_path
// @theme: control_panel_curve
// 世界観: 演奏用制御盤の操作員。音符に合わせてボタンを押す区間と、溝に沿ってつまみを指でなぞり回す曲線区間が交互に現れる一連の演奏を成立させる
// 残るもの: 正誤(CLEAR/GAME OVER) + 通過できた区間数
// スタイル: SKEUOMORPH
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // SKEUOMORPH: 金属質のパネル、ベベルのハイライトと影で立体感を出す
  var C = {
    bg: '#3a352f', bg2: '#211d19', panel: '#5c554c', panelHi: '#797063', panelEdge: '#2a2622',
    accent: '#e0a83f', groove: '#171412', good: '#7ed957', bad: '#ff5b4d',
    gold: '#ffd54f', white: '#f5efe6', ink: '#12100d',
  };

  var GAME_TITLE = 'PANEL CURVE';
  var CX = W * 0.5;
  var BTN_Y = H * 0.74, SPAWN_Y = H * 0.28;
  var CY0 = H * 0.50;
  var HALF_C = 58;
  var CURVE_WINDOW = 2.1;
  var MISS_LIMIT = 3;

  var EVENTS = ['tap', 'curve', 'tap', 'tap', 'curve', 'tap', 'curve', 'tap', 'curve', 'tap', 'curve'];
  var TOTAL = EVENTS.length;

  var CURVE_PTS = [], CURVE_SEG = [], CURVE_LEN = 0;
  for (var step = 0; step <= 12; step++) {
    var angle = Math.PI + step * Math.PI / 12;
    var point = { x: CX + Math.cos(angle) * 200, y: CY0 + 78 + Math.sin(angle) * 200 };
    if (step > 0) {
      var previous = CURVE_PTS[step - 1];
      var length = Math.hypot(point.x - previous.x, point.y - previous.y);
      CURVE_SEG.push(length);
      CURVE_LEN += length;
    }
    CURVE_PTS.push(point);
  }

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var round, hits, misses, score, resolved;
  var tapT, tapDur;
  var curveId, curveProg, curveT, curveCursorX, curveCursorY;
  var done, endWait, finished, ready, hitStop, flashHot;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var OPERATOR = ['..hhhh..', '.hhhhhh.', '.hssssh.', '.sksks..', '..ssss..', '..jjjj..', '.jjjjjj.', 'JJjjjjJJ'];

  function bg() {
    game.draw.gradient(0, H, [[0, '#413846'], [0.46, '#171b27'], [1, '#15121a']]);
    for (var i = 0; i < 9; i++) {
      var x = 88 + i * 116;
      game.draw.circle(x, H * 0.17, 54, i % 2 ? '#a77351' : '#47767c', 0.16);
      game.draw.line(x, H * 0.17, CX + (x - CX) * 1.5, H, '#292635', 5);
    }
    game.draw.rect(90, H * 0.24, W - 180, H * 0.66, '#151317');
    game.draw.rect(102, H * 0.24 + 12, W - 204, H * 0.64, C.panelEdge);
    game.draw.rect(119, H * 0.24 + 29, W - 238, H * 0.64 - 38, C.panel);
    for (var i = 0; i < 4; i++) {
      var boltX = i % 2 ? W - 151 : 151, boltY = i < 2 ? H * 0.27 : H * 0.855;
      game.draw.circle(boltX, boltY, 14, C.groove);
      game.draw.circle(boltX - 2, boltY - 3, 10, C.panelHi);
      game.draw.line(boltX - 6, boltY + 3, boltX + 4, boltY - 7, C.ink, 3);
    }
  }

  function distToSeg(px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
    var len2 = vx * vx + vy * vy;
    var t = len2 > 0 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
    var cx = ax + vx * t, cy = ay + vy * t;
    return { dist: Math.hypot(px - cx, py - cy), t: t };
  }
  function evalCurve(px, py) {
    var best = 1e9, bestLen = 0, acc = 0;
    for (var i = 1; i < CURVE_PTS.length; i++) {
      var r = distToSeg(px, py, CURVE_PTS[i - 1].x, CURVE_PTS[i - 1].y, CURVE_PTS[i].x, CURVE_PTS[i].y);
      if (r.dist < best) { best = r.dist; bestLen = acc + r.t * CURVE_SEG[i - 1]; }
      acc += CURVE_SEG[i - 1];
    }
    return { dist: best, len: bestLen };
  }

  function drawButton(hot, p) {
    game.draw.circle(CX, BTN_Y + 12, 110, C.ink);
    game.draw.circle(CX, BTN_Y, 107, C.panelHi);
    game.draw.circle(CX, BTN_Y, 92, hot ? C.white : p === undefined ? '#8a6945' : C.accent);
    game.draw.circle(CX, BTN_Y + 8, 73, hot ? C.gold : '#ca8f3b', 0.64);
    if (p !== undefined && !finished) {
      var y = SPAWN_Y + (BTN_Y - SPAWN_Y) * Math.min(1.3, p);
      game.draw.circle(CX, y, 34, C.gold);
    }
  }

  function drawCurve(active, cursorX, cursorY) {
    for (var j = 1; j < CURVE_PTS.length; j++) {
      var a = CURVE_PTS[j - 1], b = CURVE_PTS[j];
      game.draw.line(a.x, a.y, b.x, b.y, C.groove, HALF_C * 2 + 8);
    }
    var acc = 0;
    for (var j = 1; j < CURVE_PTS.length; j++) {
      var a = CURVE_PTS[j - 1], b = CURVE_PTS[j];
      var segment = CURVE_SEG[j - 1];
      game.draw.line(a.x, a.y, b.x, b.y, active ? '#39776c' : '#675e55', HALF_C * 2 - 16);
      if (active && curveProg > acc) {
        var t = Math.min(1, (curveProg - acc) / segment);
        game.draw.line(a.x, a.y, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, '#9ff1c3', 10);
      }
      acc += segment;
    }
    if (active) {
      var axisY = CY0 + 78;
      game.draw.circle(CX, axisY + 9, 93, C.ink);
      game.draw.circle(CX, axisY, 91, C.panelHi);
      game.draw.circle(CX, axisY, 74, '#343c3d');
      var angle = Math.PI + Math.PI * curveProg / CURVE_LEN;
      game.draw.line(CX, axisY, CX + Math.cos(angle) * 61, axisY + Math.sin(angle) * 61, '#9ff1c3', 12);
      game.draw.circle(CX, axisY, 14, C.panelHi);
      game.draw.circle(CURVE_PTS[0].x, CURVE_PTS[0].y, 31, '#a9f0bc');
      var goal = CURVE_PTS[CURVE_PTS.length - 1];
      game.draw.circle(goal.x, goal.y, 31, C.gold);
      if (cursorX !== undefined) game.draw.circle(cursorX, cursorY, 19, C.white);
    }
  }

  function drawOperator() {
    game.draw.sprite(OPERATOR, { h: '#2a2328', s: '#e0af87', k: C.ink, j: '#526671', J: '#8caaa6' }, 252, H * 0.90, 22, { anchor: 'center' });
  }

  function initGame() {
    round = 0; hits = 0; misses = 0; score = 0; resolved = false;
    tapT = 0; tapDur = 1.0;
    curveId = null; curveProg = 0; curveT = 0; curveCursorX = CURVE_PTS[0].x; curveCursorY = CURVE_PTS[0].y;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; flashHot = 0;
  }

  function checkEnd() {
    if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); return true; }
    if (round >= TOTAL) { ok = true; finished = true; finish(); return true; }
    return false;
  }

  function startRound() {
    resolved = false;
    if (EVENTS[round] === 'tap') { tapT = 0; tapDur = Math.max(0.85, 1.05 - round * 0.02); }
    else { curveId = null; curveProg = 0; curveT = 0; curveCursorX = CURVE_PTS[0].x; curveCursorY = CURVE_PTS[0].y; }
  }

  function onSuccessRound(gain, label) {
    hits++; score += gain; flashHot = 0.15; hitStop = 0.08;
    game.feedback.good(CX, EVENTS[round] === 'tap' ? BTN_Y : CY0, { text: label, color: C.gold });
    round++;
    if (round === Math.ceil(TOTAL / 2)) game.audio.play('se_milestone', 0.4);
    if (!checkEnd()) startRound();
  }
  function onFailRound() {
    misses++; hitStop = 0.25;
    game.feedback.bad(CX, EVENTS[round] === 'tap' ? BTN_Y : CY0, { text: 'MISS' });
    round++;
    if (!checkEnd()) startRound();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || hitStop > 0 || done || finished || resolved) return;
    if (EVENTS[round] === 'tap') {
      if (Math.hypot(x - CX, y - BTN_Y) > 175) return;
      resolved = true;
      var ratio = tapT / tapDur;
      if (ratio >= 0.85 && ratio <= 1.2) {
        game.audio.tone(523, 0.12, { wave: 'triangle', volume: 0.18 });
        onSuccessRound(100, ratio <= 1.05 ? 'PERFECT' : 'GOOD');
      } else onFailRound();
      return;
    }
    var start = CURVE_PTS[0];
    if (curveId === null && Math.hypot(x - start.x, y - start.y) <= HALF_C) {
      curveId = id;
      curveCursorX = x; curveCursorY = y;
    }
  });
  game.onMove(function(x, y, id) {
    if (state !== S.PLAYING || done || resolved || curveId === null || id !== curveId) return;
    var dx = x - curveCursorX, dy = y - curveCursorY;
    var steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 24));
    var before = curveProg;
    for (var i = 1; i <= steps; i++) {
      var r = evalCurve(curveCursorX + dx * i / steps, curveCursorY + dy * i / steps);
      if (r.dist > HALF_C) { resolved = true; curveId = null; onFailRound(); return; }
      curveProg = Math.max(curveProg, r.len);
    }
    curveCursorX = x; curveCursorY = y;
    if (Math.floor(curveProg / 80) > Math.floor(before / 80)) {
      game.audio.tone(260 + curveProg, 0.09, { wave: 'triangle', volume: 0.10 });
    }
    if (curveProg >= CURVE_LEN - 16) {
      resolved = true; curveId = null; onSuccessRound(130, 'NICE');
    }
  });
  game.onRelease(function(x, y, id) {
    if (curveId !== null && id === curveId) {
      curveId = null;
      curveProg = 0;
      curveCursorX = CURVE_PTS[0].x; curveCursorY = CURVE_PTS[0].y;
    }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  var demo = { t: 0, gx: CX, gy: BTN_Y, press: false, mode: 'tap', did: false, ct: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.9;
    if (cyc < dt || demo.t <= dt) { demo.mode = 'tap'; demo.did = false; tapT = 0; }
    if (cyc < 1.2) {
      demo.mode = 'tap'; tapT += dt;
      var ratio = tapT / 1.0;
      demo.gx = CX + Math.sin(game.time.elapsed * 2.4) * 10;
      demo.gy = BTN_Y + Math.cos(game.time.elapsed * 2) * 8;
      demo.press = ratio > 0.8 && ratio < 1.0;
      if (demo.press && !demo.did) { demo.did = true; flashHot = 0.15; game.feedback.good(CX, BTN_Y, { text: 'PERFECT', color: C.gold }); }
    } else {
      demo.mode = 'curve';
      var lp = Math.min(1, (cyc - 1.2) / 1.5);
      var acc = 0, px = CURVE_PTS[0].x, py = CURVE_PTS[0].y;
      var target = lp * CURVE_LEN;
      for (var i = 1; i < CURVE_PTS.length; i++) {
        if (target <= acc + CURVE_SEG[i - 1]) {
          var t = CURVE_SEG[i - 1] > 0 ? (target - acc) / CURVE_SEG[i - 1] : 0;
          px = CURVE_PTS[i - 1].x + (CURVE_PTS[i].x - CURVE_PTS[i - 1].x) * t;
          py = CURVE_PTS[i - 1].y + (CURVE_PTS[i].y - CURVE_PTS[i - 1].y) * t;
          break;
        }
        acc += CURVE_SEG[i - 1];
      }
      demo.gx = px; demo.gy = py;
      demo.press = lp < 1;
      curveCursorX = px; curveCursorY = py; curveProg = target;
      if (lp >= 1 && !demo.did2) { demo.did2 = true; flashHot = 0.15; game.feedback.good(CX, CY0, { text: 'NICE', color: C.gold }); }
      if (lp < 0.05) demo.did2 = false;
    }
  }

  game.onUpdate(function(dt) {
    flashHot = Math.max(0, flashHot - dt);
    if (state === S.ATTRACT) {
      if (round === undefined) initGame();
      bg();
      stepDemo(dt);
      if (demo.mode === 'tap') { drawButton(flashHot > 0, tapT / 1.0); drawCurve(false); }
      else { drawButton(false); drawCurve(true, curveCursorX, curveCursorY); }
      drawOperator();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(demo.mode === 'tap' ? '光ったボタンを押す' : '緑から黄色までなぞる', CX, H * 0.58, 40, C.white);
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.96, 36, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.96, 24, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawButton(false); drawCurve(false);
      drawOperator();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 46, ok ? C.good : C.bad);
      txt(hits + ' / ' + TOTAL, W / 2, H * 0.13, 28, C.gold);
      if (!ok) txt('あと' + Math.max(0, MISS_LIMIT - misses) + '!', W / 2, H * 0.18, 22, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.96, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(score, { hits: hits, total: TOTAL });
        else game.end.failure({ hits: hits, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) { game.audio.play('se_tap'); startRound(); }
    } else if (!finished) {
      if (EVENTS[round] === 'tap') {
        tapT += dt;
        if (tapT / tapDur > 1.35 && !resolved) { resolved = true; onFailRound(); }
      } else {
        curveT += dt;
        if (curveT > CURVE_WINDOW && !resolved) { resolved = true; curveId = null; onFailRound(); }
      }
    }

    bg();
    if (!finished) {
      if (EVENTS[round] === 'tap') { drawButton(flashHot > 0 || (tapT / tapDur >= 0.85 && tapT / tapDur <= 1.2), tapT / tapDur); drawCurve(false); }
      else { drawButton(false); drawCurve(true, curveCursorX, curveCursorY); }
    } else { drawButton(false); drawCurve(false); }
    drawOperator();

    if (!finished) txt(EVENTS[round] === 'tap' ? '光ったボタンを押す' : '緑から黄色までなぞる', CX, H * 0.58, 40, C.white);
    txt(hits + ' / ' + TOTAL, W / 2, H * 0.06, 30, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (hits / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.60, 54, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
