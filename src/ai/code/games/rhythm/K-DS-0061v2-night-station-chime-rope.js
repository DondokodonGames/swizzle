// K-DS-0061v2-night-station-chime-rope.js
// 夜の駅のチャイム綱 — 構内放送の曲の切れ目の拍で綱を引いて押さえ続け、次の曲の頭の拍ぴったりで離す。曲ごとに拍子と速さが切り替わる
// 操作: 画面のどこでも押すと綱を引き(押した瞬間で判定)、押している間チャイムが鳴り続け、離すと止まる(離した瞬間で判定)。曲の最後の小節に入ると卓の下段の灯が次の曲の拍型(4つ・3つ・2つ・長短)で点滅し、同じ数のピッという予告音が鳴る。曲の切れ目の拍(次の小節の頭)で押し、次の曲の拍型の1小節ぶん(3拍・2拍・4拍・3拍)押さえ続け、次の曲の頭の拍で離す。前半2回は押している間も次の曲の速さでコツコツと数え打ちが鳴り灯も進むが、後半2回は最初の1打だけで灯も音も消えるので自分で数える。押す・離すとも拍の頭からのずれでPERFECT/GOOD。曲の途中で引く・押し遅れ・早離し・押しすぎはMISS
// 終わり: 4曲の切れ目(4拍子→3拍子→2拍子の行進→跳ねる4拍子→速い3拍子の締め・約15秒)を通して MISS 2回以内ならCLEAR(判定の点+つなぎボーナス、灯の消える回は2倍)。MISS 3回でGAME OVER
// @mechanic: hold_duration
// @theme: night_station_chime_rope
// 世界観: 終電前の夜の駅の構内放送室で、当番の駅員が流れる曲のメドレーの切れ目ごとにチャイムの綱を引いて押さえ続け、次の曲の頭の拍ぴったりで手を離して曲をつなぐ
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・つないだ切れ目の数
// スタイル: PIXEL HD
// @art-direction: metal
var STYLE = { bg: ['#070b1e', '#141d44', '#2b2c5c'], main: ['#ffb45a', '#5fd4ff', '#e9e4ff'], accent: ['#ff5f7a', '#7dffb0'] };

