// J-N6434-0023v2-cafe-counter-cup-order.js
// 朝の喫茶店カウンター — 常連客が一人ずつ指さしたカップの順番を覚え、布の覆いをかけた後に同じ順で覆いを開けて淹れて出す
// 操作: 常連が順にカップを指さす(途中で気が変わって指を引っ込める客もいる)→ 全部に布の覆いがかかったら、指さされた順に覆いをタップ。3回目は店の猫が覆いを2つ入れ替えるので目で追う(社内メモ。画面には出さない)
// 終わり: 3回の注文(3杯・3杯・4杯)を順番どおりに出せばCLEAR。違う覆いを開ける/3秒迷う/時間切れでGAME OVER
// @mechanic: memory_sequence
// @theme: cafe_counter_cup_order
// 世界観: 朝の混み合う喫茶店のカウンターで、新人のバリスタが常連客たちが次々に指さした柄違いのカップの順番を覚え、伝票なしで同じ順に淹れてそれぞれの客の前へ出していく
// 残るもの: 正誤(CLEAR/GAME OVER) + 出した杯数・すぐ出せたPERFECT数・残り秒スコア
// スタイル: 90s HANDHELD COLOR
// @art-direction: wood
var STYLE = { bg: ['#d8c8a0', '#a89878'], main: ['#7a5a40', '#c87860', '#6a8a7a'], accent: ['#e8c060', '#b84a48'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s HANDHELD COLOR: 彩度を落とした日焼け液晶の色味。太く単純な形、描き込みは控えめ
  var C = {
    wallTop: STYLE.bg[0], wallLow: STYLE.bg[1], wood: STYLE.main[0], terra: STYLE.main[1], sage: STYLE.main[2],
    gold: STYLE.accent[0], red: STYLE.accent[1], top: '#b8946a', topLine: '#a07e58', edge: '#5e4430',
    cloth: '#efe2c4', clothLine: '#c8a878', ink: '#3a2e26', cream: '#f2e8d4', lcd: '#b8c090', good: '#7a9a5a', win: '#e8e0b8'
  };

  var GAME_TITLE = 'CAFE COUNTER';
  var TIME_LIMIT = 20;
  var NEEDED = 3;
  var ORDERS = [3, 3, 4];
  var POINT = [0.55, 0.5, 0.45];
  var LEAD = 0.3, COVER = 0.35, SWAP = 1.1, CLEAR_T = 0.45, IDLE_LIMIT = 3;
  var SLOT_X = [150, 345, 540, 735, 930];
  var CUP_Y = Math.round(H * 0.645);
  var CUST_X = [170, 403, 677, 910];
  var HEAD_Y = Math.round(H * 0.215);
  var SERVE_Y = Math.round(H * 0.355);

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var round, cups, order, orderCust, events, showEnd, feintCup, feintAt, swapA, swapB, phase, phT, inputIdx, idleT;
  var served, perfects, wrongCup, mood, barT, timeLeft, ready, hitStop, finished, ok, done, endWait, score, warnBeep, meowed;

  // ── sprites ───────────────────────────────────────────
  var MUGS = [
    ['tttttttt..', 'cccccccch.', 'PPPPPPPP.h', 'cccccccc.h', 'PPPPPPPPh.', 'cccccccc..', '.cccccc...', 'pppppppp..'],   // しま
    ['tttttttt..', 'cPccccPch.', 'ccccPccc.h', 'cPccccPc.h', 'ccccPccch.', 'cPccccPc..', '.cccccc...', 'pppppppp..'],   // 水玉
    ['tttttttt..', 'cccccPcch.', 'ccccPPcc.h', 'cccPPPcc.h', 'ccPPPccch.', 'cPcccccc..', '.cccccc...', 'pppppppp..'],   // 葉っぱ
    ['tttttttt..', 'ccccPccch.', 'cPPPPPPc.h', 'ccPPPPcc.h', 'ccPccPcch.', 'cccccccc..', '.cccccc...', 'pppppppp..'],   // 星
    ['tttttttt..', 'cPPccPPch.', 'cPPPPPPc.h', 'ccPPPPcc.h', 'cccPPccch.', 'cccccccc..', '.cccccc...', 'pppppppp..']    // ハート
  ];
  var MUG_PAL = [
    { t: '#a89c88', c: '#e8e0d0', P: '#5a7a9a', h: '#e8e0d0', p: '#f2e8d4' },
    { t: '#9a5a48', c: '#c87860', P: '#f0e0c8', h: '#c87860', p: '#f2e8d4' },
    { t: '#a89c88', c: '#e8e0d0', P: '#6a8a5a', h: '#e8e0d0', p: '#f2e8d4' },
    { t: '#3e4a66', c: '#5a6a8a', P: '#e8c060', h: '#5a6a8a', p: '#f2e8d4' },
    { t: '#b09890', c: '#e0c8c0', P: '#b84a48', h: '#e0c8c0', p: '#f2e8d4' }
  ];
  var HEADS = [
    ['..hhhhhh..', '.hhhhhhhh.', '.hsssssss.', '.sGeGGeGs.', '.ssssssss.', '.sssmmsss.', '..ssssss..', '...wbbw...'],   // めがねの会社員
    ['....gg....', '...gggg...', '.gggggggg.', '.gesssseg.', '.ssssssss.', '.sssmmsss.', '..ssssss..', '...pppp...'],   // おだんご頭のおばあさん
    ['..kkkkkk..', '.kkhhhhkk.', 'KkhhhhhhkK', 'KsessssesK', 'KssssssssK', '.sssmmsss.', '..ssssss..', '...gggg...'],   // ヘッドホンの学生
    ['...rrrr...', '.rrrrrrrr.', '.hssssssh.', '.sesssses.', '.ssssssss.', '.smmmmmms.', '..ssssss..', '...oooo...']    // ベレー帽の絵描き
  ];
  var HEAD_PAL = [
    { h: '#3a3030', s: '#e8c8a8', G: '#4a4a5a', e: '#2a2222', m: '#a85a4a', w: '#f2e8d4', b: '#6a4a8a' },
    { g: '#c8c0b8', s: '#e8c8a8', e: '#2a2222', m: '#a85a4a', p: '#8a6a9a' },
    { k: '#4a4a4a', K: '#6a8a7a', h: '#5a3a2a', s: '#e0b898', e: '#2a2222', m: '#a85a4a', g: '#6a8a5a' },
    { r: '#b84a48', h: '#7a5a3a', s: '#e8c8a8', e: '#2a2222', m: '#5a3a2a', o: '#d89048' }
  ];
  var BODY_COL = ['#6a7078', '#8a6a9a', '#6a8a5a', '#d89048'];
  var HAND = ['..s...', '..s...', '..s...', '.ssss.', 'sssss.', 'sssss.', '.sss..', 'cccc..'];
  var CAT_A = ['o..o........', 'oooo.......t', 'okoooooooo.t', '.ooooooooot.', '..oooooooo..', '..o.o..o.o..'];
  var CAT_B = ['o..o........', 'oooo.......t', 'okoooooooo.t', '.ooooooooot.', '..oooooooo..', '...o.o..o.o.'];
  var CAT_PAL = { o: '#d89a5a', k: '#2a2a2a', t: '#b87a40' };
  var BARISTA_A = ['...hhhhhh...', '..hhhhhhhh..', '..hhhhhhhh..', '...hhhhhh...', '....ssss....', '.wwwaaaawww.', 'swwwaaaawwws', 'swwwaaaawwws', '.wwaaaaaaww.', '..aaaaaaaa..', '..aaaaaaaa..', '..aa....aa..', '..pp....pp..', '..kk....kk..'];
  var BARISTA_B = ['...hhhhhh...', '..hhhhhhhh..', '..hhhhhhhh..', '...hhhhhh...', 's...ssss...s', 'swwwaaaawwws', '.wwwaaaawww.', '.wwwaaaawww.', '.wwaaaaaaww.', '..aaaaaaaa..', '..aaaaaaaa..', '..aa....aa..', '..pp....pp..', '..kk....kk..'];
  var BARISTA_PAL = { h: '#4a3428', s: '#e8c8a8', w: '#f2e8d4', a: '#6a8a7a', p: '#4a4a52', k: '#2a2a2a' };

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 4, y + 4, { size: sz, color: 'rgba(58,46,38,0.35)', bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(game.random(0, i + 0.999)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function buildRound() {
    var n = ORDERS[round];
    var designs = shuffle([0, 1, 2, 3, 4]);
    cups = [];
    for (var i = 0; i < 5; i++) cups.push({ d: designs[i], slot: i, served: false, sv: 0, cust: -1, peek: false });
    var picks = shuffle([0, 1, 2, 3, 4]).slice(0, n);
    order = picks;
    orderCust = shuffle([0, 1, 2, 3]).slice(0, n);
    var spare = [0, 1, 2, 3, 4].filter(function(c) { return picks.indexOf(c) < 0; });
    feintAt = round === 1 ? 1 + Math.floor(game.random(0, n - 1.01)) : -1;
    feintCup = feintAt >= 0 ? spare[Math.floor(game.random(0, spare.length - 0.01))] : -1;
    events = [];
    var t = LEAD;
    for (var k = 0; k < n; k++) {
      if (k === feintAt) {
        events.push({ t0: t, t1: t + 0.34, kind: 'feint', c: orderCust[k], cup: feintCup }); t += 0.34;
        events.push({ t0: t, t1: t + 0.24, kind: 'shake', c: orderCust[k], cup: feintCup }); t += 0.24;
      }
      events.push({ t0: t, t1: t + POINT[round], kind: 'point', c: orderCust[k], cup: picks[k] });
      t += POINT[round] + 0.1;
    }
    showEnd = t;
    swapA = -1; swapB = -1;
    if (round === 2) {
      // 入れ替える2つ: 少なくとも片方は注文のカップ、となり合う位置
      swapA = picks[Math.floor(game.random(0, n - 0.01))];
      var s = cups[swapA].slot;
      var ns = s === 0 ? 1 : s === 4 ? 3 : (game.random(0, 1) < 0.5 ? s - 1 : s + 1);
      for (var q = 0; q < 5; q++) if (cups[q].slot === ns) swapB = q;
    }
    phase = 'show'; phT = 0; inputIdx = 0; idleT = 0; meowed = false;
  }

  function initGame() {
    round = 0; served = 0; perfects = 0; wrongCup = -1; mood = [0, 0, 0, 0]; barT = 0;
    timeLeft = TIME_LIMIT; ready = 0.8; hitStop = 0; finished = false; ok = false; done = false; endWait = 0;
    score = 0; warnBeep = 0;
    buildRound();
  }

  function curEvent() {
    if (phase !== 'show') return null;
    for (var i = 0; i < events.length; i++) if (phT >= events[i].t0 && phT < events[i].t1) return events[i];
    return null;
  }

  function cupX(c) {
    var cp = cups[c];
    var x = SLOT_X[cp.slot];
    if (phase === 'swap' && !meowed && (c === swapA || c === swapB)) {
      var f = Math.max(0, Math.min(1, (phT - 0.5) / 0.4));
      var other = c === swapA ? swapB : swapA;
      x = SLOT_X[cp.slot] + (SLOT_X[cups[other].slot] - SLOT_X[cp.slot]) * f;
    }
    if (phase === 'show' && round >= 0 && phT < LEAD) x += (1 - phT / LEAD) * 700;
    return x;
  }
  function cupLiftY(c) {
    if (phase === 'swap' && !meowed && (c === swapA || c === swapB)) {
      var f = Math.max(0, Math.min(1, (phT - 0.5) / 0.4));
      return -Math.sin(f * Math.PI) * (c === swapA ? 70 : -30);
    }
    return 0;
  }

  function cupAt(x, y) {
    if (Math.abs(y - CUP_Y) > 130) return -1;
    for (var i = 0; i < cups.length; i++) if (Math.abs(x - SLOT_X[cups[i].slot]) < 96) return i;
    return -1;
  }

  // 覆いを開ける — プレイもデモもここを通る
  function pickCup(c, live) {
    if (phase !== 'answer') return;
    var cp = cups[c];
    if (cp.served) { if (live) game.audio.play('se_tap', 0.1); return; }
    if (c === order[inputIdx]) {
      var quick = idleT < 0.9;
      cp.served = true; cp.sv = 0; cp.cust = orderCust[inputIdx];
      mood[cp.cust] = 1.2; barT = 0.4;
      inputIdx++; served++; score += quick ? 60 : 40; if (quick) perfects++;
      idleT = 0;
      if (live) {
        game.audio.tone(['E5', 'G5', 'A5', 'C6'][Math.min(3, inputIdx - 1)], 0.12, { wave: 'square', volume: 0.06 });
        game.fx.burst(SLOT_X[cp.slot], CUP_Y - 60, { color: C.cream, count: 8, speed: 150 });
        game.audio.play('se_coin', 0.25);
        if (quick) game.fx.popup('PERFECT', SLOT_X[cp.slot], CUP_Y - 180, { color: C.gold, size: 42 });
      }
      if (inputIdx >= order.length) {
        score += 100;
        phase = 'clear'; phT = 0;
        if (live) {
          game.feedback.good(W / 2, SERVE_Y + 80, { text: 'NICE', color: C.good, count: 16 });
          if (round === 1) { game.audio.play('se_milestone', 0.5); game.fx.popup((round + 1) + ' / ' + NEEDED, W / 2, H * 0.46, { color: C.gold, size: 76 }); }
        }
      }
      return;
    }
    wrongCup = c; cp.peek = true;
    var waiting = orderCust[inputIdx];
    mood[waiting] = -3;
    phase = 'fail';
    if (live) { finished = true; ok = false; hitStop = 0.5; game.audio.play('se_break', 0.35); }
  }

  function stepRound(dt, live) {
    phT += dt;
    for (var m = 0; m < 4; m++) { if (mood[m] > 0) mood[m] = Math.max(0, mood[m] - dt); }
    if (barT > 0) barT -= dt;
    for (var i = 0; i < cups.length; i++) if (cups[i].served && cups[i].sv < 1) cups[i].sv = Math.min(1, cups[i].sv + dt / 0.4);
    if (phase === 'show') {
      var ev = curEvent();
      if (live && ev && phT - ev.t0 < dt + 0.0001) {
        if (ev.kind === 'shake') game.audio.tone('D3', 0.16, { wave: 'square', volume: 0.06, slide: -40 });
        else game.audio.tone(ev.kind === 'feint' ? 'A4' : ['C5', 'D5', 'E5', 'G5', 'A5'][cups[ev.cup].d], 0.1, { wave: 'triangle', volume: 0.07 });
      }
      if (phT >= showEnd) { phase = 'cover'; phT = 0; if (live) game.audio.tone('G3', 0.14, { wave: 'triangle', volume: 0.08, slide: -60 }); }
    } else if (phase === 'cover') {
      if (phT >= COVER) {
        phT = 0;
        if (swapA >= 0) { phase = 'swap'; if (live) game.audio.tone('E6', 0.12, { wave: 'sine', volume: 0.06, slide: -300 }); }
        else { phase = 'answer'; idleT = 0; if (live) game.audio.play('se_tap', 0.3); }
      }
    } else if (phase === 'swap') {
      if (phT >= 0.9 && swapA >= 0 && !meowed) {
        meowed = true;
        var sa = cups[swapA].slot; cups[swapA].slot = cups[swapB].slot; cups[swapB].slot = sa;
        if (live) game.audio.play('se_jump', 0.25);
      }
      if (phT >= SWAP) { phase = 'answer'; phT = 0; idleT = 0; if (live) game.audio.play('se_tap', 0.3); }
    } else if (phase === 'answer') {
      idleT += dt;
      if (live && idleT > IDLE_LIMIT - 0.7) {
        warnBeep -= dt;
        if (warnBeep <= 0) { game.audio.tone('B5', 0.05, { wave: 'square', volume: 0.05 }); warnBeep = 0.16; }
      }
      if (live && idleT >= IDLE_LIMIT) {
        wrongCup = -1; mood[orderCust[inputIdx]] = -3; phase = 'fail'; finished = true; ok = false; hitStop = 0.5;
      }
    } else if (phase === 'clear') {
      if (phT >= CLEAR_T) {
        round++;
        if (round >= NEEDED) {
          round = NEEDED - 1; phase = 'done';
          if (live) { finished = true; ok = true; hitStop = 0.4; score += Math.round(timeLeft * 20); }
        } else buildRound();
      }
    }
  }

  // ── 入力 ─────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.5); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; demo.cyc = 0; music(); return; }
    if (finished || ready > 0) return;
    var c = cupAt(x, y);
    if (phase !== 'answer' || c < 0) {
      game.audio.play('se_tap', 0.12);
      game.fx.burst(x, y, { color: C.clothLine, count: 4, speed: 80 });
      return;
    }
    pickCup(c, true);
  });

  // ── ATTRACT: 本物の stepRound/pickCup。1回目は正しく出し、2回目は気が変わった客の「引っ込めたカップ」を開けて失敗 ──
  var demo = { t: 0, cyc: 0, gx: W / 2, gy: H * 0.85, press: false, wait: 0, hold: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || demo.restart) { demo.restart = false; initGame(); ready = 0; demo.wait = 0; demo.hold = 0; demo.cyc++; }
    if (phase === 'fail') {
      demo.hold += dt; demo.press = false;
      if (demo.hold > 1.5) demo.restart = true;
      return;
    }
    stepRound(dt, false);
    var tx = W * 0.5, ty = H * 0.86;
    if (phase === 'answer') {
      var target = order[inputIdx];
      if (round === 1 && inputIdx === feintAt) target = feintCup;
      tx = SLOT_X[cups[target].slot]; ty = CUP_Y;
      demo.wait += dt;
      demo.press = demo.wait > 0.3 && demo.wait < 0.46;
      if (demo.wait > 0.45) { demo.wait = 0; pickCup(target, false); }
    } else {
      demo.press = false; demo.wait = 0;
      var ev = curEvent();
      if (ev) { tx = SLOT_X[cups[ev.cup].slot] + 120; ty = CUP_Y + 140; }
    }
    if (phase === 'done') demo.restart = true;
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 10);
    demo.gy += (ty - demo.gy) * Math.min(1, dt * 10);
  }

  // ── 描画 ─────────────────────────────────────────────
  function drawRoom(t) {
    game.draw.gradient(0, H, [[0, C.wallTop], [0.4, C.wallLow], [1, '#8a7a60']]);
    // 朝の窓と棚
    game.draw.rect(90, 250, 300, 170, C.edge); game.draw.rect(104, 264, 272, 142, C.win);
    game.draw.rect(236, 264, 8, 142, C.edge);
    game.draw.circle(160, 300, 30 + Math.sin(t * 0.8) * 3, '#fff4c8', 0.8);
    game.draw.rect(690, 300, 300, 14, C.edge);
    for (var j = 0; j < 4; j++) game.draw.rect(712 + j * 70, 252, 46, 48, j % 2 ? C.sage : C.terra, 0.8);
    // 湯気の柱(朝の忙しさ)
    for (var s = 0; s < 4; s++) {
      var sy = 420 - ((t * 60 + s * 40) % 160);
      game.draw.circle(540 + Math.sin(t * 2 + s) * 12, sy, 14 + s * 2, C.cream, 0.25);
    }
  }

  function drawCustomers(t) {
    var ev = curEvent();
    for (var i = 0; i < 4; i++) {
      var x = CUST_X[i];
      var pointing = ev && ev.c === i;
      var shake = ev && ev.c === i && ev.kind === 'shake' ? Math.sin(t * 50) * 10 : 0;
      var hop = mood[i] > 0 ? Math.abs(Math.sin(mood[i] * 10)) * 24 : 0;
      var slump = mood[i] < 0 ? 16 : 0;
      var waiting = phase === 'answer' && idleT > IDLE_LIMIT - 0.7;
      game.draw.rect(x - 85, HEAD_Y + 70 + slump, 170, 220, BODY_COL[i]);
      game.draw.rect(x - 85, HEAD_Y + 70 + slump, 170, 14, '#000000', 0.12);
      game.draw.sprite(HEADS[i], HEAD_PAL[i], x + shake, HEAD_Y - hop + slump + Math.sin(t * 1.8 + i) * 3, 15, { anchor: 'center' });
      if (mood[i] > 0) { game.draw.circle(x - 45, HEAD_Y + 25 - hop, 10, C.red, 0.5); game.draw.circle(x + 45, HEAD_Y + 25 - hop, 10, C.red, 0.5); }
      if (mood[i] < 0 || waiting) {
        game.draw.circle(x + 70, HEAD_Y - 40 + slump, 12, '#8ab0d0');
        game.draw.circle(x + 70, HEAD_Y - 52 + slump, 7, '#8ab0d0');
      }
      if (pointing) {
        // 指さしの腕: 客の肩からカップの上の指先まで
        var cx = cupX(ev.cup), cy = CUP_Y - 150;
        var sx = x + (cx > x ? 70 : -70), sy = HEAD_Y + 110;
        for (var k = 0; k <= 10; k++) {
          var f = k / 10;
          game.draw.circle(sx + (cx - sx) * f, sy + (cy - 40 - sy) * f, 11, BODY_COL[i], 0.85);
        }
        game.draw.sprite(HAND, { s: '#e8c8a8', c: BODY_COL[i] }, cx, cy, 10, { anchor: 'center', flipY: true });
      }
    }
    // 客席側のカウンターの縁(体の下半分が隠れる)
    game.draw.rect(0, Math.round(H * 0.4), W, 70, C.edge);
    game.draw.rect(0, Math.round(H * 0.4), W, 12, '#7a5a40');
  }

  function drawCounter(t) {
    var y0 = Math.round(H * 0.4) + 70;
    game.draw.rect(0, y0, W, H * 0.78 - y0, C.top);
    for (var g = 0; g < 9; g++) game.draw.rect(0, y0 + 30 + g * 72, W, 6, C.topLine, 0.6);
    game.draw.rect(0, H * 0.78 - 20, W, 20, C.edge);
  }

  function drawCover(x, y, drop, glow) {
    var oy = y - (1 - drop) * 320;
    var a = Math.max(0, Math.min(1, drop * 1.4));
    if (glow) game.draw.circle(x, oy - 30, 120, glow, 0.6);
    game.draw.circle(x, oy - 40, 86, C.clothLine, a);
    game.draw.circle(x, oy - 40, 78, C.cloth, a);
    game.draw.rect(x - 86, oy - 40, 172, 90, C.clothLine, a);
    game.draw.rect(x - 78, oy - 40, 156, 82, C.cloth, a);
    for (var k = 0; k < 4; k++) game.draw.rect(x - 78, oy - 20 + k * 22, 156, 8, C.clothLine, a * 0.7);
    game.draw.rect(x - 92, oy + 42, 184, 14, C.clothLine, a);
    game.draw.circle(x, oy - 128, 14, C.terra, a);
  }

  function drawCups(t) {
    var ev = curEvent();
    var covered = phase === 'cover' || phase === 'swap' || phase === 'answer' || phase === 'fail' || phase === 'clear' || phase === 'done';
    var drop = phase === 'cover' ? Math.min(1, phT / COVER) : 1;
    var warn = phase === 'answer' && idleT > IDLE_LIMIT - 0.7 && Math.floor(t * 12) % 2 === 0;
    for (var i = 0; i < cups.length; i++) {
      var cp = cups[i];
      if (cp.served) continue;
      var x = cupX(i), y = CUP_Y + cupLiftY(i);
      var targeted = ev && ev.cup === i;
      var bob = targeted ? -Math.abs(Math.sin(t * 14)) * 16 : 0;
      game.draw.rect(x - 70, CUP_Y + 50, 140, 14, C.ink, 0.18);
      var reveal = !covered || cp.peek || (phase === 'fail' && (i === order[inputIdx]));
      if (targeted) {
        var flash = Math.floor(t * 10) % 2 === 0;
        game.draw.circle(x, y - 10, 100, ev.kind === 'point' ? C.cream : '#d8b0a0', flash ? 0.8 : 0.4);
      }
      var sc = (phase === 'fail' && i === wrongCup && hitStop > 0) ? 16 : 13;
      if (phase === 'fail' && i === wrongCup && hitStop > 0) game.draw.circle(x, y - 10, 120, '#ffffff', 0.7);
      if (reveal || phase === 'cover') game.draw.sprite(MUGS[cp.d], MUG_PAL[cp.d], x, y + bob, sc, { anchor: 'center' });
      if (ev && ev.kind === 'shake' && ev.cup === i) {
        game.draw.line(x - 60, y - 70, x + 60, y + 50, C.red, 14);
        game.draw.line(x + 60, y - 70, x - 60, y + 50, C.red, 14);
      }
      if (covered && !cp.peek && !(phase === 'fail' && i === order[inputIdx] && hitStop <= 0)) {
        var glow = null;
        if (phase === 'answer') glow = warn ? C.red : null;
        if (phase === 'fail' && i === order[inputIdx]) glow = C.gold;
        drawCover(x, y, drop, glow);
        if (phase === 'answer' && !warn) game.draw.circle(x, y - 40, 92, '#ffffff', 0.08 + 0.06 * Math.sin(t * 6 + i));
      } else if (phase === 'fail' && i === order[inputIdx]) {
        game.draw.circle(x, y - 10, 104, C.gold, 0.35 + 0.2 * Math.sin(t * 12));
      }
    }
    // 出したカップ: 覆いを外して客の前へ滑っていく
    for (var j = 0; j < cups.length; j++) {
      var c2 = cups[j];
      if (!c2.served) continue;
      var f = c2.sv;
      var sx = SLOT_X[c2.slot] + (CUST_X[c2.cust] - SLOT_X[c2.slot]) * f;
      var sy = CUP_Y + (SERVE_Y + 60 - CUP_Y) * f;
      if (f < 1) drawCover(SLOT_X[c2.slot], CUP_Y - f * 200, 1 - f * 0.9, null);
      game.draw.sprite(MUGS[c2.d], MUG_PAL[c2.d], sx, sy, Math.round(13 - f * 4), { anchor: 'center' });
      if (f >= 1) for (var q = 0; q < 3; q++) game.draw.circle(sx - 10 + q * 10, sy - 60 - ((t * 50 + q * 20) % 50), 8, C.cream, 0.4);
    }
  }

  function drawCat(t) {
    if (phase !== 'swap') return;
    var x = -120 + (W + 240) * (phT / SWAP);
    var fr = Math.floor(t * 10) % 2 ? CAT_A : CAT_B;
    if (phT < 0.5) game.draw.circle(60, CUP_Y - 210, 40 + Math.sin(t * 20) * 6, C.gold, 0.35);
    game.draw.sprite(fr, CAT_PAL, x, CUP_Y - 200, 12, { anchor: 'center' });
  }

  function drawBarista(t) {
    var by = H * 0.87;
    game.draw.rect(0, H * 0.78, W, H * 0.22, '#6a5240');
    // エスプレッソマシン
    game.draw.rect(700, H * 0.8, 280, 230, '#8a8a88'); game.draw.rect(716, H * 0.8 + 16, 248, 70, '#6a6a68');
    game.draw.circle(780, H * 0.8 + 140, 22, C.ink); game.draw.circle(900, H * 0.8 + 140, 22, C.ink);
    if (barT > 0) for (var s = 0; s < 3; s++) game.draw.circle(840 + s * 20 - 20, H * 0.8 - 20 - s * 26, 18, C.cream, 0.5);
    var fr = barT > 0 || phase === 'clear' ? BARISTA_B : BARISTA_A;
    var droop = phase === 'fail' && hitStop <= 0 ? 14 : 0;
    game.draw.sprite(fr, BARISTA_PAL, 300, by + droop + Math.sin(t * 2.4) * 3, 14, { anchor: 'center' });
  }

  function drawHud(t) {
    var doneRounds = round + (phase === 'clear' || phase === 'done' ? 1 : 0);
    game.draw.rect(0, 0, W, 220, C.edge, 0.9);
    txt(doneRounds + ' / ' + NEEDED, W / 2, H * 0.04, 62, C.cream);
    for (var r = 0; r < NEEDED; r++) game.draw.sprite(MUGS[r], MUG_PAL[r], 90 + r * 80, H * 0.04, 6, { anchor: 'center', alpha: r < doneRounds ? 1 : 0.3 });
    txt(String(score), W - 80, H * 0.04, 44, C.gold, 'right');
    var low = timeLeft < 4 && Math.floor(t * 6) % 2 === 0;
    game.draw.rect(80, H * 0.085, W - 160, 18, '#3a2a20');
    game.draw.rect(80, H * 0.085, (W - 160) * Math.max(0, timeLeft / TIME_LIMIT), 18, low ? C.red : C.gold);
    if (phase === 'answer') {
      var k = Math.max(0, 1 - idleT / IDLE_LIMIT);
      game.draw.rect(W / 2 - 260, H * 0.765, 520, 16, '#5e4430');
      game.draw.rect(W / 2 - 260, H * 0.765, 520 * k, 16, idleT > IDLE_LIMIT - 0.7 ? C.red : C.good);
    }
  }

  function drawScene(t) {
    drawRoom(t);
    drawCustomers(t);
    drawCounter(t);
    drawCups(t);
    drawCat(t);
    drawBarista(t);
    game.draw.rect(0, 0, W, H, C.lcd, 0.06);   // 日焼け液晶のくすみ
  }

  function drawResult(t) {
    game.draw.rect(110, H * 0.42, W - 220, 420, C.cream, 0.94);
    game.draw.rect(110, H * 0.42, W - 220, 12, ok ? C.good : C.red);
    txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.455, 92, ok ? C.good : C.red);
    game.draw.sprite(MUGS[0], MUG_PAL[0], W / 2 - 150, H * 0.52, 8, { anchor: 'center' });
    txt('x ' + served, W / 2 - 80, H * 0.52, 54, C.ink, 'left');
    txt('PERFECT ' + perfects, W / 2 + 190, H * 0.52, 38, C.terra);
    if (ok) {
      txt('SCORE ' + score, W / 2, H * 0.565, 52, C.ink);
      if (score > game.best) txt('NEW RECORD', W / 2, H * 0.605, 50, C.red);
      else txt('BEST ' + game.best, W / 2, H * 0.605, 40, C.ink);
    } else {
      txt('あと' + Math.max(1, order.length - inputIdx) + '杯!', W / 2, H * 0.565, 54, C.red);
      txt('BEST ' + game.best, W / 2, H * 0.605, 40, C.ink);
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (cups === undefined) initGame();

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      game.draw.rect(0, 0, W, 220, C.edge, 0.9);
      txt(GAME_TITLE, W / 2, H * 0.045, 88, C.cream);
      txt('HI-SCORE ' + game.best, W / 2, H * 0.09, 40, C.gold);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.97, 46, C.gold);
      else txt('INSERT COIN', W / 2, H * 0.97, 40, C.cream);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      drawResult(t);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.97, 42, C.cream);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { cups: served, rounds: round + (ok ? 1 : 0), perfect: perfects };
        if (ok) { game.audio.play('se_success', 0.6); game.end.success(score, stats); }
        else { game.audio.play('se_failure', 0.6); game.end.failure(stats); }
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0) {
        if (ok) {
          game.feedback.good(W / 2, SERVE_Y, { text: 'CLEAR', color: C.gold, count: 30 });
          for (var m = 0; m < 4; m++) mood[m] = 2;
        } else {
          var fx = wrongCup >= 0 ? SLOT_X[cups[wrongCup].slot] : SLOT_X[cups[order[inputIdx]].slot];
          game.feedback.bad(fx, CUP_Y - 120, { text: timeLeft <= 0 ? 'TIME UP' : 'MISS' });
        }
        done = true; endWait = 1.0;
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap', 0.4);
    } else if (!finished) {
      timeLeft -= dt;
      stepRound(dt, true);
      if (!finished && timeLeft <= 0) {
        timeLeft = 0; finished = true; ok = false; hitStop = 0.45; wrongCup = -1; phase = 'fail';
        if (inputIdx >= order.length) inputIdx = order.length - 1;
        mood[orderCust[inputIdx]] = -3;
      }
    }

    drawScene(t);
    drawHud(t);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 110, C.gold);
  });

  function music() {
    game.audio.melody([
      ['D5', 0.5], ['F5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F5', 1], ['E5', 0.5], ['D5', 0.5],
      ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 1.5], ['R', 0.5]
    ], { tempo: 108, wave: 'square', volume: 0.04, loop: true, bass: [['D3', 2], ['A2', 2], ['C3', 2], ['A2', 2]] });
  }

  game.onStart(function() {
    music();
    state = S.ATTRACT;
    initGame();
  });
})(game);
