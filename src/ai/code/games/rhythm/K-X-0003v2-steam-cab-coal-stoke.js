// K-X-0003v2-steam-cab-coal-stoke.js
// 運転台の石炭くべ — 炭水車から8分の拍で滑り落ちてくる石炭を拍に乗せて連打でくべ、圧力計の針を緑の帯に保ったまま峠の上まで機関車を走らせる。テンポは2小節ごとに速まる
// 操作: 画面のどこでも押すとスコップでひとすくいして火室へ投げる(押した瞬間で判定)。石炭は8分音符の間隔で樋を滑り落ち、スコップの先に着く瞬間(8分の頭)に押すとPERFECT/GOOD で圧が上がる。間の外れた押しは石炭をこぼして圧が少し下がる。圧は常に抜けていき、速い段ほど早く抜ける。くべすぎて針が上の赤に入ると安全弁が吹いてMISS、くべ足りず下の赤に入ると機関が息切れしてMISS。赤に近づくと(0.6秒以上前に)赤い帯が点滅し拍ごとに警告音。テンポは2小節ごとに126→142→158→174BPMへ上がり、1拍前に汽笛と速度灯の点滅で予告
// 終わり: 8小節(約13秒・石炭64個)を走り切ればCLEAR(緑の帯にいた時間×段の倍率+拍に乗ったひとすくい+連続)。MISS3回でGAME OVER
// @mechanic: mash
// @theme: steam_cab_coal_stoke
// 世界観: 峠越えの蒸気機関車の運転台で、機関助手が炭水車から滑り落ちてくる石炭を拍に合わせてくべ続け、圧力計の針を緑の帯に保ちながら速まる汽車を峠の上まで運ぶ
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・緑の帯にいた割合・拍に乗ったひとすくいの数・PERFECT/GOOD・こぼした数・安全弁と息切れの回数・最大連続
// スタイル: 90s LOW POLY
// @art-direction: metal
var STYLE = { bg: ['#1e2430', '#3a4252'], main: ['#d8a640', '#ff7a2a', '#efe6cf'], accent: ['#4fc46a', '#e8463a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s LOW POLY: 面は横ストリップのベタ塗り、輪郭は line、頂点を毎フレームわずかに揺らす。遠景はフォグで潰す
  var STEEL = STYLE.bg[0], STEEL2 = STYLE.bg[1], BRASS = STYLE.main[0], FIRE = STYLE.main[1], CREAM = STYLE.main[2];
  var GREEN = STYLE.accent[0], RED = STYLE.accent[1];
  var FOG = '#c9b2a0', COAL = '#1a1a1c', SKIN = '#e8b48a', CAP = '#2f4a78', YEL = '#f2d04a';

  var TITLE = 'STOKER RUN';
  var BPMS = [126, 126, 142, 142, 158, 158, 174, 174];
  var BARS = BPMS.length;
  var barStart = [0];
  for (var bb = 0; bb < BARS; bb++) barStart.push(barStart[bb] + 4 * 60 / BPMS[bb]);
  var SONG_END = barStart[BARS];          // 約13.0秒
  var DECAY = [0.12, 0.12, 0.14, 0.14, 0.16, 0.16, 0.18, 0.18];
  var GOOD_F = 0.3, PERFECT_F = 0.13;     // 判定窓は8分の間隔に対する割合(拍の頭からのずれ)
  var GAIN_P = 0.06, GAIN_G = 0.05, SPILL = 0.015;
  var BAND_LO = 0.42, BAND_HI = 0.76, WARN_LO = 0.32, WARN_HI = 0.82, STALL_P = 0.2, BLOW_P = 0.92;
  var MAX_MISS = 3, HIT_STOP = 0.38, LEAD = 0.06;
  var TIME_LIMIT = 14.2;                  // 放置でも READY 0.8 + 14.2 + 余韻 1.6 = 16.6秒以内で終わる(実際は息切れ3回で約6秒)
  var GX = 290, GY = Math.round(H * 0.47), GR = 200;          // 圧力計
  var DMX = 560, DMY = Math.round(H * 0.64);                   // 火室の口
  var SPX = 560, SPY = Math.round(H * 0.855);                  // スコップの先(石炭が着く所)
  var CHX = 1100, CHY = Math.round(H * 0.74);                  // 炭水車の樋の上端

  // 伴奏(オリジナル): 8分の節 + 拍ごとの「シュッ」ベース。小節ごとにその段のテンポで鳴らす
  var MEL = [
    ['D5', 'A4', 'D5', 'E5', 'F#5', 'E5', 'D5', 'A4'], ['B4', 'D5', 'E5', 'F#5', 'A5', 'F#5', 'E5', 'D5'],
    ['E5', 'B4', 'E5', 'F#5', 'G5', 'F#5', 'E5', 'B4'], ['C#5', 'E5', 'F#5', 'G5', 'A5', 'G5', 'F#5', 'E5'],
    ['F#5', 'D5', 'F#5', 'G5', 'A5', 'B5', 'A5', 'F#5'], ['G5', 'E5', 'G5', 'A5', 'B5', 'A5', 'G5', 'E5'],
    ['A5', 'F#5', 'A5', 'B5', 'C#6', 'B5', 'A5', 'F#5'], ['D6', 'A5', 'F#5', 'A5', 'D6', 'R', 'D5', 'R']
  ];
  var BASS = [['D2', 'D3'], ['G2', 'G3'], ['E2', 'E3'], ['A2', 'A3'], ['D2', 'D3'], ['E2', 'E3'], ['A2', 'A3'], ['D2', 'D3']];

  // ---- スプライト(顔と石炭) ----
  var PAL = { C: CAP, S: SKIN, K: COAL, D: '#8a6a58', M: '#a04a3a', N: RED, G: '#6c6c74', W: CREAM };
  var HEAD = ['..CCCCCC..', '.CCCCCCCC.', 'CCCCCCCCCC', '.SSSSSSSS.', '.SKSSSSKS.', '.SSSSSSSS.', '.SDSSSSDS.', '..SSMMSS..', '...SSSS...', '..NNNNNN..'];
  var HEAD_PUFF = HEAD.slice(0, 7).concat(['..SMMMMS..', '...SSSS...', '..NNNNNN..']);
  var HEAD_OOPS = HEAD.slice(0, 4).concat(['.KKSSSSKK.', '.KKSSSSKK.', '.SDSSSSDS.', '..SSKKSS..', '...SSSS...', '..NNNNNN..']);
  var LUMP = ['.GGKK.', 'GKKKKK', 'KKKKKK', '.KKKK.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, notes, beats, running, songT, beatN, schedBar, readyT, beatPulse, beatInBar, curBar;
  var P, stopT, stopKind, stopP, oopsT, judgeW, judgeT, swingT, fireGlow, flying, spillT, whistleT, steam, scroll;
  var score, perfects, goods, spills, blows, stalls, misses, combo, maxCombo, bandTime, over, won, outroT, prevBest, milestone, comboMile, warnBeat;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    bars = demoMode ? 3 : BARS;
    notes = []; beats = [];
    for (var b = 0; b < bars; b++) {
      var spb = 60 / BPMS[b];
      for (var i = 0; i < 8; i++) notes.push({ t: barStart[b] + i * spb / 2, b: b, i: i, res: '', resT: 0, win: GOOD_F * spb / 2, pwin: PERFECT_F * spb / 2, lead: 2 * spb });
      for (var j = 0; j < 4; j++) beats.push(barStart[b] + j * spb);
    }
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0; beatInBar = -1; curBar = 0;
    P = demoMode ? 0.66 : 0.52;
    stopT = 0; stopKind = ''; stopP = P; oopsT = 0; judgeW = ''; judgeT = 0;
    swingT = 0; fireGlow = 0; flying = []; spillT = 0; whistleT = 0; steam = []; scroll = 0;
    score = 0; perfects = 0; goods = 0; spills = 0; blows = 0; stalls = 0; misses = 0; combo = 0; maxCombo = 0; bandTime = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false; warnBeat = -1;
    if (demoMode) running = true;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var m = MEL[b % MEL.length], mel = [], bass = [];
    for (var i = 0; i < 8; i++) mel.push([m[i], 0.5]);
    var r = BASS[b % BASS.length];
    bass.push([r[0], 1]); bass.push([r[1], 1]); bass.push([r[0], 1]); bass.push([r[1], 1]);
    game.audio.melody(mel, { tempo: BPMS[b], wave: 'square', volume: 0.05, bass: bass, bassWave: 'triangle', bassVolume: 0.12 });
  }

  function barAt(t) {
    for (var b = 0; b < bars; b++) if (t < barStart[b + 1]) return b;
    return bars - 1;
  }

  // ---- 拍クロック(1本だけ。段ごとにテンポが上がる表を持つ)。ヒットストップ中も止めない ----
  function onBeat(n) {
    beatPulse = 1;
    beatInBar = n % 4;
    var b = Math.floor(n / 4);
    steam.push({ x: 900, y: 300, r: 26, a: 0.8, chimney: true });
    if (beatInBar === 0 && b > 0 && b < bars && BPMS[b] !== BPMS[b - 1]) {
      if (!demoMode) {
        game.audio.play('se_powerup', 0.35);
        game.fx.popup('▲ ' + BPMS[b], W / 2, 560, { color: YEL, size: 72 });
      }
    }
    // 次の小節でテンポが上がる時は1拍前に汽笛
    if (beatInBar === 3 && b + 1 < bars && BPMS[b + 1] !== BPMS[b]) {
      whistleT = 60 / BPMS[b];
      sfx(740, 0.22, { wave: 'square', volume: 0.06, slide: 60 });
      sfx(988, 0.22, { wave: 'square', volume: 0.05, slide: 60 });
    }
    if (!demoMode && !over && (P < WARN_LO || P > WARN_HI) && stopT <= 0) {
      warnBeat = n;
      sfx(1400, 0.05, { wave: 'square', volume: 0.06 });
    }
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= barStart[schedBar] - LEAD) { playBar(schedBar); schedBar++; }
    while (beatN + 1 < beats.length && songT >= beats[beatN + 1]) { beatN++; onBeat(beatN); }
    curBar = barAt(songT);
  }

  function say(word) { judgeW = word; judgeT = 0.4; }

  // ---- ひとすくい(押した瞬間で判定) ----
  function shovel() {
    if (!running || over) return 'none';
    if (stopT > 0) { sfx(160, 0.04, { wave: 'square', volume: 0.04 }); return 'stop'; }
    swingT = 0.12;
    sfx(320, 0.03, { wave: 'square', volume: 0.04, slide: -120 });
    var n = null, bd = 99;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].res) continue;
      var d = Math.abs(songT - notes[i].t);
      if (d < bd) { bd = d; n = notes[i]; }
      if (notes[i].t > songT + 1) break;
    }
    if (n && bd <= n.win) {
      var perfect = bd <= n.pwin;
      n.res = 'ok'; n.resT = songT;
      combo++; if (combo > maxCombo) maxCombo = combo;
      if (perfect) perfects++; else goods++;
      P = Math.min(1, P + (perfect ? GAIN_P : GAIN_G));
      score += (perfect ? 30 : 15) + Math.min(20, combo);
      flying.push({ t: 0 });
      fireGlow = 1;
      say(perfect ? 'PERFECT' : 'GOOD');
      sfx(perfect ? 1175 : 880, 0.04, { wave: 'triangle', volume: 0.07 });
      sfx(112, 0.12, { wave: 'sawtooth', volume: 0.05, slide: -60 });
      if (!demoMode && perfect && combo % 8 === 0) game.feedback.good(DMX, DMY, { text: null, color: FIRE, count: 8, volume: 0.12 });
      else game.fx.burst(DMX, DMY, { color: FIRE, count: perfect ? 6 : 3, speed: 200 });
      if (!demoMode && combo >= 16 && !comboMile) {
        comboMile = true;
        game.fx.popup(combo + ' COMBO', W / 2, 470, { color: YEL, size: 64 });
      }
      return 'ok';
    }
    // 拍の外れ: 石炭をこぼす(圧が少し下がり、連続が切れる)
    spills++; combo = 0; spillT = 0.2;
    P = Math.max(0, P - SPILL);
    sfx(200, 0.06, { wave: 'sawtooth', volume: 0.04, slide: -80 });
    game.fx.burst(SPX, SPY, { color: '#55555c', count: 5, speed: 160 });
    return 'spill';
  }

  // ---- 帯を外れた(安全弁が吹く / 息切れ) ----
  function outOfBand(kind) {
    misses++; combo = 0;
    if (kind === 'blow') blows++; else stalls++;
    stopT = HIT_STOP; stopKind = kind; stopP = P; oopsT = 0.7;
    say('MISS');
    if (kind === 'blow') {
      for (var i = 0; i < 6; i++) steam.push({ x: 860 + game.random(-30, 30), y: 690 - i * 30, r: 40 + i * 8, a: 1, chimney: false });
      sfx(2400, 0.4, { wave: 'sawtooth', volume: 0.04, slide: -1600 });
      P = 0.62;
    } else {
      sfx(70, 0.4, { wave: 'square', volume: 0.08, slide: -30 });
      P = 0.42;
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 400 + (MAX_MISS - 1 - misses) * 120;
      game.audio.play('se_success', 0.55);
      game.fx.flash(YEL, 0.18);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(300, 1400), { color: i % 2 ? YEL : FIRE, count: 16, speed: 380 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 5);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (swingT > 0) swingT -= dt;
    if (spillT > 0) spillT -= dt;
    if (whistleT > 0) whistleT -= dt;
    if (fireGlow > 0) fireGlow = Math.max(0, fireGlow - dt * 3);
    for (var f = flying.length - 1; f >= 0; f--) { flying[f].t += dt; if (flying[f].t > 0.16) flying.splice(f, 1); }
    for (var s = steam.length - 1; s >= 0; s--) {
      var st = steam[s];
      st.r += dt * 60; st.a -= dt * (st.chimney ? 0.9 : 1.4);
      if (st.chimney) { st.x -= dt * (200 + BPMS[curBar] * 2); st.y -= dt * 30; } else st.y -= dt * 120;
      if (st.a <= 0) steam.splice(s, 1);
    }
    scroll += dt * BPMS[curBar] * 3.2;
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(GX, GY, { text: null, shake: 10 });
        else game.fx.shake(6, 0.15);
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (!n.res && songT > n.t + n.win) { n.res = 'pass'; n.resT = songT; }
    }
    if (over) return;
    if (stopT <= 0) {
      P = Math.max(0, P - DECAY[curBar] * dt);
      if (P >= BAND_LO && P <= BAND_HI) { bandTime += dt; score += dt * 40 * (1 + Math.floor(curBar / 2)); }
      if (P >= BLOW_P) outOfBand('blow');
      else if (P <= STALL_P) outOfBand('stall');
    }
    if (!milestone && songT >= SONG_END / 2 && !demoMode) {
      milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup(Math.round(bandTime / Math.max(0.01, songT) * 100) + '%', W / 2, 640, { color: GREEN, size: 72 });
    }
    if (!demoMode && songT >= SONG_END) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画: ストリップ塗りのポリゴン ----
  function poly(pts, col, alpha) {
    var t = game.time.elapsed, j = [];
    var minY = 99999, maxY = -99999;
    for (var i = 0; i < pts.length; i++) {
      var jx = pts[i][0] + Math.sin(t * 23 + i * 1.7 + pts[i][1] * 0.01) * 1.2;
      var jy = pts[i][1] + Math.cos(t * 19 + i * 2.3 + pts[i][0] * 0.01) * 1.2;
      j.push([jx, jy]);
      if (jy < minY) minY = jy;
      if (jy > maxY) maxY = jy;
    }
    for (var y = Math.floor(minY); y < maxY; y += 3) {
      var yc = y + 1.5, lo = 99999, hi = -99999;
      for (var k = 0; k < j.length; k++) {
        var a = j[k], b = j[(k + 1) % j.length];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
          var x = a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]);
          if (x < lo) lo = x;
          if (x > hi) hi = x;
        }
      }
      if (hi > lo) game.draw.rect(lo, y, hi - lo + 1, 3, col, alpha);
    }
  }
  function edges(pts, col, w) {
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      game.draw.line(a[0], a[1], b[0], b[1], col, w || 3);
    }
  }
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.07));
    game.draw.text(str, x + o, y + o, { size: sz, color: STEEL, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawWindow() {
    var t = game.time.elapsed;
    game.draw.gradient(240, 640, [[0, '#f6d9a0'], [0.6, '#f0a66a'], [1, FOG]]);
    // 遠い山(フォグに沈む・ゆっくり)
    for (var i = 0; i < 6; i++) {
      var hx = ((i * 300 - scroll * 0.15) % 1800 + 1800) % 1800 - 300, hh = 120 + (i % 3) * 40;
      poly([[hx - 200, 560], [hx, 560 - hh], [hx + 30, 560]], '#9a8f86');
      poly([[hx + 30, 560], [hx, 560 - hh], [hx + 230, 560]], '#857b74');
    }
    game.draw.rect(0, 470, W, 100, FOG, 0.45);
    // 近い丘(速い)
    for (var k = 0; k < 5; k++) {
      var nx = ((k * 420 - scroll * 0.5) % 2100 + 2100) % 2100 - 400, nh = 90 + (k % 2) * 50;
      poly([[nx - 260, 610], [nx, 610 - nh], [nx + 20, 610]], '#6f8f55');
      poly([[nx + 20, 610], [nx, 610 - nh], [nx + 300, 610]], '#557344');
    }
    // 電柱(とても速い)
    for (var p = 0; p < 4; p++) {
      var px = ((p * 380 - scroll * 1.6) % 1520 + 1520) % 1520 - 100;
      game.draw.line(px, 380, px, 640, '#3b3430', 10);
      game.draw.line(px - 40, 400, px + 40, 400, '#3b3430', 8);
    }
    // 煙(拍ごとにひと吐き)
    for (var s = 0; s < steam.length; s++) if (steam[s].chimney) game.draw.circle(steam[s].x, steam[s].y, steam[s].r, '#e8e4dc', Math.max(0, steam[s].a) * 0.7);
    game.draw.rect(0, 610, W, 30, '#4a3c34');
    // 窓枠
    game.draw.rect(0, 230, W, 22, STEEL);
    game.draw.rect(0, 636, W, 24, STEEL);
    game.draw.rect(0, 230, 40, 430, STEEL);
    game.draw.rect(W - 40, 230, 40, 430, STEEL);
    game.draw.rect(530, 230, 20, 430, STEEL);
    if (whistleT > 0 && Math.floor(t * 16) % 2 === 0) game.draw.rect(40, 252, W - 80, 384, YEL, 0.12);
  }

  function angOf(p) { return Math.PI * 0.75 + p * Math.PI * 1.5; }

  function drawBackhead() {
    var t = game.time.elapsed;
    game.draw.gradient(660, 1440, [[0, STEEL2], [1, STEEL]]);
    for (var r = 0; r < 9; r++) {
      game.draw.circle(60 + r * 120, 690, 8, '#5a6476');
      game.draw.circle(60 + r * 120, 1400, 8, '#5a6476');
    }
    // 圧力計(緑の帯・黄・赤。赤に近いと赤い帯が点滅)
    var warnLo = P < WARN_LO, warnHi = P > WARN_HI;
    var blink = Math.floor(t * 10) % 2 === 0;
    game.draw.circle(GX, GY + 10, GR + 26, '#000000', 0.35);
    game.draw.circle(GX, GY, GR + 22, BRASS);
    game.draw.circle(GX, GY, GR, CREAM);
    for (var a = 0; a <= 60; a++) {
      var pp = a / 60, ang = angOf(pp);
      var col = pp <= STALL_P || pp >= BLOW_P ? RED : (pp >= BAND_LO && pp <= BAND_HI ? GREEN : YEL);
      var big = (col === RED) && ((warnLo && pp <= STALL_P) || (warnHi && pp >= BLOW_P)) && blink;
      game.draw.circle(GX + Math.cos(ang) * (GR - 30), GY + Math.sin(ang) * (GR - 30), big ? 22 : 14, big ? '#ffffff' : col);
    }
    var hitG = stopT > 0;
    var np = hitG ? stopP : P;
    var na = angOf(np);
    game.draw.line(GX, GY, GX + Math.cos(na) * (GR - 20) * (hitG ? 1.1 : 1), GY + Math.sin(na) * (GR - 20) * (hitG ? 1.1 : 1), hitG ? '#ffffff' : STEEL, hitG ? 16 : 10);
    game.draw.circle(GX, GY, 26, hitG ? '#ffffff' : BRASS);
    // 拍の灯(4つ)と速度灯(4段)
    for (var i = 0; i < 4; i++) {
      var lit = running && beatInBar === i && beatPulse > 0.05;
      game.draw.circle(640 + i * 105, 790, 34, '#11151d');
      game.draw.circle(640 + i * 105, 790, lit ? 28 : 22, lit ? YEL : '#55606f');
    }
    var stage = Math.floor(curBar / 2);
    for (var k = 0; k < 4; k++) {
      var on = k <= stage, bl = whistleT > 0 && k === stage + 1 && blink;
      poly([[620 + k * 105, 920], [690 + k * 105, 920], [670 + k * 105, 880], [640 + k * 105, 880]], on || bl ? FIRE : '#4a5363');
    }
    // 安全弁
    var valveHot = P > WARN_HI || (stopT > 0 && stopKind === 'blow');
    game.draw.rect(830, 640, 60, 70, valveHot && blink ? RED : BRASS);
    game.draw.rect(815, 700, 90, 24, BRASS);
    for (var s = 0; s < steam.length; s++) if (!steam[s].chimney) game.draw.circle(steam[s].x, steam[s].y, steam[s].r, '#ffffff', Math.max(0, steam[s].a) * 0.8);
    if (P > WARN_HI && Math.floor(t * 8) % 2 === 0) game.draw.circle(860, 610, 26, '#ffffff', 0.5);
    // 火室の扉(台形)と炎
    var door = [[DMX - 160, DMY - 110], [DMX + 160, DMY - 110], [DMX + 200, DMY + 110], [DMX - 200, DMY + 110]];
    poly(door, '#2a2f38');
    edges(door, '#11151d', 6);
    var glow = Math.min(1, 0.35 + fireGlow * 0.6 + beatPulse * 0.2);
    var mouth = [[DMX - 110, DMY - 60], [DMX + 110, DMY - 60], [DMX + 130, DMY + 60], [DMX - 130, DMY + 60]];
    poly(mouth, '#24120d');
    for (var row = 0; row < 3; row++) {
      for (var brick = 0; brick < 5; brick++) {
        var brickX = DMX - 92 + brick * 39 + (row % 2) * 9;
        game.draw.rect(brickX, DMY - 48 + row * 25, 31, 19, '#a64c29', 0.24 + glow * 0.35);
      }
    }
    for (var grate = 0; grate < 7; grate++) {
      var grateX = DMX - 99 + grate * 33;
      game.draw.line(grateX - 7, DMY + 57, grateX, DMY + 25, '#6e4536', 6);
      var flame = 17 + glow * 44 + Math.sin(game.time.elapsed * 18 + grate * 1.8) * 12;
      poly([[grateX - 19, DMY + 48], [grateX + 5, DMY + 48 - flame], [grateX + 18, DMY + 48]], FIRE, glow);
      poly([[grateX - 7, DMY + 48], [grateX + 4, DMY + 48 - flame * 0.62], [grateX + 9, DMY + 48]], YEL, glow);
    }
    if (stopT > 0 && stopKind === 'stall') poly(mouth, '#ffffff', 0.6);
  }

  function drawChute() {
    // 炭水車の樋(右上から スコップの先へ)
    poly([[CHX, CHY - 40], [CHX, CHY + 40], [SPX + 40, SPY + 30], [SPX + 40, SPY - 30]], '#2c323d');
    edges([[CHX, CHY - 40], [SPX + 40, SPY - 30]], '#7a8494', 4);
    // 石炭の山
    poly([[700, 1920], [900, 1730], [1080, 1700], [1080, 1920]], '#26262b');
    poly([[820, 1920], [960, 1780], [1080, 1790], [1080, 1920]], '#3a3a42');
    // 流れてくる石炭(8分ごと。拍の頭は大きい)
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var u = (n.t - songT) / n.lead;
      if (n.res === '' && u >= -0.1 && u <= 1.05) {
        var x = SPX + (CHX - SPX) * Math.max(0, u), y = SPY + (CHY - SPY) * Math.max(0, u);
        var big = n.i % 2 === 0;
        game.draw.sprite(LUMP, PAL, x, y - 24, big ? 13 : 9, { anchor: 'center' });
      } else if (n.res === 'pass' && songT - n.resT < 0.3) {
        var k = (songT - n.resT) / 0.3;
        game.draw.sprite(LUMP, PAL, SPX - 30, SPY - 10 + k * 160, 9, { anchor: 'center', alpha: 1 - k });
      }
    }
    if (!running || over) return;
    var inWindow = notes.some(function (note) { return !note.res && Math.abs(note.t - songT) <= note.win; });
    var needsCoal = P < 0.6;
    var canStoke = stopT <= 0 && needsCoal && inWindow;
    var cueColor = canStoke ? YEL : CREAM;
    var cue = stopT > 0 ? '復旧中' : !needsCoal ? '圧力が下がるまで待つ' : inWindow ? '今だ！ 投炭' : '石炭が印に来たらタップ';
    game.draw.circle(SPX, SPY, 53, canStoke ? YEL : BRASS, canStoke ? 0.78 : 0.25);
    game.draw.circle(SPX, SPY, 41, '#1d222a', 0.82);
    if (!demoMode) txt(cue, W / 2, 1840, 46, cueColor);

  }

  function drawFireman() {
    var t = game.time.elapsed;
    var bob = beatPulse * 8 + Math.sin(t * 2.5) * 3;
    var bx = 260, by = 1640 - bob;
    // 胴(作業着)と腕
    poly([[bx - 90, by - 120], [bx + 80, by - 120], [bx + 110, by + 140], [bx - 120, by + 140]], CAP);
    poly([[bx - 90, by - 120], [bx - 10, by - 120], [bx - 40, by + 140], [bx - 120, by + 140]], '#26406a');
    edges([[bx - 90, by - 120], [bx + 80, by - 120], [bx + 110, by + 140], [bx - 120, by + 140]], '#141c2c', 4);
    var art = oopsT > 0 ? HEAD_OOPS : (swingT > 0 ? HEAD_PUFF : HEAD);
    game.draw.sprite(art, PAL, bx, by - 200, 14, { anchor: 'center' });
    // スコップ: 構え=先が樋の先、振り=先が火室の口
    var tipX = swingT > 0 ? DMX - 60 : SPX - 40, tipY = swingT > 0 ? DMY + 90 : SPY + 10;
    var hx = bx + 60, hy = by - 40;
    game.draw.line(bx + 40, by - 90, hx, hy, SKIN, 26);
    game.draw.line(hx, hy, tipX, tipY, '#8a6a58', 14);
    poly([[tipX - 50, tipY - 26], [tipX + 50, tipY - 26], [tipX + 40, tipY + 26], [tipX - 40, tipY + 26]], '#9aa3b0');
    // 投げ込んだ石炭(放物線)
    for (var f = 0; f < flying.length; f++) {
      var k = flying[f].t / 0.16;
      var fx = SPX + (DMX - SPX) * k, fy = SPY + (DMY - SPY) * k - Math.sin(k * Math.PI) * 120;
      game.draw.sprite(LUMP, PAL, fx, fy, 10, { anchor: 'center' });
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, STEEL);
    game.draw.rect(0, 222, W, 8, BRASS);
    if (!showPlay) return;
    txt('SCORE ' + Math.floor(score), 40, 66, 46, CREAM, 'left');
    txt('BEST ' + prevBest, 40, 118, 30, BRASS, 'left');
    txt(BPMS[curBar] + '', W - 40, 66, 46, YEL, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 54;
      game.draw.circle(mx, 124, 18, m < MAX_MISS - misses ? GREEN : RED);
    }
    // 峠までの道のり
    var prog = Math.min(1, Math.max(0, songT) / SONG_END);
    game.draw.rect(60, 176, W - 160, 14, '#11151d');
    game.draw.rect(60, 176, (W - 160) * prog, 14, BRASS);
    poly([[W - 100, 196], [W - 70, 150], [W - 40, 196]], GREEN);
    game.draw.circle(60 + (W - 160) * prog, 183, 16, FIRE);
    if (combo >= 4) txt(combo + ' COMBO', W / 2, 120, 32, YEL);
  }

  function drawFloor() {
    game.draw.gradient(0, H, [[0, STEEL], [0.75, '#232a36'], [1, '#0e1118']]);
    // 運転台の床板(縞鋼板)
    for (var r = 0; r < 6; r++) {
      var y = 1450 + r * 80;
      game.draw.line(0, y, W, y, '#2e3644', 4);
      for (var c = 0; c < 9; c++) game.draw.line(c * 130 + (r % 2) * 65, y + 20, c * 130 + (r % 2) * 65 + 40, y + 50, '#3c4556', 5);
    }
  }

  function drawScene() {
    drawFloor();
    drawWindow();
    drawBackhead();
    drawChute();
    drawFireman();
    if (judgeT > 0) txt(judgeW, DMX + 40, DMY - 200, judgeW === 'MISS' ? 78 : 56, judgeW === 'MISS' ? RED : (judgeW === 'PERFECT' ? YEL : CREAM));
  }

  // ---- ATTRACT: ゴーストが8分の拍で連打してくべ、くべすぎて安全弁を吹かせる(MISS)→帯を見ながら加減して保つ ----
  var DEMO_LEN = barStart[3] + 0.8;
  var demo = { t: 0, press: 0, blown: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; demo.blown = false; }
    if (blows > 0) demo.blown = true;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.res || songT < n.t) continue;
      if (songT > n.t + n.win * 0.5) continue;
      var want = !demo.blown || P < 0.6;
      if (want && stopT <= 0) { shovel(); demo.press = 0.07; }
      break;
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < 230) { game.audio.tone(150, 0.03, { wave: 'square', volume: 0.03 }); return; }
    shovel();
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
      game.draw.hand(720, 1720 + (demo.press > 0 ? 0 : -26), { press: demo.press > 0, scale: 16 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 92, BRASS);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, CREAM);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 60, 46, YEL);
      else txt('TAP TO START', W / 2, H - 60, 42, CREAM);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      poly([[80, 290], [W - 80, 290], [W - 60, 1220], [60, 1220]], STEEL);
      edges([[80, 290], [W - 80, 290], [W - 60, 1220], [60, 1220]], BRASS, 6);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 100, won ? GREEN : RED);
      txt('SCORE ' + Math.floor(score), W / 2, 520, 62, CREAM);
      txt(Math.round(bandTime / Math.max(0.01, Math.min(songT, SONG_END)) * 100) + '%', W / 2, 620, 58, GREEN);
      txt((perfects + goods) + ' / ' + notes.length, W / 2, 710, 48, YEL);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 800, 36, CREAM);
      txt('▲' + blows + '   ▼' + stalls + '   ' + spills, W / 2, 880, 40, BRASS);
      txt(maxCombo + ' COMBO', W / 2, 960, 42, CREAM);
      if (won && Math.floor(score) > prevBest) txt('NEW RECORD', W / 2, 1060, 62, Math.floor(t * 6) % 2 ? YEL : FIRE);
      else txt('BEST ' + Math.max(prevBest, won ? Math.floor(score) : 0), W / 2, 1060, 46, BRASS);
      if (!won) txt('あと' + Math.max(1, BARS - curBar) + '小節', W / 2, 1150, 52, CREAM);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 60, 40, CREAM);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: Math.floor(score), bandPercent: Math.round(bandTime / Math.max(0.01, Math.min(songT, SONG_END)) * 100), onBeat: perfects + goods, total: notes.length, perfect: perfects, good: goods, spills: spills, valveBlows: blows, stalls: stalls, misses: misses, maxCombo: maxCombo };
        if (won) game.end.success(Math.floor(score), stats);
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, 450, 120, YEL);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, 450, 104, won ? GREEN : RED);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
