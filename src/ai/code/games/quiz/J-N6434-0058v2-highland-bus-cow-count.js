// J-N6434-0058v2-highland-bus-cow-count.js
// 高原バスの茶牛かぞえ — 車窓を遠く近く流れ過ぎる牧場から、白い腹帯のある茶色い牛だけを数え、停留所で正しい数のカードを掲げた乗客を選ぶ
// 操作: 走行中は車窓を見て数えるだけ(触っても何も起きない)。バスが停まると3人の乗客が数字カードを掲げるので、正しい数の乗客をタップ(社内メモ。画面には出さない)
// 終わり: 2区間(途中の停留所・終点)とも正しい数を選べばCLEAR。違う乗客を選ぶ/3秒迷う/時間切れでGAME OVER
// @mechanic: counting
// @theme: highland_bus_cow_count
// 世界観: 夏の高原の牧場地帯を走る観光バスで、新人バスガイドが車窓の遠くと近くを流れ過ぎる牛や馬の中から白い腹帯模様の茶色い牛だけを数え、停留所ごとに乗客が出す数当てクイズに正しく答えて終点まで案内する
// 残るもの: 正誤(CLEAR/GAME OVER) + 正解した区間数・数えた茶牛の合計・回答の速さスコア
// スタイル: 2000s BILLBOARD 3D
// @art-direction: light
var STYLE = { bg: ['#6fb3e8', '#d8eefc'], main: ['#74ad45', '#8a5a2e', '#f4efe2'], accent: ['#ffcc33', '#e8505b'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s BILLBOARD 3D: 物は板(sprite)のまま距離で px を変え、真下に楕円の接地影。奥ほど霞ませて彩度を落とす
  var C = {
    skyTop: STYLE.bg[0], skyLow: STYLE.bg[1], mtn: '#86a2bf', mtnSnow: '#eef4fa', hill: '#8fb47a',
    farField: '#a9cc8a', midField: '#8cc05c', nearField: STYLE.main[0], grassDark: '#5a8f34',
    brown: STYLE.main[1], belt: STYLE.main[2], gold: STYLE.accent[0], red: STYLE.accent[1],
    frame: '#f1e4c8', frameDark: '#c9b48c', body: '#d9544a', rubber: '#3d3a38', wall: '#efe4cf', floor: '#8a7a68',
    seat: '#3f6fb0', seatDark: '#2c5088', ink: '#2b2420', white: '#ffffff', good: '#3fbf6a', shadow: '#2c4a1c'
  };

  var GAME_TITLE = 'COW COUNT BUS';
  var TIME_LIMIT = 15;
  var NEEDED = 2;                  // 区間の数(途中停留所 + 終点)
  var QUIZ_LIMIT = 2.8;            // 1問の迷い時間
  var BASE = 540;                  // 速度1.0のときの手前(f=1)の流れる速さ px/s
  var RAMP_A = 0.4, RAMP_B = 0.7;  // 発車の加速 / 停車の減速
  var LEGS = [
    { T: 3.6, V: 1.0, min: 3, max: 5, gapMul: 1.45, w: { cow: 0.42, spot: 0.33, hay: 0.15, horse: 0.10, sheep: 0 } },
    { T: 4.2, V: 1.3, min: 4, max: 7, gapMul: 1.0,  w: { cow: 0.38, spot: 0.26, hay: 0.10, horse: 0.21, sheep: 0.05 } }
  ];
  var WIN_L = 70, WIN_R = 1010, WIN_T = 250, WIN_B = 1130, PILLAR = 540;
  var LAYERS = [
    { f: 0.30, px: 4, gy: 612, haze: 0.28 },
    { f: 0.60, px: 7, gy: 830, haze: 0.10 },
    { f: 1.10, px: 11, gy: 1082, haze: 0 }
  ];
  var CARD_Y = H * 0.785, PAX_Y = H * 0.885;
  var PAX_X = [W * 0.2, W * 0.5, W * 0.8];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var leg, phase, legT, dist, plan, quizT, cards, pick, ansTimes, tunT, tunSwap, cheerT, answered, cowsTotal;
  var timeLeft, ready, hitStop, finished, ok, done, endWait, score, warnBeep, guideJoy, paxJoy, introT;

  // ── sprites ───────────────────────────────────────────
  var COW_A = ['h.h.............', 'BBBB............', 'BkBBBBBBBWWWBBB.', 'BBBBBBBBBWWWBBBt', '.mmBBBBBBWWWBBBt', '...BBBBBBWWWBBB.', '...BBBBBBWWWBBB.', '...L.L....L..L..', '...L.L....L..L..', '...D.D....D..D..'];
  var COW_B = ['h.h.............', 'BBBB............', 'BkBBBBBBBWWWBBB.', 'BBBBBBBBBWWWBBB.', '.mmBBBBBBWWWBBBt', '...BBBBBBWWWBBBt', '...BBBBBBWWWBBB.', '....L.L...L.L...', '....L.L...L.L...', '....D.D...D.D...'];
  var COW_PAL = { h: '#efe6c8', B: '#8a5a2e', W: '#f4efe2', k: '#2a1a10', m: '#e8b4a0', t: '#5a3a1e', L: '#7a4e28', D: '#3a2a1a' };
  var SPOT_A = ['h.h.............', 'KKWW............', 'WkWWWKKWWWWKKWW.', 'WWWKKKWWWWWKKWWt', '.mmWKKWWKKWWWWWt', '...WWWWWKKKWWKK.', '...KKWWWWKWWWWW.', '...L.L....L..L..', '...L.L....L..L..', '...D.D....D..D..'];
  var SPOT_B = ['h.h.............', 'KKWW............', 'WkWWWKKWWWWKKWW.', 'WWWKKKWWWWWKKWW.', '.mmWKKWWKKWWWWWt', '...WWWWWKKKWWKKt', '...KKWWWWKWWWWW.', '....L.L...L.L...', '....L.L...L.L...', '....D.D...D.D...'];
  var SPOT_PAL = { h: '#efe6c8', W: '#f2f2ee', K: '#2b2b2b', k: '#111111', m: '#e8b4a0', t: '#2b2b2b', L: '#d8d8d2', D: '#3a3a3a' };
  var HORSE_A = ['..NN............', '.NHHN...........', 'HkHHN...........', 'HHHHNN..........', '.m.HHHHHHHHHHH..', '....HHHHHHHHHHt.', '....HHHHHHHHHH.t', '....L.L....L.L..', '....L.L....L.L..', '....L.L....L.L..', '....D.D....D.D..'];
  var HORSE_B = ['..NN............', '.NHHN...........', 'HkHHN...........', 'HHHHNN..........', '.m.HHHHHHHHHHH..', '....HHHHHHHHHHt.', '....HHHHHHHHHHt.', '.....L.L..L.L...', '.....L.L..L.L...', '....L...L.L..L..', '....D...D.D..D..'];
  var HORSE_PAL = { N: '#4a2a18', H: '#9a5530', k: '#1a0e08', m: '#6a3a20', t: '#4a2a18', L: '#8a4a28', D: '#2a1a10' };
  var HAY = ['..yyyyy..', '.yYyyyYy.', 'yyYyyyYyy', 'yYyyYyyYy', 'yyYyyyYyy', '.yYyyyYy.', '..yyyyy..'];
  var HAY_PAL = { y: '#dcb04c', Y: '#a8802a' };
  var SHEEP_A = ['....wwww..', 'kk.wwwwww.', 'kkwwwwwwww', '..wwwwwwww', '...wwwwww.', '...k.k.k..', '...k.k.k..'];
  var SHEEP_B = ['....wwww..', 'kk.wwwwww.', 'kkwwwwwwww', '..wwwwwwww', '...wwwwww.', '....k.k.k.', '....k.k.k.'];
  var SHEEP_PAL = { w: '#f4f1ea', k: '#3a3330' };
  var GUIDE_A = ['...rrrr...', '..rrrrrr..', '..hhhhhh..', '..hksskh..', '..hssssh..', '...smms...', '....yy....', '..bbbbbb..', '.sbbbbbbs.', '.sbbbbbbs.', '..bbbbbb..', '..bbbbbb..', '...s..s...', '...k..k...'];
  var GUIDE_B = ['...rrrr..f', '..rrrrrr.f', '..hhhhhh.f', '..hksskh.s', '..hssssh.s', '...smms..s', '....yy..s.', '..bbbbbbs.', '.sbbbbbb..', '.sbbbbbb..', '..bbbbbb..', '..bbbbbb..', '...s..s...', '...k..k...'];
  var GUIDE_PAL = { r: '#e8505b', h: '#3a2418', s: '#f3cfae', k: '#2a1a10', m: '#c0504a', y: '#ffcc33', b: '#3f6fb0', f: '#ffcc33' };
  var PAX = [
    ['.pppppppp.', 'pppppppppp', '..gggggg..', '..gskksg..', '..gssssg..', '...smms...', '..oooooo..'],   // 日よけ帽のおばあさん
    ['..cccccc..', '..cccccccc', '..hhhhhh..', '..hskksh..', '..hssssh..', '...sjjs...', '..eeeeee..'],   // 野球帽の男の子
    ['..hhhhhh..', '.hhhhhhhh.', '..hssssh..', '..qkqqkq..', '..hssssh..', '...smms...', '..vvvvvv..']    // めがねのおじさん
  ];
  var PAX_PAL = [
    { p: '#f2d27a', g: '#d8d8d8', s: '#f3cfae', k: '#2a1a10', m: '#c0504a', o: '#b46ab4' },
    { c: '#e8505b', h: '#3a2418', s: '#f3cfae', k: '#2a1a10', j: '#c0504a', e: '#7cb342' },
    { h: '#5a4030', s: '#f3cfae', q: '#cfe8ff', k: '#2a1a10', m: '#c0504a', v: '#8a6a3a' }
  ];

  var KIND_ART = {
    cow: [COW_A, COW_B, COW_PAL], spot: [SPOT_A, SPOT_B, SPOT_PAL], horse: [HORSE_A, HORSE_B, HORSE_PAL],
    hay: [HAY, HAY, HAY_PAL], sheep: [SHEEP_A, SHEEP_B, SHEEP_PAL]
  };

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 4, { size: sz, color: 'rgba(40,30,20,0.35)', bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function ellipse(cx, cy, rx, ry, col, a) {
    for (var k = -ry; k <= ry; k += 3) {
      var w = rx * Math.sqrt(Math.max(0, 1 - (k * k) / (ry * ry)));
      game.draw.rect(cx - w, cy + k, w * 2, 3, col, a);
    }
  }

  // ── 走行距離(時間の閉じた式。フレームレートで数がぶれない) ──
  function distAt(L, t) {
    var V = L.V * BASE, a = RAMP_A, b = RAMP_B, T = L.T;
    if (t < a) return V * t * t / (2 * a);
    if (t < T - b) return V * a / 2 + V * (t - a);
    var u = Math.min(b, t - (T - b));
    return V * a / 2 + V * (T - b - a) + V * (u - u * u / (2 * b));
  }
  function legDist(L) { return L.V * BASE * (L.T - RAMP_A / 2 - RAMP_B / 2); }

  function kindW(kind) { return kind === 'hay' ? 9 : kind === 'sheep' ? 10 : 16; }
  function rollKind(wts) {
    var r = game.random(0, 1), acc = 0;
    var ks = ['cow', 'spot', 'hay', 'horse', 'sheep'];
    for (var i = 0; i < ks.length; i++) { acc += wts[ks[i]]; if (r < acc) return ks[i]; }
    return 'spot';
  }

  // 区間の配置表: 全ての物が終点までに窓の内側へ入りきるように置く(=見えた茶牛の数が正解)
  function makePlan(li) {
    var L = LEGS[li], D = legDist(L);
    for (var tries = 0; tries < 40; tries++) {
      var objs = [], n = 0;
      for (var la = 0; la < LAYERS.length; la++) {
        var Ly = LAYERS[la];
        var wpx = 16 * Ly.px;
        var dmax = D - (wpx + 50) / Ly.f;
        var gapMin = (wpx + 40) / Ly.f * L.gapMul;
        var d = game.random(0, gapMin * 0.6);
        while (d <= dmax) {
          var kind = rollKind(L.w);
          if (kind === 'sheep' && la !== 0) kind = 'spot';
          objs.push({ layer: la, kind: kind, d0: d, flip: game.random(0, 1) < 0.35, ph: game.random(0, 6) });
          if (kind === 'cow') n++;
          d += gapMin * game.random(1, 1.7);
        }
      }
      if (n >= L.min && n <= L.max) return { objs: objs, count: n, D: D };
    }
    // 予備: 数を範囲内へ寄せる
    var c = 0;
    for (var i = 0; i < objs.length; i++) {
      if (objs[i].kind === 'cow') { if (c >= L.max) objs[i].kind = 'spot'; else c++; }
    }
    for (var j = 0; j < objs.length && c < L.min; j++) if (objs[j].kind !== 'cow') { objs[j].kind = 'cow'; c++; }
    return { objs: objs, count: c, D: D };
  }

  function objX(o) {
    var Ly = LAYERS[o.layer];
    var w = kindW(o.kind) * Ly.px;
    return WIN_R + w / 2 + 12 - (dist - o.d0) * Ly.f;
  }

  function initGame() {
    leg = 0; phase = 'drive'; legT = 0; dist = 0; plan = makePlan(0); quizT = 0; cards = [0, 0, 0]; pick = -1;
    ansTimes = []; tunT = 0; tunSwap = false; cheerT = 0; answered = 0; cowsTotal = 0;
    timeLeft = TIME_LIMIT; ready = 0.8; hitStop = 0; finished = false; ok = false; done = false; endWait = 0;
    score = 0; warnBeep = 0; guideJoy = 0; paxJoy = [0, 0, 0]; introT = 1.2;
  }

  function startQuiz(live) {
    phase = 'quiz'; quizT = 0; pick = -1; warnBeep = 0;
    var n = plan.count;
    var near = game.random(0, 1) < 0.5 ? n - 1 : n + 1;
    var pool = [n - 2, n - 1, n + 1, n + 2].filter(function(v) { return v !== near && v >= 1; });
    var far = pool[Math.floor(game.random(0, pool.length - 0.01))];
    var vals = [n, near, far];
    for (var i = 2; i > 0; i--) { var j = Math.floor(game.random(0, i + 0.99)); var t = vals[i]; vals[i] = vals[j]; vals[j] = t; }
    cards = vals;
    if (live) game.audio.tone('G5', 0.12, { wave: 'triangle', volume: 0.08, slide: 120 });
  }

  // 答える — プレイもデモもここを通る
  function answer(idx, live) {
    if (phase !== 'quiz') return;
    pick = idx;
    if (idx >= 0 && cards[idx] === plan.count) {
      var t = quizT;
      answered++; cowsTotal += plan.count; ansTimes.push(t);
      score += 100 + Math.max(0, Math.round((QUIZ_LIMIT - t) * 40)) + plan.count * 10;
      paxJoy[idx] = 0.9; guideJoy = 0.9;
      if (live) {
        game.feedback.good(PAX_X[idx], CARD_Y - 70, { text: t < 1.3 ? 'PERFECT' : 'GOOD', color: C.good, count: 14 });
        game.audio.play('se_coin', 0.35);
        if (answered === 1) {
          game.audio.play('se_milestone', 0.5);
          game.fx.popup(answered + ' / ' + NEEDED, W / 2, WIN_T + 160, { color: C.gold, size: 72 });
        }
      }
      if (answered >= NEEDED) {
        phase = 'end';
        if (live) { finished = true; ok = true; hitStop = 0.45; score += Math.round(timeLeft * 20); }
      } else { phase = 'cheer'; cheerT = 0.45; }
    } else {
      phase = 'wrong';
      if (live) { finished = true; ok = false; hitStop = 0.5; game.audio.tone('C3', 0.25, { wave: 'sawtooth', volume: 0.08, slide: -60 }); }
    }
  }

  function stepPlay(dt, live) {
    if (guideJoy > 0) guideJoy -= dt;
    for (var p = 0; p < 3; p++) if (paxJoy[p] > 0) paxJoy[p] -= dt;
    if (introT > 0) introT -= dt;
    if (phase === 'drive') {
      var L = LEGS[leg];
      legT += dt;
      dist = distAt(L, Math.min(legT, L.T));
      if (legT >= L.T) startQuiz(live);
    } else if (phase === 'quiz') {
      quizT += dt;
      if (live && quizT > QUIZ_LIMIT - 0.7) {
        warnBeep -= dt;
        if (warnBeep <= 0) { game.audio.tone('A5', 0.05, { wave: 'square', volume: 0.05 }); warnBeep = 0.16; }
      }
      if (live && quizT >= QUIZ_LIMIT) answer(-1, true);
    } else if (phase === 'cheer') {
      cheerT -= dt;
      if (cheerT <= 0) { phase = 'tunnel'; tunT = 0; tunSwap = false; if (live) game.audio.play('se_jump', 0.3); }
    } else if (phase === 'tunnel') {
      tunT += dt;
      if (!tunSwap && tunT >= 0.45) { tunSwap = true; leg++; plan = makePlan(leg); legT = 0; dist = 0; }
      if (tunT >= 0.9) phase = 'drive';
    }
  }

  // ── 入力 ─────────────────────────────────────────────
  function paxAt(x, y) {
    if (y < H * 0.72) return -1;
    for (var i = 0; i < 3; i++) if (Math.abs(x - PAX_X[i]) < 165) return i;
    return -1;
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.5); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; demo.cyc = 0; music(); return; }
    if (finished || ready > 0) return;
    if (phase !== 'quiz') {
      // 走行中のタップは窓ガラスをこつんと鳴らすだけ(数は自分の頭で数える)
      game.audio.play('se_tap', 0.12);
      game.fx.burst(x, y, { color: C.white, count: 3, speed: 70 });
      return;
    }
    var i = paxAt(x, y);
    if (i < 0) { game.audio.play('se_tap', 0.15); game.fx.burst(x, y, { color: C.frameDark, count: 4, speed: 90 }); return; }
    answer(i, true);
  });

  // ── ATTRACT: 本物の stepPlay/answer。偶数周は茶牛を指でなぞって正解、奇数周は馬に気を取られて1つ違う数を選ぶ ──
  var demo = { t: 0, cyc: 0, gx: W * 0.3, gy: H * 0.62, press: false, hold: 0, fail: false, aim: -1 };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || demo.restart) {
      demo.restart = false; initGame(); ready = 0; introT = 0;
      demo.fail = demo.cyc % 2 === 1; demo.cyc++; demo.hold = 0; demo.aim = -1;
    }
    if (phase === 'wrong' || phase === 'cheer' || phase === 'end') {
      demo.hold += dt; demo.press = false;
      if (guideJoy > 0) guideJoy -= dt;
      for (var p = 0; p < 3; p++) if (paxJoy[p] > 0) paxJoy[p] -= dt;
      if (demo.hold > 1.3) demo.restart = true;
      return;
    }
    stepPlay(dt, false);
    var tx = W * 0.28, ty = H * 0.66;
    if (phase === 'drive') {
      var best = null, bd = 1e9;
      for (var i = 0; i < plan.objs.length; i++) {
        var o = plan.objs[i];
        var want = demo.fail && legT > 1.6 ? (o.kind === 'horse' || o.kind === 'cow') : o.kind === 'cow';
        if (!want) continue;
        var x = objX(o);
        if (x < WIN_L + 50 || x > WIN_R - 40) continue;
        var dd = Math.abs(x - W * 0.62);
        if (demo.fail && legT > 1.6 && o.kind === 'horse') dd -= 400;
        if (dd < bd) { bd = dd; best = o; }
      }
      if (best) {
        var Ly = LAYERS[best.layer];
        tx = objX(best); ty = Ly.gy - 10 * Ly.px * 0.5;
      }
      demo.press = false;
    } else if (phase === 'quiz') {
      var right = cards.indexOf(plan.count);
      var target = demo.fail ? (right + 1) % 3 : right;
      tx = PAX_X[target]; ty = CARD_Y;
      demo.press = quizT > 0.85;
      if (quizT > 1.05) answer(target, false);
    }
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 7);
    demo.gy += (ty - demo.gy) * Math.min(1, dt * 7);
  }

  // ── 描画 ─────────────────────────────────────────────
  function drawScenery(t) {
    game.draw.gradient(WIN_T - 20, 560, [[0, C.skyTop], [1, C.skyLow]]);
    // 雲と山(とても遠い = ほぼ動かない)
    for (var c = 0; c < 4; c++) {
      var cx = ((c * 330 - dist * 0.04) % 1320 + 1320) % 1320 - 120;
      var cy = 330 + (c % 2) * 50 + Math.sin(t * 0.5 + c) * 6;
      game.draw.circle(cx, cy, 46, C.white, 0.8); game.draw.circle(cx + 50, cy + 8, 36, C.white, 0.8); game.draw.circle(cx - 46, cy + 10, 32, C.white, 0.8);
    }
    for (var m = 0; m < 5; m++) {
      var mx = ((m * 300 - dist * 0.08) % 1500 + 1500) % 1500 - 200;
      for (var k = 0; k < 9; k++) {
        var hw = 160 - k * 17;
        game.draw.rect(mx - hw, 470 + k * 12, hw * 2, 13, k < 2 ? C.mtnSnow : C.mtn, 0.9);
      }
    }
    game.draw.rect(0, 560, W, 70, C.hill);
    game.draw.rect(0, 585, W, 70, C.farField);
    drawLayer(0, t);
    game.draw.rect(0, 560, W, 120, C.skyLow, LAYERS[0].haze);   // 霞: 遠くほど色が抜ける
    game.draw.gradient(650, 900, [[0, C.midField], [1, C.nearField]]);
    for (var s = 0; s < 10; s++) {
      var sx = ((s * 140 - dist * 0.6) % 1400 + 1400) % 1400 - 100;
      game.draw.rect(sx, 700 + (s % 3) * 50, 40, 6, C.grassDark, 0.35);
    }
    drawLayer(1, t);
    game.draw.rect(0, 650, W, 250, C.skyLow, LAYERS[1].haze);
    game.draw.rect(0, 900, W, 260, C.nearField);
    for (var g = 0; g < 14; g++) {
      var gx = ((g * 95 - dist * 1.1) % 1330 + 1330) % 1330 - 100;
      game.draw.rect(gx, 940 + (g % 4) * 45, 26, 8, C.grassDark, 0.5);
    }
    drawLayer(2, t);
    // いちばん手前: 柵の杭と白樺(速く流れて一瞬だけ視界を切る)
    var span = 300, off = (dist * 1.6) % span;
    for (var px = WIN_R + span - off; px > WIN_L - span; px -= span) {
      var idx = Math.round((dist * 1.6 + px) / span);
      if (idx % 5 === 0) {
        game.draw.rect(px - 14, 760, 28, 400, '#f0ece2');
        for (var b = 0; b < 5; b++) game.draw.rect(px - 14, 800 + b * 70, 16, 8, '#3a3a3a', 0.8);
        game.draw.circle(px, 740, 110, '#5f9a3a', 0.95); game.draw.circle(px - 60, 790, 70, '#6fae46', 0.95);
      } else {
        game.draw.rect(px - 9, 1040, 18, 120, '#8a6a48');
        game.draw.rect(px - 9, 1040, 18, 8, '#6a4a30');
      }
    }
    var off2 = (dist * 1.6) % 60;
    game.draw.rect(WIN_L - 40, 1078, WIN_R - WIN_L + 80, 6, '#8a6a48');
    for (var q = 0; q < 20; q++) game.draw.rect(WIN_L - 40 + q * 60 - off2, 1080, 30, 3, '#6a4a30', 0.6);
  }

  function drawLayer(li, t) {
    var Ly = LAYERS[li];
    for (var i = 0; i < plan.objs.length; i++) {
      var o = plan.objs[i];
      if (o.layer !== li) continue;
      var x = objX(o);
      var wpx = kindW(o.kind) * Ly.px;
      if (x - wpx / 2 > WIN_R + 20 || x + wpx / 2 < WIN_L - 20) continue;
      var art = KIND_ART[o.kind];
      var rows = art[0].length;
      var fr = Math.floor(t * 1.6 + o.ph) % 2 ? art[0] : art[1];
      var hl = 0;
      if ((phase === 'wrong' || (finished && !ok)) && o.kind === 'cow') hl = 1;
      ellipse(x, Ly.gy, wpx * 0.48, Math.max(4, Ly.px * 1.3), C.shadow, 0.32);
      if (hl) game.draw.circle(x, Ly.gy - rows * Ly.px / 2, wpx * 0.6, C.gold, 0.25 + 0.15 * Math.sin(t * 14));
      game.draw.sprite(fr, art[2], x, Ly.gy - rows * Ly.px / 2 + 2, Ly.px, { anchor: 'center', flipX: o.flip });
    }
  }

  function drawBus(t) {
    // 窓の外側を車体で覆う(窓から外の景色がはみ出さない)
    game.draw.rect(0, 0, W, WIN_T, C.body);
    game.draw.rect(0, 0, WIN_L, WIN_B, C.body);
    game.draw.rect(WIN_R, 0, W - WIN_R, WIN_B, C.body);
    game.draw.rect(0, WIN_B, W, H - WIN_B, C.wall);
    // 窓枠
    game.draw.rect(WIN_L - 14, WIN_T - 14, WIN_R - WIN_L + 28, 14, C.frame);
    game.draw.rect(WIN_L - 14, WIN_B, WIN_R - WIN_L + 28, 30, C.frame);
    game.draw.rect(WIN_L - 14, WIN_T - 14, 14, WIN_B - WIN_T + 30, C.frame);
    game.draw.rect(WIN_R, WIN_T - 14, 14, WIN_B - WIN_T + 30, C.frame);
    game.draw.rect(PILLAR - 12, WIN_T - 14, 24, WIN_B - WIN_T + 30, C.frame);
    game.draw.rect(PILLAR - 4, WIN_T, 8, WIN_B - WIN_T, C.frameDark);
    game.draw.rect(WIN_L, WIN_B + 26, WIN_R - WIN_L, 10, C.frameDark);
    // ガラスの反射
    game.draw.rect(WIN_L + 30, WIN_T + 20, 160, 10, C.white, 0.25);
    game.draw.rect(PILLAR + 30, WIN_T + 20, 120, 10, C.white, 0.25);
    // 網棚(天井)
    for (var r = 0; r < 12; r++) game.draw.rect(40 + r * 86, 200, 6, 30, C.frameDark);
    game.draw.rect(30, 226, W - 60, 8, C.frameDark);
    // 車内の床と座席の背
    game.draw.gradient(WIN_B + 40, H, [[0, C.wall], [1, '#d6c6aa']]);
    game.draw.rect(0, H * 0.93, W, H * 0.07, C.floor);
  }

  function drawGuide(t) {
    var gx = 150, gy = 1290;
    var talk = phase === 'quiz' || guideJoy > 0;
    var fr = talk && Math.floor(t * 5) % 2 ? GUIDE_B : GUIDE_A;
    var hop = guideJoy > 0 ? Math.abs(Math.sin(guideJoy * 10)) * 40 : 0;
    var sag = (finished && !ok && hitStop <= 0) ? 18 : 0;
    ellipse(gx, gy + 92, 60, 10, '#7a6a58', 0.35);
    game.draw.sprite(fr, GUIDE_PAL, gx, gy - hop + sag + Math.sin(t * 2.2) * 3, 13, { anchor: 'center' });
  }

  function drawQuizBubble(t) {
    // 質問の吹き出し: 茶牛の絵 + ?
    var bx = 600, by = 1265;
    var show = phase === 'quiz' || phase === 'wrong' || phase === 'cheer' || phase === 'end';
    if (!show) {
      // 走行中は「数えるもの」を小さく掲げておく
      if (phase === 'drive' || phase === 'tunnel') {
        var pulse = introT > 0 ? 1 + 0.25 * Math.abs(Math.sin(t * 9)) : 1;
        game.draw.circle(300, 1255, 66 * pulse, C.white, 0.9);
        game.draw.circle(300, 1255, 58 * pulse, C.gold, 0.25);
        game.draw.sprite(COW_A, COW_PAL, 300, 1255, Math.round(5 * pulse), { anchor: 'center' });
      }
      return;
    }
    game.draw.rect(bx - 300, by - 85, 600, 170, C.white);
    game.draw.circle(bx - 300, by, 85, C.white); game.draw.circle(bx + 300, by, 85, C.white);
    game.draw.rect(bx - 340, by + 60, 40, 40, C.white);
    game.draw.sprite(COW_A, COW_PAL, bx - 160, by, 9, { anchor: 'center' });
    txt('?', bx + 10, by, 110, C.red);
    if (phase === 'quiz') {
      var k = Math.max(0, 1 - quizT / QUIZ_LIMIT);
      var warn = quizT > QUIZ_LIMIT - 0.7 && Math.floor(t * 12) % 2 === 0;
      game.draw.rect(bx + 90, by + 40, 240, 18, '#e0d6c4');
      game.draw.rect(bx + 90, by + 40, 240 * k, 18, warn ? C.red : C.good);
    } else if (phase === 'wrong') {
      // 失敗の因果: 本当にいた茶牛の数だけ並べる
      for (var i = 0; i < plan.count; i++) game.draw.sprite(COW_A, COW_PAL, bx + 90 + (i % 4) * 66, by - 30 + Math.floor(i / 4) * 50, 3, { anchor: 'center' });
    }
  }

  function drawPassengers(t) {
    for (var i = 0; i < 3; i++) {
      var x = PAX_X[i];
      var joy = paxJoy[i] > 0 ? Math.abs(Math.sin(paxJoy[i] * 12)) * 30 : 0;
      // 座席の背
      game.draw.rect(x - 150, PAX_Y - 10, 300, 230, C.seat);
      game.draw.rect(x - 150, PAX_Y - 10, 300, 18, C.seatDark);
      game.draw.rect(x - 120, PAX_Y + 40, 240, 12, C.white, 0.5);
      // 頭
      game.draw.sprite(PAX[i], PAX_PAL[i], x, PAX_Y - 60 - joy + Math.sin(t * 2 + i) * 3, 13, { anchor: 'center' });
      var showCard = phase === 'quiz' || phase === 'wrong' || phase === 'cheer' || phase === 'end';
      if (!showCard) continue;
      var rise = phase === 'quiz' ? Math.min(1, quizT / 0.25) : 1;
      var cy = CARD_Y + (1 - rise) * 120 - joy;
      var isRight = cards[i] === plan.count;
      var sc = 1;
      if (phase === 'wrong' && i === pick && hitStop > 0) sc = 1.25;
      var bw = 190 * sc, bh = 130 * sc;
      game.draw.rect(x - 6, cy + 40, 12, 90, '#8a6a48');
      if (phase === 'wrong' && isRight) game.draw.rect(x - bw / 2 - 16, cy - bh / 2 - 16, bw + 32, bh + 32, C.good, 0.5 + 0.3 * Math.sin(t * 12));
      if (phase === 'wrong' && i === pick) game.draw.rect(x - bw / 2 - 12, cy - bh / 2 - 12, bw + 24, bh + 24, hitStop > 0 ? C.white : C.red, 0.9);
      if ((phase === 'cheer' || phase === 'end') && i === pick) game.draw.rect(x - bw / 2 - 14, cy - bh / 2 - 14, bw + 28, bh + 28, C.gold, 0.8);
      if (phase === 'quiz') game.draw.rect(x - bw / 2 - 8, cy - bh / 2 - 8, bw + 16, bh + 16, C.white, 0.35 + 0.3 * Math.sin(t * 7 + i));
      game.draw.rect(x - bw / 2, cy - bh / 2, bw, bh, C.white);
      game.draw.rect(x - bw / 2, cy - bh / 2, bw, 10, C.gold);
      txt(String(cards[i]), x, cy + 6, Math.round(86 * sc), C.ink);
    }
  }

  function drawTunnel(t) {
    if (phase !== 'tunnel') return;
    var a = tunT < 0.3 ? tunT / 0.3 : tunT < 0.6 ? 1 : Math.max(0, (0.9 - tunT) / 0.3);
    game.draw.rect(WIN_L, WIN_T, WIN_R - WIN_L, WIN_B - WIN_T, '#2a2622', a);
    for (var i = 0; i < 4; i++) {
      var lx = WIN_R - ((tunT * 2600 + i * 300) % (WIN_R - WIN_L + 200));
      if (lx > WIN_L && lx < WIN_R - 80) game.draw.rect(lx, WIN_T + 70, 80, 16, C.gold, a * 0.9);
    }
  }

  function drawHud(t) {
    // 路線図: 出発 → 停留所 → 終点。バスの絵が進む
    var x0 = 210, x1 = 560, x2 = 900, ly = 92;
    game.draw.rect(x0, ly - 5, x2 - x0, 10, C.frame);
    var prog;
    var fromX = leg === 0 ? x0 : x1, toX = leg === 0 ? x1 : x2;
    if (phase === 'drive') prog = fromX + (toX - fromX) * Math.min(1, dist / plan.D);
    else if (phase === 'tunnel') prog = x1;
    else prog = toX;
    game.draw.rect(x0, ly - 5, prog - x0, 10, C.gold);
    game.draw.circle(x0, ly, 16, C.white);
    game.draw.circle(x1, ly, 18, answered >= 1 ? C.gold : C.white);
    game.draw.circle(x2, ly, 24, answered >= 2 ? C.gold : C.white);
    game.draw.rect(x2 - 3, ly - 70, 6, 60, C.white); game.draw.rect(x2 + 3, ly - 70, 34, 22, C.gold);
    game.draw.rect(prog - 26, ly - 30, 52, 30, C.white); game.draw.rect(prog - 26, ly - 30, 52, 10, C.red);
    game.draw.circle(prog - 14, ly + 2, 7, C.ink); game.draw.circle(prog + 14, ly + 2, 7, C.ink);
    txt(answered + ' / ' + NEEDED, 100, ly, 46, C.white);
    // 残り時間
    var low = timeLeft < 4 && Math.floor(t * 6) % 2 === 0;
    game.draw.rect(160, 150, W - 320, 16, '#7a2a24');
    game.draw.rect(160, 150, (W - 320) * Math.max(0, timeLeft / TIME_LIMIT), 16, low ? C.gold : C.white);
  }

  function drawScene(t) {
    drawScenery(t);
    drawTunnel(t);
    drawBus(t);
    drawGuide(t);
    drawQuizBubble(t);
    drawPassengers(t);
  }

  function drawResult(t) {
    game.draw.rect(WIN_L + 40, WIN_T + 140, WIN_R - WIN_L - 80, 560, C.white, 0.88);
    txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, WIN_T + 230, 100, ok ? C.good : C.red);
    game.draw.sprite(COW_A, COW_PAL, W / 2 - 110, WIN_T + 350, 8, { anchor: 'center' });
    txt('x ' + cowsTotal, W / 2 + 70, WIN_T + 352, 64, C.brown);
    txt(answered + ' / ' + NEEDED, W / 2, WIN_T + 450, 54, C.ink);
    if (ok) {
      txt('SCORE ' + score, W / 2, WIN_T + 540, 56, C.ink);
      if (score > game.best) txt('NEW RECORD', W / 2, WIN_T + 625, 54, C.red);
      else txt('BEST ' + game.best, W / 2, WIN_T + 625, 42, C.ink);
    } else {
      txt('あと' + (NEEDED - answered) + '区間!', W / 2, WIN_T + 540, 56, C.red);
      txt('BEST ' + game.best, W / 2, WIN_T + 625, 42, C.ink);
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (plan === undefined) initGame();

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      game.draw.rect(0, 0, W, 240, C.body);
      txt(GAME_TITLE, W / 2, 86, 84, C.white);
      txt('HI-SCORE ' + game.best, W / 2, 170, 40, C.gold);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 46, C.red);
      else txt('INSERT COIN', W / 2, H * 0.965, 40, C.ink);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      drawResult(t);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.965, 42, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var avg = ansTimes.length ? Math.round(ansTimes.reduce(function(a, b) { return a + b; }, 0) / ansTimes.length * 100) / 100 : 0;
        var stats = { legs: answered, cows: cowsTotal, avgAnswer: avg };
        if (ok) { game.audio.play('se_success', 0.6); game.end.success(score, stats); }
        else { game.audio.play('se_failure', 0.6); game.end.failure(stats); }
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0) {
        if (ok) {
          game.feedback.good(W / 2, WIN_T + 300, { text: 'CLEAR', color: C.gold, count: 30 });
          game.fx.burst(PAX_X[0], PAX_Y, { color: C.gold, count: 16, speed: 500 });
          game.fx.burst(PAX_X[2], PAX_Y, { color: C.red, count: 16, speed: 500 });
        } else {
          var bx = pick >= 0 ? PAX_X[pick] : W / 2;
          game.feedback.bad(bx, CARD_Y - 40, { text: timeLeft <= 0 || pick < 0 ? 'TIME UP' : 'MISS' });
        }
        done = true; endWait = 1.0;
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) { game.audio.play('se_tap', 0.4); game.audio.tone('C5', 0.15, { wave: 'square', volume: 0.06 }); }
    } else if (!finished) {
      timeLeft -= dt;
      stepPlay(dt, true);
      if (!finished && timeLeft <= 0) { timeLeft = 0; pick = -1; phase = phase === 'quiz' ? 'wrong' : 'timeup'; finished = true; ok = false; hitStop = 0.45; }
    }

    drawScene(t);
    drawHud(t);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, WIN_T + 300, 110, C.red);
  });

  function music() {
    game.audio.melody([
      ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['F5', 0.5], ['A5', 0.5], ['G5', 1],
      ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 1], ['R', 1]
    ], { tempo: 126, wave: 'triangle', volume: 0.05, loop: true, bass: [['C3', 2], ['F3', 2], ['G3', 2], ['C3', 2]] });
  }

  game.onStart(function() {
    music();
    state = S.ATTRACT;
    initGame();
  });
})(game);
