// J-N6434-0006v2-sunny-courtyard-bocce.js
// ひだまり寄せ玉 — 入居者のおじいさんと交互に木の球を1球ずつ転がし、白い目標球に一番近い球を最後に自分の球にする
// 操作: 1回目のタップで転がす向き(タップした地点へ向く)を決め、2回目のタップで前後に伸び縮みする「止まる位置の輪」を止めて転がす。輪の手前に球があれば当たってはじき出す。各タップは2.5秒で自動で決まる(社内メモ。画面には出さない)
// 終わり: 6球(各3球、おじいさんが先手)を投げ終えた時(またはTIME UP)に一番近い球が自分のならCLEAR、おじいさんのならGAME OVER
// @mechanic: turn_attack
// @theme: courtyard_bocce_with_grandpa
// 世界観: 介護施設の日だまりの中庭で、新人の介護職員が入居者のおじいさんと交互に木の球を転がし、白い目標球への寄せ合いをする。おじいさんは目標球の脇へ左右交互に寄せ、こちらの球が一番近くて正面から見えていれば当てて入れ替える名人なので、目標球や球の陰に隠して寄せる
// 残るもの: 正誤(CLEAR/GAME OVER) + 相手より近い球の数・一番近い距離・はじき出した数のスコア
// スタイル: 8bit HANDHELD
// @art-direction: stone

