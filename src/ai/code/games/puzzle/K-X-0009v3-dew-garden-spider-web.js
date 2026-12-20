// K-X-0009v3-dew-garden-spider-web.js
// 朝露の巣張り — 草の間の9つの露が拍ごとに光る順に、拍の頭でその露へ指を入れて糸を結び、子蜘蛛の巣を張る。伴奏が抜ける小節も拍を保って結ぶ
// 操作: 子蜘蛛のいる露から、次に光った露へ指を入れる(押して入る・押したままなぞって入る、どちらでも可。押している間は糸が指についてくる)。光った露のまわりの輪が縮んで閉じる拍の頭に入るとPERFECT/GOOD。輪が閉じる前に入る(早すぎ)・光っていない露に入る・入らずに拍を過ぎるとMISSで糸が切れる(子蜘蛛はその露へ跳んで続ける)。まだ遠い早さで光る露に入った時と、露の無い所は罰なし。4小節目と6小節目は雲が日をさえぎって伴奏・拍の灯・輪が消える(1拍前に葉が落ちて音が細くなる予告)。露は順に光るので、数えた拍で結び続ける
// 終わり: 前奏1小節+6小節と結びの1拍(108BPM・29拍・約16秒・糸25本: 中心と縁の往復で縦糸8本→縁をめぐる横糸で一周)を張り終えて MISS 4回以内ならCLEAR(判定点+連続+音の抜けた小節の倍点)。MISS 5回でGAME OVER
// @mechanic: connect
// @theme: morning_dew_garden_spider_web
// 世界観: 朝露の降りた庭先の草むらで、小さな子蜘蛛が日の光を受けて順に光る露を拍に乗って糸で結び、中心から縦糸を張って最後に縁をぐるりとめぐる横糸で巣を仕上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・結べた糸の数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: HD POST 3D
// @art-direction: foliage
var STYLE = { bg: ['#8c836a', '#2e2c24'], main: ['#c9c1a2', '#7a8a5a', '#9e7a5c'], accent: ['#f2e8ca', '#d9a172'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HD POST 3D: 褐色〜灰に寄せた低彩度。ブルーム(半透明円の重ね)とビネット(四辺の黒の半透明)でコントラストを潰す
  var C = {
    haze: STYLE.bg[0], deep: STYLE.bg[1], pale: STYLE.main[0], moss: STYLE.main[1], bark: STYLE.main[2],
    light: STYLE.accent[0], amber: STYLE.accent[1], ink: '#1c1a14', dew: '#d8e4dc', mossD: '#4c5a38', red: '#c0605a'
  };

  var TITLE = 'DEW WEB';
  var BPM = 108;
  var SPB = 60 / BPM;              // 1拍 約0.56秒
  var END_BEAT = 28;
  var TIME_LIMIT = 16.8;           // 29拍 = 約16.1秒。放置でも READY 0.8 + 16.8 + 余韻 1.6 = 19.2秒で終わる
  var PERFECT_W = 0.06, GOOD_W = 0.13, NEAR_W = 0.3;
  var MAX_MISS = 5;
  var HIT_STOP = 0.32;
  var LEAD = 0.06;
  var DROP_R = 92;                 // 露に入ったとみなす半径
  var BREAKS = [[12, 15], [20, 23]];

  // 9つの露: 縁に8つ(時計回り・少しいびつな輪)+ 中心
  var CX = 540, CY = 1070;
  var PTS = [];
  var JIT = [1, 0.92, 1.04, 0.95, 1.02, 0.9, 1.05, 0.94];
  for (var pk = 0; pk < 8; pk++) {
    var ang = (pk * 45 - 67.5) * Math.PI / 180;
    PTS.push({ x: CX + Math.cos(ang) * 380 * JIT[pk], y: CY + Math.sin(ang) * 350 * JIT[pk] });
  }
  PTS.push({ x: CX, y: CY });
  var HUB = 8;

  // 譜面: [拍, 露]。中心⇔縁の往復で縦糸 → 縁をめぐる横糸
  var CHART = [
    [4, 0], [5, 8], [6, 2], [7, 8], [8, 4], [9, 8], [10, 6], [11, 8],
    [12, 1], [13, 8], [14, 3], [15, 8],
    [16, 5], [17, 8], [18, 7], [19, 8],
    [20, 0], [21, 1], [22, 2], [23, 3],
    [24, 4], [25, 5], [26, 6], [27, 7], [28, 0]
  ];
  var DEMO_CHART = [[2, 0], [3, 8], [4, 2], [5, 8], [6, 4], [7, 8], [8, 6], [9, 8]];
  var DEMO_LATE = 4;               // デモは5本目で遅れて糸が切れる
  var BASS = [['D3', 'A2', 'D3', 'A2'], ['G2', 'D3', 'G2', 'D3'], ['A2', 'E3', 'A2', 'E3'], ['D3', 'A2', 'F3', 'A2']];
  var MEL = [['F5', 'A5', 'D6', 'A5'], ['G5', 'B5', 'D6', 'B5'], ['A5', 'C#6', 'E6', 'C#6'], ['F5', 'A5', 'D6', 'E6']];
  var DEW_HZ = [587.33, 659.25, 739.99, 880, 987.77, 880, 739.99, 659.25, 440];

  // ---- スプライト(子蜘蛛) ----
  var SPIDER_A = [
    'l..l....l..l', '.l.l....l.l.', '..lbbbbbbl..', 'l.bbbbbbbb.l', '.lbwwbbwwbl.', '..bwkbbwkb..',
    'llbbbbbbbbll', '..bppbbppb..', '.l.bbmmbb.l.', 'l...bbbb...l'
  ];
  var SPIDER_B = [
    '.l..l..l..l.', 'l..l....l..l', '..lbbbbbbl..', '.lbbbbbbbbl.', 'l.bwwbbwwb.l', '..bwkbbwkb..',
    '.lbbbbbbbbl.', 'l.bppbbppb.l', '...bbmmbb...', '..l.bbbb.l..'
  ];
  var SPIDER_OOPS = SPIDER_A.slice(0, 4).concat(['.lbkkbbkkbl.', '..bbbbbbbb..']).concat(SPIDER_A.slice(6, 8)).concat(['.l.bmmmmb.l.', 'l...bbbb...l']);
  var SP_PAL = { l: '#4a3a2c', b: '#9e8a74', w: '#f2e8ca', k: '#1c1a14', p: '#d9a172', m: '#6a3a30' };
  var SNAIL = ['....sss.', '...sssss', '..ss.sss', 'bbbsssss', 'bbbbbbbb'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, targets, threads, spiderAt, spiderFrom, jumpT, running, songT, beatN, schedBar, readyT, beatPulse;
  var pressing, pid, inDrop, fingerX, fingerY, stopT, stopPt, judgeW, judgeT, judgeX, judgeY, oopsT, happyT, warnT, leafY, dewFx;
  var score, perfects, goods, misses, hits, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function inBreak(b) { if (demoMode) return false; for (var i = 0; i < BREAKS.length; i++) if (b >= BREAKS[i][0] && b <= BREAKS[i][1]) return true; return false; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var ch = demoMode ? DEMO_CHART : CHART;
    targets = [];
    for (var i = 0; i < ch.length; i++) targets.push({ b: ch[i][0], pt: ch[i][1], res: '' });
    threads = [];
    spiderAt = HUB; spiderFrom = HUB; jumpT = 0;
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0;
    pressing = false; pid = null; inDrop = -1; fingerX = CX; fingerY = CY;
    stopT = 0; stopPt = -1; judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = 600; oopsT = 0; happyT = 0; warnT = 0; leafY = -1;
    dewFx = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    score = 0; perfects = 0; goods = 0; misses = 0; hits = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(1小節ずつ)。音の抜ける小節は鳴らさない ----
  function playBar(bar) {
    if (demoMode || over) return;
    var b0 = bar * 4;
    if (b0 >= END_BEAT) {
      game.audio.melody([['D6', 1], ['A5', 1], ['D5', 2]], { tempo: BPM, wave: 'sine', volume: 0.06, bass: [['D3', 4]], bassWave: 'triangle', bassVolume: 0.09 });
      return;
    }
    if (inBreak(b0)) return;
    var m = MEL[bar % 4], bs = BASS[bar % 4], mel = [], bass = [];
    for (var i = 0; i < 4; i++) { mel.push([bar === 0 && i < 2 ? 'R' : m[i], 0.5]); mel.push(['R', 0.5]); }
    for (var j = 0; j < 4; j++) bass.push([bs[j], 1]);
    game.audio.melody(mel, { tempo: BPM, wave: 'sine', volume: 0.05, bass: bass, bassWave: 'triangle', bassVolume: 0.09 });
  }

  // ---- 拍クロック(1本だけ)。音の抜ける小節でも拍は進み続ける ----
  function onBeat(n) {
    beatPulse = 1;
    if (over || n > END_BEAT) return;
    if (!inBreak(n)) sfx(n % 4 === 0 ? 1500 : 1200, 0.03, { wave: 'triangle', volume: n % 4 === 0 ? 0.04 : 0.025 });
    // 音が抜ける1拍前: 葉が落ち、細くなっていく音で予告
    if (!demoMode && (n === BREAKS[0][0] - 1 || n === BREAKS[1][0] - 1)) {
      warnT = SPB * 1.4; leafY = 300;
      sfx(900, 0.45, { wave: 'sine', volume: 0.05, slide: -500 });
    }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < 8 && songT >= schedBar * 4 * SPB - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = clamp(x, 200, 880); judgeY = y; }
  function nextTarget() { for (var i = 0; i < targets.length; i++) if (!targets[i].res) return targets[i]; return null; }

  function moveSpider(pt) { spiderFrom = spiderAt; spiderAt = pt; jumpT = 0.16; }

  function hit(nt, perfect) {
    nt.res = 'ok';
    threads.push({ a: spiderAt, b: nt.pt, ok: true, t: 0 });
    moveSpider(nt.pt);
    hits++; combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    var pts = (perfect ? 100 : 50) + combo * 10;
    if (inBreak(nt.b)) pts *= 2;
    score += pts;
    happyT = 0.3; dewFx[nt.pt] = 0.4;
    var P = PTS[nt.pt];
    say(perfect ? 'PERFECT' : 'GOOD', P.x, P.y - 130);
    sfx(DEW_HZ[nt.pt], 0.35, { wave: 'sine', volume: 0.2 });
    sfx(DEW_HZ[nt.pt] * 1.5, 0.15, { wave: 'triangle', volume: 0.05 });
    game.fx.burst(P.x, P.y, { color: C.light, count: perfect ? 12 : 7, speed: 240 });
    if (!demoMode) game.feedback.good(P.x, P.y, { text: null, color: C.light, count: 4, volume: 0.06 });
    if (!demoMode && !milestone && hits >= 12) {
      milestone = true;
      game.audio.play('se_milestone', 0.35);
      game.fx.popup(hits + ' / ' + targets.length, W / 2, 520, { color: C.amber, size: 72 });
    }
    if (!demoMode && !comboMile && combo >= 10) {
      comboMile = true;
      game.audio.play('se_powerup', 0.3);
      game.fx.popup('COMBO x' + combo, W / 2, 600, { color: C.light, size: 64 });
    }
  }

  function miss(nt, at, why) {
    nt.res = 'miss';
    threads.push({ a: spiderAt, b: nt.pt, ok: false, t: 0 });
    moveSpider(nt.pt);
    misses++; combo = 0;
    stopT = HIT_STOP; stopPt = at; oopsT = 0.7;
    var P = PTS[at];
    say('MISS', P.x, P.y - 130);
    if (why === 'wrong') sfx(180, 0.25, { wave: 'sawtooth', volume: 0.06, slide: -60 });
    else if (why === 'early') sfx(320, 0.12, { wave: 'square', volume: 0.06, slide: -200 });
    else sfx(140, 0.25, { wave: 'triangle', volume: 0.08, slide: -60 });
  }

  // ---- 露に入る(入力の本体。ゴーストも同じ関数を呼ぶ) ----
  function enterDrop(di) {
    if (!running || over) return 'none';
    dewFx[di] = Math.max(dewFx[di], 0.12);
    if (di === spiderAt) return 'home';
    var nt = nextTarget();
    if (!nt) return 'free';
    var d = songT - nt.b * SPB;
    if (di === nt.pt) {
      if (Math.abs(d) <= GOOD_W) { hit(nt, Math.abs(d) <= PERFECT_W); return 'ok'; }
      if (d < 0 && d >= -NEAR_W) { miss(nt, di, 'early'); return 'miss'; }
      return 'free';
    }
    if (Math.abs(d) <= NEAR_W) { miss(nt, di, 'wrong'); return 'miss'; }
    return 'free';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    pressing = false;
    if (ok) {
      score += 400 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      game.fx.flash('#fff6e0', 0.25);
      for (var i = 0; i < 9; i++) game.fx.burst(PTS[i].x, PTS[i].y, { color: i % 2 ? C.light : C.amber, count: 12, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (happyT > 0) happyT -= dt;
    if (jumpT > 0) jumpT -= dt;
    if (warnT > 0) warnT -= dt;
    if (leafY >= 0) { leafY += 700 * dt; if (leafY > 1500) leafY = -1; }
    for (var d = 0; d < 9; d++) if (dewFx[d] > 0) dewFx[d] -= dt;
    for (var t = 0; t < threads.length; t++) threads[t].t += dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(PTS[stopPt].x, PTS[stopPt].y, { text: null, shake: 8 });
        else game.fx.shake(5, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    var nt = nextTarget();
    if (nt && songT > nt.b * SPB + GOOD_W) miss(nt, nt.pt, 'late');
    if (!demoMode && songT >= END_BEAT * SPB + GOOD_W + 0.12) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画(ブルーム・ビネット・低コントラスト) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function bloom(x, y, r, col, k) {
    game.draw.circle(x, y, r * 2.4, col, 0.06 * k);
    game.draw.circle(x, y, r * 1.6, col, 0.12 * k);
    game.draw.circle(x, y, r * 1.1, col, 0.22 * k);
  }

  function drawGarden() {
    var t = game.time.elapsed;
    var dim = warnT > 0 || inBreak(beatN) ? 0.55 : 1;
    game.draw.gradient(0, H, [[0, C.haze], [0.35, '#6e6a52'], [0.75, C.deep], [1, '#1e1c16']]);
    // 朝日(右上のブルーム)と光の筋
    bloom(900, 330, 120, C.light, dim);
    for (var r = 0; r < 4; r++) game.draw.line(900, 330, 300 + r * 120, 1400, dim < 1 ? '#f2e8ca10' : '#f2e8ca24', 26);
    game.draw.rect(0, 230, W, H - 230, C.deep, 0.35 + (1 - dim) * 0.4);
    // ぼけた遠景の玉
    for (var b = 0; b < 9; b++) {
      var bx = (b * 137 + t * (6 + b)) % 1180 - 50;
      var by = 380 + (b * 211) % 900;
      game.draw.circle(bx, by, 30 + (b % 3) * 18, C.pale, 0.07);
    }
    // 草(手前と奥)
    for (var g = 0; g < 14; g++) {
      var gx = g * 82 + 20, sway = Math.sin(t * 1.3 + g) * 14;
      var top = 1250 + (g * 73) % 260;
      game.draw.line(gx, H, gx + sway, top, g % 2 ? C.moss : C.mossD, 14);
      var bend = g % 2 ? 1 : -1;
      game.draw.line(gx, top + 155, gx + bend * 62 + sway, top + 50, '#5e734c', 18);
      game.draw.line(gx + bend * 62 + sway, top + 50, gx + bend * 88 + sway, top + 19, '#909570', 7);
      game.draw.circle(gx + sway, top + 9, 8, C.pale, 0.48 * dim);
    }
    // 縁の露を支える枠糸(草や枝へのびる)
    for (var p = 0; p < 8; p++) {
      var P = PTS[p];
      var ex = CX + (P.x - CX) * 2.2, ey = CY + (P.y - CY) * 2.2;
      game.draw.line(P.x, P.y, ex, ey, C.pale, 2);
    }
    // 上の枝
    game.draw.line(0, 520, 1080, 470, C.bark, 22);
    game.draw.line(0, 520, 1080, 470, '#6a5240', 10);
    // 落ちる葉(音が抜ける予告)
    if (leafY >= 0) {
      var lx = 700 + Math.sin(leafY * 0.01) * 120;
      game.draw.circle(lx, leafY, 26, C.amber, 0.85);
      game.draw.circle(lx + 14, leafY - 10, 18, C.bark, 0.85);
    }
  }

  function drawWeb() {
    var t = game.time.elapsed;
    // 張った糸
    for (var i = 0; i < threads.length; i++) {
      var th = threads[i], A = PTS[th.a], B = PTS[th.b];
      if (th.ok) {
        game.draw.line(A.x, A.y, B.x, B.y, C.light, th.t < 0.3 ? 8 : 4);
        if (th.t < 0.3) game.draw.line(A.x, A.y, B.x, B.y, '#ffffff', 3);
      } else {
        var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        game.draw.line(A.x, A.y, A.x + (mx - A.x) * 0.7, A.y + (my - A.y) * 0.7 + 20, C.red, 3);
        game.draw.line(B.x, B.y, B.x + (mx - B.x) * 0.7, B.y + (my - B.y) * 0.7 + 20, C.red, 3);
      }
    }
    // 指についてくる糸
    if (pressing && running && !over) {
      var S0 = PTS[spiderAt];
      game.draw.line(S0.x, S0.y, fingerX, fingerY, C.light, 3);
    }
    var nt = nextTarget();
    var nt2 = null;
    if (nt) for (var k = 0; k < targets.length; k++) if (!targets[k].res && targets[k] !== nt) { nt2 = targets[k]; break; }
    var brk = nt && inBreak(nt.b);
    if (state === S.PLAYING && !over) {
      var due = nt && running && Math.abs(songT - nt.b * SPB) <= GOOD_W;
      var cue = brk ? '雲の間は拍を数えて結ぶ' : due ? '今！ 光る露に触れる' : '輪が閉じたら光る露に触れる';
      txt(cue, W / 2, H - 48, 43, !brk && due ? C.amber : C.pale);
    }
    // 露
    for (var p = 0; p < 9; p++) {
      var P = PTS[p];
      var lit = running && nt && nt.pt === p && songT >= (nt.b - 1) * SPB - 0.05;
      var pre = running && nt2 && nt2.pt === p && !lit;
      var hitW = stopT > 0 && stopPt === p;
      var r = p === HUB ? 30 : 26;
      if (hitW) {
        game.draw.circle(P.x, P.y, r * 1.8, '#ffffff');
        continue;
      }
      if (lit) bloom(P.x, P.y, r * 1.3, C.light, 1 + (brk ? 0 : beatPulse * 0.6));
      else if (pre) bloom(P.x, P.y, r, C.amber, 0.5);
      game.draw.circle(P.x, P.y, r + 6, C.ink, 0.35);
      game.draw.circle(P.x, P.y, r, lit ? C.light : dewFx[p] > 0 ? C.pale : C.dew, lit ? 1 : 0.75);
      game.draw.circle(P.x - r * 0.35, P.y - r * 0.35, r * 0.3, '#ffffff', 0.8);
      if (dewFx[p] > 0) game.draw.circle(P.x, P.y, r + 40 * (0.4 - dewFx[p]) * 2.5, C.light, 0.3);
    }
    // 縮んで閉じる輪(拍の頭)。音の抜ける小節は出ない
    if (nt && running && !brk && songT >= (nt.b - 1) * SPB - 0.05) {
      var u = clamp((nt.b * SPB - songT) / SPB, 0, 1);
      var rr = 44 + u * 120;
      var Q = PTS[nt.pt];
      for (var s = 0; s < 22; s++) {
        var a = s / 22 * Math.PI * 2 + t;
        game.draw.circle(Q.x + Math.cos(a) * rr, Q.y + Math.sin(a) * rr, 6, u < 0.12 ? '#ffffff' : C.amber, 0.9);
      }
    }
    // 子蜘蛛(露から露へ跳ぶ)
    var from = PTS[spiderFrom], to = PTS[spiderAt];
    var k2 = jumpT > 0 ? 1 - jumpT / 0.16 : 1;
    var sx = from.x + (to.x - from.x) * k2, sy = from.y + (to.y - from.y) * k2 - Math.sin(Math.PI * k2) * 60;
    var art = oopsT > 0 ? SPIDER_OOPS : Math.floor(t * 6) % 2 ? SPIDER_A : SPIDER_B;
    var bob = happyT > 0 ? -16 : -beatPulse * (brk ? 0 : 8);
    game.draw.circle(sx, sy + 12, 56, C.ink, 0.2);
    game.draw.sprite(art, SP_PAL, sx, sy - 8 + bob, 10, { anchor: 'center' });
  }

  function drawLamps() {
    // 拍の灯(草の葉の上の露4つ)。音の抜ける小節は暗いまま
    var brk = inBreak(beatN);
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    game.draw.line(250, 1610, 830, 1590, C.moss, 14);
    for (var b = 0; b < 4; b++) {
      var x = 320 + b * 150, y = 1580 - b * 5;
      var on = running && !brk && inBar === b;
      if (on) bloom(x, y, 22, C.light, 0.8 + beatPulse);
      game.draw.circle(x, y, 22, on ? C.light : brk ? '#3a382c' : C.dew, on ? 1 : 0.5);
    }
    // かたつむり(見物)
    var t = game.time.elapsed;
    game.draw.sprite(SNAIL, { s: C.bark, b: C.pale }, 940 + Math.sin(t * 0.5) * 10, 1700, 12, { anchor: 'center' });
  }

  function drawVignette() {
    for (var v = 0; v < 3; v++) {
      var w = 40 + v * 50;
      game.draw.rect(0, 230, w, H - 230, '#000000', 0.12);
      game.draw.rect(W - w, 230, w, H - 230, '#000000', 0.12);
      game.draw.rect(0, H - w, W, w, '#000000', 0.12);
    }
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#24221a'], [1, '#3e3a2c']]);
    game.draw.rect(0, 224, W, 6, C.pale, 0.5);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 76, 50, C.light, 'left');
    txt('BEST ' + prevBest, 40, 138, 30, C.amber, 'left');
    txt(hits + ' / ' + targets.length, W - 40, 76, 46, C.light, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.circle(W - 60 - m * 48, 148, 16, C.ink, 0.6);
      game.draw.circle(W - 60 - m * 48, 148, 12, m < MAX_MISS - misses ? C.dew : '#4a4638');
    }
    if (combo >= 3) txt('COMBO x' + combo, W / 2, 200, 32, C.amber);
  }

  function drawScene() {
    drawGarden();
    drawWeb();
    drawLamps();
    drawVignette();
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, 58, judgeW === 'MISS' ? C.red : judgeW === 'PERFECT' ? C.light : C.amber);
  }

  // ---- ATTRACT: ゴーストが中心と縁を拍の頭ごとに往復して縦糸を張る。5本目は遅れて糸が切れる ----
  var DEMO_CYC = 11 * SPB + 0.6;
  var demo = { t: 0, x: CX, y: CY, i: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.x = CX; demo.y = CY; }
    var nt = targets[demo.i];
    if (nt) {
      var late = demo.i === DEMO_LATE ? 0.35 : 0;
      var arrive = nt.b * SPB + late;
      var leave = arrive - SPB * 0.75;
      var P = PTS[nt.pt], F = PTS[spiderAt];
      if (songT >= leave) {
        var u = clamp((songT - leave) / (arrive - leave), 0, 1);
        u = u * u * (3 - 2 * u);
        demo.x = F.x + (P.x - F.x) * u; demo.y = F.y + (P.y - F.y) * u;
      }
      if (songT >= arrive) { if (!nt.res) enterDrop(nt.pt); demo.i++; }
      else if (nt.res && demo.i === DEMO_LATE && songT >= arrive) demo.i++;
    }
    tickWorld(dt);
    fingerX = demo.x; fingerY = demo.y;
  }

  function dropAt(x, y) {
    var best = -1, bd = DROP_R * DROP_R;
    for (var i = 0; i < 9; i++) {
      var dx = x - PTS[i].x, dy = y - PTS[i].y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    pressing = true; pid = id; fingerX = x; fingerY = y;
    var di = dropAt(x, y);
    inDrop = di;
    if (di < 0) { game.audio.tone(260, 0.03, { wave: 'triangle', volume: 0.03 }); return; }
    var r = enterDrop(di);
    if (r === 'free' || r === 'home') game.audio.tone(DEW_HZ[di] * 0.5, 0.05, { wave: 'sine', volume: 0.05 });
  });
  game.onMove(function (x, y, id) {
    if (state !== S.PLAYING || !pressing || id !== pid || over) return;
    fingerX = x; fingerY = y;
    var di = dropAt(x, y);
    if (di === inDrop) return;
    inDrop = di;
    if (di < 0) return;
    var r = enterDrop(di);
    if (r === 'free' || r === 'home') game.audio.tone(DEW_HZ[di] * 0.5, 0.04, { wave: 'sine', volume: 0.04 });
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || id !== pid) return;
    pressing = false; inDrop = -1;
    game.audio.tone(300, 0.02, { wave: 'triangle', volume: 0.02 });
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
      var S0 = PTS[spiderAt];
      game.draw.line(S0.x, S0.y, demo.x, demo.y, C.light, 3);
      drawHud(false);
      game.draw.hand(demo.x + 8, demo.y + 10, { press: true, scale: 15 });
      txt(TITLE, W / 2, 92 + Math.sin(t * 3) * 4, 96, C.light);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 36, C.amber);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 44, C.amber);
      else txt('TAP TO START', W / 2, H * 0.975, 40, C.light);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(80, H * 0.2, W - 160, H * 0.44, '#1e1c16', 0.9);
      bloom(W / 2, H * 0.26, 90, won ? C.light : C.red, 0.6);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 100, won ? C.light : C.red);
      txt('SCORE ' + score, W / 2, H * 0.33, 62, C.light);
      txt(hits + ' / ' + targets.length, W / 2, H * 0.385, 56, C.amber);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.43, 32, C.pale);
      txt(maxCombo + ' COMBO', W / 2, H * 0.47, 40, C.amber);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.53, 62, C.light);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.53, 44, C.amber);
      if (!won) txt('あと' + Math.max(1, targets.length - hits) + '本', W / 2, H * 0.59, 52, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.light);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, threads: hits, total: targets.length, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 640, 120, C.light);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 640, 108, won ? C.light : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
