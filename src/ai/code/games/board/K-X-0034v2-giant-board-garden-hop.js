// K-X-0034v2-giant-board-garden-hop.js
// 大盤面の庭の駒あそび — 拍ごとに隣のマスへ逃げる光の玉を、駒役の子が下の4つの踏み石で向きを決めて追い、拍の頭でその同じマスへ跳び移る
// 操作: 下の4つの丸い踏み石(上・右・下・左)を押すと、駒役の子がその向きの隣のマスへ1マス跳ぶ(押した瞬間で判定)。光の玉は拍の頭ごとに隣のマスへ跳ぶ。行き先のマスには前の拍のうちに縮む枠と点線が出るので、拍の頭にその向きの踏み石を押して同じマスに着地するとPERFECT/GOOD。向き違い・拍外れ・押し忘れはMISS(子は跳べずに取り残され、玉はその場で1拍待ってくれる)。後半は玉が止まって光る拍(枠が玉自身を囲む)が混ざり、その拍は押さずに待つ(押すとMISS、待てたらNICE)
// 終わり: 112BPM・前奏1小節+7小節(約17秒・跳ぶ拍28)を追い切ってMISS 3回以内ならCLEAR(判定点+連続+最後に玉をつかまえるボーナス)。MISS 4回で玉が庭の外へ逃げてGAME OVER。3小節目から玉が毎回曲がり、5小節目から止まる拍が入る
// @mechanic: chase
// @theme: giant_board_garden_piece_child_chase
// 世界観: 夏祭りの日の芝生の庭に描かれた巨大な盤面で、駒役の帽子をかぶった子が、マスからマスへ逃げていく光の玉を拍に乗って一マスずつ跳んで追いかけ、庭の端まで追い詰めてつかまえる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・追いついた回数・PERFECT/GOOD/NICE/MISS数・最大連続
// スタイル: HYPERCASUAL 3D
// @art-direction: foliage
var STYLE = { bg: ['#f6f8fc', '#dfe7f2'], main: ['#ff7a59', '#ffd23f', '#5bc0be'], accent: ['#2d3142', '#ffffff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HYPERCASUAL 3D: 白〜淡色の背景に単色の丸い塊。真下に柔らかい影(半透明の楕円)。当たり判定(踏み石・マス)は見た目どおり
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1], kid: STYLE.main[0], light: STYLE.main[1], pad: STYLE.main[2],
    ink: STYLE.accent[0], white: STYLE.accent[1],
    sqA: '#fff4e0', sqB: '#cfeedd', slab: '#9fd6bf', slabD: '#7cbca3', shadow: '#2d3142', red: '#ef476f', padD: '#3f9896'
  };

  var TITLE = 'BOARD HOP';
  var BPM = 112;
  var SPB = 60 / BPM, BAR = SPB * 4;
  var NBARS = 8;                  // 前奏1 + 7
  var FIRST = 4, LAST = NBARS * 4 - 1;
  var REST_BEATS = [22, 25, 30];  // 5〜7小節目: 玉が止まる拍
  var TIME_LIMIT = 17;            // 112BPM × 8小節 = 約17.1秒。放置でも READY 0.8 + 17.1 + 余韻 1.6 = 19.5秒
  var PERF_W = 0.065, GOOD_W = 0.13;
  var MAX_MISS = 4;
  var LEAD = 0.06;
  var HIT_STOP = 0.4, OUTRO = 1.6;
  var COLS = 5, ROWS = 6, SQ = 168;
  var BX0 = Math.round((W - COLS * SQ) / 2), BY0 = Math.round(H * 0.165);
  var PAD_CX = 540, PAD_CY = Math.round(H * 0.865), PAD_R = 92, PAD_D = 150;
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];       // 上・右・下・左

  // 伴奏(オリジナル): 表拍に低音と打音、8分の刻み、跳ねない明るい旋律
  var MEL = [
    [['C5', 1], ['E5', 1], ['G5', 1], ['E5', 1]],
    [['F5', 1], ['A5', 1], ['G5', 1], ['E5', 1]],
    [['D5', 1], ['F5', 1], ['A5', 1], ['G5', 1]],
    [['E5', 1], ['G5', 1], ['C6', 1], ['G5', 1]]
  ];
  var BASS = [
    [['C3', 1], ['C3', 1], ['G2', 1], ['G2', 1]],
    [['F2', 1], ['F2', 1], ['C3', 1], ['C3', 1]],
    [['D3', 1], ['D3', 1], ['G2', 1], ['G2', 1]],
    [['C3', 1], ['E3', 1], ['G2', 1], ['C3', 1]]
  ];
  var HAT = [['G6', 0.05], ['R', 0.45], ['D6', 0.04], ['R', 0.46], ['G6', 0.05], ['R', 0.45], ['D6', 0.04], ['R', 0.46],
    ['G6', 0.05], ['R', 0.45], ['D6', 0.04], ['R', 0.46], ['G6', 0.05], ['R', 0.45], ['D6', 0.04], ['R', 0.46]];
  var COUNT = [['C6', 0.25], ['R', 0.75], ['C6', 0.25], ['R', 0.75], ['C6', 0.25], ['R', 0.75], ['G6', 0.25], ['R', 0.75]];

  // ---- スプライト(丸い塊 + 目) ----
  var KID_A = ['....hh....', '...hhhh...', '..hhhhhh..', '.kkkkkkkk.', '.kkkkkkkk.', 'kkwekkwekk', 'kkkkkkkkkk', 'kkkkmmkkkk', '.kkkkkkkk.', '..kkkkkk..'];
  var KID_B = ['....hh....', '...hhhh...', '..hhhhhh..', '..........', '.kkkkkkkk.', 'kkwekkwekk', 'kkkkkkkkkk', 'kkkmmmmkkk', 'kkkkkkkkkk', '.kkkkkkkk.'];
  var KID_OOPS = ['....hh....', '...hhhh...', '..hhhhhh..', '.kkkkkkkk.', '.kkkkkkkk.', 'kkekkkkekk', 'kkkkkkkkkk', 'kkkkmmkkkk', 'kkkkmmkkkk', '..kkkkkk..'];
  var ORB = ['..yyy..', '.yyyyy.', 'yyeyeyy', 'yyyyyyy', '.yyyyy.', '..yyy..'];
  var PAL = { h: '#2d3142', k: '#ff7a59', w: '#ffffff', e: '#2d3142', m: '#c44536', y: '#ffd23f' };
  var PAL_WHITE = { h: '#ffffff', k: '#ffffff', w: '#ffffff', e: '#ffffff', m: '#ffffff', y: '#ffffff' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, running, songT, readyT, schedBar, beatN, beatPulse, decided;
  var plan, kid, light, lastDir, hop, orbHop, padT, padDir, missCool;
  var over, won, outroT, score, perfects, goods, nices, misses, combo, maxCombo, prevBest, milestone, caught;
  var judgeW, judgeC, judgeT, stopT, wobT, trail;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = demoMode; songT = demoMode ? -0.3 : 0; readyT = demoMode ? 0 : 0.8;
    schedBar = 0; beatN = -1; beatPulse = 0; decided = FIRST - 1;
    plan = [];
    kid = { c: 2, r: 4 }; light = { c: 2, r: 4 }; lastDir = 0;
    hop = { t: 1, fc: 2, fr: 4 }; orbHop = { t: 1, fc: 2, fr: 4 };
    padT = 0; padDir = -1; missCool = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; nices = 0; misses = 0; combo = 0; maxCombo = 0;
    prevBest = game.best || 0; milestone = false; caught = 0;
    judgeW = ''; judgeC = C.ink; judgeT = 0; stopT = 0; wobT = 0; trail = [];
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.42; }
  function beatT(n) { return n * SPB; }
  function sqX(c) { return BX0 + c * SQ + SQ / 2; }
  function sqY(r) { return BY0 + r * SQ + SQ / 2; }
  function inBoard(c, r) { return c >= 0 && c < COLS && r >= 0 && r < ROWS; }
  function same(a, b) { return a.c === b.c && a.r === b.r; }

  // ---- 次の拍の行き先を決める(前の拍の判定が閉じた直後) ----
  function decide(n) {
    var p;
    if (!same(kid, light)) {
      p = { kind: 'wait', c: light.c, r: light.r, res: '' };          // 取り残された子を玉が待つ
    } else if (REST_BEATS.indexOf(n) >= 0) {
      p = { kind: 'rest', c: light.c, r: light.r, res: '' };          // 玉が止まって光る拍
    } else {
      var cand = [];
      for (var d = 0; d < 4; d++) {
        var nc = light.c + DIRS[d][0], nr = light.r + DIRS[d][1];
        if (!inBoard(nc, nr)) continue;
        if (n > FIRST && d === (lastDir + 2) % 4) continue;          // すぐ引き返さない
        cand.push(d);
      }
      if (!cand.length) for (var d2 = 0; d2 < 4; d2++) if (inBoard(light.c + DIRS[d2][0], light.r + DIRS[d2][1])) cand.push(d2);
      var stage = n < 12 ? 1 : 2;
      var pick = cand[Math.floor(game.random(0, cand.length)) % cand.length];
      if (stage === 1 && cand.indexOf(lastDir) >= 0 && game.random(0, 1) < 0.65) pick = lastDir;      // 前半はまっすぐ続きやすい
      if (stage === 2 && cand.length > 1 && pick === lastDir) pick = cand[(cand.indexOf(pick) + 1) % cand.length];  // 後半は毎回曲がる
      lastDir = pick;
      p = { kind: 'move', c: light.c + DIRS[pick][0], r: light.r + DIRS[pick][1], dir: pick, res: '' };
    }
    plan[n] = p;
  }

  // ---- 伴奏 ----
  function playBar(b) {
    if (demoMode || over) return;
    game.audio.melody(HAT, { tempo: BPM, wave: 'square', volume: 0.025 });
    if (b === 0) { game.audio.melody(COUNT, { tempo: BPM, wave: 'square', volume: 0.06, bass: BASS[0], bassWave: 'triangle', bassVolume: 0.1 }); return; }
    game.audio.melody(MEL[(b - 1) % MEL.length], { tempo: BPM, wave: 'triangle', volume: 0.08, bass: BASS[(b - 1) % BASS.length], bassWave: 'triangle', bassVolume: 0.12 });
  }

  // ---- 拍クロック(1本・112BPM の表拍) ----
  function onBeat(n) {
    beatPulse = 1;
    if (n > LAST) return;
    var p = plan[n];
    if (p && p.kind === 'move') {
      orbHop = { t: 0, fc: light.c, fr: light.r };
      trail.push({ c: light.c, r: light.r, t: 0.5 });
      light = { c: p.c, r: p.r };
      sfx(p.dir % 2 ? 'E6' : 'G6', 0.05, { wave: 'sine', volume: 0.05 });
    }
  }

  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < NBARS && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    // 行き先は1つ前の拍の判定が閉じた直後に決まる(前奏の最後の拍からは1拍弱前)
    while (decided < LAST && songT >= beatT(decided) + GOOD_W + 0.01 && (decided < FIRST || plan[decided].res)) { decided++; decide(decided); }
    while (beatN + 1 <= NBARS * 4 && songT >= beatT(beatN + 1)) { beatN++; onBeat(beatN); }
    if (over) return;
    for (var n = FIRST; n <= LAST; n++) {
      var p = plan[n];
      if (!p || p.res || songT <= beatT(n) + GOOD_W) continue;
      if (p.kind === 'rest') {
        p.res = 'nice'; nices++; combo++; caught++;
        if (combo > maxCombo) maxCombo = combo;
        score += 40 + Math.min(10, combo) * 5;
        say('NICE', C.pad);
        if (!demoMode) game.audio.tone('C6', 0.08, { wave: 'triangle', volume: 0.07 });
      } else {
        p.res = 'miss';
        failBeat();
      }
    }
    if (!demoMode && songT >= NBARS * BAR - 0.03 && stopT <= 0) finish(misses < MAX_MISS);
  }

  function failBeat() {
    combo = 0; misses++;
    wobT = 0.35;
    say('MISS', C.red);
    if (stopT <= 0) {
      stopT = HIT_STOP;
      sfx(140, 0.3, { wave: 'sawtooth', volume: 0.06, slide: -50 });
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300 + (MAX_MISS - misses) * 100;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(sqX(light.c) + game.random(-200, 200), sqY(light.r) + game.random(-200, 200), { color: i % 2 ? C.light : C.kid, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 踏み石を押す(本番もデモも同じ) ----
  function stepPad(d) {
    padT = 0.16; padDir = d;
    var t = songT;
    if (t < beatT(FIRST) - GOOD_W) {
      // 前奏: 判定なし(その場で弾むだけ)
      hop = { t: 0, fc: kid.c, fr: kid.r };
      return 'free';
    }
    var bn = Math.round(t / SPB);
    if (bn < FIRST) bn = FIRST;
    if (bn > LAST) bn = LAST;
    var p = plan[bn];
    if (!p || p.res) {
      if (missCool > 0) return 'cool';
      if (Math.abs(t - beatT(bn)) <= GOOD_W) return 'cool';
      missCool = 0.2;
      failBeat();
      return 'miss';
    }
    var dd = Math.abs(t - beatT(bn));
    if (p.kind !== 'rest' && dd <= GOOD_W && kid.c + DIRS[d][0] === p.c && kid.r + DIRS[d][1] === p.r) {
      var perfect = dd <= PERF_W;
      p.res = perfect ? 'p' : 'g';
      hop = { t: 0, fc: kid.c, fr: kid.r };
      kid = { c: p.c, r: p.r };
      combo++; caught++;
      if (combo > maxCombo) maxCombo = combo;
      if (perfect) perfects++; else goods++;
      score += (perfect ? 100 : 60) + Math.min(10, combo) * 5;
      say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.kid : C.pad);
      if (demoMode) game.fx.burst(sqX(p.c), sqY(p.r), { color: C.light, count: perfect ? 12 : 7, speed: 300 });
      else {
        game.feedback.good(sqX(p.c), sqY(p.r), { text: null, color: C.light, count: perfect ? 14 : 8, volume: 0.35 });
        game.audio.play('se_jump', 0.25);
        if (combo > 0 && combo % 8 === 0) game.fx.popup('COMBO ' + combo, W / 2, H * 0.12, { color: C.kid, size: 64 });
        if (!milestone && caught >= 14) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup(caught + ' / ' + (LAST - FIRST + 1), W / 2, H * 0.45, { color: C.pad, size: 84 });
        }
      }
      return 'hit';
    }
    // 向き違い・拍外れ・止まる拍で跳んだ: 跳べずにその場でよろける
    p.res = 'miss';
    failBeat();
    return 'miss';
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (padT > 0) padT -= dt;
    if (wobT > 0) wobT -= dt;
    if (missCool > 0) missCool -= dt;
    if (hop.t < 1) hop.t = Math.min(1, hop.t + dt / 0.2);
    if (orbHop.t < 1) orbHop.t = Math.min(1, orbHop.t + dt / 0.18);
    for (var i = trail.length - 1; i >= 0; i--) { trail[i].t -= dt; if (trail[i].t <= 0) trail.splice(i, 1); }
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) {
          game.feedback.bad(sqX(kid.c), sqY(kid.r), { text: null, shake: 10, flashColor: C.red });
          if (misses >= MAX_MISS) finish(false);
          else if (songT >= NBARS * BAR - 0.03) finish(true);
        } else {
          game.fx.shake(6, 0.15);
        }
      }
    }
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(misses < MAX_MISS);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    game.draw.text(str, x, y + 4, { size: sz, color: C.slabD, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function blob(x, y, rx, ry, col, a) {
    for (var yy = -ry; yy < ry; yy += 4) {
      var m = yy + 2, hw = rx * Math.sqrt(Math.max(0, 1 - (m * m) / (ry * ry)));
      game.draw.rect(x - hw, y + yy, hw * 2, 4, col, a);
    }
  }
  function softShadow(x, y, rx, a) {
    blob(x, y, rx * 1.15, rx * 0.32, C.shadow, a * 0.5);
    blob(x, y, rx * 0.8, rx * 0.22, C.shadow, a);
  }

  function drawBoard() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.bg0], [0.6, C.bg1], [1, C.bg0]]);
    // 庭の芝の丸い茂み(遠景)
    var bushes = [[60, 250, 70], [1020, 270, 80], [40, 1460, 90], [1040, 1480, 80]];
    for (var b = 0; b < bushes.length; b++) {
      var B = bushes[b];
      softShadow(B[0], B[1] + B[2] * 0.8, B[2], 0.12);
      game.draw.circle(B[0], B[1] + Math.sin(t * 1.2 + b) * 3, B[2], C.slab);
      game.draw.circle(B[0] - B[2] * 0.3, B[1] - B[2] * 0.3, B[2] * 0.35, C.white, 0.35);
    }
    // 盤面の厚み(前面) + 柔らかい影
    var bw = COLS * SQ, bh = ROWS * SQ;
    blob(W / 2, BY0 + bh + 60, bw * 0.56, 40, C.shadow, 0.08);
    game.draw.rect(BX0, BY0 + bh, bw, 34, C.slabD);
    game.draw.rect(BX0 - 10, BY0 - 10, bw + 20, bh + 20, C.slab);
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var x = BX0 + c * SQ, y = BY0 + r * SQ;
        game.draw.rect(x + 4, y + 4, SQ - 8, SQ - 8, (r + c) % 2 ? C.sqB : C.sqA);
      }
    }
    // 玉の通った跡(すぐ消える)
    for (var i = 0; i < trail.length; i++) {
      var tr = trail[i];
      game.draw.rect(BX0 + tr.c * SQ + 4, BY0 + tr.r * SQ + 4, SQ - 8, SQ - 8, C.light, tr.t * 0.6);
    }
    // 光っているマス
    var lx = BX0 + light.c * SQ, ly = BY0 + light.r * SQ;
    game.draw.rect(lx - 6, ly - 6, SQ + 12, SQ + 12, C.light, 0.35 + beatPulse * 0.3);
    game.draw.rect(lx + 4, ly + 4, SQ - 8, SQ - 8, C.light);
    game.draw.rect(lx + 14, ly + 14, SQ - 60, 16, C.white, 0.6);
    // 次の拍の行き先(縮む枠 + 点線)。止まる拍・待つ拍は玉自身を囲む
    var n = beatN + 1;
    var p = plan[n];
    if (running && p && !p.res && n >= FIRST) {
      var k = Math.max(0, Math.min(1, (beatT(n) - songT) / SPB));
      var px = BX0 + p.c * SQ, py = BY0 + p.r * SQ, grow = k * 60;
      var col = p.kind === 'rest' ? C.pad : C.kid;
      for (var e = 0; e < 4; e++) {
        var g = grow + e * 2;
        game.draw.rect(px - g, py - g, SQ + g * 2, 8, col);
        game.draw.rect(px - g, py + SQ + g - 8, SQ + g * 2, 8, col);
        game.draw.rect(px - g, py - g, 8, SQ + g * 2, col);
        game.draw.rect(px + SQ + g - 8, py - g, 8, SQ + g * 2, col);
      }
      if (p.kind === 'rest') {
        game.draw.rect(px + SQ / 2 - 34, py + SQ / 2 - 30, 22, 60, C.pad);
        game.draw.rect(px + SQ / 2 + 12, py + SQ / 2 - 30, 22, 60, C.pad);
      } else if (p.kind === 'move') {
        for (var dt2 = 1; dt2 <= 3; dt2++) {
          var fx = sqX(light.c) + (sqX(p.c) - sqX(light.c)) * dt2 / 4, fy = sqY(light.r) + (sqY(p.r) - sqY(light.r)) * dt2 / 4;
          game.draw.circle(fx, fy, 10, C.kid);
        }
      }
    }
  }

  function drawActors() {
    var t = game.time.elapsed;
    // 光の玉(逃げる側): 拍の頭で弧を描いて隣へ
    var op = orbHop.t, ox = sqX(orbHop.fc) + (sqX(light.c) - sqX(orbHop.fc)) * op, oy = sqY(orbHop.fr) + (sqY(light.r) - sqY(orbHop.fr)) * op;
    var oLift = 165 + Math.sin(op * Math.PI) * 80 + Math.sin(t * 5) * 10;
    softShadow(ox, oy + 30, 40, 0.14);
    // 駒役の子: 跳ぶときは弧 + 影が縮む
    var hp = hop.t, kx = sqX(hop.fc) + (sqX(kid.c) - sqX(hop.fc)) * hp, ky = sqY(hop.fr) + (sqY(kid.r) - sqY(hop.fr)) * hp;
    var lift = Math.sin(hp * Math.PI) * 110;
    var wob = wobT > 0 ? Math.sin(t * 60) * 14 : 0;
    var white = stopT > 0, big = white ? 1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.3 : 1;
    softShadow(kx, ky + 50, 64 * (1 - lift / 300), 0.25);
    var art = white || wobT > 0 ? KID_OOPS : (hp < 1 || beatPulse > 0.6 ? KID_B : KID_A);
    game.draw.sprite(art, white ? PAL_WHITE : PAL, kx + wob, ky - 20 - lift + (beatPulse > 0.6 ? 6 : 0), 15 * big, { anchor: 'center' });
    // 玉は子の頭上に浮かぶ(同じマスでも隠れない)
    game.draw.circle(ox, oy - oLift, 70, C.light, 0.3);
    game.draw.sprite(ORB, PAL, ox, oy - oLift, 13, { anchor: 'center' });
    if (!same(kid, light) && running) {
      // 取り残されたときの距離(点線)
      for (var i = 1; i < 4; i++) game.draw.circle(kx + (sqX(light.c) - kx) * i / 4, ky + (sqY(light.r) - ky) * i / 4, 8, C.red, 0.7);
    }
    if (judgeT > 0) txt(judgeW, kx, ky + 110, 56, judgeC);
  }

  function padPos(d) { return { x: PAD_CX + DIRS[d][0] * PAD_D * 1.15, y: PAD_CY + DIRS[d][1] * PAD_D * 0.82 }; }
  function drawPads() {
    for (var d = 0; d < 4; d++) {
      var q = padPos(d), down = padT > 0 && padDir === d;
      softShadow(q.x, q.y + PAD_R * 0.75, PAD_R, 0.22);
      var yy = q.y + (down ? 10 : 0);
      if (!down) blob(q.x, q.y + 12, PAD_R, PAD_R * 0.8, C.padD);
      blob(q.x, yy, PAD_R, PAD_R * 0.8, down ? C.light : C.pad);
      blob(q.x - 24, yy - 26, PAD_R * 0.35, PAD_R * 0.15, C.white, 0.45);
      // 向きの矢印(白の段で三角形)
      for (var s = 0; s < 6; s++) {
        var len = 10 + s * 10, off = -30 + s * 10;
        if (d === 0) game.draw.rect(q.x - len / 2, yy + off, len, 10, C.white);
        else if (d === 2) game.draw.rect(q.x - len / 2, yy - off - 10, len, 10, C.white);
        else if (d === 1) game.draw.rect(q.x - off - 10, yy - len / 2, 10, len, C.white);
        else game.draw.rect(q.x + off, yy - len / 2, 10, len, C.white);
      }
    }
  }

  function drawHud(play) {
    game.draw.rect(0, 0, W, 226, C.white, 0.7);
    game.draw.rect(0, 222, W, 4, C.slab);
    if (!play) return;
    txt('SCORE ' + score, 40, 56, 44, C.ink, 'left');
    txt('BEST ' + prevBest, 40, 108, 28, C.kid, 'left');
    txt(caught + ' / ' + (LAST - FIRST + 1), W - 40, 56, 40, C.pad, 'right');
    // 残りのMISS(玉の印)
    for (var i = 0; i < MAX_MISS; i++) game.draw.circle(W - 60 - i * 54, 112, 18, i < MAX_MISS - misses ? C.light : C.bg1);
    // 小節の4拍(止まる拍は2本線)
    var bar = Math.max(0, Math.floor(Math.max(0, songT) / BAR));
    for (var k = 0; k < 4; k++) {
      var n = bar * 4 + k, x = 380 + k * 90, on = beatN === n && beatPulse > 0.2;
      var isRest = REST_BEATS.indexOf(n) >= 0;
      game.draw.circle(x, 175, on ? 30 : 22, on ? C.kid : isRest ? C.pad : C.bg1);
      if (isRest) { game.draw.rect(x - 10, 163, 7, 24, C.white); game.draw.rect(x + 3, 163, 7, 24, C.white); }
    }
  }

  function drawScene() {
    drawBoard();
    drawActors();
    drawPads();
  }

  // ---- ATTRACT: 踏み石で玉の行き先へ拍どおりに跳び、2小節目の3拍目だけ向きを間違えて取り残される(玉は1拍待つ) ----
  var demo = { t: 0, x: PAD_CX, y: PAD_CY, press: false, pressT: 0, done: -1 };
  var DEMO_WRONG = 10;
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || songT > 3 * BAR + 0.6) { initGame(true); demo.done = -1; }
    tickWorld(dt);
    var n = beatN + 1, p = plan[n];
    var want = -1;
    if (p && !p.res && p.kind !== 'rest') {
      for (var d = 0; d < 4; d++) if (kid.c + DIRS[d][0] === p.c && kid.r + DIRS[d][1] === p.r) want = d;
      if (n === DEMO_WRONG && want >= 0) want = (want + 1) % 4;
    }
    if (want >= 0) {
      var q = padPos(want);
      demo.x += (q.x - demo.x) * Math.min(1, dt * 12);
      demo.y += (q.y - demo.y) * Math.min(1, dt * 12);
      if (demo.done !== n && songT >= beatT(n) - 0.01) { demo.done = n; stepPad(want); demo.pressT = 0.15; }
    }
    demo.press = demo.pressT > 0;
    if (demo.pressT > 0) demo.pressT -= dt;
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var best = -1, bd = 1e9;
    for (var d = 0; d < 4; d++) {
      var q = padPos(d), dx = x - q.x, dy = y - q.y, dist = dx * dx + dy * dy;
      if (dist < bd) { bd = dist; best = d; }
    }
    if (bd > (PAD_R * 1.5) * (PAD_R * 1.5)) {
      game.audio.tone('C4', 0.04, { wave: 'sine', volume: 0.04 });
      return;
    }
    var r = stepPad(best);
    if (r === 'free' || r === 'cool') game.audio.play('se_tap', 0.15);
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
      txt(TITLE, W / 2, H * 0.04 + Math.sin(t * 3) * 4, 92, C.kid);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, H * 0.088, 36, C.pad);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.755, 48, C.kid);
      else txt('INSERT COIN', W / 2, H * 0.755, 44, C.ink);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 880, C.white, 0.94);
      game.draw.rect(70, 300, W - 140, 14, won ? C.pad : C.red);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 96, won ? C.pad : C.red);
      txt('SCORE ' + score, W / 2, 540, 62, C.ink);
      txt(caught + ' / ' + (LAST - FIRST + 1), W / 2, 640, 66, C.kid);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  NICE ' + nices + '  MISS ' + misses, W / 2, 740, 32, C.ink);
      txt('COMBO ' + maxCombo, W / 2, 820, 46, C.pad);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.kid);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.kid);
      if (!won) {
        var left = 0;
        for (var n = FIRST; n <= LAST; n++) if (!plan[n] || !plan[n].res) left++;
        txt('あと' + Math.max(1, left) + '拍', W / 2, 1020, 56, C.red);
      }
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1110, 40, C.ink);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, caught: caught, beats: LAST - FIRST + 1, perfect: perfects, good: goods, nice: nices, miss: misses, maxCombo: maxCombo };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.45, 110, C.kid);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.40, 100, won ? C.pad : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
