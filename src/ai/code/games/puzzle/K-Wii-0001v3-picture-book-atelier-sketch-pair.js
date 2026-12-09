// K-Wii-0001v3-picture-book-atelier-sketch-pair.js
// 絵本アトリエの下絵あわせ — 作家の積み木人形が見せた身振りと同じ下絵のブロックを、伏せられた中から二枚、拍の頭にめくってそろえる。途中で4拍子から3拍子へ拍型が変わる
// 操作: 1回は2小節。1小節目は上の積み木人形が身振りをとり、机の下絵ブロックが一瞬表を向いて下絵を見せてから伏せる。2小節目(返し)で、人形と同じ身振りの下絵二枚を、決まった拍の頭に1枚ずつ押してめくる(前半4拍子は1拍目と3拍目、後半3拍子は1拍目と2拍目。下の拍ランプの印と、伏せたブロックの縁が光って縮む合図)。ずれでPERFECT/GOOD。違う下絵・早めくり・めくり逃しはMISS。拍から遠い時に触れても揺れるだけ
// 終わり: 4回(めくり8回・120BPM・約16秒)を通してMISS 2回以内ならCLEAR(判定の点+二枚そろいのボーナス)。MISS 3回でGAME OVER。3回目から3拍子に変わり(前の小節で鈴の音・拍子の表示と拍ランプの点滅で予告)、ブロックが6枚→8枚になり似た下絵が増える
// @mechanic: pair_match
// @theme: picture_book_atelier_sketch_pair
// 世界観: 絵本作家のアトリエで、画家見習いが、作家の積み木人形がとった身振りと同じ身振りの下絵を、机に伏せて並べた下絵ブロックの中から二枚探し出し、拍に乗ってめくってそろえる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・そろえた組の数・最大コンボ
// スタイル: VOXEL BLOCK
// @art-direction: wood
var STYLE = { bg: ['#f2dcc0', '#c9a27c'], main: ['#e8c48a', '#b98a52', '#8a6038'], accent: ['#4a7fd8', '#ef5a4a'] };

