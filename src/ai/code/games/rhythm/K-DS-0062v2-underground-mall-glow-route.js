// K-DS-0062v2-underground-mall-glow-route.js
// 地下街ひかり道 — 跳ねる拍で手前へ流れてくる光る矢印の床を指で一列ずつ辿り、配達の青年を道から外さずに歩かせる
// 操作: 床に指を置くと、指のいるレーンを青年が歩く(押したまま左右へ滑らせても、押し直してもよい)。光る道は跳ねる8分(長・短)で一列ずつ足もとの線へ来る。斜めの矢印の先のマス(橙)が足もとの線に届く拍の頭で、指を隣のレーンへ移す。ずれでPERFECT/GOOD。早すぎ(前のマスにいるうちに移る)・遅すぎ・暗い床へのはみ出しはMISS(青年の足もとが赤く点滅)。まっすぐの矢印のマスは同じレーンにいるだけでよい
// 終わり: 7小節(92BPM・約18秒・曲がり角26か所)を歩き切って通路の奥の店の扉に着けばCLEAR(判定の点+コンボ+残りの荷札)。MISS 4回で荷物を落としてGAME OVER
// @mechanic: guide_path
// @theme: underground_mall_glow_route
// 世界観: 閉店後の地下街の長い通路で、荷箱を背負った配達の青年が、床の案内灯が跳ねる拍で灯していく矢印の道を一列ずつ踏み外さずに辿り、通路の奥の届け先の店まで荷物を届ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・最大コンボ・残りの荷札
// スタイル: MODE7 PSEUDO
// @art-direction: light
var STYLE = { bg: ['#060820', '#2b1658'], main: ['#141a3c', '#222c5a', '#3ee6ff'], accent: ['#ffbe3c', '#ff4a6a'] };

