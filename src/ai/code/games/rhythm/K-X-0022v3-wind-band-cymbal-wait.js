// K-X-0022v3-wind-band-cymbal-wait.js
// 最後列のシンバル — 楽団が鳴っているあいだは構えたまま我慢し、音がすっと抜けた静けさの中、自分の出番の拍でだけ大シンバルを一打
// 操作: 画面上部のスコア欄を除く舞台を押すとシンバルを打ち合わせる(押した瞬間で判定)。楽団が鳴っている拍(指揮棒が拍を刻み、左の音量の柱が満ちている)に打つと音がぶつかって崩れMISS。楽団が止むと指揮者は拳を上げて静止し、拍の表示も止まる。その静けさの中で拍を数え続け、譜面台の★の拍で打つとPERFECT/GOOD。指揮者は出番の0.55秒前に指揮棒でこちらを指す(左の太鼓を指したら太鼓の独奏なので打たずに我慢するとNICE)。打った直後のシンバルが震えている間の二打目・休みの拍・出番の見逃しもMISS。前奏の1小節は打っても罰なし
// 終わり: 132BPM・前奏1小節+7小節(約14.5秒・出番6回+太鼓の独奏1回)を MISS 2回以内で終えればCLEAR(判定点+連続+我慢のNICE+残り)。MISS 3回でGAME OVER
// @mechanic: cooldown_tap
// @theme: wind_band_cymbal_wait
// 世界観: 大ホールの舞台に並んだ大きな吹奏楽団の最後列で、シンバル奏者が仲間の音が鳴り続ける間は構えたまま待ち、全員の音が抜けた静けさの中で自分の出番の一打だけを数えて打ち鳴らす
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・決めた出番の数・PERFECT/GOOD/MISS数・我慢できた独奏の数・最大連続
// スタイル: 90s BIG SPRITE
// @art-direction: fabric
var STYLE = { bg: ['#1c1430', '#6a2a3a'], main: ['#e8b84a', '#2a3a7a', '#c86a3a'], accent: ['#ffffff', '#e23a4a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s BIG SPRITE: 画面下1/3を占める巨大な奏者、床の楕円影、背景は横1層、暗い縁取り+ハイライト
  var HALL = STYLE.bg[0], CURTAIN = STYLE.bg[1];
  var GOLD = STYLE.main[0], NAVY = STYLE.main[1], COPPER = STYLE.main[2];
  var WHITE = STYLE.accent[0], RED = STYLE.accent[1];
  var INK = '#120c1c', SKIN = '#f0c09a', HAIR = '#3a2418', DULL = '#7a6436', STAGE = '#8a5a34';

  var TITLE = 'CYMBAL CUE';
  var BPM = 132;
  var SPB = 60 / BPM;               // 1拍 約0.455秒
  var BAR = 4 * SPB;
  var BARS = 8;
  // 拍ごとの譜: T=楽団が鳴る / -=休み(静けさ) / X=自分の出番 / k=太鼓の独奏(打たない)
  var MAP = 'TTTT' + 'TT-X' + 'TTT-' + '-XTT' + 'T-XT' + 'T-k-' + 'XTTT' + '-X-X';
  var DEMO_MAP = 'T-X-' + 'TT-X';
  var DEMO_HITS = [2, 5, 7];        // 2つ目は楽団が鳴っている拍に打ってしまう失敗例
  var PERFECT_W = 0.045, GOOD_W = 0.1, NEAR_W = 0.16;
  var MAX_MISS = 3, HIT_STOP = 0.4, LEAD = 0.06, CUE = 0.55;
  var TIME_LIMIT = 14.9;            // 8小節 = 14.5秒。放置でも READY 0.8 + 14.9 + 余韻 1.6 = 17.3秒で終わる
  var COND_X = 540, COND_Y = Math.round(H * 0.27);
  var PL_X = 540, PL_Y = Math.round(H * 0.84);

  // 伴奏(オリジナルの行進曲)。楽団が鳴る拍だけ音を入れ、休みの拍は本当に無音にする
  var MEL = [
    [['C4', 'E4'], ['G4', 'E4'], ['C5', 'B4'], ['A4', 'G4']],
    [['F4', 'A4'], ['C5', 'A4'], null, null],
    [['G4', 'B4'], ['D5', 'B4'], ['G5', 'F5'], null],
    [null, null, ['E4', 'G4'], ['C5', 'G4']],
    [['A4', 'C5'], null, null, ['D4', 'F4']],
    [['G4', 'E4'], null, null, null],
    [null, ['C4', 'E4'], ['G4', 'C5'], ['E5', 'D5']],
    [null, null, null, null]
  ];
  var BASS = [
    ['C3', 'G2', 'C3', 'G2'], ['F2', 'C3', null, null], ['G2', 'D3', 'G2', null], [null, null, 'C3', 'G2'],
    ['A2', null, null, 'D3'], ['G2', null, null, null], [null, 'C3', 'G2', 'C3'], [null, null, null, null]
  ];

  // ---- スプライト ----
  var PAL = { H: HAIR, S: SKIN, K: INK, J: '#202030', W: WHITE, R: RED, N: NAVY, Y: GOLD, G: '#9a9aa8', C: '#3a3a52' };
  var COND_TOP = ['....GGGGGG....', '...GGGGGGGG...', '...GSSSSSSG...'];
  var COND_BODY = ['.....SSSS.....', '...JJJWWJJJ...', '..JJJJWRJJJJ..', '.JJJJJWWJJJJJ.', '.JJJJJWWJJJJJ.', '.JJJJJJJJJJJJ.'];
  var COND = COND_TOP.concat(['...SKKSSKKS...', '...SKSSSSKS...', '...SSSSSSSS...', '....SSKKSS....']).concat(COND_BODY);
  var COND_HAPPY = COND_TOP.concat(['...SSSSSSSS...', '...KKSSSSKK...', '...SSSSSSSS...', '....SKKKKS....']).concat(COND_BODY);
  var COND_FROWN = COND_TOP.concat(['...KKSSSSKK...', '...SKSSSSKS...', '...SSSSSSSS...', '....SKKKKS....']).concat(COND_BODY);
  var BACKER = ['..HHHH..', '.HHHHHH.', '.HHHHHH.', '..SSSS..', '.CCCCCC.', 'CCCCCCCC', 'CCCCCCCC'];
  var PLAYER = [
    '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HHHHHHHHHH...', '...SHHHHHHHHS...',
    '....HHHHHHHH....', '.....HHRRHH.....', '......HHHH......', '...NNNNSSNNNN...', '.YNNNNNNNNNNNNY.',
    'YYNNNNNNNNNNNNYY', 'NNNNNNNNNNNNNNNN', 'NNNNNNYNNYNNNNNN', 'NNNNNNNNNNNNNNNN'
  ];
  var STAR = ['...Y...', '...Y...', 'YYYYYYY', '.YYYYY.', '..YYY..', '.YY.YY.', 'YY...YY'];
  var NOTE = ['..WW', '..WK', '..W.', 'WWW.', 'WWW.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, map, targets, targetAt, nX, endT, freeUntil, running, songT, schedBar, headN, readyT;
  var beatPulse, level, crashT, vibT, lockT, stopT, happyT, frownT, timpT, judgeW, judgeT, notes;
  var score, perfects, goods, misses, rung, nices, combo, maxCombo, over, won, outroT, prevBest, milestone;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    map = demoMode ? DEMO_MAP : MAP;
    targets = []; targetAt = {}; nX = 0;
    for (var i = 0; i < map.length; i++) {
      var ch = map.charAt(i);
      if (ch === 'X' || ch === 'k') {
        var tg = { t: i * SPB, i: i, kind: ch, res: '' };
        targets.push(tg); targetAt[i] = tg;
        if (ch === 'X') nX++;
      }
    }
    endT = map.length * SPB;
    freeUntil = demoMode ? -1 : BAR - 0.12;
    running = demoMode; songT = 0; schedBar = 0; headN = -1;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; level = 0; crashT = 0; vibT = 0; lockT = 0; stopT = 0; happyT = 0; frownT = 0; timpT = 0;
    judgeW = ''; judgeT = 0; notes = [];
    score = 0; perfects = 0; goods = 0; misses = 0; rung = 0; nices = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= BARS) return;
    var mel = [], bass = [], m = MEL[b], r = BASS[b];
    for (var i = 0; i < 4; i++) {
      if (m[i]) { mel.push([m[i][0], 0.5]); mel.push([m[i][1], 0.5]); } else mel.push(['R', 1]);
      bass.push([r[i] || 'R', 1]);
    }
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.055, bass: bass, bassWave: 'triangle', bassVolume: 0.13 });
  }

  // ---- 拍クロック(1本だけ)。休みの拍は伴奏も拍の表示も消えるが、時計は刻み続ける ----
  function stepClock(dt) {
    if (!running || over) return;
    songT += dt;
    while (schedBar < BARS && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) {
      headN++;
      var ch = map.charAt(headN);
      if (ch === 'T') {
        beatPulse = 1; level = 1;
        for (var n = 0; n < 2; n++) notes.push({ x: game.random(140, 940), y: game.random(820, 1060), life: 0.9 });
      } else if (ch === 'k') {
        timpT = 0.5;
        sfx(98, 0.4, { wave: 'triangle', volume: 0.2, slide: -20 });
        sfx(65, 0.5, { wave: 'sine', volume: 0.18 });
      }
    }
  }

  function bandOn() { return map.charAt(Math.max(0, Math.floor(songT / SPB + 0.05))) === 'T'; }
  function cueTarget() {
    for (var i = 0; i < targets.length; i++) {
      var tg = targets[i];
      if (songT >= tg.t - CUE && songT < tg.t + 0.12) return tg;
    }
    return null;
  }

  function say(w) { judgeW = w; judgeT = 0.45; }

  function crashSound(v) {
    sfx(1237, 0.38, { wave: 'triangle', volume: 0.07 * v });
    sfx(2761, 0.21, { wave: 'square', volume: 0.03 * v, slide: -300 });
    sfx(3479, 0.14, { wave: 'sawtooth', volume: 0.022 * v, slide: -500 });
    sfx(5081, 0.09, { wave: 'square', volume: 0.012 * v });
  }

  function addHit(tg, perfect) {
    tg.res = 'ok'; rung++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += perfect ? 150 + combo * 10 : 80 + combo * 5;
    happyT = 0.6;
    say(perfect ? 'PERFECT' : 'GOOD');
    crashSound(1);
    if (!demoMode) game.feedback.good(PL_X, PL_Y - 270, { text: null, color: GOLD, count: perfect ? 18 : 10, volume: 0.15 });
    else game.fx.burst(PL_X, PL_Y - 270, { color: GOLD, count: 12, speed: 300 });
    if (!milestone && rung >= Math.ceil(nX / 2)) {
      milestone = true;
      if (!demoMode) {
        game.audio.play('se_milestone', 0.4);
        game.fx.popup(rung + ' / ' + nX, W / 2, 760, { color: GOLD, size: 76 });
      }
    }
  }

  function addMiss() {
    if (!demoMode && misses >= MAX_MISS) return;
    misses++; combo = 0;
    if (stopT <= 0) stopT = HIT_STOP;
    lockT = 0.2; frownT = 0.8;
    say('MISS');
    sfx(260, 0.16, { wave: 'sawtooth', volume: 0.09, slide: -90 });
    sfx(1100, 0.09, { wave: 'square', volume: 0.05, slide: -300 });
  }

  // ---- シンバルを打つ。楽団が鳴っている間・震えている間・休みの拍は崩れる ----
  function crash() {
    if (!running || over) return 'none';
    crashT = 0.3;
    if (songT < freeUntil) { crashSound(0.24); return 'free'; }
    var i = Math.round(songT / SPB), off = songT - i * SPB, tg = targetAt[i];
    if (tg && tg.kind === 'X' && !tg.res) {
      if (Math.abs(off) <= GOOD_W) { addHit(tg, Math.abs(off) <= PERFECT_W); vibT = 0.9 * SPB; return 'ok'; }
      if (Math.abs(off) <= NEAR_W) { tg.res = 'miss'; addMiss(); vibT = 0.5 * SPB; return 'off'; }
    }
    // 先走り: 直後の出番もその一打で崩れる(二重には数えない)
    for (var k = 0; k < targets.length; k++) {
      var nx = targets[k];
      if (nx.kind === 'X' && !nx.res && nx.t > songT && nx.t - songT < 0.75 * SPB) { nx.res = 'spoil'; break; }
    }
    if (tg && tg.kind === 'k' && !tg.res) tg.res = 'spoil';
    crashSound(0.5);
    addMiss();
    vibT = 0.5 * SPB;
    return 'wrong';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + nices * 60 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      game.fx.flash(GOLD, 0.2);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 1300), { color: i % 2 ? GOLD : WHITE, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (level > 0) level = Math.max(0, level - dt / (0.8 * SPB));
    if (crashT > 0) crashT -= dt;
    if (vibT > 0) vibT -= dt;
    if (lockT > 0) lockT -= dt;
    if (happyT > 0) happyT -= dt;
    if (frownT > 0) frownT -= dt;
    if (timpT > 0) timpT -= dt;
    if (judgeT > 0) judgeT -= dt;
    for (var n = notes.length - 1; n >= 0; n--) { notes[n].life -= dt; notes[n].y -= 160 * dt; if (notes[n].life <= 0) notes.splice(n, 1); }
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(PL_X, PL_Y - 200, { text: null, shake: 10 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var k = 0; k < targets.length; k++) {
      var tg = targets[k];
      if (tg.res || songT <= tg.t + NEAR_W) continue;
      if (tg.kind === 'X') { tg.res = 'miss'; addMiss(); }
      else {
        tg.res = 'nice'; nices++; score += 60;
        say('NICE');
        sfx(1047, 0.08, { wave: 'triangle', volume: 0.06 });
      }
    }
    if (!demoMode && songT >= endT + 0.05) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.06));
    game.draw.text(str, x - o, y, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: INK, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function ellipse(cx, cy, rx, ry, col, a) {
    for (var dy = -ry; dy <= ry; dy += 4) {
      var hw = rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
      game.draw.rect(cx - hw, cy + dy, hw * 2, 4, col, a);
    }
  }

  function drawHall() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, HALL], [0.3, CURTAIN], [0.42, '#4a1e2a'], [0.43, STAGE], [1, '#4a2e1c']]);
    // Curtain folds and wood boards share the perspective of the stage.
    for (var f = 0; f < 18; f++) {
      var fx = f * 60;
      game.draw.rect(fx, 236, 17, 500, INK, 0.30);
      game.draw.rect(fx + 21, 236, 7, 500, '#e38670', 0.13);
    }
    for (var l = 0; l < 5; l++) {
      var lx = 140 + l * 200;
      game.draw.circle(lx, 262, 18, '#ffe1a4', 0.9);
      game.draw.circle(lx, 262, 46 + Math.sin(t * 2 + l) * 4, GOLD, 0.12 + (bandOn() ? beatPulse * 0.15 : 0));
      for (var beam = 0; beam < 92; beam++) {
        var spread = 6 + beam * 0.74;
        game.draw.rect(lx - spread, 282 + beam * 5, spread * 2, 5, '#ffe1a4', 0.055 * (1 - beam / 92));
      }
    }
    for (var p = 0; p < 8; p++) game.draw.rect(0, 830 + p * 140, W, 5, INK, 0.25);
    for (var board = -8; board <= 8; board++) game.draw.line(W / 2 + board * 48, 816, W / 2 + board * 175, H, '#654129', 4);
  }

  function batonTip() {
    var cue = running ? cueTarget() : null;
    var sx = COND_X - 70, sy = COND_Y + 40;
    if (cue && cue.kind === 'X') return { x: COND_X + 10, y: COND_Y + 230, mode: 'cue' };
    if (cue && cue.kind === 'k') return { x: COND_X - 260, y: COND_Y + 170, mode: 'cueK' };
    if (running && bandOn()) {
      var pts = [[0, 120], [-110, 50], [120, 50], [20, -70]];
      var i = Math.max(0, Math.floor(songT / SPB)), ph = songT / SPB - i;
      var a = pts[i % 4], b = pts[(i + 1) % 4], e = ph * ph * (3 - 2 * ph);
      return { x: sx + a[0] + (b[0] - a[0]) * e, y: sy + a[1] + (b[1] - a[1]) * e, mode: 'beat' };
    }
    return { x: sx + 10, y: sy - 130, mode: 'hold' };
  }

  function drawConductor() {
    var tip = batonTip();
    var art = frownT > 0 ? COND_FROWN : happyT > 0 ? COND_HAPPY : COND;
    // 指揮台
    game.draw.rect(COND_X - 130, COND_Y + 110, 260, 50, STAGE);
    game.draw.rect(COND_X - 130, COND_Y + 110, 260, 8, GOLD);
    game.draw.sprite(art, PAL, COND_X, COND_Y + 10, 11, { anchor: 'center' });
    // 指揮棒の腕(画面左)
    var shX = COND_X - 70, shY = COND_Y + 40;
    var hx = shX + (tip.x - shX) * 0.55, hy = shY + (tip.y - shY) * 0.55;
    game.draw.line(shX, shY, hx, hy, '#202030', 22);
    game.draw.circle(hx, hy, 13, SKIN);
    game.draw.line(hx, hy, tip.x, tip.y, WHITE, 6);
    if (tip.mode === 'cue') game.draw.circle(tip.x, tip.y, 18 + Math.sin(game.time.elapsed * 30) * 4, GOLD, 0.7);
    // もう片方の手: 静止は拳、出番の合図は手のひら
    var ox = COND_X + 80, oy = COND_Y + 40;
    var lx = tip.mode === 'hold' ? ox + 20 : tip.mode === 'cue' ? ox + 40 : ox + 50, ly = tip.mode === 'hold' ? oy - 120 : tip.mode === 'cue' ? oy + 130 : oy + 60;
    game.draw.line(ox, oy, lx, ly, '#202030', 22);
    game.draw.circle(lx, ly, tip.mode === 'cue' ? 22 : 15, SKIN);
    if (tip.mode === 'hold') game.draw.rect(lx - 12, ly - 4, 24, 6, INK, 0.5);
  }

  function drawBand() {
    var t = game.time.elapsed, on = running && bandOn();
    var rows = [[COND_Y + 220, 6, 7, 120], [COND_Y + 350, 7, 6, 150], [COND_Y + 500, 8, 5, 180]];
    for (var r = 0; r < rows.length; r++) {
      var ry = rows[r][0], px = rows[r][1], n = rows[r][2], gap = rows[r][3];
      var x0 = W / 2 - (n - 1) * gap / 2;
      for (var i = 0; i < n; i++) {
        var x = x0 + i * gap;
        if (r === 2 && i === 0) continue;
        var bob = on ? -beatPulse * 6 * ((i + r) % 2 ? 1 : 0.6) : 0;
        var y = ry + bob;
        var kind = (i + r * 2) % 4;
        game.draw.sprite(BACKER, PAL, x, y + 3 * px, px, { anchor: 'center' });
        var bell = x + (kind % 2 ? -3 : 3) * px;
        if (kind < 2) {
          game.draw.line(x, y + px, bell, y - px, COPPER, px * 2);
          game.draw.circle(bell, y - px, px * 2, GOLD);
          game.draw.circle(bell, y - px, px, DULL);
        } else {
          game.draw.line(x, y - px, x + 4 * px, y + 2 * px, kind === 2 ? '#181824' : '#aab0bf', px);
        }
        game.draw.line(x - px, y + 6 * px, x - px, y + 12 * px, INK, 4);
        game.draw.rect(x - 3 * px, y + 4 * px, 6 * px, 3 * px, '#292533');
        game.draw.rect(x - 2 * px, y + 4 * px, 4 * px, px, '#d8c6ac');
      }
    }
    // 左の太鼓(独奏で光る)
    var tx = 150, ty = COND_Y + 530;
    game.draw.circle(tx, ty, 70, COPPER);
    game.draw.circle(tx, ty - 10, 56, '#f0d8b0', timpT > 0 ? 1 : 0.6);
    if (timpT > 0) game.draw.circle(tx, ty, 90 + (0.5 - timpT) * 140, COPPER, 0.3);
    var cue = running ? cueTarget() : null;
    if (cue && cue.kind === 'k' && Math.floor(game.time.elapsed * 12) % 2 === 0) game.draw.circle(tx, ty, 84, GOLD, 0.35);
    game.draw.sprite(BACKER, PAL, tx + 20, ty - 70, 7, { anchor: 'center' });
    // 楽団の音(鳴っている拍だけ浮かぶ)
    for (var k = 0; k < notes.length; k++) game.draw.sprite(NOTE, { W: GOLD, K: GOLD }, notes[k].x, notes[k].y, 9, { anchor: 'center', alpha: Math.min(1, notes[k].life * 2) });
    if (!on && running) game.draw.rect(0, COND_Y + 160, W, 470, HALL, 0.18 + Math.sin(t * 2) * 0.02);
  }

  function drawMeterAndStand() {
    // 左: 楽団の音量の柱(満ちている間=打てない)
    var mx = 40, my0 = Math.round(H * 0.62), mh = 300;
    game.draw.rect(mx - 6, my0 - 6, 62, mh + 12, INK);
    game.draw.rect(mx, my0 + mh * (1 - level), 50, mh * level, level > 0.15 ? RED : GOLD);
    game.draw.sprite(NOTE, { W: WHITE, K: WHITE }, mx + 25, my0 - 40, 8, { anchor: 'center' });
    // 右: 譜面台(次の出番のある小節。楽団が鳴る拍だけ印が進む)
    var bx = 800, by = Math.round(H * 0.6), cur = Math.floor(songT / SPB);
    var show = -1;
    for (var i = 0; i < targets.length; i++) if (!targets[i].res) { show = Math.floor(targets[i].i / 4); break; }
    if (show < 0) show = Math.max(0, Math.floor(cur / 4));
    game.draw.line(bx + 95, by + 130, bx + 95, by + 300, INK, 10);
    game.draw.rect(bx - 6, by - 6, 202, 142, INK);
    game.draw.rect(bx, by, 190, 130, '#f4ead0');
    for (var c = 0; c < 4; c++) {
      var bi = show * 4 + c, ch = map.charAt(bi), cx = bx + 24 + c * 47, cy = by + 65;
      var lit = running && bi === cur && ch === 'T';
      if (lit) game.draw.rect(cx - 21, by + 8, 42, 114, GOLD, 0.5);
      if (ch === 'T') { for (var w = 0; w < 3; w++) game.draw.rect(cx - 14, cy - 24 + w * 20, 28, 6, '#6a6a7a'); }
      else if (ch === 'X') game.draw.sprite(STAR, { Y: RED }, cx, cy, 5, { anchor: 'center' });
      else if (ch === 'k') game.draw.circle(cx, cy, 15, COPPER);
      else game.draw.rect(cx - 12, cy - 6, 24, 12, INK);
    }
  }

  function cymbal(x, y, r, col, glow) {
    game.draw.circle(x, y, r + 9, INK);
    game.draw.circle(x, y, r, '#806037');
    game.draw.circle(x - 3, y - 5, r * 0.94, col);
    for (var ring = 1; ring <= 4; ring++) {
      game.draw.circle(x, y, r * (0.24 + ring * 0.16), INK, 0.085);
    }
    game.draw.circle(x, y, r * 0.24, '#c99445');
    game.draw.circle(x - r * 0.11, y - r * 0.14, r * 0.10, '#fceac2', 0.74);
    if (glow) game.draw.circle(x, y, r + 26, GOLD, 0.18);
  }

  function drawPlayer() {
    var t = game.time.elapsed;
    var cue = running && !over ? cueTarget() : null;
    var ready = cue && cue.kind === 'X' && !cue.res && vibT <= 0;
    var bx = PL_X, by = PL_Y;
    ellipse(bx, by + 210, 300, 40, INK, 0.45);
    var L, Rr, r = 128, col = DULL, glow = false;
    if (crashT > 0.12) { L = [bx - 50, by - 270]; Rr = [bx + 50, by - 270]; col = GOLD; }
    else if (vibT > 0) {
      var sh = Math.sin(t * 70) * 12;
      L = [bx - 240 + sh, by - 40]; Rr = [bx + 240 - sh, by - 40]; col = '#b89440';
    } else if (ready) { L = [bx - 255, by - 90 + Math.sin(t * 3) * 6]; Rr = [bx + 255, by - 90 + Math.sin(t * 3) * 6]; col = GOLD; glow = Math.abs(songT - cue.t) <= GOOD_W; }
    else { L = [bx - 220, by + 40]; Rr = [bx + 220, by + 40]; r = 112; }
    var white = stopT > 0;
    if (white) col = WHITE;
    cymbal(L[0], L[1], r, col, glow);
    cymbal(Rr[0], Rr[1], r, col, glow);
    if (!ready && !white && crashT <= 0 && vibT <= 0 && running) {
      game.draw.circle(L[0], L[1], r + 9, RED, 0.25);
      game.draw.circle(Rr[0], Rr[1], r + 9, RED, 0.25);
    }
    var px = white ? 23 : 20;
    var pal = white ? { H: WHITE, S: WHITE, R: WHITE, N: WHITE, Y: WHITE, K: WHITE } : PAL;
    game.draw.sprite(PLAYER, pal, bx, by + 40, px, { anchor: 'center' });
    var arm = white ? WHITE : NAVY;
    game.draw.line(bx - 130, by + 70, L[0] + 30, L[1], arm, 48);
    game.draw.line(bx + 130, by + 70, Rr[0] - 30, Rr[1], arm, 48);
    game.draw.circle(L[0] + 30, L[1], 26, white ? WHITE : SKIN);
    game.draw.circle(Rr[0] - 30, Rr[1], 26, white ? WHITE : SKIN);
    if (crashT > 0.12) {
      for (var s = 0; s < 10; s++) {
        var ang = s / 10 * Math.PI * 2;
        game.draw.line(bx + Math.cos(ang) * 150, by - 270 + Math.sin(ang) * 150, bx + Math.cos(ang) * 250, by - 270 + Math.sin(ang) * 250, GOLD, 10);
      }
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, INK);
    game.draw.rect(0, 222, W, 8, GOLD);
    // 拍のランプ: 楽団が鳴る拍だけ点く(休みの拍は消えたまま)
    for (var i = 0; i < 4; i++) {
      var on = running && headN >= 0 && headN % 4 === i && map.charAt(headN) === 'T' && beatPulse > 0.2;
      game.draw.circle(380 + i * 106, 192, 16, on ? GOLD : '#2e2440');
    }
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 70, 44, WHITE, 'left');
    txt('BEST ' + prevBest, 40, 122, 30, GOLD, 'left');
    game.draw.sprite(STAR, { Y: GOLD }, W - 250, 58, 6, { anchor: 'center' });
    txt(rung + ' / ' + nX, W - 40, 72, 44, GOLD, 'right');
    for (var m = 0; m < MAX_MISS; m++) game.draw.circle(W - 60 - m * 52, 130, 18, m < MAX_MISS - misses ? GOLD : RED);
    if (combo >= 2) txt(combo + ' COMBO', 40, 196, 28, GOLD, 'left');
  }

  function drawScene() {
    drawHall();
    drawBand();
    drawConductor();
    drawMeterAndStand();
    drawPlayer();
    if (running && !over) {
      var cue = cueTarget();
      var inWindow = cue && cue.kind === 'X' && !cue.res && Math.abs(songT - cue.t) <= GOOD_W;
      var label = inWindow ? '打つ！' : cue && cue.kind === 'k' ? '太鼓の独奏 · 待つ' : cue && cue.kind === 'X' && !cue.res ? 'シンバルの出番 · 構える' : '待つ';
      txt(label, W / 2, H * 0.96, 42, inWindow ? GOLD : WHITE);
    }
    if (judgeT > 0) txt(judgeW, W / 2, Math.round(H * 0.6), judgeW === 'MISS' ? 80 : 66, judgeW === 'MISS' ? RED : (judgeW === 'NICE' ? WHITE : GOLD));
  }

  // ---- ATTRACT: ゴーストが静けさの★の拍で打つ。1回だけ楽団が鳴っている拍に打って崩す(MISS) ----
  var DEMO_LEN = 2 * BAR + 0.7;
  var demo = { t: 0, i: 0, press: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.press = 0; }
    var b = DEMO_HITS[demo.i];
    if (b !== undefined && songT >= b * SPB) { crash(); demo.press = 0.16; demo.i++; }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || !running) return;
    if (y < 230) { game.audio.tone(150, 0.03, { wave: 'square', volume: 0.03 }); return; }
    if (lockT > 0) { game.fx.burst(x, y, { color: RED, count: 3, speed: 100 }); return; }
    crash();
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
      game.draw.hand(PL_X + 170, PL_Y + 150 + (demo.press > 0 ? 0 : -30), { press: demo.press > 0, scale: 16 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 92, GOLD);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 150, 34, WHITE);
      txt('TAP TO START', W / 2, H - 135, 42, WHITE);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(72, 290, W - 144, 880, INK, 0.92);
      game.draw.rect(84, 302, W - 168, 856, '#2a1e3a');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? GOLD : RED);
      txt('SCORE ' + score, W / 2, 530, 62, WHITE);
      game.draw.sprite(STAR, { Y: GOLD }, W / 2 - 130, 618, 8, { anchor: 'center' });
      txt(rung + ' / ' + nX, W / 2 + 30, 630, 56, GOLD);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, WHITE);
      game.draw.circle(W / 2 - 90, 800, 24, COPPER);
      txt('NICE ' + nices, W / 2 + 30, 812, 40, WHITE);
      txt(maxCombo + ' COMBO', W / 2, 890, 42, GOLD);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, 990, 62, Math.floor(t * 6) % 2 ? GOLD : RED);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 990, 46, GOLD);
      if (!won) txt('あと' + Math.max(1, nX - rung) + '回', W / 2, 1090, 52, WHITE);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 50, 40, WHITE);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, cues: rung, total: nX, perfect: perfects, good: goods, misses: misses, patienceNice: nices, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.1; schedBar = 0; headN = -1; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.45), 120, GOLD);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.45), 104, won ? GOLD : RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
