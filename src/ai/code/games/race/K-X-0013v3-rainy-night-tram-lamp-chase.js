// K-X-0013v3-rainy-night-tram-lamp-chase.js
// 雨夜の路面電車 — 拍ごとに一つずつ伸びていく軌道の灯を、指先の路面電車で拍の速さのまま追い、線の終わりの停留所の拍まで離れずについていく。拍は区間ごとに速くなる
// 操作: 画面を押したまま指を動かすと、指の少し上に路面電車がついてくる(最高速あり。指を離すと止まる)。光の線は拍ごとに次の灯まで伸び、灯の外側の輪が縮み切る拍の頭に電車がその灯の上にいればPERFECT、少しずれていればGOOD、少し遅れて(0.15秒以内)灯に入ってもGOOD、間に合わなければMISS。次の灯は1拍前から点滅し、その次の灯も薄く見える。伸びる線から離れすぎると電車の上で赤い火花が散り警告音が鳴る(MISSの予告)。8つ目の灯は停留所で、拍どおりに着くと傘の客が乗ってくる。区間が終わる1小節前に鐘が二度鳴って上の速度灯が点滅し、次の区間は拍が速くなる(92→108→124→140BPM)
// 終わり: 前奏1小節+4区間(灯32個・約19.6秒)を走り切ってMISS 4回以内ならCLEAR(判定点×区間の速さ+連続+停留所BONUS)。MISS 5回で運転を交代させられてGAME OVER
// @mechanic: drag_follow
// @theme: rainy_night_tram_lamp_chase
// 世界観: 雨の夜の港町を走る路面電車の運転士が、拍ごとに一つずつ灯っていく軌道の灯を追いかけ、だんだん速まる拍の中で停留所ごとに傘の客を乗せながら終点まで走り抜ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・灯を追えた数・PERFECT/GOOD/MISS数・乗せた客の数・最大コンボ
// スタイル: MODERN AD-GAME
// @art-direction: metal
var STYLE = { bg: ['#0c0a2c', '#2a1460', '#4a1a6a'], main: ['#ffd23f', '#22e3ff', '#ff3fa4'], accent: ['#ffffff', '#3dff7a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODERN AD-GAME: 高彩度・高コントラスト。全部に太い濃紺の縁取り、大きいアイコン、飛ぶ数字
  var C = {
    night: STYLE.bg[0], dusk: STYLE.bg[1], plum: STYLE.bg[2],
    yellow: STYLE.main[0], cyan: STYLE.main[1], pink: STYLE.main[2],
    white: STYLE.accent[0], green: STYLE.accent[1],
    ink: '#120a24', red: '#ff3344', orange: '#ff9a1f', roof: '#2c2a5a', roofLite: '#3e3c78', street: '#1a1840'
  };
  var STAGE_COL = [C.cyan, C.green, C.yellow, C.pink];

  var TITLE = 'RAIN TRAM';
  var BPMS = [92, 108, 124, 140];
  var INTRO = 4;                   // 前奏1小節
  var TIME_LIMIT = 20;             // 36拍=19.57秒。放置でも READY 0.8 + 20 + 余韻 1.6 = 22.4秒以内に終わる
  var LEAD = 0.06;
  var LATE_W = 0.15;               // 拍の頭からの遅れの窓
  var P_R = 44, G_R = 80, WARN_R = 135;
  var MAX_MISS = 5;
  var HIT_STOP = 0.36;
  var OFFSET = 100;                // 電車は指の少し上
  var MAX_SPD = 2300;
  var START = { x: 180, y: 1300 };
  var LINES = [
    [[180, 1110], [200, 920], [280, 740], [420, 620], [600, 600], [760, 660], [880, 790], [900, 980]],
    [[820, 1150], [650, 1250], [470, 1230], [320, 1130], [250, 960], [300, 790], [440, 690], [620, 700]],
    [[780, 610], [900, 470], [820, 340], [640, 350], [480, 450], [320, 380], [170, 470], [200, 650]],
    [[330, 770], [500, 850], [680, 900], [840, 1000], [800, 1170], [620, 1230], [450, 1170], [330, 1310]]
  ];
  var DEMO_START = { x: 300, y: 1150 };
  var DEMO_LINES = [[[330, 960], [470, 830], [650, 800], [800, 900]], [[820, 1080], [680, 1200], [500, 1210], [360, 1120]]];
  var DEMO_BPMS = [100, 132];
  var DEMO_FAIL = 6;               // デモはこの拍の灯で指を止めてしまう(遅れてMISSの実演)

  // 伴奏(オリジナル): 雨の夜の歩くベース+ゆるい8分の旋律。区間ごとにテンポが上がる
  var MEL = [
    ['E5', 'R', 'G5', 'A5', 'R', 'G5', 'E5', 'R'],
    ['D5', 'R', 'E5', 'G5', 'R', 'E5', 'D5', 'B4'],
    ['C5', 'R', 'E5', 'G5', 'A5', 'R', 'G5', 'E5'],
    ['D5', 'E5', 'R', 'G5', 'R', 'A5', 'B5', 'R']
  ];
  var BASS = [['C3', 'E3', 'G3', 'A3'], ['A2', 'C3', 'E3', 'G3'], ['F2', 'A2', 'C3', 'D3'], ['G2', 'B2', 'D3', 'F3']];

  // ---- スプライト(太い縁取りで描く) ----
  var TRAM_PAL = { k: '#120a24', y: '#ffd23f', c: '#22e3ff', w: '#ffffff', h: '#fff6b0', r: '#ff3fa4', d: '#c89a10' };
  var TRAM_A = [
    '.....kkk......',
    '......k.......',
    '..kkkkkkkkkk..',
    '.kyyyyyyyyyyk.',
    'kyccccccccccyk',
    'kyckkcccckkcyk',
    'kyckwcccckwcyk',
    'kyccccccccccyk',
    'kyyyyyyyyyyyyk',
    'kyhhyyyyyyhhyk',
    'kyrrrrrrrrrryk',
    'kddddddddddddk',
    '.kk........kk.'
  ];
  var TRAM_B = TRAM_A.slice(0, 9).concat(['kywwyyyyyywwyk']).concat(TRAM_A.slice(10));
  var TRAM_OOPS = TRAM_A.slice(0, 5).concat(['kycwwccccwwcyk', 'kyckkcccckkcyk', 'kycccckkccccyk']).concat(TRAM_A.slice(8));
  var CAR = [
    '..kkkkkkkk..',
    '.kyyyyyyyyk.',
    'kyccyyyyccyk',
    'kyccyyyyccyk',
    'kyyyyyyyyyyk',
    'kyrrrrrrrryk',
    'kddddddddddk',
    '.kk......kk.'
  ];
  var DRV_PAL = { k: '#120a24', n: '#2a3aa0', m: '#4a5ad0', y: '#ffd23f', s: '#ffc89a', t: '#d8906a', w: '#ffffff', b: '#2a3aa0' };
  var DRV_A = [
    '...kkkkkkkk...',
    '..knnnnnnnnk..',
    '..knnnyynnnk..',
    '.kkkkkkkkkkkk.',
    '..ksssssssk...',
    '..kskssskssk..',
    '..ksssssstsk..',
    '..ksssttsssk..',
    '...kssssssk...',
    '.kkbbbwwbbbkk.',
    'kbbbbbwwbbbbbk',
    'kbbybbwwbbybbk',
    'kbbbbbbbbbbbbk'
  ];
  var DRV_B = DRV_A.slice(0, 7).concat(['..ksskkkssk...']).concat(DRV_A.slice(8));
  var DRV_OOPS = DRV_A.slice(0, 5).concat(['..kwkssswkk...', '..kkksssksk...', '..ksskkkssk...']).concat(DRV_A.slice(8));
  var PAX_PAL = { p: '#ff3fa4', q: '#22e3ff', k: '#120a24', s: '#ffc89a', b: '#3dff7a', w: '#ffffff' };
  var PAX = ['..ppp..', '.ppppp.', 'ppwpppp', '...k...', '..sss..', '..sks..', '.bbbbb.', '.bbbbb.', '..b.b..'];
  var PAX2 = ['..qqq..', '.qqqqq.', 'qqwqqqq', '...k...', '..sss..', '..sks..', '.bbbbb.', '.bbbbb.', '.b...b.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bpms, lamps, beatT, lineStart, nBeats, endT, running, songT, beatN, schedBar, readyT, beatPulse;
  var tram, finger, hist, stopT, failLamp, oopsT, drvAct, judgeW, judgeT, judgeX, judgeY, warnT, warnBeep, annT, annStage, stageNow, flashT;
  var score, perfects, goods, misses, followed, pax, stopsOk, combo, maxCombo, over, won, outroT, prevBest, comboMile, ripples;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var lines = demoMode ? DEMO_LINES : LINES, st = demoMode ? DEMO_START : START, intro = demoMode ? 1 : INTRO;
    bpms = demoMode ? DEMO_BPMS : BPMS;
    lamps = []; lineStart = [];
    var k = intro, prev = st;
    for (var s = 0; s < lines.length; s++) {
      lineStart.push(k);
      for (var j = 0; j < lines[s].length; j++) {
        lamps.push({ k: k, x: lines[s][j][0], y: lines[s][j][1], px: prev.x, py: prev.y, stage: s, stop: j === lines[s].length - 1, res: '', checked: false, lateUntil: 0, resT: 0 });
        prev = { x: lines[s][j][0], y: lines[s][j][1] };
        k++;
      }
    }
    nBeats = k;
    // 拍の時刻表(1本の拍クロック。拍iから拍i+1までの長さは、その拍が属する区間のテンポ)
    beatT = [0];
    for (var i = 0; i <= nBeats; i++) {
      var sg = stageOfBeat(i);
      beatT.push(beatT[i] + 60 / bpms[sg]);
    }
    endT = beatT[nBeats - 1] + 0.4;
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0;
    tram = { x: st.x, y: st.y }; finger = { on: false, x: st.x, y: st.y + OFFSET }; hist = [];
    stopT = 0; failLamp = null; oopsT = 0; drvAct = 0;
    judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = 800; warnT = 0; warnBeep = 0; annT = 0; annStage = 0; stageNow = 0; flashT = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; followed = 0; pax = 0; stopsOk = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; comboMile = false; ripples = [];
    if (demoMode) running = true;
  }
  function stageOfBeat(i) {
    var s = 0;
    for (var q = 0; q < lineStart.length; q++) if (i >= lineStart[q]) s = q;
    return s;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over) return;
    var bpm = bpms[stageOfBeat(b * 4)];
    var m = MEL[b % 4], mel = [], bass = [];
    for (var i = 0; i < 8; i++) mel.push([m[i], 0.5]);
    for (var j = 0; j < 4; j++) bass.push([BASS[b % 4][j], 1]);
    game.audio.melody(mel, { tempo: bpm, wave: 'square', volume: 0.05, bass: bass, bassWave: 'triangle', bassVolume: 0.15 });
  }

  // ---- 拍クロック(1本だけ。拍の時刻表を songT がなぞる) ----
  function onBeat(k) {
    beatPulse = 1;
    // 区間が変わる1小節前: 鐘を二度鳴らして予告
    for (var s = 1; s < lineStart.length; s++) {
      if (k === lineStart[s] - 4) {
        annT = beatT[lineStart[s]] - beatT[k]; annStage = s;
        sfx('G5', 0.12, { wave: 'triangle', volume: 0.12 });
        if (!demoMode) game.audio.play('se_jump', 0.25);
      }
      if (k === lineStart[s]) {
        stageNow = s; flashT = 0.3;
        if (!demoMode) game.fx.popup(String(bpms[s]), W / 2, 700, { color: STAGE_COL[s % 4], size: 110 });
        sfx('C6', 0.1, { wave: 'square', volume: 0.06 });
      }
    }
    if (annT > 0 && k === lineStart[annStage] - 3) sfx('E5', 0.12, { wave: 'triangle', volume: 0.12 });
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar * 4 < nBeats && songT >= beatT[schedBar * 4] - LEAD) { playBar(schedBar); schedBar++; }
    while (beatN + 1 <= nBeats && songT >= beatT[beatN + 1]) { beatN++; onBeat(beatN); }
  }

  // 伸びていく光の先端(拍の速さで次の灯へ)
  function tipInfo() {
    for (var i = 0; i < lamps.length; i++) {
      var L = lamps[i], t0 = beatT[L.k - 1], t1 = beatT[L.k];
      if (songT < t0) return { x: L.px, y: L.py, seg: i, u: 0 };
      if (songT < t1) { var u = (songT - t0) / (t1 - t0); return { x: L.px + (L.x - L.px) * u, y: L.py + (L.y - L.py) * u, seg: i, u: u }; }
    }
    var last = lamps[lamps.length - 1];
    return { x: last.x, y: last.y, seg: lamps.length, u: 1 };
  }
  function distSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    var u = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    return Math.hypot(px - (ax + dx * u), py - (ay + dy * u));
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.45; judgeX = x; judgeY = y; }

  function addHit(perfect, L) {
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    followed++;
    var pts = Math.round((perfect ? 100 : 50) * (1 + L.stage * 0.25) + combo * 5);
    score += pts;
    L.res = 'ok'; L.resT = songT;
    drvAct = 0.2;
    say(perfect ? 'PERFECT' : 'GOOD', L.x, L.y - 110);
    if (!demoMode) game.feedback.good(L.x, L.y, { text: '+' + pts, color: perfect ? C.yellow : C.cyan, count: perfect ? 12 : 7, volume: 0.4 });
    else game.fx.burst(L.x, L.y, { color: C.yellow, count: 8, speed: 280 });
    sfx((L.stop ? 550 : 420) * Math.pow(1.045, Math.min(combo, 16)), 0.12, { wave: 'triangle', volume: 0.13, slide: 100 });
    if (L.stop) {
      stopsOk++; pax += 3;
      score += 200;
      if (!demoMode) {
        game.audio.play('se_milestone', 0.45);
        game.fx.popup('+200', L.x, L.y - 190, { color: C.green, size: 84 });
      }
      for (var p = 0; p < 3; p++) game.fx.burst(L.x + (p - 1) * 50, L.y + 40, { color: C.pink, count: 5, speed: 160 });
    }
    if (!demoMode && !comboMile && combo >= 12) {
      comboMile = true;
      game.audio.play('se_powerup', 0.4);
      game.fx.popup('12 COMBO', W / 2, 560, { color: C.pink, size: 86 });
    }
  }

  function addMiss(L) {
    misses++; combo = 0;
    L.res = 'miss'; L.resT = songT;
    stopT = HIT_STOP; failLamp = L; oopsT = 0.7;
    say('MISS', L.x, L.y - 110);
    sfx(150, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -60 });
  }

  // ---- 指(実入力とデモで共通) ----
  function dragStart(x, y) {
    finger.on = true; finger.x = x; finger.y = y;
    sfx(380, 0.09, { wave: 'triangle', volume: 0.06, slide: 80 });
  }
  function dragMove(x, y) { if (finger.on) { finger.x = x; finger.y = y; } }
  function dragEnd() { if (finger.on) sfx(260, 0.08, { wave: 'triangle', volume: 0.04, slide: -100 }); finger.on = false; }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    finger.on = false;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 80;
      game.audio.play('se_success', 0.55);
      game.fx.flash(C.yellow, 0.18);
      for (var i = 0; i < 8; i++) game.fx.burst(game.random(140, 940), game.random(400, 1300), { color: STAGE_COL[i % 4], count: 16, speed: 440 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (drvAct > 0) drvAct -= dt;
    if (annT > 0) annT -= dt;
    if (flashT > 0) flashT -= dt;
    // 水たまりの波紋
    if (Math.random() < dt * 6) ripples.push({ x: game.random(40, W - 40), y: game.random(260, 1420), t: 0 });
    for (var r = ripples.length - 1; r >= 0; r--) { ripples[r].t += dt; if (ripples[r].t > 0.8) ripples.splice(r, 1); }
    // 電車は指の少し上へ(最高速あり)
    if (finger.on && !over) {
      var tx = finger.x, ty = finger.y - OFFSET;
      var dx = tx - tram.x, dy = ty - tram.y, dist = Math.hypot(dx, dy);
      var step = Math.min(dist * Math.min(1, dt * 16), MAX_SPD * dt);
      if (dist > 0.5) { tram.x += dx / dist * step; tram.y += dy / dist * step; }
      tram.x = Math.max(40, Math.min(W - 40, tram.x));
      tram.y = Math.max(260, Math.min(1420, tram.y));
    }
    var lastH = hist[hist.length - 1];
    if (!lastH || Math.hypot(tram.x - lastH.x, tram.y - lastH.y) > 8) { hist.push({ x: tram.x, y: tram.y }); if (hist.length > 40) hist.shift(); }
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode && failLamp) game.feedback.bad(failLamp.x, failLamp.y, { text: null, shake: 10 });
        else if (failLamp) { game.fx.shake(6, 0.15); game.fx.burst(failLamp.x, failLamp.y, { color: C.red, count: 8, speed: 220 }); }
        failLamp = null;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < lamps.length; i++) {
      var L = lamps[i];
      if (L.res || songT < beatT[L.k]) continue;
      var d = Math.hypot(tram.x - L.x, tram.y - L.y);
      if (!L.checked) {
        L.checked = true;
        if (d <= P_R) addHit(true, L);
        else if (d <= G_R) addHit(false, L);
        else L.lateUntil = beatT[L.k] + LATE_W;
      } else if (d <= G_R) {
        addHit(false, L);
      } else if (songT > L.lateUntil) {
        addMiss(L);
      }
    }
    // 線から離れすぎ: 赤い火花と警告音(MISSの予告)
    var tip = tipInfo();
    warnT = 0;
    if (tip.seg < lamps.length && songT >= beatT[lamps[0].k - 1]) {
      var L2 = lamps[tip.seg];
      var dd = distSeg(tram.x, tram.y, L2.px, L2.py, tip.x, tip.y);
      if (dd > WARN_R) {
        warnT = 1;
        warnBeep -= dt;
        if (warnBeep <= 0) { warnBeep = 0.2; sfx(980, 0.05, { wave: 'square', volume: 0.04 }); }
      }
    }
    if (!demoMode && songT >= endT && stopT <= 0) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT + 0.6) finish(false);
  }

  // ---- 描画(太い縁取り) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(4, sz * 0.08);
    for (var i = 0; i < 8; i++) {
      var ang = i / 8 * Math.PI * 2;
      game.draw.text(str, x + Math.cos(ang) * o, y + Math.sin(ang) * o, { size: sz, color: C.ink, bold: true, align: a });
    }
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function outlined(art, pal, x, y, px, opts) {
    var o = Math.max(4, px * 0.5), inkPal = {};
    for (var key in pal) inkPal[key] = C.ink;
    game.draw.sprite(art, inkPal, x - o, y, px, opts);
    game.draw.sprite(art, inkPal, x + o, y, px, opts);
    game.draw.sprite(art, inkPal, x, y - o, px, opts);
    game.draw.sprite(art, inkPal, x, y + o, px, opts);
    game.draw.sprite(art, pal, x, y, px, opts);
  }
  function fatLine(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, C.ink, w + 14);
    game.draw.line(x1, y1, x2, y2, col, w);
  }

  function drawCity() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.night], [0.5, C.dusk], [1, C.plum]]);
    // 街区の屋根と通り(上から見た濡れた街)
    for (var gx = 0; gx < 4; gx++) {
      for (var gy = 0; gy < 5; gy++) {
        var bx = 30 + gx * 270, by = 250 + gy * 236;
        game.draw.rect(bx - 6, by - 6, 222, 192, C.ink);
        game.draw.rect(bx, by, 210, 180, C.roof);
        game.draw.rect(bx, by, 210, 26, C.roofLite);
        var nc = [C.pink, C.cyan, C.yellow, C.green][(gx + gy) % 4];
        var blink = 0.55 + 0.45 * Math.sin(t * 3 + gx * 2 + gy);
        game.draw.rect(bx + 24, by + 60, 70, 18, nc, blink);
        game.draw.rect(bx + 120, by + 110, 60, 14, nc, blink * 0.7);
        for (var seam = 0; seam < 4; seam++) game.draw.line(bx + 13, by + 44 + seam * 35, bx + 196, by + 44 + seam * 35, C.ink, 3, 0.52);
        game.draw.rect(bx + 28, by + 182, 66, 12, nc, 0.29 * blink);
        game.draw.rect(bx + 37, by + 195, 48, 5, nc, 0.19 * blink);
      }
    }
    // 水たまりの波紋
    for (var r = 0; r < ripples.length; r++) {
      var rp = ripples[r], rr = 8 + rp.t * 60;
      for (var k = 0; k < 10; k++) {
        var a = k / 10 * Math.PI * 2;
        game.draw.rect(rp.x + Math.cos(a) * rr, rp.y + Math.sin(a) * rr * 0.5, 4, 4, C.cyan, (1 - rp.t / 0.8) * 0.6);
      }
    }
    // 雨
    for (var i = 0; i < 60; i++) {
      var x = (i * 137 + t * 220) % (W + 100) - 50, y = (i * 263 + t * 1500) % 1300 + 240;
      game.draw.line(x, y, x - 10, y + 40, '#9ab0ff', 3);
    }
    // 区間の変わり目の画面ふち
    if (annT > 0 && Math.floor(t * 8) % 2 === 0) {
      var ac = STAGE_COL[annStage % 4];
      game.draw.rect(0, 232, 16, 1208, ac);
      game.draw.rect(W - 16, 232, 16, 1208, ac);
    }
    if (flashT > 0) game.draw.rect(0, 232, W, 1208, STAGE_COL[stageNow % 4], flashT * 0.5);
  }

  function drawTrack() {
    var t = game.time.elapsed;
    var tip = tipInfo();
    // 走り終えた線(古い区間は薄く)
    for (var i = 0; i < lamps.length; i++) {
      var L = lamps[i];
      if (i > tip.seg) break;
      var col = STAGE_COL[L.stage % 4];
      var old = L.stage < stageNow;
      if (old && songT - beatT[L.k] > 1.5) continue;
      if (i < tip.seg) fatLine(L.px, L.py, L.x, L.y, col, 16);
      else if (songT >= beatT[L.k - 1]) fatLine(L.px, L.py, tip.x, tip.y, col, 16);
    }
    // 灯
    for (var j = 0; j < lamps.length; j++) {
      var M = lamps[j], ahead = j - tip.seg;
      var colM = STAGE_COL[M.stage % 4];
      var failing = failLamp === M && stopT > 0;
      if (failing) {
        game.draw.circle(M.x, M.y, 70, C.white);
        game.draw.circle(M.x, M.y, 50, C.red);
        continue;
      }
      if (M.res === 'ok') {
        if (songT - M.resT < 1.2 || M.stop) { game.draw.circle(M.x, M.y, 20, C.ink); game.draw.circle(M.x, M.y, 13, colM); }
        continue;
      }
      if (M.res) continue;
      if (ahead === 0 || ahead === 1) {
        var blink = ahead === 0 ? (Math.floor(t * 10) % 2 === 0) : true;
        game.draw.circle(M.x, M.y, 40, C.ink);
        game.draw.circle(M.x, M.y, 32, blink ? colM : C.white);
        game.draw.circle(M.x, M.y, 14, C.white);
        if (ahead === 0) {
          var toT = beatT[M.k] - songT, span = beatT[M.k] - beatT[M.k - 1];
          var rr = 40 + Math.max(0, toT / span) * 110;
          if (toT < 0.23) {
            var home = Math.hypot(tram.x - M.x, tram.y - M.y) <= G_R;
            var rim = home ? '#c6edb0' : '#ffe4a2';
            game.draw.line(M.x - 24, M.y - 84, M.x, M.y - 61, rim, 7);
            game.draw.line(M.x, M.y - 61, M.x + 24, M.y - 84, rim, 7);
            if (M.stop) {
              game.draw.line(M.x - 55, M.y + 64, M.x + 55, M.y + 64, rim, 6);
              game.draw.line(M.x - 55, M.y + 64, M.x - 55, M.y + 40, rim, 6);
              game.draw.line(M.x + 55, M.y + 64, M.x + 55, M.y + 40, rim, 6);
            }
          }
          for (var q = 0; q < 18; q++) {
            var aq = q / 18 * Math.PI * 2;
            game.draw.circle(M.x + Math.cos(aq) * rr, M.y + Math.sin(aq) * rr, 7, C.ink);
            game.draw.circle(M.x + Math.cos(aq) * rr, M.y + Math.sin(aq) * rr, 5, colM);
          }
        }
      } else if (ahead === 2) {
        game.draw.circle(M.x, M.y, 18, C.ink, 0.8);
        game.draw.circle(M.x, M.y, 11, colM, 0.6);
      }
      // 停留所(線の終わり)
      if (M.stop && ahead >= 0 && ahead <= 4) {
        game.draw.rect(M.x - 80, M.y + 34, 160, 34, C.ink);
        game.draw.rect(M.x - 74, M.y + 38, 148, 26, C.green);
        for (var p = 0; p < 3; p++) outlined(p % 2 ? PAX2 : PAX, PAX_PAL, M.x - 50 + p * 50, M.y + 20 + Math.sin(t * 4 + p) * 4, 5, { anchor: 'center' });
      }
    }
    // 光の先端
    if (tip.seg < lamps.length && songT >= beatT[lamps[0].k - 1]) {
      game.draw.circle(tip.x, tip.y, 30, C.white, 0.35);
      game.draw.circle(tip.x, tip.y, 16, C.white);
    }
    // 後ろの車両(電車が通った跡をなぞる)
    for (var c = 2; c >= 1; c--) {
      var hidx = hist.length - 1 - c * 7;
      if (hidx >= 0) outlined(CAR, TRAM_PAL, hist[hidx].x, hist[hidx].y + 6, 6, { anchor: 'center' });
    }
    // 電車
    var frame = Math.floor(t * 6) % 2;
    var art = oopsT > 0 ? TRAM_OOPS : (frame ? TRAM_B : TRAM_A);
    var shake = stopT > 0 ? Math.sin(t * 60) * 6 : 0;
    game.draw.circle(tram.x + 6, tram.y + 44, 48, C.ink, 0.35);
    outlined(art, TRAM_PAL, tram.x + shake, tram.y, 8, { anchor: 'center' });
    // パンタグラフの火花
    if (warnT > 0) {
      for (var sp = 0; sp < 6; sp++) {
        var sa = sp / 6 * Math.PI * 2 + t * 12;
        game.draw.line(tram.x, tram.y - 52, tram.x + Math.cos(sa) * 40, tram.y - 52 + Math.sin(sa) * 40, C.red, 6);
      }
      game.draw.circle(tram.x, tram.y, 70, C.red, 0.2 + 0.2 * Math.sin(t * 30));
    } else if (finger.on && frame) {
      game.draw.circle(tram.x, tram.y - 52, 8, C.cyan);
    }
  }

  function drawDash() {
    var t = game.time.elapsed;
    game.draw.rect(0, 1432, W, H - 1432, C.ink);
    game.draw.rect(0, 1440, W, H - 1440, '#241a52');
    game.draw.rect(0, 1440, W, 10, C.pink);
    // 運転士
    var bob = stopT > 0 ? 0 : beatPulse * 8;
    var art = oopsT > 0 ? DRV_OOPS : (drvAct > 0 ? DRV_B : DRV_A);
    outlined(art, DRV_PAL, 170, 1660 - bob, 12, { anchor: 'center' });
    // マスコン(指を押している間は前へ倒れる)
    var lev = finger.on ? -0.6 : 0.5;
    fatLine(330, 1760, 330 + Math.sin(lev) * 120, 1760 - Math.cos(lev) * 120, '#c0c8e0', 14);
    game.draw.circle(330 + Math.sin(lev) * 120, 1760 - Math.cos(lev) * 120, 26, C.ink);
    game.draw.circle(330 + Math.sin(lev) * 120, 1760 - Math.cos(lev) * 120, 20, C.red);
    // 4拍の灯
    for (var i = 0; i < 4; i++) {
      var x = 520 + i * 120, on = running && beatN >= 0 && beatN % 4 === i;
      game.draw.circle(x, 1560, 38, C.ink);
      game.draw.circle(x, 1560, 30, on ? STAGE_COL[stageNow % 4] : '#3a2f70');
      if (i === 0) game.draw.circle(x, 1560, 12, C.white, on ? 1 : 0.4);
    }
    // 速度の灯(区間)とテンポの数字
    for (var s = 0; s < bpms.length; s++) {
      var sx = 520 + s * 120, lit = s <= stageNow || (annT > 0 && s === annStage && Math.floor(t * 8) % 2 === 0);
      game.draw.rect(sx - 46, 1660, 92, 60, C.ink);
      game.draw.rect(sx - 40, 1666, 80, 48, lit ? STAGE_COL[s % 4] : '#3a2f70');
      txt(String(bpms[s]), sx, 1760, 34, lit ? C.white : '#6a5fa0');
    }
    // 乗せた客
    for (var p = 0; p < Math.min(pax, 12); p++) game.draw.sprite(p % 2 ? PAX2 : PAX, PAX_PAL, 500 + p * 40, 1840, 4, { anchor: 'center' });
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 232, C.ink);
    game.draw.gradient(0, 224, [[0, '#2a1460'], [1, '#120a24']]);
    game.draw.rect(0, 224, W, 8, C.cyan);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 84, 54, C.white, 'left');
    txt('BEST ' + prevBest, 40, 152, 34, C.yellow, 'left');
    txt(followed + ' / ' + lamps.length, W - 40, 84, 52, C.cyan, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 50;
      game.draw.circle(mx, 152, 19, C.ink);
      game.draw.circle(mx, 152, 14, m >= MAX_MISS - misses ? C.red : '#3a2f70');
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 206, 36, C.pink);
  }

  function drawScene() {
    drawCity();
    drawTrack();
    drawDash();
    if (state === S.PLAYING && !over) {
      var cue = finger.on ? '縮む輪に電車を合わせる' : '押したまま動かして灯りを追う';
      txt(cue, W / 2, H - 24, 36, C.white);
    }
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, judgeW === 'MISS' ? 66 : 58, judgeW === 'MISS' ? C.red : (judgeW === 'PERFECT' ? C.yellow : C.cyan));
  }

  function scanlines() { for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.07); }

  // ---- ATTRACT: ゴーストが光の先端を追って灯を拍どおりに踏み、1回だけ指を止めて遅れる(MISS) ----
  var demo = { t: 0, gx: 300, gy: 1250, len: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    if (!demo.len || demo.t <= dt || (demo.t % demo.len) < dt) {
      initGame(true);
      demo.len = endT + 0.6;
      demo.gx = tram.x; demo.gy = tram.y + OFFSET;
      dragStart(demo.gx, demo.gy);
    }
    var tip = tipInfo();
    var failL = null;
    for (var i = 0; i < lamps.length; i++) if (lamps[i].k === DEMO_FAIL) failL = lamps[i];
    var hold = failL && songT >= beatT[DEMO_FAIL - 1] + 0.1 && songT < beatT[DEMO_FAIL] + 0.2;
    if (!hold) {
      var lead = tip.seg < lamps.length ? lamps[tip.seg] : null;
      var tx = tip.x, ty = tip.y;
      if (lead) { tx += (lead.x - tip.x) * 0.15; ty += (lead.y - tip.y) * 0.15; }
      demo.gx += (tx - demo.gx) * Math.min(1, dt * 20);
      demo.gy += (ty + OFFSET - demo.gy) * Math.min(1, dt * 20);
    }
    dragMove(demo.gx, demo.gy);
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 232) return;
    dragStart(x, y);
    game.fx.burst(x, y, { color: C.cyan, count: 3, speed: 70 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || over) return;
    dragMove(x, y);
    if (finger.on && Math.random() < 0.15) game.fx.burst(x, y, { color: C.cyan, count: 1, speed: 40 });
  });
  game.onRelease(function () {
    if (state !== S.PLAYING) return;
    if (finger.on) game.audio.play('se_tap', 0.1);
    dragEnd();
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; demo.len = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      drawHud(false);
      game.draw.hand(demo.gx, demo.gy, { press: true, scale: 14 });
      var ly = 96 + Math.sin(t * 3) * 5;
      txt(TITLE, W / 2, ly, 108, C.yellow);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 190, 40, C.cyan);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 46, C.yellow);
      else txt('TAP TO START', W / 2, H * 0.975, 42, C.white);
      scanlines();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(60, H * 0.2 - 16, W - 120, H * 0.47 + 32, C.ink);
      game.draw.rect(72, H * 0.2 - 4, W - 144, H * 0.47 + 8, won ? '#2a1460' : '#4a1028');
      game.draw.rect(72, H * 0.2 - 4, W - 144, 12, won ? C.yellow : C.red);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 110, won ? C.yellow : C.red);
      txt('SCORE ' + score, W / 2, H * 0.33, 64, C.white);
      txt(followed + ' / ' + lamps.length, W / 2, H * 0.385, 58, C.cyan);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.435, 36, C.white);
      txt(maxCombo + ' COMBO   ' + pax + '人', W / 2, H * 0.48, 42, C.pink);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.54, 66, Math.floor(t * 6) % 2 ? C.yellow : C.white);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 48, C.yellow);
      if (!won) txt('あと' + Math.max(1, lamps.length - followed - misses) + '個', W / 2, H * 0.6, 58, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.white);
      scanlines();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, lamps: followed, total: lamps.length, perfect: perfects, good: goods, misses: misses, passengers: pax, stops: stopsOk, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.05; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 820, 124, C.yellow);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 820, 108, won ? C.yellow : C.red);
    scanlines();
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
