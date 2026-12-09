// J-GC4-0007v2-shrine-lantern-tiles.js
// 灯籠番の石畳取り — 神主と交互に敷石の目地へ1本ずつ線を引き、四方を囲んだ敷石の覆いを自分の色に返す。3本目を引けば神主に囲まれる
// 操作: 敷石の目地(点と点の間)をタップして線を引く。四方を囲めたら覆いが自分の色に返り、もう1本引ける。神主は手提灯で照らした4枚しか見ていないので、明かりの外の3本目は取られない(提灯は手番ごとに時計回りに動く)。3秒迷うと手番を飛ばされる(社内メモ。画面には出さない)
// 終わり: 9枚が全部返った時(またはTIME UP)に神主より多く自分の色ならCLEAR、同数以下ならGAME OVER
// @mechanic: turn_attack
// @theme: shrine_lantern_tile_claim
// 世界観: 夏祭りの夜の神社の境内で、灯籠番の見習いが神主と交互に石畳の目地へ線を引き、四方を囲んだ敷石の表裏で色の違う覆いを返して自分の色に染め分ける。神主の手提灯が次に照らす敷石を読み、相手に3本目を残さない
// 残るもの: 正誤(CLEAR/GAME OVER) + 返した敷石の数・一度に返した最大枚数・神主との差のスコア
// スタイル: PIXEL HD
// @art-direction: light