(function (game) {
  // VOXEL BLOCK: 立方体と平たいブロックを 上面=明 / 左面=中 / 右面=暗 の3明度で等角に積む。影は落とさず明度差だけで立体を出す
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    wall: STYLE.bg[0], wall2: STYLE.bg[1], top: STYLE.main[0], left: STYLE.main[1], right: STYLE.main[2],
    blue: STYLE.accent[0], red: STYLE.accent[1], blueL: '#7aa6f0', blueD: '#2f5aa8', paper: '#fbf4e4', paperL: '#e6d8bc', paperD: '#c9b898',
    ink: '#3a2a1c', gold: '#f2b632', green: '#3cb86a', white: '#ffffff', plum: '#8a4fb0', plumL: '#b27ad6', dark: '#2a1c12'
  };

  var GAME_TITLE = 'SKETCH PAIR';
  var BPM = 120;
  var SPB = 60 / BPM;
  var SONG_BEATS = 32;
  var TIME_LIMIT = 16.5;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.13;
  var EARLY_W = 0.32;
  var MISS_MAX = 3;
  var HIT_STOP = 0.35;
  var SWITCH_BEAT = 20;               // ここから3拍子
  var DX = W / 2, DY = H * 0.3;      // 積み木人形の腰
  var GX = W / 2, GY = H * 0.645;     // 机のブロックの中心
  var TW = 230, TH = 115, TD = 22, STEPX = 146, STEPY = 73;

  // ---- 4回ぶんの段取り: 人形がポーズ(call) / ブロックが表(up)〜伏せる(down) / めくる拍(flips) ----
  var RD = [
    { call: 4, up: 5, down: 7, flips: [8, 10], cols: 3, resp: 8, len: 4 },
    { call: 12, up: 13, down: 15, flips: [16, 18], cols: 3, resp: 16, len: 4 },
    { call: 20, up: 20, down: 22, flips: [23, 24], cols: 4, resp: 23, len: 3 },
    { call: 26, up: 26, down: 28, flips: [29, 30], cols: 4, resp: 29, len: 3 }
  ];
  var BAR_START = [0, 4, 8, 12, 16, 20, 23, 26, 29];

  // ---- 伴奏(オリジナル): 前半は4拍子の行進、後半は3拍子の円舞 ----
  var MEL = [
    [['C5', 1], ['R', 1], ['G4', 1], ['R', 1]],
    [['E5', 1], ['G5', 1], ['C6', 1], ['G5', 1]], [['A5', 1], ['F5', 1], ['G5', 1], ['E5', 1]],
    [['F5', 1], ['A5', 1], ['C6', 1], ['A5', 1]], [['G5', 1], ['E5', 1], ['D5', 1], ['G4', 0.5], ['B4', 0.5]],
    [['E5', 1], ['G5', 1], ['C6', 1]], [['B5', 1.5], ['A5', 0.5], ['G5', 1]],
    [['F5', 1], ['A5', 1], ['D6', 1]], [['C6', 2], ['R', 1]]
  ];
  var BASS = [['C3', 'G2', 'C3', 'G2'], ['C3', 'G2', 'C3', 'G2'], ['F2', 'C3', 'G2', 'C3'], ['F2', 'C3', 'F2', 'C3'], ['G2', 'D3', 'G2', 'B2'],
    ['C3', 'E3', 'G3'], ['G2', 'D3', 'F3'], ['D3', 'F3', 'A3'], ['C3', 'E3', 'G3']];

  // 腕の形(画面右の腕。左は反転): 立方体2つの位置 [dx1, dy1, dx2, dy2]。0=下 1=横 2=上
  var ARMC = [[6, 34, 8, 70], [40, -4, 78, -8], [8, -40, 14, -78]];
  // 下絵の線(棒人形): [ひじdx, ひじdy, 手dx, 手dy]
  var ARML = [[8, 26, 10, 52], [28, -2, 56, -4], [10, -26, 16, -52]];
  var FACE = ['k.k', '...', '.m.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, nextBar, lastBeat, readyT, hitStop, flashT, beatFlash, swFlash;
  var POSE, CARDS, FL, cur, popT;
  var score, combo, maxCombo, perfects, goods, misses, pairs, over, won, outroT, prevBest, milestone;

  function vol() { return demoMode ? 0.4 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rint(n) { return Math.floor(game.random(0, n)) % n; }
  function samePose(a, b) { return a.l === b.l && a.r === b.r && a.g === b.g; }

  // おとりの下絵: 1回目は2か所違い、2回目は腕1本、3・4回目は腕1本か左右反対か脚
  function decoy(p, k) {
    var v = { l: p.l, r: p.r, g: p.g };
    var kind = k === 0 ? 0 : k === 1 ? 1 : 1 + rint(3);
    if (kind === 0) { v.l = (p.l + 1 + rint(2)) % 3; v.g = 1 - p.g; }
    else if (kind === 1) { if (rint(2)) v.l = (p.l + 1 + rint(2)) % 3; else v.r = (p.r + 1 + rint(2)) % 3; }
    else if (kind === 2 && p.l !== p.r) { v.l = p.r; v.r = p.l; }
    else v.g = 1 - p.g;
    return v;
  }

  function cardPos(k, idx) {
    var cols = RD[k].cols, c = idx % cols, r = Math.floor(idx / cols);
    return { x: GX + (c - r - (cols - 2) / 2) * STEPX, y: GY + (c + r - cols / 2) * STEPY };
  }

  function buildRound(k) {
    var p = POSE[k], n = RD[k].cols * 2, list = [];
    list.push({ pose: p, match: true }); list.push({ pose: p, match: true });
    var tries = 0;
    while (list.length < n && tries < 80) {
      tries++;
      var d = decoy(p, k), dup = samePose(d, p);
      for (var i = 2; i < list.length; i++) if (samePose(list[i].pose, d)) dup = true;
      if (!dup) list.push({ pose: d, match: false });
    }
    while (list.length < n) list.push({ pose: { l: (p.l + 1) % 3, r: (p.r + 2) % 3, g: 1 - p.g }, match: false });
    for (var s = list.length - 1; s > 0; s--) { var j = rint(s + 1), tmp = list[s]; list[s] = list[j]; list[j] = tmp; }
    for (var q = 0; q < list.length; q++) {
      var pos = cardPos(k, q);
      list[q].x = pos.x; list[q].y = pos.y; list[q].hit = false; list[q].wrongT = 0; list[q].flipT = 0; list[q].wob = 0;
    }
    return list;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0; nextBar = 0; lastBeat = -1;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; beatFlash = 0; swFlash = 0; popT = 0;
    POSE = []; CARDS = []; FL = [];
    for (var k = 0; k < RD.length; k++) {
      var p = { l: rint(3), r: rint(3), g: rint(2) };
      if (k >= 2 && p.l === p.r) p.r = (p.l + 1) % 3;   // 3拍子の回は左右反対のおとりが作れる身振りにする
      POSE.push(p);
      CARDS.push(buildRound(k));
      FL.push({ b: RD[k].flips[0], k: k, res: -1 });
      FL.push({ b: RD[k].flips[1], k: k, res: -1 });
    }
    cur = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; pairs = 0;
    over = false; won = false; outroT = 0; prevBest = game.best || 0; milestone = false;
    if (isDemo) startClock(3);
  }

  // ---- 拍クロック(1本だけ) ----
  function playBar(b) {
    if (!armed || b >= MEL.length) return;
    var n = BASS[b], waltz = n.length === 3;
    var bass = waltz ? [[n[0], 1], [n[1], 1], [n[2], 1]] : [[n[0], 1], [n[1], 1], [n[2], 1], [n[3], 1]];
    game.audio.melody(MEL[b], {
      tempo: BPM, wave: waltz ? 'triangle' : 'square', volume: (waltz ? 0.07 : 0.035) * vol(),
      bass: bass, bassWave: waltz ? 'square' : 'triangle', bassVolume: (waltz ? 0.035 : 0.09) * vol()
    });
  }

  function startClock(b0) {
    running = true; beatN = b0; beatT = 0; songT = b0 * SPB; lastBeat = b0 - 1;
    nextBar = 0;
    while (nextBar < BAR_START.length && BAR_START[nextBar] < b0) nextBar++;
  }

  function roundAt(b) {
    for (var k = RD.length - 1; k >= 0; k--) if (b >= RD[k].call) return k;
    return -1;
  }

  function onBeat(b) {
    beatFlash = 1;
    if (b < 4) { tone(b === 0 ? 1568 : 1046, 0.03, { wave: 'square', volume: 0.04 * vol() }); return; }
    var k = roundAt(b);
    if (k < 0) return;
    var r = RD[k];
    if (b === r.call) { popT = 1; tone(1700, 0.03, { wave: 'square', volume: 0.04 * vol() }); }
    if (b === r.up) { for (var i = 0; i < CARDS[k].length; i++) CARDS[k][i].flipT = 0.15; tone(880, 0.06, { wave: 'triangle', volume: 0.04 * vol(), slide: 300 }); }
    if (b === r.down) { for (var j = 0; j < CARDS[k].length; j++) CARDS[k][j].flipT = 0.15; tone(520, 0.06, { wave: 'triangle', volume: 0.04 * vol(), slide: -200 }); }
    // 拍型の切り替え予告(1小節前から): 鈴の音と拍子表示の点滅
    if (b === SWITCH_BEAT - 4 && !demoMode) game.audio.play('se_powerup', 0.35);
    if (b === SWITCH_BEAT - 2 || b === SWITCH_BEAT - 1) tone('A6', 0.12, { wave: 'triangle', volume: 0.05 * vol() });
    if (b === SWITCH_BEAT) { swFlash = 0.6; tone('E6', 0.3, { wave: 'triangle', volume: 0.05 * vol() }); }
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; }
    songT = beatN * SPB + beatT;
    if (nextBar < MEL.length && songT >= BAR_START[nextBar] * SPB - 0.06) { playBar(nextBar); nextBar++; }
    while (lastBeat < beatN) { lastBeat++; onBeat(lastBeat); }
    while (cur < FL.length && songT > FL[cur].b * SPB + GOOD_W) { missFlip(cur, 'late', null); if (over) return; }
    if (!demoMode && songT >= SONG_BEATS * SPB) finish(misses < MISS_MAX);
  }

  // ---- めくる(本番もゴーストも同じ処理) ----
  function cardAt(x, y) {
    var k = roundAt(songT / SPB);
    if (k < 0) return null;
    var best = null, bd = 1.25;
    for (var i = 0; i < CARDS[k].length; i++) {
      var c = CARDS[k][i];
      var d = Math.abs(x - c.x) / (TW / 2) + Math.abs(y - c.y - TD / 2) / (TH / 2 + TD / 2);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  function flipCard(c) {
    c.wob = 0.2;
    if (!running || over || cur >= FL.length) return 0;
    var f = FL[cur], off = songT - f.b * SPB;
    if (c.hit || roundAt(f.b) !== roundAt(songT / SPB)) return 0;
    if (Math.abs(off) <= GOOD_W) {
      c.flipT = 0.15;
      if (c.match) hitFlip(cur, off, c); else missFlip(cur, 'wrong', c);
      return 1;
    }
    if (off < -GOOD_W && off >= -EARLY_W) { c.flipT = 0.15; missFlip(cur, 'early', c); return 1; }
    return 0;
  }

  function hitFlip(j, off, c) {
    var perfect = Math.abs(off) <= PERFECT_W;
    var f = FL[j];
    f.res = perfect ? 1 : 2; cur = j + 1;
    c.hit = true;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    score += Math.round((perfect ? 100 + Math.min(combo, 10) * 10 : 50) * (f.k >= 2 ? 1.5 : 1));
    var vv = armed ? (perfect ? 0.22 : 0.16) : 0.001;
    if (perfect) { perfects++; game.feedback.good(c.x, c.y - 110, { text: 'PERFECT', color: C.gold, size: 50, count: 10, volume: vv }); }
    else { goods++; game.feedback.good(c.x, c.y - 110, { text: 'GOOD', color: C.blue, size: 44, count: 6, volume: vv }); }
    tone(perfect ? 1568 : 1318, 0.06, { wave: 'triangle', volume: 0.05 * vol() });   // 紙をめくる音
    if (j % 2 === 1 && FL[j - 1].res > 0) {   // 二枚ともそろった
      pairs++;
      score += 200;
      game.fx.popup('NICE +200', W / 2, GY - 300, { color: C.green, size: 56 });
      game.fx.burst(c.x, c.y, { color: C.gold, count: 18, speed: 360 });
      tone('G6', 0.15, { wave: 'square', volume: 0.04 * vol() });
    }
    if (!demoMode && !milestone && cur === 4) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('あと2回', W / 2, H * 0.47, { color: C.plum, size: 72 });
    }
  }

  function missFlip(j, why, c) {
    FL[j].res = 0; cur = j + 1;
    misses++; combo = 0;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    var x = c ? c.x : W / 2, y = c ? c.y : GY;
    if (c) c.wrongT = 0.6;
    game.feedback.bad(x, y - 110, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.5 : 0.001 });
    tone(why === 'late' ? 196 : 277, 0.22, { wave: 'sawtooth', volume: 0.05 * vol(), slide: -130 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(180, 900), game.random(400, 1300), { color: i % 2 ? C.gold : C.blue, count: 20, speed: 420 });
      if (score > prevBest && prevBest > 0) game.fx.popup('NEW RECORD', W / 2, H * 0.47, { color: C.gold, size: 70 });
    } else {
      hitStop = 0.5;
      game.audio.play('se_failure', 0.5);
    }
  }

  game.onPress(function (x, y) {
    armed = true;
    if (state !== S.PLAYING || over) return;
    var c = cardAt(x, y);
    if (!c) { game.fx.burst(x, y, { color: C.left, count: 3, speed: 70 }); game.audio.tone(200, 0.04, { wave: 'square', volume: 0.025 }); return; }
    if (!flipCard(c)) {
      game.fx.burst(c.x, c.y, { color: C.paperD, count: 4, speed: 90 });
      game.audio.tone(440, 0.04, { wave: 'triangle', volume: 0.03 });
    }
  });
  game.onTap(function () {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.dark, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  // 等角のブロック: (x,y)=上面の中心、hw=上面の半幅、h=側面の高さ。上面/左面/右面を3明度で
  function block(x, y, hw, h, top, left, right, sq) {
    var hh = hw / 2 * (sq === undefined ? 1 : sq), st = hw > 150 ? 6 : 4;
    for (var lx = -hw; lx < 0; lx += st) game.draw.rect(x + lx, y + (lx + hw) * (hh / hw), st, h, left);
    for (var rx = 0; rx < hw; rx += st) game.draw.rect(x + rx, y + hh - (rx + st) * (hh / hw), st, h, right);
    for (var ty = -hh; ty < hh; ty += 3) {
      var w = hw * (1 - Math.abs(ty + 1.5) / hh);
      if (w > 0) game.draw.rect(x - w, y + ty, w * 2, 3, top);
    }
  }
  function cube(x, y, s, pal) { block(x, y, s / 2, s * 0.58, pal[0], pal[1], pal[2]); }

  var DOLL = ['#f6e2b8', '#d9b47a', '#a8814e'];
  var DOLL_HIT = ['#ffffff', '#ffffff', '#ffffff'];
  var SHIRT = ['#f08a7a', '#d0604f', '#a0443a'];

  // 作家の積み木人形(腰 x,y)。立方体を上から順に積む
  function drawDoll(x, y, p, s, t) {
    var pal = hitStop > 0 ? DOLL_HIT : DOLL, sh = hitStop > 0 ? DOLL_HIT : SHIRT;
    var list = [];
    var sx = 46 * s, sy = y - 66 * s, L = ARMC[p.l], R = ARMC[p.r];
    list.push([x - sx - L[2] * s, sy + L[3] * s, 34 * s, pal]); list.push([x - sx - L[0] * s, sy + L[1] * s, 36 * s, pal]);
    list.push([x + sx + R[2] * s, sy + R[3] * s, 34 * s, pal]); list.push([x + sx + R[0] * s, sy + R[1] * s, 36 * s, pal]);
    list.push([x, y - 128 * s, 56 * s, pal]);
    list.push([x, y - 70 * s, 64 * s, sh]);
    list.push([x, y - 26 * s, 60 * s, sh]);
    if (p.g) { list.push([x - 40 * s, y + 22 * s, 36 * s, pal]); list.push([x - 62 * s, y + 60 * s, 36 * s, pal]); }
    else { list.push([x - 20 * s, y + 24 * s, 36 * s, pal]); list.push([x - 20 * s, y + 64 * s, 36 * s, pal]); }
    list.push([x + 20 * s, y + 24 * s, 36 * s, pal]); list.push([x + 20 * s, y + 64 * s, 36 * s, pal]);
    list.sort(function (a, b) { return a[1] - b[1]; });
    for (var i = 0; i < list.length; i++) cube(list[i][0], list[i][1], list[i][2], list[i][3]);
    // 顔(頭の立方体の左面に描く)
    game.draw.sprite(FACE, { k: C.dark, m: C.red }, x - 14 * s, y - 104 * s, 6 * s, { anchor: 'center' });
  }

  // 下絵(棒人形)。上面に寝かせて縦を縮める
  function drawSketch(x, y, p, sc) {
    var s = sc, q = 0.55, col = C.ink, lw = 7;
    function L(x1, y1, x2, y2) { game.draw.line(x + x1 * s, y + y1 * s * q, x + x2 * s, y + y2 * s * q, col, lw); }
    var sy = -44;
    L(0, -50, 0, 6);
    game.draw.circle(x, y - 70 * s * q, 12 * s, col);
    var A = ARML[p.l], B = ARML[p.r];
    L(-10, sy, -10 - A[0], sy + A[1]); L(-10 - A[0], sy + A[1], -10 - A[2], sy + A[3]);
    L(10, sy, 10 + B[0], sy + B[1]); L(10 + B[0], sy + B[1], 10 + B[2], sy + B[3]);
    if (p.g) { L(-6, 6, -26, 34); L(-26, 34, -40, 62); } else { L(-6, 6, -8, 34); L(-8, 34, -10, 62); }
    L(6, 6, 8, 34); L(8, 34, 10, 62);
  }

  function faceUp(k, c, b) {
    var r = RD[k];
    return c.hit || c.wrongT > 0 || (b >= r.up && b < r.down) || (b >= r.resp + r.len - 0.5);
  }

  function drawCards(t) {
    var b = songT / SPB, k = roundAt(b);
    if (k < 0) k = 0;
    var cards = CARDS[k];
    // 机(大きな平たいブロック)
    var cols = RD[k].cols;
    block(GX, GY + 12, cols * STEPX * 0.5 + 250, 46, '#d8b07a', '#a87a48', '#7e5632', 1);
    // めくる拍が近い: 伏せたブロックの縁が光って縮む(拍の頭で閉じる)
    var warnU = -1;
    if (running && cur < FL.length && roundAt(FL[cur].b) === k) {
      var u = (FL[cur].b * SPB - songT) / SPB;
      if (u >= 0 && u <= 1) warnU = u;
    }
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var up = faceUp(k, c, b);
      var sq = c.flipT > 0 ? Math.abs(c.flipT / 0.15 * 2 - 1) : 1;
      var wob = c.wob > 0 ? Math.sin(c.wob * 60) * 6 : 0;
      var lift = c.hit ? -14 : 0;
      var x = c.x + wob, y = c.y + lift;
      if (warnU >= 0 && !c.hit) block(x, y + 2, TW / 2 + 10 + 40 * warnU, 2, C.gold, C.gold, C.gold, 1);
      if (hitStop > 0 && c.wrongT > 0) block(x, y, TW / 2 * 1.12, TD, C.white, C.white, C.white, sq);
      else if (up) {
        block(x, y, TW / 2, TD, c.hit ? '#fffbe8' : C.paper, C.paperL, C.paperD, sq);
        if (sq > 0.6) drawSketch(x, y + 6, c.pose, 1.3);
        if (c.hit) block(x + TW * 0.3, y - TH * 0.1, 16, 6, C.green, '#2a9050', '#1e6e3c', 1);
        if (c.wrongT > 0) { game.draw.line(x - 50, y - 25, x + 50, y + 25, C.red, 10); game.draw.line(x + 50, y - 25, x - 50, y + 25, C.red, 10); }
      } else {
        block(x, y, TW / 2, TD, k >= 2 ? C.plumL : C.blueL, k >= 2 ? C.plum : C.blue, C.blueD, sq);
        block(x, y, TW / 4, 0, '#ffffff', '#ffffff', '#ffffff', sq * 0.9);
        block(x, y, TW / 6, 0, k >= 2 ? C.plumL : C.blueL, C.blue, C.blue, sq * 0.9);
      }
    }
  }

  function drawAtelier(t) {
    var waltz = songT / SPB >= SWITCH_BEAT;
    game.draw.gradient(0, H, [[0, C.wall], [0.55, C.wall2], [1, '#8a6a4c']]);
    // 奥の棚: 絵の具の瓶と本の積み木(3明度)
    for (var i = 0; i < 7; i++) {
      var bx = 90 + i * 150, by = 300 + (i % 2) * 20;
      cube(bx, by, 60, i % 3 === 0 ? ['#9ad0f0', '#5aa0d0', '#3a78a8'] : i % 3 === 1 ? ['#f6c07a', '#d6955a', '#a8703e'] : ['#b6e09a', '#86b86a', '#5e8e4a']);
    }
    game.draw.rect(0, 360, W, 14, C.right);
    // 窓の光(拍で明るむ。3拍子になると紫に変わる)
    game.draw.circle(DX, DY - 60, 300, waltz ? C.plumL : '#fff4d0', 0.12 + 0.08 * beatFlash);
    // 人形の台
    block(DX, DY + 168, 190, 60, '#e8c48a', '#b98a52', '#8a6038', 1);
  }

  function drawLamps(t) {
    // 親指ゾーン: いまの回の2小節ぶんの拍ランプ。金=人形 / 青=ブロックが表 / 赤い枠=めくる拍
    var b = songT / SPB, k = Math.max(0, roundAt(b)), r = RD[k], n = r.len * 2;
    var y = H - 130, waltz = r.len === 3;
    var announce = running && b >= SWITCH_BEAT - 4 && b < SWITCH_BEAT;
    game.draw.rect(40, y - 60, W - 80, 120, C.dark, 0.85);
    game.draw.rect(40, y - 60, W - 80, 6, announce && Math.floor(t * 8) % 2 === 0 ? C.plumL : C.top, 0.8);
    for (var i = 0; i < n; i++) {
      var beat = r.call + i, x = W / 2 + (i - (n - 1) / 2) * (waltz ? 150 : 115);
      var on = running && Math.floor(b) === beat;
      var flip = r.flips.indexOf(beat) >= 0;
      var col = beat === r.call ? C.gold : (beat >= r.up && beat < r.down) ? C.blueL : flip ? C.red : C.left;
      if (i === r.len) game.draw.rect(x - (waltz ? 75 : 57), y - 40, 4, 80, C.top, 0.6);
      block(x, y - 10, on ? 40 : 32, on ? 18 : 12, col, C.left, C.right, 1);
      if (flip) {
        var fj = -1;
        for (var q = 0; q < FL.length; q++) if (FL[q].b === beat) fj = q;
        if (fj >= 0 && FL[fj].res > 0) game.draw.circle(x, y - 10, 10, C.green);
        if (fj >= 0 && FL[fj].res === 0) game.draw.circle(x, y - 10, 10, C.dark);
      }
    }
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 230, C.dark, 0.9);
    game.draw.rect(0, 224, W, 6, C.top);
    label('SCORE ' + score, 48, 66, 46, C.gold, 'left');
    label('BEST ' + prevBest, 48, 126, 30, C.paper, 'left');
    for (var m = 0; m < MISS_MAX; m++) {
      var alive = m < MISS_MAX - misses;
      block(W - 80 - m * 84, 60, 30, 18, alive ? C.blueL : '#5a4a3a', alive ? C.blue : '#4a3a2a', alive ? C.blueD : '#3a2a1a', 1);
    }
    label(cur + ' / ' + FL.length, W - 48, 136, 32, C.paper, 'right');
    // 拍子の表示(切り替えの1小節前から点滅して予告)
    var b = songT / SPB, waltz = running ? b >= SWITCH_BEAT : (over && cur > 4);
    var warn = running && b >= SWITCH_BEAT - 4 && b < SWITCH_BEAT;
    var sig = waltz || (warn && Math.floor(t * 6) % 2 === 0) ? '3/4' : '4/4';
    label(sig, W / 2, 78, 50, sig === '3/4' ? C.plumL : C.top);
    if (combo >= 2) label('x' + combo, W / 2, 140, 36, C.green);
    var progress = clamp(songT / (SONG_BEATS * SPB), 0, 1);
    game.draw.rect(48, 180, W - 96, 14, '#4a3a2a');
    game.draw.rect(48, 180, (W - 96) * progress, 14, waltz ? C.plumL : C.gold);
  }

  function drawScene(t) {
    drawAtelier(t);
    var b = songT / SPB, k = roundAt(b);
    var p = k >= 0 ? POSE[k] : { l: 0, r: 0, g: 0 };
    var bob = Math.sin(t * 2.4) * 6 + (popT > 0 ? -popT * 18 : 0);
    drawDoll(DX, DY + bob, p, 2, t);
    drawCards(t);
    if (flashT > 0) game.draw.rect(0, 0, W, H, C.red, 0.15 * flashT / HIT_STOP);
    if (swFlash > 0) game.draw.rect(0, 0, W, H, C.plumL, 0.3 * swFlash);
  }

  // ---- ATTRACT: 実ロジックで 表を向いた下絵を見て、伏せた後に拍の頭で二枚めくる → 1回だけ違う下絵をめくってMISS ----
  var demo = { t: 0, x: W / 2, y: H * 0.85, press: false, fired: -1 };
  var DEMO_LEN = 9 * SPB;
  var DEMO_WRONG = 1;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.fired = -1; demo.x = W / 2; demo.y = H * 0.85; }
    stepPlay(dt);
    demo.press = false;
    if (cur < FL.length && cur < 2) {
      var f = FL[cur], T = f.b * SPB, cards = CARDS[f.k], target = null;
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        if (c.hit) continue;
        if ((cur === DEMO_WRONG) !== c.match) { target = c; break; }
      }
      if (target && songT >= T - SPB) {
        demo.x += (target.x - demo.x) * Math.min(1, dt * 10);
        demo.y += (target.y + 10 - demo.y) * Math.min(1, dt * 10);
        demo.press = songT >= T - 0.1;
        if (songT >= T - 0.01 && demo.fired !== cur) { demo.fired = cur; flipCard(target); }
      }
    } else {
      demo.x += (W / 2 - demo.x) * Math.min(1, dt * 4);
      demo.y += (H * 0.85 - demo.y) * Math.min(1, dt * 4);
    }
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (beatFlash > 0) beatFlash -= dt * 3;
    if (swFlash > 0) swFlash -= dt;
    if (popT > 0) popT -= dt * 5;
    if (CARDS) {
      for (var k = 0; k < CARDS.length; k++) for (var i = 0; i < CARDS[k].length; i++) {
        var c = CARDS[k][i];
        if (c.flipT > 0) c.flipT -= dt;
        if (c.wrongT > 0) c.wrongT -= dt;
        if (c.wob > 0) c.wob -= dt;
      }
    }

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 15 });
      game.draw.rect(0, 0, W, 236, C.dark, 0.92);
      label(GAME_TITLE, W / 2, 92, 84 + Math.sin(t * 3) * 3, C.gold);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 34, C.blueL);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.93, 46, C.gold);
      else label('TAP TO START', W / 2, H * 0.93, 42, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      game.draw.rect(90, H * 0.27, W - 180, H * 0.3, C.dark, 0.94);
      game.draw.rect(90, H * 0.27, W - 180, 8, won ? C.gold : C.red);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.32, 96, won ? C.gold : C.red);
      label('SCORE ' + score, W / 2, H * 0.38, 58, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.425, 32, C.blueL);
      if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.47, 54, C.gold);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.47, 42, C.white);
      if (!won) label('あと' + Math.max(1, FL.length - cur) + '枚!', W / 2, H * 0.52, 50, C.red);
      else label('NICE x' + pairs, W / 2, H * 0.52, 46, C.green);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.93, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, flips: FL.length, pairs: pairs, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { startClock(0); playBar(0); nextBar = 1; }
    } else {
      stepPlay(dt);
      if (!over && songT > TIME_LIMIT) finish(misses < MISS_MAX);
    }

    drawScene(t);
    drawLamps(t);
    drawHud(t);
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.47, 110, C.gold);
    if (over && won) label('FINISH', W / 2, H * 0.47, 100, C.gold);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