(function (game) {
  var STYLE = { bg: ['#9bbc0f', '#8bac0f'], main: ['#0f380f', '#306230', '#8bac0f'], accent: ['#9bbc0f', '#306230'] };
  var W = game.canvas.width;
  var H = game.canvas.height;
  // 8bit HANDHELD: 4階調の黄緑だけ。動く球には残像、画面には液晶の枠
  var G0 = '#0f380f', G1 = '#306230', G2 = '#8bac0f', G3 = '#9bbc0f';
  var TONE = { a: G0, b: G1, c: G2, d: G3 };

  var GAME_TITLE = 'HIDAMARI ROLL';
  var TIME_LIMIT = 24;
  var BALLS = 3;
  var STAGE_T = 2.5;
  var WIND_T = 0.7;
  var BR = 34, JR = 24;
  var DECEL = 820;
  var CX0 = 110, CX1 = W - 110, CY0 = 380, CY1 = 1462;
  var OX = W / 2, OY = Math.round(H * 0.74);
  var D_MIN = 500, D_MAX = 920, POW_PER = 2.8;
  var G_POINT = 100;
  var JXS = [0, -95, 85];
  var ORDER = [2, 1, 2, 1, 2, 1];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var demoMode = true;
  var layoutNo = 0;
  var balls, jack, trails, sub, subT, throwIdx, thrower, thrown, aimA, powClock, plan, gSide;
  var hitStop, stopBall, pendingBad, gHitDone, pHitDone, knocks, settleT;
  var timeLeft, phase, ready, endStop, outro, ok, timeUpEnd, finalScore, leadShown, twoShown, moodG, moodP, moodT, jackBump;

  var GRANDPA = {
    idle: ['...aaaaaa...', '..aaaaaaaaa.', '...dddddd...', '..dbaddabd..', '...dddddd...', '...dbbbbd...', '....dddd....', '..bbbbbbbb..', '.bbbcbbcbbb.', '.bbbcbbcbbb.', 'dbbbbbbbbbbd', '..aaaaaaaa..', '..aaa..aaa..', '..aaa..aaa..', '.aaaa..aaaa.'],
    idle2: ['...aaaaaa...', '..aaaaaaaaa.', '...dddddd...', '..dbaddabd..', '...dddddd...', '...dbbbbd...', '....dddd....', '..bbbbbbbb..', '.bbbcbbcbbb.', 'dbbbcbbcbbbd', '.bbbbbbbbbb.', '..aaaaaaaa..', '..aaa..aaa..', '..aaa..aaa..', '.aaaa..aaaa.'],
    throw: ['...aaaaaa...', '..aaaaaaaaa.', '...dddddd...', '..dbaddabd..', '...dddddd...', '...dbbbbd...', '....dddd....', 'dd.bbbbbbbb.', '.dbbcbbcbbb.', '..bbcbbcbbb.', '..bbbbbbbbbd', '..aaaaaaaa..', '.aaa....aaa.', '.aaa....aaa.', 'aaaa....aaaa'],
    clap: ['...aaaaaa...', '..aaaaaaaaa.', '...dddddd...', '..dbaddabd..', '...dddddd...', '...dbaabd...', '....dddd....', '..bbbddbbb..', '.bbbcddcbbb.', '.bbbcbbcbbb.', '.bbbbbbbbbb.', '..aaaaaaaa..', '..aaa..aaa..', '..aaa..aaa..', '.aaaa..aaaa.'],
    laugh: ['...aaaaaa...', '..aaaaaaaaa.', '...dddddd...', '..dbbddbbd..', '...dddddd...', '...dbaabd...', '....dddd....', '..bbbbbbbb..', '.bbbcbbcbbb.', 'dbbbcbbcbbbd', '.bbbbbbbbbb.', '..aaaaaaaa..', '..aaa..aaa..', '..aaa..aaa..', '.aaaa..aaaa.']
  };
  var CARER = {
    idle: ['...aaaaaa...', '..aaaaaaaa..', '..adddddda..', '..ddaddadd..', '..dddddddd..', '...ddbbdd...', '..cccccccc..', '.cbbbbbbbbc.', 'dcbbbbbbbbcd', '..bbbbbbbb..', '..bbbbbbbb..', '..aaa..aaa..', '..aaa..aaa..', '.aaaa..aaaa.'],
    idle2: ['...aaaaaa...', '..aaaaaaaa..', '..adddddda..', '..ddaddadd..', '..dddddddd..', '...ddbbdd...', '..cccccccc..', 'dcbbbbbbbbcd', '.cbbbbbbbbc.', '..bbbbbbbb..', '..bbbbbbbb..', '..aaa..aaa..', '..aaa..aaa..', '.aaaa..aaaa.'],
    throw: ['...aaaaaa...', '..aaaaaaaa..', '..adddddda..', '..ddaddadd..', '..dddddddd..', '...ddbbdd...', '..cccccccc.d', '.cbbbbbbbbd.', '.cbbbbbbbb..', '..bbbbbbbb..', '..bbbbbbbb..', '.aaa....aaa.', '.aaa....aaa.', 'aaaa....aaaa'],
    cheer: ['d..aaaaaa..d', 'd.aaaaaaaa.d', 'c.adddddda.c', '.cddaddaddc.', '..dddddddd..', '...dbbbbd...', '..cccccccc..', '..bbbbbbbb..', '..bbbbbbbb..', '..bbbbbbbb..', '..bbbbbbbb..', '..aaa..aaa..', '..aaa..aaa..', '.aaaa..aaaa.'],
    droop: ['...aaaaaa...', '..aaaaaaaa..', '..adddddda..', '..dbddddbd..', '..dddddddd..', '...ddaadd...', '..cccccccc..', '.cbbbbbbbbc.', '.cbbbbbbbbc.', 'd.bbbbbbbb.d', '..bbbbbbbb..', '..aaa..aaa..', '..aaa..aaa..', '.aaaa..aaaa.']
  };
  var SUN = ['..dd..', '.dddd.', 'dddddd', 'dddddd', '.dddd.', '..dd..'];

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 3, { size: sz, color: col === G0 ? G2 : G0, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function sfx(id, v) { if (!demoMode) game.audio.play(id, v); }
  function beep(n, d, o) { if (!demoMode) game.audio.tone(n, d, o); }

  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function bestOf(who) {
    var d = 1e9;
    for (var i = 0; i < balls.length; i++) if (!balls[i].dead && balls[i].who === who) d = Math.min(d, dist(balls[i], jack));
    return d;
  }
  function closest() {
    var best = null, bd = 1e9;
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      if (b.dead) continue;
      var d = dist(b, jack);
      if (d < bd) { bd = d; best = b; }
    }
    return best ? { b: best, d: bd } : null;
  }
  function points() {
    var g = bestOf(2), n = 0;
    for (var i = 0; i < balls.length; i++) if (!balls[i].dead && balls[i].who === 1 && dist(balls[i], jack) < g) n++;
    return n;
  }
  function thrownBy(who) { var n = 0; for (var i = 0; i < balls.length; i++) if (balls[i].who === who) n++; return n; }
  function ringD() { return D_MIN + (D_MAX - D_MIN) * (0.5 - 0.5 * Math.cos(Math.PI * 2 * powClock / POW_PER)); }
  function aimTo(x, y) { var dy = Math.max(120, OY - y); return Math.max(-0.5, Math.min(0.5, Math.atan2(x - OX, dy))); }
  function angTo(x, y) { return Math.atan2(x - OX, OY - y); }

  // 投げ口からその地点まで、ほかの球や目標球にぶつからずに転がせるか
  function clearLine(tx, ty, ignore) {
    var dx = tx - OX, dy = ty - OY, L = Math.sqrt(dx * dx + dy * dy);
    var ux = dx / L, uy = dy / L;
    var obs = [{ x: jack.x, y: jack.y, r: JR }];
    for (var i = 0; i < balls.length; i++) if (!balls[i].dead && balls[i] !== ignore) obs.push({ x: balls[i].x, y: balls[i].y, r: BR });
    for (var k = 0; k < obs.length; k++) {
      var px = obs[k].x - OX, py = obs[k].y - OY;
      var along = px * ux + py * uy;
      if (along < 0 || along > L - 6) continue;
      if (Math.abs(px * uy - py * ux) < BR + obs[k].r - 4) return false;
    }
    return true;
  }
  function occupied(s) {
    if (dist(s, jack) < BR + JR) return true;
    for (var i = 0; i < balls.length; i++) if (!balls[i].dead && dist(balls[i], s) < BR * 2) return true;
    return false;
  }
  function jackAxes() {
    var ux = jack.x - OX, uy = jack.y - OY, L = Math.sqrt(ux * ux + uy * uy);
    ux /= L; uy /= L;
    return { ux: ux, uy: uy, px: -uy, py: ux };
  }

  // おじいさんの一投: 一番近いのがこちらの球で正面から見えていれば当てる。それ以外は目標球の脇へ左右交互に寄せる
  function gPlan() {
    var cl = closest();
    if (cl && cl.b.who === 1 && clearLine(cl.b.x, cl.b.y, cl.b)) {
      return { a: angTo(cl.b.x, cl.b.y), d: dist(cl.b, { x: OX, y: OY }) + 240, target: cl.b, tx: cl.b.x, ty: cl.b.y };
    }
    var A = jackAxes();
    var side = gSide;
    var spots = [
      { x: jack.x + A.px * G_POINT * side, y: jack.y + A.py * G_POINT * side },
      { x: jack.x - A.px * G_POINT * side, y: jack.y - A.py * G_POINT * side },
      { x: jack.x - A.ux * G_POINT, y: jack.y - A.uy * G_POINT },
      { x: jack.x + A.ux * G_POINT, y: jack.y + A.uy * G_POINT }
    ];
    gSide = -gSide;
    for (var i = 0; i < spots.length; i++) {
      var s = spots[i];
      if (clearLine(s.x, s.y, null) && !occupied(s)) return { a: angTo(s.x, s.y), d: dist(s, { x: OX, y: OY }), target: null, tx: s.x, ty: s.y };
    }
    return { a: angTo(spots[0].x, spots[0].y), d: dist(spots[0], { x: OX, y: OY }), target: null, tx: spots[0].x, ty: spots[0].y };
  }

  function initGame() {
    balls = []; trails = [];
    jack = { x: OX + JXS[layoutNo % JXS.length], y: 690 };
    throwIdx = 0; thrown = null; knocks = 0; hitStop = 0; stopBall = null; pendingBad = false; gHitDone = false; pHitDone = false;
    phase = 'ready'; ready = 0.8; timeLeft = TIME_LIMIT; endStop = 0; outro = 0; ok = false; timeUpEnd = false; finalScore = 0;
    leadShown = false; twoShown = false; moodG = 'idle'; moodP = 'idle'; moodT = 0; jackBump = 0;
    aimA = 0; powClock = 0; settleT = 0; gSide = -1;
    nextTurn();
  }

  function nextTurn() {
    thrower = ORDER[throwIdx];
    if (thrower === 2) {
      plan = gPlan(); sub = 'gWind'; subT = WIND_T;
      if (plan.target) beep('E3', 0.18, { wave: 'square', volume: 0.06, slide: -40 });
      else beep('G4', 0.06, { wave: 'triangle', volume: 0.05 });
    } else {
      sub = 'pAim'; subT = STAGE_T; aimA = 0;
    }
  }

  function launch(who, a, d) {
    var sp = Math.sqrt(2 * DECEL * d);
    thrown = { x: OX, y: OY, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, who: who, dead: false };
    balls.push(thrown);
    sub = 'roll'; settleT = 0.35; gHitDone = false; pHitDone = false;
    sfx('se_jump', 0.35);
  }

  function release() {
    moodP = 'throw'; moodT = 0.5;
    launch(1, aimA, ringD());
  }

  function onHit(a, b) {
    if (sub !== 'roll') return;
    if (thrower === 2 && !gHitDone && (a.who === 1 || b.who === 1)) {
      gHitDone = true;
      stopBall = a.who === 1 ? a : b;
      hitStop = 0.4; pendingBad = true;
      beep('C3', 0.2, { wave: 'square', volume: 0.06, slide: -50 });
      moodP = 'droop'; moodG = 'throw'; moodT = 0.9;
    } else if (thrower === 1 && !pHitDone && (a.who === 2 || b.who === 2)) {
      pHitDone = true; knocks++;
      var gb = a.who === 2 ? a : b;
      sfx('se_break', 0.4);
      if (demoMode) game.fx.burst(gb.x, gb.y, { color: G0, count: 8, speed: 200 });
      else game.feedback.good(gb.x, gb.y - 50, { text: 'GOOD', color: G0, count: 10 });
      moodG = 'laugh'; moodT = 0.8;
    }
  }

  function physics(dt) {
    var steps = 4, h = dt / steps;
    for (var s = 0; s < steps; s++) {
      if (hitStop > 0) return;
      for (var i = 0; i < balls.length; i++) {
        var b = balls[i];
        if (b.dead || (b.vx === 0 && b.vy === 0)) continue;
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        var ns = Math.max(0, sp - DECEL * h);
        if (ns <= 0) { b.vx = 0; b.vy = 0; continue; }
        b.vx *= ns / sp; b.vy *= ns / sp;
        b.x += b.vx * h; b.y += b.vy * h;
        if (b.x < CX0 + BR) { b.x = CX0 + BR; b.vx = Math.abs(b.vx) * 0.5; }
        if (b.x > CX1 - BR) { b.x = CX1 - BR; b.vx = -Math.abs(b.vx) * 0.5; }
        if (b.y > CY1 - BR) { b.y = CY1 - BR; b.vy = -Math.abs(b.vy) * 0.5; }
        if (b.y < CY0 + BR) { b.y = CY0 + BR - 6; b.vx = 0; b.vy = 0; b.dead = true; game.fx.burst(b.x, b.y, { color: G1, count: 6, speed: 120 }); }
      }
      for (var j = 0; j < balls.length; j++) {
        var c = balls[j];
        if (c.dead) continue;
        var dj = dist(c, jack);
        if (dj < BR + JR && dj > 0) {
          var nx = (c.x - jack.x) / dj, ny = (c.y - jack.y) / dj;
          c.x = jack.x + nx * (BR + JR); c.y = jack.y + ny * (BR + JR);
          var vn = c.vx * nx + c.vy * ny;
          if (vn < 0) { c.vx -= 1.6 * vn * nx; c.vy -= 1.6 * vn * ny; jackBump = 0.2; beep('A5', 0.04, { wave: 'square', volume: 0.04 }); }
        }
      }
      for (var p = 0; p < balls.length; p++) for (var q = p + 1; q < balls.length; q++) {
        var A = balls[p], B = balls[q];
        if (A.dead || B.dead) continue;
        var d = dist(A, B);
        if (d >= BR * 2 || d <= 0) continue;
        var mx = (B.x - A.x) / d, my = (B.y - A.y) / d, ov = (BR * 2 - d) / 2;
        A.x -= mx * ov; A.y -= my * ov; B.x += mx * ov; B.y += my * ov;
        var rel = (A.vx - B.vx) * mx + (A.vy - B.vy) * my;
        if (rel > 0) {
          var imp = rel * 0.95;
          A.vx -= imp * mx; A.vy -= imp * my; B.vx += imp * mx; B.vy += imp * my;
          beep('C5', 0.05, { wave: 'square', volume: 0.05 });
          onHit(A, B);
        }
      }
    }
  }

  function afterThrow() {
    var cl = closest();
    if (thrower === 1 && thrown) {
      if (thrown.dead) {
        if (hitStop <= 0) { hitStop = 0.3; stopBall = thrown; pendingBad = true; }
        moodP = 'droop'; moodT = 0.8;
      } else if (cl && cl.b === thrown) {
        var d = dist(thrown, jack);
        if (demoMode) game.fx.burst(thrown.x, thrown.y, { color: G3, count: 12, speed: 220 });
        else game.feedback.good(thrown.x, thrown.y - 60, { text: d < 70 ? 'PERFECT' : 'NICE', color: G0, count: 14 });
        moodG = 'clap'; moodP = 'cheer'; moodT = 0.9;
        if (!leadShown && !demoMode) {
          leadShown = true;
          game.audio.play('se_milestone', 0.5);
          game.fx.popup(String(Math.round(d / 4)), jack.x, jack.y - 110, { color: G0, size: 64 });
        }
      } else sfx('se_tap', 0.3);
    }
    var pts = points();
    if (pts >= 2 && !twoShown && !demoMode) {
      twoShown = true;
      game.audio.play('se_milestone', 0.6);
      game.fx.popup('x' + pts, W / 2, CY0 + 70, { color: G0, size: 72 });
    }
    throwIdx++;
    if (throwIdx >= ORDER.length) { endRound(); return; }
    nextTurn();
  }

  function fireBad() {
    if (!stopBall) return;
    if (demoMode) { game.fx.flash(G0, 0.15); game.fx.burst(stopBall.x, stopBall.y, { color: G0, count: 10, speed: 220 }); }
    else game.feedback.bad(stopBall.x, stopBall.y - 40, { text: 'MISS', color: G0 });
    stopBall = null;
  }

  function endRound() {
    if (demoMode) { sub = 'done'; subT = 2.0; return; }
    finish(points() >= 1, false);
  }

  function score() {
    var pts = points(), bd = bestOf(1);
    return pts * 300 + Math.max(0, Math.round((160 - Math.min(160, bd)) * 2)) + knocks * 120 + Math.round(timeLeft * 10);
  }

  function finish(win, timeUp) {
    if (phase !== 'play') return;
    ok = win; timeUpEnd = timeUp; phase = 'stop'; endStop = 0.5; finalScore = ok ? score() : 0;
    game.audio.stopBgm();
    if (win) {
      game.fx.flash(G3, 0.3);
      game.audio.play('se_success', 0.6);
      game.feedback.good(jack.x, jack.y - 80, { text: 'CLEAR', color: G0, count: 26 });
      moodG = 'clap'; moodP = 'cheer'; moodT = 3;
    } else {
      game.feedback.bad(jack.x, jack.y - 80, { text: timeUp ? 'TIME UP' : 'MISS', color: G0 });
      game.audio.play('se_failure', 0.6);
      moodG = 'laugh'; moodP = 'droop'; moodT = 3;
    }
  }

  function stepTurn(dt) {
    for (var i = trails.length - 1; i >= 0; i--) { trails[i].a -= dt * 1.4; if (trails[i].a <= 0) trails.splice(i, 1); }
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0 && pendingBad) { pendingBad = false; fireBad(); }
      return;
    }
    if (moodT > 0) { moodT -= dt; if (moodT <= 0) { moodG = 'idle'; moodP = 'idle'; } }
    if (jackBump > 0) jackBump -= dt;
    if (sub === 'gWind') {
      subT -= dt;
      if (subT <= 0) { moodG = 'throw'; moodT = 0.5; launch(2, plan.a, plan.d); }
    } else if (sub === 'pAim') {
      subT -= dt;
      if (subT <= 0) { aimA = 0; sub = 'pPow'; powClock = 0; subT = STAGE_T; sfx('se_tap', 0.3); }
    } else if (sub === 'pPow') {
      powClock += dt; subT -= dt;
      if (subT <= 0) release();
    } else if (sub === 'roll') {
      physics(dt);
      if (hitStop > 0) return;
      var moving = false;
      for (var k = 0; k < balls.length; k++) {
        var b = balls[k];
        if (!b.dead && (b.vx !== 0 || b.vy !== 0)) { moving = true; if (trails.length < 60) trails.push({ x: b.x, y: b.y, who: b.who, a: 0.45 }); }
      }
      if (!moving) { settleT -= dt; if (settleT <= 0) afterThrow(); }
    }
  }

  function startBgm() {
    game.audio.melody([
      ['C5', 1], ['E5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 1],
      ['F5', 0.5], ['E5', 0.5], ['D5', 1], ['E5', 2],
      ['C5', 0.5], ['D5', 0.5], ['E5', 1], ['G4', 1], ['A4', 0.5], ['B4', 0.5],
      ['C5', 3], ['R', 1]
    ], { tempo: 96, wave: 'square', volume: 0.045, loop: true, bass: [['C3', 2], ['A2', 2], ['F2', 2], ['G2', 2]] });
  }

  // ── input ─────────────────────────────────────────────────────────
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; demoMode = false; layoutNo++; initGame(); startBgm();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; demoMode = true; initGame(); demo.t = 0; return; }
    if (phase !== 'play' || hitStop > 0) return;
    if (sub === 'pAim') {
      aimA = aimTo(x, y); sub = 'pPow'; powClock = 0; subT = STAGE_T;
      game.audio.play('se_tap', 0.4);
      game.fx.burst(x, y, { color: G0, count: 5, speed: 100 });
      return;
    }
    if (sub === 'pPow') { release(); return; }
    game.audio.tone('D3', 0.05, { wave: 'square', volume: 0.03 });
  });

  // ── demo(1球目は目標球の正面に寄せて当てられる。2球目からは空いている脇へ寄せる)──
  var demo = { t: 0, gx: W / 2, gy: H * 0.8, press: 0, k: 0, tgt: null, wait: 0.7 };
  function demoTarget() {
    var A = jackAxes();
    var cands = demo.k % 3 === 0
      ? [[0, -68]]
      : [[66, -12], [-66, -12], [0, -66], [70, 30], [-70, 30]];
    for (var i = 0; i < cands.length; i++) {
      var s = { x: jack.x + A.px * cands[i][0] + A.ux * cands[i][1], y: jack.y + A.py * cands[i][0] + A.uy * cands[i][1] };
      if ((clearLine(s.x, s.y, null) && !occupied(s)) || i === cands.length - 1) return s;
    }
    return { x: jack.x, y: jack.y + 70 };
  }
  function demoRestart() { layoutNo++; initGame(); phase = 'play'; demo.k = 0; demo.tgt = null; demo.wait = 0.7; }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 26;
    if (cyc < dt || demo.t <= dt) demoRestart();
    if (demo.press > 0) demo.press -= dt;
    if (sub === 'done') { subT -= dt; if (subT <= 0) demoRestart(); return; }
    if (hitStop <= 0 && sub === 'pAim') {
      subT = Math.max(subT, 1);
      if (!demo.tgt) demo.tgt = demoTarget();
      demo.gx += (demo.tgt.x - demo.gx) * Math.min(1, dt * 5);
      demo.gy += (demo.tgt.y + 10 - demo.gy) * Math.min(1, dt * 5);
      demo.wait -= dt;
      if (demo.wait <= 0) { aimA = aimTo(demo.tgt.x, demo.tgt.y); sub = 'pPow'; powClock = 0; subT = STAGE_T; demo.press = 0.25; }
    } else if (hitStop <= 0 && sub === 'pPow') {
      subT = Math.max(subT, 1);
      var want = dist(demo.tgt, { x: OX, y: OY });
      var rd = ringD();
      demo.gx += (OX + Math.sin(aimA) * rd - demo.gx) * Math.min(1, dt * 8);
      demo.gy += (OY - Math.cos(aimA) * rd + 10 - demo.gy) * Math.min(1, dt * 8);
      if (Math.abs(rd - want) < 9 || powClock > POW_PER * 1.6) { release(); demo.press = 0.25; demo.k++; demo.tgt = null; demo.wait = 0.7; }
    } else {
      demo.gx += (W * 0.32 - demo.gx) * Math.min(1, dt * 2);
      demo.gy += (H * 0.84 - demo.gy) * Math.min(1, dt * 2);
    }
    stepTurn(dt);
  }

  // ── drawing ───────────────────────────────────────────────────────
  function drawBall(b, scale, flash) {
    var r = BR * (scale || 1);
    if (flash) { game.draw.circle(b.x, b.y, r + 10, G0); game.draw.circle(b.x, b.y, r, G3); return; }
    if (b.dead) { game.draw.circle(b.x, b.y, r, G1, 0.5); return; }
    game.draw.circle(b.x + 5, b.y + 6, r, G1, 0.45);
    if (b.who === 1) {
      game.draw.circle(b.x, b.y, r, G0);
      game.draw.rect(b.x - 14, b.y - 18, 10, 10, G3);
    } else {
      game.draw.circle(b.x, b.y, r, G0);
      game.draw.circle(b.x, b.y, r - 6, G1);
      game.draw.rect(b.x - r + 8, b.y - 4, (r - 8) * 2, 8, G0);
      game.draw.rect(b.x - 4, b.y - r + 8, 8, (r - 8) * 2, G0);
    }
  }

  function drawField(t) {
    game.draw.gradient(0, H, [[0, G3], [0.6, G2], [1, G2]]);
    // 遠景: 施設の建物と木立(ゆっくり揺れる)
    game.draw.rect(60, 250, W - 120, 120, G2);
    game.draw.rect(40, 236, W - 80, 20, G1);
    for (var w = 0; w < 8; w++) {
      game.draw.rect(100 + w * 115, 280, 70, 50, G1);
      game.draw.rect(100 + w * 115, 280, 70, 12, G3, 0.6);
    }
    var sw = Math.sin(t * 0.7) * 8;
    for (var tr = 0; tr < 5; tr++) game.draw.circle(80 + tr * 230 + sw, 360, 54, G1);
    game.draw.sprite(SUN, TONE, W * 0.88, 300 + Math.sin(t) * 4, 12, { anchor: 'center' });
    // 中庭の芝(刈り目の縞)
    game.draw.rect(CX0, CY0, CX1 - CX0, CY1 - CY0, G2);
    for (var y = CY0; y < CY1; y += 120) game.draw.rect(CX0, y, CX1 - CX0, 60, G3, 0.35);
    // 日だまり(市松ディザ、ゆっくり移ろう)
    var drift = Math.sin(t * 0.25) * 60;
    for (var yy = CY0; yy < CY1; yy += 20) {
      var x0 = 280 + (yy - CY0) * 0.35 + drift;
      for (var xx = x0; xx < x0 + 240; xx += 20) {
        if (((Math.floor(xx / 20) + Math.floor(yy / 20)) % 2) === 0 && xx > CX0 && xx < CX1 - 20) game.draw.rect(xx, yy, 20, 20, G3, 0.5);
      }
    }
    // 木の縁取り
    game.draw.rect(CX0 - 18, CY0 - 18, CX1 - CX0 + 36, 18, G1);
    game.draw.rect(CX0 - 18, CY1, CX1 - CX0 + 36, 18, G1);
    game.draw.rect(CX0 - 18, CY0, 18, CY1 - CY0, G1);
    game.draw.rect(CX1, CY0, 18, CY1 - CY0, G1);
    // 投げ線
    for (var dx = CX0 + 10; dx < CX1; dx += 40) game.draw.rect(dx, OY + 40, 20, 6, G1);
    game.draw.circle(OX, OY, 20, G1, 0.6);
  }

  function drawPlay(t) {
    // 残像
    for (var i = 0; i < trails.length; i++) game.draw.circle(trails[i].x, trails[i].y, BR * 0.9, trails[i].who === 1 ? G0 : G1, trails[i].a * 0.5);
    // 一番近い球への物差し
    var cl = closest();
    if (cl && sub !== 'roll') {
      for (var k = 0; k < 1; k += 0.1) game.draw.rect(jack.x + (cl.b.x - jack.x) * k - 3, jack.y + (cl.b.y - jack.y) * k - 3, 6, 6, G0, 0.6);
    }
    // 目標球
    var jb = jackBump > 0 ? 4 : 0;
    game.draw.circle(jack.x + 4, jack.y + 5, JR, G1, 0.5);
    game.draw.circle(jack.x, jack.y, JR + 5 + jb, G0);
    game.draw.circle(jack.x, jack.y, JR + jb, G3);
    for (var b = 0; b < balls.length; b++) {
      var bl = balls[b];
      var blink = sub === 'gWind' && plan && plan.target === bl && Math.floor(t * 10) % 2 === 0;
      drawBall(bl, 1, blink);
    }
    if (hitStop > 0 && stopBall) drawBall(stopBall, 1.25 + 0.06 * Math.sin(t * 30), true);
    // おじいさんの狙い(予告)
    if (sub === 'gWind' && plan) {
      var on = Math.floor(t * 8) % 2 === 0;
      for (var s = 0.08; s < 1; s += 0.06) {
        var px = OX + (plan.tx - OX) * s, py = OY + (plan.ty - OY) * s;
        game.draw.rect(px - 5, py - 5, 10, 10, on ? G0 : G1, 0.7);
      }
      game.draw.circle(OX, OY, BR, G1);
    }
    // こちらの番: 向きの扇 → 止まる位置の輪
    if (sub === 'pAim' && phase === 'play') {
      for (var a = -0.5; a <= 0.51; a += 0.25) {
        for (var r = 120; r < D_MAX; r += 70) game.draw.rect(OX + Math.sin(a) * r - 3, OY - Math.cos(a) * r - 3, 6, 6, G1, 0.35);
      }
      game.draw.circle(OX, OY, BR, G0);
      game.draw.rect(OX - 14, OY - 18, 10, 10, G3);
    }
    if (sub === 'pPow') {
      for (var rr = 60; rr < D_MAX + 40; rr += 36) game.draw.rect(OX + Math.sin(aimA) * rr - 4, OY - Math.cos(aimA) * rr - 4, 8, 8, G1, 0.6);
      var rd = ringD();
      var cx = OX + Math.sin(aimA) * rd, cy = OY - Math.cos(aimA) * rd;
      for (var q = 0; q < 12; q++) {
        var an = q / 12 * Math.PI * 2 + t * 2;
        game.draw.rect(cx + Math.cos(an) * (BR + 8) - 5, cy + Math.sin(an) * (BR + 8) - 5, 10, 10, G0);
      }
      game.draw.circle(OX, OY, BR, G0);
      game.draw.rect(OX - 14, OY - 18, 10, 10, G3);
    }
  }

  function drawPeople(t) {
    game.draw.rect(0, H * 0.79, W, H * 0.21, G1, 0.25);
    // ベンチ
    game.draw.rect(W * 0.66, H * 0.87, 300, 18, G1);
    game.draw.rect(W * 0.68, H * 0.88, 14, 60, G1);
    game.draw.rect(W * 0.9, H * 0.88, 14, 60, G1);
    var gOn = thrower === 2 && (sub === 'gWind' || sub === 'roll');
    var pOn = thrower === 1 && (sub === 'pAim' || sub === 'pPow' || sub === 'roll');
    var gx = W * 0.8 - (gOn ? 60 : 0), gy = H * 0.845 + Math.sin(t * 1.5) * 3;
    var cx = W * 0.2 + (pOn ? 60 : 0), cy = H * 0.845 + Math.sin(t * 2.2) * 4;
    var gf = moodG !== 'idle' ? GRANDPA[moodG] : (Math.floor(t * 1.5) % 2 ? GRANDPA.idle2 : GRANDPA.idle);
    if (sub === 'gWind') gf = GRANDPA.throw;
    var pf = moodP !== 'idle' ? CARER[moodP] : (Math.floor(t * 2) % 2 ? CARER.idle2 : CARER.idle);
    if (gOn) game.draw.circle(gx, gy + 40, 100, G3, 0.35 + 0.2 * Math.sin(t * 8));
    if (pOn) game.draw.circle(cx, cy + 40, 100, G3, 0.35 + 0.2 * Math.sin(t * 8));
    game.draw.rect(gx + 70, gy - 10, 8, 90, G0);
    game.draw.sprite(gf, TONE, gx, gy, 10, { anchor: 'center' });
    game.draw.sprite(pf, TONE, cx, cy, 10, { anchor: 'center' });
    // 残りの球
    for (var i = 0; i < BALLS; i++) {
      if (i >= thrownBy(1)) { game.draw.circle(W * 0.1 + i * 56, H * 0.955, 22, G0); game.draw.rect(W * 0.1 + i * 56 - 9, H * 0.955 - 12, 7, 7, G3); }
      else game.draw.circle(W * 0.1 + i * 56, H * 0.955, 22, G1, 0.3);
      if (i >= thrownBy(2)) { game.draw.circle(W * 0.9 - i * 56, H * 0.955, 22, G0); game.draw.circle(W * 0.9 - i * 56, H * 0.955, 16, G1); }
      else game.draw.circle(W * 0.9 - i * 56, H * 0.955, 22, G1, 0.3);
    }
    if ((sub === 'pAim' || sub === 'pPow') && phase === 'play') {
      var p = Math.max(0, subT / STAGE_T);
      game.draw.rect(W * 0.36, H * 0.95, W * 0.28, 16, G1);
      game.draw.rect(W * 0.36, H * 0.95, W * 0.28 * p, 16, p < 0.35 && Math.floor(t * 8) % 2 ? G3 : G0);
    }
  }

  function drawBezel(t) {
    game.draw.rect(0, 0, W, 26, G0);
    game.draw.rect(0, H - 26, W, 26, G0);
    game.draw.rect(0, 0, 26, H, G0);
    game.draw.rect(W - 26, 0, 26, H, G0);
    game.draw.rect(26, 26, W - 52, 3, G1);
    game.draw.circle(13, 13, 7, Math.floor(t * 2) % 2 ? G3 : G2);
    for (var y = 30; y < H; y += 8) game.draw.rect(0, y, W, 2, G0, 0.05);
  }

  function drawHud() {
    game.draw.rect(26, 26, W - 52, 200, G1);
    txt(String(Math.ceil(timeLeft)), 60, 100, 52, G3, 'left');
    game.draw.rect(60, 168, W - 120, 20, G0);
    game.draw.rect(60, 168, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 20, G3);
    var cl = closest();
    if (cl) {
      var bx = W * 0.62, by = 92;
      if (cl.b.who === 1) { game.draw.circle(bx, by, 32, G0); game.draw.rect(bx - 13, by - 17, 9, 9, G3); }
      else { game.draw.circle(bx, by, 32, G0); game.draw.circle(bx, by, 26, G2); game.draw.rect(bx - 22, by - 4, 44, 8, G0); }
      txt(String(Math.round(cl.d / 4)), W * 0.82, 104, 56, G3);
    }
    txt(points() + ' / ' + BALLS, W * 0.36, 104, 52, G3);
  }

  function drawScene(t) {
    drawField(t);
    drawPlay(t);
    drawPeople(t);
  }

  // ── main loop ─────────────────────────────────────────────────────
  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      if (phase === undefined) { initGame(); phase = 'play'; }
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(26, 26, W - 52, 200, G1);
      txt(GAME_TITLE, W / 2, 96 + Math.sin(t * 2) * 6, 78, G3);
      txt('HI-SCORE ' + game.best, W / 2, 180, 36, G3);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.91, 42, G0);
      else txt('INSERT COIN', W / 2, H * 0.91, 36, G0);
      drawBezel(t);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud();
      game.draw.rect(26, H * 0.4, W - 52, H * 0.14, G1, 0.92);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.45, 90, G3);
      txt('BEST ' + game.best, W / 2, H * 0.505, 40, G3);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.91, 38, G0);
      drawBezel(t);
      return;
    }

    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      timeLeft -= dt;
      stepTurn(dt);
      if (phase === 'play' && timeLeft <= 0) { timeLeft = 0; finish(points() >= 1, true); }
    } else if (phase === 'stop') {
      endStop -= dt;
      for (var i = trails.length - 1; i >= 0; i--) { trails[i].a -= dt; if (trails[i].a <= 0) trails.splice(i, 1); }
      if (endStop <= 0) { phase = 'outro'; outro = 1.5; }
    } else if (phase === 'outro') {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        var bd = bestOf(1);
        var stats = { points: points(), nearest: bd < 1e8 ? Math.round(bd / 4) : 0, knocks: knocks };
        if (ok) game.end.success(finalScore, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawScene(t);
    drawHud();
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 100, G0);
    if (phase === 'outro') {
      game.draw.rect(26, H * 0.4, W - 52, H * 0.15, G1, 0.92);
      txt(ok ? 'CLEAR' : (timeUpEnd ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.445, 90, G3);
      txt('SCORE ' + finalScore, W / 2, H * 0.49, 44, G3);
      if (ok && finalScore > game.best) txt('NEW RECORD', W / 2, H * 0.53, 40, G3);
      else if (!ok && bestOf(1) < 1e8 && bestOf(2) < 1e8) txt('あと' + Math.max(1, Math.round((bestOf(1) - bestOf(2)) / 4)) + 'cm!', W / 2, H * 0.53, 44, G3);
      else txt('BEST ' + game.best, W / 2, H * 0.53, 36, G3);
    }
    drawBezel(t);
  });

  game.onStart(function () {
    startBgm();
    state = S.ATTRACT;
    demoMode = true;
    initGame();
    phase = 'play';
  });
})(game);
