// K-X-0011v3-parking-tower-arrow-slam.js
// 立体駐車場の合図ボタン — 循環式の駐車塔を毎拍1段ずつ降りてくる台の矢印灯が床の線にぴったり重なる拍の一点で、その向きの出庫ボタンを一度だけ叩く。灯りと伴奏が落ちる2小節も拍を数えて叩く
// 操作: 画面下の操作卓の3つのボタン(左・前・右。画面下半分を左右3つに分けたどこを押してもよい)。駐車塔の台は毎拍1段ずつ降り、車を載せた台には行き先の矢印灯が付いている。その台が床の判定線にぴったり重なる拍の頭で、矢印と同じ向きのボタンを1回叩く(1台につき1回だけ)。拍の頭からのずれでPERFECT/GOOD。向き違い・ずれすぎ・車のいない拍での空押し・叩き忘れはMISSで車は塔の下を回ってもう一周する。3〜4小節目は停電で伴奏が止まり、判定線のすぐ上の1段が暗くなる(2拍前に灯りがちらつき下降音で予告)ので、それまでの拍を数えて叩く(停電中は得点2倍)
// 終わり: 104BPM・前奏1小節+5小節(約14秒・12台)を流し終えてMISS 2回以内ならCLEAR(判定の点×連続ボーナス)。MISS 3回でGAME OVER
// @mechanic: timing_one_shot
// @theme: parking_tower_exit_signal
// 世界観: 街なかの循環式立体駐車場の管理室で、制帽の係員が、窓の向こうの駐車塔を降りてくる車の台の行き先の矢印灯が床の線に重なる一瞬に出庫ボタンを叩き、停電で真っ暗になっても拍を数えて車を送り出す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・送り出した台数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: VOXEL BLOCK
// @art-direction: metal
var STYLE = { bg: ['#2a3040', '#4a5468'], main: ['#c8c8d0', '#7a8a9a', '#e0a040'], accent: ['#60e0a0', '#ff5a4a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // VOXEL BLOCK: 立方体を上面/左面/右面の3明度で描き、等角に積む。影は落とさず明度差だけで立体を出す
  var C = { ink: '#141824', amber: STYLE.main[2], green: STYLE.accent[0], red: STYLE.accent[1], white: '#f4f4f0', glass: '#1c2232', dark: '#0a0c14' };
  var M = {
    concrete: { t: '#c8c8d0', l: '#9a9aa8', r: '#6a6a7a' },
    steel: { t: '#7a8a9a', l: '#556070', r: '#3a4450' },
    desk: { t: '#8a7a6a', l: '#6a5a4a', r: '#4a3e34' },
    flash: { t: '#ffffff', l: '#ffffff', r: '#ffffff' },
  };
  var CARS = [{ t: '#e07060', l: '#b04a40', r: '#7a3028' }, { t: '#70a0e0', l: '#4a70b0', r: '#304a7a' }, { t: '#f0d060', l: '#c0a040', r: '#806a28' }, { t: '#90d090', l: '#5a9a5a', r: '#3a6a3a' }];

  var GAME_TITLE = 'TOWER EXIT';
  var BPM = 104;
  var SPB = 60 / BPM;
  var LEAD = 0.05;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.13;
  var NEAR_W = 0.26;
  var MISS_MAX = 3;
  var BREAK_FROM = 12, BREAK_TO = 20;
  var END_BEAT = 24;
  // 車の着く拍と行き先(L左 U前 R右)
  var SEQ = [{ b: 4, d: 'L' }, { b: 6, d: 'R' }, { b: 8, d: 'U' }, { b: 10, d: 'L' },
    { b: 12, d: 'R' }, { b: 14, d: 'L' }, { b: 16, d: 'U' }, { b: 18, d: 'R' }, { b: 19, d: 'L' },
    { b: 20, d: 'L' }, { b: 21, d: 'U' }, { b: 23, d: 'R' }];
  var DEMO_SEQ = [{ b: 3, d: 'L' }, { b: 5, d: 'U' }, { b: 7, d: 'R' }, { b: 9, d: 'R' }];
  var DEMO_END = 10;
  var DEMO_WRONG = 2;    // デモは3台目で逆のボタンを叩いてMISSを見せる

  var SHAFT_X = 540, LINE_Y = 1150, GAP = 180, SHAFT_TOP = 330, CUBE = 104;
  var BTN_Y = 1680, BTN_X = { L: 250, U: 540, R: 830 };
  var MAN_X = 110, MAN_Y = 1400;

  // ---- 立方体スプライト(上面t/左面l/右面r)を生成 ----
  function makeCube(n) {
    var rows = [];
    for (var r = 0; r < 2 * n; r++) {
      var s = '';
      for (var c = 0; c < 2 * n; c++) {
        var dx = Math.abs(c + 0.5 - n) / n, y = r + 0.5;
        var top = Math.abs(y - n / 2) / (n / 2);
        if (dx + top <= 1) s += 't';
        else if (y >= n - (n / 2) * dx && y <= 2 * n - (n / 2) * dx) s += c < n ? 'l' : 'r';
        else s += '.';
      }
      rows.push(s);
    }
    return rows;
  }
  var CUBE_ART = makeCube(8);
  function cube(x, y, size, pal) { game.draw.sprite(CUBE_ART, pal, x, y, size / 16, { anchor: 'center' }); }

  var ARROW_L = ['...a.....', '..aa.....', '.aaaaaaaa', 'aaaaaaaaa', '.aaaaaaaa', '..aa.....', '...a.....'];
  var ARROW_U = ['...a...', '..aaa..', '.aaaaa.', 'aaaaaaa', '..aaa..', '..aaa..', '..aaa..', '..aaa..'];
  var MAN_A = ['...bbbbbb...', '..bbbbbbbbb.', '...ssssss...', '...skssks...', '...ssssss...', '....ssss....', '..gggggggg..', '.sggggggggs.', '.sggyggyggs.', '..gggggggg..', '..gg....gg..', '..kk....kk..'];
  var MAN_B = ['...bbbbbb...', '..bbbbbbbbb.', '...ssssss...', '...skssks...', '...ssssss...', '....ssss....', 's.gggggggg.s', 's.gggggggg.s', '..ggyggygg..', '..gggggggg..', '..gg....gg..', '..kk....kk..'];
  var MAN_OOPS = ['...bbbbbb...', '..bbbbbbbbb.', '...ssssss...', '...skkskk...', '...ssssss...', '....skks....', '..gggggggg..', '.sggggggggs.', '.sggyggyggs.', '..gggggggg..', '..gg....gg..', '..kk....kk..'];
  var PAL_MAN = { b: '#2a3a6a', s: '#f0c8a0', k: '#141824', g: '#4a5a8a', y: '#e0a040' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, seq, cars, songT, beatN, schedB, running, readyT, hitStop, pendingBad, missFx, endBeat;
  var score, perfects, goods, misses, combo, maxCombo, sent, over, won, outroT, prevBest, milestone;
  var slamT, slamDir, oopsT, beatPulse, flicker, chimeDone, btnT;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function inBreak(b) { return !demoMode && b >= BREAK_FROM && b < BREAK_TO; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    seq = demoMode ? DEMO_SEQ : SEQ;
    endBeat = demoMode ? DEMO_END : END_BEAT;
    cars = [];
    for (var i = 0; i < seq.length; i++) cars.push({ b: seq[i].b, at: seq[i].b * SPB, d: seq[i].d, st: 'ride', col: CARS[i % CARS.length], ox: 0, oy: 0, t: 0 });
    songT = 0; beatN = 0; schedB = 0; running = false;
    readyT = demoMode ? 0 : 0.8;
    hitStop = 0; pendingBad = null; missFx = null;
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; sent = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    slamT = 0; slamDir = ''; oopsT = 0; beatPulse = 0; flicker = 0; chimeDone = {}; btnT = { L: 0, U: 0, R: 0 };
    if (demoMode) startClock();
  }
  function startClock() { running = true; songT = 0; beatN = 0; schedB = 0; beatPulse = 1; }
  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(オリジナル。停電の2小節は鳴らさない) ----
  var MEL = ['R', 'R', 'R', 'R', 'A4', 'C5', 'E5', 'C5', 'D5', 'F5', 'E5', 'C5', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'A4', 'C5', 'E5', 'A5'];
  var ROOT = ['A2', 'A2', 'F2', 'G2', 'A2', 'E2'];
  function playBeat(b) {
    if (demoMode || inBreak(b)) return;
    var root = ROOT[Math.min(ROOT.length - 1, Math.floor(b / 4))], i = b % 4;
    var m = MEL[Math.min(MEL.length - 1, b)];
    if (i % 2 === 0) game.audio.melody([[m, 0.45], ['R', 0.05]], { tempo: BPM, wave: 'square', volume: 0.05, bass: [[root, 0.3], ['R', 0.2]], bassWave: 'triangle', bassVolume: 0.16 });
    else game.audio.melody([[m, 0.45], ['R', 0.05]], { tempo: BPM, wave: 'square', volume: 0.05, bass: [['E4', 0.08], ['R', 0.17], ['E4', 0.08], ['R', 0.17]], bassWave: 'square', bassVolume: 0.035 });
  }

  // 台k(拍kで判定線に重なる)の画面y
  function palletY(k) { return LINE_Y - (k * SPB - songT) / SPB * GAP; }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < endBeat && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; if (!inBreak(beatN)) beatPulse = 1; }
    if (!demoMode) {
      if (!chimeDone.a && songT >= (BREAK_FROM - 2) * SPB) {
        chimeDone.a = true; flicker = 2 * SPB;
        game.audio.melody([['E5', 0.5], ['C5', 0.5], ['A4', 1]], { tempo: 208, wave: 'triangle', volume: 0.07 });
      }
      if (!chimeDone.b && songT >= (BREAK_TO - 2) * SPB) {
        chimeDone.b = true; flicker = 2 * SPB;
        game.audio.melody([['A4', 0.5], ['C5', 0.5], ['E5', 1]], { tempo: 208, wave: 'triangle', volume: 0.05 });
        game.audio.play('se_powerup', 0.25);
      }
    }
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (c.st === 'ride' && songT > c.at + GOOD_W) { c.st = 'loop'; c.t = 0; missAt(c, SHAFT_X, LINE_Y); if (over) return; }
      else if (c.st === 'out') {
        c.t += dt;
        if (c.d === 'L') c.ox -= 1400 * dt; else if (c.d === 'R') c.ox += 1400 * dt; else { c.oy += 900 * dt; }
        if (c.t > 0.9) c.st = 'gone';
      }
    }
    if (songT >= endBeat * SPB + GOOD_W) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  function missAt(c, x, y) {
    misses++; combo = 0; oopsT = 0.8;
    hitStop = 0.4;
    missFx = { c: c, x: x, y: y, t: 0.4 };
    pendingBad = { x: x, y: y - 170 };
    sfx(130, 0.3, { wave: 'sawtooth', volume: 0.06, slide: -40 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function nearCar() {
    var best = null, bd = NEAR_W;
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (c.st !== 'ride') continue;
      var d = Math.abs(songT - c.at);
      if (d <= bd) { bd = d; best = c; }
    }
    return best;
  }

  // ボタンを叩いたときの判定(実プレイとデモで共通)
  function slam(dir) {
    if (!running || hitStop > 0 || over) return 'none';
    slamT = 0.2; slamDir = dir; btnT[dir] = 0.18;
    sfx(190, 0.065, { wave: 'triangle', volume: 0.09, slide: -86 });
    var c = nearCar();
    if (!c) { missAt({ d: dir, col: null }, BTN_X[dir], BTN_Y - 120); return 'empty'; }
    var off = songT - c.at;
    if (Math.abs(off) > GOOD_W || dir !== c.d) { c.st = 'loop'; c.t = 0; missAt(c, SHAFT_X, LINE_Y); return 'miss'; }
    var w = Math.abs(off) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    var dark = inBreak(c.b);
    c.st = 'out'; c.t = 0; sent++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    score += Math.round((w === 'PERFECT' ? 100 : 50) * (dark ? 2 : 1) * (1 + Math.floor(combo / 4) * 0.5));
    if (w === 'PERFECT') perfects++; else goods++;
    if (demoMode) game.fx.popup(w, SHAFT_X, LINE_Y - 200, { color: C.green, size: 54 });
    else game.feedback.good(SHAFT_X, LINE_Y - 200, { text: w, color: dark ? C.amber : C.green, size: w === 'PERFECT' ? 58 : 48, count: 14, volume: 0.15 });
    sfx(dir === 'L' ? 660 : (dir === 'U' ? 880 : 990), 0.17, { wave: 'triangle', volume: 0.085 });
    if (!demoMode && combo === 6 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('6 COMBO', W / 2, H * 0.30, { color: C.amber, size: 84 });
      game.fx.burst(W / 2, H * 0.30, { color: C.green, count: 22, speed: 400 });
    }
    return 'ok';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.2; running = false;
    if (ok) {
      score += (MISS_MAX - 1 - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(200, 880), game.random(500, 1100), { color: i % 2 ? C.green : C.amber, count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (missFx) missFx.t = hitStop;
      if (hitStop <= 0) {
        missFx = null;
        if (pendingBad) {
          if (demoMode) { game.fx.popup('MISS', pendingBad.x, pendingBad.y, { color: C.red, size: 58 }); game.fx.shake(5, 0.2); }
          else game.feedback.bad(pendingBad.x, pendingBad.y, { text: 'MISS', shake: 10 });
          pendingBad = null;
        }
      }
      return;
    }
    stepPlay(dt);
    if (slamT > 0) slamT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (flicker > 0) flicker -= dt;
    for (var k in btnT) if (btnT[k] > 0) btnT[k] -= dt;
  }

  // ---- 入力: 画面下半分を左・前・右の3つのボタンに分ける ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < H * 0.62) { game.audio.play('se_tap', 0.1); game.fx.burst(x, y, { color: C.white, count: 3, speed: 80 }); return; }
    var dir = x < W / 3 ? 'L' : (x < W * 2 / 3 ? 'U' : 'R');
    var r = slam(dir);
    game.fx.burst(BTN_X[dir], BTN_Y, { color: r === 'ok' ? C.green : C.red, count: 6, speed: 180 });
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function isDark() { return running && inBreak(beatN); }

  function drawRoom() {
    game.draw.gradient(0, H, [[0, STYLE.bg[0]], [0.6, STYLE.bg[1]], [1, '#3a3430']]);
    // 窓の向こう: 夜の街
    game.draw.rect(40, 240, W - 80, 1160, C.glass);
    for (var i = 0; i < 9; i++) {
      var bx = 60 + i * 118, bh = 260 + ((i * 53) % 220);
      game.draw.rect(bx, 1300 - bh, 96, bh, '#252c40');
      for (var w = 0; w < 4; w++) if ((i + w) % 3 !== 0) game.draw.rect(bx + 16 + (w % 2) * 40, 1320 - bh + 30 + Math.floor(w / 2) * 60, 22, 26, C.amber, isDark() ? 0.08 : 0.45);
    }
  }

  function drawTower() {
    var dark = isDark();
    var fl = flicker > 0 && Math.floor(game.time.elapsed * 14) % 3 === 0;
    for (var rail = -1; rail <= 1; rail += 2) {
      var rx = SHAFT_X + rail * 203;
      game.draw.rect(rx - 11, SHAFT_TOP, 22, LINE_Y - SHAFT_TOP, '#2a3041');
      game.draw.rect(rx - 6, SHAFT_TOP, 6, LINE_Y - SHAFT_TOP, '#768798');
    }
    // 塔の柱(コンクリートの立方体を積む)
    for (var y = SHAFT_TOP; y < LINE_Y + 120; y += CUBE / 2) {
      cube(SHAFT_X - 300, y, CUBE, M.concrete);
      cube(SHAFT_X + 300, y, CUBE, M.concrete);
    }
    // 台と車(拍ごとに1段)
    var k0 = Math.floor(songT / SPB) - 1;
    for (var k = k0 + 6; k >= k0; k--) {
      var py = palletY(k);
      if (py < SHAFT_TOP - 40 || py > LINE_Y + 60) continue;
      cube(SHAFT_X - CUBE * 0.5, py, CUBE, M.steel);
      cube(SHAFT_X + CUBE * 0.5, py, CUBE, M.steel);
      var c = carAt(k);
      if (c && (c.st === 'ride' || c.st === 'loop')) drawCar(c, SHAFT_X, py, false);
    }
    // 判定線と止め金
    var pulse = dark ? 0 : beatPulse;
    game.draw.rect(SHAFT_X - 250, LINE_Y - 5, 500, 10, dark ? '#3a4054' : C.green, 0.9);
    if (pulse > 0) game.draw.rect(SHAFT_X - 270, LINE_Y - 12, 540, 24, C.green, pulse * 0.45);
    cube(SHAFT_X - 300, LINE_Y + 10, CUBE * 0.9, dark ? M.steel : { t: '#a0f0c0', l: '#60c090', r: '#3a8a60' });
    cube(SHAFT_X + 300, LINE_Y + 10, CUBE * 0.9, dark ? M.steel : { t: '#a0f0c0', l: '#60c090', r: '#3a8a60' });
    if (!dark) {
      for (var stripe = 0; stripe < 9; stripe++) {
        var sx = SHAFT_X - 234 + stripe * 53;
        game.draw.line(sx, LINE_Y + 36, sx + 19, LINE_Y + 17, '#d4b86a', 6, 0.73);
      }
    }
    // 床から下は穴(台は下を回る)
    game.draw.rect(SHAFT_X - 260, LINE_Y + 70, 520, 140, C.dark);
    // 停電: 判定線のすぐ上の1段が暗くなる
    if (dark) game.draw.rect(SHAFT_X - 250, LINE_Y - GAP - 40, 500, GAP + 100, C.dark, 0.97);
    if (fl) game.draw.rect(40, 240, W - 80, 1160, C.dark, 0.5);
    // 出ていく車
    for (var i = 0; i < cars.length; i++) if (cars[i].st === 'out') drawCar(cars[i], SHAFT_X + cars[i].ox, LINE_Y + cars[i].oy, false);
    if (missFx && missFx.c && missFx.c.col) drawCar(missFx.c, missFx.x, missFx.y, true);
  }

  function carAt(k) { for (var i = 0; i < cars.length; i++) if (cars[i].b === k) return cars[i]; return null; }

  function drawCar(c, x, py, flash) {
    var sc = flash ? 1.3 + (0.4 - missFx.t) : 1;
    var pal = flash && Math.floor(missFx.t * 20) % 2 === 0 ? M.flash : c.col;
    var s = CUBE * 0.8 * sc;
    cube(x - s * 0.45, py - s * 0.45, s, pal);
    cube(x + s * 0.45, py - s * 0.45, s, pal);
    cube(x, py - s * 0.95, s * 0.8, { t: '#dfe8f0', l: '#a8b8c8', r: '#7888a0' });
    if (c.st !== 'ride' && !flash) return;
    // 行き先の矢印灯(台の前の札)
    var ax = x, ay = py + 8;
    game.draw.rect(ax - 70, ay - 46, 140, 92, C.ink);
    game.draw.rect(ax - 70, ay - 3, 140, 6, C.white, 0.35);
    var on = c.st === 'ride';
    if (c.d === 'U') game.draw.sprite(ARROW_U, { a: on ? C.amber : '#5a4a30' }, ax, ay, 10, { anchor: 'center' });
    else game.draw.sprite(ARROW_L, { a: on ? C.amber : '#5a4a30' }, ax, ay, 10, { anchor: 'center', flipX: c.d === 'R' });
  }

  function drawConsole() {
    // 操作卓(立方体を並べた机)
    game.draw.rect(0, H * 0.75, W, H * 0.25, '#3a3430');
    for (var i = 0; i < 11; i++) cube(i * 104 + 20, 1500, 108, M.desk);
    game.draw.rect(0, 1530, W, H - 1530, M.desk.l);
    game.draw.rect(0, 1530, W, 10, M.desk.t);
    var keys = ['L', 'U', 'R'];
    for (var j = 0; j < 3; j++) {
      var d = keys[j], x = BTN_X[d];
      var down = btnT[d] > 0 ? 14 : 0;
      game.draw.circle(x, BTN_Y + 30, 118, C.ink);
      game.draw.circle(x, BTN_Y + 18, 108, '#7a2a22');
      game.draw.circle(x, BTN_Y + down, 104, btnT[d] > 0 ? C.amber : C.red);
      game.draw.circle(x - 30, BTN_Y - 34 + down, 26, '#ffffff', 0.3);
      if (missFx && !missFx.c.col && missFx.c.d === d) {
        var fl = Math.floor(missFx.t * 20) % 2 === 0;
        game.draw.circle(x, BTN_Y, 104 * (1.2 + (0.4 - missFx.t)), fl ? '#ffffff' : C.red);
      }
      if (d === 'U') game.draw.sprite(ARROW_U, { a: C.white }, x, BTN_Y + down, 11, { anchor: 'center' });
      else game.draw.sprite(ARROW_L, { a: C.white }, x, BTN_Y + down, 11, { anchor: 'center', flipX: d === 'R' });
    }
    if (state === S.PLAYING && !over) {
      var blackout = isDark();
      var car = running && !blackout ? nearCar() : null;
      var cue = blackout ? '停電中は拍を数える' : car && Math.abs(songT - car.at) <= GOOD_W ? '今！ 矢印と同じボタン' : '車の台が線に来たら押す';
      label(cue, W / 2, H - 52, 42, blackout ? C.amber : C.white);
    }
    // 係員
    var art = oopsT > 0 ? MAN_OOPS : (slamT > 0 ? MAN_B : MAN_A);
    game.draw.sprite(art, PAL_MAN, MAN_X, MAN_Y - beatPulse * 8, 12, { anchor: 'center' });
  }

  // 管理室の拍ランプ。停電中は消える
  function drawLamps() {
    var y = 290, dark = isDark();
    game.draw.rect(40, y - 44, W - 80, 88, C.ink, 0.9);
    for (var i = 0; i < 4; i++) {
      var x = 300 + i * 160;
      var b = beatN - (beatN % 4) + i;
      var cur = running && beatN % 4 === i;
      var has = !!carAt(b);
      var col = dark ? '#262c3c' : (cur ? C.green : (has ? '#3a7a5a' : '#2e3a4a'));
      game.draw.circle(x, y, (has ? 30 : 20) + (cur && !dark ? beatPulse * 10 : 0), col);
    }
    if (flicker > 0 && Math.floor(game.time.elapsed * 10) % 2 === 0) game.draw.circle(130, y, 24, C.amber);
  }

  function drawScene() {
    drawRoom();
    drawTower();
    drawLamps();
    drawConsole();
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.06);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, C.ink);
    game.draw.rect(0, 222, W, 8, '#2e3a4a');
    label('SCORE ' + score, 50, 96, 54, C.white, 'left');
    label('BEST ' + prevBest, 50, 168, 32, C.amber, 'left');
    label(sent + ' / ' + cars.length, W - 50, 100, 54, C.white, 'right');
    for (var i = 0; i < MISS_MAX; i++) game.draw.circle(W - 230 + i * 64, 172, 22, i < misses ? C.red : '#2e3a4a');
    game.draw.rect(0, 222, W * clamp(songT / (endBeat * SPB), 0, 1), 8, C.green);
  }

  function drawResult(t) {
    game.draw.rect(80, H * 0.22, W - 160, H * 0.36, C.ink, 0.95);
    game.draw.rect(80, H * 0.22, W - 160, 12, won ? C.green : C.red);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.28, 96, won ? C.green : C.red);
    label('SCORE ' + score, W / 2, H * 0.34, 58, C.white);
    label(sent + ' / ' + cars.length, W / 2, H * 0.39, 52, C.amber);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.43, 34, '#a8b8c8');
    label(maxCombo + ' COMBO', W / 2, H * 0.47, 42, C.green);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.525, 52, C.amber);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.525, 40, C.amber);
    if (!won) label('あと' + Math.max(1, cars.length - sent) + '台', W / 2, H * 0.19, 60, C.red);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.56, 36, C.white);
  }

  // ---- ATTRACT: 実ロジックで、矢印灯が線に重なる拍に同じ向きのボタンを叩く。3台目は逆を叩いてMISS ----
  var demo = { t: 0, x: BTN_X.U, y: BTN_Y + 60, press: false, k: -1 };
  var DEMO_LEN = DEMO_END * SPB + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = false; demo.k = -1; }
    tickWorld(dt);
    demo.press = false;
    var tx = demo.x, ty = BTN_Y + 60;
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      var dir = i === DEMO_WRONG ? (c.d === 'L' ? 'R' : 'L') : c.d;
      var tt = songT - c.at;
      if (tt > -SPB * 0.9 && tt < 0.15) {
        tx = BTN_X[dir]; ty = BTN_Y + (tt > -0.08 ? 20 : 60);
        demo.press = tt > -0.08;
        if (demo.k !== i && tt >= -0.005 && hitStop <= 0) { demo.k = i; slam(dir); }
      }
    }
    demo.x += (tx - demo.x) * Math.min(1, dt * 14);
    demo.y += (ty - demo.y) * Math.min(1, dt * 14);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 5);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 15 });
      game.draw.rect(0, 0, W, 230, C.ink);
      label(GAME_TITLE, W / 2, 112, 84 + Math.sin(t * 3) * 3, C.amber);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.green);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H - 50, 46, C.amber);
      else label('TAP TO START', W / 2, H - 50, 44, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, sent: sent, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { startClock(); game.audio.play('se_jump', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud();
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42, 110, C.amber);
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.42, 100, won ? C.green : C.red);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
