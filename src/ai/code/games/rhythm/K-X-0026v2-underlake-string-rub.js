// K-X-0026v2-underlake-string-rub.js
// 地底湖のこすり弦 — 跳ねる拍(長・短)で落ちる滴に合わせて湖面に張った一本弦を指で上下にまたぎ、拍に乗ってまたいだ瞬間だけ弦が鳴って洞窟にこだまする
// 操作: 画面下の横一文字の弦(判定線)を指で上下にこすり続ける。上から下へまたぐ瞬間を大きい滴が弦に落ちる拍の頭に、下から上へまたぐ瞬間を小さい滴が落ちる跳ねた裏(拍の2/3)に合わせる(下で長く・上で短く)。またいだ瞬間ごとに拍からのずれでPERFECT/GOOD/MISS。乗った往復だけ弦が鳴ってこだまが返り、天井の水晶が灯る。拍を外したまたぎはこもった音でMISS(灯りが減る)。まっすぐな8分でこすると上へのまたぎが早すぎてMISSになる。弦のそばで指を止めても何も起きない(またいだ瞬間だけが判定)
// 終わり: 6小節(100BPM・約14秒)弾き終えた時、天井の水晶10個がすべて灯っていればCLEAR(判定点×連続+水晶ボーナス)。灯りきらなければGAME OVER
// @mechanic: rub
// @theme: underground_lake_string_echo
// 世界観: 地底湖のほとりで、旅の楽師が湖面に張った一本弦を跳ねる拍でこすり、拍に乗った音だけを洞窟の天井へこだまさせて水晶を灯していく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・灯した水晶の数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: 1BIT INK
// @art-direction: water

