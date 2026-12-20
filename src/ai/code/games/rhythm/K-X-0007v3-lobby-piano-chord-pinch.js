// K-X-0007v3-lobby-piano-chord-pinch.js
// ロビーピアノの二本指和音 — ピアノの蓋から弧を描いて飛んでくる二つの音の玉が、5つの鍵のうち二つに同時に着く拍の頭で、二本指で二つの鍵を同時に押さえる
// 操作: 下の5つの鍵(笑った口の形に並ぶ)に指を置くと鍵が沈んで鳴る。ピアノの蓋から同じ色の玉が二つずつ跳ね上がり、1拍半かけて二つの鍵へ落ちてくる(着く1拍前から二つの鍵に縮む輪と、二つを結ぶ同じ色の帯が出る。玉の影も鍵の上で濃くなる)。玉が着く拍の頭で二つの鍵を二本指で同時に押す(ずれでPERFECT/GOOD)。一本だけ・違う鍵・押しそびれはMISS。拍から遠い時に鍵を押すのは罰なし
// 終わり: 前奏1小節+5小節(104BPM・約13.8秒・和音16回。2小節目までは1拍おき、3小節目から毎拍)。MISS 4回までで弾き切ればCLEAR(ロビーに拍手)。MISS 5回でピアノ弾きが手を止めてGAME OVER
// @mechanic: pinch_zone
// @theme: hotel_lobby_piano_two_finger_chord
// 世界観: 午後のホテルのロビーで、蝶ネクタイのピアノ弾きが、ピアノの蓋から二つずつ跳んでくる音の玉を受けて、表拍ごとに二本指で二つの鍵を同時に押さえて和音を鳴らし、待合の客をくつろがせる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・鳴らした和音の数・PERFECT/GOOD/MISS数・最大連続
// スタイル: HYPERCASUAL 3D
// @art-direction: light
var STYLE = { bg: ['#fbf8f2', '#ece3d4'], main: ['#ff7a6a', '#3a3a48', '#fffaf0'], accent: ['#4ac0b0', '#ffc04a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HYPERCASUAL 3D: 白〜淡色の背景に単色の丸い塊。真下に柔らかい影。当たり判定は見た目どおり
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], coral: STYLE.main[0], piano: STYLE.main[1], key: STYLE.main[2],
    teal: STYLE.accent[0], gold: STYLE.accent[1],
    keyD: '#e6dccb', shadow: '#5a4a3a', floor: '#f3ece0', wall: '#f7f1e6', ink: '#3a3440', violet: '#9a7ae0',
    skin: '#f6cfa8', good: '#4ac07a', bad: '#ff5a6a', white: '#ffffff', plant: '#6ac08a', pot: '#e0a070'
  };
  var PAIR_COL = [C.coral, C.teal, C.violet, C.gold];

  var TITLE = 'LOBBY CHORDS';
  var BPM = 104;
  var SPB = 60 / BPM;              // 1拍 約0.577秒
  var BAR = SPB * 4;               // 1小節 約2.31秒
  var LEAD = 0.06;
  // 和音: [小節, 拍, 鍵a, 鍵b]。拍の頭(表拍)だけ
  var CHORDS = [
    [1, 0, 0, 2], [1, 2, 1, 3],
    [2, 0, 2, 4], [2, 2, 0, 3],
    [3, 0, 0, 2], [3, 1, 1, 3], [3, 2, 2, 4], [3, 3, 1, 3],
    [4, 0, 0, 4], [4, 1, 1, 2], [4, 2, 0, 3], [4, 3, 2, 4],
    [5, 0, 0, 2], [5, 1, 3, 4], [5, 2, 1, 4], [5, 3, 0, 4]
  ];
  var DEMO_CHORDS = [[1, 0, 0, 2], [1, 1, 1, 3], [1, 2, 2, 4], [1, 3, 0, 3]];
  var NBARS = 6, DEMO_NBARS = 2;
  var TIME_LIMIT = 13.8;           // 6小節。放置でも READY 0.8 + 13.8 + 余韻 1.5 = 16.1秒で終わる
  var FLY = SPB * 1.5;             // 玉が飛ぶ時間(予告)
  var PERF_W = 0.05, GOOD_W = 0.11, PAIR_T = 0.12;
  var MAX_MISS = 5, HIT_STOP = 0.35, OUTRO = 1.5;
  var KEYS = 5;
  var KX = [140, 340, 540, 740, 940];
  var KY_OFF = [44, 12, 0, 12, 44];
  var KEY_Y = Math.round(H * 0.82);
  var KW = 172, KH = 236;
  var LID_X = W / 2, LID_Y = Math.round(H * 0.42);
  var MSG_Y = Math.round(H * 0.17);
  var PITCH = [523, 587, 659, 784, 880];    // ド レ ミ ソ ラ(どの二つでも濁らない)

  // 伴奏(オリジナル): ラウンジ風のベースを表拍で刻み、ブラシを拍ごとに。和音はプレイヤーが鳴らす
  var BASS = [
    [['C3', 1], ['E3', 1], ['G3', 1], ['E3', 1]],
    [['A2', 1], ['C3', 1], ['E3', 1], ['C3', 1]],
    [['F2', 1], ['A2', 1], ['C3', 1], ['A2', 1]],
    [['G2', 1], ['B2', 1], ['D3', 1], ['G2', 1]]
  ];
  var TOP = [
    [['R', 1], ['G5', 0.5], ['E5', 0.5], ['R', 1], ['C6', 1]],
    [['R', 1], ['A5', 0.5], ['E5', 0.5], ['R', 1], ['C6', 1]],
    [['R', 1], ['F5', 0.5], ['A5', 0.5], ['R', 1], ['C6', 1]],
    [['R', 1], ['D6', 0.5], ['B5', 0.5], ['R', 1], ['G5', 1]]
  ];
  var BRUSH = [['E7', 0.1], ['R', 0.9], ['E7', 0.1], ['R', 0.9], ['E7', 0.1], ['R', 0.9], ['E7', 0.1], ['R', 0.9]];

  // ---- スプライト(ピアノ弾き: 丸い顔 + 蝶ネクタイ。拍で揺れる2コマ + 笑顔 + 困り顔) ----
  var PL_A = ['...hhhhhh...', '..hhhhhhhh..', '.hhssssssh..', '.hsseessees.', '.hsssssssss.', '..ssssmmss..', '...ssssss...', '....rrrr....', '..kkkrrkkk..', '.kkkkwwkkkk.', '.kkkkwwkkkk.', '.kkkkwwkkkk.'];
  var PL_B = ['...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '.sseessees..', '.ssssssssh..', '..sssmmss...', '...ssssss...', '....rrrr....', '..kkkrrkkk..', '.kkkkwwkkkk.', '.kkkkwwkkkk.', '.kkkkwwkkkk.'];
  var PL_JOY = ['...hhhhhh...', '..hhhhhhhh..', '.hhssssssh..', '.hseEsseEss.', '.hsssssssss.', '..smmmmmms..', '...ssssss...', '....rrrr....', '..kkkrrkkk..', '.kkkkwwkkkk.', '.kkkkwwkkkk.', '.kkkkwwkkkk.'];
  var PL_SAD = ['...hhhhhh...', '..hhhhhhhh..', '.hhssssssh.b', '.hsseessees.', '.hsssssssss.', '..sssoosss..', '...ssssss...', '....rrrr....', '..kkkrrkkk..', '.kkkkwwkkkk.', '.kkkkwwkkkk.', '.kkkkwwkkkk.'];
  var PL_PAL = { h: '#5a3a2a', s: C.skin, e: C.ink, E: '#a0644a', m: '#c0505a', o: C.ink, r: C.coral, k: C.piano, w: C.white, b: '#7ac0ff' };
  var NOTE = ['..##', '..#.', '..#.', '###.', '###.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, chords, nBars, running, songT, beatN, schedBar, readyT, beatPulse, endT;
  var score, perfects, goods, misses, combo, maxCombo, played, over, won, outroT, prevBest, milestone;
  var pend, keyDown, keyLit, stopT, stopChord, judgeW, judgeC, judgeT, joyT, sadT, clapT;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var src = demoMode ? DEMO_CHORDS : CHORDS;
    nBars = demoMode ? DEMO_NBARS : NBARS;
    chords = [];
    for (var i = 0; i < src.length; i++) {
      var t = src[i][0] * BAR + src[i][1] * SPB;
      chords.push({ t: t, a: src[i][2], b: src[i][3], st: 0, col: PAIR_COL[i % PAIR_COL.length], idx: i, burstT: 0, perf: false });
    }
    endT = nBars * BAR;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; played = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    pend = null; keyDown = [0, 0, 0, 0, 0]; keyLit = [0, 0, 0, 0, 0];
    stopT = 0; stopChord = null; judgeW = ''; judgeC = C.gold; judgeT = 0; joyT = 0; sadT = 0; clapT = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function keyY(k) { return KEY_Y + KY_OFF[k]; }

  function playBar(b) {
    if (demoMode || over || b >= nBars) return;
    var m = b % BASS.length;
    if (b === 0) game.audio.melody([['C6', 1], ['G5', 1], ['E5', 1], ['G5', 1]], { tempo: BPM, wave: 'triangle', volume: 0.05, bass: BASS[0], bassWave: 'triangle', bassVolume: 0.13 });
    else game.audio.melody(TOP[m], { tempo: BPM, wave: 'triangle', volume: 0.035, bass: BASS[m], bassWave: 'triangle', bassVolume: 0.13 });
    game.audio.melody(BRUSH, { tempo: BPM, wave: 'square', volume: 0.012 });
  }

  // ---- 拍クロック(1本だけ・表拍)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < nBars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB < endT) {
      beatN++; beatPulse = 1;
    }
    // 玉が蓋から跳ね上がる瞬間の音
    for (var i = 0; i < chords.length; i++) {
      var c = chords[i];
      if (!c.launched && songT >= c.t - FLY) { c.launched = true; sfx(330, 0.12, { wave: 'sine', volume: 0.05, slide: 330 }); }
      if (c.st === 0 && songT > c.t + GOOD_W) missChord(c, 'late');
    }
    // 一本指のまま相方が来なかった押し
    if (pend && songT - pend.t > PAIR_T) { var p = pend; pend = null; single(p); }
  }

  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }

  function nearestChord(t) {
    var best = null, bd = 9;
    for (var i = 0; i < chords.length; i++) {
      var c = chords[i];
      if (c.st !== 0) continue;
      var d = Math.abs(t - c.t);
      if (d < bd) { bd = d; best = c; }
    }
    return best && bd <= GOOD_W ? { c: best, d: bd } : null;
  }

  // ---- 鍵を押す(二本の指がPAIR_T以内に揃えば和音) ----
  function press(k, id) {
    if (!running || over) return 'none';
    keyDown[k] = 0.14;
    sfx(PITCH[k], 0.22, { wave: 'triangle', volume: 0.08 });
    sfx(PITCH[k] * 2, 0.06, { wave: 'sine', volume: 0.024 });
    if (pend && pend.id !== id && pend.k !== k && songT - pend.t <= PAIR_T) {
      var p = pend; pend = null;
      return chord(p.k, k, (p.t + songT) / 2);
    }
    if (pend) { var q = pend; pend = null; single(q); }
    pend = { k: k, t: songT, id: id };
    return 'wait';
  }

  function chord(k1, k2, t) {
    var n = nearestChord(t);
    if (!n) { combo = 0; return 'free'; }
    var c = n.c;
    var ok = (c.a === k1 && c.b === k2) || (c.a === k2 && c.b === k1);
    if (!ok) { missChord(c, 'wrong'); return 'wrong'; }
    hitChord(c, n.d <= PERF_W);
    return 'hit';
  }

  function single(p) {
    var n = nearestChord(p.t);
    if (n) missChord(n.c, 'one');
  }

  function hitChord(c, perfect) {
    if (stopT > 0) endStop();
    c.st = 1; c.perf = perfect; c.burstT = 0.5;
    played++; combo++; if (combo > maxCombo) maxCombo = combo;
    score += (perfect ? 100 : 60) + combo * 10;
    if (perfect) perfects++; else goods++;
    keyLit[c.a] = 0.3; keyLit[c.b] = 0.3;
    joyT = 0.5;
    var mx = (KX[c.a] + KX[c.b]) / 2, my = Math.min(keyY(c.a), keyY(c.b)) - 200;
    if (!demoMode) game.feedback.good(mx, my, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.gold : C.good, count: perfect ? 12 : 7, volume: 0.35 });
    else game.fx.burst(mx, my, { color: c.col, count: 10, speed: 260 });
    game.fx.burst(KX[c.a], keyY(c.a) - 80, { color: c.col, count: 6, speed: 200 });
    game.fx.burst(KX[c.b], keyY(c.b) - 80, { color: c.col, count: 6, speed: 200 });
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.gold : C.good);
    sfx(PITCH[c.a] / 2, 0.3, { wave: 'triangle', volume: 0.06 });
    sfx(PITCH[c.b] / 2, 0.3, { wave: 'triangle', volume: 0.06 });
    if (!demoMode && !milestone && played >= 8) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(played + ' / ' + chords.length, W / 2, MSG_Y + 150, { color: C.coral, size: 84 });
    }
  }

  function missChord(c, kind) {
    if (stopT > 0) endStop();
    if (over) return;
    c.st = 2; c.kind = kind;
    misses++; combo = 0;
    stopT = HIT_STOP; stopChord = c; sadT = 0.9;
    say('MISS', C.bad);
    sfx(147, 0.3, { wave: 'sawtooth', volume: 0.06, slide: -40 });
  }

  function endStop() {
    if (!stopChord) { stopT = 0; return; }
    var c = stopChord;
    stopT = 0; stopChord = null;
    var mx = (KX[c.a] + KX[c.b]) / 2, my = Math.min(keyY(c.a), keyY(c.b)) - 160;
    if (!demoMode) game.feedback.bad(mx, my, { text: null, shake: 8 });
    else game.fx.shake(5, 0.12);
    if (!demoMode && misses >= MAX_MISS) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      clapT = OUTRO; joyT = OUTRO;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 900), { color: PAIR_COL[i % 4], count: 16, speed: 380 });
    } else if (!demoMode) {
      sadT = OUTRO;
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (joyT > 0) joyT -= dt;
    if (sadT > 0) sadT -= dt;
    if (clapT > 0) clapT -= dt;
    for (var k = 0; k < KEYS; k++) { if (keyDown[k] > 0) keyDown[k] -= dt; if (keyLit[k] > 0) keyLit[k] -= dt; }
    for (var i = 0; i < chords.length; i++) if (chords[i].burstT > 0) chords[i].burstT -= dt;
    if (stopT > 0) { stopT -= dt; if (stopT <= 0) endStop(); }
    if (!demoMode && !over && running && songT >= endT && stopT <= 0 && !stopChord) finish(misses < MAX_MISS);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(misses < MAX_MISS);
  }

  // ---- 描画ヘルパー(丸い塊 + 柔らかい影) ----
  function softShadow(x, y, rx, ry, alpha) {
    for (var i = 0; i < 3; i++) {
      var k = 1 - i * 0.22;
      ellipse(x, y, rx * (1 + i * 0.18), ry * (1 + i * 0.18), C.shadow, alpha * k * 0.45);
    }
  }
  function ellipse(x, y, rx, ry, col, alpha) {
    for (var dy = -ry; dy <= ry; dy += 3) {
      var hw = rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
      game.draw.rect(x - hw, y + dy, hw * 2, 3, col, alpha);
    }
  }
  function blob(x, y, w, h, r, col, alpha) {
    game.draw.rect(x + r, y, w - 2 * r, h, col, alpha);
    game.draw.rect(x, y + r, w, h - 2 * r, col, alpha);
    game.draw.circle(x + r, y + r, r, col, alpha); game.draw.circle(x + w - r, y + r, r, col, alpha);
    game.draw.circle(x + r, y + h - r, r, col, alpha); game.draw.circle(x + w - r, y + h - r, r, col, alpha);
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 3, y + 4, { size: sz, color: '#00000022', bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawLobby() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.55, C.wall], [0.56, C.bg1], [1, C.bg0]]);
    // 奥の回転扉と窓
    for (var w = 0; w < 3; w++) {
      var wx = 120 + w * 330;
      blob(wx - 11, 319, 202, 352, 44, '#9b7858');
      blob(wx, 330, 180, 330, 40, '#b1cddd');
      game.draw.line(wx + 16, 538, wx + 164, 538, '#e6eff2', 7);
      game.draw.line(wx + 12, 465, wx + 166, 383, '#e6eff2', 4, 0.6);
      game.draw.rect(wx + 86, 340, 8, 310, '#ffffff', 0.8);
    }
    // シャンデリア(拍できらめく)
    game.draw.line(W / 2, 230, W / 2, 300, C.gold, 6);
    for (var c = 0; c < 7; c++) {
      var cx = W / 2 - 150 + c * 50, cy = 330 + Math.abs(c - 3) * -10 + 20;
      game.draw.circle(cx, cy, 16 + (c === 3 ? 6 : 0), '#fff4c8');
      game.draw.circle(cx, cy, 30, '#fff4c8', 0.15 + beatPulse * 0.2);
    }
    blob(W / 2 - 170, 300, 340, 26, 13, C.gold);
    for (var tile = 0; tile < 8; tile++) {
      var tileY = 1030 + tile * 58;
      game.draw.line(0, tileY, W, tileY, '#c8b393', 3, 0.55);
      game.draw.line(tile * 137 % W, tileY, tile * 137 % W - 20, tileY + 58, '#c8b393', 3, 0.55);
    }
    // 鉢植え
    softShadow(70, 1010, 70, 18, 0.5); softShadow(W - 70, 1010, 70, 18, 0.5);
    blob(30, 900, 80, 110, 20, C.pot); blob(W - 110, 900, 80, 110, 20, C.pot);
    for (var p = 0; p < 3; p++) {
      game.draw.circle(70 - 30 + p * 30, 860 - (p % 2) * 40 + Math.sin(t * 2 + p) * 3, 46, C.plant);
      game.draw.circle(W - 70 - 30 + p * 30, 860 - (p % 2) * 40 + Math.sin(t * 2 + p) * 3, 46, C.plant);
    }
    // 待合の客(丸い塊。拍でうなずく、成功で拍手)
    for (var g = 0; g < 2; g++) {
      var gx = g ? 900 : 180, gy = 1250;
      var nod = clapT > 0 ? Math.abs(Math.sin(t * 16 + g)) * 14 : beatPulse * 6;
      softShadow(gx, gy + 70, 80, 18, 0.5);
      blob(gx - 70, gy - 30, 140, 100, 40, g ? C.teal : C.violet);
      game.draw.circle(gx, gy - 70 - nod, 40, C.skin);
      game.draw.circle(gx - 13, gy - 74 - nod, 5, C.ink); game.draw.circle(gx + 13, gy - 74 - nod, 5, C.ink);
    }
  }

  function drawPiano() {
    var t = game.time.elapsed;
    var sway = beatPulse * 6;
    softShadow(W / 2, 1130, 300, 40, 0.8);
    // ピアノ弾き(ピアノの向こうに座る)
    var art = sadT > 0 && !won ? PL_SAD : joyT > 0 ? PL_JOY : (Math.floor(Math.max(0, beatN)) % 2 ? PL_B : PL_A);
    game.draw.sprite(art, PL_PAL, W / 2, 700 + sway, 16, { anchor: 'center' });
    // グランドピアノ(黒い丸い塊 + 開いた蓋)
    blob(W / 2 - 300, 860, 600, 250, 80, C.piano);
    blob(W / 2 - 250, 1100, 30, 50, 12, C.piano); blob(W / 2 + 220, 1100, 30, 50, 12, C.piano);
    blob(W / 2 - 280, 790, 560, 90, 45, '#4a4a5a');
    for (var lid = 0; lid < 19; lid++) {
      game.draw.rect(W / 2 - 274, 792 - lid * 7, 546 - lid * 22, 8, lid % 3 ? '#272631' : '#343440');
    }
    game.draw.line(W / 2 + 180, 855, W / 2 + 116, 707, '#b99261', 6);
    game.draw.rect(W / 2 - 240, 806, 480, 10, '#ffffff', 0.18);
    // 譜面台の小さな鍵盤(拍で光る)
    blob(W / 2 - 220, 900, 440, 60, 20, C.key);
    for (var k = 0; k < 11; k++) game.draw.rect(W / 2 - 200 + k * 40, 904, 4, 52, C.keyD);
    game.draw.circle(W / 2, 930, 14 + beatPulse * 10, C.gold, 0.6 + beatPulse * 0.4);
  }

  // 飛んでくる玉(二つずつ、同じ色)
  function ballPos(c, k, p) {
    var sx = LID_X + (k === c.a ? -40 : 40), sy = LID_Y;
    var ex = KX[k], ey = keyY(k) - 150;
    var x = sx + (ex - sx) * p;
    var y = sy + (ey - sy) * p - 520 * 4 * p * (1 - p);
    return { x: x, y: y, r: 30 + 16 * p };
  }

  function drawBalls() {
    var t = game.time.elapsed;
    for (var i = 0; i < chords.length; i++) {
      var c = chords[i];
      var p = (songT - (c.t - FLY)) / FLY;
      if (p < 0) continue;
      if (c.st === 1) {
        if (c.burstT > 0) {
          for (var b = 0; b < 2; b++) {
            var kk = b ? c.b : c.a;
            game.draw.sprite(NOTE, { '#': c.col }, KX[kk] + 10, keyY(kk) - 200 - (0.5 - c.burstT) * 300, 10, { anchor: 'center' });
          }
        }
        continue;
      }
      if (c.st === 2) {
        if (c === stopChord && stopT > 0) {
          for (var s = 0; s < 2; s++) {
            var q = ballPos(c, s ? c.b : c.a, 1);
            game.draw.circle(q.x, q.y, q.r * 1.4 + 10, '#ffffff', 0.6);
            game.draw.circle(q.x, q.y, q.r * 1.4, '#ffffff');
          }
        }
        continue;
      }
      if (p > 1.2) continue;
      for (var j = 0; j < 2; j++) {
        var k = j ? c.b : c.a;
        var bp = ballPos(c, k, Math.min(1, p));
        // 鍵の上の影(近づくほど濃く大きく)
        if (p > 0.3) softShadow(KX[k], keyY(k) - 120, 30 + p * 30, 10 + p * 8, Math.min(1, p));
        game.draw.circle(bp.x, bp.y, bp.r, c.col);
        game.draw.circle(bp.x - bp.r * 0.35, bp.y - bp.r * 0.35, bp.r * 0.3, '#ffffff', 0.7);
      }
    }
  }

  // 次に押す二つの鍵: 縮む輪 + 二つを結ぶ帯(1拍前から)
  function drawTargets() {
    for (var i = 0; i < chords.length; i++) {
      var c = chords[i];
      if (c.st !== 0) continue;
      var lead = c.t - songT;
      if (lead > SPB || lead < -GOOD_W) continue;
      var k = Math.max(0, lead / SPB);
      var inTime = Math.abs(lead) <= GOOD_W;
      var ya = keyY(c.a) - 120, yb = keyY(c.b) - 120;
      var bandY = Math.max(ya, yb) + 150;
      blob(KX[c.a] - 20, bandY, KX[c.b] - KX[c.a] + 40, 24, 12, c.col, 0.55);
      for (var j = 0; j < 2; j++) {
        var kx = j ? KX[c.b] : KX[c.a], ky = j ? yb : ya;
        var r = 70 + 90 * k;
        if (inTime) ellipse(kx, ky + 40, r + 11, r * 0.6 + 8, c.col, 0.26);
        for (var a = 0; a < 24; a++) {
          var an = (a / 24) * Math.PI * 2;
          game.draw.circle(kx + Math.cos(an) * r, ky + 40 + Math.sin(an) * r * 0.6, 6, c.col, 0.9);
        }
      }
    }
  }

  function drawKeys() {
    game.draw.gradient(H * 0.74, H, [[0, '#efe6d6'], [1, '#e2d6c2']]);
    for (var k = 0; k < KEYS; k++) {
      var x = KX[k] - KW / 2, y = keyY(k) - KH / 2;
      var down = keyDown[k] > 0 ? 14 : 0;
      softShadow(KX[k], y + KH + 6, KW * 0.55, 22, 0.7);
      blob(x, y + 16, KW, KH, 36, C.keyD);
      blob(x, y + down, KW, KH - 6, 36, keyLit[k] > 0 ? C.gold : down ? '#fff2d8' : C.key);
      game.draw.circle(x + 44, y + down + 40, 16, '#ffffff', 0.8);
    }
    if (state === S.PLAYING && !over) txt('玉が着いたら二本指で同時に押す', W / 2, H * 0.967, 44, C.ink);
    // 置いている指(二本そろうと二つの指あとが結ばれて光る)
    var tc = state === S.PLAYING ? game.touches : [];
    var on = [];
    for (var i = 0; i < tc.length; i++) { var tk = keyAt(tc[i].x, tc[i].y); if (tk >= 0) on.push(tk); }
    for (var j = 0; j < on.length; j++) game.draw.circle(KX[on[j]], keyY(on[j]) + 40, 34, on.length >= 2 ? C.gold : C.coral, 0.5);
    if (on.length >= 2) game.draw.line(KX[on[0]], keyY(on[0]) + 40, KX[on[1]], keyY(on[1]) + 40, C.gold, 8);
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#ffffff'], [1, C.bg1]]);
    game.draw.rect(0, 224, W, 6, C.coral, 0.5);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 50, C.ink, 'left');
    txt('BEST ' + prevBest, 40, 134, 32, C.coral, 'left');
    txt(played + ' / ' + chords.length, W - 40, 70, 50, C.ink, 'right');
    for (var m = 0; m < MAX_MISS; m++) game.draw.circle(W - 60 - m * 56, 146, 18, m < misses ? C.bad : '#e0d6c6');
    // 拍の点(4つ)
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) game.draw.circle(W / 2 - 90 + b * 60, 196, b === inBar ? 16 : 10, b === inBar ? C.coral : '#d8cdbb');
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 150, 34, C.coral);
  }

  function drawScene() {
    drawLobby();
    drawPiano();
    drawKeys();
    drawTargets();
    drawBalls();
    if (judgeT > 0) txt(judgeW, W / 2, Math.round(H * 0.66), 76, judgeC);
  }

  // ---- ATTRACT: 二本の手で二つの鍵を拍の頭に同時に押し、4つ目だけ一本指で押してMISS ----
  var demo = { t: 0, press: 0, k1: 1, k2: 3 };
  var DEMO_LEN = DEMO_NBARS * BAR + 0.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < chords.length; i++) {
      var c = chords[i];
      if (c.st !== 0) continue;
      if (c.t - songT < SPB) { demo.k1 = c.a; demo.k2 = c.b; }
      if (songT >= c.t - 0.005 && !c.tried) {
        c.tried = true; demo.press = 0.16;
        if (i === 3) { demo.k2 = -1; press(c.a, 'ga'); }
        else { press(c.a, 'ga'); press(c.b, 'gb'); }
      }
      break;
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    if (songT > DEMO_NBARS * BAR + 0.4) running = false;
  }

  function keyAt(x, y) {
    for (var k = 0; k < KEYS; k++) {
      if (Math.abs(x - KX[k]) <= KW / 2 + 14 && y >= keyY(k) - KH / 2 - 120 && y <= keyY(k) + KH / 2 + 30) return k;
    }
    return -1;
  }

  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var k = keyAt(x, y);
    if (k < 0) { if (y > 230) game.fx.burst(x, y, { color: '#d8cdbb', count: 3, speed: 80 }); return; }
    var r = press(k, id);
    game.fx.burst(KX[k], keyY(k) - 100, { color: r === 'hit' ? C.gold : r === 'wrong' ? C.bad : '#e8dcc8', count: r === 'hit' ? 6 : 3, speed: 140 });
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
      var lift = demo.press > 0 ? 0 : 50;
      game.draw.hand(KX[demo.k1], keyY(demo.k1) - 40 + lift, { press: demo.press > 0, scale: 13 });
      if (demo.k2 >= 0) game.draw.hand(KX[demo.k2], keyY(demo.k2) - 40 + lift, { press: demo.press > 0, scale: 13 });
      txt(TITLE, W / 2, 84 + Math.sin(t * 3) * 4, 92, C.coral);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 38, C.ink);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, MSG_Y + 60, 52, C.coral);
      else txt('TAP TO START', W / 2, MSG_Y + 60, 48, C.ink);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      blob(70, 300, W - 140, 840, 60, '#ffffff', 0.95);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 530, 64, C.ink);
      txt(played + ' / ' + chords.length, W / 2, 625, 60, C.coral);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 720, 36, C.ink);
      txt(maxCombo + ' COMBO', W / 2, 800, 44, C.teal);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 895, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 895, 46, C.coral);
      if (!won) txt('あと' + Math.max(1, chords.length - played - misses) + '回', W / 2, 985, 56, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1075, 42, C.ink);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, chords: played, total: chords.length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MSG_Y + 60, 120, C.coral);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, MSG_Y + 60, 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
