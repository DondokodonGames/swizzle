// J-N641vs3-0004v2-sakura-burst-shutter.js
// 花ごと桜の連写かぞえ — 舞い落ちる花びらの雨に混じって花ごと落ちてくる桜を数え、シャッターを押し続けて同じ枚数だけ連写する
// 操作: 花吹雪の間は見て数えるだけ。降り終わったらシャッターボタンを押し続けると1コマずつ連写の枚数が増え、数えた枚数で指を離す(社内メモ。画面には出さない)
// 終わり: 連写の枚数が花ごと落ちた桜の数とぴったりならCLEAR(部員3人の予想も並ぶ)。ずれる/押さずに時間切れでGAME OVER
// @mechanic: counting
// @theme: sakura_path_blossom_burst_count
// 世界観: 春の桜並木の遊歩道で、写真部の部員がカメラを構えたまま、舞い落ちる花びらに混じって花ごと落ちてくる桜の数を数え、その数だけ連写して部員仲間の予想と勝負する
// 残るもの: 正誤(CLEAR/GAME OVER) + 連写した枚数と正解・部員より近かった人数のスコア
// スタイル: 2010s FLAT MOBILE
// @art-direction: foliage

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2010s FLAT MOBILE: 影もグラデも使わないベタ塗り数色。丸角・余白・アイコン的な形。判定はUIの色の変化で示す
  var STYLE = { bg: ['#bfe6ff', '#f3e3c3'], main: ['#ff9fbd', '#2d3047', '#9fdc8e'], accent: ['#2ec4b6', '#ffd84a'] };
  var C = {
    sky: STYLE.bg[0], path: STYLE.bg[1], pink: STYLE.main[0], ink: STYLE.main[1], grass: STYLE.main[2],
    teal: STYLE.accent[0], yellow: STYLE.accent[1], white: '#ffffff', pinkL: '#ffd3e0', pinkD: '#ff7aa2', hill: '#a6d8c2',
    trunk: '#8a5a44', canopy: '#ffc2d4', canopy2: '#ffadc6', red: '#ff5d5d', grey: '#c9ccd8', body: '#3a3e5c'
  };

  var GAME_TITLE = 'SAKURA SNAP';
  var TIME_LIMIT = 12;              // 花吹雪8秒 + 構えて押すまで4秒
  var SHOWER_T = 8;
  var AIM_T = 4;
  var STEP = 0.28;                  // 連写1コマの間隔
  var MAX_SHOTS = 15;
  var STOP_T = 0.45, REVEAL_T = 1.8;
  var VF = { x: 60, y: 250, w: 960, h: 1050 };        // ファインダー
  var CAM = { x: 90, y: Math.round(H * 0.77), w: 900, h: 360 };
  var SHUT = { x: 560, y: Math.round(H * 0.865), r: 118 };
  var LCD = { x: 150, y: CAM.y + 70, w: 250, h: 210 };
  var ROW_Y = 1385;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var phase, ready, outro, ok, timeUp, sub, subT, showerT, showerLen, aimT, burstT, shots, answer, items, sched, gusts;
  var gustsDone, pairs, guesses, score, prevBest, shotFlash, lcdFlash, spawnAcc, lastDiff, demoCycle;

  var PETAL = [['.pp..', 'pppp.', '.pppp', '..pp.'], ['..p..', '.ppp.', '.ppp.', '..p..']];
  var PETAL_PALS = [{ p: C.pink }, { p: C.pinkL }];

  // 写真部の仲間(AI)と自分。張り切り屋/眠たがり/しっかり者
  var HANA = [
    ['..bbbb..', '.bbbbbb.', '.hhhhhh.', 'hssssssh', 'hsessesh', 'hcssssch', '.ssmmss.', '..uuuu..'],
    ['..bbbb..', '.bbbbbb.', '.hhhhhh.', 'hssssssh', 'hsessesh', 'hcssssch', '.smmmms.', '..uuuu..']
  ];
  var TAKU = [
    ['..hhhh..', '.hhhhhh.', 'hhhhhhhh', 'hssssssh', 'hggsggsh', 'hssssssh', '.ssmmss.', '..uuuu..'],
    ['..hhhh..', '.hhhhhh.', 'hhhhhhhh', 'hssssssh', 'hllsllsh', 'hssssssh', '.ssooss.', '..uuuu..']
  ];
  var REI = [
    ['..hhhh..', '.hhhhhhp', '.hhhhhhp', 'hssssshp', 'hsessesh', 'hssssssh', '.ssmmss.', '..uuuu..'],
    ['..hhhh..', '.hhhhhhp', '.hhhhhhp', 'hssssshp', 'hslsslsh', 'hssssssh', '.ssmmss.', '..uuuu..']
  ];
  var ME = [
    ['..kkkk..', '.kkkkkk.', 'kkkkkkkk', 'hssssssh', 'hsessesh', '.cccccc.', 'cccwwccc', '.cccccc.'],
    ['..kkkk..', '.kkkkkk.', 'kkkkkkkk', 'hssssssh', 'hsessesh', '.cccccc.', 'cccyyccc', '.cccccc.']
  ];
  var HANA_PAL = { b: C.pinkD, h: '#6b3a2a', s: '#ffe0c8', e: C.ink, c: C.pink, m: C.red, u: C.teal };
  var TAKU_PAL = { h: C.ink, s: '#ffe0c8', g: C.white, l: C.ink, m: C.red, o: C.red, u: C.yellow };
  var REI_PAL = { h: '#4a3020', p: '#4a3020', s: '#ffe0c8', e: C.ink, l: C.ink, m: C.red, u: C.pinkD };
  var ME_PAL = { k: C.teal, h: C.ink, s: '#ffe0c8', e: C.ink, c: C.body, w: C.sky, y: C.yellow };
  var MATES = [{ spr: HANA, pal: HANA_PAL, x: 170 }, { spr: TAKU, pal: TAKU_PAL, x: 380 }, { spr: REI, pal: REI_PAL, x: 590 }];
  var ME_X = 880;

  function label(s, x, y, sz, col, align) {
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function rrect(x, y, w, h, r, col) {
    game.draw.rect(x + r, y, w - r * 2, h, col);
    game.draw.rect(x, y + r, w, h - r * 2, col);
    game.draw.circle(x + r, y + r, r, col);
    game.draw.circle(x + w - r, y + r, r, col);
    game.draw.circle(x + r, y + h - r, r, col);
    game.draw.circle(x + w - r, y + h - r, r, col);
  }

  // ── 花吹雪の組み立て ──
  function buildShower(demoMode) {
    showerLen = demoMode ? 5 : SHOWER_T;
    var nB = demoMode ? 5 + demoCycle : 9 + Math.min(3, Math.floor(game.random(0, 4)));
    var t0 = 0.3, t1 = demoMode ? 2.8 : 5.6;
    sched = [];
    for (var i = 0; i < nB; i++) {
      var t = t0 + (t1 - t0) * (i / Math.max(1, nB - 1)) + game.random(-0.12, 0.12);
      sched.push({ t: Math.max(0.2, t), kind: 'blossom' });
    }
    var nP = demoMode ? 1 : 3;
    for (var k = 0; k < nP; k++) sched.push({ t: (demoMode ? 1.6 : 2.6) + k * 1.0 + game.random(0, 0.3), kind: 'pair' });
    sched.sort(function(a, b) { return a.t - b.t; });
    answer = nB;
    gusts = demoMode ? [1.8] : [3.0, 5.2];
    gustsDone = 0; pairs = 0;
    items = [];
    for (var p = 0; p < 40; p++) items.push(newPetal(game.random(VF.y, VF.y + VF.h)));
  }

  function newPetal(y) {
    return { kind: 'petal', x: game.random(VF.x, VF.x + VF.w), y: y, vy: game.random(140, 220), ph: game.random(0, 6.28), f: Math.floor(game.random(0, 2)) % 2, rot: 0, vr: 0 };
  }

  function windAt(t) {
    var w = 0;
    for (var i = 0; i < gusts.length; i++) {
      var p = (t - gusts[i]) / 1.0;
      if (p > 0 && p < 1) w = Math.max(w, Math.sin(p * Math.PI));
    }
    return w;
  }
  function gustWarn(t) {
    for (var i = 0; i < gusts.length; i++) if (t > gusts[i] - 0.6 && t < gusts[i]) return true;
    return false;
  }

  function initGame() {
    phase = 'ready'; ready = 0.8; outro = 0; ok = false; timeUp = false;
    score = 0; prevBest = game.best; shotFlash = 0; lcdFlash = 0; spawnAcc = 0; lastDiff = 0;
    shots = 0; burstT = 0; aimT = 0; showerT = 0; guesses = null;
    if (demoCycle === undefined) demoCycle = 0;
    buildShower(state === S.ATTRACT);
    sub = 'shower';
  }

  function stepItems(dt, demoMode) {
    var t = showerT;
    var wind = windAt(t) * 460;
    if (sub === 'shower') {
      while (sched.length && sched[0].t <= t) {
        var s = sched.shift();
        if (s.kind === 'pair') pairs++;
        items.push({ kind: s.kind, x: game.random(VF.x + 140, VF.x + VF.w - 260), y: VF.y - 40, vy: s.kind === 'blossom' ? (demoMode ? 400 : game.random(420, 500)) : 300, ph: game.random(0, 6.28), rot: game.random(0, 6.28), vr: game.random(2, 4) * (game.random(0, 1) < 0.5 ? -1 : 1), f: 0 });
      }
      spawnAcc += dt * (demoMode ? 10 : 8 + 16 * Math.min(1, t / showerLen));
      while (spawnAcc >= 1) { spawnAcc -= 1; items.push(newPetal(VF.y - 20)); }
    }
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.y += it.vy * dt;
      it.x += (Math.sin(game.time.elapsed * 2 + it.ph) * (it.kind === 'petal' ? 50 : 30) + wind) * dt;
      it.rot += it.vr * dt * (1 + windAt(t) * 3);
      if (it.y > VF.y + VF.h + 40 || it.x > VF.x + VF.w + 60) items.splice(i, 1);
    }
  }

  function blossomsLeft() {
    for (var i = 0; i < items.length; i++) if (items[i].kind === 'blossom') return true;
    return sched.length > 0;
  }

  function stepRound(dt, demoMode) {
    if (shotFlash > 0) shotFlash -= dt;
    if (lcdFlash > 0 && sub !== 'stop') lcdFlash = Math.max(0, lcdFlash - dt * 2);
    if (sub === 'shower') {
      showerT += dt;
      var before = gustsDone;
      for (var g = 0; g < gusts.length; g++) if (showerT >= gusts[g]) gustsDone = Math.max(gustsDone, g + 1);
      if (!demoMode && gustWarn(showerT) && !gustWarn(showerT - dt)) game.audio.tone(220, 0.5, { wave: 'triangle', volume: 0.05, slide: 260 });
      if (!demoMode && gustsDone > before) game.audio.play('se_jump', 0.25);
      stepItems(dt, demoMode);
      if (showerT >= showerLen || (showerT > showerLen - 0.6 && !blossomsLeft())) {
        sub = 'aim'; aimT = 0;
        guesses = [answer + (gustsDone >= 2 ? 2 : 1), Math.max(1, answer - 2), answer + (pairs >= 2 ? 1 : 0)];
        if (!demoMode) game.audio.play('se_powerup', 0.3);
      }
    } else if (sub === 'aim') {
      aimT += dt;
      stepItems(dt, demoMode);
      if (aimT >= AIM_T) {
        timeUp = true; shots = 0; lastDiff = -answer; lcdFlash = 1;
        sub = 'stop'; subT = STOP_T;
        game.audio.play('se_break', demoMode ? 0.15 : 0.4);
      }
    } else if (sub === 'burst') {
      burstT += dt;
      stepItems(dt * 0.3, demoMode);
      while (sub === 'burst' && burstT >= STEP) {
        burstT -= STEP;
        shoot(demoMode);
        if (shots >= MAX_SHOTS) commit(demoMode);
      }
    } else if (sub === 'stop') {
      // hit-stop: 液晶の枚数を白く光らせて止める(押し直しても延びない)
      subT -= dt;
      if (subT <= 0) {
        sub = 'reveal'; subT = REVEAL_T;
        game.feedback.bad(LCD.x + LCD.w / 2, LCD.y + 40, { text: timeUp ? 'TIME UP' : 'MISS', flashColor: C.red });
      }
    } else if (sub === 'reveal') {
      subT -= dt;
      if (subT <= 0) {
        if (demoMode) { demoCycle = (demoCycle + 1) % 2; initGame(); }
        else finish(ok);
      }
    }
  }

  function startBurst(demoMode) {
    if (sub !== 'aim') return false;
    sub = 'burst'; shots = 0; burstT = 0;
    shoot(demoMode);
    return true;
  }

  function shoot(demoMode) {
    shots++;
    shotFlash = 0.08;
    game.audio.tone(1700, 0.02, { wave: 'square', volume: demoMode ? 0.015 : 0.05 });
    game.audio.tone(700, 0.03, { wave: 'square', volume: demoMode ? 0.01 : 0.04 });
    if (!demoMode && shots % 5 === 0) {
      game.audio.play('se_milestone', 0.3);
      game.fx.popup(String(shots), LCD.x + LCD.w / 2, LCD.y - 40, { color: C.teal, size: 64 });
    }
  }

  // 指を離した枚数で答える(本番・デモ共用)
  function commit(demoMode) {
    if (sub !== 'burst') return;
    lastDiff = shots - answer;
    if (shots === answer) {
      ok = true;
      sub = 'reveal'; subT = REVEAL_T;
      var beat = 0;
      for (var i = 0; i < guesses.length; i++) if (guesses[i] !== answer) beat++;
      var pts = 1000 + Math.max(0, Math.round((AIM_T - aimT) * 100)) + beat * 150;
      if (!demoMode) score = pts;
      game.feedback.good(SHUT.x, SHUT.y - 160, { text: (aimT < 1.5 ? 'PERFECT' : 'GOOD') + ' +' + pts, color: C.teal, count: 18 });
    } else {
      ok = false; lcdFlash = 1;
      sub = 'stop'; subT = STOP_T;
      game.audio.play('se_break', demoMode ? 0.15 : 0.45);
    }
  }

  function finish(win) {
    if (phase !== 'play') return;
    ok = win; phase = 'outro'; outro = 1.4;
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      for (var i = 0; i < 7; i++) game.fx.burst(game.random(VF.x + 100, VF.x + VF.w - 100), game.random(VF.y + 100, VF.y + VF.h - 200), { color: i % 2 ? C.pink : C.yellow, count: 20, speed: 420 });
    } else game.audio.play('se_failure', 0.6);
  }

  // ── 入力 ──
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.6); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; demoCycle = 0; initGame(); demo.t = 0; return; }
    if (phase !== 'play' || sub === 'shower') game.audio.play('se_tap', 0.06);
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || phase !== 'play') return;
    if (y > CAM.y - 40 && startBurst(false)) game.fx.burst(SHUT.x, SHUT.y, { color: C.white, count: 6, speed: 120 });
    else game.audio.tone(150, 0.04, { wave: 'square', volume: 0.03 });
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || phase !== 'play') return;
    if (sub === 'burst') { game.audio.play('se_tap', 0.3); commit(false); }
  });

  // ── ATTRACT: 実ロジックで落ちてくる花ごとの桜を指でさして数え、1周目はぴったり連写(CLEAR)、2周目は1枚押しすぎて外す ──
  var demo = { t: 0, gx: W * 0.6, gy: H * 0.6 };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt) { demoCycle = 0; initGame(); demo.gx = W * 0.6; demo.gy = H * 0.6; }
    stepRound(dt, true);
    var tx = demo.gx, ty = demo.gy, k = Math.min(1, dt * 7);
    if (sub === 'shower') {
      var best = null;
      for (var i = 0; i < items.length; i++) if (items[i].kind === 'blossom' && items[i].y < VF.y + VF.h - 100 && (!best || items[i].y < best.y)) best = items[i];
      if (best) { tx = best.x + 20; ty = best.y + 70; k = Math.min(1, dt * 10); }
    } else if (sub === 'aim') {
      tx = SHUT.x; ty = SHUT.y;
      if (aimT > 0.6 && Math.hypot(demo.gx - tx, demo.gy - ty) < 30) startBurst(true);
    } else if (sub === 'burst') {
      tx = SHUT.x; ty = SHUT.y;
      var want = demoCycle === 0 ? answer : answer + 1;
      if (shots >= want) commit(true);
    }
    demo.gx += (tx - demo.gx) * k; demo.gy += (ty - demo.gy) * k;
  }

  // ── 描画 ──
  function drawScene() {
    var t = game.time.elapsed;
    var bend = windAt(showerT) * 40 + (gustWarn(showerT) ? Math.sin(t * 20) * 6 : 0);
    // 空・遠くの丘・芝(ハードストップのベタ塗り帯)
    game.draw.gradient(0, H, [[0, C.sky], [0.36, C.sky], [0.36, C.hill], [0.42, C.hill], [0.42, C.grass], [1, C.grass]]);
    game.draw.circle(860, 400, 60, C.white);
    game.draw.circle(920, 410, 44, C.white);
    game.draw.circle(800, 414, 40, C.white);
    // 遊歩道(奥ほど細い)
    for (var y = 800; y < VF.y + VF.h; y += 20) {
      var p = (y - 800) / (VF.y + VF.h - 800);
      var hw = 110 + p * 380;
      game.draw.rect(W / 2 - hw, y, hw * 2, 20, C.path);
    }
    // 桜並木(奥の小さい木→手前の大きい木)
    var trees = [[360, 690, 70], [720, 690, 70], [250, 700, 110], [830, 700, 110], [110, 720, 170], [970, 720, 170]];
    for (var i = 0; i < trees.length; i++) {
      var tr = trees[i], s = tr[2] / 170;
      game.draw.rect(tr[0] - 16 * s, tr[1] - 140 * s, 32 * s, 140 * s + 100 * s, C.trunk);
      var cx = tr[0] + bend * s, cy = tr[1] - 190 * s;
      game.draw.circle(cx, cy, tr[2], C.canopy);
      game.draw.circle(cx - tr[2] * 0.6, cy + tr[2] * 0.2, tr[2] * 0.7, C.canopy2);
      game.draw.circle(cx + tr[2] * 0.6, cy + tr[2] * 0.15, tr[2] * 0.72, C.canopy2);
      game.draw.circle(cx, cy - tr[2] * 0.4, tr[2] * 0.7, C.canopy);
    }
    // 街灯とベンチ
    game.draw.rect(300, 880, 14, 200, C.ink);
    game.draw.circle(307, 872, 20, C.yellow);
    rrect(640, 1040, 220, 34, 12, C.trunk);
    game.draw.rect(660, 1074, 14, 40, C.trunk);
    game.draw.rect(826, 1074, 14, 40, C.trunk);
    // 突風の予告: 左端から流れる白い線
    if (gustWarn(showerT) || windAt(showerT) > 0.05) {
      for (var w = 0; w < 7; w++) {
        var wy = VF.y + 140 + w * 130;
        var wx = VF.x + ((t * 900 + w * 160) % (VF.w + 200)) - 100;
        rrect(wx, wy, 150, 12, 6, C.white);
      }
    }
  }

  function drawBlossom(x, y, rot, scale) {
    var r = 34 * scale;
    for (var i = 0; i < 5; i++) {
      var a = rot + i * Math.PI * 2 / 5;
      game.draw.circle(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5 + 5, C.pinkD);
    }
    for (var j = 0; j < 5; j++) {
      var b = rot + j * Math.PI * 2 / 5;
      game.draw.circle(x + Math.cos(b) * r * 0.55, y + Math.sin(b) * r * 0.55, r * 0.5, C.white);
    }
    game.draw.circle(x, y, r * 0.38, C.pinkD);
    game.draw.circle(x, y, r * 0.2, C.yellow);
  }

  function drawItems() {
    var t = game.time.elapsed;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.y < VF.y - 50 || it.y > VF.y + VF.h + 50) continue;
      if (it.kind === 'petal') {
        var f = (Math.floor(t * 6 + it.ph) % 2);
        game.draw.sprite(PETAL[f], PETAL_PALS[it.f], it.x, it.y, 6, { anchor: 'center' });
      } else if (it.kind === 'pair') {
        game.draw.circle(it.x + Math.cos(it.rot) * 12, it.y + Math.sin(it.rot) * 12, 14, C.pinkL);
        game.draw.circle(it.x - Math.cos(it.rot) * 12, it.y - Math.sin(it.rot) * 12, 14, C.pink);
      } else {
        drawBlossom(it.x, it.y, it.rot, 1);
      }
    }
  }

  function drawViewfinder() {
    var t = game.time.elapsed;
    // ファインダーの外を塗る(ベタの枠)
    game.draw.rect(0, 230, W, VF.y - 230, C.ink);
    game.draw.rect(0, VF.y + VF.h, W, CAM.y - VF.y - VF.h, C.white);
    game.draw.rect(0, VF.y, VF.x, VF.h, C.ink);
    game.draw.rect(VF.x + VF.w, VF.y, W - VF.x - VF.w, VF.h, C.ink);
    // 角の括弧と中央のピント枠
    var L = 80, th = 10;
    var corners = [[VF.x + 30, VF.y + 30, 1, 1], [VF.x + VF.w - 30, VF.y + 30, -1, 1], [VF.x + 30, VF.y + VF.h - 30, 1, -1], [VF.x + VF.w - 30, VF.y + VF.h - 30, -1, -1]];
    for (var i = 0; i < 4; i++) {
      var c = corners[i];
      game.draw.rect(Math.min(c[0], c[0] + c[2] * L), c[1] - th / 2, L, th, C.white);
      game.draw.rect(c[0] - th / 2, Math.min(c[1], c[1] + c[3] * L), th, L, C.white);
    }
    var fx = W / 2, fy = VF.y + VF.h / 2, fs = 60;
    game.draw.rect(fx - fs, fy - fs, 30, 6, C.white); game.draw.rect(fx + fs - 30, fy - fs, 30, 6, C.white);
    game.draw.rect(fx - fs, fy + fs - 6, 30, 6, C.white); game.draw.rect(fx + fs - 30, fy + fs - 6, 30, 6, C.white);
    if (sub === 'shower') game.draw.circle(VF.x + VF.w - 70, VF.y + 70, 16, Math.floor(t * 2) % 2 ? C.red : C.white);
    if (shotFlash > 0) game.draw.rect(VF.x, VF.y, VF.w, VF.h, C.white, Math.min(0.7, shotFlash * 8));
  }

  function drawMates() {
    var t = game.time.elapsed;
    var reveal = sub === 'reveal' || (phase === 'outro');
    var done = sub === 'reveal' ? subT < REVEAL_T * 0.45 : phase === 'outro' || state === S.RESULT;
    for (var i = 0; i < MATES.length; i++) {
      var m = MATES[i];
      var fr = 0;
      if (i === 0) fr = Math.floor(t * 4) % 2;                      // 張り切り屋はずっとしゃべる
      if (i === 1) fr = sub === 'shower' && Math.sin(t * 1.3) > 0.3 ? 1 : 0;   // 眠たがりはあくび
      if (i === 2) fr = Math.floor(t * 3) % 6 === 0 ? 1 : 0;         // しっかり者はまばたき
      var bob = i === 0 ? Math.abs(Math.sin(t * 6)) * 8 : Math.sin(t * 2 + i) * 3;
      game.draw.circle(m.x, ROW_Y + 10, 52, C.white);
      game.draw.sprite(m.spr[fr], m.pal, m.x, ROW_Y - bob, 10, { anchor: 'center' });
      if (reveal && guesses) bubble(m.x, ROW_Y - 105, guesses[i], done && guesses[i] === answer);
    }
    var mf = sub === 'burst' && Math.floor(t * 8) % 2 ? 1 : 0;
    game.draw.circle(ME_X, ROW_Y + 10, 52, C.teal);
    game.draw.sprite(ME[mf], ME_PAL, ME_X, ROW_Y, 10, { anchor: 'center' });
    if (reveal) bubble(ME_X, ROW_Y - 105, shots, done && ok);
  }

  function bubble(x, y, n, crown) {
    rrect(x - 62, y - 44, 124, 80, 22, C.white);
    game.draw.circle(x, y + 46, 12, C.white);
    label(String(n), x, y - 4, 52, crown ? C.teal : C.ink);
    if (crown) {
      game.draw.rect(x - 34, y - 78, 68, 20, C.yellow);
      for (var k = 0; k < 3; k++) game.draw.circle(x - 30 + k * 30, y - 82, 12, C.yellow);
    }
  }

  function drawReveal() {
    if (sub !== 'reveal') return;
    var shown = Math.min(answer, Math.floor((1 - subT / REVEAL_T) * 1.8 * answer) + 1);
    rrect(VF.x + 100, VF.y + 180, VF.w - 200, 560, 40, C.white);
    for (var i = 0; i < shown; i++) {
      var col = i % 5, row = Math.floor(i / 5);
      drawBlossom(VF.x + 230 + col * 150, VF.y + 300 + row * 150, i * 0.6, 1.1);
    }
    label(String(shown), W / 2, VF.y + 670, 110, C.pinkD);
    if (!ok && shown >= answer) {
      if (lastDiff < 0) label('あと' + (-lastDiff) + '輪!', W / 2, VF.y + 120, 70, C.red);
      else label('+' + lastDiff, W / 2, VF.y + 120, 70, C.red);
    }
  }

  function drawCamera() {
    var t = game.time.elapsed;
    rrect(CAM.x, CAM.y, CAM.w, CAM.h, 48, C.body);
    rrect(CAM.x + 30, CAM.y - 26, 200, 50, 20, C.body);
    // 液晶: 連写の枚数
    var g = lcdFlash > 0 ? lcdFlash * 20 : 0;
    rrect(LCD.x - g, LCD.y - g, LCD.w + g * 2, LCD.h + g * 2, 26, lcdFlash > 0 ? C.white : C.ink);
    var lcol = sub === 'burst' ? C.teal : (sub === 'stop' || (sub === 'reveal' && !ok) ? C.red : (sub === 'reveal' ? C.teal : C.grey));
    label(String(shots), LCD.x + LCD.w / 2, LCD.y + LCD.h / 2 + 6, 120, lcdFlash > 0 ? C.red : lcol);
    // コマ(撮った枚数だけ増えるフィルムの目盛り)
    for (var i = 0; i < MAX_SHOTS; i++) {
      var fx = CAM.x + 40 + i * 56, fy = CAM.y + CAM.h - 44;
      game.draw.rect(fx, fy, 44, 24, i < shots ? C.pink : C.ink);
    }
    // レンズ飾り
    game.draw.circle(860, CAM.y + 150, 90, C.ink);
    game.draw.circle(860, CAM.y + 150, 62, C.grey);
    game.draw.circle(860, CAM.y + 150, 34, C.ink);
    game.draw.circle(880, CAM.y + 130, 10, C.white);
    // シャッター: 構える時間は外側のリングが減っていく(残り時間)
    var active = sub === 'aim';
    if (active) {
      var left = Math.max(0, 1 - aimT / AIM_T);
      var warn = left < 0.2 && Math.floor(t * 8) % 2 === 0;
      var n = 36;
      for (var k = 0; k < n; k++) {
        if (k / n > left) break;
        var a = -Math.PI / 2 + k / n * Math.PI * 2;
        game.draw.circle(SHUT.x + Math.cos(a) * (SHUT.r + 30), SHUT.y + Math.sin(a) * (SHUT.r + 30), 10, warn ? C.red : C.yellow);
      }
    }
    var press = sub === 'burst';
    var pulse = active ? 1 + Math.sin(t * 8) * 0.05 : 1;
    game.draw.circle(SHUT.x, SHUT.y, (SHUT.r + 10) * pulse, active ? C.white : C.grey);
    game.draw.circle(SHUT.x, SHUT.y + (press ? 6 : 0), SHUT.r * (press ? 0.92 : 1), press ? C.pinkD : (active ? C.pink : C.grey));
    game.draw.circle(SHUT.x, SHUT.y + (press ? 6 : 0), SHUT.r * 0.45, C.white);
    drawBlossom(SHUT.x, SHUT.y + (press ? 6 : 0), t * (press ? 6 : 0.5), 0.9);
  }

  function drawHud() {
    var t = game.time.elapsed;
    game.draw.rect(0, 0, W, 230, C.white);
    label(String(score), 50, Math.round(H * 0.045), 62, C.ink, 'left');
    drawBlossom(700, 86, t, 1.2);
    label(sub === 'shower' ? '?' : String(answer), 790, 92, 60, C.pinkD, 'left');
    var used = sub === 'shower' ? showerT : showerLen + Math.min(AIM_T, aimT);
    var timeLeft = Math.max(0, TIME_LIMIT - used);
    var p = timeLeft / TIME_LIMIT;
    rrect(50, 168, W - 100, 30, 15, C.grey);
    if (p > 0.03) rrect(50, 168, Math.max(30, (W - 100) * p), 30, 15, p < 0.2 ? C.red : C.teal);
  }

  function drawAll() {
    drawScene(); drawItems(); drawViewfinder(); drawReveal(); drawMates(); drawCamera();
  }

  // ── メインループ ──
  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      if (phase === undefined) initGame();
      stepDemo(dt);
      drawAll();
      game.draw.hand(demo.gx, demo.gy, { press: sub === 'burst', scale: 14 });
      game.draw.rect(0, 0, W, 230, C.white);
      label(GAME_TITLE, W / 2, 92 + Math.sin(t * 2) * 5, 92, C.pinkD);
      label('HI-SCORE ' + game.best, W / 2, 182, 38, C.ink);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H - 46, 42, C.ink);
      else label('TAP TO START', W / 2, H - 46, 40, C.pinkD);
      return;
    }

    if (state === S.RESULT) {
      drawScene(); drawViewfinder(); drawMates(); drawCamera(); drawHud();
      rrect(110, 400, W - 220, 560, 48, C.white);
      label(ok ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, 500, 100, ok ? C.teal : C.red);
      label('SCORE ' + score, W / 2, 610, 58, C.ink);
      label(shots + ' / ' + answer, W / 2, 700, 56, ok ? C.teal : C.pinkD);
      if (score > prevBest && prevBest > 0) label('NEW RECORD', W / 2, 800, 54, C.pinkD);
      else label('BEST ' + Math.max(prevBest, score), W / 2, 800, 42, C.ink);
      if (!ok) label(lastDiff < 0 ? 'あと' + (-lastDiff) + '輪!' : '+' + lastDiff, W / 2, 885, 50, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H - 46, 40, C.ink);
      return;
    }

    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      stepRound(dt, false);
    } else if (phase === 'outro') {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { shots: shots, blossoms: answer, diff: lastDiff };
        if (ok) game.end.success(score, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawAll(); drawHud();
    if (phase === 'ready') label(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42, 120, C.pinkD);
    if (phase === 'outro') {
      rrect(110, 560, W - 220, 240, 48, C.white);
      label(ok ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, 640, 100, ok ? C.teal : C.red);
      label('SCORE ' + score, W / 2, 740, 50, C.ink);
    }
  });

  game.onStart(function() {
    // 並木道の散歩うた(オリジナル)。ゆったりした三角波とベース
    game.audio.melody([
      ['G4', 0.5], ['A4', 0.5], ['C5', 1], ['D5', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 0.5], ['A4', 0.5],
      ['G4', 1], ['E4', 1], ['G4', 0.5], ['A4', 0.5], ['C5', 1], ['A4', 0.5], ['G4', 0.5], ['C5', 2]
    ], { tempo: 120, wave: 'triangle', volume: 0.05, loop: true, bass: [['C3', 2], ['A2', 2], ['F2', 2], ['G2', 2]] });
    state = S.ATTRACT;
    initGame();
  });
})(game);
