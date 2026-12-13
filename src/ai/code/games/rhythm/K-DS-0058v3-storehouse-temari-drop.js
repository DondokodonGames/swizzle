// K-DS-0058v3-storehouse-temari-drop.js
// 蔵の梁から手毬落とし — 天井から吊られて振り子のように往復する盆が、梁の三つの穴のどれかの真下に来る拍の頭で、その穴から手毬を落として盆に乗せる。行灯が消えて音が抜ける小節も拍を保つ
// 操作: 下の三つのパッド(左・真ん中・右)が梁の三つの穴。押した穴から手毬が落ちる(押した瞬間で判定)。盆は4拍で一往復し、拍の頭ごとに 真ん中→右→真ん中→左 の真下を通る。上の拍ランプに手毬の印がある拍に、その拍で盆が来る穴を押すとPERFECT/GOOD。穴違い・早すぎ・遅すぎは床のわらへ落ちてMISS、印の拍を見送ってもMISS。印の無い時の空押しは連続が切れるだけ。4小節目と7小節目は行灯が消えて伴奏・拍ランプ・予告の輪が消える(1拍前に灯が揺らいで風の音で予告)。消えた小節の印は直前の小節と同じ並びで、ランプの枠だけが残る
// 終わり: 前奏1小節+7小節(120BPM・32拍・16秒・手毬21個)を落とし切ってCLEAR(判定点+連続+消灯小節の倍点+残りMISS)。MISS 4回でGAME OVER
// @mechanic: drop_timing
// @theme: storehouse_beam_temari_drop
// 世界観: 古い商家の蔵で、梁にまたがった蔵番が、天井から吊られて左右に往復する漆の盆へ、真下に来た拍の頭ごとに梁の穴から手毬を落として乗せていく。風で行灯が消えても数えた拍で落とし続ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・盆に乗せた手毬の数・PERFECT/GOOD/MISS数・最大コンボ・消灯小節で乗せた数
// スタイル: HD POST 3D
// @art-direction: light
var STYLE = { bg: ['#211c17', '#4a3f33'], main: ['#b89f7e', '#6e5a45', '#d9c7a6'], accent: ['#b8553f', '#e0b45a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HD POST 3D: 褐色寄りの低彩度。光源にブルーム(半透明の円を重ねる)、四辺にビネット、コントラストは潰し気味
  var DK = STYLE.bg[0], MD = STYLE.bg[1];
  var PL = STYLE.main[0], WD = STYLE.main[1], HL = STYLE.main[2];
  var RD = STYLE.accent[0], GD = STYLE.accent[1];

  var GAME_TITLE = 'KURA TEMARI';
  var BPM = 120;
  var SPB = 60 / BPM;            // 1拍 0.5秒
  var LEAD = 0.05;
  var PERFECT_W = 0.05, GOOD_W = 0.11, OFF_W = 0.22;
  var READY_T = 0.8;
  var BARS = 8;                  // 前奏1小節 + 7小節 = 32拍
  var TIME_LIMIT = 16;
  var MISS_MAX = 4;
  var CX = W / 2;
  var PIVOT_Y = 250, ROPE = 810;
  var SWING = 0.42;              // 振れ幅(ラジアン) → 真下の横ずれ約330px
  var HOLE_X = [CX - 330, CX, CX + 330];
  var BEAM_Y = 716;
  var FLOOR_Y = 1330;
  var COL_AT = [1, 2, 1, 0];     // 拍の頭ごとに盆が真下に来る穴(真ん中→右→真ん中→左)

  // 手毬を落とす拍 [小節, [拍...]]。消灯小節(BREAK)は直前の小節と同じ並び
  var PLAN = [[1, [1, 3]], [2, [0, 1, 3]], [3, [1, 2, 3]], [4, [1, 2, 3]], [5, [0, 1, 2, 3]], [6, [0, 2, 3]], [7, [0, 2, 3]]];
  var BREAK = { 4: true, 7: true };
  var DEMO_PLAN = [[1, [1, 3]], [2, [0, 1, 3]], [3, [0, 1, 3]]];
  var DEMO_BREAK = { 3: true };
  var DEMO_BARS = 4;
  var DEMO_FAIL = 2;             // デモの3個目は穴を間違えて落とす

  // ---- スプライト ----
  var KEEPER_A = [
    '...hhhh...',
    '..hhhhhh..',
    '..hssssh..',
    '..sesses..',
    '..ssssss..',
    '...smms...',
    '.kkkkkkkk.',
    'skkbkkbkks',
    's.kkkkkk.s',
    '..kkkkkk..',
    '..pp..pp..',
    '..pp..pp..',
    '..ss..ss..'
  ];
  var KEEPER_B = [
    '...hhhh..s',
    '..hhhhhhks',
    '..hsssshk.',
    '..sesseskk',
    '..sssssk..',
    '...smmk...',
    '.kkkkkkk..',
    'skkbkkbk..',
    's.kkkkkk..',
    '..kkkkkk..',
    '..pp..pp..',
    '..pp..pp..',
    '..ss..ss..'
  ];
  var KEEPER_PAL = { h: '#2a2420', s: '#d8b894', e: '#2a2420', m: '#8a5a48', k: '#5a6a78', b: HL, p: '#3e4a55' };
  var LAMP = ['.ggg.', 'gyyyg', 'gyyyg', 'gyyyg', '.ggg.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, notes, endT, running, songT, schedB, beatN, readyT, realT, hitStop;
  var score, combo, maxCombo, perfects, goods, misses, landed, breakHits, pile;
  var over, won, outroT, prevBest, missFx, drops, ms10, beatPulse, padT, keeperX, keeperArm, dark, flick, motes;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function curPlan() { return demoMode ? DEMO_PLAN : PLAN; }
  function curBreak() { return demoMode ? DEMO_BREAK : BREAK; }
  function barsOf() { return demoMode ? DEMO_BARS : BARS; }
  function isBreakBar(bar) { return !!curBreak()[bar]; }

  function buildSong() {
    var plan = curPlan();
    notes = [];
    for (var i = 0; i < plan.length; i++) {
      var bar = plan[i][0], bs = plan[i][1];
      for (var k = 0; k < bs.length; k++) {
        notes.push({ t: (bar * 4 + bs[k]) * SPB, bar: bar, beat: bs[k], col: COL_AT[bs[k]], res: '', idx: notes.length, brk: isBreakBar(bar) });
      }
    }
    endT = barsOf() * 4 * SPB;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong();
    running = demoMode; songT = 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; landed = 0; breakHits = 0; pile = [];
    over = false; won = false; outroT = 0; prevBest = game.best;
    missFx = null; drops = []; ms10 = false; beatPulse = 0; padT = [0, 0, 0]; keeperX = CX; keeperArm = 0; dark = 0; flick = 0;
    motes = [];
    for (var m = 0; m < 16; m++) motes.push({ x: 300 + (m * 53) % 420, y: 300 + (m * 97) % 700, s: 0.5 + (m % 5) * 0.2 });
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function barOf(t) { return Math.floor(t / (4 * SPB)); }

  // ---- 振り子の盆(拍クロックそのものから位置を出す) ----
  function swingAng(t) { return SWING * Math.sin(2 * Math.PI * t / (4 * SPB)); }
  function trayPos(t) {
    var a = swingAng(t);
    return { x: CX + Math.sin(a) * ROPE, y: PIVOT_Y + Math.cos(a) * ROPE, a: a };
  }

  // ---- 伴奏(オリジナル・ヨナ抜き風)。拍の頭に太鼓、8分で撥の音。消灯小節は全部抜ける ----
  var PAT = [['A4', 'R'], ['D5', 'E5'], ['G5', 'R'], ['E5', 'D5'], ['B4', 'R'], ['D5', 'R'], ['E5', 'G5'], ['A5', 'R']];
  var BASS = ['D3', 'D3', 'G2', 'A2', 'B2', 'A2', 'G2', 'A2'];
  function playBeat(b) {
    if (demoMode) return;
    var bar = Math.floor(b / 4);
    if (isBreakBar(bar)) return;
    var intro = bar === 0;
    var p = PAT[b % 8];
    game.audio.melody([[p[0], 0.5], [p[1], 0.5]], {
      tempo: BPM, wave: 'triangle', volume: intro ? 0.05 : 0.07,
      bass: [[BASS[b % 8], 1]], bassWave: 'sine', bassVolume: 0.1
    });
    game.audio.tone(b % 4 === 0 ? 95 : 120, 0.14, { wave: 'triangle', volume: b % 4 === 0 ? 0.2 : 0.12, slide: -40 });
    if (intro) game.audio.tone(b % 4 === 0 ? 1568 : 1175, 0.05, { wave: 'sine', volume: 0.06 });
    // 次の拍から消灯小節に入る: 風の音で予告
    if (isBreakBar(Math.floor((b + 1) / 4)) && (b + 1) % 4 === 0) game.audio.tone(420, 0.45, { wave: 'sawtooth', volume: 0.025, slide: -260 });
    // 消灯小節が明けた頭: 灯がともる鈴
    if (b % 4 === 0 && isBreakBar(bar - 1)) game.audio.tone(1760, 0.18, { wave: 'sine', volume: 0.07 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    var nb = barsOf() * 4;
    while (schedB < nb && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < nb && songT >= (beatN + 1) * SPB) {
      beatN++; beatPulse = 1;
      var bar = Math.floor(beatN / 4);
      if (beatN % 4 === 0 && isBreakBar(bar - 1) && !demoMode) {
        var miss = 0;
        for (var i = 0; i < notes.length; i++) if (notes[i].bar === bar - 1 && notes[i].res === 'miss') miss++;
        if (miss === 0) {
          game.audio.play('se_milestone', 0.5);
          game.fx.popup('BONUS', CX, 600, { color: GD, size: 76 });
        }
      }
    }
    var cb = barOf(songT);
    var nextBreak = isBreakBar(barOf(songT + SPB)) && !isBreakBar(cb);
    flick = nextBreak ? 1 : 0;
    dark += ((isBreakBar(cb) ? 1 : 0) - dark) * Math.min(1, dt * 10);
    for (var j = 0; j < notes.length; j++) {
      var n = notes[j];
      if (!n.res && songT > n.t + GOOD_W + 0.02) {
        missNote(n, n.col, 'pass');
        if (over || hitStop > 0) return;
      }
    }
    if (songT >= endT + 0.1) {
      running = false;
      if (!demoMode && !over) finish(true);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function dropAt(col) {
    if (!running || hitStop > 0 || over) return;
    padT[col] = 0.16; keeperArm = 0.2;
    var best = null, bd = 99;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.res) continue;
      var d = Math.abs(songT - n.t);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best || bd > OFF_W) {
      // 印の無い拍の空落とし: 手毬はわらに落ちるが数えない(連続だけ切れる)
      drops.push({ x: HOLE_X[col], y: BEAM_Y + 30, vx: 0, vy: 200, life: 1.0, soft: true });
      if (combo > 0 && !demoMode) game.feedback.bad(HOLE_X[col], 1600, { text: null, shake: 2, volume: 0.1, flashColor: MD });
      else sfx(240, 0.05, { wave: 'triangle', volume: 0.04 });
      combo = 0;
      return;
    }
    if (bd > GOOD_W || best.col !== col) { missNote(best, col, 'drop'); return; }
    landNote(best, songT - best.t);
  }

  function landNote(n, d) {
    var w = Math.abs(d) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    n.res = w;
    landed++;
    if (n.brk) breakHits++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += ((w === 'PERFECT' ? 100 : 50) + Math.min(combo, 10) * 10) * (n.brk ? 2 : 1);
    // 落下中の手毬(盆に吸い寄せられて乗る)
    drops.push({ x: HOLE_X[n.col], y: BEAM_Y + 30, vx: 0, vy: 900, life: 0.22, toTray: true, slot: pile.length });
    pile.push({ off: (pile.length % 5) - 2, row: Math.floor(pile.length / 5), flash: 0.3 });
    var tp = trayPos(songT);
    var col = w === 'PERFECT' ? GD : HL;
    if (demoMode) game.fx.popup(w, tp.x, tp.y - 120, { color: col, size: 46 });
    else game.feedback.good(tp.x, tp.y - 120, { text: n.brk ? w + ' x2' : w, color: col, size: w === 'PERFECT' ? 52 : 42, count: 10, volume: 0.1 });
    game.fx.burst(tp.x, tp.y - 20, { color: n.brk ? GD : RD, count: 10, speed: 240 });
    var scale = [587, 659, 784, 880, 988, 1175];
    sfx(scale[landed % scale.length], 0.09, { wave: 'sine', volume: 0.08 });
    sfx(scale[landed % scale.length] * 2, 0.05, { wave: 'triangle', volume: 0.03 });
    if (!demoMode && landed === 10 && !ms10) {
      ms10 = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('NICE 10', CX, 560, { color: GD, size: 84 });
    }
  }

  function missNote(n, col, why) {
    n.res = 'miss';
    misses++; combo = 0;
    hitStop = 0.42;
    var x = HOLE_X[col];
    var y = why === 'pass' ? trayPos(songT).y - 30 : BEAM_Y + 140;
    if (why === 'pass') x = trayPos(songT).x;
    missFx = { x: x, y: y, t: 0.42, empty: why === 'pass' };
    sfx(130, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -50 });
    if (demoMode) { game.fx.popup('MISS', x, y - 90, { color: RD, size: 54 }); game.fx.shake(4, 0.2); }
    else game.feedback.bad(x, y - 90, { text: 'MISS', shake: 9, flashColor: HL });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function releaseMiss() {
    if (!missFx) return;
    if (!missFx.empty) {
      drops.push({ x: missFx.x, y: missFx.y, vx: (missFx.x < CX ? -1 : 1) * 120, vy: 300, life: 1.3 });
      if (!demoMode) game.audio.play('se_break', 0.2);
    }
    missFx = null;
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.3; running = false;
    if (ok) {
      score += Math.max(0, MISS_MAX - 1 - misses) * 100 + breakHits * 30;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(140 + i * 135, 420 + (i % 3) * 170, { color: [GD, RD, HL][i % 3], count: 16, speed: 400 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (missFx) missFx.t = hitStop;
      if (hitStop <= 0) releaseMiss();
      return;
    }
    stepPlay(dt);
    physics(dt);
  }

  function physics(dt) {
    for (var i = drops.length - 1; i >= 0; i--) {
      var o = drops[i];
      o.life -= dt;
      if (o.toTray) {
        var tp = trayPos(songT);
        o.x += (tp.x - o.x) * Math.min(1, dt * 18);
        o.y += (tp.y - 40 - o.y) * Math.min(1, dt * 16);
      } else {
        o.vy += 1700 * dt; o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.y > FLOOR_Y) { o.y = FLOOR_Y; o.vy *= -0.35; o.vx *= 0.7; }
      }
      if (o.life <= 0) drops.splice(i, 1);
    }
    keeperX += ((keeperArm > 0 ? keeperX : CX) - keeperX) * Math.min(1, dt * 3);
    for (var m = 0; m < motes.length; m++) {
      var mo = motes[m];
      mo.y -= mo.s * 14 * dt; mo.x += Math.sin(game.time.elapsed + m) * 6 * dt;
      if (mo.y < 280) mo.y = 1000;
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || hitStop > 0 || y < 230) return;
    var col = x < 360 ? 0 : (x < 720 ? 1 : 2);
    game.audio.tone(520 + col * 130, 0.03, { wave: 'triangle', volume: 0.04 });
    keeperX = HOLE_X[col] * 0.35 + CX * 0.65;
    dropAt(col);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: DK, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function ellipse(cx, cy, rx, ry, col, a) {
    for (var y = -ry; y < ry; y += 4) {
      var k = 1 - Math.pow((y + 2) / ry, 2);
      if (k <= 0) continue;
      var w = rx * Math.sqrt(k);
      game.draw.rect(cx - w, cy + y, w * 2, 4, col, a);
    }
  }
  function bloom(x, y, r, col, k) {
    game.draw.circle(x, y, r * 2.4, col, 0.06 * k);
    game.draw.circle(x, y, r * 1.6, col, 0.1 * k);
    game.draw.circle(x, y, r * 1.1, col, 0.16 * k);
  }
  function drawTemari(x, y, r, a, white) {
    var al = a === undefined ? 1 : a;
    if (white) { game.draw.circle(x, y, r, '#f4ece0', al); return; }
    game.draw.circle(x + 3, y + 4, r, DK, 0.4 * al);
    game.draw.circle(x, y, r, RD, al);
    game.draw.line(x - r, y, x + r, y, GD, 4);
    game.draw.line(x, y - r, x, y + r, GD, 4);
    game.draw.line(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, HL, 3);
    game.draw.line(x - r * 0.7, y + r * 0.7, x + r * 0.7, y - r * 0.7, HL, 3);
    game.draw.circle(x - r * 0.35, y - r * 0.4, r * 0.25, HL, 0.35 * al);
  }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(230, FLOOR_Y, [[0, DK], [0.5, MD], [1, '#3a3129']]);
    // 奥の漆喰壁と柱(遠近で中央に寄る)
    game.draw.rect(170, 330, W - 340, 640, PL, 0.22);
    for (var p = 0; p < 4; p++) {
      var px = 170 + p * ((W - 340) / 3);
      game.draw.rect(px - 14, 330, 28, 640, WD, 0.8);
    }
    // 長持と箪笥(奥)
    game.draw.rect(220, 860, 220, 110, WD, 0.85);
    game.draw.rect(220, 860, 220, 10, HL, 0.25);
    game.draw.rect(640, 800, 200, 170, WD, 0.85);
    for (var d = 0; d < 3; d++) { game.draw.rect(650, 812 + d * 54, 180, 44, MD, 0.7); game.draw.circle(740, 834 + d * 54, 6, GD, 0.7); }
    // 垂木(天井から放射)
    for (var r = 0; r < 7; r++) game.draw.line(CX, 290, -200 + r * 247, 230, WD, 10);
    game.draw.rect(0, 232, W, 30, WD);
    // 高窓の光の筋(横ストリップで斜めの帯)
    var sx = 820;
    for (var y = 280; y < FLOOR_Y; y += 8) {
      var k = (y - 280) / (FLOOR_Y - 280);
      game.draw.rect(sx - 60 - k * 340, y, 120 + k * 90, 8, HL, 0.05 * (1 - dark * 0.6));
    }
    game.draw.rect(sx - 50, 270, 100, 70, HL, 0.5);
    bloom(sx, 305, 60, HL, 1 - dark * 0.5);
    // 舞うほこり
    for (var m = 0; m < motes.length; m++) game.draw.circle(motes[m].x + 360, motes[m].y, 3, HL, 0.35);
    // 床(遠近の板目)
    game.draw.rect(0, 970, W, FLOOR_Y + 110 - 970, '#3a3129');
    for (var f = 0; f < 9; f++) game.draw.line(CX + (f - 4) * 60, 970, CX + (f - 4) * 300, 1440, WD, 3);
    for (var g = 0; g < 4; g++) { var gy = 990 + g * g * 34; game.draw.line(0, gy, W, gy, MD, 2); }
    // わら敷き
    for (var s = 0; s < 22; s++) { var hx = 60 + s * 46; game.draw.line(hx, FLOOR_Y + 20, hx + 26, FLOOR_Y - 6 + (s % 3) * 6, GD, 3); }
    // 行灯(右下)— 消灯小節の前は揺らぎ、消灯で消える
    var lampOn = 1 - dark;
    var fl = flick > 0 ? (Math.floor(t * 18) % 2 ? 0.25 : 1) : 1;
    game.draw.rect(960, 1180, 8, 120, WD);
    game.draw.sprite(LAMP, { g: WD, y: lampOn > 0.5 ? GD : MD }, 964, 1150, 14, { anchor: 'center', alpha: 1 });
    if (lampOn > 0.05) bloom(964, 1150, 50 + beatPulse * 16, GD, lampOn * fl);
  }

  function drawSwing() {
    var tp = trayPos(songT);
    // 吊り綱(梁の奥を通る)
    var ox = Math.cos(tp.a) * 110, oy = -Math.sin(tp.a) * 110;
    game.draw.line(CX - 20, PIVOT_Y, tp.x - ox, tp.y - oy - 30, HL, 3);
    game.draw.line(CX + 20, PIVOT_Y, tp.x + ox, tp.y + oy - 30, HL, 3);
    game.draw.circle(CX, PIVOT_Y, 14, WD);
    // 床の影(盆の位置を示す)
    ellipse(tp.x, FLOOR_Y + 30, 120, 14, DK, 0.5);
    // 盆(漆の楕円)と乗った手毬
    var lit = 1 - dark * 0.55;
    ellipse(tp.x, tp.y, 136, 30, DK, 0.9);
    ellipse(tp.x, tp.y - 6, 128, 26, '#6a2f22', lit);
    ellipse(tp.x, tp.y - 10, 108, 18, RD, 0.5 * lit);
    game.draw.line(tp.x - 128, tp.y - 6, tp.x + 128, tp.y - 6, GD, 2);
    for (var i = 0; i < pile.length; i++) {
      var pp = pile[i];
      var row = Math.min(pp.row, 3);
      drawTemari(tp.x + pp.off * 40 + (row % 2) * 20, tp.y - 30 - row * 30, 22, lit, pp.flash > 0);
      if (pp.flash > 0) pp.flash -= game.time.delta;
    }
    return tp;
  }

  function drawBeam() {
    // 梁(手前)と三つの穴
    game.draw.rect(0, BEAM_Y - 34, W, 70, WD);
    game.draw.rect(0, BEAM_Y - 34, W, 10, HL, 0.45);
    game.draw.rect(0, BEAM_Y + 28, W, 8, DK, 0.6);
    for (var c = 0; c < 3; c++) {
      var hx = HOLE_X[c], lit = padT[c] > 0;
      ellipse(hx, BEAM_Y + 30, 46, 10, lit ? GD : DK, 1);
      ellipse(hx, BEAM_Y - 30, 40, 9, DK, 0.9);
      drawTemari(hx + (c === 1 ? 92 : 0), BEAM_Y - 58, 24, 0.9);
      drawTemari(hx + (c === 1 ? 120 : 30), BEAM_Y - 52, 20, 0.7);
    }
    // 蔵番(押した穴の方へ身を乗り出す)
    var arm = keeperArm > 0;
    var dir = keeperX < CX - 4 ? -1 : (keeperX > CX + 4 ? 1 : 0);
    var bob = beatPulse > 0.6 ? -4 : 0;
    game.draw.sprite(arm ? KEEPER_B : KEEPER_A, KEEPER_PAL, keeperX, BEAM_Y - 104 + bob, 11, { anchor: 'center', flipX: dir < 0 });
  }

  function drawDrops() {
    for (var i = 0; i < drops.length; i++) {
      var o = drops[i];
      drawTemari(o.x, o.y, 24, o.toTray ? 1 : clamp(o.life, 0, 1));
    }
    if (missFx && !missFx.empty) {
      var sc = 1.2 + (0.42 - missFx.t) * 0.9;
      drawTemari(missFx.x, missFx.y, 26 * sc, 1, true);
      bloom(missFx.x, missFx.y, 30, '#ffffff', 1);
    } else if (missFx) {
      bloom(missFx.x, missFx.y, 60, '#ffffff', 1.4);
    }
  }

  function drawPost() {
    // 消灯の暗がり
    if (dark > 0.02) game.draw.rect(0, 230, W, 1210, '#000000', 0.42 * dark);
    // ビネット
    for (var v = 0; v < 4; v++) {
      var e = 30 + v * 30, a = 0.12;
      game.draw.rect(0, 230, e, 1210, '#000000', a);
      game.draw.rect(W - e, 230, e, 1210, '#000000', a);
      game.draw.rect(0, 230, W, e * 0.6, '#000000', a);
      game.draw.rect(0, 1440 - e * 0.6, W, e * 0.6, '#000000', a);
    }
  }

  // 親指ゾーン: 梁の三つの穴に対応するパッド。次の印の拍に盆が来る穴は、輪が縮んで拍の頭で重なる(消灯中は出ない)
  function drawPads() {
    game.draw.gradient(1440, H, [[0, MD], [1, DK]]);
    game.draw.rect(0, 1440, W, 6, WD);
    var next = null;
    for (var i = 0; i < notes.length; i++) if (!notes[i].res && notes[i].t > songT - GOOD_W) { next = notes[i]; break; }
    var blackout = isBreakBar(barOf(songT));
    if (running && !over) {
      label(blackout ? '消灯中 · 直前と同じ拍で落とす' : '盆が来る穴のパッドを押す', CX, 1515, 38, HL);
    }
    for (var c = 0; c < 3; c++) {
      var x0 = c * 360 + 16, cx = c * 360 + 180, cy = 1680;
      var cue = running && !over && hitStop <= 0 && next && !blackout && !next.brk &&
        next.col === c && Math.abs(songT - next.t) <= GOOD_W;
      var lit = padT[c] > 0 || cue;
      game.draw.rect(x0, 1470, 328, 420, lit ? HL : WD, lit ? 0.55 : 0.35);
      game.draw.rect(x0, 1470, 328, 6, HL, 0.5);
      ellipse(cx, cy + 40, 70, 16, DK, 0.9);
      drawTemari(cx, cy - 20, 40, lit ? 1 : 0.75);
      label(['左', '中央', '右'][c], cx, cy + 134, 42, HL);
      if (cue) label('いま落とす', cx, cy - 93, 37, HL);
      if (next && running && next.col === c && !blackout && !next.brk) {
        var pr = (next.t - songT) / (2 * SPB);
        if (pr <= 1) {
          var r = 84 + clamp(pr, 0, 1) * 130;
          for (var q = 0; q < 28; q++) {
            var a1 = q / 28 * Math.PI * 2, a2 = (q + 1) / 28 * Math.PI * 2;
            game.draw.line(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, cx + Math.cos(a2) * r, cy + Math.sin(a2) * r, GD, 6);
          }
          bloom(cx, cy, 40, GD, clamp(1 - pr, 0.2, 1));
        }
      }
    }
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, DK], [1, MD]]);
    game.draw.rect(0, 226, W, 4, GD, 0.6);
    label('SCORE ' + score, 44, 70, 44, HL, 'left');
    label('BEST ' + prevBest, 44, 122, 28, GD, 'left');
    label(landed + ' / ' + notes.length, W - 44, 70, 44, HL, 'right');
    for (var i = 0; i < MISS_MAX; i++) drawTemari(W - 250 + i * 64, 122, 18, i < MISS_MAX - misses ? 1 : 0.2);
    // 拍ランプ: 今の小節の4拍。印=手毬を落とす拍。消灯小節は枠だけ
    var bar = Math.max(0, barOf(songT));
    var brk = isBreakBar(bar);
    var cur = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var lx = 330 + b * 140, ly = 182;
      var has = false;
      for (var k = 0; k < notes.length; k++) if (notes[k].bar === bar && notes[k].beat === b) has = true;
      var on = b === cur && !brk;
      game.draw.circle(lx, ly, 26, brk ? DK : (on ? GD : WD), brk ? 0.8 : 1);
      if (brk) {
        for (var q = 0; q < 16; q++) {
          var a1 = q / 16 * Math.PI * 2, a2 = (q + 1) / 16 * Math.PI * 2;
          game.draw.line(lx + Math.cos(a1) * 26, ly + Math.sin(a1) * 26, lx + Math.cos(a2) * 26, ly + Math.sin(a2) * 26, WD, 3);
        }
      }
      if (has) drawTemari(lx, ly, 15, brk ? 0.35 : 1);
      if (on) bloom(lx, ly, 22, GD, beatPulse);
      // 盆が来る穴の向き(小さな点: 左・真ん中・右)
      var dx = (COL_AT[b] - 1) * 14;
      game.draw.circle(lx + dx, ly + 36, 5, brk ? WD : HL, brk ? 0.4 : 0.8);
    }
    if (combo >= 2) label(combo + ' COMBO', W - 44, 190, 28, GD, 'right');
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 220, W * progress, 6, GD, 0.8);
  }

  function drawScene() {
    drawRoom();
    drawSwing();
    drawBeam();
    drawDrops();
    drawPost();
    drawPads();
  }

  function drawResult(t) {
    var y0 = H * 0.25, hh = H * 0.37;
    game.draw.rect(70, y0, W - 140, hh, DK, 0.9);
    game.draw.rect(70, y0, W - 140, 6, GD, 0.8);
    game.draw.rect(70, y0 + hh - 6, W - 140, 6, GD, 0.8);
    bloom(W / 2, H * 0.3, 120, won ? GD : RD, 0.8);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 90, won ? GD : RD);
    label('SCORE ' + score, W / 2, H * 0.36, 56, HL);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 32, PL);
    label(landed + ' / ' + notes.length, W / 2, H * 0.45, 50, HL);
    label('COMBO ' + maxCombo + '   x2 ' + breakHits, W / 2, H * 0.49, 36, GD);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.54, 56, Math.floor(t * 6) % 2 ? GD : HL);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 40, GD);
    if (!won) {
      var left = 0;
      for (var i = 0; i < notes.length; i++) if (!notes[i].res) left++;
      label('あと' + Math.max(1, left) + '個', W / 2, H * 0.215, 56, RD);
    }
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 34, HL);
  }

  // ---- ATTRACT: 実ロジックで振り子の盆へ落とす。3個目は穴を間違えてMISS、3小節目は消灯して拍を保つ ----
  var demo = { t: 0, x: CX, press: 0, done: {} };
  var DEMO_LEN = DEMO_BARS * 4 * SPB + 1.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.press = 0; }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    var next = null;
    for (var i = 0; i < notes.length; i++) if (!notes[i].res && !demo.done[notes[i].idx]) { next = notes[i]; break; }
    if (!next) return;
    var col = next.idx === DEMO_FAIL ? (next.col + 1) % 3 : next.col;
    demo.x += (col * 360 + 200 - demo.x) * Math.min(1, dt * 10);
    if (running && hitStop <= 0 && songT >= next.t - 0.012) {
      demo.done[next.idx] = true;
      keeperX = HOLE_X[col] * 0.35 + CX * 0.65;
      dropAt(col);
      demo.press = 0.16;
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (keeperArm > 0) keeperArm -= dt;
    for (var p = 0; p < 3; p++) if (padT[p] > 0) padT[p] -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.press > 0 ? 1700 : 1650 + Math.sin(t * 3) * 6, { press: demo.press > 0, scale: 14 });
      game.draw.gradient(0, 230, [[0, DK], [1, MD]]);
      game.draw.rect(0, 226, W, 4, GD, 0.6);
      bloom(W / 2, 100, 140, GD, 0.5 + Math.sin(t * 2) * 0.2);
      label(GAME_TITLE, W / 2, 104 + Math.sin(t * 3) * 4, 84, HL);
      label('HI-SCORE ' + game.best, W / 2, 186, 34, GD);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.962, 44, GD);
      else label('TAP TO START', W / 2, H * 0.962, 40, HL);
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
      if (hitStop > 0) { hitStop -= dt; if (missFx) missFx.t = hitStop; if (hitStop <= 0) releaseMiss(); }
      else physics(dt);
      dark += (0 - dark) * Math.min(1, dt * 6);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, landed: landed, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, breakHits: breakHits };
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
      game.draw.rect(0, H * 0.42, W, 170, DK, 0.85);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 92, 108, GD);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.47, 100, won ? GD : RD);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
