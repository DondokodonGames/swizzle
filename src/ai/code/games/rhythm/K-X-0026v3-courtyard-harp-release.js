// K-X-0026v3-courtyard-harp-release.js
// 中庭のハープ溜め弾き — 奥から近づく長い音符の帯が竪琴に届く拍のあいだ弦を押さえて溜め、帯の終わりが届く拍の頭でちょうど離して一気に弾き放つ。伴奏が抜ける小節も拍を数えて保つ
// 操作: 中庭の石畳を奥から音の帯(頭=花・尾=鈴・帯の点=拍)が近づく。花が手前の竪琴の輪に届いたら画面を押し続けて弦を引き(右の拍の粒が溜まっていく)、鈴が輪に届く拍の頭で指を離して弾く。離しの拍からのずれでPERFECT/GOOD。早離し・押しっぱなし(鈴を過ぎても離さない)・押し忘れ・溜め半分未満はMISS。帯の来ていない間の空押しは罰なし。チェロ弾きが弓を高く上げ灯籠が揺らぐと次の小節は伴奏・灯籠・床の拍線が消え、帯も竪琴の手前で見えなくなる(1拍前に予告)
// 終わり: 6小節(100BPM・約14秒・8音)を弾き終えればCLEAR(判定点+溜め+抜けた小節の倍点+連続)。MISS3回でGAME OVER
// @mechanic: hold_charge
// @theme: courtyard_harp_long_note_release
// 世界観: 夕暮れの石造りの館の中庭で開かれる演奏会で、ハープ弾きが奥から届く長い音の帯のあいだ弦を引き絞って溜め、音の終わりの拍で一気に弾き放つ。チェロの伴奏が休む小節も自分の拍を保つ
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・弾けた音数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: 2000s BILLBOARD 3D
// @art-direction: stone

