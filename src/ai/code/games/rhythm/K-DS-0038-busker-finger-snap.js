// K-DS-0038-busker-finger-snap.js
// バスカースナップ — 一定のビートに合わせて指を鳴らす動作を繰り返す
// 終わり: 規定回数(8回)開閉窓の中でタップし続ければ成功。3回窓を外せば失敗
// 操作: 光る輪が縮んで基準サイズに重なった瞬間にタップして指を鳴らす
// @mechanic: timing_window
// @theme: street_busker_finger_snap
// 世界観: 街角のジャズバスカーが、バンドの一定ビートを指を鳴らしてキープし続ける
// 残るもの: 正誤(CLEAR/GAME OVER) + キープできた拍数と外した回数
// スタイル: NEON STREET
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // NEON STREET: 窓明かりのある夜の街角と発光する拍の輪
  var C = {
    bg: '#0a0a0e', line: '#ff8a3d', line2: '#3dd6ff', ring: '#ffcf6a',
    good: '#3dd6ff', bad: '#ff3d5a', gold: '#ffcf6a', white: '#f0f0f5', ink: '#050506',
  };

  var GAME_TITLE = 'FINGER SNAP';
  var TOTAL = 8;
  var MAX_MISS = 3;
  var CX = W * 0.5, CY = H * 0.5;
  var BASE_R = 130;
  var PERIOD = 0.95;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var kept, misses, done, endWait, finished;
  var ready;
  var cycleT, resolvedThis, snapT;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PLAYER = [
    '....hhhhhhh....', '..hhhhhhhhhh...', '.hhhhhhhhhhhh..', '..ssssssss.....',
    '..ssississ.....', '...sssssss.....', '...ssssss......', '....ssss.......',
    '..jjwwwwjj.....', '.jjjjwwjjjj....', 'jjjjjwjjjjjj...', 'jjjjjjjjjjjj...',
    'jjj.jjjjj.jjj..', 'jjj.jjjjj..jj..', '...jjjjjjj.....', '...jjjjjjj.....'
  ];
  var PLAYER_COLORS = { h: '#544060', s: '#eeb08a', i: '#26192f', j: '#287080', w: '#e8d1ad' };
  var BASS = ['A2', 'C3', 'E3', 'G2'];
  var STRIKE_WIDTH = 34;
  var PERFECT_WIDTH = 14;
  var BEAT_CUE = PERIOD * (1 - PERFECT_WIDTH / 480);

  function streetBg() {
    game.draw.gradient(0, H, [[0, '#23192f'], [0.64, '#51394b'], [1, '#161621']]);
    for (var i = 0; i < 5; i++) {
      var x = i * 240 - 50;
      game.draw.rect(x, 250 + i % 3 * 105, 180, 870, i % 2 ? '#312843' : '#29233a');
      for (var floor = 0; floor < 4; floor++) {
        game.draw.rect(x + 30, 620 + floor * 122, 38, 64, '#79525b');
        game.draw.rect(x + 106, 620 + floor * 122, 38, 64, floor % 2 ? '#ac744f' : '#664c68');
      }
    }
    game.draw.rect(0, H * 0.64, W, H * 0.36, '#23202b');
    for (var row = 0; row < 7; row++) {
      game.draw.line(0, H * 0.66 + row * 88, W, H * 0.66 + row * 88, '#484054', 3);
    }
    game.draw.line(180, 485, 180, H * 0.78, '#b08177', 10);
    game.draw.circle(180, 485, 62, '#f4aa6255');
    game.draw.circle(180, 485, 20, '#ffe0a2');
    game.draw.sprite(PLAYER, PLAYER_COLORS, 265, H * 0.72, 29, { anchor: 'center' });
    game.draw.rect(690, H * 0.71, 170, 162, '#251b2d');
    game.draw.circle(775, H * 0.71 + 82, 57, '#443953');
    game.draw.circle(775, H * 0.71 + 82, 21, C.line2, snapT > 0 ? 0.95 : 0.35);
  }

  function outlineRing(radius, color, width) {
    for (var i = 0; i < 48; i++) {
      var a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
      game.draw.line(CX + Math.cos(a) * radius, CY + Math.sin(a) * radius,
        CX + Math.cos(b) * radius, CY + Math.sin(b) * radius, color, width);
    }
  }

  function drawBeat(active) {
    outlineRing(BASE_R, C.ring, 6);
    if (!active) return;
    var radius = ringR(cycleT);
    var onTime = radius - BASE_R < STRIKE_WIDTH && (state === S.ATTRACT || !resolvedThis);
    outlineRing(radius, onTime ? C.line2 : C.line, onTime ? 12 : 5);
    txt(onTime ? 'いま' : '♪', CX, CY + 18, 62, onTime ? C.line2 : C.gold);
    txt('輪が重なる拍でタップ', CX, H * 0.885, 43, C.white);
  }

  function ringR(t) {
    // ring shrinks from big to BASE_R across each period, snapping back after
    var p = (t % PERIOD) / PERIOD;
    return BASE_R + (1 - p) * 240;
  }

  function initGame() {
    kept = 0; misses = 0; done = false; endWait = 0; finished = false;
    ready = 0.8;
    cycleT = 0; resolvedThis = false; snapT = 0;
  }

  function resolveTap() {
    if (ready > 0 || done || finished || resolvedThis) return;
    var r = ringR(cycleT);
    var diff = Math.abs(r - BASE_R);
    snapT = 0.12;
    if (diff < STRIKE_WIDTH) {
      resolvedThis = true; kept++;
      game.feedback.good(CX, CY, { text: diff < PERFECT_WIDTH ? 'PERFECT' : 'GOOD', color: C.good });
      game.fx.burst(CX, CY, { color: C.line2, count: 10, speed: 240 });
      game.audio.tone(1850, 0.055, { wave: 'triangle', slide: -1050, volume: 0.19 });
      if (kept === Math.ceil(TOTAL / 2)) game.fx.popup('HALFWAY!', CX, H * 0.28, { color: C.gold, size: 38 });
      if (kept >= TOTAL) { ok = true; finished = true; finish(); }
    } else {
      misses++;
      game.feedback.bad(CX, CY, { text: 'MISS' });
      game.audio.play('se_bad', 0.3);
      resolvedThis = true;
      if (misses >= MAX_MISS) { ok = false; finished = true; finish(); }
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    resolveTap();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  var demo = { t: 0, gx: CX, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.6;
    if (cyc < dt || demo.t <= dt) { kept = 0; }
    cycleT = cyc;
    var r = ringR(cycleT);
    if (Math.abs(r - BASE_R) < 10 && snapT <= 0) {
      snapT = 0.12; demo.press = true;
      game.feedback.good(CX, CY, { text: 'PERFECT', color: C.good });
      game.audio.play('se_good', 0.2);
    }
    if (snapT > 0) { snapT -= dt; } else { demo.press = false; }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (cycleT === undefined) initGame();
      stepDemo(dt);
      streetBg();
      drawBeat(true);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 20 });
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
      streetBg();
      drawBeat(false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(kept + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - kept) + '拍!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(kept, { kept: kept, misses: misses, total: TOTAL });
        else game.end.failure({ kept: kept, misses: misses, total: TOTAL });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      var prevCyc = cycleT % PERIOD;
      if (prevCyc < BEAT_CUE && prevCyc + dt >= BEAT_CUE) {
        game.audio.tone(BASS[Math.floor(cycleT / PERIOD) % BASS.length], 0.36, { wave: 'triangle', volume: 0.21 });
      }
      cycleT += dt;
      var newCyc = cycleT % PERIOD;
      if (newCyc < prevCyc) {
        // period wrapped: if not resolved this cycle, count as miss
        if (!resolvedThis) {
          misses++;
          game.feedback.bad(CX, CY, { text: 'MISS' });
          game.audio.play('se_bad', 0.25);
          if (misses >= MAX_MISS) { ok = false; finished = true; finish(); }
        }
        resolvedThis = false;
      }
    }
    if (snapT > 0) snapT -= dt;

    streetBg();
    drawBeat(!finished);
    if (snapT > 0) {
      game.draw.line(430, H * 0.69, 500, H * 0.65, C.gold, 8);
      game.draw.line(440, H * 0.72, 520, H * 0.71, C.line2, 6);
    }

    txt(kept + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    for (var k = 0; k < MAX_MISS; k++) {
      game.draw.circle(W - 90 - k * 44, 158, 12, k < misses ? C.bad : '#ffffff30');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.86, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
