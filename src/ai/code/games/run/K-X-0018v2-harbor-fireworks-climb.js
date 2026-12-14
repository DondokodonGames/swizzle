// K-X-0018v2-harbor-fireworks-climb.js
// 花火の楽隊のぼり — 曲の拍ごとに夜空で開く花火の傘を、開く拍の頭にその向きへ指をはじいて踏み、港の空を月まで登る。拍型が 行進 → ワルツ → ポルカ → 行進 と途中で切り替わる
// 操作: 画面のどこかを押して指を左上・真上・右上のどれかへスッとはじく(一定の長さを越えた瞬間で判定)と、楽団員がその向きの花火の傘へ跳び移る。花火玉は開く2拍前に港から打ち上がり(ひゅうと鳴る)、軌跡の先の点線の輪が今の足場から見て左上・真上・右上のどこで開くかを示す。開く拍の頭にその向きへはじけばPERFECT/GOOD。向き違い・拍外れ・見送りはMISS(傘のふちにしがみついてよじ登り、勲章が1つ減る)。下の矢印盤は次に開く向きが0.6秒前から光る。押すだけ・下へはじくだけでは跳ばない。拍型が変わる1小節前に小太鼓のロールが鳴り、上の拍札が次の拍型(点4つ=行進/3つ=ワルツ/2つ=ポルカ)と交互に点滅し、変わる瞬間に夜空の色が変わる。行進は左右のジグザグ、ワルツは右上・真上・左上の弧、ポルカは真上2つ+斜め1つの駆け上がり
// 終わり: 前奏1小節+11小節(112BPM・約20秒・花火37発)を登り切って月の前の大花火に乗ればCLEAR(判定点+連続+残りの勲章)。MISS 5回で勲章が尽きて港へ落ちてGAME OVER
// @mechanic: camera_climb
// @theme: harbor_fireworks_band_climb
// 世界観: 港町の花火大会の夜、祭りの楽隊でいちばん小さなホルン吹きが、曲の拍ごとに夜空で開く花火の傘を足場に跳び移り、拍型の変わるメドレーに乗って港の空を月まで登っていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・登った段数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 90s PRE-RENDER
// @art-direction: light
var STYLE = { bg: ['#060a1c', '#1a1430'], main: ['#c8a050', '#8aa0b8', '#ff7aa8'], accent: ['#6ae0ff', '#fff4d0'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s PRE-RENDER: 暗め・金属質。背景は動かない1枚絵として描き込み、粒状ノイズ(薄い1px矩形)と金属のハイライト。キャラだけドットで動かす
  var NAVY = STYLE.bg[0], PLUM = STYLE.bg[1];
  var BRASS = STYLE.main[0], STEEL = STYLE.main[1], ROSE = STYLE.main[2];
  var CYAN = STYLE.accent[0], CREAM = STYLE.accent[1];
  var RED = '#ff4060', DIM = '#3a3e58', INK = '#04050c', SMOKE = '#6a6c80';

  var GAME_TITLE = 'SKY MARCH';
  var BPM = 112;
  var SPB = 60 / BPM;          // 1拍 約0.536秒
  var E8 = SPB / 2;            // 8分 約0.268秒
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, OFF_W = 0.17;
  var FLICK_PX = 60;
  var READY_T = 0.8;
  var TIME_LIMIT = 20;         // 74コマ(8分) × 0.268秒 ≒ 19.8秒。放置でも READY 0.8 + 20 + 余韻 2.4 ≒ 23秒で終わる
  var MISS_MAX = 5;
  var STEP_H = 150, DX = 210;
  var LAUNCH = 4 * E8;         // 花火玉は開く2拍前に打ち上がる
  var JUMP_T = 0.2;
  var MUS_SY = H * 0.62;       // 楽団員の画面上の立ち位置
  var PAD_X = 540, PAD_Y = 1720;

  // 拍型: len = 1小節の8分コマ数、at = 花火が開くコマ
  var SEC = {
    I: { len: 8, at: [] },
    M: { len: 8, at: [0, 2, 4, 6] },
    W: { len: 6, at: [0, 2, 4] },
    P: { len: 4, at: [0, 1, 2] }
  };
  var SEC_OF = { I: 'M', M: 'M', W: 'W', P: 'P' };
  var SEC_COL = { M: BRASS, W: ROSE, P: CYAN };
  var SEC_DOTS = { M: 4, W: 3, P: 2 };
  var SKY_TINT = { M: '#3a2410', W: '#3a1030', P: '#0a2a40' };
  var PLAN = ['I', 'M', 'M', 'W', 'W', 'W', 'P', 'P', 'P', 'P', 'M', 'M'];
  var DEMO_PLAN = ['M', 'W', 'P'];
  var DEMO_FAIL = 5;           // デモ: ワルツの真上に開く花火で左上へはじいてしまいMISS

  // ---- 伴奏(オリジナル、ハ長調の吹奏楽風)。小節ごとの旋律(8分コマ単位) ----
  var MEL = [
    ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R'],
    ['G4', 'R', 'C5', 'R', 'E5', 'D5', 'C5', 'R'],
    ['A4', 'R', 'D5', 'R', 'F5', 'E5', 'D5', 'R'],
    ['E5', 'R', 'G5', 'R', 'G5', 'R'],
    ['F5', 'R', 'A5', 'R', 'A5', 'R'],
    ['G5', 'R', 'F5', 'R', 'E5', 'D5'],
    ['C5', 'D5', 'E5', 'R'],
    ['D5', 'E5', 'F5', 'R'],
    ['E5', 'F5', 'G5', 'R'],
    ['G5', 'A5', 'B5', 'R'],
    ['C6', 'R', 'G5', 'R', 'E5', 'G5', 'C6', 'R'],
    ['A5', 'G5', 'F5', 'D5', 'B4', 'D5', 'C5', 'R']
  ];
  var ROOT = ['C3', 'C3', 'F2', 'C3', 'F2', 'G2', 'C3', 'D3', 'E3', 'G2', 'C3', 'G2'];
  var FIFTH = ['G2', 'G2', 'C3', 'G2', 'C3', 'D3', 'G2', 'A2', 'B2', 'D3', 'G2', 'D3'];
  var STAB = ['E4', 'E4', 'A4', 'E4', 'A4', 'B4', 'E4', 'F#4', 'G#4', 'B4', 'E4', 'B4'];

  // ---- スプライト(シャコー帽に羽根飾り、小さなホルンを抱えた楽団員) ----
  var MUS_A = [
    '.....pp.....',
    '....pp......',
    '....hhhh....',
    '....hGhh....',
    '....hhhh....',
    '...gggggg...',
    '....ssss....',
    '....eses....',
    '....ssss....',
    '...rrrrrr...',
    '..srgrrgGG..',
    '...rrrrrrGg.',
    '...rgrrgr...',
    '...wwwwww...',
    '...ww..ww...',
    '...kk..kk...'
  ];
  var MUS_B = [
    '............',
    '......pp....',
    '....pphh....',
    '....hGhh....',
    '....hhhh....',
    '...gggggg...',
    '....ssss....',
    '....eses....',
    '....ssss....',
    '...rrrrrr...',
    '..srgrrgGG..',
    '...rrrrrrGg.',
    '...rgrrgr...',
    '...wwwwww...',
    '..ww....ww..',
    '..kk....kk..'
  ];
  var MUS_JUMP = [
    '..s..pp..GG.',
    '..s.pp...Gg.',
    '..shhhh..s..',
    '..shGhh..s..',
    '..shhhh..s..',
    '..sgggggs...',
    '...rssssr...',
    '....eses....',
    '....ssss....',
    '...rrrrrr...',
    '...rgrrgr...',
    '...rrrrrr...',
    '...rgrrgr...',
    '..wwwwwwww..',
    '..kk....kk..',
    '............'
  ];
  var MUS_FLAIL = [
    '.....pp.....',
    '....pp......',
    '....hhhh....',
    '....hGhh....',
    '....hhhh....',
    '...gggggg...',
    '....ssss....',
    '....eeee....',
    '....seds....',
    's..rrrrrr..s',
    '.srrgrrgrrs.',
    '...rrrrrr.GG',
    '...rgrrgr.Gg',
    '...wwwwww...',
    '..ww....ww..',
    '.kk......kk.'
  ];
  var MUS_PAL = { p: ROSE, h: '#1c2048', G: CREAM, g: BRASS, s: '#f0c8a0', e: INK, d: '#802030', r: '#b02838', w: '#e8e8f0', k: '#202030' };
  var MUS_FLASH = { p: '#ffffff', h: '#ffffff', G: '#ffffff', g: '#ffffff', s: '#ffffff', e: '#ffffff', d: '#ffffff', r: '#ffffff', w: '#ffffff', k: '#ffffff' };
  var MEDAL = ['.rr.', 'rbbr', '.gg.', 'gGgg', 'gggg', '.gg.'];
  var MOON = ['..mmmm..', '.mmmmmm.', 'mmcmmmmm', 'mmmmmcmm', 'mmmmmmmm', 'mcmmmmmm', '.mmmmmm.', '..mmmm..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, plan, notes, eInfo, endT, firstT, running, songT, schedE, curE, readyT, realT, hitStop;
  var mus, camY, flick, curSec, flashT, flashCol, announce, beatPulse, curBar;
  var score, combo, maxCombo, perfects, goods, misses, hits, over, won, outroT, prevBest, mileNext, endSent;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function buildChart() {
    notes = []; eInfo = [];
    var e = 0, x = 540, y = 0, mCount = 0, pBar = 0;
    for (var b = 0; b < plan.length; b++) {
      var key = plan[b], sec = SEC[key];
      for (var p = 0; p < sec.len; p++) eInfo.push({ bar: b, pos: p });
      for (var i = 0; i < sec.at.length; i++) {
        var d = 0;
        if (key === 'M') { d = mCount % 2 === 0 ? -1 : 1; mCount++; }
        else if (key === 'W') d = [1, 0, -1][i];
        else if (key === 'P') d = i < 2 ? 0 : (pBar % 2 === 0 ? 1 : -1);
        if (!demoMode && b === plan.length - 1 && i === sec.at.length - 1) d = 0;   // 最後は月へ真上の大花火
        if (x + d * DX < 230 || x + d * DX > 850) d = -d;
        x += d * DX; y -= STEP_H;
        notes.push({ t: (e + sec.at[i]) * E8, e: e + sec.at[i], dir: d, x: x, y: y, key: SEC_OF[key], bar: b, res: '', fizz: false });
      }
      if (key === 'P') pBar++;
      e += sec.len;
    }
    endT = e * E8;
    firstT = notes.length ? notes[0].t : 0;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    plan = demoMode ? DEMO_PLAN : PLAN;
    buildChart();
    running = demoMode; songT = demoMode ? -0.3 : 0; schedE = 0; curE = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    mus = { x: 540, y: 0, fromX: 540, fromY: 0, tx: 540, ty: 0, jumpT: JUMP_T, scramble: false, flashT: 0, idx: -1, fallV: 0, falling: false, cheer: 0 };
    camY = -MUS_SY;
    flick = null;
    curSec = SEC_OF[plan[0]]; flashT = 0; flashCol = BRASS; announce = false; beatPulse = 0; curBar = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; hits = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; mileNext = 10; endSent = false;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 8分ごとの伴奏(拍クロックから先読みで鳴らす) ----
  function changesAfter(bar) {
    var nx = plan[bar + 1];
    return !!nx && plan[bar] !== 'I' && SEC_OF[nx] !== SEC_OF[plan[bar]];
  }
  function playEighth(e) {
    if (demoMode || e >= eInfo.length) return;
    var inf = eInfo[e], bar = inf.bar, pos = inf.pos, key = plan[bar];
    var m = MEL[bar] ? MEL[bar][pos] : 'R';
    var bassN = null, stab = false;
    if (key === 'M' || key === 'I') { bassN = pos === 0 ? ROOT[bar] : (pos === 4 ? FIFTH[bar] : null); stab = key === 'M' && (pos === 2 || pos === 6); }
    else if (key === 'W') { bassN = pos === 0 ? ROOT[bar] : null; stab = pos === 2 || pos === 4; }
    else { bassN = pos === 0 ? ROOT[bar] : (pos === 2 ? FIFTH[bar] : null); stab = pos === 1 || pos === 3; }
    var o = { tempo: BPM, wave: key === 'W' ? 'triangle' : 'square', volume: key === 'W' ? 0.05 : 0.03 };
    if (bassN) { o.bass = [[bassN, key === 'W' ? 1.4 : 0.9]]; o.bassWave = 'triangle'; o.bassVolume = 0.13; }
    game.audio.melody([[m, key === 'W' ? 0.9 : 0.45]], o);
    if (stab) game.audio.melody([[STAB[bar], 0.2], ['R', 0.3]], { tempo: BPM, wave: 'square', volume: 0.022 });
    if (pos % 2 === 0) game.audio.tone(1600, 0.02, { wave: 'square', volume: 0.012 });
    // 拍型が変わる1小節前、後半の4コマ: 小太鼓のロール(予告)
    if (changesAfter(bar) && pos >= SEC[key].len - 4) game.audio.melody([[1250, 0.25], [1120, 0.25]], { tempo: BPM, wave: 'square', volume: 0.03 });
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.e === e + 4) game.audio.tone(480, LAUNCH * 0.9, { wave: 'sine', volume: 0.035, slide: 760 });   // 打ち上げの笛音
      if (n.e === e) { game.audio.melody([['C2', 0.35]], { tempo: BPM, wave: 'triangle', volume: 0.2 }); game.audio.tone(2400, 0.05, { wave: 'square', volume: 0.014 }); }
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    var ne = eInfo.length;
    while (schedE < ne && songT >= schedE * E8 - LEAD) { playEighth(schedE); schedE++; }
    while (curE + 1 < ne && songT >= (curE + 1) * E8) { curE++; onEighth(curE); }
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (!n.res && songT > n.t + GOOD_W + 0.02) { n.res = 'skip'; missAt(n, 'skip'); if (over || hitStop > 0) return; }
    }
    if (songT >= endT + 0.2) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  function onEighth(e) {
    var inf = eInfo[e];
    if (inf.pos % 2 === 0) beatPulse = 1;
    if (inf.pos !== 0) return;
    curBar = inf.bar;
    var sec = SEC_OF[plan[inf.bar]];
    announce = changesAfter(inf.bar);
    if (sec !== curSec) {
      curSec = sec; flashT = 0.5; flashCol = SEC_COL[sec];
      if (!demoMode) { game.audio.play('se_powerup', 0.35); game.fx.flash(SEC_COL[sec], 0.15); }
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function flickAt(dir) {
    if (!running || over || hitStop > 0) return;
    if (!demoMode && songT < firstT - OFF_W - 0.1) {   // 前奏は素振り(罰なし)
      sfx(1400, 0.03, { wave: 'square', volume: 0.03 });
      game.fx.burst(mus.x, mus.y - camY - 20, { color: STEEL, count: 4, speed: 120 });
      return;
    }
    var best = null, bd = 9;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].res) continue;
      var d = Math.abs(songT - notes[i].t);
      if (d < bd) { bd = d; best = notes[i]; }
    }
    if (best && bd <= GOOD_W) {
      if (best.dir === dir) hitAt(best, bd);
      else { best.res = 'miss'; missAt(best, 'dir'); }
      return;
    }
    if (best && bd <= OFF_W) { best.res = 'miss'; missAt(best, 'time'); return; }
    missAt(null, 'air');
  }

  function moveMus(n, scramble) {
    mus.fromX = mus.x; mus.fromY = mus.y; mus.tx = n.x; mus.ty = n.y; mus.jumpT = 0; mus.scramble = scramble;
    mus.idx = notes.indexOf(n);
  }

  function hitAt(n, d) {
    var w = d <= PERFECT_W ? 'PERFECT' : 'GOOD';
    n.res = w;
    combo++; hits++;
    if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += (w === 'PERFECT' ? 100 : 60) + combo * 10;
    moveMus(n, false);
    var sx = n.x, sy = n.y - camY - 170;
    if (demoMode) game.fx.popup(w, sx, sy, { color: SEC_COL[n.key], size: 52 });
    else game.feedback.good(sx, sy, { text: w, color: w === 'PERFECT' ? CREAM : SEC_COL[n.key], size: w === 'PERFECT' ? 56 : 46, count: 10 });
    game.fx.burst(n.x, n.y - camY - 30, { color: SEC_COL[n.key], count: 14, speed: 320 });
    sfx(w === 'PERFECT' ? 1568 : 1319, 0.05, { wave: 'square', volume: 0.05 });
    sfx(784, 0.08, { wave: 'triangle', volume: 0.05, slide: 400 });
    if (!demoMode && hits >= mileNext) {
      game.audio.play('se_milestone', 0.5);
      game.fx.popup(mileNext + '段', W / 2, 700, { color: CREAM, size: 92 });
      mileNext += 10;
    }
    if (!demoMode && (combo === 8 || combo === 16 || combo === 24)) game.fx.popup('COMBO ' + combo, W / 2, 600, { color: ROSE, size: 68 });
  }

  function missAt(n, why) {
    misses++; combo = 0;
    hitStop = 0.4; mus.flashT = 0.45;
    if (n) { n.fizz = true; moveMus(n, true); }
    else { mus.fromX = mus.x; mus.fromY = mus.y; mus.tx = mus.x; mus.ty = mus.y; mus.jumpT = 0; mus.scramble = true; }
    var sx = mus.x, sy = mus.y - camY - 190;
    sfx(why === 'skip' ? 150 : 260, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -140 });
    if (demoMode) { game.fx.popup('MISS', sx, sy, { color: RED, size: 60 }); game.fx.shake(5, 0.2); }
    else game.feedback.bad(sx, sy, { text: 'MISS', shake: 10, flashColor: '#ffffff' });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.4; running = false;
    if (ok) {
      score += (MISS_MAX - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 8; i++) game.fx.burst(120 + i * 120, 420 + (i % 3) * 170, { color: [BRASS, ROSE, CYAN, CREAM][i % 4], count: 20, speed: 480 });
      mus.cheer = 0.01;
    } else {
      game.audio.play('se_failure', 0.5);
      mus.falling = true; mus.fallV = -500;
    }
  }

  function stepMus(dt) {
    if (mus.flashT > 0) mus.flashT -= dt;
    if (mus.jumpT < JUMP_T) {
      mus.jumpT += dt;
      var k = clamp(mus.jumpT / JUMP_T, 0, 1);
      mus.x = lerp(mus.fromX, mus.tx, k);
      mus.y = lerp(mus.fromY, mus.ty, k) - Math.sin(k * Math.PI) * (mus.scramble ? 20 : 70);
    } else { mus.x = mus.tx; mus.y = mus.ty; }
  }

  function stepCam(dt) {
    var tgt = mus.ty - MUS_SY;
    camY += (tgt - camY) * Math.min(1, dt * 6);
  }

  function tickWorld(dt) {
    if (hitStop > 0) { hitStop -= dt; if (mus.flashT > 0) mus.flashT -= dt; return; }
    if (flashT > 0) flashT -= dt;
    stepPlay(dt);
    stepMus(dt);
    stepCam(dt);
  }

  // ---- 入力: 押して左上・真上・右上へはじく ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || y < 230) return;
    flick = { x: x, y: y, fired: false };
    game.audio.tone(700, 0.02, { wave: 'square', volume: 0.02 });
  });
  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !flick || flick.fired || over) return;
    var dx = x - flick.x, dy = y - flick.y, dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < FLICK_PX) return;
    flick.fired = true;
    if (dy > -dist * 0.2) { game.audio.tone(260, 0.04, { wave: 'square', volume: 0.03 }); game.fx.burst(x, y, { color: DIM, count: 3, speed: 80 }); return; }   // 下・真横は跳ばない
    if (readyT > 0 || !running) return;
    var dir = dx < -dist * 0.42 ? -1 : (dx > dist * 0.42 ? 1 : 0);
    game.audio.tone(900 + dir * 120, 0.03, { wave: 'square', volume: 0.03, slide: 500 });
    flickAt(dir);
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !flick) return;
    if (!flick.fired && !over && running) { game.fx.burst(x, y, { color: DIM, count: 3, speed: 80 }); game.audio.tone(330, 0.03, { wave: 'triangle', volume: 0.03 }); }
    flick = null;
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
  function lens(x, y, hw, col, hi) {
    // 金属質の光る円盤(上半分を明るく、下を暗く)
    for (var k = -6; k <= 6; k++) {
      var w = hw * Math.sqrt(Math.max(0, 1 - (k / 6.6) * (k / 6.6)));
      game.draw.rect(x - w, y + k * 3, w * 2, 3, k < -2 ? hi : col, k < -2 ? 0.95 : 0.8);
    }
    game.draw.rect(x - hw * 0.55, y - 14, hw * 0.4, 2, '#ffffff', 0.8);
  }
  function arrow(cx, cy, dir, col, w, len) {
    var vx = dir * 0.75, vy = -1, m = Math.sqrt(vx * vx + vy * vy);
    vx /= m; vy /= m;
    var tx = cx + vx * len, ty = cy + vy * len;
    game.draw.line(cx + vx * 30, cy + vy * 30, tx, ty, col, w);
    for (var s = -1; s <= 1; s += 2) {
      var a = Math.atan2(vy, vx) + Math.PI + s * 0.6;
      game.draw.line(tx, ty, tx + Math.cos(a) * 46, ty + Math.sin(a) * 46, col, w);
    }
  }
  function dotRing(x, y, r, col, n) {
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2 + game.time.elapsed;
      game.draw.rect(x + Math.cos(a) * r - 4, y + Math.sin(a) * r * 0.7 - 4, 8, 8, col);
    }
  }

  function climbed() { return -(camY + MUS_SY); }

  function drawSky() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, NAVY], [0.55, PLUM], [1, '#0c1626']]);
    game.draw.rect(0, 230, W, 1210, SKY_TINT[curSec], 0.25);
    // 星(1枚絵として固定)
    for (var s = 0; s < 46; s++) {
      var sx = (s * 197 + 31) % 1060 + 10, sy = 250 + (s * 131) % 900;
      game.draw.rect(sx, sy, s % 5 ? 3 : 5, s % 5 ? 3 : 5, s % 3 ? CREAM : STEEL, s % 4 === Math.floor(t * 2) % 4 ? 0.4 : 0.85);
    }
    // 月(登るほど大きく近づく)。金属的な縁のハイライト
    var c = climbed();
    var mr = 9 + clamp(c / 900, 0, 6);
    game.draw.circle(800, 470, mr * 13, CREAM, 0.06);
    game.draw.circle(800, 470, mr * 9, CREAM, 0.08);
    game.draw.sprite(MOON, { m: '#d8d0b0', c: '#a8a088' }, 800, 470, mr * 2, { anchor: 'center' });
    game.draw.circle(800 - mr * 3, 470 - mr * 3, mr * 1.2, '#ffffff', 0.35);
    // 雲の帯(ゆっくり流れる遠景)
    for (var k = 0; k < 7; k++) {
      var wy = -k * 820 - 380;
      var cy = MUS_SY + (wy - (camY + MUS_SY)) * 0.45;
      if (cy < 200 || cy > 1460) continue;
      var cx = (k * 383) % 700 - 100;
      game.draw.rect(cx, cy, 620, 46, '#141a30', 0.85);
      game.draw.rect(cx + 60, cy - 26, 420, 30, '#181f38', 0.85);
      game.draw.line(cx + 60, cy - 26, cx + 480, cy - 26, STEEL + '70', 2);
      game.draw.line(cx, cy, cx + 60, cy, STEEL + '50', 2);
    }
    // 港の町並み(登ると下へ遠ざかる)
    var hy = 1300 + c * 0.35;
    if (hy < 1460) {
      game.draw.gradient(hy, hy + 240, [[0, '#101624'], [1, '#05080e']]);
      for (var b = 0; b < 12; b++) {
        var bx = b * 92, bh = 50 + (b * 37) % 90;
        game.draw.rect(bx, hy - bh, 84, bh + 10, '#0c101c');
        game.draw.line(bx, hy - bh, bx + 84, hy - bh, STEEL + '60', 2);
        for (var wv = 0; wv < 3; wv++) if ((b + wv) % 3) game.draw.rect(bx + 14 + wv * 24, hy - bh + 18, 10, 12, BRASS, 0.7);
      }
      // 灯台と水面の映り込み
      game.draw.rect(960, hy - 210, 40, 210, '#202838');
      game.draw.rect(952, hy - 230, 56, 24, STEEL);
      game.draw.circle(980, hy - 240, 16 + Math.sin(t * 4) * 3, CREAM, 0.8);
      for (var r = 0; r < 6; r++) game.draw.rect(80 + r * 170 + Math.sin(t * 2 + r) * 12, hy + 40 + r * 18, 90, 3, BRASS, 0.35);
    }
  }

  function drawBursts() {
    // 出発点: 港の屋台舞台の真鍮の台
    var py = 0 - camY;
    if (py < 1500 && mus.idx < 3) {
      game.draw.rect(470, py + 20, 140, 260, '#141824');
      game.draw.line(470, py + 20, 470, py + 280, STEEL + '80', 3);
      lens(540, py + 10, 96, '#5a4a28', BRASS);
    }
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var sx = n.x, sy = n.y - camY;
      if (sy < 150 || sy > 1560) continue;
      var age = songT - n.t;
      var col = SEC_COL[n.key];
      if (age >= 0 || n.res) {
        var standing = i === mus.idx;
        if (i < mus.idx - 2 && !standing) continue;
        var open = clamp(age / 0.15, 0, 1);
        if (age < 1.3) {
          var a = 1 - age / 1.3;
          var R = 170 * open;
          var c2 = n.fizz ? SMOKE : col;
          var nsp = n.fizz ? 6 : 14;
          for (var k = 0; k < nsp; k++) {
            var ang = k / nsp * Math.PI * 2 + i;
            var ex = sx + Math.cos(ang) * R, ey = sy - 60 + Math.sin(ang) * R * 0.8 + age * age * 90;
            game.draw.line(sx, sy - 60, ex, ey, c2 + (a > 0.5 ? 'c0' : '60'), 4);
            game.draw.rect(ex - 4, ey - 4, 8, 8, n.fizz ? RED : CREAM, a);
          }
        }
        var older = i < mus.idx;
        lens(sx, sy + 10, 86, n.fizz ? '#3a3c50' : (older ? '#4a4030' : col), n.fizz ? SMOKE : (older ? '#8a7a58' : CREAM));
      } else if (age > -LAUNCH) {
        // 打ち上がる花火玉の軌跡(2拍前から)と、開く位置の点線の輪
        var p = 1 + age / LAUNCH;
        var ease = 1 - (1 - p) * (1 - p);
        var hy = lerp(1500, sy - 60, ease);
        var blink = age > -0.6 && Math.floor(game.time.elapsed * 12) % 2 === 0;
        game.draw.line(sx, Math.min(1500, hy + 220 * (1 - p) + 60), sx, hy, col + '50', 6);
        game.draw.line(sx, Math.min(1500, hy + 90), sx, hy, col + 'b0', 3);
        game.draw.circle(sx, hy, 13, blink ? '#ffffff' : col);
        game.draw.circle(sx, hy, 26, col, 0.25);
        if (p > 0.25) dotRing(sx, sy - 40, 60, blink ? '#ffffff' : col + '90', 10);
      }
    }
  }

  function drawMus() {
    var sx = mus.x, sy = mus.y - camY;
    var art;
    if (mus.falling) art = MUS_FLAIL;
    else if (mus.cheer > 0) art = MUS_JUMP;
    else if (mus.flashT > 0 || (mus.jumpT < JUMP_T && mus.scramble)) art = MUS_FLAIL;
    else if (mus.jumpT < JUMP_T) art = MUS_JUMP;
    else art = Math.floor(curE / 2) % 2 === 0 ? MUS_A : MUS_B;
    var flash = mus.flashT > 0 && Math.floor(mus.flashT * 20) % 2 === 0;
    var sc = mus.flashT > 0 ? 1.3 : 1;
    var bob = beatPulse * 8;
    if (!mus.falling) { game.draw.rect(sx - 46, sy + 2, 92, 8, INK, 0.45); }
    game.draw.sprite(art, flash ? MUS_FLASH : MUS_PAL, sx, sy - 74 * sc + bob, 9 * sc, { anchor: 'center' });
    // ホルンの金属ハイライト
    if (!flash) game.draw.rect(sx + 30, sy - 70 + bob, 6, 3, '#ffffff', 0.7);
  }

  function nextNote() {
    for (var i = 0; i < notes.length; i++) if (!notes[i].res) return notes[i];
    return null;
  }

  function drawPad() {
    // 親指ゾーン: 岸壁の金属板の矢印盤(中央の丸から3方向へはじく)
    game.draw.gradient(1440, H, [[0, '#1a1e2c'], [0.5, '#0e1018'], [1, '#06070c']]);
    game.draw.line(0, 1442, W, 1442, STEEL, 3);
    game.draw.line(0, 1448, W, 1448, '#ffffff30', 2);
    for (var rv = 0; rv < 10; rv++) game.draw.circle(54 + rv * 108, 1470, 6, STEEL, 0.6);
    var nn = running && !over ? nextNote() : null;
    var lead = nn ? nn.t - songT : 9;
    var litDir = nn && lead < 0.6 && lead > -GOOD_W ? nn.dir : 9;
    var blink = Math.floor(game.time.elapsed * 10) % 2 === 0;
    game.draw.circle(PAD_X, PAD_Y, 70, '#2a3040');
    game.draw.circle(PAD_X, PAD_Y, 56, '#141824');
    game.draw.circle(PAD_X - 16, PAD_Y - 18, 14, '#ffffff', 0.25);
    for (var d = -1; d <= 1; d++) {
      var lit = d === litDir;
      var col = lit ? (blink ? '#ffffff' : SEC_COL[nn.key]) : DIM;
      arrow(PAD_X, PAD_Y, d, INK, 20, 200);
      arrow(PAD_X, PAD_Y, d, col, lit ? 12 : 9, 200);
    }
    // 高さメーター
    var prog = clamp(hits / Math.max(1, notes.length), 0, 1);
    game.draw.rect(W - 70, 1530, 22, 300, DIM);
    game.draw.rect(W - 70, 1530 + 300 * (1 - prog), 22, 300 * prog, BRASS);
    game.draw.rect(W - 70, 1530, 4, 300, '#ffffff', 0.25);
  }

  function drawMeterCard(x, y) {
    // 拍札: 点の数が拍型(4=行進 / 3=ワルツ / 2=ポルカ)。今の拍の点が光る
    var bar = clamp(curBar, 0, plan.length - 1);
    var show = curSec;
    var blink = Math.floor(game.time.elapsed * 8) % 2 === 0;
    if (announce && blink && plan[bar + 1]) show = SEC_OF[plan[bar + 1]];
    var n = SEC_DOTS[show], col = SEC_COL[show];
    game.draw.rect(x - 150, y - 50, 300, 100, '#2a2c38');
    game.draw.rect(x - 150, y - 50, 300, 8, '#ffffff', 0.18);
    game.draw.rect(x - 142, y - 42, 284, 84, '#10121a');
    var inf = curE >= 0 && eInfo[curE] ? eInfo[curE] : { pos: -2 };
    var beatIdx = Math.floor(inf.pos / 2);
    for (var i = 0; i < n; i++) {
      var dx = x + (i - (n - 1) / 2) * 64;
      var on = show === curSec && i === beatIdx && running;
      game.draw.circle(dx, y, on ? 24 : 18, on ? '#ffffff' : col, on ? 1 : 0.85);
      game.draw.circle(dx - 6, y - 6, 5, '#ffffff', 0.5);
    }
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, '#22263a'], [0.5, '#12141e'], [1, '#08090f']]);
    game.draw.line(0, 226, W, 226, BRASS, 3);
    label('SCORE ' + score, 36, 84, 46, CREAM, 'left');
    label('BEST ' + prevBest, 36, 150, 30, BRASS, 'left');
    label(hits + ' / ' + notes.length, W - 36, 84, 46, CREAM, 'right');
    for (var i = 0; i < MISS_MAX; i++) game.draw.sprite(MEDAL, i < MISS_MAX - misses ? { r: RED, b: '#3050c0', g: BRASS, G: CREAM } : { r: DIM, b: DIM, g: DIM, G: DIM }, W - 300 + i * 58, 160, 8, { anchor: 'center' });
    drawMeterCard(W / 2, 118);
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 220, W * progress, 6, BRASS);
  }

  function grain() {
    var s = Math.floor(game.time.elapsed * 24);
    for (var i = 0; i < 110; i++) {
      var gx = ((i * 7919 + s * 104729) % 1080 + 1080) % 1080;
      var gy = ((i * 6151 + s * 7333) % 1920 + 1920) % 1920;
      game.draw.rect(gx, gy, 3, 1, i % 2 ? '#ffffff' : '#000000', 0.12);
    }
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, '#000000', 0.1);
  }

  function drawScene() {
    drawSky();
    drawBursts();
    drawMus();
    if (flashT > 0) game.draw.rect(0, 230, W, 1210, flashCol, flashT * 0.25);
    drawPad();
    grain();
  }

  function drawResult(t) {
    var y0 = H * 0.24, hh = H * 0.38;
    game.draw.rect(60, y0, W - 120, hh, '#0a0c14', 0.94);
    game.draw.rect(60, y0, W - 120, 10, won ? BRASS : RED);
    game.draw.rect(60, y0 + hh - 10, W - 120, 10, won ? BRASS : RED);
    game.draw.rect(60, y0 + 10, W - 120, 3, '#ffffff', 0.3);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 100, Math.floor(t * 4) % 2 ? (won ? BRASS : RED) : CREAM);
    label('SCORE ' + score, W / 2, H * 0.36, 60, CREAM);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, ROSE);
    label(hits + '段', W / 2, H * 0.455, 70, CYAN);
    label('COMBO ' + maxCombo, W / 2, H * 0.5, 40, BRASS);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.55, 60, CREAM);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.55, 44, BRASS);
    if (!won) label('あと' + Math.max(1, notes.length - hits) + '段', W / 2, H * 0.21, 60, RED);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.6, 36, CREAM);
  }

  // ---- ATTRACT: ゴーストの指が花火の向きへはじいて登る。ワルツの真上の花火で左上へはじいてしまいMISS ----
  var demo = { t: 0, flickT: 0, dir: 0, done: {} };
  var DEMO_LEN = (8 + 6 + 4) * E8 + 0.3 + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.flickT = 0; }
    if (demo.flickT > 0) demo.flickT -= dt;
    tickWorld(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (!running || hitStop > 0) return;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.res || demo.done[i]) continue;
      if (songT >= n.t - 0.01 && songT < n.t + 0.05) {
        demo.done[i] = true;
        demo.dir = i === DEMO_FAIL ? -1 : n.dir;
        demo.flickT = 0.18;
        flickAt(demo.dir);
      }
      break;
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      var k = demo.flickT > 0 ? 1 - demo.flickT / 0.18 : 0;
      game.draw.hand(PAD_X + demo.dir * 120 * k, PAD_Y - 40 - 160 * k, { press: demo.flickT > 0, scale: 14 });
      game.draw.gradient(0, 230, [[0, '#22263a'], [1, '#08090f']]);
      game.draw.line(0, 226, W, 226, BRASS, 3);
      label(GAME_TITLE, W / 2 + 4, 104 + Math.sin(t * 3) * 4, 104, '#5a4420');
      label(GAME_TITLE, W / 2, 100 + Math.sin(t * 3) * 4, 104, Math.floor(t * 3) % 2 ? BRASS : CREAM);
      label('HI-SCORE ' + game.best, W / 2, 196, 34, CYAN);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.968, 46, BRASS);
      else label('TAP TO START', W / 2, H * 0.968, 42, CREAM);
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
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (over) {
      outroT -= dt;
      if (mus.flashT > 0) mus.flashT -= dt;
      if (hitStop > 0) hitStop -= dt;
      else if (mus.falling) { mus.fallV += 2600 * dt; mus.y += mus.fallV * dt; mus.ty = mus.y; mus.tx = mus.x; }
      else if (mus.cheer > 0) {
        mus.cheer += dt;
        if (Math.floor(mus.cheer * 3) !== Math.floor((mus.cheer - dt) * 3)) game.fx.burst(200 + Math.random() * 680, 380 + Math.random() * 500, { color: [BRASS, ROSE, CYAN][Math.floor(mus.cheer * 3) % 3], count: 18, speed: 420 });
      }
      if (outroT <= 0 && !endSent) {
        endSent = true;
        state = S.RESULT;
        var stats = { score: score, steps: hits, total: notes.length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 2.5) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.42, W, 170, NAVY, 0.9);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 90, 110, BRASS);
    }
    if (over && outroT > 1.2) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.4, 100, won ? CREAM : RED);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
