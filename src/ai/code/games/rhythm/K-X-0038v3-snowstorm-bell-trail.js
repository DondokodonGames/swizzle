// K-X-0038v3-snowstorm-bell-trail.js
// 吹雪の鈴みち — 頂上の小屋へ渦を巻いて登る細い山道を、一歩先で拍ごとに鳴る救助犬の鈴を追って、はみ出さずに指で辿る。風に鈴がかき消される小節も同じ歩みで進む
// 操作: スコア欄より下を押さえて指を動かすと、その動いた分だけガイドが歩く(どこから押してもよく、離して押し直せば続きから)。救助犬は1歩先を歩き、拍の頭ごとに鈴を鳴らして次の足あとへ跳ぶ。拍の頭の瞬間にガイドが犬の直前の足あと(1歩うしろ)に来ていればPERFECT、少しずれていればGOOD。遅れすぎ・追い越しすぎはMISSで、犬が綱を引いてガイドを足あとへ戻す。道の縁に寄ると縁が赤く光ってザクッと鳴り、はみ出すと深雪に膝まで埋まってMISS(道の真ん中へ戻される)。4小節目と6小節目は吹雪で伴奏と鈴と拍の灯が消え、犬も見えなくなる(1拍前に風のうなりと雪の渦で予告)。雪に残る足あとだけを頼りに、数えた拍の速さで進む(その間は得点2倍)
// 終わり: 96BPM・前奏1小節+7小節(32拍・20秒・足あと28か所)を辿って頂上の山小屋に着けばCLEAR(判定点+連続+吹雪の倍点+残りの灯)。MISS5回で吹雪の中に立ち止まってGAME OVER
// @mechanic: guide_path
// @theme: snowstorm_bell_dog_trail_break
// 世界観: 雪嵐の夜の山で、ヘッドランプの山岳ガイドが、1歩先を行く救助犬の首の鈴が拍ごとに鳴る方へ、山頂を渦巻いて登る細い道をはみ出さずに辿り、風に鈴がかき消される間も同じ歩みを保って頂上の山小屋に着く
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・辿れた足あとの数・PERFECT/GOOD/MISS数・吹雪の中で合わせた数・最大連続
// スタイル: TOON SHADE
// @art-direction: stone
var STYLE = { bg: ['#0a1230', '#1c2a58'], main: ['#e8f0ff', '#8aa0d0', '#d83a3a'], accent: ['#ffd23a', '#ff6a3a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: 先に一回り大きい黒で縁取り、内側を明・暗の2色だけで塗る。中間調を作らない
  var C = {
    night0: STYLE.bg[0], night1: STYLE.bg[1], snowL: STYLE.main[0], snowD: STYLE.main[1], red: STYLE.main[2],
    gold: STYLE.accent[0], warn: STYLE.accent[1], ink: '#05060c', white: '#ffffff', good: '#8af0b0',
    slopeL: '#34407a', slopeD: '#232c5a', rockL: '#5a6080', rockD: '#363a58', dim: '#2a3050'
  };

  var GAME_TITLE = 'BELL TRAIL';
  var BPM = 96;
  var SPB = 60 / BPM;               // 0.625秒
  var READY_T = 0.8;
  var FIRST = 4;                    // 前奏1小節
  var NSTEP = 28;                   // 足あと28か所 = 7小節
  var TIME_LIMIT = 20;              // 32拍 = 20秒
  var LEAD = 0.06;
  var PERFECT_T = 0.14, GOOD_T = 0.3; // 拍の頭でのずれ(歩みの速さで秒に換算)
  var LIVES = 5;
  var BREAK_BARS = { 4: true, 6: true };
  var HIT_STOP = 0.35;

  // 画面配置: 山頂(画面中央)を渦巻いて登る道
  var CX = W * 0.5;
  var PCX = CX, PCY = Math.round(H * 0.43);
  var R0 = 470, R1 = 120, TURNS = 1.55;
  var TH0 = Math.PI * 0.5;
  var PAD_Y = Math.round(H * 0.86);
  var LAMP_R = 250;

  // 道のポリライン(弧長つき)
  var PX = [], PY = [], CUM = [];
  (function () {
    var n = 720, cum = 0;
    for (var i = 0; i <= n; i++) {
      var u = i / n;
      var th = TH0 - u * TURNS * Math.PI * 2;
      var r = R0 + (R1 - R0) * u;
      var x = PCX + Math.cos(th) * r, y = PCY + Math.sin(th) * r * 1.12;
      if (i > 0) cum += Math.sqrt((x - PX[i - 1]) * (x - PX[i - 1]) + (y - PY[i - 1]) * (y - PY[i - 1]));
      PX.push(x); PY.push(y); CUM.push(cum);
    }
  })();
  var PLEN = CUM[CUM.length - 1];
  var S_START = 30;
  var STEP = (PLEN - 90) / NSTEP;
  function halfW(s) { return 66 - 24 * Math.min(1, s / PLEN); }
  function idxAt(s) {
    var lo = 0, hi = CUM.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (CUM[m] < s) lo = m; else hi = m; }
    return lo;
  }
  function pointAt(s) {
    s = Math.max(0, Math.min(PLEN, s));
    var i = idxAt(s), j = Math.min(CUM.length - 1, i + 1);
    var seg = CUM[j] - CUM[i] || 1, f = (s - CUM[i]) / seg;
    var dx = PX[j] - PX[i], dy = PY[j] - PY[i], dl = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: PX[i] + dx * f, y: PY[i] + dy * f, nx: -dy / dl, ny: dx / dl };
  }
  function stepS(k) { return S_START + k * STEP; }

  // ── スプライト(黒縁 k + 明暗2色) ──────────────────────
  var GUIDE_A = [
    '...kkkkkk...',
    '..kyykkyyk..',
    '..kRRRRRRk..',
    '.kRsssssrRk.',
    '.krskssksrk.',
    '.kRsssssrRk.',
    'kkkRRRRRRkkk',
    'kRRRRRRrrrrk',
    'kRRRRRRrrrrk',
    '.kRRRRRrrrk.',
    '..kbbkkbbk..',
    '..kbbk.kbbk.',
    '..kkk...kkk.'
  ];
  var GUIDE_B = GUIDE_A.slice(0, 10).concat(['..kbbkkbbk..', '.kbbk.kbbk..', '.kkk...kkk..']);
  var GUIDE_SINK = [
    '............',
    '...kkkkkk...',
    '..kyykkyyk..',
    '..kRRRRRRk..',
    '.kRskssksRk.',
    '.kRsssoosRk.',
    'kkkRRRRRRkkk',
    'kRRRRRRrrrrk',
    'wwwwwwwwwwww',
    'wWWwwWwwWWww',
    'wwwwwwwwwwww',
    '............',
    '............'
  ];
  var GUIDE_CHEER = [
    's..kkkkkk..s',
    'k.kyykkyyk.k',
    'kRkRRRRRRkRk',
    '.kRsssssrRk.',
    '.krskssksrk.',
    '.kRssmmsrRk.',
    '.kkRRRRRRkk.',
    '.kRRRRRrrrk.',
    '.kRRRRRrrrk.',
    '.kRRRRRrrrk.',
    '..kbbkkbbk..',
    '..kbbk.kbbk.',
    '..kkk...kkk.'
  ];
  var GPAL = { k: C.ink, y: C.gold, R: '#ff5a4a', r: '#b02a2a', s: '#f4c8a0', b: '#3a3a5a', w: C.snowL, W: C.snowD, o: '#5a2020', m: '#c84a4a' };
  var WHITE = { k: '#fff', y: '#fff', R: '#fff', r: '#fff', s: '#fff', b: '#fff', w: '#fff', W: '#fff', o: '#fff', m: '#fff', B: '#fff', D: '#fff', e: '#fff', g: '#fff' };
  var DOG_A = [
    '.kk......kk.',
    'kBBk....kBDk',
    'kBBkkkkkkBDk',
    '.kBwwwwwwDk.',
    '.kweewweewk.',
    '.kwwwkkwwwk.',
    '..kwwkkwwk..',
    '..kkggggkk..',
    '.kBBkggkBDk.',
    '.kBBBBBBDDk.',
    '.kk.kk.kk.k.'
  ];
  var DOG_B = DOG_A.slice(0, 9).concat(['.kBBBBBBDDk.', 'k.kk.kk.kk..']);
  var DPAL = { k: C.ink, B: '#c87a3a', D: '#8a4a1a', w: '#fff4e4', e: C.ink, g: C.gold };
  var HUT = [
    '.....kkkkkk.....',
    '....kwwwwwwk....',
    '...kwwwwwwwwk...',
    '..kwwwwwwwwwwk..',
    '.kkkkkkkkkkkkkk.',
    '.kRRRRRRRRrrrrk.',
    '.kRkkkRRRRkkkrk.',
    '.kRkyykRRRkyykk.',
    '.kRkyykRRRkyyrk.',
    '.kRkkkRRkkkkrrk.',
    '.kRRRRRkbbkrrrk.',
    '.kkkkkkkbbkkkkk.'
  ];
  var HPAL = { k: C.ink, w: C.snowL, R: '#a85a2a', r: '#6a3414', y: C.gold, b: '#3a2010' };
  var FLAME = ['..k..', '.kyk.', 'kyoyk', 'kyook', '.kkk.'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var run = null;
  var resultT = 0;

  function newRun(isDemo) {
    var p0 = pointAt(stepS(0));
    return {
      demo: isDemo, endB: isDemo ? FIRST + 9 : FIRST + NSTEP,
      clock: isDemo ? 2 * SPB : -READY_T, realT: 0, cueB: isDemo ? 1 : -1, lastBeat: isDemo ? 1 : -1,
      gx: p0.x, gy: p0.y, gi: idxAt(stepS(0)), gs: stepS(0), lat: 0, judged: 0, dogK: 1, dogHop: 0,
      score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0, inBreak: 0,
      hitStop: 0, flash: 0, sink: 0, pendingBad: null, beatPulse: 0, ring: 0, edgeCD: 0, offCD: 0, gust: 0,
      over: false, won: false, outroT: 0, ended: false, prevBest: game.best || 0, cheer: 0, milestone: false,
      walkT: 0, snapTo: -1, prints: []
    };
  }

  function sfx(f, d, o) { if (!run.demo) game.audio.tone(f, d, o); }
  function barOf(b) { return Math.floor(b / 4); }
  function isBreak(b) { return !!BREAK_BARS[barOf(b)]; }

  // ── 伴奏(オリジナル): 山歩きの4拍子。吹雪の小節は何も鳴らさない ──
  var MEL = [
    ['G4', 'B4', 'D5', 'B4'], ['C5', 'E5', 'D5', 'B4'], ['A4', 'C5', 'B4', 'G4'], ['A4', 'D5', 'C5', 'A4'],
    ['G4', 'D5', 'B4', 'G4'], ['E4', 'G4', 'C5', 'E5'], ['D5', 'C5', 'B4', 'A4'], ['G4', 'B4', 'G4', 'D4']
  ];
  var BASS = ['G2', 'C3', 'D3', 'D3', 'G2', 'C3', 'D3', 'G2'];
  function cueAudio() {
    for (var b = run.cueB + 1; b < run.endB; b++) {
      if (run.clock + LEAD < b * SPB) break;
      run.cueB = b;
      if (run.demo || run.over || isBreak(b)) continue;
      var bar = barOf(b);
      var lead = b < FIRST ? 'R' : MEL[bar % 8][b % 4];
      game.audio.melody([[lead, 0.5], [b < FIRST ? 'R' : MEL[bar % 8][(b + 2) % 4], 0.5]], {
        tempo: BPM, wave: 'square', volume: 0.03,
        bass: [[BASS[bar % 8], 0.45], ['R', 0.55]], bassWave: 'triangle', bassVolume: 0.12
      });
      // 首の鈴(拍の頭)
      if (b >= FIRST - 1) game.audio.melody([['E6', 0.12], ['B6', 0.12], ['R', 0.76]], { tempo: BPM, wave: 'sine', volume: 0.07 });
    }
  }

  function onBeat(b) {
    run.beatPulse = 1;
    if (run.over) return;
    var brk = isBreak(b);
    if (!brk) run.ring = 1;
    // 吹雪の予告(1拍前): 風のうなり + 雪の渦
    if (!brk && isBreak(b + 1)) {
      run.gust = SPB * 1.4;
      sfx(140, 0.6, { wave: 'sawtooth', volume: 0.05, slide: 260 });
      // 吹雪の小節ぶんの足あとは先にまとめて雪に残る(いつ踏むかは自分で数える)
      for (var j = 1; j <= 5; j++) if (b + j - FIRST <= NSTEP) run.prints.push(b + j - FIRST);
    }
    if (b === 20 && !run.demo && !run.milestone) {
      run.milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup('NICE', CX, PCY - 520, { color: C.gold, size: 84 });
    }
    // 犬は拍の頭で次の足あとへ跳ぶ
    var k = b - FIRST;
    if (k >= 0) {
      run.dogK = Math.min(NSTEP + 1, k + 1);
      run.dogHop = 0.2;
      if (k >= 1 && k <= NSTEP) judgeStep(k, brk);
      if (!brk && k + 1 <= NSTEP) run.prints.push(k + 1);
    }
  }

  // ── 判定(本番の指もATTRACTのゴーストも同じ関数) ──────────
  function judgeStep(k, brk) {
    if (run.over || run.hitStop > 0) return;
    run.judged = k;
    var errT = (run.gs - stepS(k)) / (STEP / SPB);
    var p = pointAt(stepS(k));
    if (Math.abs(errT) <= GOOD_T) {
      var grade = Math.abs(errT) <= PERFECT_T ? 1 : 2;
      run.combo++; run.maxCombo = Math.max(run.maxCombo, run.combo);
      if (grade === 1) run.perfect++; else run.good++;
      if (brk) run.inBreak++;
      var gain = ((grade === 1 ? 100 : 60) + Math.min(8, run.combo) * 10) * (brk ? 2 : 1);
      run.score += gain;
      sfx(brk ? 520 : 660, 0.05, { wave: 'triangle', volume: 0.06 });
      game.feedback.good(p.x, p.y - 110, {
        text: grade === 1 ? 'PERFECT' : 'GOOD', color: grade === 1 ? C.gold : C.good, size: grade === 1 ? 50 : 42,
        count: grade === 1 ? 10 : 6, volume: run.demo ? 0 : 0.12
      });
      if (!run.demo && brk) game.fx.popup('+' + gain, p.x + 90, p.y - 170, { color: C.snowL, size: 38 });
    } else {
      // 遅れ/追い越し: 犬が綱を引いて足あとへ戻す
      miss(p.x, p.y);
      run.snapTo = stepS(k);
    }
  }

  function miss(x, y) {
    run.miss++; run.combo = 0;
    if (run.hitStop <= 0) run.hitStop = HIT_STOP;
    run.flash = HIT_STOP;
    run.pendingBad = { x: x, y: y - 110 };
    sfx(130, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -40 });
  }

  function flushBad() {
    if (!run.pendingBad) return;
    var pb = run.pendingBad;
    run.pendingBad = null;
    game.feedback.bad(pb.x, pb.y, { text: 'MISS', color: C.red, flashColor: C.snowD, shake: run.demo ? 3 : 10, volume: run.demo ? 0 : 0.45 });
    if (run.snapTo >= 0) { placeOnPath(run.snapTo, 0); run.snapTo = -1; }
    if (!run.demo && run.miss >= LIVES) finishRun(false);
  }

  function placeOnPath(s, lat) {
    var p = pointAt(s);
    run.gx = p.x + p.nx * lat; run.gy = p.y + p.ny * lat;
    run.gi = idxAt(s); run.gs = s; run.lat = lat;
  }

  // ガイドを動かす(指の移動量 / ゴースト)。近くの道の点を探して弧長と横ずれを更新する
  function moveGuide(dx, dy) {
    if (run.over || run.hitStop > 0 || run.sink > 0) return 'none';
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > 90) { dx *= 90 / len; dy *= 90 / len; }
    run.gx += dx; run.gy += dy;
    var best = run.gi, bd = 1e9;
    var lo = Math.max(0, run.gi - 50), hi = Math.min(PX.length - 1, run.gi + 50);
    for (var i = lo; i <= hi; i++) {
      var ex = PX[i] - run.gx, ey = PY[i] - run.gy, d = ex * ex + ey * ey;
      if (d < bd) { bd = d; best = i; }
    }
    run.gi = best; run.gs = CUM[best]; run.lat = Math.sqrt(bd);
    if (len > 2) run.walkT += len;
    var hw = halfW(run.gs);
    if (run.lat > hw + 10 && run.offCD <= 0) {
      // 深雪に踏み込んだ: 膝まで埋まって道の真ん中へ戻る
      run.offCD = 0.8; run.sink = 0.6;
      miss(run.gx, run.gy);
      run.snapTo = run.gs;
      return 'off';
    }
    if (run.lat > hw * 0.72 && run.edgeCD <= 0) {
      run.edgeCD = 0.3;
      return 'edge';
    }
    return 'step';
  }

  function stepRun(dt) {
    run.clock += dt;
    cueAudio();
    var bi = Math.floor(run.clock / SPB);
    while (run.lastBeat < bi && run.lastBeat < run.endB) {
      run.lastBeat++;
      onBeat(run.lastBeat);
      if (run.hitStop > 0) break;
    }
    if (run.over) return;
    if (run.clock >= run.endB * SPB + 0.15 && !run.demo) finishRun(run.miss < LIVES);
  }

  function finishRun(ok) {
    if (run.over) return;
    run.over = true; run.won = ok; run.outroT = 2.0;
    if (run.demo) return;
    game.audio.stopBgm();
    if (ok) {
      run.score += (LIVES - run.miss) * 100 + 300;
      run.cheer = 2.0;
      for (var i = 0; i < 6; i++) game.fx.burst(PCX - 300 + i * 120, PCY - 60 + (i % 2) * 80, { color: i % 2 ? C.gold : C.warn, count: 16, speed: 380 });
      game.fx.flash(C.gold, 0.22);
      game.audio.play('se_success', 0.55);
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function walked() { return run.perfect + run.good; }

  function endGame() {
    var stats = { score: run.score, steps: walked(), perfect: run.perfect, good: run.good, miss: run.miss, inBreak: run.inBreak, maxCombo: run.maxCombo };
    if (run.won) game.end.success(run.score, stats); else game.end.failure(stats);
  }

  // ── 入力: どこからでも押さえて、動いた分だけ歩く ─────────────
  var finger = { on: false, id: null, x: 0, y: 0 };
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; run = newRun(false); finger.on = false; return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; run = newRun(true); demo.t = 0; return; }
  });
  game.onPress(function (x, y, id) {
    if (state !== S.PLAYING || y < 230 || finger.on) return;
    finger.id = id;
    finger.on = true; finger.x = x; finger.y = y;
    game.audio.tone(330, 0.03, { wave: 'triangle', volume: 0.04 });
  });
  game.onMove(function (x, y, id) {
    if (state !== S.PLAYING || !finger.on || id !== finger.id) return;
    var dx = x - finger.x, dy = y - finger.y;
    finger.x = x; finger.y = y;
    if (run.clock < 0) return;
    var r = moveGuide(dx, dy);
    if (r === 'edge') game.audio.tone(180, 0.06, { wave: 'square', volume: 0.05 });
    else if (r === 'step' && run.walkT > 70) { run.walkT = 0; game.audio.tone(142, 0.035, { wave: 'triangle', volume: 0.032, slide: -55 }); }
  });
  game.onRelease(function (x, y, id) {
    if (state !== S.PLAYING || !finger.on || id !== finger.id) return;
    finger.on = false;
    game.audio.tone(260, 0.03, { wave: 'triangle', volume: 0.03 });
  });

  // ── 描画 ─────────────────────────────────────────
  function label(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  function drawMountain() {
    game.draw.gradient(230, PAD_Y - 170, [[0, C.night0], [1, C.night1]]);
    // Broken ridgelines and snow beds define the terrain outside the lamp beam.
    for (var i = 0; i < 60; i++) {
      var x = i * 18, rise = Math.abs(x - PCX) * 0.54;
      var ridge = PCY - 436 + rise + Math.sin(i * 0.83) * 34 + Math.cos(i * 0.31) * 53;
      var bank = PCY + 370 + Math.sin(i * 0.54) * 80;
      game.draw.rect(x, ridge, 18, bank - ridge, C.slopeD);
      game.draw.rect(x, ridge + 17, 18, 38 + (i * 17) % 72, '#46547e');
      game.draw.rect(x, ridge + 23, 18, 18, '#667ba1');
    }
    for (var k = 0; k < 16; k++) {
      var a = k * 0.63 + 0.3, rr = 250 + (k % 5) * 65;
      var rx = PCX + Math.cos(a) * rr, ry = PCY + Math.sin(a) * rr;
      if (ry < 250 || ry > PAD_Y - 200) continue;
      game.draw.line(rx - 27, ry + 15, rx + 20, ry + 15, C.ink, 35);
      game.draw.line(rx - 29, ry + 9, rx + 10, ry - 11, C.rockL, 19);
      game.draw.line(rx - 20, ry + 1, rx + 3, ry - 12, C.snowD, 7);
    }
  }

  function drawPath() {
    var hwEdge = run.lat > halfW(run.gs) * 0.72;
    // 黒い縁取り → 暗い雪 → ランプの届く所だけ明るい雪
    for (var i = 0; i < PX.length; i += 4) {
      game.draw.circle(PX[i], PY[i], halfW(CUM[i]) + 7, C.ink);
    }
    for (var j = 0; j < PX.length; j += 4) {
      game.draw.circle(PX[j], PY[j], halfW(CUM[j]), '#4a5888');
    }
    for (var q = Math.max(0, run.gi - 90); q < Math.min(PX.length, run.gi + 90); q += 3) {
      var dx = PX[q] - run.gx, dy = PY[q] - run.gy;
      if (dx * dx + dy * dy > LAMP_R * LAMP_R) continue;
      var hw = halfW(CUM[q]);
      if (hwEdge) game.draw.circle(PX[q], PY[q], hw + 7, C.warn, 0.7);
      game.draw.circle(PX[q], PY[q], hw, C.snowD);
      game.draw.circle(PX[q] - 6, PY[q] - 6, hw * 0.7, C.snowL);
    }
  }

  function drawPrints() {
    var brk = inBreakNow();
    var visible = {};
    for (var f = 0; f < run.prints.length; f++) {
      var k = run.prints[f];
      if (k <= run.judged - 2 || visible[k]) continue;
      visible[k] = true;
      var p = pointAt(stepS(k));
      var color = brk ? '#202d48' : C.ink;
      for (var paw = -1; paw <= 1; paw += 2) {
        var x = p.x + paw * 11, y = p.y - paw * 5;
        game.draw.circle(x, y, 8, color, 0.85);
        game.draw.circle(x - 6, y - 9, 3, color, 0.85);
        game.draw.circle(x + 2, y - 11, 3, color, 0.85);
      }
    }
  }

  function inBreakNow() { return run.lastBeat >= 0 && isBreak(run.lastBeat) && !run.over; }

  function drawHutAndDog() {
    var t = game.time.elapsed;
    var hp = pointAt(PLEN);
    game.draw.circle(hp.x, hp.y - 30, 120, C.gold, 0.08 + run.beatPulse * 0.05);
    game.draw.sprite(HUT, HPAL, hp.x, hp.y - 40, 9, { anchor: 'center' });
    if (!inBreakNow()) {
      for (var plume = 0; plume < 4; plume++) {
        var age = (t * 0.9 + plume / 4) % 1;
        game.draw.circle(hp.x + 31 + age * 82, hp.y - 92 - age * 40, 5 + age * 18, C.snowL, 0.30 * (1 - age));
      }
    }
    if (inBreakNow()) return;
    // 救助犬(1歩先)。拍の頭で次の足あとへ跳ぶ
    var k = run.dogK;
    var to = pointAt(Math.min(PLEN, stepS(k)));
    var from = pointAt(Math.min(PLEN, stepS(Math.max(0, k - 1))));
    var u = run.dogHop > 0 ? 1 - run.dogHop / 0.2 : 1;
    var dx = from.x + (to.x - from.x) * u, dy = from.y + (to.y - from.y) * u - Math.sin(u * Math.PI) * 30;
    game.draw.sprite(Math.floor(t * 6) % 2 ? DOG_A : DOG_B, DPAL, dx, dy - 30, 7, { anchor: 'center', flipX: to.x < from.x });
    // 鈴の見える残響(鳴った瞬間にきらめく輪)
    if (run.ring > 0) {
      game.draw.circle(dx, dy - 10, 20 + (1 - run.ring) * 90, C.gold, 0.4 * run.ring);
      game.draw.circle(dx, dy - 10, 12, C.white, 0.8 * run.ring);
    }
  }

  function drawGuide() {
    var t = game.time.elapsed;
    // ヘッドランプの明かり
    game.draw.circle(run.gx, run.gy, LAMP_R, C.gold, 0.06);
    game.draw.circle(run.gx, run.gy, LAMP_R * 0.6, C.gold, 0.06);
    var spr = run.cheer > 0 ? GUIDE_CHEER : run.sink > 0 ? GUIDE_SINK : (Math.floor(run.gs / 40) % 2 ? GUIDE_A : GUIDE_B);
    var px = run.flash > 0 ? 10 : 8;
    var bob = run.cheer > 0 ? Math.abs(Math.sin(t * 9)) * 20 : 0;
    game.draw.sprite(spr, run.flash > 0 ? WHITE : GPAL, run.gx, run.gy - 36 - bob, px, { anchor: 'center' });
    // 綱(ガイドと犬をつなぐ)
    if (!inBreakNow() && !run.over) {
      var d = pointAt(Math.min(PLEN, stepS(run.dogK)));
      game.draw.line(run.gx + 20, run.gy - 30, d.x, d.y - 30, '#8a6a3a', 3);
    }
  }

  function drawSnow() {
    var t = game.time.elapsed;
    var brk = inBreakNow();
    var n = brk ? 110 : 60;
    for (var i = 0; i < n; i++) {
      var x = ((i * 173 + t * (380 + (i % 5) * 70)) % (W + 120)) - 60;
      var y = 230 + ((i * 251 + t * (260 + (i % 4) * 40)) % (PAD_Y - 400));
      game.draw.rect(x, y, brk ? 18 : 10, 6, C.snowL, brk ? 0.75 : 0.5);
    }
    if (brk) game.draw.rect(0, 230, W, PAD_Y - 400, '#c8d4f0', 0.18);
    if (run.gust > 0) {
      var a = run.gust / (SPB * 1.4);
      for (var k = 0; k < 6; k++) {
        var ang = t * 6 + k;
        game.draw.circle(run.gx + Math.cos(ang) * (90 + k * 20), run.gy + Math.sin(ang) * (60 + k * 14), 12, C.snowL, 0.5 * a);
      }
    }
  }

  function drawPad() {
    var y0 = PAD_Y - 170;
    game.draw.rect(0, y0, W, H - y0, '#192b48');
    game.draw.rect(0, y0, W, 7, C.snowD);
    for (var k = 0; k < 9; k++) {
      var x = k * 131, y = H - 45 + (k % 2) * 30;
      game.draw.circle(x, y, 90, '#34486e');
      game.draw.circle(x + 10, y + 22, 72, '#48628d');
    }
    if (!run.over) {
      var text = inBreakNow() ? '足あとを頼りに 同じ拍で進む' : run.gust > 0 ? '吹雪が来る · 拍を覚える' : '指を動かし 鈴に合わせて足あとへ';
      label(text, CX, PAD_Y - 50, 42, C.snowL);
    }
    if (finger.on && state === S.PLAYING) game.draw.circle(finger.x, finger.y, 60, C.gold, 0.25);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, C.ink);
    game.draw.rect(0, 222, W, 8, C.snowD);
    label('SCORE ' + run.score, 40, 84, 46, C.snowL, 'left');
    if (run.combo >= 2) label('x' + run.combo, 40, 150, 40, C.gold, 'left');
    for (var i = 0; i < LIVES; i++) {
      var on = i < LIVES - run.miss;
      game.draw.sprite(FLAME, { k: C.ink, y: on ? C.gold : '#2a2a3a', o: on ? C.warn : '#1a1a2a' }, W - 60 - i * 60, 62, 9, { anchor: 'center' });
    }
    // 拍の灯(4つ)。吹雪の小節は消える
    var dark = inBreakNow();
    var cur = run.lastBeat >= 0 ? run.lastBeat % 4 : -1;
    for (var b = 0; b < 4; b++) {
      var lit = b === cur && !dark;
      game.draw.circle(CX - 135 + b * 90 + 120, 160, 30, C.ink);
      game.draw.circle(CX - 135 + b * 90 + 120, 160, 24, lit ? (b === 0 ? C.warn : C.gold) : C.dim);
    }
    var progress = Math.max(0, Math.min(1, run.gs / PLEN));
    game.draw.rect(40, 206, (W - 80) * progress, 8, C.gold, 0.8);
  }

  function drawResult(showTap) {
    var y0 = H * 0.24, hh = H * 0.44;
    game.draw.rect(56, y0 - 8, W - 112, hh + 16, C.ink);
    game.draw.rect(64, y0, W - 128, hh, C.slopeD);
    label(run.won ? 'CLEAR' : 'GAME OVER', CX, H * 0.3, 96, run.won ? C.gold : C.red);
    label('SCORE ' + run.score, CX, H * 0.37, 60, C.snowL);
    label(walked() + ' / ' + NSTEP, CX, H * 0.425, 64, C.gold);
    label('PERFECT ' + run.perfect + '  GOOD ' + run.good + '  MISS ' + run.miss, CX, H * 0.475, 34, C.snowL);
    label('x2 ' + run.inBreak + '   COMBO ' + run.maxCombo, CX, H * 0.515, 38, C.good);
    if (run.won && run.score > run.prevBest) label('NEW RECORD', CX, H * 0.575, 62, C.gold);
    else label('BEST ' + Math.max(run.prevBest, run.won ? run.score : 0), CX, H * 0.575, 46, C.gold);
    if (!run.won) label('あと' + Math.max(1, NSTEP - run.judged) + '歩!', CX, H * 0.625, 52, C.red);
    if (showTap && Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', CX, H * 0.665, 38, C.snowL);
  }

  function drawScanlines() {
    for (var s = 230; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.1);
  }

  function drawScene() {
    drawMountain();
    drawPath();
    if (!inBreakNow()) drawPrints();
    drawHutAndDog();
    drawGuide();
    drawSnow();
    if (inBreakNow()) drawPrints();
    drawPad();
    drawScanlines();
  }

  // ── ATTRACT: 実ロジックで9歩。6歩目で道の縁を越えて深雪に埋まる例 ──
  var DEMO_CUT = 6;
  var demo = { t: 0, press: false };
  function ghost(dt) {
    demo.press = false;
    if (run.hitStop > 0 || run.over || run.sink > 0 || run.clock < FIRST * SPB - SPB) return;
    var kf = run.clock / SPB - FIRST;           // 理想の歩み(拍の頭で足あとに乗る)
    var s = stepS(Math.max(0, Math.min(NSTEP, kf)));
    var lat = (kf > DEMO_CUT - 0.8 && kf < DEMO_CUT) ? (kf - (DEMO_CUT - 0.8)) * 140 : 0;
    var p = pointAt(s);
    var tx = p.x + p.nx * lat, ty = p.y + p.ny * lat;
    var dx = (tx - run.gx) * Math.min(1, dt * 14), dy = (ty - run.gy) * Math.min(1, dt * 14);
    if (Math.abs(dx) + Math.abs(dy) > 0.3) { moveGuide(dx, dy); demo.press = true; }
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % ((FIRST + 9 - 2) * SPB + 2.0);
    if (cyc < dt || demo.t <= dt) run = newRun(true);
    if (run.hitStop > 0) { run.hitStop -= dt; if (run.hitStop <= 0) flushBad(); return; }
    if (run.clock < run.endB * SPB + 1.0) stepRun(dt);
    ghost(dt);
  }

  function tickFx(dt) {
    run.beatPulse = Math.max(0, run.beatPulse - dt * 4);
    run.ring = Math.max(0, run.ring - dt * 2.5);
    run.flash = Math.max(0, run.flash - dt);
    run.sink = Math.max(0, run.sink - dt);
    run.cheer = Math.max(0, run.cheer - dt);
    run.edgeCD = Math.max(0, run.edgeCD - dt);
    run.offCD = Math.max(0, run.offCD - dt);
    run.gust = Math.max(0, run.gust - dt);
    run.dogHop = Math.max(0, run.dogHop - dt);
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (!run) run = newRun(true);
    tickFx(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(run.gx + 40, run.gy + 70, { press: demo.press, scale: 13 });
      game.draw.rect(0, 0, W, 230, C.ink);
      label(GAME_TITLE, CX + 5, 110 + Math.sin(t * 2.4) * 6, 100, C.red);
      label(GAME_TITLE, CX, 104 + Math.sin(t * 2.4) * 6, 100, C.snowL);
      label('HI-SCORE ' + game.best, CX, 194, 38, C.gold);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', CX, H * 0.93, 50, C.gold);
      else label('TAP TO START', CX, H * 0.93, 44, C.snowL);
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
      var wasReady = run.clock < -0.35;
      stepRun(dt);
      if (wasReady && run.clock >= -0.35) game.audio.play('se_tap', 0.4);
    }

    drawScene();
    drawHud();
    if (run.clock < 0) {
      game.draw.rect(0, H * 0.42, W, 170, C.ink, 0.85);
      label(run.clock < -0.35 ? 'READY?' : 'GO!', CX, H * 0.42 + 118, 110, C.gold);
    }
    if (run.over && run.hitStop <= 0 && run.outroT < 1.2) drawResult(false);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    run = newRun(true);
    demo.t = 0;
  });
})(game);
