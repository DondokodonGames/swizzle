// K-X-0006v2-bridge-opening-drum-medley.js
// 渡り初めの太鼓メドレー — 見せ場の小節ごとに拍型(8分→3連→はね→16分)が切り替わる。拍型の打点に乗せた連打の数だけくす玉と得点が膨らむ
// 操作: 画面のどこを押しても小太鼓を打つ(押した瞬間で判定)。前ぶれの小節で下の譜面札が次の拍型に替わり(札がめくれて笛が鳴る)、3・4拍目に拍木がその拍型を鳴らして聞かせる。続く見せ場の小節で、札の点(打点)に合わせて連打する。打点に乗った1打ごとにPERFECT/GOOD、続けるほど倍率が上がってくす玉が膨らむ。打点から外れた打ち・同じ打点への2打目はMISS(倍率が切れ、くす玉が1打ぶんしぼむ)。前ぶれの小節は打っても罰なし
// 終わり: 8小節(132BPM・約14.5秒・見せ場4つ)。見せ場ごとに規定数(8分5・3連7・はね7・16分9)を打点に乗せればくす玉が割れる。4つのうち3つ割ってテープカットまで行けばCLEAR。2つ割り損ねたらGAME OVER
// @mechanic: mash
// @theme: bridge_opening_band_drum_medley
// 世界観: 川に架かった新しい石橋の渡り初め式で、楽団の小太鼓打ちが、渡り初めを待つ三世代の家族の前で見せ場の小節ごとに変わる拍型を連打し、門のくす玉を膨らませて式を盛り上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・割ったくす玉の数・PERFECT/GOOD/MISS数・最大倍率
// スタイル: 90s BIG SPRITE
// @art-direction: water
var STYLE = { bg: ['#6fb6f2', '#e4f3ff'], main: ['#c8323c', '#f4f0e6', '#a89a86'], accent: ['#ffcc33', '#2a3c8c'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s BIG SPRITE: 画面の1/3を占める巨大な太鼓打ち + 床の楕円影。背景は川と石橋の横1層
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], red: STYLE.main[0], white: STYLE.main[1], stone: STYLE.main[2],
    gold: STYLE.accent[0], navy: STYLE.accent[1],
    stoneD: '#7e705e', stoneL: '#cbbfa8', river: '#3d7fb8', riverD: '#2c5f90', riverL: '#7fb6e0',
    plaza: '#dcc9a2', plazaD: '#b49c70', skin: '#f2c49a', ink: '#1c1a24', good: '#5ad878', bad: '#ff4a5a',
    wood: '#9a6634', woodD: '#5e3a1c', paper: '#fff8e4', gray: '#8c8c96', hill: '#7fae7a'
  };

  var TITLE = 'BRIDGE DRUM';
  var BPM = 132;
  var SPB = 60 / BPM;              // 1拍 約0.455秒
  var BAR = SPB * 4;               // 1小節 約1.82秒
  var LEAD = 0.06;                 // 伴奏の発音遅れの補正
  // 拍型: 1拍の中の打点(拍の頭からの位置) / 規定数
  var PATS = {
    A: { offs: [0, 0.5], quota: 5, col: '#3a8ef0' },               // 8分
    B: { offs: [0, 1 / 3, 2 / 3], quota: 7, col: '#2fb064' },      // 3連
    C: { offs: [0, 0.5, 0.75], quota: 7, col: '#f0962a' },         // はね(タ・タタ)
    D: { offs: [0, 0.25, 0.5, 0.75], quota: 9, col: '#e04058' }    // 16分
  };
  (function () {
    for (var k in PATS) {
      var o = PATS[k].offs, g = 1;
      for (var i = 0; i < o.length; i++) g = Math.min(g, (i + 1 < o.length ? o[i + 1] : 1) - o[i]);
      PATS[k].good = Math.min(0.085, g * SPB * 0.45);
      PATS[k].perf = PATS[k].good * 0.5;
    }
  })();
  var PAT_NAMES = { A: '8分', B: '3連', C: 'はね', D: '16分' };
  var PLAN = ['P', 'A', 'P', 'B', 'P', 'C', 'P', 'D'];   // P=前ぶれ(次の拍型を聞かせる) / A〜D=見せ場
  var DEMO_PLAN = ['P', 'A', 'P', 'B'];
  var TIME_LIMIT = 14.5;               // = 8小節。放置でも READY 0.8 + 14.5 + 余韻 1.6 = 16.9秒で終わる
  var NEED_OPEN = 3, MAX_FAIL = 2;
  var HIT_STOP = 0.4, OUTRO = 1.6;

  var DRUM_X = W / 2, DRUM_Y = Math.round(H * 0.657);     // 小太鼓の打面
  var FEET_Y = Math.round(H * 0.74);
  var BALL_X = 890, BAR_Y = Math.round(H * 0.154);         // くす玉と門の横木
  var CARD_Y = Math.round(H * 0.77);                        // 親指ゾーンの譜面札
  var JUDGE_Y = Math.round(H * 0.396), BANNER_Y = Math.round(H * 0.27);

  // 伴奏(オリジナル): 前ぶれは行進の旋律、見せ場は拍型に合わせて伴奏の刻みも変わる
  var PREV_MEL = [
    [['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5], ['C5', 0.5], ['E5', 0.5], ['D5', 1]],
    [['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['C5', 0.5], ['B4', 1]],
    [['D5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['F#5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 1]],
    [['B4', 0.5], ['D5', 0.5], ['G5', 0.5], ['D5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F#5', 1]]
  ];
  var PREV_BASS = [
    [['G2', 1], ['D3', 1], ['C3', 1], ['D3', 1]],
    [['C3', 1], ['G2', 1], ['A2', 1], ['D3', 1]],
    [['D3', 1], ['A2', 1], ['E3', 1], ['A2', 1]],
    [['G2', 1], ['B2', 1], ['D3', 1], ['D3', 1]]
  ];
  var SHOW_MEL = {
    A: [['G5', 1], ['D5', 0.5], ['G5', 0.5], ['B5', 1], ['A5', 1]],
    B: [['G4', 1 / 3], ['B4', 1 / 3], ['D5', 1 / 3], ['B4', 1 / 3], ['D5', 1 / 3], ['G5', 1 / 3], ['A4', 1 / 3], ['C5', 1 / 3], ['E5', 1 / 3], ['D5', 1 / 3], ['F#5', 1 / 3], ['A5', 1 / 3]],
    C: [['E5', 0.5], ['E5', 0.25], ['E5', 0.25], ['G5', 0.5], ['G5', 0.25], ['G5', 0.25], ['A5', 0.5], ['G5', 0.25], ['E5', 0.25], ['D5', 1]],
    D: [['D5', 0.5], ['G5', 0.5], ['B5', 1], ['A5', 0.5], ['B5', 0.5], ['G5', 1]]
  };
  var SHOW_BASS = {
    A: [['G2', 0.5], ['R', 0.5], ['D3', 0.5], ['R', 0.5], ['G2', 0.5], ['R', 0.5], ['D3', 0.5], ['R', 0.5]],
    B: [['G2', 1], ['G2', 1], ['A2', 1], ['D3', 1]],
    C: [['C3', 0.5], ['G3', 0.5], ['C3', 0.5], ['G3', 0.5], ['D3', 0.5], ['A3', 0.5], ['G2', 0.5], ['D3', 0.5]],
    D: [['G2', 0.5], ['G2', 0.5], ['G2', 0.5], ['G2', 0.5], ['D3', 0.5], ['D3', 0.5], ['G2', 1]]
  };

  // ---- スプライト(巨大な太鼓打ち・2コマのまばたき) ----
  var DRUMMER = [
    '.......pp.......', '......pppp......', '.......pp.......', '.....kkkkkk.....', '.....hhhhhh.....', '.....hhhhhh.....',
    '.....hhyhhh.....', '.....yyyyyy.....', '....kkkkkkkk....', '.....ssssss.....', '.....sEssEs.....', '.....ssssss.....',
    '.....ssmmss.....', '......ssss......', '...yrrrrrrrry...', '..rrrwrrrrwrrr..', '..rrrrwrrwrrrr..', '..rrrrrwwrrrrr..',
    '..rrrrrwwrrrrr..', '..rrrrwrrwrrrr..', '..rrrwrrrrwrrr..', '...yyyyyyyyyy...', '...wwwwwwwwww...', '...wwww..wwww...',
    '...wwww..wwww...', '...wwww..wwww...', '...kkkk..kkkk...', '..kkkkk..kkkkk..'
  ];
  var DRUMMER_BLINK = DRUMMER.slice();
  DRUMMER_BLINK[10] = '.....sKssKs.....';
  var DRUMMER_JOY = DRUMMER.slice();
  DRUMMER_JOY[10] = '.....KsssKs.....';
  DRUMMER_JOY[12] = '.....smmmms.....';
  var DR_PAL = { p: C.white, k: C.ink, h: C.navy, y: C.gold, s: C.skin, E: C.ink, K: '#a0644a', m: '#b0404a', r: C.red, w: C.white };
  var DR_WHITE = { p: '#ffffff', k: '#ffffff', h: '#ffffff', y: '#ffffff', s: '#ffffff', E: '#ffffff', K: '#ffffff', m: '#ffffff', r: '#ffffff', w: '#ffffff' };
  var FOLK = [
    ['.hh.', 'hhhh', '.ss.', 'cccc', 'cccc', 'cccc', '.l l', '.l.l'],
    ['.hh.', 'hhhh', '.ss.', 'cccc', 'cccc', 'cccc', 'l..l', 'l..l']
  ];
  var FAMILY = [
    { pal: { h: '#e8e8e8', s: C.skin, c: '#5a4a6a', l: C.ink }, dx: 0, px: 8 },     // 祖父
    { pal: { h: '#d8d8d8', s: C.skin, c: '#b05a7a', l: C.ink }, dx: 46, px: 7 },    // 祖母
    { pal: { h: '#3a2a20', s: C.skin, c: '#3a7ac0', l: C.ink }, dx: 92, px: 8 },    // 親
    { pal: { h: '#3a2a20', s: C.skin, c: C.gold, l: C.ink }, dx: 136, px: 5 }       // 子
  ];
  var FLAG = ['ff', 'ff', 'f.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, plan, secs, notes, running, songT, beatN, schedBar, readyT, beatPulse, endT, cued;
  var score, perfects, goods, sloppy, streak, maxMult, opened, failed, over, won, outroT, prevBest, milestone, nearMiss;
  var stickT, stickSide, judgeW, judgeC, judgeT, cardFlip, cueT, stopT, ballR, popT, fallT, fallR, inT, cut, walkX, joyT, puffT;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    plan = demoMode ? DEMO_PLAN : PLAN;
    secs = []; notes = [];
    for (var b = 0; b < plan.length; b++) {
      if (plan[b] === 'P') continue;
      var si = secs.length, key = plan[b], p = PATS[key];
      secs.push({ key: key, bar: b, hits: 0, res: '', total: 0 });
      for (var bt = 0; bt < 4; bt++) {
        for (var o = 0; o < p.offs.length; o++) {
          notes.push({ t: b * BAR + (bt + p.offs[o]) * SPB, sec: si, beat: bt, k: o, st: 0, perf: false });
          secs[si].total++;
        }
      }
    }
    endT = plan.length * BAR;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0; cued = {};
    score = 0; perfects = 0; goods = 0; sloppy = 0; streak = 0; maxMult = 0; opened = 0; failed = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; nearMiss = 99;
    stickT = 0; stickSide = 0; judgeW = ''; judgeC = C.gold; judgeT = 0; cardFlip = 0.25; cueT = 0;
    stopT = 0; ballR = 64; popT = 0; fallT = 0; fallR = 0; inT = 0.5; cut = false; walkX = 0; joyT = 0; puffT = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function curSec() { for (var i = 0; i < secs.length; i++) if (!secs[i].res) return i; return -1; }
  function secAtBar(b) { for (var i = 0; i < secs.length; i++) if (secs[i].bar === b) return i; return -1; }

  // ---- 伴奏(拍クロックと同じ小節頭に合わせて1小節ずつ鳴らす) ----
  function playBar(b) {
    if (demoMode || over || b >= plan.length) return;
    var k = plan[b];
    if (k === 'P') {
      var pi = Math.min(PREV_MEL.length - 1, Math.floor(b / 2));
      game.audio.melody(PREV_MEL[pi], { tempo: BPM, wave: 'square', volume: 0.055, bass: PREV_BASS[pi], bassWave: 'triangle', bassVolume: 0.12 });
      // 拍木: 3・4拍目に次の拍型を鳴らして聞かせる(予告)
      var nk = plan[b + 1];
      if (nk && PATS[nk]) {
        var offs = PATS[nk].offs, clicks = [['R', 2]];
        for (var bt = 0; bt < 2; bt++) {
          for (var i = 0; i < offs.length; i++) {
            var nx = i + 1 < offs.length ? offs[i + 1] : 1;
            clicks.push([i === 0 ? 'E6' : 'B5', nx - offs[i]]);
          }
        }
        game.audio.melody(clicks, { tempo: BPM, wave: 'triangle', volume: 0.09 });
      }
    } else {
      game.audio.melody(SHOW_MEL[k], { tempo: BPM, wave: 'square', volume: 0.05, bass: SHOW_BASS[k], bassWave: 'triangle', bassVolume: 0.13 });
    }
  }

  // ---- 拍クロック(1本だけ)。ヒットストップ中も止めない ----
  function onBeat(n) {
    beatPulse = 1;
    if (n % 4 === 0) onBar(n / 4);
  }
  function onBar(b) {
    var ps = secAtBar(b - 1);
    if (ps >= 0) resolveSec(ps);
    if (plan[b] === 'P' && plan[b + 1]) { cardFlip = 0.25; sfx(1568, 0.07, { wave: 'square', volume: 0.04 }); }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < plan.length && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB <= endT + 0.001) { beatN++; onBeat(beatN); }
    // 見せ場の0.7秒前: 笛と札の点滅で予告
    var nb = Math.floor(songT / BAR) + 1;
    if (plan[nb] && plan[nb] !== 'P' && nb * BAR - songT < 0.7 && !cued[nb]) {
      cued[nb] = true; cueT = 0.7;
      sfx(1568, 0.12, { wave: 'square', volume: 0.05 });
      sfx(2093, 0.22, { wave: 'square', volume: 0.04, slide: 120 });
    }
    // 打ちそびれた打点
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.t > songT) break;
      if (n.st === 0 && songT > n.t + PATS[secs[n.sec].key].good) { n.st = 2; streak = 0; }
    }
  }

  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.35; }

  // ---- 打つ ----
  function strike() {
    if (!running || over) return 'none';
    stickT = 0.09; stickSide = 1 - stickSide;
    var best = null, bd = 9;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.t > songT + 0.3) break;
      if (n.st !== 0) continue;
      var d = Math.abs(songT - n.t);
      if (d < bd) { bd = d; best = n; }
    }
    if (best && bd <= PATS[secs[best.sec].key].good) {
      var s = secs[best.sec], p = PATS[s.key];
      var perfect = bd <= p.perf;
      best.st = 1; best.perf = perfect;
      s.hits++;
      streak++;
      var mult = Math.min(16, streak);
      if (mult > maxMult) maxMult = mult;
      var gain = (perfect ? 20 : 10) * mult;
      score += gain;
      if (perfect) perfects++; else goods++;
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.gold : C.good);
      sfx(stickSide ? 182 : 155, 0.08, { wave: 'triangle', volume: 0.15, slide: -88 });
      sfx(perfect ? 1320 : 980, 0.035, { wave: 'triangle', volume: 0.045 });
      game.fx.burst(DRUM_X + (stickSide ? 60 : -60), DRUM_Y - 10, { color: perfect ? C.gold : C.white, count: perfect ? 7 : 4, speed: 260 });
      if (!demoMode && mult >= 4 && mult % 4 === 0) game.fx.popup('x' + mult, BALL_X - 220, 420, { color: C.gold, size: 54 });
      if (s.hits === p.quota) {
        sfx(1319, 0.08, { wave: 'square', volume: 0.06 });
        sfx(1760, 0.14, { wave: 'square', volume: 0.05 });
        game.fx.burst(BALL_X, ballY(), { color: C.gold, count: 10, speed: 260 });
      }
      return perfect ? 'perfect' : 'good';
    }
    // 見せ場の小節の中で打点から外れた/同じ打点への2打目: しぼむ
    var b = Math.floor((songT + 0.1) / BAR), si = secAtBar(b);
    if (si < 0) si = secAtBar(Math.floor((songT - 0.06) / BAR));
    if (si >= 0 && !secs[si].res) {
      var sc = secs[si];
      sloppy++; streak = 0;
      sc.hits = Math.max(0, sc.hits - 1);
      puffT = 0.25;
      say('MISS', C.bad);
      sfx(110, 0.08, { wave: 'sawtooth', volume: 0.06, slide: -40 });
      return 'sloppy';
    }
    sfx(330, 0.04, { wave: 'triangle', volume: 0.05 });
    return 'free';
  }

  // ---- 見せ場の結果: くす玉が割れる / 割れ損ねる ----
  function resolveSec(si) {
    var s = secs[si];
    if (s.res) return;
    var q = PATS[s.key].quota;
    if (s.hits >= q) {
      s.res = 'ok'; opened++;
      score += 200 + 30 * s.hits;
      popT = 1.0; joyT = 0.8; inT = 0;
      for (var i = 0; i < 4; i++) game.fx.burst(BALL_X + game.random(-80, 80), ballY() + game.random(-60, 60), { color: i % 2 ? C.gold : C.red, count: 14, speed: 360 });
      if (!demoMode) {
        game.feedback.good(BALL_X, ballY(), { text: 'NICE', color: C.gold });
        game.audio.play('se_powerup', 0.4);
        if (!milestone && opened >= 2) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup(opened + ' / ' + secs.length, W / 2, 560, { color: C.gold, size: 90 });
        }
      }
    } else {
      s.res = 'fail'; failed++;
      nearMiss = Math.min(nearMiss, q - s.hits);
      stopT = HIT_STOP; fallR = ballR;
      streak = 0;
      if (!demoMode) game.audio.tone(98, 0.4, { wave: 'sawtooth', volume: 0.08, slide: -30 });
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      cut = true;
      score += 500;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(320, 900), { color: i % 2 ? C.gold : C.red, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (stickT > 0) stickT -= dt;
    if (cardFlip > 0) cardFlip = Math.max(0, cardFlip - dt);
    if (cueT > 0) cueT -= dt;
    if (popT > 0) { popT -= dt; if (popT <= 0) inT = 0.5; }
    if (fallT > 0) { fallT -= dt; if (fallT <= 0) inT = 0.5; }
    if (inT > 0) inT = Math.max(0, inT - dt);
    if (joyT > 0) joyT -= dt;
    if (puffT > 0) puffT -= dt;
    if (cut) walkX += dt * 140;
    var si = curSec();
    var target = si >= 0 ? 64 + secs[si].hits * 7 : 64;
    ballR += (target - ballR) * Math.min(1, dt * 14);
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0; fallT = 0.9;
        if (!demoMode) game.feedback.bad(BALL_X, ballY(), { text: 'MISS', shake: 10 });
        else game.fx.shake(6, 0.15);
        if (!demoMode && failed >= MAX_FAIL) finish(false);
      }
    }
    if (!demoMode && !over && running && songT >= endT && stopT <= 0) {
      var last = secs[secs.length - 1];
      if (!last.res) resolveSec(secs.length - 1);
      if (stopT <= 0) finish(opened >= NEED_OPEN);
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(opened >= NEED_OPEN);
  }

  // ---- 描画ヘルパー ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 5, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function ell(x, y, rx, ry, col, alpha) {
    for (var dy = -ry; dy <= ry; dy += 3) {
      var hw = rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
      game.draw.rect(x - hw, y + dy, hw * 2, 3, col, alpha);
    }
  }
  function ballY() { return BAR_Y + 60 + ballR; }

  function drawBackground() {
    var t = game.time.elapsed;
    game.draw.gradient(230, 700, [[0, C.sky0], [1, C.sky1]]);
    // 遠くの丘と雲
    for (var m = 0; m < 6; m++) game.draw.circle(m * 210 + 60, 690, 120 + (m % 2) * 40, C.hill);
    for (var c = 0; c < 3; c++) {
      var cx = ((c * 420 + t * 18) % 1400) - 160, cy = 330 + (c % 2) * 70;
      game.draw.circle(cx, cy, 40, '#ffffff', 0.9); game.draw.circle(cx + 46, cy + 6, 32, '#ffffff', 0.9); game.draw.circle(cx - 42, cy + 8, 28, '#ffffff', 0.9);
    }
    // 万国旗の綱(拍で揺れる)
    for (var f = 0; f < 14; f++) {
      var fx = f * 80 + 10, sag = Math.sin((f / 13) * Math.PI) * 50;
      game.draw.sprite(FLAG, { f: [C.red, C.gold, C.navy, C.white][f % 4] }, fx, 250 + sag + beatPulse * 4, 14, { anchor: 'topleft' });
    }
    // 川
    game.draw.gradient(690, 930, [[0, C.riverL], [0.4, C.river], [1, C.riverD]]);
    for (var r = 0; r < 7; r++) {
      var rx = ((r * 170 + t * 40) % 1200) - 60, ry = 790 + (r % 3) * 46;
      game.draw.rect(rx, ry, 90, 6, '#ffffff', 0.35);
    }
    // 新しい石橋(アーチ3つ)
    game.draw.rect(0, 612, W, 24, C.stoneL);
    for (var p = 0; p < 18; p++) game.draw.rect(p * 62, 580, 12, 34, C.stoneL);
    game.draw.rect(0, 578, W, 10, C.stoneL);
    game.draw.rect(0, 636, W, 90, C.stone);
    for (var a = 0; a < 3; a++) {
      var ax = 180 + a * 360;
      game.draw.circle(ax, 790, 171, C.stoneD);
      for (var block = 0; block <= 10; block++) {
        var angle = Math.PI + block * Math.PI / 10;
        var jointX = ax + Math.cos(angle) * 158;
        var jointY = 790 + Math.sin(angle) * 158;
        game.draw.line(jointX, jointY, ax + Math.cos(angle) * 172, 790 + Math.sin(angle) * 172, C.stoneL, 5);
      }
      game.draw.circle(ax, 790, 150, C.river);
      game.draw.rect(ax - 150, 790, 300, 140, C.river);
      game.draw.rect(ax - 140, 870, 280, 6, '#ffffff', 0.25);
    }
    for (var q = 0; q < 4; q++) game.draw.rect(q * 360 - 30, 726, 60, 204, C.stone);
    for (var s = 0; s < 18; s++) game.draw.rect(s * 62 + 20, 650 + (s % 2) * 30, 30, 4, C.stoneD, 0.6);
    drawGate();
    drawFamily();
    // 手前の広場
    game.draw.gradient(930, H, [[0, C.plaza], [0.55, C.plazaD], [1, '#7a6440']]);
    for (var k = 0; k < 17; k++) game.draw.rect(0, 960 + k * 56, W, 3, C.plazaD, 0.5);
    // 見物の人たち(拍でうなずく。くす玉が割れると跳ねる)
    for (var h = 0; h < 12; h++) {
      var hx = h * 92 + 30, jump = joyT > 0 ? Math.abs(Math.sin(t * 14 + h)) * 26 : beatPulse * 6;
      var col = ['#c05050', '#5070c0', '#e0a040', '#60a060'][h % 4];
      game.draw.rect(hx - 26, 958 - jump, 52, 60, col);
      game.draw.circle(hx, 940 - jump, 22, C.skin);
      game.draw.rect(hx - 22, 918 - jump, 44, 12, '#3a2a20');
    }
  }

  function drawGate() {
    var t = game.time.elapsed;
    // 門(2本の柱と横木)
    game.draw.rect(752, BAR_Y - 10, 18, 330, C.white);
    game.draw.rect(1012, BAR_Y - 10, 18, 330, C.white);
    game.draw.rect(730, BAR_Y - 20, 322, 26, C.red);
    game.draw.rect(730, BAR_Y - 20, 322, 6, C.gold);
    // テープ
    if (!cut) {
      for (var i = 0; i < 12; i++) game.draw.rect(770 + i * 20, 596, 20, 16, i % 2 ? C.white : C.red);
      game.draw.circle(891, 604, 22, C.red); game.draw.circle(891, 604, 10, C.gold);
    } else {
      var sway = Math.sin(t * 3) * 8;
      game.draw.line(770, 596, 790 + sway, 680, C.red, 14);
      game.draw.line(1012, 596, 992 - sway, 680, C.red, 14);
    }
    drawBall();
  }

  function drawBall() {
    var t = game.time.elapsed;
    var si = curSec();
    // 割れた玉: 2つに分かれて吹き流しが垂れる
    if (popT > 0) {
      var k = 1 - popT, r0 = Math.max(60, ballR);
      var y0 = BAR_Y + 60 + r0;
      game.draw.line(BALL_X, BAR_Y, BALL_X, y0 - r0, C.ink, 4);
      game.draw.circle(BALL_X - 40 - k * 120, y0 - k * 40, r0 * 0.7, C.gold);
      game.draw.circle(BALL_X + 40 + k * 120, y0 - k * 40, r0 * 0.7, C.red);
      for (var s = 0; s < 6; s++) {
        var sx = BALL_X - 75 + s * 30;
        game.draw.line(sx, y0 - 30, sx + Math.sin(t * 6 + s) * 12, y0 - 30 + k * 260, [C.red, C.gold, C.white, C.navy][s % 4], 10);
      }
      game.draw.rect(BALL_X - 60, y0 - 20, 120, 40 + k * 180, C.white);
      game.draw.rect(BALL_X - 50, y0, 100, 10, C.red);
      game.draw.rect(BALL_X - 50, y0 + 30 + k * 120, 100, 10, C.red);
    }
    // 割れ損ねた玉: 白く光って膨らみ(ヒットストップ)、しぼんで川へ落ちる
    if (stopT > 0) {
      var rr = fallR * 1.25, yy = BAR_Y + 60 + fallR;
      game.draw.line(BALL_X, BAR_Y, BALL_X, yy - rr, C.ink, 4);
      game.draw.circle(BALL_X, yy, rr + 10, '#ffffff', 0.5);
      game.draw.circle(BALL_X, yy, rr, '#ffffff');
    } else if (fallT > 0) {
      var ft = 0.9 - fallT;
      var fy = BAR_Y + 60 + fallR + ft * ft * 900;
      game.draw.circle(BALL_X + ft * 60, fy, fallR * (1 - ft * 0.5), C.gray);
      game.draw.rect(BALL_X + ft * 60 - 4, fy - fallR, 8, fallR * 2 * (1 - ft * 0.5), '#6a6a74');
    }
    // 次の玉(見せ場の数だけ吊るされる)
    if (si < 0 || popT > 0 || stopT > 0 || fallT > 0) return;
    var drop = inT > 0 ? inT / 0.5 : 0;
    var r = ballR * (puffT > 0 ? 0.93 : 1);
    var by = ballY() - drop * 260;
    var p = PATS[secs[si].key];
    var ready = secs[si].hits >= p.quota;
    game.draw.line(BALL_X, BAR_Y, BALL_X, by - r, C.ink, 4);
    if (ready) game.draw.circle(BALL_X, by, r + 14 + Math.sin(t * 20) * 6, '#ffffff', 0.55);
    game.draw.circle(BALL_X + 6, by + 8, r, '#00000022');
    game.draw.circle(BALL_X, by, r, C.gold);
    game.draw.rect(BALL_X - r * 0.55, by - r * 0.82, r * 0.22, r * 1.64, C.red);
    game.draw.rect(BALL_X + r * 0.33, by - r * 0.82, r * 0.22, r * 1.64, C.red);
    game.draw.rect(BALL_X - 3, by - r, 6, r * 2, '#a07010');
    game.draw.circle(BALL_X - r * 0.4, by - r * 0.4, r * 0.18, '#ffffff', 0.7);
    game.draw.line(BALL_X, by + r, BALL_X, by + r + 40, p.col, 10);
    game.draw.circle(BALL_X, by + r + 46, 10, p.col);
  }

  function drawFamily() {
    var t = game.time.elapsed;
    for (var i = 0; i < FAMILY.length; i++) {
      var fm = FAMILY[i];
      var x = 560 + fm.dx + walkX;
      if (cut && x > 1120) continue;
      var bob = cut ? Math.abs(Math.sin(t * 10 + i)) * 8 : beatPulse * 3;
      var fr = cut ? FOLK[Math.floor(t * 8 + i) % 2] : FOLK[0];
      game.draw.sprite(fr, fm.pal, x, 612 - bob, fm.px, { anchor: 'center' });
      if (cut && x > 760) { /* 渡りはじめた家族 */ }
    }
  }

  function drawDrummer() {
    var t = game.time.elapsed;
    var hitStopNow = stopT > 0;
    var dip = beatPulse * 8;
    ell(W / 2, FEET_Y + 6, 250, 34, '#000000', 0.25);
    var art = joyT > 0 || (over && won) ? DRUMMER_JOY : (Math.floor(t * 0.6) % 5 === 0 && (t * 0.6) % 1 < 0.12 ? DRUMMER_BLINK : DRUMMER);
    var cy = FEET_Y - 308 + dip * 0.5;
    game.draw.sprite(art, hitStopNow ? DR_WHITE : DR_PAL, W / 2, cy, 22, { anchor: 'center' });
    // 肩ひも
    game.draw.line(W / 2 - 110, cy - 10, W / 2 + 120, DRUM_Y + 10, C.white, 10);
    // 小太鼓(横から見た胴 + 上から少し見える打面)
    ell(DRUM_X, DRUM_Y + 112, 156, 28, C.gold);
    game.draw.rect(DRUM_X - 156, DRUM_Y, 312, 112, C.red);
    for (var z = 0; z < 6; z++) {
      game.draw.line(DRUM_X - 140 + z * 56, DRUM_Y + 12, DRUM_X - 112 + z * 56, DRUM_Y + 100, C.white, 5);
      game.draw.line(DRUM_X - 112 + z * 56, DRUM_Y + 12, DRUM_X - 140 + z * 56, DRUM_Y + 100, C.white, 5);
    }
    game.draw.rect(DRUM_X - 160, DRUM_Y - 6, 320, 16, C.gold);
    game.draw.rect(DRUM_X - 160, DRUM_Y + 98, 320, 16, C.gold);
    ell(DRUM_X, DRUM_Y - 4, 156, 30, C.gold);
    ell(DRUM_X, DRUM_Y - 6, 144, 25, stickT > 0 ? '#ffffff' : '#efe6d0');
    if (stickT > 0) ell(DRUM_X + (stickSide ? 50 : -50), DRUM_Y - 6, 70, 14, C.gold, 0.5);
    // 腕とばち(打つたびに左右交互に振り下ろす)
    var lDown = stickT > 0 && stickSide === 0, rDown = stickT > 0 && stickSide === 1;
    var shY = cy - 10;
    var lh = { x: W / 2 - 118, y: lDown ? DRUM_Y - 40 : DRUM_Y - 90 };
    var rh = { x: W / 2 + 118, y: rDown ? DRUM_Y - 40 : DRUM_Y - 90 };
    game.draw.line(W / 2 - 128, shY, lh.x, lh.y, hitStopNow ? '#ffffff' : C.red, 40);
    game.draw.line(W / 2 + 128, shY, rh.x, rh.y, hitStopNow ? '#ffffff' : C.red, 40);
    game.draw.line(lh.x, lh.y, lDown ? DRUM_X - 50 : DRUM_X - 40, lDown ? DRUM_Y - 8 : DRUM_Y - 230, C.wood, 12);
    game.draw.line(rh.x, rh.y, rDown ? DRUM_X + 50 : DRUM_X + 40, rDown ? DRUM_Y - 8 : DRUM_Y - 230, C.wood, 12);
    game.draw.circle(lh.x, lh.y, 24, C.white);
    game.draw.circle(rh.x, rh.y, 24, C.white);
  }

  // ---- 下の譜面札: 4つの拍の箱に打点。見せ場では打点が光り、打てた点は金・逃した点は灰 ----
  function drawCard() {
    var t = game.time.elapsed;
    var b = running ? Math.max(0, Math.min(plan.length - 1, Math.floor(songT / BAR))) : 0;
    var showing = plan[b] !== 'P';
    var key = showing ? plan[b] : (plan[b + 1] || plan[b]);
    if (!PATS[key]) key = 'A';
    var p = PATS[key];
    var si = showing ? secAtBar(b) : -1;
    var inBar = running ? (songT - b * BAR) / SPB : -1;
    var flip = 1 - cardFlip / 0.25;
    var cy0 = CARD_Y, ch = 250;
    game.draw.rect(40, cy0 - 10, W - 80, ch + 20, C.woodD);
    game.draw.rect(52, cy0, W - 104, ch, C.wood);
    var ph = ch * flip;
    var blink = cueT > 0 && Math.floor(t * 12) % 2 === 0;
    game.draw.rect(70, cy0 + 16 + (ch - 32 - (ph - 32)) / 2, W - 140, Math.max(4, ph - 32), C.paper);
    game.draw.rect(70, cy0 + 16, W - 140, 22, blink ? '#ffffff' : p.col);
    if (flip < 0.95) return;
    if (!demoMode && !over) {
      var prompt = showing ? PAT_NAMES[key] + '　点に合わせてタップ' : '次は ' + PAT_NAMES[key] + '　手本を聴く';
      txt(prompt, W / 2, cy0 - 47, 43, C.white);
      if (si >= 0) txt(Math.min(secs[si].hits, p.quota) + ' / ' + p.quota, BALL_X, BAR_Y - 36, 42, C.gold);
    }
    for (var bt = 0; bt < 4; bt++) {
      var bx = 92 + bt * 228, bw = 210;
      var on = inBar >= bt && inBar < bt + 1;
      game.draw.rect(bx, cy0 + 52, bw, 170, on ? (showing ? '#fff0b0' : '#eef4ff') : '#f6eed8');
      game.draw.rect(bx, cy0 + 214, bw, 8, on ? p.col : '#d8ccb0');
      for (var o = 0; o < p.offs.length; o++) {
        var dx = bx + 30 + p.offs[o] * 160, dy = cy0 + 138;
        var rad = o === 0 ? 30 : 22;
        var col = p.col;
        if (showing && si >= 0) {
          var n = notes[noteIndex(si, bt, o)];
          if (n.st === 1) col = n.perf ? C.gold : C.good;
          else if (n.st === 2) col = '#c8c0b0';
          if (n.st === 1) game.draw.circle(dx, dy, rad + 8, '#ffffff');
          if (!n.st && Math.abs(songT - n.t) <= p.good) {
            game.draw.circle(dx, dy, rad + 12, C.ink);
            col = C.gold;
          }
        } else if (!showing && bt >= 2 && running) {
          // 拍木が鳴らす瞬間に点が光る
          var ct = (bt + p.offs[o]);
          if (inBar >= ct && inBar < ct + 0.18) game.draw.circle(dx, dy, rad + 12, p.col, 0.4);
        }
        game.draw.circle(dx, dy, rad, col);
      }
    }
    // 拍の進み(走る針)
    if (inBar >= 0 && inBar < 4) {
      var hx = 92 + Math.floor(inBar) * 228 + 30 + (inBar % 1) * 160;
      game.draw.rect(hx - 3, cy0 + 56, 6, 162, C.ink, 0.7);
    }
  }
  function noteIndex(si, bt, o) {
    var base = 0;
    for (var i = 0; i < si; i++) base += secs[i].total;
    return base + bt * PATS[secs[si].key].offs.length + o;
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#1a2660'], [1, C.navy]]);
    game.draw.rect(0, 222, W, 8, C.gold);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 52, C.white, 'left');
    txt('BEST ' + prevBest, 40, 138, 32, C.gold, 'left');
    for (var i = 0; i < secs.length; i++) {
      var s = secs[i], x = W - 320 + i * 76, y = 78;
      var col = s.res === 'ok' ? C.gold : s.res === 'fail' ? '#4a4a5a' : '#ffffff';
      game.draw.circle(x, y, 28, col, s.res ? 1 : 0.35);
      game.draw.circle(x, y, 12, PATS[s.key].col);
    }
    if (streak >= 2) txt('x' + Math.min(16, streak), W - 60, 170, 46, C.gold, 'right');
  }

  function drawScene() {
    drawBackground();
    drawDrummer();
    if (judgeT > 0) txt(judgeW, W / 2, JUDGE_Y, 70, judgeC);
    drawCard();
  }

  // ---- ATTRACT: 8分の見せ場は打点どおりに連打してくす玉を割り、3連の見せ場は打ち足りず割り損ねる ----
  var demo = { t: 0, press: 0 };
  var DEMO_LEN = DEMO_PLAN.length * BAR;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.st !== 0 || n.t > songT + 0.005) continue;
      if (songT - n.t > 0.03) continue;
      var key = secs[n.sec].key;
      if (key === 'A' || (key === 'B' && n.k === 0)) { strike(); demo.press = 0.08; }
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var r = strike();
    if (r === 'free') game.fx.burst(x, y, { color: C.white, count: 3, speed: 90 });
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
      game.draw.hand(DRUM_X + (stickSide ? 70 : -70), DRUM_Y - (demo.press > 0 ? 10 : 70), { press: demo.press > 0, scale: 15 });
      txt(TITLE, W / 2, 86 + Math.sin(t * 3) * 4, 96, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, 1850, 52, C.gold);
      else txt('TAP TO START', W / 2, 1850, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 860, C.ink, 0.88);
      game.draw.rect(86, 316, W - 172, 828, C.navy, 0.95);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 104, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 530, 66, C.white);
      txt(opened + ' / ' + secs.length, W / 2, 630, 64, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + sloppy, W / 2, 730, 36, C.white);
      txt('x' + maxMult, W / 2, 810, 52, C.gold);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 905, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 905, 46, C.gold);
      if (!won && nearMiss < 99) txt('あと' + nearMiss + '打', W / 2, 1000, 58, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1090, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, opened: opened, total: secs.length, perfect: perfects, good: goods, miss: sloppy, maxMult: maxMult };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, BANNER_Y, 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, BANNER_Y, 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
