// K-DS-0055v3-moon-beach-crane-waltz.js
// 月夜の鶴のワルツ — 三拍子に乗って向かいの鶴が足を上げても我慢し、翼が開いて足が出るその拍でだけ一緒に踏み出す。先走ると失敗
// 操作: 画面のどこでも押すと自分の鶴が一歩踏み出す(押した瞬間で判定)。向かいの鶴はまず片足を上げ(この間は待つ。1〜2拍じらすこともある)、踏み出す1拍前に翼をぱっと開き(音が駆け上がり、下の三つの拍の点のうち踏む拍に足跡が出て縮む輪がかかる)、その拍の頭に足を下ろす。同じ拍の頭に押せば並んで踏み出せる(ずれでPERFECT/GOOD)。翼が開く前・拍から外れた時に押すのは先走りでMISS、踏み出しを逃してもMISS。足を上げたまま翼を開かずに下ろす「おじぎ」の小節では押さずに我慢するとNICE。三度目のMISSでは時間が止まり、自分の鶴が白く光ってから倒れ込む
// 終わり: 96BPM・三拍子の前奏1小節+6小節(約13秒・7歩+おじぎ1回)をMISS 2回以内で踊り切ればCLEAR(判定点+我慢のNICE+連続)。MISS 3回でGAME OVER
// @mechanic: cooldown_tap
// @theme: moon_beach_crane_waltz
// 世界観: 月夜の浜辺で、向かい合った二羽の鶴の片方となって、相手の鶴が足を上げてじらす間は我慢し、翼を開いた次の三拍子の拍でだけ足を踏み出して求愛の踊りを合わせる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・そろった歩数・PERFECT/GOOD/MISS数・我慢できたおじぎの数
// スタイル: 70s MONO
// @art-direction: metal
var STYLE = { bg: ['#000000', '#0c0c0c'], main: ['#ffffff', '#9a9a9a', '#4a4a4a'], accent: ['#ffcc40', '#40c8ff'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s MONO: 黒地に白ドットだけで描き、画面の帯ごとに単色セロハンを重ねる(上=月の黄 / 中=素の白 / 下=夜の海の青)。音は矩形波の単音で、おじぎの小節は伴奏を抜いて間を作る
  var C = { black: STYLE.bg[0], white: STYLE.main[0], gray: STYLE.main[1], dark: STYLE.main[2], amber: STYLE.accent[0], cyan: STYLE.accent[1], red: '#ff4040' };
  var BAND_TOP = [230, 760], BAND_LOW = [1390, 1920];

  var GAME_TITLE = 'CRANE WALTZ';
  var BPM = 96, SPB = 60 / BPM, BAR_BEATS = 3;
  var LEAD = 3, PLAY_BARS = 6;
  var PERFECT_W = 0.06, GOOD_W = 0.12;
  var READY_T = 0.8;
  var MAX_MISS = 3;
  var TIME_LIMIT = 14;
  // 振り付け(拍番号 g は前奏の後の1拍目=0)。knee=足を上げる拍、翼は踏む1拍前に開く。feint=翼を開かずに down で足を下ろす
  var DANCE = [
    { g: 0, knee: -1.5 }, { g: 3, knee: 1.5 }, { g: 5, knee: 3.5 }, { g: 8, knee: 5.5 },
    { feint: true, knee: 9, down: 11 },
    { g: 13, knee: 11.5 }, { g: 15, knee: 13.5 }, { g: 17, knee: 15.5 }
  ];
  var STEPS = 7;

  var FEET_Y = 1180, PARTNER_X0 = 330, ME_X0 = 750;
  var DOT_Y = Math.round(H * 0.8);

  // ---- ドット絵(白と灰だけ。右向き) ----
  var TOP_STAND = ['..........rr....', '.........wwww...', '.........wkwwbb.', '..........ww....', '..........w.....', '.........ww.....', '.........w......', '........ww......', '..wwwwwwww......', '.wwwwwwwwww.....', 'ggwwwwwwwww.....', 'gggwwwwwwww.....', '..gwwwwwww......', '....wwwww.......'];
  var TOP_WINGS = ['..........rr....', '.ww......wwww...', '.www.....wkwwbb.', '..www.....ww....', '...www....w.....', '....www..ww.....', '.....www.w......', '......wwww......', '..wwwwwwww......', '.wwwwwwwwww.....', 'ggwwwwwwwww.....', 'gggwwwwwwww.....', '..gwwwwwww......', '....wwwww.......'];
  var TOP_BOW = ['................', '................', '................', '................', '..............rr', '.............www', '............wkwb', '...........ww...', '..wwwwwwwwww....', '.wwwwwwwwww.....', 'ggwwwwwwwww.....', 'gggwwwwwwww.....', '..gwwwwwww......', '....wwwww.......'];
  var LEG_STAND = ['......l.l.......', '......l.l.......', '......l.l.......', '......l.l.......', '.....ll.ll......'];
  var LEG_KNEE = ['......l.lll.....', '......l...l.....', '......l.........', '......l.........', '.....ll.........'];
  var LEG_STEP = ['......l..l......', '......l...l.....', '......l....l....', '......l.....l...', '.....ll.....ll..'];
  var CRANE_PAL = { w: C.white, k: C.black, b: C.gray, g: C.dark, r: C.red, l: C.gray };
  var CRANE_WHITE = { w: C.white, k: C.white, b: C.white, g: C.white, r: C.white, l: C.white };
  var CRANE_RED = { w: C.red, k: C.black, b: C.red, g: C.red, r: C.white, l: C.red };
  var PRINT = ['l.l.l', '.lll.', '..l..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var clock, prevClock, events, score, nP, nG, nM, nNice, combo, maxCombo, matched;
  var over, won, outroT, hitStop, demoMode, prevBest, nearText, meStepT, meOh, partnerOh, closeIn, prints, cuedBar, whiteT;
  var beatPulse = 0;
  var SAND = [];
  for (var si = 0; si < 90; si++) SAND.push([(si * 397) % W, 990 + (si * 151) % 390]);

  function T(g) { return (g + LEAD) * SPB; }

  function initRun(demo) {
    demoMode = !!demo;
    clock = demoMode ? 0 : -READY_T; prevClock = clock - 0.001;
    events = [];
    for (var i = 0; i < DANCE.length; i++) {
      var d = DANCE[i];
      events.push({ g: d.g, knee: d.knee, feint: !!d.feint, down: d.down, done: false, tapped: false, cued: 0 });
    }
    score = 0; nP = 0; nG = 0; nM = 0; nNice = 0; combo = 0; maxCombo = 0; matched = 0;
    over = false; won = false; outroT = 0; hitStop = 0; prevBest = game.best; nearText = '';
    meStepT = 0; meOh = 0; partnerOh = 0; closeIn = 0; prints = []; cuedBar = -1; whiteT = 0;
  }

  function sfx(id, v) { if (!demoMode) game.audio.play(id, v); }
  function tone(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function partnerX() { return PARTNER_X0 + closeIn; }
  function meX() { return ME_X0 - closeIn; }

  // 相手の構え: 'stand' | 'knee' | 'wings' | 'step' | 'bow'
  function partnerPose(c) {
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.feint) {
        if (c >= T(e.knee) && c < T(e.down)) return c >= T(e.down) - SPB ? 'bow' : 'knee';
        continue;
      }
      if (c >= T(e.g) && c < T(e.g) + 0.32) return 'step';
      if (c >= T(e.g - 1) && c < T(e.g)) return 'wings';
      if (c >= T(e.knee) && c < T(e.g)) return 'knee';
    }
    return 'stand';
  }

  function miss(why) {
    nM++; combo = 0; meOh = 0.4; partnerOh = 0.4;
    if (nM >= MAX_MISS && !demoMode) {
      nearText = 'あと' + Math.max(1, STEPS - matched) + '歩!';
      over = true; won = false; outroT = 1.6; hitStop = 0.45; whiteT = 0.45;
      game.audio.stopBgm();
      return;
    }
    game.feedback.bad(meX(), FEET_Y - 300, { text: 'MISS', shake: demoMode ? 3 : 8, volume: demoMode ? 0 : 0.4 });
  }

  // ---- 踏み出す(押した瞬間で判定) ----
  function stepTap() {
    if (over) return 'over';
    meStepT = 0.3;
    for (var f = 0; f < events.length; f++) {
      var fe = events[f];
      if (fe.feint && clock >= T(fe.knee) && clock < T(fe.down)) fe.tapped = true;
    }
    var hit = null, ad = 99;
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.feint || e.done) continue;
      var d = Math.abs(clock - T(e.g));
      if (d <= GOOD_W && d < ad) { hit = e; ad = d; }
    }
    if (!hit) {
      tone(180, 0.1, { wave: 'square', volume: 0.12 });
      miss('early');
      return 'miss';
    }
    hit.done = true;
    var perfect = ad <= PERFECT_W;
    if (perfect) nP++; else nG++;
    matched++; combo++; if (combo > maxCombo) maxCombo = combo;
    closeIn = Math.min(150, closeIn + 18);
    prints.push([partnerX() + 40, FEET_Y + 10], [meX() - 40, FEET_Y + 10]);
    if (prints.length > 16) prints.splice(0, 2);
    score += (perfect ? 200 : 120) + Math.min(combo, 7) * 20;
    game.feedback.good((partnerX() + meX()) / 2, FEET_Y - 330, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.amber : C.white, size: perfect ? 56 : 46, count: 12, volume: demoMode ? 0 : 0.3 });
    tone('E5', 0.12, { wave: 'square', volume: 0.1 });
    if (matched === 4 && !demoMode) { game.fx.popup('4 / ' + STEPS, 540, 640, { color: C.amber, size: 80 }); sfx('se_milestone', 0.45); }
    return 'hit';
  }

  function resolve() {
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.done) continue;
      if (e.feint) {
        if (clock >= T(e.down)) {
          e.done = true;
          if (!e.tapped) {
            nNice++; score += 150;
            game.feedback.good(partnerX(), FEET_Y - 330, { text: 'NICE', color: C.cyan, size: 50, count: 8, volume: demoMode ? 0 : 0.25 });
          }
        }
        continue;
      }
      if (clock > T(e.g) + GOOD_W) {
        e.done = true;
        miss('late');
        if (over) return;
      }
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (demoMode) return;
    game.audio.stopBgm();
    if (ok) {
      score += maxCombo * 30 + (MAX_MISS - nM) * 100;
      for (var i = 0; i < 6; i++) game.fx.burst(140 + i * 160, 520 + (i % 2) * 220, { color: [C.white, C.amber, C.cyan][i % 3], count: 18, speed: 420 });
      game.fx.flash(C.white, 0.12);
      sfx('se_success', 0.55);
    }
  }

  function endGame() {
    var stats = { score: score, matched: matched, steps: STEPS, perfect: nP, good: nG, miss: nM, nice: nNice, maxCombo: maxCombo };
    if (won && score > prevBest) {
      game.fx.popup('NEW RECORD', 540, H * 0.24, { color: C.amber, size: 72 });
      game.audio.play('se_milestone', 0.5);
    }
    if (won) game.end.success(score, stats); else game.end.failure(stats);
  }

  // ---- 伴奏(オリジナル): 三拍子のワルツを1小節ずつ。おじぎの小節(4小節目)は伴奏を抜く ----
  var MEL = [
    [['E5', 1], ['A5', 1], ['C6', 1]],
    [['B5', 1.5], ['A5', 0.5], ['E5', 1]],
    [['D5', 1], ['E5', 1], ['G5', 1]],
    null,
    [['C6', 1], ['B5', 1], ['A5', 1]],
    [['E5', 2], ['A5', 1]]
  ];
  var BASS = [['A2', 1], ['E3', 1], ['E3', 1]];

  function beatClock() {
    for (var b = 0; b < PLAY_BARS; b++) {
      var bs = T(b * BAR_BEATS);
      if (b > cuedBar && clock + 0.06 >= bs) {
        cuedBar = b;
        if (!demoMode && MEL[b]) game.audio.melody(MEL[b], { tempo: BPM, wave: 'square', volume: 0.045, bass: BASS, bassWave: 'square', bassVolume: 0.05 });
      }
    }
    var bi = Math.floor(clock / SPB + 1e-6), pbi = Math.floor(prevClock / SPB + 1e-6);
    if (clock >= 0 && bi !== pbi && bi < LEAD + PLAY_BARS * BAR_BEATS) {
      beatPulse = 1;
      tone(bi % 3 === 0 ? 'A3' : 'E4', 0.04, { wave: 'square', volume: bi % 3 === 0 ? 0.09 : 0.05 });
    }
    // 相手の合図音: 足を上げる / 翼を開く(踏み出しの1拍前の予告)
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.cued < 1 && clock >= T(e.knee)) { e.cued = 1; tone('A5', 0.05, { wave: 'square', volume: 0.05 }); }
      if (!e.feint && e.cued < 2 && clock >= T(e.g - 1)) { e.cued = 2; tone(520, 0.16, { wave: 'square', volume: 0.08, slide: 260 }); }
    }
  }

  function stepRun(dt) {
    prevClock = clock;
    clock += dt;
    if (meStepT > 0) meStepT -= dt;
    if (meOh > 0) meOh -= dt;
    if (partnerOh > 0) partnerOh -= dt;
    beatClock();
    if (over) return;
    resolve();
    if (over) return;
    if (clock > T(PLAY_BARS * BAR_BEATS - 1) + 0.4 || clock > TIME_LIMIT) {
      if (demoMode) return;
      finish(nM < MAX_MISS);
    }
  }

  // ---- 入力 ----
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.5); state = S.PLAYING; initRun(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initRun(true); demo.t = 0; return; }
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || hitStop > 0 || clock < 0) return;
    var r = stepTap();
    if (r === 'hit') game.fx.burst(x, y, { color: C.white, count: 5, speed: 160 });
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: 'monospace' });
  }
  function dotLine(x0, x1, y, gap, col, sz) { for (var x = x0; x < x1; x += gap) game.draw.rect(x, y, sz, sz, col); }

  function drawNight(t) {
    game.draw.gradient(0, H, [[0, C.black], [0.4, '#0a0a0a'], [0.7, STYLE.bg[1]], [1, C.black]]);
    // 星(白ドット)
    for (var s = 0; s < 40; s++) {
      var on = (s * 7 + Math.floor(t * 2)) % 9 !== 0;
      if (on) game.draw.rect((s * 263) % W, 250 + (s * 97) % 420, 6, 6, C.white);
    }
    // 月(ディザの陰)
    game.draw.circle(540, 470, 140, C.white);
    for (var d = 0; d < 26; d++) game.draw.rect(470 + (d * 37) % 130, 410 + (d * 53) % 120, 10, 10, C.gray);
    // 水平線と波(点線)・月の道
    dotLine(0, W, 820, 16, C.white, 6);
    for (var r = 0; r < 6; r++) {
      var y = 860 + r * 22 + r * r * 3;
      var off = (t * (20 + r * 8)) % 40;
      dotLine(-40 + off, W, y, 40 - r * 3, C.dark, 4 + r);
    }
    for (var m = 0; m < 9; m++) {
      var wob = Math.sin(t * 3 + m) * 30;
      game.draw.rect(540 - 60 + wob * 0.6 - m * 4, 840 + m * 16, 120 + m * 8, 6, C.white);
    }
    // 砂浜(白ドット)
    dotLine(0, W, 980, 12, C.gray, 4);
    for (var k = 0; k < SAND.length; k++) game.draw.rect(SAND[k][0], SAND[k][1], 4, 4, C.dark);
    for (var p = 0; p < prints.length; p++) game.draw.sprite(PRINT, { l: C.gray }, prints[p][0], prints[p][1], 8, { anchor: 'center' });
  }

  function drawCrane(x, flip, pose, pal, px, oh) {
    var top = TOP_STAND, legs = LEG_STAND;
    if (pose === 'knee') legs = LEG_KNEE;
    if (pose === 'wings') { top = TOP_WINGS; legs = LEG_KNEE; }
    if (pose === 'step') { top = TOP_WINGS; legs = LEG_STEP; }
    if (pose === 'bow') { top = TOP_BOW; legs = LEG_KNEE; }
    if (oh) { top = TOP_STAND; legs = LEG_STAND; }
    var art = top.concat(legs);
    var w = art[0].length * px, h = art.length * px;
    game.draw.sprite(art, pal, x - w / 2, FEET_Y - h - (oh ? 8 : 0), px, { flipX: flip });
  }

  function drawCranes(t) {
    var pp = partnerPose(clock);
    var bob = beatPulse > 0.6 ? 4 : 0;
    drawCrane(partnerX(), false, pp, CRANE_PAL, 12, partnerOh > 0);
    // 翼が開いた瞬間: 相手のまわりに点の輪
    if (pp === 'wings') {
      var u = 0;
      for (var i = 0; i < events.length; i++) if (!events[i].feint && clock >= T(events[i].g - 1) && clock < T(events[i].g)) u = (clock - T(events[i].g - 1)) / SPB;
      for (var a = 0; a < 18; a++) {
        var ang = a / 18 * Math.PI * 2, rr = 260 - u * 120;
        game.draw.rect(partnerX() + Math.cos(ang) * rr - 5, FEET_Y - 140 + Math.sin(ang) * rr * 0.7 - 5, 10, 10, C.white);
      }
    }
    var white = whiteT > 0;
    var mPose = meStepT > 0 ? 'step' : (meOh > 0 ? 'stand' : 'stand');
    drawCrane(meX(), true, mPose, white ? (Math.floor(t * 16) % 2 ? CRANE_WHITE : CRANE_RED) : CRANE_PAL, white ? 15 : 12, meOh > 0 && meStepT <= 0);
    if (over && !won && hitStop <= 0) {
      game.draw.rect(meX() - 120, FEET_Y - 20, 240, 20, C.dark);
    }
  }

  function nextStepBeat() {
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.feint || e.done) continue;
      if (clock >= T(e.g - 1) - 0.001) return e;
      return null;
    }
    return null;
  }

  function drawBeatDots(t) {
    var gNow = Math.floor(clock / SPB + 1e-6) - LEAD;
    var k = ((gNow % 3) + 3) % 3;
    var tgt = nextStepBeat();
    for (var i = 0; i < 3; i++) {
      var x = 340 + i * 200, r = i === 0 ? 64 : 46;
      var on = clock >= 0 && i === k;
      game.draw.circle(x, DOT_Y, r + (on ? beatPulse * 10 : 0), on ? C.white : C.dark);
      if (tgt && ((tgt.g % 3) + 3) % 3 === i) {
        var u = Math.max(0, Math.min(1, (clock - T(tgt.g - 1)) / SPB));
        game.draw.sprite(PRINT, { l: on ? C.black : C.white }, x, DOT_Y, 12, { anchor: 'center' });
        var rr = r + 20 + (1 - u) * 110;
        for (var a = 0; a < 20; a++) {
          var ang = a / 20 * Math.PI * 2;
          game.draw.rect(x + Math.cos(ang) * rr - 5, DOT_Y + Math.sin(ang) * rr - 5, 10, 10, C.white);
        }
      }
    }
    // 6小節の進み
    var bar = Math.floor((clock - T(0)) / (SPB * 3));
    for (var b = 0; b < PLAY_BARS; b++) game.draw.rect(300 + b * 84, DOT_Y + 130, 60, 18, b < bar ? C.white : (b === bar ? C.gray : C.dark));
  }

  function cellophane() {
    game.draw.rect(0, BAND_TOP[0], W, BAND_TOP[1] - BAND_TOP[0], C.amber, 0.3);
    game.draw.rect(0, BAND_LOW[0], W, BAND_LOW[1] - BAND_LOW[0], C.cyan, 0.3);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 226, C.black);
    dotLine(0, W, 222, 12, C.white, 4);
    label('SCORE ' + score, 40, 62, 38, C.white, 'left');
    label(matched + ' / ' + STEPS, W / 2, 62, 40, C.white);
    for (var m = 0; m < MAX_MISS; m++) game.draw.rect(W - 80 - m * 56, 46, 34, 34, m < MAX_MISS - nM ? C.white : C.dark);
    var progress = Math.max(0, Math.min(1, clock / T(PLAY_BARS * BAR_BEATS)));
    game.draw.rect(40, 150, W - 80, 14, C.dark);
    game.draw.rect(40, 150, (W - 80) * progress, 14, C.white);
    if (combo >= 2) label('COMBO ' + combo, W - 40, 190, 30, C.white, 'right');
  }

  function drawScene(dt) {
    var t = game.time.elapsed;
    drawNight(t);
    drawCranes(t);
    drawBeatDots(t);
    cellophane();
  }

  function drawResult(showTap) {
    var top = H * 0.27;
    game.draw.rect(70, top, W - 140, H * 0.36, C.black, 0.92);
    dotLine(70, W - 70, top, 14, C.white, 6);
    dotLine(70, W - 70, top + H * 0.36 - 6, 14, C.white, 6);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.31, 84, won ? C.amber : C.white);
    label('SCORE ' + score, W / 2, H * 0.365, 54, C.white);
    game.draw.sprite(PRINT, { l: C.white }, W / 2 - 130, H * 0.413, 10, { anchor: 'center' });
    label(matched + ' / ' + STEPS, W / 2 + 20, H * 0.413, 46, C.white);
    label('PERFECT ' + nP + '  GOOD ' + nG + '  MISS ' + nM, W / 2, H * 0.456, 32, C.white);
    label('NICE ' + nNice, W / 2, H * 0.49, 32, C.cyan);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.53, 54, C.amber);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.53, 40, C.white);
    if (!won) label(nearText || 'あと1歩!', W / 2, H * 0.572, 44, C.amber);
    if (showTap && Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.61, 30, C.white);
  }

  // ---- ATTRACT: 実ロジックで、相手が足を上げる間は待ち、翼が開いた次の拍で一緒に踏み出す。1周おきに翼が開く前に押して先走りのMISSを見せる ----
  var demo = { t: 0, n: 0, press: 0, next: 0, early: false };
  var DEMO_CYC = T(6) + 0.7;
  function demoReset() { initRun(true); demo.n++; demo.press = 0; demo.next = 0; demo.early = false; }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) demoReset();
    stepRun(dt);
    if (demo.n % 2 === 0 && !demo.early && clock >= T(3.75)) { demo.early = true; stepTap(); demo.press = 0.14; }
    var e = events[demo.next];
    if (e && !e.feint && demo.next < 3 && clock >= T(e.g) + 0.012) {
      if (!e.done) stepTap();
      demo.press = 0.14; demo.next++;
    }
    if (demo.press > 0) demo.press -= dt;
  }
  function ghostX() {
    var e = events[Math.min(demo.next, events.length - 1)];
    var i = e && !e.feint ? ((e.g % 3) + 3) % 3 : 1;
    return 340 + i * 200;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(dt);
      game.draw.hand(ghostX(), DOT_Y + 10, { press: demo.press > 0, scale: 13 });
      game.draw.rect(0, 0, W, 226, C.black);
      dotLine(0, W, 222, 12, C.white, 4);
      label(GAME_TITLE, W / 2, 86 + Math.sin(t * 3) * 3, 80, C.white);
      label('HI-SCORE ' + game.best, W / 2, 172, 34, C.amber);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.68, 46, C.white);
      else label('TAP TO START', W / 2, H * 0.68, 42, C.amber);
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
        game.feedback.bad(meX(), FEET_Y - 300, { text: 'MISS', shake: 14, volume: 0.5 });
        game.audio.play('se_failure', 0.5);
      }
    } else if (over) {
      outroT -= dt;
      if (outroT <= 0) { state = S.RESULT; endGame(); }
    } else {
      var wasReady = clock < -0.35;
      stepRun(dt);
      if (wasReady && clock >= -0.35) game.audio.play('se_tap', 0.4);
    }

    drawScene(dt);
    drawHud();
    if (clock < 0) {
      game.draw.rect(140, H * 0.36, W - 280, 150, C.black);
      dotLine(140, W - 140, H * 0.36, 14, C.white, 6);
      label(clock < -0.35 ? 'READY?' : 'GO!', W / 2, H * 0.36 + 75, 90, C.white);
    }
    if (over && hitStop <= 0 && outroT < 1.2) drawResult(false);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initRun(true);
    demo.t = 0;
  });
})(game);
