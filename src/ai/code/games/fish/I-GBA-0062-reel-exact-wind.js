// I-GBA-0062-reel-exact-wind.js
// ぴったりリール巻き — 針にかかった大物を、規定回数ぴったりクランクを回して引き寄せる
// 操作: リールのハンドルをタップして巻く。指定回数ちょうどで止める(多すぎても少なすぎても糸が切れる)
// 終わり: ちょうどの回数で止められれば成功。回数を外せば失敗。開始から26秒で時間切れ
// @mechanic: count_exact
// @theme: reel_exact_wind
// 世界観: 桟橋の一本釣り。大物がかかった竿のリールを、糸が切れないよう指示された回数だけぴったり巻き上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + 巻いた回数
// スタイル: 90s BIG SPRITE
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s BIG SPRITE: 巨大キャラ、床影、間合いで見せる
  var C = {
    bg: '#1a4a6a', bg2: '#0d2c40', water: '#2a6a8a', dock: '#8a6440', dockDark: '#5a3f22',
    fish: '#ff9a4d', fishDark: '#c46a20', reel: '#c0c0c8', reelDark: '#707078',
    good: '#4dff9a', bad: '#ff5c5c', gold: '#ffe14d', white: '#eaf6ff', ink: '#04141c',
  };

  var GAME_TITLE = 'EXACT REEL';
  var CX = W * 0.5, ROD_Y = H * 0.5;
  var TARGET = 7;
  var COOLDOWN = 1.9;      // 1回巻くごとに必要な最短間隔(連打では巻けない=すべらせない)
  var SETTLE_WAIT = 1.7;   // 規定回数に達してから、これ以上巻かず耐える猶予

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var winds, reelAngle, fishY, cooldown, settleT, woundPastTarget, done, endWait, finished;
  var ready, hitStop, shake;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var FISH_SPRITE = [
    '......kkkkk........', '...kkkhhhhhkk...k..', '..khhhhhlhhhhkkkhk.',
    '.khhlhlhhlhhhhhkhhk', 'khhehhhhhhhhhhhhkhk', '.khhhhhhhgghhhkkhk.',
    '..kkhgggggkkk...k..', '....kkkkkk.........'
  ];
  var FISH_PAL = { k: '#594f69', h: '#e29771', e: '#463655', l: '#fbd5a9', g: '#ba6b69' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#233751'], [0.35, '#587b85'], [0.44, '#315f78'], [1, '#1b3656']]);
    game.draw.circle(W * 0.77, H * 0.28, 72, '#f3d8a5', 0.82);
    for (var i = 0; i < 12; i++) {
      var x = (i * 151 + game.time.elapsed * 19) % W;
      var y = H * 0.41 + i * 78;
      game.draw.line(x, y, x + 42 + i * 8, y, 'rgba(180,221,215,0.26)', 4);
    }
    var dockY = H * 0.9;
    game.draw.rect(0, dockY, W, H - dockY, '#5c4953');
    for (var j = 0; j < 4; j++) game.draw.line(0, dockY + j * 53, W, dockY + j * 53, '#9a7167', 6);
  }

  function drawReel(angle) {
    var settle = winds >= TARGET && settleT > 0;
    var ring = settle ? '#db8d8c' : cooldown > 0 ? '#66849a' : '#eace90';
    game.draw.circle(CX, ROD_Y, 87, ring);
    game.draw.circle(CX, ROD_Y, 70, '#2f4158');
    game.draw.circle(CX, ROD_Y, 54, '#9bb7b5');
    for (var tick = 0; tick < 12; tick++) {
      var a = tick * Math.PI / 6;
      var remaining = settle ? settleT / SETTLE_WAIT : Math.max(0, cooldown / COOLDOWN);
      if (tick / 12 < remaining) {
        game.draw.circle(CX + Math.cos(a) * 104, ROD_Y + Math.sin(a) * 104, 7, ring);
      }
    }
    if (settle) {
      game.draw.line(CX - 15, ROD_Y - 151, CX - 15, ROD_Y - 120, '#f3c3a5', 10);
      game.draw.line(CX + 15, ROD_Y - 151, CX + 15, ROD_Y - 120, '#f3c3a5', 10);
    }
    game.draw.line(CX, ROD_Y, CX + Math.cos(angle) * 60, ROD_Y + Math.sin(angle) * 60, C.reelDark, 10);
    game.draw.circle(CX + Math.cos(angle) * 60, ROD_Y + Math.sin(angle) * 60, 12, C.ink);
  }

  function drawFish(depthPct) {
    var y = H * 0.86 - depthPct * H * 0.28;
    var scale = 9 + depthPct * 4;
    game.draw.circle(CX, y + 20, 40 + depthPct * 30, '#00000030');
    game.draw.sprite(FISH_SPRITE, FISH_PAL, CX, y, scale, { anchor: 'center' });
    game.draw.line(CX, ROD_Y + 60, CX, y - 10, C.ink, 3);
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    woundPastTarget = false;
    winds = 0; reelAngle = 0; fishY = 0; cooldown = 0; settleT = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0;
  }

  function resolve(overshoot) {
    finished = true;
    if (overshoot) {
      woundPastTarget = true;
      ok = false; hitStop = 0.35; shake = 0.3;
      game.feedback.bad(CX, ROD_Y, { text: 'MISS' });
      game.audio.play('se_failure', 0.4);
    } else {
      ok = true; hitStop = 0.25;
      game.feedback.good(CX, H * 0.44, { text: 'CLEAR', color: C.good });
      game.fx.burst(CX, H * 0.44, { color: C.gold, count: 22, speed: 400 });
      game.audio.play('se_success', 0.5);
    }
    finish();
  }

  // 規定回数ちょうどで「これ以上巻かない」ことも判定に含む: count_exact の核
  function crank() {
    if (finished || done || ready > 0) return;
    if (winds >= TARGET) { resolve(true); return; }
    if (cooldown > 0) {
      // 早すぎる連打はすべって数えない(連打封じ)
      game.feedback.bad(CX, ROD_Y, { text: 'MISS', shake: 3 });
      return;
    }
    winds++;
    reelAngle += Math.PI / 3;
    cooldown = COOLDOWN;
    game.audio.tone(340 + winds * 60, 0.14, { wave: 'triangle', slide: 115, volume: 0.20 });
    game.feedback.good(CX, ROD_Y, { color: C.gold, count: 6 });
    if (winds === Math.ceil(TARGET / 2)) {
      game.fx.popup('あと半分!', CX, ROD_Y - 160, { color: C.gold, size: 34 });
      game.audio.play('se_milestone', 0.3);
    }
    if (winds === TARGET) settleT = SETTLE_WAIT;
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) crank();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  var demo = { t: 0, gx: CX, gy: ROD_Y + 73, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cycle = demo.t % 4.0;
    var after = Math.max(0, cycle - 0.30);
    winds = Math.min(TARGET, Math.floor(after / 0.29));
    reelAngle = winds * Math.PI / 3;
    demo.press = winds > 0 && after < (TARGET + 1) * 0.29 && after % 0.29 < 0.11;
    cooldown = winds > 0 && winds < TARGET ? (1 - after % 0.29 / 0.29) * COOLDOWN : 0;
    settleT = winds === TARGET ? Math.max(0, 1.3 - (after - TARGET * 0.29)) : 0;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (winds === undefined) initGame();
      bg();
      stepDemo(dt);
      drawFish(winds / TARGET);
      drawReel(reelAngle);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      txt(winds + ' / ' + TARGET, CX, H * 0.21, 38, C.white);
      txt('TAP TO START', W / 2, H * 0.93, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawFish(ok ? 1 : Math.min(1, winds / TARGET));
      drawReel(reelAngle);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(winds + ' / ' + TARGET, W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt(woundPastTarget ? '巻きすぎ!' : 'あと' + (TARGET - winds) + '回!', W / 2, H * 0.17, 24, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 24, C.white);
      return;
    }

    if (!done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(winds, { winds: winds, target: TARGET });
        else game.end.failure({ winds: winds, target: TARGET });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (cooldown > 0) {
        cooldown -= dt;
        if (cooldown <= 0 && winds < TARGET) game.audio.tone(715, 0.07, { wave: 'sine', volume: 0.18 });
      }
      if (settleT > 0) {
        settleT -= dt;
        if (settleT <= 0 && winds >= TARGET) resolve(false);
      }
    }
    if (shake > 0) shake -= dt;

    bg();
    drawFish(Math.min(1, winds / TARGET));
    drawReel(reelAngle);
    txt(winds + ' / ' + TARGET, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * Math.min(1, winds / TARGET), 16, settleT > 0 ? C.bad : C.gold);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.36, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['D4', 0.35], ['F4', 0.35], ['A4', 0.35], ['D5', 0.7]], { tempo: 116, wave: 'triangle', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
