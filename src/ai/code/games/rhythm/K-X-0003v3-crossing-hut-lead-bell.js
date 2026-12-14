// K-X-0003v3-crossing-hut-lead-bell.js
// 踏切番の先頭車の鐘 — 跳ねる拍で次々に踏切へ来る貨車のうち、拍の頭に来るランタン付きの先頭車にだけ鐘を打ち、間に来る黒い後続車には手を出さずに我慢する
// 操作: 画面のどこでも押すと鐘を打つ(押した瞬間で判定)。貨車は遠くから線路を近づき、踏切の白線に着く瞬間が音符。跳ねる8分(長・短)で、拍の頭には黄色いランタンの先頭車、拍の裏(跳ねた短い方)には黒い後続車が来る。先頭車が白線に着く拍の頭で打つとPERFECT/GOOD。打った鐘は揺れが収まる(次の拍の頭の少し前)まで打てず、その間に打つと鐘がガチャつきMISS。後続車・空き・遅れ・先頭車の見送りもMISS。拍の頭に来る後続車(長い編成の途中)は打たずに見送るとNICE。後続車は0.7秒前から赤い反射板が点滅。踏切の2つの灯が拍の頭で交互に点く
// 終わり: 112BPMの跳ねる拍で前奏1小節+6小節(約15秒、先頭車17両)をMISS3回以内で終えればCLEAR(判定点+連続+見送りボーナス)。MISS4回でGAME OVER
// @mechanic: cooldown_tap
// @theme: crossing_hut_lead_bell
// 世界観: 夕方の鉄道の踏切番小屋で、番人が跳ねる拍で次々に通る貨車を見張り、ランタンを掲げた先頭車が来る拍の頭だけ鐘を打って、間を走る後続車には手を出さずに待つ
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・鐘を合わせた先頭車の数・PERFECT/GOOD/MISS数・見送れた後続車の数・ガチャついた回数・最大連続
// スタイル: 2000s BILLBOARD 3D
// @art-direction: metal
var STYLE = { bg: ['#f4b26a', '#7a5a8c'], main: ['#5f8f4a', '#d97a2a', '#ffd84a'], accent: ['#3a3f4a', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s BILLBOARD 3D: 板のスプライトを距離で拡大縮小、真下に接地影、奥ほど色を霞ませる
  var SKY1 = STYLE.bg[0], SKY2 = STYLE.bg[1], FIELD = STYLE.main[0], RUST = STYLE.main[1], LAMP = STYLE.main[2];
  var DARK = STYLE.accent[0], WHITE = STYLE.accent[1];
  var HAZE = '#e8b98c', RED = '#e2403a', WOOD = '#9a6a42', INK = '#2a2230';

  var TITLE = 'LEAD BELL';
  var BPM = 112;
  var SPB = 60 / BPM;              // 1拍 約0.536秒
  var SWING = 2 / 3;               // 跳ねる8分: 拍の裏は2/3の位置
  var BAR = 4 * SPB;
  var BARS = 7;                    // 前奏1小節+6小節
  // 拍ごとの並び: L=頭に先頭車+裏に後続車 / l=頭に先頭車だけ / T=頭に後続車+裏に後続車(長い編成の途中) / -=空き
  var PATTERN = [
    ['-', '-', '-', '-'],
    ['L', 'L', 'l', '-'],
    ['L', 'l', 'L', 'T'],
    ['L', 'T', 'L', 'l'],
    ['l', 'L', 'T', 'T'],
    ['L', 'L', '-', 'L'],
    ['L', 'T', 'L', 'L']
  ];
  var DEMO_PATTERN = [['L', 'T', 'L', 'l'], ['L', 'L', 'T', 'l']];
  var DEMO_TRAP_LEAD = 2;          // デモは3両目の先頭車の直後(裏)にも打ってしまいガチャつく(MISS)
  var PERFECT_W = 0.04, GOOD_W = 0.09, NEAR_W = 0.13;
  var MAX_MISS = 4, HIT_STOP = 0.34, LEAD = 0.06, TELE = 0.7, AHEAD = 3.0;
  var TIME_LIMIT = 15.6;           // 7小節 = 15.0秒。放置でも READY 0.8 + 15.6 + 余韻 1.6 = 18秒で終わる
  var VPX = 430, VPY = Math.round(H * 0.28);          // 消失点
  var CRX = 620, CRY = Math.round(H * 0.672);         // 踏切の白線(判定位置)
  var BELL_X = 610, BELL_Y = Math.round(H * 0.84);    // 鐘

  // 伴奏(オリジナル): 跳ねる8分(長2/3・短1/3)の節 + 拍の頭のベース
  var MEL = [
    [['A4', 'C5'], ['E5', 'C5'], ['A4', 'C5'], ['E5', 'R']],
    [['A5', 'G5'], ['E5', 'D5'], ['C5', 'D5'], ['E5', 'R']],
    [['D5', 'F5'], ['A5', 'F5'], ['D5', 'F5'], ['A5', 'R']],
    [['E5', 'G#5'], ['B5', 'G#5'], ['E5', 'D5'], ['C5', 'B4']],
    [['A4', 'C5'], ['E5', 'A5'], ['G5', 'E5'], ['D5', 'R']],
    [['F5', 'A5'], ['C6', 'A5'], ['G5', 'E5'], ['D5', 'B4']],
    [['A5', 'E5'], ['C5', 'E5'], ['A4', 'R'], ['A5', 'R']]
  ];
  var BASS = [['A2', 'E3'], ['A2', 'E3'], ['D3', 'A3'], ['E2', 'B2'], ['A2', 'E3'], ['F2', 'C3'], ['A2', 'E3']];

  // ---- スプライト(板) ----
  var PAL = { Y: LAMP, W: WHITE, B: '#6a3a1e', O: RUST, K: INK, G: '#4a4f5c', D: DARK, R: RED, S: '#f0c49a', C: '#3d5a8a', N: '#c9b08a' };
  var LEAD_CAR = ['....YY....', '...YWWY...', '..BBBBBB..', 'BBBBBBBBBB', 'BOOOOOOOOB', 'BOOOOOOOOB', 'BOOWWWWOOB', 'BOOOOOOOOB', 'BBBBBBBBBB', '.KK....KK.'];
  var TAIL_CAR = ['GGGGGGGGGG', 'GDDDDDDDDG', 'GDDDDDDDDG', 'GRDDDDDDRG', 'GDDDDDDDDG', 'GGGGGGGGGG', '.KK....KK.'];
  var TAIL_CAR_BLINK = ['GGGGGGGGGG', 'GDDDDDDDDG', 'GDDDDDDDDG', 'RRDDDDDDRR', 'GDDDDDDDDG', 'GGGGGGGGGG', '.KK....KK.'];
  var KEEPER = [
    '...CCCCCC...', '..CCCCCCCC..', '.CCCCCCCCCC.', '...SSSSSS...', '..SSKSSKSS..', '..SSSSSSSS..', '...SSNNSS...',
    '....SSSS....', '.CCCCCCCCCC.', 'CCCCYCCCCCCC', 'SS.CCCCCC.SS', '...CCCCCC...', '...KK..KK...', '..KKK..KKK..'
  ];
  var KEEPER_PULL = KEEPER.slice(0, 8).concat(['SCCCCCCCCCCS', 'SCCCYCCCCCCS', '.CCCCCCCCCC.', '...CCCCCC...', '...KK..KK...', '..KKK..KKK..']);
  var KEEPER_OOPS = KEEPER.slice(0, 4).concat(['..KKSSSSKK..', '..SSSSSSSS..', '...SKKKKS...']).concat(KEEPER.slice(7));
  var HILL = ['....NNNN....', '..NNNNNNNN..', '.NNNNNNNNNN.', 'NNNNNNNNNNNN'];
  var TREE = ['.FFF.', 'FFFFF', 'FFFFF', '.FFF.', '..B..', '..B..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, cars, leadAt, leads, firstT, endT, running, songT, halfN, schedBar, readyT, beatPulse, headN, nextCar;
  var lockUntil, ringT, clankT, stopT, stopCar, oopsT, judgeW, judgeT;
  var score, perfects, goods, misses, rung, nices, clanks, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var pat = demoMode ? DEMO_PATTERN : PATTERN;
    bars = pat.length;
    cars = []; leadAt = {}; leads = [];
    for (var b = 0; b < pat.length; b++) {
      for (var k = 0; k < 4; k++) {
        var c = pat[b][k], hb = b * 4 + k, ht = hb * SPB;
        if (c === 'L' || c === 'l') {
          var car = { t: ht, lead: true, head: true, res: '', beat: hb, idx: cars.length, clacked: false };
          cars.push(car); leadAt[hb] = car; leads.push(car);
        } else if (c === 'T') {
          cars.push({ t: ht, lead: false, head: true, res: '', beat: hb, idx: cars.length, clacked: false });
        }
        if (c === 'L' || c === 'T') cars.push({ t: ht + SWING * SPB, lead: false, head: false, res: '', beat: hb, idx: cars.length, clacked: false });
      }
    }
    firstT = leads.length ? leads[0].t : 0;
    endT = bars * BAR;
    running = false; songT = 0; halfN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; headN = -1; nextCar = 0;
    lockUntil = -1; ringT = 0; clankT = 0; stopT = 0; stopCar = null; oopsT = 0; judgeW = ''; judgeT = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; rung = 0; nices = 0; clanks = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var m = MEL[b % MEL.length], mel = [], bass = [];
    for (var i = 0; i < 4; i++) { mel.push([m[i][0], SWING]); mel.push([m[i][1], 1 - SWING]); }
    var r = BASS[b % BASS.length];
    bass.push([r[0], 1]); bass.push([r[1], 1]); bass.push([r[0], 1]); bass.push([r[1], 1]);
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.05, bass: bass, bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本だけ。跳ねる8分: 拍の頭と2/3の位置)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) { headN++; beatPulse = 1; }
    // 貨車が白線を踏む音(跳ねる「タッ・カ」)
    while (nextCar < cars.length && songT >= cars[nextCar].t) {
      var c = cars[nextCar];
      if (!c.clacked) { c.clacked = true; sfx(c.head ? 180 : 240, 0.035, { wave: 'square', volume: c.head ? 0.05 : 0.035 }); }
      nextCar++;
    }
  }

  function say(word) { judgeW = word; judgeT = 0.42; }

  function addHit(c, perfect) {
    c.res = 'ok'; rung++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 100 + combo * 6 : 50 + combo * 3;
    say(perfect ? 'PERFECT' : 'GOOD');
    if (!demoMode) game.feedback.good(CRX, CRY - 160, { text: null, color: LAMP, count: perfect ? 12 : 7, volume: 0.2 });
    else game.fx.burst(CRX, CRY - 160, { color: LAMP, count: 8, speed: 220 });
    if (!milestone && rung >= Math.ceil(leads.length / 2)) {
      milestone = true;
      if (!demoMode) {
        game.audio.play('se_milestone', 0.4);
        game.fx.popup(rung + ' / ' + leads.length, W / 2, 520, { color: LAMP, size: 72 });
      }
    }
    if (!demoMode && combo >= 8 && !comboMile) {
      comboMile = true;
      game.fx.popup(combo + ' COMBO', W / 2, 430, { color: WHITE, size: 64 });
    }
  }
  function addMiss(c, what) {
    misses++; combo = 0;
    if (c) c.res = 'miss';
    stopT = HIT_STOP; stopCar = c; oopsT = 0.6;
    if (what === 'clank') clanks++;
    say('MISS');
    sfx(140, 0.18, { wave: 'sawtooth', volume: 0.07, slide: -60 });
  }

  // ---- 鐘を打つ(揺れている間=クールダウン中は打てない) ----
  function ring() {
    if (!running || over || (!demoMode && misses >= MAX_MISS)) return 'none';
    if (songT < lockUntil) {
      clankT = 0.3;
      sfx(320, 0.06, { wave: 'square', volume: 0.08 });
      sfx(210, 0.08, { wave: 'sawtooth', volume: 0.05 });
      if (songT < firstT - SPB) return 'free';
      addMiss(null, 'clank');
      return 'clank';
    }
    ringT = 0.35;
    sfx(1047, 0.42, { wave: 'triangle', volume: 0.1 });
    sfx(2794, 0.13, { wave: 'sine', volume: 0.05 });
    var k = Math.round(songT / SPB), off = songT - k * SPB;
    lockUntil = (k + 1) * SPB - GOOD_W;
    if (songT < firstT - SPB) return 'free';
    var c = leadAt[k];
    if (c && !c.res && Math.abs(off) <= GOOD_W) { addHit(c, Math.abs(off) <= PERFECT_W); return 'ok'; }
    if (c && !c.res && Math.abs(off) <= NEAR_W) { addMiss(c, 'late'); return 'miss'; }
    // 後続車・空きで打った
    var near = null;
    for (var i = 0; i < cars.length; i++) if (!cars[i].lead && !cars[i].res && Math.abs(cars[i].t - songT) <= NEAR_W) { near = cars[i]; break; }
    addMiss(near, 'stray');
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 80 + nices * 40;
      game.audio.play('se_success', 0.55);
      game.fx.flash(LAMP, 0.18);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 1400), { color: i % 2 ? LAMP : RUST, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (ringT > 0) ringT -= dt;
    if (clankT > 0) clankT -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(BELL_X, BELL_Y - 120, { text: null, shake: 9 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over || (!demoMode && misses >= MAX_MISS)) return;
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (c.res || songT <= c.t + NEAR_W) continue;
      if (c.lead) {
        addMiss(c, 'pass');
        if (!demoMode && misses >= MAX_MISS) break;
      } else if (c.head) {
        c.res = 'nice'; nices++; score += 40;
        say('NICE');
        sfx(1319, 0.06, { wave: 'triangle', volume: 0.06 });
      } else c.res = 'pass';
    }
    if (!demoMode && songT >= endT) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 奥行き: 白線までの残り時間 → 画面上の位置と大きさ ----
  function proj(tau) {
    var f = tau >= 0 ? 1 / (1 + tau * 1.15) : 1 + (-tau) * 2.2;
    return { x: VPX + (CRX - VPX) * f, y: VPY + (CRY - VPY) * f, f: f };
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.06)), back = INK;
    game.draw.text(str, x - o, y, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawLand() {
    var t = game.time.elapsed;
    if (game.draw.hasImage && game.draw.hasImage('scene')) {
      game.draw.image('scene', 0, 0, W, H);
    } else {
      game.draw.gradient(0, H, [[0, SKY2], [0.2, SKY1], [0.28, HAZE], [0.29, '#8fb070'], [0.75, FIELD], [1, '#3e5a30']]);
      game.draw.circle(860, 400, 70, '#ffe9b0', 0.9);
      // 遠景(板の丘と木。奥ほど小さく霞む)
      for (var h = 0; h < 5; h++) {
        var hx = 100 + h * 230 + Math.sin(t * 0.2 + h) * 4;
        game.draw.sprite(HILL, { N: '#9c8fa0' }, hx, VPY - 20, 18, { anchor: 'center', alpha: 0.8 });
      }
      for (var r = 0; r < 8; r++) {
        var d = (r % 4) / 4, f = 0.35 + d * 0.9, tx = r < 4 ? 120 + d * 40 - (1 - f) * 20 : 900 + d * 60, ty = VPY + 60 + f * 380;
        var sw = Math.sin(t * 1.5 + r) * 3 * f;
        game.draw.rect(tx - 46 * f, ty + 40 * f, 92 * f, 14 * f, INK, 0.25);
        game.draw.sprite(TREE, { F: f < 0.6 ? '#7d9a6c' : '#4e7a3c', B: WOOD }, tx + sw, ty, 18 * f, { anchor: 'center' });
      }
    }
    // 線路(消失点へ収束するレールと枕木)
    for (var s = 0; s < 14; s++) {
      var pr = proj(s * 0.25), wdt = 150 * pr.f;
      game.draw.rect(pr.x - wdt, pr.y - 5 * pr.f, wdt * 2, 10 * pr.f + 2, WOOD);
    }
    var near = proj(-0.08);
    game.draw.line(VPX - 3, VPY, near.x - 120 * near.f, near.y, '#5a5560', 8);
    game.draw.line(VPX + 3, VPY, near.x + 120 * near.f, near.y, '#5a5560', 8);
    // 踏切の道と白線
    game.draw.rect(0, CRY - 34, W, 80, '#7a7380');
    game.draw.rect(0, CRY - 34, W, 6, '#a39cab');
    for (var board = 0; board < 8; board++) {
      game.draw.rect(CRX - 144 + board * 36, CRY - 28, 33, 67, board % 2 ? '#80644f' : '#9c7c60');
    }
    game.draw.rect(CRX - 121, CRY - 33, 9, 78, '#d4c7b5');
    game.draw.rect(CRX + 116, CRY - 33, 9, 78, '#d4c7b5');
    game.draw.rect(CRX - 150, CRY - 6, 300, 12, WHITE, 0.9);
    // 踏切の警報灯(拍の頭で左右交互)
    var leftOn = running && headN >= 0 && headN % 2 === 0, rightOn = running && headN >= 0 && headN % 2 === 1;
    var px = 900, py = CRY - 330;
    game.draw.rect(px - 10, py, 20, 330, '#e8e8e8');
    game.draw.rect(px - 90, py + 20, 180, 70, INK);
    game.draw.circle(px - 50, py + 55, 30, leftOn ? RED : '#5a2a2a');
    game.draw.circle(px + 50, py + 55, 30, rightOn ? RED : '#5a2a2a');
    if (leftOn) game.draw.circle(px - 50, py + 55, 48, RED, 0.25 * (0.4 + beatPulse));
    if (rightOn) game.draw.circle(px + 50, py + 55, 48, RED, 0.25 * (0.4 + beatPulse));
    game.draw.rect(px - 80, py + 110, 160, 26, '#f4f4f4');
    for (var z = 0; z < 4; z++) game.draw.rect(px - 76 + z * 40, py + 110, 20, 26, INK);
  }

  function drawCars() {
    // 奥から手前へ(遠いものを先に)
    for (var i = cars.length - 1; i >= 0; i--) {
      var c = cars[i], tau = c.t - songT;
      if (tau > AHEAD || tau < -0.3) continue;
      var isStop = stopT > 0 && stopCar === c;
      var pr = isStop ? proj(0) : proj(tau);
      var px = 26 * pr.f * (isStop ? 1.15 : 1);
      var alpha = tau < 0 && !isStop ? Math.max(0, 1 + tau / 0.3) : 1;
      // 接地影
      game.draw.rect(pr.x - 5.5 * px, pr.y - px * 0.6, 11 * px, px * 1.2, INK, 0.3 * alpha);
      var art, pal = PAL;
      if (c.lead) art = LEAD_CAR;
      else art = tau < TELE && tau > -0.1 && Math.floor(game.time.elapsed * 10) % 2 === 0 ? TAIL_CAR_BLINK : TAIL_CAR;
      if (isStop) pal = { Y: WHITE, W: WHITE, B: WHITE, O: WHITE, K: WHITE, G: WHITE, D: WHITE, R: WHITE };
      var hgt = art.length * px;
      game.draw.sprite(art, pal, pr.x, pr.y - hgt / 2, px, { anchor: 'center', alpha: alpha });
      // 奥ほど霞む
      if (pr.f < 1) game.draw.rect(pr.x - 5 * px, pr.y - hgt, 10 * px, hgt, HAZE, (1 - pr.f) * 0.55 * alpha);
      if (c.lead && !c.res && tau >= 0 && tau < 0.6) game.draw.circle(pr.x, pr.y - hgt - 6 * px, (1.4 + (1 - tau / 0.6)) * px, LAMP, 0.35);
      if (c.res === 'ok' && tau < 0) game.draw.circle(pr.x, pr.y - hgt, 4 * px, LAMP, 0.4 * alpha);
    }
  }

  function drawPorch() {
    var t = game.time.elapsed;
    game.draw.gradient(Math.round(H * 0.74), H, [[0, '#b07a4a'], [1, '#6e4628']]);
    for (var p = 0; p < 7; p++) game.draw.line(0, 1440 + p * 70, W, 1440 + p * 70, '#5a3a22', 4);
    // 小屋の柱と軒
    game.draw.rect(0, 1400, W, 40, '#5a3a22');
    game.draw.rect(40, 1440, 40, 480, '#5a3a22');
    game.draw.rect(W - 80, 1440, 40, 480, '#5a3a22');
    // 鐘(打つと揺れる。揺れている間=打てない時は赤い点の輪が減っていく)
    var cool = Math.max(0, lockUntil - songT);
    var coolMax = SPB;
    var swing = cool > 0 ? Math.sin(t * 28) * 18 * Math.min(1, cool / 0.3) : 0;
    if (clankT > 0) swing += Math.sin(t * 60) * 14;
    var bx = BELL_X + swing, by = BELL_Y;
    var ready = cool <= 0;
    game.draw.line(BELL_X, 1440, bx, by - 110, INK, 10);
    game.draw.circle(bx, by + 37, 133, INK, 0.24);
    game.draw.circle(bx, by - 33, 73, '#856133');
    for (var band = 0; band < 12; band++) {
      var radius = 68 + Math.pow(band / 11, 2) * 57;
      var y = by - 35 + band * 9;
      game.draw.rect(bx - radius, y, radius * 2, 10, '#946031');
      game.draw.rect(bx - radius * 0.64, y, radius * 1.03, 10, ready ? '#efba61' : '#bd8e43');
      game.draw.rect(bx - radius * 0.53, y, radius * 0.25, 10, '#ffe4a3');
    }
    game.draw.rect(bx - 131, by + 68, 262, 20, '#ffd17e');
    game.draw.rect(bx - 117, by + 87, 234, 15, '#563720');
    game.draw.circle(bx, by + 106, 23, INK);
    if (ringT > 0 && clankT <= 0) {
      game.draw.circle(bx, by + 20, 147 + (0.35 - ringT) * 155, LAMP, ringT * 0.55);
    }
    if (clankT > 0) game.draw.circle(bx, by - 10, 120, RED, 0.35);
    if (stopT > 0 && !stopCar) {
      // ヒットストップ: ガチャついた・空振りの鐘を白く光らせて大きく見せる
      game.draw.circle(bx, by - 10, 126, WHITE);
      game.draw.rect(bx - 146, by + 60, 292, 46, WHITE);
    }
    // 揺れの残り(クールダウン)を点の輪で
    for (var d = 0; d < 12; d++) {
      var on = cool > 0 && d < Math.ceil(12 * cool / coolMax);
      var a = -Math.PI / 2 + d / 12 * Math.PI * 2;
      game.draw.circle(BELL_X + Math.cos(a) * 170, by + Math.sin(a) * 170, on ? 14 : 8, on ? RED : WHITE, on ? 0.9 : 0.5);
    }
    // 番人
    var bob = beatPulse * 6 + Math.sin(t * 2) * 3;
    var art = oopsT > 0 ? KEEPER_OOPS : ringT > 0.2 ? KEEPER_PULL : KEEPER;
    game.draw.rect(170, 1830, 200, 20, INK, 0.3);
    game.draw.sprite(art, PAL, 270, 1740 - bob, 12, { anchor: 'center' });
    game.draw.line(330, 1690 - bob, BELL_X - 80, BELL_Y - 40, '#d8c8a0', 6);
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, INK);
    game.draw.rect(0, 222, W, 8, RUST);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 46, WHITE, 'left');
    txt('BEST ' + prevBest, 40, 124, 30, LAMP, 'left');
    txt(rung + ' / ' + leads.length, W - 40, 70, 46, LAMP, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 50;
      game.draw.circle(mx, 128, 17, m < MAX_MISS - misses ? LAMP : RED);
    }
    txt('先頭車が白線を踏んだらタップ', W / 2, 177, 42, WHITE);
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 69, 32, LAMP);
  }

  function drawScene() {
    drawLand();
    drawCars();
    var lead = leadAt[Math.round(songT / SPB)];
    if (running && !over && lead && !lead.res && Math.abs(songT - lead.t) <= GOOD_W) {
      game.draw.rect(CRX - 181, CRY - 8, 58, 16, LAMP);
      game.draw.rect(CRX + 123, CRY - 8, 58, 16, LAMP);
    }
    drawPorch();
    if (judgeT > 0) txt(judgeW, CRX, CRY - 420, judgeW === 'MISS' ? 76 : 62, judgeW === 'MISS' ? RED : (judgeW === 'NICE' ? WHITE : LAMP));
  }

  // ---- ATTRACT: ゴーストが先頭車の拍の頭で鐘を打ち、後続車は見送る。1回だけ揺れている間に打ってガチャつく(MISS) ----
  var DEMO_LEN = 2 * BAR + 0.9;
  var demo = { t: 0, i: 0, press: 0, trapDone: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.press = 0; demo.trapDone = false; }
    var c = leads[demo.i];
    if (c) {
      if (songT >= c.t && !c.res) { ring(); demo.press = 0.14; }
      if (c.res) {
        if (demo.i === DEMO_TRAP_LEAD && !demo.trapDone) {
          if (songT >= c.t + SWING * SPB) { ring(); demo.press = 0.14; demo.trapDone = true; demo.i++; }
        } else demo.i++;
      }
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < 230) { game.audio.tone(150, 0.03, { wave: 'square', volume: 0.03 }); return; }
    ring();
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
      game.draw.hand(BELL_X + 60, BELL_Y + 40 + (demo.press > 0 ? 0 : -28), { press: demo.press > 0, scale: 16 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 92, LAMP);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 182, 38, WHITE);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 50, 46, LAMP);
      else txt('TAP TO START', W / 2, H - 50, 42, WHITE);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(72, 290, W - 144, 900, INK, 0.92);
      game.draw.rect(84, 302, W - 168, 876, '#3a3040');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? LAMP : RED);
      txt('SCORE ' + score, W / 2, 530, 62, WHITE);
      txt(rung + ' / ' + leads.length, W / 2, 630, 56, LAMP);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, WHITE);
      game.draw.sprite(TAIL_CAR, PAL, W / 2 - 150, 810, 6, { anchor: 'center' });
      txt('' + nices, W / 2 - 80, 812, 44, WHITE, 'left');
      game.draw.circle(W / 2 + 110, 810, 26, RED);
      txt('' + clanks, W / 2 + 160, 812, 44, WHITE, 'left');
      txt(maxCombo + ' COMBO', W / 2, 900, 42, LAMP);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, 1000, 62, Math.floor(t * 6) % 2 ? LAMP : RUST);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1000, 46, LAMP);
      if (!won) {
        var left = 0;
        for (var i = 0; i < leads.length; i++) if (!leads[i].res) left++;
        txt('あと' + Math.max(1, left) + '両', W / 2, 1100, 52, WHITE);
      }
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 50, 40, WHITE);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, rung: rung, leads: leads.length, perfect: perfects, good: goods, misses: misses, patienceNice: nices, clanks: clanks, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; halfN = -1; headN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 460, 120, LAMP);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 460, 104, won ? LAMP : RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
