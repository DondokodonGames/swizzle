// K-X-0036v2-drawbridge-brake-hold.js
// 跳ね橋の制動番 — 左右の制動レバーのうち灯の板が光った側を拍の頭で握り、制動の光が灯を伸びていく拍のあいだ押さえ続け、光が端の灯に届く拍ぴったりで離して橋桁の降りる速さを合わせる。停電で音と光が消える小節も拍を数えて押さえる
// 操作: 画面の左半分=左のレバー(左の橋桁)、右半分=右のレバー(右の橋桁)。押した瞬間と離した瞬間で判定。壁の左右の灯の板に、次に押さえる側の灯(2〜4個)が1小節前から点滅して並ぶ。1拍前に鐘が鳴り、レバーの握りに縮む輪が重なる拍の頭で押す。押さえている間、制動の光が1拍に灯1つずつ伸び、最後の灯に届く拍の頭で離す。押す・離すとも拍の頭からのずれでPERFECT/GOOD。押し遅れ・反対のレバー・早離し・押さえすぎはMISS(橋桁がガクンと落ちる)。押す番の無い時の空押しは連続が切れるだけ。4小節目と7小節目は停電: 1拍半前に電気の落ちる音と明滅で予告し、伴奏・拍ランプ・制動の光・輪が消える(灯の数の枠だけ残る)
// 終わり: 前奏1小節+7小節(128BPM・32拍・15秒・制動6回=左2拍/右3拍/停電の左3拍/右3拍/左2拍/停電の右4拍)を終えて MISS 3回以内ならCLEAR(押し・離しの判定点+連続+停電中の倍点+橋が閉じたボーナス)。MISS 4回でGAME OVER
// @mechanic: hold_duration
// @theme: drawbridge_brake_keeper
// 世界観: 夕暮れの河口に架かる大きな二枚跳ね橋の操作室で、大柄な橋守が左右の制動レバーを握り、壁の灯の板に伸びる制動の光の終わりの拍まで押さえ続けて、左右の橋桁を拍に乗って少しずつ下ろし、向こう岸と道をつなぐ
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・ぴたり決めた制動の回数・PERFECT/GOOD/MISS数・最大コンボ・停電中に決めた回数
// スタイル: 90s BIG SPRITE
// @art-direction: light
var STYLE = { bg: ['#2a1838', '#e0704a'], main: ['#2f4a6a', '#c8a050', '#e8e0d0'], accent: ['#ff3a3a', '#ffe060'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s BIG SPRITE: 画面の1/3を占める巨大な橋守。床に楕円影。背景は窓の外の河口1層。多色
  var DUSK = STYLE.bg[0], SUNSET = STYLE.bg[1];
  var STEEL = STYLE.main[0], BRASS = STYLE.main[1], CREAM = STYLE.main[2];
  var RED = STYLE.accent[0], LIGHT = STYLE.accent[1];
  var OUT = '#140c18', WALL = '#3e4a5a', WALL2 = '#4c5a6c', FLOOR = '#2a2a30', RIVER = '#2a5a7a', DBRASS = '#7a5a20', DARKS = '#1e2e44';

  var GAME_TITLE = 'BRIDGE BRAKE';
  var BPM = 128;
  var SPB = 60 / BPM;              // 1拍 約0.469秒
  var LEAD = 0.06;
  var PERFECT_W = 0.06, GOOD_W = 0.12, OFF_W = 0.24;
  var READY_T = 0.8;
  var BARS = 8;                    // 前奏1小節 + 7小節 = 32拍
  var TIME_LIMIT = 15;
  var MISS_MAX = 4;
  var HIT_STOP = 0.42;
  var LEVER_X = [270, 810];
  var GRIP_Y = Math.round(H * 0.8);
  var BOARD_Y = 930;
  var MAX_ANG = 1.2;               // 跳ね上げた橋桁の角度(ラジアン)

  // 制動 [レバー 0=左 1=右, 押す拍, 離す拍]
  var HOLDS = [[0, 4, 6], [1, 8, 11], [0, 12, 15], [1, 17, 20], [0, 21, 23], [1, 24, 28]];
  var BREAK = { 3: true, 6: true };
  var DEMO_HOLDS = [[0, 4, 6], [1, 8, 11]];
  var DEMO_BREAK = { 2: true };
  var DEMO_BARS = 3;
  var DEMO_FAIL = 1;               // デモの2回目は停電の中で1拍早く離してしまう

  // ---- 巨大な橋守(20x26ドット) ----
  var KEEP_A = [
    '......cccccccc......',
    '.....cccccccccc.....',
    '....cccyyyyyyccc....',
    '...bbbbbbbbbbbbbb...',
    '....ssssssssssss....',
    '....sswessssewss....',
    '....ssssssssssss....',
    '....sssssnnsssss....',
    '....smmmmmmmmmms....',
    '.....ssssmmssss.....',
    '......ssssssss......',
    '...kkkkkkwwkkkkkk...',
    '..kkkkkkkwwkkkkkkk..',
    '.kkkkkkkkrrkkkkkkkk.',
    'kkkkkkkkkrrkkkkkkkkk',
    'kkkgkkkkkrrkkkkkgkkk',
    'kkkkkkkkkkkkkkkkkkkk',
    'kkkkkkgkkkkkkgkkkkkk',
    'kkkkkkkkkkkkkkkkkkkk',
    'LLLLLLLLLyLLLLLLLLLL',
    '.kkkkkkkkkkkkkkkkkk.',
    '.kkkkkkkk..kkkkkkkk.',
    '.ppppppp....ppppppp.',
    '.ppppppp....ppppppp.',
    '.ooooooo....ooooooo.',
    'oooooooo....oooooooo'
  ];
  var KEEP_B = KEEP_A.slice();
  KEEP_B[5] = '....sseeesseeess....';
  KEEP_B[9] = '.....swwwwwwwws.....';
  var KEEP_PAL = { c: STEEL, y: LIGHT, b: OUT, s: '#e8a878', w: CREAM, e: OUT, n: '#c07858', m: '#6a4030', k: '#3a5a7a', r: RED, g: BRASS, L: '#2a2018', p: '#2a3a50', o: OUT };
  var GULL = ['w...w', '.w.w.', '..w..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, holds, endT, running, songT, schedB, beatN, readyT, realT, hitStop, dipDone;
  var score, combo, maxCombo, perfects, goods, misses, clean, breakClean;
  var over, won, outroT, prevBest, beatPulse, dark, lowered, total, missFx, held, bang, waves;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function isBreak(bar) { return !!(demoMode ? DEMO_BREAK : BREAK)[bar]; }
  function barOf(t) { return Math.floor(t / (4 * SPB)); }

  function buildSong() {
    var def = demoMode ? DEMO_HOLDS : HOLDS;
    holds = []; total = [0, 0];
    for (var i = 0; i < def.length; i++) {
      var h = { lev: def[i][0], pb: def[i][1], rb: def[i][2], pT: def[i][1] * SPB, rT: def[i][2] * SPB, n: def[i][2] - def[i][1], st: 'wait', pj: '', idx: i, id: null };
      h.brk = isBreak(Math.floor(h.pb / 4)) || isBreak(Math.floor((h.rb - 1) / 4));
      total[h.lev] += h.n;
      holds.push(h);
    }
    endT = (demoMode ? DEMO_BARS : BARS) * 4 * SPB;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong();
    running = demoMode; songT = 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0; dipDone = {};
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; clean = 0; breakClean = 0;
    over = false; won = false; outroT = 0; prevBest = game.best;
    beatPulse = 0; dark = 0; lowered = [0, 0]; missFx = null; held = [false, false]; bang = [0, 0];
    waves = [];
    for (var i = 0; i < 9; i++) waves.push({ x: (i * 137) % W, y: 690 + (i % 4) * 28, s: 20 + (i % 3) * 12 });
  }

  // ---- 伴奏(オリジナル・河口の行進)。停電の小節は全部抜ける ----
  var MEL = [['E4', 'G4'], ['A4', 'R'], ['G4', 'E4'], ['D4', 'R'], ['C4', 'D4'], ['E4', 'G4'], ['A4', 'G4'], ['E4', 'R']];
  var BASS = ['A2', 'A2', 'E2', 'E2', 'F2', 'F2', 'G2', 'E2'];
  function playBeat(b) {
    if (demoMode) return;
    var bar = Math.floor(b / 4);
    if (isBreak(bar)) return;
    var intro = bar === 0;
    var p = MEL[b % 8];
    game.audio.melody([[p[0], 0.5], [p[1], 0.5]], {
      tempo: BPM, wave: 'square', volume: intro ? 0.03 : 0.045,
      bass: [[BASS[b % 8], 0.5], [BASS[b % 8], 0.5]], bassWave: 'triangle', bassVolume: 0.11
    });
    if (b % 2 === 0) game.audio.tone(80, 0.12, { wave: 'triangle', volume: 0.18, slide: -30 });
    else game.audio.tone(1250, 0.04, { wave: 'square', volume: 0.03 });
    if (intro) game.audio.tone(b % 4 === 0 ? 1175 : 880, 0.05, { wave: 'sine', volume: 0.05 });
    // 停電明けの頭: 電気が戻る唸り
    if (b % 4 === 0 && isBreak(bar - 1)) game.audio.tone(220, 0.35, { wave: 'sawtooth', volume: 0.03, slide: 300 });
    // 押す番の1拍前の鐘(左は低く/右は高く)
    for (var i = 0; i < holds.length; i++) {
      if (holds[i].pb === b + 1) game.audio.tone(holds[i].lev ? 1319 : 988, 0.16, { wave: 'sine', volume: 0.07 });
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    var nb = (demoMode ? DEMO_BARS : BARS) * 4;
    while (schedB < nb && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < nb && songT >= (beatN + 1) * SPB) { beatN++; beatPulse = 1; }
    // 停電の予告: 1拍半前に電気の落ちる音
    var ahead = barOf(songT + 1.5 * SPB);
    if (isBreak(ahead) && !isBreak(barOf(songT)) && !dipDone[ahead]) {
      dipDone[ahead] = true;
      sfx(330, 0.6, { wave: 'sawtooth', volume: 0.035, slide: -280 });
      sfx(60, 0.5, { wave: 'square', volume: 0.04 });
    }
    var tgt = isBreak(barOf(songT)) ? 1 : 0;
    var pre = isBreak(ahead) && !tgt;
    dark += ((pre ? (Math.floor(songT * 14) % 2 ? 0.5 : 0.1) : tgt) - dark) * Math.min(1, dt * 12);
    // 押し遅れ・押さえすぎ
    for (var i = 0; i < holds.length; i++) {
      var h = holds[i];
      if (h.st === 'wait' && songT > h.pT + GOOD_W + 0.02) { failHold(h, 'late'); if (over || hitStop > 0) return; }
      else if (h.st === 'held' && songT > h.rT + GOOD_W + 0.02) { failHold(h, 'over'); if (over || hitStop > 0) return; }
    }
    if (songT >= endT + 0.1) {
      running = false;
      if (!demoMode && !over) finish(true);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function judgeWord(d) { return Math.abs(d) <= PERFECT_W ? 'PERFECT' : 'GOOD'; }

  function pressLever(lev, id) {
    if (!running || hitStop > 0 || over) return;
    if (held[lev]) return;
    held[lev] = true;
    var best = null, bd = 99;
    for (var i = 0; i < holds.length; i++) {
      var h = holds[i];
      if (h.st !== 'wait') continue;
      var d = Math.abs(songT - h.pT);
      if (d < bd) { bd = d; best = h; }
    }
    if (!best || bd > OFF_W) {
      // 押す番の無い空押し: レバーがガチャっと鳴るだけ(連続は切れる)
      combo = 0;
      if (!demoMode) game.feedback.bad(LEVER_X[lev], GRIP_Y - 140, { text: null, shake: 2, volume: 0.12, flashColor: STEEL });
      return;
    }
    if (best.lev !== lev || bd > GOOD_W) { failHold(best, best.lev !== lev ? 'wrong' : 'late'); return; }
    best.st = 'held'; best.id = id; best.pj = judgeWord(songT - best.pT);
    score += best.pj === 'PERFECT' ? 100 : 50;
    var x = LEVER_X[lev];
    if (demoMode) game.fx.popup(best.pj, x, GRIP_Y - 200, { color: LIGHT, size: 40 });
    else game.fx.popup(best.pj, x, GRIP_Y - 200, { color: best.pj === 'PERFECT' ? LIGHT : CREAM, size: 40 });
    sfx(lev ? 392 : 330, 0.09, { wave: 'square', volume: 0.05 });
  }

  function releaseLever(lev, id) {
    for (var i = 0; i < holds.length; i++) {
      var h = holds[i];
      if (h.st !== 'held' || h.lev !== lev) continue;
      if (h.id !== id) return;
      held[lev] = false;
      if (!running || over) return;
      var d = songT - h.rT;
      if (Math.abs(d) > GOOD_W) failHold(h, d < 0 ? 'early' : 'over');
      else succeedHold(h, d);
      return;
    }
    held[lev] = false;
  }

  function succeedHold(h, d) {
    h.st = 'done';
    var rj = judgeWord(d);
    var both = h.pj === 'PERFECT' && rj === 'PERFECT' ? 'PERFECT' : 'GOOD';
    if (both === 'PERFECT') perfects++; else goods++;
    clean++;
    if (h.brk) breakClean++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    score += ((rj === 'PERFECT' ? 150 : 80) + Math.min(combo, 10) * 20) * (h.brk ? 2 : 1);
    lowered[h.lev] = baseLowered(h.lev);
    var x = LEVER_X[h.lev];
    if (demoMode) game.fx.popup(both, x, BOARD_Y - 120, { color: LIGHT, size: 50 });
    else game.feedback.good(x, BOARD_Y - 120, { text: h.brk ? both + ' x2' : both, color: both === 'PERFECT' ? LIGHT : CREAM, size: 54, count: 12, volume: 0.1 });
    game.fx.burst(h.lev ? 720 : 360, 640, { color: LIGHT, count: 12, speed: 280 });
    sfx(h.lev ? 784 : 659, 0.12, { wave: 'square', volume: 0.06 });
    sfx(h.lev ? 1568 : 1319, 0.1, { wave: 'triangle', volume: 0.04 });
    if (!demoMode && clean === 3) {
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('NICE', W / 2, 600, { color: LIGHT, size: 84 });
    }
    if (!demoMode && h.brk) {
      game.audio.play('se_milestone', 0.4);
      game.fx.popup('BONUS', W / 2, 520, { color: LIGHT, size: 70 });
    }
  }

  function failHold(h, why) {
    h.st = 'done';
    held[h.lev] = false;
    misses++; combo = 0;
    hitStop = HIT_STOP;
    lowered[h.lev] = baseLowered(h.lev);
    bang[h.lev] = 0.5;
    var x = LEVER_X[h.lev];
    missFx = { lev: h.lev, t: HIT_STOP };
    sfx(110, 0.35, { wave: 'sawtooth', volume: 0.06, slide: -50 });
    if (demoMode) { game.fx.popup('MISS', x, BOARD_Y - 120, { color: RED, size: 54 }); game.fx.shake(5, 0.25); }
    else {
      game.feedback.bad(x, BOARD_Y - 120, { text: 'MISS', shake: 12, flashColor: CREAM });
      game.audio.play('se_break', 0.25);
    }
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  // 済んだ制動の拍数ぶん橋桁が下りている(押さえている間はその途中)
  function baseLowered(lev) {
    var s = 0;
    for (var i = 0; i < holds.length; i++) if (holds[i].lev === lev && holds[i].st === 'done') s += holds[i].n;
    return s;
  }
  function leafLowered(lev) {
    var s = baseLowered(lev);
    for (var i = 0; i < holds.length; i++) {
      var h = holds[i];
      if (h.lev === lev && h.st === 'held') s += clamp((songT - h.pT) / SPB, 0, h.n);
    }
    return s;
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.3; running = false;
    if (ok) {
      score += Math.max(0, MISS_MAX - 1 - misses) * 100 + 300;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(120 + i * 140, 400 + (i % 3) * 140, { color: [LIGHT, CREAM, SUNSET][i % 3], count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function physics(dt) {
    for (var i = 0; i < waves.length; i++) { waves[i].x += waves[i].s * dt; if (waves[i].x > W + 60) waves[i].x = -60; }
    for (var l = 0; l < 2; l++) if (bang[l] > 0) bang[l] -= dt;
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (missFx) missFx.t = hitStop;
      if (hitStop <= 0) missFx = null;
      return;
    }
    stepPlay(dt);
    physics(dt);
  }

  // ---- 入力: 左半分=左のレバー / 右半分=右のレバー(押さえ続けて離す) ----
  var touchLev = Object.create(null);
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var lev = x < W / 2 ? 0 : 1;
    if (held[lev] || hitStop > 0) return;
    touchLev[String(id)] = lev;
    game.audio.tone(lev ? 176 : 132, 0.07, { wave: 'triangle', volume: 0.06, slide: -32 });
    pressLever(lev, id);
  });
  game.onRelease(function(x, y, id) {
    var key = String(id);
    if (!(key in touchLev)) return;
    var lev = touchLev[key];
    delete touchLev[key];
    if (state !== S.PLAYING || over) { held[lev] = false; return; }
    game.audio.tone(lev ? 240 : 200, 0.04, { wave: 'triangle', volume: 0.04 });
    releaseLever(lev, id);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); touchLev = Object.create(null); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 5, { size: sz, color: OUT, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function ellipse(cx, cy, rx, ry, col, a) {
    for (var y = -ry; y < ry; y += 4) {
      var k = 1 - Math.pow((y + 2) / ry, 2);
      if (k <= 0) continue;
      var w = rx * Math.sqrt(k);
      game.draw.rect(cx - w, cy + y, w * 2, 4, col, a);
    }
  }

  function drawWindow() {
    var t = game.time.elapsed;
    game.draw.rect(0, 240, W, 600, OUT);
    game.draw.gradient(256, 680, [[0, DUSK], [0.55, '#8a3a5a'], [1, SUNSET]]);
    game.draw.circle(540, 640, 90, LIGHT, 0.85);
    game.draw.circle(540, 640, 140, LIGHT, 0.2);
    for (var g = 0; g < 3; g++) {
      var gx = ((t * 60 + g * 340) % (W + 200)) - 100;
      game.draw.sprite(GULL, { w: CREAM }, gx, 330 + g * 50 + Math.sin(t * 3 + g) * 10, 8, { anchor: 'center' });
    }
    for (var pier = 0; pier < 15; pier++) {
      var x = pier * 78 - 8, roof = 622 + (pier * 37) % 53;
      if (x > 370 && x < 650) continue;
      game.draw.rect(x, roof, 62, 680 - roof, '#443349');
      game.draw.line(x - 2, roof, x + 64, roof, '#664859', 5);
      for (var pane = 0; pane < 2; pane++) game.draw.rect(x + 12 + pane * 21, roof + 13, 8, 13, '#c17f60');
    }
    game.draw.rect(0, 680, W, 144, RIVER);
    game.draw.rect(0, 680, W, 6, LIGHT, 0.5);
    for (var w = 0; w < waves.length; w++) game.draw.rect(waves[w].x, waves[w].y, 80, 6, CREAM, 0.35);
    for (var r = 0; r < 6; r++) game.draw.rect(500 - r * 6, 700 + r * 20, 80 + r * 12, 6, LIGHT, 0.4);
    var barge = ((t * 34 + 380) % (W + 260)) - 130;
    game.draw.line(barge - 102, 782, barge + 94, 782, '#b6a1a2', 4);
    game.draw.rect(barge - 82, 751, 157, 25, OUT);
    game.draw.rect(barge - 54, 726, 60, 25, '#766b71');
    game.draw.rect(barge - 41, 731, 27, 10, LIGHT, 0.7);
    game.draw.rect(barge + 57, 742, 12, 9, RED);
    // 岸の橋脚と二枚の橋桁(蝶番から跳ね上がる)
    game.draw.rect(0, 600, 150, 230, '#3a3040');
    game.draw.rect(W - 150, 600, 150, 230, '#3a3040');
    for (var lev = 0; lev < 2; lev++) {
      var dir = lev ? -1 : 1;
      var hx = lev ? W - 150 : 150, hy = 620;
      var ang = MAX_ANG * (1 - leafLowered(lev) / Math.max(1, total[lev]));
      var shake = bang[lev] > 0 ? Math.sin(bang[lev] * 60) * 10 : 0;
      var len = 392;
      var tx = hx + dir * Math.cos(ang) * len, ty = hy - Math.sin(ang) * len + shake;
      game.draw.line(hx, hy, tx, ty, OUT, 44);
      game.draw.line(hx, hy, tx, ty, '#5a4a40', 34);
      game.draw.line(hx, hy - 10, tx, ty - 10, '#ac8768', 8);
      for (var strut = 0; strut < 9; strut++) {
        var f = strut / 9, next = (strut + 1) / 9;
        var sx = hx + (tx - hx) * f, sy = hy + (ty - hy) * f;
        game.draw.line(sx, sy + 27, hx + (tx - hx) * next, hy + (ty - hy) * next + 2, '#392e3a', 7);
      }
      // 欄干の灯(押さえている間は先へ走る)
      var h = currentHold(lev);
      for (var k = 1; k <= 6; k++) {
        var px = hx + dir * Math.cos(ang) * len * k / 6.5, py = hy - Math.sin(ang) * len * k / 6.5 - 26;
        var on = h && h.st === 'held' && !isBreak(barOf(songT)) && (songT - h.pT) / (h.n * SPB) * 6 >= k;
        game.draw.circle(px, py, 7, on ? LIGHT : '#6a5a50');
      }
      game.draw.circle(hx, hy, 24, OUT);
      game.draw.circle(hx, hy, 16, BRASS);
    }
    // 窓枠
    game.draw.rect(0, 240, W, 18, STEEL);
    game.draw.rect(0, 822, W, 22, STEEL);
    game.draw.rect(354, 256, 14, 566, STEEL);
    game.draw.rect(712, 256, 14, 566, STEEL);
    if (dark > 0.02) game.draw.rect(0, 256, W, 566, OUT, 0.85 * dark);
  }

  function currentHold(lev) {
    for (var i = 0; i < holds.length; i++) {
      var h = holds[i];
      if (h.lev !== lev) continue;
      if (h.st === 'held') return h;
      if (h.st === 'wait' && h.pT - songT <= 4 * SPB) return h;
    }
    return null;
  }

  function drawRoom() {
    game.draw.gradient(844, 1440, [[0, WALL2], [1, WALL]]);
    for (var p = 0; p < 9; p++) game.draw.line(p * 135, 844, p * 135, 1360, OUT, 3);
    for (var r = 0; r < 4; r++) game.draw.line(0, 900 + r * 140, W, 900 + r * 140, '#36424f', 2);
    game.draw.rect(0, 1360, W, 80, FLOOR);
    game.draw.rect(0, 1360, W, 6, '#4a4a52');
  }

  // 壁の灯の板(左右)。次に押さえる側の灯が1小節前から点滅し、押さえる間に制動の光が1拍に灯1つずつ伸びる
  function drawBoards() {
    var blackout = isBreak(barOf(songT)) && !over;
    for (var lev = 0; lev < 2; lev++) {
      var bx = lev ? 690 : 30, bw = 360, by = BOARD_Y - 70;
      game.draw.rect(bx, by, bw, 140, OUT);
      game.draw.rect(bx + 6, by + 6, bw - 12, 128, DARKS);
      game.draw.rect(bx + 6, by + 6, bw - 12, 8, STEEL);
      var h = currentHold(lev);
      if (!h) continue;
      var lit = h.st === 'held' && !blackout;
      var prog = h.st === 'held' ? (songT - h.pT) / SPB : 0;
      var gap = 80, x0 = bx + bw / 2 - (h.n - 1) * gap / 2;
      if (lit) {
        var fw = clamp(prog / h.n, 0, 1) * ((h.n - 1) * gap + 60);
        game.draw.rect(x0 - 30, BOARD_Y - 12, fw, 24, LIGHT, 0.85);
        game.draw.rect(x0 - 30, BOARD_Y - 22, fw, 44, LIGHT, 0.2);
      }
      var blink = h.st === 'wait' && !blackout && Math.floor(songT * 6) % 2 === 0;
      var flash = missFx && missFx.lev === lev;
      for (var i = 0; i < h.n; i++) {
        var lx = x0 + i * gap;
        var f = lit ? clamp(prog - i, 0, 1) : 0;
        game.draw.circle(lx, BOARD_Y, 30, OUT);
        game.draw.circle(lx, BOARD_Y, 25, blackout ? '#2a2a3a' : (blink ? '#8a7030' : '#4a4038'));
        if (f > 0) { game.draw.circle(lx, BOARD_Y, 25 * f, LIGHT); game.draw.circle(lx, BOARD_Y, 40, LIGHT, 0.25 * f); }
        if (i === h.n - 1) game.draw.rect(lx - 32, BOARD_Y - 46, 64, 8, blackout ? '#5a5a6a' : RED);
      }
      if (blackout) label(h.n + '拍 · 数える', bx + bw / 2, by + 171, 34, CREAM);
      else if (lit && Math.abs(songT - h.rT) <= GOOD_W) label('離す', bx + bw / 2, by + 171, 43, LIGHT);
      else if (h.st === 'wait' && Math.abs(songT - h.pT) <= GOOD_W) label('押す', bx + bw / 2, by + 171, 43, LIGHT);
      if (flash) {
        var sc = 1.1 + (HIT_STOP - missFx.t) * 0.8;
        game.draw.rect(bx + bw / 2 - bw * sc / 2, by + 70 - 70 * sc, bw * sc, 140 * sc, '#ffffff', 0.85);
      }
    }
  }

  function drawKeeper() {
    var pulling = held[0] || held[1];
    var lean = held[0] && !held[1] ? -24 : (held[1] && !held[0] ? 24 : 0);
    var bob = !pulling && beatPulse > 0.6 ? -8 : 0;
    var px = 17, cx = 540 + lean, top = 900 + bob;
    ellipse(540, 1372, 230, 26, OUT, 0.5);
    game.draw.sprite(pulling || missFx ? KEEP_B : KEEP_A, KEEP_PAL, cx, top + 13 * px, px, { anchor: 'center' });
    // 太い腕: 肩からレバーの握りへ
    for (var lev = 0; lev < 2; lev++) {
      var sx = cx + (lev ? 150 : -150), sy = top + 12 * px;
      var gy = GRIP_Y - 60 + (held[lev] ? 70 : 0);
      var gx = LEVER_X[lev];
      game.draw.line(sx, sy, gx, gy, OUT, 62);
      game.draw.line(sx, sy, gx, gy, '#3a5a7a', 50);
      game.draw.line(sx + (lev ? -8 : 8), sy + 6, gx + (lev ? -8 : 8), gy - 4, '#5a7a9a', 10);
    }
  }

  // 親指ゾーン: 2本の巨大な制動レバー
  function drawLevers() {
    game.draw.gradient(1440, H, [[0, '#3a4050'], [1, '#1a1e28']]);
    game.draw.rect(0, 1440, W, 10, OUT);
    for (var lev = 0; lev < 2; lev++) {
      var x = LEVER_X[lev];
      var gy = GRIP_Y - 60 + (held[lev] ? 70 : 0);
      game.draw.rect(x - 70, 1820, 140, 70, OUT);
      game.draw.rect(x - 62, 1826, 124, 56, STEEL);
      game.draw.line(x, 1840, x, gy, OUT, 44);
      game.draw.line(x, 1840, x, gy, '#8a8a98', 32);
      game.draw.line(x - 8, 1840, x - 8, gy, '#c8c8d8', 6);
      // 握り
      game.draw.circle(x, gy, 78, OUT);
      game.draw.circle(x, gy, 70, held[lev] ? LIGHT : RED);
      game.draw.circle(x - 22, gy - 24, 22, '#ffffff', 0.4);
      // 縮む輪(押す拍の1拍前から。停電中は出ない)
      for (var i = 0; i < holds.length; i++) {
        var h = holds[i];
        if (h.lev !== lev || h.st !== 'wait') continue;
        var ahead = h.pT - songT;
        if (ahead > SPB || ahead < -GOOD_W || isBreak(barOf(songT))) continue;
        var r = 82 + clamp(ahead / SPB, 0, 1) * 150;
        for (var q = 0; q < 32; q++) {
          var a1 = q / 32 * Math.PI * 2, a2 = (q + 1) / 32 * Math.PI * 2;
          game.draw.line(x + Math.cos(a1) * r, gy + Math.sin(a1) * r, x + Math.cos(a2) * r, gy + Math.sin(a2) * r, LIGHT, 8);
        }
      }
    }
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, '#101828'], [1, DARKS]]);
    game.draw.rect(0, 224, W, 6, BRASS);
    label('SCORE ' + score, 40, 62, 42, CREAM, 'left');
    label('BEST ' + prevBest, 40, 112, 28, LIGHT, 'left');
    label(clean + ' / ' + holds.length, W - 40, 62, 42, CREAM, 'right');
    for (var i = 0; i < MISS_MAX; i++) {
      game.draw.circle(W - 220 + i * 52, 116, 18, OUT);
      game.draw.circle(W - 220 + i * 52, 116, 14, i < MISS_MAX - misses ? RED : '#3a3a48');
    }
    // 拍ランプ(今の小節の4拍)。押す拍=▲ / 離す拍=▼ の印。停電の小節は枠だけ
    var bar = Math.max(0, barOf(songT));
    var brk = isBreak(bar);
    var cur = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var lx = 384 + b * 104, ly = 176, gb = bar * 4 + b;
      var on = b === cur && !brk;
      game.draw.rect(lx - 34, ly - 34, 68, 68, OUT);
      game.draw.rect(lx - 28, ly - 28, 56, 56, brk ? DARKS : (on ? LIGHT : '#3a4a5e'));
      for (var k = 0; k < holds.length; k++) {
        var h = holds[k];
        if (h.pb === gb) { game.draw.line(lx - 14, ly + 10, lx, ly - 12, h.lev ? '#4ab0ff' : SUNSET, 8); game.draw.line(lx, ly - 12, lx + 14, ly + 10, h.lev ? '#4ab0ff' : SUNSET, 8); }
        if (h.rb === gb) { game.draw.line(lx - 14, ly - 10, lx, ly + 12, h.lev ? '#4ab0ff' : SUNSET, 8); game.draw.line(lx, ly + 12, lx + 14, ly - 10, h.lev ? '#4ab0ff' : SUNSET, 8); }
      }
    }
    if (combo >= 2) label(combo + ' COMBO', 40, 180, 28, LIGHT, 'left');
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 224, W * progress, 6, LIGHT);
  }

  function drawScene() {
    drawWindow();
    drawRoom();
    drawBoards();
    drawKeeper();
    if (dark > 0.02) game.draw.rect(0, 844, W, 596, OUT, 0.45 * dark);
    drawLevers();
    if (!over) {
      label('左', LEVER_X[0] - 156, H * 0.925, 42, CREAM);
      label('右', LEVER_X[1] + 156, H * 0.925, 42, CREAM);
    }
  }

  function drawResult(t) {
    var y0 = H * 0.25, hh = H * 0.37;
    game.draw.rect(60, y0, W - 120, hh, OUT, 0.92);
    game.draw.rect(60, y0, W - 120, 8, BRASS);
    game.draw.rect(60, y0 + hh - 8, W - 120, 8, BRASS);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 92, won ? LIGHT : RED);
    label('SCORE ' + score, W / 2, H * 0.36, 56, CREAM);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 30, CREAM);
    label(clean + ' / ' + holds.length, W / 2, H * 0.45, 50, CREAM);
    label('COMBO ' + maxCombo + '   x2 ' + breakClean, W / 2, H * 0.49, 36, BRASS);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.54, 56, Math.floor(t * 6) % 2 ? LIGHT : RED);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 40, LIGHT);
    if (!won) {
      var left = 0;
      for (var i = 0; i < holds.length; i++) if (holds[i].st !== 'done') left++;
      label('あと' + Math.max(1, left) + '回', W / 2, H * 0.215, 56, RED);
    }
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 34, CREAM);
  }

  // ---- ATTRACT: 実ロジックでゴーストがレバーを押さえて離す。2回目は停電の中で1拍早く離してMISS ----
  var demo = { t: 0, x: LEVER_X[0], press: false, hold: -1 };
  var DEMO_LEN = DEMO_BARS * 4 * SPB + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = false; demo.hold = -1; }
    if (running && hitStop <= 0) {
      if (demo.hold < 0) {
        var next = null;
        for (var i = 0; i < holds.length; i++) if (holds[i].st === 'wait') { next = holds[i]; break; }
        if (next) {
          demo.x += (LEVER_X[next.lev] - demo.x) * Math.min(1, dt * 8);
          if (songT >= next.pT - 0.004) { demo.hold = next.idx; demo.press = true; pressLever(next.lev, 'ghost'); }
        }
      } else {
        var h = holds[demo.hold];
        var at = h.rT - (h.idx === DEMO_FAIL ? SPB : 0);
        if (h.st !== 'held' || songT >= at - 0.004) {
          if (h.st === 'held') releaseLever(h.lev, 'ghost');
          held[h.lev] = false;
          demo.press = false; demo.hold = -1;
        }
      }
    }
    tickWorld(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      var gy = GRIP_Y - 60 + (demo.press ? 70 : 0);
      game.draw.hand(demo.x + 20, gy + 10 + (demo.press ? 0 : Math.sin(t * 3) * 6), { press: demo.press, scale: 14 });
      game.draw.gradient(0, 230, [[0, '#101828'], [1, DARKS]]);
      game.draw.rect(0, 224, W, 6, BRASS);
      label(GAME_TITLE, W / 2, 96 + Math.sin(t * 3) * 4, 84, LIGHT);
      label('HI-SCORE ' + game.best, W / 2, 182, 34, CREAM);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.97, 40, LIGHT);
      else label('TAP TO START', W / 2, H * 0.97, 38, CREAM);
      return;
    }

    if (state === S.RESULT) {
      physics(dt);
      drawScene();
      drawHud();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    if (over) {
      outroT -= dt;
      if (hitStop > 0) { hitStop -= dt; if (missFx) missFx.t = hitStop; if (hitStop <= 0) missFx = null; }
      else physics(dt);
      dark += (0 - dark) * Math.min(1, dt * 6);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, clean: clean, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, breakClean: breakClean };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 3) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.42, W, 170, OUT, 0.88);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 90, 108, LIGHT);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.47, 100, won ? LIGHT : RED);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
