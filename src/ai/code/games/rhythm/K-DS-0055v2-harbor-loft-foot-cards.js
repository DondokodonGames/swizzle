// K-DS-0055v2-harbor-loft-foot-cards.js
// 稽古小屋の足札そろえ — 相手役が1小節で踏み出した足を見て、返しの小節のその拍の頭に、同じ足の札を二枚そろえて出す
// 操作: 1回は2小節(120BPM)。1小節目(お手本)は相手役が拍ごとに足を踏み出す(床の足跡が光り、下の拍の点にその足の形が残る。左右で踏む音の高さも違う)。2小節目(返し)は、足が出た拍の頭に手札(下に6枚)から同じ足の札を二枚出す。1枚目は拍の前に押して持ち上げておき、2枚目を拍の頭に押すと二枚そろって出る(2枚目のずれでPERFECT/GOOD)。持ち上げた札をもう一度押すと戻せ、拍の頭以外で別の札を押すと持ち替えになる。足の違う札が混ざった出し・出し遅れはMISS。後半の回は札が逆さ・横向きに混ざるので、親指の位置で左右の足を見分ける。出した札は新しい札に入れ替わる
// 終わり: 4回(足2つ→2つ・逆さ札入り→3つ・逆さ札入り→3つ・横向き札入り、120BPM・8小節・16秒)を通してMISS 2回以内ならCLEAR(判定点+そろえた対+ノーミスの回のボーナス)。MISS 3回でGAME OVER
// @mechanic: pair_match
// @theme: harbor_loft_foot_cards
// 世界観: 港の倉庫を改装した稽古小屋で、見習いの役者が、相手役が拍に乗って踏み出した足と同じ足の札を二枚ずつそろえ、返しの小節の同じ拍で床に置いて立ち位置の段取りを覚える
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・そろえた対の数・PERFECT/GOOD/MISS数
// スタイル: 2010s FLAT MOBILE
// @art-direction: water
var STYLE = { bg: ['#f4efe6', '#ebe2d4'], main: ['#2b3a55', '#ef6f6c', '#56c1b7'], accent: ['#ffc145', '#ffffff'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2010s FLAT MOBILE: 影もグラデも使わないベタ塗り数色。丸角・大きい余白・アイコン的な形。判定はUIの色変化で示す
  var C = {
    paper: STYLE.bg[0], wall: STYLE.bg[1], navy: STYLE.main[0], coral: STYLE.main[1], teal: STYLE.main[2],
    gold: STYLE.accent[0], white: STYLE.accent[1],
    wood: '#e0a96d', woodD: '#c98f55', sea: '#7fc8e8', seaD: '#4fa3cc', sky: '#cfeaf6', gray: '#c9c2b6', grayD: '#9b948a', skin: '#f6c9a8', green: '#4cc38a'
  };

  var GAME_TITLE = 'FOOT CARDS';
  var BPM = 120, SPB = 60 / BPM, BAR = SPB * 4;
  var ROUNDS = 4;
  var PERFECT_W = 0.06, GOOD_W = 0.12;
  var READY_T = 0.8;
  var MAX_MISS = 3;
  var TIME_LIMIT = 17;
  // 回ごとの足の出る拍(0〜3)と、札の向き(0=上 1=右 2=下 3=左)
  var STEP_BEATS = [[0, 2], [1, 3], [0, 2, 3], [0, 1, 3]];
  var ORIENTS = [[0], [0, 0, 2], [0, 2], [0, 1, 2, 3]];

  var CARD_W = 300, CARD_H = 196;
  var CARD_X = [190, 540, 890], CARD_Y = [Math.round(H * 0.8125), Math.round(H * 0.93)];
  var DOT_Y = Math.round(H * 0.672);
  var FLOOR_Y = 1050;
  var PARTNER_X = 360, ME_X = 730;

  // ---- 足跡(左足を上から見た形。親指が右=内側) ----
  var FOOT_L = ['.o.o.oo.', '.o.o.oo.', '........', '.ffffff.', 'fffffff.', 'ffffff..', '.ffff...', '.fff....', '.fff....', '.ffff...', '.fffff..', '..ffff..', '...ff...'];
  function mirror(a) { var o = []; for (var i = 0; i < a.length; i++) o.push(a[i].split('').reverse().join('')); return o; }
  function rot90(a) {
    var h = a.length, w = a[0].length, o = [];
    for (var c = 0; c < w; c++) { var row = ''; for (var r = h - 1; r >= 0; r--) row += a[r].charAt(c); o.push(row); }
    return o;
  }
  var FOOT_R = mirror(FOOT_L);
  var SIDE_L = rot90(FOOT_L), SIDE_R = rot90(FOOT_R);
  var FOOT_PAL = { o: C.navy, f: C.navy };
  var FOOT_GLOW = { o: C.gold, f: C.gold };
  var FOOT_WHITE = { o: C.white, f: C.white };

  var ACTOR = ['...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..skssssks..', '..ssssssss..', '...ssmmss...', '....ssss....', '..cccccccc..', '.cccccccccc.', 's.cccccccc.s', 's.cccccccc.s', '..cccccccc..', '..pppppppp..', '..ppp..ppp..', '..ppp..ppp..', '..ppp..ppp..', '..bbb..bbb..'];
  var ACTOR_STEP = ['...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..skssssks..', '..ssssssss..', '...ssmmss...', '....ssss....', '..cccccccc..', '.cccccccccc.', 's.cccccccc.s', 's.cccccccc.s', '..cccccccc..', '..pppppppp..', '.ppp...ppp..', 'ppp....ppp..', 'pp.....ppp..', 'bbb....bbb..'];
  var ACTOR_OH = ['...hhhhhh...', '..hhhhhhhh..', '..hssssssh..', '..kkssssks..', '..ssssssss..', '....smms....', '....ssss....', '..cccccccc..', '.cccccccccc.', 's.cccccccc.s', 's.cccccccc.s', '..cccccccc..', '..pppppppp..', '..ppp..ppp..', '..ppp..ppp..', '..ppp..ppp..', '..bbb..bbb..'];
  var PARTNER_PAL = { h: C.navy, s: C.skin, k: C.navy, m: C.coral, c: C.coral, p: C.navy, b: '#1e2638' };
  var ME_PAL = { h: '#8a5a3c', s: C.skin, k: C.navy, m: C.coral, c: C.teal, p: C.navy, b: '#1e2638' };
  var BOAT = ['....m....', '....mm...', '....mmm..', 'hhhhhhhhh', '.hhhhhhh.'];
  var BOAT_PAL = { m: C.white, h: C.coral };
  var GULL = ['w...w', '.w.w.'];
  var CARD_COLS = ['#fde8c4', '#d6f1ec', '#fbd9d8'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var clock, prevClock, rounds, hand, held, score, nP, nG, nM, pairs, roundMiss, cleanRounds;
  var over, won, outroT, hitStop, demoMode, prevBest, nearText, flyers, partnerStep, meStep, meOh, dealtRound, missFlash, seed;
  var beatPulse = 0;

  // デモは決まった並び、本番は game.random
  function rnd() {
    if (!demoMode) return game.random(0, 1);
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  }
  function pick(arr) { return arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))]; }

  function stepT(r, k) { return (2 * r + 1) * BAR + rounds[r].steps[k].b * SPB; }
  function callT(r, k) { return 2 * r * BAR + rounds[r].steps[k].b * SPB; }

  function buildRounds() {
    var rs = [];
    for (var r = 0; r < ROUNDS; r++) {
      var st = [];
      var first = rnd() < 0.5 ? -1 : 1;
      for (var k = 0; k < STEP_BEATS[r].length; k++) {
        var side = r === 0 ? (k === 0 ? first : -first) : (rnd() < 0.5 ? -1 : 1);
        st.push({ b: STEP_BEATS[r][k], side: side, called: false, done: false, judge: '' });
      }
      rs.push({ steps: st });
    }
    return rs;
  }

  function newCard(side, r) {
    return { side: side, orient: pick(ORIENTS[r]), col: Math.floor(rnd() * 3) % 3, pop: 0.25, bad: 0 };
  }
  function deal(r) {
    var sides = [-1, -1, 1, 1, rnd() < 0.5 ? -1 : 1, rnd() < 0.5 ? -1 : 1];
    for (var i = sides.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)) % (i + 1), t = sides[i]; sides[i] = sides[j]; sides[j] = t; }
    hand = [];
    for (var k = 0; k < 6; k++) hand.push(newCard(sides[k], r));
    held = -1; dealtRound = r;
  }
  function refill(idxs, r) {
    for (var a = 0; a < idxs.length; a++) hand[idxs[a]] = null;
    for (var b = 0; b < idxs.length; b++) {
      var cl = 0, cr = 0;
      for (var i = 0; i < 6; i++) if (hand[i]) { if (hand[i].side < 0) cl++; else cr++; }
      var side = cl < 2 ? -1 : (cr < 2 ? 1 : (rnd() < 0.5 ? -1 : 1));
      hand[idxs[b]] = newCard(side, r);
    }
  }

  function initRun(demo) {
    demoMode = !!demo; seed = 7;
    clock = demoMode ? 0 : -READY_T; prevClock = clock - 0.001;
    rounds = buildRounds();
    if (demoMode) { rounds[0].steps[0].side = -1; rounds[0].steps[1].side = 1; }
    deal(0);
    score = 0; nP = 0; nG = 0; nM = 0; pairs = 0; roundMiss = [0, 0, 0, 0]; cleanRounds = 0;
    over = false; won = false; outroT = 0; hitStop = 0; prevBest = game.best; nearText = '';
    flyers = []; partnerStep = null; meStep = null; meOh = 0; missFlash = [];
  }

  function sfx(id, v) { if (!demoMode) game.audio.play(id, v); }
  function tone(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function roundAt(t) { return Math.max(0, Math.min(ROUNDS - 1, Math.floor(t / (BAR * 2)))); }
  function isCallBar(t) { return t >= 0 && Math.floor(t / BAR) % 2 === 0; }
  function cardAt(x, y) {
    for (var i = 0; i < 6; i++) {
      var pos = cardPos(i);
      if (Math.abs(x - pos.x) < CARD_W / 2 && Math.abs(y - pos.y) < CARD_H / 2) return i;
    }
    return -1;
  }
  function cardPos(i) { return { x: CARD_X[i % 3], y: CARD_Y[Math.floor(i / 3)] - (held === i ? 34 : 0) }; }
  function dueStep() {
    var r = roundAt(clock);
    for (var rr = Math.max(0, r - 1); rr <= r; rr++) {
      for (var k = 0; k < rounds[rr].steps.length; k++) {
        var s = rounds[rr].steps[k];
        if (!s.done && Math.abs(clock - stepT(rr, k)) <= GOOD_W) return { r: rr, k: k, s: s };
      }
    }
    return null;
  }

  function addMiss(why, cards) {
    nM++;
    var r = roundAt(clock);
    roundMiss[r]++;
    meOh = 0.4;
    missFlash = cards || [];
    for (var i = 0; i < missFlash.length; i++) if (hand[missFlash[i]]) hand[missFlash[i]].bad = 0.45;
    if (nM >= MAX_MISS && !demoMode) {
      nearText = 'あと' + Math.max(1, pairsLeft()) + '組!';
      over = true; won = false; outroT = 1.5; hitStop = 0.45;
      game.audio.stopBgm();
      return;
    }
    game.feedback.bad(ME_X, 820, { text: 'MISS', shake: demoMode ? 3 : 7, volume: demoMode ? 0 : 0.4 });
  }
  function pairsLeft() {
    var n = 0;
    for (var r = 0; r < ROUNDS; r++) for (var k = 0; k < rounds[r].steps.length; k++) if (!rounds[r].steps[k].done) n++;
    return n;
  }

  // ---- 札を押す ----
  function tapCard(x, y) {
    if (over) return 'over';
    var ci = cardAt(x, y);
    if (ci < 0) { tone(330, 0.04, { wave: 'triangle', volume: 0.06 }); return 'none'; }
    if (held === ci) { held = -1; tone(392, 0.05, { wave: 'triangle', volume: 0.1 }); return 'back'; }
    if (held < 0) { held = ci; tone(523, 0.05, { wave: 'triangle', volume: 0.12 }); return 'pick'; }
    var due = dueStep();
    if (!due) { held = ci; tone(523, 0.05, { wave: 'triangle', volume: 0.12 }); return 'switch'; }
    var st = due.s, ad = Math.abs(clock - stepT(due.r, due.k));
    var a = hand[held], b = hand[ci];
    st.done = true;
    if (a.side === st.side && b.side === st.side) {
      var perfect = ad <= PERFECT_W;
      if (perfect) nP++; else nG++;
      pairs++;
      st.judge = perfect ? 'P' : 'G';
      score += (perfect ? 300 : 180) + due.r * 40;
      var p1 = cardPos(held), p2 = cardPos(ci);
      flyers.push({ x: p1.x, y: p1.y, side: st.side, t: 0 }, { x: p2.x, y: p2.y, side: st.side, t: 0 });
      meStep = { side: st.side, t: 0.35 };
      game.feedback.good(ME_X, 800, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.gold : C.teal, size: perfect ? 56 : 46, count: 12, volume: demoMode ? 0 : 0.3 });
      tone(st.side < 0 ? 'A3' : 'E4', 0.08, { wave: 'square', volume: 0.1 });
      refill([held, ci], due.r);
      held = -1;
      return 'hit';
    }
    st.judge = 'M';
    var bads = [held, ci];
    held = -1;
    addMiss('pair', bads);
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.5;
    if (demoMode) return;
    game.audio.stopBgm();
    if (ok) {
      score += pairs * 50 + cleanRounds * 200;
      for (var i = 0; i < 6; i++) game.fx.burst(140 + i * 160, 620 + (i % 2) * 200, { color: [C.gold, C.coral, C.teal][i % 3], count: 18, speed: 420 });
      game.fx.flash(C.white, 0.12);
      sfx('se_success', 0.55);
    } else {
      sfx('se_failure', 0.5);
    }
  }

  function endGame() {
    var total = 0;
    for (var r = 0; r < ROUNDS; r++) total += rounds[r].steps.length;
    var stats = { score: score, pairs: pairs, total: total, perfect: nP, good: nG, miss: nM };
    if (won && score > prevBest) {
      game.fx.popup('NEW RECORD', 540, H * 0.24, { color: C.gold, size: 72 });
      game.audio.play('se_milestone', 0.5);
    }
    if (won) game.end.success(score, stats); else game.end.failure(stats);
  }

  // ---- 伴奏(オリジナル): お手本の小節と返しの小節で節を変える ----
  var MEL_CALL = [['C5', 1], ['E5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 1]];
  var MEL_RESP = [['F5', 1], ['E5', 0.5], ['D5', 0.5], ['E5', 1], ['C5', 1]];
  var BASS_CALL = [['C3', 1], ['G2', 1], ['A2', 1], ['G2', 1]];
  var BASS_RESP = [['F2', 1], ['G2', 1], ['C3', 1], ['G2', 1]];
  var cuedBar = -1;

  function beatClock() {
    var bar = Math.floor((clock + 0.06) / BAR);
    if (bar > cuedBar && bar >= 0 && bar < ROUNDS * 2) {
      cuedBar = bar;
      var call = bar % 2 === 0;
      if (!demoMode) game.audio.melody(call ? MEL_CALL : MEL_RESP, { tempo: BPM, wave: 'triangle', volume: 0.05, bass: call ? BASS_CALL : BASS_RESP, bassVolume: 0.08 });
    }
    var bi = Math.floor(clock / SPB), pbi = Math.floor(prevClock / SPB);
    if (clock >= 0 && bi !== pbi && bi < ROUNDS * 8) {
      beatPulse = 1;
      tone(bi % 4 === 0 ? 'C6' : 'G5', 0.03, { wave: 'square', volume: 0.05 });
      var r = roundAt(clock);
      if (bi % 8 === 0) {
        // 新しい回: 札を配り直す
        if (r !== dealtRound) {
          if (roundMiss[r - 1] === 0) cleanRounds++;
          deal(r);
          if (r === 2 && !demoMode) { game.fx.popup('2 / ' + ROUNDS, 540, 560, { color: C.navy, size: 80 }); sfx('se_milestone', 0.45); }
        }
      }
    }
    // お手本: 相手役が足を踏み出す
    var rr = roundAt(clock);
    var R = rounds[rr];
    for (var k = 0; k < R.steps.length; k++) {
      var s = R.steps[k];
      if (!s.called && clock >= callT(rr, k)) {
        s.called = true;
        partnerStep = { side: s.side, t: 0.4 };
        tone(s.side < 0 ? 'A3' : 'E4', 0.12, { wave: 'square', volume: 0.12 });
      }
    }
  }

  function resolveLate() {
    for (var r = 0; r < ROUNDS; r++) {
      for (var k = 0; k < rounds[r].steps.length; k++) {
        var s = rounds[r].steps[k];
        if (!s.done && clock > stepT(r, k) + GOOD_W) {
          s.done = true; s.judge = 'M';
          addMiss('late', held >= 0 ? [held] : []);
          if (over) return;
        }
      }
    }
  }

  function stepRun(dt) {
    prevClock = clock;
    clock += dt;
    if (partnerStep) { partnerStep.t -= dt; if (partnerStep.t <= 0) partnerStep = null; }
    if (meStep) { meStep.t -= dt; if (meStep.t <= 0) meStep = null; }
    if (meOh > 0) meOh -= dt;
    for (var i = 0; i < 6; i++) if (hand[i]) { if (hand[i].pop > 0) hand[i].pop -= dt; if (hand[i].bad > 0) hand[i].bad -= dt; }
    for (var f = flyers.length - 1; f >= 0; f--) { flyers[f].t += dt; if (flyers[f].t > 0.3) flyers.splice(f, 1); }
    beatClock();
    if (over) return;
    resolveLate();
    if (over) return;
    if (clock >= ROUNDS * 2 * BAR || clock > TIME_LIMIT) {
      if (demoMode) return;
      if (roundMiss[ROUNDS - 1] === 0) cleanRounds++;
      finish(nM < MAX_MISS);
    }
  }

  // ---- 入力 ----
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.5); state = S.PLAYING; initRun(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initRun(true); demo.t = 0; return; }
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || hitStop > 0 || clock < 0) return;
    var r = tapCard(x, y);
    if (r === 'pick' || r === 'switch') game.fx.burst(x, y, { color: C.gold, count: 4, speed: 120 });
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function rrect(x, y, w, h, r, col) {
    game.draw.rect(x + r, y, w - r * 2, h, col);
    game.draw.rect(x, y + r, w, h - r * 2, col);
    game.draw.circle(x + r, y + r, r, col); game.draw.circle(x + w - r, y + r, r, col);
    game.draw.circle(x + r, y + h - r, r, col); game.draw.circle(x + w - r, y + h - r, r, col);
  }
  function drawFoot(side, orient, x, y, px, pal) {
    var art, fx = false, fy = false;
    if (orient === 0 || orient === 2) art = side < 0 ? FOOT_L : FOOT_R;
    else art = side < 0 ? SIDE_L : SIDE_R;
    if (orient === 2 || orient === 3) { fx = true; fy = true; }
    game.draw.sprite(art, pal, x, y, px, { anchor: 'center', flipX: fx, flipY: fy });
  }

  function drawStage(t) {
    game.draw.gradient(0, H, [C.paper, C.paper]);
    game.draw.rect(0, 236, W, FLOOR_Y - 296, C.wall);
    // 倉庫の大窓と港
    rrect(110, 300, 860, 330, 28, C.navy);
    rrect(126, 316, 828, 298, 20, C.sky);
    game.draw.rect(126, 500, 828, 114, C.sea);
    game.draw.rect(126, 500, 828, 10, C.white);
    for (var w = 0; w < 4; w++) game.draw.rect(160 + ((w * 230 + t * 40) % 800), 540 + (w % 2) * 30, 80, 8, C.seaD);
    game.draw.sprite(BOAT, BOAT_PAL, 300 + ((t * 30) % 700), 470, 12, { anchor: 'center' });
    game.draw.sprite(GULL, { w: C.navy }, 700 + Math.sin(t) * 60, 380 + Math.sin(t * 2) * 10, 10, { anchor: 'center' });
    game.draw.rect(532, 316, 16, 298, C.navy);
    // 吊りランプ
    game.draw.rect(536, 236, 8, 40, C.navy);
    game.draw.circle(540, 290, 26, C.gold);
    // 稽古の床(板張り)と立ち位置のテープ
    game.draw.rect(0, FLOOR_Y - 300, W, 360, C.wood);
    for (var p = 0; p < 6; p++) game.draw.rect(0, FLOOR_Y - 300 + p * 60, W, 4, C.woodD);
    game.draw.rect(0, 1110, W, 12, C.navy);
  }

  function drawActor(x, pal, step, oh, bob) {
    var art = oh ? ACTOR_OH : (step ? ACTOR_STEP : ACTOR);
    // 相手役はこちら向き: 本人の左足 = 画面の右
    var flip = step ? step.side < 0 : false;
    game.draw.sprite(art, pal, x - 96, FLOOR_Y - 17 * 16 - bob, 16, { flipX: flip });
  }

  function drawPrints(x, step) {
    // 足元の立ち位置: 本人の右足の跡が画面左、左足の跡が画面右
    for (var s = -1; s <= 1; s += 2) {
      var px = x - s * 80, lit = step && step.side === s;
      if (lit) game.draw.circle(px, FLOOR_Y + 28, 54, C.gold);
      drawFoot(s, 0, px, FLOOR_Y + 28, 6, lit ? FOOT_WHITE : { o: C.woodD, f: C.woodD });
    }
  }

  function drawActors(t) {
    var bob = beatPulse > 0.6 ? 6 : 0;
    drawPrints(PARTNER_X, partnerStep);
    drawPrints(ME_X, meStep);
    drawActor(PARTNER_X, PARTNER_PAL, partnerStep, false, bob);
    drawActor(ME_X, ME_PAL, meStep, meOh > 0, bob);
    // 今どちらの番か(お手本=相手役の頭上 / 返し=自分の頭上に光の輪)
    if (clock >= 0 && clock < ROUNDS * 2 * BAR) {
      var who = isCallBar(clock) ? PARTNER_X : ME_X;
      game.draw.circle(who, FLOOR_Y - 300, 20 + beatPulse * 8, C.gold);
    }
    for (var f = 0; f < flyers.length; f++) {
      var fl = flyers[f], u = Math.min(1, fl.t / 0.3);
      var fx = fl.x + (ME_X - fl.side * 80 - fl.x) * u, fy = fl.y + (FLOOR_Y + 28 - fl.y) * u;
      drawFoot(fl.side, 0, fx, fy, 10 - u * 4, FOOT_GLOW);
    }
  }

  function drawDots(t) {
    var r = roundAt(Math.max(0, clock));
    var R = rounds[r];
    var call = isCallBar(clock);
    var dueNow = !over ? dueStep() : null;
    var inBar = clock >= 0 ? ((clock % BAR) + BAR) % BAR : -1;
    // 誰の小節か: 左端にお手本(赤)/返し(緑)の丸
    game.draw.circle(110, DOT_Y, 44, call || clock < 0 ? C.coral : C.teal);
    drawFoot(-1, 0, 96, DOT_Y, 4, FOOT_WHITE);
    drawFoot(1, 0, 124, DOT_Y, 4, FOOT_WHITE);
    for (var k = 0; k < 4; k++) {
      var x = 270 + k * 190;
      var now = clock >= 0 && clock < ROUNDS * 2 * BAR && Math.floor(inBar / SPB) === k;
      var stp = null;
      for (var i = 0; i < R.steps.length; i++) if (R.steps[i].b === k) stp = { s: R.steps[i], i: i };
      var shown = stp && stp.s.called;
      var col = C.gray;
      if (shown) col = stp.s.judge === 'P' ? C.gold : (stp.s.judge === 'G' ? C.teal : (stp.s.judge === 'M' ? C.coral : C.white));
      var cue = dueNow && stp && dueNow.s === stp.s;
      game.draw.circle(x, DOT_Y, cue ? 78 : now ? 70 : 62, cue ? C.gold : now ? C.navy : C.grayD);
      game.draw.circle(x, DOT_Y, now ? 62 : 56, col);
      if (shown) drawFoot(stp.s.side, 0, x, DOT_Y, 7, stp.s.judge === 'M' ? FOOT_WHITE : FOOT_PAL);
      // 返しの小節: 出す拍の0.5秒前から縮む輪で予告
      if (shown && !call && !stp.s.done) {
        var due = stepT(r, stp.i) - clock;
        if (due > 0 && due < 0.6) {
          var rr = 62 + due * 160;
          for (var a = 0; a < 16; a++) {
            var a0 = a / 16 * Math.PI * 2, a1 = (a + 1) / 16 * Math.PI * 2;
            game.draw.line(x + Math.cos(a0) * rr, DOT_Y + Math.sin(a0) * rr, x + Math.cos(a1) * rr, DOT_Y + Math.sin(a1) * rr, C.coral, 6);
          }
        }
      }
    }
  }

  function drawCards(t) {
    game.draw.rect(0, CARD_Y[0] - CARD_H / 2 - 40, W, H, C.wall);
    if (!over) {
      var hint = held < 0 ? '先に1枚選ぶ' : dueStep() ? 'いま2枚目を出す' : '拍の頭で同じ足の札を出す';
      label(hint, W / 2, DOT_Y + 114, 36, C.white);
    }
    for (var i = 0; i < 6; i++) {
      var c = hand[i];
      if (!c) continue;
      var p = cardPos(i);
      var grow = c.pop > 0 ? (0.25 - c.pop) / 0.25 : 1;
      var w = CARD_W * (0.8 + 0.2 * grow) - 20, h = CARD_H * (0.8 + 0.2 * grow) - 20;
      var white = c.bad > 0 && Math.floor(t * 14) % 2 === 0;
      if (c.bad > 0) { w += 24; h += 24; }
      if (held === i) rrect(p.x - w / 2 - 10, p.y - h / 2 - 10, w + 20, h + 20, 34, C.gold);
      rrect(p.x - w / 2, p.y - h / 2, w, h, 26, white ? C.white : (c.bad > 0 ? C.coral : CARD_COLS[c.col]));
      drawFoot(c.side, c.orient, p.x, p.y, 11, c.bad > 0 && !white ? FOOT_WHITE : FOOT_PAL);
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 226, C.navy);
    label('SCORE ' + score, 50, 64, 40, C.white, 'left');
    for (var m = 0; m < MAX_MISS; m++) game.draw.circle(W - 70 - m * 64, 64, 22, m < MAX_MISS - nM ? C.coral : '#46566f');
    // 8小節の進み(お手本=赤 / 返し=緑)
    var bar = Math.floor(Math.max(0, clock) / BAR);
    for (var b = 0; b < ROUNDS * 2; b++) {
      var x = 60 + b * 122;
      rrect(x, 140, 110, 44, 22, b < bar ? (b % 2 ? C.teal : C.coral) : (b === bar && clock >= 0 ? C.gold : '#46566f'));
    }
    var progress = Math.max(0, Math.min(1, clock / (ROUNDS * 2 * BAR)));
    game.draw.rect(60, 204, (W - 120) * progress, 8, C.gold);
    label(pairs + ' / ' + (ROUNDS * 2 + 2), W / 2, 64, 36, C.gold);
  }

  function drawScene(dt) {
    var t = game.time.elapsed;
    drawStage(t);
    drawActors(t);
    drawDots(t);
    drawCards(t);
  }

  function drawResult(showTap) {
    var top = H * 0.27;
    rrect(70, top, W - 140, H * 0.36, 40, C.navy);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.31, 88, won ? C.gold : C.coral);
    label('SCORE ' + score, W / 2, H * 0.365, 56, C.white);
    drawFoot(-1, 0, W / 2 - 150, H * 0.413, 6, FOOT_GLOW);
    drawFoot(-1, 0, W / 2 - 100, H * 0.413, 6, FOOT_GLOW);
    label(pairs + ' / ' + (ROUNDS * 2 + 2), W / 2 + 40, H * 0.413, 48, C.gold);
    label('PERFECT ' + nP + '  GOOD ' + nG + '  MISS ' + nM, W / 2, H * 0.46, 34, C.white);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.508, 56, C.gold);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.508, 42, C.white);
    if (!won) label(nearText || 'あと1組!', W / 2, H * 0.555, 46, C.coral);
    if (showTap && Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.603, 32, C.white);
  }

  // ---- ATTRACT: 実ロジックでお手本の足を見て札を1枚持ち上げ、返しの拍の頭に2枚目を押して出す。1周おきに違う足の札を混ぜてMISSを見せる ----
  var demo = { t: 0, n: 0, hx: 540, hy: CARD_Y[0], press: 0, acts: [] };
  var DEMO_CYC = BAR * 2 + 0.9;
  function findCard(side, excl) {
    for (var i = 0; i < 6; i++) if (i !== excl && hand[i] && hand[i].side === side) return i;
    return 0;
  }
  function demoReset() {
    initRun(true);
    demo.n++; demo.press = 0;
    var s0 = rounds[0].steps[0], s1 = rounds[0].steps[1];
    var wrong = demo.n % 2 === 0;
    demo.acts = [
      { at: callT(0, 0) + 0.35, kind: 'pick', side: s0.side },
      { at: stepT(0, 0) + 0.01, kind: 'play', side: s0.side },
      { at: stepT(0, 0) + 0.35, kind: 'pick', side: wrong ? -s1.side : s1.side },
      { at: stepT(0, 1) + 0.01, kind: 'play', side: s1.side }
    ];
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) demoReset();
    stepRun(dt);
    var next = demo.acts.length ? demo.acts[0] : null;
    if (next) {
      var ci = findCard(next.side, next.kind === 'play' ? held : -1);
      var p = cardPos(ci);
      demo.hx += (p.x - demo.hx) * Math.min(1, dt * 10);
      demo.hy += (p.y - demo.hy) * Math.min(1, dt * 10);
      if (clock >= next.at) {
        tapCard(p.x, p.y);
        demo.press = 0.14;
        demo.acts.shift();
      }
    }
    if (demo.press > 0) demo.press -= dt;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(dt);
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 13 });
      game.draw.rect(0, 0, W, 226, C.navy);
      label(GAME_TITLE, W / 2, 86 + Math.sin(t * 3) * 3, 84, C.gold);
      label('HI-SCORE ' + game.best, W / 2, 172, 34, C.white);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.6, 48, C.navy);
      else label('TAP TO START', W / 2, H * 0.6, 44, C.coral);
      return;
    }

    if (state === S.RESULT) {
      drawScene(dt);
      drawHud();
      drawResult(true);
      return;
    }

    // ---- PLAYING ----
    if (hitStop > 0) {
      hitStop -= dt;
      for (var i = 0; i < 6; i++) if (hand[i] && hand[i].bad > 0) hand[i].bad = Math.max(hand[i].bad, 0.05);
      if (hitStop <= 0) {
        game.feedback.bad(ME_X, 820, { text: 'MISS', shake: 14, volume: 0.5 });
        game.audio.play('se_failure', 0.5);
      }
    } else if (over) {
      outroT -= dt;
      if (outroT <= 0) { state = S.RESULT; endGame(); }
    } else {
      var wasReady = clock < -0.35;
      stepRun(dt);
      if (wasReady && clock >= -0.35) game.audio.play('se_tap', 0.4);
    }

    drawScene(dt);
    drawHud();
    if (clock < 0) {
      rrect(140, H * 0.36, W - 280, 150, 40, C.navy);
      label(clock < -0.35 ? 'READY?' : 'GO!', W / 2, H * 0.36 + 75, 90, C.gold);
    }
    if (over && hitStop <= 0 && outroT < 1.1) drawResult(false);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initRun(true);
    demo.t = 0;
  });
})(game);
