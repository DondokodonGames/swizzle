// K-X-0008v3-locksmith-bench-key-offbeat.js
// 鍵屋の裏拍差し — 拍の頭で万力に届く合鍵の刻みを見て、下の7つの錠前から同じ刻みの鍵穴を、裏拍(拍と拍のまん中)で押して差し込む
// 操作: 合鍵は左から針金を伝って流れてきて、拍の頭にガチャンと中央の万力に挟まる。下の錠前盤の7つの錠前のうち、鍵の歯の並び(3か所の歯のあり・なし)と同じ形の鍵穴の錠前を、裏拍の頭(チャッと鳴る瞬間・万力の上の輪が閉じる時)に押すと鍵が飛んで差し込まれる。ちょうどでPERFECT、少しずれるとGOOD。形違いの錠前・表拍で押す(早すぎ)・遅すぎ・差し忘れはMISS(鍵が詰まって曲がる)。鍵が無い時の空押しは罰なし。前半は鍵の頭が錠前と同じ色、5小節目からは色の無い生地の鍵になり歯の形だけで見分ける(1小節前に作業灯がちらつき、色が抜けていく音で予告)
// 終わり: 前奏1小節+6小節(96BPM・28拍・約17.5秒・合鍵18本: 2拍ごと4本→毎拍8本→色無し6本)を差し終えて MISS 4回以内ならCLEAR(判定点+連続+色無しの倍点)。MISS 5回でGAME OVER
// @mechanic: gap_fit
// @theme: town_locksmith_key_offbeat
// 世界観: 町の小さな鍵屋の作業台で、鍵職人が万力に届く合鍵の刻みを見て、錠前盤に並んだ7つの錠前のうち同じ刻みの鍵穴へ裏拍ごとに差し込み、錠を鳴らして開けていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・差し込めた鍵の数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: 8bit PC MONITOR
// @art-direction: wood
var STYLE = { bg: ['#000000', '#0000aa'], main: ['#00aaaa', '#ffffff', '#ffff55'], accent: ['#ff5555', '#ff55ff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit PC MONITOR: 8色ベタ(黒・青・赤・紫・緑・水・黄・白)。細い線と二重線の枠ウィンドウ、中間色は市松ディザ
  var K0 = STYLE.bg[0], BLU = STYLE.bg[1], CYN = STYLE.main[0], WHT = STYLE.main[1], YEL = STYLE.main[2];
  var RED = STYLE.accent[0], MAG = STYLE.accent[1], GRN = '#55ff55', GRY = '#aaaaaa', DGR = '#555555', BRN = '#aa5500';

  var TITLE = 'KEY SHOP OFFBEAT';
  var BPM = 96;
  var SPB = 60 / BPM;              // 1拍 0.625秒
  var END_BEAT = 28;
  var TIME_LIMIT = 18.2;           // 28拍 = 17.5秒。放置でも READY 0.8 + 18.2 + 余韻 1.6 = 20.6秒で終わる
  var PERFECT_W = 0.055, GOOD_W = 0.12, NEAR_W = 0.34;
  var MAX_MISS = 5;
  var HIT_STOP = 0.35;
  var LEAD = 0.06;
  var WIRE_Y = 800, VISE_X = 540, VISE_Y = 820;
  var FADE_BEAT = 18;              // 色が抜け始める(2拍前に予告)

  // 錠前盤: 7つの錠前(上段4・下段3)。歯の形は3か所のあり/なしの7通り。色と音程も持つ
  var LOCKS = [
    { x: 150, y: 1520, pat: [1, 0, 0], col: RED, note: 'C5' },
    { x: 410, y: 1520, pat: [0, 1, 0], col: GRN, note: 'D5' },
    { x: 670, y: 1520, pat: [0, 0, 1], col: CYN, note: 'E5' },
    { x: 930, y: 1520, pat: [1, 1, 0], col: YEL, note: 'F5' },
    { x: 280, y: 1740, pat: [0, 1, 1], col: MAG, note: 'G5' },
    { x: 540, y: 1740, pat: [1, 0, 1], col: BLU, note: 'A5' },
    { x: 800, y: 1740, pat: [1, 1, 1], col: WHT, note: 'B5' }
  ];
  var PLATE_W = 210, PLATE_H = 170;

  // 譜面(オリジナルの節): [届く拍, 錠前]
  var CHART = [
    [4, 2], [6, 4], [8, 2], [10, 0],
    [12, 3], [13, 4], [14, 5], [15, 4], [16, 3], [17, 2], [18, 1], [19, 2],
    [20, 4], [21, 5], [22, 6], [24, 4], [25, 2], [26, 0]
  ];
  var DEMO_CHART = [[2, 2], [4, 4], [6, 0], [7, 5]];
  var DEMO_WRONG = 3;              // デモは最後の鍵を形違いの錠前へ差して詰まらせる
  var BASS = [['C3', 'C3', 'G2', 'G2'], ['C3', 'E3', 'G2', 'E3'], ['F2', 'A2', 'C3', 'A2'], ['G2', 'B2', 'D3', 'B2'], ['A2', 'C3', 'E3', 'C3'], ['F2', 'A2', 'C3', 'A2'], ['G2', 'B2', 'D3', 'G2']];
  var STAB = [['E4', 'G4'], ['E4', 'G4'], ['F4', 'A4'], ['D4', 'G4'], ['E4', 'A4'], ['F4', 'A4'], ['D4', 'B4'], ['E4', 'C5']];

  // ---- スプライト ----
  var SMITH = [
    '...bbbbbb...', '..bbbbbbbb..', '.bbbbbbbbbb.', '..wwwwwwww..', '..wkwwwwkw..', '..wwwwwwyw..',
    '..wwwrrwww..', '..kkkkkkkk..', '...wwwwww...', '..mmmmmmmm..', '.mmmmmmmmmm.', 'wwmmmmmmmmww', '..mmmmmmmm..', '..kk....kk..'
  ];
  var SMITH_HAPPY = SMITH.slice(0, 7).concat(['..kkkwwkkk..', '...wwrrww...']).concat(SMITH.slice(9));
  var SMITH_OOPS = SMITH.slice(0, 4).concat(['..wkkwwkkw..', '..wwwwwwyw..', '..wwwrrwww..', '..kkkkkkkk..', '...wkkkkw...']).concat(SMITH.slice(9));
  var SMITH_PAL = { b: BLU, w: WHT, k: K0, y: YEL, r: RED, m: MAG };
  var CAT = ['k...k...', 'kk.kk...', 'kkkkk...', 'kykyk..k', 'kkkkk.k.', '.kkkkkk.', '.kkkkkk.', '.k.k.k.k'];
  var CAT_B = ['k...k...', 'kk.kk...', 'kkkkk...', 'kkkkk.k.', 'kkkkk..k', '.kkkkkk.', '.kkkkkk.', '.k.k.k.k'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, keys, running, songT, beatN, offN, schedBar, readyT, beatPulse, offPulse;
  var plateFx, openT, stopT, stopKey, judgeW, judgeT, judgeX, judgeY, oopsT, happyT, fadeWarn;
  var score, perfects, goods, misses, hits, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var ch = demoMode ? DEMO_CHART : CHART;
    keys = [];
    for (var i = 0; i < ch.length; i++) {
      keys.push({ k: ch[i][0], lock: ch[i][1], blank: !demoMode && ch[i][0] >= 20, t: (ch[i][0] + 0.5) * SPB, res: '', at: -1, flyT: 0, to: -1 });
    }
    running = false; songT = 0; beatN = -1; offN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; offPulse = 0;
    plateFx = [0, 0, 0, 0, 0, 0, 0]; openT = [0, 0, 0, 0, 0, 0, 0];
    stopT = 0; stopKey = null; judgeW = ''; judgeT = 0; judgeX = W / 2; judgeY = 700; oopsT = 0; happyT = 0; fadeWarn = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; hits = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(1小節ずつ): 表拍のベース + 裏拍の刻み(チャッ) ----
  function playBar(b) {
    if (demoMode || over || b > 7) return;
    if (b === 7) {
      game.audio.melody([['C5', 2]], { tempo: BPM, wave: 'square', volume: 0.04, bass: [['C3', 2]], bassWave: 'triangle', bassVolume: 0.1 });
      return;
    }
    var mel = [], bass = [];
    for (var i = 0; i < 4; i++) { mel.push(['R', 0.5]); mel.push([STAB[b][i % 2], 0.5]); }
    for (var j = 0; j < 4; j++) bass.push([BASS[b][j], 1]);
    game.audio.melody(mel, { tempo: BPM, wave: 'square', volume: 0.035, bass: bass, bassWave: 'triangle', bassVolume: 0.1 });
  }

  // ---- 拍クロック(1本だけ): 表拍の頭で鍵が届き、裏拍の頭が差し込みの瞬間 ----
  function onBeat(n) {
    beatPulse = 1;
    if (over || n >= END_BEAT) return;
    sfx(70, 0.08, { wave: 'sine', volume: 0.12 });
    for (var i = 0; i < keys.length; i++) if (keys[i].k === n) sfx(900, 0.03, { wave: 'square', volume: 0.04 });
    if (!demoMode && n === FADE_BEAT) { fadeWarn = 2 * SPB; sfx(880, 0.6, { wave: 'triangle', volume: 0.06, slide: -600 }); }
  }
  function onOff(n) {
    offPulse = 1;
    if (over || n >= END_BEAT) return;
    sfx(3200, 0.02, { wave: 'square', volume: 0.025 });
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < 8 && songT >= schedBar * 4 * SPB - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    while (songT >= (offN + 1.5) * SPB) { offN++; onOff(offN); }
  }

  function say(word, x, y) { judgeW = word; judgeT = 0.42; judgeX = x; judgeY = y; }

  function success(kk, li, perfect) {
    kk.res = 'ok'; kk.to = li; kk.flyT = 0.14;
    hits++; combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    var pts = (perfect ? 100 : 50) + combo * 10;
    if (kk.blank) pts = Math.round(pts * 1.5);
    score += pts;
    openT[li] = 0.5; happyT = 0.35;
    var L = LOCKS[li];
    say(perfect ? 'PERFECT' : 'GOOD', L.x, L.y - 130);
    sfx(920, 0.045, { wave: 'triangle', volume: 0.14, slide: -520 });
    sfx(L.note, 0.18, { wave: 'triangle', volume: 0.1 });
    game.fx.burst(L.x, L.y, { color: L.col, count: perfect ? 14 : 8, speed: 300 });
    if (!demoMode) game.feedback.good(L.x, L.y - 40, { text: null, color: L.col, count: 4, volume: 0.07 });
    if (!demoMode && !milestone && hits >= 9) {
      milestone = true;
      game.audio.play('se_milestone', 0.35);
      game.fx.popup(hits + ' / ' + keys.length, W / 2, 620, { color: YEL, size: 72 });
    }
    if (!demoMode && !comboMile && combo >= 8) {
      comboMile = true;
      game.audio.play('se_powerup', 0.3);
      game.fx.popup('COMBO x' + combo, W / 2, 700, { color: CYN, size: 64 });
    }
  }

  function jam(kk, li, why) {
    kk.res = 'miss'; kk.to = li;
    misses++; combo = 0;
    stopT = HIT_STOP; stopKey = kk; oopsT = 0.7;
    var x = li >= 0 ? LOCKS[li].x : VISE_X, y = li >= 0 ? LOCKS[li].y - 130 : VISE_Y - 150;
    say('MISS', x, y);
    if (why === 'wrong') sfx(150, 0.25, { wave: 'sawtooth', volume: 0.08, slide: -40 });
    else if (why === 'early') sfx(240, 0.12, { wave: 'square', volume: 0.07, slide: -120 });
    else sfx(120, 0.25, { wave: 'sawtooth', volume: 0.07, slide: -50 });
  }

  // ---- 錠前を押す(入力の本体。ゴーストも同じ関数を呼ぶ) ----
  function insert(li) {
    if (!running || over) return 'none';
    plateFx[li] = 0.15;
    var kk = null, bd = 99;
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].res) continue;
      var d0 = Math.abs(songT - keys[i].t);
      if (d0 < bd) { bd = d0; kk = keys[i]; }
    }
    if (!kk || bd > NEAR_W) return 'free';
    var d = songT - kk.t;
    if (kk.lock !== li) { jam(kk, li, 'wrong'); return 'miss'; }
    if (Math.abs(d) <= GOOD_W) { success(kk, li, Math.abs(d) <= PERFECT_W); return 'ok'; }
    jam(kk, li, d < 0 ? 'early' : 'late');
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      game.fx.flash('#ffffff', 0.22);
      for (var i = 0; i < 7; i++) game.fx.burst(LOCKS[i].x, LOCKS[i].y, { color: LOCKS[i].col, count: 14, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (offPulse > 0) offPulse = Math.max(0, offPulse - dt * 5);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (happyT > 0) happyT -= dt;
    if (fadeWarn > 0) fadeWarn -= dt;
    for (var p = 0; p < 7; p++) { if (plateFx[p] > 0) plateFx[p] -= dt; if (openT[p] > 0) openT[p] -= dt; }
    for (var f = 0; f < keys.length; f++) if (keys[f].flyT > 0) keys[f].flyT -= dt;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var bx = stopKey && stopKey.to >= 0 ? LOCKS[stopKey.to].x : VISE_X;
        var by = stopKey && stopKey.to >= 0 ? LOCKS[stopKey.to].y : VISE_Y;
        if (!demoMode) game.feedback.bad(bx, by, { text: null, shake: 9 });
        else game.fx.shake(5, 0.15);
        stopKey = null;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var i = 0; i < keys.length; i++) {
      var kk = keys[i];
      if (!kk.res && songT > kk.t + GOOD_W) jam(kk, -1, 'late');
    }
    if (!demoMode && songT >= END_BEAT * SPB) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画(細線・二重枠・市松ディザ) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 3, y + 3, { size: sz, color: K0, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function box(x, y, w, h, col, t) {
    var k = t || 3;
    game.draw.rect(x, y, w, k, col); game.draw.rect(x, y + h - k, w, k, col);
    game.draw.rect(x, y, k, h, col); game.draw.rect(x + w - k, y, k, h, col);
  }
  function frame(x, y, w, h, col) { box(x, y, w, h, col, 4); box(x + 10, y + 10, w - 20, h - 20, col, 2); }
  function dither(x, y, w, h, col, s) {
    for (var yy = 0; yy < h; yy += s) {
      var off = (Math.floor(yy / s) % 2) * s;
      for (var xx = off; xx < w; xx += s * 2) game.draw.rect(x + xx, y + yy, s, s, col);
    }
  }

  // 鍵(頭の輪+軸+歯3か所)。sc=大きさ
  function drawKey(x, y, pat, col, sc, flash) {
    var c = flash ? WHT : col;
    var r = 34 * sc;
    game.draw.circle(x - 120 * sc, y, r, c);
    game.draw.circle(x - 120 * sc, y, r * 0.45, K0);
    game.draw.rect(x - 90 * sc, y - 9 * sc, 210 * sc, 18 * sc, flash ? WHT : GRY);
    game.draw.rect(x - 90 * sc, y - 9 * sc, 210 * sc, 4 * sc, WHT);
    for (var i = 0; i < 3; i++) {
      if (!pat[i]) continue;
      game.draw.rect(x + (-10 + i * 52) * sc, y + 9 * sc, 28 * sc, 26 * sc, flash ? WHT : GRY);
      game.draw.rect(x + (-10 + i * 52) * sc, y + 9 * sc, 4 * sc, 26 * sc, WHT);
    }
  }

  function drawShop() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, K0], [0.12, BLU], [0.4, K0], [1, K0]]);
    // 店の壁の窓(ウィンドウ枠のUI)と、壁の鍵掛け
    frame(24, 240, W - 48, 470, CYN);
    dither(40, 256, W - 80, 160, BLU, 12);
    for (var r = 0; r < 2; r++) {
      for (var h = 0; h < 7; h++) {
        var hx = 430 + h * 86, hy = 300 + r * 110;
        game.draw.circle(hx, hy, 6, YEL);
        game.draw.line(hx, hy, hx, hy + 24, GRY, 2);
        game.draw.circle(hx, hy + 36, 12, (h + r) % 3 === 0 ? YEL : GRY);
        game.draw.rect(hx - 3, hy + 46, 6, 34 + Math.sin(t * 2 + h + r) * 3, GRY);
      }
    }
    // 作業灯(ちらつき予告)
    var flick = fadeWarn > 0 && Math.floor(t * 18) % 2 === 0;
    game.draw.line(940, 240, 940, 330, GRY, 3);
    game.draw.rect(890, 330, 100, 34, flick ? DGR : YEL);
    if (!flick) game.draw.rect(860, 364, 160, 8, YEL, 0.35);
    // 鍵職人
    var art = oopsT > 0 ? SMITH_OOPS : happyT > 0 ? SMITH_HAPPY : SMITH;
    var bob = stopT > 0 ? 0 : beatPulse * 10;
    game.draw.sprite(art, SMITH_PAL, 190, 560 - bob, 14, { anchor: 'center' });
    // 店の猫(裏拍でしっぽ)
    game.draw.sprite(offPulse > 0.5 ? CAT_B : CAT, { k: DGR, y: YEL }, 900, 640, 10, { anchor: 'center' });
    // 作業台
    game.draw.rect(0, 900, W, 16, BRN);
    dither(0, 916, W, 88, BRN, 8);
    game.draw.rect(0, 1004, W, 4, BRN);
    for (var grain = 0; grain < 10; grain++) {
      var x = 35 + (grain * 193) % 960;
      var y = 921 + grain % 4 * 18;
      game.draw.line(x, y, Math.min(W, x + 112), y + 2, '#d59256', 2, 0.55);
    }
  }

  function drawWireAndVise() {
    // 針金
    game.draw.line(0, WIRE_Y - 60, VISE_X - 160, WIRE_Y - 60, GRY, 2);
    // 万力
    var clamp1 = beatPulse * 10;
    game.draw.rect(VISE_X - 200 - clamp1, VISE_Y + 40, 70, 60, CYN);
    game.draw.rect(VISE_X + 130 + clamp1, VISE_Y + 40, 70, 60, CYN);
    game.draw.rect(VISE_X - 200, VISE_Y + 100, 400, 24, DGR);
    for (var jaw = -1; jaw <= 1; jaw += 2) {
      var jx = VISE_X + jaw * (165 + clamp1);
      game.draw.rect(jx - 29, VISE_Y + 46, 58, 7, '#c9eced');
      for (var rib = 0; rib < 4; rib++) game.draw.rect(jx - 25, VISE_Y + 57 + rib * 8, 50, 3, '#346879');
    }
    box(VISE_X - 200, VISE_Y + 100, 400, 24, CYN, 2);
    // 裏拍の輪(縮んで閉じる瞬間が差し込み)
    var cur = null;
    for (var i = 0; i < keys.length; i++) {
      var kk = keys[i];
      if (!kk.res && songT >= kk.k * SPB - 0.02 && songT <= kk.t + GOOD_W) { cur = kk; break; }
    }
    if (state === S.PLAYING && !over) {
      var cue = cur && Math.abs(cur.t - songT) <= GOOD_W ? '今！ 同じ形の錠前を押す' : '歯の形を合わせて裏拍で押す';
      txt(cue, W / 2, 1350, 42, cur && Math.abs(cur.t - songT) <= GOOD_W ? YEL : WHT);
    }
    if (cur && running) {
      var u = clamp((cur.t - songT) / (0.5 * SPB), 0, 1);
      for (var s = 0; s < 32; s++) {
        var a = s / 32 * Math.PI * 2;
        game.draw.rect(VISE_X + 20 + Math.cos(a) * (190 + u * 150) - 5, VISE_Y + Math.sin(a) * (80 + u * 70) - 5, 10, 10, u < 0.12 ? WHT : YEL);
      }
    }
  }

  function drawKeys() {
    for (var i = 0; i < keys.length; i++) {
      var kk = keys[i];
      var pat = LOCKS[kk.lock].pat;
      var col = kk.blank ? DGR : LOCKS[kk.lock].col;
      if (kk === stopKey && stopT > 0) {
        var jx = kk.to >= 0 ? LOCKS[kk.to].x + 60 : VISE_X + 30;
        var jy = kk.to >= 0 ? LOCKS[kk.to].y - 120 : VISE_Y;
        drawKey(jx, jy, pat, col, 1.35, true);
        continue;
      }
      if (kk.res === 'ok' && kk.flyT > 0) {
        var u = 1 - kk.flyT / 0.14;
        var L = LOCKS[kk.to];
        drawKey(VISE_X + (L.x + 60 - VISE_X) * u, VISE_Y + (L.y - VISE_Y) * u, pat, col, 1 - u * 0.5, false);
        continue;
      }
      if (kk.res) continue;
      var arrive = kk.k * SPB;
      var appear = arrive - 2 * SPB;
      if (songT < appear) continue;
      var x, y = VISE_Y;
      if (songT < arrive) {
        var p = (songT - appear) / (2 * SPB);
        x = -160 + (VISE_X + 30 + 160) * p;
        y = WIRE_Y - 60 + 26;
        game.draw.line(x - 120, WIRE_Y - 60, x - 120, y - 30, GRY, 2);
      } else {
        x = VISE_X + 30;
      }
      drawKey(x, y, pat, col, songT < arrive ? 1.0 : 1.45, false);
    }
  }

  function drawBeatRow() {
    var inBar = beatN >= 0 ? beatN % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var lx = 210 + b * 220;
      var on = running && inBar === b;
      game.draw.rect(lx - 26, 1100, 52, 52, on ? (b === 0 ? RED : WHT) : K0);
      box(lx - 26, 1100, 52, 52, GRY, 4);
      var oon = running && offN >= 0 && offN % 4 === b && offPulse > 0.3;
      game.draw.rect(lx + 84, 1112, 28, 28, oon ? YEL : K0);
      box(lx + 84, 1112, 28, 28, YEL, 4);
    }
    // 進み具合(鍵の列)
    for (var i = 0; i < keys.length; i++) {
      var kx = 108 + i * 50, ky = 1230;
      var kk = keys[i];
      var col = kk.res === 'ok' ? LOCKS[kk.lock].col : kk.res === 'miss' ? RED : DGR;
      game.draw.circle(kx, ky, 12, col);
      game.draw.rect(kx - 3, ky + 10, 6, 26, col);
    }
  }

  function drawBoard() {
    frame(20, 1420, W - 40, 470, CYN);
    for (var i = 0; i < 7; i++) {
      var L = LOCKS[i];
      var x0 = L.x - PLATE_W / 2, y0 = L.y - PLATE_H / 2;
      var pr = plateFx[i] > 0;
      var hit = stopKey && stopT > 0 && stopKey.to === i;
      // つる(開くと跳ね上がる)
      var up = openT[i] > 0 ? 30 : 0;
      game.draw.line(L.x - 50, y0 - up, L.x - 50, y0 - 50 - up, GRY, 10);
      game.draw.line(L.x + 50, y0 - up, L.x + 50, y0 - 50 - up, GRY, 10);
      game.draw.line(L.x - 50, y0 - 50 - up, L.x + 50, y0 - 50 - up, GRY, 10);
      // 本体
      game.draw.rect(x0, y0, PLATE_W, PLATE_H - 30, hit ? WHT : pr ? DGR : K0);
      box(x0, y0, PLATE_W, PLATE_H - 30, L.col, 6);
      box(x0 + 12, y0 + 12, PLATE_W - 24, PLATE_H - 54, L.col, 2);
      for (var rivet = -1; rivet <= 1; rivet += 2) {
        game.draw.circle(L.x + rivet * (PLATE_W / 2 - 24), y0 + 25, 6, L.col, 0.76);
      }
      // 鍵穴(鍵の歯の並びと同じ形)
      var ky = L.y - 22;
      game.draw.rect(L.x - 70, ky - 10, 140, 20, hit ? RED : GRY);
      for (var t = 0; t < 3; t++) {
        if (!L.pat[t]) continue;
        game.draw.rect(L.x - 56 + t * 44, ky + 10, 24, 26, hit ? RED : GRY);
      }
      game.draw.rect(L.x - 70, ky - 10, 140, 3, WHT);
      if (openT[i] > 0) box(x0 - 8, y0 - 8, PLATE_W + 16, PLATE_H - 14, WHT, 3);
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, K0);
    frame(12, 12, W - 24, 206, WHT);
    if (!showPlay) return;
    txt('SCORE ' + score, 48, 86, 48, WHT, 'left');
    txt('BEST ' + prevBest, 48, 146, 30, YEL, 'left');
    txt(hits + ' / ' + keys.length, W - 48, 86, 46, CYN, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      game.draw.rect(W - 80 - m * 46, 130, 30, 30, m < MAX_MISS - misses ? RED : K0);
      box(W - 80 - m * 46, 130, 30, 30, RED, 2);
    }
    if (combo >= 3) txt('COMBO x' + combo, W / 2, 196, 32, MAG);
  }

  function drawScene() {
    drawShop();
    drawWireAndVise();
    drawBeatRow();
    drawBoard();
    drawKeys();
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, 58, judgeW === 'MISS' ? RED : judgeW === 'PERFECT' ? YEL : GRN);
  }

  // ---- ATTRACT: ゴーストが3本を裏拍で正しい錠前へ差し、4本目は形違いへ差して詰まらせる ----
  var DEMO_CYC = 9 * SPB + 0.9;
  var demo = { t: 0, x: 540, y: 1640, p: 0, i: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_CYC;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.p = 0; }
    var kk = keys[demo.i];
    if (kk) {
      var li = demo.i === keys.length - 1 ? DEMO_WRONG : kk.lock;
      var tx = LOCKS[li].x + 20, ty = LOCKS[li].y + 10;
      if (songT > kk.k * SPB - 0.1) { demo.x += (tx - demo.x) * Math.min(1, dt * 9); demo.y += (ty - demo.y) * Math.min(1, dt * 9); }
      if (!kk.res && songT >= kk.t) { insert(li); demo.p = 0.15; demo.i++; }
      else if (kk.res) demo.i++;
    } else {
      demo.x += (540 - demo.x) * Math.min(1, dt * 3); demo.y += (1640 - demo.y) * Math.min(1, dt * 3);
    }
    if (demo.p > 0) demo.p -= dt;
    tickWorld(dt);
  }

  function lockAt(x, y) {
    for (var i = 0; i < 7; i++) {
      var L = LOCKS[i];
      if (Math.abs(x - L.x) <= PLATE_W / 2 + 10 && y >= L.y - PLATE_H / 2 - 60 && y <= L.y + PLATE_H / 2) return i;
    }
    return -1;
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var li = lockAt(x, y);
    if (li < 0) { game.audio.tone(330, 0.03, { wave: 'square', volume: 0.03 }); return; }
    var r = insert(li);
    if (r === 'free') { game.audio.tone(LOCKS[li].note, 0.05, { wave: 'square', volume: 0.04 }); game.fx.burst(LOCKS[li].x, LOCKS[li].y, { color: GRY, count: 3, speed: 100 }); }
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
      game.draw.hand(demo.x, demo.y + (demo.p > 0 ? 0 : -30), { press: demo.p > 0, scale: 15 });
      txt(TITLE, W / 2, 92 + Math.sin(t * 3) * 4, 76, YEL);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 170, 34, CYN);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.985, 40, YEL);
      else txt('TAP TO START', W / 2, H * 0.985, 38, WHT);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(80, H * 0.2, W - 160, H * 0.44, K0);
      frame(80, H * 0.2, W - 160, H * 0.44, won ? GRN : RED);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 100, won ? GRN : RED);
      txt('SCORE ' + score, W / 2, H * 0.33, 60, WHT);
      txt(hits + ' / ' + keys.length, W / 2, H * 0.385, 54, CYN);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.43, 32, WHT);
      txt(maxCombo + ' COMBO', W / 2, H * 0.47, 40, MAG);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.53, 60, YEL);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.53, 44, YEL);
      if (!won) txt('あと' + Math.max(1, keys.length - hits) + '本', W / 2, H * 0.59, 50, RED);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.985, 38, WHT);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, keys: hits, total: keys.length, perfect: perfects, good: goods, misses: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; offN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 660, 120, YEL);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 660, 104, won ? GRN : RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