(function(game) {
  var STYLE = { bg: ['#4a5a94', '#f29a6b', '#ffd9a8'], main: ['#d9c7a6', '#e0405e', '#3b82d6'], accent: ['#ffd84a', '#ffffff'] };
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s BILLBOARD 3D: 物は板(sprite)のまま距離でpxを変え、真下に楕円の接地影。奥ほど薄く(彩度を落とす)
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], sky2: STYLE.bg[2],
    stone: STYLE.main[0], petal: STYLE.main[1], bell: STYLE.main[2],
    gold: STYLE.accent[0], white: STYLE.accent[1],
    floor0: '#b3a184', floor1: '#e4d2b0', seam: '#8f7d62', facade: '#c9b796', win: '#6b5a48',
    col: '#efe3c8', colS: '#c4b190', harp: '#d9a23a', harpD: '#9c6c1c', ink: '#2a1e14', bad: '#ff3355'
  };

  var GAME_TITLE = 'COURTYARD HARP';
  var BPM = 100;
  var SPB = 60 / BPM;
  var TOTAL_BEATS = 24;           // 6小節
  var TIME_LIMIT = 15;
  var PERFECT_W = 0.05, GOOD_W = 0.11;
  var MISS_LIMIT = 3;
  var LEAD = 0.06;
  // 長い音符 [押さえ始める拍, 離す拍]。3小節目と5小節目は伴奏が抜ける
  var CHART = [[1, 3], [4, 7], [8, 9], [10, 12], [13, 15], [16, 19], [20, 21], [22, 24]];
  var BREAKS = [3, 5];
  var DEMO_CHART = [[1, 3], [4, 6], [7, 9]];
  var DEMO_BREAKS = [1];
  var DEMO_BEATS = 10;

  // 奥行き: 地平 HY、竪琴の輪 JY。z=1 が手前の輪、z=ZMAX が奥
  var CX = 540, HY = 640, JY = 1440, FOC = JY - HY, ZMAX = 7, LEADT = 2 * SPB;

  // 伴奏(オリジナル・Dマイナー): 弦のピチカート8分+低音
  var CH = [
    { r: 'D3', a: 'F4', b: 'A4', g: ['D5', 'F5', 'A5', 'D6'] },
    { r: 'A#2', a: 'D4', b: 'F4', g: ['A#4', 'D5', 'F5', 'A#5'] },
    { r: 'F2', a: 'A3', b: 'C4', g: ['F4', 'A4', 'C5', 'F5'] },
    { r: 'C3', a: 'E4', b: 'G4', g: ['C5', 'E5', 'G5', 'C6'] }
  ];

  // ---- スプライト ----
  var HARPIST_IDLE = [
    '....hhh.....', '...hhhhh....', '...hsssh....', '...sesse....', '...sssss....', '....sss.....',
    '...ddddd....', '..ddddddd...', '..sdddddds..', '..ddddddd...', '..ddddddd...', '.ddddddddd..',
    '.ddddddddd..', '.DDDDDDDDD..', '.DDDDDDDDD..', '..ss...ss...'
  ];
  var HARPIST_PULL = [
    '....hhh.....', '...hhhhh....', '...hsssh....', '...sesse....', '...sssss....', '....sss.....',
    '...ddddd....', '..dddddddss.', '..ddddddd.ss', '..ddddddd...', '..ddddddd...', '.ddddddddd..',
    '.ddddddddd..', '.DDDDDDDDD..', '.DDDDDDDDD..', '..ss...ss...'
  ];
  var HARP_PAL = { h: '#5a3420', s: '#f4c99c', e: '#1e1410', d: C.bell, D: '#24508f' };
  var CELL_PLAY = [
    '...hhh......', '..hssss.....', '..sesse.....', '...sss......', '..kkkkk.cc..', '.kkkkkkcccc.',
    '.ksskkkcccc.', '.kkkkbbbbbbb', '.kkkkkkcccc.', '.kkkkkkcccc.', '..kk.kk.cc..', '..kk.kk..c..'
  ];
  var CELL_REST = [
    '...hhh....b.', '..hssss..b..', '..sesse.b...', '...sss.b....', '..kkkkk.cc..', '.kkkkkkcccc.',
    '.ksskkkcccc.', '.kkkkkkcccc.', '.kkkkkkcccc.', '.kkkkkkcccc.', '..kk.kk.cc..', '..kk.kk..c..'
  ];
  var CELL_PAL = { h: '#2a2a2a', s: '#f0c094', e: '#1e1410', k: '#3a3f52', c: '#8a4a22', b: '#f5e6c0' };
  var PETAL = ['..ppp..', '.pPpPp.', 'ppPyPpp', 'pPyyyPp', 'ppPyPpp', '.pPpPp.', '..ppp..'];
  var PETAL_PAL = { p: C.petal, P: '#a8203c', y: C.gold };
  var BELL = ['..B..', '.bbb.', '.bwb.', 'bbbbb', 'bBbBb', '..y..'];
  var BELL_PAL = { b: C.bell, B: '#1d4e96', w: C.white, y: C.gold };
  var GUEST = ['.hh.', 'hssh', '.ss.', 'kkkk', 'kkkk', 'k..k'];
  var GUEST_PAL = { h: '#4a3020', s: '#e8b88a', k: '#6a5a7a' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, chart, breaks, endBeat, running, songT, beatN, schedBeat, hitStop, pendingBad, snapT, endSent;
  var notes, cur, pressing, holdIdx, score, perfects, goods, misses, hitsN, combo, maxCombo, over, won, outroT, prevBest;
  var judgeW, judgeT, pluckT, beatPulse, halfShown;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    chart = demoMode ? DEMO_CHART : CHART;
    breaks = demoMode ? DEMO_BREAKS : BREAKS;
    endBeat = demoMode ? DEMO_BEATS : TOTAL_BEATS;
    running = true;
    songT = demoMode ? -0.3 : -0.8;
    beatN = Math.floor(songT / SPB);
    schedBeat = 0;
    hitStop = 0; pendingBad = null; snapT = 0; endSent = false;
    notes = [];
    for (var i = 0; i < chart.length; i++) notes.push({ s: chart[i][0], e: chart[i][1], held: 0, done: false, res: '' });
    cur = 0; pressing = false; holdIdx = -1;
    score = 0; perfects = 0; goods = 0; misses = 0; hitsN = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best;
    judgeW = ''; judgeT = 0; pluckT = 0; beatPulse = 0; halfShown = false; finishLater = false;
  }

  function isBreakBeat(b) {
    var bar = Math.floor(b / 4);
    for (var i = 0; i < breaks.length; i++) if (breaks[i] === bar) return true;
    return false;
  }
  function warnOn() {
    for (var i = 0; i < breaks.length; i++) {
      var st = breaks[i] * 4 * SPB;
      if (songT >= st - SPB && songT < st) return true;
    }
    return false;
  }

  function sfx(f, d, wave, vol, slide) {
    if (demoMode) return;
    game.audio.tone(f, d, { wave: wave, volume: vol, slide: slide || 0 });
  }

  // 伴奏は拍ごとに予約(拍クロックと同期)。抜けの小節は何も鳴らさない
  function playBeat(b) {
    if (demoMode || b < 0) return;
    var c = CH[Math.floor(b / 4) % CH.length];
    if (b >= endBeat) {
      if (b === endBeat) {
        game.audio.melody([[c.a, 2]], { tempo: BPM, wave: 'triangle', volume: 0.07, bass: [[c.r, 2]], bassWave: 'triangle', bassVolume: 0.12 });
        game.audio.melody([[c.b, 2]], { tempo: BPM, wave: 'triangle', volume: 0.06 });
      }
      return;
    }
    if (isBreakBeat(b)) return;
    var i = b % 4;
    game.audio.melody([[i % 2 ? c.b : c.a, 0.5], [i === 3 ? c.a : c.b, 0.5]], { tempo: BPM, wave: 'triangle', volume: 0.05, bass: [[c.r, 0.9], ['R', 0.1]], bassWave: 'sawtooth', bassVolume: 0.045 });
  }

  function onBeat(b) {
    beatPulse = 1;
    if (b === -1) sfx(880, 0.05, 'square', 0.05);
    if (b >= 0 && b < endBeat && !isBreakBeat(b) && (b % 4 === 1 || b % 4 === 3)) sfx(2400, 0.02, 'square', 0.015);   // 客席の手拍子
    // 抜けの予告: 1拍前にチェロ弾きが弓を上げ、灯籠が揺らぐ
    for (var i = 0; i < breaks.length; i++) {
      if (b === breaks[i] * 4 - 1) sfx('A4', 0.5, 'triangle', 0.06, -180);
      if (b === breaks[i] * 4 + 4 && !demoMode) game.fx.burst(CX, 760, { color: C.gold, count: 14, speed: 300 });
    }
  }

  function showJudge(w) { judgeW = w; judgeT = 0.5; }

  function pluck(n, w, charge) {
    var c = CH[Math.floor(n.e / 4) % CH.length];
    if (!demoMode) {
      var g = c.g, mel = [];
      var top = w === 'PERFECT' ? 4 : 3;
      for (var i = 0; i < top; i++) mel.push([g[i], 0.25]);
      game.audio.melody(mel, { tempo: 420, wave: 'triangle', volume: 0.08 + charge * 0.05 });
    }
    pluckT = 0.5;
    game.fx.burst(CX, JY - 40, { color: w === 'PERFECT' ? C.gold : C.white, count: 8 + Math.round(charge * 12), speed: 260 + charge * 260 });
  }

  function judgeRelease(n) {
    var off = songT - n.e * SPB, a = Math.abs(off);
    var len = (n.e - n.s) * SPB;
    var charge = Math.min(1, n.held / len);
    var w = a <= PERFECT_W ? 'PERFECT' : (a <= GOOD_W ? 'GOOD' : 'MISS');
    if (w !== 'MISS' && charge < 0.5) w = 'MISS';
    if (w === 'PERFECT' && charge < 0.85) w = 'GOOD';
    n.done = true; n.res = w; cur++; holdIdx = -1;
    if (w === 'MISS') { missNote(n, 'slip'); return; }
    var brk = isBreakBeat(n.e) || isBreakBeat(n.s);
    combo++; if (combo > maxCombo) maxCombo = combo;
    hitsN++;
    if (w === 'PERFECT') perfects++; else goods++;
    score += Math.round(((w === 'PERFECT' ? 300 : 150) * (brk ? 2 : 1)) + charge * 60 + combo * 20);
    showJudge(w);
    pluck(n, w, charge);
    if (!demoMode) {
      if (brk) game.feedback.good(CX, JY - 260, { text: 'BONUS', color: C.gold, size: 64, count: 16, volume: 0.3 });
      else game.feedback.good(CX, JY - 220, { text: w, color: w === 'PERFECT' ? C.gold : C.white, size: 56, volume: 0.25 });
      if (hitsN === Math.ceil(chart.length / 2) && !halfShown) {
        halfShown = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup('NICE', CX, 880, { color: C.gold, size: 72 });
      }
    } else {
      game.fx.popup(w, CX, JY - 220, { color: C.gold, size: 56 });
    }
  }

  function missNote(n, why) {
    misses++; combo = 0;
    showJudge('MISS');
    if (why === 'over') sfx(1900, 0.22, 'sawtooth', 0.06, 600);      // 押しっぱなしで弦がきしむ
    else if (why === 'slip') sfx(140, 0.18, 'sawtooth', 0.08, -60);  // 早離しで弦が滑る
    else sfx(220, 0.12, 'square', 0.05);
    snapT = 0.45;
    if (hitStop <= 0) { hitStop = 0.4; pendingBad = { x: CX, y: JY - 220 }; }
    if (!demoMode && misses >= MISS_LIMIT) finishLater = true;
  }
  var finishLater = false;

  function pressDown() {
    pressing = true;
    var n = notes[cur];
    if (n && !n.done && songT < n.e * SPB - GOOD_W && songT > n.s * SPB - 1.5 * SPB) holdIdx = cur;
    else holdIdx = -1;
  }
  function pressUp() {
    pressing = false;
    var n = notes[cur];
    if (holdIdx < 0 || holdIdx !== cur || !n || n.done || songT < n.s * SPB - 0.05) { holdIdx = -1; return 'none'; }
    judgeRelease(n);
    return n.res;
  }

  function tick(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0 && pendingBad) {
        var pb = pendingBad; pendingBad = null;
        game.feedback.bad(pb.x, pb.y, { text: 'MISS', color: C.bad, volume: demoMode ? 0 : 0.6 });
      }
      return;
    }
    if (finishLater && !over) { finishLater = false; finish(false); return; }
    if (judgeT > 0) judgeT -= dt;
    if (pluckT > 0) pluckT -= dt;
    if (snapT > 0) snapT -= dt;
    if (!running) return;
    songT += dt;
    while (songT >= schedBeat * SPB - LEAD && schedBeat <= endBeat) { playBeat(schedBeat); schedBeat++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    var n = notes[cur];
    if (n && !n.done) {
      if (pressing && holdIdx === cur && songT >= n.s * SPB && songT <= n.e * SPB) n.held += dt;
      if (songT > n.e * SPB + GOOD_W) {
        n.done = true; n.res = 'MISS'; cur++;
        var held = pressing && holdIdx >= 0;
        holdIdx = -1;
        missNote(n, held ? 'over' : 'none');
      }
    }
    if (cur >= notes.length && songT >= endBeat * SPB + 0.3) {
      running = false;
      if (!demoMode) finish(misses < MISS_LIMIT);
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 0.5) finish(misses < MISS_LIMIT);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false; pressing = false;
    if (ok) {
      score += (MISS_LIMIT - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(700, 1200), { color: i % 2 ? C.gold : C.petal, count: 18, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  var harpFinger = null;
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || !running || over || hitStop > 0 || pressing) return;
    harpFinger = id;
    pressDown();
    game.audio.tone(holdIdx >= 0 ? 330 : 220, 0.06, { wave: 'triangle', volume: 0.04, slide: 60 });
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || over || id !== harpFinger) return;
    harpFinger = null;
    if (!pressing) return;
    var r = pressUp();
    if (r === 'none') game.audio.tone(392, 0.12, { wave: 'triangle', volume: 0.03 });
    else if (r === 'MISS') game.fx.shake(6, 0.15);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 奥行き ----
  function zAt(t) { return 1 + (t - songT) / LEADT * (ZMAX - 1); }
  function yOf(z) { return HY + FOC / z; }
  function shadow(x, y, rx, ry, a) {
    for (var d = -ry; d <= ry; d += 2) {
      var w = rx * Math.sqrt(Math.max(0, 1 - (d * d) / (ry * ry)));
      game.draw.rect(x - w, y + d, w * 2, 2, '#000000', a);
    }
  }
  function fogA(z) { return 1 - Math.min(1, (z - 1) / (ZMAX - 1)) * 0.45; }
  function bb(art, pal, X, z, px) {
    var x = CX + X / z, y = yOf(z), s = px / z;
    shadow(x, y, art[0].length * s * 0.55, Math.max(3, 10 / z), 0.25 * fogA(z));
    game.draw.sprite(art, pal, x, y - art.length * s / 2, s, { anchor: 'center', alpha: fogA(z) });
  }
  function hiddenAt(z) {
    // 抜けの小節に届く物は、竪琴の手前(z<2.3)で見えなくなる
    var t = songT + (z - 1) / (ZMAX - 1) * LEADT;
    if (!isBreakBeat(Math.round(t / SPB)) && !isBreakBeat(Math.floor(t / SPB))) return 1;
    return Math.max(0, Math.min(1, (z - 2.3) / 1.0));
  }

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 4, { size: sz, color: 'rgba(0,0,0,0.45)', bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function drawCourt() {
    var t = game.time.elapsed;
    var dark = running && (isBreakBeat(Math.max(0, beatN)) && beatN >= 0);
    game.draw.gradient(0, HY, [[0, C.sky0], [0.6, C.sky1], [1, C.sky2]]);
    game.draw.gradient(HY, H, [[0, C.floor0], [1, C.floor1]]);
    // 館の正面(奥・彩度を落とす)
    game.draw.rect(150, HY - 250, 780, 250, C.facade, 0.85);
    game.draw.rect(130, HY - 270, 820, 24, '#b5a382', 0.85);
    for (var w = 0; w < 6; w++) {
      var wx = 210 + w * 124;
      game.draw.rect(wx, HY - 190, 52, 110, C.win, 0.7);
      game.draw.circle(wx + 26, HY - 190, 26, C.win, 0.7);
      game.draw.rect(wx + 6, HY - 150, 40, 70, dark ? '#3a3040' : '#ffd27a', 0.55);
    }
    // 石畳の目地(消失点へ収束)
    for (var X = -1500; X <= 1500; X += 250) {
      game.draw.line(CX + X / ZMAX, yOf(ZMAX), CX + X / 0.62, H, C.seam, 2);
    }
    for (var zz = 1.2; zz < ZMAX; zz *= 1.35) game.draw.line(0, yOf(zz), W, yOf(zz), C.seam, Math.max(1, 3 / zz));
    // 演奏の道(中央の帯)
    game.draw.line(CX - 90 / ZMAX, yOf(ZMAX), CX - 90 / 0.62, H, C.stone, 6);
    game.draw.line(CX + 90 / ZMAX, yOf(ZMAX), CX + 90 / 0.62, H, C.stone, 6);
    // 床の拍線: 次の拍が奥から近づく(抜けの小節は消える)
    if (running || demoMode) {
      for (var b = Math.max(0, beatN); b < beatN + 4; b++) {
        if (b >= endBeat || isBreakBeat(b)) continue;
        var bz = zAt(b * SPB);
        if (bz < 1 || bz > ZMAX) continue;
        game.draw.line(CX - 520 / bz, yOf(bz), CX + 520 / bz, yOf(bz), C.white, 2 + 6 / bz);
      }
    }
    // Bands across the colonnade read as arches above the path.
    for (var bay = 0; bay < 5; bay++) {
      var ax = 160 + bay * 190, ay = HY - 110;
      var px = ax - 66, py = ay;
      for (var arch = 1; arch <= 12; arch++) {
        var ang = Math.PI + arch * Math.PI / 12;
        var nx = ax + Math.cos(ang) * 66, ny = ay + Math.sin(ang) * 98;
        game.draw.line(px, py, nx, ny, '#7d6885', 10);
        px = nx; py = ny;
      }
      game.draw.rect(ax - 15, ay + 12, 30, 30, '#a38c8a', 0.65);
    }
    // 噴水(いちばん奥)
    var fz = ZMAX - 0.3;
    shadow(CX, yOf(fz), 70 / fz * 2, 6, 0.2);
    game.draw.rect(CX - 60, yOf(fz) - 24, 120, 24, C.col, 0.6);
    for (var j = 0; j < 5; j++) game.draw.circle(CX - 30 + j * 15, yOf(fz) - 40 - Math.abs(Math.sin(t * 3 + j)) * 18, 5, '#bfe6ff', 0.7);
    // 列柱と灯籠(拍で灯る。予告で揺らぎ、抜けで消える)
    var zs = [5.2, 3.4, 2.2, 1.45];
    var warn = running && warnOn();
    for (var k = 0; k < zs.length; k++) {
      var z = zs[k];
      for (var sd = -1; sd <= 1; sd += 2) {
        var x = CX + sd * 470 / z, y = yOf(z), cw = 64 / z, chh = 560 / z;
        shadow(x, y, cw * 0.9, Math.max(3, 12 / z), 0.28 * fogA(z));
        game.draw.rect(x - cw / 2, y - chh, cw, chh, C.col, fogA(z));
        game.draw.rect(x - cw / 2 + cw * 0.62, y - chh, cw * 0.38, chh, C.colS, fogA(z));
        game.draw.rect(x - cw * 0.8, y - chh - 24 / z, cw * 1.6, 24 / z, C.col, fogA(z));
        game.draw.rect(x - cw * 0.7, y - 16 / z, cw * 1.4, 16 / z, C.colS, fogA(z));
        var ly = y - chh * 0.55, lr = 22 / z;
        var on = !dark && !(warn && Math.floor(t * 14) % 2 === 0);
        game.draw.rect(x - lr * 0.7, ly - lr, lr * 1.4, lr * 2, C.ink, fogA(z));
        if (on) {
          game.draw.circle(x, ly, lr * (1.6 + beatPulse * 1.2), C.gold, 0.25 * fogA(z));
          game.draw.circle(x, ly, lr * 0.7, '#fff3b0', fogA(z));
        }
      }
    }
    // 客席(奥の左右)
    for (var gI = 0; gI < 4; gI++) {
      var gz = 4.2 + (gI % 2) * 0.8, gX = (gI < 2 ? -1 : 1) * (250 + (gI % 2) * 40);
      var hop = (!dark && beatN >= 0 && beatN % 2 === 1) ? beatPulse * 6 : 0;
      game.draw.sprite(GUEST, GUEST_PAL, CX + gX / gz, yOf(gz) - 30 / gz * 3 - hop, 28 / gz, { anchor: 'center', alpha: fogA(gz) });
    }
    if (dark) game.draw.rect(0, 0, W, H, '#10122a', 0.28);
  }

  function drawNotes() {
    for (var i = notes.length - 1; i >= 0; i--) {
      var n = notes[i];
      if (n.done && n.res !== '' && songT > n.e * SPB + 0.1) continue;
      var zh = zAt(n.s * SPB), zt = zAt(n.e * SPB);
      if (zt < 1 || zh > ZMAX) continue;
      var held = (i === holdIdx && pressing);
      // 帯(床に貼りつく)
      var za = Math.min(ZMAX, zt), zb = Math.max(1, zh);
      var y0 = yOf(za), y1 = yOf(zb);
      for (var y = y0; y < y1; y += 4) {
        var z = FOC / (y - HY), hw = 44 / z, a = hiddenAt(z) * fogA(z);
        if (a <= 0.02) continue;
        game.draw.rect(CX - hw, y, hw * 2, 4, held ? '#fff3b0' : C.gold, a * 0.85);
      }
      // 帯の拍の点(長さを数えられる)
      for (var b = n.s + 1; b < n.e; b++) {
        var dz = zAt(b * SPB);
        if (dz < 1 || dz > ZMAX) continue;
        var da = hiddenAt(dz);
        if (da > 0.02) game.draw.circle(CX, yOf(dz), 14 / dz, C.white, da * fogA(dz));
      }
      // 尾=鈴、頭=花
      if (zt >= 1 && zt <= ZMAX) {
        var ta = hiddenAt(zt);
        if (ta > 0.02) {
          var tx = CX, ty = yOf(zt), ts = 15 / zt;
          shadow(tx, ty, 30 / zt, Math.max(2, 8 / zt), 0.25 * ta);
          game.draw.sprite(BELL, BELL_PAL, tx, ty - 6 * ts * 0.5 - 18 / zt, ts, { anchor: 'center', alpha: ta * fogA(zt) });
        }
      }
      if (zh >= 1 && zh <= ZMAX && !held) {
        var ha = hiddenAt(zh);
        if (ha > 0.02) {
          var hx = CX, hy = yOf(zh), hs = 21 / zh, bob = Math.sin(game.time.elapsed * 6 + i) * 6 / zh;
          shadow(hx, hy, 52 / zh, Math.max(2, 10 / zh), 0.3 * ha);
          game.draw.sprite(PETAL, PETAL_PAL, hx, hy - 7 * hs * 0.5 - 40 / zh + bob, hs, { anchor: 'center', alpha: ha * fogA(zh) });
        }
      }
    }
  }

  function strLine(x0, y0, x1, y1, bend, col, w) {
    var px = x0, py = y0;
    for (var s = 1; s <= 10; s++) {
      var u = s / 10, x = x0 + (x1 - x0) * u + Math.sin(Math.PI * u) * bend, y = y0 + (y1 - y0) * u;
      game.draw.line(px, py, x, y, col, w);
      px = x; py = y;
    }
  }

  function drawStage() {
    var t = game.time.elapsed;
    // チェロ弾き(中ほど・抜けの1拍前から弓を上げる)
    var rest = running && (warnOn() || (beatN >= 0 && isBreakBeat(beatN)));
    var cz = 1.55, cX = 330;
    var bobC = rest ? 0 : Math.sin(songT / SPB * Math.PI) * 4;
    shadow(CX + cX / cz, yOf(cz), 70, 12, 0.3);
    game.draw.sprite(rest ? CELL_REST : CELL_PLAY, CELL_PAL, CX + cX / cz, yOf(cz) - 12 * (10 / cz) / 2 + bobC, 10 / cz * 1.4, { anchor: 'center' });
    // 竪琴の輪(手前・拍で脈打つ)
    var rr = 120 + beatPulse * 14;
    for (var d = 0; d < 24; d++) {
      var a0 = d / 24 * Math.PI * 2, a1 = (d + 1) / 24 * Math.PI * 2;
      game.draw.line(CX + Math.cos(a0) * rr, JY + Math.sin(a0) * rr * 0.22, CX + Math.cos(a1) * rr, JY + Math.sin(a1) * rr * 0.22, (pressing && holdIdx >= 0) ? C.gold : C.white, 5);
    }
    // 竪琴(手前・大きい)
    shadow(600, H * 0.94, 150, 16, 0.32);
    var snap = snapT > 0;
    var fr = snap ? C.white : C.harp, sc = snap ? 1.06 : 1;
    game.draw.line(660, 1420 - (sc - 1) * 200, 660, 1790, fr, 24 * sc);
    game.draw.line(660, 1420, 440, 1470, fr, 20 * sc);
    game.draw.line(440, 1470, 560, 1790, snap ? C.white : C.harpD, 30 * sc);
    game.draw.rect(530, 1774, 150, 26, C.harpD);
    game.draw.circle(440, 1470, 18, fr);
    game.draw.line(659, 1431, 659, 1773, '#f1bd72', 5);
    game.draw.line(450, 1467, 648, 1424, '#f1bd72', 5);
    for (var pin = 0; pin < 8; pin++) game.draw.circle(466 + pin * 24, 1463 - (26 + pin * 24) / 220 * 50, 6, C.gold);
    var n = notes[cur];
    var charge = (n && holdIdx === cur && pressing) ? Math.min(1, n.held / ((n.e - n.s) * SPB)) : 0;
    for (var sI = 0; sI < 8; sI++) {
      var sx = 466 + sI * 24;
      var topY = 1470 - (sx - 440) / 220 * 50;
      var botY = sx <= 560 ? 1470 + (sx - 440) / 120 * 320 : 1776;
      var main = sI === 4;
      var bend = 0;
      if (main && pressing) bend = 20 + charge * 70;
      if (main && pluckT > 0) bend = Math.sin(t * 80) * pluckT * 40;
      strLine(sx, topY, sx, botY, bend, main ? (snap ? C.bad : '#fff6d0') : '#f2e2b8', main ? 5 : 3);
    }
    // ハープ弾き(手前左・引くと腕を伸ばす)
    shadow(300, 1800, 110, 16, 0.32);
    var lean = pressing ? -6 : Math.sin(t * 2) * 3;
    game.draw.sprite(pressing ? HARPIST_PULL : HARPIST_IDLE, HARP_PAL, 300 + lean, 1800 - 16 * 13 / 2, 13, { anchor: 'center' });
    // 溜めの粒(右): 音符の拍数ぶん。通常の小節は拍ごとに灯る。抜けの小節は灯らない
    if (n && !n.done) {
      var beats = n.e - n.s;
      for (var p = 0; p < beats; p++) {
        var py = 1730 - p * 70, lit = false;
        var bt = n.s + p + 1;
        if (holdIdx === cur && songT >= bt * SPB - 0.02 && !isBreakBeat(bt - 1)) lit = true;
        game.draw.circle(860, py, 26, C.ink, 0.6);
        game.draw.circle(860, py, 20, lit ? C.gold : (holdIdx === cur && pressing ? '#7a6a50' : '#5a4e40'));
      }
      if (holdIdx === cur && pressing) game.draw.circle(860, 1730 - beats * 70 + 10, 12, C.bell);
    }
  }

  function drawScene() {
    drawCourt();
    drawNotes();
    drawStage();
    if (running && !over) {
      var n = notes[cur];
      var silent = beatN >= 0 && isBreakBeat(beatN);
      var release = n && pressing && holdIdx === cur && Math.abs(songT - n.e * SPB) <= GOOD_W;
      var hint = silent ? '伴奏が消えても拍を数える' : release ? '鈴の拍 · 離す' : pressing && holdIdx === cur ? '弦を引いたまま' : '花が届いたら長押し';
      txt(hint, CX, H * 0.952, 39, release && !silent ? C.gold : C.white);
    }
    if (judgeT > 0) txt(judgeW, CX, 1120, judgeW === 'MISS' ? 70 : 80, judgeW === 'MISS' ? C.bad : C.gold);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, '#1c1830', 0.55);
    txt('SCORE ' + score, 50, 80, 50, C.white, 'left');
    txt('BEST ' + prevBest, 50, 146, 30, C.gold, 'left');
    txt(combo + ' COMBO', W - 50, 80, 42, C.white, 'right');
    txt(hitsN + ' / ' + notes.length, W - 50, 146, 34, C.gold, 'right');
    for (var i = 0; i < MISS_LIMIT; i++) {
      var on = i >= misses;
      game.draw.sprite(BELL, on ? BELL_PAL : { b: '#555555', B: '#333333', w: '#777777', y: '#555555' }, W / 2 - 70 + i * 70, 140, 7, { anchor: 'center' });
    }
    var progress = Math.max(0, Math.min(1, songT / (endBeat * SPB)));
    game.draw.rect(50, 200, W - 100, 10, '#000000', 0.35);
    game.draw.rect(50, 200, (W - 100) * progress, 10, C.gold);
  }

  // ---- ATTRACT: 実ロジックで1〜2音を溜めて拍で離し、3音目は早く離してMISSを見せる ----
  var demo = { t: 0 };
  var DEMO_LEN = (DEMO_BEATS + 1) * SPB + 1.2;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) initGame(true);
    tick(dt);
    if (hitStop > 0 || !running) return;
    var n = notes[cur];
    if (!n) { if (pressing) pressUp(); return; }
    var bad = cur === 2;
    var relT = bad ? (n.e - 0.8) * SPB : n.e * SPB;
    if (!pressing && songT >= n.s * SPB - 0.04 && songT < relT) pressDown();
    if (pressing && songT >= relT) pressUp();
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 3.5);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(CX + 40, pressing ? 1600 : 1680, { press: pressing, scale: 15 });
      game.draw.rect(0, 0, W, 230, '#1c1830', 0.55);
      txt(GAME_TITLE, W / 2, 96, 76 + Math.sin(t * 3) * 3, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 36, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.52, 54, C.gold);
      else txt('TAP TO START', W / 2, H * 0.52, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      game.draw.rect(80, H * 0.28, W - 160, H * 0.36, '#1c1830', 0.88);
      game.draw.rect(80, H * 0.28, W - 160, 8, won ? C.gold : C.bad);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.33, 96, won ? C.gold : C.bad);
      txt('SCORE ' + score, W / 2, H * 0.39, 58, C.white);
      txt(hitsN + ' / ' + notes.length, W / 2, H * 0.435, 52, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.48, 34, C.white);
      txt(maxCombo + ' COMBO', W / 2, H * 0.515, 36, C.white);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.56, 50, C.gold);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.56, 40, C.gold);
      if (!won) txt('あと' + Math.max(1, notes.length - cur) + '音', W / 2, H * 0.25, 60, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.605, 34, C.white);
      if (!endSent) {
        endSent = true;
        var stats = { score: score, notes: hitsN, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (hitStop > 0) hitStop -= dt;
      if (outroT <= 0) state = S.RESULT;
    } else {
      tick(dt);
    }

    drawScene();
    drawHud();
    if (songT < -0.3) txt('READY?', W / 2, 960, 110, C.white);
    else if (songT < 0.15 && !over) txt('GO!', W / 2, 960, 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 960, 100, won ? C.gold : C.bad);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
