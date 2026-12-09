// J-GC4-0021v2-flooded-bookshop-boxes.js
// 浸水古本屋の箱積み — 水に浮いて流れてくる本の箱をつまんで店主の足元の山へ載せ、せり上がる水より高く立ち続けて大事な一冊を守る
// 操作: 水面に浮かぶ箱を指で押さえてつまみ、山の真上まで運んで離すと積める(山からはみ出すと滑り落ちる)。平たい箱は安定、背の高い箱は高さが稼げるが細い(社内メモ。画面には出さない)
// 終わり: 雨がやむまで(時間いっぱい)水に足元を取られなければCLEAR。水が足元に届く/山がかたむいて倒れると本がぬれてGAME OVER
// @mechanic: stack
// @theme: flooded_bookshop_box_stack
// 世界観: 梅雨の大雨で床上まで水が上がってきた古本屋で、店主が水に浮いて流れてくる本の詰まった箱を崩さず積み上げ、その上に立って頭上の大事な一冊を濡らさず守り抜く
// 残るもの: 正誤(CLEAR/GAME OVER) + 積んだ箱数・PERFECT数・水面との余裕のスコア
// スタイル: HYPERCASUAL 3D
// @art-direction: wood
var STYLE = { bg: ['#fbf7f0', '#efe6d8', '#e2d3bd'], main: ['#4fb0ff', '#e8904a', '#ffffff'], accent: ['#ff5a5f', '#ffc83d'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HYPERCASUAL 3D: 淡い背景に単色の丸い塊、真下に柔らかい影。つまめる範囲は見た目どおり
  var P = {
    wall: STYLE.bg[0], wall2: STYLE.bg[1], wood: STYLE.bg[2], woodD: '#c9ad86', water: STYLE.main[0], waterL: '#a8dcff', waterD: '#2f86d6',
    box: STYLE.main[1], boxL: '#f8b87a', boxD: '#b0602a', tape: '#f3e2b8', white: STYLE.main[2], red: STYLE.accent[0], gold: STYLE.accent[1],
    ink: '#3a3442', shadow: '#5a4a3a', rain: '#9fb4c8'
  };

  var GAME_TITLE = 'BOOK ABOVE WATER';
  var TIME_LIMIT = 20;
  var FLOOR_Y = 1500;                     // 店の床(ワールド座標)
  var SURF_SCREEN = Math.round(H * 0.77); // 水面を画面のこの高さに保つ(親指ゾーンの上端)
  var STACK_X = 380;
  var BASE = { w: 250, h: 110 };
  var GRAB_PAD = 36;
  var KINDS = [{ w: 230, h: 78 }, { w: 170, h: 118 }, { w: 118, h: 168 }];

  // ── sprites ───────────────────────────────────────────────────────
  var KEEPER = [
    ['.f......f.', '.f.hhhh.f.', '.fhhhhhhf.', '..hffffh..', '..gfgfgf..', '..ffffff..', '...ffff...', '.cccccccc.', '.cccaaccc.', '..caaaac..', '..caaaac..', '...pppp...', '...p..p...', '..kk..kk..'],
    ['.f......f.', '.f.hhhh.f.', '.fhhhhhhf.', '..hffffh..', '..gfgfgf..', '..ffoff...', '...ffff...', '.cccccccc.', '.cccaaccc.', '..caaaac..', '..caaaac..', '...pppp...', '..p....p..', '.kk....kk.']
  ];
  var KEEPER_HOP = ['.f......f.', '.f.hhhh.f.', '.fhhhhhhf.', '..hffffh..', '..gfgfgf..', '..ffffff..', '...ffff...', '.cccccccc.', '.cccaaccc.', '..caaaac..', '..pppppp..', '.pp....pp.', '.kk....kk.', '..........'];
  var KEEPER_PAL = { f: '#f2c9a0', h: '#d8d8e0', g: '#3a3442', o: '#3a3442', c: '#8a6a9a', a: '#5a8a6a', p: '#4a4a5a', k: '#3a3442' };
  var BOOK = ['rrrrrrrrrr', 'ryyyyyyyyr', 'rrrrrrrrrr', 'rrryyyyrrr', 'rrrrrrrrrr', 'rwwwwwwwwr'];
  var BOOK_PAL = { r: '#d8343a', y: '#ffc83d', w: '#fff6e0' };
  var BOOK_WET = { r: '#6a7a9a', y: '#8a9aba', w: '#c8d8e8' };
  var BOOK_HL = { r: '#ffffff', y: '#ffffff', w: '#ffffff' };

  function label(s, x, y, sz, col, align) {
    game.draw.text(s, x, y + 5, { size: sz, color: 'rgba(58,52,66,0.25)', bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  // 丸角の塊 + 柔らかい影
  function blob(x, y, w, h, col, colTop, rad) {
    var r = Math.min(rad, w / 2, h / 2);
    game.draw.rect(x - w / 2 + r, y - h / 2, w - r * 2, h, col);
    game.draw.rect(x - w / 2, y - h / 2 + r, w, h - r * 2, col);
    game.draw.circle(x - w / 2 + r, y - h / 2 + r, r, col);
    game.draw.circle(x + w / 2 - r, y - h / 2 + r, r, col);
    game.draw.circle(x - w / 2 + r, y + h / 2 - r, r, col);
    game.draw.circle(x + w / 2 - r, y + h / 2 - r, r, col);
    if (colTop) game.draw.rect(x - w / 2 + r, y - h / 2 + 4, w - r * 2, Math.min(16, h * 0.18), colTop, 0.8);
  }

  // ── world ─────────────────────────────────────────────────────────
  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var f = {};
  var phase = 'ready', ready = 0.8, hitStop = 0, outro = 0, ok = false, why = '', score = 0, bestAtStart = 0, fiveShown = false, dripT = 0;

  function resetShop(isDemo) {
    f.t = 0; f.demo = !!isDemo;
    f.waterY = FLOOR_Y - 10; f.camY = 0; f.fast = false;
    f.stack = [{ w: BASE.w, h: BASE.h, off: 0 }];
    f.boxes = []; f.held = null; f.drop = null; f.gx = 0; f.gy = 0;
    f.spawnT = 0.2; f.kindN = 0;
    f.wave = { x: -999, warn: 0, next: 5.5, amp: 0 };
    f.hop = 0; f.perfects = 0; f.placed = 0; f.slips = 0; f.lean = 0;
    f.wet = false; f.focusBook = false; f.ripples = [];
  }

  function stackH() { var s = 0; for (var i = 0; i < f.stack.length; i++) s += f.stack[i].h; return s; }
  function topInfo() { var t = f.stack[f.stack.length - 1]; return { x: STACK_X + t.off, y: FLOOR_Y - stackH(), w: t.w }; }
  function sy(wy) { return wy - f.camY; }
  function waveAt(x) { return f.wave.amp * Math.exp(-Math.pow((x - f.wave.x) / 130, 2)); }
  function surfAt(x) { return f.waterY - waveAt(x) + Math.sin(x * 0.012 + f.t * 2.4) * 6; }
  function margin() { return surfAt(STACK_X) - topInfo().y; }
  function riseRate() { return f.demo ? (f.fast ? 90 : 40) : 30 + f.t * 2.2; }

  function comLean() {
    var m = 0, s = 0;
    for (var i = 1; i < f.stack.length; i++) { var a = f.stack[i].w * f.stack[i].h; m += a; s += f.stack[i].off * a; }
    return m ? s / (m + BASE.w * BASE.h) : 0;
  }

  function spawnBox(kind, x) {
    var k = KINDS[kind];
    var bx = x === undefined ? W + k.w / 2 + 10 : x;
    f.boxes.push({ w: k.w, h: k.h, x: bx, y: surfAt(bx) - k.h * 0.2, vx: -(105 + f.t * 4), bob: game.random(0, 6), state: 'float', vy: 0 });
  }

  function stepSpawner(dt) {
    if (f.demo) return;
    f.spawnT -= dt;
    var reachable = 0;
    for (var i = 0; i < f.boxes.length; i++) if (f.boxes[i].state === 'float' && f.boxes[i].x < W - 40) reachable++;
    if (f.spawnT <= 0 || reachable === 0 && f.spawnT < 0.7) {
      // 序盤は平たい箱多め、後半は背の高い箱が増える
      var roll = game.random(0, 1), tallBias = Math.min(0.45, 0.15 + f.t * 0.02);
      var kind = roll < tallBias ? 2 : (roll < tallBias + 0.35 ? 1 : 0);
      spawnBox(kind);
      f.spawnT = Math.max(0.85, 1.3 - f.t * 0.025);
    }
  }

  function stepWave(dt, live) {
    var wv = f.wave;
    if (f.demo) return;
    if (wv.warn > 0) {
      wv.warn -= dt;
      if (wv.warn <= 0) { wv.x = W + 160; wv.amp = 62; }
      return;
    }
    if (wv.amp > 0) {
      wv.x -= 560 * dt;
      if (wv.x < -300) { wv.amp = 0; wv.next = game.random(3.2, 4.4); }
      return;
    }
    wv.next -= dt;
    if (wv.next <= 0) {
      wv.warn = 0.7;
      if (live) game.audio.tone('D2', 0.6, { wave: 'sawtooth', volume: 0.06, slide: 30 });
    }
  }

  // ── つまむ / 運ぶ / 離す(実プレイ・デモ共用) ─────────────────────
  function grabAt(x, y) {
    if (f.held || f.drop) return false;
    var wy = y + f.camY;
    for (var i = f.boxes.length - 1; i >= 0; i--) {
      var b = f.boxes[i];
      if (b.state !== 'float') continue;
      if (Math.abs(x - b.x) <= b.w / 2 + GRAB_PAD && Math.abs(wy - b.y) <= b.h / 2 + GRAB_PAD) {
        f.held = b; b.state = 'held'; f.gx = b.x - x; f.gy = b.y - wy;
        return true;
      }
    }
    return false;
  }

  function dragTo(x, y) {
    var b = f.held;
    if (!b) return;
    var wy = y + f.camY + f.gy;
    b.x = Math.max(b.w / 2, Math.min(W - b.w / 2, x + f.gx));
    var tp = topInfo();
    // 山は固い: 横に重なっている間は山の上面より下へ入らない
    if (Math.abs(b.x - tp.x) < (tp.w + b.w) / 2 && wy + b.h / 2 > tp.y) wy = tp.y - b.h / 2;
    wy = Math.min(wy, surfAt(b.x) - b.h * 0.2);
    wy = Math.max(wy, f.camY + 300);
    b.y = wy;
  }

  function releaseHeld(live) {
    var b = f.held;
    if (!b) return;
    f.held = null;
    var tp = topInfo();
    if (Math.abs(b.x - tp.x) < (tp.w + b.w) / 2 && b.y + b.h / 2 <= tp.y + 6) {
      b.state = 'drop'; b.vy = 0; f.drop = b;
      return 'drop';
    }
    b.state = 'float';
    f.ripples.push({ x: b.x, t: 0 });
    return 'water';
  }

  function stepDrop(dt, live) {
    var b = f.drop;
    if (!b) return;
    b.vy += 2600 * dt; b.y += b.vy * dt;
    var tp = topInfo();
    if (b.y + b.h / 2 < tp.y) return;
    f.drop = null;
    var dx = b.x - tp.x;
    var tol = Math.min(tp.w, b.w) * 0.45;
    if (Math.abs(dx) <= tol) {
      var perfect = Math.abs(dx) <= 14;
      var idx = f.boxes.indexOf(b);
      if (idx >= 0) f.boxes.splice(idx, 1);
      f.stack.push({ w: b.w, h: b.h, off: (perfect ? tp.x : b.x) - STACK_X });
      f.placed++; f.hop = 0.28;
      if (perfect) f.perfects++;
      f.lean = comLean();
      onPlace(perfect, live);
    } else {
      // はみ出し: 滑り落ちて水に戻る(また拾える)
      b.y = tp.y - b.h / 2; b.state = 'slide'; b.vx = dx > 0 ? 380 : -380; b.vy = -260;
      f.slips++;
      onSlip(b, live);
    }
  }

  function onPlace(perfect, live) {
    var tp = topInfo();
    var px = tp.x, py = sy(tp.y);
    if (!live) {
      game.fx.popup(perfect ? 'PERFECT' : 'GOOD', px, py - 220, { color: perfect ? P.gold : P.white, size: 52 });
      game.fx.burst(px, py, { color: P.boxL, count: 10, speed: 220 });
      return;
    }
    game.feedback.good(px, py - 200, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? P.gold : P.white, count: perfect ? 16 : 9 });
    game.audio.play('se_jump', 0.3);
    if (!fiveShown && f.placed >= 5) {
      fiveShown = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('x' + f.placed, W / 2, H * 0.2, { color: P.gold, size: 80 });
    }
    if (Math.abs(f.lean) > BASE.w * 0.42) { f.focusBook = true; finish(false, 'tip'); }
  }

  function onSlip(b, live) {
    if (!live) {
      game.fx.popup('MISS', b.x, sy(b.y) - 80, { color: P.red, size: 52 });
      return;
    }
    if (hitStop <= 0) hitStop = 0.3;
    game.feedback.bad(b.x, sy(b.y) - 60, { text: 'MISS', color: P.red });
  }

  function stepBoxes(dt) {
    for (var i = f.boxes.length - 1; i >= 0; i--) {
      var b = f.boxes[i];
      if (b.state === 'float') {
        b.x += (b.vx - waveAt(b.x) * 2) * dt;
        b.bob += dt * 2.6;
        var target = surfAt(b.x) - b.h * 0.2 + Math.sin(b.bob) * 5;
        b.y += (target - b.y) * Math.min(1, dt * 8);
        if (b.x < -b.w) f.boxes.splice(i, 1);
      } else if (b.state === 'slide') {
        b.vy += 2400 * dt; b.y += b.vy * dt; b.x += b.vx * dt;
        if (b.y > surfAt(b.x) - b.h * 0.2) { b.state = 'float'; b.vx = -(105 + f.t * 4); f.ripples.push({ x: b.x, t: 0 }); }
      }
    }
    for (var r = f.ripples.length - 1; r >= 0; r--) { f.ripples[r].t += dt; if (f.ripples[r].t > 0.8) f.ripples.splice(r, 1); }
  }

  function stepShop(dt, live) {
    f.t += dt;
    if (f.hop > 0) f.hop -= dt;
    f.waterY -= riseRate() * dt;
    var want = Math.min(0, f.waterY - SURF_SCREEN);
    f.camY += (want - f.camY) * Math.min(1, dt * 3);
    stepWave(dt, live);
    stepSpawner(dt);
    stepBoxes(dt);
    stepDrop(dt, live);
    if (f.held) dragTo(f.hx || 0, f.hy || 0);
    var m = margin();
    if (live && m < 70) {
      dripT -= dt;
      if (dripT <= 0) { dripT = 0.35; game.audio.tone('A5', 0.05, { wave: 'sine', volume: 0.07 }); }
    }
    if (m <= 0 && !f.wet) {
      f.wet = true; f.focusBook = true;
      if (live) finish(false, 'wet');
      else { game.fx.burst(STACK_X, sy(topInfo().y) - 200, { color: P.waterL, count: 20, speed: 360 }); game.fx.popup('MISS', STACK_X, sy(topInfo().y) - 300, { color: P.red, size: 60 }); }
    }
  }

  // ── flow ──────────────────────────────────────────────────────────
  function calcScore() {
    return f.placed * 100 + f.perfects * 60 + Math.max(0, Math.round(margin())) + (ok ? 300 : 0);
  }

  function finish(win, reason) {
    if (phase === 'stop' || phase === 'outro') return;
    ok = win; why = reason; phase = 'stop'; hitStop = 0.55;
    if (f.held) { f.held.state = 'float'; f.held = null; }
    score = calcScore();
    game.audio.stopBgm();
    var bx = STACK_X + f.stack[f.stack.length - 1].off, by = sy(topInfo().y) - 230;
    if (win) {
      game.audio.play('se_success', 0.6);
      game.fx.flash(P.gold, 0.2);
      for (var i = 0; i < 5; i++) game.fx.burst(bx + game.random(-260, 260), by + game.random(-80, 200), { color: i % 2 ? P.gold : P.white, count: 18, speed: 420 });
    } else {
      f.wet = true;
      game.fx.burst(bx, by, { color: P.waterL, count: 26, speed: 420 });
      game.feedback.bad(bx, by - 60, { text: 'MISS', color: P.red, shake: 14 });
      game.audio.play('se_failure', 0.55);
    }
  }

  function startMusic() {
    game.audio.melody([
      ['A4', 0.5], ['C5', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['B4', 1],
      ['G4', 0.5], ['B4', 0.5], ['D5', 1], ['C5', 0.5], ['B4', 0.5], ['A4', 1]
    ], { tempo: 132, wave: 'triangle', volume: 0.05, loop: true, bass: [['A2', 2], ['E2', 2], ['G2', 2], ['A2', 2]] });
  }

  function initGame() {
    resetShop(false);
    spawnBox(0, 800);
    phase = 'ready'; ready = 0.8; hitStop = 0; outro = 0; ok = false; why = ''; score = 0;
    fiveShown = false; dripT = 0; bestAtStart = game.best || 0;
  }

  // ── input ─────────────────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; initGame(); startMusic();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; resetShop(true); demo.t = 0; return; }
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING) return;
    if (phase !== 'play' || hitStop > 0) { game.audio.tone('E4', 0.04, { wave: 'triangle', volume: 0.04 }); return; }
    f.hx = x; f.hy = y;
    if (grabAt(x, y)) {
      game.audio.play('se_tap', 0.35);
      game.fx.burst(x, y, { color: P.boxL, count: 5, speed: 120 });
    } else {
      f.ripples.push({ x: x, t: 0 });
      game.audio.tone('C5', 0.04, { wave: 'sine', volume: 0.05 });
    }
  });
  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !f.held) return;
    f.hx = x; f.hy = y;
    dragTo(x, y);
    // 山の真上に重なった瞬間だけ小さく鳴らす(位置合わせの手ごたえ)
    var aligned = Math.abs(f.held.x - topInfo().x) <= 14;
    if (aligned && !f.aligned) game.audio.tone('E6', 0.04, { wave: 'sine', volume: 0.06 });
    f.aligned = aligned;
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !f.held) return;
    if (phase !== 'play') { f.held.state = 'float'; f.held = null; return; }
    var res = releaseHeld(true);
    if (res === 'drop') game.audio.play('se_tap', 0.4);
    else game.audio.tone('G3', 0.08, { wave: 'sine', volume: 0.08, slide: -120 });
    f.aligned = false;
  });

  // ── ATTRACT demo: 実ロジックで箱を2つ運んで積み(真上=PERFECT / ずらし=GOOD)、手を止めると水が足元に届いて本がぬれる ──
  var demo = { t: 0, step: 0, hx: W * 0.7, hy: H * 0.8, press: false, wait: 0, end: 0, cycT: 0 };
  function setupDemo() {
    resetShop(true);
    f.waterY = FLOOR_Y + 60;
    spawnBox(1, 760); spawnBox(0, 1020);
    f.boxes[0].vx = -60; f.boxes[1].vx = -60;
    demo.step = 0; demo.wait = 0.5; demo.end = 0; demo.cycT = 0; demo.press = false;
  }
  function stepDemo(dt) {
    demo.t += dt;
    demo.cycT += dt;
    if (demo.t <= dt || demo.end > 1.3 || demo.cycT > 11) setupDemo();
    stepShop(dt, false);
    if (f.wet) { demo.end += dt; demo.press = false; return; }
    if (demo.wait > 0) { demo.wait -= dt; return; }
    var b = null;
    for (var i = 0; i < f.boxes.length; i++) if (f.boxes[i].state === 'float' || f.boxes[i].state === 'held') { b = f.boxes[i]; break; }
    var k = Math.min(1, dt * 7);
    if (demo.step === 0 || demo.step === 2) {
      if (!b) { demo.step = 4; return; }
      var bx = b.x, by = sy(b.y);
      demo.hx += (bx - demo.hx) * k; demo.hy += (by - demo.hy) * k;
      if (Math.abs(bx - demo.hx) < 14 && Math.abs(by - demo.hy) < 14) {
        demo.press = true; f.hx = demo.hx; f.hy = demo.hy;
        if (grabAt(demo.hx, demo.hy)) demo.step++;
      }
    } else if (demo.step === 1 || demo.step === 3) {
      var tp = topInfo();
      var aimX = tp.x + (demo.step === 3 ? 46 : 0);
      var aimY = sy(tp.y) - (f.held ? f.held.h / 2 : 60) - 70 - f.gy;
      demo.hx += (aimX - demo.hx) * Math.min(1, dt * 5); demo.hy += (aimY - demo.hy) * Math.min(1, dt * 5);
      f.hx = demo.hx; f.hy = demo.hy;
      dragTo(demo.hx, demo.hy);
      if (Math.abs(aimX - demo.hx) < 6 && Math.abs(aimY - demo.hy) < 10) {
        releaseHeld(false); demo.press = false; demo.step++; demo.wait = 0.45;
      }
    } else {
      f.fast = true;
      demo.hx += (W * 0.72 - demo.hx) * Math.min(1, dt * 3); demo.hy += (H * 0.62 - demo.hy) * Math.min(1, dt * 3);
    }
  }

  // ── drawing ───────────────────────────────────────────────────────
  var SPINE = ['#e46a5a', '#5aa0e4', '#f0b84a', '#6ac48a', '#a87ad8', '#e48ab8', '#4ac0c0', '#c8a070'];
  function drawShop() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, P.wall], [1, P.wall2]]);
    // 本棚(ワールド座標で上へ続く。水位とともに下へ流れる)
    var shelfH = 230;
    var startRow = Math.floor((f.camY + 230) / shelfH) - 1;
    for (var r = startRow; r < startRow + 10; r++) {
      var wy = r * shelfH;
      var yy = wy - f.camY;
      if (yy > H || yy + shelfH < 230) continue;
      game.draw.rect(0, yy + shelfH - 30, W, 20, P.woodD, 0.25);
      game.draw.rect(0, yy + shelfH - 40, W, 16, P.wood);
      for (var s = 0; s < 22; s++) {
        var bx = 20 + s * 48 + ((r * 7) % 3) * 6;
        var bh = 120 + ((s * 37 + r * 11) % 60);
        var bw = 34 + ((s + r) % 3) * 4;
        var col = SPINE[(s * 3 + r * 5) % SPINE.length];
        game.draw.rect(bx, yy + shelfH - 40 - bh, bw, bh, col, 0.32);
        game.draw.rect(bx + 6, yy + shelfH - 40 - bh + 14, bw - 12, 6, P.white, 0.3);
      }
    }
    // 雨の窓(固定。トラックのライトが予告)
    game.draw.rect(640, 250, 400, 220, P.ink, 0.15);
    blob(840, 360, 380, 200, '#c6d6e4', null, 24);
    for (var k = 0; k < 16; k++) {
      var rx = 660 + ((k * 53 + t * 60) % 360), ry = 270 + ((k * 97 + t * 900) % 170);
      game.draw.line(rx, ry, rx - 8, ry + 26, P.rain, 3);
    }
    if (f.wave.warn > 0 && Math.floor(t * 14) % 2 === 0) {
      game.draw.circle(1000, 420, 60, P.gold, 0.7);
      game.draw.circle(1000, 420, 110, P.gold, 0.25);
    }
    if (ok && phase !== 'play') game.draw.circle(900, 300, 120, P.gold, 0.35);
  }

  function drawStackAndKeeper() {
    var t = game.time.elapsed;
    var danger = Math.abs(f.lean) > BASE.w * 0.3;
    var sway = danger ? Math.sin(t * 9) * 6 : 0;
    var bottom = FLOOR_Y;
    for (var i = 0; i < f.stack.length; i++) {
      var b = f.stack[i];
      var cx = STACK_X + b.off + sway * i / Math.max(1, f.stack.length), cy = sy(bottom - b.h / 2);
      if (i === 0) {
        blob(cx, cy, b.w, b.h, '#a8784a', '#c8986a', 14);
        game.draw.rect(cx - b.w / 2 + 16, cy - 6, b.w - 32, 12, '#8a5a32');
      } else {
        blob(cx, cy, b.w, b.h, P.box, P.boxL, 14);
        game.draw.rect(cx - 10, cy - b.h / 2, 20, b.h, P.tape, 0.9);
        game.draw.rect(cx - b.w / 2 + 6, cy + b.h / 2 - 12, b.w - 12, 8, P.boxD, 0.5);
      }
      if (danger && Math.floor(t * 8) % 2 === 0) game.draw.rect(cx - b.w / 2, cy - b.h / 2, b.w, 6, P.red, 0.8);
      bottom -= b.h;
    }
    // 店主と本
    var tp = topInfo();
    var hopK = f.hop > 0 ? Math.sin((f.hop / 0.28) * Math.PI) : 0;
    var kx = tp.x + sway, ky = sy(tp.y) - 84 - hopK * 50;
    game.draw.rect(kx - 50, sy(tp.y) - 8, 100, 10, P.shadow, 0.18);
    var m = margin();
    var worried = m < 90;
    var spr = f.hop > 0 ? KEEPER_HOP : KEEPER[worried ? Math.floor(t * 8) % 2 : Math.floor(t * 2) % 2];
    game.draw.sprite(spr, KEEPER_PAL, kx, ky, 12, { anchor: 'center' });
    var hl = f.focusBook && phase === 'stop' && Math.floor(t * 14) % 2 === 0;
    var bookY = ky - 118 - (worried ? 14 + Math.sin(t * 20) * 4 : 0);
    if (hl) game.draw.circle(kx, bookY, 90, P.white, 0.6);
    game.draw.sprite(BOOK, hl ? BOOK_HL : (f.wet ? BOOK_WET : BOOK_PAL), kx, bookY, hl ? 13 : 10, { anchor: 'center' });
    if (!f.wet && !ok) game.draw.circle(kx, bookY, 70, P.gold, 0.12 + 0.06 * Math.sin(t * 4));
    // 足元の危険(水が近い): 赤い点滅と「!」
    if (worried && !f.wet && Math.floor(t * 8) % 2 === 0) {
      game.draw.circle(kx + 90, ky - 40, 30, P.red);
      label('!', kx + 90, ky - 40, 44, P.white);
    }
  }

  function drawBoxes(list) {
    for (var i = 0; i < f.boxes.length; i++) {
      var b = f.boxes[i];
      if ((b.state === 'held') !== list) continue;
      var x = b.x, y = sy(b.y);
      if (b.state === 'held') {
        game.draw.rect(x - b.w / 2, sy(topInfo().y) - 6, b.w, 8, P.shadow, Math.abs(x - topInfo().x) < (topInfo().w + b.w) / 2 ? 0.3 : 0);
        game.draw.circle(x, y, Math.max(b.w, b.h) * 0.62, P.white, 0.35);
      }
      blob(x, y, b.w, b.h, P.box, P.boxL, 14);
      game.draw.rect(x - 10, y - b.h / 2, 20, b.h, P.tape, 0.9);
      // つまめる合図: 白縁の明滅
      if (b.state === 'float' && Math.floor(game.time.elapsed * 3 + i) % 2 === 0) {
        game.draw.rect(x - b.w / 2 - 4, y - b.h / 2 - 4, b.w + 8, 6, P.white, 0.9);
      }
    }
    if (f.drop) {
      var d = f.drop;
      blob(d.x, sy(d.y), d.w, d.h, P.box, P.boxL, 14);
      game.draw.rect(d.x - 10, sy(d.y) - d.h / 2, 20, d.h, P.tape, 0.9);
    }
  }

  function drawWater() {
    var t = game.time.elapsed;
    for (var x = 0; x < W; x += 20) {
      var s = sy(surfAt(x + 10));
      game.draw.rect(x, s, 20, H - s, P.water, 0.82);
      game.draw.rect(x, s, 20, 10, P.waterL, 0.9);
    }
    // 予告中の波: 右端に盛り上がりの兆し
    if (f.wave.warn > 0) {
      var s2 = sy(f.waterY);
      game.draw.rect(W - 120, s2 - 50, 120, 50, P.waterL, Math.floor(t * 14) % 2 === 0 ? 0.6 : 0.2);
    }
    for (var r = 0; r < f.ripples.length; r++) {
      var rp = f.ripples[r];
      game.draw.circle(rp.x, sy(surfAt(rp.x)), 20 + rp.t * 120, P.white, 0.35 * (1 - rp.t / 0.8));
    }
    for (var d = 0; d < 10; d++) {
      var dx = (d * 113 + t * 50) % W;
      game.draw.rect(dx, sy(surfAt(dx)) + 40 + (d % 4) * 60, 40, 4, P.waterD, 0.35);
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 226, P.white, 0.92);
    game.draw.rect(0, 222, W, 4, P.wood);
    var timeLeft = Math.max(0, TIME_LIMIT - f.t);
    label(String(Math.ceil(timeLeft)), 70, 80, 60, P.ink, 'left');
    label('x' + f.placed, W / 2, 80, 64, P.box);
    var m = Math.max(0, Math.round(margin()));
    game.draw.rect(W - 300, 56, 240, 44, P.wall2);
    game.draw.rect(W - 300, 56, Math.min(240, m), 44, m < 70 ? P.red : P.water);
    game.draw.circle(W - 330, 78, 18, P.water);
    // 雨雲ゲージ(残り時間)
    game.draw.rect(60, 170, W - 120, 22, P.wall2);
    game.draw.rect(60, 170, (W - 120) * (timeLeft / TIME_LIMIT), 22, timeLeft < 5 ? P.red : P.rain);
    game.draw.circle(60 + (W - 120) * (timeLeft / TIME_LIMIT), 181, 26, P.rain);
  }

  function drawScene() {
    drawShop();
    drawStackAndKeeper();
    drawBoxes(false);
    drawWater();
    drawBoxes(true);
  }

  // ── main loop ─────────────────────────────────────────────────────
  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.hx, demo.hy, { press: demo.press, scale: 14 });
      game.draw.rect(0, 0, W, 226, P.white, 0.92);
      game.draw.rect(0, 222, W, 4, P.wood);
      label(GAME_TITLE, W / 2, 90 + Math.sin(t * 2) * 6, 76, P.water);
      label('HI-SCORE ' + (game.best || 0), W / 2, 176, 36, P.ink);
      if (Math.floor(t * 1.8) % 2 === 0) label('► 100円 投入 ◄', W / 2, 1860, 44, P.white);
      else label('INSERT COIN', W / 2, 1860, 38, P.gold);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      blob(W / 2, 830, W - 180, 640, P.white, null, 40);
      label(ok ? 'CLEAR' : 'GAME OVER', W / 2, 600, 92, ok ? P.water : P.red);
      label('x' + f.placed, W / 2, 710, 64, P.box);
      label('PERFECT ' + f.perfects, W / 2, 800, 44, P.gold);
      label('MISS ' + f.slips, W / 2, 865, 44, P.red);
      label('SCORE ' + score, W / 2, 955, 54, P.ink);
      label('BEST ' + Math.max(bestAtStart, ok ? score : 0), W / 2, 1035, 40, P.ink);
      if (ok && score > bestAtStart && Math.floor(t * 4) % 2 === 0) label('NEW RECORD', W / 2, 1100, 44, P.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, 1860, 40, P.white);
      return;
    }

    // ── PLAYING ──
    if (phase === 'ready') {
      ready -= dt;
      f.camY += (Math.min(0, f.waterY - SURF_SCREEN) - f.camY) * Math.min(1, dt * 3);
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (hitStop > 0) hitStop -= dt;
      else {
        stepShop(dt, true);
        if (phase === 'play' && f.t >= TIME_LIMIT) { f.t = TIME_LIMIT; finish(true, 'rain'); }
      }
    } else if (phase === 'stop') {
      hitStop -= dt;
      if (hitStop <= 0) { phase = 'outro'; outro = 1.3; }
    } else if (phase === 'outro') {
      outro -= dt;
      if (ok) {
        f.waterY += 160 * dt;
        if (Math.random() < dt * 6) game.fx.burst(game.random(100, W - 100), game.random(300, 1000), { color: P.gold, count: 12, speed: 360 });
      }
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { boxes: f.placed, perfect: f.perfects, slipped: f.slips, margin: Math.max(0, Math.round(margin())) };
        if (ok) game.end.success(score, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawScene();
    drawHud();
    if (phase === 'ready') label(ready > 0.35 ? 'READY?' : 'GO!', W / 2, 760, 116, P.water);
    if (phase === 'outro') {
      blob(W / 2, 700, W - 120, 280, P.white, null, 36);
      label(ok ? 'CLEAR' : 'GAME OVER', W / 2, 650, 96, ok ? P.water : P.red);
      label('SCORE ' + score, W / 2, 750, 48, P.ink);
      if (ok && score > bestAtStart) label('NEW RECORD', W / 2, 805, 40, P.red);
      else if (!ok) label('あと' + Math.ceil(TIME_LIMIT - f.t) + '秒!', W / 2, 805, 44, P.red);
    }
  });

  game.onStart(function() {
    startMusic();
    state = S.ATTRACT;
    resetShop(true);
    demo.t = 0;
  });
})(game);
