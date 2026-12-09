// K-X-0035v3-snow-woodshed-log-stack.js
// 雪国の薪小屋積み — 棚の奥の壁に伸びてくる灯りの線の長さの分だけ、跳ねる拍(タッ・タ)の頭ごとに薪を落として積み、線の終わりの拍でぴたりと止める
// 操作: 画面のどこでも押すと、梁の上の村人が抱えた薪を1本、真下の棚へ落とす(押した瞬間で判定)。薪棚は3つ。灯りの線は棚の薪の山の上から、薪1本ぶんずつ、その薪を置く拍のちょうど1拍前に伸びる(線の伸び方も跳ねる拍どおり)。線の一節ごとに、跳ねる8分(拍の頭=長い方の頭/拍の2/3=短い方の頭)のその瞬間に押すとPERFECT/GOOD。早すぎ・遅すぎ・押し忘れはMISS。線の最後の一節が伸びると先端にわら縄の結び目が灯り鈴が鳴る(最後の薪の1拍前の予告)。線が終わった後に落とすと薪が雪へ転げてMISS。押した時のずれは薪の左右のはみ出し(早い=左/遅い=右)に出る
// 終わり: 前奏1小節+6小節(跳ねる104BPM・28拍・約16秒・薪29本)を積み終えて MISS 4回以内ならCLEAR(判定点+連続+ぴたり止めのボーナス)。MISS 5回で薪の山が崩れてGAME OVER
// @mechanic: stack
// @theme: snow_woodshed_log_stack
// 世界観: 豪雪の山里の薪小屋で、蓑と笠の村人が梁の上から抱えた薪を、跳ねる囃子の拍に合わせて下の三つの薪棚へ落とし、棚の壁に灯る線の高さぴったりまで冬の薪を積み上げていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・積んだ薪の本数・PERFECT/GOOD/MISS数・最大コンボ・ぴたり止めた棚の数
// スタイル: SKEUOMORPH
// @art-direction: wood
var STYLE = { bg: ['#2a3550', '#6d7fa3'], main: ['#7a4a24', '#d9a066', '#f4f1ea'], accent: ['#ffb347', '#c0392b'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // SKEUOMORPH: 木目・樹皮・雪の質感を帯の重ね塗りと細線で作る。ボタンは上明・下暗の段+白いハイライトで厚みを出す
  var NIGHT = STYLE.bg[0], DUSKB = STYLE.bg[1];
  var BARK = STYLE.main[0], GRAIN = STYLE.main[1], SNOW = STYLE.main[2];
  var LAMP = STYLE.accent[0], SCARF = STYLE.accent[1];
  var DARK = '#2a1a10', PLANK = '#5a3a20', PLANK2 = '#6a4628', SHADOW = '#1a1422', SNOWB = '#c8d4e8', RINGC = '#b07a44';

  var GAME_TITLE = 'MAKI STACK';
  var BPM = 104;
  var SPB = 60 / BPM;              // 1拍 約0.577秒
  var SWING = 2 / 3;               // 跳ねる8分: 拍の2/3で短い方の頭
  var LEAD = 0.06;
  var PERFECT_W = 0.045, GOOD_W = 0.085, OFF_W = 0.2;
  var READY_T = 0.8;
  var BARS = 7;                    // 前奏1小節 + 6小節 = 28拍
  var TIME_LIMIT = 16;
  var MISS_MAX = 5;
  var HIT_STOP = 0.4;
  var LOG_H = 44, LOG_W = 250;
  var BAY_X = [190, 540, 890];
  var FLOOR_Y = Math.round(H * 0.72);
  var BEAM_Y = 520;
  var BTN_Y = Math.round(H * 0.87);

  // 注文 [小節, 棚, [跳ねる8分の位置 0..7(偶数=拍の頭 / 奇数=拍の2/3)]]
  var ORDERS = [[1, 0, [0, 2, 4]], [2, 1, [0, 1, 2, 3]], [3, 2, [0, 1, 2, 4, 5]], [4, 0, [0, 2, 3, 4]], [5, 1, [0, 1, 2, 3, 4, 5]], [6, 2, [0, 1, 2, 3, 4, 5, 6]]];
  var DEMO_ORDERS = [[1, 0, [0, 2, 4]], [2, 1, [0, 1, 2, 3]]];
  var DEMO_BARS = 3;

  // ---- スプライト ----
  var VILL_HOLD = [
    '....kkkk....',
    '..kkkkkkkk..',
    'kkkkkkkkkkkk',
    '...ssssss...',
    '...sesses...',
    '...ssmmss...',
    '..rrrrrrrr..',
    '.mmLLLLLLmm.',
    'mmmLllllLmmm',
    'mmmLLLLLLmmm',
    '.mmmmmmmmmm.',
    '..mmmmmmmm..',
    '...bb..bb...',
    '...bb..bb...',
    '..ooo..ooo..'
  ];
  var VILL_THROW = [
    '....kkkk....',
    '..kkkkkkkk..',
    'kkkkkkkkkkkk',
    '...ssssss...',
    '...sesses...',
    '...ssoass...',
    '..rrrrrrrr..',
    '.mmmmmmmmmm.',
    'mmmmmmmmmmmm',
    'smmmmmmmmmms',
    'smmmmmmmmmms',
    '..mmmmmmmm..',
    '...bb..bb...',
    '...bb..bb...',
    '..ooo..ooo..'
  ];
  var VILL_PAL = { k: '#c9a25a', s: '#f1c27d', e: DARK, m: '#a8834a', r: SCARF, L: BARK, l: GRAIN, b: '#3a2a20', o: DARK, a: '#e07060' };
  var FLAKE = ['.w.', 'www', '.w.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, slots, orders, endT, running, songT, schedB, beatN, readyT, realT, hitStop;
  var score, combo, maxCombo, perfects, goods, misses, stacked, exactBays;
  var over, won, outroT, prevBest, ms10, beatPulse, subPulse, piles, falls, missFx, villX, throwT, btnT, flakes, bellDone, demoFailAt;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function slotTime(bar, s) { return (bar * 4 + Math.floor(s / 2) + (s % 2 ? SWING : 0)) * SPB; }

  function buildSong() {
    var def = demoMode ? DEMO_ORDERS : ORDERS;
    orders = []; slots = [];
    for (var i = 0; i < def.length; i++) {
      var o = { bar: def[i][0], bay: def[i][1], list: [], base: -1, done: false, clean: true };
      for (var k = 0; k < def[i][2].length; k++) {
        var sl = { t: slotTime(def[i][0], def[i][2][k]), s: def[i][2][k], bar: def[i][0], order: i, k: k, res: '', idx: slots.length };
        o.list.push(sl); slots.push(sl);
      }
      orders.push(o);
    }
    endT = (demoMode ? DEMO_BARS : BARS) * 4 * SPB;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong();
    running = demoMode; songT = 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; stacked = 0; exactBays = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; ms10 = false;
    beatPulse = 0; subPulse = 0; piles = [[], [], []]; falls = []; missFx = null;
    villX = BAY_X[orders[0].bay]; throwT = 0; btnT = 0; bellDone = {}; demoFailAt = -1;
    flakes = [];
    for (var f = 0; f < 26; f++) flakes.push({ x: (f * 151) % W, y: 240 + (f * 97) % 1200, s: 0.6 + (f % 4) * 0.25 });
  }

  // 注文の灯りの線: 薪を置く拍の1拍前に、その一節が伸びる
  function orderBase(o) { return o.base >= 0 ? o.base : piles[o.bay].length; }
  function shownSegs(o, t) {
    var n = 0;
    for (var i = 0; i < o.list.length; i++) if (t >= o.list[i].t - SPB) n = i + 1;
    return n;
  }
  function activeOrder() {
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i], last = o.list[o.list.length - 1];
      if (songT >= o.list[0].t - SPB - 0.05 && songT <= last.t + 0.5) return o;
    }
    return null;
  }
  function nextOrder() {
    for (var i = 0; i < orders.length; i++) if (songT < orders[i].list[orders[i].list.length - 1].t + 0.3) return orders[i];
    return null;
  }

  // ---- 伴奏(オリジナル・跳ねる囃子)。長い方=2/3拍、短い方=1/3拍 ----
  var MEL = [['B4', 'D5'], ['E5', 'D5'], ['B4', 'G4'], ['A4', 'B4'], ['C5', 'E5'], ['D5', 'B4'], ['A4', 'G4'], ['A4', 'R']];
  var BASS = ['G2', 'B2', 'D3', 'B2', 'C3', 'E3', 'D3', 'D2'];
  function playBeat(b) {
    if (demoMode) return;
    var intro = b < 4;
    var p = MEL[b % 8];
    game.audio.melody([[p[0], SWING], [p[1], 1 - SWING]], {
      tempo: BPM, wave: 'triangle', volume: intro ? 0.035 : 0.06,
      bass: [[BASS[b % 8], 1]], bassWave: 'triangle', bassVolume: 0.11
    });
    game.audio.melody([[2093, 0.08], ['R', SWING - 0.08], [1568, 0.08]], { tempo: BPM, wave: 'square', volume: 0.018 });
    game.audio.tone(b % 4 === 0 ? 95 : 120, 0.12, { wave: 'triangle', volume: b % 4 === 0 ? 0.18 : 0.11, slide: -40 });
    if (intro) game.audio.tone(b % 4 === 0 ? 1319 : 988, 0.05, { wave: 'sine', volume: 0.05 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    var prev = songT;
    songT += dt;
    var nb = (demoMode ? DEMO_BARS : BARS) * 4;
    while (schedB < nb && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < nb && songT >= (beatN + 1) * SPB) { beatN++; beatPulse = 1; }
    var bt = songT / SPB, pb = prev / SPB;
    if (Math.floor(bt - SWING) > Math.floor(pb - SWING)) subPulse = 1;
    // 注文の始まりで線の根元(山の高さ)を固定。最後の一節が伸びたら結び目の鈴
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      if (o.base < 0 && songT >= o.list[0].t - SPB - 0.02) o.base = piles[o.bay].length;
      var last = o.list[o.list.length - 1];
      if (!bellDone[i] && songT >= last.t - SPB) {
        bellDone[i] = true;
        sfx(1568, 0.16, { wave: 'sine', volume: 0.07 });
        sfx(2093, 0.22, { wave: 'sine', volume: 0.04 });
      }
    }
    for (var j = 0; j < slots.length; j++) {
      var sl = slots[j];
      if (!sl.res && songT > sl.t + GOOD_W + 0.02) {
        missSlot(sl, 'pass');
        if (over || hitStop > 0) return;
      }
    }
    if (songT >= endT + 0.1) {
      running = false;
      if (!demoMode && !over) finish(true);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function drop() {
    if (!running || hitStop > 0 || over) return;
    throwT = 0.16;
    if (songT < 4 * SPB - 0.35) return;      // 前奏は数えない
    var best = null, bd = 99;
    for (var i = 0; i < slots.length; i++) {
      var sl = slots[i];
      if (sl.res) continue;
      var d = Math.abs(songT - sl.t);
      if (d < bd) { bd = d; best = sl; }
    }
    if (!best || bd > OFF_W) { overflow(); return; }
    if (bd > GOOD_W) { missSlot(best, 'off'); return; }
    hitSlot(best, songT - best.t);
  }

  function pileTop(bay) { return FLOOR_Y - piles[bay].length * LOG_H; }

  function hitSlot(sl, d) {
    var w = Math.abs(d) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    sl.res = w;
    var o = orders[sl.order];
    stacked++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += (w === 'PERFECT' ? 100 : 50) + Math.min(combo, 10) * 10;
    var dx = clamp(d / GOOD_W, -1, 1) * 36;
    piles[o.bay].push({ dx: dx, flash: 0.25, land: 0.12 });
    var x = BAY_X[o.bay], y = pileTop(o.bay);
    var col = w === 'PERFECT' ? LAMP : SNOW;
    if (demoMode) game.fx.popup(w, x, y - 90, { color: col, size: 44 });
    else game.feedback.good(x, y - 90, { text: w, color: col, size: w === 'PERFECT' ? 50 : 40, count: 8, volume: 0.1 });
    game.fx.burst(x, y + 10, { color: GRAIN, count: 8, speed: 200 });
    var scale = [392, 440, 494, 523, 587, 659, 740, 784];
    sfx(scale[sl.k % scale.length], 0.08, { wave: 'square', volume: 0.045 });
    sfx(110, 0.06, { wave: 'triangle', volume: 0.12 });
    // 棚の注文を全部ぴたりで積み切った
    if (sl.k === o.list.length - 1) {
      var all = true;
      for (var i = 0; i < o.list.length; i++) if (o.list[i].res === 'miss' || !o.list[i].res) all = false;
      if (all && o.clean) {
        exactBays++;
        score += 150;
        if (!demoMode) { game.audio.play('se_milestone', 0.45); game.fx.popup('BONUS', x, y - 170, { color: LAMP, size: 64 }); }
      }
    }
    if (!demoMode && stacked === 10 && !ms10) {
      ms10 = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('NICE 10', W / 2, 640, { color: LAMP, size: 84 });
    }
  }

  function beginMiss(x, y, kind) {
    misses++; combo = 0;
    hitStop = HIT_STOP;
    missFx = { x: x, y: y, t: HIT_STOP, kind: kind };
    sfx(130, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -50 });
    if (demoMode) { game.fx.popup('MISS', x, y - 100, { color: SCARF, size: 54 }); game.fx.shake(4, 0.2); }
    else game.feedback.bad(x, y - 100, { text: 'MISS', shake: 9, flashColor: SNOW });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function missSlot(sl, why) {
    sl.res = 'miss';
    var o = orders[sl.order];
    o.clean = false;
    var x = BAY_X[o.bay];
    if (why === 'pass') beginMiss(x, FLOOR_Y - (orderBase(o) + sl.k + 0.5) * LOG_H, 'seg');
    else beginMiss(villX, pileTop(o.bay) - 60, 'log');
  }

  function overflow() {
    var o = activeOrder();
    if (o) o.clean = false;
    var bay = o ? o.bay : nearestBay(villX);
    beginMiss(villX, pileTop(bay) - 60, 'log');
  }
  function nearestBay(x) { var b = 0; for (var i = 1; i < 3; i++) if (Math.abs(BAY_X[i] - x) < Math.abs(BAY_X[b] - x)) b = i; return b; }

  function releaseMiss() {
    if (!missFx) return;
    if (missFx.kind === 'log') {
      falls.push({ x: missFx.x, y: missFx.y, vx: (missFx.x < W / 2 ? 1 : -1) * 260, vy: -200, life: 1.2 });
      if (!demoMode) game.audio.play('se_break', 0.2);
    }
    missFx = null;
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.3; running = false;
    if (ok) {
      score += Math.max(0, MISS_MAX - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(120 + i * 140, 520 + (i % 3) * 160, { color: [LAMP, SNOW, GRAIN][i % 3], count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function physics(dt) {
    for (var b = 0; b < 3; b++) for (var k = 0; k < piles[b].length; k++) {
      var lg = piles[b][k];
      if (lg.flash > 0) lg.flash -= dt;
      if (lg.land > 0) lg.land -= dt;
    }
    for (var i = falls.length - 1; i >= 0; i--) {
      var f = falls[i];
      f.life -= dt; f.vy += 1600 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.y > FLOOR_Y + 40) { f.y = FLOOR_Y + 40; f.vy *= -0.3; }
      if (f.life <= 0) falls.splice(i, 1);
    }
    for (var s = 0; s < flakes.length; s++) {
      var fl = flakes[s];
      fl.y += fl.s * 70 * dt; fl.x += Math.sin(game.time.elapsed * 0.8 + s) * 14 * dt;
      if (fl.y > FLOOR_Y + 60) { fl.y = 240; fl.x = (fl.x + 337) % W; }
    }
    // 村人は次の棚の上へ歩く
    var no = nextOrder();
    var tx = no ? BAY_X[no.bay] : W / 2;
    villX += (tx - villX) * Math.min(1, dt * 5);
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (missFx) missFx.t = hitStop;
      if (hitStop <= 0) releaseMiss();
      return;
    }
    stepPlay(dt);
    physics(dt);
  }

  // ---- 入力: どこでも押すと薪を1本落とす ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    btnT = 0.14;
    game.audio.tone(300, 0.03, { wave: 'triangle', volume: 0.05 });
    drop();
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画(質感: 帯の重ね塗り+細線) ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 2, y + 4, { size: sz, color: DARK, bold: true, align: align || 'center', font: 'serif' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: 'serif' });
  }
  function shade(x, y, w, h, cols) {
    var n = cols.length, bh = h / n;
    for (var i = 0; i < n; i++) game.draw.rect(x, y + i * bh, w, bh + 1, cols[i]);
  }
  function drawLog(cx, cy, w, alpha, white) {
    var a = alpha === undefined ? 1 : alpha;
    var h = LOG_H - 4;
    if (white) { game.draw.rect(cx - w / 2, cy - h / 2, w, h, '#ffffff', a); return; }
    game.draw.rect(cx - w / 2, cy - h / 2 + 3, w, h, SHADOW, 0.4 * a);
    game.draw.rect(cx - w / 2, cy - h / 2, w, h * 0.3, '#9a6438', a);
    game.draw.rect(cx - w / 2, cy - h / 2 + h * 0.3, w, h * 0.4, BARK, a);
    game.draw.rect(cx - w / 2, cy - h / 2 + h * 0.7, w, h * 0.3, '#5a3418', a);
    game.draw.line(cx - w / 2 + 20, cy - 6, cx + w / 2 - 50, cy - 8, '#4a2a14', 2);
    game.draw.line(cx - w / 2 + 40, cy + 8, cx + w / 2 - 30, cy + 6, '#4a2a14', 2);
    // 木口(年輪)
    game.draw.circle(cx + w / 2 - 18, cy, h / 2, '#5a3418', a);
    game.draw.circle(cx + w / 2 - 18, cy, h / 2 - 4, GRAIN, a);
    game.draw.circle(cx + w / 2 - 18, cy, h / 2 - 10, RINGC, a);
    game.draw.circle(cx + w / 2 - 18, cy, h / 2 - 14, GRAIN, a);
    game.draw.circle(cx + w / 2 - 18, cy, 3, RINGC, a);
  }

  function drawShed() {
    var t = game.time.elapsed;
    // 遠景: 雪の夕暮れの空と山並み・里の灯
    game.draw.gradient(230, FLOOR_Y, [[0, NIGHT], [0.6, DUSKB], [1, '#9fb0cc']]);
    for (var m = 0; m < 5; m++) {
      var mx = m * 260 - 60;
      for (var r = 0; r < 8; r++) game.draw.rect(mx + r * 16, 600 - r * 22, 300 - r * 32, 24, r < 2 ? '#7d8db0' : SNOWB, 0.9);
    }
    // 小屋: 雪をかぶった屋根
    game.draw.rect(0, 360, W, 70, DARK);
    shade(0, 300, W, 64, [SNOW, '#e8ecf4', SNOWB, '#aab8d0']);
    for (var i = 0; i < 9; i++) game.draw.circle(60 + i * 120, 300, 46 + (i % 2) * 10, SNOW);
    for (var ic = 0; ic < 14; ic++) game.draw.rect(30 + ic * 76, 430, 8, 18 + (ic % 3) * 14, '#dce8f8', 0.9);
    // 奥の板壁(木目)
    shade(0, 448, W, FLOOR_Y - 448, [PLANK, PLANK2, PLANK, '#4e3018']);
    for (var p = 0; p < 18; p++) {
      var px = p * 62;
      game.draw.line(px, 448, px, FLOOR_Y, DARK, 3);
      game.draw.line(px + 22, 470 + (p % 4) * 40, px + 30, 900 + (p % 3) * 60, '#4a2c16', 2);
      game.draw.line(px + 40, 520 + (p % 3) * 50, px + 36, 820 + (p % 5) * 40, '#7a5230', 1);
    }
    // 梁
    shade(0, BEAM_Y - 24, W, 48, ['#9a6a3c', BARK, '#5a3418']);
    game.draw.line(0, BEAM_Y - 24, W, BEAM_Y - 24, '#c8925a', 3);
    // 柱(棚の仕切り)
    var posts = [20, 365, 715, 1060];
    for (var q = 0; q < 4; q++) {
      shade(posts[q] - 18, BEAM_Y + 24, 36, FLOOR_Y - BEAM_Y - 24, ['#8a5a30', BARK, '#5a3418']);
      game.draw.line(posts[q] - 10, BEAM_Y + 30, posts[q] - 10, FLOOR_Y, '#b07a44', 2);
    }
    // 土間と手前の雪
    shade(0, FLOOR_Y, W, 1440 - FLOOR_Y, ['#3a2a1e', SNOWB, '#e8ecf4', SNOW]);
    for (var s = 0; s < 12; s++) game.draw.circle(40 + s * 92, FLOOR_Y + 34 + (s % 3) * 8, 40, SNOW, 0.8);
  }

  function drawLine(o, t) {
    var n = shownSegs(o, t);
    if (n === 0) return;
    var x = BAY_X[o.bay];
    var base = orderBase(o);
    var y0 = FLOOR_Y - base * LOG_H;
    // 一節ごとに伸びる灯り(伸びかけは途中まで)
    for (var i = 0; i < n; i++) {
      var sl = o.list[i];
      var g = clamp((t - (sl.t - SPB)) / 0.12, 0, 1);
      var yb = y0 - i * LOG_H, yt = yb - LOG_H * g;
      var col = sl.res === 'miss' ? '#7a5a5a' : LAMP;
      game.draw.rect(x - 40, yt, 80, yb - yt, col, 0.18);
      game.draw.rect(x - 22, yt, 44, yb - yt, col, 0.3);
      game.draw.rect(x - 9, yt, 18, yb - yt, col, sl.res ? 0.6 : 1);
      game.draw.rect(x - 30, yb - 3, 60, 5, '#fff2c8', 0.9);
      // 次に置く一節は外枠が光る
      if (!sl.res && t >= sl.t - SPB) {
        var k = clamp(1 - (sl.t - t) / SPB, 0, 1);
        game.draw.rect(BAY_X[o.bay] - LOG_W / 2, yb - LOG_H + 2, LOG_W, LOG_H - 4, LAMP, 0.08 + 0.22 * k);
      }
    }
    // 最後の一節が伸びたら先端にわら縄の結び目
    if (n === o.list.length) {
      var ty = y0 - n * LOG_H;
      var blink = Math.floor(t * 10) % 2 === 0 ? 1 : 0.6;
      game.draw.rect(x - 60, ty - 8, 120, 16, '#e8c87a', blink);
      game.draw.circle(x, ty, 22, '#e8c87a', blink);
      game.draw.circle(x, ty, 44, LAMP, 0.25 * blink);
      game.draw.line(x + 14, ty, x + 54, ty + 34, '#c9a25a', 6);
      game.draw.line(x - 14, ty, x - 50, ty + 32, '#c9a25a', 6);
    }
  }

  function drawPiles() {
    for (var b = 0; b < 3; b++) {
      var pl = piles[b];
      for (var k = 0; k < pl.length; k++) {
        var lg = pl[k];
        var cy = FLOOR_Y - (k + 0.5) * LOG_H - (lg.land > 0 ? lg.land * 160 : 0);
        drawLog(BAY_X[b] + lg.dx, cy, LOG_W, 1, false);
        if (lg.flash > 0) game.draw.rect(BAY_X[b] + lg.dx - LOG_W / 2, cy - LOG_H / 2, LOG_W, LOG_H - 4, '#fff2c8', lg.flash * 2);
      }
    }
  }

  function drawVillager() {
    var bob = subPulse > 0.5 ? -4 : (beatPulse > 0.6 ? -8 : 0);
    game.draw.rect(villX - 50, BEAM_Y - 30, 100, 10, SHADOW, 0.4);
    game.draw.sprite(throwT > 0 ? VILL_THROW : VILL_HOLD, VILL_PAL, villX, BEAM_Y - 92 + bob, 8, { anchor: 'center' });
    if (throwT > 0) drawLog(villX, BEAM_Y + 30 + (0.16 - throwT) * 600, 140, 0.8, false);
  }

  function drawFalls() {
    for (var i = 0; i < falls.length; i++) drawLog(falls[i].x, falls[i].y, 200, clamp(falls[i].life, 0, 1), false);
    if (missFx) {
      var sc = 1.15 + (HIT_STOP - missFx.t) * 0.9;
      if (missFx.kind === 'log') drawLog(missFx.x, missFx.y, LOG_W * sc, 1, true);
      else game.draw.rect(missFx.x - LOG_W / 2 * sc, missFx.y - LOG_H / 2 * sc, LOG_W * sc, LOG_H * sc, '#ffffff', 0.9);
    }
  }

  function drawSnowfall() {
    for (var i = 0; i < flakes.length; i++) game.draw.sprite(FLAKE, { w: SNOW }, flakes[i].x, flakes[i].y, 5, { anchor: 'center', alpha: 0.8 });
  }

  // 親指ゾーン: 艶のある木の大ボタン(薪を落とす)
  function drawButton() {
    shade(0, 1440, W, H - 1440, ['#4a2e18', '#3e2614', '#33200f', '#2a1a0c']);
    for (var g = 0; g < 7; g++) game.draw.line(0, 1460 + g * 66, W, 1470 + g * 66, '#5a3a20', 2);
    var d = btnT > 0 ? 10 : 0;
    var bx = 190, bw = 700, by = BTN_Y - 150 + d, bh = 290;
    game.draw.rect(bx + 6, BTN_Y - 140 + 16, bw, bh, SHADOW, 0.6);
    shade(bx, by, bw, bh, btnT > 0 ? ['#c8925a', '#b07a44', '#9a6438', '#7a4a24'] : ['#e0aa6a', '#c8925a', '#b07a44', '#8a5a30']);
    game.draw.rect(bx, by, bw, 4, DARK);
    game.draw.rect(bx, by + bh - 4, bw, 4, DARK);
    game.draw.rect(bx, by, 4, bh, DARK);
    game.draw.rect(bx + bw - 4, by, 4, bh, DARK);
    game.draw.rect(bx + 20, by + 14, bw - 40, 26, '#ffffff', 0.28);
    drawLog(W / 2, by + 110, 300, 1, false);
    for (var a = 0; a < 3; a++) {
      game.draw.line(W / 2 - 40, by + 170 + a * 26, W / 2, by + 196 + a * 26, '#fff2c8', 8);
      game.draw.line(W / 2 + 40, by + 170 + a * 26, W / 2, by + 196 + a * 26, '#fff2c8', 8);
    }
    var ao = activeOrder();
    if (ao) game.draw.rect(bx - 10, by - 10, bw + 20, bh + 20, LAMP, 0.12 + 0.2 * Math.max(beatPulse, subPulse));
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, '#3a2414'], [0.5, '#5a3a20'], [1, '#2a1a0c']]);
    game.draw.rect(0, 0, W, 8, '#ffffff', 0.12);
    game.draw.rect(0, 222, W, 8, '#c8925a');
    label('SCORE ' + score, 40, 60, 42, SNOW, 'left');
    label('BEST ' + prevBest, 40, 110, 28, LAMP, 'left');
    label(stacked + ' / ' + slots.length, W - 40, 60, 42, SNOW, 'right');
    for (var i = 0; i < MISS_MAX; i++) drawLog(W - 270 + i * 52, 112, 40, i < MISS_MAX - misses ? 1 : 0.2, false);
    // 跳ねる拍の帯: 拍の頭(大)と2/3(小)。薪を置く位置に薪の印
    var bar = Math.max(0, Math.floor(songT / (4 * SPB)));
    var x0 = 300, bw = 170;
    game.draw.rect(x0 - 30, 150, bw * 4 + 10, 56, DARK, 0.5);
    for (var b = 0; b < 4; b++) {
      for (var h = 0; h < 2; h++) {
        var s = b * 2 + h;
        var lx = x0 + (b + (h ? SWING : 0)) * bw, ly = 178;
        var due = false;
        for (var k = 0; k < slots.length; k++) if (slots[k].bar === bar && slots[k].s === s) due = slots[k];
        game.draw.circle(lx, ly, h ? 12 : 20, h ? '#8a6a4a' : '#b08a5a');
        if (due) {
          game.draw.rect(lx - 18, ly - 8, 36, 16, due.res === 'miss' ? '#7a5a5a' : (due.res ? GRAIN : BARK));
          game.draw.circle(lx + 14, ly, 7, GRAIN);
        }
      }
    }
    var cx = x0 + (songT / SPB - bar * 4) * bw;
    if (songT >= 0) {
      game.draw.rect(cx - 3, 146, 6, 64, LAMP);
      game.draw.circle(cx, 146, 8, LAMP, 0.6 + 0.4 * Math.max(beatPulse, subPulse));
    }
    if (combo >= 2) label(combo + ' COMBO', W - 40, 178, 26, LAMP, 'right');
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 224, W * progress, 6, LAMP);
  }

  function drawScene() {
    drawShed();
    var t = songT;
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i], last = o.list[o.list.length - 1];
      if (t >= o.list[0].t - SPB && t <= last.t + 1.2) drawLine(o, t);
    }
    drawPiles();
    drawVillager();
    drawFalls();
    drawSnowfall();
    drawButton();
  }

  function drawResult(t) {
    var y0 = H * 0.25, hh = H * 0.37;
    shade(60, y0, W - 120, hh, ['#5a3a20', '#4a2e18', '#3a2414', '#2a1a0c']);
    game.draw.rect(60, y0, W - 120, 6, '#c8925a');
    game.draw.rect(80, y0 + 16, W - 160, 20, '#ffffff', 0.12);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 92, won ? LAMP : SCARF);
    label('SCORE ' + score, W / 2, H * 0.36, 56, SNOW);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 30, SNOW);
    drawLog(W / 2 - 170, H * 0.45, 90, 1, false);
    label(stacked + ' / ' + slots.length, W / 2 + 30, H * 0.45, 50, SNOW);
    label('COMBO ' + maxCombo + '   BONUS ' + exactBays, W / 2, H * 0.49, 34, GRAIN);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.54, 56, Math.floor(t * 6) % 2 ? LAMP : SNOW);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 40, LAMP);
    if (!won) {
      var left = 0;
      for (var i = 0; i < slots.length; i++) if (!slots[i].res) left++;
      label('あと' + Math.max(1, left) + '本', W / 2, H * 0.215, 56, SCARF);
    }
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 34, SNOW);
  }

  // ---- ATTRACT: 実ロジックでゴーストが跳ねる拍どおりに押して積む。2つ目の棚は線の終わりの後に1本余計に落としてMISS ----
  var demo = { t: 0, done: {}, press: 0, extra: false };
  var DEMO_LEN = DEMO_BARS * 4 * SPB + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.press = 0; demo.extra = false; }
    if (demo.press > 0) demo.press -= dt;
    if (running && hitStop <= 0) {
      var next = null;
      for (var i = 0; i < slots.length; i++) if (!slots[i].res && !demo.done[slots[i].idx]) { next = slots[i]; break; }
      if (next && songT >= next.t - 0.004) {
        demo.done[next.idx] = true; demo.press = 0.14; btnT = 0.14;
        drop();
      }
      // 線が終わった次の拍の頭で1本余計に落とす(失敗例)
      var lastT = slots[slots.length - 1].t;
      if (!demo.extra && songT >= lastT + (1 - SWING) * SPB + SPB * 0.0) {
        demo.extra = true; demo.press = 0.14; btnT = 0.14;
        drop();
      }
    }
    tickWorld(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    subPulse = Math.max(0, subPulse - dt * 6);
    if (throwT > 0) throwT -= dt;
    if (btnT > 0) btnT -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(W / 2 + 160, BTN_Y + (demo.press > 0 ? 10 : -30 + Math.sin(t * 3) * 6), { press: demo.press > 0, scale: 14 });
      game.draw.gradient(0, 230, [[0, '#3a2414'], [0.5, '#5a3a20'], [1, '#2a1a0c']]);
      game.draw.rect(0, 222, W, 8, '#c8925a');
      label(GAME_TITLE, W / 2, 96 + Math.sin(t * 3) * 4, 90, LAMP);
      label('HI-SCORE ' + game.best, W / 2, 182, 34, SNOW);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.97, 40, LAMP);
      else label('TAP TO START', W / 2, H * 0.97, 38, SNOW);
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
      if (hitStop > 0) { hitStop -= dt; if (missFx) missFx.t = hitStop; if (hitStop <= 0) releaseMiss(); }
      else physics(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, stacked: stacked, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, exactBays: exactBays };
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
      game.draw.rect(0, H * 0.42, W, 170, DARK, 0.85);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 90, 108, LAMP);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.47, 100, won ? LAMP : SCARF);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
