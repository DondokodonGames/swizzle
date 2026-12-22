// K-X-0011v2-snow-crossing-blinker-wave.js
// 雪の交差点の合図払い — 雪道の奥から近づく車の合図(ウインカー・パッシング・ハザード)を読み、停止線に届く拍の頭でその向きへ手を払って通す。拍型が 4拍子→3拍子→駆け足 と切り替わる
// 操作: 画面のどこでも指を払う。車は奥から2拍かけて停止線(拍ごとに光る白線)へ来る。画面の左側のウインカーが点滅していれば左へ、右側なら右へ、前照灯をパッシングして屋根の上に白い光が立てば上へ(進め)、左右両方が点滅するハザードなら下へ(徐行)払う。ウインカーは8分で点滅し、雪面に同じ向きの光の山形が映る。車が停止線に届く拍の頭からのずれでPERFECT/GOOD。向き違い・拍外れ(0.22秒以内)・払い忘れはMISSで車が交差点で立ち往生する。車がいない時の空払いは罰なし
// 終わり: 112BPM・前奏1小節のあと 4拍子2小節(1・3拍目に車)→3拍子3小節(1・3拍目に車、ハザード登場)→駆け足2小節(毎拍に車)の約16秒・18台。切り替わりの2拍前に信号柱のチャイムが鳴り、上の信号灯の数と色が点滅して変わる。MISS 2回以内で流し終えればCLEAR(判定の点×連続ボーナス)。MISS 3回でGAME OVER
// @mechanic: swipe_direction
// @theme: snowy_crossing_traffic_wave
// 世界観: 雪の降る夜の街はずれの交差点で、蛍光の上着を着た交通整理の係員が、雪道の奥から次々に近づく車の合図を読み取り、拍に乗って手を払って曲がる・進む・徐行の向きを示して車を通していく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・通した台数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: MODE7 PSEUDO
// @art-direction: ice
var STYLE = { bg: ['#1a2440', '#3a4a70'], main: ['#c8d4e8', '#3a3f50', '#e8a030'], accent: ['#ff6a5a', '#f0f0f0'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODE7 PSEUDO: 地平線へ収束する床を横ストリップで描き、奥ほど市松を圧縮。地平線から上は空グラデ。少色
  var C = { snowA: STYLE.main[0], snowB: '#aebcd6', road: STYLE.main[1], track: '#525c74', amber: STYLE.main[2], red: STYLE.accent[0], white: STYLE.accent[1], fog: '#7a88a8', ink: '#141a2c', green: '#7ad08a', cyan: '#7ac8e0' };
  var CAR_COL = ['#b04a4a', '#4a70b0', '#d0c8b0', '#5a8a5a', '#8a5aa0'];

  var GAME_TITLE = 'SNOW CROSSING';
  var BPM = 112;
  var SPB = 60 / BPM;
  var LEAD = 0.05;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.13;
  var NEAR_W = 0.22;
  var MISS_MAX = 3;
  var APPROACH = 2;            // 奥から停止線まで(拍)
  var CHANGES = [12, 21];
  var END_BEAT = 29;
  // 車の着く拍と合図(L左 R右 U進め D徐行)
  var CARS = [{ b: 4, d: 'L' }, { b: 6, d: 'R' }, { b: 8, d: 'U' }, { b: 10, d: 'L' },
    { b: 12, d: 'R' }, { b: 14, d: 'D' }, { b: 15, d: 'U' }, { b: 17, d: 'L' }, { b: 18, d: 'D' }, { b: 20, d: 'R' },
    { b: 21, d: 'U' }, { b: 22, d: 'L' }, { b: 23, d: 'R' }, { b: 24, d: 'D' }, { b: 25, d: 'L' }, { b: 26, d: 'U' }, { b: 27, d: 'R' }, { b: 28, d: 'L' }];
  var DEMO_CARS = [{ b: 2, d: 'L' }, { b: 4, d: 'U' }, { b: 6, d: 'R' }, { b: 8, d: 'D' }];
  var DEMO_END = 9;
  var DEMO_WRONG = 2;     // デモは3台目を逆へ払ってMISSを見せる

  var HY = 600, LINE_Y = 1290, CX = 540, LANE_X = 120;
  var MAN_X = 540, MAN_Y = 1640;

  var CAR = ['...ssssssss...', '..kwwwwwwwwk..', '.kwwwwwwwwwwk.', 'kcccccccccccck', 'kyyccccccccyyk', 'kcccckkkkcccck', 'kcccccccccccck', '.kk........kk.'];
  var MAN_A = ['....hhhh....', '...hhhhhh...', '...hhhhhh...', '....kkkk....', '.cccccccccc.', 'cccrrrrrrccc', 'cccccccccccc', 'ccrrrrrrrrcc', '.cccccccccc.', '..kkkkkkkk..', '..kkk..kkk..', '..kkk..kkk..', '.bbbb..bbbb.'];
  var MAN_B = ['....hhhh....', '...hhhhhh...', '...hhhhhh...', '....kkkk....', '.cccccccccc.', 'cccrrrrrrccc', 'cccccccccccc', 'ccrrrrrrrrcc', '.cccccccccc.', '..kkkkkkkk..', '..kkk..kkk..', '..kkk...kk..', '..bbb..bbbb.'];
  var PAL_MAN = { h: '#e8eef8', k: '#20283a', c: '#b8d040', r: '#f0f0e0', b: '#303848' };
  var PAL_FLASH = { s: '#ffffff', k: '#ffffff', w: '#ffffff', c: '#ffffff', y: '#ffffff' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, cars, songT, beatN, schedB, running, readyT, hitStop, pendingBad, missFx, endBeat, mirror;
  var score, perfects, goods, misses, combo, maxCombo, passed, over, won, outroT, prevBest, milestone;
  var pose, poseT, beatPulse, chimeDone, signFlash, flakes, lineFlash;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function partOf(b) { if (demoMode || b < CHANGES[0]) return 0; return b < CHANGES[1] ? 1 : 2; }
  function meterOf(p) { return p === 1 ? 3 : 4; }
  function barStartOf(b) {
    var p = partOf(b);
    if (p === 0) return b - (((b % 4) + 4) % 4);
    if (p === 1) return b - ((b - CHANGES[0]) % 3);
    return b - ((b - CHANGES[1]) % 4);
  }
  function isCarBeatInBar(p, i) { return p === 2 ? true : (i === 0 || i === 2); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    endBeat = demoMode ? DEMO_END : END_BEAT;
    mirror = demoMode ? false : game.random(0, 1) < 0.5;
    var src = demoMode ? DEMO_CARS : CARS;
    cars = [];
    for (var i = 0; i < src.length; i++) {
      var d = src[i].d;
      if (mirror && (d === 'L' || d === 'R')) d = d === 'L' ? 'R' : 'L';
      cars.push({ b: src[i].b, at: src[i].b * SPB, d: d, st: 'wait', col: CAR_COL[(i * 3) % CAR_COL.length], x: CX, y: HY, sc: 0.1, t: 0 });
    }
    songT = 0; beatN = 0; schedB = 0; running = false;
    readyT = demoMode ? 0 : 0.8;
    hitStop = 0; pendingBad = null; missFx = null;
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; passed = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    pose = ''; poseT = 0; beatPulse = 0; chimeDone = {}; signFlash = 0; lineFlash = 0;
    if (demoMode) startClock();
  }
  function startClock() { running = true; songT = 0; beatN = 0; schedB = 0; beatPulse = 1; lineFlash = 1; }
  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(オリジナル。行進→ワルツ→駆け足) ----
  var MEL = ['R', 'R', 'D5', 'E5', 'G5', 'R', 'E5', 'D5', 'B4', 'D5', 'E5', 'R',
    'G5', 'R', 'A5', 'B5', 'R', 'G5', 'E5', 'R', 'D5',
    'E5', 'G5', 'A5', 'G5', 'B5', 'A5', 'G5', 'E5', 'G5'];
  var ROOT = ['G2', 'G2', 'C3', 'C3', 'E2', 'C3', 'D3', 'G2', 'C3', 'G2'];
  function barIdx(b) {
    if (b < CHANGES[0]) return Math.floor(b / 4);
    if (b < CHANGES[1]) return 3 + Math.floor((b - CHANGES[0]) / 3);
    return 6 + Math.floor((b - CHANGES[1]) / 4);
  }
  function playBeat(b) {
    if (demoMode) return;
    var p = partOf(b), i = b - barStartOf(b), root = ROOT[Math.min(ROOT.length - 1, barIdx(b))];
    var m = MEL[Math.min(MEL.length - 1, b)];
    if (p === 0) {
      if (i % 2 === 0) game.audio.melody([[m, 0.45], ['R', 0.05]], { tempo: BPM, wave: 'square', volume: 0.05, bass: [[root, 0.35], ['R', 0.15]], bassWave: 'triangle', bassVolume: 0.16 });
      else game.audio.melody([[m, 0.45], ['R', 0.05]], { tempo: BPM, wave: 'square', volume: 0.05, bass: [['D4', 0.1], ['R', 0.4]], bassWave: 'square', bassVolume: 0.04 });
    } else if (p === 1) {
      if (i === 0) game.audio.melody([[m, 0.8], ['R', 0.2]], { tempo: BPM, wave: 'triangle', volume: 0.08, bass: [[root, 0.7], ['R', 0.3]], bassWave: 'triangle', bassVolume: 0.17 });
      else game.audio.melody([[m, 0.45], ['R', 0.05]], { tempo: BPM, wave: 'triangle', volume: 0.06, bass: [['B3', 0.2], ['R', 0.3]], bassWave: 'square', bassVolume: 0.035 });
    } else {
      game.audio.melody([[m, 0.22], ['R', 0.03], ['C7', 0.05], ['R', 0.2]], { tempo: BPM, wave: 'square', volume: 0.045, bass: [[root, 0.2], ['R', 0.05], [root, 0.2], ['R', 0.05]], bassWave: 'triangle', bassVolume: 0.15 });
    }
  }

  // ---- 遠近(停止線までの進み具合 p → 画面) ----
  function project(p) {
    var inv = 0.1 + 0.9 * Math.pow(clamp(p, 0, 1.2), 1.3);
    return { y: HY + (LINE_Y - HY) * inv, x: CX + LANE_X * inv, sc: inv };
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < endBeat && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; beatPulse = 1; lineFlash = 1; }
    if (!demoMode) {
      for (var ci = 0; ci < CHANGES.length; ci++) {
        if (!chimeDone[ci] && songT >= (CHANGES[ci] - 2) * SPB) {
          chimeDone[ci] = true; signFlash = 2 * SPB;
          game.audio.melody([['E6', 0.5], ['C6', 0.5], ['G5', 1]], { tempo: 240, wave: 'triangle', volume: 0.07 });
          game.audio.play('se_powerup', 0.25);
        }
      }
    }
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (c.st === 'wait' && songT >= c.at - APPROACH * SPB) c.st = 'come';
      if (c.st === 'come') {
        var pr = project(1 - (c.at - songT) / (APPROACH * SPB));
        c.x = pr.x; c.y = pr.y; c.sc = pr.sc;
        if (songT > c.at + GOOD_W) { c.st = 'bad'; c.t = 0; missAt(c); if (over) return; }
      } else if (c.st === 'ok') {
        c.t += dt;
        if (c.d === 'L') { c.x -= 1500 * dt; c.y += 120 * dt; }
        else if (c.d === 'R') { c.x += 1500 * dt; c.y += 120 * dt; }
        else if (c.d === 'U') { c.y += 1300 * dt; c.sc += 1.4 * dt; c.x += 260 * dt; }
        else { c.x += (CX + 380 - c.x) * Math.min(1, dt * 3); c.y += (LINE_Y + 40 - c.y) * Math.min(1, dt * 3); }
        if (c.t > 1.0) c.st = 'gone';
      } else if (c.st === 'bad') {
        c.t += dt;
        if (c.t > 1.1) c.st = 'gone';
      }
    }
    if (songT >= endBeat * SPB + GOOD_W) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  function missAt(c) {
    misses++; combo = 0;
    hitStop = 0.4;
    missFx = { c: c, t: 0.4 };
    pendingBad = { x: c.x, y: c.y - 150 };
    sfx(180, 0.3, { wave: 'sawtooth', volume: 0.06 });
    sfx(150, 0.3, { wave: 'square', volume: 0.04 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function nearCar() {
    var best = null, bd = NEAR_W;
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (c.st !== 'come') continue;
      var d = Math.abs(songT - c.at);
      if (d <= bd) { bd = d; best = c; }
    }
    return best;
  }

  // 払った向きの判定(実プレイとデモで共通)
  function swipeDir(dir) {
    if (!running || hitStop > 0 || over) return 'none';
    pose = dir; poseT = 0.3;
    var c = nearCar();
    if (!c) { sfx(500, 0.06, { wave: 'triangle', volume: 0.03, slide: dir === 'U' ? 200 : -200 }); return 'air'; }
    var off = songT - c.at;
    if (Math.abs(off) > GOOD_W || dir !== c.d) { c.st = 'bad'; c.t = 0; missAt(c); return 'miss'; }
    var w = Math.abs(off) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    c.st = 'ok'; c.t = 0; passed++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    score += Math.round((w === 'PERFECT' ? 100 : 50) * (1 + Math.floor(combo / 4) * 0.5));
    if (w === 'PERFECT') perfects++; else goods++;
    if (demoMode) game.fx.popup(w, c.x, c.y - 170, { color: C.amber, size: 52 });
    else game.feedback.good(c.x, c.y - 170, { text: w, color: C.amber, size: w === 'PERFECT' ? 56 : 46, count: 12, volume: 0.15 });
    sfx(690, 0.075, { wave: 'triangle', volume: 0.09, slide: 130 });
    sfx(1175, 0.12, { wave: 'sine', volume: 0.065 });
    if (!demoMode && combo === 8 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('8 COMBO', W / 2, H * 0.36, { color: C.amber, size: 84 });
      game.fx.burst(W / 2, H * 0.36, { color: C.white, count: 22, speed: 400 });
    }
    return 'ok';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.2; running = false;
    if (ok) {
      score += (MISS_MAX - 1 - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(700, 1200), { color: i % 2 ? C.amber : C.white, count: 16, speed: 420 });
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
    if (poseT > 0) poseT -= dt;
    if (signFlash > 0) signFlash -= dt;
  }

  // ---- 入力: 押して70px動いた瞬間に向きを決める ----
  var sw = null;
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    sw = { x0: x, y0: y, id: id, done: false };
    game.audio.tone(320, 0.02, { wave: 'triangle', volume: 0.02 });
  });
  game.onMove(function(x, y, id) {
    if (!sw || sw.done || id !== sw.id || state !== S.PLAYING) return;
    var dx = x - sw.x0, dy = y - sw.y0;
    if (dx * dx + dy * dy < 70 * 70) return;
    sw.done = true;
    var dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D');
    var r = swipeDir(dir);
    if (r !== 'none') game.fx.burst(x, y, { color: r === 'miss' ? C.red : C.amber, count: 6, speed: 220 });
  });
  game.onRelease(function(x, y, id) {
    if (!sw || id !== sw.id) return;
    if (!sw.done && state === S.PLAYING) game.audio.play('se_tap', 0.1);
    sw = null;
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); sw = null; return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function partColor(p) { return p === 0 ? C.green : (p === 1 ? C.amber : C.cyan); }

  function drawSkyAndFloor() {
    game.draw.gradient(0, HY, [[0, STYLE.bg[0]], [0.7, STYLE.bg[1]], [1, C.fog]]);
    // 遠い町並み
    for (var i = 0; i < 12; i++) {
      var bx = i * 95, bh = 40 + ((i * 37) % 70);
      game.draw.rect(bx, HY - bh, 80, bh, '#2a3454');
      if (i % 2 === 0) game.draw.rect(bx + 20, HY - bh + 14, 12, 10, C.amber, 0.7);
      if (i % 3 === 0) game.draw.rect(bx + 48, HY - bh + 26, 12, 10, C.amber, 0.5);
    }
    // 床: 横ストリップ。奥ほど市松を圧縮
    game.draw.rect(0, HY, W, H - HY, C.snowA);
    var STEP = 6;
    for (var y = HY; y < H; y += STEP) {
      var dz = y - HY + 3;
      var depth = 4000 / dz;
      var row = Math.floor(depth / 40);
      var tileW = 270 * dz / (LINE_Y - HY);
      if (dz > 30) {
        var start = CX - Math.ceil(CX / tileW) * tileW;
        var k = 0;
        for (var x = start; x < W; x += tileW) {
          if ((k + row) % 2 === 0) game.draw.rect(x, y, tileW + 0.5, STEP, C.snowB);
          k++;
        }
      }
      // 道路
      var half = 300 * dz / (LINE_Y - HY);
      game.draw.rect(CX - half, y, half * 2, STEP, C.road);
      game.draw.rect(CX - half * 0.55 - 8 * dz / 700, y, 16 * dz / 700 + 1, STEP, C.track);
      game.draw.rect(CX + half * 0.45, y, 16 * dz / 700 + 1, STEP, C.track);
      if (row % 2 === 0 && y < LINE_Y - 80) game.draw.rect(CX - 6 * dz / 700, y, 12 * dz / 700 + 1, STEP, C.white, 0.8);
      // 地平線近くは霧で潰す
      if (dz < 90) game.draw.rect(0, y, W, STEP, C.fog, 0.85 - dz / 110);
    }
    for (var post = 0; post < 4; post++) {
      var depth = (post + 1) / 4;
      var py = HY + (LINE_Y - HY) * depth;
      var offset = 320 * depth + 24;
      for (var side = -1; side <= 1; side += 2) {
        var px = CX + side * offset;
        var height = 85 * depth + 24;
        game.draw.line(px, py, px, py - height, '#6d788c', 7 * depth + 2);
        game.draw.rect(px - 7 * depth, py - height, 14 * depth, 21 * depth, '#d48062');
        game.draw.rect(px - 7 * depth, py - height, 14 * depth, 6 * depth, '#fff3d9');
      }
    }
    // 横断歩道と停止線(拍ごとに光る判定線)
    for (var z = 0; z < 7; z++) game.draw.rect(CX - 300 + z * 92, LINE_Y + 30, 56, 120, C.white, 0.75);
    game.draw.rect(CX - 320, LINE_Y - 14, 640, 28, C.white);
    if (lineFlash > 0) game.draw.rect(CX - 340, LINE_Y - 24, 680, 48, C.white, lineFlash * 0.5);
  }

  function drawFlakes(dt) {
    if (!flakes) { flakes = []; for (var i = 0; i < 50; i++) flakes.push({ x: game.random(0, W), y: game.random(0, H), v: game.random(60, 180), r: game.random(3, 8) }); }
    for (var j = 0; j < flakes.length; j++) {
      var f = flakes[j];
      f.y += f.v * dt; f.x += Math.sin(game.time.elapsed + j) * 20 * dt;
      if (f.y > H) { f.y = -10; f.x = game.random(0, W); }
      game.draw.circle(f.x, f.y, f.r, C.white, 0.75);
    }
  }

  function blinkOn() { return (songT % (SPB / 2)) < SPB / 4; }

  function drawCar(c) {
    var px = 12 * c.sc * 1.2;
    var flash = missFx && missFx.c === c;
    var sc = flash ? 1.5 + (0.4 - missFx.t) : 1;
    var x = c.x, y = c.y - 4 * px;
    if (c.st === 'bad' && !flash) x += Math.sin(c.t * 40) * 8;
    var pal = flash && Math.floor(missFx.t * 20) % 2 === 0 ? PAL_FLASH : { s: '#f4f8ff', k: '#1a1e2a', w: '#8ab0d0', c: c.col, y: '#fff4c0' };
    game.draw.rect(x - 7 * px * sc, c.y, 14 * px * sc, 2 * px, C.ink, 0.25);
    game.draw.sprite(CAR, pal, x, y, px * sc, { anchor: 'center' });
    if (c.st !== 'come' || flash) return;
    // 合図: ウインカー(8分で点滅)・パッシング・ハザード。雪面に同じ向きの光の山形
    var on = blinkOn();
    var lx = x - 6.5 * px, rx = x + 6.5 * px, ly = y + 0.5 * px, rr = Math.max(7, 1.6 * px);
    if (c.d === 'L' || c.d === 'D') { if (on) game.draw.circle(lx, ly, rr, C.amber); }
    if (c.d === 'R' || c.d === 'D') { if (on) game.draw.circle(rx, ly, rr, C.amber); }
    if (on) {
      var g = Math.max(10, 3 * px);
      for (var k = 0; k < 3; k++) {
        var a = 0.85 - k * 0.25;
        if (c.d === 'L') { game.draw.line(lx - g * (1 + k), c.y, lx - g * (1.6 + k), c.y - g * 0.6, C.amber, Math.max(3, px * 0.7)); game.draw.line(lx - g * (1 + k), c.y, lx - g * (1.6 + k), c.y + g * 0.6, C.amber, Math.max(3, px * 0.7)); }
        if (c.d === 'R') { game.draw.line(rx + g * (1 + k), c.y, rx + g * (1.6 + k), c.y - g * 0.6, C.amber, Math.max(3, px * 0.7)); game.draw.line(rx + g * (1 + k), c.y, rx + g * (1.6 + k), c.y + g * 0.6, C.amber, Math.max(3, px * 0.7)); }
        if (c.d === 'D') { game.draw.rect(x - g * (2.4 - k * 0.5), c.y + g * (0.6 + k * 0.7), g * (4.8 - k), Math.max(3, px * 0.6), C.amber, a); }
      }
      if (c.d === 'U') {
        game.draw.circle(x - 5 * px, y + 0.5 * px, rr * 1.6, '#fffbe0', 0.9);
        game.draw.circle(x + 5 * px, y + 0.5 * px, rr * 1.6, '#fffbe0', 0.9);
        for (var u = 0; u < 3; u++) {
          var uy = y - 6 * px - u * g * 0.9;
          game.draw.line(x - g * 1.2, uy + g * 0.6, x, uy, C.white, Math.max(3, px * 0.7));
          game.draw.line(x + g * 1.2, uy + g * 0.6, x, uy, C.white, Math.max(3, px * 0.7));
        }
      }
    }
  }

  function drawCars() {
    var list = cars.slice().sort(function(a, b) { return a.y - b.y; });
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.st === 'come' || c.st === 'ok' || c.st === 'bad') drawCar(c);
    }
  }

  function drawWarden() {
    var art = Math.floor(songT / SPB) % 2 ? MAN_B : MAN_A;
    var px = 14;
    var y = MAN_Y - beatPulse * 8;
    var sx = MAN_X - 5 * px, sy = y - 2.5 * px, ex = MAN_X + 5 * px;
    var p = poseT > 0 ? pose : '';
    var arms = { L: [[-190, -10], [70, 120]], R: [[-70, 120], [190, -10]], U: [[-110, -170], [110, -170]], D: [[-80, 150], [80, 150]] };
    var a = arms[p] || [[-60, 140], [60, 140]];
    game.draw.line(sx, sy, sx + a[0][0], sy + a[0][1], PAL_MAN.c, 34);
    game.draw.line(ex, sy, ex + a[1][0], sy + a[1][1], PAL_MAN.c, 34);
    var bx = p === 'R' ? ex + a[1][0] : sx + a[0][0], by = p === 'R' ? sy + a[1][1] : sy + a[0][1];
    var bx2 = bx + (p === 'R' ? 90 : (p === 'L' ? -90 : 0)), by2 = by + (p === 'U' ? -90 : (p === 'D' ? 70 : (p ? 0 : 60)));
    game.draw.line(bx, by, bx2, by2, C.red, 18);
    game.draw.circle(bx2, by2, 26, C.red, 0.35 + beatPulse * 0.3);
    game.draw.sprite(art, PAL_MAN, MAN_X, y, px, { anchor: 'center' });
  }

  // 信号柱の灯: 数=拍子、大きい灯=車の着く拍、今の拍が光る
  function drawSignal() {
    var y = 300;
    game.draw.rect(0, y - 70, W, 140, '#141a2c', 0.85);
    game.draw.rect(0, y + 64, W, 6, '#2a3454');
    var part = running ? partOf(Math.max(0, beatN)) : 0;
    var base = barStartOf(Math.max(0, beatN));
    var blinkNext = signFlash > 0 && Math.floor(game.time.elapsed * 8) % 2 === 0;
    var sp = part, sb = base;
    if (blinkNext && part < 2) { sp = part + 1; sb = CHANGES[part]; }
    var m = meterOf(sp), gap = m === 3 ? 260 : 200, x0 = CX - gap * (m - 1) / 2;
    for (var i = 0; i < m; i++) {
      var x = x0 + i * gap;
      var big = isCarBeatInBar(sp, i);
      var cur = running && !blinkNext && beatN === sb + i;
      var r = big ? 44 : 28;
      game.draw.circle(x, y, r + 10, '#0a0e18');
      game.draw.circle(x, y, r + (cur ? beatPulse * 8 : 0), cur ? C.white : partColor(sp), cur ? 1 : (big ? 0.75 : 0.35));
      if (big) game.draw.rect(x - r * 0.5, y - 5, r, 10, '#0a0e18', 0.6);
    }
  }

  function drawScene(dt) {
    drawSkyAndFloor();
    drawCars();
    drawWarden();
    drawFlakes(dt);
    drawSignal();
    if (state === S.PLAYING && !over) {
      var car = running ? nearCar() : null;
      var onLine = car && Math.abs(songT - car.at) <= GOOD_W;
      game.draw.rect(65, H - 115, W - 130, 87, '#141a2c', 0.9);
      label(onLine ? '今！ 車の合図の向きへ払う' : '停止線で合図の向きへ払う', W / 2, H - 56, 43, onLine ? C.amber : C.white);
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, '#141a2c');
    game.draw.rect(0, 222, W, 8, '#2a3454');
    label('SCORE ' + score, 50, 96, 54, C.white, 'left');
    label('BEST ' + prevBest, 50, 168, 32, C.amber, 'left');
    label(passed + ' / ' + cars.length, W - 50, 100, 54, C.white, 'right');
    for (var i = 0; i < MISS_MAX; i++) game.draw.circle(W - 230 + i * 64, 172, 22, i < misses ? C.red : '#3a4466');
    game.draw.rect(0, 222, W * clamp(songT / (endBeat * SPB), 0, 1), 8, C.amber);
  }

  function drawResult(t) {
    game.draw.rect(80, H * 0.24, W - 160, H * 0.35, '#141a2c', 0.94);
    game.draw.rect(80, H * 0.24, W - 160, 12, won ? C.green : C.red);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.30, 96, won ? C.green : C.red);
    label('SCORE ' + score, W / 2, H * 0.36, 58, C.white);
    label(passed + ' / ' + cars.length, W / 2, H * 0.41, 52, C.amber);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.45, 34, C.snowB);
    label(maxCombo + ' COMBO', W / 2, H * 0.49, 42, C.cyan);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.545, 52, C.amber);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.545, 40, C.amber);
    if (!won) label('あと' + Math.max(1, cars.length - passed) + '台', W / 2, H * 0.21, 60, C.red);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.575, 36, C.white);
  }

  // ---- ATTRACT: 実ロジックで、合図どおりに停止線の拍で払う。3台目は逆へ払ってMISS ----
  var demo = { t: 0, x: MAN_X, y: 1500, press: false, sx: 0, sy: 0, k: -1 };
  var DEMO_LEN = DEMO_END * SPB + 1.4;
  var DV = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = false; demo.k = -1; }
    tickWorld(dt);
    demo.press = false;
    var bx = 540, by = 1480;
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      var dir = i === DEMO_WRONG ? (c.d === 'L' ? 'R' : 'L') : c.d;
      var tt = songT - c.at;
      if (tt > -0.22 && tt < 0.2) {
        var v = DV[dir], q = clamp((tt + 0.12) / 0.14, 0, 1);
        bx = 540 + v[0] * 240 * q; by = 1480 + v[1] * 240 * q;
        demo.press = q < 1;
        if (demo.k !== i && tt >= -0.005 && hitStop <= 0) { demo.k = i; swipeDir(dir); }
      }
    }
    demo.x += (bx - demo.x) * Math.min(1, dt * 30);
    demo.y += (by - demo.y) * Math.min(1, dt * 30);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 5);
    if (lineFlash > 0) lineFlash = Math.max(0, lineFlash - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(dt);
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 15 });
      game.draw.rect(0, 0, W, 230, '#141a2c');
      label(GAME_TITLE, W / 2, 112, 82 + Math.sin(t * 3) * 3, C.white);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.amber);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H - 80, 50, C.amber);
      else label('TAP TO START', W / 2, H - 80, 46, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(dt);
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, passed: passed, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { startClock(); game.audio.play('se_jump', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene(dt);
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
