// K-X-0018v3-sandcastle-hermit-shell-slip.js
// ヤドカリの砂城くぐり — 迫る砂壁の斜めの抜け穴の向きに背中の巻貝を回して合わせ、食い込んだ拍の頭で指を離してすり抜ける
// 操作: 画面のどこかを押したまま指を左右に滑らせると、ヤドカリが背中の巻貝を回す(右へ滑らせると右に傾き、離しても向きは残る)。下の砂の円盤に今の殻の向き(橙の針)と次の壁の穴の向き(白い点線)が出て、重なると針が緑に光る。壁は上から迫り、ヤドカリの頭に届く瞬間(上の物差しの橙の貝印のコマ=拍と拍のまん中に食い込んだ8分)に指を離すと、殻を穴に合わせて斜めにすり抜ける(離した瞬間で判定)。ちょうどでPERFECT、少しずれるとGOOD。向き違い・早すぎ・遅すぎ・離し忘れは殻が壁にぶつかってMISS(殻にひびが入る)。壁が遠い時に離すのは向きを決めるだけで罰なし。壁は届く1.7秒前に画面へ入り、0.6秒前から穴の縁が白く点滅してチチッと鳴る
// 終わり: 前奏1小節+8小節(104BPM・約21秒・壁11枚)を抜ければCLEAR(判定点+連続+残りの殻)。MISS 4回で殻が割れてGAME OVER
// @mechanic: gap_fit
// @theme: sandcastle_hermit_shell_slip
// 世界観: 波打ち際に作られた大きな砂の城の回廊で、巻貝を背負ったヤドカリの子が、奥の塔の貝殻の部屋を目指し、食い込んだ拍ごとに迫る砂壁の斜めの抜け穴に背中の殻の向きを合わせてすり抜けていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・抜けた壁の数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 8bit HOME
// @art-direction: stone
var STYLE = { bg: ['#0058f8', '#3cbcfc'], main: ['#f8b800', '#ac7c00', '#f87858'], accent: ['#fcfcfc', '#00a800'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HOME: 8x8の粗いドット、輪郭線なし。背景はタイル反復(レンガ・砂粒・波)、スクロールは上から下への1方向
  var SEA = STYLE.bg[0], SKY = STYLE.bg[1];
  var GOLD = STYLE.main[0], DUNE = STYLE.main[1], SHELL = STYLE.main[2];
  var WHITE = STYLE.accent[0], GREEN = STYLE.accent[1];
  var BLACK = '#000000', FLOOR = '#fcd8a8', RED = '#d82800';

  var GAME_TITLE = 'SHELL SLIP';
  var BPM = 104;
  var SPB = 60 / BPM;          // 1拍 約0.577秒
  var E8 = SPB / 2;            // 8分 約0.288秒
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.11, OFF_W = 0.18;
  var ANG_TOL = 12;            // 殻の向きの許容(度)
  var DEG_PER_PX = 0.35;
  var READY_T = 0.8;
  var BARS = 9;
  var TIME_LIMIT = 21;         // 9小節 × 2.31秒 ≒ 20.8秒。放置でも READY 0.8 + 21 + 余韻 2.4 ≒ 24秒で終わる
  var MISS_MAX = 4;
  var CRAB_X = 540, CRAB_Y = H * 0.6;
  var FRONT = CRAB_Y - 44;
  var BAR_H = 104, SLOT_HW = 50;
  var COR_L = 150, COR_R = 930;
  var APPROACH = 6 * E8;
  var SPEED = (FRONT - 230) / APPROACH;
  var DIAL_X = 540, DIAL_Y = 1700, DIAL_R = 150;

  // 壁が届く8分コマ(すべて拍と拍のまん中=食い込み)と穴の向き(度、+は右上へ傾く)
  var WALL_E = [15, 23, 27, 35, 39, 47, 51, 55, 63, 67, 71];
  var WALL_A = [0, 25, -25, 50, 0, -50, 25, -25, 50, -50, 0];
  var DEMO_E = [7, 11, 15];
  var DEMO_A = [25, -25, 50];
  var DEMO_FAIL = 2;           // デモ: 3枚目で殻を回し足りずMISS

  // ---- 伴奏(オリジナル、ヘ長調の浜辺の跳ねる曲)。低音は3+3+2で食い込む ----
  var MEL = [
    ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'C5'],
    ['R', 'R', 'A4', 'C5', 'R', 'D5', 'R', 'F5'],
    ['R', 'E5', 'R', 'C5', 'R', 'A4', 'R', 'G4'],
    ['R', 'R', 'A4', 'Bb4', 'R', 'C5', 'R', 'D5'],
    ['R', 'C5', 'R', 'A4', 'R', 'F4', 'R', 'A4'],
    ['R', 'R', 'D5', 'F5', 'R', 'E5', 'R', 'D5'],
    ['R', 'C5', 'R', 'Bb4', 'R', 'A4', 'R', 'G4'],
    ['A4', 'R', 'C5', 'R', 'F5', 'R', 'E5', 'F5'],
    ['R', 'R', 'C5', 'R', 'A4', 'R', 'F4', 'R']
  ];
  var ROOT = ['F2', 'F2', 'C3', 'Bb2', 'F2', 'D2', 'C3', 'F2', 'F2'];
  var FIFTH = ['C3', 'C3', 'G2', 'F2', 'C3', 'A2', 'G2', 'C3', 'C3'];

  // ---- スプライト(真上から見たヤドカリ。目玉2つとはさみ) ----
  var CRAB_A = [
    '.rr......rr.',
    'rrr.ee.ee.rr',
    '.rr.ek.ek.r.',
    '..rrrrrrrr..',
    'r.rrrrrrrr.r',
    '.rrrrrrrrrr.',
    'r.rrrrrrrr.r',
    '..r......r..'
  ];
  var CRAB_B = [
    '.rr......rr.',
    'rrr.ee.ee.rr',
    '.rr.ek.ek.r.',
    'r.rrrrrrrr.r',
    '.rrrrrrrrrr.',
    'r.rrrrrrrr.r',
    '.rrrrrrrrrr.',
    '.r........r.'
  ];
  var CRAB_BRACE = [
    'rr........rr',
    'rr..ee.ee.rr',
    '.r..ek.ek.r.',
    '.rrrrrrrrrr.',
    'r.rrrrrrrr.r',
    'r.rrrrrrrr.r',
    'r.rrrrrrrr.r',
    'r..........r'
  ];
  var CRAB_PAL = { r: RED, e: WHITE, k: BLACK };
  var CRAB_FLASH = { r: WHITE, e: WHITE, k: WHITE };
  var SHELL_ICON = ['..ww..', '.wsws.', 'swswsw', '.ssss.', '..ss..'];
  var CRAB_ICON = ['r.ee.r', 'rrrrrr', '.r..r.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, walls, totalE, endT, running, songT, schedE, curE, readyT, realT, hitStop;
  var crab, drag, score, combo, maxCombo, perfects, goods, misses, passed, over, won, outroT, prevBest, endSent, beatPulse;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function snap(v) { return Math.round(v / 8) * 8; }
  function rad(a) { return a * Math.PI / 180; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var es = demoMode ? DEMO_E : WALL_E, as = demoMode ? DEMO_A : WALL_A;
    walls = [];
    for (var i = 0; i < es.length; i++) {
      var tn = Math.tan(rad(as[i]));
      walls.push({ e: es[i], t: es[i] * E8, ang: as[i], tn: tn, cx: CRAB_X + (BAR_H / 2) * tn, res: '', crumble: 0 });
    }
    totalE = demoMode ? 16 : BARS * 8;
    endT = totalE * E8;
    running = demoMode; songT = demoMode ? -0.3 : 0; schedE = 0; curE = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0;
    crab = { x: CRAB_X, ang: 0, flashT: 0, lastTick: 0, cheer: 0, sink: 0 };
    drag = null;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; passed = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; endSent = false; beatPulse = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 8分ごとの伴奏(拍クロックから先読み) ----
  function playEighth(e) {
    if (demoMode) return;
    var bar = Math.floor(e / 8), pos = e % 8;
    if (bar >= BARS) return;
    var m = MEL[bar][pos];
    var bassN = pos === 0 || pos === 3 ? ROOT[bar] : (pos === 6 ? FIFTH[bar] : null);
    var o = { tempo: BPM, wave: 'triangle', volume: 0.07 };
    if (bassN) { o.bass = [[bassN, 0.8]]; o.bassWave = 'square'; o.bassVolume = 0.05; }
    game.audio.melody([[m, 0.45]], o);
    game.audio.tone(6200, 0.02, { wave: 'square', volume: pos % 2 ? 0.006 : 0.011 });
    if (pos === 2 || pos === 6) game.audio.tone(1800, 0.05, { wave: 'sawtooth', volume: 0.02, slide: -900 });
    for (var i = 0; i < walls.length; i++) {
      if (walls[i].e === e + 2) game.audio.melody([[2200, 0.12], ['R', 0.1], [2200, 0.12]], { tempo: BPM, wave: 'square', volume: 0.025 });   // 予告のチチッ
      if (walls[i].e === e) game.audio.tone(1320, 0.06, { wave: 'square', volume: 0.03 });
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function wallMid(w) { return FRONT - BAR_H / 2 + (songT - w.t) * SPEED; }
  function slotX(w, y) { return w.cx + (wallMid(w) - y) * w.tn; }

  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedE < totalE && songT >= schedE * E8 - LEAD) { playEighth(schedE); schedE++; }
    while (curE + 1 < totalE && songT >= (curE + 1) * E8) { curE++; if (curE % 2 === 0) beatPulse = 1; }
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (!w.res && songT > w.t + GOOD_W + 0.02) { missAt(w, 'skip'); if (over || hitStop > 0) return; }
    }
    if (songT >= endT + 0.15) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  // ---- 殻の向き(本番の指もATTRACTのゴーストも同じ関数) ----
  function setAngle(x0, a0, x) {
    var a = clamp(a0 + (x - x0) * DEG_PER_PX, -60, 60);
    if (Math.abs(a - crab.lastTick) >= 10) { crab.lastTick = Math.round(a / 10) * 10; sfx(900 + a * 4, 0.02, { wave: 'square', volume: 0.02 }); }
    crab.ang = a;
  }

  function nextWall() {
    for (var i = 0; i < walls.length; i++) if (!walls[i].res) return walls[i];
    return null;
  }

  // ---- 判定: 指を離した瞬間 ----
  function releaseAt() {
    if (!running || over || hitStop > 0) return;
    var best = null, bd = 9;
    for (var i = 0; i < walls.length; i++) {
      if (walls[i].res) continue;
      var d = Math.abs(songT - walls[i].t);
      if (d < bd) { bd = d; best = walls[i]; }
    }
    if (best && bd <= GOOD_W) {
      if (Math.abs(crab.ang - best.ang) <= ANG_TOL) hitAt(best, bd);
      else missAt(best, 'ang');
      return;
    }
    if (best && bd <= OFF_W) { missAt(best, 'time'); return; }
    // 壁が遠い時は向きを決めるだけ(罰なし)
    sfx(520, 0.04, { wave: 'triangle', volume: 0.04 });
    game.fx.burst(crab.x, CRAB_Y + 30, { color: FLOOR, count: 4, speed: 90 });
  }

  function hitAt(w, d) {
    var r = d <= PERFECT_W ? 'PERFECT' : 'GOOD';
    w.res = r;
    passed++; combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (r === 'PERFECT') perfects++; else goods++;
    score += (r === 'PERFECT' ? 100 : 60) + combo * 10;
    var py = CRAB_Y - 170;
    if (demoMode) game.fx.popup(r, CRAB_X, py, { color: GREEN, size: 54 });
    else game.feedback.good(CRAB_X, py, { text: r, color: r === 'PERFECT' ? GOLD : GREEN, size: r === 'PERFECT' ? 58 : 48, count: 10 });
    game.fx.burst(crab.x, FRONT, { color: SHELL, count: 10, speed: 260 });
    sfx(r === 'PERFECT' ? 1760 : 1397, 0.05, { wave: 'square', volume: 0.05 });
    sfx(1047, 0.08, { wave: 'triangle', volume: 0.05, slide: 500 });
    if (!demoMode && (passed === 5 || passed === 9)) {
      game.audio.play('se_milestone', 0.5);
      game.fx.popup(passed + ' / ' + walls.length, W / 2, 640, { color: GOLD, size: 84 });
    }
    if (!demoMode && (combo === 4 || combo === 8)) game.fx.popup('COMBO ' + combo, W / 2, 760, { color: WHITE, size: 64 });
  }

  function missAt(w, why) {
    w.res = 'miss'; w.crumble = 1;
    misses++; combo = 0;
    hitStop = 0.45; crab.flashT = 0.5;
    game.fx.burst(crab.x, FRONT, { color: DUNE, count: 16, speed: 300 });
    sfx(why === 'skip' ? 160 : 240, 0.3, { wave: 'sawtooth', volume: 0.06, slide: -120 });
    if (demoMode) { game.fx.popup('MISS', CRAB_X, CRAB_Y - 180, { color: RED, size: 60 }); game.fx.shake(6, 0.2); }
    else game.feedback.bad(CRAB_X, CRAB_Y - 180, { text: 'MISS', shake: 10, flashColor: WHITE });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.4; running = false;
    if (ok) {
      score += (MISS_MAX - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 8; i++) game.fx.burst(180 + i * 100, 420 + (i % 3) * 160, { color: [GOLD, SHELL, WHITE, GREEN][i % 4], count: 18, speed: 440 });
      crab.cheer = 0.01;
    } else {
      game.audio.play('se_failure', 0.5);
      crab.sink = 0.01;
    }
  }

  function stepCrab(dt) {
    if (crab.flashT > 0) crab.flashT -= dt;
    var riding = null;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (w.res !== 'PERFECT' && w.res !== 'GOOD') continue;
      var mid = wallMid(w);
      if (mid + BAR_H / 2 >= FRONT && mid - BAR_H / 2 <= FRONT) { riding = w; break; }
    }
    if (riding) crab.x = slotX(riding, FRONT);
    else crab.x += clamp(CRAB_X - crab.x, -300 * dt, 300 * dt);
  }

  function tickWorld(dt) {
    if (hitStop > 0) { hitStop -= dt; if (crab.flashT > 0) crab.flashT -= dt; return; }
    stepPlay(dt);
    stepCrab(dt);
    for (var i = 0; i < walls.length; i++) if (walls[i].crumble > 0) walls[i].crumble -= dt * 1.6;
  }

  // ---- 入力: 押したまま左右に滑らせて殻を回し、離して抜ける ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || y < 230) return;
    drag = { x0: x, a0: crab.ang };
    game.audio.tone(660, 0.03, { wave: 'square', volume: 0.03 });
    game.fx.burst(x, y, { color: GOLD, count: 3, speed: 60 });
  });
  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !drag || over) return;
    if (readyT > 0 && Math.abs(x - drag.x0) < 4) return;
    setAngle(drag.x0, drag.a0, x);
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !drag) return;
    drag = null;
    if (readyT > 0 || !running) { game.audio.tone(440, 0.03, { wave: 'triangle', volume: 0.03 }); return; }
    releaseAt();
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: BLACK, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function drawCorridor() {
    var t = game.time.elapsed;
    var sc = running ? songT * SPEED : t * 60;
    // 城の外の海(グラデ+波のタイル)
    game.draw.gradient(230, 1440, [[0, SEA], [1, SKY]]);
    for (var wy = 0; wy < 20; wy++) {
      var yy = 230 + ((wy * 64 + sc * 0.5) % 1280);
      if (yy > 1430) continue;
      for (var wx = 0; wx < 2; wx++) {
        var bx = wx ? COR_R + 40 + (wy % 2) * 40 : 20 + (wy % 2) * 40;
        game.draw.rect(bx, yy, 40, 8, WHITE);
        game.draw.rect(bx + 8, yy - 8, 24, 8, WHITE);
      }
    }
    // 回廊の床(砂粒タイル、上から下へスクロール)
    game.draw.rect(COR_L, 230, COR_R - COR_L, 1210, FLOOR);
    var off = sc % 64;
    for (var fy = 230 - 64 + off; fy < 1440; fy += 64) {
      for (var fx = COR_L + 24; fx < COR_R - 16; fx += 96) {
        if (fy < 230) continue;
        game.draw.rect(fx + ((Math.floor((fy - off) / 64) % 2) ? 48 : 0), fy, 8, 8, GOLD);
      }
    }
    // 両側の城壁(レンガのタイル)
    var boff = sc % 32;
    for (var by = 230 - 32 + boff, row = 0; by < 1440; by += 32, row++) {
      var shift = (Math.floor((by - boff) / 32) % 2) ? 32 : 0;
      for (var side = 0; side < 2; side++) {
        var x0 = side ? COR_R : COR_L - 72;
        for (var k = -1; k < 2; k++) {
          var rx = x0 + k * 64 + shift;
          var l = Math.max(rx, x0), r = Math.min(rx + 60, x0 + 72);
          if (r > l && by >= 230) game.draw.rect(l, by, r - l, 28, DUNE);
          if (r > l && by >= 230) game.draw.rect(l, by, r - l, 6, GOLD);
        }
      }
    }
  }

  function drawWall(w) {
    var mid = wallMid(w), top = mid - BAR_H / 2;
    if (top > 1440 || top + BAR_H < 230) return;
    if (w.crumble > 0 || w.res === 'miss') {
      if (w.crumble <= 0) return;
      for (var g = 0; g < 26; g++) {
        var gx = COR_L + (g * 131) % (COR_R - COR_L), gy = top + (g * 37) % BAR_H + (1 - w.crumble) * 160;
        game.draw.rect(snap(gx), snap(gy), 16, 16, g % 3 ? DUNE : GOLD);
      }
      return;
    }
    var lead = w.t - songT;
    var blink = !w.res && lead < 0.6 && lead > -0.1 && Math.floor(game.time.elapsed * 12) % 2 === 0;
    var ri = 0;
    for (var y = snap(top); y < top + BAR_H; y += 8, ri++) {
      if (y < 230 || y > 1432) continue;
      var sx = slotX(w, y + 4);
      var l = snap(sx - SLOT_HW), r = snap(sx + SLOT_HW);
      var col = ri % 4 === 0 ? GOLD : DUNE;
      if (l > COR_L) game.draw.rect(COR_L, y, l - COR_L, 8, col);
      if (r < COR_R) game.draw.rect(r, y, COR_R - r, 8, col);
      game.draw.rect(l - 8, y, 8, 8, blink ? WHITE : BLACK);
      game.draw.rect(r, y, 8, 8, blink ? WHITE : BLACK);
    }
    // 胸壁(上辺のでこぼこ)
    for (var cx = COR_L; cx < COR_R; cx += 64) {
      var ct = snap(top) - 16;
      var sxx = slotX(w, top);
      if (cx + 32 > sxx - SLOT_HW - 8 && cx < sxx + SLOT_HW + 8) continue;
      if (ct >= 230 && ct < 1430) game.draw.rect(cx, ct, 32, 16, DUNE);
    }
  }

  function drawShell(x, y, ang, flash) {
    var a = rad(ang), ax = -Math.sin(a), ay = Math.cos(a);
    // 背中の巻貝(殻口が体側、尖った先が後ろ)。帯の縞で巻きを見せる
    var SIZES = [80, 72, 62, 50, 38, 26, 16];
    for (var k = SIZES.length - 1; k >= 0; k--) {
      var d = k * 19, s = SIZES[k];
      var px = snap(x + ax * d), py = snap(y + ay * d);
      game.draw.rect(px - s / 2, py - s / 2, s, s, flash ? WHITE : (k % 2 ? WHITE : SHELL));
      if (!flash && k < 4) game.draw.rect(px - s / 2, py - s / 2, s, 8, GOLD);
    }
    game.draw.rect(snap(x - ax * 24) - 16, snap(y - ay * 24) - 8, 32, 16, flash ? WHITE : DUNE);
  }

  function drawCrab() {
    var x = crab.x, y = CRAB_Y;
    var flash = crab.flashT > 0 && Math.floor(crab.flashT * 20) % 2 === 0;
    var sc = crab.flashT > 0 ? 1.3 : 1;
    var hop = crab.cheer > 0 ? Math.abs(Math.sin(crab.cheer * 10)) * 40 : 0;
    var art = drag || (demoMode && demo.press) ? CRAB_BRACE : (beatPulse > 0.5 ? CRAB_B : CRAB_A);
    game.draw.sprite(art, flash ? CRAB_FLASH : CRAB_PAL, x, y - 20 - hop, 10 * sc, { anchor: 'center' });
    if (crab.sink > 0) {
      // 殻が割れて砂に埋もれる
      game.draw.rect(snap(x - 40), snap(y + 10), 32, 32, SHELL);
      game.draw.rect(snap(x + 16), snap(y + 30), 24, 24, WHITE);
      game.draw.rect(snap(x - 8), snap(y + 50), 24, 24, SHELL);
    } else drawShell(x, y + 28 - hop, crab.ang, flash);
  }

  function drawRuler() {
    // 拍の物差し: 今の小節の8分8コマ(大きい点=拍、小さい点=拍のまん中)。橙の貝印=壁が届くコマ
    game.draw.rect(COR_L, 236, COR_R - COR_L, 88, BLACK);
    var bar = Math.max(0, Math.floor(Math.max(0, songT) / (8 * E8)));
    for (var row = 0; row < 2; row++) {
      var kb = bar + row, y = row ? 308 : 270;
      for (var p = 0; p < 8; p++) {
        var x = COR_L + 60 + p * 94, e = kb * 8 + p;
        var w = null;
        for (var i = 0; i < walls.length; i++) if (walls[i].e === e) { w = walls[i]; break; }
        if (w && !row) {
          var c = w.res === 'miss' ? { w: RED, s: RED } : (w.res ? { w: GREEN, s: GREEN } : { w: WHITE, s: SHELL });
          game.draw.sprite(SHELL_ICON, c, x, y, 7, { anchor: 'center' });
        } else if (w) game.draw.rect(x - 8, y - 4, 16, 8, SHELL);
        else if (!row) game.draw.rect(x - (p % 2 ? 4 : 8), y - (p % 2 ? 4 : 8), p % 2 ? 8 : 16, p % 2 ? 8 : 16, p % 2 ? DUNE : GOLD);
      }
    }
    if (running) {
      var pos = songT / E8 - bar * 8;
      if (pos >= -0.5 && pos < 8) game.draw.rect(COR_L + 56 + pos * 94, 244, 8, 50, WHITE);
    }
  }

  function drawDial() {
    // 親指ゾーン: 砂浜のタイルと、殻の向きを示す砂の円盤
    game.draw.rect(0, 1440, W, H - 1440, FLOOR);
    for (var ty = 1448; ty < H; ty += 48) for (var tx = (ty / 48 % 2) * 48; tx < W; tx += 96) game.draw.rect(tx + 20, ty + 20, 8, 8, GOLD);
    game.draw.rect(0, 1440, W, 8, DUNE);
    game.draw.circle(DIAL_X, DIAL_Y, DIAL_R + 16, DUNE);
    game.draw.circle(DIAL_X, DIAL_Y, DIAL_R, GOLD);
    for (var m = -50; m <= 50; m += 25) {
      var ma = rad(m);
      game.draw.rect(snap(DIAL_X + Math.sin(ma) * (DIAL_R - 14)) - 6, snap(DIAL_Y - Math.cos(ma) * (DIAL_R - 14)) - 6, 12, 12, DUNE);
    }
    var nw = running && !over ? nextWall() : null;
    var matched = false;
    if (nw && nw.t - songT < APPROACH + 0.1) {
      var ta = rad(nw.ang), blink = nw.t - songT < 0.6 && Math.floor(game.time.elapsed * 12) % 2 === 0;
      for (var dd = 20; dd < DIAL_R + 40; dd += 24) game.draw.rect(snap(DIAL_X + Math.sin(ta) * dd) - 6, snap(DIAL_Y - Math.cos(ta) * dd) - 6, 12, 12, blink ? BLACK : WHITE);
      matched = Math.abs(crab.ang - nw.ang) <= ANG_TOL;
    }
    var ca = rad(crab.ang);
    for (var cd = 0; cd < DIAL_R - 10; cd += 8) game.draw.rect(snap(DIAL_X + Math.sin(ca) * cd) - 8, snap(DIAL_Y - Math.cos(ca) * cd) - 8, 16, 16, matched ? GREEN : SHELL);
    game.draw.circle(DIAL_X, DIAL_Y, 26, matched ? GREEN : RED);
    // 左右の砂の矢じり(滑らせる向き)
    for (var s = -1; s <= 1; s += 2) {
      for (var q = 0; q < 3; q++) game.draw.rect(DIAL_X + s * (DIAL_R + 60 + q * 16) - 8, DIAL_Y - 24 + q * 16 - (q === 2 ? 32 : 0), 16, 16, DUNE);
    }
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, BLACK], [1, '#001c5c']]);
    game.draw.rect(0, 222, W, 8, GOLD);
    label('SCORE ' + score, 36, 80, 46, WHITE, 'left');
    label('BEST ' + prevBest, 36, 150, 30, GOLD, 'left');
    label(passed + ' / ' + walls.length, W - 36, 80, 46, WHITE, 'right');
    for (var i = 0; i < MISS_MAX; i++) game.draw.sprite(SHELL_ICON, i < MISS_MAX - misses ? { w: WHITE, s: SHELL } : { w: '#404040', s: '#404040' }, W - 270 + i * 64, 160, 8, { anchor: 'center' });
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 214, W * progress, 8, SHELL);
    game.draw.sprite(CRAB_ICON, { r: RED, e: WHITE }, 40 + (W - 80) * progress, 200, 6, { anchor: 'center' });
  }

  function drawScene() {
    drawCorridor();
    for (var i = 0; i < walls.length; i++) drawWall(walls[i]);
    drawCrab();
    drawRuler();
    drawDial();
    for (var y = 0; y < H; y += 8) game.draw.rect(0, y, W, 2, BLACK, 0.08);
  }

  function drawResult(t) {
    var y0 = H * 0.24, hh = H * 0.38;
    game.draw.rect(64, y0, W - 128, hh, BLACK);
    game.draw.rect(64, y0, W - 128, 8, won ? GOLD : RED);
    game.draw.rect(64, y0 + hh - 8, W - 128, 8, won ? GOLD : RED);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 100, Math.floor(t * 4) % 2 ? (won ? GOLD : RED) : WHITE);
    label('SCORE ' + score, W / 2, H * 0.36, 60, WHITE);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, SKY);
    label(passed + ' / ' + walls.length, W / 2, H * 0.455, 70, SHELL);
    label('COMBO ' + maxCombo, W / 2, H * 0.5, 40, GOLD);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.55, 60, GOLD);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.55, 44, GOLD);
    if (!won) label('あと' + Math.max(1, walls.length - passed) + '枚', W / 2, H * 0.21, 60, RED);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.6, 36, WHITE);
  }

  // ---- ATTRACT: ゴーストの指が押して滑らせ殻を回し、壁が届く食い込みの拍で離して抜ける。3枚目は回し足りずMISS ----
  var demo = { t: 0, press: false, gx: DIAL_X, pressT: 0, a0: 0, target: 0 };
  var DEMO_LEN = 16 * E8 + 0.3 + 1.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = false; demo.gx = DIAL_X; }
    tickWorld(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (!running || hitStop > 0) return;
    var w = nextWall();
    if (!w) { demo.press = false; return; }
    var lead = w.t - songT;
    if (!demo.press && lead < 4 * E8 && lead > 0.15) {
      demo.press = true; demo.pressT = 0; demo.a0 = crab.ang; demo.gx = DIAL_X;
      demo.target = walls.indexOf(w) === DEMO_FAIL ? w.ang - 34 : w.ang;
    }
    if (demo.press) {
      demo.pressT += dt;
      var k = clamp(demo.pressT / 0.45, 0, 1);
      demo.gx = DIAL_X + (demo.target - demo.a0) / DEG_PER_PX * k;
      setAngle(DIAL_X, demo.a0, demo.gx);
      if (lead <= 0.005) { demo.press = false; releaseAt(); }
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, DIAL_Y + 70, { press: demo.press, scale: 14 });
      game.draw.gradient(0, 230, [[0, BLACK], [1, '#001c5c']]);
      game.draw.rect(0, 222, W, 8, GOLD);
      label(GAME_TITLE, W / 2 + 6, 106 + Math.sin(t * 3) * 4, 104, SHELL);
      label(GAME_TITLE, W / 2, 100 + Math.sin(t * 3) * 4, 104, Math.floor(t * 3) % 2 ? GOLD : WHITE);
      label('HI-SCORE ' + game.best, W / 2, 190, 34, SKY);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.968, 46, RED);
      else label('TAP TO START', W / 2, H * 0.968, 42, BLACK);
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
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (over) {
      outroT -= dt;
      if (crab.flashT > 0) crab.flashT -= dt;
      if (hitStop > 0) hitStop -= dt;
      else if (crab.cheer > 0) crab.cheer += dt;
      else if (crab.sink > 0) crab.sink += dt;
      if (outroT <= 0 && !endSent) {
        endSent = true;
        state = S.RESULT;
        var stats = { score: score, passed: passed, total: walls.length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 2.5) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.42, W, 170, BLACK);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 90, 110, GOLD);
    }
    if (over && outroT > 1.2) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.42, 100, won ? GOLD : RED);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
