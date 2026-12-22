// J-N641-0008v2-banquet-stool-bulb.js
// 宴会場の丸椅子のぼり — 二階通路の先輩が落とす丸椅子を台車ごと左右に動いて受け、揺れを抑えて8脚積み、てっぺんに登って切れた電球を替える
// 操作: 画面の左半分/右半分をタップすると台車が1列ずつ動く。動かすと塔のてっぺんが逆向きに揺れるので、落ちてくる前に早めに移って揺れを収める(社内メモ。画面には出さない)
// 終わり: 8脚積んでシャンデリアの真下へ運び、登って電球を替えればCLEAR。3脚取りこぼす/塔が傾きすぎてくずれる/時間切れでGAME OVER
// @mechanic: stack
// @theme: banquet_stool_bulb_swap
// 世界観: 老舗ホテルの宴会場で、新人の宴会係が二階通路の先輩が一脚ずつ落とす客用の丸椅子を台車で受けて崩さず積み上げ、その上に乗って天井の飾り照明の切れた電球を替える
// 残るもの: 正誤(CLEAR/GAME OVER) + 積んだ脚数・PERFECT数・取りこぼし数のスコア
// スタイル: 90s PRE-RENDER
// @art-direction: light
var STYLE = { bg: ['#140e10', '#2a1c1e', '#4a3428'], main: ['#c89850', '#8a2a2a', '#e8dcc0'], accent: ['#ffd878', '#e04a3a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s PRE-RENDER: 背景は動かない1枚絵(粒状ノイズ・金属のハイライト)、キャラと椅子だけドットで動かす
  var C = {
    ink: '#0a0606', wallA: STYLE.bg[0], wallB: STYLE.bg[1], wallC: STYLE.bg[2], panel: '#3a2620', panelD: '#21140f',
    gold: STYLE.main[0], goldL: '#ffe8b0', goldD: '#6e5024', velvet: STYLE.main[1], velvetL: '#b8463c', cream: STYLE.main[2],
    carpet: '#4a1416', carpetL: '#6a2024', warm: STYLE.accent[0], bad: STYLE.accent[1], white: '#ffffff', glass: '#1c2436'
  };

  var GAME_TITLE = 'STOOL UP!';
  var TIME_LIMIT = 22;
  var NEEDED = 8;
  var LIVES = 3;
  var LANES = 5, LANE_W = 180;
  var FLOOR_Y = H * 0.75, DOLLY_H = 40, BASE_TOP = FLOOR_Y - DOLLY_H;
  var ST_H = 90, ST_W = 150;
  var CAT_Y = 400;
  var BULB_LANE = 3;
  var BULB_Y = 522;
  var COLLAPSE = 72;
  var CLIMB_T = 1.05;
  var PAD_Y = 1660;

  function laneX(i) { return W / 2 + (i - 2) * LANE_W; }

  // ── sprites ───────────────────────────────────────────────────────
  var STOOL = [
    '..gGGGGgggggg..',
    '.gRRRRRRRRRRRg.',
    'grrrrrrrrrrrrrg',
    'grrrrrrrrrrrrrg',
    '.ggggggggggggg.',
    '..l....l....l..',
    '..l....l....l..',
    '.l.....l.....l.',
    'll....lll....ll'
  ];
  var STOOL_PAL = { g: C.gold, G: C.goldL, R: C.velvetL, r: C.velvet, l: '#3a2414' };
  var STOOL_PAL_W = { g: C.white, G: C.white, R: C.white, r: '#ffd0c0', l: C.white };
  var STAFF = [
    ['...kkk...', '..kkkkk..', '..kfffk..', '..fkfkf..', '..fffff..', '...fff...', '..wwnww..', '.wwwnwww.', '.wwwwwww.', '.f.www.f.', '...ppp...', '...p.p...', '...p.p...', '..kk.kk..'],
    ['...kkk...', '..kkkkk..', '..kfffk..', '..fkfkf..', '..fffff..', '...fff...', '..wwnww..', '.wwwnwww.', '.wwwwwww.', '.f.www.f.', '...ppp...', '..p...p..', '..p...p..', '.kk...kk.']
  ];
  var STAFF_CLIMB = [
    ['...kkk...', '..kkkkk..', '..kkkkk..', '.f.kkk.f.', '.fwwwwwf.', '..wwwww..', '..wwwww..', '...www...', '...ppp...', '..pp.p...', '..p..pp..', '.kk...p..', '......kk.', '.........'],
    ['...kkk...', '..kkkkk..', '..kkkkk..', '.f.kkk.f.', '.fwwwwwf.', '..wwwww..', '..wwwww..', '...www...', '...ppp...', '...p.pp..', '..pp..p..', '..p...kk.', '.kk......', '.........']
  ];
  var STAFF_UP = ['.f.....f.', '.f.kkk.f.', '.wkkkkkw.', '.wkfffkw.', '..fkfkf..', '..fffff..', '...fff...', '..wwnww..', '..wwwww..', '...www...', '...ppp...', '...p.p...', '...p.p...', '..kk.kk..'];
  var STAFF_SIT = ['.........', '.........', '...kkk...', '..kkkkk..', '..kfffk..', '..fofof..', '..fffff..', '.f.fff.f.', '.fwwnwwf.', '..wwwww..', '..wwwww..', '..ppppp..', '.pp...pp.', 'kk.....kk'];
  var STAFF_PAL = { k: '#1a1210', f: '#f0c8a0', w: '#f0ece0', n: '#101010', p: '#24201e', o: C.white };
  var SENIOR = [
    ['...hhh...', '..hhhhh..', '..fffff..', '..fkfkf..', '..fmmmf..', '...fff...', '..bbwbb..', '.bbbwbbb.', '.bbbwbbb.', '.f.bbb.f.', '...bbb...', '...b.b...', '..kk.kk..'],
    ['...hhh...', '..hhhhh..', '..fffff..', '..fkfkf..', '..fmmmf..', '...fff...', '..bbwbb..', '.bbbwbbb.', '.bbbwbbb.', '.f.bbb.f.', '...bbb...', '..b...b..', '.kk...kk.']
  ];
  var SENIOR_UP = ['f.......f', 'f..hhh..f', '.bhhhhhb.', '.bfffffb.', '..fkfkf..', '..fmmmf..', '...fff...', '..bbwbb..', '.bbbwbbb.', '..bbwbb..', '...bbb...', '...b.b...', '..kk.kk..'];
  var SENIOR_PAL = { h: '#c8c8c8', f: '#e8b890', k: '#101010', m: '#d8d8d8', b: '#141418', w: C.white };
  var ARROW = ['....aa', '...aaa', '..aaaa', '.aaaaa', 'aaaaaa', '.aaaaa', '..aaaa', '...aaa', '....aa'];

  // 1枚絵の粒状ノイズ(位置は固定)
  var GRAIN = [];
  for (var gi = 0; gi < 150; gi++) GRAIN.push({ x: Math.floor(game.random(0, W)), y: Math.floor(game.random(230, H)), a: game.random(0.03, 0.09) });

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  // ── world(実プレイとデモで共用) ───────────────────────────────────
  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var w = {};
  var phase = 'ready', ready = 0.8, timeLeft = TIME_LIMIT, hitStop = 0, outro = 0, ok = false, why = '', score = 0, bestAtStart = 0, halfShown = false, creakT = 0;
  var padFlash = [0, 0];

  function resetWorld() {
    w.lane = 2; w.dx = laneX(2); w.swayX = 0; w.swayV = 0;
    w.stack = [];
    w.fall = null; w.drop = null; w.debris = [];
    w.senior = { x: laneX(2), lane: 2, phase: 'fetch', t: 0.2 };
    w.script = [];
    w.tossN = 0; w.perfects = 0; w.misses = 0; w.warn = 0; w.scriptOnly = false; w.fallenN = 0;
    w.mode = 'stack'; w.climb = 0; w.lit = 0; w.focus = null;
  }

  function comOff() {
    if (!w.stack.length) return 0;
    var s = 0;
    for (var i = 0; i < w.stack.length; i++) s += w.stack[i];
    return s / w.stack.length;
  }
  function omega() { return 7.5 / Math.sqrt(1 + 0.25 * w.stack.length); }
  function topY() { return BASE_TOP - w.stack.length * ST_H; }
  function stackedN() { return w.mode === 'tumble' ? w.fallenN : w.stack.length; }
  function stoolX(i) {
    var n = w.stack.length;
    return w.dx + w.stack[i] + w.swayX * (i + 1) / Math.max(1, n);
  }
  function topX() { return w.stack.length ? stoolX(w.stack.length - 1) : w.dx; }
  function aimTime() { return Math.max(0.5, 0.72 - w.stack.length * 0.03); }

  function planToss() {
    var L;
    if (w.script.length) L = w.script.shift();
    else {
      var n = w.stack.length;
      var reach = n < 2 ? 1 : (n < 5 ? 2 : 3);
      var d = 1 + Math.floor(game.random(0, reach));
      if (d > reach) d = reach;
      var dir = game.random(0, 1) < 0.5 ? -1 : 1;
      L = w.lane + dir * d;
      if (L < 0 || L >= LANES) L = w.lane - dir * d;
      if (game.random(0, 1) < 0.12) L = w.lane;
    }
    w.senior.lane = Math.max(0, Math.min(LANES - 1, L));
    w.senior.phase = 'walk'; w.senior.t = 0;
  }

  // 台車を1列動かす: 塔のてっぺんは逆向きに振られる(高いほど大きく、ゆっくり)
  function shuffle(dir, live) {
    if (w.mode !== 'stack' && w.mode !== 'carry') return false;
    var L = w.lane + dir;
    if (L < 0 || L >= LANES) {
      if (live) { game.audio.tone('C3', 0.08, { wave: 'square', volume: 0.08 }); game.fx.shake(4, 0.1); }
      return false;
    }
    w.lane = L;
    var n = w.stack.length;
    if (n) w.swayV += -dir * (18 + 4 * n) * omega();
    if (live) {
      game.audio.play('se_tap', 0.4);
      game.fx.burst(w.dx + dir * 60, FLOOR_Y, { color: C.goldL, count: 5, speed: 160 });
    }
    return true;
  }

  function stepSenior(dt, live) {
    var s = w.senior;
    if (w.mode !== 'stack') { s.phase = 'rest'; return; }
    s.t += dt;
    if (s.phase === 'fetch') {
      if (w.fall) s.t = 0;
      else if (w.scriptOnly && !w.script.length) s.phase = 'rest';
      else if (s.t >= 0.28) planToss();
    } else if (s.phase === 'walk') {
      var tx = laneX(s.lane), step = 1150 * dt;
      if (Math.abs(tx - s.x) <= step) {
        s.x = tx; s.phase = 'aim'; s.t = 0;
        if (live) game.audio.tone('E6', 0.06, { wave: 'square', volume: 0.06 });
      } else s.x += tx > s.x ? step : -step;
    } else if (s.phase === 'aim') {
      if (s.t >= aimTime()) {
        w.fall = { x: s.x, y: CAT_Y + 20, vy: 0 };
        s.phase = 'fetch'; s.t = 0; w.tossN++;
        if (live) game.audio.play('se_jump', 0.25);
      }
    }
  }

  function stepFall(dt, live) {
    var f = w.fall;
    if (!f) return;
    f.vy += 2500 * dt; f.y += f.vy * dt;
    var n = w.stack.length;
    if (f.y + ST_H < topY()) return;
    var offTop = n ? w.stack[n - 1] : 0;
    var rel = f.x - topX();
    var a = Math.abs(rel);
    var support = n ? ST_W : 220;
    w.fall = null;
    if (a <= support * 0.45) {
      var perfect = a <= 18;
      w.stack.push(perfect ? offTop : offTop + rel);
      if (perfect) {
        w.perfects++;
        for (var i = 0; i < w.stack.length; i++) w.stack[i] *= 0.82;
      }
      onLand(perfect, live);
    } else {
      w.drop = { x: f.x, y: f.y, vx: rel > 0 ? 240 : -240, vy: a <= support * 0.8 ? -420 : 0, t: 0, rest: false };
      onMiss(live);
    }
  }

  function stepDrop(dt) {
    var d = w.drop;
    if (d) {
      d.t += dt;
      if (!d.rest) {
        d.vy += 2500 * dt; d.y += d.vy * dt; d.x += d.vx * dt;
        if (d.y + ST_H >= FLOOR_Y + 60) {
          d.y = FLOOR_Y + 60 - ST_H;
          if (Math.abs(d.vy) > 500) { d.vy = -d.vy * 0.3; d.vx *= 0.5; }
          else { d.rest = true; }
        }
      }
      if (d.t > 1.6) w.drop = null;
    }
    for (var i = 0; i < w.debris.length; i++) {
      var p = w.debris[i];
      if (p.rest) continue;
      p.vy += 2200 * dt; p.y += p.vy * dt; p.x += p.vx * dt;
      if (p.y + ST_H >= FLOOR_Y + 40 + (i % 3) * 30) {
        p.y = FLOOR_Y + 40 + (i % 3) * 30 - ST_H;
        if (Math.abs(p.vy) > 400) { p.vy = -p.vy * 0.28; p.vx *= 0.5; } else p.rest = true;
      }
    }
  }

  function onLand(perfect, live) {
    var n = w.stack.length;
    var px = topX(), py = topY();
    if (!live) {
      game.fx.popup(perfect ? 'PERFECT' : 'GOOD', px, py - 60, { color: perfect ? C.warm : C.cream, size: 48 });
      game.fx.burst(px, py + 10, { color: C.goldL, count: 8, speed: 200 });
    } else {
      game.feedback.good(px, py - 50, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.warm : C.cream, count: perfect ? 14 : 8 });
      if (!halfShown && n >= NEEDED / 2) {
        halfShown = true;
        game.audio.play('se_milestone', 0.5);
        game.fx.popup(n + ' / ' + NEEDED, W / 2, H * 0.17, { color: C.warm, size: 72 });
      }
    }
    if (n >= NEEDED) {
      w.mode = 'carry';
      if (live) { game.audio.play('se_powerup', 0.5); game.fx.flash(C.warm, 0.15); }
    }
  }

  function onMiss(live) {
    w.misses++;
    w.focus = w.drop;
    if (!live) {
      game.fx.popup('MISS', w.drop.x, w.drop.y - 40, { color: C.bad, size: 52 });
      game.fx.burst(w.drop.x, w.drop.y, { color: C.bad, count: 8, speed: 180 });
      return;
    }
    if (w.misses >= LIVES) { finish(false, 'miss'); return; }
    if (hitStop <= 0) hitStop = 0.35;
    game.feedback.bad(w.drop.x, w.drop.y - 30, { text: 'MISS', color: C.bad });
  }

  function startTumble(live) {
    w.mode = 'tumble';
    var lean = comOff() + w.swayX * 0.45;
    var dir = lean > 0 ? 1 : -1;
    w.focus = w.stack.length ? { x: topX(), y: topY() } : null;
    w.fallenN = w.stack.length;
    for (var i = 0; i < w.stack.length; i++) {
      var h = i + 1;
      w.debris.push({ x: stoolX(i), y: BASE_TOP - h * ST_H, vx: dir * (60 + h * 55), vy: -120 - h * 30, rest: false });
    }
    w.stack = []; w.swayX = 0; w.swayV = 0;
    if (live) { game.audio.play('se_break', 0.5); finish(false, 'tumble'); }
  }

  function stepWorld(dt, live) {
    w.dx += (laneX(w.lane) - w.dx) * Math.min(1, dt * 12);
    if (w.stack.length) {
      var om = omega();
      var acc = -om * om * w.swayX - 2 * 0.25 * om * w.swayV;
      w.swayV += acc * dt; w.swayX += w.swayV * dt;
    }
    stepDrop(dt);
    if (w.mode === 'tumble') return;
    if (w.mode === 'climb') {
      w.climb += dt;
      if (w.climb >= CLIMB_T && !w.lit) {
        w.lit = 1;
        game.fx.burst(laneX(BULB_LANE), BULB_Y, { color: C.warm, count: 30, speed: 480 });
        game.fx.flash(C.warm, 0.3);
        if (live) { game.audio.play('se_powerup', 0.6); finish(true, 'lit'); }
        else game.fx.popup('CLEAR', W / 2, 600, { color: C.warm, size: 72 });
      }
      return;
    }
    var lean = Math.abs(comOff() + w.swayX * 0.45);
    w.warn = lean / COLLAPSE;
    if (live && w.warn > 0.7) {
      creakT -= dt;
      if (creakT <= 0) { creakT = 0.3; game.audio.tone('A2', 0.12, { wave: 'sawtooth', volume: 0.05, slide: -40 }); }
    }
    if (w.stack.length >= 2 && lean > COLLAPSE) { startTumble(live); return; }
    stepSenior(dt, live);
    stepFall(dt, live);
    if (w.mode === 'carry' && w.lane === BULB_LANE && Math.abs(w.dx - laneX(BULB_LANE)) < 6 && Math.abs(w.swayX) < 20) {
      w.mode = 'climb'; w.climb = 0;
      if (live) game.audio.play('se_jump', 0.4);
    }
  }

  // ── flow ──────────────────────────────────────────────────────────
  function calcScore() {
    var s = stackedN() * 100 + w.perfects * 50 + Math.max(0, LIVES - w.misses) * 40;
    if (w.lit) s += 300 + Math.ceil(timeLeft) * 20;
    return s;
  }

  function finish(win, reason) {
    if (phase === 'stop' || phase === 'outro') return;
    ok = win; why = reason; phase = 'stop'; hitStop = 0.55;
    score = calcScore();
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      for (var i = 0; i < 4; i++) game.fx.burst(game.random(120, W - 120), game.random(300, 900), { color: i % 2 ? C.warm : C.cream, count: 20, speed: 420 });
    } else {
      var fx = w.focus ? w.focus.x : W / 2, fy = w.focus ? w.focus.y : H * 0.5;
      game.feedback.bad(fx, fy - 40, { text: reason === 'time' ? 'TIME UP' : 'MISS', color: C.bad, shake: 14 });
      game.audio.play('se_failure', 0.55);
    }
  }

  function startMusic() {
    game.audio.melody([
      ['G4', 1], ['B4', 0.5], ['D5', 0.5], ['G5', 1], ['F#5', 1], ['E5', 0.5], ['D5', 0.5], ['B4', 1],
      ['C5', 1], ['E5', 0.5], ['G5', 0.5], ['E5', 1], ['D5', 2], ['R', 1]
    ], { tempo: 150, wave: 'triangle', volume: 0.05, loop: true, bass: [['G2', 1], ['D3', 1], ['D3', 1], ['D2', 1], ['A2', 1], ['A2', 1], ['C3', 1], ['G2', 1], ['G2', 1], ['D3', 1], ['D3', 1], ['D3', 1]] });
  }

  function initGame() {
    resetWorld();
    phase = 'ready'; ready = 0.8; timeLeft = TIME_LIMIT; hitStop = 0; outro = 0; ok = false; why = '';
    score = 0; halfShown = false; creakT = 0; bestAtStart = game.best || 0;
  }

  // ── input ─────────────────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; initGame(); startMusic();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    var dir = x < W / 2 ? -1 : 1;
    padFlash[dir < 0 ? 0 : 1] = 0.18;
    if (phase !== 'play' || hitStop > 0) { game.audio.tone('D4', 0.04, { wave: 'triangle', volume: 0.04 }); return; }
    shuffle(dir, true);
  });

  // ── ATTRACT demo: 実ロジックで遊ぶ。偶数周=早めに動いて受け、8脚目で照明の下へ運んで登る / 奇数周=動くのが遅れて取りこぼす ──
  var demo = { t: 0, kind: 0, gx: W / 2, gy: PAD_Y, press: 0, cool: 0, after: 0, cycT: 0, n: 0 };
  function setupDemo(kind) {
    resetWorld();
    w.scriptOnly = true;
    demo.kind = kind; demo.cool = 0.4; demo.after = 0; demo.cycT = 0;
    if (kind === 0) {
      w.stack = [0, 0, 6, -4, 0, 3]; w.lane = 1; w.dx = laneX(1);
      w.script = [2, 4];
    } else {
      w.stack = [0, 4]; w.lane = 2; w.dx = laneX(2);
      w.script = [3, 0];
    }
  }
  function ghostTap(dir) {
    shuffle(dir, false);
    padFlash[dir < 0 ? 0 : 1] = 0.18;
    demo.press = 0.2; demo.cool = 0.32;
    demo.gx = dir < 0 ? W * 0.25 : W * 0.75;
  }
  function stepDemo(dt) {
    demo.t += dt;
    demo.cycT += dt;
    var over = (demo.kind === 0 && w.lit && demo.after > 1.4) || (demo.kind === 1 && demo.after > 1.5) || demo.cycT > 10;
    if (demo.t <= dt || over) { if (demo.t > dt) demo.n++; setupDemo(demo.n % 2); }
    if (demo.press > 0) demo.press -= dt;
    demo.cool -= dt;
    stepWorld(dt, false);
    var s = w.senior;
    var want = 0;
    if (w.mode === 'stack' && (s.phase === 'walk' || s.phase === 'aim' || w.fall)) want = s.lane - w.lane;
    if (w.mode === 'carry') want = Math.abs(w.swayX) < 25 ? BULB_LANE - w.lane : 0;
    if (want !== 0 && demo.cool <= 0) {
      var late = demo.kind === 1 && w.tossN >= 1 && (s.phase === 'walk' || s.phase === 'aim');
      var lateNow = demo.kind === 1 && w.fall && w.fall.y + ST_H > topY() - 140;
      if (!late || lateNow) {
        ghostTap(want < 0 ? -1 : 1);
        if (lateNow) demo.cool = 5;
      }
    }
    if (want === 0 && demo.press <= 0) demo.gx += (W / 2 - demo.gx) * Math.min(1, dt * 3);
    if (w.lit || w.drop) demo.after += dt;
  }

  // ── drawing ───────────────────────────────────────────────────────
  function drawHall() {
    var t = game.time.elapsed;
    game.draw.gradient(0, FLOOR_Y, [[0, C.wallA], [0.35, C.wallB], [1, C.wallC]]);
    // 腰壁の羽目板と金の見切り
    for (var x = 0; x < W; x += 135) {
      game.draw.rect(x + 8, 1080, 119, FLOOR_Y - 1090, C.panel);
      game.draw.rect(x + 22, 1100, 91, FLOOR_Y - 1130, C.panelD);
      game.draw.line(x + 22, 1100, x + 113, 1100, C.goldD, 2);
    }
    game.draw.rect(0, 1066, W, 14, C.gold);
    game.draw.rect(0, 1066, W, 3, C.goldL);
    // アーチ窓の鏡(夜の窓)
    for (var a = 0; a < 3; a++) {
      var ax = 180 + a * 360;
      game.draw.circle(ax, 640, 120, C.goldD);
      game.draw.rect(ax - 120, 640, 240, 380, C.goldD);
      game.draw.circle(ax, 640, 108, C.glass);
      game.draw.rect(ax - 108, 640, 216, 370, C.glass);
      game.draw.line(ax, 540, ax, 1010, C.goldD, 4);
      game.draw.line(ax - 108, 780, ax + 108, 780, C.goldD, 4);
      game.draw.rect(ax - 80, 600, 20, 200, C.white, 0.06);
    }
    // 天井の蛇腹と二階通路(手すり)
    game.draw.rect(0, 228, W, 30, C.panelD);
    game.draw.rect(0, 254, W, 6, C.gold);
    game.draw.rect(0, CAT_Y, W, 22, C.panel);
    game.draw.rect(0, CAT_Y, W, 4, C.goldL);
    for (var b = 10; b < W; b += 48) game.draw.rect(b, CAT_Y + 22, 10, 46, C.goldD);
    game.draw.rect(0, CAT_Y + 66, W, 8, C.gold);
    // 絨毯(奥ほど詰まる横縞)
    game.draw.gradient(FLOOR_Y, H, [[0, C.carpet], [1, '#240809']]);
    var yy = FLOOR_Y, step = 10;
    while (yy < H) {
      game.draw.rect(0, yy, W, 2, C.carpetL, 0.5);
      yy += step; step += 6;
    }
    for (var m = 0; m < 9; m++) game.draw.circle(60 + m * 120, FLOOR_Y + 40, 6, C.goldD);
    // 立ち位置のテープ(照明の真下)
    game.draw.rect(laneX(BULB_LANE) - 70, FLOOR_Y + 6, 140, 8, C.warm, 0.35);
    // 粒状ノイズ
    for (var g = 0; g < GRAIN.length; g++) game.draw.rect(GRAIN[g].x, GRAIN[g].y, 2, 2, C.white, GRAIN[g].a);
    // 燭台の暖色グロー(ゆっくり脈打つ)
    var pulse = 0.05 + 0.02 * Math.sin(t * 1.2);
    game.draw.circle(60, 900, 150, C.warm, pulse);
    game.draw.circle(W - 60, 900, 150, C.warm, pulse);
  }

  function drawChandelier() {
    var t = game.time.elapsed;
    var cx = laneX(BULB_LANE);
    var lit = w.lit > 0;
    game.draw.line(cx, 228, cx, 400, C.goldD, 6);
    if (lit) { game.draw.circle(cx, 440, 330, C.warm, 0.12); game.draw.circle(cx, 440, 200, C.warm, 0.18); }
    game.draw.rect(cx - 150, 410, 300, 12, C.gold);
    game.draw.rect(cx - 150, 410, 300, 3, C.goldL);
    game.draw.circle(cx, 416, 34, C.gold);
    game.draw.circle(cx - 8, 408, 10, C.goldL);
    for (var i = -2; i <= 2; i++) {
      if (i === 0) continue;
      var bx = cx + i * 66;
      game.draw.line(bx, 422, bx, 450, C.gold, 4);
      game.draw.circle(bx, 462, 14, C.warm, lit ? 1 : 0.9);
      game.draw.circle(bx, 462, 26, C.warm, 0.18 + 0.05 * Math.sin(t * 3 + i));
      for (var c = 0; c < 3; c++) game.draw.rect(bx - 2, 478 + c * 12, 4, 8, '#c8e0ff', 0.6);
    }
    // 切れた電球(目的物)
    game.draw.line(cx, 440, cx, BULB_Y - 14, C.gold, 4);
    if (lit) {
      game.draw.circle(cx, BULB_Y, 22, C.white);
      game.draw.circle(cx, BULB_Y, 46, C.warm, 0.5);
    } else {
      game.draw.circle(cx, BULB_Y, 20, '#4a4440');
      game.draw.circle(cx - 6, BULB_Y - 6, 6, '#8a8480');
      if (Math.floor(t * 4) % 2 === 0) game.draw.circle(cx, BULB_Y, 34, C.white, w.mode === 'carry' ? 0.6 : 0.25);
    }
    // 目標の高さ(8脚ぶん)
    var gy = BASE_TOP - NEEDED * ST_H;
    for (var d = 0; d < W; d += 60) game.draw.rect(d, gy, 32, 4, C.warm, 0.35);
    // 照明の真下へ運ぶ合図: 光の柱
    if (w.mode === 'carry') {
      var a = 0.1 + 0.08 * Math.sin(t * 8);
      game.draw.rect(cx - 80, BULB_Y + 30, 160, FLOOR_Y - BULB_Y - 30, C.warm, a);
    }
  }

  function drawSenior() {
    var t = game.time.elapsed;
    var s = w.senior;
    var holding = s.phase === 'walk' || s.phase === 'aim';
    var sy = CAT_Y - 52;
    if (holding) {
      game.draw.sprite(SENIOR_UP, SENIOR_PAL, s.x, sy, 8, { anchor: 'center' });
      var lift = s.phase === 'aim' ? -8 * Math.sin(Math.min(1, s.t / aimTime()) * Math.PI * 3) : 0;
      game.draw.sprite(STOOL, STOOL_PAL, s.x, sy - 80 + lift, 6, { anchor: 'center' });
    } else {
      game.draw.sprite(SENIOR[Math.floor(t * 3) % 2], SENIOR_PAL, s.x, sy, 8, { anchor: 'center' });
    }
    // 落とす列の予告: 光の筋と着地点の輪(0.5〜0.7秒)
    if (s.phase === 'aim' || s.phase === 'walk') {
      var lx = laneX(s.lane);
      var blink = Math.floor(t * 12) % 2 === 0;
      var al = s.phase === 'aim' ? (blink ? 0.3 : 0.14) : 0.1;
      game.draw.rect(lx - ST_W / 2, CAT_Y + 74, ST_W, FLOOR_Y - CAT_Y - 74, C.warm, al);
      var ty = topY();
      game.draw.rect(lx - ST_W / 2, ty - 6, ST_W, 6, s.phase === 'aim' && blink ? C.white : C.warm, 0.8);
    }
  }

  function drawStack(flashFocus) {
    var t = game.time.elapsed;
    var n = w.stack.length;
    // 台車
    game.draw.rect(w.dx - 120, FLOOR_Y - 8, 240, 20, C.ink, 0.45);
    game.draw.rect(w.dx - 110, BASE_TOP, 220, 26, '#5a5a62');
    game.draw.rect(w.dx - 110, BASE_TOP, 220, 5, '#d0d0d8');
    game.draw.circle(w.dx - 80, FLOOR_Y - 8, 14, '#202024');
    game.draw.circle(w.dx + 80, FLOOR_Y - 8, 14, '#202024');
    var danger = w.warn > 0.7 && (w.mode === 'stack' || w.mode === 'carry');
    var redOn = danger && Math.floor(t * 10) % 2 === 0;
    for (var i = 0; i < n; i++) {
      var sx = stoolX(i), sy = BASE_TOP - (i + 1) * ST_H + ST_H / 2;
      game.draw.sprite(STOOL, redOn ? { g: C.bad, G: C.goldL, R: C.velvetL, r: C.velvet, l: '#3a2414' } : STOOL_PAL, sx, sy, 10, { anchor: 'center' });
    }
    if (flashFocus && w.focus && Math.floor(t * 14) % 2 === 0) game.draw.circle(w.focus.x, w.focus.y, 110, C.white, 0.4);
  }

  function drawStaff() {
    var t = game.time.elapsed;
    if (w.mode === 'tumble') {
      game.draw.sprite(STAFF_SIT, STAFF_PAL, w.dx + 150, FLOOR_Y - 60, 11, { anchor: 'center' });
      for (var k = 0; k < 3; k++) {
        var ang = t * 5 + k * 2.1;
        game.draw.circle(w.dx + 150 + Math.cos(ang) * 50, FLOOR_Y - 150 + Math.sin(ang) * 14, 8, C.warm);
      }
      return;
    }
    if (w.mode === 'climb') {
      var k2 = Math.min(1, w.climb / CLIMB_T);
      var fx = w.dx + 130 * (1 - Math.min(1, k2 * 3));
      var fy = FLOOR_Y + (topY() - FLOOR_Y) * k2;
      if (w.lit || k2 >= 1) game.draw.sprite(STAFF_UP, STAFF_PAL, topX(), topY() - 77, 11, { anchor: 'center' });
      else game.draw.sprite(STAFF_CLIMB[Math.floor(t * 10) % 2], STAFF_PAL, fx, fy - 77, 11, { anchor: 'center' });
      return;
    }
    var moving = Math.abs(laneX(w.lane) - w.dx) > 4;
    var fr = moving ? Math.floor(t * 10) % 2 : 0;
    var bob = moving ? 0 : Math.sin(t * 2.5) * 3;
    game.draw.sprite(STAFF[fr], STAFF_PAL, w.dx + 140, FLOOR_Y - 77 + bob, 11, { anchor: 'center', flipX: true });
    game.draw.line(w.dx + 100, FLOOR_Y - 70, w.dx + 112, BASE_TOP + 4, '#808088', 5);
  }

  function drawFalling(flashFocus) {
    var t = game.time.elapsed;
    if (w.fall) game.draw.sprite(STOOL, STOOL_PAL, w.fall.x, w.fall.y + ST_H / 2, 10, { anchor: 'center' });
    var d = w.drop;
    if (d) {
      var hl = flashFocus && Math.floor(t * 14) % 2 === 0;
      if (hl) game.draw.circle(d.x, d.y + ST_H / 2, 100, C.white, 0.45);
      game.draw.sprite(STOOL, hl ? STOOL_PAL_W : STOOL_PAL, d.x, d.y + ST_H / 2, hl ? 12 : 10, { anchor: 'center', flipY: d.rest });
    }
    for (var i = 0; i < w.debris.length; i++) {
      var p = w.debris[i];
      game.draw.sprite(STOOL, STOOL_PAL, p.x, p.y + ST_H / 2, 10, { anchor: 'center', flipY: p.rest && i % 2 === 0 });
    }
  }

  function drawPads() {
    var t = game.time.elapsed;
    game.draw.rect(0, 1480, W, H - 1480, C.ink, 0.35);
    for (var i = 0; i < 2; i++) {
      var px = i === 0 ? W * 0.25 : W * 0.75;
      var fl = padFlash[i] > 0;
      game.draw.circle(px, PAD_Y, 150, C.gold, fl ? 0.55 : 0.18 + 0.05 * Math.sin(t * 3 + i));
      game.draw.circle(px, PAD_Y, 132, C.ink, 0.5);
      game.draw.sprite(ARROW, { a: fl ? C.white : C.goldL }, px, PAD_Y, 18, { anchor: 'center', flipX: i === 1 });
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 228, C.ink, 0.85);
    game.draw.rect(0, 224, W, 4, C.gold);
    txt(w.stack.length + ' / ' + NEEDED, W / 2, 70, 64, C.warm);
    for (var i = 0; i < NEEDED; i++) {
      game.draw.sprite(STOOL, i < w.stack.length ? STOOL_PAL : { g: '#3a3030', G: '#3a3030', R: '#2a2020', r: '#2a2020', l: '#2a2020' }, W / 2 - 245 + i * 70, 138, 4, { anchor: 'center' });
    }
    txt(String(Math.ceil(Math.max(0, timeLeft))), 60, 70, 48, C.cream, 'left');
    for (var l = 0; l < LIVES; l++) game.draw.circle(W - 70 - l * 50, 70, 16, l < LIVES - w.misses ? C.velvetL : '#3a2a2a');
    var low = timeLeft < 5 && Math.floor(game.time.elapsed * 6) % 2 === 0;
    game.draw.rect(60, 186, W - 120, 18, '#2a1c1e');
    game.draw.rect(60, 186, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 18, low ? C.bad : C.gold);
  }

  function drawScene(flashFocus) {
    drawHall();
    drawChandelier();
    drawSenior();
    drawStack(flashFocus);
    drawStaff();
    drawFalling(flashFocus);
    drawPads();
  }

  // ── main loop ─────────────────────────────────────────────────────
  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    for (var p = 0; p < 2; p++) if (padFlash[p] > 0) padFlash[p] -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(!!w.drop);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 228, C.ink, 0.85);
      game.draw.rect(0, 224, W, 4, C.gold);
      txt(GAME_TITLE, W / 2, 86 + Math.sin(t * 2) * 6, 84, C.warm);
      txt('HI-SCORE ' + (game.best || 0), W / 2, 178, 36, C.cream);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, 1860, 42, C.warm);
      else txt('INSERT COIN', W / 2, 1860, 36, C.cream);
      return;
    }

    if (state === S.RESULT) {
      stepDrop(dt);
      drawScene(false);
      game.draw.rect(80, 520, W - 160, 640, C.ink, 0.82);
      game.draw.rect(80, 520, W - 160, 6, C.gold);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, 600, 92, ok ? C.warm : C.bad);
      txt(stackedN() + ' / ' + NEEDED, W / 2, 720, 60, C.cream);
      txt('PERFECT ' + w.perfects, W / 2, 810, 44, C.warm);
      txt('MISS ' + w.misses, W / 2, 875, 44, C.velvetL);
      txt('SCORE ' + score, W / 2, 960, 52, C.white);
      txt('BEST ' + Math.max(bestAtStart, ok ? score : 0), W / 2, 1040, 40, C.cream);
      if (ok && score > bestAtStart && Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, 1110, 44, C.warm);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1860, 40, C.cream);
      return;
    }

    // ── PLAYING ──
    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (hitStop > 0) hitStop -= dt;
      else {
        if (w.mode !== 'climb') timeLeft -= dt;
        stepWorld(dt, true);
        if (phase === 'play' && timeLeft <= 0) {
          timeLeft = 0;
          w.focus = { x: topX(), y: topY() };
          finish(false, 'time');
        }
      }
    } else if (phase === 'stop') {
      hitStop -= dt;
      if (hitStop <= 0) { phase = 'outro'; outro = 1.3; }
    } else if (phase === 'outro') {
      outro -= dt;
      stepDrop(dt);
      if (ok && Math.random() < dt * 6) game.fx.burst(game.random(100, W - 100), game.random(300, 1000), { color: C.warm, count: 12, speed: 360 });
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { stools: stackedN(), perfect: w.perfects, missed: w.misses };
        if (ok) game.end.success(score, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawScene(phase === 'stop' || hitStop > 0);
    drawHud();
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, 800, 110, C.warm);
    if (phase === 'outro') {
      game.draw.rect(0, 560, W, 300, C.ink, 0.8);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, 640, 96, ok ? C.warm : C.bad);
      txt('SCORE ' + score, W / 2, 740, 48, C.cream);
      if (ok && score > bestAtStart) txt('NEW RECORD', W / 2, 810, 44, C.warm);
      else if (!ok && stackedN() < NEEDED) txt('あと' + (NEEDED - stackedN()) + '脚!', W / 2, 810, 48, C.white);
      else if (!ok) txt('あと1歩!', W / 2, 810, 48, C.white);
    }
  });

  game.onStart(function() {
    startMusic();
    state = S.ATTRACT;
    initGame();
    demo.t = 0;
  });
})(game);
