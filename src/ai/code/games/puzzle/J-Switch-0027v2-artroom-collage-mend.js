// J-Switch-0027v2-artroom-collage-mend.js
// 図工室の貼り絵なおし — 床に散らばった共同制作の貼り絵の切れ端を、形と絵柄の続きを見て画板の穴へ引きずり戻す
// 操作: 床の切れ端を指でつまみ、壁の画板の空いた穴(形の合う所)へ運んで離す。よその組の夜空の切れ端は右下の箱へ(社内メモ。画面には出さない)
// 終わり: 6片すべて画板へ戻せばCLEAR。置き間違い3回か時間切れでGAME OVER
// @mechanic: drag_sort
// @theme: artroom_collage_mend
// 世界観: 放課後の小学校の図工室で、図工の先生が、床に散らばった子どもたちの共同制作の大きな貼り絵(しぶきから虹をかけるクジラと帆かけ舟)の切れ端を、形と絵柄の続きを見て画板へ元の位置どおり並べ戻し、子どもたちが戻るチャイムまでに一枚の絵に戻す
// 残るもの: 正誤(CLEAR/GAME OVER) + 戻した片数・置き間違い数・片付けたよその切れ端数のスコア
// スタイル: 80s ISO
// @art-direction: wood

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s ISO: 菱形グリッドの床、高さは影の距離で示す(奥ほど小さくしない)
  var STYLE = { bg: ['#f6edd6', '#e4d2aa'], main: ['#d6a86a', '#4a5ad0', '#ff5a6e'], accent: ['#ffe14a', '#2a2040'] };
  var K = {
    wall: '#f6edd6', wall2: '#e4d2aa', floor: '#ecd09a', floor2: '#d2a868', grid: '#b88a52',
    wood: '#b0784a', wood2: '#6e4026', paper: '#fffaf0', hole: '#e6d8bc', holeEdge: '#a89070',
    ink: '#2a2040', white: '#ffffff', red: '#ff5a6e', yellow: '#ffe14a', blue: '#4a5ad0', green: '#3fc46a', shadow: '#3a2a10'
  };

  var GAME_TITLE = 'COLLAGE MEND';
  var TIME_LIMIT = 20;
  var NEEDED = 6;
  var MAX_MISS = 3;
  var COLS = 4, ROWS = 3, CH = 8;
  var BPX = 22, CELL = CH * BPX;            // 画板の1マス = 176px
  var BW = COLS * CELL, BH = ROWS * CELL;   // 704 x 528
  var BX = (W - BW) / 2, BY = 300;
  var FPX = 11;                              // 床に落ちている切れ端の縮尺
  var LIFT = 90;                             // つまんだ片は指の少し上に浮く
  var FLOOR_Y = 880;
  var BOX = { x: 950, y: 1706, hw: 96, hh: 48, h: 84 };
  var SLOTS = [];
  (function () {
    var xs = [250, 540, 830], ys = [1035, 1300, 1565];
    for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) SLOTS.push({ x: xs[i], y: ys[j] });
  })();

  // ── 貼り絵(32x24): 顔のある太陽・雲・鳥・クジラのしぶきから伸びる虹・帆かけ舟・魚 ──
  var PAL = {
    b: '#8fd8ff', w: '#ffffff', y: '#ffe14a', o: '#ff9a3c', r: '#ff5a6e', g: '#3fc46a', p: '#a070e0',
    v: '#4a5ad0', s: '#2a7ae0', c: '#c8f4ff', k: '#2a2040', n: '#b06a3a', d: '#f0d090'
  };
  function ell(x, y, cx, cy, rx, ry) { var dx = (x - cx) / rx, dy = (y - cy) / ry; return dx * dx + dy * dy < 1; }
  function pixelAt(x, y) {
    var ch = y < 15 ? 'b' : 's';
    if (y >= 15 && ((y - 15) % 3 === 0) && ((x + y) % 4) < 2) ch = 'c';
    if (y === 15) ch = 'c';
    if (y >= 22) ch = 'd';
    if (ell(x, y, 12, 3, 3.3, 1.6) || ell(x, y, 10, 4, 2.2, 1.2) || ell(x, y, 27, 3, 3.4, 1.5) || ell(x, y, 29.5, 4, 2, 1.2)) ch = 'w';
    if (y < 15) {
      var d = Math.hypot(x - 17, y - 15);
      if (d >= 8.5 && d < 9.6) ch = 'r';
      else if (d >= 7.4 && d < 8.5) ch = 'o';
      else if (d >= 6.3 && d < 7.4) ch = 'y';
      else if (d >= 5.2 && d < 6.3) ch = 'g';
      else if (d >= 4.1 && d < 5.2) ch = 'p';
    }
    var ds = Math.hypot(x - 4.5, y - 4.5);
    var a = Math.atan2(y - 4.5, x - 4.5), q = Math.round(a / (Math.PI / 4));
    if (ds < 3.3) ch = 'y';
    else if (ds < 4.9 && Math.abs(a - q * Math.PI / 4) < 0.24) ch = 'o';
    if ((x === 3 || x === 6) && y === 4) ch = 'k';
    if (y === 6 && x >= 4 && x <= 5) ch = 'r';
    if ((x === 17 && y === 2) || (x === 18 && y === 3) || (x === 19 && y === 2) || (x === 20 && y === 4) || (x === 21 && y === 5) || (x === 22 && y === 4)) ch = 'k';
    if ((x === 2 && y === 10) || (x === 3 && y === 11) || (x === 4 && y === 10)) ch = 'k';
    if (y >= 17 && x === 1 + (y % 2)) ch = 'g';
    if (ell(x, y, 10.5, 18.5, 7.2, 3.4)) ch = (y >= 20 && x % 2 === 0) ? 'w' : 'v';
    if ((x >= 18 && x <= 19 && y >= 16 && y <= 18) || (y === 15 && x >= 18 && x <= 21) || (y === 14 && (x === 18 || x === 21))) ch = 'v';
    if (x === 6 && y === 17) ch = 'k';
    if (y === 20 && x >= 4 && x <= 6) ch = 'k';
    if ((x === 9 && y >= 12 && y <= 14) || (y === 11 && (x === 8 || x === 10)) || (y === 10 && (x === 7 || x === 11))) ch = 'c';
    if (x === 27 && y >= 8 && y <= 15) ch = 'n';
    if (y >= 8 && y <= 15 && x >= 28 && x <= 28 + Math.floor((y - 8) * 0.45)) ch = 'w';
    if (y >= 10 && y <= 15 && x <= 26 && x >= 26 - Math.floor((y - 10) * 0.4)) ch = 'w';
    if (y === 7 && (x === 27 || x === 28)) ch = 'r';
    if (y >= 16 && y <= 17 && x >= 23 + (y - 16) && x <= 31 - (y - 16)) ch = 'n';
    if (ell(x, y, 27, 20, 1.8, 0.9)) ch = 'o';
    if ((x === 29 && (y === 19 || y === 21)) || (x === 29 && y === 20)) ch = 'o';
    if (x === 26 && y === 20) ch = 'k';
    if ((x === 24 && y === 19) || (x === 25 && y === 17)) ch = 'w';
    return ch;
  }
  var PICTURE = (function () {
    var rows = [];
    for (var y = 0; y < ROWS * CH; y++) { var s = ''; for (var x = 0; x < COLS * CH; x++) s += pixelAt(x, y); rows.push(s); }
    return rows;
  })();
  function cut(c, r, w, h) {
    var out = [];
    for (var j = 0; j < h * CH; j++) out.push(PICTURE[r * CH + j].substr(c * CH, w * CH));
    return out;
  }

  // よその組(夜空の貼り絵)の切れ端 — 形はまぎらわしいが色が違う
  var NPAL = { N: '#1c1c50', Y: '#ffe14a', M: '#f4f0c0', T: '#2a6a4a', U: '#6a4a2a' };
  function nightArt(w, h, seed) {
    var rows = [];
    for (var y = 0; y < h * CH; y++) {
      var s = '';
      for (var x = 0; x < w * CH; x++) {
        var ch = 'N';
        if ((x * 7 + y * 13 + seed * 5) % 19 === 0) ch = 'Y';
        if (h === 1) { var d = Math.hypot(x - 4, y - 4), d2 = Math.hypot(x - 5.6, y - 3); if (d < 3.1 && d2 > 2.5) ch = 'M'; }
        else { if (y > 9 && Math.abs(x - 3.5) < (y - 9) * 0.45 && y < 14) ch = 'T'; if (y >= 14 && x >= 3 && x <= 4) ch = 'U'; }
        s += ch;
      }
      rows.push(s);
    }
    return rows;
  }
  var DECOY_A = nightArt(1, 1, 1), DECOY_B = nightArt(1, 2, 3);

  // 切り分け方は2通り [c, r, w, h]
  var PARTS = [
    [[0, 0, 2, 1], [2, 0, 1, 1], [3, 0, 1, 2], [0, 1, 1, 2], [1, 1, 2, 2], [3, 2, 1, 1]],
    [[0, 0, 1, 2], [1, 0, 1, 1], [2, 0, 2, 1], [0, 2, 1, 1], [1, 1, 2, 2], [3, 1, 1, 2]]
  ];

  // 図工の先生(ベレー帽・エプロン)
  var TEACHER = [
    ['....bbbb....', '...bbbbbbb..', '...hhhhhh...', '..hffffffh..', '..fkfffkff..', '..ffffffff..', '...ffmmff...', '....ffff....',
     '..ssaaaass..', '.ssaaaaaass.', '.f.aaaaaa.f.', '...aaaaaa...', '...aaaaaa...', '....l..l....', '....l..l....', '...ll..ll...'],
    ['....bbbb....', '...bbbbbbb..', '...hhhhhh...', '..hffffffh..', '..fhhffhhf..', '..ffffffff..', '...ffmmff...', '....ffff....',
     '..ssaaaass..', '.ssaaaaaass.', '.f.aaaaaa.f.', '...aaaaaa...', '...aaaaaa...', '....l..l....', '....l..l....', '...ll..ll...'],
    ['....bbbb....', '...bbbbbbb..', '...hhhhhh...', '..hffffffh..', '..fkfffkff..', '..ffffffff..', '...fmmmmf...', 'f...ffff...f',
     's.ssaaaass.s', '.ssaaaaaass.', '...aaaaaa...', '...aaaaaa...', '...aaaaaa...', '....l..l....', '...l....l...', '..ll....ll..']
  ];
  var TPAL = { b: '#4a5ad0', h: '#5a3a2a', f: '#ffd8b0', k: '#2a2040', m: '#d04060', s: '#ffffff', a: '#ff5a6e', l: '#2a2040' };
  // 床の菱形タイル(等角)
  var TILE = (function () {
    var rows = [];
    for (var j = 0; j < 18; j++) {
      var hw = j < 9 ? j + 1 : 18 - j;
      var s = '';
      for (var i = 0; i < 36; i++) s += (i >= 18 - hw * 2 && i < 18 + hw * 2) ? 't' : '.';
      rows.push(s);
    }
    return rows;
  })();

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var pieces, held, placed, misses, trashed, score, comboT, timeLeft, phase, ready, hitStop, outro, ok, halfShown;
  var wrongFx, hoverKey, cheerT, sweatT, hintT, lastTick, failPiece, tense, finalScore;

  function txt(s, x, y, sz, col, al) {
    game.draw.text(s, x + 4, y + 4, { size: sz, color: K.ink, bold: true, align: al || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: al || 'center' });
  }
  function outline(x, y, w, h, th, col, a) {
    game.draw.rect(x, y, w, th, col, a); game.draw.rect(x, y + h - th, w, th, col, a);
    game.draw.rect(x, y, th, h, col, a); game.draw.rect(x + w - th, y, th, h, col, a);
  }
  function rhomb(cx, cy, hw, hh, col) {
    for (var dy = -hh; dy < hh; dy += 4) {
      var w = hw * (1 - Math.abs(dy + 2) / hh);
      game.draw.rect(cx - w, cy + dy, w * 2, 4, col);
    }
  }
  function isoBox(cx, cy, hw, hh, h, top, left, right) {
    for (var x = 0; x < hw; x += 4) {
      game.draw.rect(cx - hw + x, cy + (x / hw) * hh, 4, h, left);
      game.draw.rect(cx + x, cy + hh - (x / hw) * hh, 4, h, right);
    }
    rhomb(cx, cy, hw, hh, top);
  }

  function initGame() {
    var part = PARTS[Math.floor(game.random(0, 2)) % 2];
    pieces = [];
    for (var i = 0; i < part.length; i++) {
      var q = part[i];
      pieces.push({ real: true, c: q[0], r: q[1], w: q[2], h: q[3], art: cut(q[0], q[1], q[2], q[3]), pal: PAL, placed: false, gone: false, pop: 0 });
    }
    pieces.push({ real: false, w: 1, h: 1, art: DECOY_A, pal: NPAL, placed: false, gone: false, pop: 0 });
    pieces.push({ real: false, w: 1, h: 2, art: DECOY_B, pal: NPAL, placed: false, gone: false, pop: 0 });
    var order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    for (var k = order.length - 1; k > 0; k--) { var z = Math.floor(game.random(0, k + 1)) % (k + 1); var tmp = order[k]; order[k] = order[z]; order[z] = tmp; }
    for (var n = 0; n < pieces.length; n++) {
      var sl = SLOTS[order[n]];
      pieces[n].hx = sl.x + game.random(-26, 26); pieces[n].hy = sl.y + game.random(-18, 18);
      pieces[n].x = pieces[n].hx; pieces[n].y = pieces[n].hy;
    }
    held = null; placed = 0; misses = 0; trashed = 0; score = 0; comboT = 0; finalScore = 0;
    timeLeft = TIME_LIMIT; phase = 'ready'; ready = 0.8; hitStop = 0; outro = 0; ok = false; halfShown = false;
    wrongFx = null; hoverKey = ''; cheerT = 0; sweatT = 0; hintT = 1.3; lastTick = -1; failPiece = null; tense = false;
  }

  function holeCenter(p) { return { x: BX + (p.c + p.w / 2) * CELL, y: BY + (p.r + p.h / 2) * CELL }; }
  function anchorOf(p, px, py) {
    var col = Math.round((px - p.w * CELL / 2 - BX) / CELL), row = Math.round((py - p.h * CELL / 2 - BY) / CELL);
    return { col: col, row: row, fits: col >= 0 && row >= 0 && col + p.w <= COLS && row + p.h <= ROWS };
  }
  function overBoard(px, py) { return px > BX - 50 && px < BX + BW + 50 && py > BY - 50 && py < BY + BH + 50; }

  // ── 実ロジック: 切れ端を指の位置(fx,fy)で離す(デモも同じ関数) ──
  function dropPiece(p, fx, fy, isDemo) {
    var px = fx, py = fy - LIFT;
    if (Math.hypot(px - BOX.x, py - BOX.y) < 150) {
      if (!p.real) {
        p.gone = true; trashed++;
        game.fx.burst(BOX.x, BOX.y, { color: K.yellow, count: isDemo ? 8 : 14, speed: 260 });
        if (!isDemo) { score += 60; game.audio.play('se_coin', 0.6); game.fx.popup('+60', BOX.x, BOX.y - 140, { color: K.yellow, size: 52 }); }
        return;
      }
      wrongDrop(p, px, py, isDemo);
      return;
    }
    if (!overBoard(px, py)) {
      p.x = px; p.y = py;
      if (!isDemo) game.audio.play('se_tap', 0.3);
      return;
    }
    if (p.real) {
      var a = anchorOf(p, px, py);
      if (a.col === p.c && a.row === p.r) {
        p.placed = true; p.pop = 1; placed++; cheerT = 0.9;
        var hc = holeCenter(p);
        if (isDemo) { game.fx.burst(hc.x, hc.y, { color: K.green, count: 12, speed: 300 }); return; }
        var quick = comboT > 0;
        score += quick ? 200 : 150;
        game.feedback.good(hc.x, hc.y, { text: quick ? 'NICE' : 'GOOD', color: K.green });
        comboT = 2.4;
        if (!halfShown && placed >= 3 && placed < NEEDED) {
          halfShown = true;
          game.audio.play('se_milestone', 0.6);
          game.fx.popup(placed + ' / ' + NEEDED, W / 2, BY + BH + 70, { color: K.blue, size: 72 });
        }
        if (placed >= NEEDED) finish(true);
        return;
      }
    }
    wrongDrop(p, px, py, isDemo);
  }

  function wrongDrop(p, px, py, isDemo) {
    wrongFx = { p: p, x: px, y: py, t: 0.38 };
    p.x = px; p.y = py; sweatT = 1.0;
    if (isDemo) { game.fx.burst(px, py, { color: K.red, count: 10, speed: 240 }); game.audio.tone('E3', 0.12, { wave: 'square', volume: 0.04 }); return; }
    misses++; comboT = 0;
    hitStop = 0.38;
    game.feedback.bad(px, py, { text: 'MISS' });
    if (misses >= MAX_MISS) { failPiece = p; finish(false); }
  }

  function finish(win) {
    if (phase === 'stop' || phase === 'outro') return;
    ok = win; phase = 'stop'; hitStop = 0.5; held = null;
    game.audio.stopBgm();
    if (win) {
      score += Math.round(timeLeft * 25);
      cheerT = 4;
      game.fx.flash(K.white, 0.35);
      game.audio.play('se_success', 0.7);
      for (var i = 0; i < 4; i++) game.fx.burst(BX + BW * (0.15 + i * 0.23), BY + BH * 0.5, { color: [K.red, K.yellow, K.green, K.blue][i], count: 18, speed: 520 });
    } else {
      sweatT = 4;
      if (!failPiece) {
        for (var k = 0; k < pieces.length; k++) if (pieces[k].real && !pieces[k].placed) { failPiece = pieces[k]; break; }
      }
      var hc = failPiece && failPiece.real ? holeCenter(failPiece) : { x: W / 2, y: BY + BH / 2 };
      game.feedback.bad(hc.x, hc.y, { text: timeLeft <= 0 ? 'TIME UP' : 'GAME OVER' });
      game.audio.play('se_failure', 0.6);
    }
    finalScore = score;
  }

  function pieceAt(x, y) {
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i];
      if (p.placed || p.gone || (wrongFx && wrongFx.p === p)) continue;
      var pw = p.w * CH * FPX, ph = p.h * CH * FPX;
      if (Math.abs(x - p.x) < pw / 2 + 28 && Math.abs(y - p.y) < ph / 2 + 28) return p;
    }
    return null;
  }

  function startBgm(fast) {
    game.audio.melody([
      ['E5', 0.5], ['G5', 0.5], ['C6', 0.5], ['G5', 0.5], ['A5', 1], ['F5', 0.5], ['A5', 0.5],
      ['G5', 1], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 1], ['G4', 1]
    ], { tempo: fast ? 172 : 136, wave: 'square', volume: 0.05, loop: true, bass: [['C3', 2], ['F3', 2], ['G3', 2], ['C3', 2]] });
  }

  // ── 入力 ──
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; initGame(); startBgm(false);
      return;
    }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.4); state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || phase !== 'play' || hitStop > 0 || held) return;
    var p = pieceAt(x, y);
    if (p) {
      held = p; p.x = x; p.y = y - LIFT; hoverKey = '';
      game.audio.play('se_jump', 0.35);
      game.fx.burst(x, y, { color: K.white, count: 6, speed: 160 });
    } else {
      game.audio.tone('C3', 0.05, { wave: 'square', volume: 0.03 });
      game.fx.burst(x, y, { color: K.grid, count: 3, speed: 80 });
    }
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || !held) return;
    held.x = x; held.y = y - LIFT;
    var key = '';
    if (overBoard(held.x, held.y)) { var a = anchorOf(held, held.x, held.y); if (a.fits) key = a.col + ',' + a.row; }
    if (key && key !== hoverKey) game.audio.tone('C6', 0.03, { wave: 'triangle', volume: 0.03 });
    hoverKey = key;
  });
  game.onRelease(function (x, y) {
    if (state !== S.PLAYING || !held) return;
    var p = held;
    held = null;
    if (phase !== 'play') { p.x = x; p.y = y - LIFT; game.audio.play('se_tap', 0.2); return; }
    dropPiece(p, x, y, false);
  });

  // ── ATTRACT ゴースト実演(実ロジック): 大きい片を穴へ / 夜空の切れ端を画板へ→はじかれる / 横長の片を穴へ / 夜空の切れ端を箱へ ──
  var DEMO_STEP = 1.45;
  var demo = { t: 0, gx: W / 2, gy: H * 0.75, press: false, plan: [], done: -1 };
  function demoPlan() {
    var big = null, wide = null, night = null, other = null;
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (!p.real) { if (!night) night = p; continue; }
      if (p.w === 2 && p.h === 2) big = p;
      else if (p.w === 2 && !wide) wide = p;
      else if (!other) other = p;
    }
    var oc = holeCenter(other);
    return [
      { p: big, x: holeCenter(big).x, y: holeCenter(big).y },
      { p: night, x: oc.x, y: oc.y },
      { p: wide, x: holeCenter(wide).x, y: holeCenter(wide).y },
      { p: night, x: BOX.x, y: BOX.y }
    ];
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 7.0;
    if (cyc < dt || demo.t <= dt) { initGame(); phase = 'demo'; demo.plan = demoPlan(); demo.done = -1; }
    demo.press = false;
    var k = Math.floor((cyc - 0.5) / DEMO_STEP);
    if (cyc < 0.5 || k > 3) {
      held = null;
      demo.gx += (W * 0.5 - demo.gx) * Math.min(1, dt * 3); demo.gy += (H * 0.6 - demo.gy) * Math.min(1, dt * 3);
      return;
    }
    var mv = demo.plan[k];
    var f = (cyc - 0.5 - k * DEMO_STEP) / DEMO_STEP;
    var ex = mv.x, ey = mv.y + LIFT;
    if (f < 0.25) {
      demo.gx += (mv.p.x - demo.gx) * Math.min(1, dt * 12); demo.gy += (mv.p.y - demo.gy) * Math.min(1, dt * 12);
    } else if (f < 0.82) {
      if (held !== mv.p) { held = mv.p; demo.sx = demo.gx; demo.sy = demo.gy; }
      var e = (f - 0.25) / 0.57; e = e * e * (3 - 2 * e);
      demo.gx = demo.sx + (ex - demo.sx) * e; demo.gy = demo.sy + (ey - demo.sy) * e;
      demo.press = true;
      held.x = demo.gx; held.y = demo.gy - LIFT;
    } else if (demo.done < k) {
      demo.done = k; held = null;
      dropPiece(mv.p, ex, ey, true);
    }
  }

  function tickPieces(dt) {
    if (cheerT > 0) cheerT -= dt;
    if (sweatT > 0) sweatT -= dt;
    if (wrongFx) { wrongFx.t -= dt; if (wrongFx.t <= 0) wrongFx = null; }
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (p.pop > 0) p.pop = Math.max(0, p.pop - dt * 3);
      if (p === held || p.placed || p.gone || (wrongFx && wrongFx.p === p)) continue;
      var m = Math.min(1, dt * 9);
      p.x += (p.hx - p.x) * m; p.y += (p.hy - p.y) * m;
    }
  }

  // ── 描画 ──
  function drawRoom(t) {
    game.draw.gradient(0, FLOOR_Y, [[0, K.wall], [1, K.wall2]]);
    // 壁の子どもの絵と時計
    var frames = [[40, 330, '#ff9a3c'], [40, 520, '#3fc46a'], [935, 520, '#a070e0']];
    for (var f = 0; f < frames.length; f++) {
      var fr = frames[f];
      game.draw.rect(fr[0], fr[1], 110, 140, K.wood);
      game.draw.rect(fr[0] + 8, fr[1] + 8, 94, 124, K.paper);
      game.draw.circle(fr[0] + 55, fr[1] + 60 + Math.sin(t * 2 + f) * 4, 26, fr[2]);
      game.draw.rect(fr[0] + 30, fr[1] + 100, 50, 10, fr[2]);
    }
    var cx = 990, cy = 390, frac = timeLeft === undefined ? 1 : Math.max(0, timeLeft / TIME_LIMIT);
    var warn = state === S.PLAYING && phase === 'play' && timeLeft < 5 && Math.floor(t * 6) % 2 === 0;
    game.draw.circle(cx, cy, 58, warn ? K.red : K.ink);
    game.draw.circle(cx, cy, 50, K.paper);
    game.draw.rect(cx - 3, cy - 50, 6, 12, K.red);
    var ang = -Math.PI / 2 - frac * Math.PI * 2;
    game.draw.line(cx, cy, cx + Math.cos(ang) * 40, cy + Math.sin(ang) * 40, K.ink, 6);
    game.draw.line(cx, cy, cx, cy - 26, K.ink, 8);
    // 床: 菱形タイル + 等角の格子線
    game.draw.rect(0, FLOOR_Y - 16, W, 16, K.wood2);
    game.draw.gradient(FLOOR_Y, H, [[0, K.floor2], [1, K.floor]]);
    for (var s = 1; FLOOR_Y + (s - 1) * 45 < H; s += 2) {
      for (var x = 90; x < W + 90; x += 180) game.draw.sprite(TILE, { t: K.floor }, x - 90, FLOOR_Y + s * 45 - 45, 5);
    }
    for (var k = -12; k < 18; k++) {
      var xa = k * 180 + 90;
      if (xa + 2 * (H - FLOOR_Y) > 0 && xa < W) game.draw.line(xa, FLOOR_Y, xa + 2 * (H - FLOOR_Y), H, K.grid, 2);
      if (xa > 0 && xa - 2 * (H - FLOOR_Y) < W) game.draw.line(xa, FLOOR_Y, xa - 2 * (H - FLOOR_Y), H, K.grid, 2);
    }
    // 等角の小物: 絵の具箱の台(高さは影で)
    isoBox(96, 960, 64, 32, 44, '#7fd0ff', '#4a90c0', '#2a6a90');
    isoBox(985, 960, 64, 32, 44, '#ff9aa8', '#d0606e', '#a04050');
    for (var b = 0; b < 3; b++) game.draw.circle(80 + b * 18, 954 + Math.sin(t * 3 + b) * 2, 8, [K.red, K.yellow, K.green][b]);
  }

  function drawBoard(t) {
    for (var k = 1; k <= 9; k++) game.draw.rect(BX - 28 + k * 2, BY - 28 - k, BW + 56, BH + 56, K.wood2);
    game.draw.rect(BX - 28, BY - 28, BW + 56, BH + 56, K.wood);
    game.draw.rect(BX - 10, BY - 10, BW + 20, BH + 20, K.paper);
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (!p.real) continue;
      var x = BX + p.c * CELL, y = BY + p.r * CELL, w = p.w * CELL, h = p.h * CELL;
      if (p.placed) {
        var sc = 1 + p.pop * 0.1;
        game.draw.sprite(p.art, PAL, x + w / 2 - (w * sc) / 2, y + h / 2 - (h * sc) / 2, BPX * sc);
        if (p.pop > 0) outline(x, y, w, h, 6, K.white, p.pop);
      } else {
        game.draw.rect(x + 3, y + 3, w - 6, h - 6, K.hole);
        game.draw.rect(x + 3, y + 3, w - 6, 10, K.holeEdge, 0.5);
        game.draw.rect(x + 3, y + 3, 10, h - 6, K.holeEdge, 0.5);
        for (var d = 10; d < w - 10; d += 28) { game.draw.rect(x + d, y + 6, 14, 4, K.holeEdge); game.draw.rect(x + d, y + h - 10, 14, 4, K.holeEdge); }
        for (var e = 10; e < h - 10; e += 28) { game.draw.rect(x + 6, y + e, 4, 14, K.holeEdge); game.draw.rect(x + w - 10, y + e, 4, 14, K.holeEdge); }
      }
    }
    if ((phase === 'stop' || phase === 'outro') && failPiece && failPiece.real && !failPiece.placed && !ok) {
      var fx = BX + failPiece.c * CELL, fy = BY + failPiece.r * CELL;
      if (Math.floor(t * 10) % 2 === 0) outline(fx - 6, fy - 6, failPiece.w * CELL + 12, failPiece.h * CELL + 12, 10, K.white, 1);
    }
    if (phase === 'stop' && ok && Math.floor(t * 12) % 2 === 0) outline(BX - 28, BY - 28, BW + 56, BH + 56, 12, K.yellow, 1);
  }

  function drawBox(t) {
    isoBox(BOX.x, BOX.y, BOX.hw, BOX.hh, BOX.h, '#5a3a20', '#c89058', '#a06a38');
    rhomb(BOX.x, BOX.y + 6, BOX.hw - 14, BOX.hh - 8, '#3a2412');
    for (var i = 0; i < trashed; i++) game.draw.rect(BOX.x - 40 + i * 34, BOX.y - 30 - i * 6, 46, 40, '#1c1c50');
    var hot = held && !held.real;
    if (hot || state === S.ATTRACT) {
      var a = 0.4 + 0.4 * Math.sin(t * 8);
      for (var r = 0; r < 3; r++) game.draw.circle(BOX.x - 40 + r * 40, BOX.y - 66 + Math.sin(t * 4 + r) * 6, 7, K.white, a);
    }
  }

  function drawFloorPiece(p, t, i) {
    var pw = p.w * CH * FPX, ph = p.h * CH * FPX;
    var bob = Math.sin(t * 2.2 + i) * 4, sway = Math.cos(t * 1.7 + i * 0.8) * 3;
    var x = p.x + sway, y = p.y + bob;
    game.draw.rect(x - pw / 2 + 10, y - ph / 2 + 12, pw + 8, ph + 8, K.shadow, 0.28);
    game.draw.rect(x - pw / 2 - 5, y - ph / 2 - 5, pw + 10, ph + 10, K.white);
    game.draw.sprite(p.art, p.pal, x - pw / 2, y - ph / 2, FPX);
    outline(x - pw / 2 - 10, y - ph / 2 - 10, pw + 20, ph + 20, 4, K.white, 0.3 + 0.35 * Math.sin(t * 5 + i));
  }

  function drawLifted(p, x, y, flash) {
    var pw = p.w * CELL, ph = p.h * CELL;
    var sc = flash ? 1.12 : 1;
    pw *= sc; ph *= sc;
    game.draw.rect(x - pw / 2 + 28, y - ph / 2 + 48, pw, ph, K.shadow, 0.22);
    game.draw.rect(x - pw / 2 - 6, y - ph / 2 - 6, pw + 12, ph + 12, K.white);
    game.draw.sprite(p.art, p.pal, x - pw / 2, y - ph / 2, BPX * sc);
    if (flash) game.draw.rect(x - pw / 2, y - ph / 2, pw, ph, K.white, 0.55);
  }

  function drawPieces(t) {
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (p.placed || p.gone || p === held || (wrongFx && wrongFx.p === p)) continue;
      drawFloorPiece(p, t, i);
    }
    if (held) {
      if (overBoard(held.x, held.y)) {
        var a = anchorOf(held, held.x, held.y);
        if (a.fits) outline(BX + a.col * CELL - 6, BY + a.row * CELL - 6, held.w * CELL + 12, held.h * CELL + 12, 8, K.white, 0.9);
      }
      drawLifted(held, held.x, held.y, false);
    }
    if (wrongFx) drawLifted(wrongFx.p, wrongFx.x, wrongFx.y, Math.floor(t * 20) % 2 === 0);
  }

  function drawTeacher(t) {
    var fr = cheerT > 0 ? 2 : (Math.floor(t * 1.6) % 4 === 3 ? 1 : 0);
    var y = H * 0.935 + Math.sin(t * 2.4) * 5 - (cheerT > 0 ? Math.abs(Math.sin(t * 9)) * 26 : 0);
    game.draw.sprite(TEACHER[fr], TPAL, 118, y, 10, { anchor: 'center' });
    if (sweatT > 0) {
      game.draw.circle(178, y - 50 + (1 - (sweatT % 1)) * 30, 9, '#7fd0ff');
      game.draw.circle(60, y - 40 + ((sweatT * 1.3) % 1) * 30, 7, '#7fd0ff');
    }
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 228, K.ink);
    txt(placed + ' / ' + NEEDED, 60, 82, 68, K.white, 'left');
    txt('SCORE ' + score, 60, 150, 34, K.yellow, 'left');
    for (var m = 0; m < MAX_MISS; m++) {
      var used = m < misses;
      game.draw.rect(420 + m * 78, 58, 60, 34, used ? K.red : '#5a5070');
      game.draw.rect(420 + m * 78, 58, 22, 34, used ? '#ffc0c8' : '#7a7090');
    }
    var low = timeLeft < 5 && Math.floor(t * 8) % 2 === 0;
    game.draw.rect(60, 190, 760, 20, '#4a4060');
    game.draw.rect(60, 190, 760 * Math.max(0, timeLeft / TIME_LIMIT), 20, low ? K.red : K.yellow);
    // お手本の写真(完成時に撮った一枚)
    game.draw.rect(856, 26, 176, 136, K.white);
    game.draw.sprite(PICTURE, PAL, 864, 34, 5);
    game.draw.rect(920, 16, 48, 22, K.yellow, 0.75);
  }

  function drawResultPanel(t) {
    game.draw.rect(70, H * 0.3, W - 140, H * 0.36, K.ink, 0.93);
    outline(70, H * 0.3, W - 140, H * 0.36, 8, ok ? K.yellow : K.red, 1);
    txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.35, 100, ok ? K.yellow : K.red);
    txt(placed + ' / ' + NEEDED, W / 2, H * 0.42, 64, K.white);
    txt('MISS ' + misses + '   +' + trashed, W / 2, H * 0.47, 40, K.white);
    txt('SCORE ' + finalScore, W / 2, H * 0.52, 52, K.white);
    if (ok && finalScore > game.best) {
      if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, H * 0.58, 56, K.yellow);
    } else txt('BEST ' + Math.max(game.best, ok ? finalScore : 0), W / 2, H * 0.58, 44, K.yellow);
    if (!ok) txt('あと' + Math.max(1, NEEDED - placed) + '片!', W / 2, H * 0.63, 52, K.yellow);
  }

  function drawScene(t) {
    drawRoom(t);
    drawBoard(t);
    drawBox(t);
    drawTeacher(t);
    drawPieces(t);
  }

  function drawTitle(t) {
    game.draw.rect(0, 0, W, 228, K.ink);
    var y = H * 0.048 + Math.sin(t * 2) * 6;
    for (var k = 6; k >= 1; k--) game.draw.text(GAME_TITLE, W / 2 + k * 2, y + k, { size: 88, color: k > 3 ? K.wood2 : K.wood, bold: true, align: 'center' });
    game.draw.text(GAME_TITLE, W / 2, y, { size: 88, color: K.yellow, bold: true, align: 'center' });
    game.draw.text('HI-SCORE ' + game.best, W / 2, 182, { size: 38, color: K.white, bold: true, align: 'center' });
    if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.455, 46, K.red);
    else txt('TAP TO START', W / 2, H * 0.455, 42, K.ink);
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (state === S.ATTRACT) {
      if (pieces === undefined) initGame();
      stepDemo(dt);
      tickPieces(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      drawTitle(t);
      return;
    }
    if (state === S.RESULT) { drawScene(t); drawHud(t); drawResultPanel(t); return; }

    tickPieces(dt);
    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (hitStop > 0) hitStop -= dt;
      else {
        timeLeft -= dt; comboT -= dt; hintT -= dt;
        if (timeLeft < 5 && !tense) { tense = true; startBgm(true); }
        if (timeLeft < 5 && Math.ceil(timeLeft) !== lastTick) { lastTick = Math.ceil(timeLeft); game.audio.tone('A5', 0.06, { wave: 'square', volume: 0.05 }); }
        if (timeLeft <= 0) { timeLeft = 0; finish(false); }
      }
    } else if (phase === 'stop') {
      hitStop -= dt;
      if (hitStop <= 0) { phase = 'outro'; outro = 1.8; }
    } else if (phase === 'outro') {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        drawScene(t); drawHud(t); drawResultPanel(t);
        var stats = { placed: placed, needed: NEEDED, misses: misses, tidied: trashed };
        if (ok) game.end.success(finalScore, stats); else game.end.failure(stats);
        return;
      }
    }

    drawScene(t);
    drawHud(t);
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.3, 120, K.red);
    if (phase === 'play' && hintT > 0) {
      // 開始時お手本: 一番大きい切れ端を一度だけ指さす
      for (var i = 0; i < pieces.length; i++) {
        var p = pieces[i];
        if (p.real && p.w === 2 && p.h === 2 && !p.placed && p !== held) {
          outline(p.x - 100, p.y - 100, 200, 200, 6, K.white, 0.5 + 0.5 * Math.sin(t * 14));
          game.draw.hand(p.x + 20, p.y + 30, { press: hintT < 0.7, scale: 12, alpha: 0.75 });
        }
      }
    }
    if (phase === 'outro') drawResultPanel(t);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame();
    startBgm(false);
  });
})(game);
