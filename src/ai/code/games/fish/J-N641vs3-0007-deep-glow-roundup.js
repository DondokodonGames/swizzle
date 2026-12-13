// J-N641vs3-0007-deep-glow-roundup.js
// 深海発光生物ラウンドアップ — 逃げ惑う発光生物の群れを連続タップで追い詰めて全て捕獲する
// 操作: 画面内で泳ぎ回る発光生物を指で連続タップして追い詰める。3回当てれば1匹捕獲できる
// 終わり: 制限時間内に全ての発光生物を捕獲できれば成功。1匹でも残れば失敗
// @mechanic: chase
// @theme: deep_sea_glow_roundup
// 世界観: 深海探査員が、暗い海溝で散らばり逃げる発光生物の群れを制限時間内に連続タップで追い詰め、全て採集ネットに収める
// 残るもの: 正誤(CLEAR/GAME OVER) + 捕獲した発光生物の数
// スタイル: PIXEL HD
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // PIXEL HD: 多色+光、パララックス、細かい光の粒
  var C = {
    bg: '#020b1a', bg2: '#041c33', diver: '#dfe8ff', diverDark: '#8aa0d8',
    glow: '#5ff2ff', glowDark: '#1899b0', hit: '#ffe36a', good: '#39e07a',
    badc: '#ff4d5e', gold: '#ffd400', ink: '#eaf6ff',
  };

  var GAME_TITLE = 'GLOW ROUNDUP';
  var TIME_LIMIT = 20;
  var GOAL = 4;
  var HP_PER = 3;
  var CATCH_R = 100;
  var FLEE_SPEED = 260;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 1, y + 2, { size: sz, color: '#000814', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var DIVER = [
    '....hhhhhh....', '..hhgggghhhh..', '..hggwwwghhh..', '..hgggggghhh..',
    '...hhhhhhhh...', '..dddssdddd...', '.ddddssdddds..', '..dddddddd....',
    '...dd..dd.....', '..hhh..hhh....'
  ];
  var DIVER_PAL = { h: '#557c9b', g: '#365c79', w: '#a0c7be', d: '#596080', s: '#9c81a4' };
  var GLOW = [
    '....ssssss....', '..sshhhhhsss..', '.shhhwwhhhcs..', 'shwhehheshhccs',
    'shhhhhhhhhcccs', '.sscccccccsss.', '..scc.c.ccs...', '...sc.c.cs....',
    '....s...s.....'
  ];

  function bg(t) {
    game.draw.gradient(0, H, [[0, '#203d58'], [0.44, '#253b63'], [1, '#191d40']]);
    for (var i = 0; i < 20; i++) {
      var px = (i * 137) % W, py = (H + i * 91 - t * 30 % H) % H;
      game.draw.circle(px, py, 2 + i % 4, '#a0d4d3', 0.25 + 0.12 * Math.sin(t * 2 + i));
    }
    for (var k = 0; k < 9; k++) {
      var x = k * 140 - 15, y = H * 0.88 + Math.cos(k * 1.8) * 55;
      game.draw.circle(x, y + 147, 119, '#293558');
      game.draw.line(x - 39, y + 97, x + 27, y + 40, '#45557a', 13);
    }
    game.draw.sprite(DIVER, DIVER_PAL, W * 0.5, H * 0.87, 17, { anchor: 'center' });
  }

  function drawCreature(cr) {
    if (cr.caught) return;
    var bob = Math.sin(game.time.elapsed * 6 + cr.seed) * 5;
    var lit = cr.flash > 0 ? '#f8dba3' : '#7ee0c4';
    var pal = { s: '#356c87', h: lit, w: '#edfbdb', e: '#2d4168', c: '#56a4b1' };
    game.draw.circle(cr.x, cr.y, CATCH_R, lit, cr.flash > 0 ? 0.26 : 0.12);
    game.draw.sprite(GLOW, pal, cr.x, cr.y + bob, 10, { anchor: 'center' });
    for (var i = 0; i < HP_PER; i++) {
      var px = cr.x + (i - (HP_PER - 1) / 2) * 23;
      game.draw.circle(px, cr.y - 64, 8, '#1f3e61');
      if (i < cr.hp) game.draw.circle(px, cr.y - 64, 5, '#d3f0c0');
    }
  }

  var creatures, caughtCount, timeLeft, milestoneCalled;
  var done, endWait, finished, ready, hitStop, shake;

  function spawnCreatures() {
    creatures = [];
    for (var i = 0; i < GOAL; i++) {
      creatures.push({
        x: W * (0.2 + 0.6 * Math.random()), y: H * (0.3 + 0.35 * Math.random()),
        vx: (Math.random() < 0.5 ? 1 : -1) * (100 + Math.random() * 60),
        vy: (Math.random() < 0.5 ? 1 : -1) * (60 + Math.random() * 40),
        hp: HP_PER, flash: 0, caught: false, seed: Math.random() * 10,
      });
    }
  }

  function initGame() {
    spawnCreatures(); caughtCount = 0; timeLeft = TIME_LIMIT; milestoneCalled = false;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0;
  }

  function attemptTap(x, y) {
    var nearest = null, nd = 1e9;
    for (var i = 0; i < creatures.length; i++) {
      var cr = creatures[i];
      if (cr.caught) continue;
      var d = Math.hypot(cr.x - x, cr.y - y);
      if (d < CATCH_R && d < nd) { nd = d; nearest = cr; }
    }
    if (!nearest) {
      game.audio.play('se_tap', 0.15);
      game.fx.flash('#5ff2ff', 0.05);
      return;
    }
    nearest.hp--;
    nearest.flash = 0.15;
    var away = Math.hypot(nearest.x - x, nearest.y - y) || 1;
    nearest.vx = (nearest.x - x) / away * FLEE_SPEED * 1.4;
    nearest.vy = (nearest.y - y) / away * FLEE_SPEED * 1.4;
    if (nearest.hp <= 0) {
      nearest.caught = true; caughtCount++;
      game.feedback.good(nearest.x, nearest.y, { text: caughtCount >= GOAL ? 'CLEAR' : 'GOOD', color: C.good });
      if (state === S.PLAYING) game.audio.tone(540 + caughtCount * 75, 0.18, { wave: 'sine', slide: 200, volume: 0.22 });
      game.fx.burst(nearest.x, nearest.y, { color: C.gold, count: 16, speed: 340 });
      if (!milestoneCalled && caughtCount >= Math.ceil(GOAL / 2)) {
        milestoneCalled = true;
        game.fx.popup('NICE', W * 0.5, H * 0.3, { color: C.gold, size: 34 });
        game.audio.play('se_milestone', 0.3);
      }
      if (caughtCount >= GOAL) winRun();
    } else {
      game.feedback.good(nearest.x, nearest.y, { text: '', color: C.hit, count: 4 });
      if (state === S.PLAYING) game.audio.tone(360 + (HP_PER - nearest.hp) * 105, 0.09, { wave: 'triangle', slide: 98, volume: 0.20 });
    }
  }

  function winRun() {
    if (finished) return;
    finished = true; ok = true; hitStop = 0.2;
    game.audio.play('se_success', 0.5);
    finish();
  }
  function loseRun() {
    if (finished) return;
    finished = true; ok = false; shake = 0.25; hitStop = 0.3;
    game.feedback.bad(W * 0.5, H * 0.5, { text: 'MISS' });
    game.audio.play('se_failure', 0.5);
    finish();
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  game.onPress(function(x, y) {
    if (state === S.PLAYING && ready <= 0 && !finished) attemptTap(x, y);
  });

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.5, press: false, idx: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.8;
    if (cyc < dt || demo.t <= dt) { spawnCreatures(); caughtCount = 0; demo.idx = 0; }
    for (var i = 0; i < creatures.length; i++) {
      var cr = creatures[i];
      if (cr.caught) continue;
      cr.x += cr.vx * dt; cr.y += cr.vy * dt;
      if (cr.x < 100 || cr.x > W - 100) cr.vx *= -1;
      if (cr.y < H * 0.22 || cr.y > H * 0.66) cr.vy *= -1;
      if (cr.flash > 0) cr.flash -= dt;
    }
    var target = null;
    for (var k = 0; k < creatures.length; k++) { if (!creatures[k].caught) { target = creatures[k]; break; } }
    if (target) {
      demo.gx += (target.x - demo.gx) * Math.min(1, dt * 3);
      demo.gy += (target.y - demo.gy) * Math.min(1, dt * 3);
      if (Math.hypot(target.x - demo.gx, target.y - demo.gy) < 30 && Math.floor(cyc * 4) !== Math.floor((cyc - dt) * 4)) {
        demo.press = true;
        attemptTap(demo.gx, demo.gy);
      } else demo.press = false;
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (creatures === undefined) initGame();
      stepDemo(dt);
      bg(game.time.elapsed);
      for (var i = 0; i < creatures.length; i++) drawCreature(creatures[i]);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.09, 46, '#dceee2');
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.13, 22, C.gold);
      txt('TAP TO START', W / 2, H * 0.94, 36, '#dceee2');
      return;
    }

    if (state === S.RESULT) {
      bg(game.time.elapsed);
      for (var j = 0; j < creatures.length; j++) drawCreature(creatures[j]);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 46, ok ? C.good : C.badc);
      txt(caughtCount + ' / ' + GOAL, W / 2, H * 0.14, 30, C.gold);
      if (!ok) txt('あと' + Math.max(0, GOAL - caughtCount) + '匹!', W / 2, H * 0.18, 24, '#dceee2');
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, '#dceee2');
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(caughtCount, { caught: caughtCount, goal: GOAL });
        else game.end.failure({ caught: caughtCount, goal: GOAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      timeLeft -= dt;
      for (var k = 0; k < creatures.length; k++) {
        var cr = creatures[k];
        if (cr.caught) continue;
        cr.x += cr.vx * dt; cr.y += cr.vy * dt;
        if (cr.x < 100 || cr.x > W - 100) cr.vx *= -1;
        if (cr.y < H * 0.22 || cr.y > H * 0.66) cr.vy *= -1;
        cr.vx *= Math.pow(0.5, dt);
        cr.vy *= Math.pow(0.5, dt);
        if (Math.hypot(cr.vx, cr.vy) < 60) { cr.vx += (Math.random() - 0.5) * 40; cr.vy += (Math.random() - 0.5) * 40; }
        if (cr.flash > 0) cr.flash -= dt;
      }
      if (timeLeft <= 0) { timeLeft = 0; loseRun(); }
    }
    if (shake > 0) shake -= dt;

    bg(game.time.elapsed);
    for (var m = 0; m < creatures.length; m++) drawCreature(creatures[m]);

    txt(caughtCount + ' / ' + GOAL, W / 2, H * 0.06, 34, '#dceee2');
    var tbW = W - 120;
    var lowTime = timeLeft < 4 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, 150, tbW, 16, '#0d3350', 1);
    game.draw.rect(60, 150, tbW * Math.max(0, timeLeft / TIME_LIMIT), 16, lowTime ? C.badc : C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['A3', 0.3], ['C4', 0.3], ['E4', 0.3], ['A4', 0.6]], { tempo: 120, wave: 'sine', volume: 0.05, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
