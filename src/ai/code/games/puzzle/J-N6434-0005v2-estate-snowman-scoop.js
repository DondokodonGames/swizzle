// J-N6434-0005v2-estate-snowman-scoop.js
// 団地の雪だるま積み — 子どもたちが転がしてくる雪玉を、てっぺんより小さいものだけスコップで受けてすくい上げ、大きい順に5段の像に積む
// 操作: 雪玉がスコップの位置(地面の輪)に来た瞬間にタップすると、すくって像のてっぺんへ載せる。輪(=今のてっぺんの大きさ)からはみ出す大きい玉は見送る(社内メモ。画面には出さない)
// 終わり: 5段積んで顔をつければCLEAR。大きい玉を載せててっぺんをつぶす・ずれて転げ落とすのが3回/時間切れでGAME OVER
// @mechanic: stack
// @theme: estate_park_snowman_scoop
// 世界観: 大雪の翌朝の団地の公園で、管理人のおじいさんが子どもたちの転がしてくる雪玉をスコップで受け、てっぺんより小さいものだけを大きい順に崩さず積んで、一体の雪の像に仕上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + 積んだ段数・PERFECT数・見送りNICE数・最大COMBOのスコア
// スタイル: MODERN AD-GAME
// @art-direction: ice
var STYLE = { bg: ['#3ec8ff', '#bff0ff', '#ffffff'], main: ['#ffffff', '#1b2a4a', '#ff8a1e'], accent: ['#ffd23f', '#ff3d6e'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODERN AD-GAME: 太い縁取り・大きいアイコン・飛ぶ数字。高彩度・高コントラスト
  var K = {
    sky: STYLE.bg[0], skyL: STYLE.bg[1], snow: STYLE.main[0], line: STYLE.main[1], carrot: STYLE.main[2],
    gold: STYLE.accent[0], pink: STYLE.accent[1], shade: '#b8dcff', shadeD: '#7fb4ea', bldg: '#ffb35c', bldgD: '#e07a2a',
    win: '#4a6cff', path: '#d6ecff', green: '#22c46e', white: '#ffffff'
  };

  var GAME_TITLE = 'SNOW SCOOP!';
  var TIME_LIMIT = 21;
  var TIERS = 5;
  var LIVES = 3;
  var PATH_Y = Math.round(H * 0.86);   // 雪玉の接地ライン(手前の通り道 = 親指ゾーン)
  var SCOOP_X = 410;            // スコップの刃
  var SPAWN_X = 150;
  var STATUE_X = 730, STATUE_BASE = Math.round(H * 0.677);
  var PED_R = 150;              // 台座に載る最大の玉
  var WIN = 90, PERF = 22;

  // ── sprites ───────────────────────────────────────────────────────
  var GRAMPS = [
    ['...rrrr...', '..rrrrrr..', '..ssssss..', '..sossos..', '..ssssss..', '..swwwws..', '...ssss...', '..gggggg..', '.gggggggg.', '.gggggggg.', '.s.gggg.s.', '...nnnn...', '...n..n...', '..bb..bb..'],
    ['...rrrr...', '..rrrrrr..', '..ssssss..', '..sossos..', '..ssssss..', '..swwwws..', '...ssss...', '..gggggg..', '.gggggggg.', 's.gggggg.s', '...gggg...', '...nnnn...', '..n....n..', '.bb....bb.']
  ];
  var GRAMPS_PAL = { r: '#ff3d6e', s: '#ffd0a8', o: '#1b2a4a', w: '#f4f4f4', g: '#22a05e', n: '#2a3a6a', b: '#1b2a4a' };
  var KID = [
    ['..yyyy..', '.yyyyyy.', '.yffffy.', '.yfofoy.', '..ffff..', '.cccccc.', 'cccccccc', 'f.cccc.f', '..c..c..', '.bb..bb.'],
    ['..yyyy..', '.yyyyyy.', '.yffffy.', '.yfofoy.', '..ffff..', 'fcccccc.', '.ccccccf', '..cccc..', '..c..c..', '.bb..bb.']
  ];
  var KID_PAL_A = { y: '#ffd23f', f: '#ffd0a8', o: '#1b2a4a', c: '#ff3d6e', b: '#1b2a4a' };
  var KID_PAL_B = { y: '#22c46e', f: '#ffd0a8', o: '#1b2a4a', c: '#4a6cff', b: '#1b2a4a' };
  var MITT = ['.mm...', 'mmmm.m', 'mmmmmm', 'mmmmm.', '.mmmm.', '.wwww.'];
  var BUCKET = ['..rrrrrr..', '.rrrrrrrr.', '.rrrrrrrr.', 'rrrrrrrrrr'];

  function bold(s, x, y, sz, col, align) {
    var o = { size: sz, color: K.line, bold: true, align: align || 'center' };
    game.draw.text(s, x - 4, y, o); game.draw.text(s, x + 4, y, o);
    game.draw.text(s, x, y - 4, o); game.draw.text(s, x, y + 5, o);
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  // ── world ─────────────────────────────────────────────────────────
  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var g = {};
  var phase = 'ready', ready = 0.8, timeLeft = TIME_LIMIT, hitStop = 0, outro = 0, ok = false, why = '', score = 0, bestAtStart = 0, halfShown = false;

  function resetPark() {
    g.tiers = [];          // {r, off}
    g.balls = [];          // 通り道を転がる玉 {r, x, rot, v, held, wind, id}
    g.fly = null;          // すくい上げ中 {r, x0, y0, off, t, valid}
    g.slide = null;        // 転げ落ちる/つぶれ演出 {x, y, r, vx, vy, t}
    g.squash = 0;
    g.spawnT = 0.5; g.nextId = 0; g.lastBig = false; g.pair = 0;
    g.queue = null;        // デモ用の比率リスト
    g.perfects = 0; g.misses = 0; g.nices = 0; g.combo = 0; g.maxCombo = 0; g.pts = 0;
    g.swing = 0; g.face = 0; g.done = false; g.focus = null; g.kidPush = 0;
  }

  function topR() { return g.tiers.length ? g.tiers[g.tiers.length - 1].r : PED_R; }
  function tierPos(i) {
    var base = STATUE_BASE;
    for (var k = 0; k <= i; k++) {
      var r = g.tiers[k].r;
      var cy = base - r * 0.92;
      if (k === i) return { x: STATUE_X + g.tiers[k].off, y: cy };
      base = cy - r * 0.86;
    }
    return { x: STATUE_X, y: STATUE_BASE };
  }
  function topSurface() {
    if (!g.tiers.length) return { x: STATUE_X, y: STATUE_BASE };
    var p = tierPos(g.tiers.length - 1), r = topR();
    return { x: p.x, y: p.y - r * 0.86 };
  }
  function prog() { return g.tiers.length + Math.min(1, (TIME_LIMIT - timeLeft) / TIME_LIMIT); }

  // 次の玉の大きさ(てっぺん比)。終盤ほど見分けにくい比率になる
  function nextRatio() {
    if (g.queue) return g.queue.length ? g.queue.shift() : 0;
    var p = g.tiers.length;
    var big = g.lastBig ? game.random(0, 1) < 0.3 : game.random(0, 1) < 0.5;
    if (g.pair > 0) { g.pair = 0; big = false; }
    else if (p >= 2 && game.random(0, 1) < 0.25) { big = true; g.pair = 1; }
    g.lastBig = big;
    if (big) return game.random(Math.max(1.1, 1.34 - p * 0.06), 1.42 - p * 0.04);
    return game.random(0.66, Math.min(0.9, 0.8 + p * 0.025));
  }

  function spawnBall(ratio) {
    var r = Math.max(30, Math.min(170, topR() * ratio));
    g.balls.push({ r: r, x: SPAWN_X, rot: 0, v: 360 + g.tiers.length * 25, wind: 0.5, id: g.nextId++, big: ratio > 1, judged: false });
    g.kidPush = 0.5;
  }

  function stepSpawner(dt) {
    g.spawnT -= dt;
    if (g.spawnT > 0) return;
    var ratio = nextRatio();
    if (!ratio) { g.spawnT = 99; return; }
    spawnBall(ratio);
    g.spawnT = g.pair > 0 ? 0.42 : Math.max(0.66, 1.08 - g.tiers.length * 0.08);
  }

  // スコップを振る: 窓の中で一番近い玉をすくう。戻り値 'none' | 'scoop'
  function scoop(live) {
    if (g.fly || g.swing > 0 || g.done) return 'none';
    g.swing = 0.28;
    var best = null, bd = 1e9;
    for (var i = 0; i < g.balls.length; i++) {
      var b = g.balls[i];
      if (b.wind > 0) continue;
      var d = Math.abs(b.x - SCOOP_X);
      if (d < bd) { bd = d; best = b; }
    }
    if (!best || bd > WIN) {
      if (live) { game.audio.play('se_tap', 0.3); game.fx.burst(SCOOP_X, PATH_Y - 10, { color: K.shade, count: 6, speed: 150 }); }
      return 'none';
    }
    g.balls.splice(g.balls.indexOf(best), 1);
    var dx = best.x - SCOOP_X;
    g.fly = { r: best.r, x0: best.x, y0: PATH_Y - best.r, off: dx * 0.6, t: 0, valid: best.r < topR(), perfect: Math.abs(dx) <= PERF };
    if (live) game.audio.play('se_jump', 0.4);
    return 'scoop';
  }

  function stepFly(dt, live) {
    var f = g.fly;
    if (!f) return;
    f.t += dt;
    if (f.t < 0.4) return;
    g.fly = null;
    var ts = topSurface(), tr = topR();
    var landX = ts.x + f.off;
    if (!f.valid) {
      // 大きすぎる玉: てっぺんをつぶして転げ落ちる
      if (g.tiers.length) { g.tiers.pop(); g.squash = 0.4; }
      g.slide = { x: landX, y: ts.y - f.r, r: f.r, vx: f.off >= 0 ? 320 : -320, vy: -300, t: 0 };
      onMiss(live, 'crush');
      return;
    }
    if (Math.abs(f.off) > tr * 0.75 + 10) {
      g.slide = { x: landX, y: ts.y - f.r, r: f.r, vx: f.off > 0 ? 300 : -300, vy: -200, t: 0 };
      onMiss(live, 'slip');
      return;
    }
    g.tiers.push({ r: f.r, off: (g.tiers.length ? g.tiers[g.tiers.length - 1].off : 0) + (f.perfect ? 0 : f.off * 0.5) });
    onStack(f.perfect, live);
  }

  function onStack(perfect, live) {
    var p = tierPos(g.tiers.length - 1);
    g.combo++;
    if (g.combo > g.maxCombo) g.maxCombo = g.combo;
    if (perfect) g.perfects++;
    var gain = Math.round((perfect ? 210 : 150) * (1 + 0.25 * Math.min(4, g.combo - 1)));
    g.pts += gain;
    if (!live) {
      game.fx.popup(perfect ? 'PERFECT' : 'GOOD', p.x, p.y - 80, { color: K.gold, size: 56 });
      game.fx.burst(p.x, p.y, { color: K.white, count: 12, speed: 260 });
    } else {
      game.feedback.good(p.x, p.y - 60, { text: '+' + gain, color: K.gold, size: 72, count: perfect ? 18 : 10 });
      if (perfect) game.fx.popup('PERFECT', p.x, p.y - 150, { color: K.pink, size: 56 });
      if (g.combo >= 2) game.fx.popup('COMBO x' + g.combo, W / 2, 420, { color: K.carrot, size: 64 });
      if (!halfShown && g.tiers.length >= 3) {
        halfShown = true;
        game.audio.play('se_milestone', 0.5);
        game.fx.popup(g.tiers.length + ' / ' + TIERS, W / 2, H * 0.17, { color: K.gold, size: 84 });
      }
    }
    if (g.tiers.length >= TIERS) {
      g.done = true; g.face = 0.001;
      if (live) game.audio.play('se_powerup', 0.5);
    }
  }

  function onMiss(live, kind) {
    g.combo = 0;
    g.focus = g.slide;
    if (!live) {
      game.fx.popup('MISS', g.slide.x, g.slide.y - 60, { color: K.pink, size: 60 });
      game.fx.burst(g.slide.x, g.slide.y, { color: K.white, count: 16, speed: 300 });
      return;
    }
    g.misses++;
    if (kind === 'crush') game.audio.play('se_break', 0.45);
    if (g.misses >= LIVES) { finish(false, 'miss'); return; }
    if (hitStop <= 0) hitStop = 0.35;
    game.feedback.bad(g.slide.x, g.slide.y - 40, { text: 'MISS', color: K.pink });
  }

  // 通り道の玉: 見送った大きい玉は NICE
  function stepBalls(dt, live) {
    for (var i = g.balls.length - 1; i >= 0; i--) {
      var b = g.balls[i];
      if (b.wind > 0) { b.wind -= dt; continue; }
      b.x += b.v * dt;
      b.rot += b.v * dt / b.r;
      if (!b.judged && b.x > SCOOP_X + WIN) {
        b.judged = true;
        if (b.big) {
          g.nices++; g.combo++; if (g.combo > g.maxCombo) g.maxCombo = g.combo;
          if (live) {
            g.pts += 30;
            game.fx.popup('NICE', SCOOP_X + 160, PATH_Y - b.r * 2 - 30, { color: K.green, size: 48 });
            game.audio.play('se_coin', 0.25);
          } else game.fx.popup('NICE', SCOOP_X + 160, PATH_Y - b.r * 2 - 30, { color: K.green, size: 48 });
        }
      }
      if (b.x - b.r > W + 20) g.balls.splice(i, 1);
    }
  }

  function stepSlide(dt) {
    var s = g.slide;
    if (!s) return;
    s.t += dt;
    s.vy += 2200 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.y + s.r > STATUE_BASE + 40) { s.y = STATUE_BASE + 40 - s.r; s.vy = -Math.abs(s.vy) * 0.25; s.vx *= 0.6; }
    if (s.t > 1.3) g.slide = null;
  }

  function stepPark(dt, live) {
    if (g.swing > 0) g.swing -= dt;
    if (g.squash > 0) g.squash -= dt;
    if (g.kidPush > 0) g.kidPush -= dt;
    stepSlide(dt);
    if (g.done) {
      g.face += dt;
      if (g.face >= 0.7 && live && phase === 'play') finish(true, 'done');
      stepBalls(dt, false);
      return;
    }
    stepSpawner(dt);
    stepBalls(dt, live);
    stepFly(dt, live);
  }

  // ── flow ──────────────────────────────────────────────────────────
  function finish(win, reason) {
    if (phase === 'stop' || phase === 'outro') return;
    ok = win; why = reason; phase = 'stop'; hitStop = 0.5;
    score = g.pts + g.perfects * 40 + g.nices * 10 + (win ? Math.ceil(timeLeft) * 25 : 0);
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      var tp = topSurface();
      for (var i = 0; i < 5; i++) game.fx.burst(tp.x + game.random(-200, 200), tp.y + game.random(0, 500), { color: i % 2 ? K.gold : K.pink, count: 22, speed: 460 });
      game.fx.flash(K.white, 0.25);
    } else {
      var f = g.focus || topSurface();
      game.feedback.bad(f.x, f.y - 60, { text: reason === 'time' ? 'TIME UP' : 'MISS', color: K.pink, shake: 14 });
      game.audio.play('se_failure', 0.55);
    }
  }

  function startMusic() {
    game.audio.melody([
      ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 1],
      ['F5', 0.5], ['D5', 0.5], ['E5', 0.5], ['C5', 0.5], ['D5', 0.5], ['B4', 0.5], ['C5', 1]
    ], { tempo: 168, wave: 'square', volume: 0.04, loop: true, bass: [['C3', 1], ['G3', 1], ['A2', 1], ['E3', 1], ['F2', 1], ['G2', 1], ['C3', 2]] });
  }

  function initGame() {
    resetPark();
    phase = 'ready'; ready = 0.8; timeLeft = TIME_LIMIT; hitStop = 0; outro = 0; ok = false; why = '';
    score = 0; halfShown = false; bestAtStart = game.best || 0;
  }

  // ── input ─────────────────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; initGame(); startMusic();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (phase !== 'play' || hitStop > 0) { game.audio.tone('E4', 0.04, { wave: 'triangle', volume: 0.04 }); return; }
    scoop(true);
  });

  // ── ATTRACT demo: 台座に1段ある状態から、小さい玉はすくい(PERFECT/GOOD)、大きい玉は見送り(NICE)、最後に大きい玉をすくってつぶす(MISS) ──
  var demo = { t: 0, gx: SCOOP_X + 40, gy: 1420, press: 0, plan: [], seen: 0, end: 0, cycT: 0 };
  function setupDemo() {
    resetPark();
    g.tiers = [{ r: 140, off: 0 }];
    g.queue = [0.78, 1.32, 0.8, 1.2];
    g.spawnT = 0.3;
    demo.plan = ['tap', 'pass', 'tap', 'tap'];
    demo.end = 0; demo.cycT = 0;
  }
  function stepDemo(dt) {
    demo.t += dt;
    demo.cycT += dt;
    if (demo.t <= dt || demo.end > 1.2 || demo.cycT > 9) setupDemo();
    if (demo.press > 0) demo.press -= dt;
    stepPark(dt, false);
    var target = null;
    for (var i = 0; i < g.balls.length; i++) if (g.balls[i].wind <= 0 && g.balls[i].x <= SCOOP_X + 30) { target = g.balls[i]; break; }
    if (target) {
      var act = demo.plan[target.id] || 'pass';
      var aimOff = act === 'tap' && target.id === 2 ? 30 : 0;
      demo.gx += (SCOOP_X + 40 - demo.gx) * Math.min(1, dt * 6);
      if (act === 'tap' && target.x >= SCOOP_X + aimOff - 6 && !g.fly) {
        scoop(false);
        demo.press = 0.22;
      }
    }
    if (g.slide) demo.end += dt;
  }

  // ── drawing ───────────────────────────────────────────────────────
  function snowball(x, y, r, rot, hl, alpha) {
    var a = alpha === undefined ? 1 : alpha;
    game.draw.circle(x, y, r + 7, K.line, a);
    game.draw.circle(x, y, r, hl ? K.white : K.shade, a);
    if (!hl) game.draw.circle(x - r * 0.12, y - r * 0.12, r * 0.84, K.snow, a);
    for (var k = 0; k < 3; k++) {
      var an = rot + k * 2.1;
      game.draw.circle(x + Math.cos(an) * r * 0.55, y + Math.sin(an) * r * 0.55, Math.max(4, r * 0.09), K.shadeD, a * 0.7);
    }
  }

  function dashedRing(x, y, r, col, alpha) {
    var n = Math.max(14, Math.floor(r / 8));
    for (var k = 0; k < n; k++) {
      if (k % 2) continue;
      var an = k / n * Math.PI * 2 + game.time.elapsed * 0.6;
      game.draw.rect(x + Math.cos(an) * r - 8, y + Math.sin(an) * r - 8, 16, 16, K.line, alpha);
      game.draw.rect(x + Math.cos(an) * r - 5, y + Math.sin(an) * r - 5, 10, 10, col, alpha);
    }
  }

  function drawPark() {
    var t = game.time.elapsed;
    game.draw.gradient(0, 1160, [[0, K.sky], [1, K.skyL]]);
    // 団地の棟(太い縁取り)
    var B = [[30, 560, 300, 600], [380, 470, 330, 690], [760, 600, 300, 560]];
    for (var i = 0; i < B.length; i++) {
      var b = B[i];
      game.draw.rect(b[0] - 8, b[1] - 8, b[2] + 16, b[3] + 16, K.line);
      game.draw.rect(b[0], b[1], b[2], b[3], i === 1 ? K.bldg : '#ffcf8a');
      game.draw.rect(b[0], b[1] - 28, b[2], 30, K.white);
      for (var r = 0; r < 7; r++) for (var c = 0; c < 4; c++) {
        var wx = b[0] + 30 + c * (b[2] - 60) / 4, wy = b[1] + 40 + r * 78;
        if (wy > b[1] + b[3] - 60) continue;
        game.draw.rect(wx, wy, 40, 44, K.line);
        game.draw.rect(wx + 4, wy + 4, 32, 36, (r + c + i) % 5 === 0 ? K.gold : K.win);
      }
    }
    // 雪の広場
    game.draw.gradient(1150, H, [[0, K.white], [1, '#cfe6ff']]);
    game.draw.rect(0, 1150, W, 8, K.line);
    // 雪をかぶった植え込み
    for (var p = 0; p < 4; p++) {
      var px = 90 + p * 300, py = 1190;
      game.draw.circle(px, py, 46, K.line);
      game.draw.circle(px, py, 40, K.green);
      game.draw.circle(px - 6, py - 16, 30, K.white);
    }
    // 子どもの小山
    game.draw.circle(110, 1640, 230, K.line);
    game.draw.circle(110, 1640, 222, K.white);
    game.draw.circle(80, 1600, 160, '#eaf6ff');
    // 手前の通り道(踏み固めた雪)
    game.draw.rect(0, PATH_Y - 6, W, 10, K.line);
    game.draw.rect(0, PATH_Y + 4, W, 120, K.path);
    for (var s = 0; s < 12; s++) game.draw.rect(((s * 110 - t * 30) % (W + 110) + W + 110) % (W + 110) - 60, PATH_Y + 40 + (s % 3) * 24, 50, 6, K.shade, 0.7);
    // 舞う雪
    for (var f = 0; f < 18; f++) {
      var fx = (f * 137 + t * 40) % W, fy = (f * 211 + t * (60 + f * 3)) % 1500 + 230;
      game.draw.circle(fx, fy, 5, K.white, 0.85);
    }
  }

  function drawStatue(flash) {
    var t = game.time.elapsed;
    // 台座(雪のブロック)
    game.draw.rect(STATUE_X - 180, STATUE_BASE - 8, 360, 80, K.line);
    game.draw.rect(STATUE_X - 172, STATUE_BASE, 344, 64, K.white);
    game.draw.rect(STATUE_X - 172, STATUE_BASE + 40, 344, 24, K.shade);
    // 完成予想の影(5段ぶんの高さ)
    var n = g.tiers.length;
    for (var i = 0; i < n; i++) {
      var p = tierPos(i);
      var sq = i === n - 1 && g.squash > 0 ? 1 - g.squash * 0.6 : 1;
      snowball(p.x, p.y + (1 - sq) * g.tiers[i].r, g.tiers[i].r, 0.4 + i, false, 1);
    }
    // てっぺん(=比べる大きさ)を輪で示す
    if (!g.done) {
      var ts = n ? tierPos(n - 1) : { x: STATUE_X, y: STATUE_BASE - PED_R };
      dashedRing(ts.x, ts.y, topR() + 16, K.pink, 0.9);
    }
    // 仕上げ: バケツと顔
    if (g.done) {
      var hp = tierPos(n - 1), hr = g.tiers[n - 1].r;
      var k = Math.min(1, g.face / 0.5);
      game.draw.sprite(BUCKET, { r: K.pink }, hp.x, hp.y - hr - 20 - (1 - k) * 200, Math.max(6, hr / 5), { anchor: 'center' });
      if (k >= 1) {
        game.draw.circle(hp.x - hr * 0.35, hp.y - hr * 0.15, Math.max(5, hr * 0.12), K.line);
        game.draw.circle(hp.x + hr * 0.35, hp.y - hr * 0.15, Math.max(5, hr * 0.12), K.line);
        game.draw.rect(hp.x - 4, hp.y + hr * 0.05, hr * 0.6, Math.max(8, hr * 0.16), K.carrot);
        for (var j = 0; j < n - 1; j++) { var q = tierPos(j); game.draw.circle(q.x, q.y - g.tiers[j].r * 0.2, Math.max(6, g.tiers[j].r * 0.08), K.line); }
      }
    }
    // 目標の高さ(5段の頂上)
    game.draw.rect(STATUE_X + 200, 520, 16, STATUE_BASE - 520, K.line, 0.15);
    for (var m = 0; m < TIERS; m++) {
      var filled = m < n;
      game.draw.circle(STATUE_X + 208, STATUE_BASE - 60 - m * 150, 18, K.line);
      game.draw.circle(STATUE_X + 208, STATUE_BASE - 60 - m * 150, 12, filled ? K.gold : K.white);
    }
    if (flash && g.slide && Math.floor(t * 14) % 2 === 0) game.draw.circle(g.slide.x, g.slide.y, g.slide.r + 40, K.white, 0.6);
    if (g.slide) snowball(g.slide.x, g.slide.y, g.slide.r * (flash ? 1.12 : 1), g.slide.t * 6, flash, 1);
  }

  function drawFly() {
    var f = g.fly;
    if (!f) return;
    var ts = topSurface();
    var k = Math.min(1, f.t / 0.4);
    var tx = ts.x + f.off, ty = ts.y - f.r * 0.92;
    var x = f.x0 + (tx - f.x0) * k;
    var y = f.y0 + (ty - f.y0) * k - Math.sin(k * Math.PI) * 260;
    snowball(x, y, f.r, k * 8, false, 1);
  }

  function drawKids() {
    var t = game.time.elapsed;
    var push = g.kidPush > 0;
    game.draw.sprite(KID[push ? 1 : Math.floor(t * 2) % 2], KID_PAL_A, 70, 1380 + Math.sin(t * 4) * 4, 11, { anchor: 'center' });
    game.draw.sprite(KID[Math.floor(t * 2 + 1) % 2], KID_PAL_B, 175, 1350 + Math.sin(t * 4 + 1) * 4, 10, { anchor: 'center', flipX: true });
  }

  function drawGramps() {
    var t = game.time.elapsed;
    var swinging = g.swing > 0;
    var gx = SCOOP_X - 170, gy = Math.round(H * 0.935);
    game.draw.rect(gx - 70, gy + 72, 140, 16, K.line, 0.25);
    // スコップ(柄は手前のおじいさんから通り道の受け口へ)
    var bx = swinging ? SCOOP_X + 20 : SCOOP_X, by = swinging ? PATH_Y - 200 : PATH_Y - 14;
    game.draw.line(gx + 45, gy - 20, bx, by, K.line, 16);
    game.draw.line(gx + 45, gy - 20, bx, by, K.carrot, 9);
    game.draw.sprite(GRAMPS[swinging ? 1 : Math.floor(t * 2) % 2], GRAMPS_PAL, gx, gy + Math.sin(t * 3) * 3, 11, { anchor: 'center' });
    game.draw.rect(bx - 44, by - 8, 88, 22, K.line);
    game.draw.rect(bx - 38, by - 4, 76, 14, '#c0c8d8');
  }

  function drawPathBalls(flash) {
    // 受け口の輪: 今のてっぺんと同じ大きさ。はみ出す玉は大きすぎる
    var tr = topR();
    var pulse = 0.65 + 0.25 * Math.sin(game.time.elapsed * 6);
    if (!g.done) {
      game.draw.circle(SCOOP_X, PATH_Y - tr, tr + 4, K.pink, 0.14);
      dashedRing(SCOOP_X, PATH_Y - tr, tr + 16, K.pink, pulse);
    }
    for (var i = 0; i < g.balls.length; i++) {
      var b = g.balls[i];
      var bx = b.wind > 0 ? SPAWN_X - 30 + (0.5 - b.wind) * 40 : b.x;
      snowball(bx, PATH_Y - b.r, b.r, b.rot, false, 1);
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 228, K.line);
    game.draw.rect(0, 0, W, 220, '#24386a');
    bold(g.tiers.length + ' / ' + TIERS, W / 2, 74, 72, K.gold);
    for (var i = 0; i < TIERS; i++) {
      var r = 34 - i * 5;
      var cx = W / 2 - 200 + i * 100;
      game.draw.circle(cx, 150, r + 5, K.line);
      game.draw.circle(cx, 150, r, i < g.tiers.length ? K.white : '#3a5288');
    }
    bold(String(Math.ceil(Math.max(0, timeLeft))), 60, 74, 56, K.white, 'left');
    for (var l = 0; l < LIVES; l++) game.draw.sprite(MITT, { m: l < LIVES - g.misses ? K.pink : '#3a5288', w: K.white }, W - 70 - l * 78, 70, 9, { anchor: 'center' });
    bold(String(g.pts), W - 60, 150, 40, K.gold, 'right');
    var low = timeLeft < 5 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(56, 196, W - 112, 22, K.line);
    game.draw.rect(60, 200, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 14, low ? K.pink : K.green);
  }

  function drawScene(flash) {
    drawPark();
    drawStatue(flash);
    drawKids();
    drawPathBalls(flash);
    drawGramps();
    drawFly();
  }

  // ── main loop ─────────────────────────────────────────────────────
  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(!!g.slide);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 15 });
      game.draw.rect(0, 0, W, 228, K.line);
      game.draw.rect(0, 0, W, 220, '#24386a');
      bold(GAME_TITLE, W / 2, 92 + Math.sin(t * 2.4) * 8, 92, K.gold);
      bold('HI-SCORE ' + (game.best || 0), W / 2, 180, 38, K.white);
      if (Math.floor(t * 1.8) % 2 === 0) bold('► 100円 投入 ◄', W / 2, 1850, 46, K.gold);
      else bold('INSERT COIN', W / 2, 1850, 40, K.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(false);
      game.draw.rect(90, 440, W - 180, 700, K.line, 0.92);
      game.draw.rect(100, 450, W - 200, 680, ok ? '#24386a' : '#4a2040', 0.95);
      bold(ok ? 'CLEAR' : 'GAME OVER', W / 2, 540, 96, ok ? K.gold : K.pink);
      bold(g.tiers.length + ' / ' + TIERS, W / 2, 660, 64, K.white);
      bold('PERFECT ' + g.perfects, W / 2, 750, 44, K.gold);
      bold('NICE ' + g.nices, W / 2, 815, 44, K.green);
      bold('COMBO x' + g.maxCombo, W / 2, 880, 44, K.carrot);
      bold('SCORE ' + score, W / 2, 970, 56, K.white);
      bold('BEST ' + Math.max(bestAtStart, ok ? score : 0), W / 2, 1050, 42, K.gold);
      if (ok && score > bestAtStart && Math.floor(t * 4) % 2 === 0) bold('NEW RECORD', W / 2, 1110, 44, K.pink);
      if (Math.floor(t * 2) % 2 === 0) bold('TAP TO CONTINUE', W / 2, 1850, 42, K.white);
      return;
    }

    // ── PLAYING ──
    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (hitStop > 0) hitStop -= dt;
      else {
        if (!g.done) timeLeft -= dt;
        stepPark(dt, true);
        if (phase === 'play' && timeLeft <= 0) { timeLeft = 0; g.focus = topSurface(); finish(false, 'time'); }
      }
    } else if (phase === 'stop') {
      hitStop -= dt;
      if (hitStop <= 0) { phase = 'outro'; outro = 1.3; }
    } else if (phase === 'outro') {
      outro -= dt;
      stepSlide(dt);
      if (ok && Math.random() < dt * 7) game.fx.burst(game.random(100, W - 100), game.random(300, 1100), { color: Math.random() < 0.5 ? K.gold : K.pink, count: 14, speed: 380 });
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { tiers: g.tiers.length, perfect: g.perfects, nice: g.nices, maxCombo: g.maxCombo, missed: g.misses };
        if (ok) game.end.success(score, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawScene(phase === 'stop' || hitStop > 0);
    drawHud();
    if (phase === 'ready') bold(ready > 0.35 ? 'READY?' : 'GO!', W / 2, 820, 120, K.gold);
    if (phase === 'outro') {
      game.draw.rect(0, 560, W, 300, K.line, 0.85);
      bold(ok ? 'CLEAR' : 'GAME OVER', W / 2, 640, 100, ok ? K.gold : K.pink);
      bold('SCORE ' + score, W / 2, 745, 52, K.white);
      if (ok && score > bestAtStart) bold('NEW RECORD', W / 2, 815, 46, K.gold);
      else if (!ok) bold('あと' + (TIERS - g.tiers.length) + '段!', W / 2, 815, 52, K.white);
    }
  });

  game.onStart(function() {
    startMusic();
    state = S.ATTRACT;
    initGame();
    demo.t = 0;
  });
})(game);
