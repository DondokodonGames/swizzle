// K-DS-0001-conveyor-part-drop.js
// パーツ差し込みライン — 流れてくる箱に部品を落とすタイミングを合わせる玩具工場ライン
// 操作: 落下中にも箱が進むので、着地点に箱が届くタイミングでタップする
// 終わり: 規定数(7個)を箱に収めれば成功。3回外せば失敗
// @mechanic: drop_timing
// @theme: toy_assembly_line
// 世界観: 玩具工場の組み立てライン。天井のシュートから部品が落ち、下を流れる箱にタイミングよく収める作業員ロボットの視点
// 残るもの: 正誤(CLEAR/GAME OVER) + 収めた個数
// スタイル: 8bit HOME
// @art-direction: metal

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HOME: 限定色の明るいプライマリカラー、大きめドット
  var C = {
    bg: '#1a1a3a', bg2: '#12122a', belt: '#2b2f6b', beltEdge: '#0d0f28',
    box: '#e8a33d', boxDark: '#a8641a', boxIn: '#3a2410',
    part: '#4dd0e1', partDark: '#1c6e7a',
    good: '#4dff8a', bad: '#ff4d5e', gold: '#ffd400', white: '#f5f5f5', ink: '#0a080c',
  };

  var GAME_TITLE = 'PART DROP';
  var TOTAL = 7;
  var MISS_LIMIT = 3;
  var CHUTE_X = W * 0.5;
  var CHUTE_TOP = H * 0.24;
  var BELT_Y = H * 0.56;
  var DROP_HALF = 58;
  var FALL_TIME = 0.36;
  var MISS_X = W * 0.74;
  var BOX_W = 170, BOX_H = 96;
  var SPEED = 260;
  var PERIOD = 1.5;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PART = ['..dddd..','.dlllld.','dllwwlld','dllwwlld','.dlllld.','..dddd..'];
  var PART_PAL = { d: '#30586e', l: '#62c5bf', w: '#c9f1d2' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#233045'], [0.57, '#4b6571'], [1, '#202f45']]);
    for (var i = 0; i < 5; i++) {
      var x = 28 + i * 235;
      game.draw.rect(x, H * 0.23, 174, H * 0.23, '#3e5967');
      game.draw.rect(x + 12, H * 0.25, 150, H * 0.17, '#263e53');
      game.draw.rect(x + 21, H * 0.27, 67, 16, i % 2 ? '#ddab77' : '#75a8a1');
      game.draw.line(x + 85, H * 0.25, x + 85, H * 0.41, '#607d82', 4);
      game.draw.circle(x + 147, H * 0.405, 7, '#92b2b2');
    }
    for (var row = 0; row < 6; row++) {
      game.draw.line(0, H * 0.705 + row * 100, W, H * 0.705 + row * 100, '#3d5466', 4);
    }
  }

  var boxes, filled, misses, done, endWait, finished, ready, hitStop, drop;
  var beltTravel;

  function initGame() {
    boxes = []; filled = 0; misses = 0;
    drop = null; beltTravel = 0; ok = false;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0;
    spawnTimer = 0.3;
  }
  var spawnTimer = 0.3;

  function spawnBox() {
    boxes.push({ x: -BOX_W, has: false, counted: false });
  }

  function boxAtLanding(list, remaining) {
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (!b.counted && Math.abs(b.x + BOX_W / 2 + SPEED * remaining - CHUTE_X) < DROP_HALF) return b;
    }
    return null;
  }

  function tryDrop() {
    if (ready > 0 || done || finished || hitStop > 0 || drop) return;
    drop = { t: 0 };
    game.audio.tone(432, 0.10, { wave: 'triangle', volume: 0.11, slide: -150 });
  }

  function landPart() {
    var target = boxAtLanding(boxes, FALL_TIME - drop.t);
    if (target) {
      target.has = true; target.counted = true; filled++;
      game.feedback.good(CHUTE_X, BELT_Y, { text: '箱に入った', color: C.good });
      game.audio.tone(710, 0.16, { wave: 'triangle', volume: 0.12 });
      if (filled >= TOTAL) { ok = true; finished = true; finish(); }
    } else {
      misses++; hitStop = 0.22;
      game.feedback.bad(CHUTE_X, BELT_Y, { text: '箱の外に落ちた' });
      if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); }
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) tryDrop();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function stepBoxes(dt) {
    beltTravel += SPEED * dt;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      b.x += SPEED * dt;
      if (!b.has && !b.counted && b.x > MISS_X) {
        b.counted = true;
        misses++;
        game.feedback.bad(b.x, BELT_Y, { text: '箱が通り過ぎた' });
        hitStop = Math.max(hitStop, 0.25);
        if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); }
      }
    }
    if (drop && !finished) {
      drop.t += dt;
      if (drop.t >= FALL_TIME) { landPart(); drop = null; }
    }
    while (boxes.length && boxes[0].x > W + BOX_W) boxes.shift();
    spawnTimer -= dt;
    if (spawnTimer <= 0 && !finished) { spawnBox(); spawnTimer = PERIOD; }
  }

  function drawScene(bList, part) {
    bg();
    var belt = BELT_Y + BOX_H / 2;
    game.draw.rect(0, belt, W, 105, '#202b40');
    game.draw.rect(0, belt, W, 13, '#90a3a9');
    var travel = state === S.ATTRACT ? demo.t * SPEED : beltTravel;
    for (var slat = -1; slat < 14; slat++) {
      var sx = slat * 90 + travel % 90;
      game.draw.circle(sx, belt + 52, 33, '#435b6c');
      game.draw.circle(sx, belt + 52, 19, '#80969d');
      game.draw.circle(sx, belt + 52, 7, '#303c4d');
    }
    for (var i = 0; i < bList.length; i++) {
      var b = bList[i], x = b.x, top = BELT_Y - BOX_H / 2;
      game.draw.rect(x, top, BOX_W, BOX_H, '#9b6655');
      game.draw.rect(x + 10, top + 10, BOX_W - 20, 61, '#423747');
      game.draw.rect(x + 3, top, BOX_W - 6, 11, '#deae79');
      if (b.has) game.draw.sprite(PART, PART_PAL, x + BOX_W / 2, BELT_Y - 10, 8, { anchor: 'center' });
      game.draw.rect(x + 9, top + 70, BOX_W - 18, 24, '#cc9268');
      game.draw.rect(x + BOX_W * 0.42, top + 75, 28, 9, '#e6c395');
    }
    var aligned = !part && boxAtLanding(bList, FALL_TIME);
    var cue = aligned ? '#c4f0bc' : '#c3aaa0';
    for (var dash = CHUTE_TOP + 54; dash < BELT_Y - 46; dash += 40) {
      game.draw.line(CHUTE_X, dash, CHUTE_X, dash + 17, cue, 5);
    }
    game.draw.line(CHUTE_X - DROP_HALF, BELT_Y - 52, CHUTE_X + DROP_HALF, BELT_Y - 52, cue, 8);
    game.draw.rect(CHUTE_X - 62, CHUTE_TOP - 115, 124, 153, '#35465c');
    game.draw.rect(CHUTE_X - 47, CHUTE_TOP - 90, 94, 94, '#729a9d');
    game.draw.rect(CHUTE_X - 35, CHUTE_TOP - 76, 70, 50, '#29364b');
    game.draw.circle(CHUTE_X - 15, CHUTE_TOP - 51, 7, cue);
    game.draw.circle(CHUTE_X + 15, CHUTE_TOP - 51, 7, cue);
    game.draw.rect(CHUTE_X - 42, CHUTE_TOP + 10, 84, 25, '#c0aaa0');
    if (part) {
      var progress = Math.min(1, part.t / FALL_TIME);
      var y = CHUTE_TOP + 41 + (BELT_Y - CHUTE_TOP - 48) * progress * progress;
      game.draw.sprite(PART, PART_PAL, CHUTE_X, y, 10, { anchor: 'center' });
    }
    if (!done) {
      var hint = part ? '部品が落下中' : aligned ? 'いま落とす　タップ' : '箱が落下位置に届く前にタップ';
      game.draw.rect(W * 0.13, H * 0.755, W * 0.74, 106, '#23364b');
      txt(hint, CHUTE_X, H * 0.784, 43, aligned ? '#c4f0bc' : C.white);
    }
  }

  var demo = { t: 0, gx: CHUTE_X, gy: BELT_Y, press: false, boxes: [], spawnT: 0, filled: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.4;
    if (cyc < dt || demo.t <= dt) { demo.boxes = []; demo.spawnT = 0; demo.part = null; }
    demo.spawnT -= dt;
    if (demo.spawnT <= 0) { demo.boxes.push({ x: -BOX_W, has: false, counted: false }); demo.spawnT = PERIOD; }
    demo.press = false;
    for (var i = 0; i < demo.boxes.length; i++) demo.boxes[i].x += SPEED * dt;
    if (demo.part) {
      demo.part.t += dt;
      if (demo.part.t >= FALL_TIME) {
        var target = boxAtLanding(demo.boxes, FALL_TIME - demo.part.t);
        if (target) { target.has = true; target.counted = true; }
        demo.part = null;
      }
    } else if (boxAtLanding(demo.boxes, FALL_TIME)) {
      demo.part = { t: 0 }; demo.press = true;
    }
    while (demo.boxes.length && demo.boxes[0].x > W + BOX_W) demo.boxes.shift();
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(demo.boxes, demo.part);
      game.draw.hand(demo.gx, demo.gy + 40, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.08, 46, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      drawScene(boxes, false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(filled + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok && TOTAL - filled <= 2) txt('あと' + (TOTAL - filled) + '個!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(filled, { filled: filled, total: TOTAL, misses: misses });
        else game.end.failure({ filled: filled, total: TOTAL, misses: misses });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      stepBoxes(dt);
    }
    drawScene(boxes, drop);

    txt(filled + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (filled / TOTAL), 16, C.gold);
    for (var m = 0; m < MISS_LIMIT; m++) {
      game.draw.circle(W - 60 - m * 34, 190, 10, m < misses ? C.bad : '#ffffff30');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42, 58, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['C4', 0.25], ['E4', 0.25], ['G4', 0.25], ['C5', 0.25]], { tempo: 150, wave: 'square', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
