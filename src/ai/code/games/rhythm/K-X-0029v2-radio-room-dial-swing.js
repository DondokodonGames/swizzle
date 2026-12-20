// K-X-0029v2-radio-room-dial-swing.js
// 送信室のつまみ振り — 三拍子の1小節で周波数のつまみを左の止めから右の止めまで振り切り、拍ごとの目盛りを遅れず通す。後半は振り子の曲線(端でゆっくり・真ん中で速く)に変わる
// 操作: 下の画面の大きなつまみに指を置き、離さずに円弧を描いて回す(指の回した角度だけ針が回る。左右に止めがあり一回転はしない)。上の画面の観測窓に、これから通る道筋(時間は上から下へ流れる)と拍の線が見える。曲線の区間は1小節(3拍)で反対側の止めまで振り、2拍目・3拍目の目盛りを通る瞬間と、次の1拍目に止めへ着く瞬間が拍の頭に合えばPERFECT/GOOD。早すぎ・遅すぎはMISS。まっすぐ縦の区間は止めで手を止めて待つ(動かすと雑音でMISS。0.6秒前に止めのランプが赤く点滅+二回の予告音)。前半は等速(目盛り±40)、待ちの小節で目盛りが±60へ滑り、後半は振り子の速さ(端で遅く真ん中で速い)。薄い影の針は5小節目で薄れ、6小節目で消える
// 終わり: 108BPM・3拍子の前奏1小節+7小節(24拍・約13秒・目盛り15+待ち2)を通してMISS 3回以内ならCLEAR(判定の点+連続)。MISS 4回でGAME OVER
// @mechanic: rotate_gesture
// @theme: radio_room_dial_swing
// 世界観: 古い無線局の送信室で、ヘッドホンの通信士が周波数のつまみを三拍子の速さで左右の止めのあいだに振り、観測窓の道筋どおりに拍ごとの目盛りへ合わせて夜の放送の波を整える
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・最大連続・PERFECT率
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: water
var STYLE = { bg: ['#fdf0f4', '#e6f0fb'], main: ['#a8d8c8', '#f7b9c4', '#b9c8f0'], accent: ['#7a6a8a', '#ffffff'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: 白縁の丸い形。上の画面=情報(部屋と観測窓)、下の画面=遊び(つまみ)
  var C = {
    cream: STYLE.bg[0], sky: STYLE.bg[1], mint: STYLE.main[0], pink: STYLE.main[1], lav: STYLE.main[2],
    ink: STYLE.accent[0], white: STYLE.accent[1],
    butter: '#ffe39a', coral: '#f28c8c', deep: '#2f4a56', mintDark: '#5fa894', night: '#8494c9'
  };

  var TITLE = 'DIAL SWING';
  var BPM = 108;
  var SPB = 60 / BPM;
  var BAR = 3;
  var STOP = 120;
  var STOP_TOL = 3; // Endpoints can fall between consecutive input frames.
  var PERFECT_W = 0.07, GOOD_W = 0.15;
  var HOLD_TOL = 24;
  var MISS_MAX = 4;
  var STOP_T = 0.36;

  // 小節の並び(前奏=待ち)。lin=等速(目盛り±40) / cos=振り子(目盛り±60)
  var PLAN = [
    { k: 'lead' },
    { k: 'sweep', dir: 1, shape: 'lin', guide: 1 },
    { k: 'sweep', dir: -1, shape: 'lin', guide: 1 },
    { k: 'hold', morph: true },
    { k: 'sweep', dir: 1, shape: 'cos', guide: 1 },
    { k: 'sweep', dir: -1, shape: 'cos', guide: 0.45 },
    { k: 'sweep', dir: 1, shape: 'cos', guide: 0 },
    { k: 'hold' }
  ];
  var DEMO_PLAN = [
    { k: 'lead' },
    { k: 'sweep', dir: 1, shape: 'lin', guide: 1 },
    { k: 'sweep', dir: -1, shape: 'lin', guide: 1 },
    { k: 'hold' }
  ];

  // 伴奏(オリジナルのワルツ): 1拍目にベース、2・3拍目に和音の刻み
  var TUNE = [
    [['F4', 1], ['A4', 1], ['C5', 1]], [['D5', 1.5], ['C5', 0.5], ['A4', 1]],
    [['Bb4', 1], ['G4', 1], ['E4', 1]], [['F4', 2], ['C5', 1]],
    [['A4', 1], ['C5', 1], ['F5', 1]], [['E5', 1.5], ['D5', 0.5], ['C5', 1]],
    [['D5', 1], ['Bb4', 1], ['G4', 1]], [['F5', 2], ['R', 1]]
  ];
  var OOM = [['F2', 'A3', 'C4'], ['D2', 'F3', 'A3'], ['G2', 'Bb3', 'D4'], ['C2', 'E3', 'G3'],
    ['F2', 'A3', 'C4'], ['C2', 'E3', 'G3'], ['G2', 'Bb3', 'D4'], ['F2', 'A3', 'C4']];

  // ---- 配置 ----
  var TOP = { x: 36, y: 24, w: 1008, h: 966 };
  var HUD_Y1 = Math.round(H * 0.043), HUD_Y2 = Math.round(H * 0.078), HUD_BAR = Math.round(H * 0.102);
  var BOT = { x: 36, y: 1058, w: 1008, h: 838 };
  var SCOPE = { x: 84, y: Math.round(H * 0.282), w: 912, h: 420 };
  var NOW_Y = Math.round(H * 0.47);
  var PX_BEAT = 96;
  var KX = 540, KY = Math.round(H * 0.8);
  var KNOB_R = 220, RING_R = 300;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var soundOn = false;

  var demoMode, plan, events, holds, songT, beatN, barCued, readyT, totalBeats;
  var dial, prevDial, grab, lastFA, clickAcc, trail;
  var score, perfects, goods, misses, combo, maxCombo, over, won, outroT, prevBest, halfDone, morphChimed;
  var stopT, flashPeg, beatGlow, opNod, opFlinch, telegraphT;

  function angToX(a) { return KX + a / STOP * 400; }

  function shapeAt(sh, dir, tau) {
    if (sh === 'cos') return -dir * STOP * Math.cos(Math.PI * tau / 3);
    return -dir * STOP + dir * 80 * tau;
  }

  function buildSong(pl) {
    var ev = [], hd = [];
    for (var i = 0; i < pl.length; i++) {
      var b = pl[i];
      if (b.k === 'sweep') {
        for (var k = 1; k <= 3; k++) {
          ev.push({ beat: i * BAR + k, ang: shapeAt(b.shape, b.dir, k), dir: b.dir, stop: k === 3, res: '', bar: i });
        }
      } else if (b.k === 'hold') {
        hd.push({ bar: i, beat: i * BAR, res: '' });
      }
    }
    events = ev; holds = hd;
  }

  // 小節ごとの止めの側(前奏は左)
  function sideOfBar(i) {
    var side = -1;
    for (var j = 0; j <= i && j < plan.length; j++) if (plan[j].k === 'sweep') side = plan[j].dir;
    if (i < plan.length && plan[i].k === 'sweep') side = -plan[i].dir;
    return side;
  }

  function idealAt(t) {
    var bt = t / SPB;
    var i = Math.floor(bt / BAR);
    if (i < 0) return -STOP;
    if (i >= plan.length) return sideOfBar(plan.length - 1) * STOP;
    var b = plan[i];
    if (b.k === 'sweep') return shapeAt(b.shape, b.dir, bt - i * BAR);
    return sideOfBar(i) * STOP;
  }

  function guideAt(t) {
    var i = Math.floor(t / SPB / BAR);
    if (i < 0 || i >= plan.length) return 1;
    var g = plan[i].guide;
    if (g === undefined) {
      for (var j = i + 1; j < plan.length; j++) if (plan[j].guide !== undefined) return plan[j].guide;
      return 0;
    }
    return g;
  }

  function tickSpread(t) {
    // 目盛りの位置: 前半±40 → 待ちの小節で±60へ滑る
    var bt = t / SPB;
    for (var i = 0; i < plan.length; i++) {
      if (plan[i].morph) {
        var s = i * BAR, e = s + BAR;
        if (bt < s) return 40;
        if (bt > e) return 60;
        return 40 + 20 * (bt - s) / BAR;
      }
    }
    return plan[1] && plan[1].shape === 'cos' ? 60 : 40;
  }

  function initGame(demo) {
    demoMode = !!demo;
    plan = demo ? DEMO_PLAN : PLAN;
    buildSong(plan);
    totalBeats = plan.length * BAR;
    songT = demo ? -0.6 : 0;
    beatN = Math.floor(songT / SPB);
    barCued = -1;
    readyT = demo ? 0 : 0.8;
    dial = -STOP; prevDial = -STOP; grab = null; lastFA = 0; clickAcc = 0; trail = [];
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; halfDone = false; morphChimed = false;
    stopT = 0; flashPeg = 0; beatGlow = 0; opNod = 0; opFlinch = 0; telegraphT = 0;
  }

  function lvl(v) { return demoMode ? v * 0.4 : v; }
  function blip(f, d, o) { if (soundOn) game.audio.tone(f, d, o); }

  // ---- 拍クロック(1本)と伴奏 ----
  function cueBar(i) {
    if (!soundOn || i >= plan.length) return;
    var chord = OOM[i % OOM.length];
    var bass = [[chord[0], 1], [chord[1], 1], [chord[2], 1]];
    if (plan[i].k === 'lead') {
      game.audio.melody([['R', 3]], { tempo: BPM, volume: 0.001, bass: bass, bassWave: 'triangle', bassVolume: lvl(0.08) });
      return;
    }
    game.audio.melody(TUNE[i % TUNE.length], { tempo: BPM, wave: 'triangle', volume: lvl(0.07), bass: bass, bassWave: 'sine', bassVolume: lvl(0.1) });
  }

  function onBeat(n) {
    if (n < 0 || n >= totalBeats) return;
    beatGlow = 1;
    opNod = 0.18;
    var one = n % BAR === 0;
    blip(one ? 988 : 740, 0.04, { wave: 'sine', volume: lvl(one ? 0.09 : 0.05) });
  }

  function runClock(dt) {
    songT += dt;
    while (beatN < Math.floor(songT / SPB)) { beatN++; onBeat(beatN); }
    var nb = Math.floor((songT + 0.06) / (SPB * BAR));
    if (nb > barCued && songT + 0.06 >= 0) { barCued = nb; cueBar(nb); }
    // 待ちの小節の予告(0.6秒前): 止めのランプ点滅 + 二回の予告音
    for (var h = 0; h < holds.length; h++) {
      var hd = holds[h];
      if (!hd.warned && songT >= hd.beat * SPB - 0.6) {
        hd.warned = true; telegraphT = 0.6 + BAR * SPB;
        if (soundOn) game.audio.melody([['C6', 0.2], ['R', 0.2], ['C6', 0.2]], { tempo: BPM, wave: 'square', volume: lvl(0.04) });
      }
      if (plan[hd.bar].morph && !morphChimed && songT >= hd.beat * SPB) {
        morphChimed = true;
        if (soundOn && !demoMode) game.audio.play('se_powerup', 0.4);
      }
    }
  }

  // ---- 判定: 目盛りを通った時刻 / 止めに着いた時刻 を拍の頭と比べる ----
  function judgeStep(dt) {
    var cur = dial, prv = prevDial;
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.res) continue;
      var bt = e.beat * SPB;
      if (songT < bt - SPB) break;
      var crossed = false, tc = songT;
      if (e.stop) {
        crossed = e.dir > 0 ? cur >= STOP - STOP_TOL : cur <= -STOP + STOP_TOL;
      } else if (e.dir > 0 ? (prv < e.ang && cur >= e.ang) : (prv > e.ang && cur <= e.ang)) {
        crossed = true;
        var span = cur - prv;
        tc = songT - dt * (span !== 0 ? (cur - e.ang) / span : 0);
      }
      if (crossed) { grade(e, tc - bt); }
      else if (songT > bt + GOOD_W) { e.res = 'miss'; fail(pegXY(e.ang, RING_R), 'late'); }
      break;
    }
    // 待ちの小節: 止めから離れたら雑音
    for (var h = 0; h < holds.length; h++) {
      var hd = holds[h];
      if (hd.res) continue;
      var s = hd.beat * SPB + 0.35, en = (hd.beat + BAR) * SPB - 0.12;
      if (songT < s) continue;
      var side = sideOfBar(hd.bar) * STOP;
      if (Math.abs(dial - side) > HOLD_TOL) { hd.res = 'miss'; fail(pegXY(side, RING_R), 'move'); }
      else if (songT >= en) {
        hd.res = 'nice'; combo++; maxCombo = Math.max(maxCombo, combo);
        score += 80;
        game.feedback.good(KX, KY - 120, { text: 'NICE', color: C.mintDark, size: 56, count: 8, volume: soundOn ? lvl(0.22) : 0.001 });
      }
    }
    prevDial = dial;
  }

  function pegXY(a, r) {
    var rad = a * Math.PI / 180;
    return { x: KX + Math.sin(rad) * r, y: KY - Math.cos(rad) * r };
  }

  function grade(e, d) {
    var ad = Math.abs(d);
    var p = pegXY(e.ang, RING_R);
    if (ad <= PERFECT_W) {
      e.res = 'perfect'; perfects++; combo++;
      score += 100 + combo * 6;
      game.feedback.good(p.x, p.y, { text: 'PERFECT', color: C.mintDark, size: 58, count: 14, volume: soundOn ? lvl(0.26) : 0.001 });
      blip(659 * Math.pow(1.05, Math.min(combo, 12)), 0.08, { wave: 'triangle', volume: lvl(0.08) });
    } else if (ad <= GOOD_W) {
      e.res = 'good'; goods++; combo++;
      score += 60 + combo * 3;
      game.feedback.good(p.x, p.y, { text: 'GOOD', color: C.night, size: 50, count: 8, volume: soundOn ? lvl(0.22) : 0.001 });
    } else {
      e.res = 'miss';
      fail(p, d < 0 ? 'early' : 'late');
      return;
    }
    maxCombo = Math.max(maxCombo, combo);
    if (e.stop) { flashPeg = 0.3; blip(147, 0.09, { wave: 'square', volume: lvl(0.1) }); }
    checkHalf();
  }

  function fail(p, why) {
    misses++; combo = 0;
    if (stopT <= 0) stopT = STOP_T;
    opFlinch = 0.5;
    game.feedback.bad(p.x, p.y, { text: 'MISS', shake: demoMode ? 4 : 9, volume: soundOn ? lvl(0.45) : 0.001 });
    blip(why === 'move' ? 300 : 220, 0.22, { wave: 'sawtooth', volume: lvl(0.06), slide: -160 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function checkHalf() {
    if (demoMode || halfDone) return;
    var done = 0;
    for (var i = 0; i < events.length; i++) if (events[i].res) done++;
    if (done * 2 >= events.length) {
      halfDone = true;
      game.audio.play('se_milestone', 0.42);
      game.fx.popup(done + ' / ' + events.length, W / 2, SCOPE.y + 60, { color: C.ink, size: 70 });
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; grab = null;
    game.audio.stopBgm();
    if (ok) {
      score += maxCombo * 20;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(140, 940), game.random(300, 900), { color: i % 2 ? C.pink : C.mint, count: 22, speed: 440 });
      if (score > prevBest && prevBest > 0) game.fx.popup('NEW RECORD', W / 2, 420, { color: C.coral, size: 80 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力: つまみを回す ----
  function fingerAng(x, y) { return Math.atan2(x - KX, -(y - KY)) * 180 / Math.PI; }
  function turnTo(x, y) {
    var fa = fingerAng(x, y);
    var d = fa - lastFA;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    lastFA = fa;
    var before = dial;
    dial = Math.max(-STOP, Math.min(STOP, dial + d));
    clickAcc += Math.abs(dial - before);
    // 0=音なし 1=カチ(15°ごと) 2=止めに当たった
    if ((before < STOP && dial >= STOP) || (before > -STOP && dial <= -STOP)) return 2;
    if (clickAcc >= 15) { clickAcc = 0; return 1; }
    return 0;
  }

  game.onPress(function(x, y, id) {
    soundOn = true;
    if (state !== S.PLAYING || over || grab) return;
    var r = Math.hypot(x - KX, y - KY);
    if (y > BOT.y && r > 50 && r < 470) {
      grab = { id: id };
      lastFA = fingerAng(x, y);
      game.audio.tone(880, 0.03, { wave: 'sine', volume: lvl(0.05) });
    } else {
      game.audio.play('se_tap', 0.15);
    }
  });
  game.onMove(function(x, y, id) {
    if (!grab || id !== grab.id || state !== S.PLAYING || over) return;
    if (Math.hypot(x - KX, y - KY) < 50) { grab.centered = true; return; }
    if (grab.centered) { lastFA = fingerAng(x, y); grab.centered = false; return; }
    var snd = turnTo(x, y);
    if (snd === 2) game.audio.tone(120, 0.06, { wave: 'square', volume: lvl(0.08) });
    else if (snd === 1) game.audio.tone(760 + dial * 2.2, 0.035, { wave: 'triangle', volume: lvl(0.05) });
  });
  game.onRelease(function(x, y, id) {
    if (!grab || id !== grab.id) return;
    if (state === S.PLAYING) game.audio.tone(660, 0.03, { wave: 'sine', volume: lvl(0.04) });
    grab = null;
  });
  game.onTap(function(x, y) {
    soundOn = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 絵 ----
  function blob(x, y, w, h, r, col, al) {
    game.draw.rect(x + r, y, w - r * 2, h, col, al);
    game.draw.rect(x, y + r, w, h - r * 2, col, al);
    game.draw.circle(x + r, y + r, r, col, al); game.draw.circle(x + w - r, y + r, r, col, al);
    game.draw.circle(x + r, y + h - r, r, col, al); game.draw.circle(x + w - r, y + h - r, r, col, al);
  }
  function rimBox(x, y, w, h, r, fill) { blob(x - 10, y - 10, w + 20, h + 20, r + 10, C.white); blob(x, y, w, h, r, fill); }

  var OP = [
    '...pppppp...', '..pppppppp..', '.hpffffffph.', 'hhfkffffkfhh', 'hhffffffffhh', '.hffmmmmffh.',
    '...ffffff...', '..vvvvvvvv..', '.vvvwwwwvvv.', 'vvvvwwwwvvvv', 'ffvvvvvvvvff', '..vvvvvvvv..'
  ];
  function opFrame(rows) { var c = OP.slice(); for (var k in rows) c[+k] = rows[k]; return c; }
  var OP_FLINCH = opFrame({ 3: 'hhfkkffkkfhh', 5: '.hfffkkfffh.' });
  var OP_JOY = opFrame({ 3: 'hhffkffkffhh', 5: '.hffmmmmffh.', 10: 'f.vvvvvvvv.f', 9: 'fvvvwwwwvvvf' });
  var OP_SAD = opFrame({ 3: 'hhffkffkffhh', 5: '.hffkkkkffh.' });
  var OPAL = { p: C.ink, h: C.lav, f: '#f8d8c0', k: C.ink, m: C.coral, v: C.mint, w: C.white };

  function drawShells() {
    game.draw.gradient(0, H, [[0, C.sky], [0.5, C.cream], [1, C.sky]]);
    for (var d = 0; d < 14; d++) game.draw.circle((d * 157) % W, (d * 263) % H, 30 + (d % 4) * 12, C.pink, 0.12);
    rimBox(TOP.x, TOP.y, TOP.w, TOP.h, 40, C.cream);
    rimBox(BOT.x, BOT.y, BOT.w, BOT.h, 40, C.cream);
    // ちょうつがい
    blob(160, TOP.y + TOP.h + 14, 140, 52, 26, C.lav);
    blob(W - 300, TOP.y + TOP.h + 14, 140, 52, 26, C.lav);
  }

  function drawRoom(t) {
    // 送信室: 夜の窓とアンテナ塔、送信機の棚、通信士
    var ry = 236, rh = 288;
    blob(70, ry, 940, rh, 28, C.lav, 0.55);
    blob(96, ry + 20, 340, 220, 22, C.night);
    for (var s = 0; s < 12; s++) game.draw.circle(110 + (s * 71) % 320, ry + 40 + (s * 37) % 150, 4, C.white, 0.5 + 0.5 * Math.sin(t * 2 + s));
    for (var ridge = 0; ridge < 16; ridge++) {
      var rx = 104 + ridge * 20;
      var h = 22 + (ridge * 17) % 51;
      game.draw.rect(rx, ry + 226 - h, 20, h, '#5c709d');
      if (ridge % 3 === 0) game.draw.rect(rx + 4, ry + 210 - h, 5, 7, C.butter, 0.65);
    }
    game.draw.rect(188, ry + 25, 8, 208, '#a8aada');
    // アンテナ塔(格子)
    var mx = 330;
    game.draw.line(mx - 40, ry + 236, mx, ry + 40, C.ink, 4);
    game.draw.line(mx + 40, ry + 236, mx, ry + 40, C.ink, 4);
    for (var k = 0; k < 5; k++) {
      var yy = ry + 80 + k * 34, half = 8 + k * 6.5;
      game.draw.line(mx - half, yy, mx + half, yy + 30, C.ink, 2);
      game.draw.line(mx + half, yy, mx - half, yy + 30, C.ink, 2);
    }
    var redOn = beatN % BAR === 0 && beatGlow > 0.4;
    game.draw.circle(mx, ry + 36, redOn ? 14 : 9, C.coral);
    // 送信機の棚(真空管が拍で明るむ)
    blob(640, ry + 20, 340, 250, 22, C.mint);
    blob(660, ry + 40, 300, 90, 16, C.white, 0.8);
    for (var v = 0; v < 4; v++) {
      var vx = 700 + v * 72;
      game.draw.circle(vx, ry + 180, 26, C.butter, 0.45 + beatGlow * 0.5);
      game.draw.circle(vx, ry + 180, 14, C.white, 0.6 + beatGlow * 0.4);
    }
    for (var slot = 0; slot < 7; slot++) {
      game.draw.rect(678 + slot * 40, ry + 134, 24, 7, C.deep, 0.38);
      game.draw.rect(678 + slot * 40, ry + 146, 24, 7, C.deep, 0.26);
    }
    for (var tick = -4; tick <= 4; tick++) {
      var a = tick * 0.22;
      game.draw.line(810 + Math.sin(a) * 72, ry + 120 - Math.cos(a) * 72,
        810 + Math.sin(a) * 61, ry + 120 - Math.cos(a) * 61, C.deep, 3);
    }
    // 送信機のメーター(針はつまみと同じ角度)
    var mrad = dial * Math.PI / 180 * 0.5;
    game.draw.line(810, ry + 120, 810 + Math.sin(mrad) * 70, ry + 120 - Math.cos(mrad) * 70, C.coral, 5);
    // 通信士
    var spr = OP;
    if (over && state !== S.ATTRACT) spr = won ? OP_JOY : OP_SAD;
    else if (opFlinch > 0) spr = OP_FLINCH;
    var nod = opNod > 0 ? 6 : 0;
    blob(470, ry + 210, 150, 60, 16, C.pink);
    game.draw.sprite(spr, OPAL, 545, ry + 150 + nod, 9, { anchor: 'center' });
    game.draw.line(545 - 46, ry + 106 + nod, 545, ry + 86 + nod, C.lav, 8);
    game.draw.line(545 + 46, ry + 106 + nod, 545, ry + 86 + nod, C.lav, 8);
  }

  function drawScope(t) {
    // 観測窓: 道筋(時間は上→下)。下の白い線が「今」
    rimBox(SCOPE.x, SCOPE.y, SCOPE.w, SCOPE.h, 30, C.deep);
    var y0 = SCOPE.y + 8, y1 = SCOPE.y + SCOPE.h - 8;
    var now = songT;
    var spread = tickSpread(now);
    for (var g = -1; g <= 1; g++) {
      var gx = angToX(g * STOP);
      game.draw.line(gx, y0, gx, y1, C.mintDark, g === 0 ? 2 : 4);
    }
    game.draw.line(angToX(-spread), y0, angToX(-spread), y1, C.mintDark, 1);
    game.draw.line(angToX(spread), y0, angToX(spread), y1, C.mintDark, 1);
    // 拍の線(1拍目は太い)
    var b0 = Math.floor(now / SPB) - 1;
    for (var b = b0; b < b0 + 6; b++) {
      var by = NOW_Y - (b * SPB - now) / SPB * PX_BEAT;
      if (by < y0 || by > y1 || b < 0 || b > totalBeats) continue;
      game.draw.line(SCOPE.x + 20, by, SCOPE.x + SCOPE.w - 20, by, C.lav, b % BAR === 0 ? 5 : 2);
    }
    // 道筋
    var step = 0.08;
    var pt = null;
    for (var tb = -0.7; tb <= 3.6; tb += step) {
      var tt = now + tb * SPB;
      if (tt < -SPB) continue;
      var x = angToX(idealAt(tt)), y = NOW_Y - tb * PX_BEAT;
      if (y < y0 || y > y1) { pt = null; continue; }
      var bi = Math.floor(tt / SPB / BAR);
      var isHold = bi >= 0 && bi < plan.length && plan[bi].k !== 'sweep';
      if (pt) game.draw.line(pt.x, pt.y, x, y, isHold ? (telegraphT > 0 && Math.floor(t * 10) % 2 === 0 ? C.coral : C.pink) : C.mint, isHold ? 10 : 8);
      pt = { x: x, y: y };
    }
    // 目盛りの的(結果で色が変わる)
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      var ey = NOW_Y - (e.beat * SPB - now) / SPB * PX_BEAT;
      if (ey < y0 || ey > y1) continue;
      var col = e.res === 'perfect' ? C.butter : e.res === 'good' ? C.lav : e.res === 'miss' ? C.coral : C.white;
      game.draw.circle(angToX(e.ang), ey, e.stop ? 20 : 15, col);
    }
    // 自分の針の軌跡と「今」の点
    for (var r = 1; r < trail.length; r++) {
      var a = trail[r - 1], c = trail[r];
      var ya = NOW_Y + (now - a.t) / SPB * PX_BEAT, yc = NOW_Y + (now - c.t) / SPB * PX_BEAT;
      if (ya > y1) continue;
      game.draw.line(angToX(a.a), ya, angToX(c.a), Math.min(y1, yc), C.butter, 5);
    }
    game.draw.line(SCOPE.x + 16, NOW_Y, SCOPE.x + SCOPE.w - 16, NOW_Y, C.white, 4);
    var hot = stopT > 0;
    if (state === S.PLAYING && readyT <= 0 && !over) {
      var bar = Math.max(0, Math.min(plan.length - 1, Math.floor(songT / (BAR * SPB))));
      var error = Math.abs(idealAt(songT) - dial);
      var hint = plan[bar].k !== 'sweep' ? '端で止める' : error < 14 ? '道筋に合っています' : '針を道筋に合わせる';
      game.draw.text(hint, KX, SCOPE.y + 50, { size: 36, color: error < 14 ? C.butter : C.white, bold: true });
    }
    game.draw.circle(angToX(dial), NOW_Y, hot ? 30 : 22, hot ? C.white : C.butter);
    game.draw.circle(angToX(dial), NOW_Y, hot ? 18 : 12, hot ? C.coral : C.white);
  }

  function drawKnob(t) {
    // 拍のランプ(大=1拍目)
    var bIn = ((beatN % BAR) + BAR) % BAR;
    for (var l = 0; l < BAR; l++) {
      var on = l === bIn && beatGlow > 0.2 && songT >= 0;
      var lr = l === 0 ? 36 : 26;
      game.draw.circle(420 + l * 120, BOT.y + 70, lr + 8, C.white);
      game.draw.circle(420 + l * 120, BOT.y + 70, lr, on ? (l === 0 ? C.coral : C.butter) : C.lav, on ? 1 : 0.6);
    }
    // 目盛りの輪
    var spread = tickSpread(songT);
    var marks = [-STOP, -spread, spread, STOP];
    for (var a = -130; a <= 130; a += 10) {
      var p0 = pegXY(a, RING_R - 14), p1 = pegXY(a, RING_R + 6);
      game.draw.line(p0.x, p0.y, p1.x, p1.y, C.lav, 4);
    }
    for (var m = 0; m < marks.length; m++) {
      var q = pegXY(marks[m], RING_R + 10);
      var isStop = m === 0 || m === 3;
      var pegCol = C.pink;
      if (isStop && telegraphT > 0 && Math.floor(t * 10) % 2 === 0) pegCol = C.coral;
      if (isStop && flashPeg > 0) pegCol = C.butter;
      game.draw.circle(q.x, q.y, isStop ? 36 : 26, C.white);
      game.draw.circle(q.x, q.y, isStop ? 28 : 18, isStop ? pegCol : C.mint);
    }
    // 次の的: 縮む輪が拍の頭で閉じる
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.res) continue;
      var dtb = e.beat * SPB - songT;
      if (dtb > 0 && dtb < SPB) {
        var z = pegXY(e.ang, RING_R + 10);
        var rr = 28 + dtb / SPB * 70;
        ringAt(z.x, z.y, rr, C.coral);
      }
      break;
    }
    // つまみ本体(白縁の丸)
    var sc = stopT > 0 ? 1 + (stopT / STOP_T) * 0.08 : 1;
    game.draw.circle(KX, KY + 16, KNOB_R * sc + 14, C.lav, 0.6);
    game.draw.circle(KX, KY, KNOB_R * sc + 14, C.white);
    game.draw.circle(KX, KY, KNOB_R * sc, stopT > 0 ? C.white : C.pink);
    for (var g = 0; g < 16; g++) {
      var ga = dial + g * 22.5;
      var o = pegXY(ga, KNOB_R * sc - 18), u = pegXY(ga, KNOB_R * sc - 46);
      game.draw.line(o.x, o.y, u.x, u.y, C.white, 6);
    }
    game.draw.circle(KX, KY, KNOB_R * 0.55, '#bcb5c9');
    game.draw.circle(KX - 4, KY - 6, KNOB_R * 0.49, C.cream);
    for (var rivet = 0; rivet < 3; rivet++) {
      var bolt = pegXY(dial + rivet * 120, 82);
      game.draw.circle(bolt.x, bolt.y, 10, C.lav);
      game.draw.line(bolt.x - 4, bolt.y, bolt.x + 4, bolt.y, C.ink, 3);
    }
    // 影の針(手本)
    var gv = guideAt(songT);
    if (gv > 0 && state !== S.RESULT && !over) {
      var ia = idealAt(songT);
      for (var gd = 0; gd < 6; gd++) {
        var gp = pegXY(ia, KNOB_R * 0.62 + gd * 22);
        game.draw.circle(gp.x, gp.y, 13 - gd, C.lav, 0.85 * gv);
      }
    }
    var tip = pegXY(dial, RING_R - 30), grip = pegXY(dial, KNOB_R * 0.78);
    game.draw.line(KX, KY, tip.x, tip.y, C.ink, 10);
    game.draw.circle(grip.x, grip.y, 34, C.white);
    game.draw.circle(grip.x, grip.y, 24, grab ? C.butter : C.mint);
    game.draw.circle(KX, KY, 22, C.ink);
  }

  function ringAt(x, y, r, col) {
    var n = 28, px = x + r, py = y;
    for (var i = 1; i <= n; i++) {
      var a = i / n * Math.PI * 2;
      var nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      game.draw.line(px, py, nx, ny, col, 6);
      px = nx; py = ny;
    }
  }

  function drawHud() {
    game.draw.text('SCORE ' + score, 90, HUD_Y1, { size: 48, color: C.ink, bold: true, align: 'left' });
    game.draw.text('BEST ' + prevBest, 90, HUD_Y2, { size: 32, color: C.mintDark, bold: true, align: 'left' });
    for (var m = 0; m < MISS_MAX; m++) {
      var hx = W - 110 - m * 70;
      game.draw.circle(hx, HUD_Y1, 26, C.white);
      game.draw.circle(hx, HUD_Y1, 20, m < misses ? C.coral : C.lav);
    }
    if (combo >= 3) game.draw.text('x' + combo, W - 90, HUD_Y2, { size: 46, color: C.coral, bold: true, align: 'right' });
    var p = Math.max(0, Math.min(1, songT / (totalBeats * SPB)));
    blob(90, HUD_BAR, W - 180, 18, 9, C.lav, 0.5);
    if (p > 0) blob(90, HUD_BAR, Math.max(18, (W - 180) * p), 18, 9, C.mint);
  }

  function drawAll(t) {
    drawShells();
    drawRoom(t);
    drawScope(t);
    drawKnob(t);
    if (!over) game.draw.text('つまみの縁をなぞって回す', KX, H - 83, { size: 38, color: C.ink, bold: true });
  }

  function fade(dt) {
    if (stopT > 0) stopT -= dt;
    if (flashPeg > 0) flashPeg -= dt;
    if (beatGlow > 0) beatGlow = Math.max(0, beatGlow - dt * 3);
    if (opNod > 0) opNod -= dt;
    if (opFlinch > 0) opFlinch -= dt;
    if (telegraphT > 0) telegraphT -= dt;
  }

  function recordTrail() {
    trail.push({ t: songT, a: dial });
    while (trail.length > 2 && songT - trail[0].t > SPB * 0.8) trail.shift();
  }

  // ---- ATTRACT: 実ロジックで1周目は拍どおり、2周目は遅れて止めに着くのが間に合わずMISS ----
  var demo = { t: 0, hx: KX, hy: KY - 200, press: false };
  var DEMO_LEN = 0.6 + DEMO_PLAN.length * BAR * SPB + 0.6;
  function demoLag(t) {
    var bt = t / SPB;
    if (bt < 2 * BAR + 1) return 0;
    if (bt < 2 * BAR + 2) return 0.05 * (bt - (2 * BAR + 1));
    return Math.min(0.32, 0.05 + 0.25 * (bt - (2 * BAR + 2)));
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) initGame(true);
    runClock(dt);
    dial = idealAt(songT - demoLag(songT));
    var bi = Math.floor(songT / SPB / BAR);
    demo.press = bi >= 0 && bi < plan.length && plan[bi].k === 'sweep' || (songT / SPB > bi * BAR + 2.6 && bi + 1 < plan.length && plan[bi + 1].k === 'sweep');
    judgeStep(dt);
    recordTrail();
    var g = pegXY(dial, KNOB_R * 0.78);
    var tx = demo.press ? g.x : g.x + 70, ty = demo.press ? g.y : g.y + 60;
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 16);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 16);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    fade(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawAll(t);
      game.draw.hand(demo.hx, demo.hy, { press: demo.press, scale: 15 });
      var bob = Math.sin(t * 2.4) * 6;
      game.draw.text(TITLE, W / 2 + 4, 92 + bob + 4, { size: 88, color: C.white, bold: true });
      game.draw.text(TITLE, W / 2, 92 + bob, { size: 88, color: C.ink, bold: true });
      game.draw.text('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, { size: 36, color: C.mintDark, bold: true });
      if (Math.floor(t * 2) % 2 === 0) game.draw.text('► 100円 投入 ◄', W / 2, BOT.y + 150, { size: 48, color: C.coral, bold: true });
      else game.draw.text('TAP TO START', W / 2, BOT.y + 150, { size: 44, color: C.ink, bold: true });
      return;
    }

    if (state === S.RESULT) {
      drawAll(t);
      blob(110, 300, W - 220, 640, 40, C.white, 0.95);
      game.draw.text(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, { size: 96, color: won ? C.mintDark : C.coral, bold: true });
      game.draw.text('SCORE ' + score, W / 2, 510, { size: 60, color: C.ink, bold: true });
      game.draw.text('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 590, { size: 34, color: C.ink, bold: true });
      var left = 0;
      for (var q = 0; q < events.length; q++) if (!events[q].res) left++;
      if (events.length) game.draw.text(Math.round(perfects / events.length * 100) + '%', W / 2, 660, { size: 50, color: C.night, bold: true });
      if (won && score > prevBest) game.draw.text('NEW RECORD', W / 2, 740, { size: 60, color: C.coral, bold: true });
      else game.draw.text('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 740, { size: 42, color: C.mintDark, bold: true });
      if (!won) game.draw.text('あと' + Math.max(1, left) + '目盛', W / 2, 830, { size: 56, color: C.coral, bold: true });
      if (Math.floor(t * 2) % 2 === 0) game.draw.text('TAP TO CONTINUE', W / 2, 900, { size: 38, color: C.ink, bold: true });
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { game.audio.play('se_tap', 0.4); beatN = -1; }
    } else {
      runClock(dt);
      judgeStep(dt);
      recordTrail();
      if (!over && songT >= totalBeats * SPB + 0.2) finish(misses < MISS_MAX);
    }

    drawAll(t);
    drawHud();
    if (readyT > 0) {
      var rt = readyT > 0.35 ? 'READY?' : 'GO!';
      game.draw.text(rt, W / 2 + 4, BOT.y + 150 + 4, { size: 100, color: C.white, bold: true });
      game.draw.text(rt, W / 2, BOT.y + 150, { size: 100, color: C.coral, bold: true });
    }
    if (over && won) game.draw.text('FINISH', W / 2, BOT.y + 150, { size: 96, color: C.mintDark, bold: true });
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
