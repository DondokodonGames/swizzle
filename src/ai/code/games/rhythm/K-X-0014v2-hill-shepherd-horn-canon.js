// K-X-0014v2-hill-shepherd-horn-canon.js
// 丘の角笛の追いかけ吹き — 谷向かいの羊飼いと一拍ずつ交互に角笛を吹き、相手が前の小節に吹いた2つの節を、相手が次の節を吹く合間の自分の拍に同じ順で吹き返す
// 操作: 画面のどこでも押して角笛を吹く(押した瞬間で判定)。押してそのまま上へ払う=上がる笛、下へ払う=下がる笛、払わずに離す=短い一吹き。1・3拍目は向かいの羊飼い、2・4拍目が自分の番(上の4つの墨の丸の上の帽子で示す)。相手が1・3拍目に吹いた節は筆跡になって空に残り、小節の変わり目に谷を渡って自分の頭上の2枚の札に移る。次の小節、相手はもう新しい節を吹くが、自分はその合間の2・4拍目に札の節を順に吹き返す(札には拍の頭へ縮む輪がかかる)。拍のずれでPERFECT/GOOD。違う笛・相手の拍に吹く・吹き漏らし・ずれすぎはMISS。6小節目から谷に霧が立ち(0.7秒前に霧の流れ込む音と波)、札は渡ってくる間だけ見えて着くと墨がにじんで隠れる
// 終わり: 100BPM・9小節(約22秒、吹き返し16回)をMISS4回未満で終えればCLEAR(判定点+連続+残りの笛)。MISS4回でGAME OVER
// @mechanic: turn_attack
// @theme: hill_shepherd_horn_canon
// 世界観: 夕暮れの羊飼いの丘で、谷を挟んだ二人の羊飼いが一拍ずつ交互に角笛を吹き交わし、相手が前の小節に吹いた節を同じ順で吹き返して、向かいの丘の羊を一頭ずつ谷越しに呼び寄せる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・吹き返せた節の数・PERFECT/GOOD/MISS数・最大連続・呼び寄せた羊の数
// スタイル: 1BIT INK
// @art-direction: stone
var STYLE = { bg: ['#f4f1e6', '#e6e1d2'], main: ['#141414', '#f4f1e6', '#6e6a60'], accent: ['#000000', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 1BIT INK: 紙の白と墨の黒の2値。中間は8pxの市松ディザ、遠近は線の太さで語る
  var PAPER = STYLE.bg[0], PAPER2 = STYLE.bg[1], INK = STYLE.main[0], WHITE = STYLE.accent[1];

  var TITLE = 'HILL HORNS';
  var BPM = 100;
  var SPB = 60 / BPM;            // 0.6秒
  var BAR = 4 * SPB;             // 2.4秒
  var BARS = 9;                  // 0小節目=相手だけ / 1〜7=交互 / 8=自分の吹き返しだけ
  var PAIRS = BARS - 1;          // 相手が吹く節の組 = 8組 → 吹き返し16回
  var PERF_W = 0.05, GOOD_W = 0.11, NEAR_W = 0.2;
  var MAX_MISS = 4, HIT_STOP = 0.35, LEAD = 0.06, FLY = 0.35, MIST_BAR = 5, MIST_TELE = 0.7;
  var SWIPE_D = 46;
  var TIME_LIMIT = 22.4;         // 9小節 = 21.6秒。放置でも READY 0.8 + 22.4 + 余韻 1.6 = 24.8秒以内に終わる

  var BEAT_Y = Math.round(H * 0.172);
  var LEADER_X = 812, LEADER_Y = Math.round(H * 0.335);
  var LSLOT = [{ x: 690, y: Math.round(H * 0.235) }, { x: 900, y: Math.round(H * 0.235) }];
  var MY_X = 300, MY_Y = Math.round(H * 0.6);
  var MSLOT = [{ x: 200, y: Math.round(H * 0.47) }, { x: 410, y: Math.round(H * 0.47) }];
  var PAD_X = 540, PAD_Y = Math.round(H * 0.845);

  // 伴奏(オリジナル): 8分の牧歌 + 1・3拍目は低い鈴、2・4拍目は高い鈴のベース
  var MEL = [
    ['D5', 'R', 'A4', 'R', 'B4', 'R', 'A4', 'R'],
    ['F#5', 'R', 'E5', 'D5', 'E5', 'R', 'A4', 'R'],
    ['B4', 'R', 'D5', 'R', 'G5', 'F#5', 'E5', 'R'],
    ['A4', 'R', 'C#5', 'R', 'E5', 'R', 'A5', 'R'],
    ['B4', 'D5', 'F#5', 'R', 'E5', 'R', 'D5', 'R'],
    ['G4', 'R', 'B4', 'R', 'D5', 'E5', 'D5', 'R'],
    ['F#4', 'R', 'A4', 'D5', 'F#5', 'R', 'E5', 'R'],
    ['A4', 'R', 'E5', 'R', 'C#5', 'R', 'A4', 'R'],
    ['D5', 'R', 'A4', 'R', 'D4', 'R', 'R', 'R']
  ];
  var ROOT = [['D3', 'A3'], ['D3', 'A3'], ['G2', 'D3'], ['A2', 'E3'], ['B2', 'F#3'], ['G2', 'D3'], ['D3', 'A3'], ['A2', 'E3'], ['D3', 'A3']];

  // ---- スプライト(墨の1bit) ----
  var PAL = { K: INK, W: WHITE, P: PAPER };
  var SHEP = [
    '.....KKKK.....', '...KKKKKKKK...', '.....KWWK.....', '.....KWWK.....', '....KKKKKK....',
    '...KKKKKKKK...', '..KKKKKKKKKK..', '..KK.KKKK.KK..', '..KK.KKKK.KK..', '..KW.KKKK.WK..',
    '.....KKKK.....', '.....KK.KK....', '....KK...KK...'
  ];
  var SHEP_BLOW = [
    '.....KKKK.....', '...KKKKKKKK...', '.....KWWKKK...', '.....KWWK.KK..', '....KKKKKK.KK.',
    '...KKKKKKKK.KK', '..KKKKKKKKKKKK', '..KK.KKKK...K.', '..KK.KKKK.....', '..KW.KKKK.....',
    '.....KKKK.....', '.....KK.KK....', '....KK...KK...'
  ];
  var SHEP_OOPS = [
    '..............', '.....KKKK..K..', '...KKKKKKKK.K.', '.....KWWK.....', '.....KKKK.....',
    '...KKKKKKKK...', '..KKKKKKKKKK..', '.KK..KKKK..KK.', '.KW..KKKK..WK.', '.....KKKK.....',
    '.....KKKK.....', '....KK..KK....', '...KK....KK...'
  ];
  var SHEEP_A = ['..KKKKK...', '.KWWWWWKKK', 'KWWWWWWKKK', 'KWWWWWWWK.', '.KWWWWWK..', '..K...K...'];
  var SHEEP_B = ['..KKKKK...', '.KWWWWWKKK', 'KWWWWWWKKK', 'KWWWWWWWK.', '.KWWWWWK..', '...K.K....'];
  var HAT_L = ['..KKKK..', 'KKKKKKKK'];                 // 向かいの羊飼い: つば広帽
  var HAT_M = ['...KK...', '..KKKK..', '.KKWWKK.'];      // 自分: 頭巾

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, pairs, lnotes, mnotes, running, songT, schedBar, readyT, headN, beatPulse;
  var leaderBlowT, myBlowT, myGlyph, oopsT, stopT, stopNote, judgeW, judgeT, mistTeleDone, gest;
  var score, perfects, goods, misses, hits, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile, sheepHop;

  var DEMO_PAIRS = [['^', 'o'], ['o', 'v']];
  var DEMO_TRAP = 1;             // デモは2回目の吹き返しで、直前に相手が吹いた笛をそのまま真似てMISS

  function pick(pool) { return pool[Math.floor(game.random(0, pool.length - 0.001))]; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    pairs = [];
    if (demoMode) { pairs = DEMO_PAIRS; bars = 3; }
    else {
      bars = BARS;
      for (var p = 0; p < PAIRS; p++) {
        var pool = p < 3 ? ['o', '^'] : ['o', '^', 'v'];
        pairs.push([pick(pool), pick(pool)]);
      }
    }
    lnotes = []; mnotes = [];
    for (var b = 0; b < pairs.length; b++) {
      for (var k = 0; k < 2; k++) {
        lnotes.push({ t: b * BAR + k * 2 * SPB, type: pairs[b][k], played: false, pair: b, k: k });
        mnotes.push({ t: (b + 1) * BAR + (k * 2 + 1) * SPB, want: pairs[b][k], res: '', pair: b, k: k, got: '' });
      }
    }
    running = demoMode; songT = 0; schedBar = 0; readyT = demoMode ? 0 : 0.8; headN = -1; beatPulse = 0;
    leaderBlowT = 0; myBlowT = 0; myGlyph = null; oopsT = 0; stopT = 0; stopNote = null; judgeW = ''; judgeT = 0;
    mistTeleDone = false; gest = null;
    score = 0; perfects = 0; goods = 0; misses = 0; hits = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false; sheepHop = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // 角笛: 上がる=ピッチを上へ滑らせる / 下がる=下へ / 短い=一瞬
  function hornSound(type, mine) {
    var base = mine ? 294 : 392;
    var wave = mine ? 'triangle' : 'sawtooth';
    if (type === '^') sfx(base, 0.3, { wave: wave, volume: 0.07, slide: 190 });
    else if (type === 'v') sfx(base * 1.5, 0.3, { wave: wave, volume: 0.07, slide: -170 });
    else sfx(base * 1.25, 0.1, { wave: wave, volume: 0.08 });
  }

  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var m = MEL[b % MEL.length], mel = [];
    for (var i = 0; i < 8; i++) mel.push([m[i], 0.5]);
    var r = ROOT[b % ROOT.length];
    var bass = [[r[0], 1], [r[1], 1], [r[0], 1], [r[1], 1]];
    game.audio.melody(mel, { tempo: BPM, wave: 'triangle', volume: 0.045, bass: bass, bassWave: 'triangle', bassVolume: 0.1 });
  }

  // ---- 拍クロック(1本だけ)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) {
      headN++; beatPulse = 1;
      if (!over && headN < bars * 4) sfx(headN % 2 === 0 ? 1175 : 1568, 0.03, { wave: 'square', volume: 0.025 });
    }
    for (var i = 0; i < lnotes.length; i++) {
      var ln = lnotes[i];
      if (!ln.played && songT >= ln.t) { ln.played = true; if (!over) { leaderBlowT = 0.42; hornSound(ln.type, false); } }
    }
    if (!demoMode && !over && !mistTeleDone && songT >= MIST_BAR * BAR - MIST_TELE) {
      mistTeleDone = true;
      sfx(520, 0.6, { wave: 'sawtooth', volume: 0.04, slide: -300 });
      sfx(330, 0.5, { wave: 'triangle', volume: 0.05, slide: -120 });
    }
  }

  function say(w) { judgeW = w; judgeT = 0.45; }

  function addHit(n, perfect) {
    n.res = 'ok'; hits++; sheepHop = 0.5;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 100 + combo * 10 : 50 + combo * 5;
    say(perfect ? 'PERFECT' : 'GOOD');
    var s = MSLOT[n.k];
    if (!demoMode) game.feedback.good(s.x, s.y, { text: null, color: INK, count: perfect ? 12 : 7, volume: 0.25 });
    else game.fx.burst(s.x, s.y, { color: INK, count: 8, speed: 220 });
    if (!demoMode && !milestone && hits >= mnotes.length / 2) {
      milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup(hits + ' / ' + mnotes.length, W / 2, Math.round(H * 0.3), { color: INK, size: 76 });
    }
    if (!demoMode && !comboMile && combo >= 6) {
      comboMile = true;
      game.fx.popup(combo + ' COMBO', W / 2, Math.round(H * 0.36), { color: INK, size: 60 });
    }
  }

  function addMiss(n, got) {
    misses++; combo = 0;
    if (n) { n.res = 'miss'; n.got = got || ''; }
    stopT = HIT_STOP; stopNote = n; oopsT = 0.7;
    say('MISS');
    sfx(150, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -70 });
  }

  // ---- 自分が吹く(押した瞬間の時刻で判定) ----
  function blow(type, t) {
    myGlyph = { type: type, life: 0.5 };
    myBlowT = 0.4;
    hornSound(type, true);
    if (!running || over) return 'none';
    if (t < BAR - 0.25) return 'free';       // 最初の小節(相手だけ)は空吹きしても咎めない
    var best = null, bd = 99;
    for (var i = 0; i < mnotes.length; i++) {
      var n = mnotes[i];
      if (n.res) continue;
      var d = Math.abs(t - n.t);
      if (d < bd) { bd = d; best = n; }
    }
    if (best && bd <= GOOD_W && type === best.want) { addHit(best, bd <= PERF_W); return 'ok'; }
    if (best && bd <= NEAR_W) { addMiss(best, type); return 'miss'; }
    addMiss(null, type);                     // 相手の拍・空いた所で吹いた(割り込み)
    return 'miss';
  }

  function decide(type) {
    if (!gest || gest.done) return;
    gest.done = true; gest.type = type;
    blow(type, gest.t);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(400, 1400), { color: INK, count: 16, speed: 360 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (leaderBlowT > 0) leaderBlowT -= dt;
    if (myBlowT > 0) myBlowT -= dt;
    if (sheepHop > 0) sheepHop -= dt;
    if (myGlyph) { myGlyph.life -= dt; if (myGlyph.life <= 0) myGlyph = null; }
    if (gest && !gest.done && songT - gest.t > 0.24) decide('o');   // 払わずに押したまま=短い一吹き
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(MY_X, MY_Y - 120, { text: null, shake: 10 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < mnotes.length; i++) {
      var n = mnotes[i];
      if (!n.res && songT > n.t + NEAR_W) addMiss(n, '');
    }
    if (!demoMode && songT >= bars * BAR) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.06));
    var back = col === INK ? WHITE : INK;
    game.draw.text(str, x - o, y, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y - o, { size: sz, color: back, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  // 市松ディザ(8pxの墨点)。step=間引き(16=疎、8=密)
  function dither(x0, y0, w, h, step) {
    for (var y = y0; y < y0 + h; y += step) {
      var odd = Math.floor(y / step) % 2;
      for (var x = x0 + (odd ? step / 2 : 0); x < x0 + w; x += step) game.draw.rect(x, y, 6, 6, INK);
    }
  }

  // 墨の筆跡: 上がる / 下がる / 点
  function glyph(type, x, y, s, a) {
    var al = a === undefined ? 1 : a;
    if (type === 'o') {
      game.draw.circle(x, y, 30 * s, INK, al);
      game.draw.circle(x + 30 * s, y - 24 * s, 7 * s, INK, al);
      game.draw.circle(x - 26 * s, y + 26 * s, 5 * s, INK, al);
      return;
    }
    var dir = type === '^' ? -1 : 1;
    for (var i = 0; i <= 12; i++) {
      var u = i / 12;
      var px = x - 50 * s + u * 100 * s;
      var py = y - dir * 40 * s + dir * u * 80 * s + Math.sin(u * Math.PI) * 10 * s * dir;
      game.draw.circle(px, py, (18 - u * 11) * s, INK, al);
    }
    // 筆の払いの先にかすれ
    game.draw.circle(x + 62 * s, y + dir * 50 * s, 4 * s, INK, al);
  }

  function blot(x, y, s) {
    game.draw.circle(x, y, 46 * s, INK);
    game.draw.circle(x + 34 * s, y - 20 * s, 22 * s, INK);
    game.draw.circle(x - 30 * s, y + 24 * s, 20 * s, INK);
    game.draw.circle(x + 10 * s, y + 40 * s, 14 * s, INK);
    game.draw.circle(x - 8 * s, y - 6 * s, 10 * s, WHITE, 0.25);
  }

  function hillLine(cx, top, half, base, thick) {
    var prev = null;
    for (var x = cx - half; x <= cx + half; x += 12) {
      var u = (x - cx) / half;
      var y = base - (base - top) * Math.cos(u * Math.PI / 2);
      if (prev) game.draw.line(prev.x, prev.y, x, y, INK, thick);
      prev = { x: x, y: y };
    }
  }

  function drawLand() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, PAPER], [0.6, PAPER], [1, PAPER2]]);
    // 夕日(墨の輪)と雲の筆
    game.draw.circle(200, 560, 96, INK);
    game.draw.circle(200, 560, 84, PAPER);
    dither(130, 520, 140, 60, 16);
    game.draw.line(40, 640 + Math.sin(t * 0.4) * 4, 400, 630, INK, 5);
    // 向かいの丘(遠い: 細い線・疎なディザ)
    game.draw.rect(560, 720, 520, 120, PAPER);
    hillLine(820, LEADER_Y + 60, 340, 860, 4);
    dither(560, 780, 520, 80, 24);
    for (var tuft = 0; tuft < 22; tuft++) {
      var tx = 22 + (tuft * 141) % 1030;
      var ty = 1160 + (tuft * 79) % 230;
      var wind = Math.sin(t * 1.1 + tuft) * 7;
      game.draw.line(tx, ty, tx - 7 + wind, ty - 17, INK, 2, 0.44);
      game.draw.line(tx, ty, tx + 11 + wind, ty - 27, INK, 3, 0.48);
    }
    // 谷の川(太さの違う2本の筆)
    game.draw.line(0, 880, 480, 860, INK, 3);
    game.draw.line(480, 860, W, 900, INK, 6);
    // 手前の丘(近い: 太い線・密なディザ)
    hillLine(300, 1080, 560, 1440, 12);
    dither(0, 1300, W, 140, 16);
    game.draw.rect(0, 1440, W, H - 1440, PAPER);
    game.draw.line(0, 1440, W, 1440, INK, 10);
    dither(0, 1450, W, 40, 24);
  }

  function drawMist() {
    if (demoMode || !running) return;
    var start = MIST_BAR * BAR - MIST_TELE;
    if (songT < start) return;
    var k = Math.min(1, (songT - start) / MIST_TELE);
    var reach = k * (W + 200);
    var t = game.time.elapsed;
    for (var r = 0; r < 4; r++) {
      var y = 760 + r * 70 + Math.sin(t * 1.2 + r) * 10;
      game.draw.rect(-200, y, reach, 26, PAPER, 0.85);
      game.draw.line(-200, y, reach - 200 - r * 40, y + 6, INK, 2);
    }
  }

  function drawBeats() {
    for (var i = 0; i < 4; i++) {
      var x = 300 + i * 160;
      var cur = running && headN >= 0 && headN < bars * 4 && headN % 4 === i;
      var mine = i % 2 === 1;
      game.draw.sprite(mine ? HAT_M : HAT_L, PAL, x, BEAT_Y - 62, mine ? 9 : 8, { anchor: 'center' });
      game.draw.circle(x, BEAT_Y, 40, INK);
      game.draw.circle(x, BEAT_Y, cur ? 26 - beatPulse * 10 : 34, cur ? INK : PAPER);
      if (cur) game.draw.circle(x, BEAT_Y, 50 + beatPulse * 16, INK, 0.25 * beatPulse);
    }
  }

  function slotFrame(x, y, active) {
    game.draw.rect(x - 84, y - 70, 168, 140, INK);
    game.draw.rect(x - 76, y - 62, 152, 124, active ? WHITE : PAPER);
  }

  function lerp(a, b, u) { return a + (b - a) * u; }

  function drawGlyphs() {
    var cur = -1;
    for (var i = 0; i < mnotes.length; i++) if (!mnotes[i].res) { cur = i; break; }
    // 自分の札(空の札も見せる)
    var holdingPair = -1;
    for (var p = 0; p < pairs.length; p++) {
      var arrive = (p + 1) * BAR, leave = (p + 1) * BAR + 3 * SPB + 0.25;
      if (songT >= arrive && songT < leave) holdingPair = p;
    }
    for (var k = 0; k < 2; k++) {
      var ms = MSLOT[k];
      var n = holdingPair >= 0 ? mnotes[holdingPair * 2 + k] : null;
      var isStop = stopT > 0 && stopNote === n && n;
      slotFrame(ms.x, ms.y, n && mnotes.indexOf(n) === cur);
      if (!n) continue;
      var misty = !demoMode && holdingPair + 1 >= MIST_BAR;
      if (isStop) {
        game.draw.rect(ms.x - 100, ms.y - 86, 200, 172, INK);
        glyphWhite(n.want, ms.x, ms.y, 1.15);
        continue;
      }
      if (misty && !n.res) blot(ms.x, ms.y, 0.9);
      else glyph(n.want, ms.x, ms.y, 0.9, n.res === 'ok' ? 0.35 : 1);
      if (n.res === 'ok') { game.draw.circle(ms.x, ms.y, 66, INK, 0.12); game.draw.line(ms.x - 60, ms.y + 50, ms.x + 60, ms.y + 50, INK, 8); }
      if (n.res === 'miss') { game.draw.line(ms.x - 60, ms.y - 50, ms.x + 60, ms.y + 50, INK, 10); game.draw.line(ms.x + 60, ms.y - 50, ms.x - 60, ms.y + 50, INK, 10); }
      // 拍の頭へ縮む輪(自分の番の予告)
      if (!n.res && songT > n.t - SPB && songT < n.t + GOOD_W) {
        var u = Math.max(0, (n.t - songT) / SPB);
        ringOutline(ms.x, ms.y, 92 + u * 120);
        if (u < 0.25) ringOutline(ms.x, ms.y, 104);
      }
    }
    // 相手の頭上の筆跡と、谷を渡る筆跡
    for (var q = 0; q < pairs.length; q++) {
      var fs = q * BAR + 3 * SPB + 0.25, fa = (q + 1) * BAR;
      for (var j = 0; j < 2; j++) {
        var ln = lnotes[q * 2 + j];
        if (!ln.played) continue;
        if (songT < fs) {
          var fresh = Math.max(0, 1 - (songT - ln.t) / 0.3);
          glyph(ln.type, LSLOT[j].x, LSLOT[j].y, 0.62 + fresh * 0.2, 1);
        } else if (songT < fa) {
          var u2 = (songT - fs) / (fa - fs);
          var gx = lerp(LSLOT[j].x, MSLOT[j].x, u2);
          var gy = lerp(LSLOT[j].y, MSLOT[j].y, u2) - Math.sin(u2 * Math.PI) * 160;
          glyph(ln.type, gx, gy, lerp(0.62, 0.9, u2), 1);
        }
      }
    }
  }

  function ringOutline(x, y, r) {
    for (var a = 0; a < 24; a++) {
      var th = a / 24 * Math.PI * 2;
      game.draw.circle(x + Math.cos(th) * r, y + Math.sin(th) * r, 5, INK);
    }
  }

  function glyphWhite(type, x, y, s) {
    if (type === 'o') { game.draw.circle(x, y, 32 * s, WHITE); return; }
    var dir = type === '^' ? -1 : 1;
    for (var i = 0; i <= 12; i++) {
      var u = i / 12;
      game.draw.circle(x - 50 * s + u * 100 * s, y - dir * 40 * s + dir * u * 80 * s, (18 - u * 11) * s, WHITE);
    }
  }

  function drawPeople() {
    var t = game.time.elapsed;
    // 向かいの羊飼い(遠い: 小さい)
    var lb = beatPulse * 3 + Math.sin(t * 2) * 2;
    game.draw.rect(LEADER_X - 40, LEADER_Y + 44, 80, 6, INK, 0.5);
    game.draw.sprite(leaderBlowT > 0 ? SHEP_BLOW : SHEP, PAL, LEADER_X, LEADER_Y - lb, 7, { anchor: 'center', flipX: true });
    if (leaderBlowT > 0) for (var w = 0; w < 3; w++) game.draw.circle(LEADER_X - 70 - w * 26, LEADER_Y - 40 - w * 8, 5 + w * 2, INK, leaderBlowT);
    // 向かいの丘に残る羊
    var far = mnotes.length - hits;
    for (var s = 0; s < far; s++) {
      var fx = 610 + (s % 8) * 56, fy = 772 + Math.floor(s / 8) * 40;
      game.draw.sprite(Math.floor(t * 2 + s) % 2 ? SHEEP_A : SHEEP_B, PAL, fx, fy, 4, { anchor: 'center', flipX: true });
    }
    // 自分の丘に呼び寄せた羊
    var restless = !over && misses >= MAX_MISS - 1;
    for (var h = 0; h < hits; h++) {
      var col = h % 6, row = Math.floor(h / 6);
      var hx = 560 + col * 84 + (row % 2) * 40, hy = 1210 + row * 70;
      var hop = h === hits - 1 && sheepHop > 0 ? Math.sin(sheepHop / 0.5 * Math.PI) * 30 : 0;
      if (restless) hx += Math.sin(t * 30 + h) * 5;
      game.draw.rect(hx - 30, hy + 24, 60, 6, INK, 0.4);
      game.draw.sprite(Math.floor(t * 3 + h) % 2 ? SHEEP_A : SHEEP_B, PAL, hx, hy - hop, 6, { anchor: 'center' });
    }
    // 自分
    var mb = beatPulse * 5 + Math.sin(t * 2.2) * 3;
    var art = oopsT > 0 ? SHEP_OOPS : (myBlowT > 0 ? SHEP_BLOW : SHEP);
    game.draw.rect(MY_X - 90, MY_Y + 96, 180, 12, INK, 0.5);
    if (stopT > 0 && !stopNote) {
      // ヒットストップ: 割り込んで吹いた自分を墨地に白く抜いて大きく見せる
      game.draw.circle(MY_X, MY_Y, 150, INK);
      game.draw.sprite(SHEP_BLOW, { K: WHITE, W: INK }, MY_X, MY_Y, 17, { anchor: 'center' });
    } else game.draw.sprite(art, PAL, MY_X, MY_Y - mb, 14, { anchor: 'center' });
    if (myGlyph) glyph(myGlyph.type, MY_X + 170, MY_Y - 150 - (0.5 - myGlyph.life) * 120, 0.55, Math.min(1, myGlyph.life * 3));
  }

  function drawPad(pressing, gy) {
    var t = game.time.elapsed;
    var r = 110 + Math.sin(t * 3) * 4;
    ringOutline(PAD_X, PAD_Y, r);
    // 上の払い・下の払い・点
    glyph('^', PAD_X, PAD_Y - 165, 0.45, 0.9);
    glyph('v', PAD_X, PAD_Y + 160, 0.45, 0.9);
    game.draw.circle(PAD_X, PAD_Y, 26, INK);
    if (pressing) game.draw.circle(PAD_X, gy, 60, INK, 0.25);
    if (state === S.PLAYING && !over) {
      var k = Math.round(songT / SPB);
      var myTurn = k >= 4 && k % 2 === 1 && Math.abs(songT - k * SPB) <= GOOD_W;
      txt(myTurn ? '今！ 前の節を吹き返す' : '上・下へ払う ／ タップで一吹き', W / 2, H - 53, 38, INK);
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, PAPER);
    game.draw.line(0, 226, W, 226, INK, 10);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 74, 46, INK, 'left');
    txt('BEST ' + prevBest, 40, 128, 30, INK, 'left');
    txt(hits + ' / ' + mnotes.length, W - 40, 74, 46, INK, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 54;
      game.draw.circle(mx, 132, 18, INK);
      if (m >= MAX_MISS - misses) game.draw.circle(mx, 132, 12, PAPER);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 196, 34, INK);
  }

  function drawScene(pressing, gy) {
    drawLand();
    drawPeople();
    drawMist();
    drawGlyphs();
    drawBeats();
    drawPad(pressing, gy);
    if (judgeT > 0) txt(judgeW, 650, Math.round(H * 0.47), judgeW === 'MISS' ? 84 : 66, INK);
  }

  // ---- ATTRACT: ゴーストが実ロジックで吹き返す。2回目はつられて相手の直前の笛を真似てMISS ----
  var DEMO_LEN = 3 * BAR + 0.8;
  var demo = { t: 0, i: 0, hand: 0, type: 'o', ht: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.ht = 0; }
    var n = mnotes[demo.i];
    if (n && songT >= n.t) {
      var type = n.want;
      if (demo.i === DEMO_TRAP) type = lnotes[n.pair * 2 + 3] ? lnotes[n.pair * 2 + 3].type : 'v';
      blow(type, songT);
      demo.type = type; demo.ht = 0.3; demo.i++;
    }
    if (demo.ht > 0) demo.ht -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < 230) { game.audio.tone(180, 0.03, { wave: 'square', volume: 0.03 }); return; }
    gest = { t: songT, x: x, y: y, done: false, type: '' };
    myBlowT = 0.25;
    game.audio.tone(260, 0.03, { wave: 'triangle', volume: 0.04 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || !gest || gest.done) return;
    var dy = y - gest.y;
    if (dy < -SWIPE_D) { decide('^'); game.fx.burst(x, y, { color: INK, count: 5, speed: 160 }); }
    else if (dy > SWIPE_D) { decide('v'); game.fx.burst(x, y, { color: INK, count: 5, speed: 160 }); }
  });
  game.onRelease(function (x, y) {
    if (state !== S.PLAYING || !gest) { gest = null; return; }
    if (!gest.done) { decide('o'); game.fx.burst(x, y, { color: INK, count: 4, speed: 120 }); }
    gest = null;
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      var hy = PAD_Y;
      if (demo.ht > 0) {
        var u = 1 - demo.ht / 0.3;
        if (demo.type === '^') hy = PAD_Y - u * 130;
        else if (demo.type === 'v') hy = PAD_Y + u * 130;
      }
      drawScene(demo.ht > 0, hy);
      drawHud(false);
      game.draw.hand(PAD_X + 20, hy + (demo.ht > 0 ? 0 : -24 + Math.sin(t * 4) * 6), { press: demo.ht > 0, scale: 16 });
      txt(TITLE, W / 2, 92 + Math.sin(t * 3) * 5, 96, INK);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, INK);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 46, 46, INK);
      else txt('TAP TO START', W / 2, H - 46, 42, INK);
      return;
    }

    if (state === S.RESULT) {
      drawScene(false, PAD_Y);
      drawHud(false);
      game.draw.rect(70, 280, W - 140, 940, INK);
      game.draw.rect(84, 294, W - 168, 912, PAPER);
      dither(84, 294, W - 168, 40, 16);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 420, 100, INK);
      txt('SCORE ' + score, W / 2, 540, 62, INK);
      txt(hits + ' / ' + mnotes.length, W / 2, 640, 56, INK);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, INK);
      game.draw.sprite(SHEEP_A, PAL, W / 2 - 90, 830, 8, { anchor: 'center' });
      txt('× ' + hits, W / 2 + 20, 840, 48, INK, 'left');
      txt(maxCombo + ' COMBO', W / 2, 930, 42, INK);
      if (won && score > prevBest) { if (Math.floor(t * 6) % 2) txt('NEW RECORD', W / 2, 1030, 64, INK); }
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1030, 46, INK);
      if (!won) txt('あと' + Math.max(1, mnotes.length - hits) + '節', W / 2, 1130, 52, INK);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 46, 40, INK);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, returned: hits, total: mnotes.length, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo, sheep: hits };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; headN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    var gy = gest ? (gest.type === '^' ? PAD_Y - 110 : gest.type === 'v' ? PAD_Y + 110 : PAD_Y) : PAD_Y;
    drawScene(!!gest, gy);
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.3), 120, INK);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.3), 104, INK);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
