// J-Switch-0025v2-mask-store-swap.js
// 面蔵の対さがし — 棚に伏せて並んだ面箱を2つずつ開け、同じ表情の面の対を揃える。ときおり蔵番のふくろうが2つの箱を入れ替えるので、動きを目で追って覚え直す
// 操作: 面箱をタップして蓋を開ける。2つ開けて同じ表情なら舞台の面掛けへ。違えば蓋が閉じる。ふくろうが2つの箱を指したら、その2つが入れ替わる(社内メモ。画面には出さない)
// 終わり: 5組すべて揃えればCLEAR。時間切れ(線香が燃え尽きる)でGAME OVER
// @mechanic: pair_match
// @theme: theatre_mask_store_swap
// 世界観: 古い能楽堂の面蔵で、面の手入れ係が、棚に伏せて並べた面箱を2つずつ開けて同じ表情の面の対を探し、蔵番の老ふくろうが箱を並べ替えていくのを目で追いながら、線香が燃え尽きる前に次の舞台の面をそろえて面掛けに掛ける
// 残るもの: 正誤(CLEAR/GAME OVER) + 揃えた組数・入れ替えを追って当てた数・開けた回数
// スタイル: 1BIT INK
// @art-direction: wood

(function (game) {
  var STYLE = { bg: ['#0b0b0b', '#0b0b0b'], main: ['#f1ede2', '#0b0b0b', '#f1ede2'], accent: ['#f1ede2', '#0b0b0b'] };
  var W = game.canvas.width;
  var H = game.canvas.height;
  var INK = STYLE.main[1], PAPER = STYLE.main[0];

  var GAME_TITLE = 'MASK STORE';
  var TIME_LIMIT = 20;
  var NEEDED = 5;
  var READY_T = 0.8;
  var HIT_T = 0.35;
  var SHOW_T = 0.45;
  var MATCH_T = 0.32;
  var WARN_T = 0.7;          // 入れ替えの予告
  var BW = 176, BH = 210;
  var SLOT_POS = [];
  for (var sr = 0; sr < 2; sr++) for (var sc = 0; sc < 5; sc++) SLOT_POS.push({ x: 108 + sc * 216, y: sr ? 980 : 620 });
  var OWL = { x: 930, y: 330 };
  var KEEPER = { x: 150, y: 1640 };
  var RACK_Y = 1560;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  // ── 面(独自に様式化した表情。w=白い面、k=墨) ──
  var MASKS = [
    ['...wwwww...', '..wwwwwww..', '.wwwwwwwww.', 'wkkwwwwwkkw', 'wwwwwwwwwww', 'wwkkkwkkkww', 'wwwwwwwwwww', 'wwwwwkwwwww', 'wwwwwwwwwww', '.wwwkkkwww.', '.wwwwwwwww.', '..wwwwwww..', '...wwwww...'],
    ['...wwwww...', '..wwwwwww..', '.wwwwwwwww.', 'wwkkwwwkkww', 'wkwwkwkwwkw', 'wwwwwwwwwww', 'wwwwwwwwwww', 'wwwwwkwwwww', 'wkwwwwwwwkw', '.wkwwwwwkw.', '.wwkkkkkww.', '..wwwwwww..', '...wwwww...'],
    ['...wwwww...', '..wwwwwww..', '.wwwkwkwww.', 'wkkwwwwwkkw', 'wwwwwwwwwww', 'wwkkwwwkkww', 'wwwwwwwwwww', 'wwwwwkwwwww', 'wwwwwwwwwww', '.wwkkkkkww.', '.wkwwwwwkw.', '..wwwwwww..', '...wwwww...'],
    ['...wwwww...', '..wwwwwww..', '.wkwwwwwkw.', 'wwkkwwwkkww', 'wwwwkwkwwww', 'wkkkwwwkkkw', 'wwwwwwwwwww', 'wwwwkkkwwww', 'wwkkkkkkkww', '.wkwkwkwkw.', '.wwkkkkkww.', '..wwwwwww..', '...wwwww...'],
    ['...wwwww...', '..wwwwwww..', '.wkkwwwkkw.', 'wwwwwwwwwww', 'wwkwwwwwkww', 'wkwkwwwkwkw', 'wwkwwwwwkww', 'wwwwwwwwwww', 'wwwwwkwwwww', '.wwwkwkwww.', '.wwwwkwwww.', '..wwwwwww..', '...wwwww...'],
  ];
  var MASK_PAL = { w: PAPER, k: INK };
  var MASK_INV = { w: INK, k: PAPER };
  var OWL_A = ['w..........w', 'ww........ww', 'wwwwwwwwwwww', 'wkkkwwwwkkkw', 'wkwkwwwwkwkw', 'wkkkwkkwkkkw', '.wwwwkkwwww.', '.wkwkwwkwkw.', '.wwkwkkwkww.', '..wwwwwwww..', '...w....w...'];
  var OWL_B = OWL_A.slice(0, 3).concat(['wwwwwwwwwwww', 'wkkkwwwwkkkw', 'wwwwwkkwwwww']).concat(OWL_A.slice(6));
  var KEEPER_A = ['...wwww...', '..wwwwww..', '.wwwwwwww.', '.wkwwwwkw.', '.wwwwwwww.', '..wwkkww..', '...wwww...', '.wwwwwwww.', 'wwwkwwkwww', 'wwwkwwkwww', 'wwwkwwkwww', 'wwwwwwwwww'];
  var KEEPER_B = ['w..wwww..w', 'w.wwwwww.w', 'wwwwwwwwww', '.wkwwwwkw.', '.wwwwwwww.', '..wkkkkw..', '...wwww...', '..wwwwww..', '.wwkwwkww.', '.wwkwwkww.', 'wwwkwwkwww', 'wwwwwwwwww'];
  var FIG_PAL = { w: PAPER, k: INK };

  // ── 状態 ──
  var boxes, open, hitT, showT, matchT, readyT, timeLeft, pairs, opens, tracked, combo, score;
  var swap, swapTimer, ended, endWait, won, tense, milestone, rack, floaters, mood, bestAtStart, cheerT;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(game.random(0, i + 0.999));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function initGame(fixed) {
    var ks = fixed ? [0, 1, 2, 3, 4, 3, 0, 4, 2, 1] : shuffle([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    boxes = [];
    for (var i = 0; i < ks.length; i++) boxes.push({ k: ks[i], slot: i, lid: 0, up: false, done: false, seen: false, moved: false, ph: i * 0.8 });
    open = []; hitT = 0; showT = 0; matchT = 0; readyT = READY_T; timeLeft = TIME_LIMIT;
    pairs = 0; opens = 0; tracked = 0; combo = 0; score = 0;
    swap = null; swapTimer = swapEvery(); ended = false; endWait = 0; won = false; tense = false; milestone = false;
    rack = []; floaters = []; mood = 0; bestAtStart = game.best || 0; cheerT = 0;
  }

  // 揃えるほど入れ替えが頻繁に・速くなる
  function swapEvery() { return Math.max(2.2, 4.0 - pairs * 0.45); }
  function moveDur() { return Math.max(0.4, 0.55 - pairs * 0.04); }

  function boxPos(b) {
    var p = SLOT_POS[b.slot];
    if (swap && !swap.warn && (swap.a === b || swap.b === b)) {
      var other = swap.a === b ? swap.b : swap.a;
      var q = SLOT_POS[swap.from[other === swap.a ? 0 : 1]];
      var from = SLOT_POS[swap.from[b === swap.a ? 0 : 1]];
      var k = Math.min(1, swap.t / swap.dur);
      var e = k * k * (3 - 2 * k);
      var arc = Math.sin(e * Math.PI) * 130 * (b === swap.a ? -1 : 1);
      return { x: from.x + (q.x - from.x) * e, y: from.y + (q.y - from.y) * e + arc };
    }
    return { x: p.x, y: p.y };
  }
  function boxAt(x, y) {
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (b.done) continue;
      var p = boxPos(b);
      if (Math.abs(x - p.x) < BW / 2 + 8 && Math.abs(y - p.y) < BH / 2 + 8) return i;
    }
    return -1;
  }
  function inSwap(b) { return swap && (swap.a === b || swap.b === b); }
  function busy() { return readyT > 0 || hitT > 0 || showT > 0 || matchT > 0 || ended; }

  // ── 蔵番の入れ替え: 予告 0.7秒 → 弧を描いて入れ替わる ──
  function beginSwap(a, b, demo) {
    swap = { a: a, b: b, t: 0, warn: true, dur: moveDur(), from: [a.slot, b.slot] };
    if (!demo) {
      game.audio.tone('G4', 0.14, { wave: 'triangle', volume: 0.08 });
      game.audio.tone('E4', 0.2, { wave: 'triangle', volume: 0.07, slide: -40 });
    }
  }
  function pickSwap(demo) {
    var cand = [];
    for (var i = 0; i < boxes.length; i++) if (!boxes[i].done && !boxes[i].up) cand.push(boxes[i]);
    if (cand.length < 2) return;
    var ia = Math.floor(game.random(0, cand.length - 0.001));
    var a = cand.splice(ia, 1)[0];
    var ib = Math.floor(game.random(0, cand.length - 0.001));
    beginSwap(a, cand[ib], demo);
  }
  function stepSwap(dt, demo) {
    if (!swap) return;
    swap.t += dt;
    if (swap.warn) {
      if (swap.t >= WARN_T) { swap.warn = false; swap.t = 0; if (!demo) game.audio.play('se_jump', 0.3); }
      return;
    }
    if (swap.t >= swap.dur) {
      var sa = swap.a.slot;
      swap.a.slot = swap.b.slot;
      swap.b.slot = sa;
      if (swap.a.seen) swap.a.moved = true;
      if (swap.b.seen) swap.b.moved = true;
      swap = null;
      swapTimer = swapEvery();
    }
  }

  function openBox(i, demo) {
    if (busy() || i < 0) return false;
    var b = boxes[i];
    if (b.done || b.up || inSwap(b) || open.length >= 2) return false;
    b.up = true;
    open.push(b);
    opens++;
    if (!demo) game.audio.play('se_tap', 0.4);
    if (open.length === 2) {
      if (open[0].k === open[1].k) matchT = MATCH_T;
      else hitT = HIT_T;   // hit-stop: 面を白黒反転で光らせて大きく見せる
    }
    return true;
  }

  function onMatch(demo) {
    var a = open[0], b = open[1];
    var pa = boxPos(a), pb = boxPos(b);
    var follow = (a.moved || b.moved);
    a.done = b.done = true;
    a.up = b.up = false;
    open = [];
    pairs++;
    combo++;
    var pts = 100 * combo + (follow ? 100 : 0);
    score += pts;
    mood = 1;
    floaters.push({ k: a.k, x0: (pa.x + pb.x) / 2, y0: (pa.y + pb.y) / 2, t: 0, slot: pairs - 1 });
    game.feedback.good((pa.x + pb.x) / 2, Math.min(pa.y, pb.y) - 40, { text: combo > 1 ? 'x' + combo : 'GOOD', color: PAPER, count: 18, volume: demo ? 0 : undefined });
    game.fx.popup('+' + pts, (pa.x + pb.x) / 2, Math.min(pa.y, pb.y) - 140, { color: PAPER, size: 50 });
    if (follow) {
      tracked++;
      game.fx.popup('NICE', W / 2, H * 0.24, { color: PAPER, size: 70 });
      if (!demo) game.audio.play('se_powerup', 0.4);
    }
    if (!demo && pairs === 3 && !milestone) {
      milestone = true;
      game.fx.popup('3 / ' + NEEDED, W / 2, H * 0.29, { color: PAPER, size: 76 });
      game.audio.play('se_milestone', 0.5);
    }
    if (pairs >= NEEDED && !demo) {
      ended = true; won = true; endWait = 1.6;
      swap = null;
      score += Math.round(timeLeft * 10);
      game.audio.stopBgm();
      game.audio.play('se_success', 0.6);
      game.fx.burst(W / 2, RACK_Y, { color: PAPER, count: 40, speed: 600 });
    }
  }

  function afterHit(demo) {
    var pa = boxPos(open[0]), pb = boxPos(open[1]);
    combo = 0;
    mood = -1;
    game.feedback.bad((pa.x + pb.x) / 2, Math.min(pa.y, pb.y) - 40, { text: 'MISS', volume: demo ? 0 : undefined, flashColor: '#ffffff', color: PAPER, shake: 9 });
    showT = SHOW_T;
  }

  function step(dt, demo) {
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      b.lid += ((b.up ? 1 : 0) - b.lid) * Math.min(1, dt * 14);
      if (b.up && b.lid > 0.6) b.seen = true;
    }
    for (var f = floaters.length - 1; f >= 0; f--) {
      floaters[f].t += dt * 1.6;
      if (floaters[f].t >= 1) {
        rack.push(floaters[f].k);
        if (!demo) game.audio.play('se_coin', 0.35);
        floaters.splice(f, 1);
      }
    }
    mood = mood > 0 ? Math.max(0, mood - dt) : Math.min(0, mood + dt);
    if (ended) return;
    if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0 && !demo) game.audio.play('se_jump', 0.35);
      return;
    }
    if (hitT > 0) {
      hitT -= dt;
      if (hitT <= 0) afterHit(demo);
      return;
    }
    if (!demo) {
      timeLeft -= dt;
      if (!tense && timeLeft < 5) { tense = true; startBgm(132); }
      if (timeLeft <= 0) {
        timeLeft = 0;
        ended = true; won = false; endWait = 1.5;
        swap = null;
        game.feedback.bad(W / 2, 190, { text: 'TIME UP', flashColor: '#ffffff', color: PAPER });
        game.audio.stopBgm();
        game.audio.play('se_failure', 0.6);
        mood = -2;
        return;
      }
    }
    stepSwap(dt, demo);
    if (!swap && !demo && open.length < 2 && matchT <= 0) {
      swapTimer -= dt;
      if (swapTimer <= 0) pickSwap(demo);
    }
    if (matchT > 0) {
      matchT -= dt;
      if (matchT <= 0) onMatch(demo);
    }
    if (showT > 0) {
      showT -= dt;
      if (showT <= 0) {
        for (var q = 0; q < open.length; q++) open[q].up = false;
        open = [];
      }
    }
  }

  // ── 描画(白黒2値。中間はディザ、力は線の太さ) ──
  function txt(s, x, y, size, color, align) {
    game.draw.text(s, x, y, { size: size, color: color || PAPER, bold: true, align: align || 'center' });
  }
  function outline(cx, cy, w, h, th, col) {
    game.draw.rect(cx - w / 2, cy - h / 2, w, th, col);
    game.draw.rect(cx - w / 2, cy + h / 2 - th, w, th, col);
    game.draw.rect(cx - w / 2, cy - h / 2, th, h, col);
    game.draw.rect(cx + w / 2 - th, cy - h / 2, th, h, col);
  }
  function dither(x0, y0, w, h, cell, sparse) {
    for (var y = y0, iy = 0; y < y0 + h; y += cell, iy++) {
      for (var x = x0, ix = 0; x < x0 + w; x += cell, ix++) {
        if ((ix + iy) % 2 !== 0) continue;
        if (sparse && (iy % 2 !== 0)) continue;
        game.draw.rect(x, y, cell / 3, cell / 3, PAPER);
      }
    }
  }

  function drawBg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [STYLE.bg[0], STYLE.bg[1]]);
    dither(0, 236, W, 1180, 24, true);
    // 梁と柱(太い線)
    game.draw.rect(0, 420, W, 14, PAPER);
    game.draw.rect(0, 1440, W, 10, PAPER);
    for (var px = 0; px <= W; px += 540) { game.draw.rect(px - 8, 236, 16, 1204, INK); game.draw.rect(px - 3, 236, 6, 1204, PAPER); }
    // 棚板
    for (var r = 0; r < 2; r++) {
      var y = (r ? 980 : 620) + BH / 2 + 6;
      game.draw.rect(0, y, W, 22, PAPER);
      game.draw.rect(0, y + 22, W, 6, INK);
      dither(0, y + 28, W, 24, 8, false);
    }
    // 小窓の光(ディザで差し込む)
    var a = 0.5 + 0.5 * Math.sin(t * 0.7);
    if (a > 0.2) dither(60, 260, 200, 140, 12, a < 0.6);
    outline(160, 330, 220, 160, 8, PAPER);
  }

  function drawBox(b) {
    if (b.done) return;
    var t = game.time.elapsed;
    var p = boxPos(b);
    var inOpen = open.indexOf(b) >= 0;
    var flash = hitT > 0 && inOpen;
    var glow = matchT > 0 && inOpen;
    var warn = swap && swap.warn && inSwap(b);
    var jx = warn ? Math.sin(t * 60 + b.ph) * 6 : 0;
    var bob = (!b.up && !swap) ? Math.sin(t * 1.8 + b.ph) * 2 : 0;
    var sc = flash ? 1.12 : 1;
    var x = p.x + jx, y = p.y + bob;
    var w = BW * sc, h = BH * sc;
    // 箱本体
    game.draw.rect(x - w / 2, y - h / 2, w, h, INK);
    outline(x, y, w, h, flash ? 12 : 7, PAPER);
    // 中身(蓋が上がった分だけ見える)
    if (b.lid > 0.05) {
      var inv = flash && Math.floor(t * 20) % 2 === 0;
      if (inv) game.draw.rect(x - w / 2 + 7, y - h / 2 + 7, w - 14, h - 14, PAPER);
      game.draw.sprite(MASKS[b.k], inv ? MASK_INV : MASK_PAL, x, y + 6, 12 * sc, { anchor: 'center', alpha: Math.min(1, b.lid * 1.4) });
    }
    // 蓋(上へずれて開く)
    var lidUp = b.lid * (h * 0.9);
    var ly = y - h / 2 - lidUp;
    var lh = h * (1 - b.lid * 0.82);
    game.draw.rect(x - w / 2 - 6, ly, w + 12, lh, INK);
    outline(x, ly + lh / 2, w + 12, lh, 6, PAPER);
    if (lh > 60) {
      dither(x - w / 2 + 14, ly + 18, w - 28, Math.min(lh - 36, 40), 10, false);
      // 真田紐の結び
      game.draw.rect(x - 4, ly, 8, lh, PAPER);
      game.draw.circle(x, ly + lh * 0.55, 16, PAPER);
      game.draw.circle(x, ly + lh * 0.55, 8, INK);
    }
    if (glow) { outline(x, y, w + 34, h + 34, 6, PAPER); outline(x, y, w + 54, h + 54, 3, PAPER); }
    if (warn && Math.floor(t * 10) % 2 === 0) outline(x, y, w + 30, h + 30, 10, PAPER);
    // 押せる箱はゆっくり明滅する白縁
    if (!b.up && !busy() && !inSwap(b) && open.length < 2 && Math.floor(t * 2 + b.ph) % 4 === 0) outline(x, y, w + 16, h + 16, 3, PAPER);
  }

  function drawSwapCue() {
    if (!swap || !swap.warn) return;
    var t = game.time.elapsed;
    var pa = SLOT_POS[swap.a.slot], pb = SLOT_POS[swap.b.slot];
    var n = 14;
    var shown = Math.min(n, Math.floor((swap.t / WARN_T) * n * 1.4));
    for (var i = 0; i <= shown; i++) {
      var k = i / n;
      var x = pa.x + (pb.x - pa.x) * k;
      var y = pa.y + (pb.y - pa.y) * k - Math.sin(k * Math.PI) * 160 - BH / 2 - 20;
      game.draw.circle(x, y, (i + Math.floor(t * 12)) % 2 ? 10 : 6, PAPER);
    }
    // ふくろうの翼が2つの箱を指す
    game.draw.line(OWL.x - 40, OWL.y + 30, pa.x, pa.y - BH / 2, PAPER, 6);
    game.draw.line(OWL.x - 40, OWL.y + 30, pb.x, pb.y - BH / 2, PAPER, 6);
  }

  function drawOwl() {
    var t = game.time.elapsed;
    var blink = Math.floor(t * 1.3) % 5 === 0 && !swap;
    var art = blink ? OWL_B : OWL_A;
    var hop = swap && swap.warn ? -Math.abs(Math.sin(t * 16)) * 12 : Math.sin(t * 1.5) * 3;
    game.draw.rect(OWL.x - 90, OWL.y + 52, 180, 14, PAPER);
    game.draw.sprite(art, FIG_PAL, OWL.x, OWL.y + hop, 9, { anchor: 'center' });
  }

  function drawFloor() {
    var t = game.time.elapsed;
    // 舞台の面掛け
    game.draw.rect(360, RACK_Y - 110, 680, 12, PAPER);
    for (var s = 0; s < NEEDED; s++) {
      var hx = 420 + s * 140;
      game.draw.rect(hx - 3, RACK_Y - 110, 6, 30, PAPER);
      if (s < rack.length) game.draw.sprite(MASKS[rack[s]], MASK_PAL, hx, RACK_Y - 20 + Math.sin(t * 2 + s) * 3, 6, { anchor: 'center' });
      else outline(hx, RACK_Y - 20, 66, 78, 3, PAPER);
    }
    for (var f = 0; f < floaters.length; f++) {
      var F = floaters[f];
      var tx = 420 + F.slot * 140, ty = RACK_Y - 20;
      var x = F.x0 + (tx - F.x0) * F.t, y = F.y0 + (ty - F.y0) * F.t - Math.sin(F.t * Math.PI) * 160;
      game.draw.sprite(MASKS[F.k], MASK_PAL, x, y, 12 - F.t * 6, { anchor: 'center' });
    }
    // 面の手入れ係
    var art = mood > 0 ? KEEPER_B : KEEPER_A;
    var hop = mood > 0 ? -Math.abs(Math.sin(t * 11)) * 24 : Math.sin(t * 2.2) * 3;
    var shx = mood < 0 ? Math.sin(t * 40) * 6 : 0;
    game.draw.rect(KEEPER.x - 90, KEEPER.y + 80, 180, 8, PAPER);
    game.draw.sprite(art, FIG_PAL, KEEPER.x + shx, KEEPER.y + hop, 13, { anchor: 'center' });
    // 手入れの布
    game.draw.rect(KEEPER.x + 70, KEEPER.y + 10 + hop, 50, 30, PAPER);
    dither(KEEPER.x + 74, KEEPER.y + 14 + hop, 42, 22, 6, false);
  }

  function drawHud() {
    var t = game.time.elapsed;
    game.draw.rect(0, 0, W, 228, INK);
    game.draw.rect(0, 222, W, 6, PAPER);
    txt(pairs + ' / ' + NEEDED, 60, 100, 60, PAPER, 'left');
    txt('SCORE ' + score, W - 60, 96, 36, PAPER, 'right');
    // 線香(燃え尽きるまでが残り時間)
    var k = Math.max(0, timeLeft / TIME_LIMIT);
    var len = (W - 200) * k;
    game.draw.rect(100, 176, len, 12, PAPER);
    dither(100 + len, 172, (W - 200) - len, 20, 8, true);
    var hot = timeLeft < 5;
    var tipOn = Math.floor(t * (hot ? 10 : 3)) % 2 === 0;
    game.draw.circle(100 + len, 182, tipOn ? 14 : 9, PAPER);
    for (var sm = 0; sm < 4; sm++) {
      var ph = (t * 0.8 + sm * 0.25) % 1;
      game.draw.circle(100 + len + Math.sin(ph * 6 + sm) * 16, 170 - ph * 60, 6 - ph * 4, PAPER);
    }
    game.draw.rect(60, 168, 40, 28, PAPER);
  }

  function drawScene() {
    drawBg();
    drawOwl();
    for (var i = 0; i < boxes.length; i++) if (!inSwap(boxes[i])) drawBox(boxes[i]);
    if (swap) { drawBox(swap.b); drawBox(swap.a); }
    drawSwapCue();
    drawFloor();
  }

  // ── ATTRACT ゴースト実演: 手順書を「場が空いたら次へ」で進める ──
  // はずれ(0と1) → ふくろうが0番の箱と7番の箱を入れ替え → 動いた箱を追って対を揃える
  var demo = { t: 0, n: 0, gx: W / 2, gy: 1300, press: 0, wait: 0 };
  var DEMO_STEPS = [
    { tap: 0 }, { tap: 1 }, { pause: 0.5 }, { swap: [0, 7] }, { pause: 0.3 }, { tap: 7 }, { tap: 6 }, { pause: 1.2 }, { again: true },
  ];
  function boxInSlot(slot) {
    for (var i = 0; i < boxes.length; i++) if (!boxes[i].done && boxes[i].slot === slot) return i;
    return -1;
  }
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || demo.n >= DEMO_STEPS.length) {
      initGame(true);
      readyT = 0;
      demo.n = 0;
      demo.wait = 0.4;
    }
    step(dt, true);
    if (demo.press > 0) demo.press -= dt;
    var st = DEMO_STEPS[demo.n];
    var tx = KEEPER.x + 150, ty = KEEPER.y - 140;
    if (st && st.tap !== undefined) {
      var p = SLOT_POS[st.tap];
      tx = p.x + 10; ty = p.y + 30;
    }
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 8);
    demo.gy += (ty - demo.gy) * Math.min(1, dt * 8);
    if (busy() || swap) return;
    demo.wait -= dt;
    if (demo.wait > 0 || !st) return;
    if (st.tap !== undefined) {
      if (Math.abs(demo.gx - tx) > 30 || Math.abs(demo.gy - ty) > 30) return;
      openBox(boxInSlot(st.tap), true);
      demo.press = 0.2;
      demo.wait = 0.3;
    } else if (st.pause !== undefined) {
      demo.wait = st.pause;
    } else if (st.swap) {
      beginSwap(boxes[boxInSlot(st.swap[0])], boxes[boxInSlot(st.swap[1])], true);
    } else if (st.again) {
      demo.n = DEMO_STEPS.length;
      return;
    }
    demo.n++;
  }

  function startBgm(tempo) {
    game.audio.melody(
      [['E4', 1], ['F4', 0.5], ['A4', 0.5], ['B4', 1], ['C5', 1], ['B4', 0.5], ['A4', 0.5], ['F4', 1], ['E4', 2]],
      { tempo: tempo, wave: 'triangle', volume: 0.08, loop: true,
        bass: [['E2', 2], ['B2', 2], ['A2', 2], ['E2', 2]] }
    );
  }

  game.onTap(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame(false);
      startBgm(96);
      return;
    }
    if (state === S.RESULT) {
      state = S.ATTRACT;
      initGame(true);
      demo.t = 0;
      return;
    }
    var i = boxAt(x, y);
    if (i >= 0 && openBox(i, false)) return;
    // 開けられない(動いている箱・判定中・すでに開いている)
    game.audio.tone(165, 0.05, { wave: 'triangle', volume: 0.05 });
    game.fx.burst(x, y, { color: PAPER, count: 5, speed: 130 });
  });

  game.onUpdate(function (dt) {
    if (!boxes) initGame(true);
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 228, INK);
      game.draw.rect(0, 222, W, 6, PAPER);
      txt(GAME_TITLE, W / 2 + 4, H * 0.055 + 4, 90, PAPER);
      txt(GAME_TITLE, W / 2, H * 0.055, 90, INK);
      txt('HI-SCORE ' + (game.best || 0), W / 2, H * 0.098, 38, PAPER);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.955, 48, PAPER);
      else txt('TAP TO START', W / 2, H * 0.955, 42, PAPER);
      return;
    }

    if (state === S.RESULT) {
      step(dt, true);
      if (won) {
        mood = Math.max(mood, 0.5);
        cheerT -= dt;
        if (cheerT <= 0) { cheerT = 0.3; game.fx.burst(game.random(150, 930), game.random(450, 1250), { color: PAPER, count: 16, speed: 420 }); }
      }
      drawScene();
      game.draw.rect(70, 300, W - 140, 520, INK);
      outline(W / 2, 560, W - 140, 520, 10, PAPER);
      outline(W / 2, 560, W - 180, 480, 3, PAPER);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 430, 100, PAPER);
      txt('SCORE ' + score, W / 2, 530, 56, PAPER);
      txt(pairs + ' / ' + NEEDED, W / 2 - 200, 620, 44, PAPER);
      game.draw.sprite(OWL_A, FIG_PAL, W / 2 + 10, 604, 4, { anchor: 'center' });
      txt(String(tracked), W / 2 + 50, 620, 44, PAPER, 'left');
      game.draw.rect(W / 2 + 160, 584, 40, 44, PAPER);
      txt(String(opens), W / 2 + 214, 620, 44, PAPER, 'left');
      if (won && score > bestAtStart) {
        if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, 720, 52, PAPER);
      } else {
        txt('BEST ' + Math.max(bestAtStart, won ? score : 0), W / 2, 720, 40, PAPER);
      }
      if (!won) txt('あと' + (NEEDED - pairs) + '組!', W / 2, 1330, 60, PAPER);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.955, 40, PAPER);
      return;
    }

    // PLAYING
    step(dt, false);
    if (ended) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { pairs: pairs, tracked: tracked, opens: opens };
        if (won) {
          if (score > bestAtStart) game.audio.play('se_milestone', 0.5);
          game.end.success(score, stats);
        } else {
          game.end.failure(stats);
        }
      }
    }
    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.4 - 90, W, 140, INK);
      txt(readyT > 0.3 ? 'READY?' : 'GO!', W / 2, H * 0.4, 110, PAPER);
    }
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
    startBgm(96);
  });
})(game);
