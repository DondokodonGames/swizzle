// K-X-0013v2-spice-stall-scale-waltz.js
// 香辛料の天秤ワルツ — 三拍子のあいだ伸びていく矢印の拍で、浮き上がる側の皿に分銅を置いて、客の匙が香辛料を落とす天秤を水平に保ち続ける
// 操作: 画面の左半分=左の皿、右半分=右の皿に分銅を置く(下の真鍮の分銅ボタンと同じ側。押した瞬間で判定)。各小節(3拍子)では客の匙がどちらかの皿の上に来て、拍の頭に香辛料を落とす。そのぶん浮き上がる側の外に縦の矢印が出て、拍ごとに一段ずつ伸びる(金の段=匙が落とす拍、くぼんだ段=休みの拍)。金の段の拍の頭に矢印の側を押すと分銅で釣り合ってPERFECT/GOOD。押し漏らし・反対側・拍外れはMISSで天秤が一目盛り傾く(反対側は二目盛り)。休みの拍の頭に浮いている側を押すと一目盛り戻せる(NICE)。水平な時に休みの拍で押すとそちらへ傾く。傾きが二目盛りになると目盛り盤の赤が点滅し天秤がきしむ
// 終わり: 108BPMの三拍子・前奏1小節+9小節(30拍・約17秒・匙17杯)を、皿を台にぶつけずに量り切ればCLEAR(判定点+連続+水平で終えた小節のBONUS)。傾きが三目盛りになって皿が台に当たり香辛料がこぼれたらGAME OVER
// @mechanic: balance
// @theme: spice_market_scale_waltz
// 世界観: 夕方の香辛料市場の露店で、口ひげの香辛料商が、客が匙で次々と落とす香辛料の重みに合わせて三拍子で真鍮の分銅を置き、天秤を水平に保ちながら量り売りを続ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・量り終えた小節数・PERFECT/GOOD/MISS数・傾きを戻した回数・水平で終えた小節数・最大コンボ
// スタイル: SKEUOMORPH
// @art-direction: water
var STYLE = { bg: ['#2a170d', '#5a3420', '#8a5632'], main: ['#d9a441', '#b8442a', '#2f6a3a'], accent: ['#fff1c8', '#e8562e'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // SKEUOMORPH: 木目・フェルト・真鍮の質感。厚みは「上が明るく下が暗い」帯の重ね + 白いハイライト
  var C = {
    dark: STYLE.bg[0], wood: STYLE.bg[1], woodLite: STYLE.bg[2],
    brass: STYLE.main[0], spice: STYLE.main[1], felt: STYLE.main[2],
    cream: STYLE.accent[0], hot: STYLE.accent[1],
    brassDark: '#7a5418', brassLite: '#ffe08a', ink: '#1a0e06', white: '#ffffff', red: '#e83a2a', turmeric: '#f2b81c', green: '#6a9a3a'
  };

  var TITLE = 'SPICE SCALE';
  var BPM = 108;
  var SPB = 60 / BPM;              // 約0.556秒
  var BAR = 3 * SPB;               // 三拍子
  var BARS = 10;                   // 前奏1小節+9小節
  var TIME_LIMIT = 17;             // 30拍=16.7秒。放置でも READY 0.8 + 17 + 余韻 1.6 = 19.4秒以内に終わる(実際は約7秒で傾き切る)
  var LEAD = 0.06;
  var PERFECT_W = 0.05, GOOD_W = 0.12, NEAR_W = 0.24;
  var LIMIT = 3;                   // 三目盛りで皿が台に当たる
  var HIT_STOP = 0.32, FALL_STOP = 0.55;
  var PIV_X = 540, PIV_Y = 690, BL = 370, CHAIN = 300, COUNTER_Y = 1182, NOTCH = 7 * Math.PI / 180;
  var BTN_Y = 1680, BTN_R = 150;

  // 小節ごとの匙: [匙の側(-1=左の皿/1=右の皿), [1拍目,2拍目,3拍目]]
  var PAT = [null,
    [-1, [1, 0, 0]], [1, [1, 0, 0]], [-1, [1, 0, 1]], [-1, [0, 1, 0]], [1, [1, 1, 0]],
    [1, [1, 0, 1]], [-1, [1, 1, 1]], [1, [0, 1, 1]], [-1, [1, 1, 1]]];
  var DEMO_PAT = [[-1, [1, 0, 1]], [1, [0, 1, 0]]];

  // 伴奏(オリジナル): ズン・チャッ・チャッのワルツ。旋律は露店の夕方の節
  var MEL = [
    [['D5', 1], ['F5', 0.5], ['E5', 0.5], ['D5', 1]],
    [['C#5', 1], ['D5', 0.5], ['E5', 0.5], ['A4', 1]],
    [['D5', 1], ['F5', 0.5], ['G5', 0.5], ['A5', 1]],
    [['A#5', 1], ['A5', 0.5], ['G5', 0.5], ['F5', 1]],
    [['E5', 1], ['G5', 0.5], ['F5', 0.5], ['E5', 1]],
    [['D5', 1], ['C#5', 0.5], ['D5', 0.5], ['E5', 1]],
    [['F5', 1], ['E5', 0.5], ['D5', 0.5], ['C#5', 1]],
    [['D5', 1], ['A4', 0.5], ['D5', 0.5], ['F5', 1]],
    [['E5', 1], ['C#5', 0.5], ['E5', 0.5], ['A5', 1]],
    [['D5', 1.5], ['A5', 0.5], ['D6', 1]]
  ];
  var BASS = [['D2', 'A2', 'A2'], ['A1', 'E2', 'E2'], ['D2', 'A2', 'A2'], ['A#1', 'F2', 'F2'], ['C2', 'G2', 'G2'], ['D2', 'A2', 'A2'], ['A1', 'E2', 'E2'], ['D2', 'F2', 'A2'], ['A1', 'C#2', 'E2'], ['D2', 'A2', 'D3']];

  // ---- スプライト ----
  var MER_PAL = { k: '#2a1608', c: '#e8562e', e: '#a83218', s: '#d8986a', t: '#a8683e', m: '#3a2010', w: '#fff1c8', a: '#2f6a3a', g: '#1e4a26', y: '#d9a441' };
  var MER_A = [
    '....kkkkkk....',
    '...kcccccck...',
    '..kcceccecck..',
    '..kkkkkkkkkk..',
    '..ksssssssssk.',
    '..kskssssksk..',
    '..ksssttsssk..',
    '..kmmmmmmmmk..',
    '..ksmsssmssk..',
    '...kssssssk...',
    '.kkwwwwwwwwkk.',
    'kwwwaaaaaawwwk',
    'kwwwayyyyawwwk',
    'kwwwaaaaaawwwk',
    '.kkkaaaaaakkk.'
  ];
  var MER_B = MER_A.slice(0, 8).concat(['..ksmkkkmssk..', '...kskkkssk...']).concat(MER_A.slice(10));
  var MER_OOPS = MER_A.slice(0, 5).concat(['..kwkssswksk..', '..kkkstskkk...', '..kmmmmmmmmk..', '..kssmmmsssk..', '...kskkkssk...']).concat(MER_A.slice(10));
  var SCOOP_PAL = { k: '#2a1608', s: '#d8986a', t: '#a8683e', b: '#c8c8d0', d: '#7a7a88', w: '#ffffff' };
  var SCOOP = [
    '..kkk.......',
    '.ksssk......',
    '.ksssskkkkk.',
    '.ksstbbbbbbk',
    '..kkkbwbbbdk',
    '.....kbbbdk.',
    '......kkkk..'
  ];
  var SCOOP_TIP = [
    '..kkk.......',
    '.ksssk......',
    '.ksssskk....',
    '.ksstkbbk...',
    '..kkkbwbbk..',
    '.....kbbbbk.',
    '......kddbk.',
    '.......kkk..'
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, pat, nBars, beats, scoopTotal, endT, running, songT, beatN, schedBar, readyT, beatPulse;
  var tilt, ang, angV, heap, wts, stopT, stopFall, failSide, oopsT, merAct, judgeW, judgeT, judgeX, judgeY, pressL, pressR, grains;
  var score, perfects, goods, misses, nices, levelBars, barsDone, combo, maxCombo, over, won, outroT, prevBest, mile, lastBar;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    pat = demoMode ? DEMO_PAT : PAT;
    nBars = pat.length;
    beats = []; scoopTotal = 0;
    for (var b = 0; b < nBars; b++) {
      for (var i = 0; i < 3; i++) {
        var sc = pat[b] && pat[b][1][i] ? pat[b][0] : 0;
        beats.push({ k: b * 3 + i, bar: b, i: i, t: (b * 3 + i) * SPB, scoop: sc, res: '' });
        if (sc) scoopTotal++;
      }
    }
    endT = nBars * BAR;
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0;
    tilt = 0; ang = 0; angV = 0; heap = { '-1': 0, '1': 0 }; wts = { '-1': 0, '1': 0 };
    stopT = 0; stopFall = false; failSide = 0; oopsT = 0; merAct = 0;
    judgeW = ''; judgeT = 0; judgeX = PIV_X; judgeY = 900; pressL = 0; pressR = 0; grains = [];
    score = 0; perfects = 0; goods = 0; misses = 0; nices = 0; levelBars = 0; barsDone = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; mile = false; lastBar = -1;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= nBars) return;
    var bass = [];
    for (var j = 0; j < 3; j++) bass.push([BASS[b % BASS.length][j], 1]);
    game.audio.melody(MEL[b % MEL.length], { tempo: BPM, wave: 'triangle', volume: 0.1, bass: bass, bassWave: 'square', bassVolume: 0.06 });
  }

  // ---- 拍クロック(1本だけ・三拍子) ----
  function onBeat(k) {
    beatPulse = 1;
    if (k % 3 === 0) angV += 0.02;   // 1拍目で天秤がふわりと揺れる(ワルツの強拍)
    if (!demoMode && Math.abs(tilt) === LIMIT - 1 && !over) sfx(180, 0.12, { wave: 'sawtooth', volume: 0.05, slide: 40 });
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < nBars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
  }

  function panPos(side) {
    var c = Math.cos(ang), s = Math.sin(ang);
    return { x: PIV_X + side * BL * c, y: PIV_Y + side * BL * s + CHAIN };
  }
  function say(word, x, y) { judgeW = word; judgeT = 0.45; judgeX = x; judgeY = y; }

  function addHit(perfect, side) {
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    var pts = perfect ? 100 + combo * 8 : 50 + combo * 4;
    score += pts;
    merAct = 0.25;
    var p = panPos(side);
    say(perfect ? 'PERFECT' : 'GOOD', p.x, p.y - 130);
    if (!demoMode) game.feedback.good(p.x, p.y - 40, { text: '+' + pts, color: perfect ? C.brassLite : C.brass, count: perfect ? 12 : 7, volume: 0.45 });
    else game.fx.burst(p.x, p.y - 40, { color: C.brass, count: 8, speed: 260 });
    sfx(side < 0 ? 660 : 880, 0.08, { wave: 'triangle', volume: 0.08 });
    if (!demoMode && !mile && combo >= 8) {
      mile = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('8 COMBO', PIV_X, 820, { color: C.brassLite, size: 80 });
    }
  }

  function tiltBy(n, missSide, word) {
    tilt += n;
    angV += n * 0.05;
    misses++; combo = 0;
    var low = tilt === 0 ? (n > 0 ? 1 : -1) : (tilt > 0 ? 1 : -1);
    failSide = low;
    oopsT = 0.7;
    var p = panPos(missSide);
    say(word || 'MISS', p.x, p.y - 130);
    sfx(160, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -60 });
    if (Math.abs(tilt) >= LIMIT) {
      tilt = tilt > 0 ? LIMIT : -LIMIT;
      stopT = FALL_STOP; stopFall = true;
      if (!demoMode) game.audio.play('se_break', 0.45);
    } else {
      stopT = HIT_STOP; stopFall = false;
    }
  }

  // ---- 分銅を置く(実入力とデモで共通) ----
  function place(side) {
    if (!running || over || stopFall) return 'none';
    if (side < 0) pressL = 0.14; else pressR = 0.14;
    sfx(side < 0 ? 330 : 392, 0.12, { wave: 'triangle', volume: 0.085 });
    sfx(side < 0 ? 990 : 1176, 0.045, { wave: 'sine', volume: 0.035 });
    var k = Math.round(songT / SPB), off = songT - k * SPB;
    var bt = beats[k];
    if (!bt || k < 0) return 'free';
    if (bt.res) return 'free';
    if (Math.abs(off) > GOOD_W) {
      if (bt.scoop && Math.abs(off) <= NEAR_W) { bt.res = 'miss'; heap[bt.scoop]++; tiltBy(bt.scoop, side); return 'miss'; }
      return 'free';
    }
    if (bt.scoop) {
      if (side === -bt.scoop) {
        bt.res = 'ok'; heap[bt.scoop]++; wts[side]++;
        addHit(Math.abs(off) <= PERFECT_W, side);
        return 'ok';
      }
      bt.res = 'wrong'; heap[bt.scoop]++; wts[side]++;
      tiltBy(bt.scoop * 2, side);
      return 'miss';
    }
    // 休みの拍: 浮いている側に置けば一目盛り戻る
    bt.res = 'rest';
    wts[side]++;
    if (tilt !== 0 && side === -(tilt > 0 ? 1 : -1)) {
      tilt += side;
      angV += side * 0.04;
      nices++; combo++; if (combo > maxCombo) maxCombo = combo;
      score += 60;
      var p = panPos(side);
      say('NICE', p.x, p.y - 130);
      if (!demoMode) game.feedback.good(p.x, p.y - 40, { text: '+60', color: C.cream, count: 6, volume: 0.35 });
      else game.fx.burst(p.x, p.y - 40, { color: C.cream, count: 6, speed: 200 });
      return 'ok';
    }
    tiltBy(side, side);
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + levelBars * 40;
      game.audio.play('se_success', 0.55);
      game.fx.flash(C.brassLite, 0.18);
      for (var i = 0; i < 7; i++) game.fx.burst(game.random(160, 920), game.random(500, 1200), { color: i % 2 ? C.brassLite : C.spice, count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function onBarEnd(b) {
    if (b < 1 || demoMode) { heap = { '-1': 0, '1': 0 }; wts = { '-1': 0, '1': 0 }; return; }
    barsDone++;
    if (tilt === 0) {
      levelBars++;
      score += 80;
      if (levelBars === 4) {
        game.audio.play('se_powerup', 0.4);
        game.fx.popup('BONUS', PIV_X, 560, { color: C.cream, size: 72 });
      }
    }
    // 量り終えた香辛料を袋へ(皿を空にする)
    game.fx.burst(panPos(-1).x, panPos(-1).y - 30, { color: C.spice, count: 5, speed: 160 });
    game.fx.burst(panPos(1).x, panPos(1).y - 30, { color: C.turmeric, count: 5, speed: 160 });
    heap = { '-1': 0, '1': 0 }; wts = { '-1': 0, '1': 0 };
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 3.2);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (merAct > 0) merAct -= dt;
    if (pressL > 0) pressL -= dt;
    if (pressR > 0) pressR -= dt;
    // 天秤のばね(目盛りへ寄っていく)
    var target = tilt * NOTCH;
    angV += (target - ang) * 30 * dt;
    angV *= Math.max(0, 1 - 7 * dt);
    ang += angV * dt * 6;
    for (var g = grains.length - 1; g >= 0; g--) {
      var gr = grains[g];
      gr.t += dt; gr.vy += 1600 * dt; gr.y += gr.vy * dt;
      if (gr.t > 0.5) grains.splice(g, 1);
    }
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var fp = panPos(failSide || 1);
        if (!demoMode) game.feedback.bad(fp.x, fp.y, { text: null, shake: stopFall ? 16 : 8 });
        else { game.fx.shake(6, 0.15); game.fx.burst(fp.x, fp.y, { color: C.spice, count: 10, speed: 260 }); }
        if (stopFall) {
          if (!demoMode) finish(false);
          else { stopFall = false; tilt = 0; }
        }
      }
    }
    if (over) return;
    var cb = Math.max(0, Math.floor(songT / BAR));
    if (cb !== lastBar) { if (lastBar >= 0) onBarEnd(lastBar); lastBar = cb; }
    for (var i = 0; i < beats.length; i++) {
      var bt = beats[i];
      // 匙が落とす瞬間の粒
      if (bt.scoop && !bt.dropped && songT >= bt.t) {
        bt.dropped = true;
        var sp = panPos(bt.scoop);
        for (var n = 0; n < 8; n++) grains.push({ x: sp.x + game.random(-40, 40), y: sp.y - 210 + game.random(-10, 10), vy: game.random(100, 300), t: 0 });
      }
      if (bt.scoop && !bt.res && songT > bt.t + GOOD_W && !stopFall) {
        bt.res = 'late'; heap[bt.scoop]++;
        tiltBy(bt.scoop, -bt.scoop);
      }
    }
    if (!demoMode && songT >= endT + 0.1 && stopT <= 0) finish(true);
    if (!demoMode && songT > TIME_LIMIT + 0.6) finish(Math.abs(tilt) < LIMIT);
  }

  // ---- 描画(質感) ----
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(a, b, u) {
    var A = hex(a), B = hex(b), r = [];
    for (var i = 0; i < 3; i++) { var v = Math.round(A[i] + (B[i] - A[i]) * u).toString(16); r.push(v.length < 2 ? '0' + v : v); }
    return '#' + r.join('');
  }
  function bandRect(x, y, w, h, top, bot, n) {
    var bh = h / n;
    for (var i = 0; i < n; i++) game.draw.rect(x, y + i * bh, w, bh + 1, mix(top, bot, i / (n - 1)));
  }
  function glossCircle(x, y, r, top, bot) {
    for (var i = 0; i < 8; i++) {
      var u = i / 7;
      game.draw.circle(x, y + u * r * 0.15, r * (1 - u * 0.12), mix(bot, top, u));
    }
    game.draw.circle(x - r * 0.25, y - r * 0.4, r * 0.38, C.white, 0.35);
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x, y + Math.max(3, sz * 0.06), { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y - 2, { size: sz, color: C.white, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawStall() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.dark], [0.45, C.wood], [1, C.dark]]);
    // 日よけの布(縞+影+波形の裾)
    for (var i = 0; i < 12; i++) bandRect(i * 90, 232, 90, 100, i % 2 ? '#f6e6c0' : '#d8462a', i % 2 ? '#c8b088' : '#8a2416', 5);
    for (var j = 0; j < 12; j++) game.draw.circle(j * 90 + 45, 332, 45, j % 2 ? '#c8b088' : '#8a2416');
    game.draw.rect(0, 232, W, 6, C.white, 0.25);
    // 奥の棚の香辛料の袋(麻の質感)
    var cols = [C.spice, C.turmeric, C.green, '#8a4a22', C.hot, '#c89a3a'];
    for (var k = 0; k < 6; k++) {
      var sx = 90 + k * 180, sy = 470 + Math.sin(t * 0.8 + k) * 2;
      game.draw.circle(sx, sy + 40, 82, '#5a3a1a');
      game.draw.circle(sx, sy + 34, 78, '#b08a5a');
      game.draw.circle(sx + 18, sy + 50, 60, '#8a6a42');
      for (var l = 0; l < 4; l++) game.draw.line(sx - 60, sy + 10 + l * 22, sx + 60, sy + 14 + l * 22, '#7a5a32', 2);
      game.draw.circle(sx, sy - 6, 56, mix(cols[k], '#000000', 0.25));
      game.draw.circle(sx - 8, sy - 14, 46, cols[k]);
      game.draw.circle(sx - 22, sy - 28, 14, C.white, 0.25);
      for (var grain = 0; grain < 14; grain++) {
        var gx = sx - 43 + grain * 27 % 66;
        var gy = sy - 39 + grain * 19 % 54;
        game.draw.circle(gx, gy, 2 + grain % 4, mix(cols[k], '#ffffff', 0.3), 0.65);
      }
      game.draw.line(sx - 51, sy + 39, sx + 46, sy + 43, '#d3b387', 4);
      game.draw.rect(sx - 33, sy + 45, 65, 24, '#cdb08a');
    }
    game.draw.rect(0, 560, W, 26, '#3a2010');
    bandRect(0, 560, W, 20, '#8a5632', '#4a2a14', 4);
    // 吊るした灯(暖かい光)
    for (var m = 0; m < 3; m++) {
      var lx = 180 + m * 360, glow = 0.12 + 0.05 * Math.sin(t * 3 + m);
      game.draw.line(lx, 332, lx, 380, '#3a2010', 4);
      game.draw.circle(lx, 400, 70, C.brassLite, glow);
      glossCircle(lx, 400, 22, C.brassLite, C.brassDark);
    }
  }

  function drawMerchant() {
    var t = game.time.elapsed;
    var sway = Math.sin((songT / BAR) * Math.PI * 2) * 6;
    var bob = stopT > 0 ? 0 : beatPulse * 6;
    var art = oopsT > 0 ? MER_OOPS : (merAct > 0 ? MER_B : MER_A);
    game.draw.sprite(art, MER_PAL, PIV_X + sway, 585 - bob + Math.sin(t * 2) * 2, 13, { anchor: 'center' });
  }

  function drawScale() {
    var t = game.time.elapsed;
    // 台(木目)
    bandRect(0, COUNTER_Y, W, 258, '#9a6a3e', '#4a2a14', 10);
    for (var g = 0; g < 9; g++) game.draw.line(0, COUNTER_Y + 30 + g * 26 + Math.sin(g) * 6, W, COUNTER_Y + 36 + g * 26 + Math.cos(g) * 6, '#3a1e0c', 2);
    game.draw.rect(0, COUNTER_Y, W, 6, C.cream, 0.35);
    // フェルトの敷物
    bandRect(260, COUNTER_Y + 4, 560, 70, '#3f8a4c', '#1e4a26', 6);
    for (var f = 0; f < 40; f++) game.draw.rect(270 + (f * 53) % 540, COUNTER_Y + 12 + (f * 17) % 56, 3, 3, '#5aa866', 0.6);
    // 台に当たる危険の警告(二目盛りで点滅)
    if (Math.abs(tilt) >= LIMIT - 1 && Math.floor(t * 8) % 2 === 0) {
      var ws = tilt > 0 ? 1 : -1;
      game.draw.rect(PIV_X + ws * BL - 170, COUNTER_Y - 4, 340, 14, C.red, 0.85);
    }
    // 支柱
    bandRect(PIV_X - 26, PIV_Y, 52, COUNTER_Y - PIV_Y, C.brassLite, C.brassDark, 12);
    game.draw.rect(PIV_X - 26, PIV_Y, 10, COUNTER_Y - PIV_Y, C.white, 0.25);
    bandRect(PIV_X - 120, COUNTER_Y - 30, 240, 34, C.brassLite, C.brassDark, 5);
    // 竿
    var c = Math.cos(ang), s = Math.sin(ang);
    var lx = PIV_X - BL * c, ly = PIV_Y - BL * s, rx = PIV_X + BL * c, ry = PIV_Y + BL * s;
    game.draw.line(lx, ly + 6, rx, ry + 6, C.ink, 30);
    game.draw.line(lx, ly, rx, ry, C.brassDark, 26);
    game.draw.line(lx, ly - 4, rx, ry - 4, C.brass, 16);
    game.draw.line(lx, ly - 8, rx, ry - 8, C.brassLite, 5);
    glossCircle(PIV_X, PIV_Y, 30, C.brassLite, C.brassDark);
    // 皿と鎖
    for (var side = -1; side <= 1; side += 2) {
      var ex = side < 0 ? lx : rx, ey = side < 0 ? ly : ry;
      var p = panPos(side);
      var failing = stopT > 0 && failSide === side;
      for (var q = 0; q < 3; q += 2) {
        var tx = p.x + (q - 1) * 120;
        for (var z = 0; z <= 12; z++) {
          var u = z / 12;
          game.draw.circle(ex + (tx - ex) * u, ey + (p.y - ey) * u, 5, z % 2 ? C.brass : C.brassDark);
        }
      }
      var pw = failing ? 165 : 140;
      for (var bnd = 0; bnd < 9; bnd++) {
        var uu = bnd / 8, ww = pw * Math.sqrt(Math.max(0, 1 - uu * uu));
        game.draw.rect(p.x - ww, p.y + bnd * 6, ww * 2, 7, failing ? C.white : mix(C.brassLite, C.brassDark, uu));
      }
      game.draw.rect(p.x - pw - 6, p.y - 8, pw * 2 + 12, 12, failing ? C.white : C.brass);
      game.draw.rect(p.x - pw, p.y - 8, pw * 2, 4, C.white, 0.5);
      // 香辛料の山
      var hn = heap[side];
      if (hn > 0) {
        var hr = 30 + hn * 14;
        game.draw.circle(p.x + 10 * side, p.y - 6, hr, mix(side < 0 ? C.spice : C.turmeric, '#000000', 0.3));
        game.draw.circle(p.x + 6 * side - 6, p.y - 12, hr * 0.8, side < 0 ? C.spice : C.turmeric);
        game.draw.rect(p.x - pw, p.y - 4, pw * 2, 14, C.brass);
      }
      // 分銅
      for (var wi = 0; wi < Math.min(4, wts[side]); wi++) {
        var wx = p.x - side * (70 - wi * 34), wy = p.y - 30;
        bandRect(wx - 16, wy - 26, 32, 34, C.brassLite, C.brassDark, 4);
        game.draw.rect(wx - 6, wy - 36, 12, 12, C.brassDark);
      }
    }
    // 目盛り盤
    var dx = PIV_X, dy = 1010;
    game.draw.circle(dx, dy, 112, C.brassDark);
    game.draw.circle(dx, dy, 104, C.cream);
    game.draw.circle(dx + 10, dy + 10, 92, '#efe0b4');
    for (var n = -3; n <= 3; n++) {
      var na = -Math.PI / 2 + n * 0.42;
      var hot = Math.abs(n) === 3 || (Math.abs(n) === 2 && Math.abs(tilt) >= 2 && Math.floor(t * 8) % 2 === 0);
      game.draw.line(dx + Math.cos(na) * 70, dy + Math.sin(na) * 70, dx + Math.cos(na) * 98, dy + Math.sin(na) * 98, Math.abs(n) >= 2 && hot ? C.red : '#5a3a1a', n === 0 ? 8 : 5);
    }
    var nd = -Math.PI / 2 + (ang / NOTCH) * 0.42;
    game.draw.line(dx, dy, dx + Math.cos(nd) * 92, dy + Math.sin(nd) * 92, C.red, 7);
    glossCircle(dx, dy, 14, C.brassLite, C.brassDark);
  }

  // 客の匙と、伸びていく矢印(浮き上がる側)
  function drawPours() {
    var t = game.time.elapsed;
    var drawnSide = {};
    for (var b = 0; b < nBars; b++) {
      var pb = pat[b];
      if (!pb) continue;
      var t0 = b * BAR, from = t0 - SPB, to = t0 + BAR;
      if (songT < from || songT > to || !running) continue;
      var side = pb[0], aSide = -side, preview = songT < t0;
      // 匙(重くなる側の皿の上)
      var sp = panPos(side);
      var tipping = false;
      for (var i = 0; i < 3; i++) { var bt = beats[b * 3 + i]; if (bt.scoop && songT >= bt.t && songT < bt.t + 0.2) tipping = true; }
      var sx = sp.x + (side < 0 ? 10 : -10), sy = sp.y - 250 + (preview ? (1 - (songT - from) / SPB) * -60 : 0);
      if (!preview || Math.floor(t * 10) % 2 === 0) game.draw.sprite(tipping ? SCOOP_TIP : SCOOP, SCOOP_PAL, sx, sy, 10, { anchor: 'center', flipX: side > 0 });
      // 矢印
      var key = String(aSide), inset = drawnSide[key] ? 1 : 0;
      drawnSide[key] = true;
      var ap = panPos(aSide);
      var ax = ap.x - aSide * inset * 72, scl = inset ? 0.7 : 1, base = ap.y - 30;
      for (var s = 0; s < 3; s++) {
        var bt2 = beats[b * 3 + s];
        var y0 = base - s * 64 * scl, hh = 54 * scl, ww = 60 * scl;
        var reached = !preview && songT >= bt2.t - 0.02;
        var filled = !!bt2.scoop;
        game.draw.rect(ax - ww / 2 - 5, y0 - hh - 5, ww + 10, hh + 10, C.ink, 0.7);
        if (filled) {
          if (reached) bandRect(ax - ww / 2, y0 - hh, ww, hh, '#fff2a0', C.brass, 4);
          else bandRect(ax - ww / 2, y0 - hh, ww, hh, mix(C.brass, '#000000', 0.35), mix(C.brass, '#000000', 0.55), 3);
          game.draw.rect(ax - ww / 2, y0 - hh, ww, 6, C.white, reached ? 0.6 : 0.2);
        } else {
          bandRect(ax - ww / 2, y0 - hh, ww, hh, '#2a170d', reached ? '#6a4a2a' : '#3a2416', 3);
        }
        if (!preview && Math.abs(songT - bt2.t) < 0.12) game.draw.rect(ax - ww / 2 - 10, y0 - hh - 10, ww + 20, hh + 20, C.cream, 0.35);
      }
      // 矢じり(段の上、拍が進むほど上に伸びる)
      var prog = preview ? 0 : Math.min(1, (songT - t0) / (BAR - SPB * 0.3));
      var topY = base - 2 * 64 * scl - 54 * scl - 8 - prog * 24;
      for (var r = 0; r < 10; r++) {
        var rw = (r + 1) * 6 * scl;
        game.draw.rect(ax - rw, topY - 50 * scl + r * 5 * scl, rw * 2, 5 * scl + 1, preview ? '#5a3a1a' : C.hot);
      }
    }
  }

  function drawButtons() {
    var t = game.time.elapsed;
    bandRect(0, 1440, W, H - 1440, '#4a2a14', '#1e1008', 8);
    game.draw.rect(0, 1440, W, 6, C.cream, 0.3);
    var beat = Math.round(songT / SPB);
    var target = running ? beats[beat] : null;
    var suggested = target && !target.res && target.scoop && Math.abs(songT - beat * SPB) <= GOOD_W;
    for (var side = -1; side <= 1; side += 2) {
      var bx = side < 0 ? 270 : 810, pr = side < 0 ? pressL > 0 : pressR > 0;
      var by = BTN_Y + (pr ? 8 : 0);
      var raised = tilt !== 0 && side === -(tilt > 0 ? 1 : -1);
      game.draw.circle(bx, BTN_Y + 18, BTN_R + 6, '#120804');
      if (raised || (suggested && side === -target.scoop)) game.draw.circle(bx, by, BTN_R + 16 + Math.sin(t * 10) * 4, C.cream, 0.55);
      glossCircle(bx, by, BTN_R, pr ? C.brass : C.brassLite, C.brassDark);
      // 刻印の分銅
      bandRect(bx - 50, by - 20, 100, 70, '#6a4a14', '#3a2408', 4);
      game.draw.rect(bx - 22, by - 46, 44, 26, '#3a2408');
      game.draw.rect(bx - 50, by - 20, 100, 6, C.brassLite, 0.6);
    }
    if (state === S.PLAYING && !over) {
      var cue = suggested ? (target.scoop > 0 ? '今！ 左の皿に分銅' : '今！ 右の皿に分銅') : '浮く側の皿に分銅を置く';
      txt(cue, W / 2, H - 53, 43, suggested ? C.brassLite : C.cream);
    }
    // 三拍子の灯(1拍目は大きい)
    for (var i = 0; i < 3; i++) {
      var lx = 540, ly = 1560 + i * 110, on = running && beatN >= 0 && beatN % 3 === i;
      var lr = i === 0 ? 40 : 28;
      game.draw.circle(lx, ly, lr + 6, '#120804');
      glossCircle(lx, ly, lr, on ? '#fff2a0' : '#7a5a32', on ? C.hot : '#3a2416');
    }
  }

  function drawGrains() {
    for (var g = 0; g < grains.length; g++) game.draw.rect(grains[g].x, grains[g].y, 8, 8, g % 2 ? C.spice : C.turmeric);
  }

  function drawHud(showPlay) {
    bandRect(0, 0, W, 230, '#5a3420', '#2a170d', 6);
    game.draw.rect(0, 224, W, 6, C.brass);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 84, 52, C.cream, 'left');
    txt('BEST ' + prevBest, 40, 150, 34, C.brassLite, 'left');
    txt(barsDone + ' / ' + (nBars - 1), W - 40, 84, 50, C.brassLite, 'right');
    // 傾きの目盛り(左右3つずつ)
    for (var n = -3; n <= 3; n++) {
      if (n === 0) continue;
      var mx = W - 220 + n * 26, lit = (n < 0 && tilt <= n) || (n > 0 && tilt >= n);
      game.draw.circle(mx, 150, 11, '#120804');
      game.draw.circle(mx, 150, 8, lit ? C.red : C.brassDark);
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 206, 34, C.brassLite);
  }

  function drawScene() {
    drawStall();
    drawMerchant();
    drawScale();
    drawPours();
    drawGrains();
    drawButtons();
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, judgeW === 'MISS' ? 64 : 56, judgeW === 'MISS' ? C.red : (judgeW === 'NICE' ? C.cream : C.brassLite));
  }

  function scanlines() { for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.06); }

  // ---- ATTRACT: 浮く側に分銅→1杯見逃して傾く→休みの拍で戻す→次の小節も釣り合わせる ----
  var DEMO_LEN = 2 * BAR + 0.9;
  var DEMO_PLAN = [[0, 1], [3, 1], [4, -1]];   // [拍番号, 置く側]。2拍目(拍番号2)はわざと見逃す
  var demo = { t: 0, gx: 270, gy: BTN_Y, press: 0, next: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.next = 0; demo.press = 0; }
    var pl = DEMO_PLAN[demo.next];
    if (pl) {
      var tx = pl[1] < 0 ? 270 : 810;
      demo.gx += (tx - demo.gx) * Math.min(1, dt * 8);
      demo.gy += (BTN_Y + 20 - demo.gy) * Math.min(1, dt * 8);
      if (songT >= pl[0] * SPB) { place(pl[1]); demo.press = 0.16; demo.next++; }
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 232) return;
    var side = x < W / 2 ? -1 : 1;
    var r = place(side);
    if (r === 'free') game.fx.burst(x, y, { color: C.brass, count: 3, speed: 80 });
    else if (r === 'none') game.audio.play('se_tap', 0.12);
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      drawHud(false);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      var ly = 96 + Math.sin(t * 3) * 5;
      txt(TITLE, W / 2, ly, 100, C.brassLite);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 188, 38, C.cream);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 46, C.brassLite);
      else txt('TAP TO START', W / 2, H * 0.975, 42, C.cream);
      scanlines();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(64, H * 0.2 - 14, W - 128, H * 0.47 + 28, '#120804', 0.9);
      bandRect(76, H * 0.2 - 2, W - 152, H * 0.47 + 4, '#6a4224', '#2a170d', 10);
      game.draw.rect(76, H * 0.2 - 2, W - 152, 6, C.brassLite, 0.6);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 104, won ? C.brassLite : C.red);
      txt('SCORE ' + score, W / 2, H * 0.33, 62, C.cream);
      txt(barsDone + ' / ' + (nBars - 1), W / 2, H * 0.385, 56, C.brassLite);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.435, 36, C.cream);
      txt('NICE ' + nices + '   ' + levelBars + ' / ' + (nBars - 1) + '   ' + maxCombo + ' COMBO', W / 2, H * 0.48, 38, C.cream);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.54, 62, Math.floor(t * 6) % 2 ? C.brassLite : C.white);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 46, C.brassLite);
      if (!won) txt('あと' + Math.max(1, (nBars - 1) - barsDone) + '小節', W / 2, H * 0.6, 56, C.cream);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.cream);
      scanlines();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, bars: barsDone, totalBars: nBars - 1, perfect: perfects, good: goods, misses: misses, recovered: nices, levelBars: levelBars, maxCombo: maxCombo, finalTilt: tilt };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.05; beatN = -1; schedBar = 0; lastBar = -1; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 960, 120, C.brassLite);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 960, 104, won ? C.brassLite : C.red);
    scanlines();
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
