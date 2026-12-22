// K-X-0001v3-estuary-ferry-drum-call.js
// 渡し場の呼び太鼓 — 左手で拍の頭ごとに舟縁を叩いて刻み続け、右手は円相の時計に打たれた食い込む合図の時だけ太鼓の真ん中を打って、対岸の客を呼び集める
// 操作: 画面の左半分=舟縁(押した瞬間に叩く)、右半分=太鼓の真ん中(両手同時押し可)。上の円相が1小節で、竿の針が一周する。外側の四角の印(拍の頭)に針が重なる時に舟縁、内側の丸い印に重なる時に太鼓。丸い印は多くが拍の裏(次の拍へ食い込む8分)にあり、3-3-2で並ぶ小節もある。針が通り過ぎた所には次の小節の印が白抜きで先に出る。合図の0.6秒前には対岸の客が提灯を掲げる。拍の頭からのずれでPERFECT/GOOD。舟縁の叩き遅れ・叩き忘れ・拍の裏での舟縁、印の無い時の太鼓(拍の頭で打ってしまう等)・打ち逃しはMISS
// 終わり: 前奏1小節(舟縁だけ)+6小節(104BPM・28拍・約16秒、舟縁26回+太鼓16打)を通してMISS 5回以内ならCLEAR(判定点+連続ボーナス、桟橋に集まった客の数)。MISS 6回で客が帰ってしまいGAME OVER
// @mechanic: coop_2zone
// @theme: estuary_ferry_drum_call
// 世界観: 霧の朝の河口の渡し場で、渡し守が桟橋につないだ舟に座り、左手で舟縁を拍ごとに叩いて刻みながら右手で食い込む拍だけ呼び太鼓を打って、対岸に散らばる客を一人ずつ桟橋へ呼び集める
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・舟縁と太鼓それぞれの成功数・PERFECT/GOOD/MISS数・最大コンボ・集まった客の数
// スタイル: 1BIT INK
// @art-direction: water

