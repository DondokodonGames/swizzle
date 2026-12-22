// K-X-0032v2-autumn-plaza-stilt-walk.js
// 秋の広場の竹馬歩き — 拍ごとに上下へ揺れる旗飾りの綱に合わせて傾いた側の竹馬を踏み出し、体を戻して綱の高さで真っ直ぐ保ったまま決勝の線まで歩く
// 操作: 画面の左半分=左の竹馬、右半分=右の竹馬(下に左右の足台を表示。押した瞬間で判定)。広場に張った旗飾りの綱は拍ごとに上下し、拍の頭で一番上(真っ直ぐ立った少年の頭の高さ)に来る。その拍の頭で、体が傾いている側の竹馬を踏み出すと傾きが戻って一歩進む(ずれでPERFECT/GOOD)。ほぼ真っ直ぐの時はどちらでもよい。踏んだ後に真っ直ぐなら頭が綱に触れて鈴が鳴る(NICE)。左右交互とは限らない: 2小節目からは横から秋風が吹いて体を押す(0.7秒前に落ち葉が流れ風の音で予告)ので、同じ側が続くこともある。毎拍、傾きを読んで踏む側を選ぶ。反対側・拍外れ・踏み忘れはMISS(傾きが増す)。傾きが限界に近いと画面の縁が赤く点滅し警告音
// 終わり: 100BPM・前奏1小節+7小節(約19秒)のうちに24歩進んで決勝の線を越えればCLEAR(判定点+NICE+残り拍)。傾きすぎて竹馬から降りる(そっと飛び降りる)か、24歩に届かず時間切れでGAME OVER
// @mechanic: balance
// @theme: autumn_plaza_stilt_walk
// 世界観: 秋の祭りの広場で開かれる竹馬競争で、はちまきの少年が高い竹馬に乗り、旗飾りの綱が揺れる拍に合わせて傾いた側へ足を踏み出しながら体を真っ直ぐに戻し、決勝の線まで歩き切る
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・進んだ歩数・PERFECT/GOOD/MISS数・NICE数・最大連続
// スタイル: 90s HANDHELD COLOR
// @art-direction: foliage
var STYLE = { bg: ['#3a4440', '#7a7458'], main: ['#d8b070', '#c86a3a', '#6a8a6a'], accent: ['#e05a40', '#f0e0b0'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s HANDHELD COLOR: 彩度を落とした少ない色、太く単純な形、密度を上げない
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], bamboo: STYLE.main[0], leaf: STYLE.main[1], green: STYLE.main[2],
    red: STYLE.accent[0], cream: STYLE.accent[1],
    dark: '#26302c', ground: '#8a7a5a', groundD: '#6e624a', bambooD: '#9a7a48', sky: '#9aa89a', good: '#a8d080', ink: '#1a201c', white: '#f8f0d8'
  };

  var TITLE = 'STILT WALK';
  var BPM = 100;
  var SPB = 60 / BPM;              // 1拍 0.6秒
  var BAR = SPB * 4;
  var LEAD = 0.06;
  var FIRST = 4;                   // 踏み始める拍(前奏1小節のあと)
  var LAST = 31;                   // 最後に踏める拍
  var END_BEAT = 32;               // 前奏1小節+7小節 = 19.2秒
  var GOAL = 24;
  var TIME_LIMIT = 20;             // 放置でも READY 0.8 + 19.2 + 余韻 1.6 = 21.6秒(放置なら数拍で降りて終わる)
  var PERF = 0.07, GOOD = 0.15;    // 拍の頭からのずれ(秒)
  var G = 1.0, KICK = 0.05, LIMIT = 0.5, WARN = 0.33, STRAIGHT = 0.05, GUST = 0.3;
  var HIT_STOP = 0.4, OUTRO = 1.6;
  var GUSTS = [{ b: 7.5, d: 1 }, { b: 9.5, d: -1 }, { b: 11.5, d: -1 }, { b: 13.5, d: 1 }, { b: 15.5, d: 1 }, { b: 17.5, d: -1 }, { b: 19.5, d: 1 },
    { b: 20.5, d: 1 }, { b: 22.5, d: -1 }, { b: 24.5, d: -1 }, { b: 25.5, d: 1 }, { b: 27.5, d: 1 }, { b: 29.5, d: -1 }];
  var GX = W / 2, GROUND = Math.round(H * 0.73), STILT = 520, BODY = 150;
  var HEAD_Y = GROUND - STILT - BODY;
  var PAD_Y = Math.round(H * 0.86);
  var HUD_H = Math.round(H * 0.12);
  var BANNER_Y = Math.round(H * 0.3);

  // 伴奏(オリジナル): 祭りの行進。拍の頭に太鼓ではなく木の拍子
  var MEL = [
    [['G4', 1], ['B4', 1], ['D5', 1], ['B4', 1]],
    [['C5', 1], ['E5', 1], ['D5', 2]],
    [['B4', 1], ['D5', 1], ['G5', 1], ['E5', 1]],
    [['D5', 1], ['C5', 1], ['B4', 1], ['G4', 1]]
  ];
  var BASS = [
    [['G2', 1], ['D3', 1], ['G2', 1], ['D3', 1]],
    [['C3', 1], ['G2', 1], ['D3', 1], ['D2', 1]]
  ];
  var CLAP = [['A5', 0.08], ['R', 0.92], ['E5', 0.06], ['R', 0.94], ['E5', 0.06], ['R', 0.94], ['E5', 0.06], ['R', 0.94]];

  // ---- スプライト(太いドット) ----
  var BOY = ['..rrrrrrrr..', '.rkkkkkkkkr.', '..kssssssk..', '..sEssssEs..', '..ssssssss..', '...ssmms....', '.hccccccch..', 'hhccccccchh.', 'h.cccccccc.h', '..cccccccc..', '..pppppppp..', '..pp....pp..'];
  var BOY_JOY = ['h.rrrrrrrr.h', 'hrkkkkkkkkrh', '.hkssssssh..', '..sEssssEs..', '..ssssssss..', '...smmmms...', '..cccccccc..', '..cccccccc..', '..cccccccc..', '..cccccccc..', '..pppppppp..', '..pp....pp..'];
  var BOY_OOPS = ['..rrrrrrrr..', '.rkkkkkkkkr.', '..kssssssk..', '..sEEssEEs..', '..ssssssss..', '...s.mm.s...', 'hhccccccchh.', '..cccccccc.h', '..cccccccc..', '..cccccccc..', '..pppppppp..', '..pp....pp..'];
  var BOY_PAL = { r: '#e05a40', k: '#3a3020', s: '#e8c098', E: '#1a201c', m: '#a04838', h: '#e8c098', c: '#6a8a6a', p: '#5a5a7a' };
  var BOY_WHITE = { r: '#ffffff', k: '#ffffff', s: '#ffffff', E: '#ffffff', m: '#ffffff', h: '#ffffff', c: '#ffffff', p: '#ffffff' };
  var KID = ['.yyyy.', 'ysssy.', '.sEEs.', 'cccccc', '.cccc.', '.p..p.'];
  var PENNANT = ['ffffff', '.ffff.', '..ff..'];
  var LEAF = ['.ll', 'lll', 'll.'];
  var FOOT = ['..ww..', '.wwww.', '.wwww.', '.wwww.', '..ww..', '.wwww.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, beatN, schedBar, readyT, beatPulse, checkN, stepped, gustIdx, gustWarn, gustDir;
  var th, om, stepSide, stepT, padT, padSide, fallen, fallT, stopT, warnOn;
  var over, won, timeUp, outroT, score, perfects, goods, misses, nices, combo, maxCombo, prevBest, steps, milestone;
  var judgeW, judgeC, judgeT, joyT, oopsT, niceT, scroll, leaves;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = demoMode;
    songT = demoMode ? 3.2 * SPB : -LEAD;
    beatN = demoMode ? 3 : -1;
    schedBar = demoMode ? 99 : 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; checkN = FIRST; stepped = {}; gustIdx = 0; gustWarn = 0; gustDir = 1;
    th = 0.06; om = 0; stepSide = 0; stepT = 0; padT = 0; padSide = 0; fallen = false; fallT = 0; stopT = 0; warnOn = false;
    over = false; won = false; timeUp = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; nices = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; steps = 0; milestone = false;
    judgeW = ''; judgeC = C.white; judgeT = 0; joyT = 0; oopsT = 0; niceT = 0; scroll = 0; leaves = [];
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.45; }
  function topXY(extra) { var L = STILT + (extra || 0); return { x: GX + Math.sin(th) * L, y: GROUND - Math.cos(th) * L }; }

  // ---- 伴奏(小節頭に1小節ずつ) ----
  function playBar(b) {
    if (demoMode || over) return;
    game.audio.melody(CLAP, { tempo: BPM, wave: 'triangle', volume: 0.06 });
    if (b === 0) { game.audio.melody([['R', 4]], { tempo: BPM, wave: 'square', volume: 0.01, bass: BASS[0], bassWave: 'triangle', bassVolume: 0.13 }); return; }
    game.audio.melody(MEL[(b - 1) % 4], { tempo: BPM, wave: 'square', volume: 0.045, bass: BASS[b % 2], bassWave: 'triangle', bassVolume: 0.13 });
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(n) {
    beatPulse = 1;
    if (over || fallen) return;
    if (Math.abs(th) > WARN) sfx(880, 0.08, { wave: 'square', volume: 0.05 });   // 限界が近い警告
    if (!demoMode && n >= END_BEAT) { timeUp = true; finish(false); }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar * BAR - LEAD <= songT && schedBar < 8) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    // 踏み忘れ(拍の窓が閉じても踏んでいない)
    while (checkN <= LAST && songT > checkN * SPB + GOOD) {
      if (!stepped[checkN] && !over && !fallen) { stepped[checkN] = true; miss(0, 'skip'); }
      checkN++;
    }
    // 秋風: 0.7秒前に落ち葉で予告、拍の裏で横から押す
    if (gustIdx < GUSTS.length) {
      var g = GUSTS[gustIdx], gt = g.b * SPB;
      if (gustWarn <= 0 && songT >= gt - 0.7 && songT < gt) {
        gustWarn = 0.7; gustDir = g.d;
        sfx(200, 0.6, { wave: 'sawtooth', volume: 0.03, slide: 300 });
        for (var i = 0; i < 8; i++) leaves.push({ x: g.d > 0 ? -60 - i * 50 : W + 60 + i * 50, y: 420 + i * 90 + game.random(-30, 30), vx: g.d * game.random(900, 1300), t: 0 });
      }
      if (songT >= gt) { if (!fallen && !over) om += g.d * GUST; gustIdx++; gustWarn = 0; }
    }
  }

  // ---- 踏む(本番もデモも同じ) ----
  function tread(side) {
    if (!running || over || fallen) return 'none';
    padT = 0.18; padSide = side;
    var n = Math.round(songT / SPB), off = songT - n * SPB, ao = Math.abs(off);
    if (n < FIRST || n > LAST || stepped[n] || ao > GOOD) {
      // 拍外れ: 竹馬がぐらつく
      om += side * 0.08;
      miss(side, 'off');
      return 'off';
    }
    stepped[n] = true;
    var want = Math.abs(th) < STRAIGHT ? side : (th > 0 ? 1 : -1);
    if (side !== want) {
      th += want * 0.04; om += want * 0.06;
      miss(side, 'wrong');
      return 'wrong';
    }
    var perfect = ao <= PERF;
    th *= 1 - 0.85 * (perfect ? 1 : 0.6);
    om = om * 0.2 - side * KICK;                  // 踏み出すと少しだけ反対側へ揺れ戻る
    stepSide = side; stepT = 0.2; steps++;
    scroll += 1;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    score += (perfect ? 100 : 50) + Math.min(10, combo) * 5;
    if (perfect) perfects++; else goods++;
    var top = topXY(BODY);
    var nice = Math.abs(th) < STRAIGHT;
    if (nice) { nices++; score += 50; niceT = 0.4; }
    say(nice ? 'NICE' : perfect ? 'PERFECT' : 'GOOD', nice ? C.cream : perfect ? C.bamboo : C.good);
    if (!demoMode) {
      game.feedback.good(GX + side * 260, PAD_Y - 120, { text: null, color: perfect ? C.bamboo : C.good, count: perfect ? 10 : 6, volume: 0.3 });
      if (nice) game.audio.tone('E6', 0.12, { wave: 'triangle', volume: 0.07 });
      if (steps === GOAL / 2 && !milestone) {
        milestone = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(steps + ' / ' + GOAL, W / 2, 330, { color: C.cream, size: 80 });
      }
      if (steps >= GOAL) finish(true);
    } else game.fx.burst(top.x, top.y, { color: C.cream, count: 4, speed: 140 });
    return nice ? 'nice' : 'step';
  }

  function miss(side, why) {
    misses++; combo = 0; oopsT = 0.5;
    if (stopT <= 0 && why !== 'off') stopT = 0.3;  // 固定長の白フラッシュ。続けても延びない
    say('MISS', C.red);
    if (!demoMode) game.feedback.bad(GX + (side || (th > 0 ? 1 : -1)) * 260, PAD_Y - 120, { text: null, shake: 5 });
  }

  function fall() {
    fallen = true; fallT = 0; stopT = HIT_STOP; combo = 0;
    sfx(400, 0.3, { wave: 'square', volume: 0.06, slide: -250 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += Math.max(0, END_BEAT - Math.floor(songT / SPB)) * 30;
      joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(300, 900), { color: i % 2 ? C.leaf : C.cream, count: 14, speed: 320 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    var wasStop = stopT > 0;
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (stepT > 0) stepT -= dt;
    if (padT > 0) padT -= dt;
    if (joyT > 0) joyT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (niceT > 0) niceT -= dt;
    if (gustWarn > 0) gustWarn -= dt;
    for (var i = leaves.length - 1; i >= 0; i--) {
      var l = leaves[i];
      l.t += dt; l.x += l.vx * dt; l.y += Math.sin(l.t * 8 + i) * 120 * dt;
      if (l.t > 2.2) leaves.splice(i, 1);
    }
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0 && wasStop && fallen) {
        if (!demoMode) game.feedback.bad(topXY(BODY).x, topXY(BODY).y, { text: null, shake: 12 });
        else game.fx.shake(6, 0.2);
        if (!demoMode) finish(false);
      }
    }
    if (fallen) { if (stopT <= 0) fallT += dt; return; }
    if (running && !over && songT > FIRST * SPB - SPB) {
      // 倒立振り子: 傾くほど速く傾く
      om += G * Math.sin(th) * dt;
      om *= 1 - 0.1 * dt;
      th += om * dt;
      if (Math.abs(th) > LIMIT) fall();
    }
    warnOn = Math.abs(th) > WARN && !over;
    if (!demoMode && !over && songT > TIME_LIMIT + 0.5) { timeUp = true; finish(false); }
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 5, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawPlaza() {
    var t = game.time.elapsed;
    game.draw.gradient(0, GROUND, [[0, C.sky], [0.55, C.bg1], [1, '#8a7c5a']]);
    // 遠景: 町家の屋根と秋の木(太く単純な形)
    for (var i = 0; i < 6; i++) {
      var hx = i * 190 - 20;
      game.draw.rect(hx, 700 + (i % 2) * 30, 170, 300, i % 2 ? '#6a6450' : '#5e5a4a');
      game.draw.rect(hx - 10, 680 + (i % 2) * 30, 190, 36, C.dark);
      game.draw.rect(hx + 40, 790 + (i % 2) * 30, 40, 50, '#c8b078');
    }
    for (var k = 0; k < 4; k++) {
      var tx = 80 + k * 300 + (k % 2) * 40, ty = 760;
      game.draw.rect(tx - 10, ty, 20, 200, '#5a4030');
      game.draw.circle(tx, ty - 30, 92, k % 2 ? C.leaf : '#b8803a');
      game.draw.circle(tx - 50, ty + 10, 60, k % 2 ? '#a85a30' : C.leaf);
      game.draw.circle(tx + 52, ty, 64, '#d89a4a');
    }
    // 地面(石畳の線が歩みで手前へ流れる)
    game.draw.gradient(GROUND - 240, H, [[0, C.ground], [1, C.groundD]]);
    var off = (scroll * 60 + (stepT > 0 ? (1 - stepT / 0.2) * 60 : 60)) % 120;
    for (var r = 0; r < 8; r++) {
      var y = GROUND - 220 + ((r * 120 + off) % 960) * 0.5;
      game.draw.rect(0, y, W, 6, C.groundD);
    }
    for (var c = -4; c <= 4; c++) game.draw.line(GX + c * 90, GROUND - 230, GX + c * 260, H, C.groundD, 4);
    // 奥の対戦相手(竹馬の子ども二人)
    for (var s = -1; s <= 1; s += 2) {
      var kx = GX + s * 360, ky = 900 + Math.abs(Math.sin(t * 5.2 + s)) * 8;
      game.draw.line(kx - 14, ky + 30, kx - 18, ky + 190, C.bambooD, 7);
      game.draw.line(kx + 14, ky + 30, kx + 18, ky + 190, C.bambooD, 7);
      game.draw.sprite(KID, { y: s < 0 ? '#c8b060' : '#8a9ab0', s: '#e8c098', E: C.ink, c: s < 0 ? '#8a6a8a' : '#c88a5a', p: '#5a5a5a' }, kx, ky, 8, { anchor: 'center' });
    }
    // 落ち葉
    for (var j = 0; j < 7; j++) {
      var lx = (j * 173 + t * 40) % W, ly = (j * 311 + t * 70) % (GROUND - 300) + 260;
      game.draw.sprite(LEAF, { l: j % 2 ? C.leaf : '#d8a050' }, lx, ly, 8, { anchor: 'center' });
    }
  }

  // 旗飾りの綱: 拍の頭で一番上(真っ直ぐな頭の高さ)、拍の真ん中で一番下
  function ropeY() {
    var f = running ? Math.max(0, songT) / SPB : game.time.elapsed / SPB;
    var fr = f - Math.floor(f);
    return HEAD_Y - 8 + 90 * Math.sin(Math.PI * fr);
  }
  function drawRope() {
    var y0 = ropeY();
    var px = 0, py = y0 - 30;
    for (var i = 1; i <= 12; i++) {
      var x = (i / 12) * W, sag = Math.sin((i / 12) * Math.PI) * 40;
      var y = y0 - 30 + sag;
      game.draw.line(px, py, x, y, C.dark, 5);
      px = x; py = y;
    }
    for (var k = 0; k < 11; k++) {
      var fx = ((k + 0.5) / 12) * W * 1.0 + 45, fs = Math.sin(((k + 0.5) / 12) * Math.PI + 0.26) * 40;
      var col = k % 3 === 0 ? C.red : k % 3 === 1 ? C.cream : C.green;
      if (Math.abs(fx - GX) < 70 && niceT > 0) col = C.white;
      game.draw.sprite(PENNANT, { f: col }, fx, y0 - 30 + fs + 18, 9, { anchor: 'center' });
    }
    // 頭の高さの印(真っ直ぐなら頭がここに来る)
    game.draw.rect(GX - 70, HEAD_Y - 4, 140, 8, C.cream, beatPulse > 0.5 ? 0.9 : 0.35);
  }

  function drawStilts() {
    var t = game.time.elapsed;
    var frozen = stopT > 0;
    var cos = Math.cos(th), sin = Math.sin(th);
    var px = -cos, py = -sin;                      // 横方向
    if (fallen && stopT <= 0) {
      // そっと飛び降りた後: 竹馬は立てかけ、少年は地面に立つ
      var e = Math.min(1, fallT / 0.5);
      game.draw.line(GX - 60, GROUND, GX - 60 + Math.sin(th) * 300, GROUND - 560, C.bamboo, 16);
      game.draw.line(GX + 60, GROUND, GX + 60 + Math.sin(th) * 300, GROUND - 560, C.bamboo, 16);
      var bx = GX + (th > 0 ? 220 : -220) * e, by = HEAD_Y + BODY / 2 + (GROUND - 80 - HEAD_Y - BODY / 2) * e - Math.sin(e * Math.PI) * 120;
      game.draw.sprite(BOY_OOPS, BOY_PAL, bx, by, 12, { anchor: 'center' });
      return;
    }
    for (var s = -1; s <= 1; s += 2) {
      var lift = stepT > 0 && stepSide === s ? Math.sin((stepT / 0.2) * Math.PI) * 34 : 0;
      var fx = GX + s * 55 - px * 0, fy = GROUND - lift;
      var tx = GX + sin * (STILT + 120) + px * -s * 55, ty = GROUND - cos * (STILT + 120) + py * -s * 55;
      var col = frozen ? C.white : C.bamboo;
      game.draw.line(fx, fy, tx, ty, C.dark, 22);
      game.draw.line(fx, fy, tx, ty, col, 14);
      for (var k = 1; k < 5; k++) {
        var e2 = k / 5, nx = fx + (tx - fx) * e2, ny = fy + (ty - fy) * e2;
        game.draw.rect(nx - 9, ny - 3, 18, 6, C.bambooD);
      }
      // 足台
      var pegX = GX + sin * STILT + px * -s * 55, pegY = GROUND - cos * STILT + py * -s * 55;
      game.draw.rect(pegX - (s < 0 ? 0 : 40), pegY - 6, 40, 12, C.dark);
      game.draw.circle(fx, fy + 6, 22, C.dark, 0.35);
    }
    var b = topXY(BODY / 2 + 6);
    var big = frozen ? 1 + 0.4 * (1 - stopT / 0.3) : 1;
    var art = joyT > 0 ? BOY_JOY : oopsT > 0 ? BOY_OOPS : BOY;
    var hop = joyT > 0 ? Math.abs(Math.sin(t * 12)) * 16 : 0;
    if (frozen) game.draw.circle(b.x, b.y, 110 * big, C.white, 0.35);
    game.draw.sprite(art, frozen ? BOY_WHITE : BOY_PAL, b.x, b.y - hop, 12 * big, { anchor: 'center' });
  }

  function drawGauge() {
    var cx = GX, cy = GROUND + 40;
    for (var i = -9; i <= 9; i++) {
      var a = -Math.PI / 2 + i * 0.1, z = Math.abs(i);
      var col = z <= 1 ? C.good : z <= 5 ? C.cream : C.red;
      game.draw.line(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70, cx + Math.cos(a) * 96, cy + Math.sin(a) * 96, col, 10);
    }
    var na = -Math.PI / 2 + Math.max(-1, Math.min(1, th / LIMIT)) * 0.95;
    game.draw.line(cx, cy, cx + Math.cos(na) * 104, cy + Math.sin(na) * 104, C.ink, 9);
    game.draw.circle(cx, cy, 14, C.ink);
  }

  function drawPads() {
    var t = game.time.elapsed;
    game.draw.rect(0, PAD_Y - 170, W, H - PAD_Y + 170, C.dark, 0.55);
    for (var s = -1; s <= 1; s += 2) {
      var x = GX + s * 260, on = padT > 0 && padSide === s;
      game.draw.rect(x - 220, PAD_Y - 130, 440, 260, C.ink);
      game.draw.rect(x - 210, PAD_Y - 120, 420, 240, on ? C.bamboo : '#4a5448');
      game.draw.sprite(FOOT, { w: on ? C.white : C.cream }, x, PAD_Y, 16, { anchor: 'center', flipX: s > 0 });
    }
    // 拍の4つの点
    var f = running ? Math.max(0, songT) / SPB : 0, n = Math.floor(f), inBar = n % 4;
    for (var i = 0; i < 4; i++) {
      var dx = GX - 165 + i * 110, dy = PAD_Y - 152;
      var lit = running && i === inBar && f - n < 0.35;
      game.draw.circle(dx, dy, i === 0 ? 20 : 15, lit ? C.cream : '#5a6458');
    }
    if (warnOn && Math.floor(t * 10) % 2 === 0) {
      game.draw.rect(0, 0, 18, H, C.red, 0.8); game.draw.rect(W - 18, 0, 18, H, C.red, 0.8);
    }
  }

  function drawLeaves() {
    for (var i = 0; i < leaves.length; i++) {
      var l = leaves[i];
      game.draw.sprite(LEAF, { l: i % 2 ? C.leaf : C.red }, l.x, l.y, 12, { anchor: 'center', flipX: l.vx < 0 });
    }
    if (gustWarn > 0 && Math.floor(game.time.elapsed * 10) % 2 === 0) {
      var ax = gustDir > 0 ? 60 : W - 60;
      for (var k = 0; k < 3; k++) game.draw.rect(ax - 30 + gustDir * k * 30, HEAD_Y + 140 + k * 40, 60, 12, C.cream, 0.8);
    }
  }

  function drawHud(play) {
    game.draw.rect(0, 0, W, HUD_H - 4, C.dark);
    game.draw.rect(0, HUD_H - 8, W, 8, C.bamboo);
    if (!play) return;
    txt('SCORE ' + score, 40, 62, 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 126, 30, C.cream, 'left');
    txt(steps + ' / ' + GOAL, W - 46, 66, 46, C.white, 'right');
    // コース: 竹馬の印が決勝の旗へ近づく
    game.draw.rect(40, 176, W - 80, 14, C.ink);
    var p = Math.min(1, steps / GOAL);
    game.draw.rect(40, 176, (W - 80) * p, 14, C.leaf);
    game.draw.rect(W - 52, 146, 8, 46, C.cream); game.draw.rect(W - 92, 146, 40, 22, C.red);
    if (combo >= 3) txt('COMBO ' + combo, W - 46, 128, 32, C.bamboo, 'right');
  }

  function drawScene() {
    drawPlaza();
    drawRope();
    drawGauge();
    drawStilts();
    drawLeaves();
    drawPads();
    if (judgeT > 0) txt(judgeW, GX, HEAD_Y - 110, 72, judgeC);
  }

  // ---- ATTRACT: 傾いた側を拍の頭に踏んで真っ直ぐに戻し(秋風も受け止める)、一度だけ反対側を踏んでMISSで大きく傾くのを見せる ----
  var demo = { t: 0, x: GX, y: PAD_Y, press: false, last: -1 };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > 11.6 * SPB || fallen) { initGame(true); demo.last = -1; }
    var b = songT / SPB, n = Math.round(b);
    var want = Math.abs(th) < STRAIGHT ? 1 : (th > 0 ? 1 : -1);
    var side = n === 8 ? -want : want;            // 8拍目だけわざと反対側
    demo.x = GX + side * 260; demo.y = PAD_Y + 20;
    demo.press = Math.abs(b - n) < 0.12 && n >= FIRST;
    if (n >= FIRST && n !== demo.last && b >= n) { demo.last = n; tread(side); }
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var side = x < W / 2 ? -1 : 1;
    var r = tread(side);
    if (r === 'step' || r === 'nice') game.audio.tone(side < 0 ? 'G4' : 'C5', 0.06, { wave: 'square', volume: 0.06 });
    else if (r !== 'none') game.audio.tone(150, 0.08, { wave: 'square', volume: 0.05 });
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
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 14 });
      txt(TITLE, W / 2, 90 + Math.sin(t * 3) * 4, 100, C.bamboo);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.cream);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 50, C.cream);
      else txt('TAP TO START', W / 2, H * 0.975, 46, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 880, C.ink, 0.9);
      game.draw.rect(86, 316, W - 172, 848, C.dark, 0.95);
      txt(won ? 'CLEAR' : timeUp ? 'TIME UP' : 'GAME OVER', W / 2, 410, 100, won ? C.good : C.red);
      txt('SCORE ' + score, W / 2, 540, 66, C.white);
      txt(steps + ' / ' + GOAL, W / 2, 640, 64, C.cream);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, C.white);
      txt('NICE ' + nices + '   COMBO ' + maxCombo, W / 2, 820, 46, C.bamboo);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.cream);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.cream);
      if (!won) txt('あと' + Math.max(1, GOAL - steps) + '歩', W / 2, 1010, 56, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1100, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, steps: steps, goal: GOAL, perfect: perfects, good: goods, miss: misses, nice: nices, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, BANNER_Y, 120, C.cream);
    if (over) txt(won ? 'FINISH' : timeUp ? 'TIME UP' : 'GAME OVER', W / 2, BANNER_Y, 110, won ? C.good : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
