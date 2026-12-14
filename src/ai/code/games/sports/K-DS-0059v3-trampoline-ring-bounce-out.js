// K-DS-0059v3-trampoline-ring-bounce-out.js
// トランポリンの円押し出し — コーチの本物の笛の拍から弾み出し、左右の足で拍ごとに踏み込んでトランポリンの波を重ね、相手の子を描かれた円の外へ弾き出す。拍の型が途中で行進→ワルツ→ギャロップ→行進と切り替わる
// 操作: 画面の左半分=左足、右半分=右足で踏み込む(押した瞬間で判定)。踏み込みは左右交互で、次に踏む足のパッドに輪が縮んで重なり、自分の子は次の踏み込みの拍に着地する放物線で跳ねる。前奏のコーチは1拍目に手を半分上げて短く鳴らす(フェイント)、本物は小節の頭に長い笛と旗。本物の拍から踏み込みが始まる。拍の頭からのずれでPERFECT(1歩)/GOOD(半歩強)だけ相手が外へずれる。足違い・拍ずれ・踏み漏らしはMISSで自分が1歩押し戻され、拍の無い所の空踏みは半歩戻る。相手が深くしゃがんで足元が光った次の拍(0.5秒前に低い唸りで予告)は大踏み込みで、合わせれば返せるが外すと2歩戻る。拍の型が変わる1拍前にコーチが二音の笛を吹き、上の型の表示が点滅して床の縁の色が変わる
// 終わり: 相手を円の外まで弾き出せばCLEAR(判定点+連続+大踏み込み返し+残り拍)。自分が円の端まで4歩押し戻されるか、曲(120BPM・36拍・18秒)が終わっても弾き出せなければGAME OVER
// @mechanic: push_out
// @theme: gym_trampoline_ring_bounce_out
// 世界観: 体操クラブの大きなトランポリンの上で、子どもが向かいの子と並んで弾み、拍ごとの踏み込みで起こした波で相手を床に描かれた円の外へ弾き出し、厚いマットへ転がす遊び
// 残るもの: 正誤(CLEAR/GAME OVER/TIME UP) + スコア・押し出した歩数・PERFECT/GOOD/MISS数・大踏み込み返し数・最大連続
// スタイル: 90s HANDHELD COLOR
// @art-direction: water
var STYLE = { bg: ['#c9c2a0', '#a9b39a'], main: ['#3c4a5a', '#6f9a8d', '#e7dcb8'], accent: ['#c8735a', '#d6b04c'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s HANDHELD COLOR: 日焼けした液晶のような低彩度の少色。太く単純な形、描き込みは少なく
  var CRM = STYLE.bg[0], SAGE = STYLE.bg[1];
  var INK = STYLE.main[0], TEAL = STYLE.main[1], LIT = STYLE.main[2];
  var SAL = STYLE.accent[0], MUS = STYLE.accent[1];

  var GAME_TITLE = 'BOUNCE OUT';
  var BPM = 120;
  var SPB = 60 / BPM;              // 1拍 0.5秒
  var LEAD = 0.05;
  var PERFECT_W = 0.05, GOOD_W = 0.11, OFF_W = 0.2;
  var READY_T = 0.8;
  var TIME_LIMIT = 18;             // 前奏4拍 + 行進8拍 + ワルツ12拍 + ギャロップ8拍 + 行進4拍 = 36拍
  var NEED = 18;                   // 相手を円の外へ出すのに要る歩数
  var LOSE = -4;                   // 自分が円の端に着く歩数
  var CX = W / 2, BED_Y = 960;
  var RING_RX = 320, RING_RY = 126;

  // 拍の型(メドレー)。pat = 小節内で踏み込む拍
  var SONG = [
    { meter: 4, bars: 1, pat: [], col: SAGE },
    { meter: 4, bars: 2, pat: [0, 1, 2, 3], col: TEAL },
    { meter: 3, bars: 4, pat: [0, 1], col: SAL },
    { meter: 4, bars: 2, pat: [0, 0.5, 2, 2.5], col: MUS },
    { meter: 4, bars: 1, pat: [0, 1, 2, 3], col: TEAL }
  ];
  var BIG = { 5: true, 13: true, 22: true, 26: true };
  var DEMO_SONG = [
    { meter: 4, bars: 1, pat: [], col: SAGE },
    { meter: 4, bars: 1, pat: [0, 1, 2, 3], col: TEAL },
    { meter: 3, bars: 2, pat: [0, 1], col: SAL }
  ];
  var DEMO_BIG = { 5: true };
  var DEMO_FAIL = 6;               // デモは7回目の踏み込みで足を間違える
  var FEINT_BEAT = 1;              // 前奏の1拍目(2拍目)にフェイント

  // ---- スプライト(太く単純な形) ----
  var KID_AIR = [
    '.f......f.',
    '.f.hhhh.f.',
    '.fhhhhhhf.',
    '.ffeffeff.',
    '..ffffff..',
    '...fmmf...',
    '..tttttt..',
    '..tttttt..',
    '..tttttt..',
    '...tttt...',
    '...f..f...',
    '...f..f...',
    '..ff..ff..'
  ];
  var KID_LAND = [
    '..........',
    '...hhhh...',
    '..hhhhhh..',
    '..heffeh..',
    '..ffffff..',
    '...fmmf...',
    '.ftttttf..',
    'f.tttttt.f',
    '..tttttt..',
    '...tttt...',
    '..ff..ff..',
    '.ff....ff.',
    '.ff....ff.'
  ];
  var KID_SQUAT = [
    '..........',
    '..........',
    '..........',
    '...hhhh...',
    '..hhhhhh..',
    '..heffeh..',
    '..ffmmff..',
    'fftttttff.',
    '..tttttt..',
    '..tttttt..',
    '.ff....ff.',
    'ff......ff',
    'ff......ff'
  ];
  var ME_PAL = { h: INK, f: '#e9c7a2', e: INK, m: SAL, t: TEAL };
  var OPP_PAL = { h: '#7a4a32', f: '#e9c7a2', e: INK, m: INK, t: SAL };
  var COACH_A = [
    '..hhh...',
    '.hhhhh..',
    '.feffe..',
    '..fff...',
    '.jjjjj..',
    'fjjjjjf.',
    'f.jjj.f.',
    '..jjj...',
    '..k.k...',
    '..k.k...',
    '.kk.kk..'
  ];
  var COACH_UP = [
    '..hhh..f',
    '.hhhhh.f',
    '.feffe.f',
    '..fffwf.',
    '.jjjjjf.',
    'fjjjjj..',
    'f.jjj...',
    '..jjj...',
    '..k.k...',
    '..k.k...',
    '.kk.kk..'
  ];
  var COACH_PAL = { h: INK, f: '#e9c7a2', e: INK, j: MUS, k: INK, w: LIT };
  var FOOT = ['.ff.', 'ffff', 'ffff', '.ff.', '.ff.', 'ff..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, notes, endBeat, running, songT, schedB, beatN, readyT, realT, hitStop;
  var score, combo, maxCombo, perfects, goods, misses, blocks, pos, posVis, maxPos;
  var over, won, timeUp, outroT, prevBest, failFx, padT, dipT, coachT, coachKind, announce, half, flyT;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function buildSong() {
    var song = demoMode ? DEMO_SONG : SONG;
    var big = demoMode ? DEMO_BIG : BIG;
    bars = []; notes = [];
    var b0 = 0;
    for (var s = 0; s < song.length; s++) {
      var sec = song[s];
      for (var k = 0; k < sec.bars; k++) {
        bars.push({ b0: b0, meter: sec.meter, sec: s, first: k === 0 });
        for (var p = 0; p < sec.pat.length; p++) {
          var n = notes.length;
          notes.push({ t: (b0 + sec.pat[p]) * SPB, foot: n % 2, big: !!big[n], idx: n, res: '', sec: s, warned: false });
        }
        b0 += sec.meter;
      }
    }
    endBeat = b0;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong();
    running = demoMode; songT = 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; blocks = 0;
    pos = 0; posVis = 0; maxPos = 0;
    over = false; won = false; timeUp = false; outroT = 0; prevBest = game.best;
    failFx = null; padT = [0, 0]; dipT = 0; coachT = 0; coachKind = ''; announce = null; half = false; flyT = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function songOf() { return demoMode ? DEMO_SONG : SONG; }
  function barAt(b) {
    for (var i = bars.length - 1; i >= 0; i--) if (b >= bars[i].b0) return bars[i];
    return bars[0];
  }

  // ---- 伴奏(オリジナル・Fメジャー)。行進=1・3拍に低音 / ワルツ=ズン・チャッ・チャッ / ギャロップ=タタッ・タタッ ----
  var MARCH = ['F4', 'A4', 'C5', 'A4', 'G4', 'B4', 'D5', 'C5'];
  var WALTZ = ['C5', 'A4', 'A4', 'D5', 'B4', 'B4'];
  var GALLOP = ['F5', 'E5', 'C5', 'D5'];
  function playBeat(b) {
    if (demoMode) return;
    var bar = barAt(b), ib = b - bar.b0, sec = bar.sec;
    var meter = bar.meter, style = songOf()[sec];
    if (sec === 0) {
      game.audio.tone(ib === 0 ? 1320 : 990, 0.05, { wave: 'triangle', volume: 0.06 });
      return;
    }
    if (meter === 3) {
      game.audio.melody([[WALTZ[(ib + (bar.b0 % 2) * 3) % 6], 1]], { tempo: BPM, wave: 'triangle', volume: 0.06, bass: [[ib === 0 ? 'F2' : 'C3', 1]], bassWave: 'triangle', bassVolume: ib === 0 ? 0.16 : 0.06 });
    } else if (style.pat.length === 4 && style.pat[1] === 0.5) {
      var g = GALLOP[ib];
      game.audio.melody([[g, 0.25], [g, 0.25], ['R', 0.5]], { tempo: BPM, wave: 'square', volume: 0.025, bass: [['F2', 0.25], ['C3', 0.25], ['R', 0.5]], bassWave: 'triangle', bassVolume: 0.14 });
    } else {
      game.audio.melody([[MARCH[(b % 8)], 0.5], ['R', 0.5]], { tempo: BPM, wave: 'square', volume: 0.024, bass: [[ib % 2 === 0 ? 'F2' : 'C3', 0.5], ['R', 0.5]], bassWave: 'triangle', bassVolume: ib % 2 === 0 ? 0.15 : 0.08 });
      if (ib % 2 === 1) game.audio.melody([[2600, 0.06], ['R', 0.94]], { tempo: BPM, wave: 'square', volume: 0.02 });
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < endBeat && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < endBeat && songT >= (beatN + 1) * SPB) {
      beatN++;
      onBeat(beatN);
    }
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.res) continue;
      if (n.big && !n.warned && songT >= n.t - SPB) {
        n.warned = true;
        sfx(110, 0.45, { wave: 'sawtooth', volume: 0.05, slide: 90 });
      }
      if (songT > n.t + GOOD_W + 0.02) { missNote(n, 'pass'); if (over || hitStop > 0) return; }
    }
    if (songT >= endBeat * SPB + 0.1) {
      running = false;
      if (!demoMode && !over) { timeUp = true; finish(false); }
    }
  }

  function onBeat(b) {
    var bar = barAt(b), ib = b - bar.b0;
    // 前奏: フェイント(手を半分・短い笛)と本物(小節の頭・長い笛と旗)
    if (bar.sec === 0 && ib === FEINT_BEAT) { coachT = 0.3; coachKind = 'half'; sfx(1900, 0.07, { wave: 'square', volume: 0.05 }); }
    if (bar.sec === 1 && bar.first && ib === 0) { coachT = 0.6; coachKind = 'up'; sfx(2100, 0.38, { wave: 'square', volume: 0.06 }); }
    // 拍の型が変わる1拍前: 二音の笛+次の型の表示
    var nb = barAt(b + 1);
    if (b + 1 < endBeat && nb.first && nb.b0 === b + 1 && nb.sec > 1) {
      announce = { sec: nb.sec, t: SPB * 1.2 };
      coachT = 0.4; coachKind = 'up';
      sfx(1760, 0.1, { wave: 'square', volume: 0.05 });
      sfx(2350, 0.12, { wave: 'square', volume: 0.04 });
      if (!demoMode) game.audio.play('se_powerup', 0.3);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function stomp(foot) {
    if (!running || hitStop > 0 || over) return;
    padT[foot] = 0.16;
    var best = null, bd = 99;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.res) continue;
      var d = Math.abs(songT - n.t);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best || bd > OFF_W) {
      if (songT < notes[0].t - OFF_W) { falseStart(); return; }
      // 拍の無い空踏み: 半歩戻る
      pos -= 0.5; combo = 0; dipT = 0.12;
      if (!demoMode) game.feedback.bad(foot ? 800 : 280, 1640, { text: null, shake: 3, volume: 0.1, flashColor: CRM });
      checkLose();
      return;
    }
    if (bd > GOOD_W || best.foot !== foot) { missNote(best, best.foot !== foot ? 'foot' : 'off'); return; }
    hitNote(best, songT - best.t);
  }

  function hitNote(n, d) {
    var w = Math.abs(d) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    n.res = w;
    var step = w === 'PERFECT' ? 1 : 0.6;
    pos += step; if (pos > maxPos) maxPos = pos;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += (w === 'PERFECT' ? 100 : 60) + Math.min(combo, 10) * 10;
    if (n.big) { blocks++; score += 100; }
    dipT = 0.18;
    var x = CX - 95 + offOf(pos);
    var col = w === 'PERFECT' ? MUS : LIT;
    if (demoMode) game.fx.popup(n.big ? 'NICE' : w, x, BED_Y - 300, { color: col, size: 48 });
    else game.feedback.good(x, BED_Y - 300, { text: n.big ? 'NICE' : w, color: col, size: w === 'PERFECT' ? 54 : 44, count: 10, volume: 0.1 });
    game.fx.burst(x, BED_Y, { color: n.big ? SAL : TEAL, count: n.big ? 16 : 8, speed: 260 });
    sfx(n.foot ? 330 : 294, 0.08, { wave: 'triangle', volume: 0.12, slide: -60 });
    sfx(880 + Math.min(combo, 12) * 40, 0.05, { wave: 'square', volume: 0.035 });
    if (!demoMode && !half && pos >= NEED / 2) {
      half = true;
      game.audio.play('se_milestone', 0.55);
      game.fx.popup('NICE', CX, 560, { color: MUS, size: 90 });
    }
    if (!demoMode && pos >= NEED) finish(true);
  }

  function missNote(n, why) {
    n.res = 'miss';
    misses++; combo = 0;
    pos -= n.big ? 2 : 1;
    hitStop = 0.42;
    failFx = { t: 0.42 };
    var x = CX - 95 + offOf(pos);
    sfx(140, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -50 });
    if (demoMode) { game.fx.popup('MISS', x, BED_Y - 300, { color: SAL, size: 56 }); game.fx.shake(4, 0.2); }
    else game.feedback.bad(x, BED_Y - 300, { text: 'MISS', shake: 10, flashColor: LIT });
    checkLose();
  }

  function falseStart() {
    misses++; combo = 0; pos -= 1;
    hitStop = 0.42; failFx = { t: 0.42 };
    coachT = 0.8; coachKind = 'half';
    sfx(140, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -50 });
    if (demoMode) game.fx.popup('MISS', CX - 95, BED_Y - 300, { color: SAL, size: 56 });
    else game.feedback.bad(CX - 95, BED_Y - 300, { text: 'MISS', shake: 10, flashColor: LIT });
    checkLose();
  }

  function checkLose() {
    if (!demoMode && !over && pos <= LOSE) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.3; running = false; flyT = 0;
    if (ok) {
      var left = 0;
      for (var i = 0; i < notes.length; i++) if (!notes[i].res) left++;
      score += left * 20 + Math.max(0, 6 - misses) * 50;
      game.audio.play('se_success', 0.55);
      for (var k = 0; k < 7; k++) game.fx.burst(120 + k * 140, 460 + (k % 3) * 160, { color: [MUS, TEAL, SAL][k % 3], count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (failFx) failFx.t = hitStop;
      if (hitStop <= 0) failFx = null;
      return;
    }
    stepPlay(dt);
  }

  // 押し合いの位置: 相手側は細かく(18歩で円の外)、自分側は大きく(4歩で円の端)
  function offOf(p) { return p >= 0 ? p * ((RING_RX - 80) / NEED) : p * ((RING_RX - 80) / -LOSE); }

  // 自分の子の跳ね: 前の踏み込みから次の踏み込みまで放物線を描き、踏み込みの拍に着地する
  function bounceY() {
    var prev = -1, next = -1;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].t <= songT) prev = notes[i].t;
      else { next = notes[i].t; break; }
    }
    if (next < 0) return 0;
    if (prev < 0) {
      // 前奏: 本物の合図までは小さく膝で弾むだけ
      var pb = (songT / SPB) % 1;
      return -Math.sin(pb * Math.PI) * 14;
    }
    var gap = next - prev, p = (songT - prev) / gap;
    return -4 * p * (1 - p) * clamp(gap / SPB, 0.4, 1.6) * 180;
  }
  function nextNote() {
    for (var i = 0; i < notes.length; i++) if (!notes[i].res && notes[i].t > songT - GOOD_W) return notes[i];
    return null;
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var foot = x < CX ? 0 : 1;
    game.audio.tone(foot ? 240 : 200, 0.05, { wave: 'triangle', volume: 0.06 });
    stomp(foot);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: INK, bold: true, align: align || 'center' });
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
  function ring(cx, cy, rx, ry, col, lw) {
    var n = 36;
    for (var i = 0; i < n; i++) {
      var a1 = i / n * Math.PI * 2, a2 = (i + 1) / n * Math.PI * 2;
      game.draw.line(cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry, cx + Math.cos(a2) * rx, cy + Math.sin(a2) * ry, col, lw);
    }
  }

  function curSecCol() {
    if (songT < 0) return SAGE;
    var bar = barAt(Math.max(0, Math.floor(songT / SPB)));
    return songOf()[bar.sec].col;
  }

  function drawGym() {
    game.draw.gradient(230, 1440, [[0, SAGE], [0.55, CRM], [1, CRM]]);
    // 壁のクッション(太い板を並べるだけ)
    for (var i = 0; i < 6; i++) {
      game.draw.rect(20 + i * 178, 290, 160, 380, LIT, 0.55);
      game.draw.rect(20 + i * 178, 290, 160, 12, TEAL, 0.5);
    }
    // 窓と旗飾り(低密度)
    game.draw.rect(380, 320, 320, 120, '#dfe6d2');
    game.draw.rect(536, 320, 8, 120, SAGE);
    for (var f = 0; f < 8; f++) {
      var fx = 60 + f * 135;
      game.draw.rect(fx, 250, 40, 34, [SAL, MUS, TEAL][f % 3], 0.85);
    }
    // 床と周りの厚いマット(縁の色が拍の型で変わる)
    game.draw.rect(0, 700, W, 740, '#b8b08c');
    var col = curSecCol();
    game.draw.rect(0, 1250, W, 190, col, 0.85);
    game.draw.rect(0, 1250, W, 10, INK, 0.5);
    for (var m = 0; m < 5; m++) game.draw.rect(m * 216, 1250, 6, 190, INK, 0.25);
  }

  function drawTrampoline() {
    var t = game.time.elapsed;
    var col = curSecCol();
    // 脚と枠
    for (var l = 0; l < 4; l++) game.draw.rect(CX - 380 + l * 250, BED_Y + 120, 22, 100, INK);
    ellipse(CX, BED_Y + 18, 470, 196, INK);
    ellipse(CX, BED_Y + 8, 456, 186, col);
    // ばね
    for (var s = 0; s < 28; s++) {
      var a = s / 28 * Math.PI * 2;
      game.draw.line(CX + Math.cos(a) * 452, BED_Y + Math.sin(a) * 182, CX + Math.cos(a) * 420, BED_Y + Math.sin(a) * 160, LIT, 4);
    }
    // 布(踏み込んだ所が沈む)
    ellipse(CX, BED_Y, 420, 162, INK);
    var dip = dipT > 0 ? dipT / 0.18 : 0;
    var meX = CX - 95 + offOf(posVis);
    ellipse(meX, BED_Y + 10, 150 + dip * 60, 40 + dip * 16, '#2c3744', 0.9);
    // 描かれた円
    ring(CX, BED_Y, RING_RX, RING_RY, LIT, 8);
    ring(CX, BED_Y, 40, 16, LIT, 4);
    // 円の外の目印(相手が越えると勝ち)
    var ox = CX + RING_RX;
    game.draw.rect(ox - 6, BED_Y - 20, 12, 40, MUS);
    game.draw.rect(CX - RING_RX - 6, BED_Y - 20, 12, 40, SAL);
    // 波紋(拍の頭で広がる)
    var bp = songT / SPB, fr = bp - Math.floor(bp);
    if (running && songT > 0) ring(meX, BED_Y, 60 + fr * 220, 22 + fr * 80, LIT, 3);
    return t;
  }

  function drawKids() {
    var by = bounceY();
    var meX = CX - 95 + offOf(posVis), opX = CX + 95 + offOf(posVis);
    var nn = nextNote();
    var bigSoon = nn && nn.big && songT >= nn.t - SPB && !nn.res;
    var white = failFx && failFx.t > 0;
    // 相手(大踏み込みの前は深くしゃがみ、足元が光る)
    var oy = BED_Y - 74 + (bigSoon ? 0 : by * 0.85);
    var oxx = opX;
    if (over && won) {
      // 弾き出された相手は円の外のマットへ転がる(柔らかいマットで笑って起き上がる)
      flyT += game.time.delta;
      var fp = Math.min(1, flyT / 0.9);
      oxx = opX + fp * 300;
      oy = (BED_Y - 74) + (1250 - (BED_Y - 74)) * fp - Math.sin(fp * Math.PI) * 300;
    }
    if (bigSoon) {
      var fl = Math.floor(game.time.elapsed * 12) % 2;
      ellipse(opX, BED_Y + 6, 90, 24, SAL, fl ? 0.9 : 0.5);
    }
    ellipse(oxx, BED_Y + 8, 50, 14, INK, 0.35);
    var oart = bigSoon ? KID_SQUAT : (by > -30 ? KID_LAND : KID_AIR);
    game.draw.sprite(oart, OPP_PAL, oxx, oy, 12, { anchor: 'center', flipX: true });
    // 自分
    var my = BED_Y - 74 + by;
    var mxx = meX;
    if (over && !won && !timeUp) {
      flyT += game.time.delta;
      var mp = Math.min(1, flyT / 0.9);
      mxx = meX - mp * 260;
      my = my + (1250 - my) * mp - Math.sin(mp * Math.PI) * 260;
    }
    ellipse(mxx, BED_Y + 8, 50, 14, INK, 0.35);
    var art = by > -30 ? KID_LAND : KID_AIR;
    if (white) {
      var sc = 12 * (1.2 + (0.42 - failFx.t) * 0.7);
      game.draw.sprite(art, { h: '#ffffff', f: '#ffffff', e: '#ffffff', m: '#ffffff', t: '#ffffff' }, mxx, my, sc, { anchor: 'center' });
    } else {
      game.draw.sprite(art, ME_PAL, mxx, my, 12, { anchor: 'center' });
    }
  }

  function drawCoach() {
    var up = coachT > 0 && coachKind === 'up';
    var halfUp = coachT > 0 && coachKind === 'half';
    var bob = halfUp ? Math.sin(game.time.elapsed * 30) * 3 : 0;
    game.draw.sprite(up || halfUp ? COACH_UP : COACH_A, COACH_PAL, 120, 760 + bob, 12, { anchor: 'center' });
    if (up) {
      game.draw.rect(160, 600, 8, 90, INK);
      game.draw.rect(168, 600, 70, 46, MUS);
    } else if (halfUp) {
      game.draw.rect(170, 680, 50, 30, MUS, 0.7);
    }
    // 笛の音の輪
    if (coachT > 0) ring(150, 720, 30 + (0.6 - coachT) * 80, 22 + (0.6 - coachT) * 50, up ? MUS : LIT, 4);
  }

  // 拍の型が変わる予告: 中央に次の型の印(点の並び)を大きく出す
  function drawPatternIcon(sec, cx, cy, sc, a) {
    var song = songOf(), st = song[sec];
    if (!st || !st.pat.length) return;
    var meter = st.meter, w = meter * 60 * sc;
    for (var b = 0; b < meter; b++) {
      var x = cx - w / 2 + (b + 0.5) * 60 * sc;
      game.draw.rect(x - 4 * sc, cy + 26 * sc, 8 * sc, 8 * sc, INK, a);
    }
    for (var p = 0; p < st.pat.length; p++) {
      var px = cx - w / 2 + (st.pat[p] + 0.5) * 60 * sc;
      game.draw.circle(px, cy, 16 * sc, st.col, a);
      game.draw.circle(px, cy, 16 * sc, INK, a * 0.25);
      game.draw.circle(px, cy, 11 * sc, st.col, a);
    }
  }

  // 親指ゾーン: 左足・右足のパッド。次に踏む足に輪が縮み、踏み込みの拍で重なる
  function drawPads() {
    game.draw.rect(0, 1440, W, H - 1440, SAGE);
    game.draw.rect(0, 1440, W, 8, INK);
    var nn = nextNote();
    for (var f = 0; f < 2; f++) {
      var x0 = f * 540 + 24, cx = f * 540 + 270, cy = 1680;
      var lit = padT[f] > 0;
      game.draw.rect(x0, 1470, 492, 420, lit ? LIT : CRM);
      game.draw.rect(x0, 1470, 492, 10, INK, 0.6);
      game.draw.rect(x0, 1880, 492, 10, INK, 0.6);
      game.draw.sprite(FOOT, { f: f ? SAL : TEAL }, cx, cy, 26, { anchor: 'center', flipX: f === 1 });
      if (nn && running && nn.foot === f) {
        var pr = (nn.t - songT) / SPB;
        if (pr <= 1.2) {
          var r = 110 + clamp(pr, 0, 1.2) * 110;
          ring(cx, cy, r, r, nn.big ? SAL : INK, 8);
        }
      }
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, CRM);
    game.draw.rect(0, 222, W, 8, INK);
    label('SCORE ' + score, 44, 70, 44, INK, 'left');
    label('BEST ' + prevBest, 44, 122, 28, TEAL, 'left');
    // 押し合いメーター(左=自分が出る、右=相手を出す)
    var mx = W - 470, mw = 420, my = 52;
    game.draw.rect(mx, my, mw, 30, SAGE);
    var zero = mx + mw * (-LOSE / (NEED - LOSE));
    game.draw.rect(mx, my, zero - mx, 30, SAL, 0.5);
    var px = mx + mw * clamp((posVis - LOSE) / (NEED - LOSE), 0, 1);
    game.draw.rect(zero, my, Math.max(0, px - zero), 30, TEAL);
    game.draw.rect(px - 5, my - 10, 10, 50, INK);
    game.draw.rect(mx + mw - 6, my - 10, 6, 50, MUS);
    label(Math.max(0, Math.ceil(NEED - pos)) + '', W - 40, 130, 32, INK, 'right');
    // 拍ランプ: 今の小節の拍(拍子の数だけ)。踏む拍は丸
    if (songT >= 0) {
      var b = Math.max(0, Math.floor(songT / SPB));
      var bar = barAt(Math.min(b, endBeat - 1));
      var st = songOf()[bar.sec];
      var ib = b - bar.b0;
      var fl = announce && announce.t > 0 && Math.floor(game.time.elapsed * 10) % 2 === 0;
      var shown = fl ? songOf()[announce.sec] : st;
      for (var k = 0; k < shown.meter; k++) {
        var lx = 330 + k * 120, on = !fl && k === ib && running;
        game.draw.rect(lx - 10, 186, 20, 20, on ? INK : SAGE);
      }
      for (var p = 0; p < shown.pat.length; p++) {
        var cxp = 330 + shown.pat[p] * 120;
        game.draw.circle(cxp, 160, 14, shown.col);
      }
    }
    if (combo >= 2) label(combo + ' COMBO', W - 44, 196, 28, TEAL, 'right');
  }

  function drawScene() {
    drawGym();
    drawCoach();
    drawTrampoline();
    drawKids();
    if (announce && announce.t > 0) {
      game.draw.rect(CX - 220, 470, 440, 130, CRM, 0.85);
      game.draw.rect(CX - 220, 470, 440, 8, INK);
      drawPatternIcon(announce.sec, CX, 520, 1.3, 1);
    }
    drawPads();
  }

  function drawResult(t) {
    var y0 = H * 0.25, hh = H * 0.37;
    game.draw.rect(70, y0, W - 140, hh, CRM, 0.95);
    game.draw.rect(70, y0, W - 140, 10, INK);
    game.draw.rect(70, y0 + hh - 10, W - 140, 10, INK);
    label(won ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.3, 90, won ? TEAL : SAL);
    label('SCORE ' + score, W / 2, H * 0.36, 56, INK);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 32, INK);
    label(Math.floor(maxPos) + ' / ' + NEED, W / 2, H * 0.45, 50, TEAL);
    label('COMBO ' + maxCombo + '   NICE ' + blocks, W / 2, H * 0.49, 36, SAL);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.54, 56, Math.floor(t * 6) % 2 ? MUS : TEAL);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 40, TEAL);
    if (!won) label('あと' + Math.max(1, Math.ceil(NEED - pos)) + '歩', W / 2, H * 0.215, 56, SAL);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 34, INK);
  }

  // ---- ATTRACT: 実ロジックで本物の笛から左右交互に踏み込む。行進→ワルツに切り替わり、7回目は足を間違える ----
  var demo = { t: 0, press: [0, 0] };
  var DEMO_LEN = 14 * SPB + 1.5;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = [0, 0]; }
    for (var f = 0; f < 2; f++) if (demo.press[f] > 0) demo.press[f] -= dt;
    tickWorld(dt);
    if (!running || hitStop > 0) return;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.res || n.demoDone) continue;
      if (songT >= n.t - 0.012) {
        n.demoDone = true;
        var foot = n.idx === DEMO_FAIL ? 1 - n.foot : n.foot;
        stomp(foot);
        demo.press[foot] = 0.16;
      }
      break;
    }
  }

  function tickFx(dt) {
    if (padT[0] > 0) padT[0] -= dt;
    if (padT[1] > 0) padT[1] -= dt;
    if (dipT > 0) dipT -= dt;
    if (coachT > 0) coachT -= dt;
    if (announce && announce.t > 0) announce.t -= dt;
    posVis += (pos - posVis) * Math.min(1, dt * 10);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    tickFx(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      for (var hs = 0; hs < 2; hs++) {
        var pr = demo.press[hs] > 0;
        game.draw.hand(hs * 540 + 300, (pr ? 1720 : 1670) + Math.sin(t * 3 + hs) * 6, { press: pr, scale: 13 });
      }
      game.draw.rect(0, 0, W, 230, CRM);
      game.draw.rect(0, 222, W, 8, INK);
      label(GAME_TITLE, W / 2, 104 + Math.sin(t * 3) * 4, 90, TEAL);
      label('HI-SCORE ' + game.best, W / 2, 186, 34, SAL);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.962, 44, INK);
      else label('TAP TO START', W / 2, H * 0.962, 40, SAL);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    if (over) {
      outroT -= dt;
      if (hitStop > 0) { hitStop -= dt; if (failFx) failFx.t = hitStop; if (hitStop <= 0) failFx = null; }
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, pushed: Math.floor(maxPos), perfect: perfects, good: goods, miss: misses, blocks: blocks, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 3) { timeUp = true; finish(false); }
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.4, W, 170, CRM, 0.9);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4 + 92, 108, TEAL);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.45, 100, won ? TEAL : SAL);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
