// K-X-0027v3-riverbank-sibling-cairn.js
// 河原の兄弟石積み — 自分の灯りがともった裏拍(拍と拍のあいだ)だけ、塔の真上を押して石を落とし、崩さないよう自分の側の石塔を積み上げる。弟の番の裏拍には手を出さない
// 操作: 画面の右半分を押すと、押した横位置の真下へ自分の石が落ちる(押した瞬間で判定)。上の帯に今と次の小節の裏拍の受け持ち(■=自分 / ●=弟 / 空=休み)が並び、自分の番の1拍前に右の灯りがともる。裏拍の頭からのずれでPERFECT/GOOD(ずれた分だけ石が横に滑って載る)。表拍や弟の番・休みに押す、ずれすぎ、自分の番の見送りはMISS(石は川へ落ちる)。石の重心が下の石からはみ出すと上の石ごと崩れる(傾きが危ないと塔が揺れてきしむ)
// 終わり: 8小節(100BPM・約19秒・自分の番12回)のうちに自分の塔を旗の高さ(9段)まで積めばCLEAR(判定点+高さ+連続)。届く見込みが無くなるとGAME OVER
// @mechanic: stack
// @theme: riverbank_sibling_cairn
// 世界観: 夏の河原の石積み遊びで、兄弟が左右に分かれて裏拍ごとに交互に平たい石を積み、兄(自分)は弟の番を邪魔せず自分の石塔を旗の高さまで崩さず積み上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・塔の段数・PERFECT/GOOD/MISS数・崩した回数・最大コンボ
// スタイル: 70s MONO
// @art-direction: stone

