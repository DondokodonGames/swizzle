// J-N6434-0043v2-stone-lantern-hoist.js
// 石灯籠の吊り組み — 門型クレーンが運ぶ部品を土台の真上で押さえて止め、押したまま下ろし、すき間がわずかになった所で離して静かに載せる
// 操作: 押した瞬間にクレーンの横移動が止まり、押している間だけ部品が下りる。離すとそこから落ちる。高すぎると割れ、下ろしすぎるとぶつかる(社内メモ。画面には出さない)
// 終わり: 台座・竿・火袋・笠を2基ぶん組み上げればCLEAR。ずれて落とす/高くから落として割る/ぶつけるのが3回、または時間切れでGAME OVER
// @mechanic: stack
// @theme: stoneyard_lantern_hoist
// 世界観: 夕暮れの石材店の展示場で、石工の跡取りが門型クレーンで吊り下ろされる台座・竿・火袋・笠を土台の真上でちょうどよく落として崩さず重ね、親方の見守る前で石灯籠を一基ずつ組み上げて展示の列に並べる
// 残るもの: 正誤(CLEAR/GAME OVER) + 組んだ基数・載せた部品数・PERFECT数・失敗数のスコア
// スタイル: MODE7 PSEUDO
// @art-direction: stone
var STYLE = { bg: ['#2a2350', '#e8875a', '#5e5e6a'], main: ['#c4c0b4', '#7a766c', '#4a6a4a'], accent: ['#ffd66a', '#ff5a4a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODE7 PSEUDO: 横ストリップを奥ほど圧縮した石畳の床、地平線から上は夕空のグラデ。少色
  var Q = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], floorA: STYLE.bg[2], floorB: '#4e4e5a', fog: '#c8907e',
    stone: STYLE.main[0], stoneD: STYLE.main[1], stoneDD: '#56534c', moss: STYLE.main[2],
    glow: STYLE.accent[0], bad: STYLE.accent[1], steel: '#d86a2a', steelD: '#8a3a1a', ink: '#14101e', white: '#ffffff', ok: '#7ae08a'
  };

  var GAME_TITLE = 'LANTERN HOIST';
  var TIME_LIMIT = 23;
  var LANTERNS = 2;
  var LIVES = 3;
  var HZ = Math.round(H * 0.4);            // 地平線
  var BEAM_Y = 300;
  var BASE_X = W / 2;
  var PLINTH_TOP = Math.round(H * 0.73);    // 組み立て台の上面
  var PLINTH_W = 330;
  var CARRY_GAP = 300;
  var SOFT = 40, HARD = 200;
  var PAD_Y = Math.round(H * 0.9);
  var PARTS = [
    { k: 'dai', w: 250, h: 80 },
    { k: 'sao', w: 72, h: 230 },
    { k: 'hib', w: 170, h: 130 },
    { k: 'kasa', w: 290, h: 100 }
  ];

  // ── sprites ───────────────────────────────────────────────────────
  var HEIR = [
    ['..wwwww...', '.whhhhhw..', '..hffffh..', '..fkffkf..', '..ffffff..', '...ffff...', '.nnnwwnnn.', 'nnnnwwnnnn', 'f.nnnnnn.f', '..nnnnnn..', '..pppppp..', '..pp..pp..', '..pp..pp..', '.kkk..kkk.'],
    ['..wwwww...', '.whhhhhw..', '..hffffh..', '..fkffkf..', '..ffffff..', '...ffff...', '.nnnwwnnn.', 'nnnnwwnnnf', '..nnnnnnf.', '..nnnnnn..', '..pppppp..', '.pp....pp.', '.pp....pp.', 'kkk....kkk']
  ];
  var HEIR_PAL = { w: '#ffffff', h: '#2a1a10', f: '#e8b890', k: '#14101e', n: '#2a3a7a', p: '#3a3440' };
  var MASTER = [
    ['...ffff...', '..ffffff..', '..fkffkf..', '..ffffff..', '..fmmmmf..', '...ffff...', '.aaaaaaaa.', 'aaaaaaaaaa', 'f.aaaaaa.f', '..aaaaaa..', '..pppppp..', '..pp..pp..', '.kkk..kkk.'],
    ['..........', '...ffff...', '..ffffff..', '..fkffkf..', '..ffffff..', '..fmmmmf..', '.aaaaaaaa.', 'aaaaaaaaaa', 'f.aaaaaa.f', '..aaaaaa..', '..pppppp..', '..pp..pp..', '.kkk..kkk.']
  ];
  var MASTER_PAL = { f: '#d8a070', k: '#14101e', m: '#e8e8e8', a: '#5a4a3a', p: '#3a3440' };
  var DOWN = ['..aaaa..', '..aaaa..', '..aaaa..', 'aaaaaaaa', '.aaaaaa.', '..aaaa..', '...aa...'];
  var ROCK = ['.ss.', 'ssss', 'sSss', '.ss.'];

  function say(s, x, y, sz, col, align) {
    game.draw.text(s, x + 4, y + 4, { size: sz, color: Q.ink, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  // ── yard world(実プレイとデモで共用) ──────────────────────────────
  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var y = {};
  var phase = 'ready', ready = 0.8, timeLeft = TIME_LIMIT, hitStop = 0, outro = 0, ok = false, why = '', score = 0, bestAtStart = 0, beepT = 0;

  function resetYard() {
    y.set = [];                 // 組み立て中の部品 {k, w, h, off}
    y.done = [];                // 展示済みの灯籠(部品列)
    y.cur = null;               // 吊っている/落ちている部品 {k,w,h,x,bot,state,t,vy,gapAtRelease}
    y.tx = 150; y.tdir = 1;     // トロリー位置と向き
    y.speed = 340;
    y.placed = 0; y.perfects = 0; y.misses = 0; y.pts = 0;
    y.away = null;              // 完成品を展示列へ運ぶ演出 {parts, t, slot}
    y.camZ = 0; y.lever = 0; y.nod = 0; y.shake = 0; y.junk = null; y.lit = 0;
    y.startSide = 0; y.respawn = 0;
    nextPart();
  }

  function stackTop() {
    var s = PLINTH_TOP;
    for (var i = 0; i < y.set.length; i++) s -= y.set[i].h;
    return s;
  }
  function topW() { return y.set.length ? y.set[y.set.length - 1].w : PLINTH_W; }
  function topX() { return y.set.length ? BASE_X + y.set[y.set.length - 1].off : BASE_X; }

  function nextPart() {
    var p = PARTS[y.set.length % PARTS.length];
    y.startSide = 1 - y.startSide;
    y.tx = y.startSide ? 930 : 150; y.tdir = y.startSide ? -1 : 1;
    var carryBot = Math.max(BEAM_Y + 60 + p.h, stackTop() - CARRY_GAP);
    y.cur = { k: p.k, w: p.w, h: p.h, x: y.tx, bot: BEAM_Y + p.h, goal: carryBot, state: 'enter', t: 0, vy: 0, gap: 0 };
  }

  function gapNow() { return y.cur ? stackTop() - y.cur.bot : 0; }

  // 押す: トロリーを止めて巻き下ろし開始
  function brake(live) {
    var c = y.cur;
    if (!c || c.state !== 'travel' || y.away) return false;
    c.state = 'lower'; c.t = 0; y.lever = 1;
    if (live) game.audio.play('se_tap', 0.4);
    return true;
  }
  // 離す: そこから落とす
  function letGo(live) {
    var c = y.cur;
    if (!c || c.state !== 'lower') return false;
    c.state = 'drop'; c.vy = 0; c.gap = gapNow(); y.lever = 0;
    if (live) game.audio.tone('C4', 0.06, { wave: 'square', volume: 0.06 });
    return true;
  }

  function stepCrane(dt, live) {
    var c = y.cur;
    if (y.lever > 0 && (!c || c.state !== 'lower')) y.lever = Math.max(0, y.lever - dt * 4);
    if (!c) return;
    c.t += dt;
    if (c.state === 'enter') {
      c.bot += (c.goal - c.bot) * Math.min(1, dt * 7);
      c.x = y.tx;
      if (c.t > 0.35) { c.bot = c.goal; c.state = 'travel'; }
    } else if (c.state === 'travel') {
      y.tx += y.tdir * y.speed * dt;
      if (y.tx > 930) { y.tx = 930; y.tdir = -1; }
      if (y.tx < 150) { y.tx = 150; y.tdir = 1; }
      c.x = y.tx;
    } else if (c.state === 'lower') {
      var g = gapNow();
      var v = Math.max(170, Math.min(560, g * 2.4));
      c.bot += v * dt;
      if (live && g < 100) {
        beepT -= dt;
        if (beepT <= 0) { beepT = 0.12; game.audio.tone('B5', 0.04, { wave: 'square', volume: 0.05 }); }
      }
      if (stackTop() - c.bot <= 0) { c.bot = stackTop(); judgeMiss('bump', live); }
    } else if (c.state === 'drop') {
      c.vy += 2800 * dt; c.bot += c.vy * dt;
      if (c.bot >= stackTop()) { c.bot = stackTop(); land(live); }
    }
  }

  function land(live) {
    var c = y.cur;
    var dx = c.x - topX();
    var tol = Math.max(30, Math.min(c.w, topW()) * 0.35);
    if (c.gap > HARD) { judgeMiss('crack', live); return; }
    if (Math.abs(dx) > tol) { judgeMiss('off', live); return; }
    var aligned = Math.abs(dx) <= 12, soft = c.gap <= SOFT;
    var perfect = aligned && soft;
    y.set.push({ k: c.k, w: c.w, h: c.h, off: (aligned ? topX() : c.x) - BASE_X });
    y.placed++;
    if (perfect) y.perfects++;
    var gain = perfect ? 150 : (soft || aligned ? 110 : 80);
    y.pts += gain;
    y.cur = null;
    y.speed += 22;
    var px = topX(), py = stackTop();
    if (live) {
      game.feedback.good(px, py - 70, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? Q.glow : Q.stone, count: perfect ? 16 : 8 });
      game.fx.popup('+' + gain, px + 170, py - 40, { color: Q.glow, size: 48 });
      if (!soft) game.fx.shake(6, 0.12);
    } else {
      game.fx.popup(perfect ? 'PERFECT' : 'GOOD', px, py - 80, { color: perfect ? Q.glow : Q.stone, size: 52 });
      game.fx.burst(px, py, { color: Q.stone, count: 8, speed: 200 });
    }
    y.nod = 0.6;
    if (y.set.length >= PARTS.length) {
      // 一基完成: 火袋に灯がともり、展示の列へ運ぶ
      y.lit = 1;
      y.pts += 200;
      if (live) {
        game.audio.play('se_milestone', 0.55);
        game.fx.popup(y.done.length + 1 + ' / ' + LANTERNS, W / 2, H * 0.2, { color: Q.glow, size: 80 });
      }
      y.away = { parts: y.set, t: 0, slot: y.done.length };
      y.set = [];
    } else nextPart();
  }

  function judgeMiss(kind, live) {
    var c = y.cur;
    y.junk = { k: c.k, w: c.w, h: c.h, x: c.x, bot: c.bot, kind: kind, t: 0, vx: kind === 'off' ? (c.x > topX() ? 260 : -260) : (kind === 'bump' ? 0 : 120), vy: kind === 'bump' ? -500 : -220 };
    y.cur = null; y.shake = 0.6;
    if (live) {
      y.misses++;
      if (kind === 'crack') game.audio.play('se_break', 0.45);
      if (y.misses >= LIVES) { finish(false, kind); return; }
      if (hitStop <= 0) hitStop = 0.4;
      game.feedback.bad(c.x, c.bot - c.h - 40, { text: 'MISS', color: Q.bad });
    } else {
      game.fx.popup('MISS', c.x, c.bot - c.h - 50, { color: Q.bad, size: 56 });
      game.fx.burst(c.x, c.bot - c.h / 2, { color: Q.bad, count: 10, speed: 220 });
    }
    y.respawn = 0.45;
  }

  function stepYard(dt, live) {
    if (y.nod > 0) y.nod -= dt;
    if (y.shake > 0) y.shake -= dt;
    if (y.junk) {
      var j = y.junk;
      j.t += dt; j.vy += 2400 * dt; j.bot += j.vy * dt; j.x += j.vx * dt;
      if (j.bot > PLINTH_TOP + 160) { j.bot = PLINTH_TOP + 160; j.vy = -Math.abs(j.vy) * 0.2; j.vx *= 0.5; }
      if (j.t > 1.2) y.junk = null;
    }
    if (y.respawn > 0 && !y.cur) {
      y.respawn -= dt;
      if (y.respawn <= 0 && !y.away) nextPart();
    }
    if (y.away) {
      y.away.t += dt;
      y.camZ += dt * 1.6;
      if (y.away.t >= 0.9) {
        y.done.push(y.away.parts); y.away = null; y.lit = 0;
        if (y.done.length >= LANTERNS) {
          if (live) finish(true, 'done');
        } else nextPart();
      }
    }
    stepCrane(dt, live);
  }

  // ── flow ──────────────────────────────────────────────────────────
  function finish(win, reason) {
    if (phase === 'stop' || phase === 'outro') return;
    ok = win; why = reason; phase = 'stop'; hitStop = 0.55;
    score = y.pts + y.perfects * 50 + (win ? Math.ceil(timeLeft) * 20 : 0);
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      game.fx.flash(Q.glow, 0.25);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(160, W - 160), game.random(HZ - 200, HZ + 200), { color: i % 2 ? Q.glow : Q.white, count: 20, speed: 420 });
    } else {
      var fx = y.junk ? y.junk.x : topX(), fy = y.junk ? y.junk.bot - 80 : stackTop() - 80;
      game.feedback.bad(fx, fy, { text: reason === 'time' ? 'TIME UP' : 'MISS', color: Q.bad, shake: 14 });
      game.audio.play('se_failure', 0.55);
    }
  }

  function startMusic() {
    game.audio.melody([
      ['D5', 1], ['F5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 0.5], ['F5', 0.5],
      ['D5', 1], ['C5', 0.5], ['D5', 0.5], ['F5', 1.5], ['R', 0.5],
      ['A4', 1], ['C5', 0.5], ['D5', 0.5], ['F5', 1], ['D5', 0.5], ['C5', 0.5], ['D5', 2]
    ], { tempo: 120, wave: 'triangle', volume: 0.05, loop: true, bass: [['D3', 2], ['A2', 2], ['C3', 2], ['D3', 2], ['F2', 2], ['A2', 2], ['D3', 2], ['D3', 2]] });
  }

  function initGame() {
    resetYard();
    phase = 'ready'; ready = 0.8; timeLeft = TIME_LIMIT; hitStop = 0; outro = 0; ok = false; why = ''; score = 0; beepT = 0;
    bestAtStart = game.best || 0;
  }

  // ── input(押す=止めて下ろす / 離す=落とす) ───────────────────────
  game.onTap(function(x, yy) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; initGame(); startMusic();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, yy) {
    if (state !== S.PLAYING) return;
    if (phase !== 'play' || hitStop > 0) { game.audio.tone('E4', 0.04, { wave: 'triangle', volume: 0.04 }); return; }
    if (!brake(true)) game.fx.burst(x, yy, { color: Q.stoneD, count: 4, speed: 100 });
  });
  game.onRelease(function(x, yy) {
    if (state !== S.PLAYING || phase !== 'play') return;
    if (letGo(true)) game.fx.burst(y.cur.x, y.cur.bot - y.cur.h - 20, { color: Q.white, count: 5, speed: 120 });
    else game.audio.tone('G3', 0.03, { wave: 'triangle', volume: 0.03 });
  });

  // ── ATTRACT demo: 実ロジックで遊ぶ。偶数周=真上で止めてそっと載せ、火袋と笠で一基完成 / 奇数周=高い所で離して竿を割る ──
  var demo = { t: 0, n: 0, kind: 0, hx: W / 2, hy: PAD_Y, press: false, end: 0, cycT: 0, prevDx: 0 };
  function setupDemo(kind) {
    resetYard();
    demo.kind = kind; demo.end = 0; demo.cycT = 0; demo.press = false;
    if (kind === 0) y.set = [{ k: 'dai', w: 250, h: 80, off: 0 }, { k: 'sao', w: 72, h: 230, off: 0 }];
    else y.set = [{ k: 'dai', w: 250, h: 80, off: 0 }];
    y.startSide = 1;
    nextPart();
  }
  function stepDemo(dt) {
    demo.t += dt;
    demo.cycT += dt;
    var over = demo.end > 1.3 || demo.cycT > 9;
    if (demo.t <= dt || over) { if (demo.t > dt) demo.n++; setupDemo(demo.n % 2); }
    stepYard(dt, false);
    var c = y.cur;
    if (y.junk || y.away || y.done.length) demo.end += dt;
    if (!c) { demo.press = false; demo.prevDx = 0; return; }
    var dxNow = c.x - topX();
    var crossed = c.state === 'travel' && demo.prevDx !== 0 && (dxNow > 0) !== (demo.prevDx > 0);
    demo.prevDx = c.state === 'travel' ? dxNow : 0;
    if (c.state === 'travel' && (Math.abs(dxNow) < 8 || crossed)) { brake(false); demo.press = true; }
    if (c.state === 'lower') {
      var g = gapNow();
      var early = demo.kind === 1 && g < 250;
      if (g < 22 || early) { letGo(false); demo.press = false; }
    }
    demo.hx += (W / 2 - demo.hx) * Math.min(1, dt * 4);
    demo.hy += ((demo.press ? PAD_Y : PAD_Y - 60) - demo.hy) * Math.min(1, dt * 8);
  }

  // ── drawing ───────────────────────────────────────────────────────
  function drawSky() {
    var t = game.time.elapsed;
    game.draw.gradient(0, HZ, [[0, Q.sky0], [0.75, '#a85a6a'], [1, Q.sky1]]);
    game.draw.circle(W * 0.78, HZ - 40, 70, Q.glow, 0.75);
    // 遠い山並み(2層)
    for (var x = 0; x < W; x += 24) {
      var h1 = 110 + Math.sin(x * 0.006 + 1.3) * 50 + Math.sin(x * 0.019) * 18;
      game.draw.rect(x, HZ - h1, 24, h1, '#4a3a6a', 0.75);
      var h2 = 60 + Math.sin(x * 0.011 + 4) * 30;
      game.draw.rect(x, HZ - h2, 24, h2, '#6a4a6a', 0.9);
    }
    for (var c = 0; c < 3; c++) game.draw.rect(((c * 420 + t * 12) % (W + 300)) - 200, 300 + c * 70, 220, 14, Q.sky1, 0.35);
  }

  // 床: 横ストリップを奥ほど圧縮した石畳(MODE7)
  function drawFloor() {
    var TILE = 240;
    for (var sy0 = HZ; sy0 < H; sy0 += 6) {
      var f = (sy0 - HZ + 3) / (H - HZ);
      var z = 1 / f;
      var row = Math.floor(z * 1.6 + y.camZ * 3);
      var even = row % 2 === 0;
      game.draw.rect(0, sy0, W, 6, even ? Q.floorA : Q.floorB);
      var tw = TILE * f;
      if (tw >= 14) {
        var n0 = Math.floor(-(W / 2) / tw) - 1;
        for (var n = n0; n < n0 + 60; n++) {
          var x = W / 2 + n * tw;
          if (x > W) break;
          if ((n + row) % 2 === 0) game.draw.rect(x, sy0, tw, 6, even ? Q.floorB : Q.floorA, 0.7);
        }
      }
      if (f < 0.25) game.draw.rect(0, sy0, W, 6, Q.fog, (0.25 - f) * 2.6);
    }
  }

  function trap(cx, bot, h, wTop, wBot, col, colL, scale) {
    var step = Math.max(2, 6 * scale);
    for (var s = 0; s < h; s += step) {
      var k = s / h;
      var w = wBot + (wTop - wBot) * k;
      game.draw.rect(cx - w / 2, bot - s - step, w, step + 1, col);
      game.draw.rect(cx - w / 2, bot - s - step, w * 0.22, step + 1, colL, 0.8);
    }
  }

  // 部品の描画(bot=下端のy)
  function drawPart(k, cx, bot, sc, hl, lit) {
    var stone = hl ? Q.white : Q.stone, dark = hl ? Q.white : Q.stoneD, light = hl ? Q.white : '#e4e0d4';
    if (k === 'dai') {
      game.draw.rect(cx - 125 * sc, bot - 36 * sc, 250 * sc, 36 * sc, dark);
      game.draw.rect(cx - 125 * sc, bot - 36 * sc, 50 * sc, 36 * sc, stone);
      trap(cx, bot - 36 * sc, 44 * sc, 150 * sc, 230 * sc, stone, light, sc);
      game.draw.rect(cx - 80 * sc, bot - 44 * sc, 160 * sc, 6 * sc, Q.moss, hl ? 0 : 0.8);
    } else if (k === 'sao') {
      game.draw.rect(cx - 36 * sc, bot - 230 * sc, 72 * sc, 230 * sc, stone);
      game.draw.rect(cx + 14 * sc, bot - 230 * sc, 22 * sc, 230 * sc, dark);
      game.draw.rect(cx - 46 * sc, bot - 128 * sc, 92 * sc, 18 * sc, dark);
      game.draw.rect(cx - 52 * sc, bot - 230 * sc, 104 * sc, 16 * sc, dark);
      game.draw.rect(cx - 52 * sc, bot - 16 * sc, 104 * sc, 16 * sc, dark);
    } else if (k === 'hib') {
      game.draw.rect(cx - 85 * sc, bot - 130 * sc, 170 * sc, 130 * sc, stone);
      game.draw.rect(cx + 45 * sc, bot - 130 * sc, 40 * sc, 130 * sc, dark);
      game.draw.rect(cx - 45 * sc, bot - 100 * sc, 90 * sc, 70 * sc, lit ? Q.glow : Q.stoneDD);
      if (lit) game.draw.circle(cx, bot - 65 * sc, 110 * sc, Q.glow, 0.3);
      game.draw.rect(cx - 2 * sc, bot - 100 * sc, 4 * sc, 70 * sc, dark);
      game.draw.rect(cx - 95 * sc, bot - 12 * sc, 190 * sc, 12 * sc, dark);
    } else if (k === 'kasa') {
      trap(cx, bot - 10 * sc, 66 * sc, 70 * sc, 290 * sc, stone, light, sc);
      game.draw.rect(cx - 145 * sc, bot - 22 * sc, 290 * sc, 22 * sc, dark);
      game.draw.rect(cx - 150 * sc, bot - 36 * sc, 22 * sc, 18 * sc, dark);
      game.draw.rect(cx + 128 * sc, bot - 36 * sc, 22 * sc, 18 * sc, dark);
      game.draw.circle(cx, bot - 88 * sc, 20 * sc, stone);
      game.draw.rect(cx - 3 * sc, bot - 118 * sc, 6 * sc, 14 * sc, dark);
    }
  }

  function drawLantern(parts, cx, bot, sc, lit) {
    var b = bot;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      drawPart(p.k, cx + p.off * sc, b, sc, false, lit && p.k === 'hib');
      b -= p.h * sc;
    }
  }

  function slotPos(slot) {
    return slot === 0 ? { x: 230, bot: HZ + 150, sc: 0.42 } : { x: 850, bot: HZ + 150, sc: 0.42 };
  }

  function drawExhibit() {
    for (var i = 0; i < y.done.length; i++) {
      var s = slotPos(i);
      game.draw.rect(s.x - 70, s.bot - 6, 140, 12, Q.ink, 0.35);
      drawLantern(y.done[i], s.x, s.bot, s.sc, true);
    }
    if (y.away) {
      var k = Math.min(1, y.away.t / 0.9);
      var e = k * k * (3 - 2 * k);
      var to = slotPos(y.away.slot);
      var sc = 1 + (to.sc - 1) * e;
      drawLantern(y.away.parts, BASE_X + (to.x - BASE_X) * e, PLINTH_TOP + (to.bot - PLINTH_TOP) * e, sc, true);
    }
  }

  function drawPlinthAndSet(flash) {
    var t = game.time.elapsed;
    var jig = y.shake > 0 ? Math.sin(t * 60) * 6 * y.shake : 0;
    game.draw.rect(BASE_X - PLINTH_W / 2 - 20, PLINTH_TOP + 70, PLINTH_W + 40, 18, Q.ink, 0.35);
    game.draw.rect(BASE_X - PLINTH_W / 2, PLINTH_TOP, PLINTH_W, 80, Q.stoneDD);
    game.draw.rect(BASE_X - PLINTH_W / 2, PLINTH_TOP, PLINTH_W, 10, Q.stoneD);
    var b = PLINTH_TOP;
    for (var i = 0; i < y.set.length; i++) {
      var p = y.set[i];
      drawPart(p.k, BASE_X + p.off + jig, b, 1, false, false);
      b -= p.h;
    }
    // 置き場所の目印(上面の中心)
    if (y.cur && !y.away) {
      var tx = topX(), ty = stackTop();
      game.draw.rect(tx - 4, ty - 4, 8, 8, Q.glow, 0.9);
      game.draw.rect(tx - 40, ty - 2, 80, 4, Q.glow, 0.5);
    }
    if (y.junk) {
      var j = y.junk;
      var hl = flash && Math.floor(t * 14) % 2 === 0;
      if (hl) game.draw.circle(j.x, j.bot - j.h / 2, Math.max(j.w, j.h) * 0.7, Q.white, 0.45);
      drawPart(j.k, j.x, j.bot, hl ? 1.1 : 1, hl, false);
      if (j.kind === 'crack') {
        game.draw.line(j.x - j.w * 0.3, j.bot - j.h, j.x + 10, j.bot - j.h * 0.4, Q.ink, 6);
        game.draw.line(j.x + 10, j.bot - j.h * 0.4, j.x + j.w * 0.2, j.bot, Q.ink, 6);
        for (var r = 0; r < 4; r++) game.draw.sprite(ROCK, { s: Q.stoneD, S: Q.stone }, j.x - 90 + r * 60, j.bot + 10 - (r % 2) * 20, 8, { anchor: 'center' });
      }
    }
  }

  function drawCrane() {
    var t = game.time.elapsed;
    // 門型クレーン(柱は手前、梁は上)
    game.draw.rect(40, BEAM_Y - 30, 34, PLINTH_TOP + 120 - BEAM_Y, Q.steelD);
    game.draw.rect(W - 74, BEAM_Y - 30, 34, PLINTH_TOP + 120 - BEAM_Y, Q.steelD);
    game.draw.rect(30, BEAM_Y - 44, W - 60, 40, Q.steel);
    game.draw.rect(30, BEAM_Y - 44, W - 60, 8, '#f0a06a');
    for (var k = 0; k < 14; k++) game.draw.line(50 + k * 72, BEAM_Y - 36, 86 + k * 72, BEAM_Y - 8, Q.steelD, 4);
    var c = y.cur;
    var tx = c ? c.x : y.tx;
    game.draw.rect(tx - 50, BEAM_Y - 8, 100, 40, Q.ink);
    game.draw.circle(tx - 30, BEAM_Y - 6, 10, Q.stoneD);
    game.draw.circle(tx + 30, BEAM_Y - 6, 10, Q.stoneD);
    if (!c) return;
    var partTop = c.bot - c.h;
    var hookY = c.state === 'drop' ? BEAM_Y + 40 + (partTop - BEAM_Y) * 0.4 : partTop - 18;
    for (var ly = BEAM_Y + 32; ly < hookY; ly += 22) game.draw.rect(tx - 4, ly, 8, 14, Q.stoneD);
    game.draw.circle(tx, hookY, 12, Q.ink);
    if (c.state !== 'drop') {
      game.draw.line(tx, hookY, c.x - c.w * 0.3, partTop + 4, Q.ink, 4);
      game.draw.line(tx, hookY, c.x + c.w * 0.3, partTop + 4, Q.ink, 4);
    }
    // 接地の影とすき間のものさし(押している間は色で高さを示す)
    var st = stackTop();
    var g = st - c.bot;
    game.draw.rect(c.x - c.w / 2, st - 6, c.w, 8, Q.ink, Math.max(0.12, 0.5 - g / 900));
    if (c.state === 'lower' || c.state === 'travel') {
      var col = g > HARD ? Q.stoneD : (g > SOFT ? Q.glow : Q.ok);
      var blink = c.state === 'lower' && g < 100 && Math.floor(t * 16) % 2 === 0;
      game.draw.rect(c.x + c.w / 2 + 20, c.bot, 12, Math.max(0, g), blink ? Q.bad : col, 0.85);
      game.draw.rect(c.x + c.w / 2 + 8, st - 3, 36, 6, Q.white, 0.8);
    }
    var aimHl = c.state === 'travel' && Math.abs(c.x - topX()) < 12;
    if (aimHl) game.draw.circle(c.x, c.bot - c.h / 2, Math.max(c.w, c.h) * 0.66, Q.white, 0.3);
    drawPart(c.k, c.x, c.bot, 1, false, false);
    if (c.state === 'travel' && Math.floor(t * 4) % 2 === 0) game.draw.rect(c.x - c.w / 2 - 6, c.bot - c.h - 6, c.w + 12, 5, Q.white, 0.8);
  }

  function drawPeople() {
    var t = game.time.elapsed;
    var pull = y.lever > 0.5;
    game.draw.rect(870, PAD_Y - 120, 110, 12, Q.ink, 0.3);
    game.draw.sprite(HEIR[pull ? 1 : Math.floor(t * 2) % 2], HEIR_PAL, 925, PAD_Y - 205 + Math.sin(t * 3) * 3, 11, { anchor: 'center' });
    // ウインチのレバー
    var lx = 840, ly = PAD_Y - 150;
    game.draw.rect(lx - 30, ly, 60, 40, Q.steelD);
    game.draw.line(lx, ly, lx + (pull ? 40 : -30), ly - 80, Q.ink, 10);
    game.draw.circle(lx + (pull ? 40 : -30), ly - 80, 14, Q.bad);
    // 親方(成功でうなずき、失敗で首を振る)
    var mx = 150 + (y.shake > 0 ? Math.sin(t * 30) * 8 : 0);
    var fr = y.nod > 0 ? Math.floor(t * 8) % 2 : 0;
    game.draw.rect(100, PAD_Y - 120, 110, 12, Q.ink, 0.3);
    game.draw.sprite(MASTER[fr], MASTER_PAL, mx, PAD_Y - 200, 11, { anchor: 'center' });
  }

  function drawPad(pressing) {
    var t = game.time.elapsed;
    game.draw.circle(BASE_X, PAD_Y, 118, Q.ink, 0.5);
    game.draw.circle(BASE_X, PAD_Y, 104, pressing ? Q.glow : Q.stoneD, pressing ? 0.9 : 0.55 + 0.1 * Math.sin(t * 4));
    game.draw.sprite(DOWN, { a: pressing ? Q.ink : Q.white }, BASE_X, PAD_Y + (pressing ? 8 : 0), 14, { anchor: 'center' });
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 228, Q.ink, 0.88);
    game.draw.rect(0, 224, W, 4, Q.steel);
    var partsDone = y.done.length * PARTS.length + (y.away ? PARTS.length : y.set.length);
    say(partsDone + ' / ' + LANTERNS * PARTS.length, W / 2, 70, 60, Q.glow);
    for (var i = 0; i < LANTERNS; i++) {
      var lit = i < y.done.length + (y.away ? 1 : 0);
      drawLantern([{ k: 'dai', h: 80, off: 0 }, { k: 'sao', h: 230, off: 0 }, { k: 'hib', h: 130, off: 0 }, { k: 'kasa', h: 100, off: 0 }], W / 2 - 60 + i * 120, 196, 0.13, lit);
    }
    say(String(Math.ceil(Math.max(0, timeLeft))), 60, 70, 50, Q.white, 'left');
    for (var l = 0; l < LIVES; l++) game.draw.sprite(ROCK, { s: l < LIVES - y.misses ? Q.stone : '#3a3644', S: l < LIVES - y.misses ? Q.white : '#3a3644' }, W - 70 - l * 60, 70, 10, { anchor: 'center' });
    say(String(y.pts), W - 60, 150, 36, Q.glow, 'right');
    var low = timeLeft < 5 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, 204, W - 120, 14, '#2a2638');
    game.draw.rect(60, 204, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 14, low ? Q.bad : Q.steel);
  }

  function drawScene(flash, pressing) {
    drawSky();
    drawFloor();
    drawExhibit();
    drawPlinthAndSet(flash);
    drawCrane();
    drawPeople();
    drawPad(pressing);
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, Q.ink, 0.1);
  }

  // ── main loop ─────────────────────────────────────────────────────
  game.onUpdate(function(dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(!!y.junk, demo.press);
      game.draw.hand(demo.hx, demo.hy, { press: demo.press, scale: 14 });
      game.draw.rect(0, 0, W, 228, Q.ink, 0.88);
      game.draw.rect(0, 224, W, 4, Q.steel);
      say(GAME_TITLE, W / 2, 88 + Math.sin(t * 2) * 6, 80, Q.glow);
      say('HI-SCORE ' + (game.best || 0), W / 2, 178, 36, Q.white);
      if (Math.floor(t * 1.8) % 2 === 0) say('► 100円 投入 ◄', W / 2, H * 0.975, 40, Q.glow);
      else say('INSERT COIN', W / 2, H * 0.975, 34, Q.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(false, false);
      game.draw.rect(90, 430, W - 180, 640, Q.ink, 0.85);
      game.draw.rect(90, 430, W - 180, 6, Q.steel);
      say(ok ? 'CLEAR' : 'GAME OVER', W / 2, 510, 92, ok ? Q.glow : Q.bad);
      say(y.done.length + ' / ' + LANTERNS, W / 2, 625, 64, Q.white);
      say('PERFECT ' + y.perfects, W / 2, 715, 44, Q.glow);
      say('MISS ' + y.misses, W / 2, 780, 44, Q.bad);
      say('SCORE ' + score, W / 2, 870, 54, Q.white);
      say('BEST ' + Math.max(bestAtStart, ok ? score : 0), W / 2, 950, 40, Q.stone);
      if (ok && score > bestAtStart && Math.floor(t * 4) % 2 === 0) say('NEW RECORD', W / 2, 1020, 44, Q.glow);
      if (Math.floor(t * 2) % 2 === 0) say('TAP TO CONTINUE', W / 2, H * 0.975, 38, Q.white);
      return;
    }

    // ── PLAYING ──
    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (hitStop > 0) hitStop -= dt;
      else {
        if (!y.away || y.done.length + 1 < LANTERNS) timeLeft -= dt;
        stepYard(dt, true);
        if (phase === 'play' && timeLeft <= 0) { timeLeft = 0; finish(false, 'time'); }
      }
    } else if (phase === 'stop') {
      hitStop -= dt;
      if (hitStop <= 0) { phase = 'outro'; outro = 1.3; }
    } else if (phase === 'outro') {
      outro -= dt;
      if (y.junk) { y.junk.t = Math.min(y.junk.t, 1); }
      if (ok && Math.random() < dt * 6) game.fx.burst(game.random(100, W - 100), game.random(HZ - 300, HZ + 300), { color: Q.glow, count: 12, speed: 360 });
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { lanterns: y.done.length, parts: y.placed, perfect: y.perfects, missed: y.misses };
        if (ok) game.end.success(score, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawScene(phase === 'stop' || hitStop > 0, !!(y.cur && y.cur.state === 'lower'));
    drawHud();
    if (phase === 'ready') say(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42, 110, Q.glow);
    if (phase === 'outro') {
      game.draw.rect(0, 520, W, 300, Q.ink, 0.82);
      say(ok ? 'CLEAR' : 'GAME OVER', W / 2, 600, 96, ok ? Q.glow : Q.bad);
      say('SCORE ' + score, W / 2, 700, 48, Q.white);
      if (ok && score > bestAtStart) say('NEW RECORD', W / 2, 770, 44, Q.glow);
      else if (!ok) say('あと' + (LANTERNS * PARTS.length - y.done.length * PARTS.length - y.set.length) + '個!', W / 2, 770, 48, Q.white);
    }
  });

  game.onStart(function() {
    startMusic();
    state = S.ATTRACT;
    initGame();
    demo.t = 0;
  });
})(game);
