// K-X-0030v3-moon-wheat-light-sling.js
// 月夜の麦畑ひかり返し — 拍ごとに一段ずつ光の粒を飲んで迫る影の綿雲を数えながらゴムを引き絞り、手前の金の輪に重なる拍の頭で放して光の球を返す。伴奏が抜ける小節も拍を保つ
// 操作: 画面のどこでも押して下へ引くとゴムが伸びる(十分引くと二股が光ってきしむ音)。引いたまま左右へずらすと狙いが反対側へ動く(地面の照準の輪と点線)。影の綿雲は麦畑の奥から拍ごとに一段ずつ近づき(足もとの光の粒を1つずつ飲む)、4拍目の頭で手前の金の輪に重なる。その瞬間に照準を綿雲に合わせて指を離す(拍の頭からのずれでPERFECT/GOOD)。早離し・狙い違い・引きが足りない・見送りはMISS(綿雲が麦畑へ流れ込み、月明かりが一つ減る)。輪から半拍以上離れた空撃ちは罰なし。4小節目と7小節目は伴奏が抜けて月が雲に隠れ、綿雲は段を踏まずに滑ってくる(1拍前に下がる笛の音と雲で予告)ので、数えた拍で放す
// 終わり: 108BPM・前奏1小節+7小節(約18秒・綿雲16個)を見回り終えればCLEAR(判定点+連続+伴奏の抜けた小節は倍点+残りの月明かり)。MISS4回で月明かりが消えてGAME OVER
// @mechanic: slingshot
// @theme: moonlit_wheat_light_sling_break
// 世界観: 月夜の麦畑で、見回りの少年が杭に据えたおもちゃのゴム投てき器を引き絞り、拍ごとに漂い寄る影の綿雲へ光の球を返して、ほどけた綿雲を蛍の光に変えていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・返せた綿雲の数・PERFECT/GOOD/MISS数・最大連続・残りの月明かり
// スタイル: 70s VECTOR
// @art-direction: light
var STYLE = { bg: ['#000000', '#03140c'], main: ['#7dffb0', '#ffe27a', '#b4a8ff'], accent: ['#ff5a7a', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s VECTOR: 黒地に発光する線画だけ。太い半透明線+細い明線の重ね描きで光らせ、面は塗らない
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], wheat: STYLE.main[0], gold: STYLE.main[1], puff: STYLE.main[2],
    red: STYLE.accent[0], white: STYLE.accent[1], dim: '#2a6a48', mid: '#4aa878', ink: '#000000'
  };

  var TITLE = 'MOON SLING';
  var BPM = 108;
  var SPB = 60 / BPM;               // 1拍 約0.556秒
  var BAR = SPB * 4;
  var LEAD = 0.06;
  var END_BEAT = 32;                // 前奏1小節 + 7小節
  var TIME_LIMIT = 18;              // 32拍 = 17.8秒。放置でも READY 0.8 + 17.8 + 余韻 1.6 = 20.2秒
  var PERF = 0.075, GOOD = 0.15;    // 拍の頭からのずれ(秒)
  var NEAR = 0.5 * SPB;             // これより遠い放しは空撃ち(罰なし)
  var MISS_MAX = 4;
  var HIT_STOP = 0.35, OUTRO = 1.6;
  var TAUT = 0.6, PULL_FULL = 190, AIM_SPAN = 260, AIM_TOL = 0.27;
  var BREAK_BARS = { 3: true, 6: true };
  var CX = W / 2, HY = Math.round(H * 0.27), PERSP = 760, SPREAD = 520, CURV = 40;
  var DEP = [4.2, 2.8, 2.0, 1.45, 1.0];   // 綿雲が拍ごとに踏む5段(最後=金の輪)
  var FORK_X = 540, FORK_BASE = 1800, CROTCH_Y = 1610, TIP_Y = 1470, TIP_L = 448, TIP_R = 632, POUCH_Y = 1530;
  var BOY_X = 205, BOY_Y = 1650;
  // [金の輪に重なる拍, 横位置u]
  var CHART = [[4, 0], [6, 0], [8, -0.4], [10, 0.4], [12, 0.3], [14, -0.3], [16, -0.6], [18, 0.2], [19, 0.6],
    [21, -0.4], [22, 0], [24, -0.2], [26, 0.5], [27, 0.1], [29, -0.5], [30, 0]];
  var TOTAL = CHART.length;
  var DEMO_CHART = [[4, -0.35], [6, 0.4]];

  // 伴奏(オリジナル): 月夜の見回り歌。音の抜ける小節は何も鳴らさない
  var MEL = [
    [['A4', 1], ['R', 0.5], ['C5', 0.5], ['E5', 1], ['D5', 1]],
    [['C5', 0.5], ['D5', 0.5], ['E5', 1], ['G5', 1], ['E5', 1]],
    [['D5', 1], ['R', 0.5], ['E5', 0.5], ['C5', 1], ['A4', 1]],
    [['G4', 0.5], ['A4', 0.5], ['C5', 1], ['A4', 2]]
  ];
  var BASS = [
    [['A2', 1], ['E3', 1], ['A2', 1], ['E3', 1]],
    [['F2', 1], ['C3', 1], ['G2', 1], ['E3', 1]]
  ];
  var TICK = [['E6', 0.1], ['R', 0.9], ['A5', 0.1], ['R', 0.9], ['A5', 0.1], ['R', 0.9], ['A5', 0.1], ['R', 0.9]];

  // 見回りの少年(線画風の中抜きドット)
  var BOY_HEAD = ['...yyyyyy...', '..y......y..', '.yyyyyyyyyy.', '..g......g..', '..g.w..w.g..', '..g......g..', '..g..gg..g..', '...gggggg...'];
  var BOY_IDLE = BOY_HEAD.concat(['..gg....gg..', '.g.g....g.g.', '.g.g....g.go', '...g....g.oo', '...gggggg...', '...g....g...', '...g....g...', '..gg....gg..']);
  var BOY_STEP = BOY_HEAD.concat(['..gg....gg..', '.g.g....g.g.', '.g.g....g.go', '...g....g.oo', '...gggggg...', '..g......g..', '..g......g..', '.gg......gg.']);
  var BOY_PULL = BOY_HEAD.concat(['..gg....gggg', '.g.g....g...', '.g.g....g...', '...g....g...', '...gggggg...', '...g....g...', '...g....g...', '..gg....gg..']);
  var BOY_JOY = ['g..yyyyyy..g', 'g.y......y.g', '.yyyyyyyyyy.', 'g.g......g.g', '.gg.w..w.gg.', '..g......g..', '..g.g..g.g..', '...gggggg...', '...g....g...', '...g....g...', '...g....g...', '...g....g...', '...gggggg...', '..g......g..', '..g......g..', '.gg......gg.'];
  var BOY_SAD = ['............', '...yyyyyy...', '..y......y..', '.yyyyyyyyyy.', '..g......g..', '..g.ww.ww.g.', '..g......g..', '..g.gggg.g..', '...gggggg...', '..gg....gg..', '.g.g....g.g.', '.g.g....g.g.', '...gggggg...', '...g....g...', '...g....g...', '..gg....gg..'];
  var BOY_PAL = { y: C.gold, g: C.wheat, w: C.white, o: C.gold };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, beatN, schedBar, readyT, beatPulse, cueT, puffs, shots, flies, hazes;
  var held, px0, py0, pullX, pullY, drawAmt, aimU, tautOn, slackT, reloadT;
  var over, won, outroT, score, perfects, goods, misses, combo, maxCombo, prevBest, returned, milestone;
  var judgeW, judgeC, judgeT, joyT, sadT;

  function barOf(n) { return Math.floor(n / 4); }
  function isBreakBar(b) { return !!BREAK_BARS[b]; }
  function inBreak() { return running && isBreakBar(barOf(Math.floor(Math.max(0, songT) / SPB))); }
  function lightsLeft() { return Math.max(0, MISS_MAX - misses); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = demoMode;
    songT = demoMode ? 0.5 * SPB : -LEAD;
    beatN = demoMode ? 0 : -1;
    schedBar = demoMode ? 99 : 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; cueT = 0;
    var ch = demoMode ? DEMO_CHART : CHART;
    puffs = [];
    for (var i = 0; i < ch.length; i++) puffs.push({ ab: ch[i][0], u: ch[i][1], st: 'come', fz: 0, ft: 0, fx: 0, fy: 0, fr: 0, seed: i * 1.7 });
    shots = []; flies = []; hazes = [];
    held = false; px0 = 0; py0 = 0; pullX = 0; pullY = 0; drawAmt = 0; aimU = 0; tautOn = false; slackT = 0; reloadT = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; returned = 0; milestone = false;
    judgeW = ''; judgeC = C.white; judgeT = 0; joyT = 0; sadT = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.45; }

  // ---- 遠近(地面の座標) ----
  function gy(d, u) { return HY + PERSP / d + CURV * u * u / d; }
  function gx(d, u) { return CX + u * SPREAD / d; }
  function stepPos(p) {
    var f = songT / SPB - (p.ab - 4);
    if (f < 0) return -1;
    if (f >= 4 || inBreak()) return f;                 // 音の抜ける小節は段を踏まずに滑る
    var k = Math.floor(f), fr = f - k;
    var e = Math.max(0, Math.min(1, (fr - 0.7) / 0.3)); // 拍の頭にちょうど着地する一段跳び
    e = 1 - (1 - e) * (1 - e);
    return k + e;
  }
  function depthAt(pos) {
    if (pos <= 0) return DEP[0];
    if (pos >= 4) return Math.max(0.5, 1 - (pos - 4) * 0.3);
    var k = Math.floor(pos), fr = pos - k;
    return DEP[k] + (DEP[k + 1] - DEP[k]) * fr;
  }

  // ---- 伴奏(小節頭に1小節ずつ。音の抜ける小節は鳴らさない) ----
  function playBar(b) {
    if (demoMode || over || isBreakBar(b)) return;
    game.audio.melody(TICK, { tempo: BPM, wave: 'triangle', volume: 0.05 });
    if (b === 0) { game.audio.melody([['R', 4]], { tempo: BPM, wave: 'square', volume: 0.01, bass: BASS[0], bassWave: 'triangle', bassVolume: 0.12 }); return; }
    game.audio.melody(MEL[(b - 1) % 4], { tempo: BPM, wave: 'square', volume: 0.045, bass: BASS[b % 2], bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(n) {
    beatPulse = 1;
    if (over) return;
    if (!demoMode && n >= END_BEAT) { finish(misses < MISS_MAX); return; }
    if (n % 4 === 3 && isBreakBar(barOf(n + 1))) {
      cueT = SPB * 1.2;                                            // 月に雲がかかる予告
      sfx(1500, 0.3, { wave: 'sine', volume: 0.08, slide: -1100 });
    }
    if (n % 4 === 0 && n > 0 && isBreakBar(barOf(n - 1)) && !isBreakBar(barOf(n))) sfx('E6', 0.14, { wave: 'triangle', volume: 0.06 });
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar * BAR - LEAD <= songT && schedBar < 8) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
  }

  // ---- ゴム(本番もデモも同じ) ----
  function pouchX() { return FORK_X + Math.max(-130, Math.min(130, pullX * 0.5)); }
  function pouchY() { return POUCH_Y + drawAmt * 170; }
  function slingPress(x, y) {
    if (!running || over) return false;
    held = true; px0 = x; py0 = y; pullX = 0; pullY = 0; drawAmt = 0; tautOn = false;
    return true;
  }
  function slingMove(x, y) {
    if (!held) return 'none';
    pullX = x - px0; pullY = Math.max(0, y - py0);
    drawAmt = Math.min(1, pullY / PULL_FULL);
    aimU = Math.max(-1, Math.min(1, -pullX / AIM_SPAN));
    var r = 'move';
    if (drawAmt >= TAUT && !tautOn) { tautOn = true; r = 'taut'; }
    if (drawAmt < TAUT - 0.12) tautOn = false;
    return r;
  }
  function slingRelease() {
    if (!held) return 'none';
    held = false;
    var amt = drawAmt, aim = aimU, sx = pouchX(), sy = pouchY();
    drawAmt = 0; pullX = 0; pullY = 0; tautOn = false;
    if (amt < 0.25) { slackT = 0.3; return 'slack'; }
    reloadT = 0.2;
    var best = null, bd = 1e9;
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      if (p.st !== 'come') continue;
      var dd = Math.abs(songT - p.ab * SPB);
      if (dd < bd) { bd = dd; best = p; }
    }
    var tx = gx(1, aim), ty = gy(1, aim) - 70;
    if (amt < TAUT) {
      shots.push({ x0: sx, y0: sy, x1: gx(1.8, aim), y1: gy(1.8, aim) + 40, t: 0, kind: 'weak' });
      if (best && bd <= NEAR) miss(best);
      return 'weak';
    }
    if (!best || bd > NEAR) { shots.push({ x0: sx, y0: sy, x1: tx, y1: ty, t: 0, kind: 'free' }); return 'free'; }
    if (bd > GOOD || Math.abs(aim - best.u) > AIM_TOL) {
      shots.push({ x0: sx, y0: sy, x1: tx, y1: ty, t: 0, kind: 'free' });
      miss(best);
      return 'miss';
    }
    hit(best, bd <= PERF, sx, sy);
    return 'hit';
  }

  function puffPlace(p, pos) {
    var d = depthAt(pos);
    p.fx = gx(d, p.u); p.fr = 92 / d; p.fy = gy(d, p.u) - p.fr * 0.8;
  }

  function hit(p, perfect, sx, sy) {
    p.st = 'hit'; p.ft = 0;
    puffPlace(p, 4);
    var brk = isBreakBar(barOf(p.ab));
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    score += (perfect ? 100 : 60) * (brk ? 2 : 1) + Math.min(10, combo) * 5;
    if (perfect) perfects++; else goods++;
    returned++;
    joyT = 0.4;
    shots.push({ x0: sx, y0: sy, x1: p.fx, y1: p.fy, t: 0, kind: 'hit' });
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.gold : C.wheat);
    if (demoMode) return;
    game.feedback.good(p.fx, p.fy, { text: null, color: perfect ? C.gold : C.wheat, count: perfect ? 12 : 7, volume: brk ? 0.5 : 0.35 });
    if (brk) game.fx.popup('x2', p.fx, p.fy - p.fr - 30, { color: C.puff, size: 54 });
    if (returned === 8 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('8 / ' + TOTAL, W / 2, 420, { color: C.gold, size: 84 });
    }
  }

  function miss(p) {
    p.st = 'miss'; p.fz = HIT_STOP; p.ft = 0;              // 失敗した綿雲だけを白く止める(1個ずつ固定長)
    puffPlace(p, Math.max(0, Math.min(4, stepPos(p))));
    misses++; combo = 0; sadT = 0.9;
    say('MISS', C.red);
    sfx(300, 0.22, { wave: 'sawtooth', volume: 0.06, slide: -180 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO; held = false; drawAmt = 0;
    if (ok) {
      score += lightsLeft() * 150;
      joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(600, 1250), { color: i % 2 ? C.gold : C.wheat, count: 14, speed: 320 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (cueT > 0) cueT -= dt;
    if (judgeT > 0) judgeT -= dt;
    if (joyT > 0) joyT -= dt;
    if (sadT > 0) sadT -= dt;
    if (slackT > 0) slackT -= dt;
    if (reloadT > 0) reloadT -= dt;
    var i;
    for (i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      if (p.st === 'come') {
        if (!over && songT > p.ab * SPB + GOOD) miss(p);
      } else if (p.st === 'miss') {
        p.fz -= dt;
        if (p.fz <= 0) {
          p.st = 'pass'; p.ft = 0;
          if (!demoMode) game.feedback.bad(p.fx, p.fy, { text: null, shake: 8 });
          else game.fx.shake(5, 0.15);
          hazes.push({ x: p.fx, t: 0 });
          if (!demoMode && misses >= MISS_MAX) finish(false);
        }
      } else if (p.st === 'pass') {
        p.ft += dt; p.fy += 420 * dt; p.fr *= 1 + dt * 0.6;
        if (p.ft > 0.7) p.st = 'gone';
      } else if (p.st === 'hit') {
        p.ft += dt;
        if (p.ft > 0.6) p.st = 'gone';
      }
    }
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i];
      s.t += dt / 0.14;
      if (s.t >= 1 && !s.done) {
        s.done = true;
        if (s.kind === 'hit') {
          game.fx.burst(s.x1, s.y1, { color: C.gold, count: 10, speed: 260 });
          for (var k = 0; k < 4; k++) flies.push({ x: s.x1 + game.random(-60, 60), y: s.y1 + game.random(-30, 30), vx: game.random(-60, 60), vy: game.random(-170, -90), t: 0, ph: game.random(0, 6) });
        } else {
          game.fx.burst(s.x1, s.y1, { color: s.kind === 'weak' ? C.dim : C.puff, count: 5, speed: 140 });
        }
      }
      if (s.t > 1.6) shots.splice(i, 1);
    }
    for (i = flies.length - 1; i >= 0; i--) {
      var f = flies[i];
      f.t += dt; f.x += (f.vx + Math.sin(f.t * 5 + f.ph) * 60) * dt; f.y += f.vy * dt;
      if (f.t > 1.6) flies.splice(i, 1);
    }
    for (i = hazes.length - 1; i >= 0; i--) { hazes[i].t += dt; if (hazes[i].t > 1.4) hazes.splice(i, 1); }
    if (!demoMode && !over && songT > TIME_LIMIT + 0.5) finish(misses < MISS_MAX);
  }

  // ---- 描画(線だけ) ----
  function glowOf(col) { return col.length === 7 ? col + '30' : col.slice(0, 7) + '18'; }
  function gl(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, glowOf(col), w * 4);
    game.draw.line(x1, y1, x2, y2, col, w);
  }
  function loop(x, y, rx, ry, col, w, n, wob, ph) {
    n = n || 20;
    var lx = 0, ly = 0;
    for (var i = 0; i <= n; i++) {
      var a = (i / n) * Math.PI * 2;
      var k = 1 + (wob || 0) * Math.sin(a * 3 + (ph || 0)) + (wob || 0) * 0.5 * Math.sin(a * 5 - (ph || 0) * 1.3);
      var nx = x + Math.cos(a) * rx * k, ny = y + Math.sin(a) * ry * k;
      if (i > 0) game.draw.line(lx, ly, nx, ny, col, w);
      lx = nx; ly = ny;
    }
  }
  function gloop(x, y, rx, ry, col, w, n, wob, ph) {
    loop(x, y, rx, ry, glowOf(col), w * 4, n, wob, ph);
    loop(x, y, rx, ry, col, w, n, wob, ph);
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x, y + 3, { size: sz, color: col + '40', bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function wheatCol() {
    var l = lightsLeft();
    return l >= 3 ? C.wheat : l === 2 ? C.mid : C.dim;
  }

  function drawSky() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.25, C.bg1], [0.28, C.bg0], [1, '#010604']]);
    for (var i = 0; i < 28; i++) {
      var sx = (i * 383) % W, sy = 250 + ((i * 211) % 250);
      var a = Math.abs(Math.sin(t * 1.3 + i)) > 0.5 ? C.white : C.puff;
      game.draw.line(sx - 5, sy, sx + 5, sy, a, 2);
      game.draw.line(sx, sy - 5, sx, sy + 5, a, 2);
    }
    // 月(拍で脈打つ)。音の抜ける小節は雲に隠れる
    var brk = inBreak();
    var mr = 70 + (brk ? 0 : beatPulse * 8);
    gloop(830, 340, mr, mr, brk ? C.dim : C.gold, 4, 24, 0, 0);
    loop(852, 330, mr * 0.78, mr * 0.78, brk ? C.dim : C.gold + '90', 2, 20, 0, 0);
    if (brk || cueT > 0) {
      var cx = brk ? 830 : 830 + 260 * (cueT / (SPB * 1.2));
      gloop(cx, 352, 150, 46, C.puff, 3, 22, 0.12, t * 2);
    }
    // 地平線と遠い丘
    gl(0, HY + 130, W, HY + 130, C.dim, 2);
    var hx = 0, hy = HY + 130;
    for (var k = 1; k <= 12; k++) {
      var nx = k * 90, ny = HY + 130 - 30 - 26 * Math.sin(k * 1.1) - 14 * Math.sin(k * 2.7);
      game.draw.line(hx, hy, nx, ny, C.dim, 3);
      hx = nx; hy = ny;
    }
  }

  function drawField() {
    var t = game.time.elapsed;
    var col = wheatCol();
    // 消失点へ向かう畝の線
    for (var u = -2; u <= 2.01; u += 0.5) game.draw.line(gx(6, u), gy(6, u), gx(0.62, u), gy(0.62, u), C.dim, 2);
    // 麦の穂(奥ほど細く短い)
    var rows = [6.0, 4.6, 3.6, 2.9, 2.35, 1.9, 1.55, 1.28, 1.08];
    for (var r = 0; r < rows.length; r++) {
      var d = rows[r], hgt = 46 / d, w = d < 1.6 ? 3 : 2;
      for (var su = -1.7; su <= 1.71; su += 0.2) {
        var x = gx(d, su), y = gy(d, su);
        if (x < -20 || x > W + 20) continue;
        var sw = Math.sin(t * 1.6 + su * 3 + r) * 7 / d;
        game.draw.line(x, y, x + sw, y - hgt, col, w);
        if (d < 2.4) game.draw.line(x + sw, y - hgt, x + sw * 1.4 + 4, y - hgt - 14 / d, C.gold, w);
      }
    }
    for (var i = 0; i < hazes.length; i++) {
      var h = hazes[i], a = h.t < 0.3 ? h.t / 0.3 : 1 - (h.t - 0.3) / 1.1;
      if (a <= 0) continue;
      var hc = a > 0.6 ? C.puff : C.puff + '80';
      loop(h.x, 1400, 260, 40, hc, 3, 18, 0.15, t * 3);
      loop(h.x + 40, 1370, 180, 30, hc, 2, 16, 0.2, -t * 2);
    }
  }

  // 拍ごとの段(地面の線)。手前の金の輪は常に見える。音の抜ける小節は奥の段が消える
  function drawRings() {
    var brk = inBreak();
    for (var s = 0; s < 5; s++) {
      var d = DEP[s], reach = s === 4;
      if (brk && !reach) continue;
      var col = reach ? C.gold : (beatPulse > 0.5 && running ? C.wheat : C.dim);
      var lx = 0, ly = 0;
      for (var i = 0; i <= 16; i++) {
        var u = -1.25 + (2.5 * i) / 16, x = gx(d, u), y = gy(d, u);
        if (i > 0) {
          if (reach) gl(lx, ly, x, y, brk ? C.gold + '90' : C.gold, 4 + beatPulse * 2);
          else game.draw.line(lx, ly, x, y, col, 2);
        }
        lx = x; ly = y;
      }
    }
  }

  function drawPuff(p) {
    var t = game.time.elapsed;
    if (p.st === 'gone') return;
    if (p.st === 'come') {
      var pos = stepPos(p);
      if (pos < 0) return;
      puffPlace(p, pos);
      var brk = inBreak();
      // 足もとの光の粒(残りの拍の数)
      if (!brk) {
        for (var j = Math.floor(pos) + 1; j <= 4; j++) {
          var dx = gx(DEP[j], p.u), dy = gy(DEP[j], p.u) - 8;
          game.draw.line(dx - 7, dy, dx + 7, dy, C.gold, 3);
          game.draw.line(dx, dy - 7, dx, dy + 7, C.gold, 3);
        }
      }
      var warn = pos >= 3 && Math.floor(t * 12) % 2 === 0;
      var col = brk ? C.puff + '70' : warn ? C.red : C.puff;
      game.draw.line(p.fx - p.fr * 0.8, gy(depthAt(pos), p.u), p.fx + p.fr * 0.8, gy(depthAt(pos), p.u), C.dim, 2);
      gloop(p.fx, p.fy, p.fr, p.fr * 0.72, col, 3, 16, 0.14, t * 2 + p.seed);
      loop(p.fx - p.fr * 0.2, p.fy - p.fr * 0.1, p.fr * 0.45, p.fr * 0.3, col, 2, 12, 0.2, -t * 3 + p.seed);
      if (pos >= 3 && !brk) gloop(p.fx, p.fy, p.fr * 1.25, p.fr * 0.95, C.red, 2, 16, 0.05, t);
      return;
    }
    if (p.st === 'miss') {
      // ヒットストップ: 白く光って膨らむ
      var big = 1 + 0.6 * (1 - p.fz / HIT_STOP);
      gloop(p.fx, p.fy, p.fr * big, p.fr * 0.72 * big, C.white, 5, 16, 0.14, p.seed);
      loop(p.fx, p.fy, p.fr * big * 1.2, p.fr * 0.9 * big, C.white, 2, 16, 0.1, p.seed);
      return;
    }
    if (p.st === 'pass') {
      var a = 1 - p.ft / 0.7;
      gloop(p.fx, p.fy, p.fr, p.fr * 0.6, a > 0.5 ? C.puff : C.puff + '60', 3, 16, 0.2, t * 4);
      return;
    }
    if (p.st === 'hit') {
      // ほどけて光の点になる
      var e = p.ft / 0.6, rr = p.fr * (1 + e * 1.4);
      for (var k = 0; k < 10; k++) {
        var ang = k * 0.628 + p.seed, x = p.fx + Math.cos(ang) * rr, y = p.fy + Math.sin(ang) * rr * 0.7;
        game.draw.line(x - 6, y, x + 6, y, e < 0.5 ? C.gold : C.wheat, 3);
      }
    }
  }

  function drawShots() {
    for (var i = 0; i < shots.length; i++) {
      var s = shots[i];
      if (s.t >= 1) continue;
      var e = s.t, x = s.x0 + (s.x1 - s.x0) * e, y = s.y0 + (s.y1 - s.y0) * e - Math.sin(e * Math.PI) * (s.kind === 'weak' ? 60 : 140);
      var r = 22 * (1 - e * 0.6);
      gloop(x, y, r, r, C.gold, 4, 12, 0, 0);
      game.draw.line(s.x0, s.y0, x, y, C.gold + '40', 6);
    }
    for (var j = 0; j < flies.length; j++) {
      var f = flies[j];
      if (Math.floor((f.t + f.ph) * 6) % 3 === 0) continue;
      gl(f.x - 8, f.y, f.x + 8, f.y, C.gold, 3);
      gl(f.x, f.y - 8, f.x, f.y + 8, C.gold, 3);
    }
  }

  function aimHot() {
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      if (p.st === 'come' && stepPos(p) >= 2.5 && Math.abs(aimU - p.u) <= AIM_TOL) return true;
    }
    return false;
  }

  function drawSling() {
    var t = game.time.elapsed;
    var px = pouchX(), py = pouchY();
    var bandCol = tautOn ? C.gold : C.puff;
    // 杭の二股
    gl(FORK_X, FORK_BASE, FORK_X, CROTCH_Y, C.wheat, 7);
    gl(FORK_X, CROTCH_Y, TIP_L, TIP_Y, C.wheat, 7);
    gl(FORK_X, CROTCH_Y, TIP_R, TIP_Y, C.wheat, 7);
    if (tautOn) { gloop(TIP_L, TIP_Y, 16, 16, C.gold, 3, 10, 0, 0); gloop(TIP_R, TIP_Y, 16, 16, C.gold, 3, 10, 0, 0); }
    // ゴム
    var wob = slackT > 0 ? Math.sin(t * 60) * 18 * slackT : 0;
    gl(TIP_L, TIP_Y, px - 30, py + wob, bandCol, 4);
    gl(TIP_R, TIP_Y, px + 30, py - wob, bandCol, 4);
    gl(px - 32, py, px + 32, py, bandCol, 5);
    if (reloadT <= 0 && running && !over) gloop(px, py - 18, 18, 18, C.gold, 3, 12, 0, 0);
    // 照準(地面の輪)と点線
    if (held && drawAmt > 0.15) {
      var rx = gx(1, aimU), ry = gy(1, aimU) - 70;
      var hot = aimHot();
      var rc = hot ? C.gold : C.wheat;
      gloop(rx, ry, 64, 46, rc, hot ? 5 : 3, 20, 0, 0);
      gl(rx - 90, ry, rx - 40, ry, rc, 3); gl(rx + 40, ry, rx + 90, ry, rc, 3);
      for (var k = 1; k < 9; k++) {
        var e0 = k / 9, e1 = (k + 0.45) / 9;
        var x0 = px + (rx - px) * e0, y0 = py - 18 + (ry - py + 18) * e0 - Math.sin(e0 * Math.PI) * 140;
        var x1 = px + (rx - px) * e1, y1 = py - 18 + (ry - py + 18) * e1 - Math.sin(e1 * Math.PI) * 140;
        game.draw.line(x0, y0, x1, y1, rc, 3);
      }
    }
  }

  function drawBoy() {
    var t = game.time.elapsed;
    var art = joyT > 0 ? BOY_JOY : sadT > 0 ? BOY_SAD : held ? BOY_PULL : (Math.floor(Math.max(0, songT) / SPB) % 2 === 0 ? BOY_IDLE : BOY_STEP);
    var hop = joyT > 0 ? Math.abs(Math.sin(t * 14)) * 18 : beatPulse * 6;
    game.draw.sprite(art, BOY_PAL, BOY_X, BOY_Y - hop + Math.sin(t * 2) * 3, 10, { anchor: 'center' });
    gl(BOY_X - 70, BOY_Y + 88, BOY_X + 70, BOY_Y + 88, C.dim, 3);
  }

  // 拍の4つの菱形(親指ゾーン右)。音の抜ける小節は全部暗い
  function drawBeatMarks() {
    var t = game.time.elapsed;
    var f = running ? Math.max(0, songT) / SPB : 0;
    var n = Math.floor(f), inBar = n % 4;
    var brk = inBreak();
    var blink = cueT > 0 && Math.floor(t * 10) % 2 === 0;
    for (var i = 0; i < 4; i++) {
      var x = 790 + i * 70, y = 1700, r = i === 0 ? 26 : 20;
      var on = running && !brk && i === inBar && f - n < 0.4;
      var col = brk ? C.dim : on ? C.gold : blink ? C.puff : C.mid;
      var w = on ? 5 : 3;
      game.draw.line(x, y - r, x + r, y, col, w); game.draw.line(x + r, y, x, y + r, col, w);
      game.draw.line(x, y + r, x - r, y, col, w); game.draw.line(x - r, y, x, y - r, col, w);
    }
  }

  function drawHud(play) {
    gl(0, 226, W, 226, C.wheat, 3);
    if (!play) return;
    txt('SCORE ' + score, 40, 62, 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 126, 30, C.gold, 'left');
    for (var i = 0; i < MISS_MAX; i++) {
      var x = W - 300 + i * 70, lit = i < lightsLeft();
      gloop(x, 66, 24, 24, lit ? C.gold : C.dim, lit ? 3 : 2, 14, 0, 0);
      if (lit) loop(x + 9, 60, 17, 17, C.gold, 2, 12, 0, 0);
    }
    txt(returned + ' / ' + TOTAL, W - 46, 140, 36, C.white, 'right');
    var prog = Math.max(0, Math.min(1, songT / (END_BEAT * SPB)));
    game.draw.line(40, 192, W - 40, 192, C.dim, 4);
    gl(40, 192, 40 + (W - 80) * prog, 192, C.gold, 4);
    if (combo >= 3) txt('COMBO ' + combo, W / 2 + 30, 126, 34, C.gold);
  }

  function drawScene() {
    drawSky();
    drawField();
    drawRings();
    var order = puffs.slice().sort(function (a, b) { return a.ab - b.ab; });
    for (var i = order.length - 1; i >= 0; i--) drawPuff(order[i]);
    drawShots();
    drawSling();
    drawBoy();
    drawBeatMarks();
    if (judgeT > 0) txt(judgeW, W / 2, Math.round(H * 0.6), 76, judgeC);
  }

  // ---- ATTRACT: 1つ目は狙って拍の頭で放してPERFECT、2つ目は早く放してMISS(綿雲が白く止まって麦畑へ流れる) ----
  var demo = { t: 0, x: FORK_X, y: 1560, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > 8.6 * SPB) initGame(true);
    var b = songT / SPB, fx = FORK_X, fy = 1560, press = false, k;
    if (b >= 2 && b < 4) { k = Math.min(1, (b - 2) / 1); fx = FORK_X + 91 * k; fy = 1560 + 200 * k; press = true; }
    else if (b >= 4 && b < 4.5) { k = (b - 4) / 0.5; fx = FORK_X + 91 * (1 - k); fy = 1760 - 200 * k; }
    else if (b >= 4.5 && b < 5.6) { k = Math.min(1, (b - 4.5) / 0.7); fx = FORK_X - 104 * k; fy = 1560 + 200 * k; press = true; }
    else if (b >= 5.6 && b < 6.4) { k = Math.min(1, (b - 5.6) / 0.5); fx = FORK_X - 104 * (1 - k); fy = 1760 - 200 * k; }
    if (press && !held) slingPress(FORK_X, 1560);
    if (press) slingMove(fx, fy);
    if (!press && held) slingRelease();
    demo.x = fx; demo.y = fy; demo.press = press;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (slingPress(x, y)) game.audio.tone('A3', 0.04, { wave: 'square', volume: 0.04 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || !held || over) return;
    if (slingMove(x, y) === 'taut') game.audio.tone(180, 0.09, { wave: 'sawtooth', volume: 0.05, slide: 60 });   // ゴムがきしむ
  });
  game.onRelease(function () {
    if (state !== S.PLAYING || !held) return;
    if (over) { held = false; return; }
    var amt = drawAmt;
    var r = slingRelease();
    if (r === 'slack') game.audio.tone('C3', 0.06, { wave: 'triangle', volume: 0.06 });
    else game.audio.tone(520 + amt * 300, 0.1, { wave: 'square', volume: 0.05, slide: 500 });   // ゴムの弾ける音
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      drawHud(false);
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 14 });
      txt(TITLE, W / 2, 92 + Math.sin(t * 3) * 4, 100, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, C.wheat);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 52, C.gold);
      else txt('TAP TO START', W / 2, H * 0.965, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 860, C.ink, 0.85);
      gl(86, 316, W - 86, 316, C.wheat, 3); gl(86, 1144, W - 86, 1144, C.wheat, 3);
      gl(86, 316, 86, 1144, C.wheat, 3); gl(W - 86, 316, W - 86, 1144, C.wheat, 3);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.wheat : C.red);
      txt('SCORE ' + score, W / 2, 540, 66, C.white);
      txt(returned + ' / ' + TOTAL, W / 2, 640, 64, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, C.white);
      txt('COMBO ' + maxCombo, W / 2, 820, 48, C.puff);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.gold);
      if (!won) txt('あと' + (TOTAL - returned - misses > 0 ? TOTAL - returned - misses : 1) + '個', W / 2, 1010, 56, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1090, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, returned: returned, total: TOTAL, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, light: lightsLeft() };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 960, 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 960, 110, won ? C.wheat : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