(function(game) {
  var STYLE = { bg: ['#000000', '#07080a'], main: ['#ffffff', '#ffb24a', '#5cf0a8'], accent: ['#ffffff', '#ff5a3a'] };
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s MONO: 黒地に白ドットだけで描き、画面の帯ごとに単色のセロハン(上=琥珀 / 中=白 / 下=緑)をかぶせる。音は矩形波の単音
  var C = { bg0: STYLE.bg[0], bg1: STYLE.bg[1], white: STYLE.main[0], amber: STYLE.main[1], green: STYLE.main[2], red: STYLE.accent[1], dim: '#5a5a5a' };
  var BAND_TOP = 600, BAND_LOW = 1540;
  function bandCol(y) { return y < BAND_TOP ? C.amber : (y >= BAND_LOW ? C.green : C.white); }

  var GAME_TITLE = 'STONE TWINS';
  var BPM = 100;
  var SPB = 60 / BPM;
  var TOTAL_BEATS = 32;           // 8小節
  var TIME_LIMIT = 20;
  var PERFECT_W = 0.05, GOOD_W = 0.1;
  var SLIP = 350;                 // 拍からのずれ1秒あたり石が横に滑る量
  var GOAL = 9;
  var LEAD = 0.06;
  // 裏拍の受け持ち(1小節=4つの裏拍)。M=自分 S=弟 -=休み
  var PAT = ['S-S-', 'M-S-', 'M-S-', 'SMSM', 'MSMS', 'MMSS', 'SSMM', 'MSM-'];
  var DEMO_PAT = ['M-S-', 'SMSM', 'M-S-'];
  var DEMO_BEATS = 12;

  var GROUND = Math.round(H * 0.77);
  var MY_X = 770, SIB_X = 310;
  var STONE_W = [170, 160, 150, 150, 140, 136, 130, 124, 120, 114, 110, 104, 100, 96];
  var STONE_H = [50, 44, 48, 42, 46, 40, 44, 40, 42, 38, 40, 38, 36, 36];
  var SIB_OFF = [-6, 8, -4, 10, -8, 5, -10, 6, -3, 9, -7, 4, -5, 7];

  var BASS = ['C2', 'C2', 'G1', 'A#1', 'C2', 'C2', 'F1', 'G1'];

  // ---- スプライト(白1色) ----
  var BRO_UP = ['.ww..ww.', '.ww..ww.', '..wwww..', '.wwwwww.', 'ww.ww.ww', 'wwwwwwww', '.w.ww.w.', '..wwww..', '.wwwwww.', 'w.wwww.w', '..w..w..', '.ww..ww.'];
  var BRO = ['........', '..wwww..', '.wwwwwww', '.wwwwww.', 'ww.ww.ww', 'wwwwwwww', '.w.ww.w.', '..wwww..', 'wwwwwwww', 'w.wwww.w', '..w..w..', '.ww..ww.'];
  var SIB_UP = ['w.w..w.w', 'w.w..w.w', '.wwwwww.', '.wwwwww.', 'ww.ww.ww', '.wwwwww.', '..wwww..', '.wwwwww.', 'w.wwww.w', '..w..w..', '.ww..ww.'];
  var SIB = ['..www...', '.wwwwwww', '.wwwwww.', 'ww.ww.ww', '.wwwwww.', '..wwww..', 'wwwwwwww', 'w.wwww.w', '..wwww..', '..w..w..', '.ww..ww.'];
  var FLAG = ['wwwww', 'wwww.', 'www..', 'w....', 'w....', 'w....'];
  var WPAL = { w: C.white };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, pat, endBeats, running, songT, beatN, schedBeat, hitStop, pendingBad, endSent;
  var mine, sib, falling, used, chkIdx, sibIdx, myTurns, score, perfects, goods, misses, collapses, combo, maxCombo;
  var over, won, playElapsed, outroT, prevBest, judgeW, judgeT, beatPulse, flashStone, holdUp, lastBest, halfShown;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    pat = demoMode ? DEMO_PAT : PAT;
    endBeats = demoMode ? DEMO_BEATS : TOTAL_BEATS;
    running = true;
    songT = demoMode ? -0.2 : -0.8;
    beatN = Math.floor(songT / SPB);
    schedBeat = 0;
    hitStop = 0; pendingBad = null; endSent = false;
    mine = [{ x: MY_X, w: 230, h: 56, base: true }];
    sib = [{ x: SIB_X, w: 230, h: 56, base: true }];
    falling = []; used = {}; chkIdx = 0; sibIdx = 0;
    myTurns = 0;
    for (var j = 0; j < endBeats; j++) if (ownerOf(j) === 'M') myTurns++;
    score = 0; perfects = 0; goods = 0; misses = 0; collapses = 0; combo = 0; maxCombo = 0;
    over = false; won = false; playElapsed = 0; outroT = 0; prevBest = game.best;
    judgeW = ''; judgeT = 0; beatPulse = 0; flashStone = null; holdUp = 0; halfShown = false; finishLater = false;
  }

  function ownerOf(j) {
    var bar = Math.floor(j / 4);
    if (j < 0 || bar >= pat.length) return '-';
    return pat[bar].charAt(j % 4);
  }
  function offT(j) { return (j + 0.5) * SPB; }
  function heightOf(tw) { return tw.length - 1; }
  function topY(tw) { var y = GROUND; for (var i = 0; i < tw.length; i++) y -= tw[i].h; return y; }
  function remainingMine() {
    var n = 0;
    for (var j = 0; j < endBeats; j++) if (ownerOf(j) === 'M' && !used[j] && offT(j) + GOOD_W >= songT) n++;
    return n;
  }

  function sfx(f, d, vol, slide) {
    if (demoMode) return;
    game.audio.tone(f, d, { wave: 'square', volume: vol, slide: slide || 0 });
  }

  // 伴奏: 表拍に低い矩形波が1つだけ。裏拍は石の音が埋める
  function playBeat(b) {
    if (demoMode || b < 0 || b >= endBeats) return;
    var bar = Math.floor(b / 4);
    var mel = (b % 4 === 0) ? [['C5', 0.25], ['R', 0.75]] : [['R', 1]];
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.03, bass: [[BASS[bar % BASS.length], 0.35], ['R', 0.65]], bassWave: 'square', bassVolume: 0.07 });
  }

  // 崩れ判定: 上に載った石の重心が、その下の石の幅からはみ出していないか
  function weakLevel(tw) {
    for (var i = tw.length - 2; i >= 0; i--) {
      var s = 0, m = 0;
      for (var k = i + 1; k < tw.length; k++) { var a = tw[k].w * tw[k].h; s += a * tw[k].x; m += a; }
      if (Math.abs(s / m - tw[i].x) > tw[i].w / 2) return i;
    }
    return -1;
  }
  function margin(tw) {
    var worst = 0;
    for (var i = tw.length - 2; i >= 0; i--) {
      var s = 0, m = 0;
      for (var k = i + 1; k < tw.length; k++) { var a = tw[k].w * tw[k].h; s += a * tw[k].x; m += a; }
      worst = Math.max(worst, Math.abs(s / m - tw[i].x) / (tw[i].w / 2));
    }
    return worst;
  }

  function onBeat(b) {
    beatPulse = 1;
    if (b === -1) sfx(880, 0.05, 0.05);
    // 危ない傾き: 拍ごとにきしむ(崩れの予告)
    if (b >= 0 && margin(mine) > 0.6) sfx(1500, 0.05, 0.03, -400);
  }

  function showJudge(w) { judgeW = w; judgeT = 0.5; }

  function hitStopBad(x, y) {
    if (hitStop <= 0) { hitStop = 0.4; pendingBad = { x: x, y: y }; }
  }

  function loseStone(x, y, w, h) {
    falling.push({ x: x, y: y, w: w, h: h, vy: -260, vx: (x > MY_X ? 160 : -160) });
  }

  function checkHope() {
    if (demoMode || over) return;
    if (heightOf(mine) + remainingMine() < GOAL) finishLater = true;
  }
  var finishLater = false;

  // 自分の石を落とす(押した瞬間で判定)
  function dropMine(px) {
    var x = Math.max(MY_X - 230, Math.min(MY_X + 230, px));
    var j = Math.round(songT / SPB - 0.5);
    var off = songT - offT(j), a = Math.abs(off);
    var h = heightOf(mine);
    var sw = STONE_W[Math.min(h, STONE_W.length - 1)], shh = STONE_H[Math.min(h, STONE_H.length - 1)];
    var ty = topY(mine);
    if (ownerOf(j) !== 'M' || used[j] || a > GOOD_W) {
      // 表拍・弟の番・休み・ずれすぎ: 石は手からこぼれて川へ
      if (ownerOf(j) === 'M' && !used[j] && a > GOOD_W && a < 0.25) used[j] = 1;
      misses++; combo = 0;
      showJudge('MISS');
      sfx(150, 0.16, 0.08, -60);
      loseStone(x, ty - 220, sw, shh);
      flashStone = { x: x, y: ty - 220, w: sw, h: shh, t: 0.4 };
      hitStopBad(x, ty - 300);
      checkHope();
      return 'miss';
    }
    used[j] = 1;
    var w = a <= PERFECT_W ? 'PERFECT' : 'GOOD';
    var nx = x + off * SLIP;
    mine.push({ x: nx, w: sw, h: shh, drop: 0.12 });
    var weak = weakLevel(mine);
    if (weak >= 0) {
      // 崩れ: 弱い段より上の石が全部落ちる
      var lostN = 0, yy = GROUND;
      for (var i = 0; i < mine.length; i++) {
        if (i > weak) { loseStone(mine[i].x, yy - mine[i].h / 2, mine[i].w, mine[i].h); lostN++; }
        yy -= mine[i].h;
      }
      mine.length = weak + 1;
      collapses++; misses++; combo = 0;
      showJudge('MISS');
      sfx(90, 0.3, 0.1, -40);
      flashStone = { x: nx, y: topY(mine) - 40, w: sw, h: shh, t: 0.4 };
      hitStopBad(nx, topY(mine) - 120);
      checkHope();
      return 'miss';
    }
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += (w === 'PERFECT' ? 100 : 60) + heightOf(mine) * 10 + combo * 10;
    showJudge(w);
    sfx(w === 'PERFECT' ? 1046 : 784, 0.06, 0.07);
    var hy = topY(mine);
    if (demoMode) game.fx.burst(nx, hy, { color: C.white, count: 8, speed: 220 });
    else game.feedback.good(nx, hy - 30, { text: w, color: w === 'PERFECT' ? C.white : C.amber, size: 52, count: 10, volume: 0.25 });
    if (!demoMode && heightOf(mine) === Math.ceil(GOAL / 2) && !halfShown) {
      halfShown = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('NICE', MY_X, hy - 160, { color: C.white, size: 64 });
    }
    if (!demoMode && heightOf(mine) === GOAL) { game.audio.play('se_powerup', 0.4); game.fx.popup(GOAL + ' / ' + GOAL, MY_X, hy - 200, { color: C.white, size: 60 }); }
    return 'ok';
  }

  function sibDrop(j) {
    var h = heightOf(sib);
    var sw = STONE_W[Math.min(h, STONE_W.length - 1)], shh = STONE_H[Math.min(h, STONE_H.length - 1)];
    var top = sib[sib.length - 1];
    sib.push({ x: top.x + SIB_OFF[h % SIB_OFF.length] * 0.6, w: sw, h: shh, drop: 0.12 });
    if (weakLevel(sib) >= 0) sib[sib.length - 1].x = top.x;
    sfx(659, 0.05, 0.05);
  }

  function tick(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (flashStone) flashStone.t -= dt;
      if (hitStop <= 0 && pendingBad) {
        var pb = pendingBad; pendingBad = null;
        game.feedback.bad(pb.x, pb.y, { text: 'MISS', color: C.red, flashColor: '#ffffff', volume: demoMode ? 0 : 0.6 });
      }
      return;
    }
    if (finishLater && !over) { finishLater = false; finish(false); return; }
    if (judgeT > 0) judgeT -= dt;
    if (flashStone) { flashStone.t -= dt; if (flashStone.t <= 0) flashStone = null; }
    var towers = [mine, sib];
    for (var q = 0; q < 2; q++) for (var i = 0; i < towers[q].length; i++) if (towers[q][i].drop > 0) towers[q][i].drop -= dt;
    for (var f = falling.length - 1; f >= 0; f--) {
      var fs = falling[f];
      fs.vy += 2400 * dt; fs.y += fs.vy * dt; fs.x += fs.vx * dt;
      if (fs.y > H + 100) falling.splice(f, 1);
    }
    if (!running) return;
    songT += dt;
    while (songT >= schedBeat * SPB - LEAD && schedBeat < endBeats) { playBeat(schedBeat); schedBeat++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    // 弟の番: 裏拍ちょうどに石を置く
    while (sibIdx < endBeats && songT >= offT(sibIdx)) {
      if (ownerOf(sibIdx) === 'S') sibDrop(sibIdx);
      sibIdx++;
    }
    // 自分の番の見送り
    while (chkIdx < endBeats && songT > offT(chkIdx) + GOOD_W) {
      if (ownerOf(chkIdx) === 'M' && !used[chkIdx]) {
        used[chkIdx] = 1;
        misses++; combo = 0;
        showJudge('MISS');
        sfx(220, 0.1, 0.05, -80);
        if (demoMode) game.fx.popup('MISS', MY_X, topY(mine) - 200, { color: C.red, size: 48 });
        else game.feedback.bad(MY_X, topY(mine) - 200, { text: 'MISS', color: C.red, flashColor: '#ffffff', shake: 4, volume: 0.4 });
        checkHope();
      }
      chkIdx++;
    }
    if (songT >= endBeats * SPB + 0.2) {
      running = false;
      if (!demoMode) finish(heightOf(mine) >= GOAL);
    }
    if (!demoMode && !over && songT > TIME_LIMIT) finish(heightOf(mine) >= GOAL);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    if (ok) {
      score += heightOf(mine) * 100 + maxCombo * 20;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(MY_X + game.random(-200, 200), topY(mine) + game.random(-100, 300), { color: i % 2 ? C.white : C.amber, count: 18, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || finishLater || hitStop > 0 || songT < -0.2) return;
    holdUp = 0.15;
    var r = dropMine(x);
    if (r === 'miss') game.fx.shake(6, 0.15);
    else game.audio.play('se_tap', 0.15);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画(白ドット+帯のセロハン) ----
  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: 'monospace' });
  }
  function stone(x, y, w, h, col) {
    // 平たい河原石: 横長の楕円を8px刻みの帯で描き、粒で質感を出す
    for (var d = -h / 2; d < h / 2; d += 8) {
      var u = (d + 4) / (h / 2);
      var hw = (w / 2) * Math.sqrt(Math.max(0, 1 - u * u * 0.85));
      game.draw.rect(Math.round((x - hw) / 4) * 4, y + d, Math.round(hw * 2 / 4) * 4, 8, col);
    }
    game.draw.rect(x - w * 0.2, y - 4, 8, 8, C.bg0);
    game.draw.rect(x + w * 0.15, y + 6, 8, 8, C.bg0);
  }
  function drawTower(tw, sway) {
    var y = GROUND;
    for (var i = 0; i < tw.length; i++) {
      var s = tw[i];
      var dy = s.drop > 0 ? -s.drop * 900 : 0;
      var sx = s.x + sway * i;
      stone(sx, y - s.h / 2 + dy, s.w, s.h, s.base ? C.dim : bandCol(y - s.h / 2));
      y -= s.h;
    }
  }

  function drawRiverbank() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [1, C.bg1]]);
    // 遠くの山並み(点線)
    for (var x = 0; x < W; x += 16) {
      var hy = 760 - Math.abs(Math.sin(x * 0.006)) * 120 - Math.sin(x * 0.019) * 30;
      game.draw.rect(x, hy, 8, 8, C.white, 0.55);
    }
    // 対岸の草(短い縦線)
    for (var g = 0; g < 40; g++) game.draw.rect((g * 97) % W, 900 + (g % 3) * 6, 4, 16, C.white, 0.35);
    // 河原の地面と小石
    game.draw.rect(0, GROUND, W, 8, C.white);
    for (var p = 0; p < 60; p++) {
      var px = (p * 131) % W, py = GROUND + 16 + ((p * 53) % 50);
      game.draw.rect(px, py, 8 + (p % 3) * 4, 8, bandCol(py), 0.8);
    }
    // 川(流れる白い破線。下の帯は緑のセロハン)
    for (var r = 0; r < 12; r++) {
      var ry = BAND_LOW + 40 + r * 30;
      var sh = (t * (60 + r * 12)) % 220;
      for (var k = -1; k < 6; k++) game.draw.rect(k * 220 + sh + (r % 2) * 90, ry, 60 + (r * 17) % 70, 6, C.green, 0.75);
    }
    // 帯のセロハン(うっすら全体に色をかぶせる)
    game.draw.rect(0, 0, W, BAND_TOP, C.amber, 0.08);
    game.draw.rect(0, BAND_LOW, W, H - BAND_LOW, C.green, 0.08);
  }

  function lampOn(who) {
    // 受け持ちの裏拍の1拍前から、その裏拍が過ぎるまで灯る
    var j0 = Math.floor(songT / SPB - 0.5);
    for (var j = j0; j <= j0 + 2; j++) {
      if (ownerOf(j) !== who) continue;
      var tt = offT(j);
      if (songT >= tt - SPB && songT <= tt + GOOD_W && !(who === 'M' && used[j])) return true;
    }
    return false;
  }

  function drawKids() {
    var t = game.time.elapsed;
    var meLamp = running && lampOn('M'), sibLamp = running && lampOn('S');
    // 灯り: それぞれの塔の真上に吊った四角(上の帯なので琥珀)
    var lamps = [[MY_X, meLamp], [SIB_X, sibLamp]];
    for (var l = 0; l < 2; l++) {
      var lx = lamps[l][0], on = lamps[l][1];
      game.draw.rect(lx - 3, 380, 6, 120, C.amber, 0.6);
      if (on) game.draw.rect(lx - 62, 478, 124, 124, C.amber, 0.25 + beatPulse * 0.25);
      game.draw.rect(lx - 40, 500, 80, 80, on ? C.amber : C.dim);
      game.draw.rect(lx - 24, 516, 48, 48, on ? C.white : C.bg0);
    }
    // 兄(自分): 番の灯りで石を頭上に掲げる
    var bob = -beatPulse * 8;
    var bx = MY_X + 205;
    game.draw.sprite(meLamp || holdUp > 0 ? BRO_UP : BRO, WPAL, bx, GROUND - 72 + bob, 12, { anchor: 'center' });
    if (meLamp) {
      var mh = heightOf(mine), sw = STONE_W[Math.min(mh, STONE_W.length - 1)];
      stone(bx, GROUND - 170 + bob, sw * 0.5, 30, C.white);
    }
    // 弟(AI): 自分の番に掲げて、裏拍で落とす
    var sx = SIB_X - 210;
    game.draw.sprite(sibLamp ? SIB_UP : SIB, WPAL, sx, GROUND - 55 + Math.sin(t * 3) * 3, 10, { anchor: 'center', flipX: true });
    if (sibLamp) stone(sx, GROUND - 140, 70, 26, C.white);
    // 旗(9段の高さ)
    var fy = GROUND - 56 - GOAL * 44;
    for (var x = MY_X - 140; x < MY_X + 140; x += 24) game.draw.rect(x, fy, 12, 4, C.white, 0.7);
    game.draw.sprite(FLAG, WPAL, MY_X + 160, fy - 20, 8, { anchor: 'center' });
  }

  function drawStrip() {
    // 今と次の小節の裏拍の受け持ち。表拍は縦線、裏拍に ■(自分)/●(弟)
    var bar = Math.max(0, Math.floor(songT / (4 * SPB)));
    var x0 = 60, cw = (W - 120) / 8, y = 300;
    game.draw.rect(x0, y - 50, W - 120, 100, C.amber, 0.12);
    for (var b = 0; b < 8; b++) {
      var gb = bar * 4 + b;
      var bx = x0 + b * cw;
      game.draw.rect(bx, y - 44, 4, 88, C.amber, gb % 4 === 0 ? 1 : 0.5);
      var o = ownerOf(gb);
      var cx = bx + cw / 2;
      var past = songT > offT(gb) + GOOD_W;
      if (o === 'M') {
        game.draw.rect(cx - 24, y - 24, 48, 48, past ? C.dim : C.amber);
        if (used[gb] && past) game.draw.rect(cx - 12, y - 12, 24, 24, C.bg0);
      } else if (o === 'S') {
        game.draw.circle(cx, y, 18, past ? C.dim : C.amber);
      }
    }
    var ph = (songT / SPB - bar * 4);
    if (ph >= 0 && running) game.draw.rect(x0 + ph * cw - 3, y - 60, 6, 120, C.white);
  }

  function drawScene() {
    drawRiverbank();
    var m = margin(mine);
    var sway = m > 0.6 && running ? Math.sin(game.time.elapsed * 10) * (m - 0.6) * 12 : 0;
    drawTower(sib, 0);
    drawTower(mine, sway);
    // 自分の塔の天辺の目印(真上を押す)
    var ty = topY(mine);
    game.draw.rect(mine[mine.length - 1].x + sway * mine.length - 4, ty - 70, 8, 28, C.white, 0.5 + beatPulse * 0.5);
    for (var f = 0; f < falling.length; f++) stone(falling[f].x, falling[f].y, falling[f].w, falling[f].h, bandCol(falling[f].y));
    if (flashStone && flashStone.t > 0) {
      var e = 1.2 + flashStone.t;
      stone(flashStone.x, flashStone.y, flashStone.w * e, flashStone.h * e, C.white);
      game.draw.rect(flashStone.x - flashStone.w * e / 2 - 10, flashStone.y - 6, flashStone.w * e + 20, 12, C.red);
    }
    drawKids();
    drawStrip();
    if (judgeT > 0) txt(judgeW, W / 2, 1000, judgeW === 'MISS' ? 70 : 80, judgeW === 'MISS' ? C.red : C.white);
  }

  function drawHud() {
    txt('SCORE ' + score, 50, 80, 48, C.amber, 'left');
    txt('BEST ' + prevBest, 50, 140, 30, C.amber, 'left');
    txt(heightOf(mine) + ' / ' + GOAL, W - 50, 80, 48, C.amber, 'right');
    txt(combo + ' COMBO', W - 50, 140, 30, C.amber, 'right');
    var progress = Math.max(0, Math.min(1, songT / (endBeats * SPB)));
    game.draw.rect(50, 196, W - 100, 8, C.dim);
    game.draw.rect(50, 196, (W - 100) * progress, 8, C.amber);
  }

  // ---- ATTRACT: 実ロジックで自分の裏拍に塔の真上を押して積み、弟の番に押してMISSを見せる ----
  var demo = { t: 0, taps: null, k: 0, x: MY_X, y: 1300, press: 0 };
  var DEMO_LEN = DEMO_BEATS * SPB + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) {
      initGame(true);
      demo.taps = [offT(0), offT(4), offT(5), offT(7), offT(8)];
      demo.k = 0; demo.press = 0;
    }
    tick(dt);
    if (demo.press > 0) demo.press -= dt;
    var tgtX = mine[mine.length - 1].x, tgtY = topY(mine) - 120;
    demo.x += (tgtX + 20 - demo.x) * Math.min(1, dt * 8);
    demo.y += (tgtY - demo.y) * Math.min(1, dt * 8);
    if (hitStop > 0 || !running) return;
    if (demo.k < demo.taps.length && songT >= demo.taps[demo.k]) {
      dropMine(tgtX + (demo.k % 2 ? 8 : -6));
      demo.press = 0.18; holdUp = 0.15;
      demo.k++;
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 3.5);
    if (holdUp > 0) holdUp -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y, { press: demo.press > 0, scale: 15 });
      txt(GAME_TITLE, W / 2 + 5, 105, 84 + Math.sin(t * 3) * 3, C.bg0);
      txt(GAME_TITLE, W / 2, 100, 84 + Math.sin(t * 3) * 3, C.amber);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 36, C.amber);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.4, 54, C.white);
      else txt('TAP TO START', W / 2, H * 0.4, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      game.draw.rect(80, H * 0.3, W - 160, H * 0.34, C.bg0, 0.92);
      game.draw.rect(80, H * 0.3, W - 160, 8, C.white);
      game.draw.rect(80, H * 0.64 - 8, W - 160, 8, C.white);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.35, 96, won ? C.white : C.red);
      txt('SCORE ' + score, W / 2, H * 0.41, 56, C.white);
      txt(heightOf(mine) + ' / ' + GOAL, W / 2, H * 0.455, 52, C.white);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.5, 34, C.white);
      txt(maxCombo + ' COMBO', W / 2, H * 0.535, 36, C.white);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.58, 50, C.white);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.58, 40, C.white);
      if (!won) txt('あと' + Math.max(1, GOAL - heightOf(mine)) + '段', W / 2, H * 0.27, 60, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.615, 34, C.white);
      if (!endSent) {
        endSent = true;
        var stats = { score: score, height: heightOf(mine), perfect: perfects, good: goods, miss: misses, collapse: collapses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (hitStop > 0) hitStop -= dt;
      if (outroT <= 0) state = S.RESULT;
    } else {
      playElapsed += dt;
      tick(dt);
      if (!over && playElapsed >= TIME_LIMIT + 0.8) finish(heightOf(mine) >= GOAL);
    }

    drawScene();
    drawHud();
    if (songT < -0.3) txt('READY?', W / 2, 700, 110, C.white);
    else if (songT < 0.15 && !over) txt('GO!', W / 2, 700, 120, C.white);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 700, 100, won ? C.white : C.red);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
