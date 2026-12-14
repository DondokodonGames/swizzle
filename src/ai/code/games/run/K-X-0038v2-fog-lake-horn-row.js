// K-X-0038v2-fog-lake-horn-row.js
// 霧の湖の霧笛よけ — 裏拍で鳴る左右の霧笛が知らせる側の逆へ、次の拍の頭で体重をずらしてボートを寄せ、霧に隠れた岩をよける。左右両方が鳴ったら真ん中のまま動かない
// 操作: 画面のどこでも押さえて指を左右に滑らせると、漕ぎ手が体重をずらしてボートがその側へ寄る(下の舵棒のつまみが動く)。指を真ん中へ戻すか離すとボートは真ん中に戻る。左の霧笛(低いボー、左の霧が光る)は左と真ん中に岩、右の霧笛(高いボー、右の霧が光る)は右と真ん中に岩、両方同時なら左右に岩。霧笛は拍の裏で鳴り、岩は1拍半あとの拍の頭に来る。その拍の頭でぴったり寄せるとPERFECT/GOOD、早めに寄せて待っていた場合はNICE(連続は伸びない)。寄せ遅れ・逆へ寄せる・両方鳴ったのに動くと岩にコツンと当たってMISS
// 終わり: 120BPM・前奏1小節+9小節(20秒・岩22回)を抜けて向こう岸の桟橋に着けばCLEAR(判定点+連続+残りの浮き)。岩に3回当たるとボートが止まってGAME OVER
// @mechanic: dodge
// @theme: fog_lake_foghorn_rowboat
// 世界観: 霧の立ちこめた夜明け前の湖で、後ろ向きに座って漕ぐ手漕ぎボートの漕ぎ手が、見えない前方を両岸の霧笛の拍だけを頼りに読み、霧に隠れた岩を体重移動でかわして向こう岸の桟橋へ渡る
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・よけた岩の数・PERFECT/GOOD/NICE/MISS数・最大連続
// スタイル: HD POST 3D
// @art-direction: water
var STYLE = { bg: ['#1c1d1f', '#4a4842'], main: ['#7a7468', '#5a5c5a', '#b8a888'], accent: ['#ffc070', '#c86a4a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HD POST 3D: 低彩度で褐色〜灰に寄せる。灯りはブルーム(半透明の円を重ねる)、四辺はビネットで落とす。コントラストを潰す
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], fog: STYLE.main[0], water: STYLE.main[1], wood: STYLE.main[2],
    lamp: STYLE.accent[0], rust: STYLE.accent[1], ink: '#0c0c0e', white: '#eee8dc', good: '#a8d8a0',
    dim: '#3a3a3c', rock: '#18181a', horn: '#d8c8a8'
  };

  var GAME_TITLE = 'FOG HORN ROW';
  var BPM = 120;
  var SPB = 60 / BPM;               // 0.5秒
  var READY_T = 0.8;
  var TIME_LIMIT = 20;              // 40拍
  var LEAD = 0.06;
  var PERFECT_W = 0.08, GOOD_EARLY = 0.17, GOOD_LATE = 0.1, CONTACT = 0.1;
  var HORN_LEAD = 1.5;              // 霧笛(裏拍)から岩(拍の頭)まで1拍半 = 0.75秒
  var LIVES = 3;
  var END_B = 40;
  // [岩が来る拍, 霧笛の側(-1=左 / 1=右 / 0=両方)]
  var ROCKS = [
    [6, -1], [8, 1], [10, -1], [12, 1], [13, -1], [15, 1], [17, 0], [18, -1], [20, 1], [21, -1], [22, 1],
    [24, 0], [26, -1], [28, 1], [29, -1], [30, 0], [32, 1], [33, -1], [34, 1], [36, 0], [37, -1], [38, 1]
  ];
  var DEMO_ROCKS = [[6, -1], [8, 1], [10, 0], [12, -1]];
  var DEMO_END_B = 14;
  var DEMO_STAY_B = 10;             // デモはこの岩で動いたまま当たる例

  // 画面配置
  var CX = W * 0.5;
  var HOR = Math.round(H * 0.33);
  var BOAT_Y = Math.round(H * 0.66);
  var LANE_DX = 250;
  var TILLER_Y = Math.round(H * 0.86);
  var SLIDE = 80;                   // 指をこれだけ滑らせると寄る

  // ── スプライト ─────────────────────────────────
  // 漕ぎ手は後ろ向きに座るので、船尾側(カメラ)に顔が見える
  var ROWER = [
    '....hhhh....',
    '...hhhhhh...',
    '..hhhhhhhh..',
    '..hssssssh..',
    '..sekssekS..',
    '..ssssssss..',
    '...ssmmss...',
    '....ssss....',
    '.ccccccccc..',
    'cccccccccccc',
    'scccyyyycccs',
    'scccyyyyccs.',
    '.cccccccccc.',
    '..pppppppp..'
  ];
  var ROWER_OOPS = [
    '....hhhh....',
    '...hhhhhh...',
    '..hhhhhhhh..',
    '..hssssssh..',
    '..skkssskk..',
    '..ssssssss..',
    '...ssoos....',
    '....ssss....',
    's.cccccccc.s',
    'sccccccccccs',
    '.cccyyyyccc.',
    '.cccyyyyccc.',
    '.cccccccccc.',
    '..pppppppp..'
  ];
  var ROWER_CHEER = [
    's..hhhh...s.',
    's.hhhhhh..s.',
    'cchhhhhhhcc.',
    '.chssssshc..',
    '..sekssek...',
    '..ssssssss..',
    '...smmmms...',
    '....ssss....',
    '..cccccccc..',
    '.cccccccccc.',
    '.cccyyyyccc.',
    '.cccyyyyccc.',
    '.cccccccccc.',
    '..pppppppp..'
  ];
  var RPAL = { h: '#5a4a3a', s: '#d8b494', e: '#2a2420', k: '#1a1614', S: '#b89474', m: '#a85a4a', o: '#3a2020', c: '#7a6a4e', y: '#c8a050', p: '#4a4440' };
  var WPAL = { h: '#fff', s: '#fff', e: '#fff', k: '#fff', S: '#fff', m: '#fff', o: '#fff', c: '#fff', y: '#fff', p: '#fff' };
  var BOAT = [
    '..wwwwwwwwwwwwwwwwww..',
    '.wWWWWWWWWWWWWWWWWWWw.',
    'wWddddddddddddddddddWw',
    'wWdbbbbbbbbbbbbbbbbdWw',
    'wWdbbbbbbbbbbbbbbbbdWw',
    '.wWddddddddddddddddWw.',
    '..wWWWWWWWWWWWWWWWWw..',
    '....wwwwwwwwwwwwww....'
  ];
  var BPAL = { w: '#5a4a38', W: '#8a7458', d: '#6a5844', b: '#3a3028' };
  var FLOAT = ['.rr.', 'rwwr', 'rwwr', '.rr.'];
  var HORN_POST = ['.ll.', 'kkkk', '.kk.', '.kk.', '.kk.', 'kkkk', 'kkkk'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var run = null;
  var resultT = 0;

  function newRun(isDemo) {
    var src = isDemo ? DEMO_ROCKS : ROCKS;
    var ev = [];
    for (var i = 0; i < src.length; i++) {
      ev.push({ b: src[i][0], side: src[i][1], need: -src[i][1], t: src[i][0] * SPB, horn: (src[i][0] - HORN_LEAD) * SPB, horned: false, res: 0, glow: 0 });
    }
    return {
      demo: isDemo, ev: ev, endB: isDemo ? DEMO_END_B : END_B,
      clock: isDemo ? 0 : -READY_T, realT: 0, cueB: -1, lastBeat: -1,
      lane: 0, laneT: -9, boatX: CX,
      score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, nice: 0, miss: 0,
      hitStop: 0, flash: 0, bump: 0, pendingBad: null, beatPulse: 0, glowL: 0, glowR: 0,
      over: false, won: false, outroT: 0, ended: false, prevBest: game.best || 0, cheer: 0, milestone: false,
      scroll: 0, oops: 0, splash: []
    };
  }

  function sfx(f, d, o) { if (!run.demo) game.audio.tone(f, d, o); }

  // ── 伴奏(オリジナル): 表拍だけの低い漕ぎの拍。裏拍は霧笛のために空けておく ──
  var MEL = ['D4', 'F4', 'A4', 'F4', 'E4', 'G4', 'A4', 'E4', 'D4', 'F4', 'C5', 'A4', 'Bb4', 'A4', 'G4', 'E4'];
  var BASS = ['D2', 'D2', 'A2', 'A2', 'Bb2', 'Bb2', 'A2', 'A2'];
  function cueAudio() {
    for (var b = run.cueB + 1; b < run.endB; b++) {
      if (run.clock + LEAD < b * SPB) break;
      run.cueB = b;
      if (run.demo || run.over) continue;
      game.audio.melody([[b < 4 ? 'R' : MEL[b % 16], 0.35], ['R', 0.65]], {
        tempo: BPM, wave: 'triangle', volume: 0.05,
        bass: [[BASS[Math.floor(b / 2) % 8], 0.4], ['R', 0.6]], bassWave: 'sine', bassVolume: 0.13
      });
    }
  }

  function onBeat(b) {
    run.beatPulse = 1;
    if (run.over) return;
    // オールが水をかく低いトン(小節頭は強く)
    sfx(b % 4 === 0 ? 90 : 120, 0.07, { wave: 'triangle', volume: b % 4 === 0 ? 0.12 : 0.07 });
    if (b === 20 && !run.demo && !run.milestone) {
      run.milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup('NICE', CX, HOR + 120, { color: C.lamp, size: 84 });
    }
  }

  // 霧笛(裏拍)。左=低いボー、右=高いボー。同時に霧のその側が光る
  function soundHorn(e) {
    e.horned = true;
    if (e.side <= 0) { run.glowL = 1; sfx(98, 0.42, { wave: 'sawtooth', volume: 0.07 }); sfx(196, 0.42, { wave: 'triangle', volume: 0.06 }); }
    if (e.side >= 0) { run.glowR = 1; sfx(165, 0.42, { wave: 'sawtooth', volume: 0.06 }); sfx(330, 0.42, { wave: 'triangle', volume: 0.05 }); }
  }

  // ── 体重移動(本番の指もATTRACTのゴーストも同じ関数) ──────
  function setLane(l) {
    if (l === run.lane) return false;
    run.lane = l;
    run.laneT = run.clock;
    return true;
  }

  function judge(e) {
    if (run.lane === e.need) {
      var d = run.laneT - e.t;
      var grade = 3;
      if (Math.abs(d) <= PERFECT_W) grade = 1;
      else if (d >= -GOOD_EARLY && d <= GOOD_LATE) grade = 2;
      e.res = grade;
      var gain;
      if (grade === 3) { run.nice++; gain = 30; }
      else {
        run.combo++; run.maxCombo = Math.max(run.maxCombo, run.combo);
        if (grade === 1) run.perfect++; else run.good++;
        gain = (grade === 1 ? 100 : 60) + Math.min(8, run.combo) * 10;
      }
      run.score += gain;
      sfx(700 + Math.min(10, run.combo) * 40, 0.1, { wave: 'sine', volume: 0.08, slide: 200 });
      game.feedback.good(run.boatX, BOAT_Y - 230, {
        text: grade === 1 ? 'PERFECT' : grade === 2 ? 'GOOD' : 'NICE', color: grade === 1 ? C.lamp : C.good,
        size: grade === 1 ? 56 : 46, count: grade === 3 ? 4 : 10, volume: run.demo ? 0 : 0.14
      });
    } else {
      e.res = 4;
      run.miss++; run.combo = 0;
      if (run.hitStop <= 0) run.hitStop = 0.4;
      run.flash = 0.4; run.bump = 1; run.oops = 1.1;
      run.pendingBad = { x: run.boatX, y: BOAT_Y - 230 };
      // 岩にコツン(木の鈍い音)
      sfx(150, 0.12, { wave: 'square', volume: 0.1, slide: -40 });
      for (var i = 0; i < 10; i++) run.splash.push({ x: run.boatX + game.random(-120, 120), y: BOAT_Y - 20, vx: game.random(-160, 160), vy: -game.random(200, 420), t: 0 });
    }
  }

  function flushBad() {
    if (!run.pendingBad) return;
    var pb = run.pendingBad;
    run.pendingBad = null;
    game.feedback.bad(pb.x, pb.y, { text: 'MISS', color: C.rust, flashColor: C.fog, shake: run.demo ? 3 : 12, volume: run.demo ? 0 : 0.45 });
    if (!run.demo && run.miss >= LIVES) finishRun(false);
  }

  function stepRun(dt) {
    run.clock += dt;
    cueAudio();
    var bi = Math.floor(run.clock / SPB);
    while (run.lastBeat < bi && run.lastBeat < run.endB) { run.lastBeat++; onBeat(run.lastBeat); }
    for (var i = 0; i < run.ev.length; i++) {
      var e = run.ev[i];
      if (!e.horned && run.clock >= e.horn) soundHorn(e);
    }
    if (run.over) return;
    for (var k = 0; k < run.ev.length; k++) {
      var ek = run.ev[k];
      if (!ek.res && run.clock >= ek.t + CONTACT) { judge(ek); if (ek.res === 4) return; }
    }
    if (run.clock >= run.endB * SPB && !run.demo) finishRun(run.miss < LIVES);
  }

  function finishRun(ok) {
    if (run.over) return;
    run.over = true; run.won = ok; run.outroT = 2.0;
    if (run.demo) return;
    game.audio.stopBgm();
    if (ok) {
      run.score += (LIVES - run.miss) * 150 + 300;
      run.cheer = 2.0;
      for (var i = 0; i < 6; i++) game.fx.burst(160 + i * 150, HOR + 60 + (i % 2) * 80, { color: i % 2 ? C.lamp : C.horn, count: 16, speed: 380 });
      game.fx.flash(C.lamp, 0.2);
      game.audio.play('se_success', 0.55);
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function dodged() { return run.perfect + run.good + run.nice; }

  function endGame() {
    var stats = { score: run.score, dodged: dodged(), perfect: run.perfect, good: run.good, nice: run.nice, miss: run.miss, maxCombo: run.maxCombo };
    if (run.won) game.end.success(run.score, stats); else game.end.failure(stats);
  }

  // ── 入力: 押さえて左右に滑らせる(舵棒) ─────────────────
  var drag = { on: false, x0: 0, off: 0 };
  function laneFromOff(off) { return off < -SLIDE ? -1 : off > SLIDE ? 1 : 0; }
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; run = newRun(false); drag.on = false; return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; run = newRun(true); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (state !== S.PLAYING || y < 230) return;
    drag.on = true; drag.x0 = x; drag.off = 0;
    game.audio.tone(240, 0.03, { wave: 'triangle', volume: 0.04 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || !drag.on) return;
    drag.off = Math.max(-200, Math.min(200, x - drag.x0));
    if (run.hitStop <= 0 && !run.over && setLane(laneFromOff(drag.off))) {
      // 体重を移すきしみ音
      game.audio.tone(run.lane === 0 ? 300 : 220, 0.05, { wave: 'triangle', volume: 0.06, slide: run.lane === 0 ? -60 : 80 });
    }
  });
  game.onRelease(function () {
    if (state !== S.PLAYING || !drag.on) return;
    drag.on = false; drag.off = 0;
    if (run.hitStop <= 0 && !run.over && setLane(0)) game.audio.tone(300, 0.05, { wave: 'triangle', volume: 0.05, slide: -60 });
  });

  // ── 描画 ─────────────────────────────────────────
  function label(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function bloom(x, y, r, col, k) {
    game.draw.circle(x, y, r * 2.4, col, 0.06 * k);
    game.draw.circle(x, y, r * 1.5, col, 0.14 * k);
    game.draw.circle(x, y, r, col, 0.55 * k);
  }

  function laneX(l) { return CX + l * LANE_DX; }
  function persp(u) { return 0.12 + 0.88 * u * u; }

  function drawLake() {
    var t = game.time.elapsed;
    game.draw.gradient(230, HOR, [[0, C.sky0], [1, C.sky1]]);
    game.draw.gradient(HOR, H, [[0, '#4a4844'], [0.35, C.water], [1, '#26282a']]);
    // 遠くの向こう岸(進むほど近づく)と桟橋の灯
    var prog = Math.max(0, Math.min(1, run.clock / (run.endB * SPB)));
    var sh = 8 + prog * 50;
    game.draw.rect(0, HOR - sh, W, sh, '#2e2c2a', 0.8);
    game.draw.rect(CX - 40 - prog * 60, HOR - sh - 10, 80 + prog * 120, 12, '#3a3632');
    bloom(CX, HOR - sh - 22, 6 + prog * 10, C.lamp, 0.6 + 0.4 * run.beatPulse);
    // 両岸の霧笛の塔
    for (var s = -1; s <= 1; s += 2) {
      var px = s < 0 ? 90 : W - 90;
      game.draw.sprite(HORN_POST, { l: C.lamp, k: '#26241f' }, px, HOR - 40, 12, { anchor: 'center' });
      var g = s < 0 ? run.glowL : run.glowR;
      bloom(px, HOR - 76, 12, C.lamp, 0.35 + g * 0.65);
    }
    // 水面のさざ波(手前へ流れる)
    for (var k = 0; k < 18; k++) {
      var u = ((k / 18) + run.scroll * 0.25) % 1;
      var y = HOR + (BOAT_Y + 200 - HOR) * u * u;
      var hw = 60 + 460 * u;
      game.draw.rect(CX - hw, y, hw * 2, 2 + u * 4, '#8a8a84', 0.05 + u * 0.08);
    }
  }

  function drawFogGlow() {
    // 霧笛が鳴った側の霧がにじむ(音の見える残響)
    for (var s = -1; s <= 1; s += 2) {
      var g = s < 0 ? run.glowL : run.glowR;
      if (g <= 0.01) continue;
      var x = s < 0 ? 200 : W - 200;
      game.draw.circle(x, HOR + 160, 420, C.horn, 0.16 * g);
      game.draw.circle(x, HOR + 160, 260, C.horn, 0.24 * g);
      // 霧を伝う光の筋(手前のその側の岩の通り道へ)
      for (var k = 0; k < 4; k++) {
        var u = Math.min(1, (1 - g) * 1.4 + k * 0.08);
        game.draw.circle(laneX(s) * u + x * (1 - u), HOR + 160 + (BOAT_Y - HOR - 160) * u, 30 + 50 * u, C.horn, 0.12 * g);
      }
    }
    // 漂う霧の層
    var t = game.time.elapsed;
    for (var i = 0; i < 5; i++) {
      var fy = HOR + 40 + i * 120;
      var fx = ((t * (14 + i * 6) + i * 300) % (W + 600)) - 600;
      game.draw.rect(fx, fy, 900, 70 + i * 20, C.fog, 0.1);
      game.draw.rect(fx + 500, fy + 40, 700, 50, C.fog, 0.08);
    }
  }

  function drawRocks() {
    for (var i = 0; i < run.ev.length; i++) {
      var e = run.ev[i];
      var u = (run.clock - (e.t - 0.5)) / 0.5;
      if (u < 0 || u > 1.6) continue;
      for (var l = -1; l <= 1; l++) {
        if (l === e.need) continue;
        var uu = Math.min(1, u);
        var sc = persp(uu);
        var x = CX + (laneX(l) - CX) * sc;
        var y = HOR + 40 + (BOAT_Y - 30 - HOR - 40) * uu * uu + (u > 1 ? (u - 1) * 600 : 0);
        var a = u > 1 ? Math.max(0, 1 - (u - 1) * 2) : Math.min(1, uu * 1.3);
        var r = 30 + 110 * sc;
        // 霧の中の黒い岩影(最後の0.5秒だけ浮かぶ)
        game.draw.circle(x, y, r, C.rock, 0.75 * a);
        game.draw.rect(x - r * 0.9, y - r * 0.3, r * 1.8, r * 0.6, C.rock, 0.6 * a);
        game.draw.circle(x - r * 0.3, y - r * 0.4, r * 0.35, '#3a3a3c', 0.5 * a);
        if (e.res === 4 && l === run.lane) game.draw.circle(x, y, r * 1.1, C.white, 0.3 * a);
      }
    }
  }

  function drawBoat() {
    var t = game.time.elapsed;
    var target = laneX(run.lane);
    var bx = run.boatX + Math.sin(t * 40) * run.bump * 16;
    var row = Math.sin((run.clock / SPB) * Math.PI) ;
    var white = run.flash > 0;
    var scale = white ? 1.12 : 1;
    // オール(拍ごとにかく)
    var oy = BOAT_Y - 30 + row * 26;
    game.draw.line(bx - 60, BOAT_Y - 70, bx - 330, oy, '#6a5a46', 12);
    game.draw.line(bx + 60, BOAT_Y - 70, bx + 330, oy, '#6a5a46', 12);
    game.draw.rect(bx - 360, oy - 8, 60, 22, '#8a7458');
    game.draw.rect(bx + 300, oy - 8, 60, 22, '#8a7458');
    // 船首のランタン(拍で明滅)
    game.draw.line(bx + 70, BOAT_Y - 120, bx + 70, BOAT_Y - 290, '#4a3e30', 6);
    bloom(bx + 70, BOAT_Y - 300, 14, C.lamp, 0.5 + 0.5 * run.beatPulse);
    // 船体と漕ぎ手(後ろ向きに座っているので顔が見える)
    game.draw.circle(bx, BOAT_Y + 60, 210, C.ink, 0.25);
    game.draw.sprite(BOAT, white ? { w: '#fff', W: '#fff', d: '#fff', b: '#fff' } : BPAL, bx, BOAT_Y + 10, 20 * scale, { anchor: 'center' });
    var spr = run.cheer > 0 ? ROWER_CHEER : run.oops > 0 ? ROWER_OOPS : ROWER;
    var lean = (target - run.boatX) * 0.05 + run.lane * 14;
    var bob = run.cheer > 0 ? Math.abs(Math.sin(t * 9)) * -24 : row * 4;
    game.draw.sprite(spr, white ? WPAL : RPAL, bx + lean, BOAT_Y - 110 + bob, 12 * scale, { anchor: 'center' });
    // 水しぶき
    for (var i = run.splash.length - 1; i >= 0; i--) {
      var sp = run.splash[i];
      sp.t += 1 / 60;
      if (sp.t > 0.7) { run.splash.splice(i, 1); continue; }
      sp.vy += 20; sp.x += sp.vx / 60; sp.y += sp.vy / 60;
      game.draw.circle(sp.x, sp.y, 10, C.white, 0.5 * (1 - sp.t / 0.7));
    }
  }

  function drawTiller(ghostOff) {
    var off = ghostOff !== undefined ? ghostOff : drag.on ? drag.off : 0;
    game.draw.rect(0, TILLER_Y - 150, W, 320, '#141416', 0.85);
    // 3つの止まり位置(左・真ん中・右)
    game.draw.rect(140, TILLER_Y - 14, W - 280, 28, '#3a3632');
    for (var l = -1; l <= 1; l++) {
      var x = CX + l * 300;
      var on = run.lane === l;
      game.draw.rect(x - 40, TILLER_Y - 60, 80, 120, on ? C.wood : C.dim, on ? 0.9 : 0.6);
      game.draw.sprite(BOAT, BPAL, x, TILLER_Y + 100, 3, { anchor: 'center' });
    }
    var kx = CX + Math.max(-1, Math.min(1, off / (SLIDE * 1.6))) * 300;
    bloom(kx, TILLER_Y, 34, C.lamp, 0.7);
    game.draw.circle(kx, TILLER_Y, 40, '#8a6a40');
    game.draw.circle(kx, TILLER_Y, 26, C.wood);
  }

  function drawVignette() {
    game.draw.rect(0, 230, 90, H - 230, '#000000', 0.35);
    game.draw.rect(W - 90, 230, 90, H - 230, '#000000', 0.35);
    game.draw.rect(0, 230, W, 70, '#000000', 0.3);
    game.draw.rect(0, H - 80, W, 80, '#000000', 0.4);
    game.draw.rect(0, 230, 40, H - 230, '#000000', 0.3);
    game.draw.rect(W - 40, 230, 40, H - 230, '#000000', 0.3);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, '#141416');
    game.draw.rect(0, 224, W, 6, C.lamp, 0.4);
    label('SCORE ' + run.score, 40, 84, 46, C.white, 'left');
    if (run.combo >= 2) label('x' + run.combo, 40, 150, 40, C.lamp, 'left');
    for (var i = 0; i < LIVES; i++) {
      var on = i < LIVES - run.miss;
      game.draw.sprite(FLOAT, { r: on ? C.rust : '#2a2a2a', w: on ? C.white : '#3a3a3a' }, W - 70 - i * 76, 70, 12, { anchor: 'center' });
    }
    // 拍の印: 表=大きい丸、裏=小さい丸(霧笛が鳴った裏は灯る)
    var bi = run.clock >= 0 ? run.clock / SPB : -1;
    var half = bi >= 0 ? Math.floor(bi * 2) % 8 : -1;
    for (var k = 0; k < 8; k++) {
      var x = CX - 4 * 66 + 33 + k * 66;
      var head = k % 2 === 0;
      var lit = k === half;
      var hornLit = !head && lit && (run.glowL > 0.6 || run.glowR > 0.6);
      game.draw.circle(x, 178, head ? 20 : 11, hornLit ? C.horn : lit ? C.lamp : C.dim, lit ? 1 : 0.7);
    }
    var progress = Math.max(0, Math.min(1, run.clock / (run.endB * SPB)));
    game.draw.rect(40, 212, (W - 80) * progress, 6, C.lamp, 0.6);
  }

  function drawResult(showTap) {
    var y0 = H * 0.24, hh = H * 0.44;
    game.draw.rect(60, y0, W - 120, hh, '#121214', 0.92);
    game.draw.rect(72, y0 + 12, W - 144, 8, C.lamp, 0.7);
    label(run.won ? 'CLEAR' : 'GAME OVER', CX, H * 0.3, 96, run.won ? C.lamp : C.rust);
    label('SCORE ' + run.score, CX, H * 0.37, 60, C.white);
    label(dodged() + ' / ' + run.ev.length, CX, H * 0.425, 64, C.horn);
    label('PERFECT ' + run.perfect + '  GOOD ' + run.good + '  NICE ' + run.nice, CX, H * 0.475, 34, C.white);
    label('MISS ' + run.miss + '   COMBO ' + run.maxCombo, CX, H * 0.515, 38, C.good);
    if (run.won && run.score > run.prevBest) label('NEW RECORD', CX, H * 0.575, 62, C.lamp);
    else label('BEST ' + Math.max(run.prevBest, run.won ? run.score : 0), CX, H * 0.575, 46, C.lamp);
    if (!run.won) label('あと' + Math.max(1, run.ev.length - dodged() - run.miss) + '個!', CX, H * 0.625, 52, C.rust);
    if (showTap && Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', CX, H * 0.665, 38, C.white);
  }

  function drawScene(ghostOff) {
    drawLake();
    drawRocks();
    drawFogGlow();
    drawBoat();
    drawVignette();
    drawTiller(ghostOff);
  }

  // ── ATTRACT: 実ロジックで4つの岩。3つ目(両方の霧笛)で寄せたまま当たる例 ──
  var demo = { t: 0, off: 0 };
  function ghost(dt) {
    if (run.hitStop > 0 || run.over) return;
    var e = null;
    for (var i = 0; i < run.ev.length; i++) if (!run.ev[i].res) { e = run.ev[i]; break; }
    if (e && e.horned && run.clock >= e.t - 0.02) {
      if (e.b !== DEMO_STAY_B) setLane(e.need);
    }
    var want = run.lane * SLIDE * 1.6;
    demo.off += (want - demo.off) * Math.min(1, dt * 14);
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % (DEMO_END_B * SPB + 2.0);
    if (cyc < dt || demo.t <= dt) { run = newRun(true); demo.off = 0; }
    if (run.hitStop > 0) { run.hitStop -= dt; if (run.hitStop <= 0) flushBad(); return; }
    if (run.clock < DEMO_END_B * SPB + 1.2) stepRun(dt);
    ghost(dt);
  }

  function tickFx(dt) {
    run.beatPulse = Math.max(0, run.beatPulse - dt * 4);
    run.flash = Math.max(0, run.flash - dt);
    run.bump = Math.max(0, run.bump - dt * 1.5);
    run.oops = Math.max(0, run.oops - dt);
    run.cheer = Math.max(0, run.cheer - dt);
    run.glowL = Math.max(0, run.glowL - dt * 1.4);
    run.glowR = Math.max(0, run.glowR - dt * 1.4);
    if (run.hitStop <= 0) {
      run.boatX += (laneX(run.lane) - run.boatX) * Math.min(1, dt * 16);
      run.scroll += dt * (run.over && !run.won ? 0.1 : 1);
    }
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (!run) run = newRun(true);
    tickFx(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(demo.off);
      game.draw.hand(CX + Math.max(-1, Math.min(1, demo.off / (SLIDE * 1.6))) * 300, TILLER_Y + 30, { press: run.lane !== 0, scale: 14 });
      game.draw.rect(0, 0, W, 230, '#141416');
      label(GAME_TITLE, CX + 5, 110 + Math.sin(t * 2) * 6, 92, '#5a4020');
      label(GAME_TITLE, CX, 104 + Math.sin(t * 2) * 6, 92, C.lamp);
      label('HI-SCORE ' + game.best, CX, 194, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', CX, H * 0.965, 48, C.lamp);
      else label('TAP TO START', CX, H * 0.965, 42, C.white);
      return;
    }

    if (state === S.RESULT) {
      resultT += dt;
      drawScene();
      drawHud();
      drawResult(true);
      if (resultT > 8) { state = S.ATTRACT; run = newRun(true); demo.t = 0; }
      return;
    }

    // ── PLAYING ──
    run.realT += dt;
    if (!run.over && run.realT >= READY_T + TIME_LIMIT + 2.5) { run.hitStop = 0; run.pendingBad = null; finishRun(run.miss < LIVES); }
    if (run.hitStop > 0) {
      run.hitStop -= dt;
      if (run.hitStop <= 0) flushBad();
    } else if (run.over) {
      run.outroT -= dt;
      if (run.outroT <= 0 && !run.ended) { run.ended = true; state = S.RESULT; resultT = 0; endGame(); }
    } else {
      if (drag.on) setLane(laneFromOff(drag.off));
      var wasReady = run.clock < -0.35;
      stepRun(dt);
      if (wasReady && run.clock >= -0.35) game.audio.play('se_tap', 0.4);
    }

    drawScene();
    drawHud();
    if (run.clock < 0) {
      game.draw.rect(0, H * 0.42, W, 170, C.ink, 0.8);
      label(run.clock < -0.35 ? 'READY?' : 'GO!', CX, H * 0.42 + 118, 110, C.lamp);
    }
    if (run.over && run.hitStop <= 0 && run.outroT < 1.2) drawResult(false);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    run = newRun(true);
    demo.t = 0;
  });
})(game);
