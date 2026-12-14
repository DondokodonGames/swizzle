// K-X-0033v3-snow-base-chute-rope.js
// 除雪基地の雪落とし — 左右の落とし口の下を1拍ごとに往復する荷車。ランプの灯った側の真下で止まる拍の頭に、その側の綱を引いて雪を落として積む。2小節ごとにテンポが上がる
// 操作: 画面の下半分の左を押すと左の綱、右を押すと右の綱が引かれ、その落とし口から雪のかたまりが落ちる(押した瞬間で判定)。荷車は拍の頭ごとに左→右→左…と落とし口の真下で折り返す。ランプが灯って輪が縮んでいく落とし口の真下に荷車が来る拍の頭で、その側を押すとPERFECT/GOOD(荷車の上の雪のずれをpxで表示)。灯っていない拍・反対の綱・拍から外れた引きは雪が線路にこぼれてMISS。灯った拍を逃してもMISS。2小節ごとに荷車が雪山へ荷をあけ、その1拍前に汽笛と速さの札の点滅でテンポアップを予告する
// 終わり: 前奏1小節+8小節(100→116→132→148BPM・約18秒・灯る拍21回)を終えて MISS 4回以内ならCLEAR(判定点×速さの倍率+連続+雪山の高さボーナス)。MISS 5回でGAME OVER
// @mechanic: drop_timing
// @theme: snow_base_shuttle_cart_chute_rope
// 世界観: 豪雪の町はずれの除雪基地で、雪運びの係が高架の雪箱から下がる左右の綱を両手で握り、下の線路を往復する荷車が灯った落とし口の真下に来る拍ごとに綱を引いて雪を落とし、積んだ雪を裏の雪山へ運ばせる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・積んだ雪の数・雪山の高さ・PERFECT/GOOD/MISS数・到達テンポ・最大連続
// スタイル: 8bit HOME
// @art-direction: ice
var STYLE = { bg: ['#06061e', '#1c3484'], main: ['#fcfcfc', '#78c4fc', '#e45c10'], accent: ['#fcbc3c', '#000000'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HOME: 8×8の粗いドット、輪郭線なし、背景はタイルの反復(レンガ・雪の結晶)、スクロールは降る雪の1方向だけ
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], snow: STYLE.main[0], ice: STYLE.main[1], red: STYLE.main[2],
    amber: STYLE.accent[0], black: STYLE.accent[1], brick: '#a83c18', navy: '#0c1a5c', grey: '#7c7c7c', greyD: '#3c3c3c'
  };
  var FONT = 'monospace';

  var TITLE = 'SNOW DROP';
  var BAR_BPM = [100, 100, 100, 116, 116, 132, 132, 148, 148];      // 小節0は前奏
  var TARGETS = [null, [0, 2], [0, 1, 2], [1, 3], [0, 1, 2], [0, 3], [1, 2], [0, 1, 3], [0, 1, 2, 3]];
  var DEMO_BARS = 3;
  var NBARS = BAR_BPM.length;
  var TIME_LIMIT = 18;            // 2.4×3 + 2.07×2 + 1.82×2 + 1.62×2 = 約18.2秒。放置でも READY 0.8 + 18.2 + 余韻 1.6 = 20.6秒
  var PERF_W = 0.06, GOOD_W = 0.12;
  var MAX_MISS = 5;
  var LEAD = 0.06;
  var HIT_STOP = 0.4, OUTRO = 1.6;
  var CX = 540, AMP = 230;
  var CHUTE_Y = Math.round(H * 0.27), RAIL_Y = Math.round(H * 0.60), BED_Y = RAIL_Y - 136;
  var HANDLE_Y = Math.round(H * 0.82);
  var FALL = 0.16;

  // 伴奏(オリジナル): 矩形波の旋律 + 三角波ベース + 拍の頭の打音。小節ごとにその小節の速さで鳴らす
  var MEL = [
    [['E5', 0.5], ['G5', 0.5], ['C6', 1], ['B5', 0.5], ['G5', 0.5], ['E5', 1]],
    [['F5', 0.5], ['A5', 0.5], ['C6', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 1]],
    [['D5', 0.5], ['E5', 0.5], ['G5', 1], ['A5', 0.5], ['G5', 0.5], ['D5', 1]],
    [['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['C6', 0.5], ['B5', 1], ['C6', 1]]
  ];
  var BASS = [['C3', 0.5], ['C4', 0.5], ['G2', 0.5], ['G3', 0.5], ['A2', 0.5], ['A3', 0.5], ['F2', 0.5], ['F3', 0.5]];
  var TICK = [['C7', 0.06], ['R', 0.94], ['G6', 0.06], ['R', 0.94], ['G6', 0.06], ['R', 0.94], ['G6', 0.06], ['R', 0.94]];
  var WHISTLE = [['A5', 0.25], ['R', 0.75], ['A5', 0.25], ['R', 0.75], ['A5', 0.25], ['R', 0.75], ['E6', 0.5], ['R', 0.5]];

  // ---- スプライト(8bit: 少色・輪郭なし) ----
  var MAN_A = ['...rrrr...', '..rrrrrr..', '.rrwwwwrr.', '.rwkwwkwr.', '.rwwwwwwr.', '..rrrrrr..', 'w.rrrrrr.w', 'wrrrrrrrrw', '..rrrrrr..', '..bb..bb..', '..bb..bb..', '.kkk..kkk.'];
  var MAN_L = ['...rrrr...', '..rrrrrr..', '.rrwwwwrr.', '.rwkwwkwr.', '.rwwwwwwr.', '..rrrrrr..', '..rrrrrr.w', '.rrrrrrrrw', 'wrrrrrrr..', 'w.bb..bb..', '..bb..bb..', '.kkk..kkk.'];
  var MAN_R = ['...rrrr...', '..rrrrrr..', '.rrwwwwrr.', '.rwkwwkwr.', '.rwwwwwwr.', '..rrrrrr..', 'w.rrrrrr..', 'wrrrrrrrr.', '..rrrrrrrw', '..bb..bb.w', '..bb..bb..', '.kkk..kkk.'];
  var CART = ['aaaaaaaaaaaaaa', 'abbbbbbbbbbbba', 'abwkbbbbbbwkba', 'abbbbbbbbbbbba', '.aaaaaaaaaaaa.', '..kk......kk..', '.kggk....kggk.', '..kk......kk..'];
  var PAL = { r: '#e45c10', w: '#fcfcfc', k: '#000000', b: '#1c3484', a: '#fcbc3c', g: '#7c7c7c' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, readyT, schedBar, beatN, beatPulse, beatT, nBeats, endT, barCount;
  var tgts, nextT, falling, stack, spills, dumps, mountH, spillCool;
  var over, won, outroT, score, perfects, goods, misses, combo, maxCombo, prevBest, milestone, loaded;
  var judgeW, judgeC, judgeT, stopT, stopX, stopY, pullL, pullR, cueT, dumpFx;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    barCount = demoMode ? DEMO_BARS : NBARS;
    beatT = [0];
    for (var n = 0; n < barCount * 4; n++) beatT.push(beatT[n] + 60 / BAR_BPM[Math.floor(n / 4)]);
    nBeats = barCount * 4; endT = beatT[nBeats];
    running = demoMode; songT = demoMode ? -0.3 : 0; readyT = demoMode ? 0 : 0.8;
    schedBar = 0; beatN = -1; beatPulse = 0;
    tgts = [];
    for (var b = 1; b < barCount; b++) {
      for (var i = 0; i < TARGETS[b].length; i++) {
        var gb = b * 4 + TARGETS[b][i];
        tgts.push({ n: gb, t: beatT[gb], side: gb % 2 === 0 ? -1 : 1, res: '' });
      }
    }
    nextT = 0; falling = []; stack = []; spills = []; dumps = 0; mountH = 0; spillCool = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; milestone = false; loaded = 0;
    judgeW = ''; judgeC = C.snow; judgeT = 0; stopT = 0; stopX = 0; stopY = 0; pullL = 0; pullR = 0; cueT = 0; dumpFx = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.42; }
  function barAt(t) { for (var b = barCount - 1; b >= 0; b--) if (t >= beatT[b * 4]) return b; return 0; }
  function bpmAt(t) { return BAR_BPM[Math.max(0, Math.min(barCount - 1, barAt(t)))]; }
  function stageMul(b) { var bpm = BAR_BPM[b]; return bpm >= 148 ? 2 : bpm >= 132 ? 1.5 : bpm >= 116 ? 1.2 : 1; }
  function chuteX(side) { return CX + side * AMP; }
  // 拍の進み(連続値)。偶数の拍の頭で左、奇数で右の落とし口の真下
  function beatPos(t) {
    if (t <= 0) return 0;
    if (t >= endT) return nBeats;
    var n = 0;
    while (n + 1 <= nBeats && t >= beatT[n + 1]) n++;
    return n + (t - beatT[n]) / (beatT[n + 1] - beatT[n]);
  }
  function cartX(t) { return CX - AMP * Math.cos(Math.PI * beatPos(t)); }

  // ---- 伴奏 ----
  function playBar(b) {
    if (demoMode || over) return;
    var bpm = BAR_BPM[b];
    game.audio.melody(TICK, { tempo: bpm, wave: 'square', volume: 0.04 });
    if (b === 0) { game.audio.melody(WHISTLE, { tempo: bpm, wave: 'square', volume: 0.06 }); return; }
    game.audio.melody(MEL[(b - 1) % MEL.length], { tempo: bpm, wave: 'square', volume: 0.045, bass: BASS, bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本。2小節ごとに段階的に速くなる) ----
  function onBeat(n) {
    beatPulse = 1;
    if (over) return;
    var b = Math.floor(n / 4);
    if (n < 4) sfx(n === 3 ? 1320 : 880, 0.05, { wave: 'square', volume: 0.05 });
    // 次の小節で速くなるなら、その1拍前に汽笛と札の点滅で予告し、荷車が雪山へ荷をあける
    if (n % 4 === 3 && b + 1 < barCount && BAR_BPM[b + 1] !== BAR_BPM[b]) {
      cueT = 60 / BAR_BPM[b] * 1.2;
      sfx('C5', 0.12, { wave: 'square', volume: 0.06 });
      sfx('G5', 0.22, { wave: 'square', volume: 0.05, slide: 200 });
      if (!demoMode) game.fx.popup('' + BAR_BPM[b + 1], W - 150, H * 0.14, { color: C.amber, size: 72 });
      if (b > 0 && stack.length) dump();
    }
  }

  function dump() {
    dumps++;
    mountH += stack.length * 22;
    dumpFx = 0.6;
    game.fx.burst(chuteX(1) + 120, BED_Y - 40, { color: C.snow, count: 18, speed: 420 });
    stack = [];
    if (!demoMode) {
      game.audio.play('se_powerup', 0.35);
      if (!milestone && dumps >= 2) {
        milestone = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(loaded + ' / ' + tgts.length, W / 2, H * 0.42, { color: C.ice, size: 84 });
      }
    }
  }

  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < barCount && songT >= beatT[schedBar * 4] - LEAD) { playBar(schedBar); schedBar++; }
    while (beatN + 1 <= nBeats && songT >= beatT[beatN + 1]) { beatN++; onBeat(beatN); }
    if (over) return;
    for (var i = 0; i < tgts.length; i++) {
      var g = tgts[i];
      if (g.res || songT <= g.t + GOOD_W) continue;
      g.res = 'miss';
      combo = 0;
      say('MISS', C.red);
      sfx(150, 0.12, { wave: 'square', volume: 0.06 });
      loseLife(chuteX(g.side), CHUTE_Y + 60);
    }
    if (!demoMode && songT >= endT - 0.02 && stopT <= 0) finish(misses < MAX_MISS);
  }

  function loseLife(x, y) {
    misses++;
    if (stopT <= 0) {
      stopT = HIT_STOP; stopX = x; stopY = y;
      sfx(90, 0.35, { wave: 'sawtooth', volume: 0.07, slide: -30 });
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      if (stack.length) dump();
      score += 300 + Math.round(mountH * 2) + (MAX_MISS - misses) * 80;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(300, 1100), { color: i % 2 ? C.snow : C.amber, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 綱を引く(本番もデモも同じ) ----
  function pull(side) {
    if (side < 0) pullL = 0.18; else pullR = 0.18;
    var t = songT, x = chuteX(side);
    var bn = -1, bd = 9;
    for (var n = 4; n < nBeats; n++) { var d = Math.abs(t - beatT[n]); if (d < bd) { bd = d; bn = n; } }
    var g = null;
    for (var i = 0; i < tgts.length; i++) if (tgts[i].n === bn) g = tgts[i];
    if (t < beatT[4] - GOOD_W) {
      // 前奏: 判定なし(落とし口から粉雪がちらっと舞うだけ)
      game.fx.burst(x, CHUTE_Y + 50, { color: C.ice, count: 4, speed: 140 });
      sfx(660, 0.04, { wave: 'square', volume: 0.04 });
      return 'free';
    }
    if (g && !g.res && bd <= GOOD_W && g.side === side) {
      var perfect = bd <= PERF_W;
      g.res = perfect ? 'p' : 'g';
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      if (perfect) perfects++; else goods++;
      loaded++;
      var off = Math.round(cartX(t + FALL) - x);
      score += Math.round((perfect ? 100 : 60) * stageMul(Math.floor(bn / 4))) + Math.min(10, combo) * 5;
      falling.push({ x: x, y: CHUTE_Y + 40, off: off, t: 0, side: side });
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.amber : C.ice);
      if (demoMode) game.fx.burst(x, CHUTE_Y + 60, { color: C.snow, count: 8, speed: 260 });
      else {
        game.feedback.good(x, CHUTE_Y + 60, { text: null, color: C.snow, count: perfect ? 14 : 8, volume: 0.35 });
        if (combo > 0 && combo % 6 === 0) game.fx.popup('COMBO ' + combo, W / 2, H * 0.40, { color: C.amber, size: 64 });
      }
      return 'hit';
    }
    // 外れた引き: 雪が線路にこぼれる(すぐそばの灯った拍は、この1回のMISSで片づける)
    if (g && !g.res && bd <= 0.3) g.res = 'miss';
    if (spillCool <= 0) {
      spillCool = 0.2;
      combo = 0;
      spills.push({ x: x, t: 0 });
      falling.push({ x: x, y: CHUTE_Y + 40, off: 0, t: 0, side: side, spill: true });
      say('MISS', C.red);
      loseLife(x, RAIL_Y + 30);
    }
    return 'spill';
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (pullL > 0) pullL -= dt;
    if (pullR > 0) pullR -= dt;
    if (cueT > 0) cueT -= dt;
    if (dumpFx > 0) dumpFx -= dt;
    if (spillCool > 0) spillCool -= dt;
    for (var i = falling.length - 1; i >= 0; i--) {
      var f = falling[i];
      f.t += dt;
      if (f.t >= FALL) {
        falling.splice(i, 1);
        if (!f.spill) stack.push(f.off);
      }
    }
    for (var s = 0; s < spills.length; s++) spills[s].t += dt;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(stopX, stopY, { text: null, shake: 10 });
          if (misses >= MAX_MISS) finish(false);
          else if (songT >= endT - 0.02) finish(true);
        } else {
          game.fx.shake(6, 0.15);
        }
      }
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(misses < MAX_MISS);
  }

  // ---- 描画(8×8ドットのタイル) ----
  function txt(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.black, bold: true, align: align || 'center', font: FONT });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: FONT });
  }
  function snap(v) { return Math.round(v / 8) * 8; }

  function drawBack() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.sky0], [0.5, C.sky1], [1, C.sky0]]);
    // 降る雪(結晶のタイルを1方向にスクロール)
    var sc = Math.floor(t * 60) % 128;
    for (var ty = -128; ty < RAIL_Y; ty += 128) {
      for (var tx = 0; tx < W; tx += 128) {
        var y = ty + sc + ((tx / 128) % 2) * 64;
        if (y < 230 || y > RAIL_Y - 20) continue;
        game.draw.rect(tx + 56, y, 8, 24, C.ice, 0.5);
        game.draw.rect(tx + 48, y + 8, 24, 8, C.ice, 0.5);
      }
    }
    // 裏の雪山(積んだ分だけ高くなる)
    var mh = 120 + mountH, mx = 880;
    for (var row = 0; row < mh; row += 8) {
      var hw = (mh - row) * 0.9 + 40;
      game.draw.rect(snap(mx - hw), snap(RAIL_Y - 8 - row), snap(hw * 2), 8, row % 32 < 8 ? C.ice : C.snow);
    }
    if (dumpFx > 0) game.draw.rect(snap(mx - 60), snap(RAIL_Y - 30 - mh), 120, 24, C.snow, dumpFx);
    // 基地のレンガ壁(タイル反復)
    for (var by = RAIL_Y + 40; by < H; by += 32) {
      var shift = (Math.floor((by - RAIL_Y) / 32) % 2) * 32;
      for (var bx = -32; bx < W; bx += 64) {
        game.draw.rect(bx + shift, by, 56, 24, C.brick);
        game.draw.rect(bx + shift, by, 56, 8, '#c85428');
      }
    }
    game.draw.rect(0, RAIL_Y + 40, W, H - RAIL_Y - 40, C.navy, 0.45);
  }

  function drawBridge() {
    var t = game.time.elapsed;
    // 高架の雪箱(鉄骨のタイル)
    var gy = CHUTE_Y - 100;
    game.draw.rect(0, gy, W, 64, C.greyD);
    for (var x = 0; x < W; x += 64) {
      game.draw.rect(x, gy, 8, 64, C.grey);
      game.draw.rect(x + 8, gy + 28, 56, 8, C.grey);
    }
    game.draw.rect(120, gy - 72, W - 240, 72, C.snow);
    for (var s = 0; s < 12; s++) game.draw.rect(136 + s * 70, gy - 80 - (s % 3) * 8, 40, 16, C.snow);
    // 落とし口とランプ(次に灯る拍で光り、縮む輪が拍の頭で閉じる)
    for (var side = -1; side <= 1; side += 2) {
      var cx = chuteX(side);
      var pulled = side < 0 ? pullL : pullR;
      game.draw.rect(cx - 72, gy + 64, 144, 40, C.greyD);
      game.draw.rect(cx - 56, gy + 104, 112, 24 + (pulled > 0 ? 0 : 8), C.grey);
      var g = upcoming(side), lit = false, ring = 0;
      if (g) {
        var ahead = Math.max(0.55, 60 / bpmAt(songT));
        var d = g.t - songT;
        if (d <= ahead) { lit = true; ring = Math.max(0, d / ahead); }
      }
      var on = lit && (ring < 0.5 || Math.floor(t * 10) % 2 === 0);
      var lx = cx - side * 150 - 40;
      if (on) game.draw.rect(lx - 16, gy + 44, 112, 112, C.amber, 0.3);
      game.draw.rect(lx, gy + 60, 80, 80, on ? C.amber : C.greyD);
      game.draw.rect(lx + 8, gy + 68, 24, 24, on ? C.snow : C.grey);
      if (on) {
        game.draw.rect(cx - 80, gy + 128, 160, 8, C.amber);
        game.draw.rect(cx - 80, gy + 56, 8, 80, C.amber);
        game.draw.rect(cx + 72, gy + 56, 8, 80, C.amber);
      }
      if (lit) {
        var rr = 70 + ring * 150;
        for (var k = 0; k < 16; k++) {
          var a = k / 16 * Math.PI * 2;
          game.draw.rect(snap(cx + Math.cos(a) * rr) - 6, snap(BED_Y - 30 + Math.sin(a) * rr * 0.5) - 6, 12, 12, C.amber);
        }
        game.draw.rect(cx - 6, CHUTE_Y + 40, 12, BED_Y - CHUTE_Y - 70, C.amber, 0.35);
      }
      // 綱(落とし口から親指の位置の握りまで)
      var hy = HANDLE_Y + (pulled > 0 ? 48 : 0);
      game.draw.rect(cx + 80, gy + 70, 8, hy - gy - 70, C.amber);
      game.draw.rect(cx + 56, hy, 56, 72, pulled > 0 ? C.snow : C.red);
      game.draw.rect(cx + 64, hy + 8, 40, 16, C.amber);
    }
  }

  function upcoming(side) {
    for (var i = 0; i < tgts.length; i++) {
      var g = tgts[i];
      if (!g.res && g.side === side && g.t > songT - GOOD_W) return g;
    }
    return null;
  }

  function drawRail() {
    var t = game.time.elapsed;
    game.draw.rect(0, RAIL_Y + 16, W, 16, C.grey);
    for (var x = 0; x < W; x += 48) game.draw.rect(x, RAIL_Y + 32, 24, 8, C.greyD);
    // こぼれた雪
    for (var s = 0; s < spills.length; s++) game.draw.rect(snap(spills[s].x - 48), RAIL_Y + 8, 96, 24, C.snow);
    // 荷車(拍の頭ごとに左右の落とし口の真下で折り返す)
    var x = cartX(songT), bob = beatPulse > 0.6 ? 8 : 0;
    game.draw.sprite(CART, PAL, snap(x), RAIL_Y - 40 + bob, 16, { anchor: 'center' });
    // 積んだ雪(ずれた分だけ横にはみ出す)
    for (var i = 0; i < stack.length; i++) {
      var row = Math.min(4, i < 3 ? 0 : i < 5 ? 1 : 2 + Math.floor((i - 5) / 2));
      var col = i < 3 ? i - 1 : i < 5 ? (i - 3) - 0.5 : 0;
      var off = Math.max(-40, Math.min(40, stack[i] * 0.5));
      game.draw.rect(snap(x + col * 64 + off - 32), BED_Y - 8 - row * 40 + bob, 64, 40, C.snow);
      game.draw.rect(snap(x + col * 64 + off - 32), BED_Y + 24 - row * 40 + bob, 64, 8, C.ice);
    }
    // 落ちている雪のかたまり
    for (var f = 0; f < falling.length; f++) {
      var fb = falling[f], p = fb.t / FALL;
      var fy = fb.y + ((fb.spill ? RAIL_Y : BED_Y - stack.length * 14) - fb.y) * p * p;
      game.draw.rect(snap(fb.x - 32), snap(fy), 64, 40, C.snow);
    }
    if (stopT > 0) {
      var big = 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.6;
      game.draw.rect(stopX - 60 * big, stopY - 30 * big, 120 * big, 60 * big, '#ffffff', 0.9);
    }
    if (judgeT > 0) txt(judgeW, CX, RAIL_Y + 110, 64, judgeC);
    if (cueT > 0 && Math.floor(t * 12) % 2 === 0) game.draw.rect(0, RAIL_Y - 4, W, 8, C.amber);
  }

  function drawMan() {
    var t = game.time.elapsed;
    var art = pullL > 0 ? MAN_L : pullR > 0 ? MAN_R : MAN_A;
    var y = Math.round(H * 0.91) + (stopT > 0 ? 0 : Math.round(Math.sin(t * 4) * 4));
    game.draw.sprite(art, PAL, CX, y, 12, { anchor: 'center' });
    // 押せる側の床(親指ゾーン)
    for (var side = -1; side <= 1; side += 2) {
      var pulled = side < 0 ? pullL : pullR;
      game.draw.rect(side < 0 ? 24 : W / 2 + 8, H - 40, W / 2 - 32, 16, pulled > 0 ? C.amber : C.greyD);
    }
  }

  function drawHud(play) {
    game.draw.rect(0, 0, W, 228, C.sky0);
    game.draw.rect(0, 224, W, 8, C.ice);
    if (!play) return;
    txt('SCORE ' + score, 40, 56, 44, C.snow, 'left');
    txt('BEST ' + prevBest, 40, 110, 28, C.amber, 'left');
    txt(loaded + ' / ' + tgts.length, 40, 170, 34, C.ice, 'left');
    // 速さの札(予告で点滅)
    var bpm = bpmAt(songT), flash = cueT > 0 && Math.floor(game.time.elapsed * 12) % 2 === 0;
    game.draw.rect(W - 250, 30, 210, 100, flash ? C.amber : C.greyD);
    txt('' + bpm, W - 145, 82, 60, flash ? C.black : C.snow);
    // 段のランプ
    var stg = [100, 116, 132, 148];
    for (var i = 0; i < 4; i++) game.draw.rect(W - 250 + i * 54, 146, 42, 24, bpm >= stg[i] ? C.amber : C.greyD);
    // 残りのMISS(雪だるまの印)
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = 460 + m * 64, on = m < MAX_MISS - misses;
      game.draw.rect(mx, 70, 32, 32, on ? C.snow : C.greyD);
      game.draw.rect(mx + 4, 46, 24, 24, on ? C.snow : C.greyD);
    }
    // 拍のランプ(今の小節の4拍。灯る拍は印つき)
    var b = barAt(songT), pos = running && songT >= 0 ? Math.min(3, beatN - b * 4) : -1;
    for (var k = 0; k < 4; k++) {
      var tg = TARGETS[b] && TARGETS[b].indexOf(k) >= 0;
      game.draw.rect(460 + k * 80, 150, 56, 40, pos === k && beatPulse > 0.2 ? C.snow : tg ? C.red : C.greyD);
      game.draw.rect(468 + k * 80 + (k % 2 ? 24 : 0), 158, 16, 24, C.black, 0.6);
    }
  }

  function drawScene() {
    drawBack();
    drawRail();
    drawBridge();
    drawMan();
  }

  // ---- ATTRACT: 灯った拍で正しい側の綱を引いて積み、2小節目の右の拍で左の綱を引いて雪をこぼす ----
  var demo = { t: 0, x: chuteX(-1) + 84, y: HANDLE_Y + 40, press: false };
  function demoPlan() {
    var plan = [];
    for (var i = 0; i < tgts.length; i++) {
      var g = tgts[i];
      var wrong = g.n === 2 * 4 + 1;
      plan.push({ t: g.t, side: wrong ? -g.side : g.side });
    }
    return plan;
  }
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > endT + 0.8) { initGame(true); demo.plan = demoPlan(); demo.k = 0; }
    tickWorld(dt);
    var p = demo.plan[demo.k];
    demo.press = false;
    if (p) {
      demo.x += (chuteX(p.side) + 84 - demo.x) * Math.min(1, dt * 10);
      demo.y = HANDLE_Y + 40;
      if (songT >= p.t - 0.012) { pull(p.side); demo.k++; demo.pressT = 0.15; }
    }
    if (demo.pressT > 0) { demo.pressT -= dt; demo.press = true; demo.y = HANDLE_Y + 88; }
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < H * 0.5) { game.audio.tone('C4', 0.04, { wave: 'square', volume: 0.03 }); return; }
    var r = pull(x < W / 2 ? -1 : 1);
    if (r === 'free') game.audio.play('se_tap', 0.15);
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
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 14 });
      txt(TITLE, W / 2, H * 0.04 + Math.sin(t * 3) * 4, 92, C.snow);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, H * 0.088, 36, C.amber);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.72, 50, C.amber);
      else txt('INSERT COIN', W / 2, H * 0.72, 46, C.snow);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(72, 296, W - 144, 888, C.black, 0.88);
      game.draw.rect(72, 296, W - 144, 16, won ? C.ice : C.red);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 96, won ? C.ice : C.red);
      txt('SCORE ' + score, W / 2, 540, 62, C.snow);
      txt(loaded + ' / ' + tgts.length, W / 2, 640, 66, C.ice);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 34, C.snow);
      txt('COMBO ' + maxCombo + '   ' + bpmAt(songT), W / 2, 820, 46, C.amber);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.amber);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.amber);
      if (!won) {
        var left = 0;
        for (var i = 0; i < tgts.length; i++) if (!tgts[i].res) left++;
        txt('あと' + Math.max(1, left) + '回', W / 2, 1020, 56, C.red);
      }
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1110, 40, C.snow);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, loaded: loaded, total: tgts.length, mountain: mountH, perfect: perfects, good: goods, miss: misses, topBpm: bpmAt(songT), maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.45, 110, C.amber);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.40, 100, won ? C.ice : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
    demo.plan = demoPlan(); demo.k = 0; demo.pressT = 0;
  });
})(game);
