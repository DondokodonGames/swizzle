// I-GBA-0008-bellows-blast.js
// ベローズブラスト — 洞窟の奥、埃で詰まった通気口を大蛇腹のふいごで押し続けて溜め、勢いよく吹き飛ばす
// 操作: 画面下のふいごを長押しして風圧を溜め、満タンで離すと一気に吹き飛ぶ。離すタイミングで威力が決まる
// 終わり: 規定量(満タン)まで溜めて詰まり物を吹き飛ばせば成功。溜め切る前に離すと失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: cave_vent_bellows
// 世界観: 洞窟探検家が、埃で詰まった通気口の前で大きなふいごを踏み込み、風を溜めて一気に解放する
// 残るもの: 正誤(CLEAR/GAME OVER) + 溜まった風圧%
// スタイル: VOXEL BLOCK
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // VOXEL BLOCK: 立方体を上面/左面/右面の3明度で。等角に積む。影は落とさず明度差だけで立体を出す
  var C = {
    bg: '#2a1f18', bg2: '#3d2c20', rockTop: '#6b5540', rockLeft: '#4a3a2c', rockRight: '#3a2c20',
    bellowsTop: '#c98a4a', bellowsLeft: '#a96f38', bellowsRight: '#8a5a2c',
    dust: '#8a7a68', good: '#7de88a', bad: '#ff7d5c', gold: '#ffd166', white: '#f2e8d8', ink: '#1a120c',
  };

  var GAME_TITLE = 'BELLOWS BLAST';
  var CX = W * 0.5, VENT_Y = H * 0.4, PUMP_Y = H * 1440 / 1920;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var charge, holding, done, endWait, finished, ready, hitStop, clogged;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var EXPLORER = ['...hhhh.....','..hhhhhh....','.hhhhhhhh...','...sks......','...sss......','..ggttt.....','..ggtttss...','...ttttt....','...bbbb.....','...bb.bb....','..cc...cc...'];
  var PAL = { h: '#d0a46d', s: '#e0ab8b', k: '#3d2a3a', g: '#71505a', t: '#52808a', b: '#3e4860', c: '#caa994' };
  var pumpId, blastT;

  function bg() {
    game.draw.gradient(0, H, [[0, '#202235'], [0.56, '#503c43'], [1, '#2b2432']]);
    for (var i = 0; i < 17; i++) {
      var x = (i % 2 ? W - 50 : 52) + Math.sin(i * 2) * 67;
      var y = 190 + i * 95;
      game.draw.circle(x, y, 118 + i % 3 * 42, '#59464a');
      game.draw.circle(x - 30, y - 22, 77 + i % 3 * 21, '#725953');
      game.draw.line(x - 70, y + 41, x + 15, y + 21, '#4e3c46', 9);
    }
    game.draw.circle(CX, VENT_Y, 196, '#796461');
    game.draw.circle(CX, VENT_Y, 159, '#514650');
    game.draw.circle(CX, VENT_Y, 127, clogged ? '#2a2635' : '#568b89');
    for (var grate = -2; grate <= 2; grate++) {
      var gx = CX + grate * 43;
      var height = Math.sqrt(128 * 128 - (grate * 43) * (grate * 43));
      game.draw.line(gx, VENT_Y - height, gx, VENT_Y + height, '#927e73', 12);
    }
    if (clogged) {
      for (var d = 0; d < 19; d++) {
        var a = d * 2.4, r = 23 + d * 4.8;
        game.draw.circle(CX + Math.cos(a) * r, VENT_Y + Math.sin(a) * r, 22 + d % 3 * 4, d % 2 ? '#a18c7e' : '#796866');
      }
    }
    if (blastT > 0) {
      for (var streak = 0; streak < 15; streak++) {
        var k = ((0.56 - blastT) * 2.7 + streak * 0.113) % 1;
        var sy = PUMP_Y - (PUMP_Y - VENT_Y) * k;
        var sx = CX + Math.sin(streak * 3.1) * (25 + k * 90);
        game.draw.line(sx, sy, sx + 8, sy - 66, '#e8efce', 6, blastT);
      }
    }
  }

  function initGame() {
    charge = 0; holding = false; done = false; endWait = 0; finished = false; ready = 0.8; hitStop = 0;
    clogged = true; ok = false; blastT = 0; pumpId = null; roundTimeLeft = ROUND_DEADLINE;
  }

  function drawBellows(squeeze) {
    var y = PUMP_Y - 194 + squeeze * 99;
    game.draw.rect(CX - 175, PUMP_Y - 6, 350, 35, '#594044');
    game.draw.rect(CX - 154, y + 15, 308, PUMP_Y - y - 15, '#945c51');
    for (var fold = 1; fold <= 5; fold++) {
      var fy = y + fold * (PUMP_Y - y) / 6;
      game.draw.line(CX - 153, fy, CX + 153, fy, '#623e44', 11);
      game.draw.line(CX - 153, fy - 6, CX + 153, fy - 6, '#d28f65', 5);
    }
    game.draw.rect(CX - 179, y, 358, 22, '#d19c68');
    game.draw.rect(CX + 142, y + 18, 75, 26, '#75918b');
    game.draw.sprite(EXPLORER, PAL, CX - 243, y - 39, 22, { anchor: 'center' });
    if (!done) {
      var hint = charge >= 1 ? '満タン　指を離す' : holding || (state === S.ATTRACT && demo.press) ? '押し続けて風をためる' : '長押しで風をためる';
      game.draw.rect(W * 0.13, H * 0.812, W * 0.74, 98, '#382c3e');
      txt(hint, CX, H * 0.839, 43, charge >= 1 ? '#e5f3bd' : C.white);
    }
  }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || finished || ready > 0 || done || holding) return;
    pumpId = id;
    holding = true;
    game.audio.play('se_tap', 0.05);
  });

  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== pumpId) return;
    pumpId = null;
    if (!holding) return;
    holding = false;
    if (finished || ready > 0 || done) return;
    blastT = 0.56;
    game.audio.tone(118, 0.24, { wave: 'triangle', volume: 0.15, slide: -62 });
    var success = charge >= 1;
    hitStop = success ? 0.15 : 0.3;
    if (success) {
      ok = true; finished = true; clogged = false;
      game.feedback.good(CX, VENT_Y, { text: 'CLEAR', color: C.good });
      game.fx.burst(CX, VENT_Y, { color: C.gold, count: 26, speed: 460 });
      game.audio.play('se_break', 0.5);
      finish();
    } else {
      game.feedback.bad(CX, PUMP_Y, { text: 'あと' + Math.max(1, Math.round((1 - charge) * 100)) + '%!' });
      game.audio.play('se_bad', 0.4);
      ok = false; finished = true;
      finish();
    }
  });

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    if (!ok) game.audio.play('se_failure', 0.5);
    endWait = 1.3;
  }

  var demo = { t: 0, gx: CX, gy: PUMP_Y, press: false, charge: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.2;
    if (cyc < dt || demo.t <= dt) { demo.charge = 0; clogged = true; }
    if (cyc < 2.2) { demo.press = true; demo.charge = Math.min(1, cyc / 2.15); }
    else if (cyc < 2.3 && clogged) {
      demo.charge = 1;
      game.feedback.good(CX, VENT_Y, { text: 'CLEAR', color: C.good });
      game.audio.play('se_break', 0.3);
      clogged = false; blastT = 0.56; demo.press = false;
    } else { demo.press = false; }
    charge = demo.charge;
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft = ROUND_DEADLINE;

  game.onUpdate(function(dt) {
    blastT = Math.max(0, (blastT || 0) - dt);
    if (state === S.ATTRACT) {
      roundTimeLeft = ROUND_DEADLINE;
      bg();
      stepDemo(dt);
      drawBellows(charge);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.white);
      txt('BEST ' + (game.best > 0 ? Math.round(game.best) + '%' : '-'), W / 2, H * 0.12, 22, C.gold);
      game.draw.rect(W * 0.25, H * 0.2, W * 0.5, 20, C.ink, 0.4);
      game.draw.rect(W * 0.25, H * 0.2, W * 0.5 * charge, 20, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 38, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 26, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawBellows(0);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(Math.floor(charge * 100) + '%', W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt(roundTimeLeft <= 0 ? '時間切れ' : 'あと' + Math.max(1, Math.round((1 - charge) * 100)) + '%!', W / 2, H * 0.17, 24, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 24, C.white);
      return;
    }

    if (state === S.PLAYING && !done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; finished = true; finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var pct = Math.floor(charge * 100);
        if (ok) game.end.success(pct, { pct: pct }); else game.end.failure({ pct: pct });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (holding) {
        var before = charge;
        charge = Math.min(1, charge + dt / 2.2);
        if (before < 0.5 && charge >= 0.5) { game.fx.popup('HALF!', CX, VENT_Y - 120, { color: C.gold, size: 34 }); game.audio.play('se_milestone', 0.3); }
        if (before < 1 && charge >= 1) game.audio.play('se_powerup', 0.4);
      } else {
        charge = Math.max(0, charge - dt * 0.4);
      }
    }

    bg();
    drawBellows(done ? 0 : charge);

    txt(Math.floor(charge * 100) + ' / ' + 100, W / 2, H * 0.06, 30, C.white);
    game.draw.rect(W * 0.25, H * 0.16, W * 0.5, 24, C.ink, 0.4);
    game.draw.rect(W * 0.25, H * 0.16, W * 0.5 * charge, 24, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
    if (state === S.PLAYING) {
      game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
      game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    }
  });

  game.onStart(function() {
    game.audio.melody([['D3', 0.4], ['A3', 0.4], ['D4', 0.6]], { tempo: 100, wave: 'sawtooth', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
