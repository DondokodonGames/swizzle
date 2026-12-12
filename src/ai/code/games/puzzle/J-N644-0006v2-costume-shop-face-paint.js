// J-N644-0006v2-costume-shop-face-paint.js
// ハロウィン前夜のフェイスペイント — ゆらゆら揺れるお客の子の顔に、お手本カードと同じ模様の線を指で一本ずつなぞって描き写す
// 操作: 顔の上の光る始点に指を置き、点線に沿って終点までなぞると1本描ける。線から大きく外れると絵の具がにじんでその線はふき取り。指を離しても続きの点から再開できる。子は少しずつ大きく揺れ、ときどきくしゃみ(目をぎゅっとつぶり赤い「!」が出たら0.75秒後)で顔がぶれる。ぶれる瞬間に描いているとにじむ(社内メモ。画面には出さない)
// 終わり: 模様の5本を描き終えればCLEAR。にじみ3回か15秒の時間切れでGAME OVER
// @mechanic: trace
// @theme: halloween_eve_face_paint
// 世界観: ハロウィン前夜の仮装用品店で、フェイスペイント係の店員が、そわそわ揺れてくしゃみもする客の子の顔に、お手本カードの模様の輪郭と目鼻の線を指でなぞって一本ずつ描き写していく
// 残るもの: 正誤(CLEAR/GAME OVER) + 描いた本数・PERFECT数・線の精度%・にじみ数のスコア
// スタイル: 90s 16bit
// @art-direction: light

