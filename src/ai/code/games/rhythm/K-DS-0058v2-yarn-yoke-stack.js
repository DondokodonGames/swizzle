// K-DS-0058v2-yarn-yoke-stack.js
// 毛糸倉庫の天秤積み — 裏拍ごとに棚から転がり落ちる毛糸玉を天秤棒の左右の受け皿で受け、釣り合いを崩さないよう二本の山を上へ積み上げていく
// 操作: 画面を左右に分け、左の皿に落ちる玉は左半分・右の皿の玉は右半分を押して受ける(押した瞬間で判定)。玉は2拍半前に棚の端で揺れて鳴り(棚の猫がそちらを向いて前足を上げる)、拍の頭で転がり出て、ちょうど裏拍(拍と拍のあいだ)に皿の山の天辺へ届く。届く瞬間に押すとPERFECT/GOOD。早すぎ・遅すぎは皿の縁で弾かれてMISS、押し漏らしも床へ落ちてMISS。両方の皿に同時に落ちる玉は二本指で同時に押す。玉の来ていない側の空押しは連続が切れるだけ。片側ばかり取りこぼすと天秤棒が傾き、差が2個になると棒が点滅してきしむ(崩れる前の予告)
// 終わり: 前奏1小節+8小節(120BPM・36拍・18秒・玉32個)を受け切ってCLEAR(判定点+連続+山の高さ+釣り合いボーナス)。MISS 5回、または左右の山の差が3個になって天秤が崩れたらGAME OVER
// @mechanic: stack
// @theme: yarn_warehouse_yoke_stack
// 世界観: 毛糸屋の倉庫で、店員が両端に受け皿のついた天秤棒を構え、棚の猫が押し出して裏拍ごとに落ちてくる毛糸玉を左右の皿で受け、釣り合いを保ちながら二本の山に積み上げていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・積んだ玉の数・PERFECT/GOOD/MISS数・最大コンボ・最後の左右の差
// スタイル: 8bit HANDHELD
// @art-direction: fabric
var STYLE = { bg: ['#9bbc0f', '#8bac0f'], main: ['#0f380f', '#306230', '#8bac0f'], accent: ['#306230', '#0f380f'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HANDHELD: 黄緑寄りの4階調だけで描く。低コントラスト・落ちる物の残像・液晶の網目・画面枠
  var K0 = STYLE.main[0];   // いちばん濃い
  var K1 = STYLE.main[1];
  var K2 = STYLE.bg[1];
  var K3 = STYLE.bg[0];     // いちばん明るい(液晶の地)

  var GAME_TITLE = 'YARN YOKE';
  var BPM = 120;
  var SPB = 60 / BPM;              // 1拍 0.5秒
  var LEAD = 0.05;
  var PERFECT_W = 0.05, GOOD_W = 0.11, OFF_W = 0.2;
  var READY_T = 0.8;
  var BARS = 9;                    // 前奏1小節 + 8小節 = 36拍
  var TIME_LIMIT = 18;             // 36拍 × 0.5秒
  var MISS_MAX = 5;
  var TILT_MAX = 3;                // 左右の山の差がこれに届くと崩れる
  var CX = W / 2;
  var POLE_Y = 1180, POLE_HALF = 262;
  var TRAY_X = [CX - POLE_HALF, CX + POLE_HALF];
  var SHELF_Y = 352;               // 棚の端に乗った玉の中心
  var STEP = 44, BALL_R = 29;
  var FALL = 1.5;                  // 拍の頭で転がり出て、1.5拍後の裏拍で皿に届く
  var GROUND_Y = 1292;

  // 玉の予定 [小節, 拍, 側(0=左 1=右 2=両方)]。届くのは必ずその拍の裏(+0.5拍)。
  // 全部受ければ左右の差はいつも1個以内(取りこぼした側だけ軽くなる)
  var PLAN = [
    [1, 0, 0], [1, 2, 1],
    [2, 0, 1], [2, 2, 0], [2, 3, 1],
    [3, 0, 0], [3, 1, 1], [3, 2, 0], [3, 3, 1],
    [4, 0, 0], [4, 2, 2], [4, 3, 1],
    [5, 0, 0], [5, 1, 1], [5, 2, 0], [5, 3, 1],
    [6, 0, 0], [6, 1, 2], [6, 2, 1], [6, 3, 0],
    [7, 0, 1], [7, 1, 0], [7, 2, 1], [7, 3, 2],
    [8, 0, 0], [8, 1, 1], [8, 2, 2], [8, 3, 0]
  ];
  // デモ: 左右交互→両方同時→左の1個を見送ってMISS(棒が傾く)
  var DEMO_PLAN = [
    [1, 0, 0], [1, 1, 1], [1, 2, 0], [1, 3, 1],
    [2, 0, 2], [2, 2, 0, 1], [2, 3, 1]
  ];
  var DEMO_BARS = 3;

  // ---- スプライト ----
  var CLERK_A = [
    '....kkkk....',
    '...kkkkkk...',
    '..kkwwwwkk..',
    '...wkwwkw...',
    '...wwwwww...',
    '....wmmw....',
    '..mmmmmmmm..',
    'wwmmllllmmww',
    '...mllllm...',
    '...mllllm...',
    '...mllllm...',
    '...mmmmmm...',
    '....m..m....',
    '....m..m....',
    '...kk..kk...'
  ];
  var CLERK_B = [
    '............',
    '....kkkk....',
    '...kkkkkk...',
    '..kkwwwwkk..',
    '...wkwwkw...',
    '...wwwwww...',
    '....wkkw....',
    'wwmmmmmmmmww',
    '...mllllm...',
    '...mllllm...',
    '...mllllm...',
    '...mmmmmm...',
    '...m....m...',
    '..m......m..',
    '..kk....kk..'
  ];
  var CLERK_C = [
    '....kkkk....',
    '...kkkkkk...',
    '..kkwwwwkk..',
    '...wkwwkw...',
    '...kwwwwk...',
    '....wkkw....',
    '..mmmmmmmm..',
    'wwmmllllmmww',
    '...mllllm...',
    '...mllllm...',
    '...mllllm...',
    '...mmmmmm...',
    '...m....m...',
    '...m....m...',
    '..kk....kk..'
  ];
  var CLERK_PAL = { k: K0, w: K3, m: K1, l: K2 };
  var CAT_A = [
    'k.....k.',
    'kk...kk.',
    'kkkkkkk.',
    'kwkkkwk.',
    'kkkkkkk.',
    '.kkkkkk.k',
    '.kkkkkkkk',
    '.k.k.k.k.'
  ];
  var CAT_B = [
    'k.....k.',
    'kk...kk.',
    'kkkkkkk.',
    'kwkkkwk.',
    'kkkkkkkk',
    '.kkkkkk.k',
    '.kkkkkkkk',
    '...k.k.k.'
  ];
  var CAT_PAL = { k: K0, w: K3 };
  var MINI_BALL = ['.kkk.', 'kwkwk', 'kkwkk', 'kwkwk', '.kkk.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, balls, endT, running, songT, schedB, beatN, offN, readyT, realT, hitStop;
  var score, combo, maxCombo, perfects, goods, misses, stacks, tiltVis, warned;
  var over, won, outroT, prevBest, missFx, drops, tumble, ms10, ms20, ms30;
  var beatPulse, offPulse, padT, armT, catDir, catPaw, poleTrail;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function buildSong() {
    var plan = demoMode ? DEMO_PLAN : PLAN;
    var nb = demoMode ? DEMO_BARS : BARS;
    balls = [];
    for (var i = 0; i < plan.length; i++) {
      var p = plan[i];
      var t = (p[0] * 4 + p[1] + 0.5) * SPB;
      var sides = p[2] === 2 ? [0, 1] : [p[2]];
      for (var k = 0; k < sides.length; k++) {
        balls.push({ t: t, side: sides[k], res: '', idx: balls.length, ticked: false, rolled: false, pair: p[2] === 2, fail: !!p[3], trail: [], hue: (i + k) % 3 });
      }
    }
    endT = nb * 4 * SPB;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong();
    running = demoMode; songT = 0; schedB = 0; beatN = -1; offN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0;
    stacks = [[], []]; tiltVis = 0; warned = false;
    over = false; won = false; outroT = 0; prevBest = game.best;
    missFx = null; drops = []; tumble = null; ms10 = false; ms20 = false; ms30 = false;
    beatPulse = 0; offPulse = 0; padT = [0, 0]; armT = [0, 0]; catDir = 0; catPaw = 0; poleTrail = [];
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function diff() { return stacks[0].length - stacks[1].length; }

  // ---- 伴奏(オリジナル・Cメジャー)。拍の頭はベース、裏拍に刻みの和音(裏で受けるので裏を強く) ----
  var BASS = ['C3', 'C3', 'G2', 'G2', 'A2', 'A2', 'F2', 'G2'];
  var STAB = ['E5', 'G5', 'D5', 'B4', 'C5', 'E5', 'A4', 'B4'];
  var LINE = ['G4', 'R', 'C5', 'R', 'E5', 'D5', 'C5', 'R', 'A4', 'R', 'C5', 'D5', 'E5', 'R', 'D5', 'R'];
  function playBeat(b) {
    if (demoMode) return;
    var intro = b < 4;
    var i8 = b % 8;
    game.audio.melody([[LINE[b % 16], 0.5], [STAB[i8], 0.5]], {
      tempo: BPM, wave: 'square', volume: intro ? 0.016 : 0.026,
      bass: [[BASS[i8], 0.5], ['R', 0.5]], bassWave: 'triangle', bassVolume: b % 4 === 0 ? 0.15 : 0.11
    });
    game.audio.melody([['R', 0.5], [2400, 0.06], ['R', 0.44]], { tempo: BPM, wave: 'square', volume: intro ? 0.05 : 0.02 });
    if (intro) game.audio.tone(b % 4 === 0 ? 880 : 660, 0.04, { wave: 'triangle', volume: 0.06 });
    if (warned && !intro) game.audio.tone(170, 0.12, { wave: 'sawtooth', volume: 0.035, slide: -30 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < BARS_OF() * 4 && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (songT >= (beatN + 1) * SPB && beatN + 1 < BARS_OF() * 4) { beatN++; beatPulse = 1; }
    var k = Math.floor(songT / SPB - 0.5);
    if (k > offN) { offN = k; offPulse = 1; }
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (b.res) continue;
      if (!b.ticked && songT >= b.t - (FALL + 1) * SPB) {
        b.ticked = true; catDir = b.side === 0 ? -1 : 1; catPaw = 0;
        sfx(b.side === 0 ? 1500 : 1800, 0.03, { wave: 'square', volume: 0.03 });
      }
      if (!b.rolled && songT >= b.t - FALL * SPB) {
        b.rolled = true; catPaw = 0.2;
        sfx(b.side === 0 ? 900 : 1100, 0.05, { wave: 'triangle', volume: 0.05, slide: -300 });
      }
      if (songT > b.t + GOOD_W + 0.02) { missBall(b); if (over || hitStop > 0) return; }
    }
    if (songT >= endT + 0.1) {
      running = false;
      if (!demoMode && !over) finish(true);
    }
  }
  function BARS_OF() { return demoMode ? DEMO_BARS : BARS; }

  function trayY(s) { return POLE_Y - 14 + (s === 0 ? 1 : -1) * tiltVis * 15; }
  function ballY(s, n) { return trayY(s) - 12 - BALL_R - n * STEP; }
  function landIndex(b) {
    var n = stacks[b.side].length;
    for (var i = 0; i < balls.length; i++) {
      var o = balls[i];
      if (o !== b && o.side === b.side && !o.res && o.t < b.t) n++;
    }
    return n;
  }
  function ballPos(b) {
    var t0 = b.t - FALL * SPB;
    var x = TRAY_X[b.side];
    if (songT < t0) {
      var wob = songT >= b.t - (FALL + 1) * SPB ? Math.sin(songT * 40) * 5 : 0;
      return { x: x + wob, y: SHELF_Y, air: false };
    }
    var p = (songT - t0) / (FALL * SPB);
    var land = ballY(b.side, landIndex(b));
    return { x: x, y: SHELF_Y + (land - SHELF_Y) * p * p, air: true };
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function pressSide(s) {
    if (!running || hitStop > 0 || over) return;
    padT[s] = 0.16; armT[s] = 0.14;
    var best = null, bd = 99;
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (b.res || b.side !== s) continue;
      var d = Math.abs(songT - b.t);
      if (d < bd) { bd = d; best = b; }
    }
    if (!best || bd > OFF_W) { breakCombo(s); return; }
    if (bd > GOOD_W) { missBall(best); return; }
    catchBall(best, songT - best.t);
  }

  function catchBall(b, d) {
    var w = Math.abs(d) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    b.res = w;
    var st = stacks[b.side];
    var top = st.length ? st[st.length - 1].dx : 0;
    var dx = w === 'PERFECT' ? top * 0.4 : clamp(top + (d < 0 ? -7 : 7), -16, 16);
    st.push({ dx: dx, flash: 0.22, hue: b.hue });
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += (w === 'PERFECT' ? 100 : 50) + Math.min(combo, 10) * 10;
    var x = TRAY_X[b.side], y = ballY(b.side, st.length - 1);
    if (demoMode) game.fx.popup(w, x, y - 70, { color: K0, size: 44 });
    else game.feedback.good(x, y - 70, { text: w, color: w === 'PERFECT' ? K0 : K1, size: w === 'PERFECT' ? 52 : 42, count: 8, volume: 0.1 });
    game.fx.burst(x, y, { color: w === 'PERFECT' ? K0 : K1, count: 8, speed: 200 });
    var notes = [523, 587, 659, 698, 784, 880, 988, 1047];
    sfx(notes[st.length % notes.length] * (b.side ? 1.5 : 1), 0.07, { wave: 'square', volume: 0.06 });
    checkTilt(b);
    var total = stacks[0].length + stacks[1].length;
    if (!demoMode && total === 10 && !ms10) {
      ms10 = true; game.audio.play('se_milestone', 0.5);
      game.fx.popup('NICE 10', CX, 700, { color: K0, size: 80 });
    }
    if (!demoMode && total === 20 && !ms20) {
      ms20 = true; game.audio.play('se_milestone', 0.6);
      game.fx.popup('20!', CX, 660, { color: K0, size: 100 });
    }
    if (!demoMode && total === 30 && !ms30) {
      ms30 = true; game.audio.play('se_milestone', 0.7);
      game.fx.popup('30!', CX, 620, { color: K0, size: 120 });
      for (var i = 0; i < 4; i++) game.fx.burst(200 + i * 230, 560, { color: i % 2 ? K0 : K1, count: 12, speed: 300 });
    }
  }

  function breakCombo(s) {
    if (combo > 0 && !demoMode) game.feedback.bad(TRAY_X[s], 1640, { text: null, shake: 2, volume: 0.1, flashColor: K2 });
    else sfx(260, 0.05, { wave: 'square', volume: 0.03 });
    combo = 0;
  }

  function missBall(b) {
    var p = ballPos(b);
    b.res = 'miss';
    misses++; combo = 0;
    hitStop = 0.4;
    missFx = { x: p.x, y: p.y, t: 0.4, side: b.side };
    sfx(150, 0.28, { wave: 'sawtooth', volume: 0.05, slide: -70 });
    if (demoMode) { game.fx.popup('MISS', p.x, p.y - 80, { color: K0, size: 54 }); game.fx.shake(4, 0.2); }
    else game.feedback.bad(p.x, p.y - 80, { text: 'MISS', shake: 9, flashColor: K3 });
    checkTilt();
    if (!demoMode && !over && misses >= MISS_MAX) finish(false);
  }

  function checkTilt(caught) {
    var d = Math.abs(diff());
    var was = warned;
    warned = d >= TILT_MAX - 1;
    if (warned && !was) {
      sfx(190, 0.2, { wave: 'sawtooth', volume: 0.05, slide: -40 });
      if (!demoMode) game.fx.shake(5, 0.25);
    }
    if (demoMode || over || d < TILT_MAX) return;
    var lighter = diff() > 0 ? 1 : 0;
    var canBalance = caught && caught.pair && balls.some(function(ball) {
      return ball.t === caught.t && ball.side === lighter && !ball.res &&
        Math.abs(songT - ball.t) <= GOOD_W;
    });
    if (!canBalance) finish(false);
  }

  function dropMissed() {
    if (!missFx) return;
    drops.push({ x: missFx.x, y: missFx.y, vx: (missFx.side === 0 ? -1 : 1) * 160, vy: 60, life: 1.4, tail: [] });
    if (!demoMode) game.audio.play('se_break', 0.25);
    missFx = null;
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.3; running = false;
    if (ok) {
      var d = Math.abs(diff());
      score += (stacks[0].length + stacks[1].length) * 20 + (d === 0 ? 300 : 0) + Math.max(0, MISS_MAX - 1 - misses) * 80;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(120 + i * 140, 480 + (i % 3) * 150, { color: i % 2 ? K0 : K1, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
      tumble = [];
      var dir = diff() >= 0 ? -1 : 1;
      for (var s = 0; s < 2; s++) {
        for (var k = 0; k < stacks[s].length; k++) {
          tumble.push({ x: TRAY_X[s] + stacks[s][k].dx, y: ballY(s, k), vx: dir * (90 + k * 16) + (s - 0.5) * 60, vy: -100 - k * 10, hue: stacks[s][k].hue });
        }
      }
      stacks = [[], []];
    }
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (missFx) missFx.t = hitStop;
      if (hitStop <= 0) dropMissed();
      return;
    }
    stepPlay(dt);
    physics(dt);
  }

  function physics(dt) {
    tiltVis += (diff() - tiltVis) * Math.min(1, dt * 6);
    for (var i = drops.length - 1; i >= 0; i--) {
      var o = drops[i];
      o.tail.push({ x: o.x, y: o.y }); if (o.tail.length > 8) o.tail.shift();
      o.vy += 1500 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt;
      if (o.y > GROUND_Y + 60) { o.y = GROUND_Y + 60; o.vy *= -0.4; }
      if (o.life <= 0) drops.splice(i, 1);
    }
    if (tumble) {
      for (var k = 0; k < tumble.length; k++) {
        var tb = tumble[k];
        tb.vy += 1500 * dt; tb.x += tb.vx * dt; tb.y += tb.vy * dt;
        if (tb.y > GROUND_Y + 60) { tb.y = GROUND_Y + 60; tb.vy *= -0.35; tb.vx *= 0.8; }
      }
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var s = x < CX ? 0 : 1;
    game.audio.tone(s ? 820 : 620, 0.03, { wave: 'square', volume: 0.03 });
    pressSide(s);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 3, { size: sz, color: K2, bold: true, align: align || 'center', font: 'monospace' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: 'monospace' });
  }
  function box(x, y, w, h, col, lw) {
    game.draw.rect(x, y, w, lw, col); game.draw.rect(x, y + h - lw, w, lw, col);
    game.draw.rect(x, y, lw, h, col); game.draw.rect(x + w - lw, y, lw, h, col);
  }
  function drawBall(x, y, r, hue, a, white) {
    var al = a === undefined ? 1 : a;
    if (white) { game.draw.circle(x, y, r + 3, K1, al); game.draw.circle(x, y, r, K3, al); return; }
    game.draw.circle(x, y, r + 3, K0, al);
    game.draw.circle(x, y, r, hue === 1 ? K2 : K1, al);
    var c = hue === 1 ? K1 : K2;
    game.draw.line(x - r * 0.8, y - r * 0.3, x + r * 0.6, y - r * 0.75, c, 4);
    game.draw.line(x - r * 0.85, y + r * 0.15, x + r * 0.85, y - r * 0.25, c, 4);
    game.draw.line(x - r * 0.6, y + r * 0.6, x + r * 0.8, y + r * 0.3, c, 4);
    game.draw.circle(x - r * 0.35, y - r * 0.35, r * 0.18, K3, al * 0.7);
  }

  function drawBackdrop() {
    var t = game.time.elapsed;
    game.draw.gradient(230, GROUND_Y, [[0, K2], [0.45, K3], [1, K3]]);
    // 奥の棚(低コントラストの区切りと、小さな毛糸の山)
    for (var r = 0; r < 4; r++) {
      var sy = 520 + r * 190;
      game.draw.rect(40, sy, W - 80, 10, K2);
      for (var c = 0; c < 9; c++) {
        var bx = 90 + c * 112, by = sy - 26;
        game.draw.circle(bx, by, 22, (c + r) % 2 ? K2 : K1, 0.35);
        game.draw.circle(bx + 30, by + 6, 16, K2, 0.35);
      }
    }
    // 天井の裸電球(拍の頭でふっと明るくなる)
    game.draw.line(CX, 230, CX, 262, K1, 3);
    game.draw.circle(CX, 276, 18 + beatPulse * 4, K3);
    game.draw.circle(CX, 276, 26 + beatPulse * 10, K3, 0.3);
    // 手前の棚板と二つの口
    game.draw.rect(90, SHELF_Y + BALL_R, W - 180, 18, K0);
    game.draw.rect(90, SHELF_Y + BALL_R + 18, W - 180, 8, K1);
    for (var s = 0; s < 2; s++) {
      var x0 = TRAY_X[s];
      game.draw.rect(x0 - 52, SHELF_Y + BALL_R - 6, 104, 6, K1);
      game.draw.rect(x0 - 56, SHELF_Y + BALL_R + 26, 6, 40, K1);
      game.draw.rect(x0 + 50, SHELF_Y + BALL_R + 26, 6, 40, K1);
    }
    for (var b = 0; b < 6; b++) game.draw.rect(120 + b * 170, SHELF_Y + BALL_R + 26, 10, 40, K1);
    // 棚の猫(玉の側を向き、拍の頭で前足を出す)
    var catX = CX + catDir * 70, catY = SHELF_Y - 4 + (beatPulse > 0.6 ? -4 : 0);
    game.draw.sprite(catPaw > 0 ? CAT_B : CAT_A, CAT_PAL, catX, catY, 9, { anchor: 'center', flipX: catDir > 0 });
    // 床
    game.draw.rect(0, GROUND_Y, W, 1440 - GROUND_Y, K2);
    for (var f = 0; f < 4; f++) game.draw.rect(0, GROUND_Y + 14 + f * 34, W, 3, K1, 0.5);
    // 木箱(右下)と左の糸車
    box(900, GROUND_Y - 96, 120, 96, K1, 6);
    game.draw.line(900, GROUND_Y - 96, 1020, GROUND_Y, K1, 4);
    game.draw.circle(110, GROUND_Y - 70, 52, K1, 0.5);
    var sa = t * 2;
    for (var sp = 0; sp < 3; sp++) {
      var an = sa + sp * Math.PI / 3;
      game.draw.line(110 - Math.cos(an) * 50, GROUND_Y - 70 - Math.sin(an) * 50, 110 + Math.cos(an) * 50, GROUND_Y - 70 + Math.sin(an) * 50, K1, 3);
    }
  }

  function drawFalling() {
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (b.res) continue;
      if (songT < b.t - (FALL + 2.5) * SPB) continue;
      var p = ballPos(b);
      if (p.air) {
        // 残像(携帯液晶のにじみ)
        b.trail.push({ x: p.x, y: p.y }); if (b.trail.length > 4) b.trail.shift();
        for (var k = 0; k < b.trail.length - 1; k++) drawBall(b.trail[k].x, b.trail[k].y, BALL_R, b.hue, 0.18 + k * 0.08);
      } else if (b.ticked && Math.floor(songT * 8) % 2 === 0) {
        game.draw.line(p.x - 46, p.y - 34, p.x - 36, p.y - 20, K0, 4);
        game.draw.line(p.x + 46, p.y - 34, p.x + 36, p.y - 20, K0, 4);
      }
      drawBall(p.x, p.y, BALL_R, b.hue, 1);
      if (!p.air && b.pair) game.draw.rect(p.x - 6, p.y - BALL_R - 22, 12, 12, K0);
    }
    if (missFx) {
      var sc = 1.15 + (0.4 - missFx.t) * 0.8;
      drawBall(missFx.x, missFx.y, BALL_R * sc + 4, 0, 1, true);
      game.draw.circle(missFx.x, missFx.y, BALL_R * sc + 8, K0, 0.25);
    }
    for (var d = 0; d < drops.length; d++) {
      var o = drops[d];
      for (var q = 1; q < o.tail.length; q++) game.draw.line(o.tail[q - 1].x, o.tail[q - 1].y, o.tail[q].x, o.tail[q].y, K1, 3);
      drawBall(o.x, o.y, BALL_R * 0.9, 0, clamp(o.life, 0, 1));
    }
  }

  function drawYoke() {
    var t = game.time.elapsed;
    var ang = tiltVis * 0.06;
    var lx = CX - Math.cos(ang) * POLE_HALF, ly = POLE_Y + Math.sin(ang) * POLE_HALF;
    var rx = CX + Math.cos(ang) * POLE_HALF, ry = POLE_Y - Math.sin(ang) * POLE_HALF;
    // 棒の残像
    poleTrail.push({ ly: ly, ry: ry }); if (poleTrail.length > 4) poleTrail.shift();
    for (var k = 0; k < poleTrail.length - 1; k++) game.draw.line(lx, poleTrail[k].ly, rx, poleTrail[k].ry, K1, 6);
    var flashOn = warned && Math.floor(t * 8) % 2 === 0;
    game.draw.line(lx, ly, rx, ry, flashOn ? K3 : K0, 12);
    game.draw.line(lx, ly - 4, rx, ry - 4, flashOn ? K0 : K1, 3);
    // 受け皿と山
    for (var s = 0; s < 2; s++) {
      var tx = TRAY_X[s], ty = trayY(s) - (armT[s] > 0 ? 6 : 0);
      for (var i = 0; i < stacks[s].length; i++) {
        var st = stacks[s][i];
        var sway = Math.sin(t * 3 + i * 0.4) * (warned ? 2.2 : 0.6) * i * 0.4;
        var col = st.flash > 0;
        drawBall(tx + st.dx + sway, ballY(s, i) - (armT[s] > 0 ? 6 : 0), BALL_R, st.hue, 1, col);
        if (st.flash > 0) st.flash -= game.time.delta;
      }
      game.draw.rect(tx - 70, ty - 12, 140, 14, K0);
      game.draw.rect(tx - 58, ty + 2, 116, 8, K1);
      game.draw.line(tx, ty + 10, s === 0 ? lx + 10 : rx - 10, s === 0 ? ly : ry, K0, 6);
    }
    // 店員(押した側へ肩を入れる。傾きが危ないと顔をしかめる)
    var pressing = armT[0] > 0 || armT[1] > 0;
    var art = warned ? CLERK_C : (pressing || beatPulse > 0.7 ? CLERK_B : CLERK_A);
    game.draw.sprite(art, CLERK_PAL, CX + tiltVis * 4, POLE_Y + 6, 12, { anchor: 'center' });
    for (var tb = 0; tumble && tb < tumble.length; tb++) drawBall(tumble[tb].x, tumble[tb].y, BALL_R, tumble[tb].hue, 1);
  }

  // 親指ゾーン: 左右2枚の受けパッド。次の玉が来る側は輪が縮み、届く裏拍でぴたりと重なる
  function drawPads() {
    game.draw.rect(0, 1440, W, H - 1440, K2);
    game.draw.rect(0, 1440, W, 6, K0);
    for (var s = 0; s < 2; s++) {
      var x0 = s * 540 + 24, cx = s * 540 + 270, cy = 1680;
      var near = running && !over && hitStop <= 0 && balls.find(function(b) {
        return b.side === s && !b.res && Math.abs(songT - b.t) <= GOOD_W;
      });
      var lit = padT[s] > 0 || !!near;
      if (lit) game.draw.rect(x0, 1468, 492, 420, K3);
      box(x0, 1468, 492, 420, lit ? K0 : K1, lit ? 8 : 5);
      game.draw.rect(cx - 90, cy + 34, 180, 16, K0);
      game.draw.rect(cx - 70, cy + 50, 140, 8, K1);
      label(s === 0 ? '左の皿' : '右の皿', cx, cy + 144, 39, K0);
      if (near) label(near.pair ? '両側で受ける' : 'いま受ける', cx, cy - 147, 38, K0);
      game.draw.sprite(MINI_BALL, { k: K0, w: K2 }, cx, cy, 12, { anchor: 'center', alpha: 0.6 });
      var next = null;
      for (var i = 0; i < balls.length; i++) if (balls[i].side === s && !balls[i].res && balls[i].t > songT - GOOD_W) { next = balls[i]; break; }
      if (next && running) {
        var pr = (next.t - songT) / (FALL * SPB);
        if (pr <= 1.3) {
          var r = 76 + clamp(pr, 0, 1.3) * 120;
          var a = clamp(1.4 - pr, 0.3, 1);
          for (var q = 0; q < 24; q++) {
            var a1 = q / 24 * Math.PI * 2, a2 = (q + 1) / 24 * Math.PI * 2;
            game.draw.line(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, cx + Math.cos(a2) * r, cy + Math.sin(a2) * r, K0, 5 * a + 1);
          }
          if (next.pair) game.draw.rect(cx - 8, cy - r - 26, 16, 16, K0);
        }
      }
    }
  }

  function drawLcd() {
    for (var y = 0; y < H; y += 6) game.draw.rect(0, y, W, 1, K1, 0.07);
    for (var x = 0; x < W; x += 6) game.draw.rect(x, 0, 1, H, K1, 0.05);
    // 画面枠
    box(0, 0, W, H, K0, 12);
    box(14, 14, W - 28, H - 28, K1, 3);
  }

  function drawScene() {
    drawBackdrop();
    drawFalling();
    drawYoke();
    drawPads();
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, K3);
    game.draw.rect(0, 222, W, 8, K0);
    label('SCORE ' + score, 48, 74, 44, K0, 'left');
    label('BEST ' + prevBest, 48, 126, 28, K1, 'left');
    var total = stacks[0].length + stacks[1].length;
    label(total + ' / ' + balls.length, W - 48, 74, 44, K0, 'right');
    for (var i = 0; i < MISS_MAX; i++) {
      game.draw.sprite(MINI_BALL, { k: i < MISS_MAX - misses ? K0 : K2, w: i < MISS_MAX - misses ? K2 : K3 }, W - 330 + i * 64, 126, 7, { anchor: 'center' });
    }
    // 拍のランプ: 小さい四角=拍の頭、大きい玉=裏拍(ここで受ける)
    var cur = beatN >= 0 ? beatN % 4 : -1;
    var offCur = offN >= 0 ? offN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var lx = 300 + b * 150;
      var on = b === cur;
      game.draw.rect(lx - 9, 182 - 9, 18, 18, on ? K0 : K2);
      var ox = lx + 75, oon = b === offCur && offPulse > 0.15;
      game.draw.circle(ox, 182, oon ? 20 + offPulse * 6 : 14, oon ? K0 : K1, oon ? 1 : 0.5);
    }
    if (combo >= 2) label(combo + ' COMBO', W - 48, 192, 28, K1, 'right');
    // 左右の差のメーター
    var d = diff();
    game.draw.rect(60, 196, 160, 6, K2);
    game.draw.rect(140 - 3 + clamp(-d, -2, 2) * 30, 186, 6, 26, warned ? (Math.floor(game.time.elapsed * 8) % 2 ? K0 : K2) : K0);
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 216, W * progress, 6, K1);
  }

  function drawResult(t) {
    var y0 = H * 0.25, hh = H * 0.37;
    game.draw.rect(70, y0, W - 140, hh, K3, 0.95);
    box(70, y0, W - 140, hh, K0, 8);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 88, K0);
    label('SCORE ' + score, W / 2, H * 0.36, 56, K0);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 32, K1);
    label((perfects + goods) + ' / ' + balls.length, W / 2, H * 0.45, 48, K0);
    label('COMBO ' + maxCombo, W / 2, H * 0.49, 36, K1);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.54, 54, Math.floor(t * 6) % 2 ? K0 : K1);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 40, K1);
    if (!won) {
      var left = 0;
      for (var i = 0; i < balls.length; i++) if (!balls[i].res) left++;
      label('あと' + Math.max(1, left) + '個', W / 2, H * 0.215, 56, K0);
    }
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 34, K0);
  }

  // ---- ATTRACT: 実ロジックで左右・同時の玉を裏拍に受ける。6個目は見送って床へ落とし、棒が傾く ----
  var demo = { t: 0, press: [0, 0], done: {} };
  var DEMO_LEN = DEMO_BARS * 4 * SPB + 1.8;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.press = [0, 0]; }
    for (var s = 0; s < 2; s++) if (demo.press[s] > 0) demo.press[s] -= dt;
    tickWorld(dt);
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (b.res || demo.done[b.idx]) continue;
      if (running && hitStop <= 0 && songT >= b.t - 0.012) {
        demo.done[b.idx] = true;
        if (!b.fail) { pressSide(b.side); demo.press[b.side] = 0.16; }
      }
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    offPulse = Math.max(0, offPulse - dt * 4);
    if (catPaw > 0) catPaw -= dt;
    for (var p = 0; p < 2; p++) { if (padT[p] > 0) padT[p] -= dt; if (armT[p] > 0) armT[p] -= dt; }

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      for (var hs = 0; hs < 2; hs++) {
        var pr = demo.press[hs] > 0;
        game.draw.hand(hs * 540 + 290, (pr ? 1700 : 1650) + Math.sin(t * 3 + hs) * 6, { press: pr, scale: 13 });
      }
      game.draw.rect(0, 0, W, 230, K3);
      game.draw.rect(0, 222, W, 8, K0);
      label(GAME_TITLE, W / 2, 104 + Math.sin(t * 3) * 4, 90, K0);
      label('HI-SCORE ' + game.best, W / 2, 186, 34, K1);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.962, 44, K0);
      else label('TAP TO START', W / 2, H * 0.962, 40, K1);
      drawLcd();
      return;
    }

    if (state === S.RESULT) {
      physics(dt);
      drawScene();
      drawHud();
      drawResult(t);
      drawLcd();
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    if (over) {
      outroT -= dt;
      if (hitStop > 0) { hitStop -= dt; if (missFx) missFx.t = hitStop; if (hitStop <= 0) dropMissed(); }
      else physics(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, stacked: stacks[0].length + stacks[1].length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, balance: Math.abs(diff()) };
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
      game.draw.rect(0, H * 0.42, W, 170, K3, 0.9);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 92, 108, K0);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.46, 100, K0);
    else if (over) drawResult(t);
    drawLcd();
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
