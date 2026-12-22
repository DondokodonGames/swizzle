// K-X-0034v3-temple-lotus-frog-drop.js
// 明け方の蓮池カエル — 柳の枝先にしがみついたカエルが池の上を往復する。光る蓮の葉の真上に来た拍の頭で指を下へ払って跳び降り、葉を押さえて花を開かせる。朝霧で音が消える小節も拍を数えて跳ぶ
// 操作: 画面のどこでも押して指を下へ払うと(36px以上下へ動いた瞬間)カエルが枝先から真下へ跳び降りる(その瞬間で判定)。押すだけでは跳ばず身をかがめるだけ。カエルは柳の枝先にぶら下がり、拍の頭ごとに5枚の葉の1枚の真上に来て次の葉へ揺れ移る(左端→右端→左端を2小節で一往復)。光る葉は2拍前から灯り、縮む輪が葉に重なる拍の頭で払うとPERFECT/GOOD。光る葉の無い拍・早すぎ・遅すぎで跳ぶと池に落ちてMISS、光る葉を見送ってもMISS(前奏の小節の払いは数えない)。3小節目と6小節目は朝霧が池を覆い、伴奏・拍ランプの動き・カエルと枝・縮む輪が消える(1拍半前から霧が寄り、風の音で予告)。光る葉だけは霧の中でも見え、霧の小節は2小節前と同じ並び
// 終わり: 前奏1小節+7小節(126BPM・32拍・約15秒・光る葉19枚)を終えて MISS 3回以内ならCLEAR(判定点+連続+霧の中の倍点+残りMISSボーナス)。MISS 4回でGAME OVER
// @mechanic: drop_timing
// @theme: temple_lotus_frog_drop
// 世界観: 夜明けの寺の蓮池で、柳の枝先にしがみついて池の上を揺られるアマガエルが、光る蓮の葉の真上に来た拍の頭で跳び降りて葉を押さえ、明け六つの鐘に合わせて蓮の花を一輪ずつ開かせていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・開かせた花の数・PERFECT/GOOD/MISS数・最大コンボ・霧の中で開いた数
// スタイル: NEO-RETRO
// @art-direction: foliage
var STYLE = { bg: ['#1c1a33', '#4b3f72'], main: ['#2c6e6a', '#86c06c', '#efe2c8'], accent: ['#ff4f6e', '#f6c28b'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // NEO-RETRO: 先に決めた6色だけで描く。12pxの大きいドット。強い差し色は蓮の珊瑚色ひとつ
  var INK = STYLE.bg[0], DUSK = STYLE.bg[1];
  var POND = STYLE.main[0], LEAF = STYLE.main[1], CREAM = STYLE.main[2];
  var CORAL = STYLE.accent[0], PEACH = STYLE.accent[1];
  var DOT = 12;

  var GAME_TITLE = 'LOTUS DROP';
  var BPM = 126;
  var SPB = 60 / BPM;              // 1拍 約0.476秒
  var LEAD = 0.05;
  var PERFECT_W = 0.06, GOOD_W = 0.13, OFF_W = 0.3;
  var READY_T = 0.8;
  var BARS = 8;                    // 前奏1小節 + 7小節 = 32拍
  var TIME_LIMIT = 15;
  var MISS_MAX = 4;
  var FLICK_D = 36;
  var GLOW_BEATS = 2;
  var HIT_STOP = 0.42;
  var LEAF_X = [156, 348, 540, 732, 924];
  var LEAF_Y = [1236, 1290, 1236, 1290, 1236];
  var PING = [0, 1, 2, 3, 4, 3, 2, 1];   // 拍の頭ごとに枝先が真上に来る葉(2小節で一往復)
  var PIV_X = 540, PIV_Y = 262, STRAND = 650;
  var WATER_Y = Math.round(H * 0.52);
  var PAD_Y = Math.round(H * 0.84);

  // 光る葉の拍 [小節, [拍...]]。霧の小節は2小節前と同じ並び(枝先の位置も同じになる)
  var PLAN = [[1, [1, 3]], [2, [0, 2]], [3, [1, 3]], [4, [0, 1, 3]], [5, [0, 2, 3]], [6, [0, 1, 3]], [7, [0, 1, 2, 3]]];
  var MIST = { 3: true, 6: true };
  var DEMO_PLAN = [[1, [1, 3]], [2, [0, 2]], [3, [1, 2]]];
  var DEMO_MIST = { 2: true };
  var DEMO_BARS = 4;
  var DEMO_FAIL = 4;               // デモの5枚目は早く払いすぎて池に落ちる

  // ---- スプライト(12pxドット) ----
  var FROG_HANG = [
    'g.......g',
    'gg.....gg',
    '.gwg.gwg.',
    '.gegggeg.',
    'ggggggggg',
    'gwwwwwwwg',
    '.gwwwwwg.',
    '.gg...gg.',
    'gg.....gg'
  ];
  var FROG_DROP = [
    '.........',
    '..gw.wg..',
    '.gegggeg.',
    'ggggggggg',
    'ggwwwwwgg',
    '.gwwwwwg.',
    '..g...g..',
    '..g...g..',
    '.gg...gg.'
  ];
  var FROG_SQUAT = [
    '.........',
    '.........',
    '..gw.wg..',
    '.gegggeg.',
    'ggggggggg',
    'gwwwwwwwg',
    'ggwwwwwgg',
    'g.ggggg.g',
    'gg.....gg'
  ];
  var FROG_PAL = { g: LEAF, w: CREAM, e: INK };
  var FROG_WHITE = { g: CREAM, w: CREAM, e: CREAM };
  var LOTUS = [
    '...c...',
    '.c.c.c.',
    '.ccwcc.',
    'ccccccc',
    '.ggggg.'
  ];
  var LOTUS_PAL = { c: CORAL, w: CREAM, g: LEAF };
  var HEAD = ['.w.w.', 'gegeg', 'ggggg', '.ggg.'];
  var HEAD_PAL = { w: CREAM, g: LEAF, e: INK };

  // ---- 伴奏(オリジナル・五音の明け方の歌)。拍の頭に拍木、小節の頭に鐘。霧の小節は全部抜ける ----
  var MEL = [['A4', 'C5'], ['D5', 'R'], ['F5', 'D5'], ['C5', 'R'], ['A4', 'G4'], ['A4', 'R'], ['C5', 'D5'], ['F5', 'R']];
  var BASS = ['D3', 'D3', 'A2', 'C3', 'F2', 'G2', 'A2', 'A2'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, notes, endT, running, songT, schedB, beatN, readyT, realT, hitStop, windDone;
  var score, combo, maxCombo, perfects, goods, misses, bloomed, mistHits;
  var over, won, outroT, prevBest, ms10, beatPulse, mistLv, frog, ripples, flowers, leafSq, missFx, crouchT, hintT, pureTaps, touch, drops;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function snap(v) { return Math.round(v / DOT) * DOT; }
  function barsOf() { return demoMode ? DEMO_BARS : BARS; }
  function isMist(bar) { return !!(demoMode ? DEMO_MIST : MIST)[bar]; }
  function barOf(t) { return Math.floor(t / (4 * SPB)); }
  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function buildSong() {
    var plan = demoMode ? DEMO_PLAN : PLAN;
    notes = [];
    for (var i = 0; i < plan.length; i++) {
      var bar = plan[i][0], bs = plan[i][1];
      for (var k = 0; k < bs.length; k++) {
        var g = bar * 4 + bs[k];
        notes.push({ t: g * SPB, g: g, bar: bar, beat: bs[k], leaf: PING[g % 8], res: '', idx: notes.length, mist: isMist(bar) });
      }
    }
    endT = barsOf() * 4 * SPB;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    buildSong();
    running = demoMode; songT = 0; schedB = 0; beatN = -1;
    readyT = demoMode ? 0 : READY_T; realT = 0; hitStop = 0; windDone = {};
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; bloomed = 0; mistHits = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; ms10 = false;
    beatPulse = 0; mistLv = 0; ripples = []; drops = [];
    flowers = [0, 0, 0, 0, 0]; leafSq = [0, 0, 0, 0, 0];
    missFx = null; crouchT = 0; hintT = 0; pureTaps = 0; touch = null;
    var tp = tipPos(0);
    frog = { m: 'hang', t: 0, x: tp.x, y: tp.y + 40, x0: 0, y0: 0, x1: 0, y1: 0, kind: '', leaf: -1 };
  }

  // ---- 枝先の位置(拍クロックそのものから出す)。拍の頭で葉の真上に着き、少し留まってから次の葉へ揺れ移る ----
  function tipX(t) {
    var b = t / SPB;
    if (b < 0) return LEAF_X[PING[0]];
    var i = Math.floor(b), u = b - i;
    var a = LEAF_X[PING[i % 8]], c = LEAF_X[PING[(i + 1) % 8]];
    var e = u < 0.22 ? 0 : (u - 0.22) / 0.78;
    e = e * e * (3 - 2 * e);
    return a + (c - a) * e;
  }
  function tipPos(t) {
    var x = tipX(t);
    var dx = x - PIV_X;
    return { x: x, y: PIV_Y + Math.sqrt(Math.max(0, STRAND * STRAND - dx * dx)) };
  }

  function playBeat(b) {
    if (demoMode) return;
    var bar = Math.floor(b / 4);
    if (isMist(bar)) return;
    var intro = bar === 0;
    var p = MEL[b % 8];
    game.audio.melody([[p[0], 0.5], [p[1], 0.5]], {
      tempo: BPM, wave: 'triangle', volume: intro ? 0.04 : 0.06,
      bass: [[BASS[b % 8], 1]], bassWave: 'sine', bassVolume: 0.1
    });
    game.audio.tone(b % 4 === 0 ? 900 : 1250, 0.035, { wave: 'square', volume: 0.04 });
    if (b % 4 === 0) game.audio.tone(196, 0.8, { wave: 'sine', volume: intro ? 0.08 : 0.11 });
    if (intro) game.audio.tone(b % 4 === 0 ? 1568 : 1175, 0.05, { wave: 'sine', volume: 0.05 });
    // 霧が明けた小節の頭: 澄んだ鈴
    if (b % 4 === 0 && isMist(bar - 1)) game.audio.tone(1760, 0.3, { wave: 'sine', volume: 0.06 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    var nb = barsOf() * 4;
    while (schedB < nb && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (beatN + 1 < nb && songT >= (beatN + 1) * SPB) {
      beatN++; beatPulse = 1;
      var bar = Math.floor(beatN / 4);
      if (beatN % 4 === 0 && isMist(bar - 1) && !demoMode) {
        var miss = 0;
        for (var i = 0; i < notes.length; i++) if (notes[i].bar === bar - 1 && notes[i].res === 'miss') miss++;
        if (miss === 0) {
          game.audio.play('se_milestone', 0.5);
          game.fx.popup('BONUS', W / 2, 560, { color: CORAL, size: 76 });
        }
      }
    }
    // 霧の予告: 霧の小節の1拍半前から霧が寄り、風の音
    var ahead = barOf(songT + 1.5 * SPB);
    if (isMist(ahead) && !isMist(barOf(songT)) && !windDone[ahead]) {
      windDone[ahead] = true;
      sfx(380, 0.7, { wave: 'sawtooth', volume: 0.025, slide: -260 });
      sfx(190, 0.7, { wave: 'triangle', volume: 0.05, slide: -60 });
    }
    var tgt = isMist(barOf(songT)) ? 1 : (isMist(ahead) ? 0.4 : 0);
    mistLv += (tgt - mistLv) * Math.min(1, dt * (tgt > mistLv ? 5 : 9));
    for (var j = 0; j < notes.length; j++) {
      var n = notes[j];
      if (!n.res && songT > n.t + GOOD_W + 0.02) {
        missNote(n, 'pass');
        if (over || hitStop > 0) return;
      }
    }
    if (songT >= endT + 0.1) {
      running = false;
      if (!demoMode && !over) finish(true);
    }
  }

  // ---- 判定(本番の指もATTRACTのゴーストも同じ関数) ----
  function flick() {
    if (!running || hitStop > 0 || over) return;
    if (songT < 4 * SPB - OFF_W) { crouchT = 0.2; return; }   // 前奏の小節は数えない
    var best = null, bd = 99;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.res) continue;
      var d = Math.abs(songT - n.t);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best || bd > OFF_W) { strayMiss(); return; }
    if (bd > GOOD_W) { missNote(best, 'drop'); return; }
    hitNote(best, songT - best.t);
  }

  function startDrop(x1, y1, kind, leaf) {
    frog.m = 'drop'; frog.t = 0; frog.x0 = frog.x; frog.y0 = frog.y; frog.x1 = x1; frog.y1 = y1; frog.kind = kind; frog.leaf = leaf;
  }

  function hitNote(n, d) {
    var w = Math.abs(d) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    n.res = w;
    bloomed++;
    if (n.mist) mistHits++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (w === 'PERFECT') perfects++; else goods++;
    score += ((w === 'PERFECT' ? 100 : 50) + Math.min(combo, 10) * 10) * (n.mist ? 2 : 1);
    var lx = LEAF_X[n.leaf], ly = LEAF_Y[n.leaf];
    var tp = tipPos(songT);
    frog.x = tp.x; frog.y = tp.y + 40;
    startDrop(lx, ly - 30, 'leaf', n.leaf);
    var col = w === 'PERFECT' ? CORAL : CREAM;
    if (demoMode) game.fx.popup(w, lx, ly - 170, { color: col, size: 46 });
    else game.feedback.good(lx, ly - 170, { text: n.mist ? w + ' x2' : w, color: col, size: w === 'PERFECT' ? 54 : 44, count: 10, volume: 0.1 });
    var scale = [587, 698, 784, 880, 1047, 1175];
    sfx(scale[bloomed % scale.length], 0.12, { wave: 'sine', volume: 0.09 });
    if (!demoMode && bloomed === 10 && !ms10) {
      ms10 = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('NICE 10', W / 2, 520, { color: CORAL, size: 84 });
    }
  }

  function beginMiss(x, y, kind) {
    misses++; combo = 0;
    hitStop = HIT_STOP;
    missFx = { x: x, y: y, t: HIT_STOP, kind: kind };
    sfx(150, 0.3, { wave: 'sawtooth', volume: 0.05, slide: -60 });
    if (demoMode) { game.fx.popup('MISS', x, y - 110, { color: CREAM, size: 54 }); game.fx.shake(4, 0.2); }
    else game.feedback.bad(x, y - 110, { text: 'MISS', shake: 9, flashColor: CREAM });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function missNote(n, why) {
    n.res = 'miss';
    if (why === 'pass') beginMiss(LEAF_X[n.leaf], LEAF_Y[n.leaf], 'leaf');
    else { var tp = tipPos(songT); frog.x = tp.x; frog.y = tp.y + 40; beginMiss(tp.x, tp.y + 40, 'frog'); }
  }

  function strayMiss() {
    var tp = tipPos(songT);
    frog.x = tp.x; frog.y = tp.y + 40;
    beginMiss(tp.x, tp.y + 40, 'frog');
  }

  function releaseMiss() {
    if (!missFx) return;
    if (missFx.kind === 'frog') {
      startDrop(missFx.x, WATER_Y + 150 + (missFx.x % 3) * 20, 'water', -1);
    } else {
      ripples.push({ x: missFx.x, y: missFx.y, r: 40, life: 0.6 });
    }
    missFx = null;
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.3; running = false;
    if (ok) {
      score += Math.max(0, MISS_MAX - 1 - misses) * 100 + mistHits * 30;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 7; i++) game.fx.burst(120 + i * 140, 420 + (i % 3) * 160, { color: [CORAL, CREAM, LEAF][i % 3], count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- カエルの動き(見た目だけ。判定は拍クロック側) ----
  function updateFrog(dt) {
    var tp = tipPos(songT);
    frog.t += dt;
    if (frog.m === 'hang') { frog.x = tp.x; frog.y = tp.y + 40; return; }
    if (frog.m === 'drop') {
      var k = clamp(frog.t / 0.1, 0, 1);
      frog.x = frog.x0 + (frog.x1 - frog.x0) * k;
      frog.y = frog.y0 + (frog.y1 - frog.y0) * k * k;
      if (k >= 1) {
        frog.m = frog.kind === 'leaf' ? 'land' : 'swim'; frog.t = 0;
        if (frog.kind === 'leaf') {
          leafSq[frog.leaf] = 0.22;
          flowers[frog.leaf]++;
          sfx(380, 0.065, { wave: 'triangle', volume: 0.045, slide: -130 });
          ripples.push({ x: frog.x, y: frog.y + 40, r: 60, life: 0.5 });
          game.fx.burst(frog.x, frog.y + 10, { color: CORAL, count: 10, speed: 260 });
        } else {
          ripples.push({ x: frog.x, y: frog.y, r: 30, life: 0.7 });
          for (var s = 0; s < 6; s++) drops.push({ x: frog.x, y: frog.y, vx: (s - 2.5) * 70, vy: -420 - (s % 2) * 120, life: 0.6 });
          if (!demoMode) game.audio.play('se_break', 0.2);
        }
      }
      return;
    }
    if (frog.m === 'land' && frog.t >= 0.12) { frog.m = 'back'; frog.t = 0; frog.x0 = frog.x; frog.y0 = frog.y; return; }
    if (frog.m === 'swim' && frog.t >= 0.28) { frog.m = 'back'; frog.t = 0; frog.x0 = frog.x; frog.y0 = frog.y; return; }
    if (frog.m === 'back') {
      var q = clamp(frog.t / 0.22, 0, 1);
      frog.x = frog.x0 + (tp.x - frog.x0) * q;
      frog.y = frog.y0 + (tp.y + 40 - frog.y0) * q - Math.sin(q * Math.PI) * 110;
      if (q >= 1) frog.m = 'hang';
    }
  }

  function physics(dt) {
    for (var i = ripples.length - 1; i >= 0; i--) {
      var r = ripples[i];
      r.life -= dt; r.r += 260 * dt;
      if (r.life <= 0) ripples.splice(i, 1);
    }
    for (var j = drops.length - 1; j >= 0; j--) {
      var o = drops[j];
      o.life -= dt; o.vy += 1800 * dt; o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.life <= 0) drops.splice(j, 1);
    }
    for (var l = 0; l < 5; l++) if (leafSq[l] > 0) leafSq[l] -= dt;
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (missFx) missFx.t = hitStop;
      if (hitStop <= 0) releaseMiss();
      return;
    }
    stepPlay(dt);
    updateFrog(dt);
    physics(dt);
  }

  // ---- 入力: 押して下へ払う ----
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0 || touch) return;
    touch = { id: id, y0: y, fired: false };
    crouchT = 0.15;
    game.audio.tone(330, 0.03, { wave: 'triangle', volume: 0.03 });
  });
  game.onMove(function(x, y, id) {
    if (!touch || touch.id !== id || touch.fired || state !== S.PLAYING || over) return;
    if (y - touch.y0 >= FLICK_D) {
      touch.fired = true; pureTaps = 0;
      game.audio.play('se_jump', 0.3);
      flick();
    }
  });
  game.onRelease(function(x, y, id) {
    if (!touch || touch.id !== id) return;
    if (state !== S.PLAYING || over) { touch = null; return; }
    if (!touch.fired) {
      if (y - touch.y0 >= FLICK_D) {
        game.audio.play('se_jump', 0.3);
        flick();
      } else {
        // 払わずに離しただけ: かがんで喉を鳴らすだけ。続くと下向きの矢印が出る
        pureTaps++;
        if (pureTaps >= 2) hintT = 1.4;
        game.audio.tone(240, 0.06, { wave: 'triangle', volume: 0.05 });
      }
    }
    touch = null;
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画ヘルパー(12pxドット) ----
  function blk(x, y, w, h, col, a) {
    if (w <= 0 || h <= 0) return;
    game.draw.rect(snap(x), snap(y), Math.max(DOT, snap(w)), Math.max(DOT, snap(h)), col, a);
  }
  function oval(cx, cy, rx, ry, col, a) {
    if (rx <= 0 || ry <= 0) return;
    for (var y = -ry; y < ry; y += DOT) {
      var k = 1 - Math.pow((y + DOT / 2) / ry, 2);
      if (k <= 0) continue;
      var w = rx * Math.sqrt(k);
      game.draw.rect(snap(cx - w), snap(cy + y), snap(w * 2), DOT, col, a);
    }
  }
  function ring(cx, cy, rx, ry, col, a) {
    for (var q = 0; q < 28; q++) {
      var an = q / 28 * Math.PI * 2;
      game.draw.rect(snap(cx + Math.cos(an) * rx) - DOT / 2, snap(cy + Math.sin(an) * ry) - DOT / 2, DOT, DOT, col, a);
    }
  }
  function pxLine(x1, y1, x2, y2, col, a) {
    var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
    var n = Math.max(1, Math.floor(len / DOT));
    for (var i = 0; i <= n; i++) {
      var k = i / n;
      game.draw.rect(snap(x1 + (x2 - x1) * k), snap(y1 + (y2 - y1) * k), DOT, DOT, col, a);
    }
  }
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: INK, bold: true, align: align || 'center', font: 'monospace' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: 'monospace' });
  }

  function leafGlow(i) {
    var g = 0, ringR = -1;
    for (var k = 0; k < notes.length; k++) {
      var n = notes[k];
      if (n.res || n.leaf !== i) continue;
      var ahead = n.t - songT;
      if (ahead > GLOW_BEATS * SPB || ahead < -GOOD_W) continue;
      var v = clamp(1 - ahead / (GLOW_BEATS * SPB), 0.25, 1);
      if (v > g) { g = v; ringR = clamp(ahead / (1.5 * SPB), 0, 1); }
    }
    return { g: g, r: ringR };
  }

  function drawSky() {
    var t = game.time.elapsed;
    game.draw.gradient(230, WATER_Y, [[0, INK], [0.55, DUSK], [0.9, PEACH], [1, CREAM]]);
    // 明け方の日(大きなドットの半円)
    oval(820, WATER_Y - 24, 120, 120, CREAM, 0.55);
    oval(820, WATER_Y - 24, 84, 84, PEACH, 0.8);
    // The temple sits above layered silhouettes of the far shore.
    for (var bank = 0; bank < 30; bank++) {
      var bx = bank * 36;
      var ridge = WATER_Y - 132 - (1 + Math.sin(bank * 0.52)) * 36;
      blk(bx, ridge, 36, WATER_Y - ridge, DUSK, 0.85);
    }
    blk(132, WATER_Y - 120, 276, 120, INK, 0.92);
    for (var r = 0; r < 5; r++) {
      var sw = 216 + r * 48;
      blk(270 - sw / 2, WATER_Y - 218 + r * 18, sw, 24, INK, 0.95);
    }
    pxLine(44, WATER_Y - 123, 496, WATER_Y - 123, '#97778e');
    for (var c = 0; c < 4; c++) {
      blk(144 + c * 72, WATER_Y - 94, 36, 70, DUSK);
      blk(156 + c * 72, WATER_Y - 82, DOT, 48, PEACH, 0.54);
    }
    for (var p = 0; p < 4; p++) {
      var roofY = WATER_Y - 312 + p * 72, width = 96 + p * 36;
      blk(936 - width / 2, roofY, width, 24, INK, 0.92);
      blk(912 - p * 6, roofY + 24, 48 + p * 12, 48, INK, 0.9);
      pxLine(936 - width / 2, roofY + 24, 936 + width / 2, roofY + 24, DUSK);
    }
    blk(924, WATER_Y - 360, 12, 48, INK, 0.85);
    // 柳の茂み(画面上端)と垂れる細枝
    blk(0, 230, W, 60, INK);
    for (var s = 0; s < 10; s++) {
      var sx = 48 + s * 108 + (s % 2) * 24;
      var sw = Math.sin(t * 1.3 + s) * 18;
      if (Math.abs(sx - PIV_X) < 70) continue;
      pxLine(sx, 290, sx + sw, 290 + 120 + (s % 3) * 70, POND, 0.9);
    }
    for (var l = 0; l < 18; l++) blk(l * 60 + (l % 2) * 24, 278 + (l % 3) * 12, 36, 24, POND);
  }

  function drawPond() {
    var t = game.time.elapsed;
    game.draw.rect(0, WATER_Y, W, PAD_Y - WATER_Y, POND);
    game.draw.rect(0, WATER_Y, W, DOT, CREAM, 0.35);
    // 日の映り込みと流れるさざ波
    for (var r = 0; r < 7; r++) blk(820 - 96 + (r % 2) * 36, WATER_Y + 24 + r * 36, 192 - r * 22, DOT, PEACH, 0.35);
    for (var w = 0; w < 12; w++) {
      var wy = WATER_Y + 60 + (w * 97) % (PAD_Y - WATER_Y - 80);
      var wx = ((w * 233 + t * 30 * (w % 2 ? 1 : -1)) % (W + 200) + W + 200) % (W + 200) - 100;
      blk(wx, wy, 72, DOT, CREAM, 0.14);
    }
    for (var i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      ring(rp.x, rp.y, rp.r, rp.r * 0.32, CREAM, clamp(rp.life, 0, 1) * 0.7);
    }
  }

  function drawLeaves(onlyGlow) {
    for (var i = 0; i < 5; i++) {
      var lx = LEAF_X[i], ly = LEAF_Y[i];
      var sq = leafSq[i] > 0 ? 0.7 : 1;
      var gl = leafGlow(i);
      var flash = missFx && missFx.kind === 'leaf' && Math.abs(missFx.x - lx) < 2;
      if (!onlyGlow) {
        oval(lx, ly + 18, 96, 30, INK, 0.45);
        oval(lx, ly, 90, 34 * sq, LEAF);
        blk(lx - 6, ly - 34 * sq, DOT, 34 * sq, POND);
        blk(lx - 12, ly - 6, 24, DOT, POND, 0.8);
        pxLine(lx + 12, ly, lx + 60, ly - 12, CREAM, 0.20);
        pxLine(lx - 12, ly + 12, lx - 60, ly + 20, INK, 0.24);
      }
      if (flash) {
        var sc = 1.15 + (HIT_STOP - missFx.t) * 0.8;
        oval(lx, ly, 96 * sc, 40 * sc, CREAM);
        continue;
      }
      if (gl.g > 0) {
        var pulse = 0.6 + 0.4 * Math.sin(game.time.elapsed * 14);
        ring(lx, ly, 100, 42, CORAL, gl.g);
        oval(lx, ly, 60, 22, CORAL, 0.35 * gl.g * pulse);
        if (onlyGlow) { oval(lx, ly, 90, 34, LEAF, 0.35); ring(lx, ly, 92, 36, CORAL, gl.g); }
        if (!onlyGlow && gl.r >= 0 && !isMist(barOf(songT))) ring(lx, ly, 100 + gl.r * 150, 42 + gl.r * 64, CORAL, 0.9);
      }
      // 開いた花(葉ごとに最大3輪)
      var nf = Math.min(3, flowers[i]);
      for (var f = 0; f < nf; f++) {
        game.draw.sprite(LOTUS, LOTUS_PAL, lx - 40 + f * 40, ly - 30 - (f % 2) * 14, 7, { anchor: 'center' });
      }
    }
  }

  function drawFrog() {
    var tp = tipPos(songT);
    var fx = frog.x, fy = frog.y;
    // 枝(柳の細枝): 揺れの付け根から枝先まで
    pxLine(PIV_X, PIV_Y + 20, tp.x, tp.y, INK);
    pxLine(PIV_X + 6, PIV_Y + 20, tp.x + 6, tp.y, POND, 0.8);
    for (var lf = 1; lf < 6; lf++) {
      var k = lf / 6;
      blk(PIV_X + (tp.x - PIV_X) * k + 12, PIV_Y + (tp.y - PIV_Y) * k, 24, DOT, LEAF, 0.9);
    }
    // 真下の水面に落ちる影(目印)
    oval(tp.x, WATER_Y + 210, 48, 12, INK, 0.35);
    var art = FROG_HANG;
    if (frog.m === 'drop' || frog.m === 'back') art = FROG_DROP;
    else if (frog.m === 'land' || frog.m === 'swim' || crouchT > 0) art = FROG_SQUAT;
    if (missFx && missFx.kind === 'frog') {
      var sc = 12 * (1.2 + (HIT_STOP - missFx.t) * 0.9);
      game.draw.sprite(FROG_HANG, FROG_WHITE, missFx.x, missFx.y, sc, { anchor: 'center' });
      return;
    }
    var bob = frog.m === 'hang' && beatPulse > 0.6 ? 6 : 0;
    game.draw.sprite(art, FROG_PAL, fx, fy + bob, DOT, { anchor: 'center' });
  }

  function drawDrops() {
    for (var i = 0; i < drops.length; i++) blk(drops[i].x, drops[i].y, DOT, DOT, CREAM, clamp(drops[i].life * 2, 0, 1));
  }

  function drawMist() {
    if (mistLv < 0.02) return;
    var t = game.time.elapsed;
    for (var y = 300; y < PAD_Y; y += 24) {
      var a = mistLv * (0.82 + 0.1 * Math.sin(y * 0.03 + t * 2));
      game.draw.rect(0, y, W, 24, CREAM, clamp(a, 0, 0.95));
    }
    for (var p = 0; p < 6; p++) {
      var px = ((p * 260 + t * 40) % (W + 300)) - 150;
      oval(px, 420 + p * 150, 180, 48, CREAM, 0.5 * mistLv);
    }
  }

  // 親指ゾーン: 石の岸。下向きの矢印が拍で脈打つ(下へ払う合図)
  function drawPad() {
    game.draw.gradient(PAD_Y, H, [[0, DUSK], [1, INK]]);
    game.draw.rect(0, PAD_Y, W, DOT, CREAM, 0.4);
    for (var s = 0; s < 6; s++) oval(90 + s * 180, PAD_Y + 60 + (s % 2) * 30, 72, 26, INK, 0.7);
    for (var r = 0; r < 8; r++) pxLine(30 + r * 140, H, 50 + r * 140, H - 160 - (r % 3) * 40, POND, 0.9);
    var cx = W / 2, cy = PAD_Y + 50;
    var on = !isMist(barOf(songT));
    var a = on ? 0.4 + beatPulse * 0.5 : 0.25;
    for (var c = 0; c < 3; c++) {
      var y0 = cy + c * 52;
      for (var k = 0; k < 5; k++) {
        blk(cx - 120 + k * 48, y0 + (k < 3 ? k : 4 - k) * 24, 24, 24, c === 2 ? CORAL : CREAM, a);
      }
    }
    if (hintT > 0) {
      var hy = cy - 60 + (1 - (hintT % 0.7) / 0.7) * 120;
      for (var h = 0; h < 7; h++) blk(cx - 84 + h * 24, hy + (h < 4 ? h : 6 - h) * DOT, DOT, DOT, CORAL, clamp(hintT, 0, 1));
    }
  }

  function drawHud() {
    game.draw.gradient(0, 230, [[0, INK], [1, DUSK]]);
    game.draw.rect(0, 218, W, DOT, CORAL, 0.6);
    label('SCORE ' + score, 40, 64, 42, CREAM, 'left');
    label('BEST ' + prevBest, 40, 116, 28, PEACH, 'left');
    label(bloomed + ' / ' + notes.length, W - 40, 64, 42, CREAM, 'right');
    for (var i = 0; i < MISS_MAX; i++) game.draw.sprite(HEAD, HEAD_PAL, W - 236 + i * 60, 118, 9, { anchor: 'center', alpha: i < MISS_MAX - misses ? 1 : 0.2 });
    // 拍ランプ(今の小節の4拍)。光る葉の印。霧の小節は枠だけ
    var bar = Math.max(0, barOf(songT));
    var mist = isMist(bar);
    var cur = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var lx = 384 + b * 104, ly = 172;
      var has = false;
      for (var k = 0; k < notes.length; k++) if (notes[k].bar === bar && notes[k].beat === b) has = true;
      var on = b === cur && !mist;
      if (mist) {
        blk(lx - 30, ly - 30, 60, DOT, DUSK); blk(lx - 30, ly + 18, 60, DOT, DUSK);
        blk(lx - 30, ly - 30, DOT, 60, DUSK); blk(lx + 18, ly - 30, DOT, 60, DUSK);
      } else {
        blk(lx - 30, ly - 30, 60, 60, on ? CREAM : DUSK, on ? 0.6 + beatPulse * 0.4 : 1);
      }
      if (has) blk(lx - 12, ly - 12, 24, 24, mist ? CORAL : (on ? CORAL : LEAF), mist ? 0.6 : 1);
    }
    if (combo >= 2) label(combo + ' COMBO', W - 40, 176, 28, CORAL, 'right');
    var progress = clamp(songT / endT, 0, 1);
    game.draw.rect(0, 224, W * progress, 6, CREAM, 0.8);
  }

  function drawScene() {
    var hidden = running && !over && isMist(barOf(songT));
    drawSky();
    drawPond();
    if (!hidden) drawLeaves(false);
    if (!hidden) drawFrog();
    drawDrops();
    drawMist();
    if (hidden || mistLv > 0.3) drawLeaves(true);
    drawPad();
    if (!over) label(hidden ? '霧の中でも拍を数える' : '葉と輪が重なったら下へ払う', W / 2, PAD_Y + 206, 36, CREAM);
  }

  function drawResult(t) {
    var y0 = H * 0.25, hh = H * 0.37;
    game.draw.rect(60, y0, W - 120, hh, INK, 0.92);
    game.draw.rect(60, y0, W - 120, DOT, won ? CORAL : CREAM);
    game.draw.rect(60, y0 + hh - DOT, W - 120, DOT, won ? CORAL : CREAM);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.3, 92, won ? CORAL : CREAM);
    label('SCORE ' + score, W / 2, H * 0.36, 56, CREAM);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 30, PEACH);
    game.draw.sprite(LOTUS, LOTUS_PAL, W / 2 - 150, H * 0.45, 9, { anchor: 'center' });
    label(bloomed + ' / ' + notes.length, W / 2 + 30, H * 0.45, 50, CREAM);
    label('COMBO ' + maxCombo + '   x2 ' + mistHits, W / 2, H * 0.49, 36, LEAF);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.54, 56, Math.floor(t * 6) % 2 ? CORAL : CREAM);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 40, PEACH);
    if (!won) {
      var left = 0;
      for (var i = 0; i < notes.length; i++) if (!notes[i].res) left++;
      label('あと' + Math.max(1, left) + '枚', W / 2, H * 0.215, 56, CORAL);
    }
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.595, 34, CREAM);
  }

  // ---- ATTRACT: 実ロジックでゴーストの指が下へ払う。2小節目は霧、5枚目は早く払って池に落ちる ----
  var demo = { t: 0, done: {}, anim: 0 };
  var DEMO_LEN = DEMO_BARS * 4 * SPB + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.anim = 0; }
    if (demo.anim > 0) demo.anim -= dt;
    var next = null;
    for (var i = 0; i < notes.length; i++) if (!notes[i].res && !demo.done[notes[i].idx]) { next = notes[i]; break; }
    if (next && running && hitStop <= 0) {
      var at = next.t + (next.idx === DEMO_FAIL ? -0.2 : 0);
      if (songT >= at - 0.12 && demo.anim <= 0) demo.anim = 0.2;
      if (songT >= at - 0.004) { demo.done[next.idx] = true; flick(); }
    }
    tickWorld(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (crouchT > 0) crouchT -= dt;
    if (hintT > 0) hintT -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      var k = demo.anim > 0 ? 1 - demo.anim / 0.2 : 0;
      game.draw.hand(W / 2 + 200, PAD_Y + 40 + k * 150 + (demo.anim > 0 ? 0 : Math.sin(t * 3) * 6), { press: demo.anim > 0, scale: 14 });
      game.draw.gradient(0, 230, [[0, INK], [1, DUSK]]);
      game.draw.rect(0, 218, W, DOT, CORAL, 0.6);
      label(GAME_TITLE, W / 2, 96 + Math.sin(t * 3) * 4, 88, CORAL);
      label('HI-SCORE ' + game.best, W / 2, 180, 34, CREAM);
      label('TAP TO START', W / 2, H * 0.977, 38, CREAM);
      return;
    }

    if (state === S.RESULT) {
      physics(dt);
      drawScene();
      drawHud();
      drawResult(t);
      return;
    }

    // ---- PLAYING ----
    realT += dt;
    if (over) {
      outroT -= dt;
      if (hitStop > 0) { hitStop -= dt; if (missFx) missFx.t = hitStop; if (hitStop <= 0) releaseMiss(); }
      else { updateFrog(dt); physics(dt); }
      mistLv += (0 - mistLv) * Math.min(1, dt * 6);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, bloomed: bloomed, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, mistHits: mistHits };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = -LEAD; game.audio.play('se_tap', 0.4); }
    } else {
      tickWorld(dt);
      if (!over && realT > READY_T + TIME_LIMIT + 3) finish(misses < MISS_MAX);
    }

    drawScene();
    drawHud();
    if (readyT > 0) {
      game.draw.rect(0, H * 0.42, W, 170, INK, 0.88);
      label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42 + 90, 108, CORAL);
    }
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.47, 100, won ? CORAL : CREAM);
    else if (over) drawResult(t);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
    demo.t = 0;
  });
})(game);
