// K-X-0031v3-spinning-wheel-spiral-waltz.js
// 糸車の渦巻きワルツ — 円周に沿って渦巻き状に伸びる音符の長さだけ、三拍子の拍ごとに糸車を指でぐるりと回し、拍の頭ごとに結び目を釘へ届けて糸をつなぐ
// 操作: 糸車のまわりのどこでも押さえ、離さずに時計回りの円を描いて回す(指の回した角度だけ車が回る。逆回しは歯止めで止まる)。車のまわりに釘が3本(上・右下・左下)。車の外に渦巻き状に並ぶ色の帯が、これからの拍ごとに回す長さ(1目盛り=釘1本ぶん=1/3周、赤い長い帯=ぐるりと1周)。車の結び目(黄色の玉)がいまの帯の終わりの釘を通る瞬間を、その拍の頭に合わせる(拍の頭からのずれでPERFECT/GOOD。釘で待って拍の頭に通してもよい)。早すぎ(回しすぎ)・届かないとMISSで糸が切れる(遅れた時は次の拍を今いる釘から数え直し)。後半ほど1拍で1周する赤い帯が増える(1拍前に帯が点滅し風切り音で予告)
// 終わり: 96BPMの3拍子・前奏1小節+6小節(約13秒・18拍)を回し切ればCLEAR(判定点+連続+1周の拍は1.5倍+残りの糸)。糸が4回切れるとGAME OVER
// @mechanic: rotate_gesture
// @theme: spinning_wheel_spiral_waltz
// 世界観: 夜なべの機織り小屋で、頭巾の紡ぎ手が大きな糸車の前に座り、三拍子の拍ごとに決まった長さだけ車をぐるりと回して、毛のかたまりを一本の糸につないで糸巻きに巻き取っていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・つないだ拍の数・PERFECT/GOOD/MISS数・最大連続・残りの糸
// スタイル: 90s LOW POLY
// @art-direction: fabric
var STYLE = { bg: ['#2a2440', '#5a4648'], main: ['#c8925a', '#e8d8b0', '#6a9ac8'], accent: ['#ff6a4a', '#ffe066'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s LOW POLY: 面は横ストリップのベタ塗り、輪郭は line、頂点を細かく揺らし、遠くはフォグ色で潰す
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], wood: STYLE.main[0], yarn: STYLE.main[1], cloth: STYLE.main[2],
    red: STYLE.accent[0], yel: STYLE.accent[1],
    fog: '#6a5a6a', dark: '#1a1420', woodD: '#7a5030', floor: '#5a4030', floorL: '#6e5038', good: '#8ae07a', bad: '#ff4a4a', white: '#fff4e0', ink: '#120c14'
  };

  var TITLE = 'WHEEL WALTZ';
  var BPM = 96;
  var SPB = 60 / BPM;              // 1拍 0.625秒
  var BEATS = 3;                   // 3拍子
  var BAR = SPB * BEATS;
  var LEAD = 0.06;
  var FIRST = 3;                   // 回し始める拍(前奏1小節のあと)
  var SWEEPS = [1, 1, 1, 2, 1, 1, 3, 1, 1, 1, 1, 2, 3, 1, 1, 3, 2, 1];   // 拍ごとに回す釘の数(1=1/3周, 3=1周)
  var NB = SWEEPS.length;          // 18拍
  var END_BEAT = FIRST + NB;       // 21拍 = 13.1秒
  var TIME_LIMIT = 14;             // 放置でも READY 0.8 + 13.1 + 余韻 1.6 = 15.5秒
  var PEG = (Math.PI * 2) / 3;
  var PERF_T = 0.075, GOOD_T = 0.16; // 結び目が釘を通る時刻と拍の頭のずれ(秒)
  var SNAP_MAX = 4;
  var HIT_STOP = 0.35, OUTRO = 1.6;
  var CX = W / 2, CY = Math.round(H * 0.44), RIM = 300, RIM_IN = 262, HUB = 46;
  var SP0 = RIM + 62;              // 渦巻きの内側の半径
  var DOTS_Y = Math.round(H * 0.9);
  var HUD_H = Math.round(H * 0.12);

  // 伴奏(オリジナル): 夜なべのワルツ。1拍目に低音、2・3拍目に和音
  var MEL = [
    [['E5', 1.5], ['D5', 0.5], ['C5', 1]],
    [['G5', 2], ['E5', 1]],
    [['F5', 1], ['A5', 1], ['G5', 1]],
    [['E5', 1], ['D5', 1], ['C5', 1]],
    [['A5', 1.5], ['G5', 0.5], ['F5', 1]],
    [['E5', 1], ['G5', 1], ['C6', 1]]
  ];
  var BASS = [
    [['C3', 1], ['G3', 1], ['G3', 1]],
    [['A2', 1], ['E3', 1], ['E3', 1]],
    [['F2', 1], ['C3', 1], ['C3', 1]],
    [['G2', 1], ['D3', 1], ['D3', 1]]
  ];
  var TICK = [['G6', 0.1], ['R', 0.9], ['D6', 0.08], ['R', 0.92], ['D6', 0.08], ['R', 0.92]];

  // ---- スプライト(大きいドット) ----
  var SPIN_A = ['...rrrr.....', '..rrrrrr....', '.rrsssssr...', '.rsEssEsr...', '..sssssss...', '...ssmss....', '..ccccccc...', '.ccccccccs..', 'sccccccccss.', '.cccccccc...', '.aaaaaaaa...', '..aa..aa....', '..ss...ss...', '..bb....bb..'];
  var SPIN_B = ['...rrrr.....', '..rrrrrr....', '.rrsssssr...', '.rsEssEsr...', '..sssssss...', '...ssmss....', '..ccccccc...', '.ccccccccs..', 'sccccccccss.', '.cccccccc...', '.aaaaaaaa...', '..aa..aa....', '..ss..ss....', '..bb..bb....'];
  var SPIN_JOY = ['s..rrrr...s.', 's.rrrrrr..s.', '.rrsssssr.s.', '.rsEssEsr.c.', '..sssssss.c.', '...smmms..c.', '..ccccccccc.', '.cccccccc...', '.cccccccc...', '.cccccccc...', '.aaaaaaaa...', '..aa..aa....', '..ss...ss...', '..bb....bb..'];
  var SPIN_SAD = ['............', '...rrrr.....', '..rrrrrr....', '.rrsssssr...', '.rsEEsEEr...', '..sssssss...', '...smmms....', '..ccccccc...', '.ccccccccs..', 'sccccccccss.', '.aaaaaaaa...', '..aa..aa....', '..ss...ss...', '..bb....bb..'];
  var SPIN_PAL = { r: '#ff6a4a', s: '#f0c8a0', E: '#120c14', m: '#a04040', c: '#6a9ac8', a: '#e8d8b0', b: '#3a2a20' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, beatN, schedBar, readyT, beatPulse, cueT;
  var theta, lastA, base, judged, pegPass, holding, backT, stopT, stopX, stopY, snapT, snapA;
  var over, won, outroT, score, perfects, goods, misses, combo, maxCombo, prevBest, joined, wound, milestone;
  var judgeW, judgeC, judgeT, joyT, sadT, barOk;

  function wrapA(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function barOf(n) { return Math.floor(n / BEATS); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = demoMode;
    songT = demoMode ? 2 * SPB : -LEAD;
    beatN = demoMode ? 2 : -1;
    schedBar = demoMode ? 99 : 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; cueT = 0;
    theta = 0; lastA = null; base = 0; judged = 0; pegPass = 0; holding = demoMode; backT = 0;
    stopT = 0; stopX = 0; stopY = 0; snapT = 0; snapA = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; joined = 0; wound = 0; milestone = false;
    judgeW = ''; judgeC = C.white; judgeT = 0; joyT = 0; sadT = 0; barOk = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.45; }
  function threadsLeft() { return Math.max(0, SNAP_MAX - misses); }
  function beadXY() { var a = -Math.PI / 2 + theta; return { x: CX + Math.cos(a) * (RIM - 18), y: CY + Math.sin(a) * (RIM - 18) }; }

  // ---- 伴奏(小節頭に1小節ずつ) ----
  function playBar(b) {
    if (demoMode || over) return;
    game.audio.melody(TICK, { tempo: BPM, wave: 'triangle', volume: 0.05 });
    if (b === 0) { game.audio.melody([['R', 3]], { tempo: BPM, wave: 'square', volume: 0.01, bass: BASS[0], bassWave: 'triangle', bassVolume: 0.13 }); return; }
    game.audio.melody(MEL[(b - 1) % MEL.length], { tempo: BPM, wave: 'triangle', volume: 0.07, bass: BASS[(b - 1) % 4], bassWave: 'triangle', bassVolume: 0.13 });
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(n) {
    beatPulse = 1;
    if (over) return;
    // 1拍前の予告: 次の帯が1周(3目盛り)なら点滅+風切り音
    var nk = n - FIRST + 1;
    if (nk >= 0 && nk < NB && SWEEPS[nk] === 3) { cueT = SPB; sfx(300, 0.35, { wave: 'sine', volume: 0.07, slide: 600 }); }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar * BAR - LEAD <= songT && schedBar < 8) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
  }

  // ---- 判定: 結び目が帯の終わりの釘を通った時刻と、その拍の頭とのずれ(dtime=null は届かなかった) ----
  function tgtNow() { return base + (judged < NB ? SWEEPS[judged] : 0) * PEG; }
  function beatTime(k) { return (FIRST + k + 1) * SPB; }
  function resolve(k, dtime) {
    var b = beadXY();
    var big = SWEEPS[k] === 3;
    var reach = base + SWEEPS[k] * PEG;
    judged = k + 1;
    if (dtime !== null && Math.abs(dtime) <= GOOD_T) {
      var perfect = Math.abs(dtime) <= PERF_T;
      base = reach;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      joined++; wound += SWEEPS[k];
      score += Math.round(((perfect ? 100 : 60) * (big ? 1.5 : 1)) + Math.min(10, combo) * 5);
      if (perfect) perfects++; else goods++;
      barOk++;
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.yel : C.good);
      if (demoMode) game.fx.burst(b.x, b.y, { color: C.yel, count: 6, speed: 200 });
      else {
        game.feedback.good(b.x, b.y, { text: null, color: perfect ? C.yel : C.good, count: perfect ? 10 : 6, volume: big ? 0.45 : 0.3 });
        if (joined === 9 && !milestone) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup('9 / ' + NB, W / 2, CY - RIM - 140, { color: C.yel, size: 80 });
        }
      }
    } else {
      miss(b.x, b.y);
      base = dtime === null ? Math.round(theta / PEG) * PEG : reach;   // 遅れたら今いる釘から数え直し
    }
    if (!demoMode && misses >= SNAP_MAX) { finish(false); return; }
    if (k % BEATS === BEATS - 1) {
      if (barOk === 3 && !demoMode) { game.audio.play('se_powerup', 0.3); game.fx.popup('x3', CX, CY, { color: C.yarn, size: 64 }); }
      barOk = 0;
    }
    if (judged >= NB && !demoMode) finish(misses < SNAP_MAX);
  }

  function miss(x, y) {
    misses++; combo = 0; sadT = 0.9;
    if (stopT <= 0) { stopT = HIT_STOP; stopX = x; stopY = y; }   // 固定長。続けても延びない
    snapT = 1; snapA = -Math.PI / 2 + theta;
    say('MISS', C.bad);
    sfx(260, 0.2, { wave: 'sawtooth', volume: 0.06, slide: -160 });   // 糸が切れる音
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO; holding = false;
    if (ok) {
      score += threadsLeft() * 150;
      joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(CX + game.random(-280, 280), CY + game.random(-280, 280), { color: i % 2 ? C.yel : C.yarn, count: 14, speed: 340 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 車を回す(本番もデモも同じ) ----
  function turnTo(x, y) {
    var dx = x - CX, dy = y - CY;
    if (dx * dx + dy * dy < 70 * 70) { lastA = null; return 'center'; }
    var a = Math.atan2(dy, dx);
    if (lastA === null) { lastA = a; return 'start'; }
    var d = wrapA(a - lastA);
    lastA = a;
    if (d < 0) { if (d < -0.08) { backT = 0.2; return 'back'; } return 'still'; }   // 逆回しは歯止めで止まる
    d = Math.min(d, 1.0);
    var before = Math.floor(theta / PEG + 0.001);
    theta += d;
    if (running && !over && judged < NB && theta >= tgtNow()) {
      var k = judged;
      resolve(k, songT - beatTime(k));
      if (judged === k + 1 && combo > 0) return 'hit';
    }
    if (Math.floor(theta / PEG + 0.001) > before) { pegPass = 0.25; return 'peg'; }
    return 'turn';
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (running && !over && judged < NB && songT > beatTime(judged) + GOOD_T) resolve(judged, null);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (cueT > 0) cueT -= dt;
    if (judgeT > 0) judgeT -= dt;
    if (joyT > 0) joyT -= dt;
    if (sadT > 0) sadT -= dt;
    if (backT > 0) backT -= dt;
    if (pegPass > 0) pegPass -= dt;
    if (snapT > 0) snapT -= dt * 1.2;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(stopX, stopY, { text: null, shake: 8 });
          if (misses >= SNAP_MAX) finish(false);
        } else game.fx.shake(5, 0.15);
      }
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 0.5) finish(misses < SNAP_MAX);
  }

  // ---- 描画(ローポリ) ----
  var shadeCache = {};
  function shade(hex, f) {
    var key = hex + f.toFixed(2);
    if (shadeCache[key]) return shadeCache[key];
    var r = parseInt(hex.substr(1, 2), 16), g = parseInt(hex.substr(3, 2), 16), b = parseInt(hex.substr(5, 2), 16);
    function c(v) { v = Math.max(0, Math.min(255, Math.round(v * f))); return (v < 16 ? '0' : '') + v.toString(16); }
    shadeCache[key] = '#' + c(r) + c(g) + c(b);
    return shadeCache[key];
  }
  function jit(i) { return Math.sin(i * 12.9 + Math.floor(game.time.elapsed * 10) * 7.3) * 1.4; }
  function fillPoly(pts, col, step) {
    step = step || 3;
    var minY = 1e9, maxY = -1e9, i;
    for (i = 0; i < pts.length; i++) { if (pts[i][1] < minY) minY = pts[i][1]; if (pts[i][1] > maxY) maxY = pts[i][1]; }
    for (var y = Math.floor(minY); y < maxY; y += step) {
      var yc = y + step / 2, xl = 1e9, xr = -1e9;
      for (i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
          var x = a[0] + ((yc - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
          if (x < xl) xl = x;
          if (x > xr) xr = x;
        }
      }
      if (xr > xl) game.draw.rect(xl, y, xr - xl + 1, step, col);
    }
  }
  function outline(pts, col, w) {
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      game.draw.line(a[0], a[1], b[0], b[1], col, w);
    }
  }
  function polar(r, a, i) { return [CX + Math.cos(a) * r + jit(i), CY + Math.sin(a) * r + jit(i + 5)]; }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 5, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.55, C.bg1], [1, '#3a2a28']]);
    // 奥の壁の板(フォグで霞む)
    for (var i = 0; i < 9; i++) {
      var x = i * 124 - 20;
      game.draw.rect(x, 230, 118, 1080, i % 2 ? '#463a4a' : '#4e4050');
      game.draw.line(x, 230, x, 1310, C.dark, 3);
    }
    // 窓と月
    var win = [[760, 300], [1000, 290], [1004, 560], [764, 570]];
    fillPoly(win, '#1c2448', 4);
    fillPoly([[880, 360], [930, 352], [944, 400], [900, 420], [866, 398]], '#e8e0b0', 3);
    outline(win, C.woodD, 8);
    game.draw.line(882, 295, 884, 565, C.woodD, 6);
    // Folded cloth and hanging dye skeins place the wheel in a working room.
    fillPoly([[46, 382], [309, 369], [322, 605], [58, 623]], '#332939', 4);
    for (var roll = 0; roll < 4; roll++) {
      var rx = 77 + roll * 57, ry = 432 + (roll % 2) * 28;
      var col = [C.cloth, '#a36565', '#90a58d', C.yarn][roll];
      game.draw.line(rx, 383, rx, ry, C.woodD, 5);
      for (var strand = 0; strand < 5; strand++) {
        game.draw.line(rx - 18 + strand * 8, ry, rx - 12 + strand * 6, ry + 92, shade(col, 0.76 + strand * 0.07), 9);
      }
      game.draw.line(rx - 17, ry + 48, rx + 16, ry + 48, C.woodD, 5);
    }
    game.draw.rect(54, 596, 269, 19, '#78524a');
    for (var fold = 0; fold < 3; fold++) {
      game.draw.rect(87 + fold * 60, 550 + (fold % 2) * 15, 80, 27, [C.cloth, '#a87072', C.yarn][fold]);
    }
    // 梁
    fillPoly([[0, 236], [W, 236], [W, 282], [0, 290]], C.woodD, 4);
    // 床(奥ほどフォグ色)
    var fl = [[-200, 1310], [W + 200, 1310], [W + 200, H], [-200, H]];
    fillPoly(fl, C.floor, 6);
    for (var k = 0; k < 6; k++) {
      var yy = 1310 + k * k * 18 + k * 30;
      game.draw.line(0, yy, W, yy, C.floorL, 3);
    }
    for (var p = -4; p <= 4; p++) game.draw.line(CX + p * 120, 1310, CX + p * 420, H, C.dark, 2);
    game.draw.rect(0, 1300, W, 24, C.fog, 0.35);
    // 漂う毛くず
    for (var f = 0; f < 10; f++) {
      var fx = (f * 211 + t * 20 * (f % 3 + 1)) % W, fy = 400 + ((f * 337) % 800) + Math.sin(t + f) * 20;
      game.draw.rect(fx, fy, 6, 6, C.yarn, 0.35);
    }
  }

  function drawWheel() {
    var rot = -Math.PI / 2 + theta;
    var i, a0, a1, pts;
    // 脚(三角の板)
    fillPoly([[CX - 30, CY], [CX + 30, CY], [CX + 170, 1420], [CX + 110, 1420]], shade(C.wood, 0.7), 4);
    fillPoly([[CX - 30, CY], [CX + 30, CY], [CX - 110, 1420], [CX - 170, 1420]], shade(C.wood, 0.85), 4);
    // 輻(スポーク)6本
    for (i = 0; i < 6; i++) {
      var sa = rot + i * (Math.PI / 3);
      var nx = Math.cos(sa + Math.PI / 2) * 9, ny = Math.sin(sa + Math.PI / 2) * 9;
      pts = [[CX + nx, CY + ny], [CX - nx, CY - ny], [CX + Math.cos(sa) * RIM_IN - nx, CY + Math.sin(sa) * RIM_IN - ny], [CX + Math.cos(sa) * RIM_IN + nx, CY + Math.sin(sa) * RIM_IN + ny]];
      fillPoly(pts, shade(C.wood, 0.75 + 0.25 * Math.cos(sa + 2.2)), 3);
    }
    // 縁(16面の輪。面ごとに明るさを変えるフラットシェード)
    for (i = 0; i < 16; i++) {
      a0 = rot + (i / 16) * Math.PI * 2; a1 = rot + ((i + 1) / 16) * Math.PI * 2;
      var mid = (a0 + a1) / 2;
      pts = [polar(RIM, a0, i), polar(RIM, a1, i + 1), polar(RIM_IN, a1, i + 21), polar(RIM_IN, a0, i + 20)];
      fillPoly(pts, shade(C.wood, 0.62 + 0.38 * (0.5 + 0.5 * Math.cos(mid + 2.3))), 3);
      game.draw.line(pts[0][0], pts[0][1], pts[1][0], pts[1][1], C.dark, 3);
      game.draw.line(pts[2][0], pts[2][1], pts[3][0], pts[3][1], C.woodD, 2);
    }
    // 軸
    pts = [];
    for (i = 0; i < 6; i++) pts.push(polar(HUB + beatPulse * 6, rot + (i * Math.PI) / 3, i + 40));
    fillPoly(pts, shade(C.wood, 1.15), 3);
    outline(pts, C.dark, 3);
    // 結び目(車について回る黄色の玉)
    var b = beadXY();
    var frozen = stopT > 0;
    var big = frozen ? 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.8 : 1;
    if (frozen) game.draw.circle(b.x, b.y, 44 * big, C.white, 0.4);
    game.draw.circle(b.x, b.y, 22 * big, frozen ? C.white : C.dark);
    game.draw.circle(b.x, b.y, 16 * big, frozen ? C.white : C.yel);
    if (pegPass > 0) game.draw.circle(b.x, b.y, 30 + pegPass * 40, C.yel, pegPass * 1.5);
    // 切れた糸のほつれ
    if (snapT > 0) {
      for (var k = 0; k < 5; k++) {
        var fa = snapA + (k - 2) * 0.25, fr = RIM + 10 + (1 - snapT) * 60;
        game.draw.line(CX + Math.cos(snapA) * RIM, CY + Math.sin(snapA) * RIM, CX + Math.cos(fa) * fr, CY + Math.sin(fa) * fr + (1 - snapT) * 30, C.yarn, 3);
      }
    }
    // 歯止め(逆回し)
    if (backT > 0) game.draw.circle(CX, CY, HUB + 20, C.bad, 0.4);
    // 3本の釘(上・右下・左下)
    for (i = 0; i < 3; i++) {
      var pa = -Math.PI / 2 + i * PEG;
      var tip = [CX + Math.cos(pa) * (RIM + 8), CY + Math.sin(pa) * (RIM + 8)];
      var l = [CX + Math.cos(pa - 0.07) * (RIM + 46), CY + Math.sin(pa - 0.07) * (RIM + 46)];
      var r = [CX + Math.cos(pa + 0.07) * (RIM + 46), CY + Math.sin(pa + 0.07) * (RIM + 46)];
      var tri = [tip, l, r];
      var hit = running && Math.abs(wrapA(-Math.PI / 2 + tgtNow() - pa)) < 0.1 && !over;
      fillPoly(tri, hit ? C.yel : shade(C.yarn, 0.8), 2);
      outline(tri, C.dark, 3);
    }
  }

  // 渦巻きの音符: いまの帯から先の4拍ぶんを、円周に沿って外へ巻いて並べる
  function drawSpiral() {
    var t = game.time.elapsed;
    if (!running && state !== S.ATTRACT) return;
    var start = -Math.PI / 2 + base;
    var cum = 0, k;
    var prog = Math.max(0, theta - base);
    for (k = judged; k < Math.min(NB, judged + 4); k++) {
      var len = SWEEPS[k] * PEG;
      var big = SWEEPS[k] === 3, cur = k === judged;
      var col = big ? C.red : SWEEPS[k] === 2 ? C.cloth : C.good;
      if (big && cur && cueT > 0 && Math.floor(t * 12) % 2 === 0) col = C.white;
      if (!cur) col = shade(col, 0.7);
      var n = Math.max(4, Math.round(len / 0.12));
      for (var i = 0; i < n; i++) {
        var p0 = cum + (len * i) / n, p1 = cum + (len * (i + 1)) / n;
        var r0 = SP0 + (p0 / (Math.PI * 2)) * 26, r1 = SP0 + (p1 / (Math.PI * 2)) * 26;
        var x0 = CX + Math.cos(start + p0) * r0, y0 = CY + Math.sin(start + p0) * r0;
        var x1 = CX + Math.cos(start + p1) * r1, y1 = CY + Math.sin(start + p1) * r1;
        game.draw.line(x0, y0, x1, y1, C.dark, cur ? 22 : 16);
        game.draw.line(x0, y0, x1, y1, col, cur ? 14 : 9);
        if (cur && p1 <= prog) game.draw.line(x0, y0, x1, y1, C.white, 6);   // 回した分が糸になる
      }
      // 帯の終わり(拍の頭で着く釘)
      var pe = cum + len, re = SP0 + (pe / (Math.PI * 2)) * 26;
      var ex = CX + Math.cos(start + pe) * re, ey = CY + Math.sin(start + pe) * re;
      game.draw.circle(ex, ey, cur ? 16 + beatPulse * 6 : 10, C.dark);
      game.draw.circle(ex, ey, cur ? 11 + beatPulse * 6 : 7, cur ? C.yel : C.yarn);
      cum = pe;
    }
  }

  function drawBobbin() {
    var t = game.time.elapsed;
    var bx = 900, by = 1210;
    // 駆動の紐
    game.draw.line(CX + Math.cos(-0.35) * RIM, CY + Math.sin(-0.35) * RIM, bx, by - 40, C.yarn, 3);
    game.draw.line(CX + Math.cos(0.75) * RIM, CY + Math.sin(0.75) * RIM, bx, by + 40, C.yarn, 3);
    fillPoly([[bx - 70, by + 90], [bx + 70, by + 90], [bx + 50, by + 140], [bx - 50, by + 140]], shade(C.wood, 0.7), 3);
    var rw = 30 + Math.min(40, wound * 2.2);
    fillPoly([[bx - 14, by - 60], [bx + 14, by - 60], [bx + 14, by + 60], [bx - 14, by + 60]], C.woodD, 3);
    for (var i = 0; i < 6; i++) {
      var yy = by - 48 + i * 16, col = i % 2 ? C.yarn : shade(C.yarn, 0.85);
      game.draw.rect(bx - rw / 2 + Math.sin(t * 6 + i) * 2, yy, rw, 14, col);
    }
    fillPoly([[bx - 46, by - 70], [bx + 46, by - 70], [bx + 40, by - 58], [bx - 40, by - 58]], shade(C.wood, 1.1), 2);
    fillPoly([[bx - 46, by + 58], [bx + 46, by + 58], [bx + 40, by + 70], [bx - 40, by + 70]], shade(C.wood, 0.8), 2);
    // 紡ぎ手の手元から糸巻きへの糸
    if (snapT <= 0) {
      var jitter = holding ? Math.sin(theta * 12) * 5 : 0;
      game.draw.line(300, 1450, bx - 30, by + 50 + jitter, C.white, 3);
    } else {
      game.draw.line(300, 1450, 500, 1380 + snapT * 22, C.yarn, 3);
      game.draw.line(670, 1347 + snapT * 16, bx - 30, by + 50, C.yarn, 3);
    }
  }

  function drawSpinner() {
    var t = game.time.elapsed;
    var n = Math.floor(Math.max(0, songT) / SPB);
    var art = joyT > 0 ? SPIN_JOY : sadT > 0 ? SPIN_SAD : n % 2 === 0 ? SPIN_A : SPIN_B;
    var hop = joyT > 0 ? Math.abs(Math.sin(t * 12)) * 18 : beatPulse * 5;
    // 腰掛け
    fillPoly([[90, 1590], [320, 1590], [300, 1620], [110, 1620]], shade(C.wood, 0.9), 3);
    game.draw.line(120, 1620, 110, 1760, C.woodD, 10); game.draw.line(290, 1620, 300, 1760, C.woodD, 10);
    game.draw.sprite(art, SPIN_PAL, 210, 1500 - hop, 12, { anchor: 'center' });
    // 足踏み板(拍で上下)
    var tl = 1700 + beatPulse * 18;
    fillPoly([[330, tl], [560, 1690], [560, 1708], [330, tl + 18]], shade(C.wood, 0.8 + beatPulse * 0.3), 2);
    game.draw.line(CX, CY, 450, tl, C.woodD, 5);
  }

  // 拍の点(3拍子)。1拍目は大きい
  function drawBeatDots() {
    var f = running ? Math.max(0, songT) / SPB : 0;
    var n = Math.floor(f), inBar = n % BEATS;
    for (var i = 0; i < BEATS; i++) {
      var x = 700 + i * 110, y = DOTS_Y, r = i === 0 ? 30 : 20;
      var on = running && i === inBar && f - n < 0.35;
      game.draw.circle(x, y + 4, r + 4, C.ink, 0.6);
      game.draw.circle(x, y, r, on ? (i === 0 ? C.red : C.yel) : '#5a4a50');
    }
  }

  function drawHud(play) {
    fillPoly([[0, 0], [W, 0], [W, HUD_H - 6], [0, HUD_H + 2]], C.dark, 4);
    game.draw.line(0, HUD_H, W, HUD_H - 8, C.wood, 6);
    if (!play) return;
    txt('SCORE ' + score, 40, 64, 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 128, 30, C.yel, 'left');
    for (var i = 0; i < SNAP_MAX; i++) {
      var x = W - 300 + i * 66, on = i < threadsLeft();
      fillPoly([[x - 20, 50], [x + 20, 50], [x + 20, 90], [x - 20, 90]], on ? C.yarn : '#3a3040', 3);
      game.draw.line(x - 22, 50, x + 22, 50, C.wood, 5); game.draw.line(x - 22, 90, x + 22, 90, C.wood, 5);
    }
    txt(joined + ' / ' + NB, W - 46, 140, 34, C.white, 'right');
    var prog = Math.max(0, Math.min(1, judged / NB));
    game.draw.rect(40, 182, W - 80, 16, C.ink);
    game.draw.rect(40, 182, (W - 80) * prog, 16, C.red);
    if (combo >= 3) txt('COMBO ' + combo, W / 2 + 40, 128, 34, C.yel);
  }

  function drawScene() {
    drawRoom();
    drawBobbin();
    drawWheel();
    drawSpiral();
    drawSpinner();
    drawBeatDots();
    if (!over && judged < NB) {
      var amount = SWEEPS[judged];
      txt('時計回り · ' + (amount === 3 ? '1周' : amount + '目盛り'), CX + 83, H * 0.895, 39, amount === 3 ? C.bad : C.yarn);
    }
    if (judgeT > 0) txt(judgeW, CX, CY + 4, judgeW === 'MISS' ? 70 : 56, judgeC);
  }

  // ---- ATTRACT: 1小節は帯どおりに回してPERFECT、次の2目盛りの帯を1目盛りしか回さずMISS(糸が切れる)、今いる釘から数え直して立て直す ----
  var DEMO_R = 400;
  var demo = { t: 0, x: CX, y: CY - DEMO_R };
  function idealAt(b) {
    var k = b - FIRST;
    if (k <= 0) return 0;
    var base = 0, i;
    for (i = 0; i < Math.min(NB, Math.floor(k)); i++) base += SWEEPS[i];
    var fr = k - Math.floor(k);
    return (base + (Math.floor(k) < NB ? SWEEPS[Math.floor(k)] * fr : 0)) * PEG;
  }
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > 8.4 * SPB) initGame(true);
    var b = songT / SPB;
    var want = b < 6 ? idealAt(b) : Math.min(idealAt(b), idealAt(6) + PEG * Math.max(0, b - 6));
    var a = -Math.PI / 2 + want + 0.0001;
    var x = CX + Math.cos(a) * DEMO_R, y = CY + Math.sin(a) * DEMO_R;
    turnTo(x, y);
    demo.x = x; demo.y = y;
    tickWorld(dt);
  }

  var spinFinger = null;
  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0 || holding) return;
    spinFinger = id;
    holding = true; lastA = null;
    var r = turnTo(x, y);
    if (r === 'center') game.audio.tone('C3', 0.06, { wave: 'triangle', volume: 0.06 });
    else game.audio.tone('E4', 0.04, { wave: 'square', volume: 0.04 });
  });
  game.onMove(function (x, y, id) {
    if (state !== S.PLAYING || !holding || id !== spinFinger || over || readyT > 0) return;
    var r = turnTo(x, y);
    if (r === 'peg' || r === 'hit') game.audio.tone(r === 'hit' ? 540 : 225, 0.07, { wave: 'triangle', volume: 0.09, slide: -40 });   // 釘を通るコトッ
    else if (r === 'back') game.audio.tone(140, 0.05, { wave: 'square', volume: 0.04 });               // 歯止めのカチッ
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || !holding || id !== spinFinger) return;
    holding = false; lastA = null;
    if (!over) game.audio.tone('D4', 0.04, { wave: 'triangle', volume: 0.03 });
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
      txt(TITLE, W / 2, 90 + Math.sin(t * 3) * 4, 96, C.yel);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.yarn);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 52, C.yel);
      else txt('TAP TO START', W / 2, H * 0.965, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 880, C.ink, 0.9);
      fillPoly([[86, 316], [W - 86, 316], [W - 86, 330], [86, 334]], C.wood, 2);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 420, 100, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 550, 66, C.white);
      txt(joined + ' / ' + NB, W / 2, 650, 64, C.yel);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 750, 36, C.white);
      txt('COMBO ' + maxCombo, W / 2, 830, 48, C.cloth);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 930, 60, C.yel);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 930, 46, C.yel);
      if (!won) txt('あと' + Math.max(1, NB - judged) + '拍', W / 2, 1020, 56, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1110, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, joined: joined, total: NB, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, thread: threadsLeft() };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', CX, CY, 120, C.yel);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', CX, CY - 120, 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
