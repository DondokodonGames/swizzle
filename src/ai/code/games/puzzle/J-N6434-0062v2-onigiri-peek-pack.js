// J-N6434-0062v2-onigiri-peek-pack.js
// おにぎりのぞき詰め — 山に積んだ同じ海苔のおにぎりを押さえて端からのぞき、具を覚え、同じ具だと思うおにぎりへ重ねて弁当箱に詰める
// 操作: おにぎりを押さえている間だけ具がのぞける(少しで閉じる)。押さえたまま別のおにぎりへ運んで離すと、相手の具も開く。同じ具なら弁当箱へ、違えば×が1つ付く(社内メモ。画面には出さない)
// 終わり: 5組を弁当箱に詰めればCLEAR。×が3つ/時間切れでGAME OVER
// @mechanic: pair_match
// @theme: onigiri_shop_peek_pack
// 世界観: 朝のおにぎり屋の店先で、店番の青年が、山に積まれた見た目のそろった海苔巻きおにぎりを端からのぞいて具を確かめ、梅・鮭・高菜・おかか・昆布の同じ具の対を、開店の客が並び切る前に弁当箱へ詰めていく
// 残るもの: 正誤(CLEAR/GAME OVER) + 詰めた組数・×の数・のぞいた回数
// スタイル: NEO-RETRO
// @art-direction: wood

