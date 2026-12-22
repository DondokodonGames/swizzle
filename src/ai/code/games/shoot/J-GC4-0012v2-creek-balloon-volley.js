// J-GC4-0012v2-creek-balloon-volley.js
// 渓流の水風船合戦 — 子どもたちと交互に水風船を1球ずつ投げ合い、向こう岸の的板を倒しつつ、飛んでくる水風船から自分の的板を板の盾で守る
// 操作: 自分の番は画面の左・中・右の列をタップすると、その列の向こう岸の的板へ水風船を投げる(左右に行き来する子どもの盾が着く前の列を狙う)。相手の番は落ちてくる印の出た列をタップして板の盾を動かす。3秒迷うと水風船が手から落ちる(社内メモ。画面には出さない)
// 終わり: 子どもたちの的板3枚を全部倒せばCLEAR。自分の的板3枚を倒される、またはTIME UPで倒した枚数が倒された枚数以下ならGAME OVER
// @mechanic: turn_attack
// @theme: creek_balloon_target_volley
// 世界観: 初夏の渓流沿いのキャンプ場で、子ども会の引率リーダーが子どもたちと交互に水風船を投げ合い、川の両岸に立てたブリキの的板を倒し合う。帽子の子は見た列へ正直に投げ、バンダナの子は目線と逆の列へ投げるので、落ちてくる印を見て板の盾を動かす
// 残るもの: 正誤(CLEAR/GAME OVER) + 倒した的板・盾で防いだ数・残った自分の的板のスコア
// スタイル: VOXEL BLOCK
// @art-direction: water