(function (game) {
  var STYLE = { bg: ['#0b0a24', '#2a1840'], main: ['#3a7ae8', '#f0a840', '#767c98'], accent: ['#ff5a3a', '#fff2c8'] };
  var W = game.canvas.width;
  var H = game.canvas.height;
  // PIXEL HD: 光源は左上の提灯列。パララックス4層(星/屋台の屋根/木立/手前の葉)
  var C = {
    sky0: '#0b0a24', sky1: '#24183e', sky2: '#4a2240', sky3: '#2a1420',
    star: '#fff2c8', roof: '#1a1430', win: '#ffb050', tree: '#120f22', leaf: '#0c1a1a', leaf2: '#163030',
    court: '#1c1a2a', stone: '#6a7088', stoneL: '#9aa0b8', stoneD: '#3e4258', seam: '#262838',
    you: '#3a7ae8', youL: '#9ac4ff', youD: '#1c3c8a',
    him: '#f0a840', himL: '#ffe2a0', himD: '#9a5418',
    moss: '#6a9a5a', warn: '#ff5a3a', gold: '#ffd860', white: '#fff6e0', ink: '#0a0816', glow: '#ffb050'
  };

  var GAME_TITLE = 'LANTERN TILES';
  var TIME_LIMIT = 24;
  var N = 3;
  var NEEDED = 5;
  var TURN_T = 3.0;
  var AI_THINK = 0.6;
  var BS = 230;
  var BX = Math.round((W - N * BS) / 2);
  var BY = Math.round(H * 0.31);
  var LIGHTS = [[0, 0], [0, 1], [1, 1], [1, 0]];
  var LAYOUTS = [
    [['h', 0, 1], ['h', 3, 1], ['v', 1, 0], ['v', 1, 3]],
    [['h', 0, 0], ['h', 3, 2], ['v', 0, 3], ['v', 2, 0]],
    [['h', 1, 0], ['h', 2, 2], ['v', 0, 2], ['v', 2, 1]]
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var demoMode = true;
  var layoutNo = 0;
  var lines, box, sub, subT, turnT, lightIdx, lightFrom, lightK, aiLine, aiStopDone, hitStop, stopAt, pendingBad;
  var timeLeft, phase, ready, endStop, outro, ok, timeUpEnd, mine, his, turnGot, maxChain, skips, halfShown, mood, moodT, warnT, finalScore;

  var PRIEST = [
    ['.....kkkk.....', '....kkkkkk....', '....ssssss....', '....sesses....', '....ssssss....', '....sggggs....', '.....gggg.....', '...wwwwwwww...', '..wwwwwwwwww..', '..wwwwddwwww..', '.swwwwddwwwws.', '..wwwwddwwww..', '...bbbbbbbb...', '...bbbbbbbb...', '..bbbbddbbbb..', '..bbbb..bbbb..', '..bbbb..bbbb..', '..dddd..dddd..'],
    ['.....kkkk.....', '....kkkkkk....', '....ssssss....', '....sesses....', '....ssssss....', '....sggggs....', '.....gggg.....', '...wwwwwwww...', '..wwwwwwwwww..', '..wwwwddwwww..', '..swwwddwwws..', '..wwwwddwwww..', '...bbbbbbbb...', '...bbbbbbbb...', '..bbbbddbbbb..', '..bbbb..bbbb..', '..bbbb..bbbb..', '..dddd..dddd..'],
    ['.....kkkk.....', '....kkkkkk....', '....ssssss....', '....sesses....', '....ssssss....', '....sggggs....', '.....gggg.....', '...wwwwwwww...', 'sswwwwwwwwww..', '..wwwwddwwww..', '..wwwwddwwwws.', '..wwwwddwwww..', '...bbbbbbbb...', '...bbbbbbbb...', '..bbbbddbbbb..', '..bbbb..bbbb..', '..bbbb..bbbb..', '..dddd..dddd..'],
    ['.....kkkk.....', '....kkkkkk....', '....ssssss....', '....sdssds....', '....ssssss....', '....sgkkgs....', '.....gggg.....', 's..wwwwwwww..s', 'sswwwwwwwwwwss', '..wwwwddwwww..', '..wwwwddwwww..', '..wwwwddwwww..', '...bbbbbbbb...', '...bbbbbbbb...', '..bbbbddbbbb..', '..bbbb..bbbb..', '..bbbb..bbbb..', '..dddd..dddd..']
  ];
  var PRIEST_PAL = { k: '#1a1420', d: '#2a2438', s: '#f0c8a0', e: '#1a1420', g: '#d8d8e0', w: '#f4f2ea', b: '#8a9ad8' };
  var KID = [
    ['...hhhhhh...', '..hhhhhhhh..', '..rrrrrrrr..', '..ssssssss..', '..sesssses..', '..ssssssss..', '...ssmmss...', '..bbbbbbbb..', '.bbwbbbbwbb.', 'sbbbbbbbbbbs', '.bbbbbbbbbb.', '..nnnnnnnn..', '..nnn..nnn..', '..sss..sss..', '..kkk..kkk..'],
    ['...hhhhhh...', '..hhhhhhhh..', '..rrrrrrrr..', '..ssssssss..', '..sesssses..', '..ssssssss..', '...ssmmss...', '..bbbbbbbb..', '.bbwbbbbwbb.', '.bbbbbbbbbb.', 'sbbbbbbbbbbs', '..nnnnnnnn..', '..nnn..nnn..', '..sss..sss..', '..kkk..kkk..'],
    ['...hhhhhh...', '..hhhhhhhh..', '..rrrrrrrr..', '..ssssssss..', '..sesssses..', '..ssssssss..', '...ssmmss...', '..bbbbbbbbss', '.bbwbbbbwb..', 'sbbbbbbbbb..', '.bbbbbbbbbb.', '..nnnnnnnn..', '..nnn..nnn..', '..sss..sss..', '..kkk..kkk..'],
    ['s..hhhhhh..s', 's.hhhhhhhh.s', 'srrrrrrrrrrs', '.bssssssssb.', '..skssssks..', '..ssssssss..', '...smmmms...', '..bbbbbbbb..', '.bbwbbbbwbb.', '.bbbbbbbbbb.', '.bbbbbbbbbb.', '..nnnnnnnn..', '..nnn..nnn..', '..sss..sss..', '..kkk..kkk..'],
    ['...hhhhhh...', '..hhhhhhhh..', '..rrrrrrrr..', '..ssssssss..', '..sdssssds..', '..ssssssss..', '...ssddss...', '..bbbbbbbb..', '.bbwbbbbwbb.', '.bbbbbbbbbb.', 'sbbbbbbbbbbs', '..nnnnnnnn..', '..nnn..nnn..', '..sss..sss..', '..kkk..kkk..']
  ];
  var KID_PAL = { h: '#2a1a14', r: '#ff5a3a', s: '#f4c89a', e: '#1a1420', d: '#5a3a3a', m: '#c8604a', k: '#1a1420', b: '#3a6ed8', w: '#ffffff', n: '#1c2440' };
  var LANTERN = ['..kk..', '.rrrr.', 'rwwwwr', 'rrrrrr', 'rrrrrr', 'rwwwwr', '.rrrr.', '..kk..'];
  var LANTERN_PAL = { k: '#2a1a10', r: '#e0402a', w: '#fff0c8' };
  var LANTERN_Y = { k: '#2a1a10', r: '#f0a840', w: '#fff6e0' };

  var stars = [];
  for (var si = 0; si < 46; si++) stars.push({ x: (si * 197) % W, y: 30 + (si * 83) % 420, p: si * 0.7 });
  var speck = [];
  for (var sp = 0; sp < 5; sp++) speck.push({ x: 30 + (sp * 67) % 170, y: 26 + (sp * 113) % 170 });

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function sfx(id, v) { if (!demoMode) game.audio.play(id, v); }
  function beep(n, d, o) { if (!demoMode) game.audio.tone(n, d, o); }

  function hI(r, c) { return r * N + c; }
  function vI(r, c) { return (N + 1) * N + r * (N + 1) + c; }
  function boxCX(c) { return BX + c * BS + BS / 2; }
  function boxCY(r) { return BY + r * BS + BS / 2; }

  function buildBoard() {
    lines = [];
    for (var r = 0; r <= N; r++) for (var c = 0; c < N; c++)
      lines.push({ t: 'h', r: r, c: c, x1: BX + c * BS, y1: BY + r * BS, x2: BX + (c + 1) * BS, y2: BY + r * BS, by: -1, a: 0 });
    for (var r2 = 0; r2 < N; r2++) for (var c2 = 0; c2 <= N; c2++)
      lines.push({ t: 'v', r: r2, c: c2, x1: BX + c2 * BS, y1: BY + r2 * BS, x2: BX + c2 * BS, y2: BY + (r2 + 1) * BS, by: -1, a: 0 });
    box = [];
    for (var r3 = 0; r3 < N; r3++) { box.push([]); for (var c3 = 0; c3 < N; c3++) box[r3].push({ own: 0, flip: 0 }); }
    var lay = LAYOUTS[layoutNo % LAYOUTS.length];
    for (var i = 0; i < lay.length; i++) lines[lay[i][0] === 'h' ? hI(lay[i][1], lay[i][2]) : vI(lay[i][1], lay[i][2])].by = 0;
  }

  function lineBoxes(i) {
    var L = lines[i], out = [];
    if (L.t === 'h') { if (L.r > 0) out.push([L.r - 1, L.c]); if (L.r < N) out.push([L.r, L.c]); }
    else { if (L.c > 0) out.push([L.r, L.c - 1]); if (L.c < N) out.push([L.r, L.c]); }
    return out;
  }
  function sides(r, c) {
    var a = [hI(r, c), hI(r + 1, c), vI(r, c), vI(r, c + 1)], n = 0;
    for (var i = 0; i < 4; i++) if (lines[a[i]].by >= 0) n++;
    return n;
  }
  function lit(r, c) { var q = LIGHTS[lightIdx]; return r >= q[0] && r <= q[0] + 1 && c >= q[1] && c <= q[1] + 1; }
  function touchesLit(i) { var b = lineBoxes(i); for (var k = 0; k < b.length; k++) if (lit(b[k][0], b[k][1])) return true; return false; }
  function freeLines() { var a = []; for (var i = 0; i < lines.length; i++) if (lines[i].by < 0) a.push(i); return a; }
  function allTaken() { return mine + his >= N * N; }

  function initGame() {
    buildBoard();
    phase = 'ready'; ready = 0.8; timeLeft = TIME_LIMIT; endStop = 0; outro = 0; ok = false; timeUpEnd = false;
    mine = 0; his = 0; turnGot = 0; maxChain = 0; skips = 0; halfShown = false; finalScore = 0;
    sub = 'you'; subT = 0; turnT = TURN_T; lightIdx = 0; lightFrom = 0; lightK = 1;
    aiLine = -1; aiStopDone = false; hitStop = 0; stopAt = null; pendingBad = false;
    mood = 'idle'; moodT = 0; warnT = 0;
  }

  function placeLine(i, who) {
    var L = lines[i];
    L.by = who; L.a = 0.3;
    var got = [], b = lineBoxes(i);
    for (var k = 0; k < b.length; k++) {
      var bx = box[b[k][0]][b[k][1]];
      if (bx.own === 0 && sides(b[k][0], b[k][1]) === 4) { bx.own = who; bx.flip = 0.45; got.push(b[k]); }
    }
    if (who === 1) mine += got.length; else if (who === 2) his += got.length;
    return got;
  }

  // 見習いの一手(実プレイ・デモ共用)
  function playerMove(i) {
    if (sub !== 'you' || i < 0 || lines[i].by >= 0) return false;
    var L = lines[i];
    var mx = (L.x1 + L.x2) / 2, my = (L.y1 + L.y2) / 2;
    var got = placeLine(i, 1);
    mood = 'tap'; moodT = 0.3;
    if (got.length) {
      turnGot += got.length;
      if (turnGot > maxChain) maxChain = turnGot;
      for (var k = 0; k < got.length; k++) {
        var gx = boxCX(got[k][1]), gy = boxCY(got[k][0]);
        if (demoMode) game.fx.burst(gx, gy, { color: C.youL, count: 10, speed: 260 });
        else game.feedback.good(gx, gy, { text: turnGot >= 2 ? 'NICE' : 'GOOD', color: C.youL, count: 14 });
      }
      sfx('se_powerup', 0.4);
      mood = 'cheer'; moodT = 0.6;
      if (turnGot >= 2 && !demoMode) {
        game.audio.play('se_milestone', 0.5);
        game.fx.popup('x' + turnGot, mx, my - 110, { color: C.gold, size: 72 });
      }
      if (!halfShown && mine >= NEEDED && !demoMode) {
        halfShown = true;
        game.audio.play('se_milestone', 0.6);
        game.fx.popup(mine + ' / 9', W / 2, BY - 80, { color: C.gold, size: 68 });
      }
      if (allTaken()) { endBoard(); return true; }
      turnT = TURN_T;
      return true;
    }
    var b = lineBoxes(i), opened = false;
    for (var m = 0; m < b.length; m++) if (box[b[m][0]][b[m][1]].own === 0 && sides(b[m][0], b[m][1]) === 3) opened = true;
    if (opened) { beep('E3', 0.14, { wave: 'sawtooth', volume: 0.06, slide: -60 }); warnT = 0.6; }
    else sfx('se_tap', 0.45);
    if (!demoMode) game.fx.burst(mx, my, { color: C.youL, count: 6, speed: 160 });
    startAi();
    return true;
  }

  // 神主の手: 照らした4枚だけを見て、3辺の敷石を囲み、無ければ3本目を作らない目地を選ぶ
  function aiChoose() {
    var free = freeLines();
    if (!free.length) return -1;
    var open = false;
    for (var a = 0; a < free.length; a++) if (touchesLit(free[a])) { open = true; break; }
    var sees = function (r, c) { return !open || lit(r, c); };
    for (var i = 0; i < free.length; i++) {
      var b = lineBoxes(free[i]);
      for (var k = 0; k < b.length; k++) {
        if (box[b[k][0]][b[k][1]].own === 0 && sees(b[k][0], b[k][1]) && sides(b[k][0], b[k][1]) === 3) return free[i];
      }
    }
    var best = -1, bv = 1e9;
    for (var j = 0; j < free.length; j++) {
      if (open && !touchesLit(free[j])) continue;
      var bb = lineBoxes(free[j]), bad = 0, sum = 0;
      for (var m = 0; m < bb.length; m++) {
        var r = bb[m][0], c = bb[m][1];
        if (box[r][c].own !== 0 || !sees(r, c)) continue;
        var s = sides(r, c);
        if (s === 2) bad++;
        sum += s;
      }
      var L = lines[free[j]];
      var v = bad * 100 + sum * 5 + (W - (L.x1 + L.x2) / 2) * 0.001 + (L.y1 + L.y2) * 0.0002;
      if (v < bv) { bv = v; best = free[j]; }
    }
    return best;
  }

  function startAi() {
    aiLine = aiChoose();
    if (aiLine < 0) { endBoard(); return; }
    sub = 'ai'; subT = AI_THINK;
    beep('A4', 0.06, { wave: 'triangle', volume: 0.05 });
  }

  function aiPlace() {
    var got = placeLine(aiLine, 2);
    mood = 'point'; moodT = 0.3;
    if (got.length) {
      var g = got[0];
      if (!aiStopDone) {
        aiStopDone = true;
        hitStop = 0.4; pendingBad = true;
        stopAt = { x: boxCX(g[1]), y: boxCY(g[0]), r: g[0], c: g[1] };
        beep('C3', 0.2, { wave: 'square', volume: 0.06, slide: -40 });
      } else {
        game.fx.burst(boxCX(g[1]), boxCY(g[0]), { color: C.himL, count: 10, speed: 220 });
        sfx('se_break', 0.35);
      }
      if (allTaken()) { endBoard(); return; }
      aiLine = aiChoose();
      if (aiLine < 0) { endBoard(); return; }
      subT = AI_THINK;
      return;
    }
    sfx('se_tap', 0.25);
    lightFrom = lightIdx; lightIdx = (lightIdx + 1) % LIGHTS.length; lightK = 0;
    sub = 'you'; turnT = TURN_T; turnGot = 0; aiStopDone = false;
  }

  function timeoutTurn() {
    skips++;
    if (hitStop <= 0) { hitStop = 0.35; pendingBad = true; stopAt = { x: W * 0.17, y: H * 0.83, r: -1, c: -1 }; }
    startAi();
  }

  function fireBad() {
    if (!stopAt) return;
    if (demoMode) { game.fx.flash(C.warn, 0.15); game.fx.burst(stopAt.x, stopAt.y, { color: C.warn, count: 10, speed: 240 }); }
    else game.feedback.bad(stopAt.x, stopAt.y, { text: 'MISS', color: C.warn });
    stopAt = null;
  }

  function endBoard() {
    if (demoMode) { sub = 'done'; subT = 1.8; return; }
    finish(mine > his, false);
  }

  function score() {
    return Math.max(0, mine * 150 + maxChain * 60 + (mine - his) * 80 + Math.round(timeLeft * 10) - skips * 40);
  }

  function finish(win, timeUp) {
    if (phase !== 'play') return;
    ok = win; timeUpEnd = timeUp; phase = 'stop'; endStop = 0.5; finalScore = ok ? score() : 0;
    game.audio.stopBgm();
    if (win) {
      game.fx.flash(C.gold, 0.25);
      game.audio.play('se_success', 0.6);
      game.feedback.good(W / 2, BY - 60, { text: 'CLEAR', color: C.gold, count: 26 });
    } else {
      game.feedback.bad(W / 2, BY + N * BS / 2, { text: timeUp ? 'TIME UP' : 'MISS', color: C.warn });
      game.audio.play('se_failure', 0.6);
    }
  }

  function stepTurn(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0 && pendingBad) { pendingBad = false; fireBad(); }
      return;
    }
    for (var i = 0; i < lines.length; i++) if (lines[i].a > 0) lines[i].a = Math.max(0, lines[i].a - dt);
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (box[r][c].flip > 0) box[r][c].flip = Math.max(0, box[r][c].flip - dt);
    if (lightK < 1) lightK = Math.min(1, lightK + dt / 0.35);
    if (moodT > 0) { moodT -= dt; if (moodT <= 0) mood = 'idle'; }
    if (warnT > 0) warnT -= dt;
    if (sub === 'ai') { subT -= dt; if (subT <= 0) aiPlace(); }
    else if (sub === 'you') { turnT -= dt; if (turnT <= 0) timeoutTurn(); }
  }

  function lineAt(x, y) {
    var best = -1, bd = 90;
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i];
      if (L.by >= 0) continue;
      var dx = L.x2 - L.x1, dy = L.y2 - L.y1;
      var u = ((x - L.x1) * dx + (y - L.y1) * dy) / (dx * dx + dy * dy);
      u = Math.max(0.1, Math.min(0.9, u));
      var px = L.x1 + dx * u, py = L.y1 + dy * u;
      var d = Math.sqrt((x - px) * (x - px) + (y - py) * (y - py));
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function startBgm() {
    game.audio.melody([
      ['D5', 0.5], ['E5', 0.5], ['G5', 1], ['E5', 0.5], ['D5', 0.5], ['B4', 1],
      ['A4', 0.5], ['B4', 0.5], ['D5', 0.5], ['E5', 0.5], ['D5', 2],
      ['G5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 1], ['B4', 1],
      ['A4', 1], ['G4', 0.5], ['A4', 0.5], ['B4', 2]
    ], { tempo: 116, wave: 'triangle', volume: 0.05, loop: true, bass: [['G2', 2], ['D3', 2], ['E3', 2], ['D3', 2]] });
  }

  // ── input ─────────────────────────────────────────────────────────
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; demoMode = false; layoutNo++; initGame(); startBgm();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; demoMode = true; initGame(); demo.t = 0; return; }
    if (phase !== 'play' || hitStop > 0 || sub !== 'you') {
      game.audio.tone('D3', 0.05, { wave: 'square', volume: 0.03 });
      return;
    }
    var i = lineAt(x, y);
    if (i >= 0 && playerMove(i)) return;
    game.audio.tone('D3', 0.06, { wave: 'square', volume: 0.04 });
    game.fx.burst(x, y, { color: C.stoneL, count: 4, speed: 90 });
  });

  // ── demo(取れる敷石は囲み、明かりの外で安全な目地を選ぶ。3手目ごとに明かりの中で3本目を引いて取られる)──
  var demo = { t: 0, gx: W / 2, gy: H * 0.8, press: 0, n: 0, wait: 0.9, aim: -1 };
  function demoPick() {
    var free = freeLines();
    for (var i = 0; i < free.length; i++) {
      var b = lineBoxes(free[i]);
      for (var k = 0; k < b.length; k++) if (box[b[k][0]][b[k][1]].own === 0 && sides(b[k][0], b[k][1]) === 3) return free[i];
    }
    var careless = demo.n % 3 === 2;
    var best = -1, bv = 1e9;
    for (var j = 0; j < free.length; j++) {
      var bb = lineBoxes(free[j]), bad = 0, litBad = 0;
      for (var m = 0; m < bb.length; m++) {
        var r = bb[m][0], c = bb[m][1];
        if (box[r][c].own === 0 && sides(r, c) === 2) { bad++; if (lit(r, c)) litBad++; }
      }
      var v = careless ? (litBad > 0 ? j * 0.01 : 50 + bad) : bad * 100 + (touchesLit(free[j]) ? 10 : 0) + j * 0.01;
      if (v < bv) { bv = v; best = free[j]; }
    }
    return best;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 24;
    if (cyc < dt || demo.t <= dt) { layoutNo++; initGame(); phase = 'play'; demo.n = 0; demo.wait = 0.9; demo.aim = -1; }
    if (demo.press > 0) demo.press -= dt;
    if (sub === 'done') {
      subT -= dt;
      if (subT <= 0) { layoutNo++; initGame(); phase = 'play'; demo.n = 0; demo.wait = 0.9; demo.aim = -1; }
      return;
    }
    if (sub === 'you' && hitStop <= 0) {
      turnT = Math.max(turnT, 1);
      if (demo.aim < 0 || lines[demo.aim].by >= 0) demo.aim = demoPick();
      if (demo.aim >= 0) {
        var L = lines[demo.aim];
        var k = Math.min(1, dt * 6);
        demo.gx += ((L.x1 + L.x2) / 2 - demo.gx) * k;
        demo.gy += ((L.y1 + L.y2) / 2 + 10 - demo.gy) * k;
        demo.wait -= dt;
        if (demo.wait <= 0) {
          playerMove(demo.aim);
          demo.press = 0.25; demo.n++; demo.wait = 0.8; demo.aim = -1;
        }
      }
    } else {
      demo.gx += (W * 0.3 - demo.gx) * Math.min(1, dt * 2);
      demo.gy += (H * 0.86 - demo.gy) * Math.min(1, dt * 2);
    }
    stepTurn(dt);
  }

  // ── drawing ───────────────────────────────────────────────────────
  function drawBackdrop(t) {
    game.draw.gradient(0, H, [[0, C.sky0], [0.22, C.sky1], [0.5, C.sky2], [1, C.sky3]]);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      game.draw.rect(s.x, s.y, 4, 4, C.star, 0.3 + 0.5 * Math.abs(Math.sin(t * 1.3 + s.p)));
    }
    // 遠景: 屋台の屋根並び(ゆっくり)
    var off1 = Math.sin(t * 0.15) * 10;
    for (var k = 0; k < 7; k++) {
      var rx = k * 170 - 40 + off1;
      game.draw.rect(rx, H * 0.255, 150, 60, C.roof);
      game.draw.rect(rx + 10, H * 0.255 - 18, 130, 20, C.roof);
      game.draw.rect(rx + 30, H * 0.255 + 18, 26, 18, C.win, 0.55 + 0.25 * Math.sin(t * 3 + k));
      game.draw.rect(rx + 90, H * 0.255 + 18, 26, 18, C.win, 0.45 + 0.25 * Math.sin(t * 2.3 + k * 2));
    }
    // 中景: 木立
    var off2 = Math.sin(t * 0.3) * 18;
    for (var m = 0; m < 9; m++) game.draw.circle(m * 135 + off2, H * 0.25 - 30 + (m % 2) * 24, 96, C.tree);
    // 提灯の列(光源)
    var off3 = Math.sin(t * 0.6) * 12;
    for (var x = 0; x < W; x += 12) {
      var yy = 250 + Math.sin(x / W * Math.PI) * 50 + off3 * 0.3;
      game.draw.rect(x, yy, 12, 3, '#3a2a2a');
    }
    for (var l = 0; l < 6; l++) {
      var lx = 90 + l * 180, ly = 268 + Math.sin((lx / W) * Math.PI) * 50 + Math.sin(t * 2 + l) * 6;
      game.draw.circle(lx, ly + 30, 70, C.glow, 0.08);
      game.draw.circle(lx, ly + 30, 40, C.glow, 0.12);
      game.draw.sprite(LANTERN, l % 2 ? LANTERN_Y : LANTERN_PAL, lx, ly + 30, 8, { anchor: 'center' });
    }
    // 石畳の地面
    game.draw.rect(BX - 50, BY - 50, N * BS + 100, N * BS + 100, C.court);
    for (var g = 0; g < 40; g++) game.draw.rect(BX - 40 + (g * 173) % (N * BS + 80), BY - 40 + (g * 97) % (N * BS + 80), 6, 4, '#2c2a3c');
  }

  function drawForeground(t) {
    var sw = Math.sin(t * 0.8) * 22;
    for (var i = 0; i < 4; i++) {
      game.draw.circle(-40 + sw * 0.5, H * 0.56 + i * 90, 90, i % 2 ? C.leaf : C.leaf2, 0.85);
      game.draw.circle(W + 40 - sw * 0.5, H * 0.38 + i * 110, 90, i % 2 ? C.leaf2 : C.leaf, 0.85);
    }
  }

  function lightCenter() {
    var a = LIGHTS[lightFrom], b = LIGHTS[lightIdx];
    var k = lightK * lightK * (3 - 2 * lightK);
    return { x: BX + (a[1] + (b[1] - a[1]) * k + 1) * BS, y: BY + (a[0] + (b[0] - a[0]) * k + 1) * BS };
  }

  function drawBoard(t) {
    var pulse = 0.5 + 0.5 * Math.sin(t * 7);
    var lc = lightCenter();
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      var x = BX + c * BS, y = BY + r * BS, bx = box[r][c];
      var sc = 1, flipT = bx.flip / 0.45;
      if (bx.flip > 0) sc = Math.abs(Math.cos(Math.PI * (1 - flipT)));
      var hh = (BS - 16) * Math.max(0.06, sc);
      var top = y + 8 + (BS - 16 - hh) / 2;
      var showOwn = bx.own !== 0 && flipT < 0.5;
      var base = showOwn ? (bx.own === 1 ? C.you : C.him) : C.stone;
      var hi = showOwn ? (bx.own === 1 ? C.youL : C.himL) : C.stoneL;
      var lo = showOwn ? (bx.own === 1 ? C.youD : C.himD) : C.stoneD;
      game.draw.rect(x + 8, top, BS - 16, hh, base);
      game.draw.rect(x + 8, top, BS - 16, Math.min(10, hh), hi, 0.8);
      game.draw.rect(x + 8, top, 10, hh, hi, 0.5);
      game.draw.rect(x + 8, top + hh - Math.min(12, hh), BS - 16, Math.min(12, hh), lo);
      game.draw.rect(x + BS - 20, top, 12, hh, lo, 0.7);
      if (!showOwn) {
        for (var p = 0; p < speck.length; p++) if (speck[p].y < hh) game.draw.rect(x + speck[p].x, top + speck[p].y, 8, 6, C.stoneD, 0.5);
      } else if (sc > 0.5) {
        // 覆いの柄: 見習い=波、神主=丸
        if (bx.own === 1) for (var w = 0; w < 3; w++) for (var q = 0; q < 6; q++) game.draw.rect(x + 34 + q * 28, top + 50 + w * 52 + (q % 2) * 8, 18, 8, C.youL, 0.6);
        else for (var w2 = 0; w2 < 3; w2++) for (var q2 = 0; q2 < 3; q2++) game.draw.circle(x + 62 + q2 * 54, top + 60 + w2 * 52, 12, C.himL, 0.6);
      }
      if (bx.own === 0) {
        var sd = sides(r, c);
        var inLight = lit(r, c);
        if (sd === 2) {
          var al = (inLight ? 0.55 : 0.22) * pulse;
          game.draw.rect(x + 20, y + 20, BS - 40, 8, C.warn, al);
          game.draw.rect(x + 20, y + BS - 28, BS - 40, 8, C.warn, al);
          game.draw.rect(x + 20, y + 20, 8, BS - 40, C.warn, al);
          game.draw.rect(x + BS - 28, y + 20, 8, BS - 40, C.warn, al);
        } else if (sd === 3) {
          game.draw.rect(x + 14, y + 14, BS - 28, BS - 28, C.gold, 0.18 + 0.3 * pulse);
        }
      }
      // 明かりの外は暗く
      var dx = Math.abs(x + BS / 2 - lc.x), dy = Math.abs(y + BS / 2 - lc.y);
      var dark = Math.max(0, Math.min(1, (Math.max(dx, dy) - BS * 0.6) / (BS * 0.5)));
      if (dark > 0) game.draw.rect(x, y, BS, BS, C.ink, 0.45 * dark);
    }
    // 提灯の明かり(神主が次に見る4枚)
    game.draw.circle(lc.x, lc.y, BS * 1.25, C.glow, 0.07 + 0.02 * Math.sin(t * 5));
    game.draw.circle(lc.x, lc.y, BS * 0.9, C.glow, 0.06);
    // 目地の線
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i];
      var horiz = L.t === 'h';
      if (L.by < 0) {
        var blink = sub === 'ai' && i === aiLine && Math.floor(t * 12) % 2 === 0;
        for (var d = 0.12; d < 0.9; d += 0.08) {
          var px = L.x1 + (L.x2 - L.x1) * d, py = L.y1 + (L.y2 - L.y1) * d;
          game.draw.rect(px - 4, py - 4, 8, 8, blink ? C.white : C.seam, blink ? 1 : 0.9);
        }
        if (sub === 'ai' && i === aiLine) {
          var a1 = 1 - subT / AI_THINK;
          if (horiz) game.draw.rect(L.x1, L.y1 - 9, BS * a1, 18, C.himL, 0.5);
          else game.draw.rect(L.x1 - 9, L.y1, 18, BS * a1, C.himL, 0.5);
        }
      } else {
        var col = L.by === 0 ? C.moss : L.by === 1 ? C.youL : C.him;
        var th = 16 + L.a * 40;
        if (horiz) { game.draw.rect(L.x1, L.y1 - th / 2, BS, th, col); game.draw.rect(L.x1, L.y1 - th / 2, BS, 4, C.white, 0.5); }
        else { game.draw.rect(L.x1 - th / 2, L.y1, th, BS, col); game.draw.rect(L.x1 - th / 2, L.y1, 4, BS, C.white, 0.5); }
      }
    }
    for (var gr = 0; gr <= N; gr++) for (var gc = 0; gc <= N; gc++) {
      game.draw.circle(BX + gc * BS, BY + gr * BS, 15, C.stoneD);
      game.draw.circle(BX + gc * BS - 3, BY + gr * BS - 3, 11, C.white);
    }
    // hit-stop: 取られた敷石を白く光らせて拡大
    if (hitStop > 0 && stopAt && stopAt.r >= 0) {
      var e = 1.12 + 0.05 * Math.sin(t * 30);
      var sz = BS * e;
      game.draw.rect(stopAt.x - sz / 2, stopAt.y - sz / 2, sz, sz, C.white, 0.85);
      game.draw.rect(stopAt.x - sz / 2 + 16, stopAt.y - sz / 2 + 16, sz - 32, sz - 32, C.him, 0.8);
    }
    if (warnT > 0) game.draw.rect(BX - 20, BY - 20, N * BS + 40, N * BS + 40, C.warn, 0.08 * warnT);
  }

  function drawPriest(t) {
    var px = W * 0.8, py = H * 0.215 + Math.sin(t * 1.6) * 4;
    var f = mood === 'point' || sub === 'ai' ? 2 : (mood === 'cheer' || (stopAt && hitStop > 0)) ? 3 : Math.floor(t * 2) % 2;
    if (sub === 'ai') game.draw.circle(px, py + 70, 110, C.him, 0.12 + 0.08 * Math.sin(t * 8));
    game.draw.sprite(PRIEST[f], PRIEST_PAL, px, py, 9, { anchor: 'center' });
    // 手提灯の竿: 神主の手から明かりの中心へ
    var lc = lightCenter();
    var hx = px - 60, hy = py + 10;
    var tx = lc.x, ty = lc.y - BS - 30;
    for (var i = 0; i <= 10; i++) {
      var k = i / 10;
      game.draw.rect(hx + (tx - hx) * k - 3, hy + (ty - hy) * k - 3 - Math.sin(k * Math.PI) * 30, 7, 7, '#5a3a20');
    }
    var sway = Math.sin(t * 2.4) * 6;
    game.draw.circle(tx + sway, ty + 30, 60, C.glow, 0.15);
    game.draw.sprite(LANTERN, LANTERN_Y, tx + sway, ty + 30, 9, { anchor: 'center' });
  }

  function drawKid(t) {
    var kx = W * 0.17, ky = H * 0.83 + Math.sin(t * 2.6) * 5;
    var f = mood === 'tap' ? 2 : mood === 'cheer' ? 3 : (stopAt && hitStop > 0) ? 4 : Math.floor(t * 2.5) % 2;
    if (sub === 'you' && (phase === 'play')) game.draw.circle(kx, ky + 20, 100, C.you, 0.15 + 0.1 * Math.sin(t * 8));
    game.draw.sprite(KID[f], KID_PAL, kx, ky, 10, { anchor: 'center' });
  }

  function drawBottom(t) {
    game.draw.rect(0, H * 0.76, W, H * 0.24, C.ink, 0.55);
    drawKid(t);
    // 9枚の取り合いメーター: 左から見習い、右から神主、真ん中が過半数
    var bx = W * 0.32, bw = W * 0.6, by = H * 0.8, cell = bw / 9;
    for (var i = 0; i < 9; i++) {
      var col = i < mine ? C.you : (8 - i) < his ? C.him : C.stoneD;
      game.draw.rect(bx + i * cell + 4, by, cell - 8, 70, col);
      game.draw.rect(bx + i * cell + 4, by, cell - 8, 8, C.white, 0.25);
    }
    game.draw.rect(bx + bw / 2 - 3, by - 16, 6, 102, C.gold);
    if (sub === 'you' && phase === 'play') {
      var p = Math.max(0, turnT / TURN_T);
      game.draw.rect(bx, H * 0.86, bw, 16, '#262838');
      game.draw.rect(bx, H * 0.86, bw * p, 16, p < 0.35 && Math.floor(t * 8) % 2 ? C.warn : C.youL);
    } else if (sub === 'ai' && phase === 'play') {
      game.draw.rect(bx, H * 0.86, bw * (subT / AI_THINK), 16, C.him, 0.7);
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 225, C.ink, 0.85);
    txt(String(mine), W * 0.36, 100, 76, C.youL);
    txt('-', W / 2, 100, 60, C.white);
    txt(String(his), W * 0.64, 100, 76, C.himL);
    txt(String(Math.ceil(timeLeft)), 60, 96, 50, C.white, 'left');
    game.draw.rect(60, 170, W - 120, 20, '#262838');
    game.draw.rect(60, 170, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 20, timeLeft < 6 ? C.warn : C.gold);
  }

  function drawScene(t) {
    drawBackdrop(t);
    drawBoard(t);
    drawPriest(t);
    drawForeground(t);
    drawBottom(t);
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.08);
  }

  // ── main loop ─────────────────────────────────────────────────────
  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      if (phase === undefined) { initGame(); phase = 'play'; }
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 230, C.ink, 0.85);
      txt(GAME_TITLE, W / 2, 96 + Math.sin(t * 2) * 6, 80, C.gold);
      txt('HI-SCORE ' + game.best, W / 2, 182, 36, C.white);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.95, 42, C.gold);
      else txt('INSERT COIN', W / 2, H * 0.95, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud();
      game.draw.rect(0, H * 0.62, W, H * 0.14, C.ink, 0.85);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.665, 90, ok ? C.gold : C.warn);
      txt('BEST ' + game.best, W / 2, H * 0.715, 40, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.95, 38, C.white);
      return;
    }

    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      timeLeft -= dt;
      stepTurn(dt);
      if (phase === 'play' && timeLeft <= 0) { timeLeft = 0; finish(mine > his, true); }
    } else if (phase === 'stop') {
      endStop -= dt;
      if (endStop <= 0) { phase = 'outro'; outro = 1.5; }
    } else if (phase === 'outro') {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { tiles: mine, priest: his, maxChain: maxChain, skips: skips };
        if (ok) game.end.success(finalScore, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawScene(t);
    drawHud();
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 100, C.gold);
    if (phase === 'outro') {
      game.draw.rect(0, H * 0.62, W, H * 0.14, C.ink, 0.88);
      txt(ok ? 'CLEAR' : (timeUpEnd ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.66, 90, ok ? C.gold : C.warn);
      txt('SCORE ' + finalScore, W / 2, H * 0.705, 44, C.white);
      if (ok && finalScore > game.best) txt('NEW RECORD', W / 2, H * 0.74, 40, C.gold);
      else if (!ok) txt('あと' + Math.max(1, his - mine + 1) + '枚!', W / 2, H * 0.74, 44, C.white);
      else txt('BEST ' + game.best, W / 2, H * 0.74, 36, C.white);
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
