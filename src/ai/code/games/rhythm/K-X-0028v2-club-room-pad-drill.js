// K-X-0028v2-club-room-pad-drill.js
// 部室の練習台ドリル — 譜面台の楽譜を一人でなぞり、メトロノームの針が真ん中を通る拍の頭で練習台を叩く。ずれた一打には必ず差が数字と扇形で残る
// 操作: 画面のどこを押しても下の練習台を叩く(指が触れた瞬間で判定)。楽譜は1小節4拍の表拍のみで、カーソルが音符に重なり、メトロノームの針が真ん中を通る瞬間が拍の頭。±0.035秒でPERFECT、それより外はGOODでも「あと0.05秒」(早い)/「+0.05秒」(遅い)の差がメトロノームの扇形と楽譜の印で必ず残る。±0.11秒(4小節目からは0.09秒)の外はMISS。休符の拍を叩くのもMISS(休符は次のページで先に見え、0.6秒前から赤く点滅して練習台の縁も赤くなる)。叩かずに半拍過ぎた音符もMISS。拍に近いほど点が伸び、PERFECTが3連続でx2、6連続でx3
// 終わり: 120BPM・数え1小節+6小節(28拍・14秒・20打)を叩き切ればCLEAR(近さの点+倍率、最後のアクセントは2倍)。MISS 4回でGAME OVER
// @mechanic: near_miss
// @theme: club_room_pad_drill
// 世界観: 放課後の軽音部の部室で、打楽器担当の生徒が一人、譜面台の楽譜と机の上のメトロノームを頼りに練習台を叩き、拍の頭にぎりぎりまで合わせる精度を磨く居残り練習
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・平均のずれ(秒)・残り打数
// スタイル: 80s ISO
// @art-direction: wood
var STYLE = { bg: ['#1c1830', '#3a2c4a'], main: ['#c07a40', '#e8b070', '#5aa0c8'], accent: ['#ffd040', '#ff6040'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s ISO: 8色。菱形グリッドの床、箱は上面/左面/右面の3明度、高さは影との距離で見せる
  var P = {
    ink: STYLE.bg[0], plum: STYLE.bg[1], wood: STYLE.main[0], sand: STYLE.main[1], blue: STYLE.main[2],
    gold: STYLE.accent[0], red: STYLE.accent[1], paper: '#f4ecd8'
  };

  var TITLE = 'PAD DRILL';
  var BPM = 120;
  var SPB = 60 / BPM;
  var BEATS = 4;
  var PERFECT_W = 0.035;
  var GOOD_EARLY = 0.11, GOOD_LATE_BARS = 0.09;
  var MISS_W = 0.2;              // これより外の打ちは判定しない(差だけ見せる)
  var MISS_MAX = 4;
  var STOP_T = 0.38;

  // 1=音符 0=休符 2=アクセント(最後の1打)
  var CHARTS = [
    [[1, 1, 1, 1], [1, 1, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 1, 1], [1, 1, 1, 2]],
    [[1, 1, 1, 1], [1, 0, 1, 1], [1, 1, 1, 0], [0, 1, 1, 1], [1, 1, 0, 1], [1, 1, 1, 2]]
  ];
  var DEMO_CHART = [[1, 1, 1, 0], [1, 1, 1, 1]];
  // 実演の打鍵(曲の秒): PERFECT → 早めのGOOD(あと0.07秒) → 遅れのMISS(+0.16秒) → 休符は待つ → 2小節目はほぼぴったり
  var DEMO_HITS = [0, SPB - 0.07, 2 * SPB + 0.16, 4 * SPB + 0.01, 5 * SPB - 0.02, 6 * SPB + 0.05, 7 * SPB];

  // 伴奏(オリジナル): 8分のギター刻み + 4分のベース
  var RIFF = [
    ['E4', 'G4', 'C5', 'G4', 'E4', 'G4', 'C5', 'D5'],
    ['F4', 'A4', 'C5', 'A4', 'F4', 'A4', 'D5', 'C5'],
    ['G4', 'B4', 'D5', 'B4', 'G4', 'B4', 'D5', 'F5'],
    ['E4', 'G4', 'C5', 'E5', 'D5', 'C5', 'B4', 'G4']
  ];
  var LOW = [['C3', 'C3', 'G2', 'C3'], ['F2', 'F2', 'C3', 'F2'], ['G2', 'G2', 'D3', 'G2'], ['C3', 'G2', 'C3', 'C3']];

  // ---- 配置 ----
  var PAGE_X = 80, PAGE_Y = Math.round(H * 0.128), PAGE_W = 920, PAGE_H = 360;
  var STAFF_Y = Math.round(H * 0.235);
  var SLOT = 160, NOTE_X0 = 210;
  var PREV_X0 = 840, PREV_SLOT = 40;
  var FL = { cx: 540, cy: Math.round(H * 0.59), a: 560, b: 280 };
  var WALL_H = 300;
  var MET_X = 790, MET_Y = Math.round(H * 0.552), MET_ARM = 236, MET_AMP = 0.42;
  var PAD_X = 540, PAD_Y = Math.round(H * 0.88), PAD_R = 340;
  var KID_X = 330, KID_Y = Math.round(H * 0.547);

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var soundOn = false;
  var playCount = 0;

  var isDemo, chart, preBars, notes, rests, songT, lastBeat, barCued, totalBeats, readyT;
  var score, perfects, goods, misses, streak, mult, gapSum, gapN, over, won, outroT, prevBest, halfShown;
  var stopT, stopNote, wedge, popGap, padFlash, padCol, sticks, kidHit, kidOops, tickPulse;

  function initGame(demo) {
    isDemo = !!demo;
    chart = demo ? DEMO_CHART : CHARTS[playCount % CHARTS.length];
    preBars = demo ? 0 : 1;
    notes = []; rests = [];
    for (var b = 0; b < chart.length; b++) {
      for (var k = 0; k < BEATS; k++) {
        var beat = (preBars + b) * BEATS + k;
        if (chart[b][k]) notes.push({ beat: beat, bar: b, slot: k, accent: chart[b][k] === 2, res: '', d: 0 });
        else rests.push({ beat: beat, bar: b, slot: k, hit: false });
      }
    }
    totalBeats = (preBars + chart.length) * BEATS;
    songT = demo ? -2 * SPB : 0;
    lastBeat = Math.floor(songT / SPB);
    barCued = -1;
    readyT = demo ? 0 : 0.8;
    score = 0; perfects = 0; goods = 0; misses = 0; streak = 0; mult = 1; gapSum = 0; gapN = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; halfShown = false;
    stopT = 0; stopNote = null; wedge = null; popGap = null; padFlash = 0; padCol = P.gold;
    sticks = { L: 1, R: 1, next: 'L' }; kidHit = 0; kidOops = 0; tickPulse = 0;
  }

  function vol(v) { return isDemo ? v * 0.4 : v; }
  function tone(f, d, o) { if (soundOn) game.audio.tone(f, d, o); }

  function noteAt(beat) { for (var i = 0; i < notes.length; i++) if (notes[i].beat === beat) return notes[i]; return null; }
  function restAt(beat) { for (var i = 0; i < rests.length; i++) if (rests[i].beat === beat) return rests[i]; return null; }
  function goodW(n) { return n.bar >= 3 ? GOOD_LATE_BARS : GOOD_EARLY; }

  // ---- 拍クロック(1本)----
  function cueBar(bi) {
    if (!soundOn) return;
    var cb = bi - preBars;
    if (cb < 0) {
      game.audio.melody([['C3', 1], ['R', 1], ['G2', 1], ['R', 1]], { tempo: BPM, wave: 'triangle', volume: vol(0.07) });
      return;
    }
    var r = RIFF[cb % RIFF.length], line = [], low = [];
    for (var i = 0; i < r.length; i++) line.push([r[i], 0.5]);
    for (var j = 0; j < 4; j++) low.push([LOW[cb % LOW.length][j], 1]);
    game.audio.melody(line, { tempo: BPM, wave: 'square', volume: vol(0.03), bass: low, bassWave: 'triangle', bassVolume: vol(0.08) });
  }

  function onBeat(beat) {
    if (beat < 0 || beat >= totalBeats) return;
    tickPulse = 1;
    var down = beat % BEATS === 0;
    tone(down ? 1760 : 1320, 0.03, { wave: 'square', volume: vol(down ? 0.06 : 0.04) });
  }

  function advance(dt) {
    songT += dt;
    var bNow = Math.floor(songT / SPB);
    while (lastBeat < bNow) { lastBeat++; onBeat(lastBeat); }
    var nextBar = Math.floor((songT + 0.06) / (SPB * BEATS));
    if (nextBar > barCued && nextBar * BEATS < totalBeats && songT + 0.06 >= 0) { barCued = nextBar; cueBar(nextBar); }
    // 休符の予告(0.6秒前に低い音)
    for (var r = 0; r < rests.length; r++) {
      var rs = rests[r];
      if (!rs.warned && songT >= rs.beat * SPB - 0.6) { rs.warned = true; tone(220, 0.09, { wave: 'square', volume: vol(0.05) }); }
    }
    // 叩かずに判定の外まで過ぎた音符
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (!n.res && songT > n.beat * SPB + MISS_W) {
        n.res = 'miss'; n.d = 0; n.skipped = true;
        failHit(n, null);
      }
    }
    if (!isDemo && !over && songT >= totalBeats * SPB + 0.25) finish(misses < MISS_MAX);
  }

  // ---- 判定: どの打ちも一番近い拍の頭で測る ----
  function strike() {
    swingStick();
    var bi = Math.round(songT / SPB);
    var d = songT - bi * SPB;
    var n = noteAt(bi);
    var inRange = Math.abs(d) <= MISS_W;
    if (n && !n.res && inRange) {
      var ad = Math.abs(d);
      if (ad <= PERFECT_W) { hitPerfect(n, d); return; }
      if (ad <= goodW(n)) { hitGood(n, d); return; }
      n.res = 'miss'; n.d = d;
      failHit(n, d);
      return;
    }
    var rs = restAt(bi);
    if (rs && !rs.hit && inRange && bi >= preBars * BEATS) {
      rs.hit = true; rs.d = d;
      failHit(rs, d);
      return;
    }
    // 数えの小節・拍から遠い打ち・同じ拍への2打目: 減点なしで差だけ見せる
    showGap(d, P.sand);
    padFlash = 0.15; padCol = P.sand;
    tone(196, 0.05, { wave: 'square', volume: vol(0.08) });
    if (n && n.res) { streak = 0; mult = 1; }
  }

  function addScore(base, n) {
    var pts = Math.round(base * mult * (n.accent ? 2 : 1));
    score += pts;
    return pts;
  }

  function hitPerfect(n, d) {
    n.res = 'perfect'; n.d = d; perfects++; streak++;
    gapSum += Math.abs(d); gapN++;
    var pts = addScore(100 + 50 * (1 - Math.abs(d) / PERFECT_W), n);
    raiseMult();
    padFlash = 0.22; padCol = P.gold; kidHit = 0.2;
    game.feedback.good(NOTE_X0 + n.slot * SLOT, STAFF_Y + 110, { text: 'PERFECT', color: P.gold, size: 64, count: 16, volume: soundOn ? vol(0.3) : 0.001 });
    game.fx.burst(PAD_X, PAD_Y, { color: P.gold, count: 10, speed: 360 });
    game.fx.popup('+' + pts, MET_X, MET_Y - 330, { color: P.gold, size: 46 });
    tone(784 * Math.pow(1.06, Math.min(streak, 10)), 0.07, { wave: 'square', volume: vol(0.07) });
    if (n.accent) game.fx.burst(NOTE_X0 + n.slot * SLOT, STAFF_Y, { color: P.gold, count: 24, speed: 520 });
    checkHalf(n);
  }

  function hitGood(n, d) {
    n.res = 'good'; n.d = d; goods++; streak = 0; mult = 1;
    gapSum += Math.abs(d); gapN++;
    var w = goodW(n);
    var pts = addScore(30 + 70 * (1 - (Math.abs(d) - PERFECT_W) / (w - PERFECT_W)), n);
    padFlash = 0.18; padCol = P.blue; kidHit = 0.2;
    game.feedback.good(NOTE_X0 + n.slot * SLOT, STAFF_Y + 110, { text: 'GOOD', color: P.blue, size: 54, count: 8, volume: soundOn ? vol(0.24) : 0.001 });
    game.fx.popup('+' + pts, MET_X, MET_Y - 330, { color: P.blue, size: 40 });
    showGap(d, d < 0 ? P.gold : P.red);
    checkHalf(n);
  }

  function failHit(target, d) {
    misses++; streak = 0; mult = 1;
    if (stopT <= 0) { stopT = STOP_T; stopNote = target; }
    kidOops = 0.6;
    padFlash = 0.3; padCol = P.red;
    var fx = target.slot !== undefined ? NOTE_X0 + target.slot * SLOT : PAD_X;
    game.feedback.bad(fx, STAFF_Y + 40, { text: 'MISS', shake: isDemo ? 4 : 10, volume: soundOn ? vol(0.45) : 0.001 });
    if (d !== null) showGap(d, d < 0 ? P.gold : P.red);
    if (!isDemo && misses >= MISS_MAX) finish(false);
  }

  function showGap(d, col) {
    var g = Math.abs(d);
    if (g < 0.005) return;
    var label = (d < 0 ? 'あと' : '+') + g.toFixed(2) + '秒';
    wedge = { ang: armAngle(songT), t: 0.9, col: col };
    popGap = { s: label, t: 1.0, col: col };
  }

  function raiseMult() {
    var m = streak >= 6 ? 3 : (streak >= 3 ? 2 : 1);
    if (m > mult) {
      mult = m;
      if (!isDemo) {
        game.audio.play('se_milestone', 0.45);
        game.fx.popup('x' + mult, PAD_X, PAD_Y - 330, { color: P.gold, size: 96 });
      }
    }
  }

  function checkHalf(n) {
    if (isDemo || halfShown || n.bar < 2) return;
    var judged = 0;
    for (var i = 0; i < notes.length; i++) if (notes[i].res) judged++;
    if (judged * 2 >= notes.length) {
      halfShown = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup(judged + ' / ' + notes.length, W / 2, PAGE_Y + PAGE_H + 60, { color: P.gold, size: 64 });
    }
  }

  function swingStick() {
    var s = sticks.next;
    sticks[s] = 0;
    sticks.next = s === 'L' ? 'R' : 'L';
    tone(150, 0.06, { wave: 'square', volume: vol(0.12), slide: -60 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    game.audio.stopBgm();
    if (ok) {
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(140, 940), game.random(700, 1300), { color: i % 2 ? P.gold : P.blue, count: 22, speed: 460 });
      if (score > prevBest && prevBest > 0) game.fx.popup('NEW RECORD', W / 2, 760, { color: P.gold, size: 84 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力: 叩く判定は指が触れた瞬間(onPress)。画面遷移は onTap ----
  game.onPress(function(x, y, id) {
    soundOn = true;
    if (state !== S.PLAYING || over) return;
    if (readyT > 0) { game.audio.play('se_tap', 0.2); return; }
    strike();
  });
  game.onTap(function(x, y) {
    soundOn = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; playCount++; initGame(true); demo.t = 0; return; }
  });

  // ---- 見た目 ----
  function armAngle(t) { return MET_AMP * Math.sin(Math.PI * t / SPB); }

  function isoFill(cx, cy, a, b, col, al) {
    for (var y = -b; y < b; y += 4) {
      var w = a * (1 - Math.abs(y + 2) / b);
      if (w > 0) game.draw.rect(cx - w, cy + y, w * 2, 4, col, al);
    }
  }
  function isoOval(cx, cy, r, col, al) {
    var hb = r / 2;
    for (var y = -hb; y < hb; y += 4) {
      var q = (y + 2) / hb;
      var w = r * Math.sqrt(Math.max(0, 1 - q * q));
      game.draw.rect(cx - w, cy + y, w * 2, 4, col, al);
    }
  }
  function isoBlock(gx, gy, a, h, top, left, right) {
    var b = a / 2;
    for (var x = 0; x < a; x += 4) {
      game.draw.rect(gx - a + x, gy - h + x * b / a, 4, h, left);
      game.draw.rect(gx + x, gy - h + b - x * b / a, 4, h, right);
    }
    isoFill(gx, gy - h, a, b, top);
  }

  var KID = [
    '....hhhh....', '...hhhhhh...', '..hhffffhh..', '...fkffkf...', '...ffffff...', '....fmmf....',
    '..bbbwwbbb..', '.bbbbrrbbbb.', '.bbbbrrbbbb.', '.bbbbbbbbbb.', '..bbbbbbbb..', '..ssssssss..',
    '..ss....ss..', '..ss....ss..', '..kk....kk..', '.kkk....kkk.'
  ];
  function kidFrame(rows) { var c = KID.slice(); for (var k in rows) c[+k] = rows[k]; return c; }
  var KID_HIT = kidFrame({ 3: '...fkffkf...', 5: '....fmmf....', 9: '.bbbbbbbbbb.' });
  var KID_BLINK = kidFrame({ 3: '...ffffff...' });
  var KID_OOPS = kidFrame({ 3: '...kffffk...', 5: '....fkkf....' });
  var KID_JOY = kidFrame({ 3: '...kffffk...', 4: '...ffffff...', 5: '...fmmmmf...' });
  var KPAL = { h: P.ink, f: P.sand, k: P.ink, m: P.red, b: P.blue, w: P.paper, r: P.red, s: P.plum };

  function drawRoom(t) {
    game.draw.gradient(0, H, [[0, P.ink], [0.35, P.plum], [1, P.ink]]);
    var T = { x: FL.cx, y: FL.cy - FL.b }, L = { x: FL.cx - FL.a, y: FL.cy }, R = { x: FL.cx + FL.a, y: FL.cy }, B = { x: FL.cx, y: FL.cy + FL.b };
    // 奥の2枚の壁(左は掲示板、右は夕日の窓)
    for (var x = L.x; x < T.x; x += 6) {
      var ey = L.y - (x - L.x) * (FL.b / FL.a);
      game.draw.rect(x, ey - WALL_H, 6, WALL_H, P.sand);
      game.draw.rect(x, ey - 26, 6, 26, P.wood);
    }
    for (var x2 = T.x; x2 < R.x; x2 += 6) {
      var ey2 = T.y + (x2 - T.x) * (FL.b / FL.a);
      game.draw.rect(x2, ey2 - WALL_H, 6, WALL_H, P.wood);
      game.draw.rect(x2, ey2 - 26, 6, 26, P.plum);
      if (x2 > 940 && x2 < 1080) {
        game.draw.rect(x2, ey2 - 250, 6, 150, P.gold);
        game.draw.rect(x2, ey2 - 170, 6, 70, P.red, 0.55 + 0.15 * Math.sin(t * 0.8));
        if (x2 % 72 < 6) game.draw.rect(x2, ey2 - 250, 6, 150, P.paper);
      }
    }
    // 掲示板の紙(左壁)
    for (var p = 0; p < 3; p++) {
      for (var xx = 0; xx < 60; xx += 6) {
        var px = 80 + p * 130 + xx;
        var py = L.y - (px - L.x) * (FL.b / FL.a) - 220;
        game.draw.rect(px, py, 6, 70, p === 1 ? P.blue : P.paper);
      }
    }
    // 床(菱形グリッド)
    isoFill(FL.cx, FL.cy, FL.a, FL.b, P.wood);
    for (var i = 1; i < 8; i++) {
      var f = i / 8;
      game.draw.line(T.x + (R.x - T.x) * f, T.y + (R.y - T.y) * f, L.x + (B.x - L.x) * f, L.y + (B.y - L.y) * f, P.plum, 2);
      game.draw.line(T.x + (L.x - T.x) * f, T.y + (L.y - T.y) * f, R.x + (B.x - R.x) * f, R.y + (B.y - R.y) * f, P.plum, 2);
    }
    // 覆いをかけたドラムセット(奥)と譜面のケース
    isoOval(560, 930, 120, P.plum);
    isoBlock(560, 930, 90, 70, P.blue, P.plum, P.ink);
    isoBlock(180, 1080, 70, 60, P.sand, P.wood, P.plum);
  }

  function drawPage(t) {
    // 譜面台の楽譜(正面向き): 左に今の小節、右の小窓に次の小節
    game.draw.rect(PAGE_X + 10, PAGE_Y + 14, PAGE_W, PAGE_H, P.ink, 0.5);
    game.draw.rect(PAGE_X, PAGE_Y, PAGE_W, PAGE_H, P.paper);
    game.draw.rect(PAGE_X, PAGE_Y, PAGE_W, 10, P.sand);
    game.draw.line(PAGE_X + 750, PAGE_Y + 30, PAGE_X + 750, PAGE_Y + PAGE_H - 30, P.sand, 3);
    var sb = songT / SPB;
    var pageBar = Math.floor((sb + 0.5) / BEATS) - preBars;
    var startBeat = (preBars + pageBar) * BEATS;
    // 譜線(打楽器の1本線)
    game.draw.line(PAGE_X + 40, STAFF_Y, PAGE_X + 720, STAFF_Y, P.ink, 4);
    game.draw.line(PAGE_X + 40, STAFF_Y - 60, PAGE_X + 40, STAFF_Y + 60, P.ink, 4);
    game.draw.line(PAGE_X + 720, STAFF_Y - 60, PAGE_X + 720, STAFF_Y + 60, P.ink, 4);
    if (pageBar < 0) {
      // 数えの小節: 拍の数字だけ
      for (var c = 0; c < BEATS; c++) {
        var on = Math.floor(sb) === c && sb >= 0;
        game.draw.text('' + (c + 1), NOTE_X0 + c * SLOT, STAFF_Y, { size: on ? 96 : 64, color: on ? P.red : P.plum, bold: true });
      }
    } else if (pageBar < chart.length) {
      for (var k = 0; k < BEATS; k++) drawSymbol(startBeat + k, NOTE_X0 + k * SLOT, STAFF_Y, 1, t);
    }
    // 次の小節(小窓)
    var nb = pageBar + 1;
    if (nb >= 0 && nb < chart.length) {
      game.draw.line(PREV_X0 - 24, STAFF_Y, PREV_X0 + 3 * PREV_SLOT + 24, STAFF_Y, P.plum, 2);
      for (var q = 0; q < BEATS; q++) drawSymbol((preBars + nb) * BEATS + q, PREV_X0 + q * PREV_SLOT, STAFF_Y, 0.4, t);
    }
    // 進行の印(小節数)
    for (var m = 0; m < chart.length; m++) {
      var done = m < pageBar || over;
      game.draw.rect(PAGE_X + 60 + m * 40, PAGE_Y + 28, 26, 26, done ? P.blue : (m === pageBar ? P.gold : P.sand));
    }
    // カーソル(拍の頭で音符に重なる)
    if (pageBar >= -1 && pageBar < chart.length) {
      var cx = NOTE_X0 + (sb - startBeat) * SLOT;
      if (stopT > 0 && stopNote && stopNote.slot !== undefined) cx = NOTE_X0 + stopNote.slot * SLOT;
      if (cx > PAGE_X + 20 && cx < PAGE_X + 735) {
        game.draw.rect(cx - 4, PAGE_Y + 70, 8, PAGE_H - 110, P.red, 0.75);
        game.draw.rect(cx - 14, PAGE_Y + 64, 28, 12, P.red);
      }
    }
  }

  function drawSymbol(beat, x, y, sc, t) {
    var n = noteAt(beat);
    if (n) {
      var col = P.ink;
      if (n.res === 'perfect') col = P.gold; else if (n.res === 'good') col = P.blue; else if (n.res === 'miss') col = P.red;
      var big = 1;
      if (stopT > 0 && stopNote === n && sc === 1) { col = '#ffffff'; big = 1 + (1 - stopT / STOP_T) * 0.7; game.draw.circle(x, y, 70 * big, '#ffffff', 0.5); }
      var r = (n.accent ? 30 : 24) * sc * big;
      game.draw.line(x + r * 0.85, y, x + r * 0.85, y - 110 * sc * big, col, Math.max(2, 6 * sc));
      game.draw.circle(x, y, r, col);
      if (n.accent) {
        game.draw.line(x - 24 * sc, y - 150 * sc, x + 18 * sc, y - 136 * sc, P.red, 5 * sc);
        game.draw.line(x + 18 * sc, y - 136 * sc, x - 24 * sc, y - 122 * sc, P.red, 5 * sc);
      }
      // ずれの印(早い=左、遅い=右)
      if (n.res && !n.skipped && sc === 1) {
        var off = Math.max(-80, Math.min(80, n.d / SPB * SLOT * 2.5));
        game.draw.rect(x + off - 4, y + 44, 8, 50, col);
        game.draw.line(x, y + 70, x + off, y + 70, col, 3);
      }
      return;
    }
    var rs = restAt(beat);
    if (!rs) return;
    var warn = !rs.hit && songT > beat * SPB - 0.6 && songT < beat * SPB + 0.2 && Math.floor(t * 12) % 2 === 0;
    var rc = rs.hit ? P.red : (warn ? P.red : P.plum);
    if (stopT > 0 && stopNote === rs && sc === 1) { rc = '#ffffff'; game.draw.circle(x, y, 80, '#ffffff', 0.5); }
    var s = sc;
    game.draw.line(x - 10 * s, y - 60 * s, x + 14 * s, y - 30 * s, rc, 8 * s);
    game.draw.line(x + 14 * s, y - 30 * s, x - 12 * s, y, rc, 8 * s);
    game.draw.line(x - 12 * s, y, x + 14 * s, y + 26 * s, rc, 8 * s);
    game.draw.line(x + 14 * s, y + 26 * s, x - 6 * s, y + 52 * s, rc, 8 * s);
    if (rs.hit && sc === 1) {
      game.draw.line(x - 40, y - 40, x + 40, y + 40, P.red, 8);
      game.draw.line(x + 40, y - 40, x - 40, y + 40, P.red, 8);
    }
  }

  function drawMetronome(t) {
    // アンプの箱(等角)の上に正面向きのメトロノーム
    isoOval(MET_X, MET_Y + 120, 170, P.ink, 0.35);
    isoBlock(MET_X, MET_Y + 120, 140, 120, P.blue, P.plum, P.ink);
    var top = MET_Y - 330, base = MET_Y;
    for (var y = top; y < base; y += 6) {
      var k = (y - top) / (base - top);
      var hw = 30 + k * 90;
      game.draw.rect(MET_X - hw, y, hw * 2, 6, k < 0.08 ? P.sand : P.wood);
    }
    game.draw.rect(MET_X - 80, top + 40, 160, 250, P.sand);
    // 目盛り(中央が拍の頭)
    for (var g = -3; g <= 3; g++) {
      var ga = g * MET_AMP / 3;
      var gx = MET_X + Math.sin(ga) * 200, gy = base - 30 - Math.cos(ga) * 200;
      game.draw.line(MET_X + Math.sin(ga) * 180, base - 30 - Math.cos(ga) * 180, gx, gy, g === 0 ? P.red : P.plum, g === 0 ? 8 : 3);
    }
    var piv = { x: MET_X, y: base - 30 };
    // ずれの扇形(押した時の針の位置〜真ん中)
    if (wedge && wedge.t > 0) {
      var steps = 10;
      for (var s = 0; s <= steps; s++) {
        var a = wedge.ang * s / steps;
        game.draw.line(piv.x, piv.y, piv.x + Math.sin(a) * MET_ARM, piv.y - Math.cos(a) * MET_ARM, wedge.col, 7);
      }
    }
    var ang = state === S.PLAYING && readyT > 0 ? 0 : armAngle(songT);
    if (over && state !== S.ATTRACT) ang = 0;
    var tipx = piv.x + Math.sin(ang) * MET_ARM, tipy = piv.y - Math.cos(ang) * MET_ARM;
    game.draw.line(piv.x, piv.y, tipx, tipy, P.ink, 10);
    var wx = piv.x + Math.sin(ang) * MET_ARM * 0.62, wy = piv.y - Math.cos(ang) * MET_ARM * 0.62;
    game.draw.rect(wx - 22, wy - 16, 44, 32, P.gold);
    game.draw.circle(piv.x, piv.y, 14, P.ink);
    // 拍のランプ(1拍目は赤)
    var bIdx = Math.floor(songT / SPB);
    game.draw.circle(MET_X, top - 30, 26 + tickPulse * 14, bIdx % BEATS === 0 ? P.red : P.gold, 0.4 + tickPulse * 0.6);
  }

  function drawKid(t) {
    var spr = KID;
    if (state === S.RESULT || (over && state === S.PLAYING)) spr = won ? KID_JOY : KID_OOPS;
    else if (kidOops > 0) spr = KID_OOPS;
    else if (kidHit > 0) spr = KID_HIT;
    else if (Math.floor(t * 0.7) % 4 === 0 && (t * 0.7) % 1 < 0.12) spr = KID_BLINK;
    // 部室の小さな練習台と、生徒の影
    isoOval(KID_X + 130, KID_Y + 92, 110, P.ink, 0.3);
    game.draw.line(KID_X + 130, KID_Y + 30, KID_X + 130, KID_Y + 92, P.ink, 6);
    isoOval(KID_X + 130, KID_Y + 26, 70, P.plum);
    isoOval(KID_X + 130, KID_Y + 24, 46, padFlash > 0 ? padCol : P.ink);
    isoOval(KID_X, KID_Y + 110, 80, P.ink, 0.35);
    var bob = Math.round(tickPulse * 4);
    game.draw.sprite(spr, KPAL, KID_X, KID_Y + bob, 9, { anchor: 'center' });
    // スティック(打つと練習台へ下りる)
    var up = kidHit > 0 ? 0 : 1;
    game.draw.line(KID_X + 30, KID_Y + 10, KID_X + 110, KID_Y + 20 - up * 50, P.sand, 6);
    game.draw.line(KID_X + 40, KID_Y + 20, KID_X + 150, KID_Y + 24 - up * 30, P.sand, 6);
  }

  function drawPad(t) {
    // 親指ゾーン: 真上から(等角で)見た練習台。スティックの高さは影との距離
    isoOval(PAD_X, PAD_Y + 190, PAD_R - 40, P.ink, 0.3);
    game.draw.line(PAD_X - 120, PAD_Y + 80, PAD_X - 180, H - 10, P.plum, 10);
    game.draw.line(PAD_X + 120, PAD_Y + 80, PAD_X + 180, H - 10, P.plum, 10);
    game.draw.line(PAD_X, PAD_Y + 90, PAD_X, H - 10, P.plum, 10);
    var restWarn = false;
    for (var r = 0; r < rests.length; r++) {
      var rs = rests[r];
      if (!rs.hit && rs.beat >= preBars * BEATS && songT > rs.beat * SPB - 0.6 && songT < rs.beat * SPB + 0.2) restWarn = true;
    }
    var rim = restWarn && Math.floor(t * 12) % 2 === 0 ? P.red : P.sand;
    isoOval(PAD_X, PAD_Y + 18, PAD_R + 24, P.wood);
    isoOval(PAD_X, PAD_Y, PAD_R + 24, rim);
    isoOval(PAD_X, PAD_Y, PAD_R, P.plum);
    isoOval(PAD_X, PAD_Y, PAD_R * 0.45, padFlash > 0 ? padCol : P.ink, padFlash > 0 ? 0.6 + padFlash : 1);
    var beatGlow = tickPulse * 0.5;
    isoOval(PAD_X, PAD_Y, PAD_R * 0.2 + tickPulse * 30, P.gold, beatGlow);
    if (stopT > 0) isoOval(PAD_X, PAD_Y, PAD_R * (1 + (1 - stopT / STOP_T) * 0.15), '#ffffff', 0.4 * stopT / STOP_T);
    drawStick(PAD_X - 120, PAD_Y - 10, 40, H + 60, sticks.L);
    drawStick(PAD_X + 120, PAD_Y - 10, W - 40, H + 60, sticks.R);
  }

  function drawStick(gx, gy, hx, hy, lift) {
    var h = 20 + lift * 150;
    var tipY = gy - h;
    // 影(床=練習台の面)と先端の距離が高さ
    isoOval(gx, gy, 34 - lift * 12, P.ink, 0.55);
    game.draw.line(gx, gy, gx, tipY, P.gold, 2);
    game.draw.line(hx, hy, gx, tipY, P.ink, 34);
    game.draw.line(hx, hy, gx, tipY, P.sand, 22);
    game.draw.line(hx + (gx - hx) * 0.1, hy + (tipY - hy) * 0.1, gx, tipY, P.paper, 6);
    game.draw.circle(gx, tipY, 20, P.ink);
    game.draw.circle(gx, tipY, 14, P.paper);
  }

  function drawGapLabel() {
    if (!popGap || popGap.t <= 0) return;
    var rise = (1 - popGap.t) * 40;
    game.draw.text(popGap.s, MET_X + 4, MET_Y - 410 - rise + 4, { size: 54, color: P.ink, bold: true });
    game.draw.text(popGap.s, MET_X, MET_Y - 410 - rise, { size: 54, color: popGap.col, bold: true });
  }

  function hudFrame() {
    game.draw.rect(16, 14, W - 32, 206, P.ink);
    game.draw.rect(16, 14, W - 32, 8, P.sand);
    game.draw.rect(16, 212, W - 32, 8, P.wood);
  }

  function drawHud() {
    hudFrame();
    game.draw.text('SCORE ' + score, 48, 74, { size: 50, color: P.paper, bold: true, align: 'left' });
    game.draw.text('BEST ' + prevBest, 48, 150, { size: 34, color: P.gold, bold: true, align: 'left' });
    for (var m = 0; m < MISS_MAX; m++) {
      var mx = W - 80 - m * 64;
      game.draw.rect(mx - 22, 52, 44, 44, m < misses ? P.red : P.plum);
    }
    if (mult > 1) game.draw.text('x' + mult, W - 60, 150, { size: 56, color: P.gold, bold: true, align: 'right' });
    var p = Math.max(0, Math.min(1, songT / (totalBeats * SPB)));
    game.draw.rect(48, 190, (W - 96) * p, 12, P.blue);
  }

  function drawScene(t) {
    drawRoom(t);
    drawMetronome(t);
    drawKid(t);
    drawPage(t);
    drawPad(t);
    drawGapLabel();
  }

  function decay(dt) {
    if (stopT > 0) stopT -= dt;
    if (padFlash > 0) padFlash -= dt;
    if (kidHit > 0) kidHit -= dt;
    if (kidOops > 0) kidOops -= dt;
    if (tickPulse > 0) tickPulse = Math.max(0, tickPulse - dt * 4);
    if (wedge && wedge.t > 0) wedge.t -= dt;
    if (popGap && popGap.t > 0) popGap.t -= dt;
    sticks.L = Math.min(1, sticks.L + dt * 6);
    sticks.R = Math.min(1, sticks.R + dt * 6);
  }

  // ---- ATTRACT: 実ロジックの判定で ぴったり→早め→遅れ(MISS)→休符で待つ→ぴったり ----
  var demo = { t: 0, k: 0, hx: PAD_X + 60, hy: PAD_Y - 40, press: 0 };
  var DEMO_LEN = 2 * SPB + 8 * SPB + 1.0;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.k = 0; }
    advance(dt);
    while (demo.k < DEMO_HITS.length && songT >= DEMO_HITS[demo.k]) { strike(); demo.k++; demo.press = 0.14; }
    if (demo.press > 0) demo.press -= dt;
    var next = demo.k < DEMO_HITS.length ? DEMO_HITS[demo.k] - songT : 9;
    var aim = next < 0.35 ? 1 - next / 0.35 : 0;
    var tx = PAD_X + 40, ty = PAD_Y - 150 + aim * 110;
    if (demo.press > 0) ty = PAD_Y - 20;
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 14);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 18);
  }

  function scan() { for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, P.ink, 0.12); }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    decay(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 15 });
      hudFrame();
      var sway = Math.sin(t * 2.2) * 6;
      game.draw.text(TITLE, W / 2 + 5, 86 + sway + 5, { size: 92, color: P.wood, bold: true });
      game.draw.text(TITLE, W / 2, 86 + sway, { size: 92, color: P.gold, bold: true });
      game.draw.text('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 170, { size: 38, color: P.blue, bold: true });
      if (Math.floor(t * 2) % 2 === 0) game.draw.text('► 100円 投入 ◄', W / 2, 1430, { size: 50, color: P.gold, bold: true });
      else game.draw.text('TAP TO START', W / 2, 1430, { size: 46, color: P.paper, bold: true });
      scan();
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      game.draw.rect(90, 640, W - 180, 640, P.ink, 0.92);
      game.draw.rect(90, 640, W - 180, 10, won ? P.gold : P.red);
      game.draw.text(won ? 'CLEAR' : 'GAME OVER', W / 2, 730, { size: 96, color: won ? P.gold : P.red, bold: true });
      game.draw.text('SCORE ' + score, W / 2, 840, { size: 62, color: P.paper, bold: true });
      game.draw.text('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 920, { size: 36, color: P.sand, bold: true });
      if (gapN > 0) game.draw.text('±' + (gapSum / gapN).toFixed(3) + '秒', W / 2, 990, { size: 44, color: P.blue, bold: true });
      if (won && score > prevBest) game.draw.text('NEW RECORD', W / 2, 1070, { size: 60, color: P.gold, bold: true });
      else game.draw.text('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1070, { size: 44, color: P.gold, bold: true });
      if (!won) {
        var left = 0;
        for (var i = 0; i < notes.length; i++) if (!notes[i].res) left++;
        game.draw.text('あと' + Math.max(1, left) + '打', W / 2, 1160, { size: 60, color: P.red, bold: true });
      }
      if (Math.floor(t * 2) % 2 === 0) game.draw.text('TAP TO CONTINUE', W / 2, 1240, { size: 40, color: P.paper, bold: true });
      scan();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, avgGapSec: gapN ? +(gapSum / gapN).toFixed(3) : 0 };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { game.audio.play('se_tap', 0.4); lastBeat = -1; }
    } else {
      advance(dt);
    }

    drawScene(t);
    drawHud();
    if (readyT > 0) {
      var rtxt = readyT > 0.35 ? 'READY?' : 'GO!';
      game.draw.text(rtxt, W / 2 + 5, 1430 + 5, { size: 110, color: P.ink, bold: true });
      game.draw.text(rtxt, W / 2, 1430, { size: 110, color: P.gold, bold: true });
    }
    if (over && won) game.draw.text('FINISH', W / 2, 1430, { size: 100, color: P.gold, bold: true });
    scan();
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
