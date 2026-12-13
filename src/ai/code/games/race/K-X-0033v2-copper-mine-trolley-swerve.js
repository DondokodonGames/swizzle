// K-X-0033v2-copper-mine-trolley-swerve.js
// 銅山トロッコの乗り換え — 複線の坑道で、食い込んだ拍ごとに信号灯が反対の線路へ移る。指先のトロッコをその瞬間に光った側へ寄せ、早すぎず遅れず乗り換える
// 操作: 画面のどこでも押したまま指を左右に動かすと、トロッコが指の位置へ少し遅れて横に寄る。奥から近づく乗り換えの継ぎ目(緑に光る菱形)が手前に届く瞬間=信号灯が反対側へ移る瞬間に、トロッコが光った側の線路に入ればPERFECT、少しずれてもGOOD。継ぎ目より早く入ると暗い線路でガタンと火花(MISS)、遅れても車輪が継ぎ目に跳ねて火花(MISS)。乗り換えの瞬間は拍の頭だけでなく半拍前に食い込む(2拍目の裏・4拍目の裏など)。上の小節の目盛りに次の乗り換えの向きが出る
// 終わり: 120BPM・前奏1小節(監督の鐘4つ)+8小節(約18秒・乗り換え23回)を走り切って MISS 3回以内ならCLEAR(判定点+連続+積み出し場の到着ボーナス)。MISS 4回でブレーキがかかりGAME OVER
// @mechanic: drag_follow
// @theme: copper_mine_double_track_trolley_swerve
// 世界観: 夜明け前の銅山の地下深くを走る複線の坑道で、鉱石トロッコの運転手が、食い込んだ拍ごとに左右へ移る信号灯を追って光った側の線路へ車体を寄せ、積み出し場まで鉱石を運び出す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・乗り換えた数・PERFECT/GOOD/MISS数(早すぎ/遅れ)・最大連続
// スタイル: 90s PRE-RENDER
// @art-direction: stone
var STYLE = { bg: ['#07090d', '#231d1b'], main: ['#7d6650', '#a7b0b8', '#46e08a'], accent: ['#ffc85a', '#eef3f6'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s PRE-RENDER: 坑道は動かない1枚絵として描き込み(木枠・岩肌・金属の照り)、粒状ノイズを散らす。動くのはトロッコと枕木と継ぎ目だけ
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], wood: STYLE.main[0], steel: STYLE.main[1], sig: STYLE.main[2],
    lamp: STYLE.accent[0], white: STYLE.accent[1],
    rock: '#3a302b', rockD: '#1a1513', gravel: '#2b2522', woodD: '#4a3a2c', steelD: '#4f565c', sigD: '#1d4a32', red: '#ff5a3c', ink: '#000000'
  };
  var FONT = 'monospace';

  var TITLE = 'MINE SWITCH';
  var BPM = 120;
  var SPB = 60 / BPM, EIGHTH = SPB / 2, BAR = SPB * 4;
  // 小節ごとの乗り換えの位置(8分 0〜7。偶数=拍の頭、奇数=裏に食い込む)。小節0は前奏
  var BARS = [null, [0, 4], [0, 3, 6], [0, 3, 5], [0, 3, 6], [1, 4, 7], [1, 3, 6], [0, 3, 5], [0, 3, 7]];
  var NBARS = BARS.length;
  var TIME_LIMIT = 18;            // 120BPM × 9小節 = 18秒。放置でも READY 0.8 + 18 + 余韻 1.6 = 20.4秒
  var PERF_W = 0.07, GOOD_W = 0.15;
  var MAX_MISS = 4;
  var LEAD = 0.06;
  var HIT_STOP = 0.4, OUTRO = 1.6;
  var VPX = 540, VPY = Math.round(H * 0.30), NEAR_Y = Math.round(H * 0.80);
  var LANE = 240, RAIL = 92, ZONE = 100, REACH = 330;
  var SEEN = 1.7, TELE = 0.65;

  // 伴奏(オリジナル): 拍の頭に低い足音、ベースは4分、主旋律は乗り換えの位置でだけ鳴ってタイで伸びる(食いが耳で分かる)
  var CHORD = [['A4', 'C5', 'E5'], ['G4', 'B4', 'D5'], ['F4', 'A4', 'C5'], ['E4', 'G4', 'B4']];
  var BASS = [['A2', 1], ['A2', 1], ['G2', 1], ['E2', 1]];
  var BASS2 = [['F2', 1], ['F2', 1], ['E2', 1], ['E2', 1]];
  var TICK = [['C3', 0.12], ['R', 0.38], ['G5', 0.05], ['R', 0.45], ['C3', 0.12], ['R', 0.38], ['G5', 0.05], ['R', 0.45],
    ['C3', 0.12], ['R', 0.38], ['G5', 0.05], ['R', 0.45], ['C3', 0.12], ['R', 0.38], ['G5', 0.05], ['R', 0.45]];
  var BELLS = [['E6', 0.25], ['R', 0.75], ['E6', 0.25], ['R', 0.75], ['E6', 0.25], ['R', 0.75], ['A6', 0.25], ['R', 0.75]];

  // ---- スプライト ----
  var CART = [
    '..oOoOOooOoOoo..', '.oOOoooOoOOoOOo.', 'rrrrrrrrrrrrrrrr', 'rssssssssssssssr', 'rddddddddddddddr',
    'rdddrrrrrrrrdddr', 'rddddddddddddddr', 'rrrrrrrrrrrrrrrr', '.gg..........gg.', 'gwwg........gwwg', '.gg..........gg.'
  ];
  var CART_B = [
    '..oOoOOooOoOoo..', '.oOOoooOoOOoOOo.', 'rrrrrrrrrrrrrrrr', 'rssssssssssssssr', 'rddddddddddddddr',
    'rdddrrrrrrrrdddr', 'rddddddddddddddr', 'rrrrrrrrrrrrrrrr', '.gg..........gg.', 'gggg........gggg', '.gg..........gg.'
  ];
  var DRIVER = ['...yyyy...', '..yywwyy..', '..yyyyyy..', '...kkkk...', '...kkkk...', '.bbbbbbbb.', 'bbbbbbbbbb', 'sb.bbbb.bs'];
  var FACE_N = ['...yyyyyy...', '..yyywwyyy..', '.yyyyyyyyyy.', '.kkkkkkkkkk.', '.ssssssssss.', '.ssksssskss.', '.ssssssssss.',
    '.ssssssssss.', '.sssmmmmsss.', '..ssssssss..', '...bbbbbb...', '.bbbbbbbbbb.'];
  var FACE_H = ['...yyyyyy...', '..yyywwyyy..', '.yyyyyyyyyy.', '.kkkkkkkkkk.', '.ssssssssss.', '.skkssssskk.', '.ssssssssss.',
    '.ssmssssmss.', '.sssmmmmsss.', '..ssssssss..', '...bbbbbb...', '.bbbbbbbbbb.'];
  var FACE_O = ['...yyyyyy...', '..yyywwyyy..', '.yyyyyyyyyy.', '.kkkkkkkkkk.', '.ssssssssssw', '.ssksssskssw', '.ssssssssss.',
    '.sssssmssss.', '.ssssmmmsss.', '..sssmssss..', '...bbbbbb...', '.bbbbbbbbbb.'];
  var PAL = {
    o: '#b8743e', O: '#e09a5a', r: '#6a4a3a', s: '#8f969c', d: '#4a3a30', g: '#a7b0b8', w: '#eef3f6',
    y: '#ffc85a', k: '#2a2420', b: '#3a5c8a', m: '#5a2a20'
  };
  var FACE_PAL = { y: '#ffc85a', w: '#eef3f6', k: '#2a2420', s: '#d9a77c', m: '#5a2a20', b: '#3a5c8a' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, readyT, schedBar, beatN, beatPulse;
  var cues, cueIdx, litSide;
  var X, targetX, zone, fingerOn;
  var over, won, outroT, score, perfects, goods, misses, earlies, lates, combo, maxCombo, prevBest, milestone, swapped;
  var judgeW, judgeC, judgeT, stopT, faceT, faceArt, sparkT, bellT;

  function buildCues() {
    var list = [], side = 1;
    for (var b = 1; b < NBARS; b++) {
      for (var i = 0; i < BARS[b].length; i++) {
        list.push({ t: b * BAR + BARS[b][i] * EIGHTH, side: side, res: '', bar: b, slot: BARS[b][i] });
        side = -side;
      }
    }
    return list;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = demoMode; songT = demoMode ? -0.3 : 0; readyT = demoMode ? 0 : 0.8;
    schedBar = 0; beatN = -1; beatPulse = 0;
    cues = buildCues(); cueIdx = 0; litSide = -1;
    X = -LANE; targetX = -LANE; zone = -1; fingerOn = false;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; earlies = 0; lates = 0;
    combo = 0; maxCombo = 0; prevBest = game.best || 0; milestone = false; swapped = 0;
    judgeW = ''; judgeC = C.white; judgeT = 0; stopT = 0; faceT = 0; faceArt = FACE_N; sparkT = 0; bellT = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.42; }
  function depthS(d) { return 1 / (1 + Math.max(-0.3, d) * 2.4); }
  function depthY(s) { return VPY + (NEAR_Y - VPY) * s; }

  // ---- 伴奏(小節頭に1小節ずつ) ----
  function leadLine(b) {
    var pat = BARS[b], line = [], ch = CHORD[(b - 1) % CHORD.length];
    if (pat[0] > 0) line.push(['R', pat[0] * 0.5]);
    for (var i = 0; i < pat.length; i++) {
      var end = i + 1 < pat.length ? pat[i + 1] : 8;
      line.push([ch[i % ch.length], (end - pat[i]) * 0.5]);
    }
    return line;
  }
  function playBar(b) {
    if (demoMode || over) return;
    if (b === 0) { game.audio.melody(BELLS, { tempo: BPM, wave: 'square', volume: 0.06, bass: BASS, bassWave: 'triangle', bassVolume: 0.08 }); return; }
    game.audio.melody(TICK, { tempo: BPM, wave: 'triangle', volume: 0.09 });
    game.audio.melody(leadLine(b), { tempo: BPM, wave: 'square', volume: 0.045, bass: b % 2 ? BASS : BASS2, bassWave: 'triangle', bassVolume: 0.11 });
  }

  // ---- 拍クロック(1本・120BPM) ----
  function onBeat(n) {
    beatPulse = 1;
    if (n < 4) bellT = 0.2;
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < NBARS && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; onBeat(beatN); }
    // 信号灯は判定に関係なく乗り換えの瞬間に反対側へ移る
    var lit = -1;
    for (var i = 0; i < cues.length; i++) if (songT >= cues[i].t) lit = cues[i].side;
    if (lit !== litSide) { litSide = lit; if (songT > 0) sfx(lit < 0 ? 1320 : 1480, 0.04, { wave: 'square', volume: 0.025 }); }
    if (over) return;
    var c = cues[cueIdx];
    if (c && !c.res && songT > c.t + GOOD_W) {
      if (zone === c.side) judge(c, GOOD_W * 0.99);   // ずっとその側にいた(取りこぼしの後)
      else { lates++; miss(c, 'late'); }
    }
    if (!over && cueIdx >= cues.length && songT >= (NBARS) * BAR - 0.05 && !demoMode && stopT <= 0) finish(misses < MAX_MISS);
  }

  function advance() { while (cueIdx < cues.length && cues[cueIdx].res) cueIdx++; }

  function judge(c, d) {
    var perfect = Math.abs(d) <= PERF_W;
    c.res = perfect ? 'p' : 'g';
    combo++; swapped++;
    if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    score += (perfect ? 100 : 60) + Math.min(10, combo) * 5;
    faceArt = FACE_H; faceT = 0.35;
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.lamp : C.sig);
    var px = VPX + c.side * LANE, py = NEAR_Y - 60;
    if (demoMode) game.fx.burst(px, py, { color: C.sig, count: perfect ? 12 : 7, speed: 300 });
    else {
      game.feedback.good(px, py, { text: null, color: perfect ? C.lamp : C.sig, count: perfect ? 14 : 8, volume: 0.35 });
      if (combo > 0 && combo % 8 === 0) game.fx.popup('COMBO ' + combo, W / 2, H * 0.42, { color: C.lamp, size: 66 });
      if (!milestone && swapped >= 12) {
        milestone = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(swapped + ' / ' + cues.length, W / 2, H * 0.36, { color: C.sig, size: 84 });
      }
    }
    advance();
  }

  function miss(c, why) {
    c.res = why;
    combo = 0; misses++;
    faceArt = FACE_O; faceT = 0.6;
    sparkT = 0.45;
    say('MISS', C.red);
    game.fx.burst(VPX + X, NEAR_Y + 30, { color: C.lamp, count: 16, speed: 420 });
    if (stopT <= 0) {
      stopT = HIT_STOP;
      if (!demoMode) game.audio.play('se_break', 0.35);
    }
    advance();
  }

  // トロッコが左右どちらかの線路に入った瞬間
  function onZone(z) {
    if (over) return;
    var c = cues[cueIdx];
    if (!c || c.res || z !== c.side) return;
    if (songT < c.t - GOOD_W) { earlies++; miss(c, 'early'); return; }
    judge(c, songT - c.t);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + (MAX_MISS - misses) * 100;
      if (!demoMode) { game.audio.play('se_powerup', 0.4); game.audio.play('se_success', 0.55); }
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(140, 940), game.random(300, 1200), { color: i % 2 ? C.lamp : C.sig, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function moveCart(dt) {
    var diff = targetX - X, v = diff * 22;
    if (v > 3400) v = 3400; else if (v < -3400) v = -3400;
    var step = v * dt;
    if (Math.abs(step) > Math.abs(diff)) step = diff;
    X += step;
    var z = X < -ZONE ? -1 : (X > ZONE ? 1 : 0);
    if (z !== zone) { zone = z; if (z !== 0) onZone(z); }
  }

  function tickWorld(dt) {
    stepClock(dt);
    moveCart(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (sparkT > 0) sparkT -= dt;
    if (bellT > 0) bellT -= dt;
    if (faceT > 0) { faceT -= dt; if (faceT <= 0) faceArt = FACE_N; }
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(VPX + X, NEAR_Y - 40, { text: null, shake: 12 });
          if (misses >= MAX_MISS) finish(false);
          else if (cueIdx >= cues.length && songT >= NBARS * BAR - 0.05) finish(true);
        } else {
          game.fx.shake(6, 0.15);
        }
      }
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 1) finish(misses < MAX_MISS);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center', font: FONT });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: FONT });
  }
  var NOISE = [];
  for (var nI = 0; nI < 220; nI++) NOISE.push([(nI * 397) % 1080, (nI * 761) % 1920, 2 + (nI % 3)]);

  function drawTunnel() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.3, C.bg1], [0.62, C.rockD], [1, C.bg0]]);
    // 岩肌(1枚絵: 段ごとの帯で陰影)
    for (var y = 230; y < NEAR_Y + 40; y += 16) {
      var s = (y - VPY) / (NEAR_Y - VPY);
      var col = (Math.floor(y / 16) % 3 === 0) ? C.rock : C.rockD;
      if (y < VPY) {
        game.draw.rect(0, y, W, 16, col, 0.35);
      } else {
        game.draw.rect(0, y, VPX - 700 * s, 16, col, 0.55);
        game.draw.rect(VPX + 700 * s, y, W, 16, col, 0.55);
      }
    }
    // 坑道の奥(暗い口)と出口の光(終盤に大きくなる)
    var endGlow = running ? Math.max(0, Math.min(1, (songT - (NBARS - 2) * BAR) / (2 * BAR))) : 0;
    for (var e = 0; e < 4; e++) game.draw.circle(VPX, VPY - 10, 120 - e * 26, C.bg0, 0.6);
    if (endGlow > 0) for (var g = 0; g < 3; g++) game.draw.circle(VPX, VPY - 10, (40 + g * 40) * (0.4 + endGlow), C.lamp, 0.25 * endGlow);
    // 床(砂利): 奥ほど細い横帯
    for (var fy = VPY; fy < H; fy += 8) {
      var fs = (fy - VPY) / (NEAR_Y - VPY), hw = 720 * fs;
      game.draw.rect(VPX - hw, fy, hw * 2, 8, Math.floor(fy / 8) % 2 ? C.gravel : C.rockD);
    }
    // 木枠(静止した1枚絵の柱と梁)。柱の信号灯は光っている側だけ緑
    var frames = [1.18, 0.72, 0.46, 0.31, 0.21, 0.14];
    for (var i = frames.length - 1; i >= 0; i--) {
      var sc = frames[i], fyb = depthY(sc), top = VPY - 430 * sc, half = 640 * sc, pw = Math.max(6, 44 * sc);
      game.draw.rect(VPX - half - pw, top, pw, fyb - top, C.woodD);
      game.draw.rect(VPX - half - pw * 0.6, top, pw * 0.3, fyb - top, C.wood, 0.7);
      game.draw.rect(VPX + half, top, pw, fyb - top, C.woodD);
      game.draw.rect(VPX + half + pw * 0.15, top, pw * 0.3, fyb - top, C.wood, 0.7);
      game.draw.rect(VPX - half - pw, top - pw, half * 2 + pw * 2, pw, C.woodD);
      game.draw.rect(VPX - half - pw, top - pw, half * 2 + pw * 2, pw * 0.3, C.wood, 0.6);
      for (var sd = -1; sd <= 1; sd += 2) {
        var lx = VPX + sd * (half + pw * 0.5), ly = top + (fyb - top) * 0.35, lr = Math.max(5, 26 * sc);
        var on = sd === litSide;
        var nextSoon = cues[cueIdx] && cues[cueIdx].side === sd && cues[cueIdx].t - songT < TELE && cues[cueIdx].t - songT > 0;
        if (nextSoon && Math.floor(t * 12) % 2 === 0) on = true;
        if (on) { game.draw.circle(lx, ly, lr * 3.2, C.sig, 0.14); game.draw.circle(lx, ly, lr * 1.8, C.sig, 0.25); }
        game.draw.circle(lx, ly, lr, on ? C.sig : C.sigD);
        game.draw.circle(lx - lr * 0.3, ly - lr * 0.3, lr * 0.3, C.white, on ? 0.8 : 0.2);
      }
    }
    // 粒状ノイズ(プリレンダの粒)
    var shift = Math.floor(t * 30) % 7;
    for (var n = 0; n < NOISE.length; n++) {
      var p = NOISE[n];
      game.draw.rect((p[0] + shift * 53) % W, (p[1] + shift * 29) % H, p[2], p[2], n % 2 ? C.white : C.ink, 0.07);
    }
  }

  function drawTrack() {
    // 枕木(拍の速さで流れる: 1拍に2本)
    var ph = running ? ((songT % EIGHTH) + EIGHTH) % EIGHTH : (game.time.elapsed % EIGHTH);
    for (var k = 0; k < 16; k++) {
      var d = k * EIGHTH - ph - 0.1;
      var s = depthS(d);
      if (s < 0.08) continue;
      var y = depthY(s), hw = 420 * s, th = Math.max(3, 26 * s);
      game.draw.rect(VPX - hw, y, hw * 2, th, C.woodD);
      game.draw.rect(VPX - hw, y, hw * 2, th * 0.35, C.wood, 0.55);
    }
    // レール(金属の照り: 暗い本体 + 明るい筋)
    var sH = (H - VPY) / (NEAR_Y - VPY), sF = 0.05;
    for (var ln = -1; ln <= 1; ln += 2) {
      for (var r = -1; r <= 1; r += 2) {
        var wx = ln * LANE + r * RAIL;
        var lit = ln === litSide;
        game.draw.line(VPX + wx * sH, H, VPX + wx * sF, depthY(sF), C.steelD, 14);
        game.draw.line(VPX + wx * sH - 3, H, VPX + wx * sF, depthY(sF), lit ? C.white : C.steel, lit ? 5 : 3);
      }
    }
    // 近づく乗り換えの継ぎ目(緑の菱形が手前に届く瞬間が乗り換え)
    for (var i = cueIdx; i < cues.length; i++) {
      var c = cues[i], dd = c.t - songT;
      if (dd > SEEN) break;
      if (dd < -0.2) continue;
      var sc = depthS(dd), cy = depthY(sc), from = -c.side * LANE, to = c.side * LANE;
      var near = dd < TELE, blink = near && Math.floor(game.time.elapsed * 14) % 2 === 0;
      game.draw.line(VPX + from * sc, cy + 30 * sc, VPX + to * sc, cy - 30 * sc, near ? C.sig : C.steel, Math.max(3, 16 * sc));
      var mx = VPX + to * sc, rr = Math.max(8, 54 * sc);
      for (var q = 0; q < 6; q++) {
        var hw2 = rr * (1 - Math.abs(q - 2.5) / 3);
        game.draw.rect(mx - hw2, cy - rr + q * rr / 3, hw2 * 2, rr / 3 + 1, blink ? C.white : C.sig);
      }
      if (near) game.draw.circle(mx, cy, rr * 2.2, C.sig, 0.18);
    }
  }

  function drawCart() {
    var white = stopT > 0;
    var big = white ? 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.25 : 1;
    var x = VPX + X, y = NEAR_Y - 70 + (beatPulse > 0.7 ? 6 : 0);
    // 接地影 + ヘッドランプの光
    game.draw.rect(x - 170, NEAR_Y + 34, 340, 22, C.ink, 0.5);
    game.draw.circle(x, y - 260, 120, C.lamp, 0.05);
    var wob = Math.floor(game.time.elapsed * 10) % 2;
    game.draw.sprite(DRIVER, PAL, x + (targetX - X) * 0.04, y - 140, 13 * big, { anchor: 'center' });
    game.draw.sprite(wob ? CART : CART_B, white ? { o: '#ffffff', O: '#ffffff', r: '#ffffff', s: '#ffffff', d: '#ffffff', g: '#ffffff', w: '#ffffff' } : PAL, x, y, 16 * big, { anchor: 'center' });
    if (sparkT > 0 || (zone === 0 && running && fingerOn)) {
      var n = sparkT > 0 ? 10 : 3;
      for (var i = 0; i < n; i++) {
        var a = game.random(0, Math.PI), r = game.random(20, 90);
        game.draw.rect(x + (i % 2 ? 90 : -90) + Math.cos(a) * r * (i % 2 ? 1 : -1), y + 60 - Math.sin(a) * r, 6, 6, i % 3 ? C.lamp : C.white);
      }
    }
    var next = cues[cueIdx];
    if (running && !over && next && !next.res && zone !== next.side) {
      var t = next.t - songT;
      if (t >= 0.05 && t <= 0.19) {
        var bx = VPX + next.side * LANE, by = NEAR_Y + 132;
        game.draw.line(bx - next.side * 31, by, bx + next.side * 31, by, '#ffe19d', 9);
        game.draw.line(bx + next.side * 31, by, bx + next.side * 8, by - 21, '#ffe19d', 9);
        game.draw.line(bx + next.side * 31, by, bx + next.side * 8, by + 21, '#ffe19d', 9);
      }
    }
    if (judgeT > 0) txt(judgeW, x, y - 260, 62, judgeC);
  }

  function drawHud(play) {
    game.draw.gradient(0, 230, [[0, '#15171c'], [1, C.bg0]]);
    game.draw.rect(0, 224, W, 4, C.steel);
    game.draw.rect(0, 228, W, 2, C.white, 0.4);
    if (!play) return;
    txt('SCORE ' + score, 40, 56, 44, C.white, 'left');
    txt('BEST ' + prevBest, 40, 110, 28, C.lamp, 'left');
    // 運転手の顔(モニター枠)
    game.draw.rect(W - 176, 20, 156, 156, C.steelD);
    game.draw.rect(W - 170, 26, 144, 144, C.bg0);
    game.draw.sprite(faceArt, FACE_PAL, W - 98, 98, 11, { anchor: 'center' });
    // 残りのブレーキ余裕(ランプ)
    for (var i = 0; i < MAX_MISS; i++) game.draw.circle(W - 230 - i * 50, 60, 16, i < MAX_MISS - misses ? C.lamp : C.steelD);
    txt(swapped + ' / ' + cues.length, W - 300, 116, 32, C.sig);
    // 小節の目盛り(拍の頭は大きな点、次の乗り換えの位置に向きの矢印)
    var bar = running ? Math.max(0, Math.floor(songT / BAR)) : 0;
    var pos = running && songT >= 0 ? Math.floor((songT % BAR) / EIGHTH) : -1;
    var pat = BARS[Math.min(NBARS - 1, bar)];
    for (var s = 0; s < 8; s++) {
      var x = 120 + s * 92, y = 186, on = pos === s;
      game.draw.circle(x, y, s % 2 === 0 ? 14 : 7, on ? C.white : C.steelD);
      if (pat && pat.indexOf(s) >= 0) {
        var ci = -1;
        for (var j = 0; j < cues.length; j++) if (cues[j].bar === bar && cues[j].slot === s) ci = j;
        var c = cues[ci];
        var col = !c ? C.sig : c.res === 'p' ? C.lamp : c.res === 'g' ? C.sig : c.res ? C.red : C.white;
        txt(c && c.side < 0 ? '◄' : '►', x, y - 34, 30, col);
      }
    }
  }

  function drawScene() {
    drawTunnel();
    drawTrack();
    drawCart();
    if (bellT > 0) game.draw.circle(VPX, VPY - 230, 40 + bellT * 80, C.lamp, bellT);
  }

  // ---- ATTRACT: 指が左右へ移るとトロッコがついて行き、継ぎ目の瞬間に乗り換える。5回目は早く寄せすぎて火花 ----
  var demo = { t: 0, x: VPX - LANE, y: H * 0.88, press: true };
  var DEMO_EARLY = 4;
  function demoHandX(t) {
    var x = -LANE;
    for (var i = 0; i < cues.length; i++) {
      var c = cues[i], start = c.t - (i === DEMO_EARLY ? 0.55 : 0.16), from = -c.side * LANE, to = c.side * LANE;
      if (t >= start + 0.08) { x = to; continue; }
      if (t > start) x = from + (to - from) * (t - start) / 0.08;
      break;
    }
    return x;
  }
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > 4 * BAR + 0.6) initGame(true);
    var hx = demoHandX(songT);
    targetX = hx;
    fingerOn = true;
    tickWorld(dt);
    demo.x = VPX + hx; demo.y = H * 0.88;
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    fingerOn = true;
    targetX = Math.max(-REACH, Math.min(REACH, x - VPX));
    game.audio.tone(x < VPX ? 'D5' : 'E5', 0.03, { wave: 'square', volume: 0.035 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var nx = Math.max(-REACH, Math.min(REACH, x - VPX));
    if ((nx < -ZONE) !== (targetX < -ZONE) || (nx > ZONE) !== (targetX > ZONE)) game.audio.tone(nx < 0 ? 360 : 510, 0.06, { wave: 'triangle', volume: 0.10, slide: 60 });
    targetX = nx;
  });
  game.onRelease(function () {
    if (state !== S.PLAYING) return;
    if (fingerOn) game.audio.tone('G3', 0.04, { wave: 'triangle', volume: 0.03 });
    fingerOn = false;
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
      txt(TITLE, W / 2, H * 0.04 + Math.sin(t * 3) * 4, 88, C.lamp);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, H * 0.086, 36, C.sig);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 50, C.lamp);
      else txt('INSERT COIN', W / 2, H * 0.965, 46, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 880, C.bg0, 0.9);
      game.draw.rect(70, 300, W - 140, 10, won ? C.sig : C.red);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 96, won ? C.sig : C.red);
      txt('SCORE ' + score, W / 2, 540, 62, C.white);
      txt(swapped + ' / ' + cues.length, W / 2, 640, 66, C.sig);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 34, C.white);
      txt('COMBO ' + maxCombo, W / 2, 820, 46, C.lamp);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.lamp);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.lamp);
      if (!won) {
        var left = 0;
        for (var i = 0; i < cues.length; i++) if (!cues[i].res) left++;
        txt('あと' + Math.max(1, left) + '回', W / 2, 1020, 56, C.red);
      }
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1110, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, swapped: swapped, total: cues.length, perfect: perfects, good: goods, miss: misses, early: earlies, late: lates, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 110, C.lamp);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.4, 100, won ? C.sig : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