(function(game) {
  var STYLE = { bg: ['#f3efe4', '#e6e1d2'], main: ['#161513', '#f3efe4', '#000000'], accent: ['#ffffff', '#2b2925'] };
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 1BIT INK: 紙の白と墨の黒の2値だけ。中間の濃さは市松ディザで作り、線の太さで遠さと強さを語る
  var INK = STYLE.main[0], PAPER = STYLE.main[1];

  var GAME_TITLE = 'CAVE ECHO';
  var BPM = 100;
  var SPB = 60 / BPM;
  var SWING = 2 / 3;              // 跳ねた裏(拍の2/3)
  var TOTAL_BEATS = 24;           // 6小節
  var TIME_LIMIT = 15;
  var PERFECT_W = 0.045, GOOD_W = 0.08;   // まっすぐな8分の上またぎは0.1秒早くMISS
  var CRYSTALS = 10, PTS_PER = 3;
  var FALL = 2 * SPB;             // 滴は2拍かけて弦へ落ちる
  var LEAD = 0.06;
  var ARM = 30, DEPTH = 150;
  var COUNT_IN = 0.8;

  var STRING_Y = Math.round(H * 0.79);
  var DROP_TOP = 600;
  var DX_DOWN = 380, DX_UP = 700;
  var CEIL_Y = 400;

  // 弦の旋律(オリジナル・Aマイナー)。またぎ1回で1音
  var TUNE = ['A4', 'C5', 'E5', 'C5', 'D5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'A4'];
  var BARS = [
    { r: 'A2', f: 'E2', t: 'C5' }, { r: 'F2', f: 'C3', t: 'A4' }, { r: 'G2', f: 'D3', t: 'B4' },
    { r: 'E2', f: 'B2', t: 'G#4' }, { r: 'A2', f: 'E2', t: 'C5' }, { r: 'D3', f: 'A2', t: 'F4' }
  ];

  // ---- スプライト(墨1色。顔だけ紙を抜く) ----
  var MUS_UP = [
    '.....KK.....', '....KKKK....', '.KKKKKKKKKK.', '...KWWWWK...', '...KWKWKK...', '...KWWWWK...',
    '....KKKK...K', '..KKKKKKKKK.', '.KKKKKKKK...', '.KKKKKKKK...', '.KKKKKKKK...', 'KKKKKKKKKK..', 'KKKK..KKKKK.'
  ];
  var MUS_DN = [
    '.....KK.....', '....KKKK....', '.KKKKKKKKKK.', '...KWWWWK...', '...KWKWKK...', '...KWWWWK...',
    '....KKKK....', '..KKKKKKK...', '.KKKKKKKKK..', '.KKKKKKKKKK.', '.KKKKKKKK.KK', 'KKKKKKKKKK..', 'KKKK..KKKKK.'
  ];
  var LANTERN = ['..K..', '.KKK.', 'KWWWK', 'KWKWK', 'KWWWK', 'KKKKK'];
  var PAL = { K: INK, W: PAPER };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, beatN, schedBar, hitStop, hsCool, pendingBad, endSent;
  var used, points, lit, score, perfects, goods, misses, combo, maxCombo, over, won, outroT, prevBest;
  var judgeW, judgeT, vib, flashT, nod, arcs, ripples, echoes, sparkT, sparkI, halfShown;
  var fin = { down: false, x: 540, y: 0, t: 0, armA: false, armB: false };

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = true;
    songT = demoMode ? -SPB : -COUNT_IN;
    beatN = Math.floor(songT / SPB);
    schedBar = 0;
    hitStop = 0; hsCool = 0; pendingBad = null; endSent = false;
    used = {}; points = 0; lit = 0; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best;
    judgeW = ''; judgeT = 0; vib = 0; flashT = 0; nod = 0;
    arcs = []; ripples = []; echoes = []; sparkT = 0; sparkI = -1; halfShown = false;
    fin.down = false;
  }

  function sfx(f, d, wave, vol, slide) {
    if (demoMode) return;
    game.audio.tone(f, d, { wave: wave, volume: vol, slide: slide || 0 });
  }

  // 伴奏: ベースは拍の頭(長)、高い刻みは跳ねた裏(短)
  function playBar(n) {
    if (demoMode || n >= BARS.length) return;
    var c = BARS[n], mel = [], bass = [];
    for (var i = 0; i < 4; i++) {
      mel.push(['R', SWING]); mel.push([c.t, 1 - SWING]);
      bass.push([i % 2 ? c.f : c.r, SWING]); bass.push(['R', 1 - SWING]);
    }
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.025, bass: bass, bassWave: 'triangle', bassVolume: 0.11 });
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(b) {
    nod = 1;
    if (b === -1) sfx(880, 0.05, 'square', 0.05);
  }

  function tick(dt) {
    if (hsCool > 0) hsCool -= dt;
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0 && pendingBad) {
        var pb = pendingBad; pendingBad = null;
        game.feedback.bad(pb.x, pb.y, { text: 'MISS', color: INK, flashColor: '#000000', shake: 8, volume: demoMode ? 0 : 0.6 });
      }
      return;
    }
    if (judgeT > 0) judgeT -= dt;
    if (vib > 0) vib = Math.max(0, vib - dt * 2.2);
    if (sparkT > 0) sparkT -= dt;
    for (var a = arcs.length - 1; a >= 0; a--) { arcs[a].age += dt; if (arcs[a].age > 0.9) arcs.splice(a, 1); }
    for (var r = ripples.length - 1; r >= 0; r--) { ripples[r].age += dt; if (ripples[r].age > 0.8) ripples.splice(r, 1); }
    if (!running) return;
    songT += dt;
    while (schedBar < TOTAL_BEATS / 4 && songT >= schedBar * 4 * SPB - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) {
      beatN++; onBeat(beatN);
      if (beatN >= 0 && beatN < TOTAL_BEATS) ripples.push({ x: DX_DOWN, age: 0 });
    }
    if (beatN >= 0 && songT >= (beatN + SWING) * SPB && songT - dt < (beatN + SWING) * SPB && beatN < TOTAL_BEATS) ripples.push({ x: DX_UP, age: 0 });
    for (var e = echoes.length - 1; e >= 0; e--) {
      if (songT >= echoes[e].t) { sfx(echoes[e].f, 0.35, 'triangle', echoes[e].v); echoes.splice(e, 1); }
    }
    if (songT >= TOTAL_BEATS * SPB + GOOD_W + 0.05) {
      running = false;
      if (!demoMode) finish(lit >= CRYSTALS);
    }
    if (!demoMode && !over && songT > TIME_LIMIT) finish(lit >= CRYSTALS);
  }

  function showJudge(w) { judgeW = w; judgeT = 0.45; }

  function updateLit() {
    var n = Math.min(CRYSTALS, Math.floor(points / PTS_PER));
    if (n > lit) {
      sparkT = 0.5; sparkI = n - 1;
      sfx(n === CRYSTALS ? 'A6' : 'E6', 0.12, 'square', 0.04);
      if (!demoMode && n >= CRYSTALS / 2 && !halfShown) {
        halfShown = true;
        game.audio.play('se_milestone', 0.4);
        game.fx.popup('NICE', W / 2, 760, { color: INK, size: 70 });
      }
      if (!demoMode && n === CRYSTALS) {
        game.audio.play('se_powerup', 0.4);
        game.fx.popup(CRYSTALS + ' / ' + CRYSTALS, W / 2, 860, { color: INK, size: 64 });
      }
    }
    lit = n;
  }

  // またいだ瞬間を1回の打鍵として判定する。d=1 上→下(拍の頭) / d=-1 下→上(跳ねた裏)
  function stroke(d, T, x) {
    var off0 = d > 0 ? 0 : SWING;
    var k = Math.round(T / SPB - off0);
    if (k < 0 || k >= TOTAL_BEATS) return 'none';
    var off = T - (k + off0) * SPB, a = Math.abs(off);
    var key = k * 2 + (d > 0 ? 0 : 1);
    var w = a <= PERFECT_W ? 'PERFECT' : (a <= GOOD_W ? 'GOOD' : 'MISS');
    if (w !== 'MISS' && used[key]) w = 'MISS';
    if (w === 'MISS') { missStroke(x); return 'miss'; }
    used[key] = 1;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') { perfects++; points += 2; } else { goods++; points += 1; }
    score += Math.round((w === 'PERFECT' ? 100 : 50) * (1 + Math.min(combo, 20) / 20));
    showJudge(w);
    vib = 1;
    var note = TUNE[key % TUNE.length];
    sfx(note, d > 0 ? 0.29 : 0.18, 'triangle', 0.14);
    sfx(note, 0.045, 'sine', 0.08, d > 0 ? -35 : -18);
    if (!demoMode) { echoes.push({ t: songT + SPB * 0.5, f: note, v: 0.05 }); echoes.push({ t: songT + SPB, f: note, v: 0.022 }); }
    arcs.push({ x: x, age: 0, big: w === 'PERFECT' });
    game.fx.burst(x, STRING_Y, { color: INK, count: w === 'PERFECT' ? 10 : 6, speed: 260 });
    updateLit();
    if (combo > 0 && combo % 12 === 0) {
      if (demoMode) game.fx.popup(combo + ' COMBO', W / 2, 980, { color: INK, size: 60 });
      else game.feedback.good(W / 2, 980, { text: combo + ' COMBO', color: INK, size: 60, count: 14, volume: 0.25 });
    }
    return 'ok';
  }

  function missStroke(x) {
    misses++; combo = 0;
    points = Math.max(0, points - 1);
    lit = Math.min(lit, Math.floor(points / PTS_PER));
    showJudge('MISS');
    sfx(98, 0.14, 'square', 0.09, -30);     // こもった音
    flashT = 0.3;
    // ヒットストップは連続ミスで延びないよう、間隔をあける
    if (hsCool <= 0) { hitStop = 0.3; hsCool = 1.4; pendingBad = { x: x, y: STRING_Y - 140 }; }
  }

  // ---- 指の追跡: 弦をまたいだ時刻を、前後の位置から補間して取り出す ----
  function fingerStart(x, y) {
    fin.down = true; fin.x = x; fin.y = y; fin.t = songT;
    fin.armA = y < STRING_Y - ARM; fin.armB = y > STRING_Y + ARM;
  }
  function fingerMove(x, y) {
    if (!fin.down) return 'none';
    var py = fin.y, pt = fin.t, r = 'none';
    fin.x = x;
    if (hitStop > 0 || !running || songT < -0.2) {
      fin.y = y; fin.t = songT; fin.armA = y < STRING_Y - ARM; fin.armB = y > STRING_Y + ARM;
      return 'none';
    }
    var ct = (y !== py) ? pt + (songT - pt) * (STRING_Y - py) / (y - py) : songT;
    if (py < STRING_Y && y >= STRING_Y && fin.armA) { fin.armA = false; r = stroke(1, ct, x); }
    else if (py > STRING_Y && y <= STRING_Y && fin.armB) { fin.armB = false; r = stroke(-1, ct, x); }
    if (y < STRING_Y - ARM) fin.armA = true;
    if (y > STRING_Y + ARM) fin.armB = true;
    fin.y = y; fin.t = songT;
    return r;
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false; fin.down = false;
    if (ok) {
      score += lit * 50 + maxCombo * 10;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(140 + i * 160, 330, { color: PAPER, count: 14, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  var fingerId = null;
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || over || fin.down) return;
    fingerId = id;
    fingerStart(x, y);
    game.audio.tone(300, 0.03, { wave: 'triangle', volume: 0.03 });
  });
  game.onMove(function(x, y, id) {
    if (state !== S.PLAYING || over || id !== fingerId) return;
    var r = fingerMove(x, y);
    if (r === 'miss') game.fx.shake(3, 0.08);
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== fingerId) return;
    fingerId = null;
    if (fin.down) game.audio.tone(200, 0.03, { wave: 'triangle', volume: 0.02 });
    fin.down = false;
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画(墨と紙だけ) ----
  var BAYER = [0, 2, 3, 1];
  function dither(x, y, w, h, s, lvl) {
    for (var j = 0, yy = y; yy < y + h; j++, yy += s) {
      for (var i = 0, xx = x; xx < x + w; i++, xx += s) {
        if ((BAYER[(j & 1) * 2 + (i & 1)] + 0.5) / 4 < lvl) game.draw.rect(xx, yy, s, s, INK);
      }
    }
  }
  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function logo(s, x, y, sz) {
    game.draw.text(s, x + 5, y + 5, { size: sz, color: '#000000', bold: true });
    game.draw.text(s, x, y, { size: sz, color: PAPER, bold: true });
  }
  function ring(cx, cy, rx, ry, w, col, a0, a1) {
    var n = 16, px = 0, py = 0;
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      var x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      if (i > 0) game.draw.line(px, py, x, y, col, w);
      px = x; py = y;
    }
  }
  function crystalPos(i) { return { x: 120 + i * 93, y: 318 + Math.sin(i * 1.3) * 22 }; }
  function diamond(cx, cy, hw, hh, col) {
    for (var y = -hh; y <= hh; y += 3) {
      var w = hw * (1 - Math.abs(y) / hh);
      game.draw.rect(cx - w, cy + y, w * 2, 3, col);
    }
  }
  function stalactite(x, len, bw) {
    for (var y = 0; y < len; y += 4) {
      var w = bw * (1 - y / len);
      game.draw.rect(x - w / 2, CEIL_Y + y, w, 4, INK);
    }
  }

  function drawCave() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, STYLE.bg[0]], [1, STYLE.bg[1]]]);
    // 天井(墨の塊)と下端のディザ
    game.draw.rect(0, 0, W, CEIL_Y, INK);
    for (var i = 0; i < 27; i++) game.draw.rect(i * 40, CEIL_Y, 40, 8 + ((i * 37) % 5) * 7, INK);
    dither(0, CEIL_Y + 36, W, 24, 12, 0.5);
    dither(0, CEIL_Y + 60, W, 24, 12, 0.25);
    // 左右の岩壁
    game.draw.rect(0, CEIL_Y, 46, 1120, INK);
    game.draw.rect(W - 46, CEIL_Y, 46, 1120, INK);
    dither(46, CEIL_Y, 48, 1120, 12, 0.5);
    dither(W - 94, CEIL_Y, 48, 1120, 12, 0.5);
    dither(94, CEIL_Y + 200, 36, 900, 12, 0.2);
    dither(W - 130, CEIL_Y + 200, 36, 900, 12, 0.2);
    // Broken contours suggest rock layers without competing with the two drop lanes.
    for (var shelf = 0; shelf < 7; shelf++) {
      var ly = CEIL_Y + 140 + shelf * 115;
      var left = 80 + (shelf * 41) % 90, right = W - 90 - (shelf * 73) % 100;
      game.draw.line(45, ly - 40, left, ly, INK, 7);
      game.draw.line(left, ly, left + 72, ly + 12, INK, 4);
      game.draw.line(right, ly + 34, W - 44, ly - 4, INK, 6);
      dither(left - 30, ly + 12, 86, 18, 6, 0.28);
      dither(right + 4, ly + 44, 64, 12, 6, 0.28);
    }
    // 鍾乳石。2本の長い石から滴が落ちる
    var xs = [150, 250, 470, 560, 610, 820, 900];
    for (var s = 0; s < xs.length; s++) stalactite(xs[s], 60 + (s * 53) % 90, 34);
    stalactite(DX_DOWN, DROP_TOP - CEIL_Y, 52);
    stalactite(DX_UP, DROP_TOP - CEIL_Y - 20, 40);
    // 水晶(灯ったものは紙色に光る。拍で瞬く)
    for (var c = 0; c < CRYSTALS; c++) {
      var p = crystalPos(c);
      if (c < lit) {
        diamond(p.x, p.y, 22, 39, PAPER);
        game.draw.line(p.x, p.y - 30, p.x - 8, p.y + 7, INK, 3);
        game.draw.line(p.x - 8, p.y + 7, p.x + 10, p.y + 3, INK, 2);
        var glow = (c === sparkI && sparkT > 0) ? sparkT * 2 : nod * 0.5;
        if (glow > 0.05) {
          var rl = 30 + glow * 30;
          game.draw.line(p.x - rl, p.y, p.x + rl, p.y, PAPER, 3);
          game.draw.line(p.x, p.y - rl - 10, p.x, p.y + rl + 10, PAPER, 3);
        }
      } else {
        game.draw.line(p.x, p.y - 34, p.x + 18, p.y, PAPER, 2);
        game.draw.line(p.x + 18, p.y, p.x, p.y + 34, PAPER, 2);
        game.draw.line(p.x, p.y + 34, p.x - 18, p.y, PAPER, 2);
        game.draw.line(p.x - 18, p.y, p.x, p.y - 34, PAPER, 2);
      }
    }
    // 楽師の岩棚
    for (var y = 0; y < 150; y += 6) {
      var hw = 150 + Math.sqrt(y) * 9;
      game.draw.rect(190 - hw, 1370 + y, hw * 2, 6, INK);
    }
    dither(40, 1340, 300, 30, 10, 0.35);
    // 楽師(指の上下に合わせて腕が動く。拍でうなずく)
    var up = fin.down ? fin.y < STRING_Y : (Math.floor(songT / SPB) % 2 === 0);
    var bob = -nod * 8 + Math.sin(t * 2) * 3;
    game.draw.sprite(up ? MUS_UP : MUS_DN, PAL, 190, 1290 + bob, 10, { anchor: 'center' });
    // 旅の荷物と灯り(拍で明るさが脈打つ)
    game.draw.rect(270, 1330, 56, 42, INK);
    game.draw.rect(282, 1340, 32, 6, PAPER);
    game.draw.sprite(LANTERN, PAL, 70 + 20, 1330, 8, { anchor: 'center' });
    if (nod > 0.3) ring(90, 1336, 34 + nod * 20, 34 + nod * 20, 2, INK, 0, Math.PI * 2);
  }

  function drawDrop(x, y, r) {
    game.draw.circle(x, y, r, INK);
    game.draw.circle(x, y - r * 0.9, r * 0.62, INK);
    game.draw.circle(x, y - r * 1.55, r * 0.3, INK);
  }

  function drawDrops() {
    // 弦のそばの向きの印: 大きい滴は上→下、小さい滴は下→上
    var dy = STRING_Y + 62, uy = STRING_Y - 62;
    game.draw.line(DX_DOWN - 24, dy - 12, DX_DOWN, dy + 12, INK, 5);
    game.draw.line(DX_DOWN, dy + 12, DX_DOWN + 24, dy - 12, INK, 5);
    game.draw.line(DX_UP - 16, uy + 8, DX_UP, uy - 8, INK, 3);
    game.draw.line(DX_UP, uy - 8, DX_UP + 16, uy + 8, INK, 3);
    var g0 = Math.max(0, Math.floor((songT - 0.5) / SPB) * 2);
    for (var g = g0; g < g0 + 10 && g < TOTAL_BEATS * 2; g++) {
      var k = g >> 1, isUp = (g & 1) === 1;
      var gt = (k + (isUp ? SWING : 0)) * SPB;
      var rem = gt - songT;
      var x = isUp ? DX_UP : DX_DOWN;
      if (rem > FALL || rem < -0.45) continue;
      if (rem >= 0) {
        var p = 1 - rem / FALL;
        drawDrop(x, DROP_TOP + 30 + (STRING_Y - DROP_TOP - 30) * p * p, isUp ? 11 : 19);
      } else {
        var a = -rem / 0.45;
        var hitOk = !!used[g];
        ring(x, STRING_Y, 18 + a * (hitOk ? 90 : 50), 8 + a * (hitOk ? 40 : 20), hitOk ? 6 : 2, INK, Math.PI, Math.PI * 2);
        if (hitOk) ring(x, STRING_Y, 10 + a * 50, 5 + a * 22, 3, INK, Math.PI, Math.PI * 2);
      }
    }
  }

  function drawEchoes() {
    for (var i = 0; i < arcs.length; i++) {
      var a = arcs[i], r = 60 + a.age * 1150;
      var w = Math.max(1, (a.big ? 8 : 5) * (1 - a.age / 0.9));
      ring(a.x, STRING_Y, r, r * 0.9, w, INK, Math.PI * 1.05, Math.PI * 1.95);
    }
  }

  function drawString() {
    var x0 = 150, x1 = W - 50;
    // 胴(左の共鳴箱)と右の杭
    game.draw.circle(76, STRING_Y + 2, 49, INK);
    game.draw.rect(72, STRING_Y - 42, 84, 88, INK);
    game.draw.circle(92, STRING_Y + 2, 22, PAPER);
    game.draw.circle(92, STRING_Y + 2, 14, INK);
    game.draw.line(117, STRING_Y - 31, 117, STRING_Y + 32, PAPER, 5);
    game.draw.line(130, STRING_Y - 31, 130, STRING_Y + 32, PAPER, 3);
    game.draw.rect(x1 - 8, STRING_Y - 30, 16, 120, INK);
    if (flashT > 0) {
      var ex = 1 + flashT * 2;
      game.draw.rect(0, STRING_Y - 24 * ex, W, 48 * ex, INK);
      game.draw.line(x0, STRING_Y, x1, STRING_Y, PAPER, 10 * ex);
      return;
    }
    if (vib > 0.02) {
      var amp = vib * 18, ph = game.time.elapsed * 70, px = x0, py = STRING_Y;
      for (var s = 1; s <= 30; s++) {
        var x = x0 + (x1 - x0) * s / 30;
        var y = STRING_Y + Math.sin(Math.PI * s / 30) * Math.sin(ph + s * 0.2) * amp;
        game.draw.line(px, py, x, y, INK, 7 + vib * 3);
        px = x; py = y;
      }
    } else {
      game.draw.line(x0, STRING_Y, x1, STRING_Y, INK, 7);
      dither(x0, STRING_Y + 8, x1 - x0, 8, 4, 0.25);
    }
    if (fin.down) game.draw.circle(fin.x, Math.max(STRING_Y - 200, Math.min(STRING_Y + 200, fin.y)), 10, INK);
  }

  function drawLake() {
    var t = game.time.elapsed;
    for (var r = 0; r < 15; r++) {
      var y = STRING_Y + 52 + r * 8 + r * r * 1.3;
      if (y > H) break;
      var w = 1 + r * 0.25, shift = Math.sin(t * 0.8 + r) * 24;
      for (var i = 0; i < 6; i++) {
        var sx = ((i * 211 + r * 97) % 1000) + shift;
        game.draw.line(sx, y, sx + 70 + (r * 13 + i * 29) % 110, y, INK, w);
      }
    }
    // 水晶の映り込み(灯った数だけ)
    for (var c = 0; c < lit; c++) {
      var p = crystalPos(c);
      game.draw.rect(p.x - 10, 1760 + (c % 2) * 30 + Math.sin(t * 2 + c) * 4, 20, 4, INK);
    }
    for (var k = 0; k < ripples.length; k++) {
      var rp = ripples[k], rr = 20 + rp.age * 240;
      ring(rp.x, STRING_Y + 120, rr, rr * 0.22, Math.max(1, 3 - rp.age * 3), INK, 0, Math.PI * 2);
    }
  }

  function drawScene() {
    drawCave();
    drawEchoes();
    drawDrops();
    drawLake();
    drawString();
    if (!over) {
      txt('大きい滴で下へ', DX_DOWN, STRING_Y + 224, 39, INK);
      txt('小さい滴で上へ', DX_UP, STRING_Y + 224, 39, INK);
    }
    if (judgeT > 0) txt(judgeW, W / 2, 1180, judgeW === 'PERFECT' ? 76 : 64, INK);
  }

  function drawHud() {
    txt('SCORE ' + score, 50, 80, 50, PAPER, 'left');
    txt('BEST ' + prevBest, 50, 146, 30, PAPER, 'left');
    txt(combo + ' COMBO', W - 50, 80, 42, PAPER, 'right');
    txt(lit + ' / ' + CRYSTALS, W - 50, 146, 34, PAPER, 'right');
    var progress = Math.max(0, Math.min(1, songT / (TOTAL_BEATS * SPB)));
    game.draw.rect(50, 200, W - 100, 8, PAPER, 0.35);
    game.draw.rect(50, 200, (W - 100) * progress, 8, PAPER);
  }

  // ---- ATTRACT: 実ロジックで跳ねた往復をこすり、まっすぐな8分の上またぎでMISSを見せる ----
  var DEMO_BEATS = 8, DEMO_BAD_BEAT = 5;
  var DEMO_LEN = (DEMO_BEATS + 1) * SPB + 1.0;
  var demo = { t: 0 };
  function demoY(T) {
    var p = T / SPB, f = p - Math.floor(p);
    var sw = Math.floor(p) === DEMO_BAD_BEAT ? 0.5 : SWING;
    if (f < sw) return STRING_Y + DEPTH * Math.sin(Math.PI * f / sw);
    return STRING_Y - DEPTH * Math.sin(Math.PI * (f - sw) / (1 - sw));
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) {
      initGame(true);
      fingerStart(560, STRING_Y - DEPTH);
    }
    tick(dt);
    if (hitStop <= 0 && songT < DEMO_BEATS * SPB) fingerMove(560 + Math.sin(songT * 2.2) * 50, demoY(songT));
    else if (songT >= DEMO_BEATS * SPB) fin.down = false;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (flashT > 0) flashT -= dt;
    if (nod > 0) nod = Math.max(0, nod - dt * 3.5);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(fin.down ? fin.x + 30 : 600, fin.down ? fin.y : STRING_Y + 160, { press: fin.down, scale: 15 });
      logo(GAME_TITLE, W / 2, 96, 84 + Math.sin(t * 3) * 3);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 36, PAPER);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.47, 54, INK);
      else txt('TAP TO START', W / 2, H * 0.47, 48, INK);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      game.draw.rect(90, H * 0.3, W - 180, H * 0.33, PAPER);
      game.draw.rect(90, H * 0.3, W - 180, 10, INK);
      game.draw.rect(90, H * 0.63 - 10, W - 180, 10, INK);
      dither(90, H * 0.3 + 10, W - 180, 24, 8, 0.25);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.35, 96, INK);
      txt('SCORE ' + score, W / 2, H * 0.41, 58, INK);
      txt(lit + ' / ' + CRYSTALS, W / 2, H * 0.455, 52, INK);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.5, 34, INK);
      txt(maxCombo + ' COMBO', W / 2, H * 0.535, 36, INK);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.575, 50, INK);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.575, 40, INK);
      if (!won) txt('あと' + Math.max(1, CRYSTALS - lit) + '個', W / 2, H * 0.27, 60, INK);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.61, 34, INK);
      if (!endSent) {
        endSent = true;
        var stats = { score: score, crystals: lit, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) state = S.RESULT;
    } else {
      tick(dt);
    }

    drawScene();
    drawHud();
    if (songT < -0.3) txt('READY?', W / 2, 900, 110, INK);
    else if (songT < 0.15 && !over) txt('GO!', W / 2, 900, 120, INK);
    if (over) txt(won ? 'FINISH' : 'TIME UP', W / 2, 900, 100, INK);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
