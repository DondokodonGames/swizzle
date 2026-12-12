// K-DS-0057v2-gym-mat-flip-spot.js
// 練習場の着地受け — 宙返りする選手の弧を三拍子の拍で読み、着地する拍の点にその床マットを押してコーチが腕を構えて受け止める
// 操作: 3×3の床マット(または下の小さなマット図)を押すと、コーチがそのマットへ滑り込んで腕を構える(押した瞬間で判定)。選手は跳び上がった拍から弧を描いて別のマットへ降りる。弧の高さと床の影の進みで、降りるマットと拍を読む(低い弧=1〜2拍、高い弧=3拍)。降りる0.5秒前からそのマットの縁が縮む。降りる拍の点で正しいマットを押せばPERFECT/GOOD。違うマット・拍のずれ・押し漏らしはMISSで選手はマットにふわりと尻もち(けがはしない)。着地から遠い時に押すと、罰なしでコーチが動くだけ
// 終わり: 前奏1小節+9小節(144BPM・三拍子・約12秒・宙返り8本)を終えてMISS 2回以内ならCLEAR(判定点+連続+高い宙返りのBONUS)。MISS 3回で練習が打ち切られGAME OVER
// @mechanic: trajectory
// @theme: gym_mat_flip_spot
// 世界観: 体操競技場の練習場で、補助役のコーチが、ワルツの伴奏に合わせて宙返りを繰り返す選手の弧を読み、降りてくるマットへ先回りして着地の拍で腕を構えて受け止める
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・受け止めた本数・高い宙返りの受け止め数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 80s ISO
// @art-direction: wood
var STYLE = { bg: ['#1c2440', '#3a4a7a'], main: ['#2a62d8', '#f2e6c8', '#c8402a'], accent: ['#ffd23a', '#3ee0a0'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s ISO: 菱形グリッドの床、奥ほど小さくしない等角。高さは床の影との距離で見せる。6〜8色のベタ
  var WALL0 = STYLE.bg[0], WALL1 = STYLE.bg[1], MAT = STYLE.main[0], CREAM = STYLE.main[1], RED = STYLE.main[2];
  var GOLD = STYLE.accent[0], MINT = STYLE.accent[1];
  var INK = '#0c1020', WHITE = '#ffffff', MATD = '#1a3e96', MATL = '#5a8cf0', FLOOR = '#c89a5a', FLOORD = '#a87a40', SKIN = '#f0b088';

  var GAME_TITLE = 'FLIP SPOT';
  var BPM = 144;
  var SPB = 60 / BPM;            // 約0.417秒
  var BAR = SPB * 3;
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, OFF_W = 0.2;
  var READY_T = 0.8;
  var TIME_LIMIT = 13;           // 曲は約11.7秒。放置でも READY 0.8 + 11.7 + 余韻 2.4 ≒ 15秒で終わる
  var MISS_MAX = 3;
  var N_BEATS = 30;              // 10小節
  var END_BEAT = 28;
  // [跳ぶ拍, 降りる拍, [降りるマット i, j]]  始まりは真ん中のマット
  var FLIPS = [[3, 5, [0, 1]], [6, 8, [0, 0]], [9, 11, [1, 0]], [12, 15, [2, 2]],
    [16, 18, [2, 1]], [19, 21, [1, 2]], [22, 23, [1, 1]], [24, 27, [2, 0]]];
  var DEMO_FLIPS = [[1, 3, [0, 1]], [4, 7, [2, 1]], [8, 10, [1, 1]]];
  var DEMO_WRONG = 1;            // デモで違うマットを押す宙返りの番号
  var DEMO_BEATS = 12;
  var OX = 540, OY = 1000, HW = 150, HH = 75;          // 床マットの等角グリッド
  var MX = 540, MY = 1520, MHW = 84, MHH = 42;         // 親指ゾーンの小さなマット図
  var LAMP_Y = 1785;

  // ---- スプライト ----
  var COACH = [
    '....cccc....',
    '...cccccc...',
    '...ssssss...',
    '...sesses...',
    '...ssssss...',
    '....smms....',
    '..bbbbbbbb..',
    '.bbbbwbbbbb.',
    '.bb.bbbb.bb.',
    '.ss.bbbb.ss.',
    '....bbbb....',
    '...bbbbbb...',
    '...bb..bb...',
    '...bb..bb...',
    '...bb..bb...',
    '..kkk..kkk..'
  ];
  var COACH_UP = [
    '.ss.cccc.ss.',
    '.bb.cccc.bb.',
    '.bbssssssbb.',
    '..bsessesb..',
    '..bssssssb..',
    '...ssooss...',
    '..bbbbbbbb..',
    '..bbbbwbbb..',
    '...bbbbbb...',
    '...bbbbbb...',
    '....bbbb....',
    '...bbbbbb...',
    '...bb..bb...',
    '...bb..bb...',
    '...bb..bb...',
    '..kkk..kkk..'
  ];
  var COACH_OOPS = [
    '..s.cccc.s..',
    '..bscccccsb.',
    '..b.ssssssb.',
    '..bsossossb.',
    '...ssssss...',
    '....soos....',
    '..bbbbbbbb..',
    '..bbbbwbbb..',
    '...bbbbbb...',
    '...bbbbbb...',
    '....bbbb....',
    '...bbbbbb...',
    '...bb..bb...',
    '...bb..bb...',
    '...bb..bb...',
    '..kkk..kkk..'
  ];
  var COACH_PAL = { c: RED, s: SKIN, e: INK, m: '#c8504a', o: INK, b: '#2a3ab0', w: WHITE, k: INK };
  var G_STAND = [
    '...hhhh...',
    '..hhhhhh..',
    '..hssssh..',
    '..hsesesh.',
    '...ssss...',
    '.s.pppp.s.',
    '.spppppps.',
    '...pppp...',
    '...pppp...',
    '...ss.ss..',
    '...ss.ss..',
    '...ss.ss..',
    '..ww..ww..'
  ];
  var G_UP = [
    's..hhhh..s',
    's.hhhhhh.s',
    's.hssssh.s',
    'p.hseseh.p',
    'pp.ssss.pp',
    '.pppppppp.',
    '...pppp...',
    '...pppp...',
    '...ss.ss..',
    '...ss.ss..',
    '...ss.ss..',
    '..ww..ww..'
  ];
  var TUCK_N = [
    '...hhh....',
    '..hssh....',
    '..hseh....',
    '..pppppss.',
    '.pppppppss',
    '.ppppppp..',
    '..sssss...',
    '..ssssss..',
    '...ww.ww..'
  ];
  var TUCK_E = [
    '....pp....',
    '..spppp...',
    '.ssppppphh',
    'wsspppphse',
    'wsspppphss',
    '.ssppppphh',
    '..spppp...',
    '....pp....'
  ];
  var G_SIT = [
    '...hhhh...',
    '..hssssh..',
    '..hsesesh.',
    '...ssss...',
    '.spppppps.',
    '..pppppp..',
    '.sspppp...',
    'wwsssss...'
  ];
  var G_PAL = { h: '#5a2a1a', s: SKIN, e: INK, p: '#ff4aa0', w: WHITE };
  var FLASH_PAL = { h: WHITE, s: WHITE, e: WHITE, p: WHITE, w: WHITE, c: WHITE, b: WHITE, k: WHITE, m: WHITE, o: WHITE };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, flips, nBeats, endT, running, songT, schedB, beatN, readyT, realT, hitStop;
  var coach, gym, pulse, startTile;
  var score, combo, maxCombo, perfects, goods, misses, caught, highs, over, won, outroT, prevBest;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function tileXY(i, j) { return { x: OX + (i - j) * HW, y: OY + (i + j) * HH }; }
  function miniXY(i, j) { return { x: MX + (i - j) * MHW, y: MY + (i + j) * MHH }; }
  function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }

  function buildSong(list) {
    flips = [];
    var from = [1, 1];
    for (var k = 0; k < list.length; k++) {
      var f = list[k];
      flips.push({ t0: f[0] * SPB, t1: f[1] * SPB, beats: f[1] - f[0], from: from, to: f[2], st: 'wait', res: '', endT: 0, flash: 0, idx: k });
      from = f[2];
    }
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong(demoMode ? DEMO_FLIPS : FLIPS);
    nBeats = demoMode ? DEMO_BEATS : N_BEATS;
    endT = (demoMode ? DEMO_BEATS : END_BEAT) * SPB;
    running = demoMode; songT = demoMode ? -0.2 : 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    startTile = [1, 1];
    coach = { tile: [1, 1], px: tileXY(1, 1).x + 60, py: tileXY(1, 1).y, arms: 0, oops: 0, flash: 0, step: 0 };
    gym = { flash: 0, joy: 0 };
    pulse = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; caught = 0; highs = 0;
    over = false; won = false; outroT = 0; prevBest = game.best;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(オリジナル、ト長調のワルツ。ズン・チャッ・チャッ) ----
  var MEL = ['D5', 'G5', 'B5', 'A5', 'G5', 'F#5', 'G5', 'D5', 'B4', 'C5', 'E5', 'G5',
    'F#5', 'E5', 'D5', 'E5', 'F#5', 'A5', 'G5', 'B5', 'D6', 'C6', 'A5', 'F#5'];
  var ROOT = ['G2', 'D2', 'G2', 'C3', 'D2', 'A2', 'G2', 'D2'];
  var PAH = ['B3', 'A3', 'B3', 'E4', 'F#3', 'C#4', 'B3', 'C4'];
  function playBeat(n) {
    if (demoMode) return;
    var bar = Math.floor(n / 3), i = n % 3;
    if (bar === 0) {
      game.audio.melody([[i === 0 ? 'G5' : 'D5', 0.25], ['R', 0.75]], { tempo: BPM, wave: 'square', volume: 0.04 });
      return;
    }
    var h = (bar - 1) % 8;
    var mel = MEL[(h * 3 + i) % MEL.length];
    game.audio.melody([[mel, 0.9], ['R', 0.1]], { tempo: BPM, wave: 'triangle', volume: 0.055,
      bass: i === 0 ? [[ROOT[h], 1]] : [[PAH[h], 0.4], ['R', 0.6]], bassWave: i === 0 ? 'triangle' : 'square', bassVolume: i === 0 ? 0.16 : 0.035 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < nBeats && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < nBeats && songT >= (beatN + 1) * SPB) { beatN++; pulse = 1; }
    for (var k = 0; k < flips.length; k++) {
      var f = flips[k];
      if (f.st === 'wait' && songT >= f.t0) {
        f.st = 'air';
        sfx(220, 0.12, { wave: 'square', volume: 0.05, slide: 500 });
      }
      if (f.st === 'air' && songT > f.t1 + GOOD_W) { missFlip(f, 'none'); if (over || hitStop > 0) return; }
    }
    if (songT >= endT) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function spotAt(tile, t) {
    if (!running || over || hitStop > 0) return;
    var wasTile = coach.tile;
    coach.tile = tile; coach.arms = 0.3; coach.step = 0.12;
    var best = null, bd = 9;
    for (var k = 0; k < flips.length; k++) {
      var f = flips[k];
      if (f.st !== 'air') continue;
      var d = Math.abs(t - f.t1);
      if (d < bd) { bd = d; best = f; }
    }
    if (!best || bd > OFF_W) {
      if (!same(wasTile, tile)) sfx(520, 0.04, { wave: 'triangle', volume: 0.03 });
      return;
    }
    if (!same(tile, best.to)) { missFlip(best, 'wrong'); return; }
    if (bd > GOOD_W) { missFlip(best, 'beat'); return; }
    catchFlip(best, bd);
  }

  function catchFlip(f, d) {
    var w = d <= PERFECT_W ? 'PERFECT' : 'GOOD';
    f.st = 'caught'; f.res = w; f.endT = songT;
    caught++; combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += (w === 'PERFECT' ? 100 : 60) + combo * 10;
    var p = tileXY(f.to[0], f.to[1]);
    gym.joy = 0.5; coach.arms = 0.45;
    if (f.beats >= 3) {
      highs++; score += 80;
      game.fx.popup('BONUS', p.x, p.y - 330, { color: MINT, size: 58 });
    }
    if (demoMode) game.fx.popup(w, p.x, p.y - 250, { color: w === 'PERFECT' ? GOLD : WHITE, size: 52 });
    else game.feedback.good(p.x, p.y - 250, { text: w, color: w === 'PERFECT' ? GOLD : WHITE, size: w === 'PERFECT' ? 56 : 46, count: 12 });
    game.fx.burst(p.x, p.y - 80, { color: GOLD, count: 12, speed: 300 });
    sfx(1568, 0.05, { wave: 'square', volume: 0.05 });
    sfx(2093, 0.09, { wave: 'triangle', volume: 0.045 });
    if (!demoMode && combo === 4) { game.fx.popup('NICE', W / 2, 430, { color: MINT, size: 68 }); game.audio.play('se_milestone', 0.45); }
  }

  function missFlip(f, why) {
    f.st = 'miss'; f.res = why; f.endT = songT; f.flash = 0.45;
    misses++; combo = 0;
    hitStop = 0.38; coach.oops = 0.9; coach.flash = 0.3; gym.flash = 0.45;
    var p = tileXY(f.to[0], f.to[1]);
    sfx(110, 0.25, { wave: 'sine', volume: 0.12, slide: -40 });
    game.fx.burst(p.x, p.y, { color: MATL, count: 10, speed: 180 });
    if (demoMode) { game.fx.popup('MISS', p.x, p.y - 260, { color: RED, size: 60 }); game.fx.shake(5, 0.2); }
    else game.feedback.bad(p.x, p.y - 260, { text: 'MISS', shake: 10, flashColor: WHITE });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.4; running = false;
    if (ok) {
      score += (MISS_MAX - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(140 + i * 135, 480 + (i % 3) * 170, { color: [GOLD, MINT, RED, CREAM][i % 4], count: 18, speed: 440 });
      game.fx.flash(GOLD, 0.2);
    } else {
      game.audio.play('se_failure', 0.5);
    }
    if (ok && score > prevBest && prevBest > 0) {
      game.fx.popup('NEW RECORD', W / 2, 600, { color: GOLD, size: 80 });
      game.audio.play('se_milestone', 0.6);
    }
  }

  function tickWorld(dt) {
    if (coach.flash > 0) coach.flash -= dt;
    if (gym.flash > 0) gym.flash -= dt;
    if (hitStop > 0) { hitStop -= dt; return; }
    if (coach.arms > 0) coach.arms -= dt;
    if (coach.oops > 0) coach.oops -= dt;
    if (gym.joy > 0) gym.joy -= dt;
    var tp = tileXY(coach.tile[0], coach.tile[1]);
    var k = Math.min(1, dt * 22);
    coach.px += (tp.x + 60 - coach.px) * k; coach.py += (tp.y - coach.py) * k;
    stepPlay(dt);
  }

  // ---- 入力: 床マット(大)か親指ゾーンの小さなマット図を押す ----
  function pickTile(x, y) {
    var cands = [[OX, OY, HW, HH], [MX, MY, MHW, MHH]];
    for (var c = 0; c < 2; c++) {
      var u = (x - cands[c][0]) / cands[c][2], v = (y - cands[c][1]) / cands[c][3];
      var fi = (u + v) / 2, fj = (v - u) / 2;
      if (fi < -0.6 || fi > 2.6 || fj < -0.6 || fj > 2.6) continue;
      return [clamp(Math.round(fi), 0, 2), clamp(Math.round(fj), 0, 2)];
    }
    return null;
  }
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || y < 230) return;
    var tile = pickTile(x, y);
    if (!tile) { game.audio.tone(300, 0.03, { wave: 'triangle', volume: 0.02 }); return; }
    game.audio.tone(880, 0.025, { wave: 'square', volume: 0.025 });
    if (readyT > 0) { coach.tile = tile; return; }
    spotAt(tile, songT);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: INK, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function diamond(cx, cy, hw, hh, col, alpha) {
    var st = 5;
    for (var dy = -hh; dy < hh; dy += st) {
      var m = dy + st / 2;
      var w = hw * (1 - Math.abs(m) / hh);
      if (w > 0) game.draw.rect(cx - w, cy + dy, w * 2, st, col, alpha);
    }
  }
  function diamondLine(cx, cy, hw, hh, col, w) {
    game.draw.line(cx, cy - hh, cx + hw, cy, col, w); game.draw.line(cx + hw, cy, cx, cy + hh, col, w);
    game.draw.line(cx, cy + hh, cx - hw, cy, col, w); game.draw.line(cx - hw, cy, cx, cy - hh, col, w);
  }
  function shadow(x, y, s, a) {
    game.draw.rect(x - 46 * s, y - 6 * s, 92 * s, 12 * s, INK, a);
    game.draw.rect(x - 30 * s, y - 11 * s, 60 * s, 22 * s, INK, a);
  }

  function wallTop(x) { return 330 + Math.abs(x - OX) * 0.5; }
  function wallSeam(x) { return 840 + Math.abs(x - OX) * 0.5; }
  function drawHall() {
    var t = game.time.elapsed;
    // 床(等角の板目)を先に敷き、奥の2面の壁で上を覆う
    game.draw.gradient(230, 1440, [[0, FLOORD], [1, FLOOR]]);
    for (var gx = -9; gx <= 9; gx++) {
      var x1 = OX + gx * 150 - 600;
      game.draw.line(x1, 840, x1 + 1200, 1440, '#b88a4a', 2);
      game.draw.line(x1 + 1200, 840, x1, 1440, '#b88a4a', 2);
    }
    for (var x = 0; x < W; x += 6) {
      var top = wallTop(x), seam = wallSeam(x);
      game.draw.rect(x, 230, 6, top - 230, WALL0);
      game.draw.rect(x, top, 6, seam - top, x < OX ? '#4a5a90' : '#3a4878');
      game.draw.rect(x, seam - 14, 6, 14, x < OX ? '#2a3460' : '#222a50');
    }
    game.draw.line(OX, 330, OX, 840, '#2a3460', 4);
    // 窓と差し込む光(左の壁・壁の傾きどおりの平行四辺形)
    for (var wdw = 0; wdw < 3; wdw++) {
      var wx = 70 + wdw * 150;
      for (var s2 = 0; s2 < 84; s2 += 6) {
        var ty = wallTop(wx + s2) + 70;
        game.draw.rect(wx + s2, ty, 6, 170, s2 > 36 && s2 < 46 ? '#4a5a90' : '#9ad0ff');
        game.draw.rect(wx + s2, ty + 82, 6, 6, '#4a5a90');
        game.draw.rect(wx + s2 + 40, ty + 230, 6, 120, '#9ad0ff', 0.05 + 0.03 * Math.sin(t + wdw));
      }
    }
    // 肋木(右の壁)
    for (var b = 0; b < 3; b++) {
      var bx = 640 + b * 130;
      var by = wallSeam(bx);
      game.draw.rect(bx, by - 330, 10, 330, '#e8c48a');
      game.draw.rect(bx + 80, by + 40 - 330, 10, 330, '#e8c48a');
      for (var r = 0; r < 7; r++) game.draw.line(bx + 5, by - 300 + r * 42, bx + 85, by - 260 + r * 42, '#e8c48a', 5);
    }
    // 旗の飾り(文字なし)
    for (var fl = 0; fl < 10; fl++) {
      var fx = 30 + fl * 110, fy = wallTop(fx) + 20;
      game.draw.line(fx - 55, wallTop(fx - 55) + 14, fx + 55, wallTop(fx + 55) + 14, CREAM, 2);
      game.draw.rect(fx - 14, fy, 28, 34, [RED, GOLD, MINT][fl % 3]);
    }
  }

  function drawMats() {
    // 厚みのある3×3マット(手前の2面を暗く)
    for (var x = 0; x < 3 * HW; x += 6) {
      game.draw.rect(OX - 3 * HW + x, OY + HH * 2 + x * 0.5, 6, 24, MATD);
      game.draw.rect(OX + x, OY + HH * 5 - x * 0.5, 6, 24, '#14307a');
    }
    var near = nextFlip();
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        var p = tileXY(i, j);
        var odd = (i + j) % 2;
        diamond(p.x, p.y, HW - 4, HH - 2, odd ? MAT : '#3270e8');
        diamondLine(p.x, p.y, HW - 4, HH - 2, MATL, 2);
      }
    }
    // 降りるマットの縁が縮む(0.5秒前から)
    if (near && near.st === 'air') {
      var left = near.t1 - songT;
      if (left <= 0.5) {
        var q = tileXY(near.to[0], near.to[1]);
        var k = clamp(left / 0.5, 0, 1);
        diamondLine(q.x, q.y, (HW - 4) * (0.35 + k * 0.65), (HH - 2) * (0.35 + k * 0.65), GOLD, 6);
        if (k < 0.15) diamond(q.x, q.y, (HW - 4) * 0.35, (HH - 2) * 0.35, GOLD, 0.6);
      }
    }
    // コーチのいるマット
    var cp = tileXY(coach.tile[0], coach.tile[1]);
    diamondLine(cp.x, cp.y, HW - 18, HH - 10, coach.arms > 0 ? MINT : CREAM, coach.arms > 0 ? 6 : 3);
  }

  function nextFlip() {
    for (var k = 0; k < flips.length; k++) if (flips[k].st === 'air' || flips[k].st === 'wait') return flips[k];
    return null;
  }
  function currentFlip() {
    var cur = null;
    for (var k = 0; k < flips.length; k++) if (songT >= flips[k].t0 && flips[k].st !== 'wait') cur = flips[k];
    return cur;
  }

  function drawGymnast() {
    var f = currentFlip();
    var pal = gym.flash > 0 && Math.floor(gym.flash * 20) % 2 === 0 ? FLASH_PAL : G_PAL;
    var sc = gym.flash > 0 ? 1.25 : 1;
    if (!f) {
      var p0 = tileXY(startTile[0], startTile[1]);
      shadow(p0.x - 40, p0.y, 1, 0.35);
      game.draw.sprite(songT > -0.1 && Math.floor(songT / SPB) % 3 === 0 ? G_UP : G_STAND, G_PAL, p0.x - 40, p0.y - 52, 8, { anchor: 'center' });
      return;
    }
    var a = tileXY(f.from[0], f.from[1]), b = tileXY(f.to[0], f.to[1]);
    if (f.st === 'air') {
      var u = clamp((songT - f.t0) / (f.t1 - f.t0), 0, 1.2);
      var x = a.x - 40 + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u;
      var hmax = 150 + f.beats * 95;
      var z = Math.max(0, 4 * hmax * u * (1 - u));
      // 影(高さ=影との距離)と、高さを示す点線
      shadow(x, y, 1 - z / 900, 0.45);
      for (var d = 20; d < z - 30; d += 34) game.draw.rect(x - 3, y - d, 6, 14, CREAM, 0.35);
      var fr = Math.floor(u * (f.beats >= 3 ? 8 : 4)) % 4;   // 高い宙返りは2回転
      var spr = fr === 0 ? TUCK_N : (fr === 2 ? TUCK_N : TUCK_E);
      game.draw.sprite(spr, pal, x, y - 60 - z, 8 * sc, { anchor: 'center', flipY: fr === 2, flipX: fr === 3 });
      return;
    }
    // 着地後
    var since = songT - f.endT;
    var bx = b.x - 40, by2 = b.y;
    shadow(bx, by2, 1, 0.35);
    if (f.st === 'miss') {
      var bounce = since < 0.4 ? Math.abs(Math.sin(since * 16)) * 26 * (1 - since / 0.4) : 0;
      game.draw.sprite(since < 0.9 ? G_SIT : G_STAND, pal, bx, by2 - (since < 0.9 ? 30 : 52) - bounce, 8 * sc, { anchor: 'center' });
    } else {
      game.draw.sprite(since < 0.45 ? G_UP : G_STAND, pal, bx, by2 - 52, 8, { anchor: 'center' });
    }
  }

  function drawCoach() {
    var pal = coach.flash > 0 && Math.floor(coach.flash * 20) % 2 === 0 ? FLASH_PAL : COACH_PAL;
    var art = coach.oops > 0 ? COACH_OOPS : (coach.arms > 0 ? COACH_UP : COACH);
    shadow(coach.px, coach.py, 1, 0.35);
    var bob = Math.sin(game.time.elapsed * 5) * 2;
    game.draw.sprite(art, pal, coach.px, coach.py - 64 + bob, 8 * (coach.flash > 0 ? 1.15 : 1), { anchor: 'center' });
  }

  function drawThumb() {
    // 親指ゾーン: 小さなマット図(押せる)と三拍子の灯
    game.draw.gradient(1440, H, [[0, '#2a3460'], [1, '#141a34']]);
    var near = nextFlip();
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) {
        var p = miniXY(i, j);
        var lit = near && near.st === 'air' && same(near.to, [i, j]) && near.t1 - songT <= 0.5;
        diamond(p.x, p.y, MHW - 3, MHH - 2, lit ? GOLD : ((i + j) % 2 ? MAT : '#3270e8'));
        diamondLine(p.x, p.y, MHW - 3, MHH - 2, MATL, 2);
        if (same(coach.tile, [i, j])) diamondLine(p.x, p.y, MHW - 14, MHH - 8, coach.arms > 0 ? MINT : CREAM, 4);
      }
    }
    // 宙の選手の位置(小さな点と影)
    var f = currentFlip();
    if (f && f.st === 'air') {
      var a = miniXY(f.from[0], f.from[1]), b = miniXY(f.to[0], f.to[1]);
      var u = clamp((songT - f.t0) / (f.t1 - f.t0), 0, 1);
      game.draw.circle(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 10, '#ff4aa0');
    }
    var bar = beatN >= 0 ? Math.floor(beatN / 3) : -1, cur = beatN >= 0 ? beatN % 3 : -1;
    var xs = [330, 540, 750], rs = [50, 34, 34];
    for (var k = 0; k < 3; k++) {
      var on = running && k === cur;
      game.draw.circle(xs[k] + 5, LAMP_Y + 6, rs[k], INK, 0.5);
      game.draw.circle(xs[k], LAMP_Y, rs[k], INK);
      game.draw.circle(xs[k], LAMP_Y, rs[k] - 8, on ? (k === 0 ? GOLD : MINT) : '#3a4a7a');
      if (on) game.draw.circle(xs[k], LAMP_Y, rs[k] + 10 + pulse * 14, WHITE, 0.25);
    }
    // 次に降りる拍の灯に印
    if (near && near.st === 'air') {
      var lb = Math.round(near.t1 / SPB);
      if (Math.floor(lb / 3) === bar || Math.floor(lb / 3) === bar + 1) {
        var li = lb % 3;
        game.draw.rect(xs[li] - 30, LAMP_Y - rs[li] - 34, 60, 14, '#ff4aa0');
      }
    }
  }

  function drawScene() {
    drawHall();
    drawMats();
    // 奥から手前へ(yの小さい順)
    var f = currentFlip();
    var gy = f ? tileXY((f.st === 'air' ? f.from : f.to)[0], (f.st === 'air' ? f.from : f.to)[1]).y : OY + HH * 2;
    if (gy < coach.py) { drawGymnast(); drawCoach(); }
    else { drawCoach(); drawGymnast(); }
    drawThumb();
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, '#000000', 0.06);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, INK);
    game.draw.rect(0, 222, W, 8, '#2a3a70');
    label('SCORE ' + score, 40, 92, 52, WHITE, 'left');
    label('BEST ' + prevBest, 40, 160, 32, GOLD, 'left');
    // 残りの宙返り(消し込み)とMISSの印
    for (var k = 0; k < flips.length; k++) {
      var f = flips[k], x = 640 + (k % 8) * 52;
      var col = f.st === 'caught' ? MINT : (f.st === 'miss' ? RED : '#3a4a7a');
      game.draw.rect(x - 18, 60, 36, 36, INK);
      game.draw.rect(x - 14, 64, 28, 28, col);
      if (f.beats >= 3) game.draw.rect(x - 14, 64, 28, 8, GOLD);
    }
    for (var m = 0; m < MISS_MAX; m++) {
      game.draw.circle(700 + m * 70, 160, 24, INK);
      game.draw.circle(700 + m * 70, 160, 19, m < MISS_MAX - misses ? '#ff4aa0' : '#3a3a5a');
    }
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 222, W * progress, 8, GOLD);
  }

  function drawResult(t) {
    var y0 = H * 0.24, hh = H * 0.37;
    game.draw.rect(64, y0, W - 128, hh, INK, 0.92);
    game.draw.rect(64, y0, W - 128, 8, won ? GOLD : RED);
    game.draw.rect(64, y0 + hh - 8, W - 128, 8, MAT);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 96, won ? GOLD : RED);
    label('SCORE ' + score, W / 2, H * 0.36, 60, WHITE);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, CREAM);
    label(caught + ' / ' + flips.length, W / 2, H * 0.45, 54, WHITE);
    label('BONUS x' + highs + '   COMBO ' + maxCombo, W / 2, H * 0.495, 38, MINT);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.545, 58, GOLD);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.545, 42, GOLD);
    if (!won) label('あと' + Math.max(1, flips.length - caught) + '本', W / 2, H * 0.21, 60, RED);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 36, WHITE);
  }

  // ---- ATTRACT: ゴーストが降りるマットへ手を運び、着地の拍で押して受ける。2本目は隣のマットを押してMISS(選手は尻もち)、3本目でまた受ける ----
  var demo = { t: 0, x: OX, y: OY + 150, press: 0, done: {} };
  var DEMO_LEN = DEMO_BEATS * SPB + 1.0;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.press = 0; }
    tickWorld(dt);
    if (demo.press > 0) demo.press -= dt;
    var aim = null, ai = -1;
    for (var k = 0; k < flips.length; k++) if (!demo.done[k] && flips[k].st !== 'caught' && flips[k].st !== 'miss') { aim = flips[k]; ai = k; break; }
    if (!aim) return;
    var tile = ai === DEMO_WRONG ? [aim.to[0], Math.min(2, aim.to[1] + 1)] : aim.to;
    var p = tileXY(tile[0], tile[1]);
    if (songT > aim.t1 - 0.6) { demo.x += (p.x - demo.x) * Math.min(1, dt * 9); demo.y += (p.y - demo.y) * Math.min(1, dt * 9); }
    if (hitStop <= 0 && songT >= aim.t1 - 0.006) {
      demo.done[ai] = true; demo.press = 0.18;
      spotAt(tile, songT);
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    pulse = Math.max(0, pulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 230, INK);
      game.draw.rect(0, 222, W, 8, '#2a3a70');
      label(GAME_TITLE, W / 2, 124 + Math.sin(t * 3) * 4, 100, Math.floor(t * 3) % 2 ? GOLD : CREAM);
      label('HI-SCORE ' + game.best, W / 2, 202, 34, MINT);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.985, 44, WHITE);
      else label('TAP TO START', W / 2, H * 0.985, 40, GOLD);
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
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, caught: caught, flips: flips.length, high: highs, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 2) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.4, W, 170, INK, 0.85);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4 + 118, 110, GOLD);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.5, 100, won ? GOLD : RED);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
