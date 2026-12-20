// K-X-0020v3-salt-mine-lantern-pace.js
// 岩塩坑のランタン送り — 拍ごとに一区画ずつ灯りの届く細い坑道を、ランタンを指で運んで拍の速さで進む。伴奏が消える小節も同じ速さを保つ
// 操作: ランタン(坑夫の手元の灯)を押さえ、指を離さずに坑道に沿ってなぞって運ぶ。拍の頭ごとに次の木枠(黄色く脈打つ枠)にランタンが着いていればPERFECT、少しずれていればGOOD、遅れ・先走りはMISS。坑道は拍ごとに2区画先まで見えるので、急ぎすぎると枠より先に出てMISSになる。壁に近づくと壁が赤く光り、坑道からはみ出すとMISS(ランタンは壁ぎわに押し戻される)。指を離すとランタンはその場に置かれ、押さえ直せば続きから運べる。4小節目と7小節目は伴奏と拍の灯が消える(1拍前に水滴の音と灯の点滅で予告)。その小節は先の道が一度に見えるので、数えた拍の速さで進む
// 終わり: 100BPM・前奏1小節+7小節(約19秒・木枠28か所)を進んで奥の切羽の仲間にランタンを届ければCLEAR(判定の点+連続+音の消えた小節の倍点+残りの灯)。MISS5回でランタンの灯が消えてGAME OVER
// @mechanic: guide_path
// @theme: salt_mine_lantern_pace_break
// 世界観: 岩塩を掘る古い坑道の奥で、ヘルメットの坑夫がランタンの灯を細い坑道からはみ出さないよう拍の速さで運び、暗い切羽で待つ仲間に明かりを届ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・届いた木枠の数・PERFECT/GOOD/MISS数・最大連続・残りの灯
// スタイル: 90s 16bit
// @art-direction: stone
var STYLE = { bg: ['#140c1c', '#2a1838'], main: ['#a86a32', '#8a6a78', '#ffd05a'], accent: ['#ff9a2a', '#5ab4ff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 3層(地層のグラデ+遠くの塩の結晶とはり+手前の坑道)で奥行き、暗い縁取り+ハイライトの大きめのドット
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], timber: STYLE.main[0], floor: STYLE.main[1], lampY: STYLE.main[2],
    lampO: STYLE.accent[0], blue: STYLE.accent[1],
    bg2: '#0a0610', strata1: '#3a2448', strata2: '#4c3056', rim: '#2c1a34', floorL: '#b08a98', floorD: '#6a4a62',
    salt: '#f4d8ec', timberD: '#4a2a10', timberL: '#e8a868', glow: '#ffcc66', ink: '#0a0610', white: '#fff6e8',
    good: '#6cf08a', bad: '#ff4a5e', gold: '#ffd400', skin: '#f0b890', shirt: '#3a6ad0', pants: '#5a4030', helm: '#ffb020'
  };

  var TITLE = 'MINE LAMP';
  var BPM = 100;
  var SPB = 60 / BPM;              // 1拍 0.6秒
  var BAR = SPB * 4;
  var LEAD = 0.06;
  var FIRST = 4;                   // 歩き出す拍(前奏1小節のあと)
  var NSEG = 28;                   // 木枠28か所 = 7小節
  var TIME_LIMIT = 20;             // 前奏1小節 + 7小節 + 最後の枠 = 32拍 = 19.2秒。放置でも READY 0.8 + 19.2 + 余韻 1.6 = 21.6秒
  var PERF_D = 0.2, GOOD_D = 0.42; // 拍の頭でのランタンの位置のずれ(区画単位)
  var LAMP_MAX = 5;
  var HIT_STOP = 0.35, OUTRO = 1.6;
  var GRAB_R = 130;
  var BREAK_BARS = { 3: true, 6: true };
  var ROWS = [Math.round(H * 0.198), Math.round(H * 0.318), Math.round(H * 0.438), Math.round(H * 0.557), Math.round(H * 0.677)];
  var LAMPS_Y = Math.round(H * 0.8);
  var RAIL_Y = Math.round(H * 0.87);
  var BANNER_Y = Math.round(H * 0.5);

  // 坑道の木枠(つづら折り): 横に5区画 + 曲がり角2区画 × 4段
  var FR = [{ x: 165, y: ROWS[0] }];
  (function () {
    var xs = [165, 315, 465, 615, 765, 915];
    for (var r = 0; r < 4; r++) {
      var dir = r % 2 === 0 ? 1 : -1;
      for (var i = 1; i <= 5; i++) FR.push({ x: dir > 0 ? xs[i] : xs[5 - i], y: ROWS[r] + Math.round(Math.sin(i * 1.7 + r) * 24) });
      FR.push({ x: dir > 0 ? 990 : 90, y: (ROWS[r] + ROWS[r + 1]) / 2 });
      FR.push({ x: dir > 0 ? 915 : 165, y: ROWS[r + 1] });
    }
  })();
  function segHW(k) { return [66, 58, 50, 44][Math.max(0, Math.min(3, Math.floor((k - 1) / 7)))]; }
  function barOf(n) { return Math.floor(n / 4); }
  function isBreakBar(b) { return !!BREAK_BARS[b]; }

  // 伴奏(オリジナル): 坑夫の作業歌。拍の頭につるはしのカン。音の消える小節は何も鳴らさない
  var MEL = [
    [['A4', 0.5], ['C5', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['A4', 1]],
    [['G4', 0.5], ['A4', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 1.5], ['R', 0.5]],
    [['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 1], ['D5', 1]],
    [['C5', 0.5], ['A4', 0.5], ['G4', 1], ['A4', 2]]
  ];
  var BASS = [
    [['A2', 1], ['E2', 1], ['A2', 1], ['G2', 1]],
    [['F2', 1], ['C3', 1], ['G2', 1], ['E2', 1]]
  ];
  var CLINK = [['E6', 0.1], ['R', 0.9], ['B5', 0.1], ['R', 0.9], ['B5', 0.1], ['R', 0.9], ['B5', 0.1], ['R', 0.9]];

  // ---- スプライト(暗い縁取り k + ハイライト) ----
  var MINER_TOP = [
    '...kkkkk....', '..khhwhhk...', '.khhhhhhhk..', 'kkkkkkkkkkk.', '..kssssssk..', '..ksEssEsk..',
    '..kssssssk..', '...ksmmsk...', '..kccccccks.', '.kcckcckcks.', '.kcccccccks.', '..kccccck...'
  ];
  var MINER_A = MINER_TOP.concat(['..kppkppk...', '..kppkppk...', '..kbbkbbk...', '..kkk.kkk...']);
  var MINER_B = MINER_TOP.concat(['..kppkppk...', '.kppk.kppk..', '.kbbk.kbbk..', '.kkk...kkk..']);
  var MINER_PAL = { k: '#0a0610', h: '#ffb020', w: '#fff6e8', s: '#f0b890', E: '#0a0610', m: '#a05040', c: '#3a6ad0', p: '#5a4030', b: '#2a1a10' };
  var MINER_WHITE = { k: '#ffffff', h: '#ffffff', w: '#ffffff', s: '#ffffff', E: '#ffffff', m: '#ffffff', c: '#ffffff', p: '#ffffff', b: '#ffffff' };
  var CREW = ['..kkkk..', '.khhhhk.', 'kkkkkkkk', '.kssssk.', '.kEssEk.', '.kssssk.', 'kcccccck', 'kcccccck', '.kpkkpk.', '.kpk.pk.'];
  var CREW_JOY = ['s.kkkk.s', 'skhhhhks', 'kkkkkkkk', '.kssssk.', '.kEssEk.', '.ksmmsk.', '.kcccck.', '.kcccck.', '.kpkkpk.', 'kpk..kpk'];
  var LANTERN_A = ['..kkk..', '.k...k.', 'kkkkkkk', 'kyyyyyk', 'kyoooyk', 'kyoOoyk', 'kyyyyyk', 'kkkkkkk', '.kkkkk.'];
  var LANTERN_B = ['..kkk..', '.k...k.', 'kkkkkkk', 'kyyoyyk', 'kyoOoyk', 'kyoooyk', 'kyyyyyk', 'kkkkkkk', '.kkkkk.'];
  var CART = ['.kkkkkkkkkk.', 'kgggggggggk', 'kgsgsgsgsgk', 'kgggggggggk', '.kkkkkkkkk.', '..kk...kk..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, beatN, schedBar, readyT, beatPulse, endT, rev;
  var holding, lampP, lampX, lampY, bumpCD, warnT, grabHintT, dripT, stopT, stopX, stopY;
  var over, won, outroT, score, perfects, goods, misses, combo, maxCombo, prevBest, milestone, reached;
  var judgeW, judgeC, judgeT, frameFlash, facing, walkT, joyT, breakHits;

  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function pointAt(p) {
    p = Math.max(0, Math.min(NSEG, p));
    var k = Math.min(NSEG, Math.max(1, Math.ceil(p))), a = FR[k - 1], b = FR[k], t = p - (k - 1);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = demoMode;
    songT = demoMode ? 3.3 * SPB : 0;
    beatN = demoMode ? 3 : -1;
    schedBar = demoMode ? 99 : 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; endT = (FIRST + NSEG) * SPB; rev = 1;
    holding = demoMode; lampP = 0; lampX = FR[0].x; lampY = FR[0].y; bumpCD = 0; warnT = 0; grabHintT = 0; dripT = 0;
    stopT = 0; stopX = 0; stopY = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; milestone = false; reached = 0;
    judgeW = ''; judgeC = C.white; judgeT = 0; frameFlash = 0; facing = 1; walkT = 0; joyT = 0; breakHits = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }
  function lampLevel() { return Math.max(0, LAMP_MAX - misses); }

  // ---- 伴奏(小節頭に1小節ずつ。音の消える小節は鳴らさない) ----
  function playBar(b) {
    if (demoMode || over || isBreakBar(b)) return;
    game.audio.melody(CLINK, { tempo: BPM, wave: 'triangle', volume: 0.05 });
    var bass = BASS[b % 2];
    if (b === 0) { game.audio.melody([['R', 4]], { tempo: BPM, wave: 'square', volume: 0.01, bass: bass, bassWave: 'triangle', bassVolume: 0.13 }); return; }
    game.audio.melody(MEL[(b - 1) % 4], { tempo: BPM, wave: 'square', volume: 0.05, bass: bass, bassWave: 'triangle', bassVolume: 0.13 });
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(n) {
    beatPulse = 1;
    if (over) return;
    var k = n - FIRST;
    rev = Math.max(rev, Math.min(NSEG, k + 2));
    // 音の消える小節の予告(1拍前): 水滴の音 + 灯の点滅。その小節の道は一度に見える
    if (n % 4 === 3 && isBreakBar(barOf(n + 1))) {
      rev = Math.max(rev, Math.min(NSEG, 4 * barOf(n + 1) + 1));
      dripT = SPB * 1.2;
      sfx(1800, 0.18, { wave: 'sine', volume: 0.09, slide: -1300 });
    }
    if (!isBreakBar(barOf(n))) frameFlash = 1;
    if (k >= 1 && k <= NSEG) checkBeat(k, n);
    if (k === NSEG && !over) finish(misses < LAMP_MAX);
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar * BAR - LEAD <= songT && schedBar < 8) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB <= endT + 0.001) { beatN++; onBeat(beatN); }
  }

  // ---- 拍の頭の判定: ランタンが k 番目の木枠にいるか ----
  function checkBeat(k, n) {
    var d = lampP - k, ad = Math.abs(d);
    var brk = isBreakBar(barOf(n - 1)) || isBreakBar(barOf(n));
    var p = FR[k];
    if (ad <= GOOD_D) {
      var perfect = ad <= PERF_D;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      var gain = (perfect ? 100 : 50) * (brk ? 2 : 1) + Math.min(10, combo) * 5;
      score += gain;
      if (perfect) perfects++; else goods++;
      if (brk) breakHits++;
      reached = Math.max(reached, k);
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.gold : C.good);
      if (demoMode) game.fx.burst(p.x, p.y, { color: C.lampY, count: 6, speed: 200 });
      else {
        game.feedback.good(p.x, p.y, { text: null, color: perfect ? C.gold : C.good, count: perfect ? 10 : 6, volume: brk ? 0.5 : 0.35 });
        if (k === 14 && !milestone) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup('14 / ' + NSEG, W / 2, BANNER_Y - 140, { color: C.gold, size: 80 });
        }
        if (brk && n % 4 === 0 && breakHits >= 4) {
          game.fx.popup('BONUS', W / 2, BANNER_Y - 60, { color: C.blue, size: 70 });
          game.audio.play('se_powerup', 0.35);
          breakHits = 0;
        }
      }
    } else {
      miss(lampX, lampY);
      breakHits = 0;
    }
  }

  function miss(x, y) {
    misses++; combo = 0;
    stopT = HIT_STOP; stopX = x; stopY = y;
    say('MISS', C.bad);
    sfx(520, 0.25, { wave: 'sawtooth', volume: 0.05, slide: -380 });   // 灯がしぼむ音
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO; holding = false;
    if (ok) {
      reached = NSEG;
      score += lampLevel() * 200;
      joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      var e = FR[NSEG];
      for (var i = 0; i < 6; i++) game.fx.burst(e.x + game.random(-120, 160), e.y + game.random(-120, 80), { color: i % 2 ? C.gold : C.salt, count: 14, speed: 340 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- ランタンを運ぶ(本番もデモも同じ) ----
  function project(x, y) {
    var k0 = Math.max(1, Math.floor(lampP)), best = null;
    for (var k = Math.max(1, k0 - 1); k <= Math.min(NSEG, k0 + 1); k++) {
      var a = FR[k - 1], b = FR[k];
      var vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy;
      var t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / l2));
      var cx = a.x + vx * t, cy = a.y + vy * t, d = dist(x, y, cx, cy);
      if (!best || d < best.d) best = { d: d, k: k, t: t, cx: cx, cy: cy };
    }
    return best;
  }
  function moveLamp(x, y) {
    var pr = project(x, y);
    var p = pr.k - 1 + pr.t, hw = segHW(pr.k), out = '';
    var before = Math.floor(lampP);
    var ox = x - pr.cx, oy = y - pr.cy;
    if (pr.d > hw + 6) { out = 'wall'; var s = hw / pr.d; ox *= s; oy *= s; }
    if (p > rev) {
      out = 'dark';
      var q = pointAt(rev);
      lampX = q.x; lampY = q.y; lampP = rev;
    } else {
      lampX = pr.cx + ox; lampY = pr.cy + oy; lampP = p;
    }
    var dx = FR[pr.k].x - FR[pr.k - 1].x;
    if (Math.abs(dx) > 20) facing = dx > 0 ? 1 : -1;
    walkT += 0.05;
    warnT = pr.d > hw - 14 ? 0.3 : warnT;
    if (out && bumpCD <= 0 && !over) {
      bumpCD = SPB;
      miss(lampX, lampY);
      return 'bump';
    }
    return Math.floor(lampP) > before ? 'step' : 'move';
  }
  function grab(x, y) {
    if (!running || over) return false;
    if (dist(x, y, lampX, lampY) <= GRAB_R) {
      holding = true;
      sfx('E5', 0.04, { wave: 'square', volume: 0.05 });
      return true;
    }
    grabHintT = 0.5;
    return false;
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    frameFlash = Math.max(0, frameFlash - dt * 3);
    if (judgeT > 0) judgeT -= dt;
    if (bumpCD > 0) bumpCD -= dt;
    if (warnT > 0) warnT -= dt;
    if (grabHintT > 0) grabHintT -= dt;
    if (dripT > 0) dripT -= dt;
    if (joyT > 0) joyT -= dt;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(stopX, stopY, { text: null, shake: 8 });
          if (misses >= LAMP_MAX) finish(false);
        } else {
          game.fx.shake(5, 0.15);
        }
      }
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 1) finish(misses < LAMP_MAX);
  }

  // ---- 描画 ----
  function circ(x, y, r, col, a) { if (r > 0) game.draw.circle(x, y, r, col, a); }
  function ring(x, y, r, col, w) {
    if (r <= 0) return;
    var n = 28, px = x + r, py = y;
    for (var i = 1; i <= n; i++) {
      var a = (i / n) * Math.PI * 2, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      game.draw.line(px, py, nx, ny, col, w);
      px = nx; py = ny;
    }
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 5, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawBackground() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg2], [0.3, C.bg1], [0.75, C.bg0], [1, C.bg2]]);
    // 遠景1: 岩塩の地層の帯
    for (var i = 0; i < 11; i++) {
      var y = 250 + i * 118 + Math.sin(t * 0.3 + i) * 5;
      game.draw.rect(0, y, W, 34, i % 2 ? C.strata1 : C.strata2, 0.45);
    }
    // Structural timbers and visibly faceted seams of rock salt.
    for (var b = 0; b < 5; b++) {
      var x = b * 240 + 60;
      game.draw.rect(x, 230, 31, 1210, C.ink, 0.38);
      game.draw.line(x + 4, 241, x + 92, 422, '#5c4653', 11);
      game.draw.rect(x + 5, 354, 5, 860, '#7e5a62', 0.28);
    }
    for (var seam = 0; seam < 7; seam++) {
      var x = 52 + (seam * 167) % 960, y = 336 + (seam * 157) % 960;
      for (var shard = 0; shard < 3; shard++) {
        var sx = x + shard * 23, sy = y + shard * 13;
        game.draw.line(sx, sy + 31, sx + 11, sy - 17, '#9d8297', 12);
        game.draw.line(sx + 4, sy + 16, sx + 11, sy - 17, C.salt, 4);
      }
    }
    // 塩の結晶のきらめき
    for (var s = 0; s < 26; s++) {
      var sx = (s * 389) % W, sy = 260 + ((s * 547) % 1160);
      var a = 0.25 + 0.5 * Math.abs(Math.sin(t * 2 + s));
      game.draw.rect(sx, sy, 6, 6, C.salt, a);
      game.draw.rect(sx - 4, sy + 2, 14, 2, C.salt, a * 0.6);
    }
  }

  function drawPassages() {
    var t = game.time.elapsed;
    var k;
    for (k = 1; k <= rev; k++) {
      var a = FR[k - 1], b = FR[k], hw = segHW(k);
      game.draw.line(a.x, a.y, b.x, b.y, C.rim, hw * 2 + 22);
      circ(a.x, a.y, hw + 11, C.rim); circ(b.x, b.y, hw + 11, C.rim);
    }
    var hot = warnT > 0 && holding ? Math.max(1, Math.min(NSEG, Math.ceil(lampP + 0.01))) : -1;
    if (hot > 0 && hot <= rev) {
      var ha = FR[hot - 1], hb = FR[hot], hh = segHW(hot);
      game.draw.line(ha.x, ha.y, hb.x, hb.y, Math.floor(t * 14) % 2 ? C.bad : '#ff9aa6', hh * 2 + 22);
    }
    for (k = 1; k <= rev; k++) {
      var c = FR[k - 1], d = FR[k], w = segHW(k);
      var col = k <= reached ? C.floorD : C.floor;
      game.draw.line(c.x, c.y, d.x, d.y, col, w * 2);
      circ(c.x, c.y, w, col); circ(d.x, d.y, w, col);
      // 床の線路の枕木
      for (var q = 1; q < 4; q++) {
        var mx = c.x + (d.x - c.x) * q / 4, my = c.y + (d.y - c.y) * q / 4;
        game.draw.rect(mx - 5, my - 5, 10, 10, C.floorL, 0.6);
      }
    }
    // 奥の切羽(届け先)
    var e = FR[NSEG];
    if (rev >= NSEG - 2 || joyT > 0) {
      circ(e.x, e.y + 30, 110, C.rim);
      circ(e.x, e.y + 30, 96, C.floor);
    }
  }

  function drawFrames() {
    var cb = running ? Math.floor(songT / SPB) : 0;
    var next = Math.max(1, Math.min(NSEG, cb - FIRST + 1));
    for (var f = 1; f <= rev; f++) {
      var a = FR[f - 1], b = FR[f], c2 = FR[Math.min(NSEG, f + 1)];
      var dx = (c2.x - a.x) || (b.x - a.x), dy = (c2.y - a.y) || (b.y - a.y), l = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / l, ny = dx / l, hw = segHW(f) + 10;
      var isNext = f === next && !over;
      var col = f <= reached ? C.timberD : C.timber;
      game.draw.line(b.x - nx * hw, b.y - ny * hw, b.x + nx * hw, b.y + ny * hw, C.ink, 22);
      game.draw.line(b.x - nx * hw, b.y - ny * hw, b.x + nx * hw, b.y + ny * hw, isNext && frameFlash > 0 ? C.gold : col, 14);
      game.draw.line(b.x - nx * hw, b.y - ny * hw - 4, b.x + nx * hw, b.y + ny * hw - 4, C.timberL, 3);
      circ(b.x - nx * hw, b.y - ny * hw, 12, C.ink); circ(b.x + nx * hw, b.y + ny * hw, 12, C.ink);
      circ(b.x - nx * hw, b.y - ny * hw, 8, col); circ(b.x + nx * hw, b.y + ny * hw, 8, col);
      if (isNext) ring(b.x, b.y, segHW(f) * 0.6 + frameFlash * 26, C.gold, 5);
    }
  }

  function drawLight() {
    var t = game.time.elapsed;
    var lv = lampLevel() / LAMP_MAX;
    var fl = Math.sin(t * 17) * 6 + Math.sin(t * 5.3) * 5;
    var R = 110 + 210 * lv + fl;
    circ(lampX, lampY, R, C.glow, 0.07 + 0.05 * lv);
    circ(lampX, lampY, R * 0.66, C.glow, 0.1 + 0.06 * lv);
    circ(lampX, lampY, R * 0.36, C.lampY, 0.12 + 0.08 * lv);
  }

  function drawCrew() {
    var e = FR[NSEG];
    var near = joyT > 0 || (over && won);
    var t = game.time.elapsed;
    var hop = near ? Math.abs(Math.sin(t * 12)) * 16 : 0;
    var pal = near ? { k: C.ink, h: C.helm, s: C.skin, E: C.ink, c: '#c04848', p: C.pants, m: '#a05040' }
      : { k: C.ink, h: '#3a2a40', s: '#3a2a40', E: C.white, c: '#2a2030', p: '#2a2030', m: '#3a2a40' };
    game.draw.sprite(near ? CREW_JOY : CREW, pal, e.x - 120, e.y + 70 - hop, 9, { anchor: 'center' });
    game.draw.sprite(near ? CREW_JOY : CREW, pal, e.x + 150, e.y + 60 - hop, 9, { anchor: 'center', flipX: true });
    // ランタンを掛ける鉤
    game.draw.line(e.x + 10, e.y - 70, e.x + 10, e.y - 20, C.ink, 8);
    if (over && won) game.draw.sprite(LANTERN_A, { k: C.ink, y: C.lampY, o: C.lampO, O: C.white }, e.x + 10, e.y + 6, 7, { anchor: 'center' });
  }

  function drawMiner() {
    if (over && won) return;
    var t = game.time.elapsed;
    var frozen = stopT > 0;
    var art = Math.floor(walkT * 3) % 2 === 0 ? MINER_A : MINER_B;
    var mx = lampX - facing * 44, my = lampY - 40 - beatPulse * 4;
    game.draw.sprite(art, frozen ? MINER_WHITE : MINER_PAL, mx, my, 7, { anchor: 'center', flipX: facing < 0 });
    var big = frozen ? 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.7 : 1;
    var lan = Math.floor(t * 8) % 2 === 0 ? LANTERN_A : LANTERN_B;
    var lp = frozen ? { k: '#ffffff', y: '#ffffff', o: '#ffffff', O: '#ffffff' } : { k: C.ink, y: lampLevel() > 1 ? C.lampY : '#a08850', o: C.lampO, O: C.white };
    if (frozen) circ(lampX, lampY, 40 * big, '#ffffff', 0.5);
    game.draw.sprite(lan, lp, lampX, lampY, 7 * big, { anchor: 'center' });
    if (!holding && !over && running) ring(lampX, lampY, 64 + Math.sin(t * 8) * 6 + (grabHintT > 0 ? 20 : 0), grabHintT > 0 && Math.floor(t * 16) % 2 === 0 ? C.gold : C.white, 5);
  }

  // ---- 拍の灯(親指ゾーン): 4つのカンテラ。音の消える小節は全部暗い ----
  function drawBeatLamps() {
    var t = game.time.elapsed;
    game.draw.rect(60, LAMPS_Y - 70, W - 120, 20, C.timberD);
    game.draw.rect(60, LAMPS_Y - 74, W - 120, 6, C.timberL);
    var f = running ? songT / SPB : 0;
    var n = Math.floor(f), inBar = ((n % 4) + 4) % 4;
    var brk = running && isBreakBar(barOf(Math.max(0, n)));
    var blink = dripT > 0 && Math.floor(t * 10) % 2 === 0;
    for (var i = 0; i < 4; i++) {
      var x = 210 + i * 220, y = LAMPS_Y;
      game.draw.line(x, LAMPS_Y - 52, x, y - 36, C.ink, 4);
      var on = running && !brk && i === inBar && f - n < 0.35;
      var col = brk ? '#2a2030' : on ? C.gold : blink ? C.blue : '#5a4a3a';
      circ(x, y, 40, C.ink);
      circ(x, y, 32, col);
      if (on) circ(x, y, 60, C.glow, 0.3);
    }
    if (brk || dripT > 0) {
      // 水滴の印
      var dy = brk ? 0 : (1 - dripT / (SPB * 1.2)) * 40;
      circ(W / 2, LAMPS_Y + 90 + dy, 16, C.blue);
      game.draw.rect(W / 2 - 6, LAMPS_Y + 64 + dy, 12, 16, C.blue);
    }
  }

  function drawRail() {
    game.draw.gradient(RAIL_Y - 30, H, [[0, C.rim], [1, C.bg2]]);
    game.draw.rect(0, RAIL_Y + 20, W, 8, '#8a8a9a');
    game.draw.rect(0, RAIL_Y + 60, W, 8, '#8a8a9a');
    for (var i = 0; i < 14; i++) game.draw.rect(i * 80 + 10, RAIL_Y + 14, 22, 60, C.timberD);
    game.draw.sprite(CART, { k: C.ink, g: '#6a6a7a', s: C.salt }, 860, RAIL_Y - 6, 12, { anchor: 'center' });
  }

  function drawHud(play) {
    game.draw.gradient(0, 230, [[0, '#2a1838'], [1, '#140c1c']]);
    game.draw.rect(0, 222, W, 8, C.timber);
    if (!play) return;
    txt('SCORE ' + score, 40, 66, 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 130, 30, C.gold, 'left');
    for (var i = 0; i < LAMP_MAX; i++) {
      var x = W - 290 + i * 56, lit = i < lampLevel();
      circ(x, 70, 22, C.ink);
      circ(x, 70, 16, lit ? C.lampY : '#3a2a30');
      if (lit) circ(x, 64, 7, C.lampO);
    }
    var progress = Math.max(0, Math.min(1, lampP / NSEG));
    game.draw.rect(40, 180, W - 80, 18, C.ink);
    game.draw.rect(40, 180, (W - 80) * progress, 18, C.lampO);
    txt(reached + ' / ' + NSEG, W - 50, 140, 34, C.white, 'right');
    if (combo >= 3) txt('COMBO ' + combo, W / 2 + 40, 130, 34, C.gold);
  }

  function drawScene() {
    drawBackground();
    drawPassages();
    drawFrames();
    drawCrew();
    drawLight();
    drawMiner();
    drawBeatLamps();
    drawRail();
    if (running && !over) {
      var silent = isBreakBar(barOf(Math.floor(Math.max(0, songT) / SPB)));
      var hint = silent ? '音が消えても同じ歩調' : holding ? '一拍で木枠ひとつ' : 'ランタンを押さえて運ぶ';
      txt(hint, W / 2, H - 43, 39, silent ? C.blue : C.gold);
    }
    if (judgeT > 0) txt(judgeW, W / 2, ROWS[0] - 100, 64, judgeC);
  }

  // ---- ATTRACT: 2小節は拍どおりに運び、音の消える小節で急いで先走り(MISS)して灯が暗くなるのを見せる ----
  var demo = { t: 0, x: FR[0].x, y: FR[0].y };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > 14.2 * SPB) initGame(true);
    var f = songT / SPB;
    var g = Math.max(0, f - FIRST) + 0.8 * Math.max(0, Math.min(1, (f - 11.3) / 0.6));
    var q = pointAt(g);
    moveLamp(q.x, q.y);
    demo.x = q.x; demo.y = q.y;
    tickWorld(dt);
  }

  var lampFinger = null, grabDX = 0, grabDY = 0;
  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0 || holding) return;
    if (!grab(x, y)) {
      game.audio.tone('C3', 0.06, { wave: 'triangle', volume: 0.06 });
      return;
    }
    lampFinger = id; grabDX = lampX - x; grabDY = lampY - y;
  });
  game.onMove(function (x, y, id) {
    if (state !== S.PLAYING || !holding || id !== lampFinger || over || readyT > 0) return;
    var r = moveLamp(x + grabDX, y + grabDY);
    if (r === 'step') game.audio.tone('G3', 0.08, { wave: 'triangle', volume: 0.08, slide: -28 });
    else if (r === 'bump') game.fx.burst(lampX, lampY, { color: C.salt, count: 5, speed: 160 });
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || !holding || id !== lampFinger) return;
    holding = false; lampFinger = null;
    if (!over) game.audio.tone('D4', 0.05, { wave: 'triangle', volume: 0.04 });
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
      game.draw.hand(demo.x, demo.y + 10, { press: true, scale: 14 });
      txt(TITLE, W / 2, 84 + Math.sin(t * 3) * 4, 96, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 52, C.gold);
      else txt('TAP TO START', W / 2, H * 0.965, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 880, C.ink, 0.9);
      game.draw.rect(86, 316, W - 172, 848, '#2a1838', 0.95);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 540, 66, C.white);
      txt(reached + ' / ' + NSEG, W / 2, 640, 64, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, C.white);
      txt('COMBO ' + maxCombo, W / 2, 820, 48, C.lampO);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.gold);
      if (!won && reached < NSEG) txt('あと' + (NSEG - reached) + '枠', W / 2, 1020, 58, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1110, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, reached: reached, total: NSEG, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, lamp: lampLevel() };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, BANNER_Y, 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, BANNER_Y, 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
