// K-DS-0054v3-highland-ram-head-push.js
// 雄羊の頭合わせ — 立ち合いの拍で頭をぶつけ、小節のあいだ8分の拍に乗せて連打で押し込み、拍に合った打数だけ相手の羊を奥の柵まで下がらせる。拍は小節ごとに速まる
// 操作: 画面のどこでも押すと踏み込む(押した瞬間で判定)。下の蹄の帯に1小節8つの拍の印(大=1拍目の立ち合い・小=続く7つの8分)が並び、光が流れる。1拍目の頭に押すと頭突きが決まり(ずれでPERFECT/GOOD、2歩押し込む)、続く8分の印に乗った1打ごとに1歩押し込む。印から外れた打ち・同じ印への2打目は蹄が滑って1歩下がる(連打しすぎは損)。各小節の頭で相手も頭突きしてきて2〜3歩押し返す(0.65秒前に相手が後ずさりして赤く点滅し、低い警告音で予告)。自分の側の柵が近づくと柵が赤く点滅する
// 終わり: 立ち合い1小節+5小節(100→112→124→136→148BPM・約12秒)。相手を奥の柵(14歩)まで下がらせればCLEAR。手前の柵(−6歩)まで押し戻されるか、最後の小節を終えても届かなければGAME OVER。小節が変わる1拍前に羊飼いの鈴が駆け上がり、次の速さの数字が出て加速を予告する
// @mechanic: mash
// @theme: highland_ram_head_push
// 世界観: 雪解けの高原の放牧地で、角の生えかけた若い雄羊が群れの仲間と頭を合わせて押し合い、羊飼いの鈴の拍に乗せて蹄を踏み込み、相手を奥の柵際まで下がらせる力比べ遊び
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・押し込んだ歩数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: 8bit HOME
// @art-direction: ice
var STYLE = { bg: ['#3cb43c', '#2c902c'], main: ['#fcfcfc', '#3c3c3c', '#e4a45c'], accent: ['#e04040', '#fcd840'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HOME: 3〜4色+黒の粗いドット、輪郭線なし。背景は草のタイル反復で、縦1方向にだけスクロールする
  var C = {
    grass: STYLE.bg[0], grassD: STYLE.bg[1], wool: STYLE.main[0], face: STYLE.main[1], horn: STYLE.main[2],
    red: STYLE.accent[0], gold: STYLE.accent[1],
    black: '#000000', fence: '#8c5c2c', fenceL: '#c48c4c', cream: '#f4e4b4', sky: '#5c94fc', snow: '#fcfcfc', blue: '#3c64d8'
  };

  var GAME_TITLE = 'RAM PUSH';
  var BPMS = [100, 112, 124, 136, 148];
  var RIVAL = [2, 2, 3, 3, 3];
  var LEAD_BPM = 100;
  var PERFECT_W = 0.035, GOOD_W = 0.07;
  var READY_T = 0.8;
  var GOAL = 14, LOSE = -6;
  var TIME_LIMIT = 13;
  var STEP_PX = 26;
  var RAM_PX = 13, RAM_H = 15 * RAM_PX;
  var CONTACT_Y = Math.round(H * 0.45);
  var STRIP_Y = Math.round(H * 0.845);

  // 拍の時刻表: 立ち合い1小節(100BPM)のあと、小節ごとにBPMが上がる。1小節=8分の印8つ
  var barStart = [], slotT = [];
  (function() {
    var t = 4 * 60 / LEAD_BPM;
    for (var b = 0; b < BPMS.length; b++) {
      barStart.push(t);
      var spb = 60 / BPMS[b];
      for (var k = 0; k < 8; k++) slotT.push(t + k * spb / 2);
      t += spb * 4;
    }
    barStart.push(t);
  })();
  var NSLOT = slotT.length;
  var LEAD_SPB = 60 / LEAD_BPM;

  // ---- ドット絵(上から見た羊) ----
  var RAM_A = ['..hh....hh..', '.h..ffff..h.', '.h.ffffff.h.', '..hfeffefh..', '...ffffff...', '..wwwwwwww..', '.wwwwwwwwww.', 'lwwwwwwwwww.', '.wwwwwwwwww.', '.wwwwwwwwwwl', '.wwwwwwwwww.', 'lwwwwwwwwww.', '.wwwwwwwwww.', '..wwwwwwwwl.', '.....tt.....'];
  var RAM_B = ['..hh....hh..', '.h..ffff..h.', '.h.ffffff.h.', '..hfeffefh..', '...ffffff...', '..wwwwwwww..', '.wwwwwwwwww.', '.wwwwwwwwwwl', '.wwwwwwwwww.', 'lwwwwwwwwww.', '.wwwwwwwwww.', '.wwwwwwwwwwl', '.wwwwwwwwww.', '.lwwwwwwww..', '.....tt.....'];
  var RAM_OH = ['..hh....hh..', '.h..ffff..h.', '.h.ffffff.h.', '..hwfffwfh..', '...ffkkff...', '..wwwwwwww..', '.wwwwwwwwww.', 'lwwwwwwwwwwl', '.wwwwwwwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', 'lwwwwwwwwwwl', '.wwwwwwwwww.', '..wwwwwwww..', '.....tt.....'];
  var ME_PAL = { h: C.horn, f: C.face, e: C.snow, w: C.wool, l: C.face, t: C.wool, k: C.red };
  var RIV_PAL = { h: '#b47c3c', f: C.face, e: C.snow, w: C.cream, l: C.face, t: C.cream, k: C.red };
  var WHITE_PAL = { h: C.snow, f: C.snow, e: C.snow, w: C.snow, l: C.snow, t: C.snow, k: C.snow };
  var LAMB = ['.ff.', 'wwww', 'wwww', 'l..l'];
  var LAMB_PAL = { f: C.face, w: C.wool, l: C.face };
  var BOY = ['.bbb.', '.sss.', 'rrrrr', '.rrr.', '.p.p.'];
  var BOY_PAL = { b: '#8c5c2c', s: '#fcbc8c', r: C.blue, p: C.face };
  var BELL_A = ['.g.', 'ggg', 'ggg', '.k.'];
  var BELL_B = ['.g.', 'ggg', 'ggg', 'k..'];
  var BELL_PAL = { g: C.gold, k: C.face };
  var FLOWER = ['.y.', 'yfy', '.y.'];
  var FLOWER_PAL = { y: C.snow, f: C.gold };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var clock, prevClock, pos, dispPos, slotHit, nextClash, score, nP, nG, nM, combo, maxCombo, pushed;
  var over, won, outroT, hitStop, demoMode, prevBest, nearText, rivalHurt, meHurt, clashT, curBar, halfDone, whiteT;
  var beatPulse = 0;

  function initRun(demo) {
    demoMode = !!demo;
    clock = demoMode ? 0 : -READY_T; prevClock = clock - 0.001;
    pos = 0; dispPos = 0; slotHit = []; nextClash = 0;
    for (var i = 0; i < NSLOT; i++) slotHit.push(0);
    score = 0; nP = 0; nG = 0; nM = 0; combo = 0; maxCombo = 0; pushed = 0;
    over = false; won = false; outroT = 0; hitStop = 0; prevBest = game.best; nearText = '';
    rivalHurt = 0; meHurt = 0; clashT = 0; curBar = -1; halfDone = false; whiteT = 0;
  }

  function sfx(id, v) { if (!demoMode) game.audio.play(id, v); }
  function tone(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function barOf(t) { var b = -1; for (var i = 0; i < BPMS.length; i++) if (t >= barStart[i] - 0.001) b = i; return b; }
  function spbAt(b) { return b < 0 ? LEAD_SPB : 60 / BPMS[b]; }
  function nearestSlot(t) {
    var best = 0, bd = 99;
    for (var i = 0; i < NSLOT; i++) { var d = Math.abs(t - slotT[i]); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  function slotX(k) { return 110 + k * 123; }

  // ---- 蹄の踏み込み(押した瞬間で判定) ----
  function slip(ad) {
    pos -= 1; nM++; combo = 0; meHurt = 0.25;
    if (ad !== undefined) nearText = 'あと' + Math.max(0.01, ad - GOOD_W).toFixed(2) + '秒!';
    game.feedback.bad(540, CONTACT_Y + 120, { text: 'MISS', shake: demoMode ? 3 : 6, volume: demoMode ? 0 : 0.35 });
  }
  function stomp() {
    if (over) return 'over';
    if (clock < barStart[0] - GOOD_W * 2) { tone(220, 0.05, { wave: 'triangle', volume: 0.1 }); return 'air'; }
    var j = nearestSlot(clock), ad = Math.abs(clock - slotT[j]);
    tone(185, 0.075, { wave: 'triangle', volume: 0.13, slide: -95 });
    if (ad > GOOD_W) { slip(ad); return 'miss'; }
    if (slotHit[j] !== 0) { slip(); return 'miss'; }
    var perfect = ad <= PERFECT_W, b = Math.floor(j / 8), clash = j % 8 === 0;
    slotHit[j] = perfect ? 2 : 1;
    if (perfect) nP++; else nG++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    var gain = clash ? 2 : 1;
    pos += gain; pushed += gain; rivalHurt = 0.18;
    score += Math.round((perfect ? 100 : 60) * gain * (1 + b * 0.25)) + Math.min(combo, 24) * 4;
    game.feedback.good(clash ? 540 : slotX(j % 8), clash ? CONTACT_Y - 60 : STRIP_Y - 90, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.gold : C.snow, size: clash ? 60 : 42, count: clash ? 16 : 6, volume: demoMode ? 0 : (clash ? 0.35 : 0.18) });
    if (clash) { clashT = 0.3; tone(90, 0.12, { wave: 'square', volume: 0.16 }); }
    if (combo % 10 === 0 && !demoMode) game.fx.popup('COMBO ' + combo, 540, CONTACT_Y - 220, { color: C.gold, size: 58 });
    if (!halfDone && pos >= GOAL / 2 && !demoMode) {
      halfDone = true;
      game.fx.popup('あと' + (GOAL - pos) + '歩!', 540, CONTACT_Y - 300, { color: C.snow, size: 64 });
      sfx('se_milestone', 0.45);
    }
    if (demoMode) pos = Math.min(pos, GOAL - 1);
    if (pos >= GOAL) finish(true);
    return 'hit';
  }

  // 各小節の頭: 相手の頭突き(立ち合い)を締める
  function resolveClashes() {
    while (nextClash < BPMS.length && clock > barStart[nextClash] + GOOD_W) {
      var b = nextClash, j = b * 8;
      pos -= RIVAL[b];
      if (slotHit[j] <= 0) {
        nM++; combo = 0; meHurt = 0.35; clashT = 0.3;
            game.feedback.bad(540, CONTACT_Y + 60, { text: 'MISS', shake: demoMode ? 4 : 10, volume: demoMode ? 0 : 0.45 });
        sfx('se_break', 0.35);
      }
      nextClash++;
      if (pos <= LOSE) { fail(); return; }
    }
  }

  function fail() {
    if (over) return;
    pos = LOSE;
    over = true; won = false; outroT = 1.5;
    if (demoMode) { pos = LOSE + 1; over = false; return; }
    nearText = 'あと' + (GOAL - LOSE) + '歩!';
    hitStop = 0.45; whiteT = 0.45;
    game.audio.stopBgm();
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.5;
    if (demoMode) return;
    game.audio.stopBgm();
    if (ok) {
      score += Math.max(0, (barStart[BPMS.length] - clock)) > 0 ? Math.round((barStart[BPMS.length] - clock) * 150) : 0;
      for (var i = 0; i < 6; i++) game.fx.burst(140 + i * 160, 420 + (i % 2) * 160, { color: [C.gold, C.snow, C.red][i % 3], count: 18, speed: 420 });
      game.fx.flash(C.snow, 0.12);
      sfx('se_success', 0.55);
    } else {
      nearText = 'あと' + Math.max(1, GOAL - pos) + '歩!';
      game.feedback.bad(540, CONTACT_Y, { text: null, shake: 10, volume: 0.4 });
      sfx('se_failure', 0.5);
    }
  }

  function endGame() {
    var stats = { score: score, steps: pushed, perfect: nP, good: nG, miss: nM, maxCombo: maxCombo };
    if (won && score > prevBest) {
      game.fx.popup('NEW RECORD', 540, H * 0.24, { color: C.gold, size: 72 });
      game.audio.play('se_milestone', 0.5);
    }
    if (won) game.end.success(score, stats); else game.end.failure(stats);
  }

  // ---- 伴奏(オリジナル): 牧歌の1小節を、その小節のテンポで鳴らす ----
  var MEL = [
    [['D5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 1]],
    [['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['E5', 0.5], ['F#5', 0.5], ['D5', 1]]
  ];
  var BASS = [['D3', 1], ['A2', 1], ['D3', 1], ['A2', 1]];
  var cuedBar = -1;
  function beatClock() {
    for (var b = 0; b < BPMS.length; b++) {
      if (b > cuedBar && clock + 0.06 >= barStart[b]) {
        cuedBar = b;
        if (!demoMode) game.audio.melody(MEL[b % 2], { tempo: BPMS[b], wave: 'square', volume: 0.045, bass: BASS, bassWave: 'triangle', bassVolume: 0.08 });
      }
    }
    // 拍の頭 = 羊飼いの鈴
    var b2 = barOf(clock), st = b2 < 0 ? 0 : barStart[b2], spb = spbAt(b2);
    var bi = Math.floor((clock - st) / spb + 1e-6), pbi = Math.floor((prevClock - st) / spb + 1e-6);
    if (clock >= 0 && (bi !== pbi || barOf(prevClock) !== b2)) {
      beatPulse = 1;
      var k = ((bi % 4) + 4) % 4;
      tone(k === 0 ? 'D6' : 'A5', 0.05, { wave: 'square', volume: 0.07 });
      // 次の小節が速くなる1拍前: 鈴が駆け上がり、数字で予告
      if (k === 3 && b2 + 1 < BPMS.length) {
        tone('E6', 0.06, { wave: 'square', volume: 0.07 });
        if (!demoMode) { game.fx.popup(String(BPMS[b2 + 1]), 860, STRIP_Y - 170, { color: C.gold, size: 64 }); sfx('se_powerup', 0.3); }
      }
    }
    if (b2 !== curBar) curBar = b2;
    // 相手の頭突きの予告(0.65秒前)
    for (var c = 0; c < BPMS.length; c++) {
      var tw = barStart[c] - 0.65;
      if (prevClock < tw && clock >= tw) tone(110, 0.2, { wave: 'sawtooth', volume: 0.08 });
    }
  }

  function stepRun(dt) {
    prevClock = clock;
    clock += dt;
    if (rivalHurt > 0) rivalHurt -= dt;
    if (meHurt > 0) meHurt -= dt;
    if (clashT > 0) clashT -= dt;
    dispPos += (pos - dispPos) * Math.min(1, dt * 10);
    beatClock();
    if (over) return;
    resolveClashes();
    if (over) return;
    if (clock > slotT[NSLOT - 1] + GOOD_W + 0.05 || clock > TIME_LIMIT) {
      if (demoMode) return;
      finish(pos >= GOAL);
    }
  }

  // ---- 入力 ----
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.5); state = S.PLAYING; initRun(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initRun(true); demo.t = 0; return; }
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || hitStop > 0 || clock < 0) return;
    var r = stomp();
    if (r === 'hit') game.fx.burst(x, y, { color: C.snow, count: 4, speed: 150 });
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.black, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function worldY(step) { return CONTACT_Y - (step - dispPos) * STEP_PX; }

  function drawField(t) {
    game.draw.gradient(0, H, [[0, C.grass], [0.5, C.grass], [1, C.grassD]]);
    // 草のタイル反復(縦にだけスクロール)
    var off = ((dispPos * STEP_PX) % 128 + 128) % 128;
    for (var ty = -128; ty < H + 128; ty += 64) {
      for (var tx = 0; tx < W; tx += 64) {
        var row = Math.floor((ty + off) / 64);
        if (((row + tx / 64) % 2 + 2) % 2 === 0) game.draw.rect(tx, ty + off % 64, 64, 64, C.grassD);
      }
    }
    for (var f = 0; f < 10; f++) {
      var fy = ((f * 211 + dispPos * STEP_PX) % (H + 100) + H + 100) % (H + 100) - 50;
      game.draw.sprite(FLOWER, FLOWER_PAL, 60 + (f * 397) % 960, fy, 8, { anchor: 'center' });
    }
    // 押し合いの道(踏み固めた土)
    game.draw.rect(330, 0, 420, H, '#a87c3c', 0.35);
    // 奥の柵(ゴール)と手前の柵
    drawFence(worldY(GOAL) - RAM_H, C.gold, false, t);
    drawFence(worldY(LOSE) + RAM_H, C.red, pos <= LOSE + 3 && !over, t);
    // 歩数の目盛り
    for (var s = LOSE; s <= GOAL; s += 2) {
      var y = worldY(s);
      if (y < 240 || y > H * 0.8) continue;
      game.draw.rect(316, y - 3, 22, 6, C.snow, 0.6);
      game.draw.rect(742, y - 3, 22, 6, C.snow, 0.6);
    }
  }

  function drawFence(y, flagCol, danger, t) {
    if (y < -40 || y > H + 40) return;
    var blink = danger && Math.floor(t * 10) % 2 === 0;
    var col = blink ? C.red : C.fence;
    game.draw.rect(0, y - 26, W, 14, col);
    game.draw.rect(0, y + 6, W, 14, col);
    for (var x = 20; x < W; x += 120) game.draw.rect(x, y - 44, 24, 76, blink ? C.red : C.fenceL);
    var fy = danger !== undefined && flagCol === C.red ? y + 20 : y - 110;
    game.draw.rect(520, fy, 10, 90, C.fenceL);
    game.draw.rect(530, flagCol === C.red ? fy + 54 : fy, 60, 36, flagCol);
  }

  function drawFlock(t) {
    // 道の両脇で見物する群れ(拍ごとに跳ねる)
    var spots = [[120, 520], [210, 1080], [140, 1320], [940, 600], [870, 980], [950, 1300]];
    for (var i = 0; i < spots.length; i++) {
      var hop = (beatPulse > 0.5 && i % 2 === (Math.floor(clock / 0.3) % 2)) ? 10 : 0;
      game.draw.sprite(LAMB, LAMB_PAL, spots[i][0], spots[i][1] - hop - (won && over ? Math.abs(Math.sin(t * 8 + i)) * 30 : 0), 14, { anchor: 'center', flipX: i >= 3 });
    }
    // 羊飼いの子と鈴
    game.draw.sprite(BOY, BOY_PAL, 120, 820, 16, { anchor: 'center' });
    game.draw.sprite(beatPulse > 0.5 ? BELL_B : BELL_A, BELL_PAL, 190, 790 - beatPulse * 12, 12, { anchor: 'center' });
    if (beatPulse > 0.3) game.draw.circle(190, 790, 30 + (1 - beatPulse) * 50, C.gold, beatPulse * 0.4);
  }

  function warnSoon() {
    for (var c = nextClash; c < BPMS.length; c++) if (clock >= barStart[c] - 0.65 && clock < barStart[c] + GOOD_W) return true;
    return false;
  }

  function drawRams(t) {
    var walk = Math.floor(t * 6) % 2;
    var warn = !over && warnSoon();
    var back = warn ? Math.min(1, (clock - (barStart[nextClash] - 0.65)) / 0.65) : 0;
    var gap = clashT > 0 ? 0 : back * 30;
    var px = RAM_PX, half = 6 * px;
    // 相手(下向き)
    var rSpr = rivalHurt > 0 ? RAM_OH : (walk ? RAM_A : RAM_B);
    var rTop = CONTACT_Y - RAM_H - gap - (rivalHurt > 0 ? 10 : 0);
    game.draw.rect(540 - half + 12, rTop + 24, half * 2, RAM_H, C.black, 0.15);
    game.draw.sprite(rSpr, RIV_PAL, 540 - half, rTop, px, { flipY: true });
    if (warn && Math.floor(t * 12) % 2 === 0) game.draw.rect(540 - half - 12, rTop - 10, half * 2 + 24, RAM_H + 20, C.red, 0.3);
    // 自分(上向き)
    var white = whiteT > 0;
    var mSpr = meHurt > 0 ? RAM_OH : (walk ? RAM_B : RAM_A);
    var mPx = white ? px + 3 : px;
    var mTop = CONTACT_Y + gap + (meHurt > 0 ? 10 : 0);
    game.draw.rect(540 - half + 12, mTop + 24, half * 2, RAM_H, C.black, 0.15);
    game.draw.sprite(mSpr, white ? WHITE_PAL : ME_PAL, 540 - 6 * mPx, mTop, mPx);
    if (clashT > 0) {
      game.draw.circle(540, CONTACT_Y, 30 + (0.3 - clashT) * 200, C.snow, clashT * 2);
    }
  }

  function drawStrip(t) {
    var b = Math.max(0, barOf(clock));
    if (clock < barStart[0]) b = 0;
    var nearest = nearestSlot(clock);
    var canStomp = !over && slotHit[nearest] === 0 && Math.abs(clock - slotT[nearest]) <= GOOD_W;
    if (canStomp) b = Math.floor(nearest / 8);
    var base = b * 8;
    game.draw.rect(40, STRIP_Y - 90, W - 80, 180, C.black, 0.55);
    game.draw.rect(40, STRIP_Y - 90, W - 80, 8, C.gold);
    for (var k = 0; k < 8; k++) {
      var j = base + k, x = slotX(k), r = k === 0 ? 52 : 34;
      var st = slotHit[j];
      var near = canStomp && j === nearest;
      var col = near || st === 2 ? C.gold : st === 1 ? C.snow : k === 0 ? C.horn : '#5c5c5c';
      game.draw.circle(x, STRIP_Y, r + (near ? 10 : 0), col);
      // 蹄の形
      game.draw.rect(x - r * 0.45, STRIP_Y - r * 0.5, r * 0.35, r, C.black, 0.6);
      game.draw.rect(x + r * 0.1, STRIP_Y - r * 0.5, r * 0.35, r, C.black, 0.6);
    }
    // 流れる光(今の位置)
    if (clock >= barStart[0] - LEAD_SPB * 2 && b < BPMS.length) {
      var span = barStart[b + 1] - barStart[b];
      var u = (clock - barStart[b]) / span;
      var cx = slotX(0) + u * (slotX(8) - slotX(0));
      if (clock < barStart[0]) cx = slotX(0) - (barStart[0] - clock) / (LEAD_SPB * 2) * 200;
      game.draw.rect(cx - 6, STRIP_Y - 76, 12, 152, C.gold);
    }
    if (!over) {
      var tip = canStomp ? (nearest % 8 === 0 ? 'いま立ち合う' : 'いま踏み込む') : '光る蹄に合わせてタップ';
      label(tip, W / 2, STRIP_Y + 146, 42, canStomp ? C.gold : C.snow);
    }
    // この小節の速さ
    game.draw.sprite(BELL_A, BELL_PAL, 960, STRIP_Y - 128, 8, { anchor: 'center' });
    label(String(BPMS[b]), 900, STRIP_Y - 128, 38, C.gold, 'right');
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 226, C.black, 0.8);
    label('SCORE ' + score, 40, 60, 38, C.snow, 'left');
    if (combo >= 2) label('COMBO ' + combo, W - 40, 60, 36, C.gold, 'right');
    // 押し込み具合(手前の柵 → 奥の柵)
    var progress = Math.max(0, Math.min(1, (dispPos - LOSE) / (GOAL - LOSE)));
    game.draw.rect(60, 120, W - 120, 30, '#5c5c5c');
    game.draw.rect(60, 120, (W - 120) * progress, 30, C.gold);
    game.draw.rect(60 + (W - 120) * (-LOSE / (GOAL - LOSE)) - 3, 112, 6, 46, C.snow);
    game.draw.sprite(LAMB, LAMB_PAL, 60 + (W - 120) * progress, 135, 8, { anchor: 'center' });
    // 5小節の速さの段
    for (var i = 0; i < BPMS.length; i++) {
      var on = i === barOf(clock);
      game.draw.rect(150 + i * 170, 176, 130, 34, on ? C.gold : (i < barOf(clock) ? C.horn : '#3c3c3c'));
    }
    if (!over && clock > 0) label('あと' + Math.max(0, GOAL - pos) + '歩', W / 2, 60, 36, C.gold);
  }

  function drawScene(dt) {
    var t = game.time.elapsed;
    drawField(t);
    drawFlock(t);
    drawRams(t);
    drawStrip(t);
  }

  function drawResult(showTap) {
    var top = H * 0.27;
    game.draw.rect(70, top, W - 140, H * 0.36, C.black, 0.9);
    game.draw.rect(70, top, W - 140, 12, won ? C.gold : C.red);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.31, 88, won ? C.gold : C.red);
    label('SCORE ' + score, W / 2, H * 0.365, 56, C.snow);
    game.draw.sprite(LAMB, LAMB_PAL, W / 2 - 120, H * 0.413, 12, { anchor: 'center' });
    label(pushed + ' / ' + GOAL, W / 2 + 30, H * 0.413, 46, C.gold);
    label('PERFECT ' + nP + '  MISS ' + nM + '  COMBO ' + maxCombo, W / 2, H * 0.458, 32, C.snow);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.508, 56, C.gold);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.508, 42, C.snow);
    if (!won) label(nearText || 'あと1歩!', W / 2, H * 0.555, 46, C.red);
    if (showTap && Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.603, 32, C.snow);
  }

  // ---- ATTRACT: 実ロジックで立ち合い→8分の印ごとに踏み込み、小節が速まる。1周おきに立ち合いを遅らせて押し戻される失敗を見せる ----
  var demo = { t: 0, n: 0, next: 0, press: 0, hx: 540 };
  var DEMO_CYC = barStart[2] + 0.6;
  function demoReset() { initRun(true); demo.n++; demo.next = 0; demo.press = 0; }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) demoReset();
    stepRun(dt);
    var lateClash = demo.n % 2 === 0 && demo.next === 8;
    var fire = slotT[demo.next] + (lateClash ? 0.16 : 0.01);
    if (demo.next < 16 && clock >= fire) {
      stomp(); demo.press = 0.1; demo.next++;
    }
    if (demo.press > 0) demo.press -= dt;
    var tx = slotX(demo.next % 8);
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 16);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(dt);
      game.draw.hand(demo.hx, STRIP_Y + 10, { press: demo.press > 0, scale: 13 });
      game.draw.rect(0, 0, W, 226, C.black, 0.8);
      label(GAME_TITLE, W / 2, 86 + Math.sin(t * 3) * 3, 84, C.gold);
      label('HI-SCORE ' + game.best, W / 2, 172, 34, C.snow);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.15, 48, C.snow);
      else label('TAP TO START', W / 2, H * 0.15, 44, C.gold);
      return;
    }

    if (state === S.RESULT) {
      drawScene(dt);
      drawHud();
      drawResult(true);
      return;
    }

    // ---- PLAYING ----
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0) {
        whiteT = 0;
        game.feedback.bad(540, CONTACT_Y + 80, { text: null, shake: 14, volume: 0.5 });
        game.audio.play('se_failure', 0.5);
      }
    } else if (over) {
      outroT -= dt;
      dispPos += (pos - dispPos) * Math.min(1, dt * 10);
      if (outroT <= 0) { state = S.RESULT; endGame(); }
    } else {
      var wasReady = clock < -0.35;
      stepRun(dt);
      if (wasReady && clock >= -0.35) game.audio.play('se_tap', 0.4);
    }

    drawScene(dt);
    drawHud();
    if (clock < 0) {
      game.draw.rect(140, H * 0.36, W - 280, 150, C.black, 0.85);
      label(clock < -0.35 ? 'READY?' : 'GO!', W / 2, H * 0.36 + 75, 90, C.gold);
    }
    if (over && hitStop <= 0 && outroT < 1.1) drawResult(false);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initRun(true);
    demo.t = 0;
  });
})(game);
