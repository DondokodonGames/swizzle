// K-X-0035v2-radio-room-tone-cards.js
// 通信室の長短札 — 受信機のペンが紙テープに伸ばしていく音の印が短い点か長い線かを見分け、次の拍の頭で点の札か線の札を打つ。行進→ワルツ→早打ちと拍型が途中で切り替わる
// 操作: 下の左半分=点の札(丸い鍵に黒い点)、右半分=線の札(長い鍵に黒い線)。押した瞬間で判定。拍の頭で受信音が鳴り、紙テープの一番下の枠にペンが印を伸ばす(短い音=点のまま止まる/長い音=線へ伸びる。音を消しても印の長さで分かる)。テープは拍ごとに1枠ずつ上がり、印が真鍮の枠に入る次の拍の頭で、印と同じ札を押すとPERFECT/GOOD。札違い・早すぎ・遅すぎ・押し忘れはMISS。印の無い時の空押しは連続が切れるだけ。区間ごとに拍型が変わる: 行進(4拍子・1拍目と3拍目に受信)→ワルツ(3拍子・1拍目と3拍目に受信し、3拍目の分は次の小節の頭で打つ)→早打ち(4拍子・3拍続けて受信)。切り替わりの1小節前に呼び鈴が鳴り、壁の信号灯が次の色で点滅し、上の拍ランプの横に次の拍数の点が点滅する
// 終わり: 前奏1小節+行進2小節+ワルツ3小節+早打ち2小節(132BPM・29拍・約13秒・札15枚)を打ち切って MISS 3回以内ならCLEAR(判定点+連続+早打ちの倍点+区間ノーミスのボーナス)。MISS 4回でGAME OVER
// @mechanic: judge
// @theme: radio_room_tone_cards
// 世界観: 古い電信局の夜の通信室で、ヘッドホンをつけた夜番の通信士が、受信機から届く短い音と長い音を拍ごとに聞き分け、点の札か線の札を打ち出して電文の控えを一枚ずつ吊るしていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・正しく打った札の数・PERFECT/GOOD/MISS数・最大コンボ・早打ちで打てた数
// スタイル: 90s 16bit
var STYLE = { bg: ['#141a3a', '#2b2f6b'], main: ['#b8743a', '#f2dfb0', '#3c9a70'], accent: ['#e8453c', '#ffd23f'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 多色・高彩度。背景は 夜空+電波塔(遠景)/板張りの壁と棚(中景)/机と受信機(近景)の3層。キャラは暗い輪郭+ハイライト
  var NIGHT = STYLE.bg[0], NAVY = STYLE.bg[1];
  var WOOD = STYLE.main[0], PAPER = STYLE.main[1], GREEN = STYLE.main[2];
  var RED = STYLE.accent[0], GOLD = STYLE.accent[1];
  var OUT = '#1a1020', DWOOD = '#6e3f22', LWOOD = '#d8975a', BRASS = '#d8a640', DBRASS = '#7a5a20', INKC = '#20182a', SKY2 = '#4a3f8a';

  var GAME_TITLE = 'DOT DASH';
  var BPM = 132;
  var SPB = 60 / BPM;              // 1拍 約0.455秒
  var LEAD = 0.06;
  var PERFECT_W = 0.055, GOOD_W = 0.11, OFF_W = 0.2;
  var READY_T = 0.8;
  var TIME_LIMIT = 14;
  var MISS_MAX = 4;
  var HIT_STOP = 0.4;
  var SHORT_D = 0.09, LONG_D = 0.3;
  var SLOT = 120;
  var PRINT_Y = Math.round(H * 0.58);
  var BRACKET_Y = PRINT_Y - SLOT;
  var TAPE_X = 540, TAPE_W = 230, TAPE_TOP = 330;
  var KEY_Y = Math.round(H * 0.86);

  // 小節 [拍数, 区間]。A=行進 / B=ワルツ / C=早打ち
  var SONG_BARS = [[4, 'A'], [4, 'A'], [4, 'A'], [3, 'B'], [3, 'B'], [3, 'B'], [4, 'C'], [4, 'C']];
  // 受信 [受信の拍, 0=点 1=線]。打つのは次の拍の頭
  var SONG_CUES = [[4, 0], [6, 1], [8, 1], [10, 0], [12, 1], [14, 0], [15, 1], [17, 0], [18, 0], [21, 0], [22, 1], [23, 0], [25, 1], [26, 1], [27, 0]];
  var SONG_END = 29;
  var DEMO_BARS = [[4, 'A'], [4, 'A'], [3, 'B'], [3, 'B']];
  var DEMO_CUES = [[4, 0], [6, 1], [8, 1], [10, 0]];
  var DEMO_END = 13;
  var DEMO_FAIL = 1;               // デモの2枚目は札を取り違える
  var SEC_COL = { A: GOLD, B: GREEN, C: RED };

  // ---- スプライト(暗い輪郭+ハイライトの16bit) ----
  var OP_IDLE = [
    '...pppppppp...',
    '..pohhhhhhop..',
    '.pohhhhhhhhop.',
    'kvvvvvvvvvvvvk',
    'kohsssssssshok',
    'kos.es..se.sok',
    '.osssssssssso.',
    '..ossshhssso..',
    '...osssssso...',
    '..occcbbccco..',
    '.occcbbbbccco.',
    'occcbbbbbbccco',
    'occbbbbbbbbcco',
    'oaacbbbbbbcaao',
    'oaa.bbbbbb.aao',
    'osa.bbbbbb.aso',
    '.ss.oooooo.ss.'
  ];
  var OP_LISTEN = [
    '...pppppppp...',
    '..pohhhhhhop..',
    '.pohhhhhhhhop.',
    'kvvvvvvvvvvvvk',
    'sohsssssssshos',
    'sos.es..se.sos',
    'asssssssssssa.',
    'a.ossshhssso.a',
    'a..osssssso..a',
    'aaocccbbccocaa',
    '.occcbbbbccco.',
    'occcbbbbbbccco',
    'occbbbbbbbbcco',
    'occcbbbbbbccco',
    '.oo.bbbbbb.oo.',
    '....bbbbbb....',
    '....oooooo....'
  ];
  var OP_STAMP = [
    '...pppppppp...',
    '..pohhhhhhop..',
    '.pohhhhhhhhop.',
    'kvvvvvvvvvvvvk',
    'kohsssssssshok',
    'kos.es..se.sok',
    '.osssssssssso.',
    '..osssmmssso..',
    '...osssssso...',
    '..occcbbccco..',
    '.occcbbbbccco.',
    'occcbbbbbbccco',
    'occbbbbbbbbcco',
    'occcbbbbbbccco',
    '.oo.bbbbbb.oo.',
    '.aa.bbbbbb.aa.',
    'ossooooooooss.'
  ];
  var OP_PAL = { o: OUT, p: '#c8c8d8', h: '#4a2c1a', k: '#505068', v: GREEN, s: '#f0b088', e: OUT, m: RED, c: PAPER, b: '#8a3a2a', a: '#e8e0c8' };
  var MAST = ['..o..', '.ooo.', 'o.o.o', '.ooo.', 'o.o.o', '.ooo.', 'o.o.o', 'ooooo'];
  var BULB = ['.ggg.', 'gyyyg', 'gyyyg', '.ggg.', '.bbb.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, cues, endBeat, running, songT, schedB, beatN, readyT, realT, hitStop;
  var score, combo, maxCombo, perfects, goods, misses, hits, fastHits;
  var over, won, outroT, prevBest, ms10, beatPulse, keyT, opT, missFx, cards, blots, secMiss, lastSec, bellT;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function buildSong() {
    var defBars = demoMode ? DEMO_BARS : SONG_BARS;
    var defCues = demoMode ? DEMO_CUES : SONG_CUES;
    bars = [];
    var b0 = 0;
    for (var i = 0; i < defBars.length; i++) { bars.push({ start: b0, len: defBars[i][0], sec: defBars[i][1] }); b0 += defBars[i][0]; }
    cues = [];
    for (var k = 0; k < defCues.length; k++) {
      var tb = defCues[k][0];
      cues.push({ tb: tb, ab: tb + 1, tT: tb * SPB, aT: (tb + 1) * SPB, type: defCues[k][1], res: '', idx: k, sec: barAt(tb).sec });
    }
    endBeat = demoMode ? DEMO_END : SONG_END;
  }

  function barIndex(beat) {
    for (var i = bars.length - 1; i >= 0; i--) if (beat >= bars[i].start) return i;
    return 0;
  }
  function barAt(beat) { return bars[Math.min(bars.length - 1, Math.max(0, barIndex(beat)))]; }
  // 次の区間への切り替わりを予告する小節か(区間の最後の小節)
  function announceSec(bi) {
    if (bi + 1 >= bars.length) return '';
    return bars[bi + 1].sec !== bars[bi].sec ? bars[bi + 1].sec : '';
  }
  function secMeter(sec) { for (var i = 0; i < bars.length; i++) if (bars[i].sec === sec) return bars[i].len; return 4; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong();
    running = demoMode; songT = 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; hits = 0; fastHits = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; ms10 = false;
    beatPulse = 0; keyT = [0, 0]; opT = 0; missFx = null; cards = []; blots = []; secMiss = {}; lastSec = 'A'; bellT = 0;
  }

  // ---- テープ: 拍の頭の直前0.09秒で1枠ぶん滑り上がる(印は拍の頭ちょうどに真鍮の枠へ収まる) ----
  function tapeS(t) {
    var u = t / SPB;
    var i = Math.floor(u), f = u - i;
    var w = 0.09 / SPB;
    var e = f < 1 - w ? 0 : (f - (1 - w)) / w;
    e = e * e * (3 - 2 * e);
    return i + e;
  }

  // ---- 伴奏(オリジナル)。区間ごとに 行進/ワルツ/早打ち の刻み。受信音(高いサイン波)より低い音域に置く ----
  var MEL_A = ['D4', 'F#4', 'A4', 'F#4', 'G4', 'E4', 'C#4', 'E4'];
  var BASS_A = ['D2', 'A2', 'D2', 'A2', 'G2', 'D2', 'A2', 'E2'];
  var MEL_B = ['B3', 'D4', 'D4', 'A3', 'C#4', 'C#4', 'G3', 'B3', 'B3'];
  var BASS_B = ['G2', 'D2', 'A2'];
  var MEL_C = [['E4', 'G4'], ['A4', 'G4'], ['E4', 'D4'], ['E4', 'R']];
  var BASS_C = [['E2', 'E3'], ['E2', 'E3'], ['C2', 'C3'], ['D2', 'D3']];
  function playAccomp(b) {
    if (demoMode || b >= endBeat) return;
    var bi = barIndex(b), bar = bars[bi], pos = b - bar.start;
    if (bi === 0) {
      game.audio.tone(pos === 0 ? 1400 : 1000, 0.04, { wave: 'square', volume: 0.05 });
      game.audio.melody([[MEL_A[pos], 1]], { tempo: BPM, wave: 'triangle', volume: 0.035, bass: [[BASS_A[pos], 1]], bassWave: 'triangle', bassVolume: 0.09 });
      return;
    }
    if (bar.sec === 'A') {
      game.audio.melody([[MEL_A[b % 8], 1]], { tempo: BPM, wave: 'square', volume: 0.03, bass: [[BASS_A[b % 8], 1]], bassWave: 'triangle', bassVolume: 0.1 });
      if (pos % 2 === 0) game.audio.tone(90, 0.1, { wave: 'triangle', volume: 0.16, slide: -40 });
      else game.audio.tone(2200, 0.03, { wave: 'square', volume: 0.025 });
    } else if (bar.sec === 'B') {
      var mi = ((bi - 3) * 3 + pos) % MEL_B.length;
      game.audio.melody([[MEL_B[mi], 1]], { tempo: BPM, wave: 'triangle', volume: 0.04, bass: pos === 0 ? [[BASS_B[(bi - 3) % 3], 1]] : [['R', 1]], bassWave: 'triangle', bassVolume: 0.11 });
      if (pos === 0) game.audio.tone(85, 0.12, { wave: 'triangle', volume: 0.15, slide: -40 });
      else { game.audio.tone(330, 0.06, { wave: 'square', volume: 0.025 }); game.audio.tone(392, 0.06, { wave: 'square', volume: 0.02 }); }
    } else {
      var mc = MEL_C[pos % 4], bc = BASS_C[pos % 4];
      game.audio.melody([[mc[0], 0.5], [mc[1], 0.5]], { tempo: BPM, wave: 'square', volume: 0.03, bass: [[bc[0], 0.5], [bc[1], 0.5]], bassWave: 'triangle', bassVolume: 0.1 });
      game.audio.tone(100, 0.08, { wave: 'triangle', volume: 0.14, slide: -40 });
      game.audio.tone(2600, 0.02, { wave: 'square', volume: 0.02 });
    }
  }

  function onBeat(b) {
    beatPulse = 1;
    if (b >= endBeat) return;
    var bi = barIndex(b), bar = bars[bi];
    // 受信音: 拍の頭で鳴り始める(短い/長い)
    for (var i = 0; i < cues.length; i++) {
      if (cues[i].tb === b) {
        var d = cues[i].type ? LONG_D : SHORT_D;
        sfx(880, d, { wave: 'sine', volume: 0.13 });
        sfx(1760, d, { wave: 'sine', volume: 0.025 });
      }
    }
    if (b === bar.start) {
      // 切り替わり予告: 区間の最後の小節の頭で呼び鈴
      var nx = announceSec(bi);
      if (nx) { bellT = 1; sfx(1319, 0.12, { wave: 'sine', volume: 0.07 }); sfx(988, 0.2, { wave: 'sine', volume: 0.06 }); }
      // 区間が変わった頭: 前の区間がノーミスならボーナス
      if (bar.sec !== lastSec) {
        if (!demoMode && !secMiss[lastSec]) {
          score += 200;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup('BONUS', W / 2, 520, { color: SEC_COL[lastSec], size: 72 });
        }
        lastSec = bar.sec;
        sfx(523, 0.05, { wave: 'square', volume: 0.05 });
      }
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < endBeat && songT >= schedB * SPB - LEAD) { playAccomp(schedB); schedB++; }
    while (beatN + 1 <= endBeat && songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    for (var j = 0; j < cues.length; j++) {
      var c = cues[j];
      if (!c.res && songT > c.aT + GOOD_W + 0.02) {
        missCue(c, -1);
        if (over || hitStop > 0) return;
      }
    }
    if (songT >= endBeat * SPB + 0.1) {
      running = false;
      if (!demoMode && !over) finish(true);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function answer(z) {
    if (!running || hitStop > 0 || over) return;
    opT = 0.2;
    var best = null, bd = 99;
    for (var i = 0; i < cues.length; i++) {
      var c = cues[i];
      if (c.res) continue;
      var d = Math.abs(songT - c.aT);
      if (d < bd) { bd = d; best = c; }
    }
    if (!best || bd > OFF_W) { stray(z); return; }
    if (bd > GOOD_W || best.type !== z) { missCue(best, z); return; }
    hitCue(best, songT - best.aT);
  }

  function hitCue(c, d) {
    var w = Math.abs(d) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    c.res = w;
    hits++;
    if (c.sec === 'C') fastHits++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += ((w === 'PERFECT' ? 100 : 50) + Math.min(combo, 10) * 10) * (c.sec === 'C' ? 2 : 1);
    cards.push({ type: c.type, bad: false, t: 0 });
    var col = w === 'PERFECT' ? GOLD : PAPER;
    if (demoMode) game.fx.popup(w, TAPE_X, BRACKET_Y - 120, { color: col, size: 46 });
    else game.feedback.good(TAPE_X + 200, BRACKET_Y - 40, { text: c.sec === 'C' ? w + ' x2' : w, color: col, size: w === 'PERFECT' ? 52 : 42, count: 10, volume: 0.1 });
    game.fx.burst(TAPE_X, BRACKET_Y, { color: SEC_COL[c.sec], count: 10, speed: 260 });
    sfx(c.type ? 392 : 523, 0.07, { wave: 'square', volume: 0.06 });
    sfx(c.type ? 784 : 1047, 0.05, { wave: 'triangle', volume: 0.04 });
    if (!demoMode && hits === 10 && !ms10) {
      ms10 = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('NICE 10', W / 2, 600, { color: GOLD, size: 84 });
    }
  }

  function missCue(c, z) {
    c.res = 'miss';
    misses++; combo = 0;
    secMiss[c.sec] = true;
    hitStop = HIT_STOP;
    missFx = { idx: c.idx, t: HIT_STOP };
    cards.push({ type: z < 0 ? c.type : z, bad: true, t: 0 });
    sfx(140, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -50 });
    if (demoMode) { game.fx.popup('MISS', TAPE_X, BRACKET_Y - 120, { color: RED, size: 54 }); game.fx.shake(4, 0.2); }
    else game.feedback.bad(TAPE_X, BRACKET_Y - 120, { text: 'MISS', shake: 9, flashColor: PAPER });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function stray(z) {
    combo = 0;
    blots.push({ x: z ? 810 : 270, y: KEY_Y - 30, life: 0.6 });
    if (demoMode) return;
    game.feedback.bad(z ? 810 : 270, KEY_Y - 160, { text: null, shake: 2, volume: 0.12, flashColor: NAVY });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.3; running = false;
    if (ok) {
      score += Math.max(0, MISS_MAX - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(120 + i * 140, 420 + (i % 3) * 160, { color: [GOLD, GREEN, RED][i % 3], count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function physics(dt) {
    for (var i = blots.length - 1; i >= 0; i--) { blots[i].life -= dt; if (blots[i].life <= 0) blots.splice(i, 1); }
    for (var k = 0; k < cards.length; k++) cards[k].t += dt;
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (missFx) missFx.t = hitStop;
      if (hitStop <= 0) missFx = null;
      return;
    }
    stepPlay(dt);
    physics(dt);
  }

  // ---- 入力: 左半分=点の札 / 右半分=線の札 ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var z = x < W / 2 ? 0 : 1;
    keyT[z] = 0.14;
    game.audio.tone(z ? 300 : 420, 0.03, { wave: 'square', volume: 0.04 });
    answer(z);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: OUT, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function bevel(x, y, w, h, base, hi, lo) {
    game.draw.rect(x, y, w, h, OUT);
    game.draw.rect(x + 4, y + 4, w - 8, h - 8, base);
    game.draw.rect(x + 4, y + 4, w - 8, 6, hi);
    game.draw.rect(x + 4, y + h - 10, w - 8, 6, lo);
  }
  function mark(cx, cy, type, grow, col) {
    // 短い音=点 / 長い音=線。grow(0..1)は線が伸びた割合
    var len = type ? 44 + 150 * grow : 44;
    game.draw.circle(cx - len / 2 + 22, cy, 22, col);
    game.draw.circle(cx + len / 2 - 22, cy, 22, col);
    if (len > 44) game.draw.rect(cx - len / 2 + 22, cy - 22, len - 44, 44, col);
  }

  function drawRoom() {
    var t = game.time.elapsed;
    // 遠景: 窓の外の夜空と電波塔
    game.draw.gradient(230, 1240, [[0, DWOOD], [1, '#4a2a16']]);
    game.draw.rect(650, 320, 380, 450, OUT);
    game.draw.gradient(330, 760, [[0, NIGHT], [0.6, NAVY], [1, SKY2]]);
    game.draw.rect(0, 320, 660, 450, DWOOD);
    game.draw.rect(1020, 320, 60, 450, DWOOD);
    for (var s = 0; s < 14; s++) {
      var sx = 670 + (s * 97) % 340, sy = 345 + (s * 61) % 260;
      game.draw.rect(sx, sy, 4, 4, PAPER, 0.4 + 0.4 * Math.abs(Math.sin(t * 1.5 + s)));
    }
    for (var m = 0; m < 6; m++) game.draw.rect(660 + m * 64, 700 - (m % 3) * 30, 90, 70 + (m % 3) * 30, '#1e1a40');
    game.draw.sprite(MAST, { o: '#0c0c20' }, 900, 560, 22, { anchor: 'center' });
    if (Math.floor(t * 1.5) % 2 === 0) { game.draw.circle(900, 476, 10, RED); game.draw.circle(900, 476, 22, RED, 0.3); }
    // 窓枠(十字の桟)
    game.draw.rect(830, 330, 14, 430, LWOOD);
    game.draw.rect(660, 530, 360, 14, LWOOD);
    game.draw.rect(650, 760, 380, 16, LWOOD);
    // 中景: 板張りの壁と棚の機器
    for (var p = 0; p < 10; p++) {
      var px = p * 66;
      if (px > 640) break;
      game.draw.rect(px, 320, 4, 900, '#4a2a16');
      game.draw.rect(px + 6, 320, 3, 900, WOOD, 0.4);
    }
    game.draw.rect(20, 560, 390, 20, LWOOD);
    game.draw.rect(20, 580, 390, 8, OUT, 0.5);
    for (var bx = 0; bx < 3; bx++) {
      bevel(30 + bx * 128, 440, 116, 120, bx === 1 ? '#5a6070' : '#4a5060', '#8a90a0', '#2a3040');
      game.draw.circle(88 + bx * 128, 495, 24, PAPER);
      game.draw.line(88 + bx * 128, 495, 88 + bx * 128 + Math.cos(t * (1 + bx) + bx) * 18, 495 + Math.sin(t * (1 + bx) + bx) * 18, OUT, 4);
    }
    // 区間の信号灯(行進=金 / ワルツ=緑 / 早打ち=赤)。切り替わりの小節は次の色で点滅
    var bi = barIndex(Math.max(0, beatN));
    var cur = bars[bi].sec, nx = announceSec(bi);
    var lampCol = SEC_COL[cur];
    if (nx && Math.floor(t * 8) % 2 === 0) lampCol = SEC_COL[nx];
    game.draw.rect(828, 800, 24, 40, BRASS);
    game.draw.sprite(BULB, { g: OUT, y: lampCol, b: DBRASS }, 840, 870, 16, { anchor: 'center' });
    game.draw.circle(840, 862, 70 + beatPulse * 14, lampCol, 0.16);
    // 電文の控え(吊るした札)
    game.draw.line(30, 250, 540, 272, '#e8d8b0', 3);
    game.draw.line(540, 272, 1050, 250, '#e8d8b0', 3);
    for (var c = 0; c < cards.length && c < 16; c++) {
      var cd = cards[c];
      var cx = 62 + c * 64, cy = 258 + Math.abs(cx - 540) * -0.04 + 20 + Math.sin(t * 2 + c) * 2;
      var drop = clamp(cd.t / 0.2, 0, 1);
      cy = cy - (1 - drop) * 30;
      game.draw.rect(cx - 24, cy, 48, 64, OUT);
      game.draw.rect(cx - 20, cy + 4, 40, 56, cd.bad ? '#e8b0a0' : PAPER);
      if (cd.type) game.draw.rect(cx - 14, cy + 26, 28, 10, INKC);
      else game.draw.circle(cx, cy + 31, 7, INKC);
      if (cd.bad) game.draw.line(cx - 16, cy + 8, cx + 16, cy + 54, RED, 5);
      game.draw.rect(cx - 5, cy - 8, 10, 14, BRASS);
    }
  }

  function drawOperator() {
    var art = OP_IDLE;
    var printing = false;
    for (var i = 0; i < cues.length; i++) {
      var e = songT - cues[i].tT;
      if (e >= 0 && e < (cues[i].type ? LONG_D : SHORT_D)) printing = true;
    }
    if (opT > 0) art = OP_STAMP;
    else if (printing) art = OP_LISTEN;
    var bob = beatPulse > 0.6 ? -6 : 0;
    // 床影は机の下なので椅子の背だけ
    game.draw.rect(110, 1010, 250, 30, OUT, 0.4);
    game.draw.sprite(art, OP_PAL, 236, 1030 + bob, 15, { anchor: 'center' });
    if (printing) {
      game.draw.circle(126, 952 + bob, 12, GOLD, 0.8);
      game.draw.circle(346, 952 + bob, 12, GOLD, 0.8);
    }
  }

  function drawMachine() {
    var st = tapeS(songT);
    // 紙テープ
    game.draw.rect(TAPE_X - TAPE_W / 2 - 6, TAPE_TOP, TAPE_W + 12, PRINT_Y + 70 - TAPE_TOP, OUT);
    game.draw.rect(TAPE_X - TAPE_W / 2, TAPE_TOP, TAPE_W, PRINT_Y + 70 - TAPE_TOP, PAPER);
    // 送り穴(拍ごとに上がる)
    var off = (st % 1) * SLOT;
    for (var h = -1; h < 9; h++) {
      var hy = PRINT_Y + 60 - h * SLOT / 2 - (off / 2) % (SLOT / 2);
      if (hy < TAPE_TOP + 6 || hy > PRINT_Y + 64) continue;
      game.draw.rect(TAPE_X - TAPE_W / 2 + 8, hy, 10, 10, '#c8b488');
    }
    game.draw.roundTop = null;
    game.draw.rect(TAPE_X - TAPE_W / 2 - 40, TAPE_TOP - 26, TAPE_W + 80, 34, DBRASS);
    game.draw.rect(TAPE_X - TAPE_W / 2 - 40, TAPE_TOP - 26, TAPE_W + 80, 8, BRASS);
    // 真鍮の枠(打つ位置)。打つ拍が近いと金に光る
    var due = null;
    for (var i = 0; i < cues.length; i++) {
      var c = cues[i];
      if (!c.res && songT >= c.tT && songT <= c.aT + GOOD_W) { due = c; break; }
    }
    var glow = due ? clamp(1 - (due.aT - songT) / SPB, 0, 1) : 0;
    var bcol = due ? GOLD : BRASS;
    game.draw.rect(TAPE_X - TAPE_W / 2 - 30, BRACKET_Y - SLOT / 2, 22, SLOT, bcol);
    game.draw.rect(TAPE_X + TAPE_W / 2 + 8, BRACKET_Y - SLOT / 2, 22, SLOT, bcol);
    game.draw.rect(TAPE_X - TAPE_W / 2 - 30, BRACKET_Y - SLOT / 2, 50, 10, bcol);
    game.draw.rect(TAPE_X - TAPE_W / 2 - 30, BRACKET_Y + SLOT / 2 - 10, 50, 10, bcol);
    game.draw.rect(TAPE_X + TAPE_W / 2 - 20, BRACKET_Y - SLOT / 2, 50, 10, bcol);
    game.draw.rect(TAPE_X + TAPE_W / 2 - 20, BRACKET_Y + SLOT / 2 - 10, 50, 10, bcol);
    if (due) {
      var gap = (1 - glow) * 60;
      game.draw.rect(TAPE_X - TAPE_W / 2 - 54 - gap, BRACKET_Y - 8, 26, 16, GOLD, 0.5 + glow * 0.5);
      game.draw.rect(TAPE_X + TAPE_W / 2 + 28 + gap, BRACKET_Y - 8, 26, 16, GOLD, 0.5 + glow * 0.5);
    }
    // 印(受信の拍から紙と一緒に上がる)
    for (var k = 0; k < cues.length; k++) {
      var q = cues[k];
      var e = songT - q.tT;
      if (e < 0) continue;
      var y = PRINT_Y - (st - q.tb) * SLOT;
      if (y < TAPE_TOP + 30) continue;
      var grow = q.type ? clamp((e - SHORT_D) / (LONG_D - SHORT_D), 0, 1) : 0;
      if (missFx && missFx.idx === q.idx) {
        var sc = 1.15 + (HIT_STOP - missFx.t) * 0.9;
        game.draw.rect(TAPE_X - 110 * sc, y - 40 * sc, 220 * sc, 80 * sc, '#ffffff');
        mark(TAPE_X, y, q.type, 1, RED);
        continue;
      }
      mark(TAPE_X, y, q.type, grow, INKC);
      if (q.res && q.res !== 'miss') { game.draw.line(TAPE_X + 84, y - 4, TAPE_X + 94, y + 10, GREEN, 6); game.draw.line(TAPE_X + 94, y + 10, TAPE_X + 112, y - 16, GREEN, 6); }
      if (q.res === 'miss') { game.draw.line(TAPE_X + 84, y - 14, TAPE_X + 110, y + 12, RED, 6); game.draw.line(TAPE_X + 110, y - 14, TAPE_X + 84, y + 12, RED, 6); }
    }
    // 受信機の筐体とペン
    var pen = false;
    for (var n = 0; n < cues.length; n++) { var ee = songT - cues[n].tT; if (ee >= 0 && ee < (cues[n].type ? LONG_D : SHORT_D)) pen = true; }
    bevel(TAPE_X - 190, PRINT_Y + 50, 380, 170, BRASS, '#ffe08a', DBRASS);
    game.draw.rect(TAPE_X - 150, PRINT_Y + 90, 300, 70, '#3a2a1a');
    game.draw.circle(TAPE_X - 100, PRINT_Y + 125, 24, pen ? GOLD : '#6a5030');
    if (pen) game.draw.circle(TAPE_X - 100, PRINT_Y + 125, 44, GOLD, 0.3);
    game.draw.circle(TAPE_X + 100, PRINT_Y + 125, 20, OUT);
    game.draw.line(TAPE_X + 100, PRINT_Y + 125, TAPE_X + 100 + Math.cos(songT * 6) * 16, PRINT_Y + 125 + Math.sin(songT * 6) * 16, PAPER, 4);
    game.draw.rect(TAPE_X - 8, PRINT_Y + 30, 16, 40 - (pen ? 14 : 0), INKC);
  }

  function drawDesk() {
    game.draw.rect(0, 1240, W, 200, DWOOD);
    game.draw.rect(0, 1240, W, 16, LWOOD);
    game.draw.rect(0, 1256, W, 6, OUT, 0.5);
    for (var g = 0; g < 6; g++) game.draw.line(0, 1290 + g * 26, W, 1296 + g * 26, '#5a3018', 3);
  }

  // 親指ゾーン: 点の札(丸い鍵)と線の札(長い鍵)
  function drawKeys() {
    game.draw.gradient(1440, H, [[0, '#4a2a16'], [1, '#24140a']]);
    game.draw.rect(0, 1440, W, 8, OUT);
    var due = false;
    for (var i = 0; i < cues.length; i++) { var c = cues[i]; if (!c.res && songT >= c.tT && songT <= c.aT + GOOD_W) due = true; }
    var pulse = due ? 0.3 + 0.5 * beatPulse : 0;
    // 点の鍵
    var d0 = keyT[0] > 0 ? 12 : 0;
    game.draw.circle(270, KEY_Y + 26, 168, OUT);
    game.draw.circle(270, KEY_Y + 14 + d0, 160, DBRASS);
    game.draw.circle(270, KEY_Y + d0, 150, keyT[0] > 0 ? GOLD : BRASS);
    game.draw.circle(250, KEY_Y - 50 + d0, 60, '#ffe8a0', 0.35);
    game.draw.circle(270, KEY_Y + d0, 112, PAPER);
    game.draw.circle(270, KEY_Y + d0, 40, INKC);
    if (pulse > 0) game.draw.circle(270, KEY_Y + d0, 176, GOLD, pulse * 0.35);
    // 線の鍵
    var d1 = keyT[1] > 0 ? 12 : 0;
    bevel(600, KEY_Y - 130 + d1, 420, 270, keyT[1] > 0 ? GOLD : BRASS, '#ffe8a0', DBRASS);
    game.draw.rect(640, KEY_Y - 88 + d1, 340, 186, PAPER);
    game.draw.rect(690, KEY_Y - 22 + d1, 240, 52, INKC);
    if (pulse > 0) game.draw.rect(590, KEY_Y - 140 + d1, 440, 290, GOLD, pulse * 0.25);
    for (var b = 0; b < blots.length; b++) game.draw.circle(blots[b].x, blots[b].y, 30, INKC, clamp(blots[b].life, 0, 1) * 0.6);
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, NIGHT], [1, NAVY]]);
    game.draw.rect(0, 222, W, 8, BRASS);
    label('SCORE ' + score, 40, 62, 42, PAPER, 'left');
    label('BEST ' + prevBest, 40, 112, 28, GOLD, 'left');
    label(hits + ' / ' + cues.length, W - 40, 62, 42, PAPER, 'right');
    for (var i = 0; i < MISS_MAX; i++) game.draw.sprite(BULB, { g: OUT, y: i < MISS_MAX - misses ? GOLD : '#3a3a4a', b: DBRASS }, W - 230 + i * 56, 116, 7, { anchor: 'center' });
    // 拍ランプ: 今の小節の拍数ぶん。受信の拍=波、打つ拍=鍵の印
    var bi = barIndex(Math.max(0, beatN));
    var bar = bars[bi];
    var cur = beatN >= 0 ? beatN - bar.start : -1;
    var x0 = 540 - (bar.len - 1) * 56;
    for (var b = 0; b < bar.len; b++) {
      var lx = x0 + b * 112, ly = 176, gb = bar.start + b;
      var on = b === cur;
      game.draw.circle(lx, ly, 30, OUT);
      game.draw.circle(lx, ly, 26, on ? SEC_COL[bar.sec] : '#3a3560');
      if (on) game.draw.circle(lx, ly, 40, SEC_COL[bar.sec], 0.3 * beatPulse);
      for (var k = 0; k < cues.length; k++) {
        if (cues[k].tb === gb) { game.draw.line(lx - 12, ly, lx - 4, ly - 10, PAPER, 4); game.draw.line(lx - 4, ly - 10, lx + 4, ly + 10, PAPER, 4); game.draw.line(lx + 4, ly + 10, lx + 12, ly, PAPER, 4); }
        if (cues[k].ab === gb) game.draw.rect(lx - 9, ly - 9, 18, 18, INKC);
      }
    }
    // 次の拍型の予告(点滅する点の列)
    var nx = announceSec(bi);
    if (nx && Math.floor(game.time.elapsed * 6) % 2 === 0) {
      var nm = secMeter(nx);
      game.draw.line(x0 + bar.len * 112 - 40, 176, x0 + bar.len * 112 - 16, 176, SEC_COL[nx], 6);
      for (var m = 0; m < nm; m++) game.draw.circle(x0 + bar.len * 112 + m * 26, 176, 9, SEC_COL[nx]);
    }
    if (combo >= 2) label(combo + ' COMBO', 40, 180, 28, GOLD, 'left');
    var progress = clamp(songT / (endBeat * SPB), 0, 1);
    game.draw.rect(0, 224, W * progress, 6, GOLD);
  }

  function drawScene() {
    drawRoom();
    drawDesk();
    drawOperator();
    drawMachine();
    drawKeys();
  }

  function drawResult(t) {
    var y0 = H * 0.25, hh = H * 0.37;
    bevel(60, y0, W - 120, hh, NIGHT, NAVY, OUT);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 92, won ? GOLD : RED);
    label('SCORE ' + score, W / 2, H * 0.36, 56, PAPER);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 30, PAPER);
    label(hits + ' / ' + cues.length, W / 2, H * 0.45, 50, PAPER);
    label('COMBO ' + maxCombo + '   x2 ' + fastHits, W / 2, H * 0.49, 36, GREEN);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.54, 56, Math.floor(t * 6) % 2 ? GOLD : RED);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 40, GOLD);
    if (!won) {
      var left = 0;
      for (var i = 0; i < cues.length; i++) if (!cues[i].res) left++;
      label('あと' + Math.max(1, left) + '枚', W / 2, H * 0.215, 56, RED);
    }
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 34, PAPER);
  }

  // ---- ATTRACT: 実ロジックでゴーストが札を打つ。2枚目は札を取り違えてMISS、3小節目からワルツに切り替わる ----
  var demo = { t: 0, done: {}, x: 270, press: 0 };
  var DEMO_LEN = DEMO_END * SPB + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.press = 0; }
    if (demo.press > 0) demo.press -= dt;
    var next = null;
    for (var i = 0; i < cues.length; i++) if (!cues[i].res && !demo.done[cues[i].idx]) { next = cues[i]; break; }
    if (next && running && hitStop <= 0) {
      var z = next.idx === DEMO_FAIL ? 1 - next.type : next.type;
      if (songT > next.tT + SHORT_D + 0.04) demo.x += ((z ? 810 : 270) - demo.x) * Math.min(1, dt * 10);
      if (songT >= next.aT - 0.004) {
        demo.done[next.idx] = true;
        keyT[z] = 0.14; demo.press = 0.16;
        answer(z);
      }
    }
    tickWorld(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (opT > 0) opT -= dt;
    if (bellT > 0) bellT -= dt;
    for (var k = 0; k < 2; k++) if (keyT[k] > 0) keyT[k] -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, KEY_Y + (demo.press > 0 ? 10 : -20 + Math.sin(t * 3) * 6), { press: demo.press > 0, scale: 14 });
      game.draw.gradient(0, 230, [[0, NIGHT], [1, NAVY]]);
      game.draw.rect(0, 222, W, 8, BRASS);
      label(GAME_TITLE, W / 2, 96 + Math.sin(t * 3) * 4, 92, GOLD);
      label('HI-SCORE ' + game.best, W / 2, 182, 34, PAPER);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.965, 42, GOLD);
      else label('TAP TO START', W / 2, H * 0.965, 40, PAPER);
      return;
    }

    if (state === S.RESULT) {
      physics(dt);
      drawScene();
      drawHud();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    if (over) {
      outroT -= dt;
      if (hitStop > 0) { hitStop -= dt; if (missFx) missFx.t = hitStop; if (hitStop <= 0) missFx = null; }
      else physics(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, cards: hits, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, fastHits: fastHits };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 3) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.42, W, 170, NIGHT, 0.88);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 90, 108, GOLD);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.47, 100, won ? GOLD : RED);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
