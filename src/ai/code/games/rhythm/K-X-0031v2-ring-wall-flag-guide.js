// K-X-0031v2-ring-wall-flag-guide.js
// 環状城壁の小旗ガイド — 円い城壁の上の遊歩道を、跳ねる拍(タッ・カ)で灯っていく灯りの先頭に合わせ、案内の少女を指で一周させる
// 操作: 少女(小旗を持つ案内係)を押さえ、指を離さずに円い遊歩道に沿ってなぞって歩かせる。灯りの先頭は跳ねる8分で進む: 拍の頭で大きい灯り、拍の2/3で小さい灯りがともる(大→小はゆっくり、小→次の大は素早く跳ぶ)。灯った瞬間に少女がその灯りの上にいればPERFECT、少しずれればGOOD。遅れ・先走り(暗い先へ出る)はMISS。遊歩道からはみ出すとMISS(縁が赤く光って警告音)。門の塔では道が細くなり、修理柵や花車の所では道が内側か外側へ寄る(灯りの先頭が近づくと柵が点滅)
// 終わり: 104BPM・前奏1小節+7小節(約18.5秒・灯り56個)で城壁を一周して正門に戻ればCLEAR(判定点+連続+残った観光客)。MISSのたびに列の観光客が一人はぐれ、6人全員はぐれるとGAME OVER
// @mechanic: guide_path
// @theme: ring_wall_flag_guide_swing
// 世界観: 円形の城壁に囲まれた町で、小旗を持った観光案内の少女が、城壁の上の円い遊歩道を跳ねる拍に乗って一周し、後ろに続く観光客の列を正門まで連れ帰る
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・灯した灯りの数・PERFECT/GOOD/MISS数・最大連続・残った観光客
// スタイル: 80s NEON
// @art-direction: light
var STYLE = { bg: ['#07031a', '#1a0838'], main: ['#00f0ff', '#ff2bd6', '#ffe14a'], accent: ['#ff7a1a', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s NEON: 濃紺のグラデに発光4色。外周に薄い同色を重ねた疑似グロー、点滅で注意を引く
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], cyan: STYLE.main[0], pink: STYLE.main[1], yel: STYLE.main[2],
    orange: STYLE.accent[0], white: STYLE.accent[1],
    walk: '#2c1a62', walkL: '#3a2470', town: '#3a2a7a', water: '#0a2a5a', ink: '#05020f', bad: '#ff3a5a', good: '#5affb0'
  };

  var TITLE = 'WALL GUIDE';
  var BPM = 104;
  var SPB = 60 / BPM;              // 1拍 約0.577秒
  var BAR = SPB * 4;
  var LEAD = 0.06;
  var FIRST = 4;                   // 歩き出す拍(前奏1小節のあと)
  var UNITS = 28;                  // 1拍=1区間。28拍で城壁を一周
  var NON = UNITS * 2;             // 灯り56個(拍の頭の大+跳ねの小)
  var SW = 2 / 3, SMALL = 0.3;     // 跳ねる8分: 拍の2/3で小さい灯り(区間の0.3の位置)
  var TIME_LIMIT = 19;             // 32拍 = 18.5秒。放置でも READY 0.8 + 18.5 + 余韻 1.6 = 20.9秒
  var PERF_D = 0.18, GOOD_D = 0.42; // 灯った瞬間の少女の位置のずれ(区間単位)
  var CREW = 6;
  var HIT_STOP = 0.35, OUTRO = 1.6;
  var GRAB_R = 150;
  var CX = W / 2, CY = Math.round(H * 0.47), R = 400, HW = 68;
  var A0 = Math.PI / 2, APU = (Math.PI * 2) / UNITS;
  var SWING_Y = Math.round(H * 0.82);
  var HUD_H = Math.round(H * 0.12);
  // 道の細り(門の塔)と寄り(修理柵・花車)
  var FEATS = [
    { u: 3.5, off: 34, hw: 38, kind: 'cart' }, { u: 7, off: 0, hw: 42, kind: 'gate' },
    { u: 10.5, off: -34, hw: 38, kind: 'fence' }, { u: 14, off: 0, hw: 42, kind: 'gate' },
    { u: 17.5, off: 34, hw: 38, kind: 'fence' }, { u: 21, off: 0, hw: 42, kind: 'gate' },
    { u: 24.5, off: -34, hw: 38, kind: 'cart' }
  ];

  // 伴奏(オリジナル): 跳ねる散歩歌。長・短の8分で弾む
  var MEL = [
    [['C5', SW], ['D5', 1 - SW], ['F5', SW], ['A5', 1 - SW], ['G5', 1], ['F5', 1]],
    [['D5', SW], ['F5', 1 - SW], ['A5', SW], ['G5', 1 - SW], ['F5', 1 + SW], ['R', 1 - SW]],
    [['A5', SW], ['C6', 1 - SW], ['A5', SW], ['F5', 1 - SW], ['G5', SW], ['A5', 1 - SW], ['G5', 1]],
    [['F5', SW], ['D5', 1 - SW], ['C5', SW], ['D5', 1 - SW], ['F5', 2]]
  ];
  var BASS = [
    [['F2', 1], ['A2', 1], ['C3', 1], ['A2', 1]],
    [['Bb2', 1], ['D3', 1], ['C3', 1], ['E2', 1]]
  ];
  var HAT = [];
  (function () { for (var i = 0; i < 4; i++) { HAT.push([i === 0 ? 'C7' : 'G6', 0.08]); HAT.push(['R', SW - 0.08]); HAT.push(['E6', 0.06]); HAT.push(['R', 1 - SW - 0.06]); } })();

  // ---- スプライト ----
  var GIRL_A = ['...hhhh...', '..hhhhhh..', '.hhssssh..', '.hsEssEsh.', '.hsssssh..', '..ssmms...', '..cccccc..', '.scccccs..', '..cccccc..', '..cc..cc..', '..ss..ss..', '..bb..bb..'];
  var GIRL_B = ['...hhhh...', '..hhhhhh..', '.hhssssh..', '.hsEssEsh.', '.hsssssh..', '..ssmms...', '..cccccc..', '.scccccs..', '..cccccc..', '.cc....cc.', '.ss....ss.', '.bb....bb.'];
  var GIRL_PAL = { h: '#ff2bd6', s: '#ffd0b0', E: '#05020f', m: '#ff5a7a', c: '#00f0ff', b: '#ffe14a' };
  var GIRL_WHITE = { h: '#ffffff', s: '#ffffff', E: '#ffffff', m: '#ffffff', c: '#ffffff', b: '#ffffff' };
  var FLAG = ['pppp..', 'ppppyy', 'pppp..'];
  var TOUR_A = ['.tttt.', 'tttttt', '.sEEs.', '.ssss.', 'kkkkkk', '.kkkk.', '.l..l.'];
  var TOUR_B = ['.tttt.', 'tttttt', '.sEEs.', '.ssss.', 'kkkkkk', '.kkkk.', 'l....l'];
  var TOUR_COLS = ['#ffe14a', '#5affb0', '#ff7a1a', '#00f0ff', '#ff2bd6', '#b08aff'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, beatN, onsetIdx, schedBar, readyT, beatPulse, hopT;
  var holding, gProg, gSide, bumpCD, warnT, grabHintT, stopT, stopX, stopY;
  var over, won, outroT, score, perfects, goods, misses, combo, maxCombo, prevBest, lit, crew, lost, milestone;
  var judgeW, judgeC, judgeT, joyT, gateFlash;
  var HOUSES = [];
  (function () {
    for (var ring = 0; ring < 3; ring++) {
      var rr = 110 + ring * 75, n = 6 + ring * 4;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2 + ring * 0.4;
        HOUSES.push({ x: CX + Math.cos(a) * rr, y: CY + Math.sin(a) * rr, s: 34 + ((i * 7 + ring * 3) % 3) * 8, c: (i + ring) % 3 });
      }
    }
  })();

  function wrapA(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function feat(u) {
    var off = 0, hw = HW;
    for (var i = 0; i < FEATS.length; i++) {
      var f = FEATS[i], d = Math.abs(u - f.u), span = 0.9;
      if (d < span + 0.6) {
        var w = d < span ? 1 : 0.5 + 0.5 * Math.cos(((d - span) / 0.6) * Math.PI);
        off += f.off * w;
        hw = Math.min(hw, HW + (f.hw - HW) * w);
      }
    }
    return { off: off, hw: hw };
  }
  function center(u) {
    var a = A0 + u * APU, f = feat(u), r = R + f.off;
    return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r, a: a, r: r, hw: f.hw };
  }
  function onsetTime(j) { return (FIRST + Math.floor(j / 2) + (j % 2 === 0 ? SW : 1)) * SPB; }
  function onsetPos(j) { return Math.floor(j / 2) + (j % 2 === 0 ? SMALL : 1); }
  function frontPos() {
    var b = songT / SPB - FIRST;
    if (b <= 0) return 0;
    if (b >= UNITS) return UNITS;
    var k = Math.floor(b), fr = b - k;
    return fr < SW ? k + SMALL * (fr / SW) : k + SMALL + (1 - SMALL) * ((fr - SW) / (1 - SW));
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = demoMode;
    songT = demoMode ? 3.3 * SPB : -LEAD;
    beatN = demoMode ? 3 : -1;
    onsetIdx = 0;
    schedBar = demoMode ? 99 : 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; hopT = 0;
    holding = demoMode; gProg = 0; gSide = 0; bumpCD = 0; warnT = 0; grabHintT = 0; stopT = 0; stopX = 0; stopY = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; lit = 0; crew = CREW; lost = []; milestone = false;
    judgeW = ''; judgeC = C.white; judgeT = 0; joyT = 0; gateFlash = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.35; }
  function girlXY() {
    var c = center(gProg);
    return { x: CX + Math.cos(c.a) * (c.r + gSide), y: CY + Math.sin(c.a) * (c.r + gSide) };
  }

  // ---- 伴奏(小節頭に1小節ずつ) ----
  function playBar(b) {
    if (demoMode || over) return;
    game.audio.melody(HAT, { tempo: BPM, wave: 'square', volume: 0.025 });
    if (b === 0) { game.audio.melody([['R', 4]], { tempo: BPM, wave: 'square', volume: 0.01, bass: BASS[0], bassWave: 'triangle', bassVolume: 0.13 }); return; }
    game.audio.melody(MEL[(b - 1) % 4], { tempo: BPM, wave: 'square', volume: 0.045, bass: BASS[b % 2], bassWave: 'triangle', bassVolume: 0.13 });
  }

  // ---- 拍クロック(1本だけ。跳ねの灯りも同じ時計から) ----
  function onBeat(n) { beatPulse = 1; }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar * BAR - LEAD <= songT && schedBar < 8) { playBar(schedBar); schedBar++; }
    while (onsetIdx < NON && songT >= onsetTime(onsetIdx)) { judgeOnset(onsetIdx); onsetIdx++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
  }

  // ---- 灯った瞬間の判定: 少女がその灯りの上にいるか ----
  function judgeOnset(j) {
    if (over) return;
    hopT = 1;
    var target = onsetPos(j), err = gProg - target, ae = Math.abs(err);
    var big = j % 2 === 1;
    var c = center(target), lx = CX + Math.cos(c.a) * (c.r + c.hw + 18), ly = CY + Math.sin(c.a) * (c.r + c.hw + 18);
    if (ae <= GOOD_D) {
      var perfect = ae <= PERF_D;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      lit++;
      score += (perfect ? 50 : 25) + Math.min(10, combo) * 3;
      if (perfect) perfects++; else goods++;
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.yel : C.cyan);
      if (demoMode) game.fx.burst(lx, ly, { color: C.yel, count: 4, speed: 160 });
      else if (big) game.feedback.good(lx, ly, { text: null, color: perfect ? C.yel : C.cyan, count: perfect ? 9 : 5, volume: 0.25 });
      else { game.fx.burst(lx, ly, { color: perfect ? C.yel : C.cyan, count: 4, speed: 150 }); game.audio.tone(perfect ? 'A5' : 'F5', 0.06, { wave: 'triangle', volume: 0.06 }); }
      if (!demoMode && lit === NON / 2 && !milestone) {
        milestone = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(lit + ' / ' + NON, W / 2, CY - 60, { color: C.yel, size: 84 });
      }
      for (var i = 0; i < FEATS.length; i++) if (FEATS[i].kind === 'gate' && big && Math.abs(target - FEATS[i].u) < 0.01) gateFlash = 0.5;
    } else {
      miss(girlXY().x, girlXY().y);
    }
    if (j === NON - 1) finish(crew > 0);
  }

  function miss(x, y) {
    misses++; combo = 0;
    if (stopT <= 0) { stopT = HIT_STOP; stopX = x; stopY = y; }   // 固定長。続けてMISSしても延びない
    say('MISS', C.bad);
    if (crew > 0) {
      crew--;
      var q = center(Math.max(-1.5, gProg - 0.62 * (crew + 1)));
      lost.push({ x: q.x, y: q.y, vx: (CX - q.x) * 0.35, vy: (CY - q.y) * 0.35, t: 0, c: TOUR_COLS[crew % TOUR_COLS.length] });
    }
    sfx(330, 0.2, { wave: 'sawtooth', volume: 0.05, slide: -200 });
    if (!demoMode && crew === 0) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO; holding = false;
    if (ok) {
      score += crew * 200;
      joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(CX + game.random(-300, 300), CY + game.random(-300, 300), { color: i % 2 ? C.yel : C.pink, count: 14, speed: 340 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 少女を運ぶ(本番もデモも同じ) ----
  function moveGuide(x, y) {
    var dx = x - CX, dy = y - CY, rho = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
    var du = wrapA(a - (A0 + gProg * APU)) / APU;
    if (Math.abs(du) > 2.5) return 'slip';
    var before = Math.floor(gProg * 2);
    gProg = Math.max(0, Math.min(Math.min(UNITS, frontPos() + 0.9), gProg + du));
    var c = center(gProg), side = rho - c.r, res = 'move';
    if (Math.abs(side) > c.hw) {
      side = side > 0 ? c.hw : -c.hw;
      if (bumpCD <= 0 && !over) { bumpCD = SPB; miss(x, y); res = 'bump'; }
    }
    gSide = side;
    if (Math.abs(side) > c.hw - 14) warnT = 0.25;
    if (res === 'move' && Math.floor(gProg * 2) > before) res = 'step';
    return res;
  }
  function grab(x, y) {
    if (!running || over) return false;
    var g = girlXY(), dx = x - g.x, dy = y - g.y;
    if (dx * dx + dy * dy <= GRAB_R * GRAB_R) { holding = true; return true; }
    grabHintT = 0.5;
    return false;
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    hopT = Math.max(0, hopT - dt * 5);
    if (judgeT > 0) judgeT -= dt;
    if (bumpCD > 0) bumpCD -= dt;
    if (warnT > 0) warnT -= dt;
    if (grabHintT > 0) grabHintT -= dt;
    if (joyT > 0) joyT -= dt;
    if (gateFlash > 0) gateFlash -= dt;
    for (var i = lost.length - 1; i >= 0; i--) {
      var l = lost[i];
      l.t += dt; l.x += l.vx * dt; l.y += l.vy * dt;
      if (l.t > 1.2) lost.splice(i, 1);
    }
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(stopX, stopY, { text: null, shake: 8 });
          if (crew <= 0) finish(false);
        } else game.fx.shake(5, 0.15);
      }
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 0.5) finish(crew > 0);
  }

  // ---- 描画 ----
  function nl(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, col + '38', w * 3.5);
    game.draw.line(x1, y1, x2, y2, col, w);
  }
  function box(x, y, s, col, w) {
    var h = s / 2;
    game.draw.line(x - h, y - h, x + h, y - h, col, w); game.draw.line(x + h, y - h, x + h, y + h, col, w);
    game.draw.line(x + h, y + h, x - h, y + h, col, w); game.draw.line(x - h, y + h, x - h, y - h, col, w);
  }
  function ringL(x, y, r, col, w, n) {
    n = n || 40;
    var px = x + r, py = y;
    for (var i = 1; i <= n; i++) {
      var a = (i / n) * Math.PI * 2, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      game.draw.line(px, py, nx, ny, col, w);
      px = nx; py = ny;
    }
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawBackground() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.45, C.bg1], [1, C.bg0]]);
    // 遠景: 外の畑の格子と堀
    for (var gx = 0; gx < W; gx += 90) game.draw.line(gx, 240, gx, H, '#1c1040', 2);
    for (var gy = 240; gy < H; gy += 90) game.draw.line(0, gy, W, gy, '#1c1040', 2);
    ringL(CX, CY, R + 150, C.water, 26, 48);
    ringL(CX, CY, R + 150 + Math.sin(t * 2) * 4, C.cyan + '50', 3, 48);
    ringL(CX, CY, R + 128, C.cyan + '30', 2, 48);
    // 町の家並み(屋根の箱)と広場の噴水
    for (var i = 0; i < HOUSES.length; i++) {
      var h = HOUSES[i], col = h.c === 0 ? C.pink + '90' : h.c === 1 ? C.cyan + '80' : C.yel + '70';
      game.draw.rect(h.x - h.s / 2, h.y - h.s / 2, h.s, h.s, C.town, 0.7);
      box(h.x, h.y, h.s, col, 3);
      var roof = h.s * 0.38;
      game.draw.line(h.x - roof, h.y + roof, h.x, h.y - roof, '#856890', 3);
      game.draw.line(h.x, h.y - roof, h.x + roof, h.y + roof, '#856890', 3);
      if ((i + Math.floor(t * 1.5)) % 7 === 0) game.draw.rect(h.x - 5, h.y - 5, 10, 10, C.yel, 0.8);
    }
    ringL(CX, CY, 46, C.cyan, 4, 24);
    ringL(CX, CY, 20 + Math.sin(t * 4) * 6, C.white + '90', 3, 16);
  }

  function drawWalkway() {
    var t = game.time.elapsed;
    var front = running ? frontPos() : 0;
    var STEP = 0.35, u, a0, a1;
    // 歩道の床(暗い太線)
    for (u = -1.2; u < UNITS + 0.01; u += STEP) {
      a0 = center(u); a1 = center(u + STEP);
      game.draw.line(a0.x, a0.y, a1.x, a1.y, C.walk, Math.min(a0.hw, a1.hw) * 2 + 10);
    }
    // 灯った道(先頭まで伸びる光)
    for (u = 0; u < front - 0.001; u += STEP) {
      a0 = center(u); a1 = center(Math.min(front, u + STEP));
      game.draw.line(a0.x, a0.y, a1.x, a1.y, C.cyan + '22', Math.min(a0.hw, a1.hw) * 2);
      game.draw.line(a0.x, a0.y, a1.x, a1.y, C.cyan + '70', 6);
    }
    // 縁(胸壁)。少女のそばが危ないと赤く点滅
    var hot = warnT > 0 && Math.floor(t * 14) % 2 === 0;
    for (u = -1.2; u < UNITS + 0.01; u += STEP) {
      a0 = center(u); a1 = center(u + STEP);
      var near = hot && Math.abs(u - gProg) < 0.8;
      var col = near ? C.bad : C.pink;
      for (var s = -1; s <= 1; s += 2) {
        var x0 = CX + Math.cos(a0.a) * (a0.r + s * a0.hw), y0 = CY + Math.sin(a0.a) * (a0.r + s * a0.hw);
        var x1 = CX + Math.cos(a1.a) * (a1.r + s * a1.hw), y1 = CY + Math.sin(a1.a) * (a1.r + s * a1.hw);
        nl(x0, y0, x1, y1, col, near ? 5 : 3);
      }
    }
  }

  function drawFeatures() {
    var t = game.time.elapsed;
    var front = running ? frontPos() : 0;
    for (var i = 0; i < FEATS.length; i++) {
      var f = FEATS[i], c = center(f.u);
      var soon = f.u - front > 0 && f.u - front < 1.5 && Math.floor(t * 10) % 2 === 0;
      if (f.kind === 'gate') {
        var gc = gateFlash > 0 && Math.abs(f.u - front) < 0.6 ? C.white : soon ? C.yel : C.orange;
        for (var s = -1; s <= 1; s += 2) {
          var r = R + s * (c.hw + 34);
          var x = CX + Math.cos(c.a) * r, y = CY + Math.sin(c.a) * r;
          game.draw.rect(x - 30, y - 30, 60, 60, C.walkL);
          box(x, y, 60, gc, 4);
          box(x, y, 34, gc + '80', 2);
        }
      } else {
        // 修理柵/花車: 道の寄った反対側をふさぐ
        var rr = R - (f.off > 0 ? 1 : -1) * 38;
        for (var k = -1; k <= 1; k++) {
          var q = A0 + (f.u + k * 0.45) * APU;
          var bx = CX + Math.cos(q) * rr, by = CY + Math.sin(q) * rr;
          var col = soon ? C.bad : C.orange;
          game.draw.rect(bx - 22, by - 22, 44, 44, C.walkL);
          box(bx, by, 44, col, 4);
          if (f.kind === 'fence') { game.draw.line(bx - 22, by - 22, bx + 22, by + 22, col, 3); game.draw.line(bx - 22, by + 22, bx + 22, by - 22, col, 3); }
          else { game.draw.circle(bx, by - 6, 9, C.pink); game.draw.circle(bx + 10, by + 6, 7, C.yel); game.draw.circle(bx - 10, by + 7, 7, C.cyan); }
        }
      }
    }
    // 正門(出発と帰着)
    var g0 = center(0);
    nl(g0.x - 90, g0.y + 10, g0.x + 90, g0.y + 10, C.yel, 4);
    game.draw.rect(g0.x - 112, g0.y - 20, 22, 60, C.walkL); box(g0.x - 101, g0.y + 10, 30, C.yel, 3);
    game.draw.rect(g0.x + 90, g0.y - 20, 22, 60, C.walkL); box(g0.x + 101, g0.y + 10, 30, C.yel, 3);
  }

  function drawLanterns() {
    var t = game.time.elapsed;
    var front = running ? frontPos() : 0;
    for (var j = 0; j < NON; j++) {
      var p = onsetPos(j), c = center(p), big = j % 2 === 1;
      var x = CX + Math.cos(c.a) * (c.r + c.hw + 18), y = CY + Math.sin(c.a) * (c.r + c.hw + 18);
      var on = p <= front + 0.001, next = j === onsetIdx && running && !over;
      var r = big ? 12 : 7;
      if (on) { game.draw.circle(x, y, r * 2.2, C.yel, 0.18); game.draw.circle(x, y, r, C.yel); }
      else game.draw.circle(x, y, r * 0.7, '#4a3a6a');
      if (next) {
        ringL(x, y, r + 8 + Math.sin(t * 12) * 3, C.white, 3, 14);
        game.draw.line(x, y, c.x, c.y, C.yel + '75', 4);
        ringL(c.x, c.y, big ? 23 : 16, C.yel, 4, 16);
      }
    }
  }

  function drawCrew() {
    var t = game.time.elapsed;
    var hop = Math.abs(Math.sin(beatPulse * Math.PI)) * 10;
    for (var i = crew - 1; i >= 0; i--) {
      var c = center(gProg - 0.62 * (i + 1));
      var fr = (Math.floor(Math.max(0, songT) / SPB) + i) % 2 === 0 ? TOUR_A : TOUR_B;
      game.draw.sprite(fr, { t: TOUR_COLS[i % TOUR_COLS.length], s: '#ffd0b0', E: C.ink, k: '#3a2a7a', l: '#ffffff' }, c.x, c.y - hop * (i % 2 ? 1 : 0.6), 6, { anchor: 'center' });
    }
    for (var k = 0; k < lost.length; k++) {
      var l = lost[k];
      game.draw.sprite(TOUR_B, { t: l.c, s: '#ffd0b0', E: C.ink, k: '#3a2a7a', l: '#ffffff' }, l.x, l.y - Math.abs(Math.sin(l.t * 10)) * 14, 6, { anchor: 'center', alpha: Math.max(0, 1 - l.t / 1.2) });
    }
  }

  function drawGirl() {
    var t = game.time.elapsed;
    var g = girlXY();
    var frozen = stopT > 0;
    var jump = joyT > 0 ? Math.abs(Math.sin(t * 12)) * 22 : hopT * 16;
    var art = Math.floor(gProg * 2) % 2 === 0 ? GIRL_A : GIRL_B;
    var big = frozen ? 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.6 : 1;
    if (frozen) game.draw.circle(g.x, g.y - 20, 60 * big, C.white, 0.35);
    game.draw.sprite(art, frozen ? GIRL_WHITE : GIRL_PAL, g.x, g.y - 18 - jump, 7 * big, { anchor: 'center' });
    // 小旗(頭上で揺れる)
    var fx = g.x + 30, fy = g.y - 70 - jump + Math.sin(t * 6) * 4;
    game.draw.line(g.x + 26, g.y - 18 - jump, fx, fy - 20, C.white, 4);
    game.draw.sprite(FLAG, { p: C.pink, y: C.yel }, fx + 22, fy - 26, 7, { anchor: 'center' });
    if (!holding && running && !over) ringL(g.x, g.y - 18, 70 + Math.sin(t * 8) * 6 + (grabHintT > 0 ? 20 : 0), grabHintT > 0 && Math.floor(t * 16) % 2 === 0 ? C.yel : C.white, 4, 28);
  }

  // 跳ねる拍の目印(親指ゾーン): 大きい点=拍の頭、小さい点=跳ねの裏。光の玉が長・短で跳び移る
  function drawSwingBar() {
    var t = game.time.elapsed;
    var y = SWING_Y, x0 = 150, step = 230;
    game.draw.rect(60, y - 70, W - 120, 140, C.ink, 0.6);
    nl(60, y + 50, W - 60, y + 50, C.pink, 2);
    for (var i = 0; i < 4; i++) {
      var bx = x0 + i * step, sx = bx + step * SW;
      game.draw.circle(bx, y + 20, 22, '#5a4a9a'); game.draw.circle(sx, y + 20, 12, '#5a4a9a');
    }
    if (!running) return;
    var f = Math.max(0, songT) / SPB, n = Math.floor(f), fr = f - n, inBar = n % 4;
    var bx2 = x0 + inBar * step;
    var fromX, toX, ph;
    if (fr < SW) { fromX = bx2; toX = bx2 + step * SW; ph = fr / SW; }
    else { fromX = bx2 + step * SW; toX = inBar === 3 ? x0 + 4 * step : bx2 + step; ph = (fr - SW) / (1 - SW); }
    var on = fr < 0.15 ? bx2 : fr >= SW && fr < SW + 0.12 ? bx2 + step * SW : -1;
    if (on > 0) { game.draw.circle(on, y + 20, on === bx2 ? 30 : 18, C.yel, 0.9); }
    var ballX = fromX + (toX - fromX) * ph, ballY = y - Math.sin(ph * Math.PI) * (fr < SW ? 70 : 40);
    if (ballX > W - 70) ballX = x0 + (ballX - (x0 + 4 * step));
    game.draw.circle(ballX, ballY, 26, C.cyan, 0.3);
    game.draw.circle(ballX, ballY, 15, C.cyan);
  }

  function drawHud(play) {
    game.draw.gradient(0, HUD_H, [[0, '#1a0838'], [1, '#07031a']]);
    nl(0, HUD_H - 4, W, HUD_H - 4, C.pink, 3);
    if (!play) return;
    txt('SCORE ' + score, 40, 66, 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 130, 30, C.yel, 'left');
    for (var i = 0; i < CREW; i++) {
      var on = i < crew;
      game.draw.sprite(TOUR_A, { t: on ? TOUR_COLS[i] : '#3a2a6a', s: on ? '#ffd0b0' : '#3a2a6a', E: C.ink, k: on ? '#3a2a7a' : '#2a1a4a', l: on ? '#ffffff' : '#2a1a4a' }, W - 360 + i * 60, 66, 6, { anchor: 'center' });
    }
    txt(lit + ' / ' + NON, W - 46, 140, 34, C.white, 'right');
    var prog = Math.max(0, Math.min(1, frontPos() / UNITS));
    game.draw.rect(40, 180, W - 80, 16, C.ink);
    game.draw.rect(40, 180, (W - 80) * prog, 16, C.cyan);
    if (combo >= 4) txt('COMBO ' + combo, W / 2 + 40, 130, 34, C.yel);
  }

  function drawScene() {
    drawBackground();
    drawWalkway();
    drawFeatures();
    drawLanterns();
    drawCrew();
    drawGirl();
    drawSwingBar();
    if (running && !over) {
      txt(holding ? '灯りの先頭と歩調を合わせる' : '案内係を押さえてなぞる', CX, H * 0.914, 38, C.white);
    }
    if (judgeT > 0) txt(judgeW, CX, CY + 10, judgeW === 'MISS' ? 80 : 60, judgeC);
  }

  // ---- ATTRACT: 1小節あまり跳ねる拍どおりに案内し、そのあと立ち止まって遅れ(MISS)観光客が一人はぐれる ----
  var demo = { t: 0, x: CX, y: CY + R };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > 11 * SPB) initGame(true);
    var b = songT / SPB;
    var target = b < 9 ? frontPos() : 5;
    var q = center(target);
    var x = CX + Math.cos(q.a) * q.r, y = CY + Math.sin(q.a) * q.r;
    moveGuide(x, y);
    demo.x = x; demo.y = y;
    tickWorld(dt);
  }

  var guideFinger = null, grabDX = 0, grabDY = 0;
  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0 || holding) return;
    if (!grab(x, y)) game.audio.tone('C3', 0.06, { wave: 'triangle', volume: 0.06 });
    else {
      var g = girlXY();
      guideFinger = id; grabDX = g.x - x; grabDY = g.y - y;
      game.audio.tone('E5', 0.06, { wave: 'sine', volume: 0.10 });
    }
  });
  game.onMove(function (x, y, id) {
    if (state !== S.PLAYING || !holding || id !== guideFinger || over || readyT > 0) return;
    var r = moveGuide(x + grabDX, y + grabDY);
    if (r === 'bump') game.fx.burst(x, y, { color: C.bad, count: 5, speed: 160 });
    else if (r === 'step') game.audio.tone(205, 0.06, { wave: 'triangle', volume: 0.07, slide: -29 });
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || !holding || id !== guideFinger) return;
    holding = false; guideFinger = null;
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
      game.draw.hand(demo.x, demo.y, { press: true, scale: 14 });
      txt(TITLE, W / 2, 86 + Math.sin(t * 3) * 4, 100, C.cyan);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.yel);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.955, 52, C.yel);
      else txt('TAP TO START', W / 2, H * 0.955, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 880, C.ink, 0.9);
      nl(86, 316, W - 86, 316, C.pink, 3); nl(86, 1164, W - 86, 1164, C.pink, 3);
      nl(86, 316, 86, 1164, C.pink, 3); nl(W - 86, 316, W - 86, 1164, C.pink, 3);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 540, 66, C.white);
      txt(lit + ' / ' + NON, W / 2, 640, 64, C.yel);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, C.white);
      txt('COMBO ' + maxCombo, W / 2, 820, 48, C.cyan);
      for (var i = 0; i < crew; i++) game.draw.sprite(TOUR_A, { t: TOUR_COLS[i], s: '#ffd0b0', E: C.ink, k: '#3a2a7a', l: '#ffffff' }, W / 2 - (crew - 1) * 35 + i * 70, 890, 7, { anchor: 'center' });
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 970, 60, C.yel);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 970, 46, C.yel);
      if (!won) txt('あと' + Math.max(1, NON - onsetIdx) + '個', W / 2, 1050, 56, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1120, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, lit: lit, total: NON, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, crew: crew };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; beatN = -1; onsetIdx = 0; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', CX, CY, 120, C.yel);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', CX, CY - 120, 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
