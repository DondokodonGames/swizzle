// K-DS-0037-clapper-song-beat.js
// クラッパーソング — 流れる曲のリズムに合わせて拍子木を打ち鳴らす
// 操作: 画面上部から降りてくる拍のマーカーが打点ラインに重なった瞬間にタップする
// 終わり: 8拍の最後までにミスが2回以下なら成功。3回外せば失敗
// @mechanic: rhythm
// @theme: stagehand_clapper_cue
// 世界観: 舞台袖の進行係が、曲の拍に合わせて拍子木を打って場面転換の合図を出す
// 残るもの: 正誤(CLEAR/GAME OVER) + PERFECT数と外した回数
// スタイル: STAGE PRINT
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // STAGE PRINT: 幕の赤、木の琥珀色、打点の金色
  var C = {
    bg: '#eae4d8', ink: '#1a1610', line: '#1a1610', accent: '#c0392b',
    good: '#1a1610', bad: '#c0392b', gold: '#c0392b', white: '#eae4d8', paper: '#f4efe4',
  };

  var GAME_TITLE = 'CLAPPER SONG';
  var TOTAL_BEATS = 8;
  var MAX_MISS = 3;
  var CX = W * 0.5;
  var HIT_Y = H * 0.62;
  var TRAVEL = 0.9; // seconds a marker takes to fall from spawn to hit line
  var GAP = 0.72;   // seconds between beats

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var beatsDone, misses, perfects, done, endWait, finished;
  var ready;
  var markers, spawnT, clapT;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PERFECT_WINDOW = 0.105;
  var HIT_WINDOW = 0.18;
  var BRASS = '#f6cf83';

  function stageBg() {
    game.draw.gradient(0, H, [[0, '#211920'], [0.68, '#4c282b'], [1, '#161319']]);
    for (var side of [-1, 1]) {
      for (var fold = 0; fold < 6; fold++) {
        var x = CX + side * (355 + fold * 40);
        game.draw.line(x, 0, x + side * 78, H * 0.71, fold % 2 ? '#351b27' : '#713640', 30);
      }
      for (var rail = 0; rail < 5; rail++) {
        game.draw.line(0, H * (0.77 + rail * 0.048), W, H * (0.77 + rail * 0.048), '#6e4833', 3);
      }
    }
    game.draw.rect(CX - 92, H * 0.18, 184, HIT_Y - H * 0.18 + 68, '#1c151c');
    for (var y = H * 0.18; y < HIT_Y - 80; y += 48) {
      game.draw.line(CX - 92, y, CX - 78, y, '#9c654b', 3);
      game.draw.line(CX + 78, y, CX + 92, y, '#9c654b', 3);
    }
    var windowHeight = HIT_Y - markerY(TRAVEL - PERFECT_WINDOW);
    game.draw.rect(CX - 92, HIT_Y - windowHeight, 184, windowHeight * 2, '#744637');
    game.draw.line(CX - 117, HIT_Y, CX + 117, HIT_Y, BRASS, 7);
    txt('打点', CX + 182, HIT_Y + 8, 35, BRASS);
    txt('目印が線に重なったらタップ', CX, H * 0.887, 36, C.paper);
  }

  var SONG = ['D4', 'A4', 'F4', 'A4'];

  function newMarkers() {
    var arr = [];
    for (var i = 0; i < TOTAL_BEATS; i++) arr.push({ t: i * GAP, done: false });
    return arr;
  }

  function initGame() {
    beatsDone = 0; misses = 0; perfects = 0; done = false; endWait = 0; finished = false;
    ready = 0.8;
    markers = newMarkers(); spawnT = 0; clapT = 0;
  }

  function markerY(t) {
    var p = t / TRAVEL;
    return HIT_Y - (1 - p) * (HIT_Y - H * 0.18);
  }

  function resolveTap() {
    if (ready > 0 || done || finished || clapT > 0) return;
    // find nearest unresolved marker near hit line
    var best = null, bestDist = 1e9;
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      if (m.done) continue;
      var d = Math.abs(spawnT - m.t - TRAVEL);
      if (d < bestDist) { bestDist = d; best = m; }
    }
    clapT = 0.15;
    if (best && bestDist <= HIT_WINDOW) {
      best.done = true;
      var perfect = bestDist <= PERFECT_WINDOW;
      if (perfect) perfects++;
      beatsDone++;
      game.feedback.good(CX, HIT_Y, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? BRASS : C.paper });
      game.fx.burst(CX, HIT_Y, { color: C.accent, count: 10, speed: 260 });
      game.audio.tone(perfect ? 720 : 510, 0.055, { wave: 'triangle', volume: 0.22, slide: -260 });
    } else {
      misses++;
      game.feedback.bad(CX, HIT_Y, { text: 'MISS' });
      game.audio.play('se_bad', 0.35);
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

  function drawMarkers() {
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      if (m.done) continue;
      var dt2 = spawnT - m.t;
      if (dt2 < -0.2 || dt2 > TRAVEL + HIT_WINDOW) continue;
      var y = markerY(dt2);
      var near = Math.abs(dt2 - TRAVEL) <= PERFECT_WINDOW;
      game.draw.circle(CX, y, near ? 38 : 30, near ? BRASS : '#b7634d', 1);
      game.draw.circle(CX, y, 15, near ? '#fff0c8' : '#ebad86', 1);
    }
  }

  function drawClapper(open) {
    var y = H * 0.76;
    if (!open) {
      game.draw.circle(CX, y, 72, '#f6cf8344');
      game.draw.line(CX - 28, y - 84, CX - 70, y - 116, BRASS, 6);
      game.draw.line(CX + 28, y - 84, CX + 70, y - 116, BRASS, 6);
    }
    for (var side of [-1, 1]) {
      var x = CX + side * (open ? 160 : 116);
      var tip = CX + side * (open ? 43 : 6);
      game.draw.line(x, y + 34, tip, y - 34, '#27151b', 72);
      game.draw.line(x, y + 34, tip, y - 34, '#b46a43', 58);
      game.draw.line(x, y + 19, tip, y - 47, '#e2a16a', 7);
      game.draw.circle(x, y + 34, 12, BRASS);
    }
  }

  var demo = { t: 0, gx: CX, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.2;
    if (cyc < dt || demo.t <= dt) { markers = newMarkers(); beatsDone = 0; clapT = 0; }
    spawnT = cyc;
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      if (m.done) continue;
      var d = spawnT - m.t;
      var y = markerY(d);
      if (!m.done && d >= 0 && Math.abs(y - HIT_Y) < 20) {
        m.done = true; demo.press = true; clapT = 0.15;
        game.feedback.good(CX, HIT_Y, { text: 'PERFECT', color: C.gold });
        game.audio.play('se_good', 0.2);
      }
    }
    if (clapT > 0) clapT -= dt; else demo.press = false;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (markers === undefined) initGame();
      stageBg();
      stepDemo(dt);
      drawMarkers();
      drawClapper(clapT <= 0);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 20 });
      txt(GAME_TITLE, W / 2, H * 0.08, 46, C.paper);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.accent);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.accent);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.paper);
      }
      return;
    }

    if (state === S.RESULT) {
      stageBg();
      drawClapper(true);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.paper : BRASS);
      txt('PERFECT ' + perfects + ' / MISS ' + misses, W / 2, H * 0.13, 28, C.accent);
      if (!ok) txt('あと' + (TOTAL_BEATS - beatsDone) + '拍!', W / 2, H * 0.18, 24, C.paper);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.paper);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(perfects, { perfects: perfects, misses: misses, beats: beatsDone });
        else game.end.failure({ perfects: perfects, misses: misses, beats: beatsDone });
      }
    } else if (ready > 0) {
      ready -= dt;
    } else if (!finished) {
      var previousT = spawnT;
      spawnT += dt;
      // auto-miss markers that fell past the line unclapped
      for (var i = 0; i < markers.length; i++) {
        var m = markers[i];
        var beat = m.t + TRAVEL;
        if (previousT < beat && spawnT >= beat) {
          game.audio.tone(SONG[i % SONG.length], GAP * 0.55, { wave: 'triangle', volume: 0.1 });
        }
        if (m.done) continue;
        var d = spawnT - m.t;
        if (d > TRAVEL + HIT_WINDOW) {
          m.done = true; misses++;
          game.feedback.bad(CX, HIT_Y, { text: 'MISS' });
          game.audio.play('se_bad', 0.3);
          if (misses >= MAX_MISS) { ok = false; finished = true; finish(); break; }
        }
      }
      if (!done && spawnT > (TOTAL_BEATS - 1) * GAP + TRAVEL + HIT_WINDOW) {
        ok = true; finished = true; finish();
      }
    }
    if (clapT > 0) clapT -= dt;

    stageBg();
    if (!finished) drawMarkers();
    drawClapper(clapT <= 0);

    txt(beatsDone + ' / ' + TOTAL_BEATS, W / 2, H * 0.06, 32, C.paper);
    game.draw.rect(60, 150, W - 120, 16, '#00000022');
    for (var k = 0; k < MAX_MISS; k++) {
      game.draw.circle(W - 90 - k * 44, 158, 12, k < misses ? C.bad : '#00000030');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.86, 58, C.accent);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
