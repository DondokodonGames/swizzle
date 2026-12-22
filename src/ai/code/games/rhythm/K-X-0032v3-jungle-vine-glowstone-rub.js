// K-X-0032v3-jungle-vine-glowstone-rub.js
// 密林の光り石 — 樹上の仲間が1小節でランタンを掲げた拍と高さを見て、次の小節に同じ拍で発光石を左右にこすり、つるの光を同じ高さまで登らせる
// 操作: 下の大きな発光石の上で指を左右に往復させる。石のまん中の筋を指が横切った瞬間が1こすり。お手本の小節(仲間が口笛とともにランタンを一段ずつ吊り上げる)を見て聞き、次の小節で同じ拍(後半は半拍の刻みも混ざる)に筋を横切ると、拍の頭からのずれでPERFECT/GOOD、つるの節が1つ光って上へ伸びる。お手本で吊り上げなかった拍に横切ると光があふれてMISS、吊り上げた拍を逃してもMISS。休みの拍は指を石の端で止めて待つ。お手本の小節のこすりは判定なし
// 終わり: 128BPM・お手本と返しの2小節×4組(約15秒・高さ3→3→4→5)。MISS 4回でホタルが散ってGAME OVER。4組を返し終えればCLEAR(判定点+連続+ランタンに届いた組のボーナス+残りのホタル)
// @mechanic: rub
// @theme: night_jungle_glowstone_vine_signal
// 世界観: 夜の熱帯の森の調査隊で、地上の隊員が発光する石を拍に乗ってこすり、樹上の足場で仲間が吊り上げたランタンの高さまで、太いつるに沿って光を登らせて合図を返す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・ランタンに届いた組の数・PERFECT/GOOD/MISS数・あふれた数・最大連続
// スタイル: 8bit HANDHELD
// @art-direction: foliage
var STYLE = { bg: ['#0f380f', '#1d4a1d'], main: ['#306230', '#8bac0f', '#9bbc0f'], accent: ['#c8dc78', '#082608'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HANDHELD: 黄緑寄りの4階調だけで描く。動く光は前の位置を薄く残し(残像)、画面のまわりに本体の枠を描く
  var C = {
    k0: STYLE.bg[0], night: STYLE.bg[1], k1: STYLE.main[0], k2: STYLE.main[1], k3: STYLE.main[2],
    hi: STYLE.accent[0], ink: STYLE.accent[1],
    frame: '#4b4f56', frameD: '#2a2d33', frameL: '#70757e'
  };
  var FONT = 'monospace';

  var TITLE = 'GLOW VINE';
  var BPM = 128;
  var SPB = 60 / BPM, EIGHTH = SPB / 2, BAR = SPB * 4;
  // 組ごとのお手本(8分の位置 0〜7。偶数が拍の頭)。高さ = 吊り上げた回数
  var PATS = [[0, 2, 4], [0, 4, 6], [0, 2, 3, 6], [0, 1, 4, 5, 6]];
  var ROUNDS = PATS.length;
  var TIME_LIMIT = 15;            // 128BPM × 8小節 = 15.0秒。放置でも READY 0.8 + 15 + 余韻 1.6 = 17.4秒
  var PERF_W = 0.055, GOOD_W = 0.1;
  var MAX_MISS = 4;
  var LEAD = 0.06;
  var HIT_STOP = 0.4, OUTRO = 1.6;
  var STONE_X = 540, STONE_Y = Math.round(H * 0.865), STONE_RX = 390, STONE_RY = 140;
  var SIDE = 285, HYS = 70;
  var VINE_X = 430, ROPE_X = 660;
  var NODE_N = 5;
  var NODE_Y = [Math.round(H * 0.68), Math.round(H * 0.585), Math.round(H * 0.49), Math.round(H * 0.395), Math.round(H * 0.30)];
  var ROOT_Y = STONE_Y - STONE_RY + 16;
  var LANT_REST = Math.round(H * 0.755);
  var PLAT_Y = Math.round(H * 0.215);
  var STRIP_Y = 182;

  // 伴奏(オリジナル): 三角波のベース + 8分の刻み。お手本の小節は口笛(サイン波)が吊り上げの拍にだけ鳴る
  var CALL = ['E5', 'G5', 'A5', 'C6', 'D6'];
  var BASS = [
    [['A2', 1], ['A2', 1], ['E2', 1], ['G2', 1]],
    [['F2', 1], ['F2', 1], ['C3', 1], ['E2', 1]],
    [['D2', 1], ['D2', 1], ['A2', 1], ['C3', 1]],
    [['E2', 1], ['E2', 1], ['B2', 1], ['E3', 1]]
  ];
  var PAD = [
    [['A4', 1], ['R', 1], ['E4', 1], ['R', 1]],
    [['F4', 1], ['R', 1], ['C5', 1], ['R', 1]],
    [['D4', 1], ['R', 1], ['A4', 1], ['R', 1]],
    [['E4', 1], ['R', 1], ['B4', 1], ['R', 1]]
  ];
  var TICK = [['A6', 0.08], ['R', 0.42], ['E6', 0.05], ['R', 0.45], ['A6', 0.08], ['R', 0.42], ['E6', 0.05], ['R', 0.45],
    ['A6', 0.08], ['R', 0.42], ['E6', 0.05], ['R', 0.45], ['A6', 0.08], ['R', 0.42], ['E6', 0.05], ['R', 0.45]];

  // ---- スプライト(4階調: a=最暗 b c d=最明) ----
  var MAN_A = [
    '...bbbbbb...', '..bbbbbbbb..', '.cccccccccc.', '...dddddd...', '...daddad...', '...dddddd...',
    '..bbbbbbbb..', '.bbcbbbbcbb.', 'dbbcbbbbcbb.', '..bbbbbbbb..', '..aaa..aaa..', '.aaaa..aaaa.'
  ];
  var MAN_B = [
    '...bbbbbb...', '..bbbbbbbb..', '.cccccccccc.', '...dddddd...', '...daddad...', '...dddddd...',
    '..bbbbbbbb..', '.bbcbbbbcbb.', '.bbcbbbbcbbd', '..bbbbbbbb..', '..aaa..aaa..', '.aaaa..aaaa.'
  ];
  var MAN_OOPS = [
    '...bbbbbb...', '..bbbbbbbb..', '.cccccccccc.', '...dddddd...', '...ddaddd...', '...ddaadd...',
    'd.bbbbbbbb.d', '.dbcbbbbcbd.', '..bcbbbbcb..', '..bbbbbbbb..', '..aaa..aaa..', '.aaaa..aaaa.'
  ];
  var MATE_A = ['..cccccc..', '.cccccccc.', '...dddd...', '...adad...', '...dddd...', '..bbbbbb..', 'd.bbbbbb.d', 'd.bbbbbb.d', '..bb..bb..', '..aa..aa..'];
  var MATE_B = ['..cccccc..', '.cccccccc.', '...dddd...', '...adad...', '...dddd...', 'd.bbbbbb.d', '.dbbbbbbd.', '..bbbbbb..', '..bb..bb..', '..aa..aa..'];
  var LANTERN = ['..b..', '.bbb.', 'bdddb', 'bdcdb', 'bdddb', '.bbb.'];
  var FLY = ['.d.', 'dcd', '.d.'];
  var PAL = { a: STYLE.bg[0], b: STYLE.main[0], c: STYLE.main[1], d: STYLE.main[2] };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, readyT, schedBar, slotN, beatPulse;
  var hitQ, overs, roundDone, connected;
  var lantY, glowY, lantTrail, glowTrail, rubTrail;
  var armed, fingerOn, fingerX, fingerY, overCool;
  var over, won, outroT, score, perfects, goods, misses, spills, combo, maxCombo, prevBest, milestone;
  var judgeW, judgeC, judgeT, stopT, stopX, stopY, connT, rubT, spillT, spillY, cueT, stoneGlow;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = demoMode; songT = demoMode ? -0.4 : 0; readyT = demoMode ? 0 : 0.8;
    schedBar = 0; slotN = -1; beatPulse = 0;
    hitQ = []; overs = []; roundDone = [];
    for (var r = 0; r < ROUNDS; r++) {
      var q = [];
      for (var k = 0; k < PATS[r].length; k++) q.push(0);   // 0=未判定 2=PERFECT 1=GOOD -1=MISS
      hitQ.push(q); overs.push(0); roundDone.push(false);
    }
    connected = 0;
    lantY = LANT_REST; glowY = ROOT_Y; lantTrail = []; glowTrail = []; rubTrail = [];
    armed = 0; fingerOn = false; fingerX = STONE_X; fingerY = STONE_Y; overCool = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; spills = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; milestone = false;
    judgeW = ''; judgeC = C.k3; judgeT = 0; stopT = 0; stopX = 0; stopY = 0; connT = 0; rubT = 0; spillT = 0; spillY = 0; cueT = 0; stoneGlow = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.42; }
  function tgt(r, k) { return (2 * r + 1) * BAR + PATS[r][k] * EIGHTH; }
  function callT(r, k) { return 2 * r * BAR + PATS[r][k] * EIGHTH; }
  function roundAt(t) { return Math.max(0, Math.min(ROUNDS - 1, Math.floor(Math.max(0, t) / (2 * BAR)))); }
  function isModel(t) { return Math.floor(Math.max(0, t) / BAR) % 2 === 0; }
  function countHits(r) { var c = 0; for (var k = 0; k < hitQ[r].length; k++) if (hitQ[r][k] > 0) c++; return c; }
  function lanternH(t) {
    if (t < 0) return 0;
    var r = roundAt(t);
    if (!isModel(t)) return PATS[r].length;
    var c = 0;
    for (var k = 0; k < PATS[r].length; k++) if (t >= callT(r, k)) c++;
    return c;
  }
  function nodeY(h) { return h <= 0 ? ROOT_Y : NODE_Y[Math.min(NODE_N, h) - 1]; }

  // ---- 伴奏(小節頭に1小節ずつ。拍クロックと同じ songT で並べる) ----
  function playBar(b) {
    if (demoMode || over) return;
    var r = Math.floor(b / 2);
    game.audio.melody(TICK, { tempo: BPM, wave: 'square', volume: 0.028 });
    if (b % 2 === 0) {
      var line = [], k = 0;
      for (var s = 0; s < 8; s++) {
        if (PATS[r].indexOf(s) >= 0) { line.push([CALL[k], 0.5]); k++; }
        else line.push(['R', 0.5]);
      }
      game.audio.melody(line, { tempo: BPM, wave: 'sine', volume: 0.1, bass: BASS[r], bassWave: 'triangle', bassVolume: 0.11 });
    } else {
      game.audio.melody(PAD[r], { tempo: BPM, wave: 'triangle', volume: 0.05, bass: BASS[r], bassWave: 'triangle', bassVolume: 0.11 });
    }
  }

  // ---- 拍クロック(1本・128BPM) ----
  function onSlot(n) {
    var b = Math.floor(n / 8), s = n % 8;
    if (s % 2 === 0) beatPulse = 1;
    if (over || b >= ROUNDS * 2) return;
    if (b % 2 === 0 && s === 5) {
      // 返しの番の予告(0.7秒前): 石の縁が点滅 + 2音のさえずり
      cueT = 0.8;
      sfx('B5', 0.06, { wave: 'square', volume: 0.04 });
      sfx('E6', 0.08, { wave: 'square', volume: 0.035 });
    }
  }

  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < ROUNDS * 2 && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (slotN + 1) * EIGHTH) { slotN++; onSlot(slotN); }
    if (over) return;
    // 吊り上げた拍を逃した
    for (var r = 0; r < ROUNDS; r++) {
      for (var k = 0; k < PATS[r].length; k++) {
        if (hitQ[r][k] !== 0 || songT <= tgt(r, k) + GOOD_W) continue;
        hitQ[r][k] = -1;
        combo = 0;
        say('MISS', C.hi);
        loseLife(VINE_X, nodeY(countHits(r) + 1));
      }
    }
    // 組の結果: 返しの小節の8分7つ目(全部の窓が閉じた後)
    for (var q = 0; q < ROUNDS; q++) {
      if (roundDone[q] || songT < (2 * q + 1) * BAR + 7 * EIGHTH) continue;
      roundDone[q] = true;
      if (countHits(q) === PATS[q].length && overs[q] === 0) {
        connected++;
        connT = 0.7;
        score += 300;
        game.fx.burst(ROPE_X, nodeY(PATS[q].length), { color: C.k3, count: 18, speed: 380 });
        if (!demoMode) {
          game.audio.play('se_powerup', 0.4);
          if (!milestone && connected >= 2) {
            milestone = true;
            game.audio.play('se_milestone', 0.45);
            game.fx.popup(connected + ' / ' + ROUNDS, W / 2, H * 0.45, { color: C.hi, size: 84 });
          }
        }
      }
      if (q === ROUNDS - 1 && !demoMode && stopT <= 0) finish(misses < MAX_MISS);
    }
  }

  function loseLife(x, y) {
    misses++;
    if (stopT <= 0) {
      stopT = HIT_STOP; stopX = x; stopY = y;
      sfx(120, 0.3, { wave: 'sawtooth', volume: 0.07, slide: -50 });
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 200 + (MAX_MISS - misses) * 100;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(140, 940), game.random(320, 1300), { color: i % 2 ? C.k3 : C.hi, count: 16, speed: 360 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- こすり(筋を横切った瞬間) ----
  function stroke() {
    var t = songT;
    rubT = 0.14;
    var br = -1, bk = -1, bd = 9;
    for (var r = 0; r < ROUNDS; r++) {
      for (var k = 0; k < PATS[r].length; k++) {
        if (hitQ[r][k] !== 0) continue;
        var d = Math.abs(t - tgt(r, k));
        if (d < bd) { bd = d; br = r; bk = k; }
      }
    }
    if (bd <= GOOD_W && !over) { landHit(br, bk, bd); return 'hit'; }
    var b = Math.floor(t / BAR);
    if (!over && t >= 0 && b < ROUNDS * 2 && b % 2 === 1 && !roundDone[(b - 1) / 2]) {
      if (overCool <= 0) { spill((b - 1) / 2); overCool = 0.22; }
      return 'over';
    }
    // お手本の小節: 判定なし(石がちらっと光るだけ)
    game.fx.burst(STONE_X, STONE_Y, { color: C.k2, count: 3, speed: 120 });
    return 'free';
  }

  function landHit(r, k, d) {
    var perfect = d <= PERF_W;
    hitQ[r][k] = perfect ? 2 : 1;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += (perfect ? 100 : 50) + Math.min(10, combo) * 5;
    stoneGlow = 1;
    var h = countHits(r), ny = nodeY(h);
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.hi : C.k3);
    if (demoMode) {
      game.fx.burst(VINE_X, ny, { color: C.k3, count: perfect ? 12 : 7, speed: 280 });
    } else {
      game.feedback.good(VINE_X, ny, { text: null, color: C.k3, count: perfect ? 14 : 8, volume: 0.35 });
      var pitch = CALL[Math.min(CALL.length - 1, h - 1)];
      game.audio.tone(pitch, 0.18, { wave: 'sine', volume: 0.14 });
      game.audio.tone(pitch, 0.045, { wave: 'triangle', volume: 0.035 });
      if (combo > 0 && combo % 6 === 0) game.fx.popup('COMBO ' + combo, W / 2, H * 0.45, { color: C.hi, size: 64 });
    }
  }

  function spill(r) {
    overs[r]++; spills++; combo = 0;
    spillT = 0.5; spillY = nodeY(countHits(r) + 1);
    say('MISS', C.hi);
    sfx(1900, 0.12, { wave: 'sawtooth', volume: 0.04, slide: -900 });
    loseLife(VINE_X, spillY);
  }

  function feed(x, y) {
    fingerX = x; fingerY = y;
    rubTrail.push({ x: x, t: game.time.elapsed });
    var r = 'move';
    if (armed === -1 && x >= STONE_X) { armed = 0; r = stroke(); }
    else if (armed === 1 && x <= STONE_X) { armed = 0; r = stroke(); }
    if (x < STONE_X - HYS) armed = -1;
    else if (x > STONE_X + HYS) armed = 1;
    return r;
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (connT > 0) connT -= dt;
    if (rubT > 0) rubT -= dt;
    if (spillT > 0) spillT -= dt;
    if (cueT > 0) cueT -= dt;
    if (overCool > 0) overCool -= dt;
    stoneGlow = Math.max(0, stoneGlow - dt * 2.2);
    // ランタンとつるの光(なめらかに追う + 残像)
    var lt = nodeY(lanternH(songT));
    if (lanternH(songT) === 0) lt = LANT_REST;
    lantY += (lt - lantY) * Math.min(1, dt * 14);
    var r = roundAt(songT), gh = isModel(songT) && songT >= 0 ? 0 : countHits(r);
    glowY += (nodeY(gh) - glowY) * Math.min(1, dt * 12);
    lantTrail.push(lantY); if (lantTrail.length > 6) lantTrail.shift();
    glowTrail.push(glowY); if (glowTrail.length > 6) glowTrail.shift();
    var now = game.time.elapsed;
    while (rubTrail.length && now - rubTrail[0].t > 0.3) rubTrail.shift();
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(stopX, stopY, { text: null, shake: 10, flashColor: C.k0 });
          if (misses >= MAX_MISS) finish(false);
          else if (roundDone[ROUNDS - 1]) finish(true);
        } else {
          game.fx.shake(6, 0.15);
        }
      }
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 1) finish(misses < MAX_MISS);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center', font: FONT });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: FONT });
  }
  function ell(cx, cy, rx, ry, col, a, step) {
    var st = step || 6;
    for (var y = -ry; y < ry; y += st) {
      var m = y + st / 2, hw = rx * Math.sqrt(Math.max(0, 1 - (m * m) / (ry * ry)));
      game.draw.rect(cx - hw, cy + y, hw * 2, st, col, a);
    }
  }

  function drawBack() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.k0], [0.45, C.night], [1, C.k0]]);
    // 月と遠景の葉(4階調のシルエット)
    game.draw.circle(190, H * 0.17, 66, C.k1);
    game.draw.circle(214, H * 0.163, 58, C.night);
    var leaves = [[60, 560, 120], [150, 760, 90], [40, 980, 140], [170, 1180, 100], [990, 1240, 110], [1030, 1000, 80], [60, 1380, 120]];
    for (var i = 0; i < leaves.length; i++) {
      var L = leaves[i], sw = Math.sin(t * 0.9 + i) * 6;
      ell(L[0] + sw, L[1], L[2], L[2] * 0.45, C.k1, 0.75, 8);
      game.draw.line(L[0] + sw - L[2], L[1], L[0] + sw + L[2], L[1], C.k0, 3);
    }
    for (var stalk = 0; stalk < 8; stalk++) {
      var sx = 48 + stalk * 149, sy = 510 + (stalk * 73) % 280;
      game.draw.line(sx - 58, 1510, sx, sy, '#213829', 24);
      game.draw.line(sx - 14, sy + 196, sx + 69, sy + 132, '#243d2b', 13);
      for (var leaf = 0; leaf < 4; leaf++) {
        ell(sx - 71 + leaf * 39, sy + 80 + leaf % 2 * 40, 40, 15, '#314932', 0.76, 6);
      }
    }
    // 地面
    game.draw.rect(0, Math.round(H * 0.79), W, H - Math.round(H * 0.79), C.k0);
    for (var g = 0; g < 18; g++) game.draw.rect(30 + g * 60, Math.round(H * 0.79) - 10 - (g % 3) * 6, 10, 20 + (g % 3) * 6, C.k1);
    // ただよう小さなホタル
    for (var f = 0; f < 7; f++) {
      var fx = 120 + ((f * 157 + t * 30) % 840), fy = 420 + f * 130 + Math.sin(t * 1.6 + f) * 26;
      if ((Math.floor(t * 3 + f) % 3) !== 0) game.draw.rect(fx, fy, 6, 6, C.k2, 0.7);
    }
  }

  function drawTree() {
    var t = game.time.elapsed;
    // 大木の幹と梢
    game.draw.rect(840, Math.round(H * 0.15), 120, Math.round(H * 0.64), C.k1);
    for (var b = 0; b < 12; b++) game.draw.rect(856 + (b % 3) * 30, Math.round(H * 0.18) + b * 100, 8, 54, C.k0);
    ell(900, Math.round(H * 0.15), 230, 90, C.k1, 1, 8);
    ell(760, Math.round(H * 0.135), 150, 60, C.k1, 1, 8);
    game.draw.line(872, PLAT_Y + 188, 666, PLAT_Y + 16, '#342e26', 21);
    game.draw.line(876, PLAT_Y + 181, 666, PLAT_Y + 16, '#75634b', 5);
    game.draw.line(914, PLAT_Y + 194, 776, PLAT_Y + 16, '#342e26', 18);
    // 足場の板
    game.draw.rect(600, PLAT_Y, 260, 22, C.k2);
    game.draw.rect(600, PLAT_Y + 22, 260, 8, C.k0);
    // 高さの目盛り(ランタンの綱の脇)
    for (var i = 0; i < NODE_N; i++) game.draw.rect(ROPE_X + 34, NODE_Y[i] - 3, 26, 6, C.k1);
    // 仲間(綱を引く)
    var pulling = isModel(songT) && songT >= 0 && lanternH(songT) > 0 && (songT % EIGHTH) < 0.12;
    game.draw.sprite(pulling ? MATE_B : MATE_A, PAL, 730, PLAT_Y - 58 - beatPulse * 4, 11, { anchor: 'center' });
    // 綱とランタン(残像つき)
    game.draw.line(ROPE_X, PLAT_Y + 4, ROPE_X, lantY - 36, C.k2, 3);
    for (var k = 0; k < lantTrail.length - 1; k++) game.draw.sprite(LANTERN, PAL, ROPE_X, lantTrail[k], 13, { anchor: 'center', alpha: 0.12 + k * 0.05 });
    game.draw.circle(ROPE_X, lantY, 54 + Math.sin(t * 6) * 4, C.k3, 0.16);
    game.draw.sprite(LANTERN, PAL, ROPE_X, lantY, 13, { anchor: 'center' });
    if (isModel(songT) && songT >= 0 && Math.floor(t * 6) % 2 === 0) {
      // お手本中: 口笛の波紋
      for (var w = 0; w < 3; w++) game.draw.rect(760 + w * 26, PLAT_Y - 110 - w * 12, 14, 14, C.k3);
    }
  }

  function drawVine() {
    var t = game.time.elapsed;
    var top = Math.round(H * 0.17);
    var px = VINE_X, py = ROOT_Y;
    for (var y = ROOT_Y - 30; y >= top; y -= 30) {
      var x = VINE_X + Math.sin(y * 0.012 + t * 0.6) * 18;
      game.draw.line(px, py, x, y, C.k1, 16);
      game.draw.line(px + 4, py, x + 4, y, C.k2, 3);
      if (y % 120 < 30) ell(x + (y % 240 < 120 ? -34 : 34), y, 30, 12, C.k1, 1, 4);
      px = x; py = y;
    }
    var r = roundAt(songT), model = isModel(songT) || songT < 0;
    var targetH = model ? lanternH(songT) : PATS[r].length;
    var lit = model ? 0 : countHits(r);
    // 光った区間(根元から一番上の光った節まで)
    for (var g = 0; g < glowTrail.length; g++) game.draw.line(VINE_X, ROOT_Y, VINE_X, glowTrail[g], C.k3, 4 + g);
    for (var i = 0; i < NODE_N; i++) {
      var ny = NODE_Y[i], nx = VINE_X + Math.sin(ny * 0.012 + t * 0.6) * 18;
      var on = i < lit, want = i < targetH;
      if (on) {
        game.draw.circle(nx, ny, 46 + beatPulse * 8, C.k3, 0.22);
        game.draw.circle(nx, ny, 26, C.k3);
        game.draw.circle(nx, ny, 12, C.hi);
      } else {
        game.draw.circle(nx, ny, 22, C.k1);
        game.draw.circle(nx, ny, 12, C.k0);
      }
      if (want && !on) {
        // 届かせる高さの目印(点線の輪)
        for (var d = 0; d < 12; d++) {
          var a = d / 12 * Math.PI * 2 + t * 1.5;
          game.draw.rect(nx + Math.cos(a) * 40 - 4, ny + Math.sin(a) * 40 - 4, 8, 8, C.k2);
        }
      }
    }
    if (connT > 0) {
      var cy = nodeY(PATS[r].length);
      game.draw.line(VINE_X, cy, ROPE_X, cy, C.hi, 10 + connT * 12);
      game.draw.circle(ROPE_X, cy, 70 * (1 + connT), C.k3, 0.25);
    }
    if (spillT > 0 && Math.floor(t * 16) % 2 === 0) {
      for (var s = 0; s < 8; s++) game.draw.rect(VINE_X - 60 + ((s * 37) % 120), spillY - 50 + ((s * 23) % 100), 12, 12, C.hi);
    }
    if (stopT > 0) {
      var big = 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.6;
      game.draw.circle(stopX, stopY, 34 * big, '#ffffff', 0.9);
    }
  }

  function drawStone() {
    var t = game.time.elapsed;
    var play = !isModel(songT) && songT >= 0;
    // 石(横1列ずつの帯で楕円を塗る)
    ell(STONE_X, STONE_Y + 16, STONE_RX + 10, STONE_RY, C.k0, 1, 8);
    ell(STONE_X, STONE_Y, STONE_RX, STONE_RY, C.k1, 1, 6);
    ell(STONE_X - 40, STONE_Y - 40, STONE_RX * 0.7, STONE_RY * 0.45, C.k2, 0.55, 6);
    if (stoneGlow > 0) ell(STONE_X, STONE_Y, STONE_RX * (0.6 + stoneGlow * 0.4), STONE_RY * (0.6 + stoneGlow * 0.4), C.k3, stoneGlow * 0.5, 6);
    for (var facet = -2; facet <= 2; facet++) {
      var x = STONE_X + facet * 105;
      game.draw.line(x - 35, STONE_Y - 53, x + 23, STONE_Y + 44, C.hi, stoneGlow > 0 ? 6 : 3);
      game.draw.circle(x + 18, STONE_Y - 38, 8, C.k3, 0.45 + stoneGlow * 0.45);
    }
    // まん中の筋 + 両端の印
    game.draw.line(STONE_X, STONE_Y - STONE_RY + 10, STONE_X, STONE_Y + STONE_RY - 10, rubT > 0 ? C.hi : C.k0, rubT > 0 ? 12 : 6);
    game.draw.rect(STONE_X - SIDE - 10, STONE_Y - 10, 20, 20, C.k0);
    game.draw.rect(STONE_X + SIDE - 10, STONE_Y - 10, 20, 20, C.k0);
    // 返しの番は縁が光る(操作ゾーン)。予告中は点滅
    var blink = cueT > 0 && Math.floor(t * 10) % 2 === 0;
    if (play || blink) {
      for (var d = 0; d < 28; d++) {
        var a = d / 28 * Math.PI * 2;
        game.draw.rect(STONE_X + Math.cos(a) * (STONE_RX + 18) - 5, STONE_Y + Math.sin(a) * (STONE_RY + 14) - 5, 10, 10, beatPulse > 0.5 ? C.hi : C.k2);
      }
    }
    // こすった跡(残像)
    var now = game.time.elapsed;
    for (var i = 0; i < rubTrail.length; i++) {
      var p = rubTrail[i], al = 1 - (now - p.t) / 0.3;
      game.draw.rect(p.x - 16, STONE_Y - 60, 32, 120, C.k3, Math.max(0, al) * 0.35);
    }
    // 隊員とホタル(残りの命)
    var art = stopT > 0 ? MAN_OOPS : (rubT > 0 ? (Math.floor(now * 14) % 2 ? MAN_A : MAN_B) : MAN_A);
    game.draw.sprite(art, PAL, 112, STONE_Y - 130 + (stopT > 0 ? 0 : Math.sin(now * 3) * 4), 11, { anchor: 'center' });
    for (var f = 0; f < MAX_MISS - misses; f++) {
      var fa = now * 2 + f * 1.57;
      game.draw.sprite(FLY, PAL, 112 + Math.cos(fa) * 86, STONE_Y - 170 + Math.sin(fa) * 50, 9, { anchor: 'center' });
    }
    if (judgeT > 0) txt(judgeW, 780, STONE_Y - STONE_RY - 90, 60, judgeC);
  }

  function drawStrip() {
    var r = roundAt(songT), model = isModel(songT) || songT < 0;
    var pos = songT < 0 ? -1 : Math.floor((songT % BAR) / EIGHTH);
    // 今の小節の役: ランタン=聞く / 石=返す
    if (model) game.draw.sprite(LANTERN, PAL, 300, STRIP_Y, 9, { anchor: 'center' });
    else ell(300, STRIP_Y, 36, 22, C.k2, 1, 4);
    for (var s = 0; s < 8; s++) {
      var big = s % 2 === 0, sz = big ? 52 : 28, x = 380 + s * 74, y = STRIP_Y - sz / 2;
      var k = PATS[r].indexOf(s), col = C.k0, ring = C.k1;
      if (model) {
        if (k >= 0 && songT >= callT(r, k)) col = C.k3;
      } else if (k >= 0) {
        ring = C.k3;
        col = hitQ[r][k] === 2 ? C.hi : hitQ[r][k] === 1 ? C.k3 : hitQ[r][k] === -1 ? C.ink : C.k0;
      }
      game.draw.rect(x - 4, y - 4, sz + 8, sz + 8, pos === s ? C.hi : ring);
      game.draw.rect(x, y, sz, sz, col);
      if (!model && k >= 0 && hitQ[r][k] === -1) game.draw.line(x, y, x + sz, y + sz, C.k2, 4);
    }
  }

  function drawHud(play) {
    game.draw.rect(0, 0, W, 228, C.k0);
    game.draw.rect(0, 224, W, 4, C.k2);
    if (!play) return;
    txt('SCORE ' + score, 52, 62, 42, C.k3, 'left');
    txt('BEST ' + prevBest, 52, 116, 28, C.k2, 'left');
    var r = roundAt(songT);
    txt((r + 1) + ' / ' + ROUNDS, W - 52, 62, 42, C.k3, 'right');
    for (var i = 0; i < ROUNDS; i++) {
      var done = roundDone[i], ok = done && countHits(i) === PATS[i].length && overs[i] === 0;
      game.draw.rect(W - 300 + i * 62, 100, 44, 30, ok ? C.k3 : done ? C.ink : C.k1);
    }
    if (combo >= 3) txt('COMBO ' + combo, W / 2, 116, 30, C.hi);
    drawStrip();
  }

  function drawFrame() {
    game.draw.rect(0, 0, W, 18, C.frame); game.draw.rect(0, H - 18, W, 18, C.frame);
    game.draw.rect(0, 0, 18, H, C.frame); game.draw.rect(W - 18, 0, 18, H, C.frame);
    game.draw.rect(18, 18, W - 36, 4, C.frameD); game.draw.rect(18, 18, 4, H - 36, C.frameD);
    game.draw.rect(18, H - 22, W - 36, 4, C.frameL); game.draw.rect(W - 22, 18, 4, H - 36, C.frameL);
  }

  function drawScene() {
    drawBack();
    drawTree();
    drawVine();
    drawStone();
    if (!over && songT >= 0) {
      var model = isModel(songT);
      txt(model ? '見る · ランタンが上がる拍を覚える' : '返す · 同じ拍で石の中心を横切る', STONE_X, STONE_Y - STONE_RY - 54, 39, model ? C.k3 : C.hi);
    }
  }

  // ---- ATTRACT: 1組目はお手本どおりの拍でこすって届かせ、2組目は休みの拍までこすって光をあふれさせる ----
  var DEMO_EXTRA = [[], [2]];
  var demo = { t: 0, x: STONE_X - SIDE, y: STONE_Y, press: false };
  function demoCrossings(r) {
    var list = [];
    for (var k = 0; k < PATS[r].length; k++) list.push(tgt(r, k));
    for (var e = 0; e < DEMO_EXTRA[r].length; e++) list.push((2 * r + 1) * BAR + DEMO_EXTRA[r][e] * EIGHTH);
    list.sort(function (a, b) { return a - b; });
    return list;
  }
  function ghostX(list, t) {
    var side = -1;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (t >= c + 0.08) { side = -side; continue; }
      if (t > c - 0.08) return STONE_X + SIDE * side * (1 - 2 * (t - (c - 0.08)) / 0.16);
      break;
    }
    return STONE_X + SIDE * side;
  }
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > 4 * BAR + 0.9) initGame(true);
    tickWorld(dt);
    var b = Math.floor((songT + 0.12) / BAR);
    if (songT >= 0 && (b === 1 || b === 3) && songT < (b + 1) * BAR - 0.05) {
      var x = ghostX(demoCrossings((b - 1) / 2), songT);
      demo.press = true;
      fingerOn = true;
      feed(x, STONE_Y);
      demo.x = x; demo.y = STONE_Y;
    } else {
      demo.press = false;
      fingerOn = false;
      demo.x = STONE_X - SIDE + Math.sin(game.time.elapsed * 2) * 20;
      demo.y = STONE_Y - 60;
      armed = -1;
    }
  }

  var stoneFinger = null;
  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0 || fingerOn) return;
    if (y < H * 0.6) {
      game.audio.tone('C4', 0.04, { wave: 'square', volume: 0.03 });
      return;
    }
    fingerOn = true;
    stoneFinger = id;
    fingerX = x; fingerY = y;
    armed = x < STONE_X - HYS ? -1 : (x > STONE_X + HYS ? 1 : 0);
    game.audio.tone(armed === 0 ? 'G4' : 'D5', 0.03, { wave: 'square', volume: 0.035 });
  });
  game.onMove(function (x, y, id) {
    if (state !== S.PLAYING || over || !fingerOn || id !== stoneFinger || readyT > 0) return;
    var r = feed(x, y);
    if (r === 'free') game.audio.play('se_tap', 0.12);
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || id !== stoneFinger) return;
    stoneFinger = null;
    if (fingerOn) game.audio.tone('A3', 0.04, { wave: 'triangle', volume: 0.03 });
    fingerOn = false;
    armed = 0;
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
      txt(TITLE, W / 2, 78 + Math.sin(t * 3) * 4, 92, C.hi);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 168, 36, C.k3);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 48, C.hi);
      else txt('INSERT COIN', W / 2, H * 0.965, 44, C.k3);
      drawFrame();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(80, 300, W - 160, 860, C.k0, 0.92);
      game.draw.rect(80, 300, W - 160, 8, won ? C.k3 : C.k1);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 96, won ? C.hi : C.k2);
      txt('SCORE ' + score, W / 2, 540, 62, C.k3);
      txt(connected + ' / ' + ROUNDS, W / 2, 640, 66, C.hi);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 34, C.k3);
      txt('COMBO ' + maxCombo, W / 2, 820, 46, C.k2);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.hi);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.k2);
      if (!won) {
        var left = 0;
        for (var i = 0; i < ROUNDS; i++) if (!roundDone[i]) left++;
        txt('あと' + Math.max(1, left) + '組', W / 2, 1020, 56, C.hi);
      }
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1110, 40, C.k3);
      drawFrame();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, connected: connected, rounds: ROUNDS, perfect: perfects, good: goods, miss: misses, spill: spills, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; slotN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 110, C.hi);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.36, 100, won ? C.hi : C.k2);
    drawFrame();
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