(function (game) {
  // MODE7 PSEUDO: 床を横の細いストリップに分け、奥ほど横幅を縮めて地平線へ収束させる。天井と壁も同じ式で奥へ縮める
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], tileA: STYLE.main[0], tileB: STYLE.main[1], path: STYLE.main[2],
    amber: STYLE.accent[0], red: STYLE.accent[1], white: '#ffffff', ink: '#04051a', wall: '#0c1030',
    ceil: '#191440', ceilLit: '#4c3c8e', pathPast: '#15465e', gray: '#5a6292', post: '#ff8fd0'
  };

  var GAME_TITLE = 'GLOW ROUTE';
  var BPM = 92;
  var SPB = 60 / BPM;
  var SONG_BEATS = 28;
  var TIME_LIMIT = 19;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.12;
  var MISS_MAX = 4;
  var HIT_STOP = 0.35;
  var LANES = 5;
  var CX = W / 2;
  var HOR = H * 0.245;          // 地平線(通路の奥)
  var STEP_Y = H * 0.69;        // 足もとの線
  var KF = STEP_Y - HOR;        // 床の投影係数
  var KC = 600;                 // 天井の投影係数
  var LW = 172;                 // 足もとの線でのレーン幅
  var CW = LW * 3.4;            // 通路の半幅(この外は店の壁)
  var DZ = 0.55;                // 1拍ぶん奥へ進むごとの奥行き

  // ---- 光る道: 1文字 = 1列(跳ねる8分の1つ)。数字 = その列で光るレーン ----
  // 1小節 = 8列(拍の頭=長い列、跳ねた裏=短い列)。前奏 → 頭だけで曲がる → 裏だけで曲がる → 頭と裏の連続 → 仕上げ
  var ROUTE = '22222222' + '22112233' + '32211223' + '43332111' + '10112232' + '23443221' + '01232222';
  var N = ROUTE.length;
  function laneOf(r) { return r < 0 || r >= N ? 2 : ROUTE.charCodeAt(r) - 48; }
  function rowBeat(r) { var h = Math.floor(r / 2); return h + (r - h * 2 === 1 ? 2 / 3 : 0); }
  function rowT(r) { return rowBeat(r) * SPB; }
  function rowAtBeat(b) { var h = Math.floor(b); return h * 2 + (b - h >= 2 / 3 ? 1 : 0); }
  function isTurn(r) { return r >= 0 && r < N && laneOf(r) !== laneOf(r - 1); }
  var TURNS = 0;
  for (var q = 0; q < N; q++) if (isTurn(q)) TURNS++;

  // ---- 伴奏(オリジナルのシャッフル): 長・短の8分で跳ねる旋律 + 4分のベース ----
  var MEL = [
    [['R', 3], ['G4', 2 / 3], ['A4', 1 / 3]],
    [['C5', 2 / 3], ['E5', 1 / 3], ['G5', 2 / 3], ['E5', 1 / 3], ['A5', 2 / 3], ['G5', 1 / 3], ['E5', 1]],
    [['F5', 2 / 3], ['A5', 1 / 3], ['G5', 2 / 3], ['F5', 1 / 3], ['E5', 2 / 3], ['D5', 1 / 3], ['C5', 1]],
    [['D5', 2 / 3], ['F5', 1 / 3], ['A5', 2 / 3], ['F5', 1 / 3], ['G5', 2 / 3], ['F5', 1 / 3], ['D5', 1]],
    [['E5', 2 / 3], ['G5', 1 / 3], ['C6', 1], ['B5', 2 / 3], ['G5', 1 / 3], ['E5', 1]],
    [['A5', 2 / 3], ['G5', 1 / 3], ['F5', 2 / 3], ['E5', 1 / 3], ['D5', 2 / 3], ['E5', 1 / 3], ['F5', 1]],
    [['G5', 2 / 3], ['A5', 1 / 3], ['B5', 2 / 3], ['C6', 1 / 3], ['D6', 2 / 3], ['B5', 1 / 3], ['G5', 1]]
  ];
  var BASS = [['C3', 'G2', 'C3', 'G2'], ['C3', 'E3', 'G3', 'E3'], ['F2', 'A2', 'C3', 'A2'], ['D3', 'F3', 'A2', 'F3'],
    ['C3', 'G2', 'E3', 'G2'], ['F2', 'C3', 'G2', 'D3'], ['G2', 'B2', 'D3', 'G2']];

  // ---- ドット絵: 後ろ姿の配達の青年(背負った荷箱)2コマ ----
  var CA = [
    '....hhhh....',
    '...hhhhhh...',
    '...kkkkkk...',
    '....ssss....',
    '.jjoooooojj.',
    '.jjoOOOOojj.',
    '.jjoOwwOojj.',
    '.jjoOOOOojj.',
    '.s.oooooo.s.',
    '...pppppp...',
    '...pp..pp...',
    '...pp...pp..',
    '...ee...pp..',
    '........ee..'
  ];
  var CB = [
    '....hhhh....',
    '...hhhhhh...',
    '...kkkkkk...',
    '....ssss....',
    '.jjoooooojj.',
    '.jjoOOOOojj.',
    '.jjoOwwOojj.',
    '.jjoOOOOojj.',
    '.s.oooooo.s.',
    '...pppppp...',
    '...pp..pp...',
    '..pp...pp...',
    '..pp...ee...',
    '..ee........'
  ];
  var CPAL = { h: C.amber, k: '#3a2a22', s: '#f0c8a0', j: '#6a7cff', o: '#b8702a', O: '#e09a40', w: '#ffffff', p: '#23284e', e: '#ffffff' };
  var CPAL_HIT = { h: C.white, k: C.white, s: C.white, j: C.white, o: C.white, O: C.white, w: C.white, p: C.white, e: C.white };
  var AR_UP = ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'];
  var AR_UL = ['####...', '###....', '####...', '#.###..', '...###.', '....###', '.....##'];
  var PARCEL = ['oooooooo', 'oOOwwOOo', 'oOOwwOOo', 'oOOwwOOo', 'oooooooo'];
  var PPAL = { o: '#b8702a', O: '#e09a40', w: '#ffffff' };
  var PPAL_OFF = { o: '#2a2f55', O: '#1a1f40', w: '#3a4070' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, nextBar, lastRow, readyT, hitStop, flashT, stepFlash;
  var lane, laneFrom, laneTw, fingerLane, fx, fy, pressing, cur, res, walkF;
  var score, combo, maxCombo, perfects, goods, misses, passes, over, won, outroT, prevBest, milestone;

  function vol() { return demoMode ? 0.4 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sAt(y) { return (y - HOR) / KF; }
  function yAtD(d) { return HOR + KF / (1 + d * DZ); }
  function laneX(l, y) { return CX + (l - 2) * LW * sAt(y); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0; nextBar = 0; lastRow = -1;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; stepFlash = 0;
    lane = 2; laneFrom = 2; laneTw = 0; fingerLane = 2; fx = CX; fy = H * 0.83; pressing = false;
    cur = 0; res = []; walkF = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; passes = 0;
    over = false; won = false; outroT = 0; prevBest = game.best || 0; milestone = false;
    if (isDemo) startClock(2);
  }

  // ---- 拍クロック(1本だけ)。列の到着・伴奏・判定はすべてここから ----
  function playBar(b) {
    if (!armed || b >= MEL.length) return;
    var n = BASS[b];
    game.audio.melody(MEL[b], {
      tempo: BPM, wave: 'square', volume: 0.04 * vol(),
      bass: [[n[0], 1], [n[1], 1], [n[2], 1], [n[3], 1]], bassWave: 'triangle', bassVolume: 0.1 * vol()
    });
  }

  function startClock(b0) {
    running = true; beatN = b0; beatT = 0; songT = b0 * SPB;
    nextBar = Math.ceil(b0 / 4); lastRow = b0 * 2 - 1; cur = b0 * 2;
    if (b0 === 0) { playBar(0); nextBar = 1; }
  }

  function onRow(r) {
    stepFlash = 1; walkF = 1 - walkF;
    if (r >= N) return;
    var head = r % 2 === 0;
    if (r < 8) tone(head ? (r % 8 === 0 ? 1568 : 1046) : 2093, 0.03, { wave: 'square', volume: (head ? 0.04 : 0.018) * vol() });
    else tone(head ? 2400 : 3400, 0.02, { wave: 'square', volume: (head ? 0.028 : 0.016) * vol() });
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; }
    songT = beatN * SPB + beatT;
    if (nextBar < MEL.length && songT >= nextBar * 4 * SPB - 0.06) { playBar(nextBar); nextBar++; }
    while (rowT(lastRow + 1) <= songT) { lastRow++; onRow(lastRow); }
    while (cur < N && songT > rowT(cur) + GOOD_W) {
      if (lane === laneOf(cur)) passRow(cur); else missRow(cur, 'late');
      if (over) return;
    }
    if (!demoMode && songT >= SONG_BEATS * SPB) finish(misses < MISS_MAX);
  }

  // 時刻tに立っていてよいレーンか(拍の頭の前後GOOD_Wは前後どちらの列でもよい)
  function allowed(l, t) {
    var u = rowAtBeat(t / SPB);
    if (l === laneOf(u)) return true;
    if (t >= rowT(u + 1) - GOOD_W && l === laneOf(u + 1)) return true;
    if (t <= rowT(u) + GOOD_W && l === laneOf(u - 1)) return true;
    return false;
  }

  function setLane(nl) {
    if (nl === lane) return;
    laneFrom = lane; lane = nl; laneTw = 0.09;
    if (!running || over || cur >= N) return;
    var t = songT, k = cur;
    if (isTurn(k) && nl === laneOf(k)) {
      if (t >= rowT(k) - GOOD_W) { hitRow(k, t - rowT(k)); return; }
      if (!allowed(nl, t)) missRow(k, 'early');
      return;
    }
    if (!allowed(nl, t)) missRow(k, 'stray');
  }

  function courierPos() {
    var u = laneTw > 0 ? 1 - laneTw / 0.09 : 1;
    var a = laneX(laneFrom, STEP_Y), b = laneX(lane, STEP_Y);
    return { x: a + (b - a) * clamp(u, 0, 1), y: STEP_Y };
  }

  function hitRow(k, off) {
    var perfect = Math.abs(off) <= PERFECT_W;
    res[k] = perfect ? 1 : 2; cur = k + 1;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    score += perfect ? 100 + Math.min(combo, 10) * 10 : 50;
    var p = courierPos();
    var vv = armed ? (perfect ? 0.22 : 0.16) : 0.001;
    if (perfect) { perfects++; game.feedback.good(p.x, p.y - 190, { text: 'PERFECT', color: C.amber, size: 50, count: 10, volume: vv }); }
    else { goods++; game.feedback.good(p.x, p.y - 190, { text: 'GOOD', color: C.path, size: 44, count: 6, volume: vv }); }
    tone(perfect ? 1480 : 1175, 0.05, { wave: 'triangle', volume: 0.05 * vol(), slide: 220 });
    if (combo >= 5 && combo % 5 === 0) game.fx.popup('COMBO x' + combo, p.x, p.y - 290, { color: C.white, size: 46 });
    checkMilestone(k);
  }

  function passRow(k) {
    res[k] = 3; cur = k + 1; passes++;
    score += 10;
    checkMilestone(k);
  }

  function missRow(k, why) {
    res[k] = 0; cur = k + 1;
    misses++; combo = 0;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    var p = courierPos();
    game.feedback.bad(p.x, p.y - 190, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.5 : 0.001 });
    tone(why === 'late' ? 196 : 330, 0.22, { wave: 'sawtooth', volume: 0.05 * vol(), slide: -140 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function checkMilestone(k) {
    if (demoMode || milestone || k < 32) return;
    milestone = true;
    game.audio.play('se_milestone', 0.45);
    game.fx.popup('あと3小節', W / 2, H * 0.3, { color: C.amber, size: 72 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false; pressing = false;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 150;
      game.audio.play('se_success', 0.55);
      tone('C6', 0.3, { wave: 'square', volume: 0.05 });
      for (var i = 0; i < 4; i++) game.fx.burst(game.random(260, 820), game.random(500, 1100), { color: i % 2 ? C.amber : C.path, count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) game.fx.popup('NEW RECORD', W / 2, H * 0.3, { color: C.amber, size: 70 });
    } else {
      hitStop = 0.5;
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力(本番とATTRACTのゴーストが同じ処理を通る) ----
  // 指の位置を、その高さでのレーン幅で割ってレーンにする(境目の近くでは前のレーンを保つ)
  function laneAt(x, y, prev) {
    var yy = clamp(y, STEP_Y - 120, H);
    var p = (x - CX) / (LW * sAt(yy)) + LANES / 2;
    var c = clamp(Math.floor(p), 0, LANES - 1);
    if (Math.abs(c - prev) === 1 && Math.abs(p - (c + 0.5)) > 0.4) return prev;
    return c;
  }

  function fingerAt(x, y) {
    fx = x; fy = y;
    var nl = laneAt(x, y, fingerLane);
    if (nl === fingerLane) return false;
    fingerLane = nl;
    setLane(nl);
    return true;
  }

  var routeFinger;
  game.onPress(function (x, y, id) {
    armed = true;
    if (state !== S.PLAYING || over || pressing) return;
    routeFinger = id;
    pressing = true;
    var moved = fingerAt(x, y);
    game.fx.burst(x, y, { color: moved ? C.amber : C.path, count: 4, speed: 120 });
    game.audio.tone(moved ? 880 : 660, 0.03, { wave: 'square', volume: 0.025 });
  });
  game.onMove(function (x, y, id) {
    if (state !== S.PLAYING || over || !pressing || id !== routeFinger) return;
    if (fingerAt(x, y)) game.audio.tone(990, 0.02, { wave: 'square', volume: 0.015 });
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || !pressing || id !== routeFinger) return;
    pressing = false;
    game.fx.burst(x, y, { color: C.gray, count: 3, speed: 60 });
  });
  game.onTap(function () {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function drawCorridor(t) {
    var nowB = songT / SPB;
    // 天井(地平線より上): 奥ほど細いストリップ。拍ごとの天井灯が手前へ流れる
    game.draw.gradient(0, HOR, [[0, C.sky0], [1, C.sky1]]);
    for (var y = 0; y < HOR - 1;) {
      var st = 3 + Math.floor((HOR - y) / 90);
      var z = KC / (HOR - (y + st / 2));
      var b = nowB + (z - 1) / DZ;
      var half = CW / z;
      var lit = b - Math.floor(b) < 0.16;
      game.draw.rect(0, y, W, st, C.wall);
      game.draw.rect(CX - half, y, half * 2, st, lit ? C.ceilLit : C.ceil);
      if (lit) game.draw.rect(CX - half * 0.3, y, half * 0.6, st, '#fff0c0', 0.8);
      y += st;
    }
    // 床: 列(長・短)と レーンの市松。光る道のマスは列ごとに1つ
    for (var y2 = HOR + 1; y2 < H;) {
      var st2 = 2 + Math.floor((y2 - HOR) / 100);
      var z2 = KF / (y2 + st2 / 2 - HOR);
      var d2 = (z2 - 1) / DZ;
      var r = rowAtBeat(nowB + d2);
      var lw = LW / z2, half2 = CW / z2, x0 = CX - lw * 2.5;
      game.draw.rect(0, y2, W, st2, C.wall);
      game.draw.rect(CX - half2, y2, half2 * 2, st2, C.tileA);
      for (var l = (r & 1); l < LANES; l += 2) game.draw.rect(x0 + l * lw, y2, lw, st2, C.tileB);
      var pl = laneOf(r);
      var fogA = d2 > 5 ? Math.max(0.2, 1 - (d2 - 5) / 9) : 1;
      var col = r < cur ? (res[r] === 0 ? C.red : C.pathPast) : (isTurn(r) ? C.amber : C.path);
      if (r >= N) col = C.pathPast;
      game.draw.rect(x0 + pl * lw + lw * 0.07, y2, lw * 0.86, st2, col, fogA);
      y2 += st2;
    }
    // レーンの境目(地平線の一点へ収束する線)
    for (var e = 0; e <= LANES; e++) {
      game.draw.line(CX, HOR, CX + (e - 2.5) * LW * sAt(H), H, '#2c387a', 2);
    }
    // 店先の柱(2拍おきに手前へ流れて速さを見せる)
    for (var j = Math.floor(nowB / 2); j < Math.floor(nowB / 2) + 7; j++) {
      var d = j * 2 + 1 - nowB;
      if (d < -0.6) continue;
      var zz = 1 + d * DZ;
      var yF = HOR + KF / zz, yC = HOR - KC / zz, xs = CW / zz;
      var lwid = Math.max(1, 8 / zz);
      game.draw.line(CX - xs, Math.max(0, yC), CX - xs, yF, C.post, lwid);
      game.draw.line(CX + xs, Math.max(0, yC), CX + xs, yF, C.post, lwid);
      game.draw.circle(CX - xs, Math.max(12, yC + (yF - yC) * 0.2), 14 / zz, C.amber, 0.8);
      game.draw.circle(CX + xs, Math.max(12, yC + (yF - yC) * 0.2), 14 / zz, C.path, 0.8);
    }
    // 届け先の店の扉(曲の終わりの位置。最初から通路の奥に小さく見えている)
    var dEnd = SONG_BEATS + 0.4 - nowB;
    if (dEnd > -0.6) {
      var zd = 1 + dEnd * DZ;
      var yd = HOR + KF / zd, dw = LW * 1.5 / zd, dh = 560 / zd;
      game.draw.rect(CX - dw / 2 - 10 / zd, yd - dh - 10 / zd, dw + 20 / zd, dh + 10 / zd, C.amber, 0.9);
      game.draw.rect(CX - dw / 2, yd - dh, dw, dh, '#ffe7a0');
      game.draw.rect(CX - dw * 0.08, yd - dh * 0.55, dw * 0.16, dw * 0.16, C.red);
      game.draw.circle(CX, yd - dh * 0.5, dw * 0.9, C.amber, 0.12 + 0.06 * Math.sin(t * 4));
    }
    // 奥の霧(地平線付近を溶かす)
    game.draw.gradient(HOR - 70, HOR + 150, [[0, 'rgba(43,22,88,0)'], [0.35, 'rgba(43,22,88,0.95)'], [1, 'rgba(43,22,88,0)']]);
  }

  function drawArrows(t) {
    var nowB = songT / SPB;
    for (var r = Math.max(-2, cur - 3); r < Math.min(N, cur + 34); r++) {
      var dm = (rowBeat(r) + rowBeat(r + 1)) / 2 - nowB;
      if (dm < -0.8 || dm > 12) continue;
      var z = 1 + dm * DZ;
      var y = HOR + KF / z, x = CX + (laneOf(r) - 2) * LW / z;
      var nx = laneOf(r + 1) - laneOf(r);
      var spr = nx === 0 ? AR_UP : AR_UL;
      var turnNext = isTurn(r + 1);
      var col = r < cur - 1 ? C.gray : turnNext ? C.white : '#c8f6ff';
      var px = Math.max(1.5, 9 / z);
      game.draw.sprite(spr, { '#': col }, x, y, px, { anchor: 'center', flipX: nx > 0, alpha: dm > 7 ? 0.5 : 1 });
    }
  }

  function drawCourier(t) {
    var p = courierPos();
    var hs = hitStop > 0;
    var bob = running ? -Math.abs(Math.sin(songT / SPB * Math.PI)) * 12 : Math.sin(t * 3) * 6;
    var sway = running ? 0 : Math.sin(t * 1.7) * 10;
    // 道から外れていると足もとのマスが赤く点滅(はみ出しの警告)
    if (running && !allowed(lane, songT) && Math.floor(t * 12) % 2 === 0) {
      var lw = LW;
      game.draw.rect(p.x - lw * 0.45, STEP_Y - 18, lw * 0.9, 36, C.red, 0.6);
    }
    game.draw.circle(p.x + sway, STEP_Y + 6, 52, '#000000', 0.4);
    if (hs) game.draw.circle(p.x, STEP_Y - 70, 110, C.white, 0.35 * hitStop / HIT_STOP);
    game.draw.sprite(walkF ? CA : CB, hs ? CPAL_HIT : CPAL, p.x + sway, STEP_Y - 66 + bob, 10 * (hs ? 1.3 : 1), { anchor: 'center' });
  }

  function drawStepLine(t) {
    var sl = LW * 2.5 + 24;
    game.draw.rect(CX - sl, STEP_Y - 4, sl * 2, 8, C.path, 0.35 + 0.6 * stepFlash);
    // 次の曲がり角の列が近づくと、足もとの線のそのレーンが橙に灯る(拍の頭の予告)
    if (running && cur < N && isTurn(cur)) {
      var u = clamp(1 - (rowT(cur) - songT) / (SPB * 1.2), 0, 1);
      var tx = laneX(laneOf(cur), STEP_Y);
      var cue = Math.abs(rowT(cur) - songT) <= GOOD_W;
      game.draw.rect(tx - LW * 0.45, STEP_Y - (cue ? 12 : 6), LW * 0.9, cue ? 24 : 12, C.amber, 0.25 + 0.7 * u);
      if (cue) label('いま隣の列へ', tx, STEP_Y - 62, 37, C.amber);
      game.draw.circle(tx, STEP_Y, 20 + 50 * (1 - u), C.amber, 0.25 * u);
    }
  }

  function drawFinger() {
    if (!(pressing || state === S.ATTRACT)) return;
    game.draw.circle(fx, fy, 64, lane === fingerLane ? C.path : C.red, 0.18);
    game.draw.line(fx, fy, courierPos().x, STEP_Y + 10, C.path, 3);
  }

  function drawLamps(t) {
    // 親指ゾーン: 1小節ぶんの跳ねる8分ランプ(大=拍の頭・小=跳ねた裏・橙=曲がる列)
    var y = H - 110, bar = Math.floor(Math.max(0, lastRow) / 8);
    game.draw.rect(40, y - 62, W - 80, 124, C.ink, 0.72);
    for (var i = 0; i < 8; i++) {
      var r = bar * 8 + i;
      var x = 130 + Math.floor(i / 2) * 230 + (i % 2 ? 230 * 2 / 3 : 0);
      var big = i % 2 === 0, rad = big ? 30 : 18;
      var on = running && r === lastRow;
      var col = isTurn(r) ? C.amber : C.path;
      game.draw.circle(x, y, rad + 5, col, 0.25);
      game.draw.circle(x, y, rad, col, on ? 1 : r < lastRow ? 0.45 : 0.2);
      if (on) game.draw.circle(x, y, rad + 16 * stepFlash, C.white, 0.35 * stepFlash);
    }
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 230, C.ink, 0.88);
    game.draw.rect(0, 226, W, 4, C.path, 0.6);
    label('SCORE ' + score, 50, 66, 46, C.amber, 'left');
    label('BEST ' + prevBest, 50, 124, 30, C.white, 'left');
    for (var m = 0; m < MISS_MAX; m++) {
      game.draw.sprite(PARCEL, m < MISS_MAX - misses ? PPAL : PPAL_OFF, W - 80 - m * 92, 70, 10, { anchor: 'center' });
    }
    label(Math.min(cur, N) + ' / ' + N, W - 50, 130, 32, C.white, 'right');
    if (combo >= 2) label('x' + combo, W / 2, 124, 40, C.path);
    var progress = clamp(songT / (SONG_BEATS * SPB), 0, 1);
    game.draw.rect(50, 180, W - 100, 14, C.tileB);
    game.draw.rect(50, 180, (W - 100) * progress, 14, C.path);
    game.draw.rect(50 + (W - 100) - 8, 172, 16, 30, C.amber);
  }

  function drawScene(t) {
    drawCorridor(t);
    drawArrows(t);
    drawStepLine(t);
    drawCourier(t);
    drawFinger();
    if (flashT > 0) game.draw.rect(0, 0, W, H, C.red, 0.18 * flashT / HIT_STOP);
  }

  // ---- ATTRACT: 実ロジックで 拍の頭ちょうどに隣のレーンへ滑らせる → 1回だけ遅れてMISS → 次から立て直す ----
  var demo = { t: 0, gx: CX, gy: H * 0.83 };
  var DEMO_LEN = 10 * SPB;
  var LATE_ROW = 19;
  function ghostLane(t) {
    var gl = 2;
    for (var r = 0; r < N; r++) {
      var trig = rowT(r) + (r === LATE_ROW ? 0.3 : -0.07);
      if (trig > t) break;
      gl = laneOf(r);
    }
    return gl;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.gx = laneX(2, demo.gy); }
    stepPlay(dt);
    var tx = laneX(ghostLane(songT), demo.gy);
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 20);
    fingerAt(demo.gx, demo.gy);
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (laneTw > 0) laneTw -= dt;
    if (stepFlash > 0) stepFlash -= dt * 4;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: true, scale: 15 });
      game.draw.rect(0, 0, W, 236, C.ink, 0.9);
      label(GAME_TITLE, W / 2, 92, 84 + Math.sin(t * 3) * 3, C.amber);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 34, C.path);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.94, 46, C.amber);
      else label('TAP TO START', W / 2, H * 0.94, 42, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      game.draw.rect(90, H * 0.27, W - 180, H * 0.3, C.ink, 0.92);
      game.draw.rect(90, H * 0.27, W - 180, 8, won ? C.amber : C.red);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.32, 96, won ? C.amber : C.red);
      label('SCORE ' + score, W / 2, H * 0.38, 58, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.425, 32, C.path);
      if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.47, 54, C.amber);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.47, 42, C.white);
      if (!won) label('あと' + Math.max(1, N - cur) + 'マス!', W / 2, H * 0.52, 50, C.red);
      else label('COMBO x' + maxCombo, W / 2, H * 0.52, 46, C.path);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.94, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, turns: TURNS, rows: Math.min(cur, N), maxCombo: maxCombo, parcels: Math.max(0, MISS_MAX - misses) };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) startClock(0);
    } else {
      stepPlay(dt);
      if (!over && songT > TIME_LIMIT) finish(misses < MISS_MAX);
    }

    drawScene(t);
    drawLamps(t);
    drawHud(t);
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4, 110, C.amber);
    if (over && won) label('FINISH', W / 2, H * 0.4, 100, C.amber);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
