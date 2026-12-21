// I-GBA-0020-chameleon-tongue-reach.js
// カメレオンタングリーチ — 枝の上から蛍めがけ、押し続けて舌をまっすぐ伸ばす
// 操作: 画面を長押しして舌を伸ばし続け、蛍に届く手前で離して届かせる
// 終わり: 蛍に舌が届けば成功。離すのが早すぎて届かない/伸ばしすぎて枝が折れれば失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: chameleon_firefly_branch
// 世界観: 夜の枝先にとまったカメレオンが、舌を伸ばし続けて遠くの蛍を捕まえようとする一瞬の狩り
// 残るもの: 正誤(CLEAR/GAME OVER) + 伸ばした距離%
// スタイル: TOON SHADE
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: 太い黒縁+ベタ塗り2〜3段階の陰影、彩度高め
  var C = {
    bg: '#2a5d3a', bg2: '#1a3f26', branch: '#5a3a1e', branchDark: '#3a2410',
    tongue: '#ff5a7a', tongueDark: '#c22a4a', firefly: '#eaff5a', fireflyGlow: '#8a9a2a',
    good: '#5aff8a', bad: '#ff4a4a', gold: '#ffe14d', white: '#ffffff', ink: '#0a1408',
  };

  var GAME_TITLE = 'TONGUE REACH';
  var MX = W * 0.28, MY = H * 0.42;
  var SNAP_RANGE = 40;
  var BREAK_LEN = 560;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var holding, len, fireflyX, fireflyY, dist01, done, endWait, finished;
  var ready, hitStop, chargeId, reason;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var CHAM = [
    '........ccgg....','......ccggggg...','....ccgggggegg..','...cggggggggeg..',
    '..cgggggggggggg.','.cggwggggggwwwg.','cggwwggggggg....','cggggwg..ggg....',
    '.cgcc....gggg...','..cc....gg..g...','.......gg...gg..'
  ];
  var PAL = { c: '#365d55', g: '#86ae75', w: '#b9cf8a', e: '#2d3040' };

  function bg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, '#18283e'], [0.6, '#325a5e'], [1, '#172f40']]);
    game.draw.circle(W * 0.72, H * 0.25, 102, '#b3c7ac', 0.55);
    for (var tree = 0; tree < 7; tree++) {
      var x = 23 + tree * 172;
      game.draw.line(x, H * 0.85, x - 74, H * 0.20, '#253b49', 46);
      game.draw.line(x - 26, H * 0.43, x + 117, H * 0.28, '#253b49', 22);
      for (var leaf = 0; leaf < 4; leaf++) {
        var lx = x - 78 + leaf * 65, ly = H * 0.31 + Math.sin(tree * 3 + leaf) * 72;
        game.draw.circle(lx + Math.sin(t + leaf) * 5, ly, 34 + leaf * 6, '#2d5152');
      }
    }
    var end = reason === '枝が折れた' ? MX - 44 : MX + 147;
    game.draw.line(-30, MY + 193, end, MY + 105, '#453748', 57);
    game.draw.line(-30, MY + 182, end, MY + 93, '#99816b', 13);
    game.draw.line(51, MY + 176, 119, MY + 227, '#59474b', 24);
    if (reason === '枝が折れた') game.draw.line(end + 12, MY + 134, MX + 141, MY + 215, '#786050', 40);
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    holding = false; len = 0; dist01 = 0; done = false; endWait = 0; finished = false;
    fireflyX = W * 0.78; fireflyY = MY - 20;
    ready = 0.8; hitStop = 0; chargeId = null; ok = false; reason = '';
  }

  function targetDist() { return fireflyX - MX; }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || finished || done || holding) return;
    chargeId = id;
    holding = true;
    game.audio.play('se_tap', 0.15);
  });
  game.onRelease(function(x, y, id) {
    if (!holding || id !== chargeId || state !== S.PLAYING) return;
    chargeId = null;
    holding = false;
    resolve();
  });

  function resolve() {
    if (finished || done) return;
    var td = targetDist();
    dist01 = Math.max(0, Math.min(1, len / td));
    var diff = Math.abs(len - td);
    if (diff < SNAP_RANGE) {
      ok = true; hitStop = 0.12;
      game.feedback.good(fireflyX, fireflyY, { text: 'CATCH', color: C.good });
      game.fx.burst(fireflyX, fireflyY, { color: C.gold, count: 18, speed: 340 });
      game.audio.play('se_good', 0.4);
    } else {
      ok = false; hitStop = 0.3;
      game.feedback.bad(MX + len, MY, { text: 'MISS' });
      reason = '蛍に届かなかった';
      game.audio.play('se_bad', 0.4);
    }
    finished = true;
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
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawScene(l, holdingNow) {
    game.draw.sprite(CHAM, PAL, MX - 106, MY - 5, 22, { anchor: 'center' });
    var target = targetDist();
    var within = Math.abs(l - target) < SNAP_RANGE;
    if (!done) {
      game.draw.line(fireflyX - SNAP_RANGE, fireflyY + 84, fireflyX + SNAP_RANGE, fireflyY + 84, '#a8c993', 8);
      game.draw.line(fireflyX - SNAP_RANGE, fireflyY + 69, fireflyX - SNAP_RANGE, fireflyY + 92, '#a8c993', 5);
      game.draw.line(Math.min(MX + l, MX + BREAK_LEN), fireflyY + 66, Math.min(MX + l, MX + BREAK_LEN), fireflyY + 96, C.gold, 7);
    }
    if (l > 0) {
      game.draw.line(MX, fireflyY, MX + l, fireflyY, '#99455f', 20);
      game.draw.line(MX, fireflyY - 3, MX + l, fireflyY - 3, '#ec9a9b', 8);
      game.draw.circle(MX + l, fireflyY, 15, '#edaa9c');
    }
    if (!done || !ok) {
      var wing = 14 + Math.abs(Math.sin(game.time.elapsed * 32)) * 13;
      game.draw.circle(fireflyX, fireflyY, 43, '#e4e7a0', 0.24);
      game.draw.line(fireflyX - wing, fireflyY - 17, fireflyX, fireflyY, '#dce8cb', 7);
      game.draw.line(fireflyX + wing, fireflyY - 17, fireflyX, fireflyY, '#dce8cb', 7);
      game.draw.circle(fireflyX, fireflyY, 11, '#f7ea9d');
    }
    if (!done) {
      var hint = within ? 'いま離す' : holdingNow ? '蛍に近づける' : '長押しで舌を伸ばす';
      game.draw.rect(W * 0.13, H * 0.787, W * 0.74, 105, '#283b4c');
      txt(hint, W / 2, H * 0.814, 49, within ? '#d6efae' : C.white);
    }
  }

  var demo = { t: 0, gx: MX, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.6;
    if (cyc < dt || demo.t <= dt) { len = 0; fireflyX = W * 0.78; }
    var target = targetDist();
    if (cyc < 1.5) {
      len = Math.min(target, (cyc / 1.5) * target);
      demo.press = true; demo.gx = MX; demo.gy = H * 0.86;
    } else if (cyc < 1.65) {
      demo.press = false;
      if (!demo._done) {
        demo._done = true;
        game.feedback.good(fireflyX, fireflyY, { text: 'CATCH', color: C.good });
        game.audio.play('se_good', 0.25);
      }
    } else {
      demo._done = false;
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawScene(len, demo.press);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.white);
      txt('BEST ' + (game.best > 0 ? game.best + '%' : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene(Math.min(len, BREAK_LEN), false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(Math.round(dist01 * 100) + '%', W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt(reason, W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (!done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; reason = '時間切れ'; finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var pct = Math.round(dist01 * 100);
        if (ok) game.end.success(pct, { pct: pct }); else game.end.failure({ pct: pct });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (holding) {
        var inRange = Math.abs(len - targetDist()) < SNAP_RANGE;
        len += dt * 620;
        if (!inRange && Math.abs(len - targetDist()) < SNAP_RANGE) {
          game.audio.tone(880, 0.10, { wave: 'sine', volume: 0.12 });
        }
        if (len >= BREAK_LEN) {
          holding = false;
          ok = false; hitStop = 0.35;
          reason = '枝が折れた'; dist01 = 1;
          game.feedback.bad(MX, MY + 75, { text: reason });
          game.fx.burst(MX, MY + 110, { color: '#b28d74', count: 12, speed: 260 });
          game.audio.play('se_bad', 0.4);
          finished = true; finish();
        }
      }
    }

    bg();
    drawScene(Math.min(len, BREAK_LEN), holding);

    txt(Math.round(Math.min(1, len / targetDist()) * 100) + '%', W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.4);
    game.draw.rect(60, 150, (W - 120) * Math.min(1, len / targetDist()), 16, C.gold);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['G3', 0.4], ['B3', 0.4], ['D4', 0.4], ['G4', 0.8]], { tempo: 118, wave: 'triangle', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
