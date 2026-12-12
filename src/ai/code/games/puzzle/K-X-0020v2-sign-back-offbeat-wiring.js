// K-X-0020v2-sign-back-offbeat-wiring.js
// 看板裏の裏拍配線 — 表拍で灯る端子へ、裏拍ちょうどに電線のクリップを留めて、絵柄の電飾看板を一本ずつ結んで灯す
// 操作: 電線の先(最後に留めた端子。白い輪が明滅)を押さえ、次に灯った端子までなぞって指を離すとクリップが留まる。端子は表拍で灯り、まわりの白い輪が縮んで閉じる裏拍(拍の真ん中)に離すとPERFECT、少しずれるとGOOD。早すぎ・赤いトゲの別の端子に留める(近づくと赤く点滅してブザー)・裏拍を過ぎるとMISS(火花が散り、その配線は灰色の死に線)。何もない所で離すとクリップが戻るだけ(罰なし)
// 終わり: 100BPM・前奏1小節+看板3枚×2小節(7小節・約17秒・配線18本)を通し終えてMISS4回以内ならCLEAR(判定の点×連続倍率+灯った看板のボーナス)。MISS5回でGAME OVER
// @mechanic: connect
// @theme: neon_sign_backside_offbeat_wiring
// 世界観: 夜の繁華街のビルの屋上で、ヘルメットに反射ベストの電気工が電飾看板の裏側に回り、表拍ごとに灯る端子を裏拍で一本ずつ電線で結んで、家・魚・湯のみの絵柄の看板を通りへ灯していく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・灯った看板の数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 2010s FLAT MOBILE
// @art-direction: light
var STYLE = { bg: ['#1d2340', '#2a3158'], main: ['#ff5d8f', '#3ad6c5', '#ffd23f'], accent: ['#ffffff', '#ff6b4a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2010s FLAT MOBILE: 影なしのベタ塗り、丸角のカード、アイコン的な絵柄。判定は色の切り替わりで見せる(背景の夜空だけ2色の帯)
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], pink: STYLE.main[0], teal: STYLE.main[1], yellow: STYLE.main[2],
    white: STYLE.accent[0], red: STYLE.accent[1],
    plate: '#3b4470', plateL: '#56609a', plateD: '#2b3258', ink: '#11152a', bldg: '#161b36', bldgL: '#252c52',
    dead: '#5a5f78', good: '#4be38a', skin: '#ffcf9e', vest: '#ff8a3d', blue: '#3a7bff', board: '#0e1226'
  };

  var TITLE = 'SIGN WIRE';
  var BPM = 100;
  var SPB = 60 / BPM;              // 1拍 0.6秒
  var BAR = SPB * 4;               // 1小節 2.4秒
  var LEAD = 0.06;                 // 伴奏の発音遅れの補正
  var PERF_W = 0.07, GOOD_W = 0.14;
  var TIME_LIMIT = 17;             // 前奏1小節 + 看板3枚×2小節 = 7小節 = 16.8秒。放置でも READY 0.8 + 16.8 + 余韻 1.6 = 19.2秒で終わる
  var MISS_MAX = 5;
  var HIT_STOP = 0.32, OUTRO = 1.6;
  var GRAB_R = 150, HIT_R = 100, WARN_R = 150;

  var PX = 110, PY = Math.round(H * 0.33), PW = 860, PH = Math.round(H * 0.38);       // 看板の裏板
  var FRONT_X = 330, FRONT_Y = Math.round(H * 0.14), FRONT_W = 420, FRONT_H = Math.round(H * 0.15); // 通りから見た表側
  var STRIP_Y = Math.round(H * 0.775);                                                 // 拍の帯
  var WORKER_X = 150, WORKER_Y = Math.round(H * 0.885);
  var BANNER_Y = Math.round(H * 0.5);
  var JUDGE_Y = PY - 44;

  // 看板の絵柄(端子は描く順。0番は電源の差し込み口) + 誤接続の赤いトゲ端子
  var SIGNS = [
    { pts: [[0.12, 0.92], [0.12, 0.46], [0.50, 0.08], [0.88, 0.46], [0.88, 0.92], [0.62, 0.92], [0.62, 0.62]],
      decoy: [[0.38, 0.66], [0.72, 0.22], [0.30, 0.24]], col: '#ffd23f' },   // 家
    { pts: [[0.08, 0.20], [0.30, 0.46], [0.55, 0.14], [0.92, 0.48], [0.58, 0.86], [0.30, 0.56], [0.08, 0.84]],
      decoy: [[0.58, 0.50], [0.85, 0.85], [0.80, 0.12]], col: '#3ad6c5' },   // 魚
    { pts: [[0.16, 0.22], [0.22, 0.88], [0.64, 0.88], [0.70, 0.22], [0.92, 0.36], [0.86, 0.62], [0.70, 0.66]],
      decoy: [[0.43, 0.55], [0.43, 0.12], [0.92, 0.90]], col: '#ff5d8f' }    // 湯のみ
  ];

  // 伴奏(オリジナル): 表拍にベース、裏拍に短い刻み(=留める瞬間)。前奏の後は旋律が乗る
  var ROOTS = ['C3', 'A2', 'F2', 'G2'];
  var STABS = ['E5', 'C5', 'A4', 'B4'];
  var LEADS = [
    [['C5', 1], ['E5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 1]],
    [['F5', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 0.5], ['D5', 0.5], ['E5', 1]],
    [['A4', 1], ['C5', 0.5], ['E5', 0.5], ['D5', 1.5], ['R', 0.5]],
    [['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['F5', 0.5], ['E5', 1], ['D5', 1]]
  ];

  // ---- スプライト ----
  var WORKER_A = [
    '....yyyy....', '...yyyyyy...', '..yyyyyyyyy.', '...ssssss...', '...sEssEs...', '...ssssss...',
    '....ssss....', '..oooooooo..', '.ooowwwwooo.', '.oooooooooo.', '.soowwwwoos.', '.s.oooooo.rr',
    '...bbbbbb.rr', '...bb..bb...', '...bb..bb...', '..kkk..kkk..'
  ];
  var WORKER_B = [
    '....yyyy..c.', '...yyyyyy.s.', '..yyyyyyyyys', '...ssssss..s', '...sEssEs..s', '...ssssss.o.',
    '....ssss.oo.', '..ooooooooo.', '.ooowwwwoo..', '.oooooooooo.', '.soowwwwooo.', '.s.oooooo...',
    '...bbbbbb...', '...bb..bb...', '...bb..bb...', '..kkk..kkk..'
  ];
  var WK_PAL = { y: '#ffd23f', s: '#ffcf9e', E: '#11152a', o: '#ff8a3d', w: '#ffffff', b: '#3a7bff', k: '#11152a', r: '#ff5d8f', c: '#ffd23f' };
  var SPIKE = ['...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
  var BOLT = ['..yy', '.yy.', 'yyyy', '.yy.', 'yy..'];
  var CLIP = ['cc.cc', 'ccccc', '.ccc.', '..c..'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, plan, base, links, signRes, running, songT, beatN, schedBar, readyT, beatPulse, endT;
  var over, won, outroT, score, perfects, goods, misses, combo, maxCombo, lit, prevBest, milestone;
  var holding, clipX, clipY, springT, springX, springY, stopT, stopX, stopY, warnId, warnT, grabHintT;
  var panelIn, judgeW, judgeC, judgeT, powerT, flickT, snapT;

  function tp(si, j) { var p = SIGNS[si].pts[j]; return { x: PX + p[0] * PW, y: PY + p[1] * PH }; }
  function dp(si, k) { var p = SIGNS[si].decoy[k]; return { x: PX + p[0] * PW, y: PY + p[1] * PH }; }
  function fp(si, j) { var p = SIGNS[si].pts[j]; return { x: FRONT_X + 34 + p[0] * (FRONT_W - 68), y: FRONT_Y + 30 + p[1] * (FRONT_H - 60) }; }
  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    plan = demoMode ? [0] : [0, 1, 2];
    base = demoMode ? 0 : 4;                 // 最初の看板が始まる拍(本番は前奏1小節のあと)
    links = []; signRes = [];
    for (var i = 0; i < plan.length; i++) {
      var s0 = base + i * 8;
      signRes.push('');
      for (var j = 1; j <= 6; j++) {
        links.push({ slot: i, sign: plan[i], j: j, lightB: s0 + j, T: (s0 + j + 0.5) * SPB, st: 0, perf: false });
      }
    }
    endT = (base + plan.length * 8) * SPB;
    running = demoMode; songT = demoMode ? -0.3 : 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8; beatPulse = 0;
    over = false; won = false; outroT = 0; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; lit = 0;
    prevBest = game.best || 0; milestone = false;
    holding = false; clipX = 0; clipY = 0; springT = 0; springX = 0; springY = 0; stopT = 0; stopX = 0; stopY = 0;
    warnId = -1; warnT = 0; grabHintT = 0; panelIn = 1; judgeW = ''; judgeC = C.white; judgeT = 0; powerT = 0; flickT = 0; snapT = 0;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }
  function say(w, col) { judgeW = w; judgeC = col; judgeT = 0.4; }
  function mult() { return Math.min(4, 1 + Math.floor(combo / 4)); }
  function shownSlot() {
    var s = Math.floor((songT / SPB - base) / 8);
    return Math.max(0, Math.min(plan.length - 1, s));
  }
  function curLink() { for (var i = 0; i < links.length; i++) if (links[i].st === 0) return links[i]; return null; }
  function wireEndJ(slot) {
    var j = 0;
    for (var i = 0; i < links.length; i++) if (links[i].slot === slot && links[i].st !== 0) j = links[i].j;
    return j;
  }
  function wireEnd(slot) { return tp(plan[slot], wireEndJ(slot)); }
  function linkAtBeat(n) {
    for (var i = 0; i < links.length; i++) if (links[i].lightB === n) return links[i];
    return null;
  }

  // ---- 伴奏(拍クロックと同じ小節頭で1小節ずつ鳴らす) ----
  function playBar(b) {
    if (demoMode || over) return;
    var r = ROOTS[b % 4], s = STABS[b % 4], sk = [], bs = [];
    for (var i = 0; i < 4; i++) { sk.push(['R', 0.5], [s, 0.25], ['R', 0.25]); bs.push([r, 0.5], ['R', 0.5]); }
    game.audio.melody(sk, { tempo: BPM, wave: 'square', volume: 0.05, bass: bs, bassWave: 'triangle', bassVolume: 0.14 });
    if (b >= 1) game.audio.melody(LEADS[(b - 1) % 4], { tempo: BPM, wave: 'triangle', volume: 0.055 });
  }

  // ---- 拍クロック(1本だけ。ヒットストップ中も止めない) ----
  function onBeat(n) {
    beatPulse = 1;
    if (over) return;
    var rel = n - base;
    if (n < base) sfx(n === 0 ? 'C6' : 'G5', 0.04, { wave: 'square', volume: 0.05 });
    if (rel >= 0 && rel % 8 === 0 && rel / 8 < plan.length) {
      if (rel > 0) { panelIn = 0; holding = false; }
      sfx('C4', 0.07, { wave: 'square', volume: 0.07 });
      sfx('G4', 0.1, { wave: 'triangle', volume: 0.06 });
    }
    var L = linkAtBeat(n);
    if (L && L.st === 0) sfx('E6', 0.03, { wave: 'triangle', volume: 0.06 });   // 表拍: 端子が灯る
    if (rel >= 0 && rel % 8 === 7) powerOn(Math.floor(rel / 8));
  }
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar * BAR - LEAD <= songT && schedBar < Math.round(endT / BAR)) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB <= endT + 0.001) { beatN++; onBeat(beatN); }
    var L = curLink();
    if (L && !over && songT > L.T + GOOD_W) { var p = tp(L.sign, L.j); failLink(L, p.x, p.y); }
  }

  function hitLink(L, perfect) {
    L.st = 1; L.perf = perfect;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    score += (perfect ? 100 : 60) * mult();
    if (perfect) perfects++; else goods++;
    var p = tp(L.sign, L.j);
    snapT = 0.25;
    say(perfect ? 'PERFECT' : 'GOOD', perfect ? C.yellow : C.good);
    if (demoMode) {
      game.fx.burst(p.x, p.y, { color: SIGNS[L.sign].col, count: 8, speed: 240 });
    } else {
      game.feedback.good(p.x, p.y, { text: null, color: perfect ? C.yellow : C.good, count: perfect ? 14 : 8 });
      sfx(perfect ? 'A5' : 'E5', 0.05, { wave: 'square', volume: 0.06 });
      if (combo % 6 === 0) {
        game.fx.popup('COMBO ' + combo, W / 2, PY + PH * 0.5, { color: C.yellow, size: 64 });
        sfx('C6', 0.12, { wave: 'square', volume: 0.05, slide: 300 });
      }
    }
  }

  function failLink(L, fx, fy) {
    if (L.st !== 0) return;
    L.st = 2; misses++; combo = 0;
    stopT = HIT_STOP; stopX = fx; stopY = fy;
    say('MISS', C.red);
    sfx(1400, 0.12, { wave: 'sawtooth', volume: 0.06, slide: -1100 });   // バチッ
  }

  function powerOn(slot) {
    var good = 0;
    for (var i = 0; i < links.length; i++) if (links[i].slot === slot && links[i].st === 1) good++;
    var fc = fp(plan[slot], 3);
    if (good >= 4) {
      signRes[slot] = 'lit'; lit++; score += 300; powerT = 1.0;
      for (var k = 0; k < 3; k++) game.fx.burst(FRONT_X + 60 + k * 150, FRONT_Y + FRONT_H * 0.5, { color: SIGNS[plan[slot]].col, count: 10, speed: 300 });
      if (!demoMode) {
        game.audio.play('se_powerup', 0.4);
        if (!milestone) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup(lit + ' / ' + plan.length, W / 2, FRONT_Y + FRONT_H + 40, { color: C.yellow, size: 80 });
        }
      }
    } else {
      signRes[slot] = 'dim'; flickT = 1.0;
      sfx(110, 0.3, { wave: 'sawtooth', volume: 0.06, slide: -30 });
      game.fx.burst(fc.x, fc.y, { color: C.dead, count: 6, speed: 120 });
    }
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO; holding = false;
    if (ok) {
      score += 200 * lit;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(120, 960), game.random(300, 1300), { color: i % 2 ? C.yellow : C.pink, count: 16, speed: 380 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力の中身(本番もデモも同じ) ----
  function press(x, y) {
    if (!running || over) return false;
    var e = wireEnd(shownSlot());
    if (dist(x, y, e.x, e.y) <= GRAB_R) {
      holding = true; clipX = x; clipY = y; springT = 0;
      sfx('C5', 0.04, { wave: 'square', volume: 0.05 });
      return true;
    }
    grabHintT = 0.45;
    return false;
  }
  function nearDecoy(x, y) {
    var si = plan[shownSlot()];
    for (var k = 0; k < SIGNS[si].decoy.length; k++) {
      var q = dp(si, k);
      if (dist(x, y, q.x, q.y) <= WARN_R) return k;
    }
    return -1;
  }
  function release(x, y) {
    if (!holding) return 'none';
    holding = false;
    var L = curLink(), slot = shownSlot();
    if (L && L.slot === slot && songT >= L.T - SPB * 1.5) {
      var p = tp(L.sign, L.j);
      if (dist(x, y, p.x, p.y) <= HIT_R) {
        var d = songT - L.T;
        if (Math.abs(d) <= GOOD_W) { hitLink(L, Math.abs(d) <= PERF_W); return 'hit'; }
        failLink(L, p.x, p.y);
        return 'early';
      }
      var sg = SIGNS[L.sign];
      for (var k = 0; k < sg.decoy.length; k++) {
        var q = dp(L.sign, k);
        if (dist(x, y, q.x, q.y) <= HIT_R) { failLink(L, q.x, q.y); return 'wrong'; }
      }
    }
    springT = 0.22; springX = x; springY = y;
    sfx('E4', 0.08, { wave: 'triangle', volume: 0.05, slide: -120 });
    return 'free';
  }

  function tickWorld(dt) {
    stepClock(dt);
    beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (springT > 0) springT -= dt;
    if (snapT > 0) snapT -= dt;
    if (warnT > 0) warnT -= dt;
    if (grabHintT > 0) grabHintT -= dt;
    if (powerT > 0) powerT -= dt;
    if (flickT > 0) flickT -= dt;
    if (panelIn < 1) panelIn = Math.min(1, panelIn + dt * 4);
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        game.fx.burst(stopX, stopY, { color: C.yellow, count: 10, speed: 320 });
        if (!demoMode) {
          game.feedback.bad(stopX, stopY, { text: null, shake: 10 });
          if (misses >= MISS_MAX) finish(false);
        } else {
          game.fx.shake(6, 0.15);
        }
      }
    }
    if (!demoMode && !over && running && songT >= endT && stopT <= 0) finish(misses < MISS_MAX);
    if (!demoMode && !over && songT > TIME_LIMIT + 1) finish(misses < MISS_MAX);
  }

  // ---- 描画ヘルパー(フラット: 影なし・丸角) ----
  function circ(x, y, r, col, a) { if (r > 0) game.draw.circle(x, y, r, col, a); }
  function rrect(x, y, w, h, r, col) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    game.draw.rect(x + r, y, w - 2 * r, h, col);
    game.draw.rect(x, y + r, w, h - 2 * r, col);
    circ(x + r, y + r, r, col); circ(x + w - r, y + r, r, col);
    circ(x + r, y + h - r, r, col); circ(x + w - r, y + h - r, r, col);
  }
  function ring(x, y, r, col, w) {
    if (r <= 0) return;
    var n = 30, px = x + r, py = y;
    for (var i = 1; i <= n; i++) {
      var a = (i / n) * Math.PI * 2, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r;
      game.draw.line(px, py, nx, ny, col, w);
      px = nx; py = ny;
    }
  }
  function cable(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, col, w);
    circ(x1, y1, w / 2, col); circ(x2, y2, w / 2, col);
  }
  function dashed(x1, y1, x2, y2, col, w) {
    var len = dist(x1, y1, x2, y2), n = Math.floor(len / 34);
    for (var i = 0; i < n; i++) {
      var a = i / n, b = (i + 0.55) / n;
      game.draw.line(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a, x1 + (x2 - x1) * b, y1 + (y2 - y1) * b, col, w);
    }
  }
  function txt(str, x, y, sz, col, align) {
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function pill(str, x, y, sz, col, bg) {
    var w = str.length * sz * 0.62 + 60;
    rrect(x - w / 2, y - sz * 0.75, w, sz * 1.5, sz * 0.75, bg || C.ink);
    txt(str, x, y, sz, col);
  }

  function drawBackground() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, C.sky0], [0.45, C.sky1], [1, C.sky0]]);
    // 遠くのビル(ベタ塗りの窓)
    for (var b = 0; b < 7; b++) {
      var bx = b * 160 - 20, bh = 220 + ((b * 97) % 5) * 50, by = PY - bh + 40;
      game.draw.rect(bx, by, 140, bh, C.bldg);
      for (var r = 0; r < 5; r++) for (var c = 0; c < 3; c++) {
        var on = ((b * 7 + r * 3 + c + Math.floor(t * 0.5)) % 5) !== 0;
        if (on) game.draw.rect(bx + 18 + c * 40, by + 24 + r * 44, 22, 24, b % 2 ? C.bldgL : '#3a3f6e');
      }
    }
    // 屋上の床
    game.draw.rect(0, PY + PH + 40, W, H - PY - PH - 40, C.bldg);
    game.draw.rect(0, PY + PH + 40, W, 10, C.plateL);
  }

  // 通りから見た表側(結んだ線がそのまま光る管になる)
  function drawFront() {
    var slot = shownSlot(), si = plan[slot], col = SIGNS[si].col, t = game.time.elapsed;
    game.draw.rect(FRONT_X + 60, FRONT_Y + FRONT_H, 20, PY - FRONT_Y - FRONT_H, C.plateD);
    game.draw.rect(FRONT_X + FRONT_W - 80, FRONT_Y + FRONT_H, 20, PY - FRONT_Y - FRONT_H, C.plateD);
    var res = signRes[slot];
    var glow = res === 'lit' && (powerT > 0 ? Math.floor(t * 12) % 2 === 0 : true);
    rrect(FRONT_X - 10, FRONT_Y - 10, FRONT_W + 20, FRONT_H + 20, 34, glow ? col : C.plateD);
    rrect(FRONT_X, FRONT_Y, FRONT_W, FRONT_H, 28, C.board);
    if (glow && powerT > 0) {
      for (var k = 0; k < 8; k++) {
        var a = (k / 8) * Math.PI * 2 + t;
        game.draw.line(FRONT_X + FRONT_W / 2 + Math.cos(a) * 240, FRONT_Y + FRONT_H / 2 + Math.sin(a) * 180,
          FRONT_X + FRONT_W / 2 + Math.cos(a) * 300, FRONT_Y + FRONT_H / 2 + Math.sin(a) * 220, col, 8);
      }
    }
    var flick = res === 'dim' && Math.floor(t * 9) % 3 === 0;
    for (var j = 1; j <= 6; j++) {
      var a0 = fp(si, j - 1), a1 = fp(si, j);
      var L = null;
      for (var i = 0; i < links.length; i++) if (links[i].slot === slot && links[i].j === j) L = links[i];
      if (L && L.st === 1 && !flick) {
        cable(a0.x, a0.y, a1.x, a1.y, col, 16);
        cable(a0.x, a0.y, a1.x, a1.y, C.white, 5);
      } else if (L && L.st === 2) {
        cable(a0.x, a0.y, a1.x, a1.y, '#30344f', 12);
      } else {
        dashed(a0.x, a0.y, a1.x, a1.y, C.bldgL, 6);
      }
    }
  }

  function drawPanel() {
    var t = game.time.elapsed;
    var slot = shownSlot(), si = plan[slot], sg = SIGNS[si];
    var e = 1 - panelIn, off = e * e * W * 0.7;
    game.draw.rect(PX - 30 + off + 60, PY + PH + 18, 24, 60, C.plateD);
    game.draw.rect(PX + PW - 54 + off, PY + PH + 18, 24, 60, C.plateD);
    rrect(PX - 30 + off, PY - 30, PW + 60, PH + 60, 44, C.plateD);
    rrect(PX - 14 + off, PY - 14, PW + 28, PH + 28, 34, C.plate);
    for (var g = 1; g < 10; g++) game.draw.rect(PX + g * (PW / 10) + off, PY, 3, PH, C.plateD);
    for (var h = 1; h < 8; h++) game.draw.rect(PX + off, PY + h * (PH / 8), PW, 3, C.plateD);
    var corners = [[PX + 10, PY + 10], [PX + PW - 10, PY + 10], [PX + 10, PY + PH - 10], [PX + PW - 10, PY + PH - 10]];
    for (var c = 0; c < 4; c++) circ(corners[c][0] + off, corners[c][1], 12, C.plateL);
    if (panelIn < 1) return;

    // 描く順の下書き(破線)
    for (var j = 1; j <= 6; j++) { var q0 = tp(si, j - 1), q1 = tp(si, j); dashed(q0.x, q0.y, q1.x, q1.y, C.plateL, 7); }
    // 結んだ電線
    var cur = curLink();
    for (var i = 0; i < links.length; i++) {
      var L = links[i];
      if (L.slot !== slot || L.st === 0) continue;
      var p0 = tp(si, L.j - 1), p1 = tp(si, L.j);
      if (L.st === 1) { cable(p0.x, p0.y, p1.x, p1.y, C.ink, 16); cable(p0.x, p0.y, p1.x, p1.y, sg.col, 10); }
      else cable(p0.x, p0.y, p1.x, p1.y, C.dead, 10);
    }
    // 赤いトゲの別端子(誤接続)
    for (var k = 0; k < sg.decoy.length; k++) {
      var d = dp(si, k);
      var warn = warnId === k && warnT > 0 && Math.floor(t * 14) % 2 === 0;
      circ(d.x, d.y, 34, C.plateD);
      game.draw.sprite(SPIKE, { r: warn ? C.white : C.red }, d.x, d.y, 9, { anchor: 'center' });
      if (warn) ring(d.x, d.y, 52, C.red, 6);
    }
    // 端子
    for (var m = 0; m <= 6; m++) {
      var p = tp(si, m);
      var Lm = null;
      for (var n = 0; n < links.length; n++) if (links[n].slot === slot && links[n].j === m) Lm = links[n];
      circ(p.x, p.y, 36, C.ink);
      if (m === 0) {
        circ(p.x, p.y, 30, C.teal);
        game.draw.sprite(BOLT, { y: C.ink }, p.x, p.y, 9, { anchor: 'center' });
        continue;
      }
      var litNow = Lm && songT >= Lm.lightB * SPB;
      if (Lm && Lm.st === 1) {
        circ(p.x, p.y, 30, sg.col); circ(p.x, p.y, 12, C.white);
      } else if (Lm && Lm.st === 2) {
        circ(p.x, p.y, 30, C.dead); circ(p.x, p.y, 10, C.ink);
      } else if (litNow) {
        circ(p.x, p.y, 48 + beatPulse * 10, C.yellow, 0.25);
        circ(p.x, p.y, 30, C.yellow); circ(p.x, p.y, 12, C.white);
      } else {
        circ(p.x, p.y, 30, C.plateL); circ(p.x, p.y, 10, C.plateD);
      }
    }
    // 縮んで裏拍で閉じる輪
    if (cur && cur.slot === slot && songT >= cur.T - SPB && songT <= cur.T + GOOD_W) {
      var tp1 = tp(si, cur.j);
      var rr = Math.max(30, 40 + ((cur.T - songT) / SPB) * 120);
      ring(tp1.x, tp1.y, rr, C.white, 7);
    }
    // 電線の先(押さえる場所)
    var we = wireEnd(slot);
    if (!holding && !over) {
      var pr = 50 + Math.sin(t * 8) * 6 + (grabHintT > 0 ? 18 : 0);
      ring(we.x, we.y, pr, grabHintT > 0 && Math.floor(t * 16) % 2 === 0 ? C.yellow : C.white, 5);
    }
    if (holding) {
      cable(we.x, we.y, clipX, clipY, C.ink, 14);
      cable(we.x, we.y, clipX, clipY, C.yellow, 8);
      game.draw.sprite(CLIP, { c: C.yellow }, clipX, clipY, 10, { anchor: 'center' });
    } else if (springT > 0) {
      var k2 = springT / 0.22;
      var sx = we.x + (springX - we.x) * k2, sy = we.y + (springY - we.y) * k2;
      cable(we.x, we.y, sx, sy, C.yellow, 8);
    }
    // ヒットストップ: 当たった端子が白く光って膨らむ
    if (stopT > 0) {
      var gr = 36 * (1 + ((HIT_STOP - stopT) / HIT_STOP) * 0.9);
      circ(stopX, stopY, gr + 14, C.white, 0.4);
      circ(stopX, stopY, gr, C.white);
    }
  }

  // ---- 拍の帯(親指ゾーン): 大きい桃色の点=裏拍(留める瞬間) ----
  function drawStrip() {
    rrect(60, STRIP_Y, W - 120, 130, 40, C.plateD);
    var f = running ? songT / SPB : 0;
    var bar = Math.max(0, Math.floor(f / 4)), fin = f - bar * 4;
    for (var b = 0; b < 4; b++) {
      var n = bar * 4 + b;
      var hx = 130 + b * 230, ox = hx + 115, cy = STRIP_Y + 65;
      var onHead = f >= n && f < n + 0.2;
      circ(hx, cy, onHead ? 22 : 15, onHead ? C.teal : C.plateL);
      var L = linkAtBeat(n);
      var act = L && L.st === 0;
      var done = L && L.st !== 0;
      var near = act && f > n + 0.2 && f < n + 0.75;
      var col = !L ? C.plate : done ? (L.st === 1 ? C.good : C.dead) : C.pink;
      circ(ox, cy, near ? 34 : 26, col);
      if (near) ring(ox, cy, 44, C.white, 5);
    }
    if (running && fin >= 0) game.draw.rect(130 + fin * 230 - 4, STRIP_Y + 18, 8, 94, C.white);
  }

  function drawWorker() {
    var bob = beatPulse * 8;
    var art = holding || snapT > 0 ? WORKER_B : WORKER_A;
    var x = WORKER_X, y = WORKER_Y - bob;
    game.draw.rect(x - 90, WORKER_Y + 100, 180, 14, C.plateL);
    game.draw.sprite(art, WK_PAL, x, y, 13, { anchor: 'center' });
    // 腰のリールから看板の裏へ延びる配線
    game.draw.line(x + 70, y + 60, PX + 40, PY + PH + 30, C.pink, 6);
  }

  function drawHud(play) {
    game.draw.rect(0, 0, W, 230, C.ink);
    game.draw.rect(0, 222, W, 8, C.pink);
    if (!play) return;
    txt('SCORE ' + score, 40, 66, 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 130, 30, C.yellow, 'left');
    for (var i = 0; i < plan.length; i++) {
      var x = W - 300 + i * 90, r = signRes[i];
      rrect(x - 32, 38, 64, 56, 16, r === 'lit' ? SIGNS[plan[i]].col : r === 'dim' ? C.dead : C.plate);
    }
    for (var m = 0; m < MISS_MAX; m++) circ(W - 300 + m * 52 - 10, 140, 16, m < misses ? C.red : C.plate);
    var progress = running ? Math.max(0, Math.min(1, songT / endT)) : 0;
    rrect(40, 180, W - 80, 20, 10, C.plateD);
    if (progress > 0.02) rrect(40, 180, (W - 80) * progress, 20, 10, C.teal);
    if (combo >= 2) txt('x' + mult() + '  ' + combo, W / 2 + 60, 130, 36, C.yellow);
  }

  function drawScene() {
    drawBackground();
    drawFront();
    drawPanel();
    drawStrip();
    drawWorker();
    if (judgeT > 0) pill(judgeW, W / 2, JUDGE_Y, 58, judgeC);
  }

  // ---- ATTRACT: 家の看板を実ロジックで結ぶ。4本目だけ赤いトゲに留めて火花(MISS)を見せる ----
  var demo = { t: 0, x: W / 2, y: H * 0.6 };
  var DEMO_LEN = 8 * SPB + 0.9;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) initGame(true);
    var L = curLink();
    if (L) {
      var from = wireEnd(L.slot);
      var to = L.j === 4 ? dp(L.sign, 1) : tp(L.sign, L.j);
      var t0 = L.T - 0.42;
      if (!holding && songT >= t0 && songT < L.T) press(from.x, from.y);
      if (holding) {
        var k = Math.max(0, Math.min(1, (songT - t0) / 0.34));
        k = k * k * (3 - 2 * k);
        clipX = from.x + (to.x - from.x) * k; clipY = from.y + (to.y - from.y) * k;
        if (songT >= L.T) release(to.x, to.y);
      }
      var hx = holding ? clipX : from.x + 20, hy = holding ? clipY : from.y + 30;
      demo.x += (hx - demo.x) * Math.min(1, dt * 18); demo.y += (hy - demo.y) * Math.min(1, dt * 18);
    }
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (!press(x, y)) game.audio.tone('G3', 0.05, { wave: 'triangle', volume: 0.05 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || !holding || over) return;
    clipX = x; clipY = y;
    var w = nearDecoy(x, y);
    if (w >= 0 && w !== warnId) { warnId = w; warnT = 0.7; game.audio.tone(150, 0.12, { wave: 'sawtooth', volume: 0.05 }); }
    else if (w < 0) warnId = -1;
  });
  game.onRelease(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var r = release(x, y);
    if (r === 'free') game.fx.burst(x, y, { color: C.plateL, count: 3, speed: 90 });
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
      game.draw.hand(demo.x, demo.y, { press: holding, scale: 15 });
      txt(TITLE, W / 2, 84 + Math.sin(t * 3) * 4, 96, C.yellow);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 176, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 52, C.yellow);
      else txt('TAP TO START', W / 2, H * 0.965, 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      rrect(70, 300, W - 140, 900, 48, C.ink);
      rrect(90, 320, W - 180, 860, 40, C.plateD);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 410, 100, won ? C.good : C.red);
      txt('SCORE ' + score, W / 2, 540, 66, C.white);
      txt(lit + ' / ' + plan.length, W / 2, 640, 64, C.yellow);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, C.white);
      txt('COMBO ' + maxCombo, W / 2, 820, 48, C.teal);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 920, 60, C.yellow);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 920, 46, C.yellow);
      if (!won) {
        var left = 0;
        for (var i = 0; i < links.length; i++) if (links[i].st === 0) left++;
        if (left > 0) txt('あと' + left + '本', W / 2, 1020, 58, C.red);
      }
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1120, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, signs: lit, total: plan.length, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { running = true; songT = 0; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) pill(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, BANNER_Y, 110, C.yellow);
    if (over) pill(won ? 'FINISH' : 'GAME OVER', W / 2, BANNER_Y, 100, won ? C.good : C.red);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
