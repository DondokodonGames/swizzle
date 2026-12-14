// K-DS-0061v3-projection-booth-reel-count.js
// 映写室の巻替え数え — 映写中の曲の拍を数えながら下のクランクを回して拍数を刻み、巻の切れ目の拍の頭でクランクから手を離して答える。巻を替えるたびに曲が速くなる
// 操作: 画面の下のクランクを指で押さえて円を描くように回すと、4分の1回転ごとにカウンターが1つ進む(逆に回すと戻る)。スクリーンの右上に始まりの印が光った拍から曲が流れ、その拍から数える。切れ目の約0.65秒前に右上の印がもう一度光り(ピッと鳴ってクランクの縁が光る)、続く切れ目の拍の頭ちょうどでクランクから指を離す。そのときのカウンターが曲の拍数と同じで、拍の頭からのずれが小さければPERFECT/GOOD。数違い・印が光った後の早離し・離さないはMISS。印が光る前なら持ち直してよい。巻を替えるたびにテンポが上がる(速度計の針が跳ね、モーター音が高まる)
// 終わり: 4巻(100→116→132→150BPM・約15秒)答えて MISS 1回以内ならCLEAR(判定の点+拍数+速さボーナス)。MISS 2回でGAME OVER
// @mechanic: counting
// @theme: projection_booth_reel_count
// 世界観: 古い映画館の映写室で、映写技師が上映中の曲の拍を数えてフィルムの拍数を記録し、巻の切れ目の拍でぴたりと手を止めて次の映写機へ切り替える。巻が進むほど曲が速くなる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・正しく数えた巻の数・PERFECT/GOOD/MISS数
// スタイル: 90s BIG SPRITE
// @art-direction: light
var STYLE = { bg: ['#140c26', '#33194a', '#5e2848'], main: ['#ffd23f', '#3ec7ff', '#ff6b3d'], accent: ['#ffffff', '#7cff6b'] };