var STYLE = { bg: ['#2b1b4a', '#4a2c6e'], main: ['#ff8c1a', '#7b3fbf', '#ffd9b8'], accent: ['#5dff9e', '#ff3b6b'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 背景3層(壁グラデ+棚の遠景+手前のカウンター)、暗い輪郭+ハイライトの大きなキャラ
  var ORANGE = STYLE.main[0], PURPLE = STYLE.main[1], SKIN = STYLE.main[2];
  var GUIDE = STYLE.accent[0], RED = STYLE.accent[1];
  var OUT = '#1a0f26', WHITE = '#fff8f0', GOLD = '#ffd84a';
  var P_PURPLE = '#6a2c91', P_INK = '#1a1028', P_PINK = '#ff5fa2', P_ORANGE = '#ff8c1a', P_GREEN = '#2fbf71';

  var GAME_TITLE = 'FACE PAINT';
  var TIME_LIMIT = 15;
  var NEEDED = 5;
  var MAX_MISS = 3;
  var START_R = 75, SMEAR_D = 95, PERFECT_DEV = 18;
  var TELE = 0.75, JERK_T = 0.35;
  var FX = W * 0.5, FY = Math.round(H * 0.5), HEAD_R = 300;
  var SNEEZES = [3.4, 7.4, 11.2];

  function buildStroke(pts, col) {
    var samples = [{ x: pts[0][0], y: pts[0][1], s: 0 }], s = 0;
    for (var i = 1; i < pts.length; i++) {
      var ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1];
      var L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 6));
      for (var k = 1; k <= n; k++) samples.push({ x: ax + (bx - ax) * k / n, y: ay + (by - ay) * k / n, s: s + L * k / n });
      s += L;
    }
    return { pts: pts, samples: samples, L: s, col: col };
  }
  var PATTERNS = [
    [ // ねこ
      buildStroke([[-235, -30], [-205, -225], [-110, -150], [0, -170], [110, -150], [205, -225], [235, -30]], P_PURPLE),
      buildStroke([[-190, 10], [-130, -45], [-60, -30]], P_INK),
      buildStroke([[190, 10], [130, -45], [60, -30]], P_INK),
      buildStroke([[-34, 40], [34, 40], [0, 82], [-34, 40]], P_PINK),
      buildStroke([[-70, 120], [-150, 110], [-235, 140]], P_INK)
    ],
    [ // 星のマスク
      buildStroke([[-235, 10], [-150, -95], [0, -55], [150, -95], [235, 10]], P_PURPLE),
      buildStroke([[-130, -200], [-65, -165], [0, -210], [65, -165], [130, -200]], P_INK),
      buildStroke([[0, 35], [26, 68], [0, 100], [-26, 68], [0, 35]], P_ORANGE),
      buildStroke([[-170, 95], [-205, 130], [-190, 180], [-145, 195]], P_GREEN),
      buildStroke([[175, 105], [201, 186], [132, 136], [218, 136], [149, 186], [175, 105]], P_ORANGE)
    ]
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var g = null;

  // ── スプライト(暗い輪郭+ハイライト) ──────────────────────────
  var EYE = [
    ['.ooooo.', 'owwwwwo', 'owhppwo', 'owpppwo', 'owpppwo', 'owwwwwo', '.ooooo.'],
    ['.......', '.......', '.......', 'ooooooo', '.ooooo.', '.......', '.......'],
    ['oo.....', '.ooo...', '...ooo.', '....ooo', '...ooo.', '.ooo...', 'oo.....'],
    ['.......', '..ooo..', '.o...o.', 'o.....o', '.......', '.......', '.......']
  ];
  var EYE_PAL = { o: OUT, w: '#ffffff', p: '#3b2a1a', h: '#ffffff' };
  var MOUTH = [
    ['o.......o', 'oo.....oo', '.ooooooo.', '..ommmo..'],
    ['..ooo..', '.ommmo.', '.ommmo.', '..ooo..'],
    ['..ooooo..', '.o.....o.', 'o.......o', '.........']
  ];
  var MOUTH_PAL = { o: OUT, m: '#ff6f8f' };
  var HAT = ['.......oo.......', '......oppo......', '......oppo......', '.....oppppo.....', '.....oppspo.....', '....oppppppo....', '....oppppppo....', '...obbbbbbbbo...', '.oooppppppppooo.', 'oppppppppppppppo', '.oooooooooooooo.'];
  var HAT_PAL = { o: OUT, p: PURPLE, s: GOLD, b: ORANGE };
  var PUMPKIN = ['....g....', '.ooooooo.', 'oOOOOOOOo', 'oOyOOOyOo', 'oOOOOOOOo', 'oOyyyyyOo', '.ooooooo.'];
  var PUMP_PAL = { g: '#3aa655', o: OUT, O: ORANGE, y: GOLD };
  var CAT = [
    ['k......k..', 'kk....kk..', 'kkkkkkkk..', 'kykkkkyk..', 'kkkkkkkk..', '.kkkkkk...', '.kkkkkkk.k', '.kkkkkkkkk', '.kk.kk.kk.'],
    ['k......k..', 'kk....kk..', 'kkkkkkkk..', 'kykkkkyk..', 'kkkkkkkk.k', '.kkkkkk.k.', '.kkkkkkkk.', '.kkkkkkk..', '.kk.kk.kk.']
  ];
  var CLERK = [
    ['.k......k.', '.kk.hh.kk.', '..hhhhhh..', '.hssssssh.', '.sesssses.', '.ssssssss.', '.sssmmsss.', '..ssssss..', '.aaaaaaaa.', 'aaaaaaaaaa', 'sa.aaaa.as', '..dd..dd..'],
    ['..........', '.k......k.', '.kk.hh.kk.', '..hhhhhh..', '.hssssssh.', '.sesssses.', '.ssssssss.', '.sssmmsss.', '.aaaaaaaa.', 'aaaaaaaaaa', 'sa.aaaa.as', '..dd..dd..'],
    ['sk......ks', 'skk.hh.kks', '.ahhhhhha.', '.hssssssh.', '.sesssses.', '.ssssssss.', '.ssmmmmss.', '..ssssss..', '.aaaaaaaa.', '.aaaaaaaa.', '..aaaaaa..', '..dd..dd..'],
    ['..........', '..........', '.k......k.', '.kk.hh.kk.', '..hhhhhh..', '.hssssssh.', '.sesssses.', '.sssmmsss.', '.ssmssmss.', 'aaaaaaaaaa', 'sa.aaaa.as', '..dd..dd..']
  ];
  var CLERK_PAL = { k: OUT, h: '#5a3825', s: SKIN, e: OUT, m: '#c94f6d', a: '#2fbf71', d: '#3b2a1a' };
  var ALERT = ['r.r..r.r', '.rrrrrr.', 'rrrwwrrr', '.rrwwrr.', '.rrwwrr.', 'rrrrrrrr', '.rrwwrr.', 'r.rrrr.r'];

  function txt(s, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(s, x + 4, y + 5, { size: sz, color: OUT, bold: true, align: a });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function initGame(pat) {
    var p = pat !== undefined ? pat : Math.floor(game.random(0, PATTERNS.length - 0.001));
    var sn = [];
    for (var i = 0; i < SNEEZES.length; i++) sn.push({ at: SNEEZES[i] + game.random(-0.3, 0.3), tele: false, go: false });
    g = {
      pat: p, strokes: PATTERNS[p], si: 0, prog: 0, devSum: 0, devN: 0, grades: [],
      tracing: false, pressing: false, finger: { x: FX, y: FY },
      ox: 0, oy: 0, playT: 0, sneezes: sn, teleT: 0, teleTick: 0, jerkT: 0, jerkDir: 1, dodged: false,
      done: 0, perfects: 0, misses: 0, combo: 0, score: 0, accSum: 0, paintTick: 0,
      timeLeft: TIME_LIMIT, ready: 0.8, hitStop: 0, hit: null, wipeT: 0, hintT: 1.2,
      finished: false, ok: false, endWait: 0, bestAtStart: game.best || 0, mood: 0, moodT: 0, fast: false, sparkles: []
    };
  }

  function cur() { return g.strokes[Math.min(g.si, g.strokes.length - 1)]; }
  function toScreen(lx, ly) { return [FX + g.ox + lx, FY + g.oy + ly]; }
  function pointAt(st, s) {
    var sm = st.samples, best = sm[0];
    for (var i = 0; i < sm.length; i++) { if (sm[i].s <= s) best = sm[i]; else break; }
    return best;
  }
  function resumeScreen() { var p = pointAt(cur(), g.prog); return toScreen(p.x, p.y); }

  // ── 共通ロジック(本番の指とATTRACTのゴーストが同じ関数を通る) ───────
  function pressAt(x, y) {
    g.pressing = true;
    g.finger = { x: x, y: y };
    var r = resumeScreen();
    if (Math.hypot(x - r[0], y - r[1]) < START_R) {
      g.tracing = true;
      game.audio.tone(660, 0.06, { wave: 'triangle', volume: 0.08 });
      return true;
    }
    return false;
  }

  // 戻り値: '' / 'done' 1本描き終えた / 'smear' にじんだ
  function traceMove(x, y) {
    g.finger = { x: x, y: y };
    if (!g.tracing) {
      if (!g.pressing) return '';
      var r = resumeScreen();
      if (Math.hypot(x - r[0], y - r[1]) < START_R * 0.7) { g.tracing = true; game.audio.tone(660, 0.05, { wave: 'triangle', volume: 0.07 }); }
      else return '';
    }
    var st = cur();
    var best = 1e9, bestS = g.prog;
    for (var i = 0; i < st.samples.length; i++) {
      var sm = st.samples[i];
      if (sm.s < g.prog - 40 || sm.s > g.prog + 130) continue;
      var p = toScreen(sm.x, sm.y);
      var d = Math.hypot(x - p[0], y - p[1]);
      if (d < best) { best = d; bestS = sm.s; }
    }
    if (best > SMEAR_D) { smear(x, y); return 'smear'; }
    if (bestS > g.prog) {
      g.paintTick += bestS - g.prog;
      g.prog = bestS;
      g.devSum += best; g.devN++;
      if (g.paintTick > 45) { g.paintTick = 0; game.audio.tone(440 + g.prog * 0.8, 0.03, { wave: 'triangle', volume: 0.05 }); }
    }
    if (g.prog >= st.L - 10) { strokeDone(); return 'done'; }
    return '';
  }

  function strokeDone() {
    var st = cur();
    var avg = g.devN ? g.devSum / g.devN : 0;
    var perfect = avg <= PERFECT_DEV;
    g.grades[g.si] = perfect ? 2 : 1;
    g.accSum += Math.max(0, 1 - avg / 60);
    g.done++;
    g.combo = perfect ? g.combo + 1 : 0;
    if (perfect) g.perfects++;
    g.score += (perfect ? 300 : 160) + g.combo * 40;
    var e = st.pts[st.pts.length - 1], ep = toScreen(e[0], e[1]);
    game.feedback.good(ep[0], ep[1] - 40, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? GOLD : GUIDE, count: perfect ? 16 : 10 });
    for (var k = 0; k < 6; k++) g.sparkles.push({ lx: e[0] + game.random(-60, 60), ly: e[1] + game.random(-60, 60), t: 0.6 });
    g.mood = 1; g.moodT = 0.6;
    g.si++; g.prog = 0; g.devSum = 0; g.devN = 0; g.tracing = false;
    if (g.done === 3) {
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(g.done + ' / ' + NEEDED, 165, 560, { color: GOLD, size: 64 });
    }
    if (g.si >= g.strokes.length) finish(true);
  }

  function smear(x, y) {
    if (g.hitStop > 0 || g.finished) return;
    g.misses++;
    g.combo = 0;
    g.hitStop = 0.45;
    g.hit = { x: x, y: y, si: g.si };
    g.tracing = false;
    g.dodged = false;
    g.mood = 2; g.moodT = 1.0;
    game.audio.play('se_break', 0.25);
    game.feedback.bad(x, y, { text: 'MISS', shake: 8 });
  }

  function afterSmear() {
    g.hit = null;
    g.prog = 0; g.devSum = 0; g.devN = 0;
    g.wipeT = 0.35;
    if (g.misses >= MAX_MISS) finish(false);
  }

  function finish(win) {
    if (g.finished) return;
    g.finished = true; g.ok = win; g.tracing = false;
    if (win) g.score += Math.round(g.timeLeft * 40);
    if (state !== S.PLAYING) return;
    g.endWait = 2.6;
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      game.fx.burst(FX, FY - 100, { color: GOLD, count: 40, speed: 600 });
      game.fx.burst(FX, FY - 100, { color: ORANGE, count: 30, speed: 420 });
      game.fx.flash(GOLD, 0.25);
    } else {
      game.audio.play('se_failure', 0.6);
    }
  }

  function animate(dt) {
    for (var i = g.sparkles.length - 1; i >= 0; i--) { g.sparkles[i].t -= dt; if (g.sparkles[i].t <= 0) g.sparkles.splice(i, 1); }
    if (g.wipeT > 0) g.wipeT -= dt;
    if (g.moodT > 0) { g.moodT -= dt; if (g.moodT <= 0) g.mood = 0; }
  }

  function step(dt, live) {
    animate(dt);
    if (g.finished) return;
    if (g.hitStop > 0) {
      g.hitStop -= dt;
      if (g.hitStop <= 0) { g.hitStop = 0; afterSmear(); }
      return;
    }
    if (g.ready > 0) {
      g.ready -= dt;
      if (g.ready <= 0) game.audio.play('se_jump', 0.3);
      return;
    }
    g.playT += dt;
    if (g.hintT > 0) g.hintT -= dt;
    // そわそわ揺れ(だんだん大きく)
    var amp = 14 + 2.2 * g.playT;
    g.ox = Math.sin(g.playT * 1.3) * amp;
    g.oy = Math.sin(g.playT * 0.9 + 1) * 8;
    // くしゃみ: 0.75秒前から目をつぶり赤い「!」+上がっていく予告音 → 顔がぶれる
    for (var i = 0; i < g.sneezes.length; i++) {
      var sz = g.sneezes[i];
      if (!sz.tele && g.playT >= sz.at - TELE) { sz.tele = true; g.teleT = TELE; g.teleTick = 0; }
      if (!sz.go && g.playT >= sz.at) {
        sz.go = true;
        g.jerkT = JERK_T; g.jerkDir = i % 2 ? -1 : 1; g.dodged = true; g.teleT = 0;
        game.audio.tone(900, 0.18, { wave: 'square', volume: 0.08, slide: -700 });
      }
    }
    if (g.teleT > 0) {
      g.teleT -= dt;
      g.teleTick -= dt;
      if (g.teleTick <= 0) { g.teleTick = 0.25; game.audio.tone(300 + (TELE - g.teleT) * 500, 0.08, { wave: 'square', volume: 0.06 }); }
    }
    if (g.jerkT > 0) {
      g.jerkT -= dt;
      var k = Math.sin(Math.max(0, 1 - g.jerkT / JERK_T) * Math.PI);
      g.ox += g.jerkDir * 90 * k;
      g.oy -= 50 * k;
      if (g.tracing) { smear(g.finger.x, g.finger.y); return; }
      if (g.jerkT <= 0 && g.dodged && live) {
        g.dodged = false;
        g.score += 50;
        game.audio.play('se_coin', 0.3);
        game.fx.popup('NICE', FX + 260, FY - 300, { color: GUIDE, size: 56 });
      }
    }
    if (g.tracing && g.pressing) {
      traceMove(g.finger.x, g.finger.y);
      if (g.hitStop > 0 || g.finished) return;
    }
    if (!live) return;
    g.timeLeft -= dt;
    if (!g.fast && g.timeLeft < 4) { g.fast = true; startMusic(180); }
    if (g.timeLeft <= 0) {
      g.timeLeft = 0;
      game.feedback.bad(W / 2, 196, { text: 'TIME UP', shake: 8 });
      finish(false);
    }
  }

  // ── 描画 ───────────────────────────────────────────────
  function drawBg() {
    var t = game.time.elapsed;
    // 層1: 店の壁(夕暮れの紫)
    if (game.draw.hasImage && game.draw.hasImage('scene')) {
      game.draw.image('scene', 0, 0, W, H);
    } else {
      game.draw.gradient(0, H, [[0, '#1d1236'], [0.35, STYLE.bg[0]], [0.7, STYLE.bg[1]], [1, '#22143a']]);
      // 層2: 衣装棚のシルエット(帽子・マント・ちょうちん)
      for (var s = 0; s < 3; s++) {
        var sy = 300 + s * 330;
        game.draw.rect(0, sy, W, 16, '#1a0f2e');
        for (var k = 0; k < 6; k++) {
          var sx = 70 + k * 190 + (s % 2) * 80;
          if ((k + s) % 3 === 0) game.draw.sprite(PUMPKIN, PUMP_PAL, sx, sy - 40, 9, { anchor: 'center', alpha: 0.55 + 0.25 * Math.sin(t * 3 + k + s) });
          else if ((k + s) % 3 === 1) { game.draw.rect(sx - 40, sy - 90, 80, 74, '#3a2260'); game.draw.rect(sx - 52, sy - 22, 104, 8, '#3a2260'); }
          else { game.draw.rect(sx - 30, sy - 120, 60, 104, '#2e1a4e'); game.draw.rect(sx - 4, sy - 132, 8, 14, '#3a2260'); }
        }
      }
    }
    // ちょうちんの飾り紐(ゆれる)
    for (var l = 0; l < 7; l++) {
      var lx = 80 + l * 155, ly = 255 + Math.sin(t * 2 + l) * 8;
      game.draw.circle(lx, ly, 18, l % 2 ? ORANGE : PURPLE);
      game.draw.circle(lx - 5, ly - 6, 5, WHITE, 0.6);
    }
  }

  function drawKid() {
    var t = game.time.elapsed;
    var cx = FX + g.ox, cy = FY + g.oy;
    // マントの肩
    game.draw.circle(cx - 170, cy + 380, 150, OUT);
    game.draw.circle(cx + 170, cy + 380, 150, OUT);
    game.draw.rect(cx - 320, cy + 380, 640, 200, OUT);
    game.draw.circle(cx - 170, cy + 380, 142, PURPLE);
    game.draw.circle(cx + 170, cy + 380, 142, PURPLE);
    game.draw.rect(cx - 312, cy + 380, 624, 200, PURPLE);
    game.draw.rect(cx - 60, cy + 270, 120, 80, ORANGE);
    // 耳と顔(輪郭→肌→ハイライト)
    game.draw.circle(cx - HEAD_R + 6, cy + 10, 56, OUT);
    game.draw.circle(cx + HEAD_R - 6, cy + 10, 56, OUT);
    game.draw.circle(cx - HEAD_R + 6, cy + 10, 48, SKIN);
    game.draw.circle(cx + HEAD_R - 6, cy + 10, 48, SKIN);
    game.draw.circle(cx, cy, HEAD_R + 8, OUT);
    game.draw.circle(cx, cy, HEAD_R, SKIN);
    game.draw.circle(cx - 110, cy - 150, 70, '#ffffff', 0.18);
    // 前髪
    for (var h = -4; h <= 4; h++) game.draw.circle(cx + h * 62, cy - 292 + Math.abs(h) * 16, 60, '#5a3825');
    game.draw.circle(cx - 80, cy - 300, 20, '#8a5a3a');
    // 魔女の帽子
    game.draw.sprite(HAT, HAT_PAL, cx, cy - 400 + Math.sin(t * 2) * 4, 18, { anchor: 'center' });
    // ほっぺ
    game.draw.circle(cx - 165, cy + 70, 40, '#ff8fa8', 0.45);
    game.draw.circle(cx + 165, cy + 70, 40, '#ff8fa8', 0.45);
    // 目と口(表情)
    var tele = g.teleT > 0 || g.jerkT > 0;
    var ef;
    if (tele) ef = 2;
    else if ((g.finished && g.ok) || g.mood === 1) ef = 3;
    else ef = Math.floor(t * 1.2) % 5 === 0 && (t * 1.2) % 1 < 0.15 ? 1 : 0;
    game.draw.sprite(EYE[ef], EYE_PAL, cx - 105, cy - 15, 10, { anchor: 'center' });
    game.draw.sprite(EYE[ef], EYE_PAL, cx + 105, cy - 15, 10, { anchor: 'center', flipX: true });
    var mf = g.jerkT > 0 || g.teleT > 0 ? 1 : ((g.finished && !g.ok) || g.mood === 2 ? 2 : 0);
    game.draw.sprite(MOUTH[mf], MOUTH_PAL, cx, cy + 160, 10, { anchor: 'center' });
    // 鼻(くしゃみの前はむずむず動く)
    var wig = tele ? Math.sin(t * 40) * 6 : 0;
    game.draw.circle(cx + wig, cy + 52, 16, '#f0b890');
    if (g.teleT > 0 && Math.floor(t * 10) % 2 === 0) game.draw.sprite(ALERT, { r: RED, w: WHITE }, cx + 250, cy - 290, 13, { anchor: 'center' });
  }

  function drawPoly(pts, upto, col, w, ox, oy, sc) {
    var acc = 0;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      var L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (acc >= upto) break;
      var k = Math.min(1, (upto - acc) / L);
      var ex = a[0] + (b[0] - a[0]) * k, ey = a[1] + (b[1] - a[1]) * k;
      game.draw.line(ox + a[0] * sc, oy + a[1] * sc, ox + ex * sc, oy + ey * sc, col, w);
      acc += L;
    }
  }

  function drawPaint() {
    var t = game.time.elapsed;
    var ox = FX + g.ox, oy = FY + g.oy;
    var strokes = g.strokes;
    // 描き終えた線(輪郭→色→ハイライト)と、描きかけの線
    for (var i = 0; i < strokes.length; i++) {
      var st = strokes[i];
      var upto = i < g.si ? st.L : (i === g.si ? g.prog : 0);
      if (upto <= 0) continue;
      drawPoly(st.pts, upto, OUT, 22, ox, oy, 1);
      drawPoly(st.pts, upto, st.col, 14, ox, oy, 1);
      drawPoly(st.pts, upto, 'rgba(255,255,255,0.35)', 4, ox - 3, oy - 3, 1);
    }
    // お手本の点線(今の線ははっきり、先の線はうっすら)
    if (!g.finished) {
      for (var j = g.si; j < strokes.length; j++) {
        var sj = strokes[j], now = j === g.si;
        for (var k = 0; k < sj.samples.length; k += 4) {
          var sm = sj.samples[k];
          if (now && sm.s < g.prog) continue;
          game.draw.circle(ox + sm.x, oy + sm.y, now ? 7 : 5, now ? WHITE : '#ffffff', now ? 0.85 : 0.22);
        }
      }
      // 再開点(光る輪+向きの矢印)
      if (g.si < strokes.length && g.hitStop <= 0) {
        var c = cur(), p = pointAt(c, g.prog), q = pointAt(c, g.prog + 40);
        var pulse = 0.5 + 0.5 * Math.sin(t * 8);
        game.draw.circle(ox + p.x, oy + p.y, 30 + pulse * 10, GUIDE, 0.35);
        game.draw.circle(ox + p.x, oy + p.y, 16, GUIDE);
        game.draw.circle(ox + p.x, oy + p.y, 8, WHITE);
        if (!g.tracing) game.draw.line(ox + p.x, oy + p.y, ox + q.x + (q.x - p.x) * 0.6, oy + q.y + (q.y - p.y) * 0.6, GUIDE, 8);
      }
    }
    for (var s = 0; s < g.sparkles.length; s++) {
      var sp = g.sparkles[s];
      var sz = 10 * sp.t / 0.6;
      game.draw.rect(ox + sp.lx - sz, oy + sp.ly - 2, sz * 2, 4, GOLD);
      game.draw.rect(ox + sp.lx - 2, oy + sp.ly - sz, 4, sz * 2, GOLD);
    }
    // にじみ: 指先の絵の具を白く光らせて拡大
    if (g.hit && g.hitStop > 0) {
      var kk = 1 + (0.45 - g.hitStop) * 1.6;
      var on = Math.floor(t * 14) % 2 === 0;
      game.draw.circle(g.hit.x, g.hit.y, 70 * kk, on ? WHITE : RED, 0.85);
      game.draw.circle(g.hit.x, g.hit.y, 46 * kk, strokes[g.hit.si] ? strokes[g.hit.si].col : P_INK, 0.8);
      for (var d = 0; d < 6; d++) {
        var a = d / 6 * Math.PI * 2;
        game.draw.circle(g.hit.x + Math.cos(a) * 70 * kk, g.hit.y + Math.sin(a) * 70 * kk, 16, RED);
      }
    }
    // スポンジでふき取り
    if (g.wipeT > 0) {
      var wx = FX - 300 + (1 - g.wipeT / 0.35) * 600;
      game.draw.rect(wx - 60, FY + g.oy - 80, 120, 90, GOLD);
      game.draw.rect(wx - 60, FY + g.oy - 80, 120, 16, '#fff2a0');
    }
  }

  function drawCard() {
    var t = game.time.elapsed;
    var cx = 165, cy = Math.round(H * 0.205);
    game.draw.rect(28, 262, 274, 266, OUT);
    game.draw.rect(36, 270, 258, 250, '#fff3d6');
    game.draw.rect(36, 270, 258, 14, '#ffffff');
    game.draw.circle(cx, cy, 102, OUT);
    game.draw.circle(cx, cy, 96, SKIN);
    var sc = 0.31;
    for (var i = 0; i < g.strokes.length; i++) {
      var st = g.strokes[i];
      var curr = i === g.si && !g.finished;
      var col = curr && Math.floor(t * 4) % 2 === 0 ? WHITE : st.col;
      drawPoly(st.pts, st.L, curr ? RED : OUT, curr ? 11 : 8, cx, cy, sc);
      drawPoly(st.pts, st.L, col, 5, cx, cy, sc);
    }
  }

  function drawThumb() {
    var t = game.time.elapsed;
    var ty = Math.round(H * 0.75);
    game.draw.gradient(ty, H, [[0, '#8a4f2a'], [0.08, '#6b3a1e'], [1, '#3a1f10']]);
    game.draw.rect(0, ty, W, 10, '#c88a50');
    // 絵の具のつぼ(進捗)
    var cols = [P_PURPLE, P_INK, P_PINK, P_ORANGE, P_GREEN];
    for (var i = 0; i < NEEDED; i++) {
      var px = 340 + i * 105, py = H * 0.80;
      var got = g.grades[i];
      game.draw.rect(px - 38, py - 36, 76, 76, OUT);
      game.draw.rect(px - 32, py - 30, 64, 64, got ? (g.strokes[i] ? g.strokes[i].col : cols[i]) : '#5a4a6a');
      game.draw.rect(px - 32, py - 30, 64, 10, '#ffffff', got ? 0.5 : 0.15);
      if (got === 2) game.draw.rect(px - 8, py - 62, 16, 16, GOLD);
    }
    var f;
    if (g.finished && state !== S.ATTRACT) f = g.ok ? 2 : 3;
    else if (g.mood === 2) f = 3;
    else f = Math.floor(t * 2) % 2;
    var jump = g.finished && g.ok ? Math.abs(Math.sin(t * 8)) * 30 : 0;
    game.draw.sprite(CLERK[f], CLERK_PAL, W * 0.12, H * 0.86 - jump, 13, { anchor: 'center' });
    game.draw.sprite(CAT[Math.floor(t * 2.5) % 2], { k: '#120a1c', y: GOLD }, W * 0.9, H * 0.86 + Math.sin(t * 1.5) * 3, 12, { anchor: 'center' });
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, OUT, 0.55);
    txt(g.done + ' / ' + NEEDED, 50, 84, 64, GOLD, 'left');
    txt('SCORE ' + g.score, W * 0.56, 84, 40, WHITE);
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 80 - m * 66, used = m < g.misses;
      game.draw.circle(mx, 86, 24, OUT);
      game.draw.circle(mx, 86, 18, used ? RED : '#5a4a6a');
    }
    var low = g.timeLeft < 4 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(46, 180, W - 92, 30, OUT);
    game.draw.rect(52, 186, (W - 104) * Math.max(0, g.timeLeft / TIME_LIMIT), 18, low ? RED : ORANGE);
    game.draw.rect(52, 186, (W - 104) * Math.max(0, g.timeLeft / TIME_LIMIT), 5, '#ffffff', 0.4);
  }

  function drawPanel() {
    var t = game.time.elapsed;
    var py = H * 0.3;
    game.draw.rect(74, py - 6, W - 148, 652, OUT);
    game.draw.rect(80, py, W - 160, 640, '#3a2260');
    game.draw.rect(80, py, W - 160, 18, '#5a3a88');
    var acc = g.done > 0 ? Math.round(g.accSum / g.done * 100) : 0;
    if (g.ok) txt('CLEAR', W / 2, py + 100 + Math.sin(t * 6) * 6, 128, GOLD);
    else txt('GAME OVER', W / 2, py + 100, 104, RED);
    txt('SCORE ' + g.score, W / 2, py + 230, 64, WHITE);
    txt(g.done + ' / ' + NEEDED + '   PERFECT ' + g.perfects, W / 2, py + 320, 44, GUIDE);
    txt(acc + '%   MISS ' + g.misses, W / 2, py + 390, 44, ORANGE);
    if (!g.ok) txt('あと' + Math.max(1, NEEDED - g.done) + '本!', W / 2, py + 480, 60, GOLD);
    if (g.ok && g.score > g.bestAtStart) {
      if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, py + 570, 58, GOLD);
    } else {
      txt('BEST ' + Math.max(g.bestAtStart, g.ok ? g.score : 0), W / 2, py + 575, 44, WHITE);
    }
  }

  function drawBrush() {
    if (!g.pressing || state !== S.PLAYING) return;
    var f = g.finger;
    game.draw.line(f.x + 14, f.y + 14, f.x + 90, f.y + 90, '#8a5a3a', 12);
    game.draw.circle(f.x + 6, f.y + 6, 12, g.si < g.strokes.length ? cur().col : P_INK);
  }

  function drawScanlines() {
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.12);
  }

  function drawScene() {
    drawBg();
    drawKid();
    drawPaint();
    drawThumb();
    drawCard();
  }

  // ── ATTRACTデモ(左の目じりを1本きれいに描く → 右の目じりを描いている最中にくしゃみでにじむ) ──
  var DEMO_CYC = 5.2;
  var demo = { t: 0, gx: W * 0.7, gy: H * 0.6, press: false, s: 0, phase: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) {
      initGame(0);
      g.ready = 0;
      g.si = 1; g.grades[0] = 2; g.done = 1;
      g.sneezes = [{ at: 2.95, tele: false, go: false }];
      demo.phase = 0;
    }
    demo.press = false;
    if (cyc < 0.5 || (cyc >= 0.95 && cyc < 1.6)) {
      var r = resumeScreen();
      demo.gx += (r[0] - demo.gx) * Math.min(1, dt * 8);
      demo.gy += (r[1] - demo.gy) * Math.min(1, dt * 8);
      if (g.pressing) { g.pressing = false; g.tracing = false; }
    } else if ((cyc >= 0.5 && cyc < 0.95) || cyc >= 1.6) {
      var speed = cyc < 0.95 ? 380 : 90;
      var due = (demo.phase === 0 && cyc < 0.95) || (demo.phase === 1 && cyc >= 1.6);
      if (!g.pressing && g.hitStop <= 0 && !g.hit && due) {
        var r2 = resumeScreen();
        demo.gx = r2[0]; demo.gy = r2[1]; demo.s = g.prog;
        pressAt(demo.gx, demo.gy);
        demo.phase++;
      }
      if (g.tracing) {
        demo.s += speed * dt;
        var p = pointAt(cur(), demo.s);
        var sp = toScreen(p.x, p.y);
        demo.gx = sp[0]; demo.gy = sp[1];
        g.finger = { x: demo.gx, y: demo.gy };
        demo.press = true;
      } else if (g.pressing && g.hitStop <= 0) {
        g.pressing = false;
      }
    }
    step(dt, false);
  }

  function startMusic(tempo) {
    game.audio.melody([
      ['E5', 0.5], ['G5', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['F#5', 1],
      ['D5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5], ['D5', 0.5], ['E5', 1],
      ['B4', 0.5], ['E5', 0.5], ['G5', 0.5], ['B5', 0.5], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5],
      ['G5', 0.5], ['E5', 0.5], ['D#5', 0.5], ['F#5', 0.5], ['E5', 1.5], ['R', 0.5]
    ], {
      tempo: tempo || 140, wave: 'square', volume: 0.045, loop: true,
      bass: [['E3', 1], ['B2', 1], ['E3', 1], ['B2', 1], ['D3', 1], ['A2', 1], ['D3', 1], ['A2', 1],
        ['C3', 1], ['G2', 1], ['A2', 1], ['B2', 1], ['E3', 1], ['B2', 1], ['E3', 2]]
    });
  }

  // ── 入力 ───────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame();
      startMusic(140);
      return;
    }
    if (state === S.RESULT) {
      game.audio.play('se_tap', 0.3);
      state = S.ATTRACT;
      initGame(0);
      demo.t = 0;
      return;
    }
  });

  game.onPress(function(x, y) {
    if (state !== S.PLAYING) return;
    if (g.finished || g.ready > 0 || g.hitStop > 0) { game.audio.play('se_tap', 0.06); return; }
    if (pressAt(x, y)) {
      game.fx.burst(x, y, { color: cur().col, count: 6, speed: 140 });
    } else {
      game.audio.play('se_tap', 0.12);
      game.fx.burst(x, y, { color: WHITE, count: 3, speed: 90 });
    }
  });

  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !g.pressing) return;
    if (g.finished || g.hitStop > 0 || g.ready > 0) return;
    var r = traceMove(x, y);
    if (r === 'done') game.fx.burst(x, y, { color: GOLD, count: 8, speed: 220 });
  });

  game.onRelease(function(x, y) {
    if (state !== S.PLAYING) return;
    if (g.tracing && !g.finished) game.audio.tone(392, 0.05, { wave: 'triangle', volume: 0.05 });
    g.pressing = false;
    g.tracing = false;
  });

  // ── メインループ(1本だけ) ───────────────────────────────
  game.onUpdate(function(dt) {
    if (!g) initGame(0);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      var bob = Math.sin(game.time.elapsed * 2) * 8;
      txt(GAME_TITLE, W / 2 + 120, 90 + bob, 100, ORANGE);
      txt('HI-SCORE ' + (game.best || 0), W / 2 + 120, 196, 38, WHITE);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.955, 50, GOLD);
      else txt('TAP TO START', W / 2, H * 0.955, 46, WHITE);
      drawScanlines();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawPanel();
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.955, 44, WHITE);
      drawScanlines();
      return;
    }

    // PLAYING
    if (g.finished) {
      animate(dt);
      g.endWait -= dt;
      if (g.endWait <= 0) {
        state = S.RESULT;
        var acc = g.done > 0 ? Math.round(g.accSum / g.done * 100) : 0;
        var stats = { strokes: g.done, perfect: g.perfects, accuracy: acc, smears: g.misses };
        if (g.ok) game.end.success(g.score, stats);
        else game.end.failure(stats);
      }
    } else {
      step(dt, true);
    }

    drawScene();
    drawHud();
    drawBrush();
    // 開始時のお手本: 最初の線の始点に手を一度だけ置いて見せる
    if (g.ready <= 0 && g.hintT > 0 && g.done === 0 && !g.tracing && !g.finished) {
      var r = resumeScreen();
      game.draw.hand(r[0], r[1], { press: true, scale: 13, alpha: 0.65 });
    }
    if (g.ready > 0) txt(g.ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.36, 130, GOLD);
    if (g.finished && g.endWait > 2.0) txt(g.ok ? 'FINISH' : (g.timeLeft <= 0 ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.36, 110, g.ok ? GOLD : RED);
    if (g.finished && g.endWait <= 2.0) drawPanel();
    drawScanlines();
  });

  game.onStart(function() {
    startMusic(140);
    state = S.ATTRACT;
    initGame(0);
    demo.t = 0;
  });
})(game);
