// J-N641-0003v2-gym-cord-arch-limbo.js
// コードアーチ — じわじわ下がるゴム紐の下を、反り身の高さを指で合わせてすれすれでくぐる
// 操作: 押したまま上下にドラッグすると反り身の高さが変わる(下へ引くほど低く反る)。下の目盛りの赤線=紐の高さに、つまみをぎりぎりまで寄せたままくぐると高得点
// 終わり: 7回くぐり抜ければ成功(すれすれ得点の合計がスコア)。顔が紐に触れたら失敗
// @mechanic: near_miss
// @theme: gym_rubber_cord_limbo
// 世界観: 放課後の体育館で、新体操部の一年生が先輩二人の張るゴム紐の下を、一段ずつ低くされるたびに反り身ですれすれの高さでくぐり抜ける
// 残るもの: 正誤(CLEAR/GAME OVER) + すれすれ得点・PERFECT数・最小すき間(mm)
// スタイル: 8bit PC MONITOR
// @art-direction: wood
var STYLE = { bg: ['#000000', '#0000aa'], main: ['#00ffff', '#ffffff', '#ffff00'], accent: ['#ff0000', '#ff00ff'] };

(function (game) {
  var W = game.canvas.width, H = game.canvas.height;
  // 8bit PC MONITOR: 8色ベタ・細い線・枠付きウィンドウUI・市松ディザで中間色
  var BK = '#000000', BL = '#0000ff', RD = '#ff0000', MG = '#ff00ff', GR = '#00ff00', CY = '#00ffff', YL = '#ffff00', WT = '#ffffff';

  var TITLE = 'CORD ARCH';
  var PASSES = 7;
  var PASS_T = 2.1;
  var TIME_LIMIT = 16;
  var FLOOR_Y = H * 0.615;
  var PXCM = 4;
  var CX = W * 0.58;
  var CORD_HALF = 50;
  var MIN_H = 42, MAX_H = 150;
  var X0 = 40, X1 = 1120;
  var DRAG_PX = 3.4;
  var SL_X = W * 0.5;
  var SL_TOP = H * 0.775;
  var SL_BOT = SL_TOP + (MAX_H - MIN_H) * DRAG_PX;
  var NOTCH_T = 0.85, WARN_T = 0.65, DESCENT_END = 1.4, INTRO_T = 0.25;

  // 一段ずつ低く: STEP=くぐる前の段下げ / RATE=じわじわ下げる速さ(cm/s) / NOTCH=予告つきの急な一段
  var STEP = [0, 6, 4, 4, 3, 3, 3];
  var RATE = [0, 5, 4, 6, 4, 6, 4];
  var NOTCH = [0, 0, 6, 0, 6, 0, 5];
  var BASES = [128];
  (function () {
    for (var i = 0; i < PASSES - 1; i++) {
      var end = BASES[i] - RATE[i] * DESCENT_END - NOTCH[i];
      BASES.push(end - STEP[i + 1]);
    }
  })();

  // ── スプライト ─────────────────────────────────────
  var HEAD_A = ['..yy....', '.yyyy...', 'yyyyyyy.', 'yyssssy.', 'yssesss.', '.ssssss.', '.ssmss..', '..ssss..'];
  var HEAD_B = ['..yy....', '.yyyy...', 'yyyyyyy.', 'yyssssy.', 'ysss-ss.', '.ssssss.', '.sssss..', '..ssss..'];
  var HEAD_PAL = { y: '#000000', s: '#ffffff', e: '#0000ff', m: '#ff0000', '-': '#0000ff' };
  var HEAD_HL = { y: '#ffffff', s: '#ffffff', e: '#ffffff', m: '#ffffff', '-': '#ffffff' };
  var SEN_A = ['.kkkk.', 'kkkkkk', 'kssssk', 'ksesek', '.ssss.', '.smms.', '..ss..'];
  var SEN_B = ['.kkkk.', 'kkkkkk', 'kssssk', 'ksesek', '.ssss.', '.s--s.', '..ss..'];
  var SEN_PAL_L = { k: '#ff00ff', s: '#ffffff', e: '#000000', m: '#ff0000', '-': '#000000' };
  var SEN_PAL_R = { k: '#00ff00', s: '#ffffff', e: '#000000', m: '#ff0000', '-': '#000000' };
  var WARN_ICON = ['rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
  var DITHER = [
    'yryryryryryryryr', 'ryryryryryryryry', 'yryryryryryryryr', 'ryryryryryryryry',
    'yryryryryryryryr', 'ryryryryryryryry', 'yryryryryryryryr', 'ryryryryryryryry'
  ];
  var DITHER_PAL = { y: '#ffff00', r: '#ff0000' };
  var DOT_ICON = ['.mm.', 'mmmm', 'mmmm', '.mm.'];

  var MODE = 'ATTRACT';
  var w = null;
  var resultT = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function cmY(cm) { return FLOOR_Y - cm * PXCM; }

  function fresh() {
    return {
      pass: 0, t: 0, h: MAX_H, target: MAX_H, gx: X0, minGap: 999, inWin: false, crossed: false, warned: false,
      score: 0, streak: 0, perfects: 0, bestGap: 999, done: [], phase: 'ready', readyT: 0.8, clock: TIME_LIMIT,
      stopT: 0, fallT: 0, partyT: 0, won: false, failMm: 0, cheer: 0, dragY: 0, dragH: 0, dragging: false, knobFlash: 0
    };
  }

  function prevEnd(i) {
    if (i <= 0) return BASES[0];
    return BASES[i - 1] - RATE[i - 1] * DESCENT_END - NOTCH[i - 1];
  }

  function cordAt(i, t) {
    var base = BASES[i];
    if (t < INTRO_T) return lerp(prevEnd(i), base, t / INTRO_T);
    var c = base - RATE[i] * Math.min(t, DESCENT_END);
    if (NOTCH[i]) {
      var k = clamp((t - NOTCH_T) / 0.15, 0, 1);
      c -= NOTCH[i] * k * k * (3 - 2 * k);
    }
    return c;
  }

  function sOf(h) { return clamp((h - MIN_H) / (MAX_H - MIN_H), 0, 1); }
  function headX(gx, h) { return gx - 80 * (1 - sOf(h)); }

  // ── 進行 ───────────────────────────────────────────
  function grade() {
    w.crossed = true;
    var mm = Math.max(0, Math.round(w.minGap * 10));
    var word = null, pts = 10, col = WT;
    if (mm <= 20) { word = 'PERFECT'; pts = 500; col = YL; }
    else if (mm <= 50) { word = 'GOOD'; pts = 250; col = CY; }
    else if (mm <= 100) { word = 'NICE'; pts = 100; col = GR; }
    if (mm <= 20) { w.streak++; w.perfects++; } else w.streak = 0;
    if (w.streak >= 2) pts += 100 * (w.streak - 1);
    w.score += pts;
    if (mm < w.bestGap) w.bestGap = mm;
    w.done.push(word ? (mm <= 20 ? 3 : mm <= 50 ? 2 : 1) : 0);
    var y = cmY(cordAt(w.pass, w.t));
    if (word) {
      game.feedback.good(CX, y - 60, { text: word, color: col, size: 52 });
      w.cheer = 0.6;
    } else {
      game.audio.play('se_tap', 0.4);
      game.fx.popup('+' + pts, CX, y - 90, { color: WT, size: 40 });
    }
    game.fx.popup('あと' + mm + 'mm', CX, y - 150, { color: col, size: 40 });
    if (w.streak >= 2) game.fx.popup('x' + w.streak, CX + 200, y - 40, { color: MG, size: 46 });
    if (w.done.length === 4) {
      game.fx.popup('4 / ' + PASSES, W / 2, H * 0.3, { color: CY, size: 64 });
      game.audio.play('se_milestone', 0.5);
    }
  }

  function touch(gap) {
    w.phase = 'stop';
    w.stopT = 0.45;
    w.failMm = Math.max(1, Math.round(-gap * 10));
    w.streak = 0;
    game.fx.flash('#ffffff', 0.12);
    game.audio.play('se_break', 0.5);
  }

  function nextPass() {
    if (w.pass + 1 >= PASSES) {
      w.phase = 'party';
      w.partyT = 1.0;
      w.won = true;
      w.gx = W * 0.3; w.h = MAX_H; w.target = MAX_H;
      game.fx.burst(W / 2, cmY(90), { color: YL, count: 34, speed: 520 });
      game.fx.burst(CX, cmY(110), { color: MG, count: 24, speed: 420 });
      game.audio.play('se_powerup', 0.5);
      return;
    }
    w.pass++;
    w.t = 0; w.gx = X0; w.minGap = 999; w.inWin = false; w.crossed = false; w.warned = false;
    game.audio.tone(330 - w.pass * 20, 0.09, { wave: 'square', volume: 0.06, slide: -80 });
  }

  function advance(dt) {
    w.clock -= dt;
    w.t += dt;
    if (w.cheer > 0) w.cheer -= dt;
    if (w.knobFlash > 0) w.knobFlash -= dt;
    w.h += (w.target - w.h) * Math.min(1, dt * 9);
    w.gx = X0 + (X1 - X0) * (w.t / PASS_T);
    if (NOTCH[w.pass] && !w.warned && w.t >= NOTCH_T - WARN_T) {
      w.warned = true;
      game.audio.tone(880, 0.07, { wave: 'square', volume: 0.07 });
      game.audio.tone(660, 0.07, { wave: 'square', volume: 0.06 });
    }
    var cord = cordAt(w.pass, w.t);
    var inWin = Math.abs(headX(w.gx, w.h) - CX) <= CORD_HALF;
    if (inWin && !w.crossed) {
      var gap = cord - w.h;
      if (gap < w.minGap) w.minGap = gap;
      if (gap < 0) { touch(gap); return; }
      w.inWin = true;
    } else if (w.inWin && !w.crossed) {
      grade();
    }
    if (w.t >= PASS_T) nextPass();
  }

  function settle() {
    var stats = { passes: w.done.length, perfect: w.perfects, minGapMm: w.bestGap === 999 ? 0 : w.bestGap };
    MODE = 'RESULT';
    resultT = 0;
    if (w.won) {
      game.audio.play('se_success', 0.6);
      game.end.success(w.score, stats);
    } else {
      game.audio.play('se_failure', 0.6);
      game.end.failure(stats);
    }
  }

  function stepPlay(dt) {
    if (w.phase === 'ready') {
      w.readyT -= dt;
      if (w.readyT <= 0) { w.phase = 'run'; game.audio.tone(990, 0.1, { wave: 'square', volume: 0.07 }); }
    } else if (w.phase === 'run') {
      advance(dt);
      if (w.phase === 'run' && w.clock <= 0) { w.clock = 0; touch(-0.1); }
    } else if (w.phase === 'stop') {
      w.stopT -= dt;
      if (w.stopT <= 0) {
        w.phase = 'fall';
        w.fallT = 0.7;
        game.feedback.bad(CX, cmY(cordAt(w.pass, w.t)) - 40, { text: 'MISS', size: 60 });
      }
    } else if (w.phase === 'fall') {
      w.fallT -= dt;
      w.h += (MIN_H - 20 - w.h) * Math.min(1, dt * 6);
      if (w.fallT <= 0) { w.phase = 'over'; if (MODE === 'PLAYING') settle(); }
    } else if (w.phase === 'party') {
      w.partyT -= dt;
      w.cheer = 0.3;
      if (Math.floor(w.partyT * 10) % 3 === 0) game.fx.burst(game.random(200, 880), game.random(H * 0.3, H * 0.55), { color: [YL, CY, MG][Math.floor(game.random(0, 3))], count: 6, speed: 300 });
      if (w.partyT <= 0) { w.phase = 'over'; if (MODE === 'PLAYING') settle(); }
    }
  }

  // ── 描画 ───────────────────────────────────────────
  function frame(x, y, ww, hh, col) {
    game.draw.rect(x, y, ww, hh, BK, 0.85);
    game.draw.line(x, y, x + ww, y, col, 2);
    game.draw.line(x, y + hh, x + ww, y + hh, col, 2);
    game.draw.line(x, y, x, y + hh, col, 2);
    game.draw.line(x + ww, y, x + ww, y + hh, col, 2);
    game.draw.line(x + 6, y + 6, x + ww - 6, y + 6, col, 1);
    game.draw.line(x + 6, y + hh - 6, x + ww - 6, y + hh - 6, col, 1);
  }

  function label(s, x, y, size, color, align) {
    game.draw.text(s, x + 3, y + 3, { size: size, color: BL, bold: true, align: align || 'center', font: 'monospace' });
    game.draw.text(s, x, y, { size: size, color: color, bold: true, align: align || 'center', font: 'monospace' });
  }

  function drawGym() {
    var t = game.time.elapsed;
    game.draw.gradient(0, FLOOR_Y, [[0, STYLE.bg[0]], [1, STYLE.bg[1]]]);
    // 窓枠と肋木(細線)
    for (var i = 0; i < 4; i++) {
      var wx = 90 + i * 250;
      game.draw.rect(wx, H * 0.16, 170, 150, BL, 0.5);
      game.draw.line(wx, H * 0.16, wx + 170, H * 0.16, CY, 2);
      game.draw.line(wx, H * 0.16 + 150, wx + 170, H * 0.16 + 150, CY, 2);
      game.draw.line(wx + 85, H * 0.16, wx + 85, H * 0.16 + 150, CY, 1);
      game.draw.line(wx, H * 0.16 + 75, wx + 170, H * 0.16 + 75, CY, 1);
    }
    for (var b = 0; b < 6; b++) {
      var bx = 40 + b * 34;
      game.draw.line(bx, H * 0.33, bx, FLOOR_Y, WT, 2);
    }
    for (var r = 0; r < 12; r++) game.draw.line(40, H * 0.33 + r * 46, 40 + 5 * 34, H * 0.33 + r * 46, WT, 1);
    // 床(市松ディザ)
    for (var tx = 0; tx < W; tx += 64) for (var ty = FLOOR_Y; ty < H * 0.74; ty += 32) game.draw.sprite(DITHER, DITHER_PAL, tx, ty, 4, { anchor: 'topleft' });
    game.draw.line(0, FLOOR_Y, W, FLOOR_Y, WT, 3);
    for (var k = 0; k < 6; k++) game.draw.line(0, FLOOR_Y + 36 + k * 44, W, FLOOR_Y + 36 + k * 44, BK, 1);
    // 床のテープ線
    game.draw.line(CX, FLOOR_Y + 8, CX, H * 0.74, WT, 2);
    game.draw.rect(0, H * 0.74, W, H * 0.26, BK);
    // 天井の照明のまたたき
    for (var l = 0; l < 3; l++) game.draw.circle(220 + l * 320, H * 0.135, 16, (Math.floor(t * 3 + l) % 4 === 0) ? YL : WT, 0.9);
  }

  function drawSenior(x, dir, pal, cord, hot) {
    var k = clamp((cord - 60) / 60, 0, 1);
    var hip = lerp(45, 90, k), sh = lerp(95, 140, k), hd = lerp(110, 158, k);
    var bob = w.cheer > 0 ? Math.sin(game.time.elapsed * 30) * 6 : Math.sin(game.time.elapsed * 2 + x) * 2;
    var hy = cmY(hip) + bob, sy = cmY(sh) + bob;
    // 脚
    game.draw.line(x - 14, FLOOR_Y, x - 4, hy, pal.k, 10);
    game.draw.line(x + 14, FLOOR_Y, x + 4, hy, pal.k, 10);
    // 胴
    game.draw.line(x, hy, x, sy, pal.k, 22);
    // 腕 → 紐の端
    var hx = CX + dir * CORD_HALF;
    var hcol = hot && Math.floor(game.time.elapsed * 14) % 2 === 0 ? RD : WT;
    game.draw.line(x, sy + 8, hx, cmY(cord), WT, 6);
    game.draw.circle(hx, cmY(cord), 9, hcol);
    var face = w.cheer > 0 ? SEN_A : (Math.floor(game.time.elapsed * 1.5 + x) % 4 === 0 ? SEN_B : SEN_A);
    game.draw.sprite(face, pal, x, cmY(hd) + bob, 9, { anchor: 'center', flipX: dir > 0 });
  }

  function drawCord(cord, hl) {
    var y = cmY(cord);
    var sag = Math.sin(game.time.elapsed * 7) * 2;
    if (hl) {
      game.draw.line(CX - CORD_HALF - 20, y, CX + CORD_HALF + 20, y + sag, WT, 14);
      game.draw.circle(CX, y, 36, WT, 0.35);
    } else {
      game.draw.line(CX - CORD_HALF, y, CX + CORD_HALF, y + sag, RD, 6);
      game.draw.line(CX - CORD_HALF, y - 3, CX + CORD_HALF, y - 3 + sag, WT, 1);
    }
    // 高さの物差し(細い破線)
    for (var x = 220; x < CX - CORD_HALF - 10; x += 26) game.draw.line(x, y, x + 12, y, RD, 1);
  }

  function drawGymnast(gx, h, hl) {
    var s = sOf(h);
    var fx = gx + 70 * (1 - s), kx = gx + 45 * (1 - s), ky = lerp(38, 45, s);
    var hipY = lerp(30, 85, s);
    var chx = lerp(gx - 40, gx, s), chy = lerp(42, 120, s);
    var hdx = headX(gx, h), hpx = hl ? 7 : 5, hdyPx = cmY(h) + 4 * hpx;
    var walk = Math.sin(game.time.elapsed * 14) * 10;
    // リボン
    var rx = lerp(chx - 30, gx - 30, s), ry = cmY(lerp(20, 100, s));
    var px = rx, py = ry;
    for (var i = 1; i <= 8; i++) {
      var nx = rx - i * 26, ny = ry + Math.sin(game.time.elapsed * 9 - i * 0.8) * (10 + i * 3);
      game.draw.line(px, py, nx, ny, CY, 5);
      px = nx; py = ny;
    }
    game.draw.line(chx, cmY(chy), rx, ry, WT, 6);
    // 脚・胴
    game.draw.line(fx + walk * (1 - s), FLOOR_Y, kx, cmY(ky), MG, 14);
    game.draw.line(fx - 22 - walk * (1 - s), FLOOR_Y, kx - 10, cmY(ky + 2), MG, 14);
    game.draw.line(kx, cmY(ky), gx, cmY(hipY), MG, 16);
    game.draw.line(gx, cmY(hipY), chx, cmY(chy), MG, 22);
    game.draw.line(chx, cmY(chy), hdx, hdyPx, WT, 10);
    game.draw.circle(fx + walk * (1 - s), FLOOR_Y - 4, 8, WT);
    var art = Math.floor(game.time.elapsed * 2.5) % 5 === 0 ? HEAD_B : HEAD_A;
    game.draw.sprite(art, hl ? HEAD_HL : HEAD_PAL, hdx, hdyPx, hpx, { anchor: 'center', flipX: s < 0.5 });
    if (hl) game.draw.circle(hdx, cmY(h), 30, WT, 0.4);
  }

  function drawZoom(cord) {
    // 拡大窓: 紐と顔のすき間を 4 倍で見せる
    var x = 40, y = H * 0.135, ww = 380, hh = 220;
    frame(x, y, ww, hh, CY);
    var cyM = y + hh * 0.42;
    var gap = cord - w.h;
    var gpx = clamp(gap * PXCM * 4, -60, 120);
    game.draw.line(x + 30, cyM, x + ww - 30, cyM, RD, 8);
    var fy = cyM + gpx;
    game.draw.circle(x + ww / 2, fy + 60, 60, WT, 0.95);
    game.draw.rect(x + 14, y + hh - 20, ww - 28, 12, BK);
    for (var r = 0; r < 9; r++) game.draw.line(x + 24, cyM + r * 16, x + 40, cyM + r * 16, YL, 1);
    var mm = Math.round(gap * 10);
    var col = mm < 0 ? RD : mm <= 20 ? YL : mm <= 50 ? CY : GR;
    label(mm + 'mm', x + ww - 30, y + 40, 34, col, 'right');
  }

  function drawSlider() {
    frame(SL_X - 170, SL_TOP - 40, 340, SL_BOT - SL_TOP + 80, WT);
    game.draw.line(SL_X, SL_TOP, SL_X, SL_BOT, WT, 4);
    for (var cm = 50; cm <= 150; cm += 10) {
      var ty = SL_TOP + (MAX_H - cm) * DRAG_PX;
      game.draw.line(SL_X - 40, ty, SL_X - 16, ty, CY, 2);
      if (cm % 50 === 0) label(String(cm), SL_X - 60, ty, 24, CY, 'right');
    }
    var cord = cordAt(w.pass, w.t);
    var cy = SL_TOP + (MAX_H - cord) * DRAG_PX;
    game.draw.line(SL_X - 120, cy, SL_X + 120, cy, RD, 5);
    var ky = SL_TOP + (MAX_H - w.target) * DRAG_PX;
    var kc = w.dragging || w.knobFlash > 0 ? YL : WT;
    game.draw.rect(SL_X - 60, ky - 14, 120, 28, kc);
    game.draw.rect(SL_X - 52, ky - 6, 104, 12, MG);
    game.draw.sprite(DOT_ICON, { m: MG }, SL_X + 100, ky, 8, { anchor: 'center' });
  }

  function drawStage(hlFail) {
    drawGym();
    var cord = cordAt(w.pass, Math.max(0, w.t));
    var hot = NOTCH[w.pass] && w.t >= NOTCH_T - WARN_T && w.t < NOTCH_T + 0.15;
    drawSenior(CX - 150, -1, SEN_PAL_L, cord, hot);
    drawSenior(CX + 150, 1, SEN_PAL_R, cord, hot);
    if (hot && Math.floor(game.time.elapsed * 12) % 2 === 0) game.draw.sprite(WARN_ICON, { r: RD }, CX, cmY(cord) - 70, 10, { anchor: 'center' });
    drawCord(cord, hlFail);
    if (w.phase === 'run' || w.phase === 'stop' || w.phase === 'fall' || w.phase === 'ready' || w.phase === 'party' || w.phase === 'over') drawGymnast(w.gx, w.h, hlFail);
    drawZoom(cord);
    drawSlider();
    scanlines();
  }

  function scanlines() {
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, BK, 0.14);
  }

  function drawHud() {
    frame(20, 16, W - 40, 190, WT);
    label('SCORE ' + ('00000' + w.score).slice(-5), 50, 70, 46, YL, 'left');
    label(w.done.length + ' / ' + PASSES, W - 50, 70, 46, WT, 'right');
    for (var i = 0; i < PASSES; i++) {
      var ix = W - 470 + i * 62, col = i < w.done.length ? (w.done[i] === 3 ? YL : w.done[i] === 2 ? CY : w.done[i] === 1 ? GR : WT) : '#444444';
      game.draw.rect(ix, 120, 44, 26, col);
    }
    var timeBar = Math.max(0, w.clock / TIME_LIMIT);
    game.draw.rect(50, 170, (W - 100), 14, BL);
    game.draw.rect(50, 170, (W - 100) * timeBar, 14, timeBar < 0.2 ? RD : CY);
  }

  // ── ATTRACT(実ロジック+ボット) ─────────────────────
  var demo = { t: 0, gy: SL_TOP, press: false };
  function runDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 5.4;
    if (cyc < dt || demo.t <= dt) {
      w = fresh();
      w.phase = 'run';
      w.pass = 1;
      w.h = cordAt(1, 0) + 10;
      w.target = w.h;
    }
    if (w.phase === 'run') {
      // 1回目は紐の動きを先読みして寄せる(成功)、2回目は予告を見落として一段下げに遅れる(失敗)
      var want = w.pass === 1 ? cordAt(1, 1.22) - 1.0 : cordAt(w.pass, Math.min(w.t, 0.5)) - 1.5;
      w.target += (want - w.target) * Math.min(1, dt * 6);
      demo.press = true;
    } else demo.press = false;
    stepPlay(dt);
    demo.gy = SL_TOP + (MAX_H - w.target) * DRAG_PX;
  }

  function begin() {
    w = fresh();
    MODE = 'PLAYING';
    game.audio.play('se_coin', 0.5);
  }

  game.onTap(function (x, y) {
    if (MODE === 'ATTRACT') { begin(); return; }
    if (MODE === 'RESULT') { game.audio.play('se_tap', 0.3); MODE = 'ATTRACT'; w = fresh(); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (MODE !== 'PLAYING' || !w) return;
    if (w.phase !== 'run' && w.phase !== 'ready') return;
    w.dragging = true;
    w.dragY = y;
    w.dragH = w.target;
    w.knobFlash = 0.15;
    game.audio.play('se_tap', 0.25);
  });
  game.onMove(function (x, y) {
    if (MODE !== 'PLAYING' || !w || !w.dragging) return;
    if (w.phase !== 'run' && w.phase !== 'ready') return;
    var nt = clamp(w.dragH + (w.dragY - y) / DRAG_PX, MIN_H, MAX_H);
    if (Math.floor(nt / 10) !== Math.floor(w.target / 10)) game.audio.tone(440 + nt * 3, 0.03, { wave: 'square', volume: 0.03 });
    w.target = nt;
  });
  game.onRelease(function () {
    if (!w || !w.dragging) return;
    w.dragging = false;
    if (MODE === 'PLAYING') game.audio.tone(520, 0.04, { wave: 'triangle', volume: 0.04 });
  });

  game.onUpdate(function (dt) {
    if (!w) w = fresh();
    if (MODE === 'ATTRACT') {
      runDemo(dt);
      drawStage(w.phase === 'stop');
      game.draw.hand(SL_X + 40, demo.gy, { press: demo.press, scale: 14 });
      frame(60, 16, W - 120, 200, YL);
      label(TITLE, W / 2, 95, 92, YL);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 175, 34, WT);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.965, 40, YL);
      else label('TAP TO START', W / 2, H * 0.965, 36, WT);
      return;
    }
    if (MODE === 'RESULT') {
      resultT += dt;
      if (w.phase === 'fall') w.h += (MIN_H - 20 - w.h) * Math.min(1, dt * 6);
      drawStage(false);
      frame(90, H * 0.28, W - 180, H * 0.3, w.won ? YL : RD);
      label(w.won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.33, 86, w.won ? YL : RD);
      label('SCORE ' + w.score, W / 2, H * 0.4, 52, WT);
      label('PERFECT ' + w.perfects + '   ' + w.done.length + ' / ' + PASSES, W / 2, H * 0.45, 36, CY);
      if (!w.won) label('あと' + w.failMm + 'mm', W / 2, H * 0.5, 50, YL);
      else if (w.score > game.best) label('NEW RECORD', W / 2, H * 0.5, 50, YL);
      else label('BEST ' + game.best + '   ' + (w.bestGap === 999 ? 0 : w.bestGap) + 'mm', W / 2, H * 0.5, 40, WT);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.965, 34, WT);
      if (resultT > 9) { MODE = 'ATTRACT'; w = fresh(); demo.t = 0; }
      return;
    }
    stepPlay(dt);
    drawStage(w.phase === 'stop');
    drawHud();
    if (w.phase === 'ready') label(w.readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.45, 96, YL);
  });

  game.onStart(function () {
    game.audio.melody([
      ['C5', 0.5], ['E5', 0.25], ['G5', 0.25], ['A5', 0.5], ['G5', 0.5],
      ['F5', 0.25], ['E5', 0.25], ['D5', 0.5], ['G4', 0.5], ['R', 0.25],
      ['E5', 0.25], ['F5', 0.25], ['G5', 0.25], ['C6', 0.75], ['B5', 0.25], ['G5', 1],
    ], { tempo: 128, wave: 'square', volume: 0.045, loop: true, bass: [['C3', 1], ['A2', 1], ['F2', 1], ['G2', 1]] });
    MODE = 'ATTRACT';
    w = fresh();
    demo.t = 0;
  });
})(game);
