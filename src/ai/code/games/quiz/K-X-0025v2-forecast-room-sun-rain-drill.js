// K-X-0025v2-forecast-room-sun-rain-drill.js
// 予報研修の晴雨ドリル — 先輩が拍ごとにめくる空の兆し札を見分け、返しの小節の同じ拍の頭で晴れの札か雨の札を上げて答える
// 操作: 下の左半分=晴れ(太陽の絵)、右半分=雨(雨雲の絵)。押した瞬間で判定。1回は2小節(130BPM)。1小節目(問い)は先輩が拍ごとに黒板の札を1枚ずつめくる(空の兆し: 雲の形・ツバメの高さ・晴雨計の針・山頂の笠雲)。めくらない拍は札が伏せたまま。2小節目(答え)は、札がめくられたのと同じ拍の頭(札の下の輪が縮みきる瞬間)にその札の答えを押す。ずれでPERFECT/GOOD。答え違い・押し遅れはMISS(札が白く光って正しい答えが押される)。伏せ札の拍や拍の外の空押しはつまずき(連続が切れるだけ)。札は回ごとに増え、兆しの種類も増える(1回目は雲だけ→ツバメ→晴雨計→山の笠雲)
// 終わり: 4回(8小節・約14.8秒・札13枚)を答え切ればCLEAR。MISS 3回でGAME OVER
// @mechanic: judge
// @theme: forecast_room_sun_rain_drill
// 世界観: 気象予報士の研修室で、研修生が窓辺の黒板の前に立つ先輩から拍ごとに示される空の兆しの札を読み、晴れか雨の札を拍に乗って上げて答える朝の稽古
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・正解数・PERFECT/GOOD/MISS数・最大連続
// スタイル: PIXEL HD
// @art-direction: water
var STYLE = { bg: ['#2b3350', '#d8c7a6'], main: ['#ffd84a', '#7d8fa6', '#4aa8ff'], accent: ['#ff8a3d', '#fff6e0'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // PIXEL HD: 細かいドット + 窓(左上)からの光を唯一の光源にした陰影、窓の外は3層の視差
  var C = {
    wall0: STYLE.bg[0], wall1: STYLE.bg[1], sun: STYLE.main[0], cloud: STYLE.main[1], drop: STYLE.main[2],
    orange: STYLE.accent[0], cream: STYLE.accent[1],
    ink: '#141826', board: '#2f4a3a', boardL: '#3e5e4a', wood: '#7a4f2c', woodL: '#a8743e', woodD: '#4a2e18',
    skyA: '#8fd0f5', skyB: '#e8f4fb', mtn: '#6f8fb0', mtnD: '#4d6a8a', roof: '#a85a46', roofD: '#6e3a30',
    good: '#58e08a', bad: '#ff5a6a', gold: '#ffd84a', white: '#ffffff', gray: '#8890a0', floor: '#8a6a4a'
  };

  var TITLE = 'FORECAST DRILL';
  var BPM = 130;
  var SPB = 60 / BPM;            // 約0.46秒
  var BAR = SPB * 4;             // 約1.85秒
  var LEAD = 0.06;
  var PERF = 0.055, GOOD = 0.125;
  var ROUND_BEATS = [[0, 2], [0, 1, 3], [0, 1, 2, 3], [0, 1, 2, 3]];
  var ROUND_FAMS = [[0], [0, 1], [0, 1, 2], [1, 2, 3]];
  var LIVES = 3;
  var TIME_LIMIT = 14.8;         // 4回 x 2小節。放置でも READY 0.8 + 最長14.8 + 余韻1.5 で終わる
  var HIT_STOP = 0.35, OUTRO = 1.5;

  var SLOT_X = [225, 435, 645, 855];
  var CARD_Y = Math.round(H * 0.555), CARD_W = 180, CARD_H = 230;
  var LAMP_Y = Math.round(H * 0.65);
  var ZONE_Y = Math.round(H * 0.865);

  // ---- スプライト ----
  var SUN_ICON = ['.....r.....', '.r...r...r.', '..r.....r..', '....yyy....', '...yYYyy...', 'rr.yYyyy.rr', '...yyyyo...', '....yoo....', '..r.....r..', '.r...r...r.', '.....r.....'];
  var SUN_PAL = { r: '#ffb02e', y: '#ffd84a', Y: '#fff6c0', o: '#f0a020' };
  var RAIN_ICON = ['...ggg.....', '..gGGGg.gg.', '.gGGGGGgGGg', 'gGGGGGggGGg', '.gggggggggg', '...........', '.b...b...b.', 'b...b...b..', '...........', '..b...b...b', '.b...b...b.'];
  var RAIN_PAL = { g: '#7d8fa6', G: '#c9d4e2', b: '#4aa8ff' };
  var WHITE_ICON = { r: '#ffffff', y: '#ffffff', Y: '#ffffff', o: '#ffffff', g: '#ffffff', G: '#ffffff', b: '#ffffff' };
  var SWALLOW = [['k...k', '.kwk.', '..k..'], ['.....', 'kkwkk', '..k..']];
  var SWALLOW_PAL = { k: '#1d2236', w: '#e8e8f0' };
  var SENIOR = [
    ['....hhhhh.....', '...hhhhhhh....', '...hssssshh...', '...sgsgsgs....', '...sssssss....', '....sssss.....', '...wwttww.....', '..wwwttwwwa...',
     '.wwwwttwwww.a.', '.wswwttwwsw..a', '.ws.wttww.s...', '....wwwww.....', '....nnnnn.....', '....nn.nn.....', '....nn.nn.....', '...kkk.kkk....'],
    ['....hhhhh.....', '...hhhhhhh....', '...hssssshh...', '...sgsgsgs....', '...sssssss....', '....smmms.....', '...wwttwwwwsa.', '..wwwttwwww...',
     '.wwwwttwww....', '.wswwttww.....', '.ws.wttww.....', '....wwwww.....', '....nnnnn.....', '....nn.nn.....', '....nn.nn.....', '...kkk.kkk....']
  ];
  var SENIOR_PAL = { h: '#2a2230', s: '#f0c79c', g: '#3a4a6a', w: '#eef2f8', t: '#c0392b', n: '#3c4660', k: '#1a1a22', a: '#c8a060', m: '#b05050' };
  var TRAINEE = [
    ['...hhhhh...', '..hhhhhhh..', '..hhhhhhh..', '...hhhhh...', '..jjjjjjj..', '.jjjjjjjjj.', '.jjjjjjjjj.', '.sjjjjjjjs.', '..jjjjjjj..', '..nnnnnnn..', '..nn...nn..', '..kk...kk..'],
    ['...hhhhh...', '..hhhhhhh..', '..hhhhhhh..', '...hhhhh...', '..jjjjjjj..', '.jjjjjjjjj.', 'sjjjjjjjjjs', '.jjjjjjjjj.', '..jjjjjjj..', '..nnnnnnn..', '..nn...nn..', '..kk...kk..']
  ];
  var TRAINEE_PAL = { h: '#5a3a28', j: '#4a7ab0', s: '#f0c79c', n: '#2e3448', k: '#1a1a22' };
  var TRAINEE_WHITE = { h: '#ffffff', j: '#ffffff', s: '#ffffff', n: '#ffffff', k: '#ffffff' };
  var UMB = ['..rrr..', '.rRRRr.', 'rRRRRRr', '...k...', '...k...', '.k.k...', '..k....'];
  var UMB_PAL = { r: '#ff8a3d', R: '#ffc080', k: '#3a3a4a' };
  var UMB_OFF = { r: '#4a4e60', R: '#5a5e70', k: '#3a3a4a' };
  var MINI_SUN = ['.y.', 'yyy', '.y.'];
  var MINI_CLOUD = ['.gg.', 'gggg'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, rounds, cues, running, songT, beatN, schedBar, readyT, endT;
  var score, perfects, goods, misses, stumbles, correct, lives, combo, maxCombo, over, won, outroT, prevBest, milestone;
  var stopT, stopCue, raiseT, raiseSide, pointT, beatPulse, zoneFlash, demoTaps, demoPress;

  function rint(n) { return Math.floor(game.random(0, n)) % n; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    rounds = []; cues = [];
    var nR = demoMode ? 2 : 4;
    for (var r = 0; r < nR; r++) {
      var beats = ROUND_BEATS[r], fams = ROUND_FAMS[r];
      var ro = { cues: [] };
      var ones = 0;
      for (var i = 0; i < beats.length; i++) {
        var ans = demoMode ? (r === 0 ? [0, 1][i] : [1, 0, 1][i]) : rint(2);
        if (!demoMode && i === beats.length - 1 && ones === i) ans = 0;          // 全部同じ答えにならない
        if (!demoMode && i === beats.length - 1 && ones === 0 && i > 0) ans = 1;
        ones += ans;
        var fam = demoMode ? (r === 0 ? 0 : [0, 1, 1][i]) : fams[(i + rint(fams.length)) % fams.length];
        if (!demoMode && r === 1 && i === 1) fam = 1;
        if (!demoMode && r === 2 && i === 2) fam = 2;
        if (!demoMode && r === 3 && i === 1) fam = 3;
        var cu = { round: r, j: beats[i], fam: fam, ans: ans, callT: 2 * r * BAR + beats[i] * SPB, t: (2 * r + 1) * BAR + beats[i] * SPB, res: 0, flash: 0 };
        ro.cues.push(cu); cues.push(cu);
      }
      rounds.push(ro);
    }
    cues.sort(function (a, b) { return a.t - b.t; });
    endT = rounds.length * 2 * BAR;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8;
    score = 0; perfects = 0; goods = 0; misses = 0; stumbles = 0; correct = 0; lives = LIVES; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    stopT = 0; stopCue = null; raiseT = 0; raiseSide = 0; pointT = 0; beatPulse = 0; zoneFlash = [0, 0];
    demoTaps = [];
    if (demoMode) {
      for (var c = 0; c < cues.length; c++) {
        var side = cues[c].ans;
        if (cues[c].round === 1 && cues[c].j === 1) side = 1 - side;   // 2回目の2枚目は答えを取り違える
        demoTaps.push({ t: cues[c].t, side: side, done: false });
      }
    }
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(小節頭に合わせて1小節ずつ。問いと答えで和音と刻みが変わる) ----
  var Q_MEL = [['R', 0.5], ['E5', 0.5], ['R', 0.5], ['G5', 0.5], ['R', 0.5], ['E5', 0.5], ['R', 0.5], ['D5', 0.5]];
  var Q_BASS = [['A2', 1], ['E3', 1], ['F2', 1], ['G2', 1]];
  var A_MEL = [['C6', 0.25], ['R', 0.75], ['B5', 0.25], ['R', 0.75], ['A5', 0.25], ['R', 0.75], ['G5', 0.25], ['R', 0.75]];
  var A_BASS = [['C3', 0.5], ['C3', 0.5], ['G2', 0.5], ['G2', 0.5], ['A2', 0.5], ['A2', 0.5], ['G2', 0.5], ['B2', 0.5]];
  function playBar(b) {
    if (demoMode || over || b >= rounds.length * 2) return;
    if (b % 2 === 0) {
      game.audio.melody(Q_MEL, { tempo: BPM, wave: 'triangle', volume: 0.07, bass: Q_BASS, bassWave: 'triangle', bassVolume: 0.12 });
      var r = rounds[b / 2], line = [], pos = 0;
      for (var i = 0; i < r.cues.length; i++) {
        var j = r.cues[i].j;
        if (j > pos) line.push(['R', j - pos]);
        line.push(['A6', 0.15]); line.push(['R', 0.85]);
        pos = j + 1;
      }
      game.audio.melody(line, { tempo: BPM, wave: 'square', volume: 0.03 });
    } else {
      game.audio.melody(A_MEL, { tempo: BPM, wave: 'square', volume: 0.04, bass: A_BASS, bassWave: 'triangle', bassVolume: 0.12 });
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(n) {
    beatPulse = 1;
    var bar = Math.floor(n / 4);
    if (bar % 2 === 0) pointT = 0.3;
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < rounds.length * 2 && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB < endT) { beatN++; onBeat(beatN); }
    if (over) return;
    for (var i = 0; i < cues.length; i++) {
      var c = cues[i];
      if (c.res !== 0) continue;
      if (c.t > songT) break;
      if (songT > c.t + GOOD) missCue(c, 'late');
    }
  }

  function nextPending() {
    for (var i = 0; i < cues.length; i++) if (cues[i].res === 0) return cues[i];
    return null;
  }

  // ---- 答える(プレイヤーとゴーストが同じ関数を使う) ----
  function answer(side) {
    if (!running || over) return 'none';
    raiseT = 0.3; raiseSide = side; zoneFlash[side] = 0.15;
    var c = nextPending();
    if (c && Math.abs(songT - c.t) <= GOOD) {
      if (side === c.ans) { hitCue(c, Math.abs(songT - c.t) <= PERF); return 'ok'; }
      missCue(c, 'wrong');
      return 'miss';
    }
    var q = Math.floor((songT + GOOD) / (2 * BAR));
    var inResp = (songT + GOOD) - q * 2 * BAR >= BAR;
    if (inResp && q < rounds.length) {
      stumbles++; combo = 0;
      if (!demoMode) game.feedback.bad(side ? W * 0.75 : W * 0.25, ZONE_Y - 200, { text: 'MISS', shake: 4, volume: 0.4 });
      return 'stumble';
    }
    sfx(side ? 330 : 660, 0.06, { wave: 'triangle', volume: 0.06 });
    return 'free';
  }

  function hitCue(c, perfect) {
    c.res = perfect ? 1 : 2;
    correct++; combo++;
    if (combo > maxCombo) maxCombo = combo;
    var gain = (perfect ? 100 : 60) + 10 * Math.min(10, combo - 1);
    score += gain;
    if (perfect) perfects++; else goods++;
    sfx(c.ans ? 392 : 784, 0.12, { wave: 'square', volume: 0.07 });
    var x = SLOT_X[c.j];
    if (!demoMode) {
      game.feedback.good(x, CARD_Y - 150, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.gold : C.good, volume: 0.3, size: 46 });
      game.fx.popup('+' + gain, x, CARD_Y + 40, { color: C.cream, size: 44 });
      if (!milestone && correct >= 7) {
        milestone = true;
        game.audio.play('se_milestone', 0.5);
        game.fx.popup('NICE', W / 2, Math.round(H * 0.36), { color: C.gold, size: 100 });
      }
    } else {
      game.fx.burst(x, CARD_Y, { color: C.gold, count: 6, speed: 200 });
    }
  }

  function missCue(c, kind) {
    c.res = 3;
    misses++; lives--; combo = 0;
    stopT = HIT_STOP; stopCue = c;
    sfx(kind === 'wrong' ? 160 : 120, 0.2, { wave: 'square', volume: 0.07, slide: -60 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + lives * 100;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(120, 960), game.random(500, 1300), { color: i % 2 ? C.sun : C.drop, count: 14, speed: 340 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var x = SLOT_X[stopCue.j];
        stopCue.flash = 0.8;
        if (!demoMode) game.feedback.bad(x, CARD_Y - 60, { text: 'MISS', shake: 10 });
        else game.fx.shake(6, 0.15);
        if (!demoMode && lives <= 0) finish(false);
      }
    }
    for (var i = 0; i < cues.length; i++) if (cues[i].flash > 0) cues[i].flash = Math.max(0, cues[i].flash - dt);
    if (raiseT > 0 && stopT <= 0) raiseT -= dt;
    if (pointT > 0) pointT -= dt;
    if (zoneFlash[0] > 0) zoneFlash[0] -= dt;
    if (zoneFlash[1] > 0) zoneFlash[1] -= dt;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (!demoMode && !over && running && songT >= endT && stopT <= 0) finish(lives > 0);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(lives > 0);
  }

  // ---- 描画ヘルパー ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function hex2(n) { var v = Math.max(0, Math.min(255, Math.round(n))).toString(16); return v.length < 2 ? '0' + v : v; }
  function mix(a, b, k) {
    var ra = parseInt(a.substr(1, 2), 16), ga = parseInt(a.substr(3, 2), 16), ba = parseInt(a.substr(5, 2), 16);
    var rb = parseInt(b.substr(1, 2), 16), gb = parseInt(b.substr(3, 2), 16), bb = parseInt(b.substr(5, 2), 16);
    return '#' + hex2(ra + (rb - ra) * k) + hex2(ga + (gb - ga) * k) + hex2(ba + (bb - ba) * k);
  }
  // 札の中だけの縦グラデ(PIXEL HD の階調帯)
  function bands(x, y, w, h, c0, c1) {
    var n = 8;
    for (var i = 0; i < n; i++) game.draw.rect(x, y + (h * i) / n, w, h / n + 1, mix(c0, c1, i / (n - 1)));
  }
  function bevel(x, y, w, h, base, light, dark) {
    game.draw.rect(x, y, w, h, base);
    game.draw.rect(x, y, w, 6, light);
    game.draw.rect(x, y, 6, h, light);
    game.draw.rect(x, y + h - 6, w, 6, dark);
    game.draw.rect(x + w - 6, y, 6, h, dark);
  }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(230, H, [[0, C.wall0], [0.55, '#4a4660'], [1, C.wall1]]);
    // 窓(3層の視差: 遠い山 / 屋根 / 手前の枝)
    var wx = 140, wy = 262, ww = 800, wh = 360;
    game.draw.gradient(wy, wy + wh, [[0, C.skyA], [1, C.skyB]]);
    game.draw.rect(0, wy, wx, wh, C.wall0);
    game.draw.rect(wx + ww, wy, W - wx - ww, wh, C.wall0);
    for (var c = 0; c < 3; c++) {
      var cx = wx + ((c * 300 + t * 12) % (ww + 200)) - 100, cy = wy + 50 + c * 34;
      if (cx > wx - 40 && cx < wx + ww - 60) { game.draw.rect(cx, cy, 120, 18, '#ffffff', 0.9); game.draw.rect(cx + 24, cy - 14, 64, 16, '#ffffff', 0.9); }
    }
    for (var m = 0; m < 5; m++) {
      var mx = wx + m * 200 - (t * 3 % 200);
      for (var s = 0; s < 8; s++) {
        var m0 = Math.max(wx, mx + (7 - s) * 12), m1 = Math.min(wx + ww, mx + 200 - (7 - s) * 12);
        if (m1 > m0) game.draw.rect(m0, wy + wh - 120 + s * 12, m1 - m0, 12, s < 2 ? '#e8f0f8' : (s % 2 ? C.mtn : C.mtnD));
      }
    }
    for (var r = 0; r < 7; r++) {
      var rx = wx + r * 130 - ((t * 8) % 130);
      if (rx < wx - 20 || rx > wx + ww - 100) continue;
      game.draw.rect(rx, wy + wh - 70, 110, 70, r % 2 ? C.roof : C.roofD);
      game.draw.rect(rx + 10, wy + wh - 90, 90, 20, C.roofD);
      game.draw.rect(rx + 40, wy + wh - 50, 22, 22, '#ffe9a0');
    }
    var sway = Math.sin(t * 1.3) * 10;
    game.draw.line(wx + ww - 10, wy + 40, wx + ww - 260 + sway, wy + 110, C.woodD, 14);
    for (var l = 0; l < 5; l++) game.draw.circle(wx + ww - 60 - l * 46 + sway * (l / 5), wy + 70 + (l % 2) * 34, 22, l % 2 ? '#3f8a4a' : '#5aa85a');
    // 窓枠(左上から光)
    game.draw.rect(wx - 16, wy - 16, ww + 32, 16, C.woodL);
    game.draw.rect(wx - 16, wy - 16, 16, wh + 32, C.woodL);
    game.draw.rect(wx + ww, wy - 16, 16, wh + 32, C.woodD);
    game.draw.rect(wx - 16, wy + wh, ww + 32, 16, C.woodD);
    game.draw.rect(wx + ww / 2 - 6, wy, 12, wh, C.wood);
    game.draw.rect(wx, wy + wh / 2 - 6, ww, 12, C.wood);
    // 窓からの光の筋と舞うほこり
    for (var b = 0; b < 3; b++) game.draw.line(wx + 120 + b * 240, wy + wh, wx + 380 + b * 240, H * 0.74, '#fff3c81c', 120);
    for (var d = 0; d < 14; d++) {
      var dx = wx + 160 + ((d * 97 + t * 14) % 620), dy = wy + wh + 60 + ((d * 131 + t * 22) % 560);
      game.draw.rect(dx, dy, 4, 4, '#fff6d8', 0.6);
    }
    // 床
    game.draw.gradient(Math.round(H * 0.72), H, [[0, C.floor], [1, '#5a4430']]);
    for (var f = 0; f < 6; f++) game.draw.rect(0, Math.round(H * 0.72) + f * 90, W, 4, '#4a3624', 0.6);
  }

  function drawSenior() {
    var t = game.time.elapsed;
    var fr = pointT > 0 ? 1 : 0;
    var bob = Math.sin(t * 2.4) * 3;
    game.draw.rect(118, 892, 160, 14, '#000000', 0.25);
    game.draw.sprite(SENIOR[fr], SENIOR_PAL, 196, 820 + bob, 9, { anchor: 'center' });
    // 指し棒
    if (fr) game.draw.line(270, 790 + bob, 300 + ((beatN % 4) + 1) * 40, 880, C.woodL, 6);
  }

  // 空の兆しの札(fam 0=雲 1=ツバメ 2=晴雨計 3=山の笠雲 / ans 0=晴れ 1=雨)
  function drawCue(c, x, y, s) {
    var w = CARD_W * s, h = CARD_H * s;
    var t = game.time.elapsed;
    var L = x - w / 2, T = y - h / 2;
    game.draw.rect(L - 6, T - 6, w + 12, h + 12, C.ink);
    var sunny = c.ans === 0;
    if (c.fam === 0) {
      bands(L, T, w, h, sunny ? '#4fb0f0' : '#56606e', sunny ? '#bfe6ff' : '#8a94a2');
      if (sunny) {
        game.draw.circle(L + w * 0.75, T + h * 0.22, 22 * s, '#fff0a0');
        for (var k = 0; k < 4; k++) game.draw.circle(L + w * (0.32 + k * 0.08), T + h * (0.62 - k * 0.12), (34 - k * 4) * s, k % 2 ? '#f4f8ff' : '#ffffff');
        game.draw.circle(L + w * 0.58, T + h * 0.6, 30 * s, '#ffffff');
      } else {
        game.draw.rect(L, T + h * 0.18, w, h * 0.22, '#3e4652');
        for (var n = 0; n < 5; n++) game.draw.circle(L + w * (0.1 + n * 0.2), T + h * 0.2, 24 * s, '#4a5462');
        for (var rn = 0; rn < 6; rn++) {
          var rx = L + 14 + rn * w / 6, ry = T + h * 0.5 + ((t * 160 + rn * 37) % (h * 0.42));
          game.draw.line(rx, ry, rx - 8, ry + 22, '#a8c8ff', 3);
        }
      }
    } else if (c.fam === 1) {
      bands(L, T, w, h, '#a9d4ee', '#e2f0f8');
      game.draw.rect(L, T + h * 0.82, w, h * 0.18, '#5fa04a');
      for (var g = 0; g < 6; g++) game.draw.rect(L + 8 + g * w / 6, T + h * 0.78, 6, h * 0.06, '#4a8a3a');
      var fy = sunny ? T + h * 0.2 : T + h * 0.72;
      for (var sw = 0; sw < 2; sw++) {
        var sx = L + w * (0.3 + sw * 0.4) + Math.sin(t * 3 + sw) * 10 * s;
        game.draw.sprite(SWALLOW[Math.floor(t * 8 + sw) % 2], SWALLOW_PAL, sx, fy + sw * 14 * s, 7 * s, { anchor: 'center' });
      }
    } else if (c.fam === 2) {
      game.draw.rect(L, T, w, h, '#e9dcc0');
      var cx = x, cy = T + h * 0.56, R = 66 * s;
      game.draw.circle(cx, cy, R + 10 * s, '#b88a3a');
      game.draw.circle(cx, cy, R, '#f6eedb');
      for (var tk = 0; tk < 9; tk++) {
        var a = Math.PI * (1.15 + tk * 0.0875);
        game.draw.line(cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78, cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95, '#5a4a30', 3);
      }
      game.draw.sprite(MINI_CLOUD, { g: '#7d8fa6' }, cx - R * 0.55, cy - R * 0.1, 6 * s, { anchor: 'center' });
      game.draw.sprite(MINI_SUN, { y: '#f0a020' }, cx + R * 0.55, cy - R * 0.1, 6 * s, { anchor: 'center' });
      var na = sunny ? -Math.PI * 0.27 : -Math.PI * 0.73;
      game.draw.line(cx, cy, cx + Math.cos(na) * R * 0.85, cy + Math.sin(na) * R * 0.85, '#c0392b', 6 * s);
      game.draw.circle(cx, cy, 8 * s, '#3a2a1a');
    } else {
      bands(L, T, w, h, '#9ccbea', '#e4f2fa');
      for (var st = 0; st < 10; st++) {
        var mw = w * (0.12 + st * 0.085);
        game.draw.rect(x - mw / 2, T + h * 0.38 + st * h * 0.06, mw, h * 0.06 + 1, st < 2 ? '#f4f8ff' : (st % 2 ? C.mtn : C.mtnD));
      }
      if (sunny) {
        game.draw.circle(L + w * 0.8, T + h * 0.18, 18 * s, '#fff0a0');
      } else {
        game.draw.rect(x - w * 0.3, T + h * 0.27, w * 0.6, h * 0.07, '#ffffff');
        game.draw.rect(x - w * 0.22, T + h * 0.22, w * 0.44, h * 0.06, '#dfe6ee');
        game.draw.rect(x - w * 0.36, T + h * 0.33, w * 0.72, h * 0.04, '#c8d2de');
      }
    }
    // はみ出し隠しの枠(PIXEL HD の太い額)
    game.draw.rect(L - 8, T - 8, w + 16, 8, C.woodL);
    game.draw.rect(L - 8, T - 8, 8, h + 16, C.woodL);
    game.draw.rect(L + w, T - 8, 8, h + 16, C.woodD);
    game.draw.rect(L - 8, T + h, w + 16, 8, C.woodD);
  }

  function drawBoard() {
    var q = running ? Math.min(rounds.length - 1, Math.floor(songT / (2 * BAR))) : 0;
    var r = rounds[q];
    var inResp = running && songT - q * 2 * BAR >= BAR;
    var bs = q * 2 * BAR + (inResp ? BAR : 0);
    var cur = running ? Math.floor((songT - bs) / SPB) : -1;
    bevel(80, CARD_Y - 160, W - 160, 320, C.board, C.boardL, '#1e3226');
    for (var j = 0; j < 4; j++) {
      var x = SLOT_X[j];
      var c = null;
      for (var i = 0; i < r.cues.length; i++) if (r.cues[i].j === j) c = r.cues[i];
      var shown = c && running && songT >= c.callT;
      if (!shown) {
        // 伏せ札(裏は格子模様)
        game.draw.rect(x - CARD_W / 2 - 6, CARD_Y - CARD_H / 2 - 6, CARD_W + 12, CARD_H + 12, C.ink);
        game.draw.rect(x - CARD_W / 2, CARD_Y - CARD_H / 2, CARD_W, CARD_H, '#c9b48a');
        for (var g = 0; g < 5; g++) game.draw.rect(x - CARD_W / 2 + 14, CARD_Y - CARD_H / 2 + 20 + g * 42, CARD_W - 28, 6, '#a8946a');
        continue;
      }
      var flipK = Math.min(1, (songT - c.callT) / 0.12);
      var sc = 0.6 + 0.4 * flipK;
      if (stopT > 0 && stopCue === c) {
        game.draw.rect(x - CARD_W * 0.62, CARD_Y - CARD_H * 0.62, CARD_W * 1.24, CARD_H * 1.24, '#ffffff');
        continue;
      }
      drawCue(c, x, CARD_Y, sc);
      // 答えの印(答えた後: 正しい答えの絵 + 丸/バツ)
      if (c.res !== 0) {
        var ix = x + CARD_W / 2 - 34, iy = CARD_Y + CARD_H / 2 - 34;
        game.draw.circle(ix, iy, 34, C.cream);
        game.draw.sprite(c.ans ? RAIN_ICON : SUN_ICON, c.ans ? RAIN_PAL : SUN_PAL, ix, iy, 5, { anchor: 'center' });
        if (c.res === 3) {
          game.draw.line(x - 60, CARD_Y - 70, x + 60, CARD_Y + 50, C.bad, 10);
          game.draw.line(x + 60, CARD_Y - 70, x - 60, CARD_Y + 50, C.bad, 10);
        } else {
          for (var rg = 0; rg < 3; rg++) game.draw.circle(x - CARD_W / 2 + 30, CARD_Y - CARD_H / 2 + 30, 22 - rg * 6, rg % 2 ? C.cream : (c.res === 1 ? C.gold : C.good));
        }
      }
      if (c.flash > 0) game.draw.rect(x - CARD_W / 2, CARD_Y - CARD_H / 2, CARD_W, CARD_H, '#ffffff', c.flash * 0.4);
    }
    // 拍ランプ(答えの小節は輪が縮んで拍の頭を予告)
    for (var b = 0; b < 4; b++) {
      var lx = SLOT_X[b];
      var on = b === cur;
      game.draw.circle(lx, LAMP_Y, 26 + (on ? beatPulse * 8 : 0), on ? (inResp ? C.orange : C.sun) : '#3a3e52');
      game.draw.circle(lx - 7, LAMP_Y - 7, 7, '#ffffff', on ? 0.7 : 0.15);
      if (inResp) {
        for (var k = 0; k < r.cues.length; k++) {
          var cc = r.cues[k];
          if (cc.j !== b || cc.res !== 0) continue;
          if (songT > cc.t - 0.6 && songT < cc.t + GOOD) {
            var kk = Math.max(0, (cc.t - songT) / 0.6), rr = 34 + kk * 80;
            for (var sg = 0; sg < 16; sg++) {
              var a0 = sg / 16 * Math.PI * 2, a1 = (sg + 1) / 16 * Math.PI * 2;
              game.draw.line(lx + Math.cos(a0) * rr, LAMP_Y + Math.sin(a0) * rr, lx + Math.cos(a1) * rr, LAMP_Y + Math.sin(a1) * rr, C.gold, 6);
            }
          }
        }
      }
    }
    // 小節の印: 問い=先輩の指し棒 / 答え=札を上げる手
    var tagCol = inResp ? C.orange : C.sun;
    game.draw.rect(80, LAMP_Y - 30, 40, 60, tagCol);
    game.draw.rect(W - 120, LAMP_Y - 30, 40, 60, tagCol);
  }

  function drawTrainee() {
    var t = game.time.elapsed;
    var x = W / 2, y = Math.round(H * 0.73);
    var bob = beatPulse * 5;
    game.draw.rect(x - 90, y + 50, 180, 14, '#000000', 0.25);
    var hit = stopT > 0;
    game.draw.sprite(TRAINEE[raiseT > 0 ? 1 : 0], hit ? TRAINEE_WHITE : TRAINEE_PAL, x, y - bob, 10, { anchor: 'center' });
    // 両手の札(上げた方が高く上がる)
    for (var sd = 0; sd < 2; sd++) {
      var up = raiseT > 0 && raiseSide === sd;
      var px = x + (sd ? 120 : -120), py = y - (up ? 130 : 30) - bob + Math.sin(t * 2 + sd) * 3;
      game.draw.line(x + (sd ? 50 : -50), y - 10 - bob, px, py + 40, '#6a4a2a', 8);
      game.draw.rect(px - 52, py - 46, 104, 92, C.ink);
      game.draw.rect(px - 46, py - 40, 92, 80, C.cream);
      game.draw.sprite(sd ? RAIN_ICON : SUN_ICON, sd ? RAIN_PAL : SUN_PAL, px, py, 6, { anchor: 'center' });
    }
  }

  function drawZones() {
    for (var sd = 0; sd < 2; sd++) {
      var x0 = sd ? W / 2 + 14 : 40, w = W / 2 - 54;
      var hot = zoneFlash[sd] > 0;
      game.draw.rect(x0 - 6, ZONE_Y - 150, w + 12, 312, C.ink);
      bevel(x0, ZONE_Y - 144, w, 300, hot ? '#ffffff' : (sd ? '#3a4e6e' : '#c88a2e'), sd ? '#5a74a0' : '#f0b858', sd ? '#22304a' : '#8a5a1a');
      game.draw.sprite(sd ? RAIN_ICON : SUN_ICON, stopT > 0 ? WHITE_ICON : (sd ? RAIN_PAL : SUN_PAL), x0 + w / 2, ZONE_Y + 6, 20, { anchor: 'center' });
    }
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#1a1f36'], [1, '#2b3350']]);
    game.draw.rect(0, 222, W, 8, C.orange);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, Math.round(H * 0.036), 50, C.cream, 'left');
    txt('BEST ' + prevBest, 40, 140, 32, C.gold, 'left');
    var q = running ? Math.min(rounds.length, Math.floor(songT / (2 * BAR)) + 1) : 1;
    txt(q + ' / ' + rounds.length, W - 50, 70, 54, C.cream, 'right');
    for (var i = 0; i < LIVES; i++) game.draw.sprite(UMB, i < lives ? UMB_PAL : UMB_OFF, W - 300 + i * 90, 160, 9, { anchor: 'center' });
  }

  function drawScene() {
    drawRoom();
    drawSenior();
    drawBoard();
    drawTrainee();
    drawZones();
  }

  // ---- ATTRACT: 1回目は2枚とも正解、2回目は2枚目の答えを取り違えてMISS ----
  var demo = { t: 0, press: 0, hx: W / 2, hy: ZONE_Y };
  var DEMO_LEN = 4 * BAR + 0.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < demoTaps.length; i++) {
      var tp = demoTaps[i];
      if (!tp.done && songT >= tp.t) { tp.done = true; answer(tp.side); demo.press = 0.14; }
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    var tx = W / 2, ty = ZONE_Y + 40;
    for (var n = 0; n < demoTaps.length; n++) {
      if (demoTaps[n].done) continue;
      if (demoTaps[n].t - songT < 0.5) { tx = demoTaps[n].side ? W * 0.75 : W * 0.25; ty = ZONE_Y + 20; }
      break;
    }
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 14);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 14);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var side = x < W / 2 ? 0 : 1;
    var r = answer(side);
    if (r === 'free') game.fx.burst(x, y, { color: side ? C.drop : C.sun, count: 4, speed: 110 });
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
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 15 });
      txt(TITLE, W / 2, 86 + Math.sin(t * 3) * 4, 92, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.cream);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, Math.round(H * 0.3), 52, C.gold);
      else txt('TAP TO START', W / 2, Math.round(H * 0.3), 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 860, C.ink, 0.9);
      game.draw.rect(86, 316, W - 172, 828, '#2b3350', 0.95);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 104, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 530, 66, C.cream);
      txt(correct + ' / ' + cues.length, W / 2, 630, 64, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, C.cream);
      txt('x' + maxCombo, W / 2, 810, 52, C.gold);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 905, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 905, 46, C.gold);
      if (!won && cues.length - correct - misses > 0) txt('あと' + (cues.length - correct - misses) + '枚', W / 2, 1000, 58, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1090, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, correct: correct, total: cues.length, perfect: perfects, good: goods, miss: misses, stumble: stumbles, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.3), 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.3), 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