(function (game) {
  var STYLE = { bg: ['#f29c66', '#f4ecd6'], main: ['#22264a', '#f4ecd6', '#d8a96a'], accent: ['#e8413c', '#7fa37a'] };
  var W = game.canvas.width;
  var H = game.canvas.height;
  // パレット(この6色だけで描く。差し色は赤だけ)
  var IND = STYLE.main[0], RICE = STYLE.main[1], WOOD = STYLE.main[2];
  var RED = STYLE.accent[0], SAGE = STYLE.accent[1], SAL = STYLE.bg[0];

  var GAME_TITLE = 'ONIGIRI PEEK';
  var TIME_LIMIT = 18;
  var NEEDED = 5;
  var STRIKES = 3;
  var READY_T = 0.8;
  var PEEK_OPEN = 0.25;      // 押さえてから具が見えきるまで
  var HIT_T = 0.4;
  var SHOW_T = 0.5;
  var PACK_T = 0.3;
  var PX = 14;
  var SLOTS = [
    { x: 540, y: 520 },
    { x: 435, y: 700 }, { x: 645, y: 700 },
    { x: 330, y: 880 }, { x: 540, y: 880 }, { x: 750, y: 880 },
    { x: 225, y: 1060 }, { x: 435, y: 1060 }, { x: 645, y: 1060 }, { x: 855, y: 1060 },
  ];
  var BENTO = { x: 300, y: 1500, w: 720, h: 200 };
  var BOY = { x: 150, y: 1610 };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  // ── 大きいドット ──
  var RICEBALL = [
    '.....rrr.....',
    '....rrrrR....',
    '....rrrrR....',
    '...rrrrrrR...',
    '...rWrrrrR...',
    '..rWrrrrrrR..',
    '..rrrnnnrrR..',
    '.rrrnnnnnrRR.',
    '.rrrnnnnnrRR.',
    'rrrrnnnnnrrRR',
    'rrrrnnnnnrrRR',
    '.rrrnnnnnrRR.',
  ];
  var BALL_PAL = { r: RICE, R: WOOD, W: '#ffffff', n: IND };
  var FILL = [
    { art: ['.ccc.', 'ccWcc', 'ccccc', '.ccc.'], pal: { c: RED, W: RICE } },          // 梅
    { art: ['cWcWc', 'ccccc', 'cWcWc', 'ccccc'], pal: { c: SAL, W: RICE } },          // 鮭
    { art: ['c.cc.', '.ccc.', 'cc.cc', '.c.c.'], pal: { c: SAGE } },                  // 高菜
    { art: ['cncnc', 'ccncc', 'ncccn', 'cnccc'], pal: { c: WOOD, n: IND } },          // おかか
    { art: ['nnWnn', 'WnnnW', 'nnWnn', 'WnnnW'], pal: { n: IND, W: SAGE } },          // 昆布
  ];
  var BOY_A = [
    '..nnnnnn..',
    '.nnnnnnnn.',
    '.cccccccc.',
    '.rrrrrrrr.',
    '.rnrrrrnr.',
    '.rrrrrrrr.',
    '..rrnnrr..',
    '.gggggggg.',
    'rgggrrgggr',
    'rggggggggr',
    '.gggggggg.',
    '.nn....nn.',
  ];
  var BOY_B = BOY_A.slice(0, 6).concat(['..rcccr...', 'rgggggggr.', '.gggrrggg.', '.ggggggggr', '.gggggggg.', '.nn....nn.']);
  var BOY_PAL = { n: IND, c: RED, r: RICE, g: SAGE };
  var GUEST = ['.nnn.', 'nnnnn', '.www.', '.www.', 'nnnnn', 'nnnnn', '.n.n.'];

  // ── 状態 ──
  var balls, held, judge, hitT, showT, packT, readyT, timeLeft, packed, strikes, peeks, streak, bestStreak;
  var score, ended, endWait, won, tense, milestone, packedList, flyers, mood, hover, bestAtStart, cheerT, hoverTick;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(game.random(0, i + 0.999));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function initGame(fixed) {
    var ks = fixed ? [0, 1, 3, 2, 4, 1, 0, 3, 2, 4] : shuffle([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    balls = [];
    for (var i = 0; i < SLOTS.length; i++) balls.push({ k: ks[i], packed: false, peek: 0, open: false, ph: i * 1.3 });
    held = null; judge = null; hitT = 0; showT = 0; packT = 0;
    readyT = READY_T; timeLeft = TIME_LIMIT; packed = 0; strikes = 0; peeks = 0; streak = 0; bestStreak = 0;
    score = 0; ended = false; endWait = 0; won = false; tense = false; milestone = false;
    packedList = []; flyers = []; mood = 0; hover = -1; bestAtStart = game.best || 0; cheerT = 0; hoverTick = -1;
  }

  // のぞける長さ: 詰めるほど海苔が早く戻る
  function peekWindow() { return Math.max(0.55, 1.1 - packed * 0.12); }

  function ballAt(x, y, skip) {
    for (var i = 0; i < balls.length; i++) {
      if (i === skip || balls[i].packed) continue;
      var s = SLOTS[i];
      var dx = x - s.x, dy = y - (s.y + 10);
      if (dx * dx + dy * dy < 92 * 92) return i;
    }
    return -1;
  }
  function busy() { return readyT > 0 || hitT > 0 || showT > 0 || packT > 0 || ended; }

  // ── 共通の操作(実プレイとデモが同じ関数を通る) ──
  function pressAt(x, y, demo) {
    if (busy()) return false;
    var i = ballAt(x, y, -1);
    if (i < 0) return false;
    held = { i: i, x: x, y: y, x0: x, y0: y, t: 0, drag: false, counted: false };
    if (!demo) game.audio.play('se_tap', 0.35);
    return true;
  }
  function moveTo(x, y, demo) {
    if (!held) return;
    held.x = x; held.y = y;
    if (!held.drag && Math.abs(x - held.x0) + Math.abs(y - held.y0) > 50) held.drag = true;
    var h = held.drag ? ballAt(x, y, held.i) : -1;
    if (h !== hover) {
      hover = h;
      if (h >= 0 && !demo) game.audio.tone(784, 0.03, { wave: 'square', volume: 0.04 });
    }
  }
  function releaseAt(x, y, demo) {
    if (!held) return 'none';
    var src = held.i;
    var dst = held.drag ? ballAt(x, y, src) : -1;
    held = null;
    hover = -1;
    if (dst < 0) {
      if (!demo) game.audio.tone(330, 0.05, { wave: 'triangle', volume: 0.05 });
      return 'back';
    }
    // 重ねた相手を開いて確かめる
    balls[src].open = true;
    balls[dst].open = true;
    judge = { a: src, b: dst };
    if (balls[src].k === balls[dst].k) {
      packT = PACK_T;
      if (!demo) game.audio.tone(1046, 0.08, { wave: 'square', volume: 0.06 });
    } else {
      hitT = HIT_T;   // hit-stop: 2つを白く光らせて大きく見せる
    }
    return 'commit';
  }

  function doPack(demo) {
    var a = judge.a, b = judge.b;
    var sa = SLOTS[a], sb = SLOTS[b];
    balls[a].packed = balls[b].packed = true;
    balls[a].open = balls[b].open = false;
    var slot = packed;
    flyers.push({ k: balls[a].k, x0: (sa.x + sb.x) / 2, y0: (sa.y + sb.y) / 2, t: 0, slot: slot });
    packed++;
    streak++;
    bestStreak = Math.max(bestStreak, streak);
    var pts = 150 * streak;
    score += pts;
    mood = 1;
    game.feedback.good(sb.x, sb.y - 40, { text: streak > 1 ? 'x' + streak : 'NICE', color: SAGE, count: 18, volume: demo ? 0 : undefined });
    game.fx.popup('+' + pts, sb.x, sb.y - 130, { color: RED, size: 50 });
    if (!demo && packed === 3 && !milestone) {
      milestone = true;
      game.fx.popup('3 / ' + NEEDED, W / 2, H * 0.24, { color: IND, size: 76 });
      game.audio.play('se_milestone', 0.5);
    }
    judge = null;
    if (packed >= NEEDED && !demo) {
      ended = true; won = true; endWait = 1.7;
      score += Math.round(timeLeft * 10) + (STRIKES - strikes) * 100;
      game.audio.stopBgm();
      game.audio.play('se_success', 0.6);
      game.fx.burst(W / 2, BENTO.y + 80, { color: RED, count: 40, speed: 620 });
    }
  }

  function afterHit(demo) {
    var sb = SLOTS[judge.b];
    strikes++;
    streak = 0;
    mood = -1;
    game.feedback.bad(sb.x, sb.y - 40, { text: 'MISS', volume: demo ? 0 : undefined, shake: 10 });
    showT = SHOW_T;
  }

  function afterShow(demo) {
    balls[judge.a].open = false;
    balls[judge.b].open = false;
    judge = null;
    if (!demo && strikes >= STRIKES) {
      ended = true; won = false; endWait = 1.4;
      game.audio.stopBgm();
      game.audio.play('se_failure', 0.6);
      mood = -2;
    } else if (!demo && strikes === STRIKES - 1) {
      game.audio.tone(220, 0.25, { wave: 'square', volume: 0.07, slide: -40 });
    }
  }

  function step(dt, demo) {
    // のぞき: 押さえている間だけ開き、一定時間で海苔が戻る
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      var want = 0;
      if (held && held.i === i && held.t < peekWindow()) want = 1;
      if (b.open) want = 1;
      b.peek += (want ? 1 : -1.6) * dt / PEEK_OPEN;
      b.peek = Math.max(0, Math.min(1, b.peek));
    }
    if (held) {
      held.t += dt;
      if (!held.counted && balls[held.i].peek >= 1) {
        held.counted = true;
        peeks++;
        if (!demo) game.audio.tone(659, 0.05, { wave: 'triangle', volume: 0.05 });
      }
    }
    for (var f = flyers.length - 1; f >= 0; f--) {
      flyers[f].t += dt * 2;
      if (flyers[f].t >= 1) {
        packedList.push(flyers[f].k);
        if (!demo) game.audio.play('se_coin', 0.35);
        flyers.splice(f, 1);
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
      if (!tense && timeLeft < 5) { tense = true; startBgm(168); }
      if (timeLeft <= 0) {
        timeLeft = 0;
        held = null;
        ended = true; won = false; endWait = 1.4;
        game.feedback.bad(W / 2, 170, { text: 'TIME UP' });
        game.audio.stopBgm();
        game.audio.play('se_failure', 0.6);
        mood = -2;
        return;
      }
    }
    if (packT > 0) {
      packT -= dt;
      if (packT <= 0) doPack(demo);
    }
    if (showT > 0) {
      showT -= dt;
      if (showT <= 0) afterShow(demo);
    }
  }

  // ── 描画 ──
  function txt(s, x, y, size, color, align) {
    game.draw.text(s, x + 5, y + 5, { size: size, color: IND, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: size, color: color, bold: true, align: align || 'center' });
  }

  function drawBall(i, x, y, scale) {
    var b = balls[i];
    var px = PX * scale;
    game.draw.rect(x - 6 * px, y + 6 * px, 12 * px, px * 0.8, IND, 0.25);
    game.draw.sprite(RICEBALL, BALL_PAL, x, y, px, { anchor: 'center' });
    if (b.peek > 0) {
      var ww = 5 * px * b.peek;
      var cx = x, cy = y - 2.2 * px;
      game.draw.rect(cx - ww / 2 - px * 0.5, cy - 2.5 * px, ww + px, 5 * px, IND);
      if (b.peek > 0.35) game.draw.sprite(FILL[b.k].art, FILL[b.k].pal, cx, cy, px * Math.min(1, b.peek), { anchor: 'center' });
      // ご飯の端がめくれる
      game.draw.rect(cx - ww / 2 - px * 1.3, cy - 2.5 * px, px * 0.9, 5 * px, RICE);
      game.draw.rect(cx + ww / 2 + px * 0.4, cy - 2.5 * px, px * 0.9, 5 * px, RICE);
    }
  }

  function drawBg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, SAL], [0.16, RICE], [0.17, WOOD], [1, WOOD]]);
    // のれん
    for (var n = 0; n < 6; n++) {
      var nx = n * 180;
      var sway = Math.sin(t * 1.5 + n) * 6;
      game.draw.rect(nx + 6, 236, 168, 96 + sway, SAGE);
      game.draw.rect(nx + 6, 236, 168, 16, IND);
      game.draw.rect(nx + 80, 270 + sway / 2, 20, 20, RICE);
    }
    // 竹のざる(山の台)
    game.draw.rect(60, 380, W - 120, 820, IND);
    // 笹の葉を敷いたざる(海苔の黒が沈まないように明るい地)
    game.draw.rect(76, 396, W - 152, 788, SAGE);
    for (var sy = 412; sy < 1180; sy += 32) game.draw.rect(76, sy, W - 152, 4, IND, 0.22);
    for (var sx = 108; sx < W - 90; sx += 64) game.draw.rect(sx, 396, 4, 788, IND, 0.12);
    // 勘定台
    game.draw.rect(0, 1240, W, 24, IND);
    game.draw.rect(0, 1264, W, 140, WOOD);
    for (var gx = 0; gx < W; gx += 96) game.draw.rect(gx, 1300 + (gx / 96 % 2) * 40, 64, 12, IND, 0.25);
    game.draw.rect(0, 1404, W, H - 1404, '#c59656');
    game.draw.rect(0, 1404, W, 12, IND);
  }

  function drawPile() {
    var t = game.time.elapsed;
    for (var i = 0; i < balls.length; i++) {
      var b = balls[i];
      var s = SLOTS[i];
      if (b.packed) continue;
      if (held && held.i === i && held.drag) {
        // 持ち上げ中: 元の場所には皿の跡
        game.draw.rect(s.x - 70, s.y + 70, 140, 14, IND, 0.35);
        continue;
      }
      var inJ = judge && (judge.a === i || judge.b === i);
      var flash = hitT > 0 && inJ;
      var lift = held && held.i === i ? -14 : Math.sin(t * 2 + b.ph) * 3;
      drawBall(i, s.x, s.y + lift, flash ? 1.15 : 1);
      if (flash) game.draw.rect(s.x - 100, s.y - 95, 200, 190, '#ffffff', Math.floor(t * 22) % 2 ? 0.7 : 0.3);
      if (packT > 0 && inJ) {
        game.draw.rect(s.x - 104, s.y - 112, 208, 10, RED);
        game.draw.rect(s.x - 104, s.y + 100, 208, 10, RED);
      }
      if (hover === i) {
        var pulse = Math.floor(t * 10) % 2 ? 1 : 0.6;
        game.draw.rect(s.x - 100, s.y - 104, 200, 12, '#ffffff', pulse);
        game.draw.rect(s.x - 100, s.y + 92, 200, 12, '#ffffff', pulse);
        game.draw.rect(s.x - 100, s.y - 104, 12, 208, '#ffffff', pulse);
        game.draw.rect(s.x + 88, s.y - 104, 12, 208, '#ffffff', pulse);
      }
    }
    if (held && held.drag) drawBall(held.i, held.x, held.y - 60, 1.08);
  }

  function drawBento() {
    var t = game.time.elapsed;
    game.draw.rect(BENTO.x - 16, BENTO.y - 16, BENTO.w + 32, BENTO.h + 32, IND);
    game.draw.rect(BENTO.x, BENTO.y, BENTO.w, BENTO.h, RED);
    var cw = BENTO.w / NEEDED;
    for (var c = 0; c < NEEDED; c++) {
      var cx = BENTO.x + c * cw;
      game.draw.rect(cx + 10, BENTO.y + 10, cw - 20, BENTO.h - 20, IND);
      if (c < packedList.length) {
        var k = packedList[c];
        game.draw.sprite(RICEBALL, BALL_PAL, cx + cw / 2 - 30, BENTO.y + 100, 5, { anchor: 'center' });
        game.draw.sprite(RICEBALL, BALL_PAL, cx + cw / 2 + 30, BENTO.y + 100, 5, { anchor: 'center' });
        game.draw.sprite(FILL[k].art, FILL[k].pal, cx + cw / 2, BENTO.y + 40 + Math.sin(t * 4 + c) * 3, 9, { anchor: 'center' });
      }
    }
    for (var f = 0; f < flyers.length; f++) {
      var F = flyers[f];
      var tx = BENTO.x + (F.slot + 0.5) * cw, ty = BENTO.y + 100;
      var x = F.x0 + (tx - F.x0) * F.t, y = F.y0 + (ty - F.y0) * F.t - Math.sin(F.t * Math.PI) * 220;
      game.draw.sprite(RICEBALL, BALL_PAL, x - 40, y, PX * (1 - F.t * 0.6), { anchor: 'center' });
      game.draw.sprite(RICEBALL, BALL_PAL, x + 40, y, PX * (1 - F.t * 0.6), { anchor: 'center' });
    }
    // 店番の青年
    var art = mood > 0 ? BOY_B : BOY_A;
    var hop = mood > 0 ? -Math.abs(Math.sin(t * 12)) * 26 : Math.sin(t * 2.6) * 3;
    var shx = mood < 0 ? Math.sin(t * 40) * 6 : 0;
    game.draw.sprite(art, BOY_PAL, BOY.x + shx, BOY.y + hop, 13, { anchor: 'center' });
  }

  function drawHud() {
    var t = game.time.elapsed;
    game.draw.rect(0, 0, W, 226, IND);
    txt(packed + ' / ' + NEEDED, 50, 96, 60, RICE, 'left');
    txt('SCORE ' + score, W - 50, 90, 36, RICE, 'right');
    // ×の数(最後の1つは点滅で予告)
    for (var s = 0; s < STRIKES; s++) {
      var used = s < strikes;
      var lastChance = !used && strikes === STRIKES - 1 && !ended && Math.floor(t * 6) % 2 === 0;
      var lx = 420 + s * 84;
      game.draw.rect(lx - 30, 50, 60, 60, used ? RED : (lastChance ? RED : '#2c3160'));
      if (used) { game.draw.rect(lx - 22, 74, 44, 12, RICE); }
      else game.draw.rect(lx - 18, 62, 36, 36, lastChance ? RICE : SAGE);
    }
    // 客の列が店へ近づく(残り時間)
    var k = Math.max(0, timeLeft / TIME_LIMIT);
    var low = timeLeft < 5 && Math.floor(t * 6) % 2 === 0;
    game.draw.rect(50, 168, W - 100, 22, '#2c3160');
    game.draw.rect(50, 168, (W - 100) * k, 22, low ? RED : SAL);
    for (var g = 0; g < 3; g++) {
      var gx = 70 + (W - 160) * (1 - k) - g * 56;
      if (gx > 40) game.draw.sprite(GUEST, { n: RICE, w: WOOD }, gx, 150 + (Math.floor(t * 6 + g) % 2) * 4, 6, { anchor: 'center' });
    }
  }

  function drawScene() {
    drawBg();
    drawPile();
    drawBento();
  }

  // ── ATTRACT ゴースト実演: 押さえてのぞく → 違う具に重ねて× → 覚えた梅どうしを詰める ──
  var demo = { t: 0, cyc: 0, idx: 0, gx: W / 2, gy: 1300, hold: false, dragging: false, aim: 6 };
  var DEMO = [
    { at: 0.6, press: 6 }, { at: 1.5, release: 1 },
    { at: 1.9, press: 1 }, { at: 2.3, drag: 3 }, { at: 3.0, release: 1 },
    { at: 4.3, press: 0 }, { at: 4.6, drag: 6 }, { at: 5.3, release: 1 },
    { at: 6.6, reset: 1 },
  ];
  function stepDemo(dt) {
    demo.t += dt;
    demo.cyc += dt;
    if (demo.t <= dt || demo.idx >= DEMO.length) {
      initGame(true);
      readyT = 0;
      demo.cyc = 0; demo.idx = 0; demo.hold = false; demo.dragging = false; demo.aim = 6;
    }
    step(dt, true);
    var ev = DEMO[demo.idx];
    if (ev && demo.cyc >= ev.at) {
      if (ev.press !== undefined) { var s0 = SLOTS[ev.press]; demo.gx = s0.x; demo.gy = s0.y; demo.hold = pressAt(s0.x, s0.y, true); }
      if (ev.drag !== undefined) { demo.aim = ev.drag; demo.dragging = true; }
      if (ev.release) { releaseAt(demo.gx, demo.gy, true); demo.hold = false; demo.dragging = false; }
      if (ev.reset) { demo.idx = DEMO.length; return; }
      demo.idx++;
      // 次に押さえるおにぎりへ手を向ける
      for (var n = demo.idx; n < DEMO.length; n++) if (DEMO[n].press !== undefined) { if (!demo.hold) demo.aim = DEMO[n].press; break; }
    }
    var tgt = SLOTS[demo.aim];
    var spd = demo.hold ? 7 : 9;
    if (!demo.hold || demo.dragging) {
      demo.gx += (tgt.x - demo.gx) * Math.min(1, dt * spd);
      demo.gy += (tgt.y - demo.gy) * Math.min(1, dt * spd);
    }
    if (demo.hold) moveTo(demo.gx, demo.gy, true);
  }

  function startBgm(tempo) {
    game.audio.melody(
      [['A4', 0.5], ['C5', 0.5], ['D5', 1], ['E5', 0.5], ['G5', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['A4', 1], ['G4', 1], ['A4', 1]],
      { tempo: tempo, wave: 'square', volume: 0.05, loop: true,
        bass: [['A2', 1], ['E3', 1], ['A2', 1], ['E3', 1], ['F2', 1], ['C3', 1], ['G2', 1], ['E3', 1]] }
    );
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING) return;
    if (pressAt(x, y, false)) return;
    game.audio.tone(196, 0.04, { wave: 'triangle', volume: 0.04 });
    game.fx.burst(x, y, { color: RICE, count: 4, speed: 120 });
  });

  game.onMove(function (x, y) {
    if (state !== S.PLAYING || !held) return;
    moveTo(x, y, false);
    if (held.drag && Math.floor(held.t * 20) !== hoverTick) {
      hoverTick = Math.floor(held.t * 20);
      game.fx.burst(x, y - 60, { color: RICE, count: 1, speed: 40 });
    }
  });

  game.onRelease(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame(false);
      startBgm(120);
      return;
    }
    if (state === S.RESULT) {
      state = S.ATTRACT;
      initGame(true);
      demo.t = 0;
      return;
    }
    var r = releaseAt(x, y, false);
    if (r === 'back') game.fx.burst(x, y, { color: SAGE, count: 5, speed: 140 });
  });

  game.onUpdate(function (dt) {
    if (!balls) initGame(true);
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx + 10, demo.gy + 20, { press: demo.hold, scale: 14 });
      game.draw.rect(0, 0, W, 226, IND);
      txt(GAME_TITLE, W / 2, H * 0.055, 86, RICE);
      txt('HI-SCORE ' + (game.best || 0), W / 2, H * 0.095, 38, SAL);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.95, 48, RICE);
      else txt('TAP TO START', W / 2, H * 0.95, 42, RICE);
      return;
    }

    if (state === S.RESULT) {
      step(dt, true);
      if (won) {
        mood = Math.max(mood, 0.5);
        cheerT -= dt;
        if (cheerT <= 0) { cheerT = 0.3; game.fx.burst(game.random(150, 930), game.random(400, 1200), { color: [RED, SAL, SAGE, RICE][Math.floor(game.random(0, 3.99))], count: 14, speed: 400 }); }
      }
      drawScene();
      game.draw.rect(60, 300, W - 120, 520, IND);
      game.draw.rect(76, 316, W - 152, 488, '#2c3160');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 430, 100, won ? SAGE : RED);
      txt('SCORE ' + score, W / 2, 530, 56, RICE);
      txt(packed + ' / ' + NEEDED, W / 2 - 200, 620, 44, SAL);
      game.draw.rect(W / 2 - 10, 586, 44, 44, RED);
      txt(String(strikes), W / 2 + 60, 620, 44, RICE, 'left');
      game.draw.sprite(FILL[0].art, FILL[0].pal, W / 2 + 190, 606, 8, { anchor: 'center' });
      txt(String(peeks), W / 2 + 230, 620, 44, RICE, 'left');
      if (won && score > bestAtStart) {
        if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, 720, 52, RED);
      } else {
        txt('BEST ' + Math.max(bestAtStart, won ? score : 0), W / 2, 720, 40, RICE);
      }
      if (!won) txt('あと' + (NEEDED - packed) + '組!', W / 2, 1330, 60, RED);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.95, 40, RICE);
      return;
    }

    // PLAYING
    step(dt, false);
    if (ended) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { packed: packed, strikes: strikes, peeks: peeks, bestStreak: bestStreak };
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
    if (readyT > 0) txt(readyT > 0.3 ? 'READY?' : 'GO!', W / 2, H * 0.42, 116, RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
    startBgm(120);
  });
})(game);