(function(game) {
  // 90s BIG SPRITE: 画面の1/3を占める巨大な映写技師と映写機。床に楕円の影。背景は映写室の壁1層
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    dark: STYLE.bg[0], plum: STYLE.bg[1], wine: STYLE.bg[2],
    beam: STYLE.main[0], cool: STYLE.main[1], warm: STYLE.main[2],
    white: STYLE.accent[0], ok: STYLE.accent[1],
    red: '#ff3d5a', wall: '#2a1838', wall2: '#3a2048', steel: '#5f6f7a', steel2: '#8a9aa6', steelHi: '#d8e6ee', steelDark: '#2c343c',
    film: '#3a2a1a', ink: '#08050e', skin: '#f2bd8e', screen: '#fff1c8',
  };

  var GAME_TITLE = 'REEL COUNT';
  var BPMS = [100, 116, 132, 150];
  var NSETS = [[4, 5], [5, 6], [6, 7], [6, 7, 8]];
  var PERFECT_W = 0.07;
  var GOOD_W = 0.15;
  var TELE = 0.65;                        // 切れ目の予告(秒)
  var MISS_MAX = 2;
  var HIT_STOP = 0.42;
  var TIME_LIMIT = 15;
  var HUD_H = Math.round(H * 0.12);
  var PORT_Y = Math.round(H * 0.14);
  var PROJ_Y = Math.round(H * 0.47);
  var MAN_Y = Math.round(H * 0.56);
  var COUNT_Y = Math.round(H * 0.755);
  var CRANK_Y = Math.round(H * 0.865);
  var MID_Y = Math.round(H * 0.4);
  var CRANK_X = 540, CRANK_R = 160;
  var QUARTER = Math.PI / 2;

  // 巻ごとの曲(オリジナル)。1拍ずつ拍クロックから、その巻のテンポで鳴らす
  var MEL = [
    ['C5', 'E5', 'G5', 'E5', 'F5', 'D5', 'B4', 'G4'],
    ['D5', 'F#5', 'A5', 'F#5', 'G5', 'E5', 'C#5', 'A4'],
    ['E5', 'G5', 'B5', 'G5', 'A5', 'F#5', 'D#5', 'B4'],
    ['F5', 'A5', 'C6', 'A5', 'Bb5', 'G5', 'E5', 'C5'],
  ];
  var BAS = [['C3', 'G2'], ['D3', 'A2'], ['E3', 'B2'], ['F3', 'C3']];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, readyT, hitStop, flashT;
  var reels, BEATS, rIdx, endT, holding, lastAng, accum, crankAng, counter, clickT;
  var cueT, cue2T, beatLamp, reelAng, gauge, gaugeTo, changeT, shownAnswer, cheerT;
  var score, perfects, goods, misses, corrects, over, won, outroT, prevBest, milestone;

  function vol() { return demoMode ? 0.45 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }

  function build(isDemo) {
    reels = []; BEATS = [];
    var t = 0;
    var nR = isDemo ? 2 : BPMS.length;
    for (var r = 0; r < nR; r++) {
      var set = NSETS[r];
      var n = isDemo ? set[0] : set[Math.floor(game.random(0, set.length)) % set.length];
      var spb = 60 / BPMS[r];
      var rd = { n: n, bpm: BPMS[r], spb: spb, start: t, cut: t + n * spb, tele: false, state: 'open', pick: -1 };
      for (var j = 0; j <= n; j++) BEATS.push({ t: t + j * spb, spb: spb, r: r, j: j, kind: j < n ? 'music' : 'cut' });
      t += (n + 1) * spb;
      reels.push(rd);
    }
    endT = reels[nR - 1].cut;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0;
    build(isDemo);
    rIdx = 0; holding = false; lastAng = 0; accum = 0; crankAng = -Math.PI / 2; counter = 0; clickT = 0;
    cueT = 0; cue2T = 0; beatLamp = 0; reelAng = 0; gauge = 0; gaugeTo = 0; changeT = 0; shownAnswer = -1; cheerT = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; corrects = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (isDemo) startClock();
  }

  // ---- 拍クロック(1本だけ。巻ごとにSPBが段階的に短くなる) ----
  function startClock() {
    running = true; beatN = 0; beatT = 0; songT = 0;
    onBeat(0);
  }

  function onBeat(k) {
    var b = BEATS[k];
    var rd = reels[b.r];
    beatLamp = 1;
    reelAng += 0.5;
    if (b.kind === 'music') {
      if (b.j === 0) {
        // 始まりの印: スクリーン右上が光る + ピッ
        cueT = 1; shownAnswer = -1;
        tone(1900, 0.06, { wave: 'sine', volume: 0.08 * vol() });
      }
      if (armed) game.audio.melody([[MEL[b.r][b.j % 8], 1]], { tempo: rd.bpm, wave: 'square', volume: demoMode ? 0.02 : 0.045, bass: [[BAS[b.r][b.j % 2], 1]], bassWave: 'triangle', bassVolume: demoMode ? 0.035 : 0.08 });
      tone(b.j % 2 ? 140 : 90, 0.06, { wave: 'triangle', volume: 0.13 * vol() });
      tone(4200, 0.012, { wave: 'square', volume: 0.015 * vol() });
    } else {
      // 切れ目の拍: 曲が止まり、映写機を切り替える。次の巻は速くなる(速度計が跳ね、モーター音が上がる)
      changeT = 1; cue2T = 1;
      tone(220, 0.16, { wave: 'square', volume: 0.06 * vol() });
      if (b.r + 1 < reels.length) {
        gaugeTo = b.r + 1;
        tone(180 + b.r * 60, 0.5, { wave: 'sawtooth', volume: 0.04 * vol(), slide: 260 });
      }
    }
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatN + 1 < BEATS.length && beatT >= BEATS[beatN].spb) { beatT -= BEATS[beatN].spb; beatN++; onBeat(beatN); }
    songT = BEATS[beatN].t + beatT;
    var rd = reels[rIdx];
    if (rd) {
      // 予告: 切れ目の0.65秒前に印がもう一度光る
      if (!rd.tele && songT >= rd.cut - TELE) {
        rd.tele = true; cue2T = 1;
        tone(2400, 0.08, { wave: 'sine', volume: 0.09 * vol() });
        tone(1200, 0.08, { wave: 'sine', volume: 0.05 * vol() });
      }
      if (rd.state === 'open' && songT > rd.cut + GOOD_W) { rd.state = 'miss'; rd.pick = counter; missFx(); }
      if (rd.state !== 'open' && songT > rd.cut + GOOD_W) { rIdx++; counter = 0; accum = 0; }
    }
    if (!demoMode && !over && (songT > endT + 0.45 || songT > TIME_LIMIT)) finish(misses < MISS_MAX);
  }

  function missFx() {
    misses++;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    var rd = reels[rIdx];
    shownAnswer = rd ? rd.n : -1;
    game.feedback.bad(CRANK_X, COUNT_Y - 120, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.45 : 0.001 });
    if (rd) game.fx.popup(rd.n + '', CRANK_X + 220, COUNT_Y - 10, { color: C.ok, size: 80 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  // クランクを回す(入力とデモで共通)。4分の1回転で1つ進む
  function turn(d) {
    crankAng += d; accum += d;
    var ch = 0;
    while (accum >= QUARTER) { accum -= QUARTER; counter = Math.min(99, counter + 1); ch++; }
    while (accum <= -QUARTER) { accum += QUARTER; counter = Math.max(0, counter - 1); ch--; }
    if (ch !== 0) { clickT = 0.15; tone(ch > 0 ? 1050 : 700, 0.025, { wave: 'square', volume: 0.07 * vol() }); }
    return ch;
  }

  // 指を離した瞬間 = 答え
  function releaseAction() {
    var was = holding;
    holding = false;
    if (!was || !running || over || hitStop > 0) return 'none';
    var rd = reels[rIdx];
    if (!rd || rd.state !== 'open') return 'none';
    var off = songT - rd.cut;
    if (off < -GOOD_W) {
      if (!rd.tele) return 'none';          // 予告前は持ち直してよい
      rd.state = 'miss'; rd.pick = counter; missFx(); return 'miss';
    }
    rd.pick = counter;
    if (off > GOOD_W || counter !== rd.n) { rd.state = 'miss'; missFx(); return 'miss'; }
    rd.state = 'ok'; corrects++; cheerT = 0.8;
    var bonus = rd.n * 20 + rIdx * 50;
    if (Math.abs(off) <= PERFECT_W) {
      perfects++; score += 300 + bonus;
      game.feedback.good(CRANK_X, COUNT_Y - 130, { text: 'PERFECT', color: C.beam, size: 54, count: 12, volume: armed ? 0.22 : 0.001 });
    } else {
      goods++; score += 150 + bonus;
      game.feedback.good(CRANK_X, COUNT_Y - 130, { text: 'GOOD', color: C.cool, size: 46, count: 8, volume: armed ? 0.18 : 0.001 });
    }
    if (armed) game.audio.play('se_coin', 0.16 * vol());
    if (!demoMode && corrects === 2 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(corrects + ' / ' + reels.length, W / 2, MID_Y, { color: C.beam, size: 84 });
    }
    return 'ok';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false; holding = false;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(160, 920), game.random(PORT_Y + 60, PROJ_Y), { color: i % 2 ? C.beam : C.cool, count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) {
        game.fx.popup('NEW RECORD', W / 2, MID_Y - 120, { color: C.beam, size: 72 });
        game.audio.play('se_powerup', 0.4);
      }
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  function angAt(x, y) { return Math.atan2(y - CRANK_Y, x - CRANK_X); }
  var crankFinger;
  game.onPress(function(x, y, id) {
    armed = true;
    if (state !== S.PLAYING || over || readyT > 0 || holding || hitStop > 0) return;
    var radius = Math.hypot(x - CRANK_X, y - CRANK_Y);
    if (radius < 50 || radius > CRANK_R + 64) return;
    crankFinger = id;
    holding = true; lastAng = angAt(x, y);
    game.fx.burst(x, y, { color: C.steelHi, count: 4, speed: 120 });
  });
  game.onMove(function(x, y, id) {
    if (state !== S.PLAYING || !holding || id !== crankFinger || over) return;
    if (Math.hypot(x - CRANK_X, y - CRANK_Y) < 50) { lastAng = null; return; }
    var a = angAt(x, y);
    var d = lastAng === null ? 0 : a - lastAng;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    lastAng = a;
    if (turn(d) !== 0) game.fx.burst(CRANK_X + Math.cos(crankAng) * CRANK_R, CRANK_Y + Math.sin(crankAng) * CRANK_R, { color: C.beam, count: 3, speed: 100 });
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !holding || crankFinger !== id) return;
    var r = releaseAction();
    if (r === 'none') game.audio.tone(420, 0.03, { wave: 'triangle', volume: 0.03 });
  });
  game.onTap(function(x, y) {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 5, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function oval(cx, cy, rx, ry, col, a) {
    for (var y = -ry; y < ry; y += 5) {
      var yy = y + 2.5;
      var hw = rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)));
      game.draw.rect(cx - hw, cy + y, hw * 2, 5, col, a);
    }
  }

  var SCREEN_BANDS = ['#ffe7a8', '#ffe2a1', '#ffdd9a', '#ffd794', '#ffd28d', '#ffcd86', '#ffc87f', '#ffc279', '#ffbd72', '#ffb86b'];
  // 背景1層: 映写室の壁と映写窓。窓の向こうに客席とスクリーン
  function drawBooth(t) {
    game.draw.gradient(0, H, [[0, C.dark], [0.35, C.plum], [0.75, C.wall], [1, C.dark]]);
    for (var p = 0; p < 10; p++) game.draw.rect(p * 112, PORT_Y + 340, 6, H, C.ink, 0.25);
    game.draw.rect(0, Math.round(H * 0.72), W, 10, C.ink, 0.5);
    // 映写窓
    var px = 150, pw = W - 300, ph = 300;
    game.draw.rect(px - 20, PORT_Y - 20, pw + 40, ph + 40, C.steelDark);
    game.draw.rect(px, PORT_Y, pw, ph, '#0c0716');
    // スクリーン(拍ごとにちらつく)と映っている絵(丘と雲だけの風景)
    var sx = px + 90, sy = PORT_Y + 30, sw = pw - 180, sh = 190;
    var flick = 0.85 + beatLamp * 0.15;
    game.draw.rect(sx - 8, sy - 8, sw + 16, sh + 16, '#2a1a30');
    for (var band = 0; band < 10; band++) game.draw.rect(sx, sy + band * sh / 10, sw, sh / 10 + 1, SCREEN_BANDS[band]);
    var drift = (t * 40) % (sw - 60);
    game.draw.circle(sx + sw - 40 - drift, sy + 50, 22, C.white, 0.7);
    game.draw.circle(sx + sw - 14 - drift, sy + 44, 16, C.white, 0.7);
    for (var h = 0; h < 5; h++) game.draw.circle(sx + 40 + h * 130, sy + sh + 30, 90, h % 2 ? '#7a4a3a' : '#5a3a3a');
    // 丘のはみ出しを映写窓の暗がりで覆う
    game.draw.rect(px, sy + sh, pw, 140, '#0c0716');
    game.draw.rect(px, sy, sx - px, sh, '#0c0716');
    game.draw.rect(sx + sw, sy, px + pw - sx - sw, sh, '#0c0716');
    game.draw.rect(sx - 8, sy + sh, sw + 16, 8, '#2a1a30');
    game.draw.rect(sx, sy, sw, sh, C.ink, 1 - flick);
    if (changeT > 0) game.draw.rect(sx, sy, sw, sh, C.white, 0.6 * changeT);
    // 客席の頭のシルエット
    for (var s = 0; s < 14; s++) game.draw.circle(px + 30 + s * 56, PORT_Y + ph - 14, 26, '#1a1028');
    // 巻の印(右上の丸)
    var cx = sx + sw - 34, cy = sy + 30;
    var ca = Math.max(cueT, cue2T);
    if (ca > 0) {
      game.draw.circle(cx, cy, 22, C.white, ca);
      game.draw.circle(cx, cy, 30 + (1 - ca) * 50, C.white, 0.4 * ca);
    }
    // 映写の光の帯
    for (var k = 0; k < 12; k++) {
      var f = k / 12;
      game.draw.circle(455 + (sx + sw / 2 - 455) * f, PROJ_Y - 160 + (PORT_Y + 120 - PROJ_Y + 160) * f, 24 + f * 60, C.beam, 0.04);
    }
  }

  // 映写機(リール2つ・速度計・拍のランプ)
  function drawProjector(t) {
    var x = 300, y = PROJ_Y;
    oval(x, y + 330, 260, 40, C.ink, 0.4);
    // 脚
    game.draw.rect(x - 150, y + 150, 40, 180, C.steelDark);
    game.draw.rect(x + 110, y + 150, 40, 180, C.steelDark);
    // 本体
    game.draw.rect(x - 200, y - 60, 400, 220, C.steel);
    game.draw.rect(x - 200, y - 60, 400, 16, C.steelHi);
    game.draw.rect(x + 170, y - 60, 30, 220, C.steelDark);
    // レンズ(窓の方を向く)
    game.draw.rect(x + 120, y - 150, 70, 100, C.steel2);
    game.draw.circle(x + 155, y - 160, 40, C.steelDark);
    game.draw.circle(x + 155, y - 160, 26, C.beam, 0.6 + beatLamp * 0.4);
    // リール(拍ごとに一段回る + 巻が進むほど速く回る)
    var spin = reelAng + t * (1 + gauge * 0.8);
    for (var r = 0; r < 2; r++) {
      var rx = x - 90 + r * 150, ry = y - 230 + r * 20;
      game.draw.circle(rx, ry, 110, C.steelDark);
      game.draw.circle(rx, ry, 96, C.film);
      game.draw.circle(rx, ry, 40, C.steel2);
      for (var s = 0; s < 3; s++) {
        var a = spin * (r ? -1 : 1) + s * Math.PI * 2 / 3;
        game.draw.line(rx, ry, rx + Math.cos(a) * 92, ry + Math.sin(a) * 92, C.steel2, 14);
      }
      game.draw.circle(rx, ry, 14, C.steelHi);
    }
    // 拍のランプ
    game.draw.circle(x - 150, y + 40, 26, C.ink);
    game.draw.circle(x - 150, y + 40, 20, beatLamp > 0 ? C.red : '#4a1a2a', 0.4 + beatLamp * 0.6);
    if (beatLamp > 0) game.draw.circle(x - 150, y + 40, 44, C.red, 0.25 * beatLamp);
    // 速度計(4段)。巻を替えると針が跳ねる
    var gx = x + 10, gy = y + 90;
    game.draw.circle(gx, gy, 70, C.ink);
    game.draw.circle(gx, gy, 62, C.screen);
    for (var g = 0; g < 4; g++) {
      var ga = Math.PI + (g + 0.5) * Math.PI / 4;
      game.draw.circle(gx + Math.cos(ga) * 46, gy + Math.sin(ga) * 46, 8, g <= gauge + 0.01 ? C.warm : C.steel2);
    }
    var na = Math.PI + (gauge + 0.5) * Math.PI / 4;
    game.draw.line(gx, gy, gx + Math.cos(na) * 54, gy + Math.sin(na) * 54, C.red, 6);
    game.draw.circle(gx, gy, 9, C.ink);
  }

  // 映写技師(巨大スプライト・4フレーム: 数える口2種 / 喜ぶ / 驚く)
  var MAN_BODY = [
    '.....hhhhhh.....', '....hhhhhhhh....', '...hhhhhhhhhh...', '...hffffffffh...', '...feeffffeeff..', '...fpeffffpeff..', '...ffffffffff...', '...ffffnnfffff..',
    '....ffmmmmff....', '.....ffffff.....', '......ffff......', '...vvvwwwwvvv...', '..vvvvwttwvvvv..', '.avvvvwttwvvvva.', 'aavvvvwttwvvvvaa', 'aavvvvvwwvvvvvaa',
    'aavvvvvvvvvvvvaa', 'kk.vvvvvvvvvv.kk', 'kk.vvvvvvvvvv.kk', '...pppppppppp...', '...pppppppppp...', '...pppp..pppp...', '...pppp..pppp...', '...pppp..pppp...', '..sssss..sssss..',
  ];
  function manFrame(mouth, cheer, shock) {
    var f = MAN_BODY.slice();
    if (mouth) f[8] = '....ffmoomff....';
    if (shock) { f[4] = '...fwwffffwwf...'; f[5] = '...fwpffffwpf...'; f[8] = '....ffmoomff....'; }
    if (cheer) {
      f[11] = 'kk.vvvwwwwvvv.kk'; f[12] = 'aa.vvvwttwvvv.aa'; f[13] = '.aavvvwttwvvvaa.';
      f[14] = '..vvvvwttwvvvv..'; f[15] = '..vvvvvwwvvvvv..'; f[16] = '..vvvvvvvvvvvv..'; f[17] = '...vvvvvvvvvv...'; f[18] = '...vvvvvvvvvv...';
      f[8] = '....ffmoomff....';
    }
    return f;
  }
  var MPAL = { h: '#2a1a14', f: C.skin, e: C.white, p: C.ink, n: '#c98a64', m: '#8a3a2a', o: '#3a0a10', w: C.white, v: '#7a2a3a', t: C.beam, a: '#e8e0d0', k: C.skin, s: '#1a1010' };
  var MPAL_FLASH = { h: C.white, f: C.white, e: C.white, p: C.red, n: C.white, m: C.red, o: C.red, w: C.white, v: C.white, t: C.white, a: C.white, k: C.white, s: C.white };
  function drawMan(t) {
    var x = 820, y = MAN_Y;
    oval(x, y + 330, 200, 36, C.ink, 0.45);
    var stop = flashT > 0;
    var pal = stop && Math.floor(t * 20) % 2 === 0 ? MPAL_FLASH : MPAL;
    var sc = 22 * (stop ? 1 + (flashT / HIT_STOP) * 0.12 : 1);
    var bob = running ? Math.max(0, beatLamp) * 10 : Math.sin(t * 3) * 6;
    var fr = manFrame(beatLamp > 0.5 && running, cheerT > 0, stop);
    game.draw.sprite(fr, pal, x, y - bob, sc, { anchor: 'center' });
  }

  // カウンターとクランク(親指ゾーン)
  function drawCrank(t) {
    var rd = reels[rIdx];
    var tele = rd && rd.tele && rd.state === 'open';
    // カウンター窓
    game.draw.rect(CRANK_X - 130, COUNT_Y - 80, 260, 120, C.steelDark);
    game.draw.rect(CRANK_X - 114, COUNT_Y - 66, 228, 92, C.ink);
    var shown = counter;
    if (rd && rd.state !== 'open' && rd.pick >= 0) shown = rd.pick;
    var col = rd && rd.state === 'ok' ? C.ok : rd && rd.state === 'miss' ? C.red : C.beam;
    label(shown + '', CRANK_X, COUNT_Y + 12, 86 + (clickT > 0 ? clickT * 60 : 0), col);
    // 台座
    oval(CRANK_X, CRANK_Y + 190, 230, 30, C.ink, 0.4);
    game.draw.rect(CRANK_X - 40, CRANK_Y, 80, 180, C.steelDark);
    // 円盤
    var stop = flashT > 0;
    var R = CRANK_R * (stop ? 1 + (flashT / HIT_STOP) * 0.15 : 1);
    var cue = tele && running && !over && Math.abs(songT - rd.cut) <= GOOD_W;
    if (tele) game.draw.circle(CRANK_X, CRANK_Y, R + 30 + Math.sin(t * 24) * 6, cue ? C.cool : C.beam, cue ? 0.65 : 0.35);
    if (running && !over) {
      label(cue ? 'いま離す' : tele ? '切れ目まで待つ' : 'クランクを回して拍を数える',
        W / 2, H - 62, 38, cue ? C.cool : C.white);
    }
    game.draw.circle(CRANK_X, CRANK_Y, R + 10, stop && Math.floor(t * 20) % 2 === 0 ? C.white : C.ink);
    game.draw.circle(CRANK_X, CRANK_Y, R, C.steel);
    game.draw.circle(CRANK_X - 30, CRANK_Y - 34, R * 0.6, C.steel2, 0.5);
    for (var q = 0; q < 4; q++) {
      var a = crankAng + q * QUARTER;
      game.draw.line(CRANK_X, CRANK_Y, CRANK_X + Math.cos(a) * (R - 12), CRANK_Y + Math.sin(a) * (R - 12), C.steelDark, 12);
      game.draw.circle(CRANK_X + Math.cos(a) * (R - 6), CRANK_Y + Math.sin(a) * (R - 6), 8, C.steelHi);
    }
    game.draw.circle(CRANK_X, CRANK_Y, 30, C.steelDark);
    // 握り
    var hx = CRANK_X + Math.cos(crankAng) * R, hy = CRANK_Y + Math.sin(crankAng) * R;
    game.draw.circle(hx, hy, 34, C.ink);
    game.draw.circle(hx, hy, 28, holding ? C.warm : C.beam);
    game.draw.circle(hx - 8, hy - 8, 9, C.white, 0.6);
  }

  function drawScene(t) {
    drawBooth(t);
    drawProjector(t);
    drawMan(t);
    drawCrank(t);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, HUD_H, C.ink, 0.75);
    label('SCORE ' + score, 50, 96, 52, C.white, 'left');
    label('BEST ' + prevBest, 50, 164, 30, C.beam, 'left');
    label(corrects + ' / ' + reels.length, W - 50, 96, 54, C.cool, 'right');
    for (var m = 0; m < MISS_MAX; m++) game.draw.circle(W - 150 + m * 64, 160, 18, m < misses ? C.red : C.steelDark);
    game.draw.rect(0, HUD_H - 8, W, 8, C.steelDark);
    game.draw.rect(0, HUD_H - 8, W * Math.min(1, songT / endT), 8, C.beam);
  }

  // ---- ATTRACT: 実ロジックで 1巻目は拍ごとに4分の1回して4で離す → 2巻目は1拍回し忘れて数違いでMISS ----
  var demo = { t: 0, left: 0, done: {} };
  function stepDemo(dt) {
    demo.t += dt;
    var len = reels ? reels[reels.length - 1].cut + 0.9 : 6;
    var cyc = demo.t % len;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.left = 0; }
    for (var i = 0; i < BEATS.length; i++) {
      var b = BEATS[i];
      var key = 'b' + i;
      if (demo.done[key] || songT + dt < b.t - 0.12) continue;
      demo.done[key] = true;
      if (b.kind === 'music') {
        if (b.j === 0) holding = true;
        if (!(b.r === 1 && b.j === b.r + 3)) demo.left += QUARTER + 1e-6;     // 2巻目は1拍分回し忘れる
      }
    }
    for (var r = 0; r < reels.length; r++) {
      var key2 = 'r' + r;
      if (!demo.done[key2] && songT + dt >= reels[r].cut - 0.005) { demo.done[key2] = true; demo.left = 0; releaseAction(); }
    }
    if (demo.left > 0) { var d = Math.min(demo.left, dt * QUARTER / 0.16); demo.left -= d; turn(d); }
    stepPlay(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (clickT > 0) clickT -= dt;
    if (cueT > 0) cueT -= dt * 1.5;
    if (cue2T > 0) cue2T -= dt * 1.5;
    if (beatLamp > 0) beatLamp -= dt * 3;
    if (changeT > 0) changeT -= dt * 2;
    if (cheerT > 0) cheerT -= dt;
    gauge += (gaugeTo - gauge) * Math.min(1, dt * 8);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      var hx = CRANK_X + Math.cos(crankAng) * CRANK_R, hy = CRANK_Y + Math.sin(crankAng) * CRANK_R;
      game.draw.hand(hx + 6, hy + 6, { press: holding, scale: 14 });
      game.draw.rect(0, 0, W, HUD_H, C.ink, 0.75);
      label(GAME_TITLE, W / 2, 112, 88 + Math.sin(t * 3) * 3, C.beam);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.cool);
      game.draw.rect(W / 2 - 330, MID_Y - 70, 660, 100, C.ink, 0.65);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, MID_Y, 50, C.warm);
      else label('TAP TO START', W / 2, MID_Y, 46, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      var ry = Math.round(H * 0.25);
      game.draw.rect(70, ry, W - 140, 600, C.ink, 0.9);
      game.draw.rect(70, ry, W - 140, 8, C.beam);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, ry + 130, 100, won ? C.ok : C.red);
      label('SCORE ' + score, W / 2, ry + 230, 58, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, ry + 310, 34, C.cool);
      label(corrects + ' / ' + reels.length, W / 2, ry + 390, 52, C.beam);
      if (won && score > prevBest) label('NEW RECORD', W / 2, ry + 490, 54, C.beam);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, ry + 490, 42, C.beam);
      if (!won) label('あと' + Math.max(1, reels.length - 1 - corrects) + '巻!', W / 2, ry - 40, 54, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, ry + 680, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, correct: corrects, perfect: perfects, good: goods, miss: misses };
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
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MID_Y, 110, C.beam);
    if (over && won) label('FINISH', W / 2, MID_Y, 100, C.beam);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
