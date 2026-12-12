// K-DS-0057v3-new-year-ladder-sway-hold.js
// 梯子乗りの支え手 — 跳ねる拍(タッ・カ)に乗って左右に揺れる梯子の先を読み、揺れ切る拍の点でその側を押して支え、上の演者の重心を保ち続ける
// 操作: 画面の左半分=左の支え棒、右半分=右の支え棒(押した瞬間で判定)。梯子は跳ねる8分(拍の頭=タッ、拍の2/3=カ)に乗って左右へ揺れ、揺れ切る点で止まる。揺れ切った側を、その拍の点で押すと揺れが小さくなる(ずれでPERFECT/GOOD)。演者が片足を大きく張り出す技(0.6秒前に赤い山形と拍子木の音で予告)は、同じ側へ二度続けて揺れる。押し漏らし・反対側・拍外れはMISSで揺れが大きくなる。拍と関係ない押しは梯子がきしむだけ(少し揺れる)。揺れが限界に近いと画面の縁が赤く点滅し警告音
// 終わり: 112BPMの跳ねる4拍子・前奏1小節+7小節(約17秒・揺れ切り43回)を落とさずに支え切ればCLEAR(判定点+連続+張り出し技の支え+最後の揺れの小ささBONUS)。揺れが限界を越えると演者は命綱に守られて安全網へふわりと降りてGAME OVER
// @mechanic: balance
// @theme: new_year_ladder_sway_hold
// 世界観: 新年の朝の広場で披露される梯子乗りの演目。法被の若者が梯子の根元で左右の支え棒を握り、跳ねるお囃子に乗って揺れる梯子を拍ごとに押し返し、てっぺんで技を決める演者の重心を保ち続ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・張り出し技を支えた数・最大連続・最後の揺れの小ささ
// スタイル: 8bit PC MONITOR
// @art-direction: fabric
var STYLE = { bg: ['#000055', '#0000aa'], main: ['#ffffff', '#55ffff', '#ff5555'], accent: ['#ffff55', '#55ff55'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit PC MONITOR: 高解像度・8色ベタ。細い線、テキスト枠のUI(二重の細枠)、中間色は横縞ディザで作る
  var NAVY = STYLE.bg[0], BLUE = STYLE.bg[1], WHITE = STYLE.main[0], CYAN = STYLE.main[1], RED = STYLE.main[2];
  var YELLOW = STYLE.accent[0], GREEN = STYLE.accent[1];
  var BLACK = '#000000', LBLUE = '#5555ff', MAGENTA = '#ff55ff', BROWN = '#aa5500';

  var GAME_TITLE = 'LADDER POISE';
  var BPM = 112;
  var SPB = 60 / BPM;            // 約0.536秒
  var KA = 2 / 3;                // 跳ねる裏(拍の2/3)
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.1, OFF_W = 0.15;
  var READY_T = 0.8;
  var TIME_LIMIT = 18;           // 曲は約17秒。放置でも READY 0.8 + 17.1 + 余韻 2.4 ≒ 20秒で終わる
  var N_BEATS = 32;
  var A0 = 0.35, A_MIN = 0.22, A_WARN = 0.72;
  var MAXANG = 0.3;
  var BX = 540, BY = 1330, LEN = 800;   // 梯子の根元と長さ
  var PAD_Y = 1480, PAD_H = 250, STRIP_Y = 1830;
  // [拍の位置(タッ=整数 / カ=+2/3), 揺れ切る側 -1=左 1=右, 張り出し技=1]
  var X = [[4, -1], [5, 1], [6, -1], [7, 1],
    [8, -1], [8 + KA, 1], [9, -1], [9 + KA, 1], [10, -1], [11, 1],
    [12, -1], [12 + KA, 1], [13, -1], [14, -1, 1], [14 + KA, 1], [15, -1],
    [16, 1], [16 + KA, -1], [17, 1], [17 + KA, -1], [18, 1], [19, 1, 1], [19 + KA, -1],
    [20, 1], [21, -1], [21 + KA, 1], [22, -1], [22 + KA, -1, 1], [23, 1],
    [24, -1], [24 + KA, 1], [25, -1], [25 + KA, 1], [26, -1], [26 + KA, 1], [27, -1], [27 + KA, -1, 1],
    [28, 1], [28 + KA, -1], [29, 1], [29 + KA, -1], [30, 1], [31, -1]];
  var DEMO_X = [[1, -1], [1 + KA, 1], [2, -1], [3, -1, 1], [3 + KA, 1], [4, -1], [4 + KA, 1]];
  var DEMO_WRONG = 4;            // デモで反対側を押す揺れ切りの番号
  var DEMO_BEATS = 6;

  // ---- スプライト ----
  var PERF = [
    '....kkkk....',
    '...kkkkkk...',
    '...wwwwww...',
    '...ssssss...',
    '...skssks...',
    '...ssssss...',
    '....smms....',
    '..rrwrrwrr..',
    '.rrrwrrwrrr.',
    's.rrrrrrrr.s',
    's..rrrrrr..s',
    '...rrrrrr...',
    '...bbbbbb...',
    '...bb..bb...',
    '...bb..bb...',
    '...bb..bb...',
    '..ww....ww..'
  ];
  var PERF_LEAN = [
    '.....kkkk...',
    '....kkkkkk..',
    '....wwwwww..',
    '....ssssss..',
    '....skssks..',
    '....ssssss..',
    '.....smms...',
    'ss.rrwrrwrr.',
    '.ssrrwrrwrrr',
    '...rrrrrrr.s',
    '...rrrrrr..s',
    '...rrrrrr...',
    '...bbbbbb...',
    '..bb...bb...',
    '.bb....bb...',
    'bb.....bb...',
    'w......ww...'
  ];
  var PERF_FLAIL = [
    's...kkkk...s',
    '.s.kkkkkk.s.',
    '..swwwwwws..',
    '...ssssss...',
    '...sossos...',
    '...ssssss...',
    '....soos....',
    '..rrwrrwrr..',
    '..rrwrrwrr..',
    '...rrrrrr...',
    '...rrrrrr...',
    '...bbbbbb...',
    '..bb....bb..',
    '.bb......bb.',
    '.b........b.',
    'ww........ww'
  ];
  var PERF_PAL = { k: BLACK, w: WHITE, s: '#ffaa55', r: RED, b: BLUE, m: MAGENTA, o: BLACK };
  var SUP = [
    '....kkkk....',
    '...wwwwww...',
    '...ssssss...',
    '...skssks...',
    '...ssssss...',
    '....ssss....',
    '..nnwnnwnn..',
    '.snnwnnwnns.',
    '.snnnnnnnns.',
    '..nnnnnnnn..',
    '...nnnnnn...',
    '...bbbbbb...',
    '...bb..bb...',
    '...bb..bb...',
    '...bb..bb...',
    '..ww....ww..'
  ];
  var SUP_PAL = { k: BLACK, w: WHITE, s: '#ffaa55', n: LBLUE, b: BLUE };
  var FLASH_PAL = { k: WHITE, w: WHITE, s: WHITE, r: WHITE, b: WHITE, m: WHITE, o: WHITE, n: WHITE };
  var HEAD = ['.kk.', 'kkkk', 'kkkk'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, ext, nBeats, endT, running, songT, schedB, beatN, readyT, realT, hitStop;
  var amp, ampD, perf, sup, pulse, warnT, falling, fallT;
  var score, combo, maxCombo, perfects, goods, misses, lurches, over, won, outroT, prevBest;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function buildSong(list) {
    ext = [];
    for (var i = 0; i < list.length; i++) ext.push({ t: list[i][0] * SPB, side: list[i][1], lurch: !!list[i][2], st: 'wait', res: '', endT: 0, flash: 0, ka: Math.abs(list[i][0] - Math.round(list[i][0])) > 0.1 });
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong(demoMode ? DEMO_X : X);
    nBeats = demoMode ? DEMO_BEATS : N_BEATS;
    endT = nBeats * SPB;
    running = demoMode; songT = demoMode ? -0.2 : 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    amp = A0; ampD = A0;
    perf = { flash: 0, joy: 0 };
    sup = { push: 0, side: 0, flash: 0 };
    pulse = 0; warnT = 0; falling = false; fallT = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; lurches = 0;
    over = false; won = false; outroT = 0; prevBest = game.best;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(オリジナル、跳ねるお囃子。タッ=長く、カ=短く。笛は三角波、太鼓は低音、鉦は拍の頭) ----
  var MEL = [['D5', 'E5'], ['G5', 'A5'], ['B5', 'A5'], ['G5', 'R'], ['A5', 'B5'], ['D6', 'B5'], ['A5', 'G5'], ['E5', 'R'],
    ['G5', 'A5'], ['B5', 'D6'], ['E6', 'D6'], ['B5', 'R'], ['A5', 'G5'], ['E5', 'D5'], ['E5', 'G5'], ['D5', 'R']];
  var ROOT = ['G2', 'D3', 'E2', 'D3'];
  function playBeat(n) {
    if (demoMode) return;
    var bar = Math.floor(n / 4), i = n % 4;
    if (bar === 0) {
      game.audio.melody([[i === 0 ? 'D6' : 'A5', 2 / 3], [1600, 1 / 3]], { tempo: BPM, wave: 'square', volume: 0.035 });
      return;
    }
    var m = MEL[((bar - 1) * 4 + i) % 16];
    game.audio.melody([[m[0], 2 / 3], [m[1], 1 / 3]], { tempo: BPM, wave: 'triangle', volume: 0.06,
      bass: [[ROOT[(bar - 1) % 4], 0.55], ['R', 2 / 3 - 0.55], [i % 2 ? 'A2' : 'B2', 0.25], ['R', 1 / 3 - 0.25]], bassWave: 'triangle', bassVolume: 0.15 });
    if (i === 0) game.audio.melody([[2637, 0.1], ['R', 0.9]], { tempo: BPM, wave: 'square', volume: 0.03 });
  }

  // ---- 揺れ(揺れ切りの点を、跳ねる拍の点でつなぐ) ----
  function swayAt(t) {
    var prevT = 0, prevV = 0;
    for (var i = 0; i < ext.length; i++) {
      var e = ext[i];
      if (t < e.t) {
        var u = clamp((t - prevT) / Math.max(0.05, e.t - prevT), 0, 1);
        var target = e.side * ampD;
        if (i > 0 && ext[i - 1].side === e.side) return e.side * ampD * (1 - 0.75 * Math.sin(Math.PI * u));
        return prevV + (target - prevV) * (1 - Math.cos(Math.PI * u)) / 2;
      }
      prevT = e.t; prevV = e.side * ampD;
    }
    var u2 = clamp((t - prevT) / (SPB * 1.2), 0, 1);
    return prevV * (1 - (1 - Math.cos(Math.PI * u2)) / 2);
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < nBeats && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < nBeats && songT >= (beatN + 1) * SPB) {
      beatN++; pulse = 1;
      if (ampD >= A_WARN) sfx(1760, 0.06, { wave: 'square', volume: 0.04 });
    }
    for (var i = 0; i < ext.length; i++) {
      var e = ext[i];
      if (e.lurch && !e.warned && songT >= e.t - 0.6) { e.warned = true; sfx(1200, 0.03, { wave: 'square', volume: 0.06 }); sfx(900, 0.03, { wave: 'square', volume: 0.05 }); }
      if (e.st === 'wait' && songT > e.t + GOOD_W) { missExt(e, 'none'); if (over || hitStop > 0) return; }
    }
    if (songT >= endT) {
      running = false;
      if (!demoMode && !over) finish(true);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function pushAt(side, t) {
    if (!running || over || hitStop > 0) return;
    sup.push = 0.16; sup.side = side;
    var match = null, md = 9, any = null, ad = 9;
    for (var i = 0; i < ext.length; i++) {
      var e = ext[i];
      if (e.st !== 'wait') continue;
      var d = Math.abs(t - e.t);
      if (e.side === side && d < md) { md = d; match = e; }
      if (d < ad) { ad = d; any = e; }
    }
    if (match && md <= GOOD_W) { holdExt(match, md); return; }
    if (any && ad <= GOOD_W) { missExt(any, 'wrong'); return; }
    if (match && md <= OFF_W) { missExt(match, 'beat'); return; }
    // 拍と関係ない押し: 梯子がきしむだけ
    amp = Math.min(0.99, amp + 0.03);
    sfx(240, 0.06, { wave: 'sawtooth', volume: 0.025, slide: -40 });
  }

  function holdExt(e, d) {
    var w = d <= PERFECT_W ? 'PERFECT' : 'GOOD';
    e.st = 'ok'; e.res = w; e.endT = songT;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') { perfects++; amp = Math.max(A_MIN, amp * 0.78 - 0.02); }
    else { goods++; amp = Math.max(A_MIN, amp * 0.88); }
    score += (w === 'PERFECT' ? 100 : 60) + combo * 5;
    var tp = topXY(e.side * ampD);
    if (e.lurch) {
      lurches++; score += 60;
      game.fx.popup('NICE', tp.x, tp.y - 190, { color: GREEN, size: 60 });
    }
    perf.joy = 0.3;
    var px = e.side < 0 ? 270 : 810;
    if (demoMode) game.fx.popup(w, px, PAD_Y - 70, { color: w === 'PERFECT' ? YELLOW : WHITE, size: 50 });
    else game.feedback.good(px, PAD_Y - 70, { text: w, color: w === 'PERFECT' ? YELLOW : WHITE, size: w === 'PERFECT' ? 54 : 44, count: 10 });
    game.fx.burst(BX + e.side * 120, BY - 300, { color: CYAN, count: 8, speed: 220 });
    sfx(e.ka ? 1320 : 990, 0.05, { wave: 'square', volume: 0.05 });
    sfx(e.ka ? 1980 : 1480, 0.06, { wave: 'triangle', volume: 0.04 });
    if (!demoMode && combo > 0 && combo % 12 === 0) { game.fx.popup(combo + ' COMBO', W / 2, 420, { color: YELLOW, size: 66 }); game.audio.play('se_milestone', 0.45); }
  }

  function missExt(e, why) {
    e.st = 'miss'; e.res = why; e.endT = songT; e.flash = 0.4;
    misses++; combo = 0;
    amp += why === 'wrong' ? 0.26 : (why === 'beat' ? 0.16 : 0.2);
    hitStop = 0.32; perf.flash = 0.36; sup.flash = 0.3;
    var tp = topXY(e.side * ampD);
    sfx(150, 0.25, { wave: 'sawtooth', volume: 0.05, slide: -50 });
    if (demoMode) { game.fx.popup('MISS', tp.x, tp.y - 200, { color: RED, size: 58 }); game.fx.shake(5, 0.2); }
    else game.feedback.bad(tp.x, tp.y - 200, { text: 'MISS', shake: 10, flashColor: WHITE });
    if (amp >= 1) {
      amp = 1;
      if (!demoMode) { falling = true; fallT = 0; finish(false); }
      else amp = 0.9;
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.4; running = false;
    if (ok) {
      var steady = Math.round((1 - clamp(ampD, 0, 1)) * 600);
      score += steady;
      if (ampD < 0.5) game.fx.popup('BONUS', W / 2, 520, { color: YELLOW, size: 72 });
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(140 + i * 135, 420 + (i % 3) * 170, { color: [YELLOW, CYAN, RED, GREEN][i % 4], count: 18, speed: 440 });
      game.fx.flash(YELLOW, 0.2);
    } else {
      game.audio.play('se_failure', 0.5);
    }
    if (ok && score > prevBest && prevBest > 0) {
      game.fx.popup('NEW RECORD', W / 2, 640, { color: YELLOW, size: 80 });
      game.audio.play('se_milestone', 0.6);
    }
  }

  function tickWorld(dt) {
    if (perf.flash > 0) perf.flash -= dt;
    if (sup.flash > 0) sup.flash -= dt;
    if (hitStop > 0) { hitStop -= dt; return; }
    if (sup.push > 0) sup.push -= dt;
    if (perf.joy > 0) perf.joy -= dt;
    warnT += dt;
    ampD += (amp - ampD) * Math.min(1, dt * 6);
    stepPlay(dt);
  }

  // ---- 入力: 左半分=左の支え棒 / 右半分=右の支え棒 ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || y < 230) return;
    var side = x < W / 2 ? -1 : 1;
    sup.push = 0.16; sup.side = side;
    game.audio.tone(side < 0 ? 520 : 620, 0.025, { wave: 'square', volume: 0.025 });
    if (readyT > 0) return;
    pushAt(side, songT);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 3, { size: sz, color: BLACK, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function frame(x, y, w, h, col) {
    game.draw.line(x, y, x + w, y, col, 2); game.draw.line(x + w, y, x + w, y + h, col, 2);
    game.draw.line(x + w, y + h, x, y + h, col, 2); game.draw.line(x, y + h, x, y, col, 2);
    game.draw.line(x + 8, y + 8, x + w - 8, y + 8, col, 1); game.draw.line(x + w - 8, y + 8, x + w - 8, y + h - 8, col, 1);
    game.draw.line(x + w - 8, y + h - 8, x + 8, y + h - 8, col, 1); game.draw.line(x + 8, y + h - 8, x + 8, y + 8, col, 1);
  }
  function dither(x, y, w, h, col) { for (var yy = y; yy < y + h; yy += 8) game.draw.rect(x, yy, w, 4, col); }
  function chevron(x, y, s, dir, col, w) {
    game.draw.line(x + dir * s, y - s, x - dir * s * 0.2, y, col, w);
    game.draw.line(x - dir * s * 0.2, y, x + dir * s, y + s, col, w);
  }
  function angNow() { return swayAt(songT) * MAXANG; }
  function along(ang, d, off) { return { x: BX + Math.sin(ang) * d + Math.cos(ang) * off, y: BY - Math.cos(ang) * d + Math.sin(ang) * off }; }
  function topXY(v) { var a = v * MAXANG; return along(a, LEN + 70, 0); }

  function drawTown() {
    var t = game.time.elapsed;
    game.draw.gradient(230, 1000, [[0, NAVY], [0.65, BLUE], [1, LBLUE]]);
    dither(0, 860, W, 140, CYAN);
    // 初日の出
    game.draw.circle(820, 900, 120, YELLOW);
    dither(680, 760, 280, 60, YELLOW);
    for (var s = 0; s < 14; s++) {
      var sx = (s * 197 + 40) % 1040 + 20, sy = 260 + (s * 89) % 300;
      if (Math.floor(t * 1.2 + s) % 4) game.draw.rect(sx, sy, 4, 4, WHITE);
    }
    // 凧(文字なし)
    var kx = 190 + Math.sin(t * 0.8) * 30, ky = 420 + Math.cos(t * 1.1) * 20;
    game.draw.line(kx, ky - 50, kx + 40, ky, WHITE, 2); game.draw.line(kx + 40, ky, kx, ky + 50, WHITE, 2);
    game.draw.line(kx, ky + 50, kx - 40, ky, WHITE, 2); game.draw.line(kx - 40, ky, kx, ky - 50, WHITE, 2);
    game.draw.rect(kx - 14, ky - 14, 28, 28, RED);
    game.draw.line(kx, ky + 50, kx - 60, ky + 300, WHITE, 1);
    // 町の屋根並み
    game.draw.rect(0, 1000, W, 330, NAVY);
    for (var r = 0; r < 7; r++) {
      var rx = r * 170 - 30, ry = 980 + (r % 2) * 30;
      for (var k = 0; k < 10; k++) game.draw.rect(rx + k * 9, ry - k * 6 + 54, 190 - k * 18, 6, '#000033');
      game.draw.rect(rx + 30, ry + 60, 130, 90, '#000033');
      game.draw.rect(rx + 70, ry + 90, 20, 20, YELLOW);
    }
    // 広場の地面
    game.draw.rect(0, 1300, W, 140, BROWN);
    dither(0, 1300, W, 140, '#884400');
    // 安全網(両脇の柱に張る)
    game.draw.rect(80, 760, 12, 560, WHITE);
    game.draw.rect(988, 760, 12, 560, WHITE);
    // 網目: 上の綱はほぼまっすぐ、下へいくほどたるむ
    var NN = 20;
    for (var n = 0; n <= NN; n++) {
      var u = n / NN, nx = 92 + u * 896, sg = Math.sin(u * Math.PI);
      game.draw.line(nx, 820 + sg * 16, nx, 860 + sg * 80, WHITE + 'aa', 2);
    }
    for (var m = 0; m <= 4; m++) {
      var f = m / 4;
      for (var q = 0; q < NN; q++) {
        var u1 = q / NN, u2 = (q + 1) / NN;
        var y1 = 820 + Math.sin(u1 * Math.PI) * 16 + f * (40 + Math.sin(u1 * Math.PI) * 64);
        var y2 = 820 + Math.sin(u2 * Math.PI) * 16 + f * (40 + Math.sin(u2 * Math.PI) * 64);
        game.draw.line(92 + u1 * 896, y1, 92 + u2 * 896, y2, m === 0 ? YELLOW : WHITE + 'aa', m === 0 ? 4 : 2);
      }
    }
  }

  function drawLadder(ang) {
    var fl = perf.flash > 0 && Math.floor(perf.flash * 20) % 2 === 0;
    var col = fl ? WHITE : '#ffaa55';
    var l0 = along(ang, 0, -44), l1 = along(ang, LEN, -44), r0 = along(ang, 0, 44), r1 = along(ang, LEN, 44);
    game.draw.line(l0.x, l0.y, l1.x, l1.y, BLACK, 16); game.draw.line(r0.x, r0.y, r1.x, r1.y, BLACK, 16);
    game.draw.line(l0.x, l0.y, l1.x, l1.y, col, 10); game.draw.line(r0.x, r0.y, r1.x, r1.y, col, 10);
    for (var d = 60; d < LEN; d += 58) {
      var a = along(ang, d, -44), b = along(ang, d, 44);
      game.draw.line(a.x, a.y, b.x, b.y, col, 6);
    }
    // 支え棒(根元の若者の手から梯子の中ほどへ)
    var hl = along(ang, 360, -44), hr = along(ang, 360, 44);
    var pl = sup.push > 0 && sup.side < 0, pr = sup.push > 0 && sup.side > 0;
    game.draw.line(380, 1370, hl.x, hl.y, pl ? YELLOW : WHITE, pl ? 10 : 6);
    game.draw.line(700, 1370, hr.x, hr.y, pr ? YELLOW : WHITE, pr ? 10 : 6);
    game.draw.circle(hl.x, hl.y, pl ? 14 : 9, pl ? YELLOW : WHITE);
    game.draw.circle(hr.x, hr.y, pr ? 14 : 9, pr ? YELLOW : WHITE);
  }

  function nextExt() { for (var i = 0; i < ext.length; i++) if (ext[i].st === 'wait') return ext[i]; return null; }

  function drawPerformer(ang) {
    var top = along(ang, LEN, 0);
    var fl = perf.flash > 0 && Math.floor(perf.flash * 20) % 2 === 0;
    var pal = fl ? FLASH_PAL : PERF_PAL;
    var sc = perf.flash > 0 ? 1.2 : 1;
    if (falling) {
      // 命綱に守られて安全網へふわりと降りる
      var k = clamp(fallT / 0.9, 0, 1);
      var y = top.y - 80 + (860 - (top.y - 80)) * k + (k >= 1 ? Math.abs(Math.sin(fallT * 8)) * 20 * Math.max(0, 1.6 - fallT) : 0);
      var x = top.x + (540 - top.x) * k;
      game.draw.line(top.x, top.y, x, y - 40, YELLOW, 2);
      game.draw.sprite(PERF_FLAIL, PERF_PAL, x, y, 7, { anchor: 'center' });
      return;
    }
    var nx = nextExt();
    var art = PERF, flip = false;
    if (perf.flash > 0 || ampD >= A_WARN) art = PERF_FLAIL;
    else if (nx && nx.lurch && nx.t - songT <= 0.6) { art = PERF_LEAN; flip = nx.side > 0; }
    var px = top.x + Math.sin(ang) * 40, py = top.y - 70 - (perf.joy > 0 ? 12 : 0);
    // 命綱(てっぺんの横木と腰をつなぐ)
    game.draw.line(top.x, top.y, px, py + 10, YELLOW, 3);
    game.draw.sprite(art, pal, px, py, 7 * sc, { anchor: 'center', flipX: flip });
    // 張り出し技の予告: 赤い山形が点滅(0.6秒前)
    if (nx && nx.lurch && nx.t - songT <= 0.6 && Math.floor(game.time.elapsed * 10) % 2 === 0) {
      chevron(px + nx.side * 120, py, 34, nx.side, RED, 8);
      chevron(px + nx.side * 170, py, 34, nx.side, RED, 8);
    }
  }

  function drawCrowd() {
    var t = game.time.elapsed;
    for (var i = 0; i < 14; i++) {
      var x = 40 + i * 78;
      if (x > 330 && x < 750) continue;
      var hop = perf.joy > 0 ? Math.abs(Math.sin(t * 9 + i)) * 10 : 0;
      game.draw.sprite(HEAD, { k: i % 3 ? '#000033' : RED }, x, 1300 - hop, 12, { anchor: 'center' });
      game.draw.rect(x - 24, 1318 - hop, 48, 30, i % 2 ? LBLUE : '#000033');
    }
    // 根元の若者
    var fl = sup.flash > 0 && Math.floor(sup.flash * 20) % 2 === 0;
    var lean = sup.push > 0 ? sup.side * 10 : 0;
    game.draw.sprite(SUP, fl ? FLASH_PAL : SUP_PAL, 540 + lean, 1380, 7, { anchor: 'center' });
  }

  function drawPads() {
    // 親指ゾーン: 左右の支え棒のパッド(二重の細枠)と、跳ねる拍の帯
    game.draw.gradient(1440, H, [[0, NAVY], [1, BLACK]]);
    for (var s = -1; s <= 1; s += 2) {
      var x = s < 0 ? 50 : 570, w = 460;
      var on = sup.push > 0 && sup.side === s;
      if (on) game.draw.rect(x, PAD_Y, w, PAD_H, CYAN, 0.25);
      dither(x + 12, PAD_Y + 12, w - 24, PAD_H - 24, on ? '#0000aa' : '#000033');
      frame(x, PAD_Y, w, PAD_H, on ? YELLOW : CYAN);
      var cx = x + w / 2, cy = PAD_Y + PAD_H / 2;
      chevron(cx - s * 40, cy, 46, s, on ? YELLOW : WHITE, 8);
      chevron(cx + s * 30, cy, 46, s, on ? YELLOW : WHITE, 8);
    }
    // 拍の帯: タッ(長い枠)・カ(短い枠)、揺れ切りの点(側は見せない)、進む棒
    var bar = beatN >= 0 ? Math.floor(beatN / 4) : 0;
    var x0 = 90, bw = 225;
    frame(60, STRIP_Y - 50, W - 120, 100, CYAN);
    for (var b = 0; b < 4; b++) {
      var bx = x0 + b * bw;
      var cur = running && beatN === bar * 4 + b;
      game.draw.rect(bx, STRIP_Y - 18, bw * KA - 14, 36, cur ? YELLOW : LBLUE);
      game.draw.rect(bx + bw * KA, STRIP_Y - 12, bw * (1 - KA) - 14, 24, cur ? GREEN : BLUE);
    }
    for (var i = 0; i < ext.length; i++) {
      var e = ext[i];
      var pos = e.t / SPB - bar * 4;
      if (pos < 0 || pos >= 4) continue;
      var ex = x0 + pos * bw;
      var col = e.st === 'ok' ? GREEN : (e.st === 'miss' ? RED : (e.lurch ? RED : WHITE));
      game.draw.rect(ex - 5, STRIP_Y - 40, 10, 22, col);
    }
    if (running) {
      var cpos = songT / SPB - bar * 4;
      if (cpos >= 0 && cpos < 4) game.draw.rect(x0 + cpos * bw - 3, STRIP_Y - 46, 6, 92, WHITE);
    }
  }

  function drawScene() {
    var ang = angNow();
    drawTown();
    drawLadder(ang);
    drawPerformer(ang);
    drawCrowd();
    drawPads();
    // 揺れの限界が近い: 画面の縁が赤く点滅
    if (ampD >= A_WARN && Math.floor(warnT * 6) % 2 === 0) {
      game.draw.rect(0, 230, 18, 1210, RED); game.draw.rect(W - 18, 230, 18, 1210, RED);
    }
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, '#000000', 0.12);
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, BLACK], [1, NAVY]]);
    frame(8, 8, W - 16, 214, CYAN);
    label('SCORE ' + score, 44, 92, 50, WHITE, 'left');
    label('BEST ' + prevBest, 44, 160, 30, YELLOW, 'left');
    // 揺れの大きさメーター(右側が限界)
    var mx = 600, mw = 420, my = 70;
    frame(mx - 12, my - 12, mw + 24, 64, WHITE);
    var fill = clamp(ampD, 0, 1);
    for (var k = 0; k < 20; k++) {
      var on = k / 20 < fill;
      var col = k >= 14 ? RED : (k >= 9 ? YELLOW : GREEN);
      game.draw.rect(mx + k * 21, my, 17, 40, on ? col : '#000033');
    }
    game.draw.line(mx + mw * A_WARN, my - 16, mx + mw * A_WARN, my + 56, RED, 3);
    // 進み(小節の升)と、支えた揺れ切りの数
    var progress = clamp(songT / endT, 0, 1);
    for (var b = 0; b < 8; b++) {
      var done = progress * 8 >= b + 1;
      game.draw.rect(mx + b * 54, 160, 44, 20, done ? CYAN : '#000033');
      game.draw.line(mx + b * 54, 160, mx + b * 54 + 44, 160, CYAN, 1);
    }
    var held = 0;
    for (var e = 0; e < ext.length; e++) if (ext[e].st === 'ok') held++;
    label(held + ' / ' + ext.length, 560, 178, 30, CYAN, 'right');
  }

  function drawResult(t) {
    var y0 = H * 0.24, hh = H * 0.37;
    game.draw.rect(64, y0, W - 128, hh, BLACK, 0.92);
    frame(64, y0, W - 128, hh, won ? YELLOW : RED);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 96, won ? YELLOW : RED);
    label('SCORE ' + score, W / 2, H * 0.36, 60, WHITE);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, CYAN);
    label('NICE x' + lurches + '   COMBO ' + maxCombo, W / 2, H * 0.45, 44, GREEN);
    label(Math.round((1 - clamp(ampD, 0, 1)) * 100) + '%', W / 2, H * 0.495, 44, WHITE);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.545, 58, YELLOW);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.545, 42, YELLOW);
    if (!won) label('あと' + Math.max(0.1, endT - songT).toFixed(1) + '秒', W / 2, H * 0.21, 60, RED);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 36, WHITE);
  }

  // ---- ATTRACT: ゴーストが揺れ切る側を跳ねる拍の点で押す。張り出し技(赤い山形)の同じ側二度押しを見せ、次は反対側を押してMISS(揺れが大きくなる) ----
  var demo = { t: 0, x: 270, y: PAD_Y + 140, press: 0, done: {} };
  var DEMO_LEN = DEMO_BEATS * SPB + 1.2;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.press = 0; }
    tickWorld(dt);
    if (demo.press > 0) demo.press -= dt;
    for (var i = 0; i < ext.length; i++) {
      if (demo.done[i] || ext[i].st !== 'wait') continue;
      var side = i === DEMO_WRONG ? -ext[i].side : ext[i].side;
      var tx = side < 0 ? 270 : 810;
      if (ext[i].t - songT < 0.25) { demo.x += (tx - demo.x) * Math.min(1, dt * 18); }
      if (hitStop <= 0 && songT >= ext[i].t - 0.006) {
        demo.done[i] = true; demo.press = 0.14; demo.x = tx;
        sup.push = 0.16; sup.side = side;
        pushAt(side, songT);
      }
      break;
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    pulse = Math.max(0, pulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y + (demo.press > 0 ? 20 : 0), { press: demo.press > 0, scale: 14 });
      game.draw.gradient(0, 230, [[0, BLACK], [1, NAVY]]);
      frame(8, 8, W - 16, 214, CYAN);
      label(GAME_TITLE, W / 2, 124 + Math.sin(t * 3) * 4, 92, Math.floor(t * 3) % 2 ? YELLOW : WHITE);
      label('HI-SCORE ' + game.best, W / 2, 196, 32, CYAN);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.975, 44, WHITE);
      else label('TAP TO START', W / 2, H * 0.975, 40, YELLOW);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    if (over) {
      outroT -= dt;
      if (hitStop > 0) hitStop -= dt;
      if (falling) fallT += dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, lurch: lurches, maxCombo: maxCombo, steady: Math.round((1 - clamp(ampD, 0, 1)) * 100) };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 2) finish(true);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.4, W, 170, BLACK, 0.85);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4 + 118, 110, YELLOW);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.5, 100, won ? YELLOW : RED);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
