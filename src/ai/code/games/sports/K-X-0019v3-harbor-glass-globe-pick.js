// K-X-0019v3-harbor-glass-globe-pick.js
// 灯のほや選び — 回し台の上で裏拍ごとにふくらむ二つのガラス玉を見比べ、次の拍の頭で大きい方を押して切り取る
// 操作: 窯の前の回し台がゆっくり回り、向かい合った二本の吹き竿の先でガラス玉が裏拍(拍と拍のまん中・ふっと鳴る)ごとにそれぞれ違う量だけふくらむ。最後のふくらみの次の拍の頭(回し台のまわりの点線の輪が縮みきり、0.5秒前に職人のはさみがカチと開く)に、大きい方の玉を押す(画面のどこを押しても指に近い方の玉を選ぶ。押した瞬間で判定)。拍の頭からのずれでPERFECT/GOOD。小さい方を押す・拍外れ・押し忘れはMISS(大きかった方が白く光って正解を見せる)。ふくらみの途中の早押しは罰なし。前半は2回ふくらんで3拍目で選び、後半は3回ふくらんで4拍目で選ぶ(最後のひと吹きで大小が入れ替わる組あり)。回し台は後半ほど速く回り、逆回りもする
// 終わり: 前奏1小節+6小節(120BPM・14秒・6組)でMISSが3回未満ならCLEAR(判定点+連続+残りの火の粉)。MISS 3回でGAME OVER
// @mechanic: size_judge
// @theme: harbor_glass_globe_pick
// 世界観: 港の灯台に納めるランプのほやを吹く吹きガラス工房で、親方が窯の前の回し台で弟子たちが裏拍ごとにふくらませる二つの玉を見比べ、拍の頭で大きくふくらんだ方だけをはさみで切り取って冷まし窯へ送る
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・選べた玉の数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 80s ISO
// @art-direction: water
var STYLE = { bg: ['#1a1020', '#3a2030'], main: ['#ff9a3c', '#6a4a3a', '#9ab0c0'], accent: ['#ffe07a', '#ff4a3a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s ISO: 菱形グリッドの床、等角(奥ほど小さくしない)。高さは床に落ちる影との距離で示す。面は上・左・右の3明度
  var DARK = STYLE.bg[0], PLUM = STYLE.bg[1];
  var AMBER = STYLE.main[0], BRICK = STYLE.main[1], STEEL = STYLE.main[2];
  var GOLD = STYLE.accent[0], HOT = STYLE.accent[1];
  var TILE_A = '#4a3040', TILE_B = '#563848', WHITE = '#fff6e8', INK = '#0c0610';

  var GAME_TITLE = 'GLASS PICK';
  var BPM = 120;
  var SPB = 60 / BPM;          // 1拍 0.5秒
  var E8 = SPB / 2;            // 8分 0.25秒
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, OFF_W = 0.18;
  var READY_T = 0.8;
  var BARS = 7;
  var TIME_LIMIT = 14;         // 7小節 × 2秒 = 14秒。放置でも READY 0.8 + 14 + 余韻 2.2 ≒ 17秒で終わる
  var MISS_MAX = 3;
  var HUB_X = 540, HUB_Y = 1170, RX = 320, RY = 160, LIFT = 210;
  var BASE_R = 30;

  // 1組 = 1小節。ふくらみ(裏拍)ごとの半径。p = 選ぶ8分コマ(4=3拍目 / 6=4拍目)、w = 回し台の回る速さ(rad/秒、負は逆回り)
  var ROUNDS = [
    { a: [62, 94], b: [56, 72], p: 4, w: 0.5 },
    { a: [58, 74], b: [64, 98], p: 4, w: 0.6 },
    { a: [66, 92, 100], b: [56, 80, 118], p: 6, w: -0.8 },
    { a: [70, 84, 114], b: [62, 98, 104], p: 6, w: 0.9 },
    { a: [60, 90, 98], b: [66, 82, 110], p: 6, w: -1.1 },
    { a: [72, 92, 118], b: [70, 102, 108], p: 6, w: 1.2 }
  ];
  var DEMO_ROUNDS = [
    { a: [62, 96], b: [54, 70], p: 4, w: 0.5 },
    { a: [60, 76], b: [64, 100], p: 4, w: -0.6 }
  ];
  var DEMO_FAIL = 1;           // デモ: 2組目で小さい方を選んでしまいMISS

  // ---- 伴奏(オリジナル、ト短調の裏打ち。拍に低音、裏拍に和音の刻み) ----
  var MEL = [
    ['R', 'R', 'R', 'R', 'R', 'R', 'D5', 'R'],
    ['G5', 'R', 'Bb5', 'R', 'A5', 'R', 'G5', 'R'],
    ['F5', 'R', 'D5', 'R', 'F5', 'R', 'A5', 'R'],
    ['Bb5', 'R', 'A5', 'G5', 'R', 'F5', 'G5', 'R'],
    ['D5', 'R', 'F5', 'R', 'G5', 'R', 'A5', 'R'],
    ['Bb5', 'R', 'C6', 'R', 'D6', 'R', 'C6', 'Bb5'],
    ['A5', 'R', 'F5', 'R', 'D5', 'R', 'G5', 'R']
  ];
  var ROOT = ['G2', 'G2', 'F2', 'Eb2', 'D2', 'Eb2', 'D2'];
  var FIFTH = ['D3', 'D3', 'C3', 'Bb2', 'A2', 'Bb2', 'A2'];
  var SKANK = [['Bb4', 'D5'], ['Bb4', 'D5'], ['A4', 'C5'], ['G4', 'Bb4'], ['F#4', 'A4'], ['G4', 'Bb4'], ['F#4', 'C5']];

  // ---- スプライト(ゴーグルにひげの親方、手にはさみ) ----
  var SMITH_A = [
    '...cccccc...',
    '..cccccccc..',
    '..ssssssss..',
    '..sgggsggs..',
    '..ssssssss..',
    '...sbbbbs...',
    '....bbbb....',
    '..aaaaaaaa..',
    '.waaaaaaaaw.',
    '.waaaaaaaaw.',
    '.saaaaaaaas.',
    '.j.aaaaaa...',
    'j..aaaaaa...',
    '...kk..kk...',
    '...kk..kk...',
    '..kkk..kkk..'
  ];
  var SMITH_B = [
    '............',
    '...cccccc...',
    '..cccccccc..',
    '..ssssssss..',
    '..sgggsggs..',
    '..ssssssss..',
    '...sbbbbs...',
    '..aabbbbaa..',
    '.waaaaaaaaw.',
    '.waaaaaaaaw.',
    '.saaaaaaaas.',
    '.j.aaaaaa...',
    'j..aaaaaa...',
    '...kk..kk...',
    '...kk..kk...',
    '..kkk..kkk..'
  ];
  var SMITH_PICK = [
    'j..cccccc...',
    '.jcccccccc..',
    '.sssssssss..',
    '.ssgggsggs..',
    '..ssssssss..',
    '...sbbbbs...',
    '....bbbb....',
    '..aaaaaaaa..',
    '..aaaaaaaaw.',
    '..aaaaaaaaw.',
    '..aaaaaaaas.',
    '...aaaaaa...',
    '...aaaaaa...',
    '...kk..kk...',
    '...kk..kk...',
    '..kkk..kkk..'
  ];
  var SMITH_OOPS = [
    's..cccccc..s',
    '.scccccccccs',
    '..ssssssss..',
    '..sooosoos..',
    '..ssssssss..',
    '...sbbbbs...',
    '....bobb....',
    '..aaaaaaaa..',
    '..aaaaaaaa..',
    '..aaaaaaaa..',
    '..aaaaaaaa..',
    '...aaaaaa...',
    '...aaaaaa...',
    '...kk..kk...',
    '..kk....kk..',
    '.kkk....kkk.'
  ];
  var SMITH_PAL = { c: BRICK, s: '#f0b890', g: STEEL, b: '#e8e0d0', a: '#7a5038', w: '#d8d0c8', j: STEEL, k: INK, o: INK };
  var SMITH_FLASH = { c: WHITE, s: WHITE, g: WHITE, b: WHITE, a: WHITE, w: WHITE, j: WHITE, k: WHITE, o: WHITE };
  var EMBER = ['.h.', 'hgh', '.h.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, rounds, endT, totalE, running, songT, schedE, curE, readyT, realT, hitStop;
  var theta, smith, balls, flyers, score, combo, maxCombo, perfects, goods, misses, picked, over, won, outroT, prevBest, endSent, beatPulse;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var src = demoMode ? DEMO_ROUNDS : ROUNDS;
    var first = demoMode ? 0 : 1;
    rounds = [];
    for (var i = 0; i < src.length; i++) {
      var e0 = (first + i) * 8, puffs = [];
      for (var k = 0; k < src[i].a.length; k++) puffs.push(e0 + 1 + k * 2);
      rounds.push({ e0: e0, t0: e0 * E8, puffs: puffs, pe: e0 + src[i].p, pt: (e0 + src[i].p) * E8, a: src[i].a, b: src[i].b, w: src[i].w, big: src[i].a[src[i].a.length - 1] > src[i].b[src[i].b.length - 1] ? 0 : 1, res: '', pick: -1 });
    }
    var bars = demoMode ? 2 : BARS;
    totalE = bars * 8;
    endT = totalE * E8;
    running = demoMode; songT = demoMode ? -0.4 : 0; schedE = 0; curE = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    theta = 0.3;
    smith = { flashT: 0, pickT: 0, cheer: 0 };
    balls = [{ r: 0, tr: 0, flashT: 0, show: false }, { r: 0, tr: 0, flashT: 0, show: false }];
    flyers = [];
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; picked = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; endSent = false; beatPulse = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 8分ごとの伴奏(拍クロックから先読み) ----
  function playEighth(e) {
    if (demoMode) return;
    var bar = Math.floor(e / 8), pos = e % 8;
    if (bar >= BARS) return;
    var o = { tempo: BPM, wave: 'square', volume: 0.03 };
    if (pos % 2 === 0) { o.bass = [[pos % 4 === 0 ? ROOT[bar] : FIFTH[bar], 0.4]]; o.bassWave = 'triangle'; o.bassVolume = 0.14; }
    game.audio.melody([[MEL[bar][pos], 0.45]], o);
    if (pos % 2 === 1) game.audio.melody([[SKANK[bar][0], 0.2], ['R', 0.3]], { tempo: BPM, wave: 'square', volume: 0.025, bass: [[SKANK[bar][1], 0.2]], bassWave: 'square', bassVolume: 0.022 });
    else game.audio.tone(90, 0.06, { wave: 'sine', volume: 0.12 });
    for (var i = 0; i < rounds.length; i++) {
      var rd = rounds[i];
      if (rd.puffs.indexOf(e) >= 0) game.audio.tone(520, 0.12, { wave: 'sawtooth', volume: 0.035, slide: -360 });   // ふっ(吹き込み)
      if (rd.pe === e + 2) game.audio.tone(2600, 0.03, { wave: 'square', volume: 0.03 });                           // はさみがカチと開く(予告)
      if (rd.e0 === e) game.audio.tone(1200, 0.08, { wave: 'triangle', volume: 0.03, slide: 400 });
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function curRound() {
    for (var i = 0; i < rounds.length; i++) {
      var rd = rounds[i];
      if (songT >= rd.t0 - 0.05 && songT < rd.t0 + 8 * E8 - 0.05) return rd;
    }
    return null;
  }

  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedE < totalE && songT >= schedE * E8 - LEAD) { playEighth(schedE); schedE++; }
    while (curE + 1 < totalE && songT >= (curE + 1) * E8) { curE++; onEighth(curE); }
    var rd = curRound();
    theta += (rd ? rd.w : 0.4) * dt;
    for (var i = 0; i < rounds.length; i++) {
      var q = rounds[i];
      if (!q.res && songT > q.pt + GOOD_W + 0.02) { missAt(q, -1, 'skip'); if (over || hitStop > 0) return; }
    }
    if (songT >= endT + 0.1) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  function onEighth(e) {
    if (e % 2 === 0) beatPulse = 1;
    for (var i = 0; i < rounds.length; i++) {
      var rd = rounds[i];
      if (rd.e0 === e) {
        balls[0] = { r: 0, tr: BASE_R, flashT: 0, show: true };
        balls[1] = { r: 0, tr: BASE_R, flashT: 0, show: true };
      }
      var k = rd.puffs.indexOf(e);
      if (k >= 0 && !rd.res) {
        balls[0].tr = rd.a[k]; balls[1].tr = rd.b[k];
        for (var j = 0; j < 2; j++) { var p = ballPos(j); game.fx.burst(p.x, p.y, { color: GOLD, count: 4, speed: 90 }); }
      }
    }
  }

  function ballPos(j) {
    var a = theta + j * Math.PI;
    var fx = HUB_X + Math.cos(a) * RX, fy = HUB_Y + Math.sin(a) * RY;
    return { x: fx, y: fy - LIFT, fx: fx, fy: fy };
  }

  function pendingRound() {
    for (var i = 0; i < rounds.length; i++) if (!rounds[i].res) return rounds[i];
    return null;
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function pickAt(x, y) {
    if (!running || over || hitStop > 0) return;
    var rd = pendingRound();
    var p0 = ballPos(0), p1 = ballPos(1);
    var d0 = (x - p0.x) * (x - p0.x) + (y - p0.y) * (y - p0.y), d1 = (x - p1.x) * (x - p1.x) + (y - p1.y) * (y - p1.y);
    var j = d0 <= d1 ? 0 : 1;
    if (rd && Math.abs(songT - rd.pt) <= GOOD_W) {
      if (j === rd.big) hitAt(rd, j, Math.abs(songT - rd.pt));
      else missAt(rd, j, 'small');
      return;
    }
    if (rd && Math.abs(songT - rd.pt) <= OFF_W) { missAt(rd, j, 'time'); return; }
    // ふくらみの途中・玉の無い時: 竿を軽く叩くだけ(罰なし)
    var pp = ballPos(j);
    game.fx.burst(pp.x, pp.y + 40, { color: STEEL, count: 3, speed: 70 });
    sfx(1500, 0.03, { wave: 'square', volume: 0.025 });
  }

  function hitAt(rd, j, d) {
    var r = d <= PERFECT_W ? 'PERFECT' : 'GOOD';
    rd.res = r; rd.pick = j;
    picked++; combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (r === 'PERFECT') perfects++; else goods++;
    score += (r === 'PERFECT' ? 100 : 60) + combo * 15;
    smith.pickT = 0.3;
    var p = ballPos(j);
    flyers.push({ x: p.x, y: p.y, r: balls[j].r, t: 0, ok: true });
    balls[j].show = false;
    balls[1 - j].tr = 0;
    if (demoMode) game.fx.popup(r, p.x, p.y - 140, { color: GOLD, size: 54 });
    else game.feedback.good(p.x, p.y - 140, { text: r, color: r === 'PERFECT' ? GOLD : AMBER, size: r === 'PERFECT' ? 56 : 46, count: 12 });
    game.fx.burst(p.x, p.y, { color: AMBER, count: 14, speed: 300 });
    sfx(r === 'PERFECT' ? 2093 : 1760, 0.08, { wave: 'triangle', volume: 0.07 });
    sfx(1319, 0.12, { wave: 'sine', volume: 0.05 });
    if (!demoMode && picked === 3) { game.audio.play('se_milestone', 0.5); game.fx.popup(picked + ' / ' + rounds.length, W / 2, 560, { color: GOLD, size: 84 }); }
    if (!demoMode && combo === 5) game.fx.popup('COMBO ' + combo, W / 2, 680, { color: HOT, size: 64 });
  }

  function missAt(rd, j, why) {
    rd.res = 'miss'; rd.pick = j;
    misses++; combo = 0;
    hitStop = 0.45; smith.flashT = 0.5;
    balls[rd.big].flashT = 0.9;
    var p = j >= 0 ? ballPos(j) : ballPos(rd.big);
    if (j >= 0 && j !== rd.big) balls[j].flashT = 0.45;
    game.fx.burst(p.x, p.y, { color: HOT, count: 12, speed: 260 });
    sfx(why === 'skip' ? 150 : 220, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -120 });
    if (demoMode) { game.fx.popup('MISS', p.x, p.y - 140, { color: HOT, size: 58 }); game.fx.shake(5, 0.2); }
    else game.feedback.bad(p.x, p.y - 140, { text: 'MISS', shake: 10, flashColor: WHITE });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.2; running = false;
    if (ok) {
      score += (MISS_MAX - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(150 + i * 130, 500 + (i % 3) * 200, { color: [AMBER, GOLD, HOT, WHITE][i % 4], count: 18, speed: 440 });
      smith.cheer = 0.01;
    } else game.audio.play('se_failure', 0.5);
  }

  function tickWorld(dt) {
    if (smith.flashT > 0) smith.flashT -= dt;
    for (var j = 0; j < 2; j++) if (balls[j].flashT > 0) balls[j].flashT -= dt;
    if (hitStop > 0) { hitStop -= dt; return; }
    if (smith.pickT > 0) smith.pickT -= dt;
    stepPlay(dt);
    for (var k = 0; k < 2; k++) balls[k].r += (balls[k].tr - balls[k].r) * Math.min(1, dt * 14);
    for (var f = flyers.length - 1; f >= 0; f--) { flyers[f].t += dt; if (flyers[f].t > 0.6) flyers.splice(f, 1); }
  }

  // ---- 入力: 大きい方の玉を押す ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || y < 230) return;
    if (readyT > 0) { game.audio.tone(900, 0.03, { wave: 'square', volume: 0.02 }); return; }
    pickAt(x, y);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画(等角) ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: INK, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function fillPoly(pts, col, step) {
    var st = step || 3, minY = 1e9, maxY = -1e9, n = pts.length;
    for (var i = 0; i < n; i++) { minY = Math.min(minY, pts[i][1]); maxY = Math.max(maxY, pts[i][1]); }
    for (var y = Math.floor(minY); y < maxY; y += st) {
      var yc = y + st / 2, xl = 1e9, xr = -1e9;
      for (var k = 0; k < n; k++) {
        var a = pts[k], b = pts[(k + 1) % n];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
          var xx = a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1]);
          if (xx < xl) xl = xx;
          if (xx > xr) xr = xx;
        }
      }
      if (xr > xl) game.draw.rect(xl, y, xr - xl, st, col);
    }
  }
  function isoBox(cx, by, hw, hd, h, top, left, right) {
    fillPoly([[cx - hw, by], [cx, by + hd], [cx, by + hd - h], [cx - hw, by - h]], left);
    fillPoly([[cx, by + hd], [cx + hw, by], [cx + hw, by - h], [cx, by + hd - h]], right);
    fillPoly([[cx, by - hd - h], [cx + hw, by - h], [cx, by + hd - h], [cx - hw, by - h]], top);
  }
  function ellipse(cx, cy, rx, ry, col) {
    var pts = [];
    for (var k = 0; k < 24; k++) { var a = k / 24 * Math.PI * 2; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    fillPoly(pts, col, 3);
  }
  function dotEllipse(cx, cy, rx, ry, col, n) {
    for (var k = 0; k < n; k++) { var a = k / n * Math.PI * 2; game.draw.rect(cx + Math.cos(a) * rx - 5, cy + Math.sin(a) * ry - 5, 10, 10, col); }
  }

  function drawFloor() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, DARK], [0.5, PLUM], [1, DARK]]);
    // 菱形グリッドの床(120x60)
    for (var i = -12; i < 22; i++) {
      var x0 = i * 120;
      game.draw.line(x0, 420, x0 + 2040, 1440, TILE_B, 3);
      game.draw.line(x0, 420, x0 - 2040, 1440, TILE_B, 3);
    }
    for (var d = 0; d < 7; d++) {
      var cx = 120 + (d * 157) % 840, cy = 520 + (d * 113) % 860;
      cx = Math.round(cx / 120) * 120; cy = 420 + Math.round((cy - 420) / 60) * 60 + ((cx / 120) % 2 ? 30 : 0);
      fillPoly([[cx, cy - 30], [cx + 60, cy], [cx, cy + 30], [cx - 60, cy]], TILE_A);
    }
    // 窯(左奥)と冷まし窯(右奥)
    isoBox(250, 600, 170, 85, 230, '#8a5a44', BRICK, '#4a3028');
    var glow = 0.6 + Math.sin(t * 9) * 0.15;
    game.draw.circle(210, 520, 70, AMBER, 0.25 * glow);
    game.draw.circle(210, 520, 46, AMBER, glow);
    game.draw.circle(210, 520, 26, GOLD);
    isoBox(830, 600, 150, 75, 160, '#7a6a64', '#5a4a48', '#3a302e');
    game.draw.rect(850, 520, 90, 50, INK);
    game.draw.rect(856, 528, 78, 8, HOT, 0.6);
    // 窯の煙突の火の粉
    for (var s = 0; s < 6; s++) {
      var sy = 300 - ((t * 120 + s * 50) % 260);
      if (sy > 240) game.draw.sprite(EMBER, { h: HOT, g: GOLD }, 230 + Math.sin(t * 3 + s) * 30, sy + 100, 6, { anchor: 'center' });
    }
  }

  function drawTurntable() {
    // 回し台(等角の円盤、側面は暗く)
    ellipse(HUB_X, HUB_Y + 26, RX + 70, RY + 35, '#2a1e24');
    ellipse(HUB_X, HUB_Y, RX + 70, RY + 35, '#5a5058');
    ellipse(HUB_X, HUB_Y, RX + 50, RY + 25, '#6e6470');
    for (var k = 0; k < 8; k++) {
      var a = theta + k / 8 * Math.PI * 2;
      game.draw.line(HUB_X, HUB_Y, HUB_X + Math.cos(a) * (RX + 50), HUB_Y + Math.sin(a) * (RY + 25), '#5a5058', 3);
    }
    // 拍の頭で選ぶ合図: 0.6秒前から点線の輪が縮む
    var rd = running && !over ? pendingRound() : null;
    if (rd) {
      var lead = rd.pt - songT;
      if (lead < 0.6 && lead > -GOOD_W) {
        var k2 = clamp(lead / 0.6, 0, 1);
        var blink = Math.floor(game.time.elapsed * 12) % 2 === 0;
        dotEllipse(HUB_X, HUB_Y, RX + 60 + k2 * 160, RY + 30 + k2 * 80, blink ? WHITE : GOLD, 28);
      }
    }
    ellipse(HUB_X, HUB_Y, 46, 23, STEEL);
    game.draw.rect(HUB_X - 10, HUB_Y - 60, 20, 60, STEEL);
    game.draw.circle(HUB_X, HUB_Y - 60, 16 + beatPulse * 8, GOLD);
  }

  function drawBall(j) {
    var b = balls[j];
    var p = ballPos(j);
    // 吹き竿
    game.draw.line(HUB_X, HUB_Y - 56, p.x, p.y + Math.max(10, b.r * 0.8), STEEL, 8);
    game.draw.line(HUB_X, HUB_Y - 60, p.x, p.y + Math.max(10, b.r * 0.8) - 4, '#d8e4ec', 2);
    if (!b.show || b.r < 4) return;
    // 床の影(高さ=影との距離)
    ellipse(p.fx, p.fy, b.r * 0.9, b.r * 0.45, '#120a10');
    var fl = b.flashT > 0 && Math.floor(b.flashT * 16) % 2 === 0;
    var sc = b.flashT > 0 ? 1.25 : 1;
    var r = b.r * sc;
    game.draw.circle(p.x, p.y, r * 1.35, fl ? WHITE : AMBER, 0.22);
    game.draw.circle(p.x, p.y, r, fl ? WHITE : AMBER);
    game.draw.circle(p.x + r * 0.12, p.y + r * 0.12, r * 0.72, fl ? WHITE : '#ffc070');
    game.draw.circle(p.x + r * 0.2, p.y + r * 0.25, r * 0.4, fl ? WHITE : GOLD);
    game.draw.circle(p.x - r * 0.38, p.y - r * 0.38, r * 0.16, WHITE, 0.9);
  }

  function drawSmith() {
    var art = smith.flashT > 0 ? SMITH_OOPS : (smith.pickT > 0 || smith.cheer > 0 ? SMITH_PICK : (Math.floor(Math.max(0, curE) / 2) % 2 ? SMITH_B : SMITH_A));
    var fl = smith.flashT > 0 && Math.floor(smith.flashT * 20) % 2 === 0;
    var sc = smith.flashT > 0 ? 1.2 : 1;
    var hop = smith.cheer > 0 ? Math.abs(Math.sin(smith.cheer * 8)) * 30 : 0;
    ellipse(960, 1340, 70, 30, '#120a10');
    game.draw.sprite(art, fl ? SMITH_FLASH : SMITH_PAL, 960, 1260 - hop, 10 * sc, { anchor: 'center' });
    // はさみが開く予告(0.5秒前)
    var rd = running && !over ? pendingRound() : null;
    if (rd && rd.pt - songT < 0.5 && rd.pt - songT > -GOOD_W) {
      game.draw.line(890, 1200, 840, 1130, WHITE, 6);
      game.draw.line(900, 1205, 870, 1120, WHITE, 6);
    }
  }

  function drawFlyers() {
    for (var i = 0; i < flyers.length; i++) {
      var f = flyers[i], k = f.t / 0.6;
      var x = f.x + (860 - f.x) * k, y = f.y + (540 - f.y) * k - Math.sin(k * Math.PI) * 200;
      game.draw.circle(x, y, f.r * (1 - k * 0.6), AMBER);
      game.draw.circle(x - f.r * 0.3, y - f.r * 0.3, f.r * 0.15, WHITE);
    }
  }

  function drawRuler() {
    // 拍の物差し: 今の小節の8分8コマ。雲印=ふくらむ裏拍、菱形=選ぶ拍の頭
    game.draw.rect(0, 232, W, 92, INK, 0.85);
    var bar = Math.max(0, Math.floor(Math.max(0, songT) / (8 * E8)));
    var rd = null;
    for (var i = 0; i < rounds.length; i++) if (rounds[i].e0 === bar * 8) rd = rounds[i];
    for (var p = 0; p < 8; p++) {
      var x = 120 + p * 120, y = 278, e = bar * 8 + p;
      if (rd && rd.puffs.indexOf(e) >= 0) { game.draw.circle(x - 12, y, 16, AMBER); game.draw.circle(x + 12, y, 16, AMBER); game.draw.circle(x, y - 10, 18, GOLD); }
      else if (rd && rd.pe === e) {
        var c = rd.res === 'miss' ? HOT : (rd.res ? GOLD : WHITE);
        fillPoly([[x, y - 28], [x + 28, y], [x, y + 28], [x - 28, y]], c);
      } else game.draw.rect(x - (p % 2 ? 5 : 9), y - (p % 2 ? 5 : 9), p % 2 ? 10 : 18, p % 2 ? 10 : 18, p % 2 ? BRICK : STEEL);
    }
    if (running) {
      var pos = songT / E8 - bar * 8;
      if (pos >= -0.5 && pos < 8) game.draw.rect(116 + pos * 120, 240, 8, 76, WHITE);
    }
  }

  function drawBench() {
    // 親指ゾーン: 手前の作業台(等角の箱)と、選んだほやの列
    isoBox(540, 1640, 520, 120, 90, '#8a6a50', '#5a4030', '#3a2a20');
    for (var i = 0; i < rounds.length; i++) {
      var x = 300 + i * 96, y = 1560;
      var rd = rounds[i];
      ellipse(x, y + 26, 34, 14, '#2a1a14');
      if (rd.res && rd.res !== 'miss') { game.draw.circle(x, y, 34, AMBER); game.draw.circle(x - 10, y - 10, 7, WHITE); }
      else if (rd.res === 'miss') { game.draw.circle(x, y, 30, '#4a3a3a'); game.draw.line(x - 18, y - 18, x + 18, y + 18, HOT, 5); }
      else game.draw.circle(x, y, 30, '#6a5040');
    }
    for (var e = 0; e < MISS_MAX; e++) game.draw.sprite(EMBER, e < MISS_MAX - misses ? { h: HOT, g: GOLD } : { h: '#4a3a3a', g: '#5a4a4a' }, 120 + e * 60, 1820, 12, { anchor: 'center' });
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(340, 1810, 640, 18, INK);
    game.draw.rect(340, 1810, 640 * progress, 18, AMBER);
  }

  function drawHud() {
    game.draw.gradient(0, 232, [[0, '#2a1a24'], [1, DARK]]);
    game.draw.rect(0, 226, W, 6, AMBER);
    label('SCORE ' + score, 36, 84, 46, WHITE, 'left');
    label('BEST ' + prevBest, 36, 152, 30, GOLD, 'left');
    label(picked + ' / ' + rounds.length, W - 36, 84, 46, WHITE, 'right');
  }

  function drawScene() {
    drawFloor();
    drawTurntable();
    var order = ballPos(0).fy < ballPos(1).fy ? [0, 1] : [1, 0];
    drawBall(order[0]);
    drawBall(order[1]);
    drawFlyers();
    drawSmith();
    drawRuler();
    drawBench();
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, '#000000', 0.1);
  }

  function drawResult(t) {
    var y0 = H * 0.24, hh = H * 0.38;
    game.draw.rect(60, y0, W - 120, hh, INK, 0.94);
    game.draw.rect(60, y0, W - 120, 10, won ? AMBER : HOT);
    game.draw.rect(60, y0 + hh - 10, W - 120, 10, won ? AMBER : HOT);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 100, Math.floor(t * 4) % 2 ? (won ? AMBER : HOT) : WHITE);
    label('SCORE ' + score, W / 2, H * 0.36, 60, WHITE);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, STEEL);
    label(picked + ' / ' + rounds.length, W / 2, H * 0.455, 70, AMBER);
    label('COMBO ' + maxCombo, W / 2, H * 0.5, 40, GOLD);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.55, 60, GOLD);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.55, 44, GOLD);
    if (!won) label('あと' + Math.max(1, rounds.length - picked) + '個', W / 2, H * 0.21, 60, HOT);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.6, 36, WHITE);
  }

  // ---- ATTRACT: ゴーストの指が回る玉を追い、拍の頭で大きい方を押す。2組目は小さい方を押してMISS ----
  var demo = { t: 0, x: 540, y: 1300, press: 0 };
  var DEMO_LEN = 2 * 8 * E8 + 0.4 + 1.3;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (!running || hitStop > 0) return;
    var rd = pendingRound();
    if (!rd) return;
    var j = rounds.indexOf(rd) === DEMO_FAIL ? 1 - rd.big : rd.big;
    var lead = rd.pt - songT;
    var p = ballPos(j);
    var tx = lead < 0.7 ? p.x + 20 : HUB_X + 200, ty = lead < 0.7 ? p.y + 30 : 1380;
    demo.x += (tx - demo.x) * Math.min(1, dt * 8);
    demo.y += (ty - demo.y) * Math.min(1, dt * 8);
    if (lead <= 0.005) { demo.press = 0.2; pickAt(p.x, p.y); }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y, { press: demo.press > 0, scale: 14 });
      game.draw.gradient(0, 232, [[0, '#2a1a24'], [1, DARK]]);
      game.draw.rect(0, 226, W, 6, AMBER);
      label(GAME_TITLE, W / 2 + 5, 105 + Math.sin(t * 3) * 4, 104, BRICK);
      label(GAME_TITLE, W / 2, 100 + Math.sin(t * 3) * 4, 104, Math.floor(t * 3) % 2 ? AMBER : GOLD);
      label('HI-SCORE ' + game.best, W / 2, 192, 34, STEEL);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.968, 46, GOLD);
      else label('TAP TO START', W / 2, H * 0.968, 42, WHITE);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (over) {
      outroT -= dt;
      if (smith.flashT > 0) smith.flashT -= dt;
      if (hitStop > 0) hitStop -= dt;
      if (smith.cheer > 0) smith.cheer += dt;
      if (outroT <= 0 && !endSent) {
        endSent = true;
        state = S.RESULT;
        var stats = { score: score, picked: picked, total: rounds.length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 2.5) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.42, W, 170, INK, 0.9);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 90, 110, AMBER);
    }
    if (over && outroT > 1.1) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.44, 100, won ? GOLD : HOT);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
