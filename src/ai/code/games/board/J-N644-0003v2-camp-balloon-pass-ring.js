// J-N644-0003v2-camp-balloon-pass-ring.js
// バルーンパスリング — 膨らみ続ける風船を割れる寸前まで抱えてから、指ではじいて隣の先輩へ回す
// 操作: 風船が手元に来たら抱えて待ち、指ではじく(押して素早く払って離す)と右隣の先輩へ回る。白い張り筋が増え、赤く点滅したら割れる直前
// 終わり: 20秒間、手元で一度も割らなければ成功(回した瞬間の張り具合の合計がスコア)。手元で割れたら失敗
// @mechanic: near_miss
// @theme: welcome_camp_balloon_pass
// 世界観: 大学の新歓合宿の大部屋で、サークルの新入生が先輩たちと輪になり、膨らみ続ける風船を割れる寸前まで抱えてから隣へ回す
// 残るもの: 正誤(CLEAR/GAME OVER) + 張り具合得点・PERFECT数・最も攻めた張り(%)
// スタイル: 80s ISO
var STYLE = { bg: ['#2a2238', '#4a3a52'], main: ['#c8b46a', '#8a9a48', '#e8d8a8'], accent: ['#ff5a7a', '#4ad8ff'] };

(function (game) {
  var W = game.canvas.width, H = game.canvas.height;
  // 80s ISO: 菱形グリッドの床、高さは影の距離で示す。奥でも小さくしない(等角)
  var TATAMI = STYLE.main[0], TATAMI_D = STYLE.main[1], PAPER = STYLE.main[2];
  var PINK = STYLE.accent[0], AQUA = STYLE.accent[1], INK = '#1a1424', RED = '#ff2a3a', GOLD = '#ffd84a';

  var TITLE = 'BALLOON RING';
  var TIME_LIMIT = 20;
  var RING_X = W / 2, RING_Y = H * 0.45;
  var SEATS = [
    { x: RING_X, y: RING_Y + 190 },
    { x: RING_X + 360, y: RING_Y },
    { x: RING_X, y: RING_Y - 190 },
    { x: RING_X - 360, y: RING_Y }
  ];
  var LAP_H = 130;
  var FLY_T = 0.22;
  var WARN_T = 0.65;
  var BURST_T = [5.0, 4.4, 3.9, 3.5, 3.1, 2.9, 2.7, 2.6, 2.5, 2.4];
  var WALL_Y = H * 0.225;
  var CORNER_Y = H * 0.3;

  // ── スプライト(座った人物) ─────────────────────────
  var BODY = ['...hhhh...', '..hhhhhh..', '..hssssh..', '..sesses..', '...smms...', '..cccccc..', '.cccccccc.', 'cccccccccc', 'cc.cccc.cc', '.pppppppp.', 'pppppppppp'];
  var BODY_B = ['...hhhh...', '..hhhhhh..', '..hssssh..', '..s-ss-s..', '...smms...', '..cccccc..', '.cccccccc.', 'cccccccccc', 'cc.cccc.cc', '.pppppppp.', 'pppppppppp'];
  var BODY_O = ['...hhhh...', '..hhhhhh..', '..hssssh..', '..sOssOs..', '...sOOs...', '.ccccccc..', 'cccccccccc', 'c.cccccc.c', '..cccccc..', '.pppppppp.', 'pppppppppp'];
  var PALS = [
    { h: '#3a2a1a', s: '#f4d0a8', e: INK, m: '#d04a4a', '-': INK, O: INK, c: AQUA, p: '#2a4a8a' },
    { h: '#d0602a', s: '#f4d0a8', e: INK, m: '#d04a4a', '-': INK, O: INK, c: '#ff9a3a', p: '#5a3a2a' },
    { h: '#1a1a1a', s: '#e8c098', e: INK, m: '#ffffff', '-': INK, O: INK, c: PINK, p: '#3a3a3a' },
    { h: '#8a6ad0', s: '#f4d0a8', e: INK, m: '#d04a4a', '-': INK, O: INK, c: '#6ac06a', p: '#2a5a3a' }
  ];
  var HL_PAL = { h: '#ffffff', s: '#ffffff', e: '#ffffff', m: '#ffffff', '-': '#ffffff', O: '#ffffff', c: '#ffffff', p: '#ffffff' };
  var FAN_A = ['.#.#.', '##.##', '..o..', '##.##', '.#.#.'];
  var FAN_B = ['#.#.#', '.#.#.', '#.o.#', '.#.#.', '#.#.#'];
  var CHEV = ['#...', '##..', '###.', '####', '###.', '##..', '#...'];
  var MINI_BALLOON = ['.##.', '####', '####', '.##.', '..#.'];

  var MODE = 'ATTRACT';
  var w = null;
  var resultT = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function fresh() {
    return {
      holder: 1, from: 1, to: 1, flyT: 0, f: 0.15, rate: 1 / BURST_T[0], bIdx: 0, holdT: 0, popT: 0, popSeat: -1,
      score: 0, passes: 0, perfects: 0, chain: 0, edge: 0, marks: [], clock: TIME_LIMIT, beepT: 0,
      phase: 'ready', readyT: 0.8, stopT: 0, soakT: 0, partyT: 0, won: false, failPct: 0, milestone: false,
      squeeze: 0, react: [0, 0, 0, 0], flick: null
    };
  }

  function newBalloon(seat) {
    w.bIdx = Math.min(BURST_T.length - 1, w.bIdx + 1);
    w.rate = 1 / BURST_T[w.bIdx];
    w.f = 0.12;
    w.holder = seat; w.from = seat; w.to = seat;
    w.holdT = 0;
    game.audio.tone(523, 0.06, { wave: 'triangle', volume: 0.05, slide: 260 });
  }

  function sendFrom(seat) {
    w.holder = -1;
    w.from = seat;
    w.to = (seat + 1) % 4;
    w.flyT = 0;
    w.holdT = 0;
  }

  function playerPass() {
    var pct = Math.floor(w.f * 100);
    var word = null, pts = pct, col = '#ffffff';
    if (pct >= 95) { word = 'PERFECT'; pts = 500; col = GOLD; w.perfects++; }
    else if (pct >= 88) { word = 'GOOD'; pts = 250; col = AQUA; }
    else if (pct >= 75) { word = 'NICE'; pts = 100; col = PINK; }
    if (pct >= 88) w.chain++; else w.chain = 0;
    if (w.chain >= 2) pts += 100 * (w.chain - 1);
    w.score += pts;
    w.passes++;
    if (pct > w.edge) w.edge = pct;
    w.marks.push(pct >= 95 ? 3 : pct >= 88 ? 2 : pct >= 75 ? 1 : 0);
    var s = SEATS[0];
    if (word) game.feedback.good(s.x, s.y - LAP_H - 140, { text: word, color: col, size: 54 });
    else game.audio.play('se_tap', 0.4);
    game.fx.popup('あと' + (100 - pct) + '%', s.x + 160, s.y - LAP_H - 60, { color: col, size: 42 });
    if (w.chain >= 2) game.fx.popup('x' + w.chain, s.x - 200, s.y - LAP_H - 40, { color: GOLD, size: 46 });
    game.audio.play('se_jump', 0.3);
    if (!w.milestone && w.score >= 1000) { w.milestone = true; game.fx.popup('1000', W / 2, H * 0.2, { color: GOLD, size: 70 }); game.audio.play('se_milestone', 0.5); }
    sendFrom(0);
  }

  function burst() {
    var seat = w.holder >= 0 ? w.holder : w.to;
    var p = balloonPos();
    if (seat === 0) {
      w.phase = 'stop';
      w.stopT = 0.45;
      w.failPct = Math.max(1, Math.round(w.holdT * w.rate * 100 * 0 + 1));
      w.failPct = Math.max(1, Math.min(99, Math.round(Math.min(w.holdT, WARN_T) / BURST_T[w.bIdx] * 100)));
      game.fx.flash('#ffffff', 0.14);
      game.audio.play('se_break', 0.5);
      return;
    }
    // 先輩の手元で割れた: 紙吹雪と驚き顔
    game.audio.play('se_break', 0.35);
    game.fx.burst(p.x, p.y, { color: PINK, count: 18, speed: 380 });
    game.fx.burst(p.x, p.y, { color: GOLD, count: 10, speed: 300 });
    w.react[seat] = 0.8;
    w.popSeat = seat;
    w.popT = 0.45;
    w.holder = -2;
  }

  function seniorWants(seat) {
    if (seat === 1) return w.holdT >= 0.25;
    if (seat === 2) return w.f >= 0.86 || w.holdT >= 1.0;
    // 3番目の先輩(のんびり)は、新入生に割れる寸前の風船を渡さない(渡せない時は自分が抱えたまま)
    if (w.f + w.rate * (FLY_T + 1.0) >= 1) return false;
    return w.holdT >= 0.6;
  }

  function balloonPos() {
    if (w.holder >= 0) {
      var s = SEATS[w.holder];
      var sq = w.holder === 0 && w.squeeze > 0 ? 8 : 0;
      return { x: s.x, y: s.y - LAP_H + sq, fx: s.x, fy: s.y + 30 };
    }
    var a = SEATS[w.from], b = SEATS[w.to], k = clamp(w.flyT / FLY_T, 0, 1);
    var x = a.x + (b.x - a.x) * k, fy = a.y + 30 + (b.y - a.y) * k;
    var arc = Math.sin(k * Math.PI) * 150;
    return { x: x, y: fy - 30 - LAP_H - arc, fx: x, fy: fy };
  }

  function advance(dt) {
    w.clock -= dt;
    if (w.squeeze > 0) w.squeeze -= dt;
    if (w.beepT > 0) w.beepT -= dt;
    for (var r = 0; r < 4; r++) if (w.react[r] > 0) w.react[r] -= dt;
    if (w.holder === -2) {
      w.popT -= dt;
      if (w.popT <= 0) newBalloon((w.popSeat + 1) % 4);
    } else {
      w.f += w.rate * dt;
      if (w.holder >= 0) w.holdT += dt;
      var tLeft = (1 - w.f) / w.rate;
      if (tLeft <= WARN_T && w.beepT <= 0) {
        w.beepT = 0.14;
        game.audio.tone(1300 + (WARN_T - tLeft) * 900, 0.04, { wave: 'square', volume: 0.045 });
      }
      if (w.f >= 1) { w.f = 1; burst(); if (w.phase !== 'run') return; }
      else if (w.holder === -1) {
        w.flyT += dt;
        if (w.flyT >= FLY_T) { w.holder = w.to; w.holdT = 0; game.audio.tone(392, 0.04, { wave: 'triangle', volume: 0.04 }); }
      } else if (w.holder > 0 && seniorWants(w.holder)) {
        sendFrom(w.holder);
        game.audio.tone(660, 0.05, { wave: 'triangle', volume: 0.04, slide: 120 });
      }
    }
    if (w.clock <= 0) {
      w.clock = 0;
      w.phase = 'party';
      w.partyT = 1.0;
      w.won = true;
      game.audio.play('se_powerup', 0.5);
    }
  }

  function settle() {
    var stats = { passes: w.passes, perfect: w.perfects, edgePct: w.edge };
    MODE = 'RESULT';
    resultT = 0;
    if (w.won) { game.audio.play('se_success', 0.6); game.end.success(w.score, stats); }
    else { game.audio.play('se_failure', 0.6); game.end.failure(stats); }
  }

  function stepPlay(dt) {
    if (w.phase === 'ready') {
      w.readyT -= dt;
      if (w.readyT <= 0) { w.phase = 'run'; game.audio.tone(880, 0.1, { wave: 'square', volume: 0.06 }); }
    } else if (w.phase === 'run') {
      advance(dt);
    } else if (w.phase === 'stop') {
      w.stopT -= dt;
      if (w.stopT <= 0) {
        w.phase = 'soak';
        w.soakT = 0.8;
        w.react[0] = 1.2;
        var s = SEATS[0];
        game.fx.burst(s.x, s.y - LAP_H, { color: PINK, count: 26, speed: 460 });
        game.feedback.bad(s.x, s.y - LAP_H - 60, { text: 'MISS', size: 60 });
      }
    } else if (w.phase === 'soak') {
      w.soakT -= dt;
      if (w.soakT <= 0) { w.phase = 'over'; if (MODE === 'PLAYING') settle(); }
    } else if (w.phase === 'party') {
      w.partyT -= dt;
      for (var r = 1; r < 4; r++) w.react[r] = -0.5;
      if (Math.floor(w.partyT * 10) % 3 === 0) game.fx.burst(game.random(200, 880), game.random(H * 0.25, H * 0.5), { color: [PINK, GOLD, AQUA][Math.floor(game.random(0, 3))], count: 8, speed: 320 });
      if (w.partyT <= 0) { w.phase = 'over'; if (MODE === 'PLAYING') settle(); }
    }
  }

  // ── 描画(クォータービュー) ─────────────────────────
  function quad(p, col, alpha) {
    // 凸四角形を横ストリップで塗る(p: 4頂点)
    var minY = 1e9, maxY = -1e9, i;
    for (i = 0; i < 4; i++) { if (p[i][1] < minY) minY = p[i][1]; if (p[i][1] > maxY) maxY = p[i][1]; }
    for (var y = Math.floor(minY); y < maxY; y += 2) {
      var xl = 1e9, xr = -1e9;
      for (i = 0; i < 4; i++) {
        var a = p[i], b = p[(i + 1) % 4];
        if ((y >= a[1] && y < b[1]) || (y >= b[1] && y < a[1])) {
          var x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
          if (x < xl) xl = x;
          if (x > xr) xr = x;
        }
      }
      if (xr > xl) game.draw.rect(xl, y, xr - xl, 2, col, alpha);
    }
  }
  function diamond(x, y, hw, col, alpha) { quad([[x, y - hw / 2], [x + hw, y], [x, y + hw / 2], [x - hw, y]], col, alpha); }
  function isoBox(x, y, hw, hh, top, left, right) {
    quad([[x - hw, y - hh], [x, y + hw / 2 - hh], [x, y + hw / 2], [x - hw, y]], left);
    quad([[x, y + hw / 2 - hh], [x + hw, y - hh], [x + hw, y], [x, y + hw / 2]], right);
    quad([[x, y - hw / 2 - hh], [x + hw, y - hh], [x, y + hw / 2 - hh], [x - hw, y - hh]], top);
  }

  function wallLine(x) { return CORNER_Y + Math.abs(x - W / 2) * 0.5; }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, STYLE.bg[0]], [0.3, STYLE.bg[1]], [1, '#2a2030']]);
    // 奥の壁(左明・右暗)
    for (var x = 0; x < W; x += 6) {
      var b = wallLine(x);
      game.draw.rect(x, WALL_Y, 6, b - WALL_Y, x < W / 2 ? '#7a6a8a' : '#5a4a6a');
    }
    // 障子窓(壁の傾きに沿う線)
    for (var side = -1; side <= 1; side += 2) {
      for (var c = 0; c < 4; c++) {
        var x0 = W / 2 + side * (110 + c * 90);
        var yb = wallLine(x0) - 40;
        game.draw.line(x0, yb, x0, yb - 120, PAPER, 3);
        game.draw.line(x0, yb - 60, x0 + side * 90, yb - 60 + 45, PAPER, 2);
      }
      game.draw.line(W / 2 + side * 110, wallLine(W / 2 + side * 110) - 160, W / 2 + side * 470, wallLine(W / 2 + side * 470) - 160, PAPER, 3);
      game.draw.line(W / 2 + side * 110, wallLine(W / 2 + side * 110) - 40, W / 2 + side * 470, wallLine(W / 2 + side * 470) - 40, PAPER, 3);
    }
    // 床(畳の菱形グリッド)
    quad([[W / 2, CORNER_Y], [W + 600, CORNER_Y + 300 + 600 * 0.5], [W / 2, H * 0.76 + 200], [-600, CORNER_Y + 300 + 600 * 0.5]], TATAMI);
    game.draw.rect(0, H * 0.75, W, H * 0.25, INK);
    for (var k = 0; k < 16; k++) {
      var bb = 160 + k * 90;
      var xs = Math.max(0, 700 - bb + (CORNER_Y - 430)), xe = Math.min(W, (H * 0.75 - bb) / 0.5);
      if (xe > xs) game.draw.line(xs, 0.5 * xs + bb + (CORNER_Y - 430), xe, 0.5 * xe + bb + (CORNER_Y - 430), TATAMI_D, k % 2 ? 2 : 4);
      var cc = 700 + k * 90;
      var xs2 = Math.max(0, 2 * (cc - H * 0.75)), xe2 = Math.min(W, cc - 160);
      if (xe2 > xs2) game.draw.line(xs2, -0.5 * xs2 + cc + (CORNER_Y - 430), xe2, -0.5 * xe2 + cc + (CORNER_Y - 430), TATAMI_D, k % 2 ? 2 : 4);
    }
    // 畳んだ布団の山(隅)
    isoBox(W - 140, CORNER_Y + 330, 90, 40, '#f0e8d8', '#c8b8a8', '#a89888');
    isoBox(W - 140, CORNER_Y + 290, 90, 40, '#a8d0f0', '#88a8c8', '#6888a8');
    isoBox(W - 140, CORNER_Y + 250, 90, 40, '#f0b8c8', '#c898a8', '#a87888');
    // 輪の中央の送風機
    var bx = RING_X, by = RING_Y + 40;
    game.draw.sprite(['..xx..', '.xxxx.', 'xxxxxx', '.xxxx.', '..xx..'], { x: '#000000' }, bx, by + 30, 14, { anchor: 'center', alpha: 0.25 });
    isoBox(bx, by, 60, 50, '#e8e8f0', '#a8a8b8', '#888898');
    game.draw.sprite(Math.floor(t * 12) % 2 ? FAN_A : FAN_B, { '#': AQUA, o: INK }, bx, by - 50, 8, { anchor: 'center' });
  }

  function drawPeople() {
    for (var i = 3; i >= 0; i--) {
      var order = [2, 1, 3, 0][3 - i];
      var s = SEATS[order];
      diamond(s.x, s.y + 40, 80, order === 0 ? AQUA : '#c85a5a', 0.95);
      var t = game.time.elapsed;
      var bob = 0, art = BODY;
      var react = w.react[order];
      if (react > 0) { art = BODY_O; bob = Math.sin(t * 40) * 6; }
      else if (react < 0 || (w.won && w.phase !== 'run')) { art = BODY; bob = -Math.abs(Math.sin(t * 12)) * 24; }
      else if (order === 1) bob = Math.sin(t * 14) * 4;
      else if (order === 2) bob = Math.sin(t * 3) * 3;
      else if (order === 3) art = Math.floor(t * 0.8) % 2 ? BODY_B : BODY;
      else if (Math.floor(t * 2.3) % 5 === 0) art = BODY_B;
      var hl = order === 0 && w.phase === 'stop';
      game.draw.sprite(art, hl ? HL_PAL : PALS[order], s.x, s.y - 20 + bob, hl ? 12 : 10, { anchor: 'center', flipX: s.x > W / 2 });
    }
  }

  function drawBalloon(hl) {
    if (w.holder === -2) return;
    var p = balloonPos();
    var r = 26 + 74 * w.f;
    if (hl) r *= 1.2;
    // 接地影(高さ=影との距離)
    game.draw.sprite(['.xxxxxx.', 'xxxxxxxx', '.xxxxxx.'], { x: '#000000' }, p.fx, p.fy, Math.max(4, r / 5), { anchor: 'center', alpha: 0.3 });
    // 送風機からのチューブ
    var bx = RING_X, by = RING_Y - 10;
    var mx = (bx + p.x) / 2, my = Math.max(by, p.y + r) + 40;
    game.draw.line(bx, by, mx, my, '#ffffff', 5);
    game.draw.line(mx, my, p.x, p.y + r, '#ffffff', 5);
    var tLeft = (1 - w.f) / w.rate;
    var hot = tLeft <= WARN_T && Math.floor(game.time.elapsed * 14) % 2 === 0;
    var body = hl ? '#ffffff' : hot ? RED : PINK;
    var wob = w.f > 0.8 ? Math.sin(game.time.elapsed * 40) * (w.f - 0.8) * 20 : 0;
    game.draw.circle(p.x + wob, p.y, r, body);
    game.draw.circle(p.x + wob - r * 0.35, p.y - r * 0.35, r * 0.22, '#ffffff', 0.7);
    game.draw.circle(p.x + wob, p.y + r + 6, 8, body);
    // 張り筋(75%から本数が増える)
    if (w.f > 0.75 && !hl) {
      var n = Math.floor((w.f - 0.75) / 0.05) + 1;
      for (var i = 0; i < n; i++) {
        var a = -1.2 + i * 0.5;
        var x1 = p.x + wob + Math.cos(a) * r * 0.45, y1 = p.y + Math.sin(a) * r * 0.45;
        game.draw.line(x1, y1, x1 + Math.cos(a) * r * 0.4, y1 + Math.sin(a) * r * 0.4, '#ffffff', 3);
      }
    }
    if (hl) game.draw.circle(p.x, p.y, r * 1.3, '#ffffff', 0.3);
  }

  function drawPad() {
    var y = H * 0.86;
    game.draw.rect(40, H * 0.78, W - 80, H * 0.17, '#2a2234');
    // 張りメーター(右端=割れる)
    var mx = 100, mw = W - 200, my = H * 0.795;
    game.draw.rect(mx, my, mw, 34, '#3a3044');
    game.draw.rect(mx + mw * 0.75, my, mw * 0.13, 34, PINK, 0.45);
    game.draw.rect(mx + mw * 0.88, my, mw * 0.07, 34, AQUA, 0.55);
    game.draw.rect(mx + mw * 0.95, my, mw * 0.05, 34, GOLD, 0.7);
    if (w.holder >= 0 || w.holder === -1) game.draw.rect(mx, my + 10, mw * clamp(w.f, 0, 1), 14, w.holder === 0 ? '#ffffff' : '#9a8aa8');
    game.draw.rect(mx + mw - 6, my - 12, 12, 58, RED);
    // はじく方向のガイド(手元にある時だけ点灯)
    var on = w.holder === 0 && w.phase === 'run';
    for (var c = 0; c < 3; c++) {
      var lit = on && Math.floor(game.time.elapsed * 6) % 3 === c;
      game.draw.sprite(CHEV, { '#': lit ? GOLD : '#6a5a7a' }, W * 0.5 + 40 + c * 90, y + 40, 14, { anchor: 'center', alpha: on ? 1 : 0.4 });
    }
    game.draw.circle(W * 0.3, y + 40, 60, on ? AQUA : '#4a3a5a', on ? 0.5 : 0.3);
  }

  function label(s, x, y, size, color, align) {
    game.draw.text(s, x + 4, y + 4, { size: size, color: INK, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: size, color: color, bold: true, align: align || 'center' });
  }

  function drawStage(hl) {
    drawRoom();
    drawPeople();
    drawBalloon(hl);
    drawPad();
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.1);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, WALL_Y, INK, 0.85);
    label('SCORE ' + w.score, 40, 70, 46, GOLD, 'left');
    label(Math.ceil(w.clock) + ' / ' + TIME_LIMIT, W - 40, 70, 42, AQUA, 'right');
    var timeBar = clamp(w.clock / TIME_LIMIT, 0, 1);
    game.draw.rect(40, 130, W - 80, 16, '#3a3044');
    game.draw.rect(40, 130, (W - 80) * timeBar, 16, timeBar < 0.2 ? RED : AQUA);
    for (var i = 0; i < Math.min(w.marks.length, 14); i++) {
      var m = w.marks[i];
      game.draw.sprite(MINI_BALLOON, { '#': m === 3 ? GOLD : m === 2 ? AQUA : m === 1 ? PINK : '#8a7a9a' }, 60 + i * 50, 190, 7, { anchor: 'center' });
    }
  }

  // ── ATTRACT(実ロジック+ボット) ─────────────────────
  var demo = { t: 0, hx: W * 0.3, hy: H * 0.88, press: false, fl: 0, round: 0, overT: 0 };
  function runDemo(dt) {
    demo.t += dt;
    if (w.phase === 'over') demo.overT += dt;
    if (demo.t <= dt || demo.overT > 1.0 || demo.t > 16) {
      w = fresh();
      w.phase = 'run';
      w.holder = 3; w.f = 0.55; w.rate = 1 / 4.2;
      demo.round = 0; demo.overT = 0; demo.fl = 0; demo.t = dt;
    }
    if (w.phase === 'run' && w.holder === 0) {
      // 1回目: 赤い点滅を見てから払う(成功) / 2回目: 抱えたまま待ちすぎる(失敗)
      if (demo.round === 0 && demo.fl === 0 && w.f >= 0.935) demo.fl = 0.16;
    }
    if (demo.fl > 0) {
      demo.fl -= dt;
      var k = 1 - demo.fl / 0.16;
      demo.hx = W * 0.3 + 300 * k; demo.hy = H * 0.88 - 120 * k; demo.press = true;
      if (demo.fl <= 0) { demo.press = false; if (w.holder === 0) { playerPass(); demo.round = 1; } }
    } else {
      demo.hx += (W * 0.3 - demo.hx) * Math.min(1, dt * 8);
      demo.hy += (H * 0.88 - demo.hy) * Math.min(1, dt * 8);
      demo.press = w.holder === 0 && demo.round === 1;
    }
    stepPlay(dt);
  }

  function begin() {
    w = fresh();
    MODE = 'PLAYING';
    game.audio.play('se_coin', 0.5);
  }

  game.onTap(function () {
    if (MODE === 'ATTRACT') { begin(); return; }
    if (MODE === 'RESULT') { game.audio.play('se_tap', 0.3); MODE = 'ATTRACT'; w = fresh(); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (MODE !== 'PLAYING' || !w) return;
    w.flick = { x: x, y: y, t: game.time.elapsed };
    if (w.phase === 'run' && w.holder === 0) { w.squeeze = 0.12; game.audio.tone(330, 0.04, { wave: 'triangle', volume: 0.04 }); }
  });
  game.onRelease(function (x, y) {
    if (MODE !== 'PLAYING' || !w || !w.flick) return;
    var dx = x - w.flick.x, dy = y - w.flick.y;
    var quick = game.time.elapsed - w.flick.t < 0.6;
    w.flick = null;
    if (Math.sqrt(dx * dx + dy * dy) >= 70 && quick && w.phase === 'run') {
      if (w.holder === 0) playerPass();
      else game.fx.burst(x, y, { color: '#8a7a9a', count: 4, speed: 120 });
    } else if (w.phase === 'run') game.audio.tone(260, 0.03, { wave: 'triangle', volume: 0.03 });
  });

  game.onUpdate(function (dt) {
    if (!w) w = fresh();
    if (MODE === 'ATTRACT') {
      runDemo(dt);
      drawStage(w.phase === 'stop');
      game.draw.hand(demo.hx, demo.hy, { press: demo.press, scale: 14 });
      game.draw.rect(0, 0, W, WALL_Y, INK, 0.75);
      label(TITLE, W / 2, 95, 86, PINK);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 34, '#ffffff');
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.965, 40, GOLD);
      else label('TAP TO START', W / 2, H * 0.965, 36, '#ffffff');
      return;
    }
    if (MODE === 'RESULT') {
      resultT += dt;
      drawStage(false);
      game.draw.rect(0, H * 0.28, W, H * 0.29, INK, 0.82);
      label(w.won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.33, 88, w.won ? GOLD : RED);
      label('SCORE ' + w.score, W / 2, H * 0.4, 52, '#ffffff');
      label('PERFECT ' + w.perfects + '   ' + w.edge + '%', W / 2, H * 0.45, 36, AQUA);
      if (!w.won) label('あと' + w.failPct + '%', W / 2, H * 0.51, 50, GOLD);
      else if (w.score > game.best) label('NEW RECORD', W / 2, H * 0.51, 50, GOLD);
      else label('BEST ' + game.best, W / 2, H * 0.51, 40, '#ffffff');
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.965, 34, '#ffffff');
      if (resultT > 9) { MODE = 'ATTRACT'; w = fresh(); demo.t = 0; }
      return;
    }
    stepPlay(dt);
    drawStage(w.phase === 'stop');
    drawHud();
    if (w.phase === 'ready') label(w.readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.3, 96, GOLD);
  });

  game.onStart(function () {
    game.audio.melody([
      ['G4', 0.5], ['B4', 0.25], ['D5', 0.25], ['G5', 0.5], ['E5', 0.5], ['C5', 0.25], ['E5', 0.25], ['D5', 1],
      ['A4', 0.5], ['C5', 0.25], ['E5', 0.25], ['F#5', 0.5], ['D5', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 1],
    ], { tempo: 140, wave: 'square', volume: 0.045, loop: true, bass: [['G2', 1], ['E2', 1], ['C3', 1], ['D3', 1]] });
    MODE = 'ATTRACT';
    w = fresh();
    demo.t = 0;
  });
})(game);