(function (game) {
  var STYLE = { bg: ['#7ac4ec', '#d4eefa'], main: ['#5ab84a', '#3a9ad8', '#b8c0c8'], accent: ['#ff6a4a', '#ffe04a'] };
  var W = game.canvas.width;
  var H = game.canvas.height;
  // VOXEL BLOCK: すべて立方体。上面=明、前面=中、側面=暗の3明度。影は落とさない
  var C = {
    sky0: '#7ac4ec', sky1: '#d4eefa', mtT: '#b8d0dc', mtF: '#8aa8b8', mtS: '#6a8898',
    grT: '#8ad86a', grF: '#5ab84a', grS: '#3a8a32', dirtF: '#9a6a3a', dirtS: '#6a4a26',
    wT: '#8adaf8', wF: '#3a9ad8', wS: '#2a6aa8', foam: '#eafaff',
    tinT: '#f0f4f8', tinF: '#b8c0c8', tinS: '#8a929a', ring: '#ff6a4a',
    woodT: '#f0c888', woodF: '#c8964a', woodS: '#9a6a2a',
    balT: '#b8f4ff', balF: '#4ac8f0', balS: '#2a98c8',
    leafT: '#7ad86a', leafF: '#3a9a3a', leafS: '#2a6a2a', trunk: '#7a5030', trunkS: '#5a3a20',
    skin: '#f4c89a', skinS: '#d8a070', capT: '#fff07a', capF: '#ffe04a', capS: '#d8b020', banT: '#ff8a8a', banF: '#ff5a5a', banS: '#c83a3a',
    shA: '#4a8ae8', shAT: '#7aaaf8', shAS: '#2a5ab8', shB: '#ff9a3a', shBT: '#ffc07a', shBS: '#c86a1a',
    shL: '#3ab88a', shLT: '#6ad8aa', shLS: '#2a8a6a', pants: '#3a4a6a', pantsT: '#5a6a8a', pantsS: '#2a3a5a',
    white: '#ffffff', ink: '#14283a', bad: '#ff4a3a', gold: '#ffe04a'
  };

  var GAME_TITLE = 'CREEK SPLASH';
  var TIME_LIMIT = 24;
  var NEEDED = 3;
  var LIVES = 3;
  var TURN_T = 3.0;
  var THROW_FLY = 0.55;
  var SLIDE = 0.28;
  var LX = [250, 540, 830];
  var FAR_Y = 520, NEAR_Y = 1250;
  var SEQ = [0, 1, 2, 1];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var demoMode = true;
  var farUp, nearUp, sub, subT, turnT, atkNo, defNo, shClock, myLane, myX, shots, queue, gazeLane, gazeKid;
  var hitStop, stopAt, pendingBad, timeLeft, phase, ready, endStop, outro, ok, timeUpEnd, finalScore;
  var kidsDown, myDown, blocks, throwsN, msShown, moodT, splashes;

  var FACE = [['k...k', '.....', '.mmm.'], ['.....', 'kk.kk', '.mmm.']];
  var FACE_PAL = { k: '#14283a', m: '#c8604a' };
  var KNOT = ['.b.', 'bbb'];

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function sfx(id, v) { if (!demoMode) game.audio.play(id, v); }
  function beep(n, d, o) { if (!demoMode) game.audio.tone(n, d, o); }

  // 立方体: 前面(x,y,w,h)+右上へ伸びる上面と側面
  function cube(x, y, w, h, d, top, front, side) {
    var dx = d * 0.55, dy = d * 0.45, n = 5;
    for (var i = 0; i < n; i++) game.draw.rect(x + dx * (i + 0.5) / n, y - dy * (i + 1) / n, w, dy / n + 1, top);
    for (var j = 0; j < n; j++) game.draw.rect(x + w + dx * j / n, y - dy * (j + 1) / n, dx / n + 1, h, side);
    game.draw.rect(x, y, w, h, front);
  }

  function laneOf(x) { return x < W / 3 ? 0 : x < W * 2 / 3 ? 1 : 2; }
  function dwell() { return [0.7, 0.52, 0.38][Math.min(2, kidsDown)]; }
  function kidShieldX(clock) {
    var d = dwell(), seg = d + SLIDE;
    var n = Math.floor(clock / seg), local = clock - n * seg;
    var from = SEQ[n % 4], to = SEQ[(n + 1) % 4];
    if (local < d) return LX[from];
    var k = (local - d) / SLIDE;
    k = k * k * (3 - 2 * k);
    return LX[from] + (LX[to] - LX[from]) * k;
  }
  function kidCovers(lane, clock) { return Math.abs(kidShieldX(clock) - LX[lane]) < 110; }

  function initGame() {
    farUp = [true, true, true]; nearUp = [true, true, true];
    sub = 'atk'; subT = 0; turnT = TURN_T; atkNo = 0; defNo = 0; shClock = 0;
    myLane = 1; myX = LX[1]; shots = []; queue = []; gazeLane = -1; gazeKid = 'A';
    hitStop = 0; stopAt = null; pendingBad = false;
    phase = 'ready'; ready = 0.8; timeLeft = TIME_LIMIT; endStop = 0; outro = 0; ok = false; timeUpEnd = false; finalScore = 0;
    kidsDown = 0; myDown = 0; blocks = 0; throwsN = 0; msShown = false; moodT = 0; splashes = [];
    startAttack();
  }

  function startAttack() {
    sub = 'atk'; turnT = TURN_T;
    shClock = (atkNo * 0.83) % 4;
    atkNo++;
  }

  // 自分の一投(実プレイ・デモ共用)
  function throwAt(lane) {
    if (sub !== 'atk' || !farUp[lane]) return false;
    throwsN++;
    shots.push({ me: true, lane: lane, t: 0, T: THROW_FLY, x0: myX, y0: 1300, x1: LX[lane], y1: FAR_Y - 80 });
    sub = 'atkFly';
    sfx('se_jump', 0.4);
    return true;
  }

  function addSplash(x, y, big) {
    splashes.push({ x: x, y: y, t: 0.5, big: big });
    game.fx.burst(x, y, { color: C.balT, count: big ? 16 : 9, speed: big ? 320 : 200 });
  }

  function badAt(x, y, dur) {
    if (hitStop <= 0) { hitStop = dur; pendingBad = true; stopAt = { x: x, y: y }; }
  }

  function resolveMine(s) {
    if (kidCovers(s.lane, shClock)) {
      addSplash(kidShieldX(shClock), FAR_Y - 110, false);
      beep('E3', 0.12, { wave: 'square', volume: 0.06 });
      badAt(kidShieldX(shClock), FAR_Y - 110, 0.3);
    } else if (farUp[s.lane]) {
      farUp[s.lane] = false; kidsDown++;
      addSplash(LX[s.lane], FAR_Y - 80, true);
      sfx('se_break', 0.5);
      if (demoMode) game.fx.flash(C.white, 0.08);
      else game.feedback.good(LX[s.lane], FAR_Y - 160, { text: 'GOOD', color: C.gold, count: 14 });
      if (kidsDown === 2 && !msShown && !demoMode) {
        msShown = true;
        game.audio.play('se_milestone', 0.6);
        game.fx.popup(kidsDown + ' / ' + NEEDED, W / 2, FAR_Y - 230, { color: C.gold, size: 72 });
      }
      if (kidsDown >= NEEDED) { endMatch(true); return; }
    }
    sub = 'atkDone'; subT = 0.45;
  }

  // 子どもたちの番: 盾のない立っている的板を狙う。帽子の子は見た列へ、バンダナの子は目線と逆へ
  function startDefense() {
    defNo++;
    var open = [];
    for (var i = 0; i < 3; i++) if (nearUp[i] && i !== myLane) open.push(i);
    var stand = [];
    for (var j = 0; j < 3; j++) if (nearUp[j]) stand.push(j);
    if (!stand.length) { endMatch(false); return; }
    if (!open.length) open = stand.slice();
    queue = [];
    var fly = defNo >= 4 ? 0.6 : 0.75;
    if (defNo >= 3 && stand.length >= 2) {
      var a = open[0];
      var b = stand[stand.length - 1] !== a ? stand[stand.length - 1] : stand[0];
      queue.push({ kid: 'A', lane: a, delay: 0, fly: fly });
      queue.push({ kid: 'B', lane: b, delay: 0.38, fly: fly });
      gazeKid = 'B'; gazeLane = a;
    } else if (defNo % 2 === 1) {
      queue.push({ kid: 'A', lane: open[0], delay: 0, fly: fly });
      gazeKid = 'A'; gazeLane = open[0];
    } else {
      var tl = open[open.length - 1];
      var g = tl === 0 ? 2 : 0;
      queue.push({ kid: 'B', lane: tl, delay: 0, fly: fly });
      gazeKid = 'B'; gazeLane = g;
    }
    sub = 'defWind'; subT = 0.6;
    beep('G4', 0.08, { wave: 'triangle', volume: 0.05 });
  }

  function kidPos(kid) { return kid === 'A' ? { x: kidShieldX(shClock) + 128, y: FAR_Y - 30 } : { x: 105, y: FAR_Y - 60 }; }

  function launchQueue(dt) {
    for (var i = 0; i < queue.length; i++) {
      var q = queue[i];
      if (q.done) continue;
      q.delay -= dt;
      if (q.delay <= 0) {
        q.done = true;
        var p = kidPos(q.kid);
        shots.push({ me: false, lane: q.lane, t: 0, T: q.fly, x0: p.x, y0: p.y - 120, x1: LX[q.lane], y1: NEAR_Y - 150, kid: q.kid });
        beep(q.kid === 'A' ? 'C5' : 'E5', 0.08, { wave: 'square', volume: 0.05, slide: 200 });
      }
    }
  }

  function resolveTheirs(s) {
    if (Math.abs(myX - LX[s.lane]) < 110) {
      blocks++;
      addSplash(myX, NEAR_Y - 160, false);
      if (demoMode) game.fx.burst(myX, NEAR_Y - 200, { color: C.gold, count: 8, speed: 200 });
      else game.feedback.good(myX, NEAR_Y - 230, { text: 'NICE', color: C.gold, count: 12 });
      if (blocks === 3 && !demoMode) { game.audio.play('se_milestone', 0.5); game.fx.popup('x' + blocks, myX, NEAR_Y - 330, { color: C.white, size: 64 }); }
    } else if (nearUp[s.lane]) {
      nearUp[s.lane] = false; myDown++;
      addSplash(LX[s.lane], NEAR_Y - 100, true);
      sfx('se_break', 0.35);
      if (myDown >= LIVES) { stopAt = { x: LX[s.lane], y: NEAR_Y - 100 }; endMatch(false); return; }
      badAt(LX[s.lane], NEAR_Y - 100, 0.4);
    } else addSplash(LX[s.lane], NEAR_Y - 40, false);
  }

  function endMatch(win) {
    if (demoMode) { sub = 'done'; subT = 2.0; return; }
    finish(win, false);
  }

  function fireBad() {
    if (!stopAt) return;
    if (demoMode) { game.fx.flash(C.bad, 0.12); game.fx.shake(6, 0.15); }
    else game.feedback.bad(stopAt.x, stopAt.y - 60, { text: 'MISS', color: C.bad });
    stopAt = null;
  }

  function score() { return kidsDown * 300 + blocks * 150 + (LIVES - myDown) * 100 + Math.round(timeLeft * 10); }

  function finish(win, timeUp) {
    if (phase !== 'play') return;
    ok = win; timeUpEnd = timeUp; phase = 'stop'; endStop = 0.5; finalScore = ok ? score() : 0;
    game.audio.stopBgm();
    if (win) {
      game.fx.flash(C.gold, 0.25);
      game.audio.play('se_success', 0.6);
      game.feedback.good(W / 2, FAR_Y - 160, { text: 'CLEAR', color: C.gold, count: 26 });
    } else {
      game.feedback.bad(W / 2, NEAR_Y - 200, { text: timeUp ? 'TIME UP' : 'MISS', color: C.bad });
      game.audio.play('se_failure', 0.6);
    }
  }

  function stepShots(dt) {
    for (var i = shots.length - 1; i >= 0; i--) {
      var s = shots[i];
      s.t += dt;
      if (s.t >= s.T) {
        shots.splice(i, 1);
        if (s.me) resolveMine(s); else resolveTheirs(s);
        if (phase === 'stop' || sub === 'done') return;
      }
    }
  }

  function stepTurn(dt) {
    for (var k = splashes.length - 1; k >= 0; k--) { splashes[k].t -= dt; if (splashes[k].t <= 0) splashes.splice(k, 1); }
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0 && pendingBad) { pendingBad = false; fireBad(); }
      return;
    }
    myX += (LX[myLane] - myX) * Math.min(1, dt * 18);
    if (moodT > 0) moodT -= dt;
    if (sub === 'atk' || sub === 'atkFly') shClock += dt;
    if (sub === 'atk') {
      turnT -= dt;
      if (turnT <= 0) {
        addSplash(myX, 1380, false);
        badAt(myX, 1380, 0.3);
        sub = 'atkDone'; subT = 0.45;
      }
    } else if (sub === 'atkFly') {
      stepShots(dt);
    } else if (sub === 'atkDone') {
      subT -= dt;
      if (subT <= 0) startDefense();
    } else if (sub === 'defWind') {
      subT -= dt;
      if (subT <= 0) { sub = 'defFly'; moodT = 0.4; }
    } else if (sub === 'defFly') {
      launchQueue(dt);
      stepShots(dt);
      if (sub !== 'defFly') return;
      var left = shots.length;
      for (var q = 0; q < queue.length; q++) if (!queue[q].done) left++;
      if (left === 0) { sub = 'defDone'; subT = 0.4; }
    } else if (sub === 'defDone') {
      subT -= dt;
      if (subT <= 0) startAttack();
    }
  }

  function startBgm() {
    game.audio.melody([
      ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 1],
      ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['A4', 0.5], ['G4', 1], ['R', 0.5], ['G4', 0.5],
      ['A4', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 0.5], ['G5', 1], ['E5', 1], ['D5', 1.5], ['C5', 2.5]
    ], { tempo: 138, wave: 'square', volume: 0.045, loop: true, bass: [['C3', 1], ['G3', 1], ['A2', 1], ['E3', 1], ['F2', 1], ['C3', 1], ['G2', 2]] });
  }

  // ── input ─────────────────────────────────────────────────────────
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; demoMode = false; initGame(); startBgm();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; demoMode = true; initGame(); demo.t = 0; return; }
    if (phase !== 'play' || hitStop > 0) return;
    var lane = laneOf(x);
    if (sub === 'atk') {
      if (throwAt(lane)) { game.fx.burst(LX[lane], H * 0.83, { color: C.balT, count: 6, speed: 140 }); return; }
      game.audio.tone('D3', 0.06, { wave: 'square', volume: 0.04 });
      return;
    }
    if (sub === 'defWind' || sub === 'defFly') {
      if (lane !== myLane) { myLane = lane; game.audio.play('se_tap', 0.4); }
      else game.audio.tone('A4', 0.04, { wave: 'triangle', volume: 0.04 });
      game.fx.burst(LX[lane], H * 0.83, { color: C.woodT, count: 5, speed: 120 });
      return;
    }
    game.audio.tone('D3', 0.05, { wave: 'square', volume: 0.03 });
  });

  // ── demo(盾が着く前の列へ投げて倒す。2投目は盾の来る列へ投げて防がれる。バンダナの子の目線につられて1枚倒される)──
  var demo = { t: 0, gx: W / 2, gy: H * 0.83, press: 0, n: 0, wait: 0.6, fooled: false };
  function demoRestart() { initGame(); phase = 'play'; demo.n = 0; demo.wait = 0.6; demo.fooled = false; }
  function demoAttackLane() {
    var careless = demo.n % 3 === 1;
    for (var i = 0; i < 3; i++) {
      if (!farUp[i]) continue;
      var freeNow = !kidCovers(i, shClock), freeLater = !kidCovers(i, shClock + THROW_FLY);
      if (careless ? (freeNow && !freeLater) : freeLater) return i;
    }
    return -1;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 24;
    if (cyc < dt || demo.t <= dt) demoRestart();
    if (demo.press > 0) demo.press -= dt;
    if (sub === 'done') { subT -= dt; if (subT <= 0) demoRestart(); return; }
    var aimLane = myLane;
    if (hitStop <= 0 && sub === 'atk') {
      turnT = Math.max(turnT, 1);
      demo.wait -= dt;
      var l = demoAttackLane();
      if (l >= 0) aimLane = l;
      if (demo.wait <= 0 && l >= 0) { throwAt(l); demo.press = 0.25; demo.n++; demo.wait = 0.6; }
    } else if (hitStop <= 0 && (sub === 'defWind' || sub === 'defFly')) {
      var follow = !demo.fooled && gazeKid === 'B' && defNo === 2;
      if (sub === 'defWind') {
        if (follow && subT < 0.3 && myLane !== gazeLane) { myLane = gazeLane; demo.press = 0.2; }
        aimLane = follow ? gazeLane : myLane;
      } else {
        var next = null;
        for (var i = 0; i < shots.length; i++) if (!shots[i].me && (!next || shots[i].T - shots[i].t < next.T - next.t)) next = shots[i];
        if (follow) { if (!next) demo.fooled = true; }
        else if (next && next.t > 0.22 && myLane !== next.lane) { myLane = next.lane; demo.press = 0.2; }
        if (next) aimLane = follow ? myLane : next.lane;
      }
    }
    demo.gx += (LX[aimLane] - demo.gx) * Math.min(1, dt * 7);
    demo.gy += (H * 0.83 - demo.gy) * Math.min(1, dt * 7);
    stepTurn(dt);
  }

  // ── drawing ───────────────────────────────────────────────────────
  function voxPerson(x, y, s, look, kind, armUp) {
    var shT = kind === 'A' ? C.shAT : kind === 'B' ? C.shBT : C.shLT;
    var shF = kind === 'A' ? C.shA : kind === 'B' ? C.shB : C.shL;
    var shS = kind === 'A' ? C.shAS : kind === 'B' ? C.shBS : C.shLS;
    cube(x - s * 0.42, y - s * 0.6, s * 0.34, s * 0.6, s * 0.3, C.pantsT, C.pants, C.pantsS);
    cube(x + s * 0.08, y - s * 0.6, s * 0.34, s * 0.6, s * 0.3, C.pantsT, C.pants, C.pantsS);
    cube(x - s * 0.5, y - s * 1.45, s, s * 0.85, s * 0.4, shT, shF, shS);
    if (armUp) cube(x + s * 0.5, y - s * 2.25, s * 0.24, s * 0.8, s * 0.24, C.skin, C.skin, C.skinS);
    else cube(x + s * 0.5, y - s * 1.4, s * 0.24, s * 0.7, s * 0.24, C.skin, C.skin, C.skinS);
    cube(x - s * 0.74, y - s * 1.4, s * 0.24, s * 0.7, s * 0.24, C.skin, C.skin, C.skinS);
    cube(x - s * 0.4, y - s * 2.2, s * 0.8, s * 0.75, s * 0.4, C.skin, C.skin, C.skinS);
    if (kind === 'A') cube(x - s * 0.46, y - s * 2.42, s * 0.92, s * 0.24, s * 0.46, C.capT, C.capF, C.capS);
    else if (kind === 'B') { cube(x - s * 0.44, y - s * 2.3, s * 0.88, s * 0.14, s * 0.44, C.banT, C.banF, C.banS); game.draw.rect(x - s * 0.44, y - s * 2.16, s * 0.88, s * 0.05, C.white); }
    else cube(x - s * 0.44, y - s * 2.4, s * 0.88, s * 0.2, s * 0.44, C.shLT, C.shL, C.shLS);
    var f = Math.floor(game.time.elapsed * 0.7) % 5 === 0 ? 1 : 0;
    game.draw.sprite(FACE[f], FACE_PAL, x + look * s * 0.1, y - s * 1.85, Math.max(3, s * 0.11), { anchor: 'center' });
  }

  function drawTarget(x, base, w, h, up, warn, t) {
    if (!up) {
      cube(x - w / 2, base - 18, w, 18, w * 0.5, C.tinT, C.tinF, C.tinS);
      return;
    }
    cube(x - 6, base - h * 0.3, 12, h * 0.3, 10, C.woodT, C.woodF, C.woodS);
    var top = base - h;
    cube(x - w / 2, top, w, h * 0.72, w * 0.18, C.tinT, warn ? (Math.floor(t * 12) % 2 ? C.bad : C.tinF) : C.tinF, C.tinS);
    var cy = top + h * 0.36;
    game.draw.circle(x, cy, w * 0.34, C.ring);
    game.draw.circle(x, cy, w * 0.23, C.white);
    game.draw.circle(x, cy, w * 0.11, C.ring);
  }

  function drawWorld(t) {
    game.draw.gradient(0, H, [[0, C.sky0], [0.2, C.sky1], [0.3, C.grT], [1, C.grF]]);
    // 遠景: 立方体の山並み(ゆっくり流れる雲つき)
    for (var m = 0; m < 6; m++) cube(m * 200 - 40, 300 + (m % 2) * 40, 180, 140, 120, C.mtT, C.mtF, C.mtS);
    var cl = (t * 12) % (W + 300);
    cube(cl - 200, 250, 120, 30, 40, C.white, '#e8f4fa', '#c8dce8');
    cube(((cl + 600) % (W + 300)) - 200, 270, 90, 26, 36, C.white, '#e8f4fa', '#c8dce8');
    // 中景: 向こう岸の木立
    for (var tr = 0; tr < 6; tr++) {
      var tx = 40 + tr * 190 + Math.sin(t * 0.8 + tr) * 3;
      cube(tx + 30, 400, 24, 60, 20, C.trunk, C.trunk, C.trunkS);
      cube(tx, 330, 84, 72, 56, C.leafT, C.leafF, C.leafS);
    }
    // 向こう岸の地面
    for (var a = 0; a < 10; a++) cube(a * 112 - 20, FAR_Y - 30, 112, 70, 50, C.grT, C.grF, C.grS);
    // 川(水の立方体、上面のきらめきが流れる)
    for (var r = 0; r < 4; r++) for (var b = 0; b < 10; b++) {
      var wy = 610 + r * 95;
      cube(b * 112 - 30 + (r % 2) * 40, wy, 112, 60, 60, C.wT, C.wF, C.wS);
    }
    for (var f = 0; f < 14; f++) {
      var fx = ((f * 173 + t * (60 + (f % 3) * 30)) % (W + 80)) - 40;
      game.draw.rect(fx, 590 + (f % 4) * 95, 40, 6, C.foam, 0.8);
    }
    // 岩
    cube(120, 740, 70, 40, 40, '#c8c8c8', '#9a9a9a', '#7a7a7a');
    cube(860, 880, 80, 44, 44, '#c8c8c8', '#9a9a9a', '#7a7a7a');
    // こちらの岸
    for (var c = 0; c < 10; c++) cube(c * 112 - 20, 1000, 112, 60, 50, C.grT, C.grF, C.grS);
    game.draw.rect(0, 1060, W, H - 1060, C.grF);
    for (var d = 0; d < 10; d++) cube(d * 112 - 20, 1460, 112, 40, 40, C.grT, C.dirtF, C.dirtS);
  }

  function drawFarSide(t) {
    var sx = kidShieldX(shClock);
    var throwing = sub === 'defWind' || sub === 'defFly';
    for (var i = 0; i < 3; i++) drawTarget(LX[i], FAR_Y, 120, 150, farUp[i], false, t);
    // 帽子の子(盾持ち)とバンダナの子
    var bob = Math.sin(t * 6) * 4;
    voxPerson(105, FAR_Y - 60 + bob, 52, gazeKid === 'B' && throwing ? 1 : 0, 'B', throwing && sub === 'defWind' && gazeKid === 'B');
    voxPerson(sx + 128, FAR_Y - 30 - bob, 54, -1, 'A', throwing && sub === 'defWind' && gazeKid === 'A');
    cube(sx + 70, FAR_Y - 140, 30, 14, 10, C.skin, C.skin, C.skinS);
    cube(sx - 100, FAR_Y - 175, 200, 90, 20, C.woodT, C.woodF, C.woodS);
    game.draw.rect(sx - 100, FAR_Y - 140, 200, 6, C.woodS);
    // 目線(予告): 投げる子から見ている列へ
    if (sub === 'defWind') {
      var p = kidPos(gazeKid);
      for (var k = 0.1; k < 1; k += 0.08) {
        var gx = p.x + (LX[gazeLane] - p.x) * k, gy = p.y - 120 + (NEAR_Y - 200 - (p.y - 120)) * k;
        game.draw.rect(gx - 6, gy - 6, 12, 12, gazeKid === 'A' ? C.capF : C.banF, 0.6 + 0.3 * Math.sin(t * 20));
      }
    }
  }

  function drawNearSide(t) {
    for (var i = 0; i < 3; i++) {
      var warn = false;
      for (var s = 0; s < shots.length; s++) if (!shots[s].me && shots[s].lane === i) warn = true;
      // 落ちてくる印(着弾の0.6〜0.75秒前から)
      if (warn) {
        for (var s2 = 0; s2 < shots.length; s2++) {
          var sh = shots[s2];
          if (sh.me || sh.lane !== i) continue;
          var k = sh.t / sh.T;
          var rr = 120 - 60 * k;
          for (var q = 0; q < 10; q++) {
            var an = q / 10 * Math.PI * 2 + t * 3;
            game.draw.rect(LX[i] + Math.cos(an) * rr - 7, NEAR_Y - 30 + Math.sin(an) * rr * 0.4 - 7, 14, 14, Math.floor(t * 14) % 2 ? C.white : C.bad);
          }
        }
      }
      drawTarget(LX[i], NEAR_Y, 160, 210, nearUp[i], warn, t);
    }
    // 引率リーダーと板の盾
    var armUp = sub === 'atk' || sub === 'atkFly';
    voxPerson(myX, 1445 + Math.sin(t * 3) * 3, 78, 0, 'L', armUp);
    var defending = sub === 'defWind' || sub === 'defFly';
    cube(myX - 115, NEAR_Y - 230, 230, 120, 24, C.woodT, C.woodF, C.woodS);
    game.draw.rect(myX - 115, NEAR_Y - 175, 230, 8, C.woodS);
    if (defending) game.draw.rect(myX - 125, NEAR_Y - 240, 250, 140, C.gold, 0.12 + 0.08 * Math.sin(t * 10));
    if (armUp && sub === 'atk') cube(myX + 40, 1210, 34, 34, 20, C.balT, C.balF, C.balS);
  }

  function drawShots(t) {
    for (var i = 0; i < shots.length; i++) {
      var s = shots[i];
      var k = s.t / s.T;
      var x = s.x0 + (s.x1 - s.x0) * k;
      var y = s.y0 + (s.y1 - s.y0) * k - Math.sin(k * Math.PI) * (s.me ? 260 : 340);
      var sz = s.me ? 44 - 22 * k : 22 + 30 * k;
      var wob = Math.sin(t * 20 + i) * 2;
      cube(x - sz / 2, y - sz / 2 + wob, sz, sz, sz * 0.6, C.balT, C.balF, C.balS);
      game.draw.sprite(KNOT, { b: C.balS }, x, y - sz / 2 - 6, Math.max(3, sz / 8), { anchor: 'center' });
    }
    for (var j = 0; j < splashes.length; j++) {
      var p = splashes[j], r = (0.5 - p.t) * (p.big ? 260 : 160);
      for (var d = 0; d < 8; d++) {
        var an = d / 8 * Math.PI * 2;
        game.draw.rect(p.x + Math.cos(an) * r - 8, p.y + Math.sin(an) * r * 0.5 - 8, 16, 16, C.balT, p.t * 2);
      }
    }
    if (hitStop > 0 && stopAt) {
      var e = 70 + 10 * Math.sin(t * 30);
      game.draw.circle(stopAt.x, stopAt.y, e, C.white, 0.75);
      game.draw.circle(stopAt.x, stopAt.y, e * 0.6, C.bad, 0.5);
    }
  }

  function drawPads(t) {
    var atk = sub === 'atk', def = sub === 'defWind' || sub === 'defFly';
    for (var i = 0; i < 3; i++) {
      var top = atk ? (farUp[i] ? '#ffd0a0' : '#c8c8c8') : def ? (i === myLane ? C.woodT : '#bfe6ff') : '#d8e8d0';
      var front = atk ? (farUp[i] ? '#ff9a5a' : '#9a9a9a') : def ? (i === myLane ? C.woodF : '#6abce8') : '#a8c0a0';
      var side = atk ? (farUp[i] ? '#c86a2a' : '#7a7a7a') : def ? (i === myLane ? C.woodS : '#3a8ab8') : '#7a9070';
      var lift = (atk && farUp[i]) || (def && i === myLane) ? Math.sin(t * 6 + i) * 6 : 0;
      cube(LX[i] - 120, H * 0.82 + lift, 220, 90, 60, top, front, side);
      if (atk && farUp[i]) cube(LX[i] - 26, H * 0.82 - 70 + lift, 40, 40, 24, C.balT, C.balF, C.balS);
      if (def && i === myLane) cube(LX[i] - 60, H * 0.82 - 60 + lift, 110, 40, 16, C.woodT, C.woodF, C.woodS);
    }
    if (sub === 'atk' && phase === 'play') {
      var p = Math.max(0, turnT / TURN_T);
      game.draw.rect(W * 0.1, H * 0.92, W * 0.8, 18, '#3a6a3a');
      game.draw.rect(W * 0.1, H * 0.92, W * 0.8 * p, 18, p < 0.35 && Math.floor(t * 8) % 2 ? C.bad : C.gold);
    }
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 225, C.ink, 0.82);
    txt(String(Math.ceil(timeLeft)), 60, 96, 50, C.white, 'left');
    txt(kidsDown + ' / ' + NEEDED, W / 2, 100, 70, C.gold);
    for (var i = 0; i < LIVES; i++) {
      var up = i < LIVES - myDown;
      cube(W - 250 + i * 66, 70, 44, 52, 16, up ? C.tinT : '#5a6a7a', up ? C.tinF : '#3a4a5a', up ? C.tinS : '#2a3a4a');
      if (up) game.draw.circle(W - 228 + i * 66, 96, 12, C.ring);
    }
    game.draw.rect(60, 170, W - 120, 20, '#2a4058');
    game.draw.rect(60, 170, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 20, timeLeft < 6 ? C.bad : C.gold);
  }

  function drawScene(t) {
    drawWorld(t);
    drawFarSide(t);
    drawNearSide(t);
    drawShots(t);
    drawPads(t);
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.05);
  }

  // ── main loop ─────────────────────────────────────────────────────
  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      if (phase === undefined) { initGame(); phase = 'play'; }
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 230, C.ink, 0.82);
      txt(GAME_TITLE, W / 2, 96 + Math.sin(t * 2) * 6, 82, C.gold);
      txt('HI-SCORE ' + game.best, W / 2, 182, 36, C.white);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.955, 42, C.gold);
      else txt('INSERT COIN', W / 2, H * 0.955, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      game.draw.rect(0, H * 0.4, W, H * 0.14, C.ink, 0.85);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.45, 90, ok ? C.gold : C.bad);
      txt('BEST ' + game.best, W / 2, H * 0.5, 40, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.955, 38, C.white);
      return;
    }

    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      timeLeft -= dt;
      stepTurn(dt);
      if (phase === 'play' && timeLeft <= 0) { timeLeft = 0; finish(kidsDown > myDown, true); }
    } else if (phase === 'stop') {
      endStop -= dt;
      if (endStop <= 0) { phase = 'outro'; outro = 1.5; }
    } else if (phase === 'outro') {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { boards: kidsDown, blocks: blocks, kept: LIVES - myDown, throws: throwsN };
        if (ok) game.end.success(finalScore, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawScene(t);
    drawHud(t);
    if (phase === 'stop' && stopAt) {
      game.draw.circle(stopAt.x, stopAt.y, 80, C.white, 0.7);
      game.draw.circle(stopAt.x, stopAt.y, 50, C.bad, 0.5);
    }
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.44, 100, C.gold);
    if (phase === 'outro') {
      game.draw.rect(0, H * 0.4, W, H * 0.15, C.ink, 0.88);
      txt(ok ? 'CLEAR' : (timeUpEnd ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.445, 90, ok ? C.gold : C.bad);
      txt('SCORE ' + finalScore, W / 2, H * 0.49, 44, C.white);
      if (ok && finalScore > game.best) txt('NEW RECORD', W / 2, H * 0.53, 40, C.gold);
      else if (!ok) txt('あと' + Math.max(1, NEEDED - kidsDown) + '枚!', W / 2, H * 0.53, 44, C.white);
      else txt('BEST ' + game.best, W / 2, H * 0.53, 36, C.white);
    }
  });

  game.onStart(function () {
    startBgm();
    state = S.ATTRACT;
    demoMode = true;
    initGame();
    phase = 'play';
  });
})(game);