(function (game) {
  var STYLE = { bg: ['#f2efe6', '#f2efe6'], main: ['#141414', '#f2efe6', '#141414'], accent: ['#141414', '#f2efe6'] };
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 1BIT INK: 墨と紙の2値だけ。中間の濃さは市松のディザ、遠近と力は線の太さで語る
  var INK = STYLE.main[0], PAPER = STYLE.bg[0];

  var TITLE = 'FERRY CALL';
  var BPM = 104;
  var SPB = 60 / BPM;              // 1拍 約0.577秒
  var E8 = SPB / 2;                // 8分
  var BAR = 4 * SPB;
  var BARS = 7;                    // 前奏1小節+6小節
  var RIM_FROM = 2;                // 舟縁は1小節目の3拍目から(GO直後の2拍は罰なし)
  // 太鼓の合図: [小節, 8分の位置(0=1拍目の頭、奇数=拍の裏)]
  var DRUM_SPEC = [[1, 7], [2, 3], [2, 7], [3, 0], [3, 3], [3, 6], [4, 3], [4, 5], [4, 7], [5, 1], [5, 3], [5, 6], [6, 0], [6, 3], [6, 5], [6, 7]];
  var TIME_LIMIT = 16.4;           // 28拍 = 16.15秒。放置でも READY 0.8 + 16.4 + 余韻 1.7 = 18.9秒で終わる
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, NEAR_W = 0.2;
  var MAX_MISS = 6;
  var HIT_STOP = 0.32;
  var CLK_X = 540, CLK_Y = 590, R_RING = 230, R_RIM = 300, R_DRUM = 140;
  var RIM_X = 270, RIM_Y = 1630, DRUM_X = 810, DRUM_Y = 1640;
  var MAN_X = 540, MAN_Y = 1250;

  // 伴奏(オリジナル): 太鼓の合図と同じ8分に旋律の頭を置いた節 + 表拍のベース
  var MEL = [
    ['A4', 'R', 'R', 'R', 'E5', 'R', 'R', 'R'],
    ['A4', 'R', 'C5', 'R', 'D5', 'R', 'R', 'E5'],
    ['R', 'R', 'D5', 'E5', 'R', 'C5', 'R', 'A4'],
    ['A4', 'R', 'R', 'C5', 'R', 'R', 'D5', 'R'],
    ['R', 'R', 'E5', 'G5', 'R', 'E5', 'R', 'D5'],
    ['C5', 'D5', 'R', 'E5', 'R', 'R', 'G5', 'R'],
    ['A5', 'R', 'R', 'G5', 'R', 'E5', 'R', 'A5']
  ];
  var BASS = [['A2', 'A2', 'E2', 'E2'], ['A2', 'A2', 'E2', 'G2'], ['F2', 'F2', 'C3', 'C3'], ['G2', 'G2', 'D3', 'D3'], ['A2', 'A2', 'E3', 'E3'], ['F2', 'F2', 'G2', 'G2'], ['A2', 'E2', 'A2', 'A2']];

  // ---- スプライト(2値) ----
  var MAN = [
    '.....kkkk.....', '...kkkkkkkk...', '.kkkkkkkkkkkk.', 'kkkkkkkkkkkkkk', '...pppppppp...', '...pkppppkp...', '...pppppppp...',
    '...ppkkkkpp...', '....pppppp....', '..kkkkkkkkkk..', '.kkkkpkkpkkkk.', 'kkkkkpkkpkkkkk', 'kkkkkkkkkkkkkk', '.kkkk....kkkk.'
  ];
  var MAN_SHOUT = MAN.slice(0, 7).concat(['....pkkkkp....']).concat(MAN.slice(8));
  var MAN_OOPS = MAN.slice(0, 5).concat(['...kkppppkk...', '...pppppppp...', '...pppkkppp...']).concat(MAN.slice(8));
  var MAN_PAL = { k: INK, p: PAPER };
  var ALL_INK = { k: INK, p: INK, '#': INK };
  var PERSON = ['.kkk.', '.kpk.', '.kkk.', 'kkkkk', '.kkk.', '.kkk.', '.k.k.', '.k.k.'];
  var PERSON_UP = ['k.kkk', 'kkkpk', '..kkk', '.kkkk', '.kkk.', '.kkk.', '.k.k.', '.k.k.'];
  var DITH = [
    '#.#.#.#.#.#.#.#.#.#.#.#.#.#.#.#.', '.#.#.#.#.#.#.#.#.#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#.#.#.#.#.#.#.#.#.', '.#.#.#.#.#.#.#.#.#.#.#.#.#.#.#.#'
  ];
  var DITH_L = ['#...#...#...#...#...#...#...#...', '................................', '..#...#...#...#...#...#...#...#.', '................................'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, rims, drums, drumAt, rimAt, firstDrumT, endT, running, songT, halfN, schedBar, readyT, beatPulse;
  var rimArm, drumArm, stopT, stopWhat, oopsT, judgeW, judgeT, judgeX, judgeY;
  var score, perfects, goods, misses, rimOk, drumOk, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  var DEMO_SPEC = [[0, 3], [0, 7], [1, 0], [1, 3], [1, 6]];
  var DEMO_TRAP = 3;               // デモはこの合図の前に拍の頭で太鼓を打ってしまう(MISS)→本当の食いで打ち直す

  function initGame(isDemo) {
    demoMode = !!isDemo;
    bars = demoMode ? 2 : BARS;
    rims = []; rimAt = {};
    for (var k = demoMode ? 0 : RIM_FROM; k < bars * 4; k++) { var r = { t: k * SPB, res: '', k: k }; rims.push(r); rimAt[k] = r; }
    var spec = demoMode ? DEMO_SPEC : DRUM_SPEC;
    drums = []; drumAt = {};
    for (var i = 0; i < spec.length; i++) {
      var d = { t: (spec[i][0] * 8 + spec[i][1]) * E8, res: '', b: spec[i][0], pos: spec[i][1], idx: i };
      drums.push(d); drumAt[spec[i][0] * 8 + spec[i][1]] = d;
    }
    firstDrumT = drums.length ? drums[0].t : 0;
    endT = bars * BAR;
    running = false; songT = 0; halfN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0;
    rimArm = 0; drumArm = 0; stopT = 0; stopWhat = 'rim'; oopsT = 0;
    judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = 1000;
    score = 0; perfects = 0; goods = 0; misses = 0; rimOk = 0; drumOk = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var m = MEL[b % MEL.length], mel = [], bass = [];
    for (var i = 0; i < 8; i++) mel.push([m[i], 0.5]);
    for (var j = 0; j < 4; j++) bass.push([BASS[b % BASS.length][j], 1]);
    game.audio.melody(mel, { tempo: BPM, wave: 'triangle', volume: 0.08, bass: bass, bassWave: 'triangle', bassVolume: 0.13 });
  }

  // ---- 拍クロック(1本だけ。8分で数える: 偶数=拍の頭)。ヒットストップ中も止めない ----
  function onHalf(h) {
    if (h % 2 === 0) beatPulse = 1;
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (halfN + 1) * E8) { halfN++; onHalf(halfN); }
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = x; judgeY = y; }

  function addHit(perfect, isDrum, x, y) {
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    var base = perfect ? 100 + combo * 5 : 50 + combo * 3;
    score += Math.round(base * (isDrum ? 1.5 : 1));
    say(perfect ? 'PERFECT' : 'GOOD', x, y - 230);
    game.fx.burst(x, y, { color: INK, count: perfect ? 10 : 6, speed: 260 });
    if (!demoMode && combo >= 16 && !comboMile) {
      comboMile = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup('16 COMBO', W / 2, 980, { color: INK, size: 80 });
    }
    if (!milestone && rimOk + drumOk >= Math.ceil((rims.length + drums.length) / 2)) {
      milestone = true;
      if (!demoMode) game.audio.play('se_milestone', 0.35);
      game.fx.popup((rimOk + drumOk) + ' / ' + (rims.length + drums.length), W / 2, 900, { color: INK, size: 66 });
    }
  }
  function addMiss(what, x, y) {
    misses++; combo = 0;
    stopT = HIT_STOP; stopWhat = what; oopsT = 0.6;
    say('MISS', x, y - 230);
    sfx(150, 0.16, { wave: 'sawtooth', volume: 0.07, slide: -60 });
  }

  // ---- 左手: 舟縁(拍の頭ごと) ----
  function hitRim() {
    if (!running || over) return 'none';
    rimArm = 0.15;
    sfx(820, 0.04, { wave: 'square', volume: 0.06 });
    sfx(410, 0.05, { wave: 'triangle', volume: 0.08 });
    var k = Math.round(songT / SPB), off = songT - k * SPB;
    var n = rimAt[k] || null;
    if (!n && rims.length && k * SPB < rims[0].t) return 'free';
    if (n && !n.res && Math.abs(off) <= GOOD_W) {
      n.res = 'ok'; rimOk++;
      addHit(Math.abs(off) <= PERFECT_W, false, RIM_X, RIM_Y);
      if (!demoMode) game.feedback.good(RIM_X, RIM_Y - 120, { text: null, color: INK, count: 4, volume: 0.1 });
      return 'ok';
    }
    if (n && !n.res && Math.abs(off) <= NEAR_W) n.res = 'miss';
    addMiss('rim', RIM_X, RIM_Y);
    return 'miss';
  }

  // ---- 右手: 太鼓の真ん中(食い込む合図の時だけ) ----
  function hitDrum() {
    if (!running || over) return 'none';
    drumArm = 0.15;
    sfx(92, 0.2, { wave: 'sine', volume: 0.22, slide: -30 });
    sfx(184, 0.05, { wave: 'triangle', volume: 0.06 });
    if (songT < firstDrumT - SPB) return 'free';
    var n = null, bd = 99;
    for (var i = 0; i < drums.length; i++) {
      if (drums[i].res) continue;
      var d = Math.abs(songT - drums[i].t);
      if (d < bd) { bd = d; n = drums[i]; }
    }
    if (n && bd <= GOOD_W) {
      n.res = 'ok'; drumOk++;
      addHit(bd <= PERFECT_W, true, DRUM_X, DRUM_Y);
      if (!demoMode) game.feedback.good(DRUM_X, DRUM_Y - 140, { text: null, color: INK, count: 6, volume: 0.12 });
      return 'ok';
    }
    if (n && bd <= NEAR_W) n.res = 'miss';
    addMiss('drum', DRUM_X, DRUM_Y);
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.7;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 60 + drumOk * 20;
      game.audio.play('se_success', 0.55);
      game.fx.flash(INK, 0.15);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(400, 1300), { color: i % 2 ? INK : PAPER, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (rimArm > 0) rimArm -= dt;
    if (drumArm > 0) drumArm -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var px = stopWhat === 'rim' ? RIM_X : DRUM_X, py = stopWhat === 'rim' ? RIM_Y : DRUM_Y;
        if (!demoMode) game.feedback.bad(px, py - 80, { text: null, shake: 8 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < rims.length; i++) {
      if (!rims[i].res && songT > rims[i].t + GOOD_W) { rims[i].res = 'miss'; addMiss('rim', RIM_X, RIM_Y); }
    }
    for (var j = 0; j < drums.length; j++) {
      if (!drums[j].res && songT > drums[j].t + GOOD_W) { drums[j].res = 'miss'; addMiss('drum', DRUM_X, DRUM_Y); }
    }
    if (!demoMode && songT >= endT + 0.15) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT + 0.6) finish(false);
  }

  // ---- 描画(墨と紙の2値) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, sz * 0.06), back = col === INK ? PAPER : INK;
    game.draw.text(str, x - o, y, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y - o, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function dither(x0, y0, w, h, art) {
    var tw = 32 * 4, th = 4 * 4;
    for (var y = y0; y < y0 + h; y += th) for (var x = x0; x < x0 + w; x += tw) game.draw.sprite(art, ALL_INK, x, y, 4, { anchor: 'topleft' });
  }
  function inkSprite(art, x, y, px, opts) {
    var o = Math.max(4, px * 0.4);
    game.draw.sprite(art, ALL_INK, x - o, y, px, opts);
    game.draw.sprite(art, ALL_INK, x + o, y, px, opts);
    game.draw.sprite(art, ALL_INK, x, y - o, px, opts);
    game.draw.sprite(art, ALL_INK, x, y + o, px, opts);
    game.draw.sprite(art, MAN_PAL, x, y, px, opts);
  }

  function drawLandscape() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, PAPER], [1, PAPER]]);
    // 霧の空(薄いディザ)と対岸の山並み(太い筆)
    dither(0, 236, W, 80, DITH_L);
    for (var m = 0; m < 9; m++) {
      var mx = m * 140 - 40;
      game.draw.line(mx, 960, mx + 70, 900 - (m % 3) * 22, INK, 8 - (m % 2) * 3);
      game.draw.line(mx + 70, 900 - (m % 3) * 22, mx + 140, 960, INK, 8 - (m % 2) * 3);
    }
    game.draw.rect(0, 958, W, 8, INK);
    // 対岸の客(合図の0.6秒前に提灯を掲げる)
    var nextDrum = null;
    for (var i = 0; i < drums.length; i++) if (!drums[i].res && drums[i].t - songT > 0 && drums[i].t - songT <= 0.6) { nextDrum = drums[i]; break; }
    var waiting = Math.max(0, drums.length - drumOk);
    for (var p = 0; p < Math.min(8, waiting); p++) {
      var px = 120 + p * 112, up = nextDrum && nextDrum.idx % 8 === p;
      game.draw.sprite(up ? PERSON_UP : PERSON, { k: INK, p: PAPER }, px, 925, 6, { anchor: 'center' });
      if (up) {
        game.draw.circle(px - 14, 868, 16 + beatPulse * 3, INK);
        game.draw.circle(px - 14, 868, 10, PAPER);
      }
    }
    // 川(ディザ)と流れる白い筋
    dither(0, 968, W, 200, DITH);
    for (var w = 0; w < 6; w++) {
      var wx = ((w * 230 + t * (50 + w * 8)) % 1300) - 140;
      game.draw.rect(wx, 1000 + w * 28, 160 - w * 12, 8, PAPER);
    }
    for (var reed = 0; reed < 22; reed++) {
      var rx = 8 + reed * 49;
      var ry = 974 + reed % 4 * 6;
      game.draw.line(rx, ry, rx + (reed % 2 ? 10 : -9), ry - 20 - reed % 3 * 7, INK, 3);
    }
    // 桟橋と集まった客
    game.draw.rect(0, 1168, W, 16, INK);
    game.draw.rect(0, 1184, W, 40, PAPER);
    game.draw.rect(0, 1224, W, 10, INK);
    for (var q = 0; q < 10; q++) game.draw.rect(30 + q * 110, 1184, 8, 40, INK);
    for (var g = 0; g < drumOk; g++) {
      var gx = 60 + (g % 8) * 38 + (g >= 8 ? 700 : 0), bob = (g + Math.floor(Math.max(0, songT) / SPB)) % 2 ? beatPulse * 6 : 0;
      game.draw.sprite(PERSON, { k: INK, p: PAPER }, gx, 1146 - bob, 4, { anchor: 'center' });
    }
  }

  function drawClock() {
    var t = game.time.elapsed;
    // 円相(筆の太さが変わる輪。右上に筆の切れ目)
    for (var a = 0; a < 72; a++) {
      var ang = -Math.PI / 2 + 0.22 + a / 72 * (Math.PI * 2 - 0.5);
      var th = 8 + 14 * Math.sin(a / 72 * Math.PI) + (a % 7 === 0 ? 3 : 0);
      game.draw.circle(CLK_X + Math.cos(ang) * R_RING, CLK_Y + Math.sin(ang) * R_RING, th, INK);
    }
    var cb = running && songT >= 0 ? Math.floor(songT / BAR) : 0;
    for (var i = 0; i < 8; i++) {
      var ang2 = -Math.PI / 2 + i / 8 * Math.PI * 2;
      var tp = (cb * 8 + i) * E8;
      var b = running && songT >= tp + GOOD_W ? cb + 1 : cb;
      var solid = b === cb;
      var cs = Math.cos(ang2), sn = Math.sin(ang2);
      // 外側: 舟縁の拍(四角)
      if (i % 2 === 0) {
        var rn = rimAt[b * 4 + i / 2];
        var rx = CLK_X + cs * R_RIM, ry = CLK_Y + sn * R_RIM;
        if (rn) {
          game.draw.rect(rx - 26, ry - 26, 52, 52, INK);
          if (!solid) game.draw.rect(rx - 16, ry - 16, 32, 32, PAPER);
        } else game.draw.rect(rx - 6, ry - 6, 12, 12, INK);
      }
      // 内側: 太鼓の合図(丸)
      var dn = drumAt[b * 8 + i];
      var dx = CLK_X + cs * R_DRUM, dy = CLK_Y + sn * R_DRUM;
      if (dn) {
        game.draw.circle(dx, dy, 38, INK);
        if (!solid) game.draw.circle(dx, dy, 26, PAPER);
        else game.draw.circle(dx, dy, 10, PAPER);
      } else if (i % 2 === 1) game.draw.circle(dx, dy, 5, INK);
    }
    // 竿の針(1小節で一周)
    var f = running && songT >= 0 ? (songT / BAR) % 1 : 0;
    var na = -Math.PI / 2 + f * Math.PI * 2;
    game.draw.line(CLK_X, CLK_Y, CLK_X + Math.cos(na) * (R_RIM + 40), CLK_Y + Math.sin(na) * (R_RIM + 40), INK, 14);
    game.draw.line(CLK_X, CLK_Y, CLK_X + Math.cos(na) * (R_RIM + 40), CLK_Y + Math.sin(na) * (R_RIM + 40), PAPER, 4);
    game.draw.circle(CLK_X, CLK_Y, 46 + beatPulse * 10, INK);
    game.draw.circle(CLK_X, CLK_Y, 30, PAPER);
    game.draw.circle(CLK_X, CLK_Y, 14 + beatPulse * 8, INK);
    if (!running) game.draw.circle(CLK_X, CLK_Y - R_RING, 18 + Math.sin(t * 4) * 4, INK);
  }

  function drawFerry() {
    var t = game.time.elapsed;
    // 舟(桟橋につないだ舳先)
    game.draw.rect(60, 1380, 960, 18, INK);
    game.draw.line(60, 1388, 0, 1300, INK, 18);
    game.draw.line(1020, 1388, 1080, 1300, INK, 18);
    for (var plank = 0; plank < 5; plank++) {
      var py = 1321 + plank * 12;
      game.draw.line(28 + plank * 8, py, W - 28 - plank * 8, py, INK, 3);
    }
    // 渡し守
    var bob = stopT > 0 ? 0 : beatPulse * 10 + Math.sin(t * 1.5) * 3;
    var art = oopsT > 0 ? MAN_OOPS : (rimArm > 0 || drumArm > 0) ? MAN_SHOUT : MAN;
    inkSprite(art, MAN_X, MAN_Y - bob, 15, { anchor: 'center' });
    // 左腕 → 舟縁、右腕 → 太鼓
    var shy = MAN_Y + 40 - bob;
    var lh = rimArm > 0 ? { x: RIM_X + 60, y: RIM_Y - 70 } : { x: RIM_X + 110, y: RIM_Y - 190 + Math.sin(t * 4) * 6 };
    var rh = drumArm > 0 ? { x: DRUM_X - 20, y: DRUM_Y - 60 } : { x: DRUM_X - 100, y: DRUM_Y - 220 + Math.sin(t * 4 + 1) * 6 };
    game.draw.line(MAN_X - 70, shy, lh.x, lh.y, INK, 26);
    game.draw.line(MAN_X + 70, shy, rh.x, rh.y, INK, 26);
    game.draw.circle(lh.x, lh.y, 20, INK);
    game.draw.circle(rh.x, rh.y, 20, INK);
    // 舟縁(左の厚い板)
    var hitR = stopT > 0 && stopWhat === 'rim', rimOn = rimArm > 0;
    var s = hitR ? 1.1 : 1;
    var pw = 440 * s, ph = 150 * s;
    game.draw.rect(RIM_X - pw / 2 - 8, RIM_Y - ph / 2 - 8, pw + 16, ph + 16, INK);
    game.draw.rect(RIM_X - pw / 2, RIM_Y - ph / 2, pw, ph, hitR || rimOn ? INK : PAPER);
    if (!hitR && !rimOn) for (var g = 0; g < 4; g++) game.draw.line(RIM_X - pw / 2 + 20, RIM_Y - 46 + g * 30, RIM_X + pw / 2 - 20 - g * 40, RIM_Y - 40 + g * 30, INK, 3 + g % 2 * 2);
    else game.draw.rect(RIM_X - pw / 2 + 20, RIM_Y - 10, pw - 40, 20, PAPER);
    // 舟縁の拍の輪(拍の頭で閉じる)
    if (running && songT >= (rims.length ? rims[0].t - SPB : 0)) {
      var u = ((songT / SPB) % 1 + 1) % 1, rr = 1 + (1 - u) * 0.35;
      for (var d = 0; d < 16; d++) {
        var dxp = RIM_X - pw / 2 * rr + (d / 15) * pw * rr;
        game.draw.rect(dxp - 6, RIM_Y - ph / 2 * rr - 24, 12, 12, INK);
        game.draw.rect(dxp - 6, RIM_Y + ph / 2 * rr + 12, 12, 12, INK);
      }
    }
    // 呼び太鼓(右)
    var hitD = stopT > 0 && stopWhat === 'drum', dOn = drumArm > 0;
    var dr = (hitD ? 190 : 165) + (dOn ? 8 : 0);
    game.draw.line(DRUM_X - 120, DRUM_Y + 120, DRUM_X - 160, DRUM_Y + 240, INK, 16);
    game.draw.line(DRUM_X + 120, DRUM_Y + 120, DRUM_X + 160, DRUM_Y + 240, INK, 16);
    game.draw.circle(DRUM_X, DRUM_Y, dr + 10, INK);
    game.draw.circle(DRUM_X, DRUM_Y, dr - 22, hitD || dOn ? INK : PAPER);
    for (var k = 0; k < 14; k++) {
      var ka = k / 14 * Math.PI * 2;
      game.draw.circle(DRUM_X + Math.cos(ka) * (dr - 6), DRUM_Y + Math.sin(ka) * (dr - 6), 6, PAPER);
    }
    game.draw.circle(DRUM_X, DRUM_Y, 46, hitD || dOn ? PAPER : INK);
    game.draw.circle(DRUM_X, DRUM_Y, 30, hitD || dOn ? INK : PAPER);
    // 次の合図への輪(打つ瞬間に真ん中へ閉じる)
    for (var j = 0; j < drums.length; j++) {
      var n = drums[j];
      if (n.res || n.t - songT > 0.6 || n.t - songT < -GOOD_W) continue;
      var kk = Math.max(0, (n.t - songT) / 0.6), rad = 46 + kk * 140;
      for (var z = 0; z < 18; z++) {
        var za = z / 18 * Math.PI * 2;
        game.draw.circle(DRUM_X + Math.cos(za) * rad, DRUM_Y + Math.sin(za) * rad, 7, hitD || dOn ? PAPER : INK);
      }
      break;
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, INK);
    game.draw.rect(0, 222, W, 4, PAPER);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 74, 50, PAPER, 'left');
    txt('BEST ' + prevBest, 40, 138, 32, PAPER, 'left');
    txt((rimOk + drumOk) + ' / ' + (rims.length + drums.length), W - 40, 74, 46, PAPER, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.circle(W - 56 - m * 46, 146, 16, PAPER);
      if (m >= MAX_MISS - misses) game.draw.circle(W - 56 - m * 46, 146, 10, INK);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 196, 34, PAPER);
  }

  function drawScene() {
    drawLandscape();
    drawClock();
    drawFerry();
    if (state === S.PLAYING && !over) {
      txt('□ 舟縁', RIM_X, H * 0.953, 38, INK);
      txt('○ 太鼓', DRUM_X, H * 0.953, 38, INK);
    }
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, judgeW === 'MISS' ? 70 : 60, INK);
  }

  // ---- ATTRACT: 左のゴーストが毎拍舟縁を叩き、右のゴーストが食いの合図で太鼓。1回だけ拍の頭で太鼓を打ってMISS ----
  var DEMO_LEN = 2 * BAR + 1.0;
  var demo = { t: 0, lp: 0, rp: 0, ri: 0, di: 0, trapDone: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.ri = 0; demo.di = 0; demo.lp = 0; demo.rp = 0; demo.trapDone = false; }
    var r = rims[demo.ri];
    if (r && songT >= r.t && !r.res) { hitRim(); demo.lp = 0.15; demo.ri++; }
    else if (r && r.res) demo.ri++;
    var d = drums[demo.di];
    if (d) {
      if (demo.di === DEMO_TRAP && !demo.trapDone && songT >= d.t - E8) { hitDrum(); demo.rp = 0.15; demo.trapDone = true; }
      if (songT >= d.t && !d.res) { hitDrum(); demo.rp = 0.15; demo.di++; }
      else if (d.res) demo.di++;
    }
    if (demo.lp > 0) demo.lp -= dt;
    if (demo.rp > 0) demo.rp -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var r = x < W / 2 ? hitRim() : hitDrum();
    if (r === 'free') game.fx.burst(x, y, { color: INK, count: 4, speed: 100 });
    else if (r === 'none') game.audio.tone(140, 0.04, { wave: 'square', volume: 0.03 });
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
      game.draw.hand(RIM_X + 40, RIM_Y + 30 + (demo.lp > 0 ? 0 : -26), { press: demo.lp > 0, scale: 14 });
      game.draw.hand(DRUM_X + 20, DRUM_Y + 30 + (demo.rp > 0 ? 0 : -26), { press: demo.rp > 0, scale: 14 });
      txt(TITLE, W / 2, 92 + Math.sin(t * 3) * 4, 96, PAPER);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, PAPER);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 46, INK);
      else txt('TAP TO START', W / 2, H * 0.975, 42, INK);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(72, H * 0.2 - 8, W - 144, H * 0.46 + 16, INK);
      game.draw.rect(84, H * 0.2 + 4, W - 168, H * 0.46 - 8, PAPER);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 106, INK);
      txt('SCORE ' + score, W / 2, H * 0.33, 62, INK);
      txt((rimOk + drumOk) + ' / ' + (rims.length + drums.length), W / 2, H * 0.385, 54, INK);
      txt(rimOk + ' / ' + rims.length + '   ' + drumOk + ' / ' + drums.length, W / 2, H * 0.43, 40, INK);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.47, 34, INK);
      txt(maxCombo + ' COMBO', W / 2, H * 0.51, 40, INK);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.565, 60, Math.floor(t * 6) % 2 ? INK : PAPER);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.565, 44, INK);
      if (!won) txt('あと' + Math.max(1, Math.ceil((endT - Math.max(0, songT)) / SPB)) + '拍', W / 2, H * 0.62, 52, INK);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, INK);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, rim: rimOk, rimTotal: rims.length, drum: drumOk, drumTotal: drums.length, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo, passengers: drumOk };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.1; halfN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, CLK_Y + 30, 120, INK);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, CLK_Y + 30, 106, INK);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
