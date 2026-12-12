// K-DS-0054v2-lake-float-palm-push.js
// 浮き台の手押し相撲 — 立ち合いの拍から始まる押し合いで、拍ごとに突き出される友だちの手のひらと同じ側を押して押し返し、揺れる浮き台の真ん中で重心を保つ
// 操作: 画面の左半分=左手、右半分=右手(下に左右の手のひらパッドを表示)。向かいの子は拍ごとに左右どちらかの手のひらを突き出し、手のひらは1拍前に奥から迫って拍の頭に手前の輪へ届く。届く拍の頭に同じ側を押すと手のひらが合って押し返せる(ずれでPERFECT/GOOD、重心が真ん中へ戻る)。合わせ損ねるとその手に押されて反対側へ重心がずれ、手のひらの来ない側・拍外れを押すと空振りでその側へつんのめる(休みの拍にずれと逆側を押せば立て直しになる)。後半は両手突き(左右を同時に押す)と、赤く光る大きな突き(1.5拍前から屈んで予告)が混ざる。浮き台は重心がずれるほど大きく傾き、ずれが広がりやすい。限界が近いと台の縁が赤く点滅し警告音
// 終わり: 112BPM・立ち合い1小節+8小節(約19秒・32拍)を落ちずに踏ん張ればCLEAR(判定点+真ん中を保てた拍の割合ボーナス)。重心が台の端を越えたら湖に落ちて(ただの水しぶき)GAME OVER
// @mechanic: balance
// @theme: lake_float_palm_push
// 世界観: 夏の湖の水泳場に浮かぶ四角い浮き台の上で、水着の子どもが向かいの友だちと手押し相撲をして、拍ごとに突き出される手のひらを押し返しながら落ちずに踏ん張る
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・真ん中を保てた割合・最大コンボ
// スタイル: 2000s BILLBOARD 3D
// @art-direction: water
var STYLE = { bg: ['#8fd3f4', '#2f86bc'], main: ['#e8c890', '#e0483c', '#f2a060'], accent: ['#ffe14a', '#ffffff'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s BILLBOARD 3D: 人物も小物も板(sprite)のまま、距離で px スケールを変える。真下に楕円の接地影。奥ほど彩度を落とす
  var C = {
    sky: STYLE.bg[0], lake: STYLE.bg[1], deck: STYLE.main[0], cap: STYLE.main[1], trunks: STYLE.main[2],
    gold: STYLE.accent[0], white: STYLE.accent[1],
    ink: '#14243a', deckD: '#a8844f', deckL: '#f6e2b8', waterL: '#8fd0f0', far: '#a6c8bc', farD: '#86ac9e',
    skin: '#f0b890', skinFar: '#dcb4a0', hair: '#3a2a20', red: '#ff4a3c', green: '#38c874', shadow: '#0a2a46', gray: '#5a6a7a'
  };

  var GAME_TITLE = 'PALM PUSH';
  var BPM = 112, SPB = 60 / BPM;
  var LEAD = 4, BARS = 8, NB = LEAD + BARS * 4;
  var PERFECT_W = 0.055, GOOD_W = 0.11;
  var READY_T = 0.8;
  var TIME_LIMIT = 20;
  var INSTAB = 0.4;
  // 小節ごとの突きの並び: a=左右交互 n=どちらか r=休み d=両手 b=大きな突き
  var PLAN = ['aaaa', 'aaar', 'nnrn', 'bnnr', 'dnrn', 'dnrb', 'dnnn', 'ndrb'];
  var DEMO = [[-1, false], [1, false], [-1, false], [1, false], [0, false], [1, false], null, [-1, true]];

  var HORIZON = Math.round(H * 0.245);
  var CX = 540;
  var DECK_FY = 760, DECK_FW = 560, DECK_NY = 1380, DECK_NW = 1000, DECK_TH = 56;
  var RIVAL_Y = 812, RIVAL_PX = 12;
  var RING_Y = 1010, RING_DX = 250;
  var PLAYER_Y = 1372, PLAYER_PX = 16;
  var PAD_Y = Math.round(H * 0.86), PAD_DX = 270;

  // ---- 板(スプライト) ----
  var RIV_A = ['....rrrr....', '..rrrrrrrr..', '..rrwrrrrr..', '..ssssssss..', '..skssssks..', '..ssssssss..', '...ssmmss...', '....ssss....', '.ssssssssss.', '.ssssssssss.', '..ssssssss..', '...bbbbbb...', '...bbbbbb...', '...ss..ss...', '...ss..ss...', '..sss..sss..'];
  var RIV_B = ['....rrrr....', '..rrrrrrrr..', '..rrwrrrrr..', '..ssssssss..', '..skssssks..', '..ssssssss..', '...ssmmss...', '....ssss....', '.ssssssssss.', '.ssssssssss.', '..ssssssss..', '...bbbbbb...', '...bbbbbb...', '..ss....ss..', '.sss....sss.'];
  var RIV_OH = ['....rrrr....', '..rrrrrrrr..', '..rrwrrrrr..', '..ssssssss..', '..kksssskk..', '..ssssssss..', '....skks....', '....ssss....', '.ssssssssss.', '.ssssssssss.', '..ssssssss..', '...bbbbbb...', '...bbbbbb...', '...ss..ss...', '...ss..ss...', '..sss..sss..'];
  var RIV_PAL = { r: '#d0645a', w: '#f4e4e0', s: C.skinFar, k: '#2a2020', m: '#b05048', b: '#5a80b0' };
  var PL_A = ['....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '..hhhhhhhh..', '..shhhhhhs..', '...ssssss...', '....ssss....', '.ssssssssss.', '.ssssssssss.', '..ssssssss..', '..ssssssss..', '..oooooooo..', '..owoooowo..', '..ooo..ooo..', '...ss..ss...', '...ss..ss...', '..sss..sss..'];
  var PL_B = ['....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '..hhhhhhhh..', '..shhhhhhs..', '...ssssss...', '....ssss....', '.ssssssssss.', '.ssssssssss.', '..ssssssss..', '..ssssssss..', '..oooooooo..', '..owoooowo..', '..ooo..ooo..', '..ss....ss..', '.sss....sss.'];
  var PL_HEAD = ['....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '..hkhhhhkh..', '..shhhhhhs..', '...ssssss...'];
  var PL_PAL = { h: C.hair, s: C.skin, o: C.trunks, w: C.white, k: '#ffffff' };
  var PALM = ['.s.s.s.', '.s.s.s.', '.sssss.', 'ssssss.', '.sssss.', '.sssss.', '..sss..'];
  var PALM_RIV = { s: '#e8a888' };
  var PALM_BIG = { s: '#ff6a50' };
  var PALM_ME = { s: C.skin };
  var PALM_PAD = { s: C.white };
  var TREE = ['..g..', '.ggg.', 'ggggg', '.ggg.', '..t..'];
  var TREE_PAL = { g: '#8fb4a4', t: '#9a9a88' };
  var KID_FAR = ['.r.', 'sss', '.s.', 's.s'];
  var KID_FAR_PAL = { r: '#e0a8a0', s: '#e8d0c4' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var clock, prevClock, chart, lean, score, nP, nG, nM, combo, maxCombo, centered, judged, tally;
  var over, won, outroT, hitStop, demoMode, prevBest, fallT, fallSide, flashT, pushL, pushR, rivalRock, cuedBar, warnT, pendingFall, nearBars, splashDone;
  var beatPulse = 0;

  function bt(i) { return i * SPB; }
  function mkPalm(side, big) { return { side: side, big: !!big, metL: false, metR: false, done: false }; }
  function hasSide(p, s) { return p.side === 0 || p.side === s; }
  function isMet(p, s) { return s < 0 ? p.metL : p.metR; }
  function setMet(p, s) { if (s < 0) p.metL = true; else p.metR = true; }
  function appr(p) { return p.big ? SPB * 1.5 : SPB; }

  function buildChart(demo) {
    var ch = [];
    for (var i = 0; i < NB; i++) ch.push(null);
    if (demo) {
      for (var d = 0; d < DEMO.length; d++) if (DEMO[d]) ch[LEAD + d] = mkPalm(DEMO[d][0], DEMO[d][1]);
      return ch;
    }
    var alt = game.random(0, 1) < 0.5 ? -1 : 1;
    for (var b = 0; b < BARS; b++) {
      for (var k = 0; k < 4; k++) {
        var c = PLAN[b].charAt(k);
        var side = game.random(0, 1) < 0.5 ? -1 : 1;
        if (c === 'a') { side = alt; alt = -alt; }
        if (c === 'r') continue;
        ch[LEAD + b * 4 + k] = mkPalm(c === 'd' ? 0 : side, c === 'b');
      }
    }
    return ch;
  }

  function initRun(demo) {
    demoMode = !!demo;
    clock = demoMode ? 0 : -READY_T; prevClock = clock - 0.001;
    chart = buildChart(demoMode);
    lean = 0; score = 0; nP = 0; nG = 0; nM = 0; combo = 0; maxCombo = 0;
    centered = 0; judged = 0; tally = LEAD;
    over = false; won = false; outroT = 0; hitStop = 0; prevBest = game.best;
    fallT = -1; fallSide = 1; flashT = 0; pushL = 0; pushR = 0; rivalRock = 0;
    cuedBar = -1; warnT = 0; pendingFall = false; nearBars = 0; splashDone = false;
  }

  function sfx(id, v) { if (!demoMode) game.audio.play(id, v); }
  function tone(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function nearestBeat(c) { return Math.max(0, Math.min(NB - 1, Math.round(c / SPB))); }
  function tiltY(x) { return (x - CX) * lean * 0.09; }
  function playerX() { return CX + lean * 250; }
  function rivalX() { return CX - lean * 40; }

  // ---- 押す(押した瞬間で判定) ----
  function press(x) {
    if (over || clock < -0.05) return 'none';
    var s = x < CX ? -1 : 1;
    if (s < 0) pushL = 0.16; else pushR = 0.16;
    var j = nearestBeat(clock), ad = Math.abs(clock - bt(j)), p = chart[j];
    if (p && !p.done && ad <= GOOD_W && hasSide(p, s) && !isMet(p, s)) {
      setMet(p, s);
      var perfect = ad <= PERFECT_W;
      if (perfect) nP++; else nG++;
      combo++; if (combo > maxCombo) maxCombo = combo;
      lean *= perfect ? 0.5 : 0.68;
      rivalRock = p.big ? 0.42 : 0.24;
      score += (perfect ? 100 : 60) * (p.big ? 2 : 1) + Math.min(combo, 20) * 5;
      game.feedback.good(CX + s * RING_DX, RING_Y - 110, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.gold : C.green, size: perfect ? 54 : 46, count: p.big ? 18 : 9, volume: demoMode ? 0 : 0.3 });
      if (p.big) sfx('se_powerup', 0.4);
      if (combo % 8 === 0 && !demoMode) game.fx.popup('COMBO ' + combo, CX, 560, { color: C.gold, size: 60 });
      return 'hit';
    }
    // 空振り: 押した側へつんのめる
    lean += s * 0.18;
    combo = 0;
    if (p && !p.done && ad <= GOOD_W * 2) {
      game.feedback.bad(CX + s * RING_DX, RING_Y - 110, { text: null, shake: demoMode ? 3 : 6, volume: demoMode ? 0 : 0.3 });
    } else {
      tone(300, 0.06, { wave: 'triangle', volume: 0.1 });
      game.fx.burst(CX + s * PAD_DX, PAD_Y, { color: C.white, count: 5, speed: 140 });
    }
    return 'lunge';
  }

  // 拍の頭+GOODの窓を過ぎた拍を締める(合わなかった手のひらは押し通る)
  function resolveBeats() {
    while (tally < NB && clock > bt(tally) + GOOD_W) {
      var p = chart[tally];
      if (p && !p.done) {
        p.done = true;
        var sides = p.side === 0 ? [-1, 1] : [p.side];
        var missN = 0;
        for (var k = 0; k < sides.length; k++) {
          if (isMet(p, sides[k])) continue;
          missN++;
          lean -= sides[k] * (p.big ? 0.55 : 0.32);
        }
        if (p.side === 0 && missN === 2) lean += (lean >= 0 ? 1 : -1) * 0.3;
        if (missN > 0) {
          nM += missN; combo = 0; rivalRock = -0.25; flashT = 0.25;
          game.feedback.bad(playerX(), 1150, { text: 'MISS', shake: demoMode ? 3 : 8, volume: demoMode ? 0 : 0.4 });
        }
      }
      judged++;
      if (Math.abs(lean) < 0.3) centered++;
      tally++;
      if (tally === LEAD + 16 && !demoMode) {
        game.fx.popup((BARS / 2) + ' / ' + BARS, CX, 600, { color: C.gold, size: 80 });
        sfx('se_milestone', 0.45);
      }
    }
  }

  function waveForce() {
    var bar = Math.max(0, Math.floor((clock - bt(LEAD)) / (SPB * 4)));
    var amp = bar < 2 ? 0.05 : (bar < 5 ? 0.09 : 0.13);
    return amp * Math.sin(clock * Math.PI * 2 / (SPB * 6));
  }

  function fall() {
    over = true; won = false;
    fallSide = lean > 0 ? 1 : -1;
    lean = fallSide;
    nearBars = Math.max(1, BARS - Math.floor((tally - LEAD) / 4));
    hitStop = 0.5; pendingFall = true; flashT = 0.5;
    game.audio.stopBgm();
  }
  function startFall() {
    pendingFall = false; fallT = 0; outroT = 1.7;
    game.feedback.bad(playerX(), 1150, { text: null, shake: 16, volume: 0.5 });
    game.audio.play('se_failure', 0.5);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.5;
    if (demoMode) return;
    game.audio.stopBgm();
    var pct = judged ? centered / judged : 0;
    score += Math.round(pct * 600);
    for (var i = 0; i < 6; i++) game.fx.burst(140 + i * 160, 700 + (i % 2) * 220, { color: [C.gold, C.white, C.green][i % 3], count: 18, speed: 420 });
    game.fx.flash(C.white, 0.12);
    sfx('se_success', 0.55);
  }

  function endGame() {
    var pct = judged ? Math.round(centered / judged * 100) : 0;
    var stats = { score: score, perfect: nP, good: nG, miss: nM, centerPct: pct, maxCombo: maxCombo };
    if (won && score > prevBest) {
      game.fx.popup('NEW RECORD', CX, H * 0.24, { color: C.gold, size: 72 });
      game.audio.play('se_milestone', 0.5);
    }
    if (won) game.end.success(score, stats); else game.end.failure(stats);
  }

  // ---- 伴奏(オリジナル)と拍クロック ----
  var MEL = [
    [['E5', 0.5], ['G5', 0.5], ['C6', 1], ['A5', 0.5], ['G5', 0.5], ['E5', 1]],
    [['F5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 0.5], ['D5', 0.5], ['C5', 1]]
  ];
  var BASS = [
    [['C3', 1], ['G3', 1], ['C3', 1], ['G3', 1]],
    [['F3', 1], ['C3', 1], ['G2', 1], ['C3', 1]]
  ];
  function beatAudio() {
    var barLen = SPB * 4;
    for (var b = 1; b <= BARS; b++) {
      if (b > cuedBar && clock + 0.06 >= b * barLen) {
        cuedBar = b;
        if (!demoMode) game.audio.melody(MEL[(b - 1) % 2], { tempo: BPM, wave: b >= 5 ? 'square' : 'triangle', volume: 0.05, bass: BASS[(b - 1) % 2], bassVolume: 0.08 });
      }
    }
    for (var i = 0; i < NB; i++) {
      var tb = bt(i);
      if (prevClock < tb && clock >= tb) {
        beatPulse = 1;
        // 立ち合いの小節: 屈んで3つ手拍子、4拍目で構える
        if (i < LEAD) tone(i === LEAD - 1 ? 'G4' : 'C4', 0.08, { wave: 'square', volume: 0.12 });
        else tone(i % 4 === 0 ? 'C6' : 'G5', 0.03, { wave: 'triangle', volume: 0.06 });
      }
      var p = chart[i];
      if (p && p.big) {
        var tt = tb - appr(p);
        if (prevClock < tt && clock >= tt) tone(196, 0.18, { wave: 'sawtooth', volume: 0.09 });
      }
    }
  }

  function stepRun(dt) {
    prevClock = clock;
    clock += dt;
    if (pushL > 0) pushL -= dt;
    if (pushR > 0) pushR -= dt;
    rivalRock *= Math.max(0, 1 - dt * 5);
    if (flashT > 0) flashT -= dt;
    beatAudio();
    if (over) return;
    if (clock >= bt(LEAD) - SPB) lean += (lean * INSTAB + waveForce()) * dt;
    resolveBeats();
    if (demoMode) lean = Math.max(-0.82, Math.min(0.82, lean));
    if (Math.abs(lean) >= 1) { fall(); return; }
    // 限界が近い: 縁の点滅と警告音
    if (Math.abs(lean) > 0.7) {
      warnT -= dt;
      if (warnT <= 0) { warnT = 0.22; tone(880, 0.05, { wave: 'square', volume: 0.08 }); }
    } else warnT = 0;
    if (tally >= NB || clock > TIME_LIMIT) finish(true);
  }

  // ---- 入力 ----
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.5); state = S.PLAYING; initRun(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initRun(true); demo.t = 0; return; }
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || hitStop > 0 || clock < -0.05) return;
    var r = press(x);
    if (r === 'hit') game.fx.burst(x, y, { color: C.white, count: 6, speed: 180 });
  });

  // ---- 描画ヘルパー ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function fillPoly(pts, col, alpha) {
    var minY = 1e9, maxY = -1e9, i;
    for (i = 0; i < pts.length; i++) { minY = Math.min(minY, pts[i][1]); maxY = Math.max(maxY, pts[i][1]); }
    for (var y = Math.floor(minY); y < maxY; y += 3) {
      var yc = y + 1.5, xl = 1e9, xr = -1e9;
      for (var a = 0; a < pts.length; a++) {
        var p = pts[a], q = pts[(a + 1) % pts.length];
        if ((p[1] <= yc && q[1] > yc) || (q[1] <= yc && p[1] > yc)) {
          var xi = p[0] + (yc - p[1]) * (q[0] - p[0]) / (q[1] - p[1]);
          xl = Math.min(xl, xi); xr = Math.max(xr, xi);
        }
      }
      if (xr > xl) game.draw.rect(xl, y, xr - xl, 3, col, alpha);
    }
  }
  function ellipse(x, y, rx, ry, col, alpha) {
    for (var dy = -ry; dy < ry; dy += 3) {
      var w = rx * Math.sqrt(Math.max(0, 1 - (dy / ry) * (dy / ry)));
      game.draw.rect(x - w, y + dy, w * 2, 3, col, alpha);
    }
  }
  function ring(x, y, r, col, w) {
    for (var i = 0; i < 20; i++) {
      var a0 = i / 20 * Math.PI * 2, a1 = (i + 1) / 20 * Math.PI * 2;
      game.draw.line(x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r, col, w);
    }
  }
  function drawFeet(spr, pal, x, feet, px, opts) {
    game.draw.sprite(spr, pal, x - spr[0].length * px / 2, feet - spr.length * px, px, opts);
  }

  // ---- 情景 ----
  function drawLake(t) {
    game.draw.gradient(0, H, [[0, '#d2f0fc'], [0.24, C.sky], [0.246, '#62b2dc'], [0.62, C.lake], [1, '#1a5682']]);
    game.draw.circle(860, 250, 62, '#fff6c8', 0.9);
    game.draw.circle(860, 250, 96, '#fff6c8', 0.25);
    // 対岸(奥ほど彩度を落とす)
    game.draw.rect(0, HORIZON - 30, W, 32, C.farD);
    for (var i = 0; i < 9; i++) game.draw.circle(60 + i * 125, HORIZON - 22, 48 + (i % 3) * 14, C.far);
    for (var k = 0; k < 7; k++) game.draw.sprite(TREE, TREE_PAL, 90 + k * 150, HORIZON - 74 - (k % 2) * 10, 6 + (k % 2), { anchor: 'center' });
    game.draw.rect(0, HORIZON - 2, W, 6, '#eaf6fa', 0.7);
    // さざ波(手前ほど間隔が広い)
    for (var r = 1; r < 17; r++) {
      var ry = HORIZON + 6 + r * r * 6.6;
      for (var d = 0; d < 4; d++) {
        var rx = ((r * 137 + d * 290 + t * (18 + r * 4)) % 1240) - 80;
        game.draw.rect(rx, ry, 30 + r * 7, 2 + r * 0.3, C.waterL, 0.45);
      }
    }
    // 遊泳区域のブイの列と、遠くの浮き台の子どもたち(小さい板)
    for (var b = 0; b < 13; b++) game.draw.circle(20 + b * 88, 640, 7, b % 2 ? '#f0f0f0' : '#e48a80', 0.8);
    var fy = 590 + Math.sin(t * 1.3) * 3;
    fillPoly([[780, fy], [900, fy], [920, fy + 22], [760, fy + 22]], '#d8c8a4');
    ellipse(812, fy + 4, 14, 4, C.shadow, 0.25);
    ellipse(860, fy + 4, 14, 4, C.shadow, 0.25);
    game.draw.sprite(KID_FAR, KID_FAR_PAL, 812, fy - 8 - Math.abs(Math.sin(t * 3)) * 6, 4, { anchor: 'center' });
    game.draw.sprite(KID_FAR, KID_FAR_PAL, 860, fy - 8, 4, { anchor: 'center' });
  }

  function deckPts(bob) {
    var fl = CX - DECK_FW / 2, fr = CX + DECK_FW / 2, nl = CX - DECK_NW / 2, nr = CX + DECK_NW / 2;
    return {
      FL: [fl, DECK_FY + tiltY(fl) + bob], FR: [fr, DECK_FY + tiltY(fr) + bob],
      NR: [nr, DECK_NY + tiltY(nr) + bob], NL: [nl, DECK_NY + tiltY(nl) + bob]
    };
  }

  function drawDeck(t) {
    var bob = Math.sin(t * 1.6) * 4;
    var P = deckPts(bob);
    fillPoly([[P.NL[0], P.NL[1] + DECK_TH], [P.NR[0], P.NR[1] + DECK_TH], [P.NR[0] - 30, P.NR[1] + DECK_TH + 44], [P.NL[0] + 30, P.NL[1] + DECK_TH + 44]], C.shadow, 0.3);
    fillPoly([P.NL, P.NR, [P.NR[0], P.NR[1] + DECK_TH], [P.NL[0], P.NL[1] + DECK_TH]], C.deckD);
    fillPoly([P.FL, P.FR, P.NR, P.NL], C.deck);
    for (var k = 1; k < 8; k++) {
      var fx = P.FL[0] + DECK_FW * k / 8, nx = P.NL[0] + DECK_NW * k / 8;
      game.draw.line(fx, DECK_FY + tiltY(fx) + bob, nx, DECK_NY + tiltY(nx) + bob, C.deckD, 3);
    }
    game.draw.line(P.FL[0], P.FL[1], P.FR[0], P.FR[1], C.deckL, 6);
    // 限界が近い側の縁が赤く点滅
    var blink = Math.floor(t * 10) % 2 === 0;
    for (var s = -1; s <= 1; s += 2) {
      var hot = !over && lean * s > 0.7 && blink;
      var ox = s < 0 ? P.FL[0] : P.FR[0], oxN = s < 0 ? P.NL[0] : P.NR[0];
      var ix = ox - s * 60, ixN = oxN - s * 100;
      fillPoly([[ox, DECK_FY + tiltY(ox) + bob], [ix, DECK_FY + tiltY(ix) + bob], [ixN, DECK_NY + tiltY(ixN) + bob], [oxN, DECK_NY + tiltY(oxN) + bob]], C.red, hot ? 0.6 : 0.16);
    }
    // 台の手前の水平器: 真ん中の金の刻み、両端の赤、重心の白玉
    var fy = DECK_NY + DECK_TH / 2 + bob;
    for (var g = -10; g < 10; g++) {
      var gx = CX + g * 42;
      var col = Math.abs(g + 0.5) > 7 ? C.red : (Math.abs(g + 0.5) < 3 ? '#ffe9a0' : '#d6bc88');
      game.draw.rect(gx + 2, fy - 8 + tiltY(gx + 21), 38, 16, col);
    }
    game.draw.rect(CX - 5, fy - 18, 10, 36, C.gold);
    var bx = CX + lean * 420;
    game.draw.circle(bx, fy + tiltY(bx), 15, C.white);
    game.draw.circle(bx - 4, fy - 4 + tiltY(bx), 5, C.gold);
  }

  function drawRival(t) {
    var x = rivalX(), feet = RIVAL_Y + tiltY(x) + Math.sin(t * 1.6) * 4;
    var bigSoon = false;
    for (var i = tally; i < Math.min(NB, tally + 3); i++) {
      var p = chart[i];
      if (p && p.big && clock >= bt(i) - appr(p) && clock < bt(i)) bigSoon = true;
    }
    ellipse(x, feet, 62, 12, C.shadow, 0.3);
    var spr = Math.abs(rivalRock) > 0.12 ? RIV_OH : ((bigSoon || (clock < bt(LEAD) && beatPulse > 0.5)) ? RIV_B : RIV_A);
    drawFeet(spr, RIV_PAL, x, feet - rivalRock * 40, RIVAL_PX);
    if (bigSoon && Math.floor(t * 12) % 2 === 0) game.draw.circle(x, feet - 100, 120, C.red, 0.18);
    return { x: x, sy: feet - 100 - rivalRock * 40 };
  }

  function drawPalms(rv) {
    for (var j = Math.max(LEAD, tally - 2); j < Math.min(NB, tally + 4); j++) {
      var p = chart[j];
      if (!p) continue;
      var a = appr(p), u = (clock - (bt(j) - a)) / a, after = clock - bt(j);
      if (u < 0 || after > 0.4) continue;
      var sides = p.side === 0 ? [-1, 1] : [p.side];
      for (var k = 0; k < sides.length; k++) {
        var s = sides[k], met = isMet(p, s), uu = Math.min(1, u);
        if (after > 0) uu = met ? 1 - Math.min(1, after / 0.3) * 0.8 : 1 + Math.min(0.3, after * 1.4);
        var e = uu < 1 ? uu * uu * (3 - 2 * uu) : uu;
        var sx = rv.x + s * 52, tx = CX + s * RING_DX + lean * 60;
        var px = sx + (tx - sx) * e, py = rv.sy + (RING_Y - rv.sy) * e;
        var sc = 3 + 8 * Math.min(1.25, e) + (p.big ? 3 : 0);
        var al = after > 0 && !met ? Math.max(0, 1 - after * 3) : 1;
        game.draw.line(sx, rv.sy, px, py, p.big ? '#e88870' : '#dca088', 8 + 22 * Math.min(1.2, e));
        if (p.big) game.draw.circle(px, py, sc * 5, C.red, 0.25 * al);
        game.draw.sprite(PALM, p.big ? PALM_BIG : PALM_RIV, px, py, sc, { anchor: 'center', flipX: s > 0, alpha: al });
      }
    }
  }

  function dueOn(s) {
    for (var j = tally; j < Math.min(NB, tally + 3); j++) {
      var p = chart[j];
      if (p && !p.done && hasSide(p, s) && !isMet(p, s) && clock >= bt(j) - appr(p)) return { u: Math.min(1, (clock - (bt(j) - appr(p))) / appr(p)), big: p.big };
    }
    return null;
  }

  function drawRings() {
    for (var s = -1; s <= 1; s += 2) {
      var x = CX + s * RING_DX + lean * 60, due = dueOn(s);
      ring(x, RING_Y, 78, due ? (due.big ? C.red : C.gold) : C.white, due ? 8 : 4);
      if (due) ring(x, RING_Y, 78 + (1 - due.u) * 150, due.big ? C.red : C.gold, 4);
    }
  }

  function drawPlayer(t) {
    var x = playerX(), feet = PLAYER_Y + tiltY(x);
    if (fallT >= 0) {
      // 湖に落ちる: 横へ跳んで水しぶき、顔を出して笑う(ただの水遊び)
      var fx = CX + fallSide * (250 + Math.min(0.45, fallT) * 220);
      if (fallT < 0.45) {
        var fyy = feet - Math.sin(fallT / 0.45 * Math.PI) * 120 + fallT * 300;
        drawFeet(PL_A, PL_PAL, fx, fyy, PLAYER_PX);
      } else {
        if (!splashDone) {
          splashDone = true;
          game.fx.burst(fx, 1560, { color: C.white, count: 30, speed: 520 });
          game.fx.burst(fx, 1560, { color: C.waterL, count: 20, speed: 360 });
        }
        var wy = 1560 + Math.sin(t * 4) * 6;
        ring(fx, wy + 30, 90 + (fallT * 80) % 70, C.white, 4);
        drawFeet(PL_HEAD, PL_PAL, fx, wy + 30, PLAYER_PX);
      }
      return;
    }
    var shx = CX + lean * 420;
    ellipse(shx, feet, 86, 18, C.shadow, 0.35);
    var white = flashT > 0 && over;
    var px = white ? PLAYER_PX * 1.2 : PLAYER_PX;
    var shY = feet - PL_A.length * px + 7 * px;
    for (var s = -1; s <= 1; s += 2) {
      var pressed = s < 0 ? pushL > 0 : pushR > 0;
      var hx = CX + s * RING_DX + lean * 60, hy = RING_Y + 46 - (pressed ? 22 : 0);
      game.draw.line(x + s * 64, shY, hx, hy + 20, white ? C.white : C.skin, 30);
      game.draw.sprite(PALM, white ? PALM_PAD : PALM_ME, hx, hy, pressed ? 9 : 10, { anchor: 'center', flipX: s < 0 });
    }
    var spr = beatPulse > 0.6 ? PL_B : PL_A;
    drawFeet(spr, white ? { h: C.white, s: C.white, o: C.white, w: C.white, k: C.white } : PL_PAL, x, feet, px);
  }

  function drawPads(t) {
    for (var s = -1; s <= 1; s += 2) {
      var x = CX + s * PAD_DX, due = dueOn(s), pressed = s < 0 ? pushL > 0 : pushR > 0;
      game.draw.circle(x, PAD_Y, 150, due ? (due.big ? C.red : C.gold) : C.white, pressed ? 0.55 : (due ? 0.28 + due.u * 0.25 : 0.16));
      ring(x, PAD_Y, 150, C.white, 4);
      game.draw.sprite(PALM, PALM_PAD, x, PAD_Y, 14 + (due ? Math.round(due.u * 2) : 0), { anchor: 'center', flipX: s < 0 });
    }
  }

  function drawScene(dt) {
    var t = game.time.elapsed;
    drawLake(t);
    drawDeck(t);
    var rv = drawRival(t);
    drawPalms(rv);
    drawRings();
    drawPlayer(t);
    drawPads(t);
  }

  function drawHud() {
    game.draw.rect(16, 16, W - 32, 204, C.ink, 0.8);
    label('SCORE ' + score, 50, 62, 38, C.white, 'left');
    if (combo >= 2) label('COMBO ' + combo, W - 50, 62, 36, C.gold, 'right');
    var barNow = Math.floor((clock - bt(LEAD)) / (SPB * 4));
    for (var b = 0; b < BARS; b++) game.draw.circle(W / 2 - 280 + b * 80, 126, 15, b < barNow ? C.gold : (b === barNow ? C.white : C.gray));
    var bi = Math.floor(clock / SPB);
    for (var k = 0; k < 4; k++) {
      var on = clock >= 0 && ((bi % 4) + 4) % 4 === k;
      game.draw.circle(W / 2 - 150 + k * 100, 182, on ? 15 + beatPulse * 8 : 10, on ? (k === 0 ? C.red : C.gold) : C.gray);
    }
    var progress = Math.max(0, Math.min(1, clock / bt(NB)));
    game.draw.rect(40, 208, W - 80, 6, C.gray);
    game.draw.rect(40, 208, (W - 80) * progress, 6, C.gold);
  }

  function drawResult(showTap) {
    var top = H * 0.27;
    game.draw.rect(70, top, W - 140, H * 0.36, C.ink, 0.9);
    game.draw.rect(70, top, W - 140, 10, won ? C.gold : C.red);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.31, 88, won ? C.gold : C.red);
    label('SCORE ' + score, W / 2, H * 0.365, 56, C.white);
    label('PERFECT ' + nP + '  GOOD ' + nG + '  MISS ' + nM, W / 2, H * 0.412, 34, C.white);
    var pct = judged ? Math.round(centered / judged * 100) : 0;
    ellipse(W / 2 - 110, H * 0.452, 50, 12, C.deck, 1);
    game.draw.circle(W / 2 - 110, H * 0.452 - 4, 9, C.gold);
    label(pct + '%', W / 2 + 40, H * 0.452, 46, C.gold);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.505, 56, C.gold);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.505, 42, C.white);
    if (!won) label('あと' + nearBars + '小節!', W / 2, H * 0.553, 46, C.red);
    if (showTap && Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.603, 32, C.white);
  }

  // ---- ATTRACT: 実ロジックで立ち合い→左右の手のひらに合わせ、両手突き・大きな突きも受ける。1周おきに逆側を押して重心が流れる失敗を見せる ----
  var demo = { t: 0, n: 0, next: LEAD, press: [0, 0] };
  var DEMO_CYC = bt(LEAD + 8) + 0.9;
  function demoReset() {
    initRun(true);
    demo.n++; demo.next = LEAD; demo.press = [0, 0];
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) demoReset();
    stepRun(dt);
    while (demo.next < NB && !chart[demo.next]) demo.next++;
    var p = demo.next < NB ? chart[demo.next] : null;
    if (p && clock >= bt(demo.next) + 0.012) {
      if (p.side === 0) { press(CX - 10); press(CX + 10); demo.press = [0.16, 0.16]; }
      else {
        var s = (demo.n % 2 === 0 && demo.next === LEAD + 2) ? -p.side : p.side;
        press(CX + s * 10); demo.press[s < 0 ? 0 : 1] = 0.16;
      }
      demo.next++;
    }
    demo.press[0] -= dt; demo.press[1] -= dt;
  }
  function drawGhost() {
    var j = demo.next;
    while (j < NB && !chart[j]) j++;
    var p = j < NB ? chart[j] : null;
    var showL = false, showR = false;
    if (p) {
      var s = (demo.n % 2 === 0 && j === LEAD + 2) ? -p.side : p.side;
      if (p.side === 0) { showL = true; showR = true; } else if (s < 0) showL = true; else showR = true;
    }
    if (showL || demo.press[0] > 0) game.draw.hand(CX - PAD_DX, PAD_Y - 10, { press: demo.press[0] > 0, scale: 14 });
    if (showR || demo.press[1] > 0) game.draw.hand(CX + PAD_DX, PAD_Y - 10, { press: demo.press[1] > 0, scale: 14 });
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(dt);
      drawGhost();
      game.draw.rect(16, 16, W - 32, 204, C.ink, 0.75);
      label(GAME_TITLE, W / 2, 84 + Math.sin(t * 3) * 3, 84, C.gold);
      label('HI-SCORE ' + game.best, W / 2, 172, 34, C.white);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.14, 48, C.white);
      else label('TAP TO START', W / 2, H * 0.14, 44, C.gold);
      return;
    }

    if (state === S.RESULT) {
      if (fallT >= 0) fallT += dt;
      drawScene(dt);
      drawHud();
      drawResult(true);
      return;
    }

    // ---- PLAYING ----
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0 && pendingFall) startFall();
    } else if (over) {
      outroT -= dt;
      if (fallT >= 0) fallT += dt;
      if (flashT > 0) flashT -= dt;
      if (outroT <= 0) { state = S.RESULT; endGame(); }
    } else {
      var wasReady = clock < -0.35;
      stepRun(dt);
      if (wasReady && clock >= -0.35) game.audio.play('se_tap', 0.4);
    }

    drawScene(dt);
    drawHud();
    if (clock < 0 && !over) {
      game.draw.rect(140, H * 0.36, W - 280, 150, C.ink, 0.85);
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
