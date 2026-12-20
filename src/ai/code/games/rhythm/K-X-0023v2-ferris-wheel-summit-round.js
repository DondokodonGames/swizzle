// K-X-0023v2-ferris-wheel-summit-round.js
// 観覧車の頂上リレー — 中心の灯が1小節で歌った節を、次の1小節でゴンドラの奏者たちが一音ずつ順番に重ねて返す。自分の星のゴンドラが頂上に来た音でだけ鳴らす
// 操作: スコア欄より下を押すと自分の音を鳴らす(押した瞬間で判定)。1回は2小節: 1小節目は観覧車の中心の灯が節を歌い、上の弧に音の位置が点で並ぶ(点には、その音を返すゴンドラの形=丸・四角・ひし形・自分の星が付く)。2小節目は観覧車が一音ごとに一つずつ回り、頂上に来たゴンドラがその音を返す。星のゴンドラが頂上に着く音の瞬間に押すとPERFECT/GOOD。他のゴンドラの音・中心が歌っている小節・音の無い所で押すと割り込みで崩れてMISS、自分の音を逃してもMISS。頂上に近づくゴンドラは0.4秒前から光って次の番を知らせる。成功が続くほど観覧車の骨組みが一本ずつ灯って音が重なり、MISSで灯が崩れる
// 終わり: 126BPM・前奏1小節+5往復(10小節・約21秒・自分の音7つ)を MISS 3回以内で終えればCLEAR(判定点+重なりボーナス+残り)。MISS 4回でGAME OVER
// @mechanic: turn_attack
// @theme: ferris_wheel_summit_round
// 世界観: 夜の遊園地の観覧車で、ゴンドラごとに乗り込んだ楽団が、中心の灯の歌った節を頂上に来た順に一音ずつ受け継いで返し、星のゴンドラの奏者は自分のゴンドラが頂上に来た番の音だけを入れる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・入れられた自分の音の数・PERFECT/GOOD/MISS数・最大の重なり
// スタイル: 70s VECTOR
// @art-direction: light
var STYLE = { bg: ['#000004', '#030318'], main: ['#6ef7ff', '#ffd25a', '#ff6ad5'], accent: ['#ffffff', '#ff4a4a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 70s VECTOR: 黒地に発光する線だけ。塗りは使わず、線を太さ違いで重ねて光らせる
  var CYAN = STYLE.main[0], AMBER = STYLE.main[1], PINK = STYLE.main[2];
  var WHITE = STYLE.accent[0], RED = STYLE.accent[1];

  var TITLE = 'SUMMIT BAND';
  var BPM = 126;
  var SPB = 60 / BPM;               // 1拍 約0.476秒
  var BAR = 4 * SPB;
  var BARS = 11;                    // 前奏1小節 + 5往復(お手本1小節+返し1小節)
  var PERFECT_W = 0.045, GOOD_W = 0.1, NEAR_W = 0.14;
  var MAX_MISS = 4, HIT_STOP = 0.4, LEAD = 0.06, MOVE = 0.42, WARN = 0.4;
  var TIME_LIMIT = 21.4;            // 11小節 = 21.0秒。放置でも READY 0.8 + 21.4 + 余韻 1.6 = 23.8秒で終わる
  var CX = 540, CY = Math.round(H * 0.47), R = 340, RS = 540;
  var HUD_Y = Math.round(H * 0.119);
  var S0 = 2, DEMO_S0 = 3;          // 最初に頂上にいるゴンドラ
  // ゴンドラ: 0=自分(星) / 1=丸(ホルン) / 2=四角(アコーディオン) / 3=ひし形(木琴)
  var G_SHAPE = ['star', 'circle', 'square', 'diamond'];
  var G_COL = [AMBER, CYAN, PINK, CYAN];
  var G_WAVE = ['sine', 'sawtooth', 'square', 'triangle'];
  var G_VOL = [0.12, 0.035, 0.04, 0.09];

  // 5往復の節(8分の位置と高さ。オリジナル)
  var CYCLES = [
    { pos: [0, 2, 4, 6], pitch: ['C5', 'E5', 'G5', 'E5'], root: ['C3', 'G2'] },
    { pos: [0, 2, 3, 4, 6], pitch: ['D5', 'F5', 'E5', 'D5', 'C5'], root: ['F2', 'C3'] },
    { pos: [0, 1, 2, 4, 6], pitch: ['E5', 'G5', 'A5', 'G5', 'E5'], root: ['A2', 'E3'] },
    { pos: [0, 2, 3, 5, 6, 7], pitch: ['F5', 'A5', 'G5', 'F5', 'E5', 'D5'], root: ['F2', 'G2'] },
    { pos: [0, 1, 2, 4, 5, 6, 7], pitch: ['G5', 'A5', 'B5', 'G5', 'A5', 'B5', 'C6'], root: ['G2', 'C3'] }
  ];
  var DEMO_CYCLES = [{ pos: [0, 2, 3, 4, 6], pitch: ['C5', 'E5', 'G5', 'E5', 'C5'], root: ['C3', 'G2'] }];
  var DEMO_TAPS = [0, 2, 4];        // 2つ目は四角のゴンドラの番に割り込んでしまう失敗例

  // 自分の奏者の顔(輪郭線だけのビットマップ。ベクター画面の線として光らせる)
  var FACE_TOP = ['....oooooo....', '..oo......oo..', '.o..........o.'];
  var FACE_BOT = ['.o..........o.', '..oo......oo..', '....oooooo....'];
  var FACE = FACE_TOP.concat(['.o..o....o..o.', 'o...o....o...o', 'o............o', 'o............o', 'o....oooo....o', 'o............o', '.o..........o.']).concat(FACE_BOT);
  var FACE_JOY = FACE_TOP.concat(['.o..........o.', 'o..o.o..o.o..o', 'o............o', 'o............o', 'o...o....o...o', 'o....oooo....o', '.o..........o.']).concat(FACE_BOT);
  var FACE_OOPS = FACE_TOP.concat(['.o.o.o..o.o.o.', 'o...o....o...o', 'o..o.o..o.o..o', 'o............o', 'o.....oo.....o', 'o....o..o....o', '.o....oo....o.']).concat(FACE_BOT);

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, cycles, firstBar, notes, mine, s0, endT, freeUntil, running, songT, schedBar, headN, nextNote, readyT;
  var beatPulse, flash, stopT, stopG, collapseT, youT, oopsT, judgeW, judgeT;
  var score, perfects, goods, misses, rung, layer, maxLayer, over, won, outroT, prevBest, milestone;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    cycles = demoMode ? DEMO_CYCLES : CYCLES;
    firstBar = demoMode ? 0 : 1;
    s0 = demoMode ? DEMO_S0 : S0;
    notes = []; mine = 0;
    var prevT = -99;
    for (var c = 0; c < cycles.length; c++) {
      var cy = cycles[c], rb = firstBar + c * 2 + 1;
      for (var k = 0; k < cy.pos.length; k++) {
        var j = notes.length, t = (rb * 4 + cy.pos[k] / 2) * SPB;
        var g = (s0 + j + 1) % 4;
        notes.push({ t: t, ct: t - BAR, g: g, pitch: cy.pitch[k], pos: cy.pos[k], cyc: c, step: s0 + j + 1, m: Math.min(MOVE, t - prevT), res: '' });
        if (g === 0) mine++;
        prevT = t;
      }
    }
    endT = (firstBar + cycles.length * 2) * BAR;
    freeUntil = demoMode ? -1 : BAR - 0.12;
    running = demoMode; songT = 0; schedBar = 0; headN = -1; nextNote = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; flash = [0, 0, 0, 0]; stopT = 0; stopG = -1; collapseT = 0; youT = 0; oopsT = 0; judgeW = ''; judgeT = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; rung = 0; layer = 0; maxLayer = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏: お手本の小節は中心の灯が歌い、返しの小節は他のゴンドラの音だけを入れる(自分の音は空けておく) ----
  function playBar(b) {
    if (demoMode || over || b >= BARS) return;
    if (b < firstBar) {
      game.audio.melody([['C6', 0.25], ['R', 0.75], ['G5', 0.25], ['R', 0.75], ['G5', 0.25], ['R', 0.75], ['G5', 0.25], ['R', 0.75]],
        { tempo: BPM, wave: 'square', volume: 0.04, bass: [['C3', 2], ['G2', 2]], bassWave: 'triangle', bassVolume: 0.1 });
      return;
    }
    var c = Math.floor((b - firstBar) / 2), isCall = (b - firstBar) % 2 === 0, cy = cycles[c];
    var bass = [[cy.root[0], 1], [cy.root[1], 1], [cy.root[0], 1], [cy.root[1], 1]];
    var lines = [[], [], [], []];
    for (var e = 0; e < 8; e++) for (var g = 0; g < 4; g++) lines[g].push(['R', 0.5]);
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.cyc !== c) continue;
      if (isCall) lines[0][n.pos] = [n.pitch, 0.5];
      else if (n.g !== 0) lines[n.g][n.pos] = [n.pitch, 0.5];
    }
    if (isCall) {
      game.audio.melody(lines[0], { tempo: BPM, wave: 'square', volume: 0.05, bass: bass, bassWave: 'triangle', bassVolume: 0.11 });
    } else {
      game.audio.melody([['R', 4]], { tempo: BPM, bass: bass, bassWave: 'triangle', bassVolume: 0.11 });
      for (var gg = 1; gg < 4; gg++) game.audio.melody(lines[gg], { tempo: BPM, wave: G_WAVE[gg], volume: G_VOL[gg] });
    }
    // 重なり: 往復が進むほど裏拍の刻みが加わる
    if (c >= 1) game.audio.melody([['R', 0.5], ['C7', 0.5], ['R', 0.5], ['C7', 0.5], ['R', 0.5], ['C7', 0.5], ['R', 0.5], ['C7', 0.5]], { tempo: BPM, wave: 'square', volume: 0.012 });
  }

  // ---- 拍クロック(1本だけ)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < BARS && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) { headN++; beatPulse = 1; }
    while (nextNote < notes.length && songT >= notes[nextNote].t) {
      var n = notes[nextNote];
      if (n.g !== 0 && !n.res) { n.res = 'ai'; flash[n.g] = 0.3; }
      nextNote++;
    }
  }

  function ease(u) { return u * u * (3 - 2 * u); }
  function wheelS() {
    var s = s0;
    for (var j = 0; j < notes.length; j++) {
      var n = notes[j];
      if (songT >= n.t) { s = n.step; continue; }
      if (songT >= n.t - n.m) s = n.step - 1 + ease((songT - (n.t - n.m)) / n.m);
      break;
    }
    return s;
  }
  function summitG() { return ((Math.round(wheelS()) % 4) + 4) % 4; }
  function gondolaPos(g, s) {
    var th = -Math.PI / 2 + (s - g) * Math.PI / 2;
    var px = CX + Math.cos(th) * R, py = CY + Math.sin(th) * R;
    return { px: px, py: py, x: px, y: py + 66 };
  }
  function nextFor(g, grace) {
    for (var j = 0; j < notes.length; j++) if (!notes[j].res && notes[j].g === g && notes[j].t >= songT - (grace || 0)) return notes[j];
    return null;
  }

  function say(w) { judgeW = w; judgeT = 0.45; }

  function addHit(n, perfect) {
    n.res = 'ok'; rung++;
    layer++; if (layer > maxLayer) maxLayer = layer;
    if (perfect) perfects++; else goods++;
    score += perfect ? 100 + layer * 12 : 50 + layer * 6;
    youT = 0.5; flash[0] = 0.35;
    say(perfect ? 'PERFECT' : 'GOOD');
    sfx(n.pitch, 0.34, { wave: 'sine', volume: 0.16 });
    sfx(n.pitch, 0.12, { wave: 'triangle', volume: 0.06 });
    var p = gondolaPos(0, wheelS());
    if (!demoMode) game.feedback.good(p.x, p.y, { text: null, color: AMBER, count: perfect ? 14 : 8, volume: 0.15 });
    else game.fx.burst(p.x, p.y, { color: AMBER, count: 10, speed: 260 });
    if (!milestone && rung >= Math.ceil(mine / 2)) {
      milestone = true;
      if (!demoMode) {
        game.audio.play('se_milestone', 0.4);
        game.fx.popup(rung + ' / ' + mine, W / 2, Math.round(H * 0.47), { color: AMBER, size: 76 });
      }
    }
    if (!demoMode && layer === 5) game.fx.popup(layer + ' COMBO', W / 2, 520, { color: CYAN, size: 58 });
  }

  function addMiss(g) {
    if (!demoMode && misses >= MAX_MISS) return;
    misses++; layer = 0;
    if (stopT <= 0) { stopT = HIT_STOP; stopG = g; }
    collapseT = 0.6; oopsT = 0.7;
    say('MISS');
    sfx(180, 0.2, { wave: 'sawtooth', volume: 0.08, slide: -80 });
    sfx(330, 0.1, { wave: 'square', volume: 0.04, slide: -150 });
  }

  // ---- 自分の音を鳴らす。頂上に来ているのが星のゴンドラの音のときだけ有効 ----
  function playNote() {
    if (!running || over) return 'none';
    youT = Math.max(youT, 0.2);
    if (songT < freeUntil) { sfx('C5', 0.08, { wave: 'sine', volume: 0.05 }); return 'free'; }
    var best = null, bd = 99;
    for (var j = 0; j < notes.length; j++) {
      var d = Math.abs(songT - notes[j].t);
      if (d < bd) { bd = d; best = notes[j]; }
    }
    if (best && bd <= NEAR_W) {
      if (best.g === 0 && !best.res) {
        if (bd <= GOOD_W) { addHit(best, bd <= PERFECT_W); return 'ok'; }
        best.res = 'miss'; addMiss(0); return 'off';
      }
      if (best.g === 0 && best.res === 'ok' && songT - best.t < 0.15) return 'dup';
      if (best.g !== 0) { addMiss(best.g); return 'cut-in'; }
    }
    addMiss(summitG());
    return 'stray';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + maxLayer * 40 + (MAX_MISS - 1 - misses) * 80;
      game.audio.play('se_success', 0.55);
      game.fx.flash(AMBER, 0.15);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 1300), { color: i % 2 ? AMBER : CYAN, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    for (var g = 0; g < 4; g++) if (flash[g] > 0) flash[g] -= dt;
    if (collapseT > 0) collapseT -= dt;
    if (youT > 0) youT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (judgeT > 0) judgeT -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var p = gondolaPos(Math.max(0, stopG), wheelS());
        if (!demoMode) game.feedback.bad(p.x, p.y, { text: null, shake: 8 });
        else game.fx.shake(5, 0.15);
        stopG = -1;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var j = 0; j < notes.length; j++) {
      var n = notes[j];
      if (songT <= n.t + NEAR_W) break;
      if (n.g === 0 && !n.res) { n.res = 'miss'; addMiss(0); }
    }
    if (!demoMode && songT >= endT + 0.05) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- ベクター描画ヘルパー(線だけ) ----
  function gl(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, col + '30', w * 3.4);
    game.draw.line(x1, y1, x2, y2, col + '70', w * 1.9);
    game.draw.line(x1, y1, x2, y2, col, w);
  }
  function poly(pts, col, w, glow) {
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      if (glow) gl(a[0], a[1], b[0], b[1], col, w); else game.draw.line(a[0], a[1], b[0], b[1], col, w);
    }
  }
  function ringPts(x, y, r, n, rot) {
    var p = [];
    for (var i = 0; i < n; i++) { var a = (rot || 0) + i / n * Math.PI * 2; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    return p;
  }
  function shapePts(kind, x, y, s) {
    if (kind === 'circle') return ringPts(x, y, s, 12, 0);
    if (kind === 'square') return [[x - s * 0.85, y - s * 0.85], [x + s * 0.85, y - s * 0.85], [x + s * 0.85, y + s * 0.85], [x - s * 0.85, y + s * 0.85]];
    if (kind === 'diamond') return [[x, y - s * 1.15], [x + s, y], [x, y + s * 1.15], [x - s, y]];
    var p = [];
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.48 : s * 1.15;
      p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
    return p;
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x - 3, y, { size: sz, color: col + '45', bold: true, align: a });
    game.draw.text(str, x + 3, y, { size: sz, color: col + '45', bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawSky() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, STYLE.bg[1]], [0.7, STYLE.bg[0]], [1, '#000000']]);
    for (var i = 0; i < 40; i++) {
      var sx = (i * 263) % W, sy = 240 + (i * 151) % 1300, tw = 0.3 + 0.3 * Math.sin(t * 2 + i);
      game.draw.line(sx, sy, sx + 3, sy, i % 5 ? WHITE + '80' : CYAN, 3 * tw + 1);
    }
    // Stall roofs and lit windows read as a fairground behind the wheel.
    for (var booth = 0; booth < 7; booth++) {
      var x = 28 + booth * 152, y = H * 0.78 - (booth % 3) * 44;
      var col = booth % 2 ? '#5c4584' : '#777187';
      game.draw.rect(x + 12, y - 95, 112, 95, '#221938');
      poly([[x, y - 96], [x + 65, y - 140], [x + 137, y - 96]], col, 4, false);
      game.draw.rect(x + 28, y - 70, 24, 40, AMBER, 0.26 + 0.10 * Math.sin(t * 2 + booth));
      game.draw.rect(x + 77, y - 70, 24, 40, AMBER, 0.31);
    }
    // 地面・柵・テントの輪郭
    var gy = Math.round(H * 0.82);
    gl(0, gy, W, gy, CYAN, 3);
    for (var f = 0; f < 14; f++) game.draw.line(20 + f * 80, gy, 20 + f * 80, gy - 40, CYAN + '80', 3);
    game.draw.line(0, gy - 30, W, gy - 30, CYAN + '80', 3);
    poly([[60, gy], [160, gy - 150], [260, gy]], PINK, 3, true);
    game.draw.line(160, gy - 150, 160, gy - 190, PINK, 3);
    poly([[150, gy - 190], [185, gy - 180], [150, gy - 170]], PINK, 2, false);
  }

  function drawWheel() {
    var t = game.time.elapsed, s = wheelS(), rot = s * Math.PI / 2;
    var gy = Math.round(H * 0.82);
    // 脚(A字)
    gl(CX, CY, CX - 270, gy, CYAN, 4);
    gl(CX, CY, CX + 270, gy, CYAN, 4);
    game.draw.line(CX - 150, CY + 380, CX + 150, CY + 380, CYAN + '90', 3);
    // 骨組み: 8本のスポーク。重なり(連続成功)の数だけ灯る。MISSで崩れる
    for (var k = 0; k < 8; k++) {
      var a = rot + k * Math.PI / 4;
      var lit = k < Math.min(8, layer);
      var col = collapseT > 0 && Math.floor(collapseT * 16) % 2 === 0 ? RED : (lit ? AMBER : CYAN);
      var x2 = CX + Math.cos(a) * R, y2 = CY + Math.sin(a) * R;
      if (lit || collapseT > 0) gl(CX, CY, x2, y2, col, 3); else game.draw.line(CX, CY, x2, y2, col + '70', 3);
    }
    poly(ringPts(CX, CY, R, 40, rot), CYAN, 4, true);
    poly(ringPts(CX, CY, R * 0.55, 24, rot), CYAN + '', 2, false);
    // 中心の灯(拍の頭で脈打つ / お手本の小節は桃色に光る)
    var calling = isCallNow();
    var hubCol = calling ? PINK : CYAN;
    poly(ringPts(CX, CY, 40 + beatPulse * 14, 16, 0), hubCol, 4, true);
    poly(ringPts(CX, CY, 18, 10, 0), hubCol, 3, false);
    if (calling) for (var r = 0; r < 3; r++) poly(ringPts(CX, CY, 70 + ((t * 120 + r * 40) % 120), 20, 0), PINK + '60', 2, false);
    // 頂上のスポットライト
    gl(CX - 260, 240, CX - 60, CY - R - 10, WHITE, 2);
    gl(CX + 260, 240, CX + 60, CY - R - 10, WHITE, 2);
    var next = nextFor(0, GOOD_W);
    var open = running && !over && next && Math.abs(songT - next.t) <= GOOD_W;
    var top = CY - R;
    game.draw.line(CX - 88, top + 47, CX - 88, top - 36, open ? AMBER : '#636fa3', 5);
    game.draw.line(CX + 88, top + 47, CX + 88, top - 36, open ? AMBER : '#636fa3', 5);
    if (open) game.draw.circle(CX, top, 76, AMBER, 0.15);
    // ゴンドラ
    for (var g = 0; g < 4; g++) drawGondola(g, s);
  }

  function drawGondola(g, s) {
    var t = game.time.elapsed, p = gondolaPos(g, s);
    var col = G_COL[g], size = 44;
    var nx = nextFor(g), soon = nx && nx.t - songT < WARN && nx.t - songT > 0 && running;
    var white = stopT > 0 && stopG === g;
    if (white) { col = WHITE; size = 58; }
    game.draw.line(p.px, p.py, p.x, p.y - size, col + 'a0', 3);
    poly(ringPts(p.px, p.py, 8, 6, 0), col, 2, false);
    var glow = flash[g] > 0 || soon || white || g === 0;
    poly(shapePts(G_SHAPE[g], p.x, p.y, size), col, g === 0 ? 5 : 3, glow);
    if (soon) {
      var u = (nx.t - songT) / WARN;
      poly(shapePts(G_SHAPE[g], p.x, p.y, size + 12 + u * 40), g === 0 ? AMBER : RED, 2, false);
    }
    if (flash[g] > 0) poly(ringPts(p.x, p.y, size + (0.3 - flash[g]) * 220, 16, 0), col + '90', 3, false);
    // 中の奏者(顔: 頭の輪・目・口)
    var hy = p.y - 6 + (flash[g] > 0 ? -4 : 0);
    poly(ringPts(p.x, hy, 13, 10, 0), WHITE, 2, false);
    game.draw.line(p.x - 6, hy - 2, p.x - 3, hy - 2, WHITE, 3);
    game.draw.line(p.x + 3, hy - 2, p.x + 6, hy - 2, WHITE, 3);
    game.draw.line(p.x - 5, hy + 6, p.x + 5, hy + 6, WHITE, 2);
    if (g === 1) game.draw.line(p.x + 10, hy + 10, p.x + 30, hy + 2, col, 3);
    if (g === 2) { game.draw.line(p.x - 22, hy + 14, p.x + 22, hy + 14, col, 3); game.draw.line(p.x - 22, hy + 22, p.x + 22, hy + 22, col, 3); }
    if (g === 3) game.draw.line(p.x - 20, hy + 18, p.x + 20, hy + 12, col, 3);
    if (g === 0) game.draw.line(p.x + 12, hy + 4, p.x + 30 + Math.sin(t * 6) * 3, hy - 8, AMBER, 3);
  }

  function isCallNow() {
    if (!running || songT < firstBar * BAR) return false;
    var b = Math.floor(songT / BAR) - firstBar;
    return b >= 0 && b % 2 === 0 && b < cycles.length * 2;
  }

  // ---- 上の弧: お手本の音の位置。点には返すゴンドラの形が付く ----
  function slotPos(k) {
    var a = -Math.PI / 2 + (k - 3.5) * 0.15;
    return { x: CX + Math.cos(a) * RS, y: CY + Math.sin(a) * RS };
  }
  function drawStaff() {
    var bIdx = Math.floor(songT / BAR) - firstBar;
    var c = Math.max(0, Math.min(cycles.length - 1, Math.floor(Math.max(0, bIdx) / 2)));
    var arc = [];
    for (var k = -1; k <= 8; k++) { var q = slotPos(k - 0.1); arc.push([q.x, q.y]); }
    for (var i = 0; i < arc.length - 1; i++) game.draw.line(arc[i][0], arc[i][1], arc[i + 1][0], arc[i + 1][1], CYAN + '60', 2);
    for (var b = 0; b < 4; b++) {
      var bp = slotPos(b * 2), on = running && headN >= 0 && headN % 4 === b && beatPulse > 0.25;
      game.draw.line(bp.x, bp.y - 26, bp.x, bp.y + 26, on ? WHITE : CYAN + '70', on ? 5 : 3);
    }
    if (!running || bIdx < 0) return;
    // 小節の中の位置(拍の進み)
    var prog = (songT % BAR) / BAR * 8 - 0.5, cp = slotPos(prog);
    gl(cp.x, cp.y - 40, cp.x, cp.y + 40, isCallNow() ? PINK : WHITE, 2);
    for (var j = 0; j < notes.length; j++) {
      var n = notes[j];
      if (n.cyc !== c || songT < n.ct - 0.02) continue;
      var sp = slotPos(n.pos), col = G_COL[n.g];
      var big = n.g === 0 ? 22 : 15;
      if (n.res === 'ok') { poly(ringPts(sp.x, sp.y, 34, 12, 0), AMBER, 3, true); }
      if (n.res === 'miss') { game.draw.line(sp.x - 22, sp.y - 22, sp.x + 22, sp.y + 22, RED, 4); game.draw.line(sp.x + 22, sp.y - 22, sp.x - 22, sp.y + 22, RED, 4); }
      poly(shapePts(G_SHAPE[n.g], sp.x, sp.y, big), n.res === 'ai' ? col + '70' : col, n.g === 0 ? 4 : 2, n.g === 0 && !n.res);
    }
  }

  function drawPortrait() {
    var t = game.time.elapsed, x = 880, y = Math.round(H * 0.885);
    var nx = nextFor(0), soon = nx && nx.t - songT < 0.6 && nx.t - songT > 0 && running;
    poly(shapePts('star', x, y, 120), AMBER, soon ? 5 : 3, true);
    if (soon) poly(shapePts('star', x, y, 140 + Math.sin(t * 20) * 6), AMBER + '80', 3, false);
    var bob = Math.sin(t * 2.4) * 4 + (youT > 0 ? -10 : 0);
    var art = oopsT > 0 ? FACE_OOPS : youT > 0 ? FACE_JOY : FACE;
    game.draw.sprite(art, { o: WHITE }, x, y - 6 + bob, 7.8, { anchor: 'center', alpha: 0.25 });
    game.draw.sprite(art, { o: WHITE }, x, y - 6 + bob, 7, { anchor: 'center' });
    gl(x + 34, y + 6 + bob, x + 90, y - 30 + bob, AMBER, 4);
    poly(ringPts(x + 96, y - 34 + bob, 12, 8, 0), AMBER, 3, false);
  }

  function drawHud(showPlay) {
    game.draw.line(0, HUD_Y, W, HUD_Y, CYAN, 4);
    game.draw.line(0, HUD_Y + 8, W, HUD_Y + 8, CYAN + '50', 2);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 44, WHITE, 'left');
    txt('BEST ' + prevBest, 40, 122, 30, CYAN, 'left');
    poly(shapePts('star', W - 250, 58, 22), AMBER, 3, true);
    txt(rung + ' / ' + mine, W - 40, 72, 44, AMBER, 'right');
    for (var m = 0; m < MAX_MISS; m++) poly(shapePts('star', W - 58 - m * 52, 132, 15), m < MAX_MISS - misses ? AMBER : RED + '80', 2, false);
    if (layer >= 2) txt(layer + ' COMBO', 40, 190, 30, AMBER, 'left');
  }

  function drawScene() {
    drawSky();
    drawStaff();
    drawWheel();
    drawPortrait();
    if (running && !over && songT >= firstBar * BAR) {
      var next = nextFor(0, GOOD_W);
      var open = next && Math.abs(songT - next.t) <= GOOD_W;
      var phase = isCallNow() && !open ? '中心の音を聴く' : open ? '星の番 · 押す' : '星が頂上に来るまで待つ';
      txt(phase, 420, H * 0.899, 40, open ? AMBER : WHITE);
    }
    if (judgeT > 0) txt(judgeW, CX, CY + 16, judgeW === 'MISS' ? 76 : 62, judgeW === 'MISS' ? RED : AMBER);
  }

  // ---- ATTRACT: ゴーストが星のゴンドラが頂上に着く音で押す。1回だけ四角のゴンドラの番に割り込む(MISS) ----
  var DEMO_LEN = 2 * BAR + 0.7;
  var demo = { t: 0, i: 0, press: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.press = 0; }
    var j = DEMO_TAPS[demo.i];
    if (j !== undefined && songT >= notes[j].t) { playNote(); demo.press = 0.16; demo.i++; }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || !running) return;
    if (y < 230) { game.audio.tone(150, 0.03, { wave: 'square', volume: 0.03 }); return; }
    if (stopT > HIT_STOP - 0.15) { game.fx.burst(x, y, { color: RED, count: 3, speed: 100 }); return; }
    playNote();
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
      game.draw.hand(CX + 70, CY - R + 120 + (demo.press > 0 ? 0 : -30), { press: demo.press > 0, scale: 16 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 88, AMBER);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 160, 34, CYAN);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 50, 46, AMBER);
      else txt('TAP TO START', W / 2, H - 50, 42, WHITE);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(72, 290, W - 144, 860, '#000006', 0.9);
      poly([[84, 302], [W - 84, 302], [W - 84, 1138], [84, 1138]], CYAN, 3, true);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? AMBER : RED);
      txt('SCORE ' + score, W / 2, 530, 62, WHITE);
      poly(shapePts('star', W / 2 - 130, 616, 26), AMBER, 3, true);
      txt(rung + ' / ' + mine, W / 2 + 30, 630, 56, AMBER);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, WHITE);
      txt(maxLayer + ' COMBO', W / 2, 820, 42, CYAN);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, 930, 62, Math.floor(t * 6) % 2 ? AMBER : PINK);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 930, 46, CYAN);
      if (!won) txt('あと' + Math.max(1, mine - rung) + '個', W / 2, 1040, 52, WHITE);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 50, 40, WHITE);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, myNotes: rung, total: mine, perfect: perfects, good: goods, misses: misses, maxLayer: maxLayer };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.1; schedBar = 0; headN = -1; nextNote = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, CY + 20, 120, AMBER);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, CY + 20, 104, won ? AMBER : RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
