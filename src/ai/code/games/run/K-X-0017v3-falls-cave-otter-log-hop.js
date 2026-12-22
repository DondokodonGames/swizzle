// K-X-0017v3-falls-cave-otter-log-hop.js
// 滝裏洞窟のカワウソ流木くぐり — 右から流れてくる流木の形を見て、カワウソの鼻先に届く拍の頭に、上へ払って跳び越える・下へ払って潜ってくぐる・横へ払って手前へよけるを切り替える。2小節ごとにテンポが上がる
// 操作: 画面のどこでも指を払う(払いが決まった瞬間で判定)。水に寝た一本の流木=上へ払って跳び越える。赤いとげ枝の突き出た流木の山=下へ払って潜る。縦に立って水中深くまで刺さった流木=左右どちらかへ払って手前の流れへよける。流木はカワウソの2拍前に右端から現れ、1拍前に形ごとの合図音が鳴り、鼻先の輪が縮む。拍の頭からのずれでPERFECT/GOOD。払う向き違い・遅れ・払い忘れは流木にぶつかってMISS。流木の無い拍の空払いは罰なし
// 終わり: 前奏1小節+3段(100BPM 2小節→120BPM 2小節→140BPM 2小節、約14.6秒・流木16本)を抜ければCLEAR(判定点+連続+段の倍率)。テンポが上がる1小節前に上の速さ札が点滅し、直前の拍で滝が光って上昇音が鳴る。3回ぶつかったらGAME OVER
// @mechanic: swipe_direction
// @theme: waterfall_cave_otter_driftwood
// 世界観: 滝の裏の洞窟を流れる水路で、子どものカワウソが、だんだん速まる流れに乗って流れてくる流木を跳び越えたり潜ってくぐったり手前へよけたりしながら、洞窟の奥の巣へ泳ぎ進む
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・抜けた流木の数・PERFECT/GOOD/MISS数・最大連続・届いた段
// スタイル: 2000s ARCADE POP
// @art-direction: stone
var STYLE = { bg: ['#fff2fa', '#c4eeff'], main: ['#ff3c8c', '#22b4ff', '#ffd400'], accent: ['#ffffff', '#8a5a30'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s ARCADE POP: 明るいパステルの背景に原色、全部に太い白縁。光の柱・虹・星の物量
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], pink: STYLE.main[0], sky: STYLE.main[1], yel: STYLE.main[2],
    wh: STYLE.accent[0], wood: STYLE.accent[1], woodD: '#5e3a1a', woodL: '#c08a50',
    rock: '#c9b4ff', rockD: '#9a82e6', water: '#3ac8e8', waterD: '#1a8ac8', ink: '#3a2a5a', red: '#ff2a4a',
    green: '#2ed47a', purple: '#a05aff', orange: '#ff8a2a'
  };
  var OPAL = { b: '#8a5a30', l: '#f0d0a0', k: '#2a1a10', w: '#ffffff', p: '#ff7aa0' };
  var RAINBOW = [C.red, C.orange, C.yel, C.green, C.sky, C.purple];

  var TITLE = 'OTTER HOP';
  var LEAD = 0.06;
  var PERF_W = 0.05, GOOD_W = 0.11;
  var MAX_MISS = 3, HIT_STOP = 0.4, OUTRO = 1.6;
  var TIME_LIMIT = 14.6;            // 前奏1小節+6小節(100→120→140BPM)。放置でも READY0.8+14.6+余韻1.6 で終わる
  var BAR_BPM = [100, 100, 100, 120, 120, 140, 140];
  var STAGE_START = [4, 12, 20];    // 段の頭の拍
  var LOG_BEATS = [4, 6, 8, 10, 12, 13, 14, 16, 17, 18, 20, 21, 22, 24, 25, 26];
  var DEMO_BPM = [100, 100];
  var DEMO_LOGS = [[2, 'U'], [3, 'D'], [4, 'S'], [5, 'U']];
  var TYPES = ['U', 'D', 'S'];

  // ---- 画面配置(横から見た水路) ----
  var WATER_Y = Math.round(H * 0.56);
  var OTTER_X = 330;
  var PXB = 380;                    // 1拍で流木が進む距離
  var CEIL_Y = Math.round(H * 0.13);

  // ---- 伴奏(オリジナル): 段ごとにテンポだけ上げる弾むベースと鉄琴 ----
  var BASS = [
    [['C3', 0.5], ['G3', 0.5], ['C3', 0.5], ['G3', 0.5], ['A2', 0.5], ['E3', 0.5], ['G2', 0.5], ['D3', 0.5]],
    [['F2', 0.5], ['C3', 0.5], ['F2', 0.5], ['C3', 0.5], ['G2', 0.5], ['D3', 0.5], ['G2', 0.5], ['B2', 0.5]]
  ];
  var TOPS = [
    [['E5', 0.5], ['G5', 0.5], ['C6', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 1]],
    [['F5', 0.5], ['A5', 0.5], ['C6', 0.5], ['A5', 0.5], ['B5', 1], ['D6', 1]],
    [['E6', 0.5], ['D6', 0.5], ['C6', 0.5], ['G5', 0.5], ['A5', 0.5], ['C6', 0.5], ['G5', 1]],
    [['F5', 0.5], ['G5', 0.5], ['A5', 0.5], ['C6', 0.5], ['D6', 0.5], ['B5', 0.5], ['G5', 1]]
  ];
  var INTRO = [['C6', 0.25], ['R', 0.75], ['C6', 0.25], ['R', 0.75], ['C6', 0.25], ['R', 0.75], ['G6', 0.5], ['R', 0.5]];

  // ---- スプライト(右向きのカワウソ) ----
  function withRows(base, rows) {
    var out = base.slice();
    for (var k in rows) out[k] = rows[k];
    return out;
  }
  var OT_A = [
    '...........bbb..',
    '.........bbbbbb.',
    '........bbllklb.',
    'bb....bbbblllllp',
    '.bbbbbbbbbllllw.',
    '..bbbbbbbbbbll..',
    '...bbbbbbbbbb...',
    '....bb....bb....'
  ];
  var OT_B = withRows(OT_A, { 3: '.b....bbbblllllp', 7: '...bb......bb...' });
  var OT_JUMP = withRows(OT_A, { 6: '..bbbbbbbbbbbb..', 7: '.bb..........bb.' });
  var OT_DIZZY = withRows(OT_A, { 2: '........bbllwlb.', 4: '.bbbbbbbbbllkkw.' });
  var OT_JOY = withRows(OT_A, { 2: '........bblkklb.', 4: '.bbbbbbbbbllpkw.' });

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bpmList, beatT, nBars, endBeat, endT, logs, running, songT, beatN, schedBar, readyT, beatPulse;
  var score, perfects, goods, misses, combo, maxCombo, cleared, over, won, outroT, prevBest, milestone, stage, maxStage;
  var act, stopT, stopInfo, judgeW, judgeC, judgeT, dizzyT, swipe, flashT, annT, bubbles, swipeFx;

  function rnd(a, b) { return game.random(a, b); }
  function rint(n) { return Math.min(n - 1, Math.floor(rnd(0, n))); }

  function buildBeats(list) {
    var bt = [], acc = 0;
    for (var b = 0; b < list.length; b++) {
      for (var k = 0; k < 4; k++) { bt.push(acc); acc += 60 / list[b]; }
    }
    bt.push(acc);
    return bt;
  }

  function beatPos(t) {
    var n = beatT.length - 1;
    if (t <= 0) return t / (beatT[1] - beatT[0]);
    for (var i = 0; i < n; i++) if (t < beatT[i + 1]) return i + (t - beatT[i]) / (beatT[i + 1] - beatT[i]);
    return n + (t - beatT[n]) / (beatT[n] - beatT[n - 1]);
  }

  function spbAt(beat) {
    var b = Math.max(0, Math.min(bpmList.length - 1, Math.floor(beat / 4)));
    return 60 / bpmList[b];
  }

  function buildLogs() {
    var out = [], prev = '', prev2 = '';
    var first = ['U', 'D', 'S'];
    for (var i = 2; i > 0; i--) { var j = rint(i + 1); var tmp = first[i]; first[i] = first[j]; first[j] = tmp; }
    for (i = 0; i < LOG_BEATS.length; i++) {
      var ty = i < 3 ? first[i] : TYPES[rint(3)];
      if (ty === prev && ty === prev2) ty = TYPES[(TYPES.indexOf(ty) + 1 + rint(2)) % 3];
      out.push([LOG_BEATS[i], ty]);
      prev2 = prev; prev = ty;
    }
    return out;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    bpmList = demoMode ? DEMO_BPM : BAR_BPM;
    beatT = buildBeats(bpmList);
    nBars = bpmList.length;
    endBeat = nBars * 4;
    endT = beatT[endBeat];
    var src = demoMode ? DEMO_LOGS : buildLogs();
    logs = [];
    for (var i = 0; i < src.length; i++) {
      logs.push({ beat: src[i][0], t: beatT[src[i][0]], type: src[i][1], st: 0, perf: false, warned: false, tried: false, err: demoMode && i === src.length - 1, bob: rnd(0, 6) });
    }
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; cleared = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; stage = 0; maxStage = 0;
    act = { type: '', t: -9 }; stopT = 0; stopInfo = null; judgeW = ''; judgeC = C.ink; judgeT = 0; dizzyT = 0;
    swipe = null; flashT = 0; annT = 0; bubbles = []; swipeFx = null;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= nBars) return;
    var top = b === 0 ? INTRO : TOPS[(b - 1) % TOPS.length];
    game.audio.melody(top, { tempo: bpmList[b], wave: 'square', volume: 0.03, bass: BASS[b % 2], bassWave: 'triangle', bassVolume: 0.12 });
    game.audio.melody([['A6', 0.1], ['R', 0.4], ['E6', 0.1], ['R', 0.4], ['A6', 0.1], ['R', 0.4], ['E6', 0.1], ['R', 0.4], ['A6', 0.1], ['R', 0.4], ['E6', 0.1], ['R', 0.4], ['A6', 0.1], ['R', 0.4], ['E6', 0.1], ['R', 0.4]], { tempo: bpmList[b], wave: 'square', volume: 0.012 });
  }

  // ---- 拍クロック(1本だけ。段の境目でテンポが上がる)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < nBars && songT >= beatT[schedBar * 4] - LEAD) { playBar(schedBar); schedBar++; }
    while (beatN + 1 < endBeat && songT >= beatT[beatN + 1]) {
      beatN++; beatPulse = 1;
      if (!demoMode) {
        for (var s = 1; s < STAGE_START.length; s++) {
          if (beatN === STAGE_START[s] - 4) annT = beatT[STAGE_START[s]] - songT;
          if (beatN === STAGE_START[s] - 1) { game.audio.play('se_powerup', 0.4); sfx(392, 0.4, { wave: 'square', volume: 0.04, slide: 500 }); flashT = 0.45; }
          if (beatN === STAGE_START[s]) {
            stage = s; maxStage = s;
            game.fx.popup('x' + (s + 1), W / 2, CEIL_Y + 160, { color: C.pink, size: 96 });
          }
        }
      }
    }
    for (var i = 0; i < logs.length; i++) {
      var g = logs[i];
      if (!g.warned && songT >= g.t - spbAt(g.beat)) {
        g.warned = true;
        if (g.type === 'U') sfx(880, 0.06, { wave: 'square', volume: 0.05, slide: 400 });
        else if (g.type === 'D') sfx(330, 0.09, { wave: 'square', volume: 0.06, slide: -160 });
        else { sfx(660, 0.04, { wave: 'triangle', volume: 0.06 }); sfx(990, 0.04, { wave: 'triangle', volume: 0.05 }); }
      }
      if (g.st === 0 && songT > g.t + GOOD_W) crash(g, 'late');
    }
  }

  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }

  function nearest(t) {
    var best = null, bd = 9;
    for (var i = 0; i < logs.length; i++) {
      var g = logs[i];
      if (g.st !== 0) continue;
      var d = Math.abs(t - g.t);
      if (d < bd) { bd = d; best = g; }
    }
    return best && bd <= GOOD_W ? { g: best, d: bd } : null;
  }

  // ---- 払う(向き → 跳ぶ/潜る/よける) ----
  function doSwipe(dir) {
    if (!running || over) return 'none';
    var kind = dir === 'up' ? 'U' : dir === 'down' ? 'D' : 'S';
    act = { type: kind, t: songT };
    var n = nearest(songT);
    if (!n) {
      sfx(kind === 'U' ? 523 : kind === 'D' ? 262 : 392, 0.06, { wave: 'triangle', volume: 0.05, slide: kind === 'U' ? 200 : kind === 'D' ? -100 : 0 });
      return 'free';
    }
    if (n.g.type !== kind) { crash(n.g, 'wrong'); return 'wrong'; }
    passLog(n.g, n.d <= PERF_W);
    return 'hit';
  }

  function passLog(g, perfect) {
    if (stopT > 0) endStop();
    g.st = 1; g.perf = perfect;
    cleared++; combo++; if (combo > maxCombo) maxCombo = combo;
    var mult = 1 + stageOf(g.beat);
    score += ((perfect ? 100 : 60) + combo * 10) * mult;
    if (perfect) perfects++; else goods++;
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.pink : C.sky);
    var y = WATER_Y - 260;
    if (!demoMode) game.feedback.good(OTTER_X + 60, y, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.pink : C.sky, count: perfect ? 14 : 8, volume: 0.3 });
    else game.fx.burst(OTTER_X + 60, y, { color: C.yel, count: 10, speed: 260 });
    if (g.type === 'U' && !demoMode) game.audio.play('se_jump', 0.3);
    game.fx.burst(OTTER_X, WATER_Y, { color: C.wh, count: 10, speed: 280 });
    if (!demoMode && !milestone && cleared >= 8) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(cleared + ' / ' + logs.length, W / 2, WATER_Y - 420, { color: C.yel, size: 84 });
    }
  }

  function stageOf(beat) {
    var s = 0;
    for (var i = 0; i < STAGE_START.length; i++) if (beat >= STAGE_START[i]) s = i;
    return s;
  }

  function crash(g, kind) {
    if (stopT > 0) endStop();
    if (over) return;
    g.st = 2; g.kind = kind;
    misses++; combo = 0;
    stopT = HIT_STOP; stopInfo = { g: g, x: logX(g) }; dizzyT = HIT_STOP + 0.4;
    act = { type: '', t: -9 };
    say('MISS', C.red);
    sfx(131, 0.3, { wave: 'sawtooth', volume: 0.08, slide: -50 });
  }

  function endStop() {
    if (!stopInfo) { stopT = 0; return; }
    stopT = 0; stopInfo = null;
    if (!demoMode) game.feedback.bad(OTTER_X, WATER_Y - 120, { text: null, shake: 10 });
    else game.fx.shake(6, 0.14);
    game.fx.burst(OTTER_X + 80, WATER_Y, { color: C.wh, count: 16, speed: 360 });
    if (!demoMode && misses >= MAX_MISS) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 400 + (MAX_MISS - 1 - misses) * 150;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 8; i++) game.fx.burst(rnd(120, 960), rnd(300, 1000), { color: RAINBOW[i % RAINBOW.length], count: 16, speed: 420 });
    } else if (!demoMode) {
      game.audio.stopBgm();
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (dizzyT > 0) dizzyT -= dt;
    if (flashT > 0) flashT -= dt;
    if (annT > 0) annT -= dt;
    if (swipeFx && (swipeFx.t -= dt) <= 0) swipeFx = null;
    for (var b = bubbles.length - 1; b >= 0; b--) { bubbles[b].y -= dt * 260; bubbles[b].a -= dt * 1.6; if (bubbles[b].a <= 0) bubbles.splice(b, 1); }
    if (stopT > 0) { stopT -= dt; if (stopT <= 0) endStop(); }
    if (!demoMode && !over && running && songT >= endT && stopT <= 0 && !stopInfo) finish(misses < MAX_MISS);
    if (!demoMode && !over && songT > TIME_LIMIT + 1) finish(misses < MAX_MISS);
  }

  // ---- 描画 ----
  function logX(g) { return OTTER_X + PXB * (g.beat - beatPos(songT)); }

  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 5, y + 5, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x - 3, y, { size: sz, color: C.wh, bold: true, align: a });
    game.draw.text(str, x + 3, y, { size: sz, color: C.wh, bold: true, align: a });
    game.draw.text(str, x, y - 3, { size: sz, color: C.wh, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function hcap(x, y, w, h, col, edge) {
    var r = h / 2;
    var e = edge === undefined ? 6 : edge;
    if (e > 0) { game.draw.rect(x + r, y - e, w - 2 * r, h + 2 * e, C.wh); game.draw.circle(x + r, y + r, r + e, C.wh); game.draw.circle(x + w - r, y + r, r + e, C.wh); }
    game.draw.rect(x + r, y, w - 2 * r, h, col);
    game.draw.circle(x + r, y + r, r, col);
    game.draw.circle(x + w - r, y + r, r, col);
  }
  function vcap(x, y, w, h, col, edge) {
    var r = w / 2;
    var e = edge === undefined ? 6 : edge;
    if (e > 0) { game.draw.rect(x - e, y + r, w + 2 * e, h - 2 * r, C.wh); game.draw.circle(x + r, y + r, r + e, C.wh); game.draw.circle(x + r, y + h - r, r + e, C.wh); }
    game.draw.rect(x, y + r, w, h - 2 * r, col);
    game.draw.circle(x + r, y + r, r, col);
    game.draw.circle(x + r, y + h - r, r, col);
  }
  function spike(x, y, s, up, col) {
    var d = up ? -1 : 1;
    for (var i = 0; i < 4; i++) {
      var w = s * (1 - i / 4);
      game.draw.rect(x - w / 2 - 3, y + d * i * s * 0.32 - 3, w + 6, s * 0.32 + 6, C.wh);
    }
    for (i = 0; i < 4; i++) {
      var w2 = s * (1 - i / 4);
      game.draw.rect(x - w2 / 2, y + d * i * s * 0.32, w2, s * 0.32, col || C.red);
    }
  }
  function star(x, y, s, col, a) {
    game.draw.rect(x - s, y - s / 4, s * 2, s / 2, col, a);
    game.draw.rect(x - s / 4, y - s, s / 2, s * 2, col, a);
  }

  function drawCave() {
    var t = game.time.elapsed;
    game.draw.gradient(0, WATER_Y, [[0, C.bg1], [0.6, C.bg0], [1, '#ffe8f6']]);
    // 光の柱(拍で明滅)
    for (var p = 0; p < 4; p++) {
      var px = 260 + p * 220 + Math.sin(t * 0.7 + p) * 20;
      game.draw.rect(px, CEIL_Y, 70 + p * 10, WATER_Y - CEIL_Y, C.wh, 0.22 + beatPulse * 0.15 + (flashT > 0 ? 0.3 : 0));
      game.draw.rect(px + 20, CEIL_Y, 26, WATER_Y - CEIL_Y, C.wh, 0.25);
    }
    // 奥の岩壁
    for (var r = 0; r < 7; r++) {
      var rx = 120 + r * 150, rh = 120 + (r * 53) % 110;
      hcap(rx, WATER_Y - rh, 170, rh + 40, r % 2 ? C.rock : C.rockD, 5);
    }
    // 天井のつらら岩(段々)
    game.draw.rect(0, 230, W, CEIL_Y - 230 + 40, C.rockD);
    for (var s = 0; s < 9; s++) {
      var sx = 40 + s * 125, sl = 60 + (s * 37) % 90;
      for (var k = 0; k < 4; k++) {
        var w = 70 - k * 16;
        game.draw.rect(sx - w / 2 - 4, CEIL_Y + 30 + k * sl / 4, w + 8, sl / 4 + 4, C.wh);
        game.draw.rect(sx - w / 2, CEIL_Y + 30 + k * sl / 4, w, sl / 4, C.rock);
      }
    }
    game.draw.rect(0, CEIL_Y + 30, W, 8, C.wh);
    // 左の滝の裏側(白い水の幕が流れ落ちる)
    for (var f = 0; f < 6; f++) {
      var fx = f * 26;
      var off = (t * 600 + f * 80) % 160;
      game.draw.rect(fx, 230, 22, WATER_Y - 230, f % 2 ? C.wh : '#bdf2ff', 0.85);
      for (var d = -1; d < 7; d++) game.draw.rect(fx + 4, 230 + off + d * 160, 12, 60, C.sky, 0.5);
    }
    game.draw.rect(156, 230, 10, WATER_Y - 230, C.wh, flashT > 0 ? 1 : 0.6);
    // 虹(しぶきにかかる)
    for (var c = 0; c < RAINBOW.length; c++) {
      var rr = 190 - c * 14;
      for (var a = 0; a <= 30; a++) {
        var an = Math.PI + (a / 30) * Math.PI;
        game.draw.rect(200 + Math.cos(an) * rr - 6, WATER_Y + Math.sin(an) * rr - 6, 12, 12, RAINBOW[c], 0.5);
      }
    }
    // 星のきらめき
    for (var st = 0; st < 10; st++) {
      var tw = (Math.sin(t * 3 + st * 1.7) + 1) / 2;
      star(200 + (st * 97) % 840, CEIL_Y + 140 + (st * 131) % 500, 12 + tw * 10, st % 2 ? C.yel : C.wh, 0.4 + tw * 0.6);
    }
  }

  function drawWaterBack() {
    game.draw.gradient(WATER_Y, H, [[0, C.water], [0.5, C.waterD], [1, '#155a9a']]);
    // 水底の石と水草
    for (var i = 0; i < 9; i++) {
      var x = (i * 137 + 40) % W, y = H - 160 + (i % 3) * 30;
      hcap(x, y, 120, 60, i % 2 ? '#7a6ad8' : '#5a8ae8', 4);
    }
    var t = game.time.elapsed;
    for (var k = 0; k < 7; k++) {
      var kx = 80 + k * 150;
      for (var s = 0; s < 6; s++) game.draw.rect(kx + Math.sin(t * 2 + s * 0.6 + k) * 10, H - 200 - s * 40, 14, 40, C.green, 0.8);
    }
  }

  function drawWaterFront() {
    var t = game.time.elapsed;
    game.draw.rect(0, WATER_Y, W, H - WATER_Y, C.water, 0.3);
    // 水面の白い波線(流れの速さで流れる)
    var flow = beatPos(songT) * PXB;
    for (var i = -1; i < 12; i++) {
      var x = ((i * 120 - flow) % (W + 120) + W + 120) % (W + 120) - 60;
      game.draw.rect(x, WATER_Y - 6 + Math.sin(t * 4 + i) * 3, 70, 10, C.wh, 0.9);
    }
    game.draw.rect(0, WATER_Y - 2, W, 4, C.wh, 0.7);
    for (var b = 0; b < bubbles.length; b++) game.draw.circle(bubbles[b].x, bubbles[b].y, bubbles[b].r, C.wh, Math.max(0, bubbles[b].a));
  }

  function drawLog(g, x, flash) {
    var t = game.time.elapsed;
    var bob = Math.sin(t * 4 + g.bob) * 6;
    var k = flash ? 1.15 : 1;
    var wd = flash ? C.wh : C.wood, wdD = flash ? C.wh : C.woodD, wdL = flash ? '#ffffff' : C.woodL;
    var near = !flash && g.st === 0 && Math.abs(g.t - songT) < spbAt(g.beat);
    if (g.type === 'U') {
      var w = 250 * k, h = 76 * k;
      hcap(x - w / 2, WATER_Y - h * 0.55 + bob, w, h, wd, 7);
      for (var r = 0; r < 3; r++) game.draw.rect(x - w / 2 + 40 + r * 60, WATER_Y - h * 0.45 + bob + 10, 40, 8, wdD);
      game.draw.circle(x + w / 2 - h / 2, WATER_Y - h * 0.05 + bob, h * 0.28, wdL);
    } else if (g.type === 'D') {
      // 流木の山: 積み重なった3本 + 赤いとげ枝
      var base = WATER_Y + 20 + bob;
      hcap(x - 150 * k, base - 80 * k, 300 * k, 80 * k, wd, 7);
      hcap(x - 120 * k, base - 160 * k, 240 * k, 80 * k, wdD, 7);
      hcap(x - 90 * k, base - 240 * k, 200 * k, 80 * k, wd, 7);
      spike(x - 80 * k, base - 240 * k, 54 * k, true, flash ? C.wh : C.red);
      spike(x + 10 * k, base - 250 * k, 64 * k, true, flash ? C.wh : C.red);
      spike(x + 90 * k, base - 230 * k, 50 * k, true, flash ? C.wh : C.red);
    } else {
      // 縦に立った流木: 水面の上にも下にも長い。上下に赤いとげ根
      var top = WATER_Y - 330 * k + bob, len = 620 * k;
      vcap(x - 40 * k, top, 80 * k, len, wd, 7);
      for (var q = 0; q < 4; q++) game.draw.rect(x - 22 * k, top + 80 + q * 120 * k, 44 * k, 10, wdD);
      spike(x, top - 4, 60 * k, true, flash ? C.wh : C.red);
      spike(x, top + len + 4, 60 * k, false, flash ? C.wh : C.red);
    }
    if (near) {
      var blink = Math.floor(t * 12) % 2 === 0;
      var lead = Math.max(0, (g.t - songT) / spbAt(g.beat));
      game.draw.circle(OTTER_X + 110, WATER_Y - 40, 40 + lead * 90, blink ? C.yel : C.wh, 0.25);
    }
  }

  function drawLogs() {
    for (var i = 0; i < logs.length; i++) {
      var g = logs[i];
      if (stopInfo && stopInfo.g === g) continue;
      var x = logX(g);
      if (x > W + 220 || x < -260) continue;
      drawLog(g, x, false);
    }
  }

  function drawOtter() {
    var t = game.time.elapsed;
    var px = 12;
    var art = Math.floor(t * 5) % 2 ? OT_B : OT_A;
    var k = (songT - act.t) / 0.42;
    var env = k < 0 ? 0 : k < 0.2 ? k / 0.2 : k < 0.65 ? 1 : k < 1 ? (1 - k) / 0.35 : 0;
    var dy = 0, sc = 1, x = OTTER_X;
    if (dizzyT > 0) { art = OT_DIZZY; x -= 110 * Math.min(1, dizzyT / 0.3); dy = -70 * Math.min(1, dizzyT / 0.3); }
    else if (over && won) { art = OT_JOY; dy = -Math.abs(Math.sin(t * 8)) * 80; }
    else if (env > 0 && act.type === 'U') { art = OT_JUMP; dy = -280 * env; }
    else if (env > 0 && act.type === 'D') { dy = 200 * env; if (Math.floor(t * 20) % 3 === 0) bubbles.push({ x: x + rnd(-40, 60), y: WATER_Y + dy, r: rnd(6, 14), a: 0.9 }); }
    else if (env > 0 && act.type === 'S') { dy = 90 * env; sc = 1 + 0.3 * env; }
    var bob = Math.sin(songT * 8) * 4;
    var w = 16 * px * sc, h = 8 * px * sc;
    var y = WATER_Y - h * 0.62 + dy + bob;
    // 白縁
    var WPAL = { b: C.wh, l: C.wh, k: C.wh, w: C.wh, p: C.wh };
    game.draw.sprite(art, WPAL, x - w / 2 - 6, y, px * sc, { anchor: 'topleft' });
    game.draw.sprite(art, WPAL, x - w / 2 + 6, y, px * sc, { anchor: 'topleft' });
    game.draw.sprite(art, WPAL, x - w / 2, y - 6, px * sc, { anchor: 'topleft' });
    game.draw.sprite(art, WPAL, x - w / 2, y + 6, px * sc, { anchor: 'topleft' });
    game.draw.sprite(art, OPAL, x - w / 2, y, px * sc, { anchor: 'topleft' });
    if (dizzyT > 0) for (var s = 0; s < 3; s++) star(x + Math.cos(t * 8 + s * 2.1) * 70, y - 40 + Math.sin(t * 8 + s * 2.1) * 20, 14, C.yel, 1);
  }

  function drawStop() {
    if (!(stopT > 0 && stopInfo)) return;
    var blink = Math.floor(stopT * 20) % 2 === 0;
    drawLog(stopInfo.g, stopInfo.x, blink);
  }

  function drawSwipeFx() {
    if (!swipeFx) return;
    var a = swipeFx.t / 0.25;
    var dx = swipeFx.dir === 'left' ? -1 : swipeFx.dir === 'right' ? 1 : 0;
    var dy = swipeFx.dir === 'up' ? -1 : swipeFx.dir === 'down' ? 1 : 0;
    for (var i = 0; i < 6; i++) game.draw.circle(swipeFx.x + dx * i * 30, swipeFx.y + dy * i * 30, 22 - i * 3, swipeFx.ok ? C.yel : C.wh, a * 0.8);
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#ff8ac4'], [1, C.pink]]);
    game.draw.rect(0, 222, W, 8, C.wh);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 78, 46, C.pink, 'left');
    txt('BEST ' + prevBest, 40, 140, 30, C.sky, 'left');
    txt(cleared + ' / ' + logs.length, W - 40, 78, 46, C.pink, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.circle(W - 70 - m * 56, 140, 22, C.wh);
      game.draw.circle(W - 70 - m * 56, 140, 16, m < misses ? C.ink : C.yel);
    }
    // 速さ札(段の山形)。次の段の1小節前から点滅
    for (var s = 0; s < 3; s++) {
      var lit = s <= stage;
      var next = s === stage + 1 && annT > 0 && Math.floor(game.time.elapsed * 8) % 2 === 0;
      var cx = W / 2 - 110 + s * 110;
      for (var c = 0; c < 2; c++) {
        game.draw.line(cx - 30 + c * 24, 150, cx - 6 + c * 24, 175, lit || next ? C.wh : '#ffc0dc', 10);
        game.draw.line(cx - 6 + c * 24, 175, cx - 30 + c * 24, 200, lit || next ? C.wh : '#ffc0dc', 10);
      }
    }
    // 拍の点
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) game.draw.circle(W / 2 - 90 + b * 60, 110, b === inBar ? 16 : 9, b === inBar ? C.wh : '#ffc0dc');
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 62, 34, C.yel);
  }

  function drawScene() {
    drawCave();
    drawWaterBack();
    drawLogs();
    drawStop();
    drawOtter();
    drawWaterFront();
    drawSwipeFx();
    if (flashT > 0) {
      for (var c = 0; c < 3; c++) {
        var ax = ((1 - flashT / 0.45) * W * 1.4) - 200 + c * 90;
        game.draw.line(ax, WATER_Y - 520, ax + 60, WATER_Y - 450, C.wh, 18);
        game.draw.line(ax + 60, WATER_Y - 450, ax, WATER_Y - 380, C.wh, 18);
      }
    }
    if (judgeT > 0) txt(judgeW, W / 2 + 120, Math.round(H * 0.3), 84, judgeC);
  }

  // ---- ATTRACT: 実ロジックで3本を払い抜け、4本目で向きを間違えてぶつかる ----
  var demo = { t: 0, press: 0, dir: 'up', hx: 700, hy: 1500 };
  var DEMO_LEN = 8 * 0.6 + 0.9;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < logs.length; i++) {
      var g = logs[i];
      if (g.st !== 0 || g.tried) continue;
      var want = g.err ? 'down' : g.type === 'U' ? 'up' : g.type === 'D' ? 'down' : (i % 2 ? 'left' : 'right');
      demo.dir = want;
      if (songT >= g.t - 0.004) {
        g.tried = true; demo.press = 0.22;
        doSwipe(want);
        swipeFx = { x: 700, y: 1500, dir: want, t: 0.25, ok: !g.err };
      }
      break;
    }
    if (demo.press > 0) demo.press -= dt;
    var k = demo.press > 0 ? 1 - demo.press / 0.22 : 0;
    var dx = demo.dir === 'left' ? -1 : demo.dir === 'right' ? 1 : 0;
    var dy = demo.dir === 'up' ? -1 : demo.dir === 'down' ? 1 : 0;
    demo.hx = 700 + dx * 200 * k;
    demo.hy = 1500 + dy * 200 * k;
    tickWorld(dt);
    if (songT > 8 * 0.6 + 0.6) running = false;
  }

  // ---- 入力: 押して70px動いた瞬間に払いを判定(離すのを待たない) ----
  function fire(dir, x, y) {
    var r = doSwipe(dir);
    swipeFx = { x: x, y: y, dir: dir, t: 0.25, ok: r === 'hit' };
    return r;
  }
  function dirOf(dx, dy) {
    if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  }

  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    swipe = { x0: x, y0: y, id: id, fired: false };
    game.fx.burst(x, y, { color: C.wh, count: 2, speed: 60 });
  });
  game.onMove(function (x, y, id) {
    if (!swipe || swipe.fired || swipe.id !== id || state !== S.PLAYING) return;
    var dx = x - swipe.x0, dy = y - swipe.y0;
    if (dx * dx + dy * dy < 70 * 70) return;
    swipe.fired = true;
    var r = fire(dirOf(dx, dy), x, y);
    game.fx.burst(x, y, { color: r === 'hit' ? C.yel : r === 'free' ? C.wh : C.red, count: r === 'hit' ? 8 : 4, speed: 200 });
  });
  game.onRelease(function (x, y, id) {
    if (!swipe || swipe.id !== id) return;
    var s = swipe;
    swipe = null;
    if (s.fired || state !== S.PLAYING || over) return;
    var dx = x - s.x0, dy = y - s.y0;
    if (dx * dx + dy * dy >= 30 * 30) {
      var r = fire(dirOf(dx, dy), x, y);
      game.fx.burst(x, y, { color: r === 'hit' ? C.yel : C.wh, count: 4, speed: 160 });
    } else game.audio.play('se_tap', 0.15);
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
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 13 });
      txt(TITLE, W / 2, 100 + Math.sin(t * 3) * 5, 104, C.yel);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 184, 38, C.wh);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, Math.round(H * 0.82), 56, C.pink);
      else txt('TAP TO START', W / 2, Math.round(H * 0.82), 52, C.sky);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(64, 284, W - 128, 892, C.wh);
      game.draw.rect(76, 296, W - 152, 868, '#fff6fb');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.pink : C.ink);
      txt('SCORE ' + score, W / 2, 530, 64, C.sky);
      txt(cleared + ' / ' + logs.length, W / 2, 625, 60, C.pink);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 715, 36, C.ink);
      txt('x' + (maxStage + 1) + '   ' + maxCombo + ' COMBO', W / 2, 795, 44, C.orange);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 890, 62, C.yel);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 890, 46, C.sky);
      if (!won) txt('あと' + Math.max(1, logs.length - cleared - misses) + '本', W / 2, 985, 58, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1080, 42, C.ink);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, logs: cleared, total: logs.length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, stage: maxStage + 1 };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.82), 120, C.pink);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.82), 110, won ? C.pink : C.ink);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
