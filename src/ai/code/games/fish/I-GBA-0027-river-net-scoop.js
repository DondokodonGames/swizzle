// I-GBA-0027-river-net-scoop.js
// リバーネットスクープ — 指に付いてくる手網で、流れてくる魚を器からこぼさずすくい取る
// 操作: 指を動かすと手網が付いてくる。流れてくる魚の下に網を差し入れてすくう
// 終わり: 規定数(7匹)すくえれば成功。魚を3匹取りこぼせば失敗
// @mechanic: drag_follow
// @theme: river_net_fisherman
// 世界観: 浅瀬に立つ川漁師が、指に付いてくる手網を流れに差し入れ、次々流れてくる魚を一匹もこぼさずすくい続ける
// 残るもの: 正誤(CLEAR/GAME OVER) + すくえた匹数
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: 淡いパステルブルー・グリーン、丸みのあるUI
  var C = {
    bg: '#bfe8e0', bg2: '#9fd4c8', river: '#7fcbe0', riverDark: '#5aa8c2',
    net: '#e8c88a', netDark: '#b89a5a', fish: '#ff9a7a', fishDark: '#e0684a',
    good: '#4fcf7a', bad: '#ff5a5a', gold: '#ffcf4d', white: '#ffffff', ink: '#0e2a24',
  };

  var GAME_TITLE = 'NET SCOOP';
  var GOAL = 7, MISS_LIMIT = 3, NET_RADIUS = 46;
  var RIVER_Y0 = H * 0.18, RIVER_Y1 = H * 0.62;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var netX, netY, finger, fishes, caught, missed, spawnT, done, endWait, finished;
  var ready, hitStop, shake, milestoneShown;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var FISHER = [
    '....yyyyyyy....', '..yyyyyyyyyyy..', '....sssss......', '....sksks......',
    '.....sss.......', '...gggggss.....', '..sgggggg......', '...gggggg......',
    '....bbb.bbb....', '...bbb..bbb....'
  ];
  var fisherPalette = { y: '#dfbb70', s: '#f6cc9e', k: '#364053', g: '#618782', b: '#49606c' };
  var FISH = [
    '....kkkkk.....', '..kkhhhhhkk..k', '.khhkhhhhhhkkh',
    'khhhhhhhhhkhkk', '.khhhddddkk..k', '...kkkkkk.....'
  ];
  var fishPalette = { k: '#794c59', h: '#edaa7c', d: '#cc7e77' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#c4dedb'], [0.18, '#9bbfa8'], [0.65, '#81a999'], [1, '#526f77']]);
    game.draw.gradient(RIVER_Y0, RIVER_Y1, [[0, '#4996a9'], [0.41, '#387e95'], [1, '#305e79']]);
    for (var i = 0; i < 13; i++) {
      var x = i * W / 12;
      var y = RIVER_Y1 + Math.sin(i * 1.7) * 22;
      game.draw.circle(x, y + 35, 52 + i % 3 * 7, '#667e79');
      game.draw.line(x - 26, y + 12, x + 22, y - 3, '#9fb5a1', 8);
      var waveX = (i * 148 + game.time.elapsed * 40) % W;
      var waveY = RIVER_Y0 + 64 + i * 56;
      game.draw.line(waveX, waveY, waveX + 45 + i * 4, waveY, 'rgba(192,239,224,0.28)', 4);
    }
  }

  function newFish() {
    var dir = Math.random() < 0.5 ? -1 : 1;
    return {
      x: dir > 0 ? -60 : W + 60, y: game.random(RIVER_Y0 + 60, RIVER_Y1 - 60),
      vx: dir * game.random(240, 340), resolved: false,
    };
  }

  function initGame() {
    netX = W * 0.5; netY = RIVER_Y0 + 100; finger = null; fishes = []; caught = 0; missed = 0; spawnT = 0.5;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; milestoneShown = false;
  }

  game.onMove(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || finished || id !== finger) return;
    netX = x; netY = Math.max(RIVER_Y0 + 30, Math.min(RIVER_Y1 - 30, y));
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || finished || finger !== null) return;
    finger = id;
    netX = x; netY = Math.max(RIVER_Y0 + 30, Math.min(RIVER_Y1 - 30, y));
    game.audio.tone(270, 0.10, { wave: 'sine', slide: 145, volume: 0.17 });
  });
  game.onRelease(function(x, y, id) { if (id === finger) finger = null; });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawFishes() {
    for (var i = 0; i < fishes.length; i++) {
      var f = fishes[i];
      game.draw.sprite(FISH, fishPalette, f.x, f.y, 8, { anchor: 'center', flipX: f.vx > 0 });
    }
  }

  function drawNet(x, y) {
    game.draw.line(x + 31, y + 30, x + 102, y + 106, '#50475d', 17);
    game.draw.circle(x, y, NET_RADIUS, '#f1d6a0');
    game.draw.circle(x, y, NET_RADIUS - 8, '#487789');
    for (var row = -2; row <= 2; row++) {
      var span = 32 - Math.abs(row) * 5;
      game.draw.line(x - span, y + row * 12, x + span, y + row * 12, '#b6d6c5', 3);
    }
  }

  var demo = { t: 0, gx: W * 0.5, gy: RIVER_Y0 + 100, press: false };
  function stepDemo(dt) {
    var before = demo.t % 2.75;
    demo.t += dt;
    var cycle = demo.t % 2.75;
    var age = Math.min(1, cycle / 1.3);
    var y = RIVER_Y0 + 185;
    var targetX = W * 0.30 + age * W * 0.2;
    var approach = Math.max(0, Math.min(1, (cycle - 0.36) / 0.94));
    netX = W * 0.55 + (targetX - W * 0.55) * approach;
    netY = y + 135 * (1 - approach);
    fishes = cycle < 1.3 ? [{ x: targetX, y: y, vx: 240 }] : [];
    demo.gx = netX;
    demo.gy = netY + 30;
    demo.press = cycle >= 0.36 && cycle < 1.5;
    if (before < 1.3 && cycle >= 1.3) {
      game.fx.burst(netX, netY, { color: C.gold, count: 12, speed: 240 });
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawFishes();
      drawNet(netX, netY);
      game.draw.sprite(FISHER, fisherPalette, W * 0.5, RIVER_Y1 + 150, 17, { anchor: 'center' });
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.riverDark);
      txt('TAP TO START', W / 2, H * 0.93, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      bg();
      game.draw.sprite(FISHER, fisherPalette, W * 0.5, RIVER_Y1 + 150, 17, { anchor: 'center' });
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(caught + ' / ' + GOAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + Math.max(1, GOAL - caught) + '匹!', W / 2, H * 0.18, 26, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(caught, { caught: caught, missed: missed });
        else game.end.failure({ caught: caught, missed: missed });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      spawnT -= dt;
      if (spawnT <= 0) { fishes.push(newFish()); spawnT = Math.max(0.45, 0.95 - caught * 0.03); }
      for (var i = fishes.length - 1; i >= 0; i--) {
        var f = fishes[i];
        f.x += f.vx * dt;
        if (!f.resolved && Math.hypot(f.x - netX, f.y - netY) < NET_RADIUS) {
          f.resolved = true;
          caught++;
          hitStop = 0.06;
          game.feedback.good(netX, netY, { text: 'NICE', color: C.good, size: 26 });
          game.audio.tone(415 + caught * 49, 0.12, { wave: 'triangle', slide: 170, volume: 0.23 });
          fishes.splice(i, 1);
          if (!milestoneShown && caught === Math.ceil(GOAL / 2)) {
            milestoneShown = true;
            game.fx.popup('HALFWAY!', W / 2, H * 0.25, { color: C.gold, size: 38 });
            game.audio.play('se_milestone', 0.4);
          }
          if (caught >= GOAL) { ok = true; finished = true; finish(); break; }
          continue;
        }
        if (!f.resolved && (f.x < -100 || f.x > W + 100)) {
          f.resolved = true;
          missed++;
          game.feedback.bad(f.x < 0 ? 40 : W - 40, f.y, {});
          game.audio.play('se_bad', 0.3);
          fishes.splice(i, 1);
          if (missed >= MISS_LIMIT) {
            ok = false; finished = true;
            hitStop = 0.3; shake = 0.25;
            game.feedback.bad(W / 2, H * 0.4, { text: 'MISS' });
            game.audio.play('se_bad', 0.4);
            finish();
            break;
          }
        }
      }
    }
    if (shake > 0) shake -= dt;

    bg();
    drawFishes();
    drawNet(netX, netY);
    game.draw.sprite(FISHER, fisherPalette, W * 0.5, RIVER_Y1 + 150, 17, { anchor: 'center' });

    txt(caught + ' / ' + GOAL, W / 2, H * 0.06, 30, C.ink);
    txt('MISS ' + missed + '/' + MISS_LIMIT, W / 2, H * 0.10, 22, C.bad);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['F4', 0.3], ['A4', 0.3], ['C5', 0.3], ['F5', 0.6]], { tempo: 126, wave: 'triangle', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
