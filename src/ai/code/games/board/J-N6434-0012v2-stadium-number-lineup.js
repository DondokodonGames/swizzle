// J-N6434-0012v2-stadium-number-lineup.js
// 背番号ならべ — 伝令が次々に届ける背番号の札を、メンバー表の板の札と札のすき間へ差し込み、小さい順の列を育てていく
// 操作: 下の受け皿に届いた札を指でつまみ、板の上の「小さい順になる」すき間へ運んで離す。指を板の上で動かすと札が左右に開いて差し込み先が見える(社内メモ。画面には出さない)
// 終わり: 届く8枚をすべて正しく差し込めばCLEAR。差し込み違い3回か時間切れでGAME OVER
// @mechanic: drag_sort
// @theme: stadium_number_lineup
// 世界観: 夏の地方大会のナイター前の球場で、野球部のマネージャーが、伝令の後輩が走って次々に届ける背番号の札を、照明に浮かぶメンバー表の板へ小さい順に差し込んでいき、審判の提出の合図までに試合前のメンバー表を仕上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + 差し込んだ枚数・差し込み違い・最大連続のスコア
// スタイル: 80s NEON
// @art-direction: wood

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s NEON: 濃紺〜黒グラデ + シアン/マゼンタ/イエロー/白の発光、点滅が命
  var STYLE = { bg: ['#02021a', '#120838', '#1c0a40'], main: ['#29f0ff', '#ff3cc8', '#ffe94a'], accent: ['#ffffff', '#3cff8a'] };
  var C = { cyan: '#29f0ff', pink: '#ff3cc8', yellow: '#ffe94a', white: '#ffffff', green: '#3cff8a', red: '#ff3a4a', card: '#120a30', ink: '#04020e', dim: '#3a2a6a' };

  var GAME_TITLE = 'LINEUP SORT';
  var TIME_LIMIT = 20;
  var NEEDED = 8;
  var MAX_MISS = 3;
  var CW = 86, CHT = 124, PITCH = 98;
  var BOARD_Y = 770;
  var SLOT_X = [330, 540, 750], SLOT_Y = 1575, SLOT_S = 1.25;
  var HOLD_S = 1.15, LIFT = 80;

  var MANAGER = [
    ['...ppppp....', '..ppppppp...', '..pkkkkkkk..', '..ffffff.hh.', '..fkffkf.hh.', '..ffffff..h.', '...fmmf.....', '....ff......', '..wwwwwwcc..', '.wwwwwwwcc..', '.f.wwwwwcc..', '...nnnnn....', '...n...n....', '..nn...nn...'],
    ['...ppppp....', '..ppppppp...', '..pkkkkkkk..', '..ffffff.hh.', '..fkffkf..hh', '..ffffff...h', '...fmmf.....', 'f...ff....f.', 'wwwwwwwwwww.', '...wwwww....', '...wwwww....', '...nnnnn....', '..n.....n...', '.nn.....nn..']
  ];
  var MPAL = { p: '#ff3cc8', k: '#04020e', f: '#ffd0b0', h: '#3a2010', m: '#d04060', w: '#ffffff', c: '#29f0ff', n: '#3a2a6a' };
  var RUNNER = [
    ['..yyyy..', '.yyyyyk.', '.ffffff.', '.fkffk..', '..ffff..', '.wwwww..', 'f.www.f.', '..n.n...', '.n...n..'],
    ['..yyyy..', '.yyyyyk.', '.ffffff.', '.fkffk..', '..ffff..', '.wwwww..', '.fwwwf..', '..nn....', '..n.n...']
  ];
  var RPAL = { y: '#ffe94a', k: '#04020e', f: '#ffd0b0', w: '#ffffff', n: '#3a2a6a' };
  var UMP = [
    ['..kkkk..', '.kkkkkk.', '.ffffff.', '.fkffkf.', '.ffffff.', '..ffff..', '.kkkkkk.', 'kkkkkkkk', 'f.kkkk.f', '..kkkk..', '..k..k..', '.kk..kk.'],
    ['..kkkk..', '.kkkkkk.', '.ffffff.', '.fkffkf.', '.ffmmff.', '..ffff..', '.kkkkkkf', 'kkkkkkk.', 'f.kkkk..', '..kkkk..', '..k..k..', '.kk..kk.']
  ];
  var UPAL = { k: '#2a2a5a', f: '#ffd0b0', m: '#ff3a4a' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var row, inbox, queue, held, hoverIdx, inserted, misses, combo, maxCombo, score, finalScore;
  var timeLeft, deliverT, runner, wrongFx, phase, ready, hitStop, outro, ok, halfShown, tense, lastTick, cheerT, hintT;

  function hexA(hex, a) {
    return 'rgba(' + parseInt(hex.substr(1, 2), 16) + ',' + parseInt(hex.substr(3, 2), 16) + ',' + parseInt(hex.substr(5, 2), 16) + ',' + a + ')';
  }
  function glowLine(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, hexA(col, 0.18), w * 4);
    game.draw.line(x1, y1, x2, y2, hexA(col, 0.4), w * 2);
    game.draw.line(x1, y1, x2, y2, col, w);
  }
  function glowRect(x, y, w, h, col, th) {
    glowLine(x, y, x + w, y, col, th); glowLine(x + w, y, x + w, y + h, col, th);
    glowLine(x + w, y + h, x, y + h, col, th); glowLine(x, y + h, x, y, col, th);
  }
  function txt(s, x, y, sz, col, al) {
    game.draw.text(s, x - 3, y, { size: sz, color: hexA(col, 0.3), bold: true, align: al || 'center', font: 'monospace' });
    game.draw.text(s, x, y - 3, { size: sz, color: hexA(col, 0.3), bold: true, align: al || 'center', font: 'monospace' });
    game.draw.text(s, x + 3, y + 3, { size: sz, color: C.ink, bold: true, align: al || 'center', font: 'monospace' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: al || 'center', font: 'monospace' });
  }

  function initGame() {
    var pool = [];
    for (var i = 1; i <= 20; i++) pool.push(i);
    for (var k = pool.length - 1; k > 0; k--) { var z = Math.floor(game.random(0, k + 1)) % (k + 1); var tmp = pool[k]; pool[k] = pool[z]; pool[z] = tmp; }
    var nums = pool.slice(0, 10);
    var pre = [nums[0], nums[1]].sort(function (a, b) { return a - b; });
    row = [];
    for (var r = 0; r < pre.length; r++) row.push({ n: pre[r], x: W / 2 + (r - 0.5) * PITCH, pop: 0, red: 0 });
    queue = nums.slice(2);
    inbox = [null, null, null];
    inbox[0] = { n: queue.shift(), x: SLOT_X[0], y: SLOT_Y, pop: 1 };
    inbox[1] = { n: queue.shift(), x: SLOT_X[1], y: SLOT_Y, pop: 1 };
    held = null; hoverIdx = -1; inserted = 0; misses = 0; combo = 0; maxCombo = 0; score = 0; finalScore = 0;
    timeLeft = TIME_LIMIT; deliverT = 1.0; runner = null; wrongFx = null;
    phase = 'ready'; ready = 0.8; hitStop = 0; outro = 0; ok = false; halfShown = false; tense = false; lastTick = -1; cheerT = 0; hintT = 1.2;
  }

  // 列のすき間の x(n枚の列に対して k 番目のすき間)
  function gapX(k) { return W / 2 + (k - row.length / 2) * PITCH; }
  function insertIndexAt(x) {
    var idx = 0;
    for (var i = 0; i < row.length; i++) if (W / 2 + (i - (row.length - 1) / 2) * PITCH < x) idx = i + 1;
    return idx;
  }
  function overBoard(y) { return y > BOARD_Y - 230 && y < BOARD_Y + 210; }
  function correctIndex(n) { var idx = 0; for (var i = 0; i < row.length; i++) if (row[i].n < n) idx = i + 1; return idx; }

  // ── 実ロジック: 札を差し込む(デモも同じ関数) ──
  function tryInsert(card, slot, x, y, isDemo) {
    if (!overBoard(y)) {
      card.x = x; card.y = y;
      if (!isDemo) game.audio.play('se_tap', 0.3);
      return;
    }
    var idx = insertIndexAt(x);
    var leftOk = idx === 0 || row[idx - 1].n < card.n;
    var rightOk = idx === row.length || row[idx].n > card.n;
    if (leftOk && rightOk) {
      inbox[slot] = null;
      row.splice(idx, 0, { n: card.n, x: x, pop: 1, red: 0 });
      inserted++; combo++; maxCombo = Math.max(maxCombo, combo); cheerT = 0.8;
      if (isDemo) { game.fx.burst(x, BOARD_Y, { color: C.cyan, count: 12, speed: 320 }); return; }
      score += 100 + (combo - 1) * 30;
      game.feedback.good(x, BOARD_Y - 40, { text: combo >= 3 ? 'NICE' : 'GOOD', color: C.cyan });
      if (combo >= 3) game.fx.popup('x' + combo, x, BOARD_Y - 170, { color: C.yellow, size: 56 });
      if (!halfShown && inserted >= NEEDED / 2 && inserted < NEEDED) {
        halfShown = true;
        game.audio.play('se_milestone', 0.6);
        game.fx.popup(inserted + ' / ' + NEEDED, W / 2, BOARD_Y - 260, { color: C.pink, size: 80 });
      }
      if (inserted >= NEEDED) finish(true);
      return;
    }
    // 差し込み違い: 札と、順番を崩した隣の札を赤く光らせる
    wrongFx = { card: card, slot: slot, x: gapX(idx), y: BOARD_Y, t: 0.4 };
    if (!leftOk) row[idx - 1].red = 0.6;
    if (!rightOk) row[idx].red = 0.6;
    if (isDemo) { game.fx.burst(gapX(idx), BOARD_Y, { color: C.red, count: 10, speed: 260 }); game.audio.tone('D3', 0.12, { wave: 'square', volume: 0.04 }); return; }
    misses++; combo = 0;
    hitStop = 0.4;
    game.feedback.bad(gapX(idx), BOARD_Y, { text: 'MISS' });
    if (misses >= MAX_MISS) finish(false);
  }

  function finish(win) {
    if (phase === 'stop' || phase === 'outro') return;
    ok = win; phase = 'stop'; hitStop = 0.5; held = null; hoverIdx = -1;
    game.audio.stopBgm();
    if (win) {
      score += Math.round(timeLeft * 30);
      cheerT = 4;
      game.fx.flash(C.cyan, 0.3);
      game.audio.play('se_success', 0.7);
      for (var i = 0; i < row.length; i++) game.fx.burst(row[i].x, BOARD_Y, { color: [C.cyan, C.pink, C.yellow][i % 3], count: 8, speed: 420 });
    } else {
      game.feedback.bad(W / 2, SLOT_Y - 120, { text: timeLeft <= 0 ? 'TIME UP' : 'GAME OVER' });
      game.audio.play('se_failure', 0.6);
    }
    finalScore = score;
  }

  function cardAt(x, y) {
    for (var s = 0; s < 3; s++) {
      var c = inbox[s];
      if (!c || (wrongFx && wrongFx.card === c)) continue;
      if (Math.abs(x - c.x) < CW * SLOT_S / 2 + 30 && Math.abs(y - c.y) < CHT * SLOT_S / 2 + 30) return s;
    }
    return -1;
  }

  function startBgm(fast) {
    game.audio.melody([
      ['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['G5', 0.5], ['E5', 1], ['C5', 0.5], ['E5', 0.5],
      ['D5', 1], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5], ['A4', 0.5], ['B4', 1], ['D5', 1]
    ], { tempo: fast ? 188 : 150, wave: 'square', volume: 0.05, loop: true, bass: [['G2', 2], ['C3', 2], ['D3', 2], ['G2', 2]] });
  }

  // ── 入力 ──
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.6); state = S.PLAYING; initGame(); startBgm(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.4); state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || phase !== 'play' || hitStop > 0 || held) return;
    var s = cardAt(x, y);
    if (s >= 0) {
      held = { card: inbox[s], slot: s };
      held.card.x = x; held.card.y = y - LIFT;
      game.audio.play('se_jump', 0.35);
      game.fx.burst(x, y, { color: C.yellow, count: 6, speed: 160 });
    } else {
      game.audio.tone('C3', 0.05, { wave: 'square', volume: 0.03 });
      game.fx.burst(x, y, { color: C.dim, count: 3, speed: 90 });
    }
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || !held) return;
    held.card.x = x; held.card.y = y - LIFT;
    var idx = overBoard(y - LIFT) ? insertIndexAt(x) : -1;
    if (idx >= 0 && idx !== hoverIdx) game.audio.tone(392 + idx * 40, 0.03, { wave: 'triangle', volume: 0.03 });
    hoverIdx = idx;
  });
  game.onRelease(function (x, y) {
    if (state !== S.PLAYING || !held) return;
    var h = held;
    held = null; hoverIdx = -1;
    if (phase !== 'play') { game.audio.play('se_tap', 0.2); return; }
    tryInsert(h.card, h.slot, x, y - LIFT, false);
  });

  // ── 伝令(配達) ──
  function stepDelivery(dt) {
    if (runner) {
      var tx = runner.back ? W + 120 : SLOT_X[runner.slot];
      var dir = tx < runner.x ? -1 : 1;
      runner.x += dir * 1500 * dt;
      if (!runner.back && runner.x <= tx) {
        runner.x = tx;
        inbox[runner.slot] = { n: runner.n, x: tx, y: SLOT_Y, pop: 1 };
        game.audio.tone('E5', 0.05, { wave: 'square', volume: 0.04 });
        runner.back = true;
      } else if (runner.back && runner.x >= W + 100) runner = null;
      return;
    }
    deliverT -= dt;
    if (deliverT > 0 || queue.length === 0) return;
    for (var s = 0; s < 3; s++) {
      if (!inbox[s] && !(held && held.slot === s) && !(wrongFx && wrongFx.slot === s)) {
        runner = { slot: s, x: W + 100, back: false, n: queue.shift() };
        deliverT = Math.max(1.0, 1.8 - inserted * 0.12);
        return;
      }
    }
  }

  // ── ATTRACT ゴースト実演(実ロジック): 正しいすき間へ / 違うすき間へ→赤く光って戻る / 正しいすき間へ ──
  var demo = { t: 0, gx: W / 2, gy: H * 0.8, press: false, cur: -1, slot: 0, idx: 0, done: -1 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 6.6;
    if (cyc < dt || demo.t <= dt) { initGame(); phase = 'demo'; demo.cur = -1; demo.done = -1; }
    stepDelivery(dt);
    demo.press = false;
    var k = Math.floor((cyc - 0.6) / 1.5);
    if (cyc < 0.6 || k > 2) {
      held = null; hoverIdx = -1;
      demo.gx += (W * 0.5 - demo.gx) * Math.min(1, dt * 3); demo.gy += (H * 0.72 - demo.gy) * Math.min(1, dt * 3);
      return;
    }
    if (demo.cur !== k) {
      demo.cur = k;
      if (k !== 2) { demo.slot = inbox[0] ? 0 : 1; }
      var c0 = inbox[demo.slot];
      if (!c0) { demo.cur = 99; return; }
      var good = correctIndex(c0.n);
      demo.idx = k === 1 ? (good === 0 ? 1 : good - 1) : good;
    }
    var c = inbox[demo.slot];
    if (!c && demo.done !== k) return;
    var f = (cyc - 0.6 - k * 1.5) / 1.5;
    var ex = gapX(demo.idx), ey = BOARD_Y + LIFT;
    if (f < 0.25) {
      demo.gx += (SLOT_X[demo.slot] - demo.gx) * Math.min(1, dt * 12); demo.gy += (SLOT_Y - demo.gy) * Math.min(1, dt * 12);
    } else if (f < 0.8) {
      if (!held) { held = { card: c, slot: demo.slot }; demo.sx = demo.gx; demo.sy = demo.gy; }
      var e = (f - 0.25) / 0.55; e = e * e * (3 - 2 * e);
      demo.gx = demo.sx + (ex - demo.sx) * e; demo.gy = demo.sy + (ey - demo.sy) * e;
      demo.press = true;
      held.card.x = demo.gx; held.card.y = demo.gy - LIFT;
      hoverIdx = overBoard(held.card.y) ? insertIndexAt(demo.gx) : -1;
    } else if (demo.done < k && held) {
      demo.done = k;
      var hc = held.card, hs = held.slot;
      held = null; hoverIdx = -1;
      tryInsert(hc, hs, ex, BOARD_Y, true);
    }
  }

  function tickAnim(dt) {
    if (cheerT > 0) cheerT -= dt;
    if (wrongFx) { wrongFx.t -= dt; if (wrongFx.t <= 0) { wrongFx.card.x = wrongFx.x; wrongFx.card.y = wrongFx.y; wrongFx = null; } }
    var n = row.length + (hoverIdx >= 0 ? 1 : 0);
    for (var i = 0; i < row.length; i++) {
      var j = hoverIdx >= 0 && i >= hoverIdx ? i + 1 : i;
      var tx = W / 2 + (j - (n - 1) / 2) * PITCH;
      row[i].x += (tx - row[i].x) * Math.min(1, dt * 14);
      if (row[i].pop > 0) row[i].pop = Math.max(0, row[i].pop - dt * 3);
      if (row[i].red > 0) row[i].red = Math.max(0, row[i].red - dt);
    }
    for (var s = 0; s < 3; s++) {
      var c = inbox[s];
      if (!c || (held && held.card === c) || (wrongFx && wrongFx.card === c)) continue;
      c.x += (SLOT_X[s] - c.x) * Math.min(1, dt * 10); c.y += (SLOT_Y - c.y) * Math.min(1, dt * 10);
      if (c.pop > 0) c.pop = Math.max(0, c.pop - dt * 3);
    }
  }

  // ── 描画 ──
  function drawCard(x, y, n, sc, col, t, flash) {
    var w = CW * sc, h = CHT * sc;
    game.draw.rect(x - w / 2, y - h / 2, w, h, flash ? C.white : C.card);
    game.draw.rect(x - w / 2, y - h / 2, w, 14 * sc, C.pink, 0.85);
    glowRect(x - w / 2, y - h / 2, w, h, col, 3);
    game.draw.text(String(n), x, y + 8 * sc, { size: 60 * sc, color: flash ? C.ink : C.white, bold: true, align: 'center', font: 'monospace' });
  }

  function drawStadium(t) {
    game.draw.gradient(0, H, [[0, STYLE.bg[0]], [0.45, STYLE.bg[1]], [1, STYLE.bg[2]]]);
    for (var s = 0; s < 26; s++) {
      var sx = (s * 197) % W, sy = 250 + (s * 113) % 300;
      game.draw.rect(sx, sy, 3, 3, C.white, 0.25 + 0.25 * Math.sin(t * 2 + s));
    }
    // 照明塔
    for (var side = 0; side < 2; side++) {
      var lx = side === 0 ? 70 : W - 70;
      glowLine(lx, 330, lx, 560, C.dim, 4);
      for (var b = 0; b < 3; b++) for (var a = 0; a < 3; a++) {
        var bx = lx - 36 + a * 36, by = 262 + b * 30;
        game.draw.circle(bx, by, 22, C.white, 0.06 + 0.04 * Math.sin(t * 3 + a + b));
        game.draw.circle(bx, by, 11, C.yellow, 0.9);
      }
    }
    // 内野のダイヤモンド(発光線)
    var hx = 540, hy = 1425, fx = 840, fy = 1245, sx2 = 540, sy2 = 1095, tx = 240, ty = 1245;
    var pulse = 0.5 + 0.5 * Math.sin(t * 2);
    glowLine(hx, hy, fx, fy, C.green, 3); glowLine(fx, fy, sx2, sy2, C.green, 3);
    glowLine(sx2, sy2, tx, ty, C.green, 3); glowLine(tx, ty, hx, hy, C.green, 3);
    glowLine(fx, fy, 1080, 1100, C.green, 2);
    glowLine(tx, ty, 0, 1100, C.green, 2);
    game.draw.circle(540, 1255, 34, C.green, 0.15 + 0.2 * pulse);
    var bases = [[fx, fy], [sx2, sy2], [tx, ty], [hx, hy]];
    for (var q = 0; q < 4; q++) game.draw.rect(bases[q][0] - 14, bases[q][1] - 14, 28, 28, C.white, 0.9);
    // メンバー表の板
    game.draw.rect(24, BOARD_Y - 170, W - 48, 340, C.ink, 0.75);
    glowRect(24, BOARD_Y - 170, W - 48, 340, C.cyan, 4);
    for (var d = 0; d < 10; d++) game.draw.circle(80 + d * 102, BOARD_Y - 140, 6, d < row.length ? C.yellow : C.dim, Math.floor(t * 4 + d) % 2 === 0 ? 1 : 0.6);
    // 受け皿(親指ゾーン)
    game.draw.rect(190, SLOT_Y - 120, 700, 240, C.ink, 0.6);
    glowRect(190, SLOT_Y - 120, 700, 240, C.pink, 3);
    for (var sl = 0; sl < 3; sl++) glowRect(SLOT_X[sl] - 66, SLOT_Y - 90, 132, 180, C.dim, 2);
  }

  function drawPeople(t) {
    var mf = cheerT > 0 ? 1 : 0;
    var my = H * 0.925 + Math.sin(t * 2.5) * 5 - (cheerT > 0 ? Math.abs(Math.sin(t * 10)) * 22 : 0);
    game.draw.sprite(MANAGER[mf], MPAL, 110, my, 11, { anchor: 'center' });
    var worried = state === S.PLAYING && phase === 'play' && timeLeft < 6;
    var uf = worried && Math.floor(t * 4) % 2 === 0 ? 1 : 0;
    game.draw.sprite(UMP[uf], UPAL, W - 100, H * 0.93 + Math.sin(t * 1.8) * 4, 12, { anchor: 'center', flipX: true });
    if (worried && Math.floor(t * 6) % 2 === 0) { game.draw.circle(W - 100, H * 0.93 - 110, 26, C.red, 0.9); game.draw.rect(W - 104, H * 0.93 - 126, 8, 20, C.white); game.draw.rect(W - 104, H * 0.93 - 102, 8, 8, C.white); }
    if (runner) {
      game.draw.sprite(RUNNER[Math.floor(t * 12) % 2], RPAL, runner.x, SLOT_Y + 150, 10, { anchor: 'center', flipX: !runner.back });
      if (!runner.back) drawCard(runner.x - 40, SLOT_Y + 80, runner.n, 0.6, C.yellow, t, false);
    }
  }

  function drawCards(t) {
    for (var i = 0; i < row.length; i++) {
      var r = row[i];
      var sc = 1 + r.pop * 0.15;
      drawCard(r.x, BOARD_Y + Math.sin(t * 2 + i) * 3, r.n, sc, r.red > 0 ? C.red : C.cyan, t, r.red > 0 && Math.floor(t * 16) % 2 === 0);
    }
    if (hoverIdx >= 0 && held) {
      var n = row.length + 1;
      var gx = W / 2 + (hoverIdx - (n - 1) / 2) * PITCH;
      glowLine(gx, BOARD_Y - 90, gx, BOARD_Y + 90, C.white, 4);
    }
    for (var s = 0; s < 3; s++) {
      var c = inbox[s];
      if (!c || (held && held.card === c) || (wrongFx && wrongFx.card === c)) continue;
      var bob = Math.sin(t * 2.6 + s) * 6;
      var blink = Math.floor(t * 3 + s) % 2 === 0;
      drawCard(c.x, c.y + bob, c.n, SLOT_S * (1 + c.pop * 0.2), blink ? C.white : C.yellow, t, false);
    }
    if (held) drawCard(held.card.x, held.card.y, held.card.n, HOLD_S, C.white, t, false);
    if (wrongFx) drawCard(wrongFx.x, wrongFx.y, wrongFx.card.n, 1.25, C.red, t, Math.floor(t * 20) % 2 === 0);
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 226, C.ink, 0.85);
    glowLine(0, 226, W, 226, C.pink, 3);
    txt(inserted + ' / ' + NEEDED, 50, 80, 70, C.cyan, 'left');
    txt('SCORE ' + score, 50, 152, 34, C.yellow, 'left');
    for (var m = 0; m < MAX_MISS; m++) {
      var used = m < misses;
      game.draw.circle(720 + m * 100, 80, 30, used ? C.red : C.dim, used ? 1 : 0.7);
      if (used) game.draw.circle(720 + m * 100, 80, 44, C.red, 0.2);
    }
    var low = timeLeft < 5 && Math.floor(t * 8) % 2 === 0;
    game.draw.rect(560, 160, 470, 24, C.dim);
    game.draw.rect(560, 160, 470 * Math.max(0, timeLeft / TIME_LIMIT), 24, low ? C.red : C.green);
    for (var q = 0; q < queue.length + (runner && !runner.back ? 1 : 0); q++) game.draw.rect(560 + q * 26, 198, 18, 18, C.yellow, 0.8);
  }

  function drawResultPanel(t) {
    game.draw.rect(60, H * 0.3, W - 120, H * 0.36, C.ink, 0.94);
    glowRect(60, H * 0.3, W - 120, H * 0.36, ok ? C.cyan : C.red, 4);
    txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.35, 100, ok ? C.cyan : C.red);
    txt(inserted + ' / ' + NEEDED, W / 2, H * 0.42, 64, C.white);
    txt('MISS ' + misses + '  x' + maxCombo, W / 2, H * 0.47, 42, C.white);
    txt('SCORE ' + finalScore, W / 2, H * 0.52, 52, C.yellow);
    if (ok && finalScore > game.best) {
      if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, H * 0.58, 56, C.pink);
    } else txt('BEST ' + Math.max(game.best, ok ? finalScore : 0), W / 2, H * 0.58, 44, C.pink);
    if (!ok) txt('あと' + Math.max(1, NEEDED - inserted) + '枚!', W / 2, H * 0.63, 52, C.yellow);
  }

  function drawTitle(t) {
    game.draw.rect(0, 0, W, 226, C.ink, 0.85);
    var y = H * 0.045 + Math.sin(t * 2) * 5;
    var flick = Math.floor(t * 7) % 13 === 0 ? 0.4 : 1;
    for (var g = -1; g <= 1; g += 2) {
      game.draw.text(GAME_TITLE, W / 2 + g * 5, y, { size: 90, color: hexA(C.pink, 0.3 * flick), bold: true, align: 'center', font: 'monospace' });
      game.draw.text(GAME_TITLE, W / 2, y + g * 5, { size: 90, color: hexA(C.pink, 0.3 * flick), bold: true, align: 'center', font: 'monospace' });
    }
    game.draw.text(GAME_TITLE, W / 2, y, { size: 90, color: hexA(C.pink, flick), bold: true, align: 'center', font: 'monospace' });
    game.draw.text('HI-SCORE ' + game.best, W / 2, 180, { size: 38, color: C.cyan, bold: true, align: 'center', font: 'monospace' });
    if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.53, 46, C.yellow);
    else txt('INSERT COIN', W / 2, H * 0.53, 44, C.white);
  }

  function drawScene(t) { drawStadium(t); drawPeople(t); drawCards(t); }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (state === S.ATTRACT) {
      if (row === undefined) initGame();
      stepDemo(dt);
      tickAnim(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      drawTitle(t);
      return;
    }
    if (state === S.RESULT) { drawScene(t); drawHud(t); drawResultPanel(t); return; }

    tickAnim(dt);
    if (phase === 'ready') {
      ready -= dt;
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      if (hitStop > 0) hitStop -= dt;
      else {
        timeLeft -= dt; hintT -= dt;
        stepDelivery(dt);
        if (timeLeft < 5 && !tense) { tense = true; startBgm(true); }
        if (timeLeft < 5 && Math.ceil(timeLeft) !== lastTick) { lastTick = Math.ceil(timeLeft); game.audio.tone('B5', 0.06, { wave: 'square', volume: 0.05 }); }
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
        var stats = { inserted: inserted, needed: NEEDED, misses: misses, maxCombo: maxCombo };
        if (ok) game.end.success(finalScore, stats); else game.end.failure(stats);
        return;
      }
    }

    drawScene(t);
    drawHud(t);
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.6, 120, C.yellow);
    if (phase === 'play' && hintT > 0 && !held && inbox[0]) {
      // 開始時お手本: 最初の札を一度だけ指して、板の方へ引き上げて見せる
      var k = 1 - hintT / 1.2;
      game.draw.hand(SLOT_X[0], SLOT_Y - k * 500, { press: true, scale: 12, alpha: 0.7 });
    }
    if (phase === 'stop' && !ok) {
      for (var s = 0; s < 3; s++) if (inbox[s] && Math.floor(t * 12) % 2 === 0) glowRect(SLOT_X[s] - 70, SLOT_Y - 94, 140, 188, C.white, 4);
    }
    if (phase === 'outro') drawResultPanel(t);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame();
    startBgm(false);
  });
})(game);
