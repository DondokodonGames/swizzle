// K-X-0021v2-iron-bridge-bolt-scrub.js
// 鉄橋ボルトの錆こすり — ボルトの縁を1拍に1往復ずつ指でこすり、拍の頭に手前の端へ戻る往復で錆を落とす。2小節ごとに拍が速くなる
// 操作: 大きなボルトの上側の縁(点線の弧)を、左の白い端から右の水色の端まで指でこすって戻る。右の端まで届いて左の端へ折り返す瞬間が拍の頭ちょうどならPERFECT、少しずれるとGOOD(錆が1枚はがれる)。拍の頭から外れた折り返しは空こすり(ギギッ)。拍の頭に折り返しが無いとその拍はMISS。弧の上を黄色い点が拍の速さで往復して見せる。1本のボルトは1小節(4拍)で、3拍以上決めるとゆるんで外れる。2本ごとに拍が速くなる(1拍前に笛が鳴り、拍の数字と振り子が点滅して予告)。前奏の1小節は合図の槌の音を聞いてこすり始めてよい(判定なし)
// 終わり: 100→116→132BPMの7小節(約15秒・ボルト6本)を終えて4本以上ゆるめばCLEAR(判定の点×速さの倍率+ゆるめたボルトのボーナス)。ゆるまないボルトが3本でGAME OVER
// @mechanic: rub
// @theme: iron_bridge_bolt_rust_scrub_tempo
// 世界観: 川に架かる古い鉄道の鉄橋の点検で、ヘルメットに反射ベストと安全帯をつけた保線員が、継ぎ目の板のボルトの縁の錆をワイヤーブラシで拍に乗ってこすり落とし、一本ずつゆるめて交換に備える
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・ゆるめたボルトの数・PERFECT/GOOD/MISS数・空こすりの数・最大連続
// スタイル: 8bit PC MONITOR
// @art-direction: metal
var STYLE = { bg: ['#000014', '#00103a'], main: ['#30ffff', '#ffff40', '#ff3030'], accent: ['#ffffff', '#ff40ff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit PC MONITOR: 高解像度・8色ベタ。細い線の線画、二重線のテキスト枠UI、中間色は市松/横縞のディザで作る
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], cyan: STYLE.main[0], yellow: STYLE.main[1], red: STYLE.main[2],
    white: STYLE.accent[0], mag: STYLE.accent[1],
    black: '#000000', blue: '#2040ff', green: '#30ff60', gray: '#8888aa', grayD: '#44445e', navy: '#000a3a'
  };
  var FONT = 'monospace';

  var TITLE = 'BOLT SCRUB';
  var BAR_BPM = [100, 100, 100, 116, 116, 132, 132];   // 前奏 + ボルト6本(2本ごとに加速)
  var DEMO_BPM = [100, 100, 116];
  var LEAD = 0.06;
  var PERF_W = 0.065, GOOD_W = 0.13;
  var TIME_LIMIT = 15;               // 100BPM×3小節 + 116BPM×2小節 + 132BPM×2小節 = 約14.97秒。放置でも READY 0.8 + 15 + 余韻 1.6 = 17.4秒
  var STUCK_MAX = 3, NEED_LOOSE = 4;
  var HIT_STOP = 0.4, OUTRO = 1.6;
  var BX = 540, BY = Math.round(H * 0.65);       // 大きなボルトの中心
  var HEX_R = 200, TRACK_R = 268;
  var A0 = 210, SPAN = 120;                      // 弧: 左の端(210°)〜右の端(330°)
  var NEAR = 0.3, FAR = 0.7, HYS = 0.06;
  var BRIDGE_Y = Math.round(H * 0.14), BRIDGE_H = Math.round(H * 0.22);
  var ZOOM_Y = Math.round(H * 0.385), ZOOM_H = Math.round(H * 0.4);
  var STRIP_Y = Math.round(H * 0.81);
  var BANNER_Y = Math.round(H * 0.5);

  // 伴奏(オリジナル): 矩形波の旋律 + 三角波のベース。拍の頭に軽い打音
  var MEL = [
    [['E5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 0.5], ['E5', 0.5], ['D5', 1]],
    [['C5', 0.5], ['D5', 0.5], ['E5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 1]],
    [['A5', 0.5], ['B5', 0.5], ['C6', 1], ['B5', 0.5], ['A5', 0.5], ['E5', 1]],
    [['D5', 0.5], ['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 1]]
  ];
  var BASS = [['A2', 0.5], ['A3', 0.5], ['E2', 0.5], ['E3', 0.5], ['G2', 0.5], ['G3', 0.5], ['D2', 0.5], ['D3', 0.5]];
  var TICKS = [['C7', 0.08], ['R', 0.92], ['G6', 0.08], ['R', 0.92], ['G6', 0.08], ['R', 0.92], ['G6', 0.08], ['R', 0.92]];

  // ---- スプライト(8色) ----
  var INSP_A = [
    '...yyyy...', '..yyyyyy..', '.yyyyyyyy.', '...wwww...', '...wkwk...', '...wwww...', '..rmrrmr..', '.rrmyymrr.',
    '.rrrmmrrr.', 'w.rmyymr.w', '..rrrrrr..', '..bbbbbb..', '..bb..bb..', '..bb..bb..', '.www..www.'
  ];
  var INSP_B = [
    '...yyyy..w', '..yyyyyy.w', '.yyyyyyyyr', '...wwww.r.', '...wkwkr..', '...wwwwr..', '..rmrrmr..', '.rrmyymr..',
    '.rrrmmrr..', 'w.rmyymr..', '..rrrrrr..', '..bbbbbb..', '..bb..bb..', '..bb..bb..', '.www..www.'
  ];
  var INSP_PAL = { y: '#ffff40', w: '#ffffff', k: '#000000', r: '#ff3030', m: '#ff40ff', b: '#2040ff' };
  var BRUSH = ['..yy..', '..yy..', '..yy..', 'yyyyyy', 'wwwwww', 'w.w.w.', 'w.w.w.'];
  var WRENCH = ['.w...w', '.ww.ww', '..www.', '..w...', '.w....', 'w.....'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bpms, beatT, nBeats, endT, running, songT, beatN, schedBar, readyT, beatPulse;
  var credit, judged, res, loose, stuck, cur;
  var tr, fingerOn, fx, fy, lastS;
  var over, won, outroT, score, perfects, goods, misses, sloppy, combo, maxCombo, prevBest, milestone;
  var judgeW, judgeC, judgeT, stopT, flakeT, cueT, popT, screechT, hammerT;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    bpms = demoMode ? DEMO_BPM : BAR_BPM;
    beatT = [0];
    for (var n = 0; n < bpms.length * 4; n++) beatT.push(beatT[n] + 60 / bpms[Math.floor(n / 4)]);
    nBeats = bpms.length * 4;
    endT = beatT[nBeats];
    running = demoMode; songT = demoMode ? -0.2 : 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0;
    credit = []; judged = []; for (var i = 0; i <= nBeats; i++) { credit.push(0); judged.push(false); }
    res = []; for (var k = 0; k < bpms.length; k++) res.push('');
    loose = 0; stuck = 0; cur = 1;
    tr = { s: null, dir: 0, ext: 0, extT: 0, s0: 0, far: false };
    fingerOn = false; fx = BX; fy = BY - TRACK_R; lastS = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; sloppy = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; milestone = false;
    judgeW = ''; judgeC = C.white; judgeT = 0; stopT = 0; flakeT = 0; cueT = 0; popT = 0; screechT = 0; hammerT = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }
  function barAt(t) { for (var b = bpms.length - 1; b >= 0; b--) if (t >= beatT[b * 4]) return b; return 0; }
  function spbAt(t) { return 60 / bpms[Math.max(0, Math.min(bpms.length - 1, barAt(t)))]; }
  function stageMul(b) { return bpms[b] >= 132 ? 2 : bpms[b] >= 116 ? 1.5 : 1; }
  function boltCredits(k) { var c = 0; for (var n = k * 4; n < k * 4 + 4; n++) c += credit[n] ? 1 : 0; return c; }

  // ---- 伴奏(小節頭に、その小節の速さで1小節ずつ) ----
  function playBar(b) {
    if (demoMode || over) return;
    var bpm = bpms[b];
    game.audio.melody(TICKS, { tempo: bpm, wave: 'square', volume: 0.035 });
    if (b === 0) { game.audio.melody([['R', 4]], { tempo: bpm, wave: 'square', volume: 0.01, bass: BASS, bassWave: 'triangle', bassVolume: 0.12 }); return; }
    game.audio.melody(MEL[(b - 1) % 4], { tempo: bpm, wave: 'square', volume: 0.05, bass: BASS, bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本。小節ごとにBPMが段階的に上がる) ----
  function onBeat(n) {
    beatPulse = 1;
    if (over) return;
    if (n < 4) { hammerT = 0.15; sfx(n === 0 ? 1760 : 1320, 0.05, { wave: 'square', volume: 0.06 }); }
    // 加速の予告: 次の小節で速さが変わるなら、その1拍前に笛と点滅
    if (n % 4 === 3 && n + 1 < nBeats && bpms[(n + 1) / 4] !== bpms[(n - 3) / 4]) {
      cueT = 60 / bpms[(n - 3) / 4];
      sfx('E6', 0.12, { wave: 'square', volume: 0.06 });
      sfx('A6', 0.2, { wave: 'square', volume: 0.05, slide: 300 });
      if (!demoMode) game.fx.popup('' + bpms[(n + 1) / 4], W - 150, 300, { color: C.yellow, size: 72 });
    }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bpms.length && songT >= beatT[schedBar * 4] - LEAD) { playBar(schedBar); schedBar++; }
    while (beatN + 1 <= nBeats && songT >= beatT[beatN + 1]) { beatN++; onBeat(beatN); }
    if (over) return;
    // 拍の頭に折り返しが無かった拍
    for (var n = 4; n < nBeats; n++) {
      if (judged[n] || songT <= beatT[n] + GOOD_W) continue;
      judged[n] = true;
      if (!credit[n]) {
        misses++; combo = 0;
        say('MISS', C.red);
        sfx(140, 0.08, { wave: 'square', volume: 0.06 });
      }
    }
    // ボルトの結果: そのボルトの最後の拍の窓が閉じたら
    for (var k = 1; k < bpms.length; k++) {
      if (res[k] || songT <= beatT[k * 4 + 3] + GOOD_W + 0.01) continue;
      resolveBolt(k);
    }
  }

  function resolveBolt(k) {
    var c = boltCredits(k);
    if (c >= 3) {
      res[k] = 'loose'; loose++;
      score += Math.round(200 * stageMul(k));
      popT = 0.5;
      game.fx.burst(BX, BY, { color: C.green, count: 14, speed: 360 });
      if (!demoMode) {
        game.audio.play('se_powerup', 0.4);
        if (!milestone && loose >= 3) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup(loose + ' / ' + (bpms.length - 1), W / 2, ZOOM_Y + 60, { color: C.green, size: 80 });
        }
      }
    } else {
      res[k] = 'stuck'; stuck++;
      stopT = HIT_STOP;
      sfx(90, 0.4, { wave: 'sawtooth', volume: 0.08, slide: -30 });
    }
    cur = Math.min(bpms.length - 1, k + 1);
    if (k === bpms.length - 1 && stopT <= 0 && !demoMode) finish(loose >= NEED_LOOSE);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(300, 1300), { color: i % 2 ? C.yellow : C.cyan, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 往復の折り返し(本番もデモも同じ) ----
  function judgeStroke(tTurn) {
    var best = -1, bd = 9;
    for (var n = 0; n < nBeats; n++) {
      var d = Math.abs(tTurn - beatT[n]);
      if (d < bd) { bd = d; best = n; }
    }
    if (best < 4) {   // 前奏: 判定なし
      game.fx.burst(fx, fy, { color: C.cyan, count: 4, speed: 140 });
      sfx(1200, 0.03, { wave: 'square', volume: 0.04 });
      return 'free';
    }
    if (bd <= GOOD_W && !credit[best]) {
      var perfect = bd <= PERF_W;
      credit[best] = perfect ? 2 : 1;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      var b = Math.floor(best / 4);
      score += Math.round((perfect ? 100 : 60) * stageMul(b)) + Math.min(10, combo) * 5;
      if (perfect) perfects++; else goods++;
      flakeT = 0.3;
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.yellow : C.green);
      var px = BX + Math.cos(A0 * Math.PI / 180) * HEX_R, py = BY + Math.sin(A0 * Math.PI / 180) * HEX_R;
      if (demoMode) game.fx.burst(px, py, { color: C.red, count: 8, speed: 260 });
      else {
        game.feedback.good(px, py, { text: null, color: C.red, count: perfect ? 14 : 8, volume: 0.4 });
        if (combo > 0 && combo % 8 === 0) game.fx.popup('COMBO ' + combo, W / 2, ZOOM_Y + 140, { color: C.yellow, size: 64 });
      }
      return 'hit';
    }
    sloppy++; combo = 0; screechT = 0.25;
    sfx(2400, 0.1, { wave: 'sawtooth', volume: 0.04, slide: -600 });
    return 'off';
  }

  function arcS(x, y) {
    var dx = x - BX, dy = y - BY, r = Math.sqrt(dx * dx + dy * dy);
    if (r < 90 || r > 440) return null;
    var a = Math.atan2(dy, dx) * 180 / Math.PI;
    if (a < 0) a += 360;
    if (a < 90) a += 360;
    return Math.max(-0.4, Math.min(1.4, (a - A0) / SPAN));
  }
  function onTurn(kind, s, t) {
    if (kind === 'max') {
      if (s >= FAR) { tr.far = true; return 'far'; }
      return 'short';
    }
    if (s <= NEAR && tr.far) { tr.far = false; return judgeStroke(t); }
    if (s <= NEAR) tr.far = false;
    return 'short';
  }
  function feed(x, y) {
    var s = arcS(x, y);
    fx = x; fy = y;
    if (s === null) return 'none';
    lastS = s;
    if (tr.s === null) { tr.s = s; tr.s0 = s; tr.ext = s; tr.extT = songT; tr.dir = 0; return 'start'; }
    tr.s = s;
    var r = 'move';
    if (tr.dir === 0) {
      if (s - tr.s0 > HYS) { tr.dir = 1; tr.ext = s; tr.extT = songT; }
      else if (tr.s0 - s > HYS) { tr.dir = -1; tr.ext = s; tr.extT = songT; }
    } else if (tr.dir === 1) {
      if (s > tr.ext) { tr.ext = s; tr.extT = songT; }
      else if (tr.ext - s > HYS) { r = onTurn('max', tr.ext, tr.extT); tr.dir = -1; tr.ext = s; tr.extT = songT; }
    } else {
      if (s < tr.ext) { tr.ext = s; tr.extT = songT; }
      else if (s - tr.ext > HYS) { r = onTurn('min', tr.ext, tr.extT); tr.dir = 1; tr.ext = s; tr.extT = songT; }
    }
    return r;
  }
  function liftFinger() {
    var r = 'none';
    if (tr.s !== null && tr.dir === -1 && tr.ext <= NEAR && tr.far) r = onTurn('min', tr.ext, tr.extT);
    tr.s = null; tr.dir = 0;
    fingerOn = false;
    return r;
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (flakeT > 0) flakeT -= dt;
    if (cueT > 0) cueT -= dt;
    if (popT > 0) popT -= dt;
    if (screechT > 0) screechT -= dt;
    if (hammerT > 0) hammerT -= dt;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(BX, BY, { text: null, shake: 10 });
          if (stuck >= STUCK_MAX) finish(false);
          else if (res[bpms.length - 1]) finish(loose >= NEED_LOOSE);
        } else {
          game.fx.shake(6, 0.15);
        }
      }
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(loose >= NEED_LOOSE);
  }

  // ---- 描画(細線 + 8色 + ディザ) ----
  function circ(x, y, r, col, a) { if (r > 0) game.draw.circle(x, y, r, col, a); }
  function box(x, y, w, h, col) {
    game.draw.rect(x, y, w, h, C.black);
    game.draw.rect(x, y, w, 3, col); game.draw.rect(x, y + h - 3, w, 3, col);
    game.draw.rect(x, y, 3, h, col); game.draw.rect(x + w - 3, y, 3, h, col);
    game.draw.rect(x + 8, y + 8, w - 16, 2, col); game.draw.rect(x + 8, y + h - 10, w - 16, 2, col);
    game.draw.rect(x + 8, y + 8, 2, h - 16, col); game.draw.rect(x + w - 10, y + 8, 2, h - 16, col);
  }
  function dither(x, y, w, h, a, b, step) {
    game.draw.rect(x, y, w, h, a);
    var s = step || 8;
    for (var yy = 0; yy < h; yy += s) for (var xx = ((yy / s) % 2) * s; xx < w; xx += s * 2) game.draw.rect(x + xx, y + yy, s, s, b);
  }
  function txt(str, x, y, sz, col, align) {
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: FONT });
  }
  function arcPt(s, r) { var a = (A0 + s * SPAN) * Math.PI / 180; return { x: BX + Math.cos(a) * r, y: BY + Math.sin(a) * r }; }

  function drawBridge() {
    var t = game.time.elapsed;
    box(30, BRIDGE_Y, W - 60, BRIDGE_H, C.cyan);
    var x0 = 50, x1 = W - 50, top = BRIDGE_Y + 50, deck = BRIDGE_Y + BRIDGE_H - 110;
    // 川(横縞ディザ)
    for (var r = 0; r < 6; r++) game.draw.rect(42, deck + 40 + r * 12, W - 84, 6, r % 2 ? C.blue : C.navy);
    for (var w = 0; w < 6; w++) { var wx = 60 + ((w * 170 + t * 50) % 900); game.draw.rect(wx, deck + 52 + (w % 3) * 12, 40, 3, C.white); }
    // トラス(細線)
    game.draw.line(x0, top, x1, top, C.cyan, 3);
    game.draw.line(x0, deck, x1, deck, C.cyan, 4);
    for (var i = 0; i <= 8; i++) {
      var px = x0 + (x1 - x0) * i / 8;
      game.draw.line(px, top, px, deck, C.cyan, 2);
      if (i < 8) game.draw.line(px, i % 2 ? top : deck, px + (x1 - x0) / 8, i % 2 ? deck : top, C.cyan, 2);
    }
    // レール
    game.draw.line(x0, deck - 10, x1, deck - 10, C.white, 2);
    for (var k = 0; k < 24; k++) game.draw.rect(x0 + k * 41, deck - 14, 18, 6, C.grayD);
    // 継ぎ目の板(ボルト6本の位置)
    for (var b = 1; b < bpms.length; b++) {
      var bx = x0 + 80 + (b - 1) * 175, by = deck + 18;
      var col = res[b] === 'loose' ? C.green : res[b] === 'stuck' ? C.red : b === cur ? C.yellow : C.gray;
      game.draw.rect(bx - 14, by - 10, 28, 20, col);
    }
    // 保線員(ヘルメット・反射ベスト・安全帯)
    var ix = x0 + 80 + (cur - 1) * 175, iy = deck - 60 - beatPulse * 3;
    var art = fingerOn || flakeT > 0 ? INSP_B : INSP_A;
    game.draw.sprite(art, INSP_PAL, ix, iy, 6, { anchor: 'center' });
    game.draw.line(ix - 6, iy - 10, ix - 30, top, C.mag, 2);          // 安全帯の綱
    game.draw.rect(ix - 36, top - 4, 12, 10, C.mag);
  }

  function hexFill(cx, cy, R, colA, colB, rot) {
    var hh = R * 0.866;
    for (var y = -hh; y < hh; y += 4) {
      var hw = R - Math.abs(y) / 1.732;
      game.draw.rect(cx - hw, cy + y, hw * 2, 4, ((y + hh) / 4) % 2 < 1 ? colA : colB);
    }
    for (var i = 0; i < 6; i++) {
      var a1 = (i * 60 + rot) * Math.PI / 180, a2 = ((i + 1) * 60 + rot) * Math.PI / 180;
      game.draw.line(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R, cx + Math.cos(a2) * R, cy + Math.sin(a2) * R, C.white, 3);
    }
  }

  function drawZoom() {
    var t = game.time.elapsed;
    box(30, ZOOM_Y, W - 60, ZOOM_H, C.white);
    // 板の地(市松ディザ)
    dither(46, ZOOM_Y + 16, W - 92, ZOOM_H - 32, C.navy, '#001660', 16);
    // 座金
    for (var w = 0; w < 3; w++) {
      var rr = HEX_R + 24 + w * 2, n = 36, px = BX + rr, py = BY;
      for (var i = 1; i <= n; i++) {
        var a = i / n * Math.PI * 2, nx = BX + Math.cos(a) * rr, ny = BY + Math.sin(a) * rr;
        game.draw.line(px, py, nx, ny, C.gray, 2); px = nx; py = ny;
      }
    }
    var white = stopT > 0;
    var big = white ? 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.25 : 1;
    var rot = popT > 0 ? (0.5 - popT) * 120 : 0;
    hexFill(BX, BY, HEX_R * big, white ? C.white : C.gray, white ? C.white : C.grayD, rot);
    circ(BX, BY, 46, white ? C.white : C.grayD);
    game.draw.line(BX - 30, BY, BX + 30, BY, C.black, 4);
    // 錆(赤と黄の市松の斑)。拍を決めるたびに2枚ずつはがれる
    if (!white && cur >= 1) {
      var c = boltCredits(cur), left = Math.max(0, 8 - c * 2);
      for (var p = 0; p < left; p++) {
        var aa = (A0 + 8 + p * 14.5) * Math.PI / 180, rad = HEX_R - 30 - (p % 2) * 34;
        var rx = BX + Math.cos(aa) * rad, ry = BY + Math.sin(aa) * rad;
        dither(rx - 22, ry - 16, 44, 32, C.red, C.yellow, 8);
      }
      // 面の錆
      for (var q = 0; q < Math.ceil(left / 2); q++) dither(BX - 120 + q * 60, BY + 60 + (q % 2) * 30, 40, 24, C.red, C.mag, 8);
    }
    if (popT > 0) {
      game.draw.sprite(WRENCH, { w: C.green }, BX + 300, BY + 170, 16, { anchor: 'center' });
    }
    // こする弧(点線)と両端
    for (var d = 0; d <= 40; d++) {
      var ap = arcPt(d / 40, TRACK_R);
      game.draw.rect(ap.x - 4, ap.y - 4, 8, 8, d / 40 <= NEAR ? C.white : d / 40 >= FAR ? C.cyan : C.grayD);
    }
    var nA = arcPt(0, TRACK_R - 40), nB = arcPt(0, TRACK_R + 40), fA = arcPt(1, TRACK_R - 40), fB = arcPt(1, TRACK_R + 40);
    game.draw.line(nA.x, nA.y, nB.x, nB.y, C.white, 6);
    game.draw.line(fA.x, fA.y, fB.x, fB.y, C.cyan, 6);
    // 拍の速さで往復する黄色い点(拍の頭で左の端)
    if (running) {
      var b = barAt(songT), n = 0;
      for (var m = 0; m < nBeats; m++) if (songT >= beatT[m]) n = m;
      var ph = (songT - beatT[n]) / (beatT[n + 1] - beatT[n]);
      var gs = (1 - Math.cos(ph * Math.PI * 2)) / 2;
      var gp = arcPt(gs, TRACK_R);
      circ(gp.x, gp.y, 18 + beatPulse * 8, C.yellow);
      if (b === 0 && hammerT > 0) circ(nA.x, nA.y, 30, C.yellow, 0.6);
    }
    if (screechT > 0 && Math.floor(t * 20) % 2 === 0) {
      for (var e = 0; e <= 20; e++) { var sp = arcPt(e / 20, TRACK_R); game.draw.rect(sp.x - 6, sp.y - 6, 12, 12, C.red); }
    }
    // ブラシ(指の位置)
    if (fingerOn || demoMode) game.draw.sprite(BRUSH, { y: C.yellow, w: C.white }, fx, fy + 30, 9, { anchor: 'center' });
    if (white) circ(BX, BY, HEX_R * big + 20, C.white, 0.35);
  }

  function drawStrip() {
    box(30, STRIP_Y, W - 60, 230, C.mag);
    var n = 0;
    for (var m = 0; m < nBeats; m++) if (songT >= beatT[m]) n = m;
    var bar = Math.floor(n / 4);
    for (var i = 0; i < 4; i++) {
      var bn = bar * 4 + i, x = 90 + i * 150, y = STRIP_Y + 70;
      var col = bn < 4 ? C.grayD : credit[bn] === 2 ? C.yellow : credit[bn] === 1 ? C.green : judged[bn] ? C.red : C.gray;
      var on = running && n === bn && beatPulse > 0.3;
      game.draw.rect(x, y, 110, 90, on ? C.white : C.black);
      game.draw.rect(x + 8, y + 8, 94, 74, col);
    }
    // 振り子のメトロノーム + 今の速さ
    var bpm = bpms[Math.max(0, Math.min(bpms.length - 1, barAt(songT)))];
    var mx = W - 200, my = STRIP_Y + 190;
    var sw = running ? Math.sin((songT / spbAt(songT)) * Math.PI) * 0.6 : Math.sin(game.time.elapsed * 3) * 0.6;
    game.draw.line(mx - 60, my, mx + 60, my, C.white, 3);
    game.draw.line(mx - 60, my, mx - 30, STRIP_Y + 30, C.white, 3);
    game.draw.line(mx + 60, my, mx + 30, STRIP_Y + 30, C.white, 3);
    game.draw.line(mx, my - 10, mx + Math.sin(sw) * 130, my - 10 - Math.cos(sw) * 130, cueT > 0 && Math.floor(game.time.elapsed * 12) % 2 ? C.red : C.yellow, 5);
    txt('' + bpm, mx, STRIP_Y + 56, 44, cueT > 0 && Math.floor(game.time.elapsed * 12) % 2 ? C.red : C.cyan);
  }

  function drawHud(play) {
    game.draw.gradient(0, 230, [[0, C.bg1], [1, C.bg0]]);
    game.draw.rect(0, 224, W, 3, C.cyan);
    if (!play) return;
    txt('SCORE ' + score, 40, 60, 46, C.white, 'left');
    txt('BEST ' + prevBest, 40, 122, 30, C.yellow, 'left');
    for (var b = 1; b < bpms.length; b++) {
      var x = W - 470 + (b - 1) * 78, y = 70;
      var col = res[b] === 'loose' ? C.green : res[b] === 'stuck' ? C.red : b === cur ? C.yellow : C.grayD;
      hexFill(x, y, 26, col, col, 0);
    }
    txt(loose + ' / ' + (bpms.length - 1), W - 60, 140, 34, C.green, 'right');
    var progress = running ? Math.max(0, Math.min(1, songT / endT)) : 0;
    game.draw.rect(40, 180, W - 80, 16, C.grayD);
    game.draw.rect(40, 180, (W - 80) * progress, 16, C.cyan);
    if (combo >= 3) txt('COMBO ' + combo, W / 2 - 20, 140, 32, C.yellow);
  }

  function drawScene() {
    game.draw.gradient(0, H, [[0, C.bg0], [0.5, C.bg1], [1, C.bg0]]);
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, C.black, 0.25);
    drawBridge();
    drawZoom();
    drawStrip();
    if (judgeT > 0) txt(judgeW, W / 2, ZOOM_Y + 70, 64, judgeC);
  }

  // ---- ATTRACT: 1本目は拍どおりの往復でゆるめ、加速した2本目は元の速さのままこすって外し、ボルトが固まる ----
  var demo = { t: 0, x: BX, y: BY - TRACK_R, wasS: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > endT + 0.9) initGame(true);
    var gs;
    if (songT < beatT[8]) {
      var n = 0;
      for (var m = 0; m < nBeats; m++) if (songT >= beatT[m]) n = m;
      var ph = songT < 0 ? 0 : (songT - beatT[n]) / (beatT[n + 1] - beatT[n]);
      gs = (1 - Math.cos(ph * Math.PI * 2)) / 2;
    } else {
      gs = (1 - Math.cos(((songT - beatT[8]) / 0.6) * Math.PI * 2)) / 2;   // 速くなった拍に気づかず元の速さのまま
    }
    var p = arcPt(-0.05 + gs * 1.1, TRACK_R);
    fingerOn = true;
    feed(p.x, p.y);
    demo.x = p.x; demo.y = p.y;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    fingerOn = true;
    var r = feed(x, y);
    if (r === 'none') game.audio.tone('C4', 0.05, { wave: 'square', volume: 0.04 });
    else game.audio.tone('G5', 0.03, { wave: 'square', volume: 0.04 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || over || !fingerOn || readyT > 0) return;
    var r = feed(x, y);
    if (r === 'far') game.audio.tone('D6', 0.03, { wave: 'square', volume: 0.04 });
    else if (r === 'short') game.audio.tone('C5', 0.03, { wave: 'triangle', volume: 0.03 });
  });
  game.onRelease(function () {
    if (state !== S.PLAYING) return;
    var r = liftFinger();
    if (r === 'off' || r === 'none') game.audio.tone('A3', 0.04, { wave: 'triangle', volume: 0.03 });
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
      game.draw.hand(demo.x, demo.y, { press: true, scale: 14 });
      txt(TITLE, W / 2, 80 + Math.sin(t * 3) * 4, 88, C.yellow);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 170, 36, C.cyan);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 50, C.yellow);
      else txt('INSERT COIN', W / 2, H * 0.965, 46, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      box(70, 300, W - 140, 880, won ? C.green : C.red);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 96, won ? C.green : C.red);
      txt('SCORE ' + score, W / 2, 540, 62, C.white);
      txt(loose + ' / ' + (bpms.length - 1), W / 2, 640, 64, C.green);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 34, C.white);
      txt('COMBO ' + maxCombo, W / 2, 820, 46, C.yellow);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.yellow);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.yellow);
      if (!won && NEED_LOOSE - loose > 0) txt('あと' + (NEED_LOOSE - loose) + '本', W / 2, 1020, 58, C.red);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1110, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, loosened: loose, total: bpms.length - 1, perfect: perfects, good: goods, miss: misses, offStroke: sloppy, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, BANNER_Y, 110, C.yellow);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, BANNER_Y - 260, 100, won ? C.green : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