(function(game) {
  // PIXEL HD: 空・街の灯・ホーム・室内の4層パララックス。光源は左の卓上ランプ1つ(右側に影)。人物と列車は細かく動かす
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    night: STYLE.bg[0], navy: STYLE.bg[1], dusk: STYLE.bg[2],
    warm: STYLE.main[0], neon: STYLE.main[1], pale: STYLE.main[2],
    alert: STYLE.accent[0], mint: STYLE.accent[1],
    wall: '#1d2240', wall2: '#252b52', wallLit: '#3a3560', city: '#10163a', cityLit: '#ffd27a', plat: '#2a2f50', platEdge: '#e8d86a',
    desk: '#5a3e30', desk2: '#7a5640', deskLit: '#a8784e', metal: '#9aa4c8', metalHi: '#f0f4ff', metalDark: '#4a5070', rope: '#d8b070', ropeDark: '#8a6a3a',
    skin: '#f4c8a0', ink: '#04050f', white: '#ffffff', lampOff: '#20264a',
  };

  var GAME_TITLE = 'CHIME RELAY';
  // メドレー: 曲(tune) と 切れ目のつなぎ(hold = 次の曲の拍型1小節ぶん押さえる)
  var SEGS = [
    { kind: 'tune', meter: 4, bpm: 132, bars: 2, feel: 'straight' },
    { kind: 'hold', meter: 3, bpm: 144, ticks: true },
    { kind: 'tune', meter: 3, bpm: 144, bars: 1, feel: 'waltz' },
    { kind: 'hold', meter: 2, bpm: 120, ticks: true },
    { kind: 'tune', meter: 2, bpm: 120, bars: 2, feel: 'march' },
    { kind: 'hold', meter: 4, bpm: 108, ticks: false },
    { kind: 'tune', meter: 4, bpm: 108, bars: 1, feel: 'swing' },
    { kind: 'hold', meter: 3, bpm: 168, ticks: false },
    { kind: 'end', meter: 3, bpm: 168, bars: 1, feel: 'waltz' },
  ];
  var PERFECT_W = 0.07;
  var GOOD_W = 0.14;
  var MISS_MAX = 3;
  var HIT_STOP = 0.38;
  var TIME_LIMIT = 15;
  var HUD_H = Math.round(H * 0.12);
  var WIN_Y0 = Math.round(H * 0.13), WIN_Y1 = Math.round(H * 0.37);
  var PANEL_Y = Math.round(H * 0.585);
  var STAFF_Y = Math.round(H * 0.68);
  var ROPE_X = 880;
  var HANDLE_Y = Math.round(H * 0.82);
  var MID_Y = Math.round(H * 0.5);

  // 曲ごとの伴奏(オリジナル)。1拍ずつ拍クロックから鳴らす
  var TUNE = {
    straight: { mel: ['E5', 'G5', 'C6', 'G5', 'A5', 'G5', 'E5', 'D5'], bass: ['C3', 'C3', 'G2', 'G2', 'F2', 'F2', 'G2', 'G2'] },
    waltz: { mel: ['F5', 'A5', 'A5', 'G5', 'Bb5', 'Bb5'], bass: ['F2', 'C4', 'C4', 'C3', 'Bb3', 'Bb3'] },
    march: { mel: ['D5', 'G5', 'B5', 'G5'], bass: ['G2', 'D3', 'G2', 'D3'] },
    swing: { mel: [['F5', 'D5'], ['A5', 'F5'], ['G5', 'E5'], ['C6', 'A5']], bass: ['F2', 'A2', 'C3', 'D3'] },
  };

  // 拍の並び(テンポの違う区間を1本の拍クロックでつなぐ)と、つなぎの判定点
  var BEATS = [], HOLDS_DEF = [], END_T = 0;
  (function() {
    var t = 0;
    for (var si = 0; si < SEGS.length; si++) {
      var s = SEGS[si];
      var n = s.kind === 'tune' ? s.meter * s.bars : s.kind === 'hold' ? s.meter : 1;
      var spb = 60 / s.bpm;
      if (s.kind === 'hold') HOLDS_DEF.push({ seg: si, press: t, release: t + n * spb, meter: s.meter, ticks: s.ticks, spb: spb });
      if (s.kind === 'end') END_T = t;
      for (var j = 0; j < n; j++) { BEATS.push({ t: t, spb: spb, seg: si, j: j, pos: j % s.meter }); t += spb; }
    }
  })();

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, readyT, hitStop, flashT;
  var holds, hIdx, pulling, ringT, lampPos, lampT, annT, annNext, clockA;
  var trainX = -1600, trainNext = 1.5;
  var score, perfects, goods, misses, links, over, won, outroT, prevBest, milestone;
  var stars = [];
  (function() {
    for (var i = 0; i < 46; i++) stars.push([(i * 211) % W, WIN_Y0 + 10 + ((i * 97) % 200), 3 + (i % 2) * 2, i * 0.9]);
  })();

  function vol() { return demoMode ? 0.45 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0;
    holds = [];
    for (var i = 0; i < HOLDS_DEF.length; i++) {
      var d = HOLDS_DEF[i];
      holds.push({ press: d.press, release: d.release, meter: d.meter, ticks: d.ticks, seg: d.seg, state: 'pending' });
    }
    hIdx = 0; pulling = false; ringT = 0; lampPos = -1; lampT = 0; annT = 0; annNext = null; clockA = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; links = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (isDemo) startClock();
  }

  // ---- 拍クロック(1本だけ。区間ごとにSPBが切り替わる) ----
  function startClock() {
    running = true; beatN = 0; beatT = 0; songT = 0;
    onBeat(0);
  }

  function onBeat(k) {
    var b = BEATS[k];
    var s = SEGS[b.seg];
    lampPos = b.pos; lampT = 1; clockA += 0.21;
    if (s.kind === 'tune') {
      var tu = TUNE[s.feel];
      var m = tu.mel[b.j % tu.mel.length];
      if (armed) {
        var notes = s.feel === 'swing' ? [[m[0], 2 / 3], [m[1], 1 / 3]] : [[m, 1]];
        game.audio.melody(notes, { tempo: s.bpm, wave: 'square', volume: demoMode ? 0.02 : 0.045, bass: [[tu.bass[b.j % tu.bass.length], 1]], bassWave: 'triangle', bassVolume: demoMode ? 0.035 : 0.08 });
      }
      if (s.feel === 'waltz' && b.pos > 0) tone(880, 0.03, { wave: 'triangle', volume: 0.03 * vol() });
      tone(b.pos === 0 ? 90 : 120, 0.06, { wave: 'triangle', volume: (b.pos === 0 ? 0.14 : 0.08) * vol() });
      // 曲の最後の小節の頭: 次の曲の拍型を音と卓の灯で予告
      if (b.j === (s.bars - 1) * s.meter) {
        var nx = SEGS[b.seg + 2] || SEGS[SEGS.length - 1];
        annT = s.meter * b.spb; annNext = nx;
        for (var p = 0; p < nx.meter; p++) tone(1800 + p * 120, nx.feel === 'swing' && p % 2 ? 0.03 : 0.06, { wave: 'sine', volume: 0.05 * vol() });
      }
    } else if (s.kind === 'hold') {
      // つなぎの小節: 前半は次の曲の速さで数え打ち。後半は最初の1打だけ
      annT = 0;
      if (s.ticks || b.j === 0) tone(b.j === 0 ? 1500 : 1200, 0.03, { wave: 'square', volume: 0.06 * vol() });
      else lampT = 0;
    } else {
      // 締めの和音
      if (armed) game.audio.melody([['D6', 2]], { tempo: s.bpm, wave: 'square', volume: demoMode ? 0.02 : 0.05, bass: [['G2', 2]], bassWave: 'triangle', bassVolume: demoMode ? 0.04 : 0.09 });
      tone('B5', 0.8, { wave: 'triangle', volume: 0.05 * vol() });
    }
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatN + 1 < BEATS.length && beatT >= BEATS[beatN].spb) { beatT -= BEATS[beatN].spb; beatN++; onBeat(beatN); }
    songT = BEATS[beatN].t + beatT;
    var h = holds[hIdx];
    if (h) {
      if (h.state === 'pending' && songT > h.press + GOOD_W) { h.state = 'failed'; missFx('late'); }
      if (h.state === 'holding' && songT > h.release + GOOD_W) { h.state = 'failed'; pulling = false; missFx('long'); }
      if (h.state === 'failed' && songT > h.release + GOOD_W) hIdx++;
    }
    if (!demoMode && !over && (songT > END_T + 0.3 || songT > TIME_LIMIT)) finish(misses < MISS_MAX);
  }

  function missFx(why) {
    misses++;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    game.feedback.bad(ROPE_X - 60, HANDLE_Y - 220, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.45 : 0.001 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function judgeText(off, x, y, pts) {
    if (Math.abs(off) <= PERFECT_W) {
      perfects++; score += pts;
      game.feedback.good(x, y, { text: 'PERFECT', color: C.warm, size: 50, count: 10, volume: armed ? 0.2 : 0.001 });
      return true;
    }
    goods++; score += Math.round(pts / 2);
    game.feedback.good(x, y, { text: 'GOOD', color: C.neon, size: 44, count: 6, volume: armed ? 0.16 : 0.001 });
    return false;
  }

  // 押した瞬間(綱を引く)
  function pressAction() {
    if (!running || over || hitStop > 0) return;
    pulling = true;
    var h = holds[hIdx];
    if (!h || h.state !== 'pending') { tone(220, 0.08, { wave: 'triangle', volume: 0.04 }); return; }
    var off = songT - h.press;
    if (Math.abs(off) <= GOOD_W) {
      h.state = 'holding'; ringT = 1;
      // チャイム(オリジナルの3音)
      tone('E6', 0.9, { wave: 'sine', volume: 0.1 * vol() });
      tone('C6', 1.2, { wave: 'sine', volume: 0.07 * vol() });
      tone('G5', 1.6, { wave: 'sine', volume: 0.06 * vol() });
      judgeText(off, ROPE_X - 40, HANDLE_Y - 240, 100);
      return;
    }
    pulling = false;
    if (off > GOOD_W) { h.state = 'failed'; missFx('late'); return; }
    // 曲の途中で綱を引いた
    missFx('stray');
  }

  // 離した瞬間
  function releaseAction() {
    var was = pulling;
    pulling = false;
    if (!running || over || !was) return;
    var h = holds[hIdx];
    if (!h || h.state !== 'holding') return;
    var off = songT - h.release;
    if (Math.abs(off) <= GOOD_W) {
      h.state = 'done'; hIdx++; links++;
      var bonus = 60 * h.meter * (h.ticks ? 1 : 2);
      score += bonus;
      judgeText(off, ROPE_X - 40, HANDLE_Y - 300, 150);
      game.fx.burst(ROPE_X, WIN_Y1 + 200, { color: C.warm, count: 16, speed: 320 });
      if (!h.ticks) game.fx.popup('NICE', W / 2, MID_Y - 60, { color: C.mint, size: 60 });
      if (!demoMode && links === 2 && !milestone) {
        milestone = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(links + ' / ' + holds.length, W / 2, MID_Y + 40, { color: C.warm, size: 84 });
      }
      return;
    }
    if (off < -GOOD_W) { h.state = 'failed'; ringT = 0; tone(180, 0.12, { wave: 'square', volume: 0.05 * vol() }); missFx('short'); }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false; pulling = false;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(160, 920), game.random(WIN_Y0 + 60, PANEL_Y), { color: i % 2 ? C.warm : C.neon, count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) {
        game.fx.popup('NEW RECORD', W / 2, MID_Y - 140, { color: C.warm, size: 72 });
        game.audio.play('se_powerup', 0.4);
      }
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  var ropeFinger;
  game.onPress(function(x, y, id) {
    armed = true;
    if (state !== S.PLAYING || over || readyT > 0 || pulling) return;
    pressAction();
    if (pulling) ropeFinger = id;
    if (pulling) game.fx.burst(ROPE_X, HANDLE_Y + 70, { color: C.rope, count: 5, speed: 140 });
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !pulling || id !== ropeFinger) return;
    releaseAction();
    if (!over) game.audio.tone(260, 0.05, { wave: 'triangle', volume: 0.04 });
  });
  game.onTap(function(x, y) {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  // 窓の外(層1 空と星 / 層2 街の灯 / 層3 ホームと列車)
  function drawWindow(t) {
    game.draw.gradient(WIN_Y0, WIN_Y1, [[0, C.night], [0.6, C.navy], [1, C.dusk]]);
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      game.draw.rect(st[0], st[1], st[2], st[2], C.pale, 0.25 + 0.5 * Math.abs(Math.sin(t * 1.3 + st[3])));
    }
    var o2 = Math.sin(t * 0.15) * 30;
    for (var b = 0; b < 12; b++) {
      var bx = ((b * 97 + o2) % 1140) - 40, bh = 70 + ((b * 53) % 110), by = WIN_Y0 + 300 - bh;
      game.draw.rect(bx, by, 84, bh, C.city);
      for (var wy = 0; wy < bh - 20; wy += 22) for (var wx = 0; wx < 3; wx++) {
        if ((b + wy + wx * 7) % 3 === 0) game.draw.rect(bx + 10 + wx * 24, by + 10 + wy, 10, 8, C.cityLit, 0.6);
      }
    }
    // ホーム: 屋根の柱と灯(層3)
    var py = WIN_Y1 - 120;
    game.draw.rect(0, py + 70, W, 50, C.plat);
    game.draw.rect(0, py + 70, W, 6, C.platEdge);
    for (var l = 0; l < 5; l++) {
      var lx = 110 + l * 220;
      game.draw.rect(lx - 5, WIN_Y0 + 150, 10, py + 70 - WIN_Y0 - 150, C.metalDark);
      game.draw.circle(lx, WIN_Y0 + 150, 50, C.warm, 0.12 + 0.03 * Math.sin(t * 7 + l));
      game.draw.rect(lx - 18, WIN_Y0 + 140, 36, 14, C.warm);
    }
    // 回送列車が通り過ぎる
    if (trainX > -1500 && trainX < W + 40) {
      game.draw.rect(trainX, py - 30, 1400, 96, '#c9d2ea');
      game.draw.rect(trainX, py + 30, 1400, 12, C.neon);
      for (var c = 0; c < 18; c++) game.draw.rect(trainX + 30 + c * 76, py - 14, 50, 34, C.cityLit, 0.85);
      game.draw.rect(trainX, py + 66, 1400, 6, C.ink, 0.5);
    }
    // 窓枠
    game.draw.rect(40, WIN_Y0 - 16, W - 80, 16, C.wallLit);
    game.draw.rect(40, WIN_Y1, W - 80, 22, C.wallLit);
    game.draw.rect(40, WIN_Y0, 16, WIN_Y1 - WIN_Y0, C.wallLit);
    game.draw.rect(W - 56, WIN_Y0, 16, WIN_Y1 - WIN_Y0, C.wall);
    game.draw.rect(W / 2 - 6, WIN_Y0, 12, WIN_Y1 - WIN_Y0, C.wall2);
    game.draw.rect(40, WIN_Y1 + 22, W - 80, 6, C.ink, 0.5);
  }

  function drawRoom(t) {
    game.draw.gradient(0, H, [[0, C.wall], [0.4, C.wall2], [0.7, C.wall], [1, '#121530']]);
    for (var p = 0; p < 9; p++) game.draw.rect(60 + p * 120, WIN_Y1 + 40, 4, H - WIN_Y1 - 40, C.ink, 0.25);
    // 床(板張り)と、窓の灯の映り込み
    var fy = Math.round(H * 0.76);
    game.draw.rect(0, fy, W, H - fy, '#161a38');
    for (var fl = 0; fl < 8; fl++) game.draw.rect(0, fy + fl * 60, W, 3, C.ink, 0.4);
    for (var fr = 0; fr < 6; fr++) game.draw.rect(140 + fr * 180, fy + 30, 70, 8, C.warm, 0.06 + 0.03 * Math.sin(t * 2 + fr));
    // 卓上ランプの光(左上の光源)
    game.draw.circle(120, PANEL_Y - 150, 380, C.warm, 0.06);
    game.draw.circle(120, PANEL_Y - 150, 220, C.warm, 0.06);
    drawWindow(t);
    // 掛け時計: 秒針が拍ごとに進む
    var cx = 220, cy = Math.round(H * 0.44);
    game.draw.circle(cx + 6, cy + 8, 92, C.ink, 0.4);
    game.draw.circle(cx, cy, 92, C.metal);
    game.draw.circle(cx, cy, 80, C.pale);
    for (var m = 0; m < 12; m++) { var a = m * Math.PI / 6; game.draw.rect(cx + Math.cos(a) * 68 - 3, cy + Math.sin(a) * 68 - 3, 6, 6, C.ink); }
    game.draw.line(cx, cy, cx + Math.cos(-1.2) * 40, cy + Math.sin(-1.2) * 40, C.ink, 8);
    game.draw.line(cx, cy, cx + Math.cos(0.4) * 58, cy + Math.sin(0.4) * 58, C.ink, 5);
    game.draw.line(cx, cy, cx + Math.cos(clockA) * 70, cy + Math.sin(clockA) * 70, C.alert, 3);
    game.draw.circle(cx, cy, 7, C.alert);
  }

  // チャイムの管(3本)と綱
  function drawChime(t) {
    var x0 = 780, y0 = Math.round(H * 0.4);
    game.draw.rect(x0 - 20, y0 - 30, 240, 26, C.desk);
    game.draw.rect(x0 - 20, y0 - 30, 240, 6, C.deskLit);
    var ring = ringT > 0 ? ringT : 0;
    for (var i = 0; i < 3; i++) {
      var tx = x0 + 20 + i * 70, th = 220 - i * 36;
      var sw = pulling ? Math.sin(t * 30 + i) * 3 * ring : 0;
      game.draw.line(tx, y0 - 4, tx + sw, y0 + 10, C.metalDark, 3);
      game.draw.rect(tx - 16 + sw, y0 + 10, 32, th, C.metal);
      game.draw.rect(tx - 12 + sw, y0 + 10, 7, th, C.metalHi, 0.8);
      game.draw.rect(tx + 8 + sw, y0 + 10, 8, th, C.metalDark);
      if (pulling && ring > 0) game.draw.circle(tx, y0 + 10 + th / 2, 40 + (1 - ring) * 80 * ((t * 2) % 1), C.warm, 0.18 * ring);
    }
    // 綱(引くと下がる)
    var hy = HANDLE_Y + (pulling ? 70 : 0);
    var swing = pulling ? 0 : Math.sin(t * 1.6) * 8;
    game.draw.line(ROPE_X, y0 + 230, ROPE_X + swing, hy - 60, C.ropeDark, 14);
    game.draw.line(ROPE_X - 3, y0 + 230, ROPE_X - 3 + swing, hy - 60, C.rope, 6);
    for (var k = 0; k < 6; k++) game.draw.rect(ROPE_X - 8 + swing * (k / 6), y0 + 260 + k * ((hy - y0 - 330) / 6), 16, 6, C.ropeDark);
    game.draw.sprite(HANDLE, HPAL, ROPE_X + swing, hy, 12, { anchor: 'center' });
    if (!pulling && holds && holds[hIdx] && holds[hIdx].state === 'pending' && songT > holds[hIdx].press - 0.7 && songT < holds[hIdx].press) {
      // 予告: 切れ目の0.7秒前から握りが光る
      game.draw.circle(ROPE_X + swing, hy, 90, C.warm, 0.18 + 0.15 * Math.sin(t * 20));
    }
  }
  var HANDLE = ['..oooo..', '.oyyyyo.', 'oyyhyyyo', 'oyhyyyyo', 'oyyyyyyo', 'oyyyyyyo', 'oyyyyyso', 'oyyyysso', '.oyysso.', '..oooo..', '...tt...', '..tttt..', '.t.tt.t.'];
  var HPAL = { o: '#3a2418', y: '#c88a4a', h: '#ffe0a8', s: '#8a5a30', t: C.alert };

  // 卓と拍の灯: 上段=いま鳴っている拍型 / 下段=次の曲の拍型(最後の小節で点滅)
  function feelLamps(x0, y, seg, lit, r, alpha) {
    var n = seg.meter;
    for (var i = 0; i < n; i++) {
      var x = x0 + i * (r * 3);
      var on = i === lit;
      var col = on ? (seg.feel === 'waltz' && i === 0 ? C.alert : C.warm) : C.lampOff;
      game.draw.circle(x, y, r + 6, C.ink, alpha);
      game.draw.circle(x, y, i === 0 ? r : r * 0.8, col, alpha);
      if (on) game.draw.circle(x, y, r * 1.8, C.warm, 0.2 * alpha);
      if (seg.feel === 'swing') game.draw.circle(x + r * 1.5, y, r * 0.35, on ? C.neon : C.lampOff, alpha);
    }
  }
  function drawDesk(t) {
    var y = PANEL_Y;
    game.draw.rect(50, y - 120, 600, 300, C.desk);
    game.draw.rect(50, y - 120, 600, 10, C.deskLit);
    game.draw.rect(610, y - 110, 40, 290, '#3a281e');
    game.draw.rect(90, y - 92, 500, 230, C.ink);
    game.draw.rect(90, y - 92, 500, 4, C.metalDark);
    // マイク
    game.draw.line(600, y - 120, 560, y - 220, C.metalDark, 8);
    game.draw.circle(556, y - 236, 24, C.metal);
    game.draw.circle(550, y - 244, 8, C.metalHi, 0.8);
    var seg = SEGS[BEATS[beatN].seg];
    var cur = seg.kind === 'end' ? SEGS[SEGS.length - 1] : (seg.kind === 'hold' ? SEGS[BEATS[beatN].seg + 1] : seg);
    var lit = lampT > 0 && running ? lampPos : -1;
    feelLamps(150, y - 20, cur, lit, 34, 1);
    // つなぎの間: 次の曲の頭(離す拍)を緑の輪で示す
    var h = holds[hIdx];
    if (seg.kind === 'hold' && h && h.ticks) {
      var gx = 150 + seg.meter * 102;
      game.draw.circle(gx, y - 20, 40, C.mint, 0.3 + 0.2 * Math.sin(t * 10));
      game.draw.circle(gx, y - 20, 26, C.ink);
      game.draw.circle(gx, y - 20, 18, C.mint, 0.8);
    }
    if (running && !over && h && (h.state === 'pending' || h.state === 'holding')) {
      var pullNow = h.state === 'pending' && Math.abs(songT - h.press) <= GOOD_W && hitStop <= 0;
      var releaseNow = h.state === 'holding' && h.ticks && Math.abs(songT - h.release) <= GOOD_W;
      var cue = pullNow ? 'いま綱を引く' : releaseNow ? 'いま離す' :
        h.state === 'holding' ? (h.ticks ? '拍を数えて押し続ける' : '灯が消えたら心の中で数える') : '曲の切れ目まで待つ';
      label(cue, W / 2, H - 120, 40, pullNow || releaseNow ? C.mint : C.pale);
    }
    if (annT > 0 && annNext) {
      var bl = Math.floor(t * 8) % 2 === 0 ? 1 : 0.35;
      feelLamps(170, y + 86, annNext, -1, 20, bl);
      for (var i = 0; i < annNext.meter; i++) game.draw.circle(170 + i * 60, y + 86, 12, C.neon, 0.8 * bl);
    }
  }

  // 当番の駅員(右向き、4フレーム: 立ち・まばたき・手を伸ばす・引く)
  var STAFF = [
    ['....cccccc....', '...cccccccc...', '..cccyycccccc.', '...ffffffh....', '...fffeffh....', '...fffffff....', '....fffff.....', '...jjwwjj.....', '..jjjwwjjj....', '.jjjjjjjjjj...',
      '.jjjjyjjjjjd..', '.jjjjjjjjjjd..', '.jjjjyjjjjjd..', '.jjjjjjjjjjd..', '..pppppppp....', '..ppp..ppp....', '..ppp..ppp....', '..ppp..ppp....', '.kkkk.kkkk....'],
    ['....cccccc....', '...cccccccc...', '..cccyycccccc.', '...ffffffh....', '...fffffffh...', '...fffffff....', '....fffff.....', '...jjwwjj.....', '..jjjwwjjj....', '.jjjjjjjjjj...',
      '.jjjjyjjjjjd..', '.jjjjjjjjjjd..', '.jjjjyjjjjjd..', '.jjjjjjjjjjd..', '..pppppppp....', '..ppp..ppp....', '..ppp..ppp....', '..ppp..ppp....', '.kkkk.kkkk....'],
  ];
  var SPAL = { c: '#24306a', y: C.warm, f: C.skin, h: '#c8946a', e: C.ink, j: '#2c3a7a', w: C.pale, d: '#1a2250', p: '#1e2550', k: C.ink };
  var SPAL_FLASH = { c: C.white, y: C.white, f: C.white, h: C.white, e: C.alert, j: C.white, w: C.white, d: C.white, p: C.white, k: C.white };
  function drawStaff(t) {
    var x = 690, y = STAFF_Y;
    var blink = Math.floor(t * 1.3) % 4 === 3 && (t * 1.3) % 1 < 0.15;
    var stop = flashT > 0;
    var pal = stop && Math.floor(t * 20) % 2 === 0 ? SPAL_FLASH : SPAL;
    var sc = 13 * (stop ? 1 + (flashT / HIT_STOP) * 0.2 : 1);
    var breath = Math.sin(t * 2.4) * 3;
    game.draw.circle(x + 20, y + 140, 110, C.ink, 0.3);
    game.draw.sprite(STAFF[blink ? 1 : 0], pal, x, y + breath, sc, { anchor: 'center' });
    // 腕: 綱の握りへ(引くと下がる)
    var hy = HANDLE_Y + (pulling ? 70 : 0) - 70;
    var reach = holds && holds[hIdx] && holds[hIdx].state === 'pending' && songT > holds[hIdx].press - 0.7;
    var hx = pulling || reach ? ROPE_X - 20 : x + 90;
    var hyy = pulling || reach ? hy : y + 40;
    game.draw.line(x + 40, y - 40 + breath, hx, hyy, '#2c3a7a', 24);
    game.draw.line(x + 40, y - 46 + breath, hx, hyy - 6, '#3e4e9a', 8);
    game.draw.circle(hx, hyy, 20, C.skin);
  }

  function drawScene(t) {
    drawRoom(t);
    drawChime(t);
    drawDesk(t);
    drawStaff(t);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, HUD_H, C.ink, 0.75);
    label('SCORE ' + score, 50, 96, 52, C.white, 'left');
    label('BEST ' + prevBest, 50, 164, 30, C.warm, 'left');
    label(links + ' / ' + holds.length, W - 50, 96, 54, C.neon, 'right');
    for (var m = 0; m < MISS_MAX; m++) game.draw.circle(W - 210 + m * 64, 160, 18, m < misses ? C.alert : C.lampOff);
    game.draw.rect(0, HUD_H - 8, W, 8, C.lampOff);
    game.draw.rect(0, HUD_H - 8, W * Math.min(1, songT / END_T), 8, C.warm);
  }

  // ---- ATTRACT: 実ロジックで 1回目のつなぎをぴったり → 2回目は早く離してMISS ----
  var demo = { t: 0, holding: false, done: {} };
  var DEMO_LEN = HOLDS_DEF[2].press - 0.3;
  var DEMO_ACTS = [
    { at: HOLDS_DEF[0].press, act: 'press' }, { at: HOLDS_DEF[0].release, act: 'release' },
    { at: HOLDS_DEF[1].press, act: 'press' }, { at: HOLDS_DEF[1].release - 0.35, act: 'release' },
  ];
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.holding = false; }
    for (var i = 0; i < DEMO_ACTS.length; i++) {
      var a = DEMO_ACTS[i];
      if (!demo.done[i] && songT + dt >= a.at - 0.005) {
        demo.done[i] = true;
        if (a.act === 'press') { demo.holding = true; pressAction(); }
        else { demo.holding = false; releaseAction(); }
      }
    }
    stepPlay(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (ringT > 0 && !pulling) ringT -= dt * 2;
    if (lampT > 0) lampT -= dt * 2.6;
    if (annT > 0) annT -= dt;
    trainNext -= dt;
    if (trainNext <= 0 && trainX < -1500) { trainX = W + 20; trainNext = 6; }
    if (trainX >= -1500) trainX -= dt * 1500;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(ROPE_X + 10, HANDLE_Y + (demo.holding ? 80 : 20), { press: demo.holding, scale: 14 });
      game.draw.rect(0, 0, W, HUD_H, C.ink, 0.75);
      label(GAME_TITLE, W / 2, 112, 84 + Math.sin(t * 3) * 3, C.warm);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.neon);
      game.draw.rect(W / 2 - 330, MID_Y - 70, 660, 100, C.ink, 0.6);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, MID_Y, 50, C.alert);
      else label('TAP TO START', W / 2, MID_Y, 46, C.pale);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      var ry = Math.round(H * 0.22);
      game.draw.rect(70, ry, W - 140, 600, C.ink, 0.9);
      game.draw.rect(70, ry, W - 140, 8, C.warm);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, ry + 130, 100, won ? C.mint : C.alert);
      label('SCORE ' + score, W / 2, ry + 230, 58, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, ry + 310, 34, C.neon);
      label(links + ' / ' + holds.length, W / 2, ry + 390, 52, C.warm);
      if (won && score > prevBest) label('NEW RECORD', W / 2, ry + 490, 54, C.warm);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, ry + 490, 42, C.warm);
      if (!won) label('あと' + Math.max(1, holds.length - links) + '回!', W / 2, ry - 40, 54, C.alert);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, ry + 680, 40, C.pale);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, links: links, perfect: perfects, good: goods, miss: misses };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) startClock();
    } else {
      stepPlay(dt);
    }

    drawScene(t);
    drawHud();
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MID_Y, 110, C.warm);
    if (over && won) label('FINISH', W / 2, MID_Y, 100, C.warm);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
