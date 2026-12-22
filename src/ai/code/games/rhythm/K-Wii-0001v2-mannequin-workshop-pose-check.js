// K-Wii-0001v2-mannequin-workshop-pose-check.js
// マネキン工房のポーズ検品 — 親方の白いマネキンが拍ごとに見せたお手本と、見習いの木のマネキンが返したポーズが同じか違うかを見極め、次の拍の頭で○か×を叩く
// 操作: 1回は2小節。1小節目(お手本)は左の白いマネキンが1・2・3拍目にポーズをとり、上の型紙ボードに3枚の型紙が並ぶ(4拍目のベルが交代の合図)。2小節目(返し)は右の木のマネキンが1・2・3拍目にポーズをとる。それぞれ、光っている型紙と同じなら左の○ボタン、違うなら右の×ボタンを、そのポーズの次の拍の頭(ボタンの周りの輪が閉じる瞬間)に押す。ずれでPERFECT/GOOD。押し間違い・早すぎ・押し逃しはMISS。拍から遠い時の空押しは罰なし
// 終わり: 3回(検品9回・112BPM・約15秒)を通してMISS 2回以内ならCLEAR(判定の点+コンボ)。MISS 3回でGAME OVER。1回目は2か所違い、2回目は腕1本だけ違い、3回目は左右反対のポーズが混ざり、ベルの拍で型紙が裏返る
// @mechanic: judge
// @theme: mannequin_workshop_pose_check
// 世界観: 百貨店の裏にあるマネキン工房で、見習いの職人が、親方の白いマネキンが拍に乗って見せたお手本のポーズと、自分の組んだ木のマネキンのポーズが同じかどうかを見分けて○×の札を叩く
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・最大コンボ・見抜いた違いの数
// スタイル: SKEUOMORPH
// @art-direction: metal
var STYLE = { bg: ['#24573f', '#10301f'], main: ['#c8935a', '#f3ead8', '#7a4e2a'], accent: ['#2fbf71', '#e2463c'] };

(function (game) {
  // SKEUOMORPH: フェルトの壁・コルクの型紙ボード・木目の作業台。○×は上が明るく下が暗い光沢ボタン(厚み+白いハイライト)
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    felt: STYLE.bg[0], felt2: STYLE.bg[1], wood: STYLE.main[0], paper: STYLE.main[1], woodD: STYLE.main[2],
    ok: STYLE.accent[0], ng: STYLE.accent[1], okD: '#17804a', ngD: '#9a2620', gold: '#e8b84a', ink: '#2a1a10',
    white: '#ffffff', cork: '#b5824a', corkD: '#94653a', stitch: '#cfe6c0', velvet: '#7a1f3a', velvetL: '#a8355a'
  };

  var GAME_TITLE = 'POSE CHECK';
  var BPM = 112;
  var SPB = 60 / BPM;
  var SONG_BEATS = 28;
  var TIME_LIMIT = 15;
  var PERFECT_W = 0.065;
  var GOOD_W = 0.14;
  var EARLY_W = 0.3;
  var MISS_MAX = 3;
  var HIT_STOP = 0.35;
  var ROUNDS = 3;
  var MX = 290, AX = 790, MY = H * 0.5;     // お手本 / 見習いのマネキンの腰の位置
  var BTN_Y = H * 0.85, BTN_R = 150, OX = 280, XX = W - 280;
  var LAMP_Y = H * 0.725;

  // ---- 伴奏(オリジナル): お手本の小節は上がる問いかけ、返しの小節は下がる答え ----
  var MEL = [
    [['R', 1], ['D5', 1], ['R', 1], ['D5', 0.5], ['G5', 0.5]],
    [['G5', 1], ['B5', 1], ['D6', 1], ['R', 1]], [['R', 1], ['D6', 1], ['B5', 1], ['G5', 1]],
    [['A5', 1], ['C6', 1], ['E6', 1], ['R', 1]], [['R', 1], ['E6', 1], ['C6', 1], ['A5', 1]],
    [['B5', 1], ['D6', 1], ['F#6', 1], ['R', 1]], [['R', 1], ['F#6', 1], ['D6', 1], ['G6', 1]]
  ];
  var BASS = [['G2', 'D3', 'G2', 'D3'], ['G2', 'D3', 'G2', 'D3'], ['C3', 'G2', 'D3', 'G2'], ['A2', 'E3', 'A2', 'E3'],
    ['D3', 'A2', 'D3', 'A2'], ['B2', 'F#3', 'B2', 'F#3'], ['C3', 'D3', 'G2', 'G2']];

  // 腕の形(画面右の腕。左は左右反転): [ひじdx, ひじdy, 手dx, 手dy] 0=下 1=横 2=上
  var ARM = [[16, 66, 20, 132], [70, -4, 138, -8], [26, -68, 40, -134]];
  var BTNICON = ['.bbbbb.', 'bbbbbbb', 'bb.b.bb', 'bbbbbbb', 'bb.b.bb', 'bbbbbbb', '.bbbbb.'];
  // 見習いの職人(スカーフとエプロン)。A=拍でうなずく / B=ハンコを振り上げる
  var APP_A = ['...hhhhhh...', '..hhhhhhhh..', '..ssssssss..', '..skssssks..', '..ssssssss..', '...ssmmss...',
    '..aaaaaaaa..', '.aawwwwwwaa.', '.s.wwwwww.s.', '...wwwwww...', '...pp..pp...', '...ee..ee...'];
  var APP_B = ['...hhhhhh...', '..hhhhhhhh..', '..ssssssss..', '..skssssks..', '..ssssssss..', 's..ssmmss..s',
    'saaaaaaaaaas', '..wwwwwwww..', '..wwwwwwww..', '...wwwwww...', '...pp..pp...', '...ee..ee...'];
  var APAL = { h: '#3a6ea8', s: '#f3d2b0', k: '#2a1a10', m: '#b04a3a', a: '#3a6ea8', w: '#f3ead8', p: '#4a3a2a', e: '#2a1a10' };
  var APAL_HIT = { h: '#ffffff', s: '#ffffff', k: '#ffffff', m: '#ffffff', a: '#ffffff', w: '#ffffff', p: '#ffffff', e: '#ffffff' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, nextBar, lastBeat, readyT, hitStop, flashT, beatFlash;
  var P, Q, ANS, cur, pressT, stampT, stampKind, popM, popA;
  var score, combo, maxCombo, perfects, goods, misses, spotted, over, won, outroT, prevBest, milestone;

  function vol() { return demoMode ? 0.4 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rint(n) { return Math.floor(game.random(0, n)) % n; }

  function samePose(a, b) { return a.l === b.l && a.r === b.r && a.g === b.g; }
  function randPose() { return { l: rint(3), r: rint(3), g: rint(2) }; }
  // 違うポーズ: 1回目は2か所、2回目は腕1本、3回目は左右反対(左右が同じ形なら脚)
  function variant(p, k) {
    var v = { l: p.l, r: p.r, g: p.g };
    if (k === 0) { v.l = (p.l + 1 + rint(2)) % 3; v.r = (p.r + 1 + rint(2)) % 3; }
    else if (k === 1) { if (rint(2)) v.l = (p.l + 1 + rint(2)) % 3; else v.r = (p.r + 1 + rint(2)) % 3; }
    else { if (p.l !== p.r) { v.l = p.r; v.r = p.l; } else v.g = 1 - p.g; }
    return v;
  }
  var MIXES = [[1, 0, 1], [0, 1, 1], [1, 1, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]];

  function callBeat(k, i) { return 4 + 8 * k + i; }
  function respBeat(k, i) { return 8 + 8 * k + i; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0; nextBar = 0; lastBeat = -1;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; beatFlash = 0; pressT = [0, 0]; stampT = 0; stampKind = 0; popM = 0; popA = 0;
    P = []; Q = []; ANS = [];
    for (var k = 0; k < ROUNDS; k++) {
      var ps = [], qs = [], mix = MIXES[rint(MIXES.length)];
      for (var i = 0; i < 3; i++) {
        var p = randPose();
        if (i > 0 && samePose(p, ps[i - 1])) p.l = (p.l + 1) % 3;
        ps.push(p);
        var same = mix[i] === 1;
        qs.push(same ? { l: p.l, r: p.r, g: p.g } : variant(p, k));
        ANS.push({ k: k, i: i, b: respBeat(k, i) + 1, same: same, res: -1 });
      }
      P.push(ps); Q.push(qs);
    }
    cur = 0;
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; spotted = 0;
    over = false; won = false; outroT = 0; prevBest = game.best || 0; milestone = false;
    if (isDemo) startClock(2);
  }

  // ---- 拍クロック(1本だけ) ----
  function playBar(b) {
    if (!armed || b >= MEL.length) return;
    var n = BASS[b], call = b % 2 === 1;
    game.audio.melody(MEL[b], {
      tempo: BPM, wave: call ? 'triangle' : 'square', volume: (call ? 0.07 : 0.035) * vol(),
      bass: [[n[0], 1], [n[1], 1], [n[2], 1], [n[3], 1]], bassWave: 'triangle', bassVolume: 0.09 * vol()
    });
  }

  function startClock(b0) {
    running = true; beatN = b0; beatT = 0; songT = b0 * SPB;
    nextBar = Math.ceil(b0 / 4); lastBeat = b0 - 1;
    if (b0 === 0) { playBar(0); nextBar = 1; }
  }

  function onBeat(b) {
    beatFlash = 1;
    if (b < 4) { tone(b === 0 ? 1568 : 1046, 0.03, { wave: 'square', volume: 0.04 * vol() }); return; }
    var k = Math.floor((b - 4) / 8), i = (b - 4) % 8;
    if (k >= ROUNDS) return;
    if (i < 3) { popM = 1; tone(1900, 0.02, { wave: 'square', volume: 0.04 * vol() }); }
    else if (i === 3) {
      // 交代のベル(3回目はここで型紙が裏返る)
      tone('E6', 0.25, { wave: 'triangle', volume: 0.06 * vol() });
      tone('B6', 0.2, { wave: 'triangle', volume: 0.04 * vol() });
      if (k === 2 && !demoMode) game.audio.play('se_powerup', 0.35);
    } else if (i < 7) { popA = 1; tone(1200, 0.025, { wave: 'square', volume: 0.04 * vol() }); }
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; }
    songT = beatN * SPB + beatT;
    if (nextBar < MEL.length && songT >= nextBar * 4 * SPB - 0.06) { playBar(nextBar); nextBar++; }
    while (lastBeat < beatN) { lastBeat++; onBeat(lastBeat); }
    while (cur < ANS.length && songT > ANS[cur].b * SPB + GOOD_W) { missAns(cur, 'late'); if (over) return; }
    if (!demoMode && songT >= SONG_BEATS * SPB) finish(misses < MISS_MAX);
  }

  // ---- ○×を叩く(本番もゴーストも同じ処理) ----
  function answer(sameChoice) {
    pressT[sameChoice ? 0 : 1] = 0.15;
    if (!running || over || cur >= ANS.length) return 0;
    var a = ANS[cur], off = songT - a.b * SPB;
    if (Math.abs(off) <= GOOD_W) {
      if (sameChoice === a.same) hitAns(cur, off); else missAns(cur, 'wrong');
      return 1;
    }
    if (off < -GOOD_W && off >= -EARLY_W) { missAns(cur, 'early'); return 1; }
    return 0;
  }

  function hitAns(j, off) {
    var perfect = Math.abs(off) <= PERFECT_W;
    var a = ANS[j];
    a.res = perfect ? 1 : 2; cur = j + 1;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (!a.same) spotted++;
    score += Math.round((perfect ? 100 + Math.min(combo, 10) * 10 : 50) * (a.k === 2 ? 1.5 : 1));
    stampT = 0.45; stampKind = a.same ? 1 : 2;
    var vv = armed ? (perfect ? 0.22 : 0.16) : 0.001;
    if (perfect) { perfects++; game.feedback.good(AX, MY - 330, { text: 'PERFECT', color: C.gold, size: 50, count: 10, volume: vv }); }
    else { goods++; game.feedback.good(AX, MY - 330, { text: 'GOOD', color: C.paper, size: 44, count: 6, volume: vv }); }
    tone(a.same ? 1318 : 988, 0.07, { wave: 'triangle', volume: 0.05 * vol() });   // ハンコの音
    if (combo >= 3 && combo % 3 === 0) game.fx.popup('COMBO x' + combo, W / 2, MY - 420, { color: C.white, size: 46 });
    if (!demoMode && !milestone && cur === 6) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('あと3回', W / 2, H * 0.4, { color: C.gold, size: 76 });
    }
  }

  function missAns(j, why) {
    ANS[j].res = 0; cur = j + 1;
    misses++; combo = 0;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    game.feedback.bad(AX, MY - 330, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.5 : 0.001 });
    tone(why === 'late' ? 165 : 247, 0.22, { wave: 'sawtooth', volume: 0.05 * vol(), slide: -120 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(160, 920), game.random(400, 1100), { color: i % 2 ? C.gold : C.ok, count: 20, speed: 420 });
      if (score > prevBest && prevBest > 0) game.fx.popup('NEW RECORD', W / 2, H * 0.4, { color: C.gold, size: 70 });
    } else {
      hitStop = 0.5;
      game.audio.play('se_failure', 0.5);
    }
  }

  function zoneAt(x, y) {
    if (y < LAMP_Y + 40) return -1;
    return x < W / 2 ? 0 : 1;
  }

  game.onPress(function (x, y) {
    armed = true;
    if (state !== S.PLAYING || over) return;
    var z = zoneAt(x, y);
    if (z < 0) { game.fx.burst(x, y, { color: C.paper, count: 3, speed: 70 }); game.audio.tone(200, 0.04, { wave: 'square', volume: 0.025 }); return; }
    var judged = answer(z === 0);
    if (!judged) {
      game.fx.burst(z === 0 ? OX : XX, BTN_Y, { color: C.paper, count: 4, speed: 90 });
      game.audio.tone(z === 0 ? 523 : 392, 0.05, { wave: 'triangle', volume: 0.03 });
    }
  });
  game.onTap(function () {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: '#000000', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function limb(x1, y1, x2, y2, x3, y3, w, col, jc) {
    game.draw.line(x1, y1, x2, y2, col, w);
    game.draw.line(x2, y2, x3, y3, col, w);
    game.draw.circle(x1, y1, w * 0.55, jc);
    game.draw.circle(x2, y2, w * 0.55, jc);
    game.draw.circle(x3, y3, w * 0.5, col);
  }

  // マネキン(腰の位置 x,y / 大きさ s)。pal = { body, joint, hi }
  function drawMannequin(x, y, s, p, pal) {
    var lw = 28 * s, aw = 24 * s;
    // 脚
    if (p.g) limb(x - 22 * s, y, x - 60 * s, y + 80 * s, x - 96 * s, y + 156 * s, lw, pal.body, pal.joint);
    else limb(x - 22 * s, y, x - 24 * s, y + 80 * s, x - 26 * s, y + 160 * s, lw, pal.body, pal.joint);
    limb(x + 22 * s, y, x + 24 * s, y + 80 * s, x + 26 * s, y + 160 * s, lw, pal.body, pal.joint);
    // 胴
    game.draw.rect(x - 50 * s, y - 168 * s, 100 * s, 172 * s, pal.body);
    game.draw.circle(x - 50 * s, y - 150 * s, 18 * s, pal.body);
    game.draw.circle(x + 50 * s, y - 150 * s, 18 * s, pal.body);
    game.draw.rect(x - 34 * s, y - 160 * s, 14 * s, 150 * s, pal.hi, 0.5);
    game.draw.circle(x, y - 4 * s, 30 * s, pal.joint);
    // 首と頭
    game.draw.rect(x - 12 * s, y - 196 * s, 24 * s, 32 * s, pal.joint);
    game.draw.circle(x, y - 232 * s, 42 * s, pal.body);
    game.draw.circle(x - 14 * s, y - 246 * s, 12 * s, pal.hi, 0.6);
    // 腕
    var sy = y - 150 * s, sx = 56 * s, L = ARM[p.l], R = ARM[p.r];
    limb(x - sx, sy, x - sx - L[0] * s, sy + L[1] * s, x - sx - L[2] * s, sy + L[3] * s, aw, pal.body, pal.joint);
    limb(x + sx, sy, x + sx + R[0] * s, sy + R[1] * s, x + sx + R[2] * s, sy + R[3] * s, aw, pal.body, pal.joint);
  }

  var PAL_MASTER = { body: '#f6f1e6', joint: '#d9a73a', hi: '#ffffff' };
  var PAL_APPR = { body: '#c8935a', joint: '#7a4e2a', hi: '#ecc08a' };
  var PAL_DIM_M = { body: '#8fa596', joint: '#6f8576', hi: '#a9bdb0' };
  var PAL_DIM_A = { body: '#6f8a6c', joint: '#56705a', hi: '#87a083' };
  var PAL_INK = { body: '#3a2a1c', joint: '#3a2a1c', hi: '#3a2a1c' };
  var PAL_HIT = { body: '#ffffff', joint: '#ffffff', hi: '#ffffff' };
  var NEUTRAL = { l: 0, r: 0, g: 0 };

  function nowBeat() { return songT / SPB; }
  function roundNow() { var b = nowBeat(); return b < 4 ? -1 : clamp(Math.floor((b - 4) / 8), 0, ROUNDS - 1); }

  function drawRoom(t) {
    // フェルトの壁(縫い目の縁取り)と木目の作業台
    game.draw.gradient(0, H * 0.68, [[0, C.felt], [1, C.felt2]]);
    for (var sx = 40; sx < W - 40; sx += 36) {
      game.draw.line(sx, 252, sx + 18, 252, C.stitch, 3);
      game.draw.line(sx, H * 0.68 - 24, sx + 18, H * 0.68 - 24, C.stitch, 3);
    }
    game.draw.gradient(H * 0.68, H, [[0, '#d6a46a'], [0.08, C.wood], [1, '#8a5a30']]);
    for (var g = 0; g < 14; g++) {
      var gy = H * 0.69 + g * 44 + Math.sin(g * 1.7) * 8;
      game.draw.line(0, gy, W, gy + Math.sin(g) * 10, C.woodD, 2);
    }
    game.draw.rect(0, H * 0.68, W, 10, '#f0c890', 0.6);
    for (var side = 0; side < 2; side++) {
      var rack = side ? W - 178 : 57;
      game.draw.rect(rack, 402, 121, 15, C.woodD);
      for (var spool = 0; spool < 3; spool++) {
        var xx = rack + 9 + spool * 36;
        game.draw.rect(xx, 372, 23, 29, spool % 2 ? C.ngD : C.okD);
        game.draw.rect(xx - 4, 369, 31, 6, C.wood);
        game.draw.rect(xx - 4, 397, 31, 6, C.wood);
      }
    }
    // 天井のスポットライト(拍で明るむ)
    game.draw.circle(MX, MY - 120, 260, '#fff6d0', 0.05 + 0.05 * beatFlash);
    game.draw.circle(AX, MY - 120, 260, '#fff6d0', 0.05 + 0.05 * beatFlash);
  }

  function pedestal(x, y, w, top, side) {
    game.draw.rect(x - w / 2, y, w, 26, top);
    game.draw.rect(x - w / 2, y, w, 6, '#ffffff', 0.35);
    game.draw.rect(x - w / 2 + 10, y + 26, w - 20, 60, side);
    game.draw.rect(x - w / 2 + 10, y + 80, w - 20, 6, '#000000', 0.3);
  }

  function drawBoard(t) {
    // コルクの型紙ボード: お手本の3つのポーズが1枚ずつピンで留まる
    var bx = 110, by = 262, bw = W - 220, bh = 300;
    game.draw.rect(bx - 12, by - 12, bw + 24, bh + 24, C.woodD);
    game.draw.rect(bx, by, bw, bh, C.cork);
    for (var d = 0; d < 60; d++) game.draw.rect(bx + (d * 97) % bw, by + (d * 53) % bh, 5, 5, C.corkD, 0.7);
    game.draw.rect(bx, by, bw, 8, '#ffffff', 0.15);
    var k = roundNow(), b = nowBeat();
    if (k < 0) return;
    var hidden = k === 2 && b >= callBeat(2, 3);
    var hl = cur < ANS.length && ANS[cur].k === k && b >= respBeat(k, 0) - 0.02 ? ANS[cur].i : -1;
    for (var i = 0; i < 3; i++) {
      var cx = bx + bw * (i + 0.5) / 3, cy = by + bh / 2;
      if (b < callBeat(k, i)) {
        game.draw.rect(cx - 96, cy - 120, 192, 240, C.corkD, 0.35);
        continue;
      }
      var lift = hl === i ? -10 : 0;
      game.draw.rect(cx - 92, cy - 116 + 10, 192, 240, '#000000', 0.3);
      if (hidden) {
        game.draw.rect(cx - 100, cy - 124 + lift, 192, 240, C.velvet);
        for (var hx = 0; hx < 6; hx++) game.draw.line(cx - 90 + hx * 34, cy - 114 + lift, cx - 90 + hx * 34, cy + 106 + lift, C.velvetL, 4);
      } else {
        game.draw.rect(cx - 100, cy - 124 + lift, 192, 240, C.paper);
        game.draw.rect(cx - 100, cy - 124 + lift, 192, 12, '#ffffff', 0.6);
        drawMannequin(cx - 4, cy + 10 + lift, 0.36, P[k][i], PAL_INK);
      }
      if (hl === i) {
        var on = 0.5 + 0.5 * Math.sin(t * 14);
        game.draw.rect(cx - 106, cy - 130 + lift, 204, 8, C.gold, on);
        game.draw.rect(cx - 106, cy + 112 + lift, 204, 8, C.gold, on);
      }
      game.draw.circle(cx - 4, cy - 116 + lift, 12, C.ng);
      game.draw.circle(cx - 8, cy - 120 + lift, 4, '#ffffff', 0.7);
      // 判定済みのハンコ
      var aj = k * 3 + i;
      if (ANS[aj] && ANS[aj].res >= 0) drawMark(cx + 60, cy + 80 + lift, 30, ANS[aj].res === 0 ? -1 : (ANS[aj].same ? 1 : 2));
    }
  }

  function drawMark(x, y, r, kind) {
    if (kind === 1) { game.draw.circle(x, y, r, C.ok); game.draw.circle(x, y, r * 0.6, C.paper); }
    else if (kind === 2) { game.draw.line(x - r, y - r, x + r, y + r, C.ng, r * 0.45); game.draw.line(x + r, y - r, x - r, y + r, C.ng, r * 0.45); }
    else { game.draw.line(x - r, y, x + r, y, '#6b5a4a', r * 0.4); }
  }

  function drawStage(t) {
    var b = nowBeat(), k = roundNow();
    pedestal(MX, MY + 196, 300, C.velvetL, C.velvet);
    pedestal(AX, MY + 196, 300, '#e0b07a', C.woodD);
    // お手本(白): お手本の小節の1〜3拍目でポーズ
    var mp = NEUTRAL, mOn = false;
    var ap = NEUTRAL, aOn = false;
    if (k >= 0) {
      var i = Math.floor(b - (4 + 8 * k));
      if (i >= 0 && i < 3) { mp = P[k][i]; mOn = true; }
      else if (i === 3) { mp = P[k][2]; mOn = true; }
      var ia = Math.floor(b - respBeat(k, 0));
      if (ia >= 0 && ia < 3) { ap = Q[k][ia]; aOn = true; }
    }
    var ms = 1.2 * (1 + 0.06 * popM * (mOn ? 1 : 0));
    var as = 1.2 * (1 + 0.06 * popA * (aOn ? 1 : 0)) * (hitStop > 0 ? 1.12 : 1);
    var idle = Math.sin(t * 2.2) * 4;
    drawMannequin(MX, MY + idle * (mOn ? 0 : 1), ms, mp, mOn || !running ? PAL_MASTER : PAL_DIM_M);
    drawMannequin(AX, MY - idle * (aOn ? 0 : 1), as, ap, hitStop > 0 ? PAL_HIT : (aOn || !running ? PAL_APPR : PAL_DIM_A));
    if (hitStop > 0) game.draw.circle(AX, MY - 100, 230, '#ffffff', 0.3 * clamp(hitStop / HIT_STOP, 0, 1));
    // 見習いの胸に押されるハンコ
    if (stampT > 0) {
      var sc = 1 + (stampT - 0.3) * 2;
      drawMark(AX, MY - 90, 70 * clamp(sc, 1, 1.4), stampKind);
    }
    // 交代の合図: 今どちらの番か(ベルの小節頭で光る)
    var callNow = k >= 0 && b < respBeat(k, 0);
    game.draw.circle(callNow ? MX : AX, MY + 254, 16, C.gold, 0.5 + 0.5 * beatFlash);
  }

  function glossBtn(x, y, r, base, dark, kind, pressed) {
    var py = pressed ? 10 : 0;
    game.draw.circle(x, y + 18, r, '#000000', 0.35);
    game.draw.circle(x, y + py, r, dark);
    game.draw.circle(x, y + py - 8, r - 10, base);
    game.draw.circle(x, y + py - r * 0.4, r * 0.62, '#ffffff', 0.18);
    game.draw.circle(x, y + py - r * 0.52, r * 0.38, '#ffffff', 0.22);
    if (kind === 1) { game.draw.circle(x, y + py - 6, r * 0.5, '#ffffff'); game.draw.circle(x, y + py - 6, r * 0.32, base); }
    else {
      var q = r * 0.4;
      game.draw.line(x - q, y + py - 6 - q, x + q, y + py - 6 + q, '#ffffff', r * 0.2);
      game.draw.line(x + q, y + py - 6 - q, x - q, y + py - 6 + q, '#ffffff', r * 0.2);
    }
  }

  function drawButtons(t) {
    // 返しの拍が近づくと、両ボタンの周りの輪が縮んで拍の頭で閉じる(予告)
    if (running && cur < ANS.length) {
      var T = ANS[cur].b * SPB, u = (T - songT) / SPB;
      if (u >= -GOOD_W / SPB && u <= 1) {
        var rr = BTN_R + 14 + 110 * Math.max(0, u);
        game.draw.circle(OX, BTN_Y, rr, C.gold, 0.18 + 0.3 * (1 - u));
        game.draw.circle(XX, BTN_Y, rr, C.gold, 0.18 + 0.3 * (1 - u));
      }
    }
    glossBtn(OX, BTN_Y, BTN_R, C.ok, C.okD, 1, pressT[0] > 0);
    glossBtn(XX, BTN_Y, BTN_R, C.ng, C.ngD, 2, pressT[1] > 0);
    if (state === S.PLAYING && !over) {
      var due = running && cur < ANS.length && Math.abs(songT - ANS[cur].b * SPB) <= GOOD_W;
      label('同じ', OX, BTN_Y + BTN_R + 48, 38, C.ink);
      label('違う', XX, BTN_Y + BTN_R + 48, 38, C.ink);
      var stage = roundNow();
      var response = stage >= 0 && nowBeat() >= respBeat(stage, 0);
      label(due ? '今、○か×を押す' : response ? '右の人形と型紙を見比べる' : '左の人形のポーズを見る', W / 2, H * 0.964, 37, C.ink);
    }
    // ボタンの間に見習い本人
    var stamping = pressT[0] > 0 || pressT[1] > 0;
    var nod = running ? Math.round(beatFlash * 2) * 6 : Math.round(Math.sin(t * 3) * 6);
    game.draw.circle(W / 2, BTN_Y + 78, 54, '#000000', 0.25);
    game.draw.sprite(stamping ? APP_B : APP_A, hitStop > 0 ? APAL_HIT : APAL, W / 2, BTN_Y + 14 + nod, 9, { anchor: 'center', flipX: pressT[1] > pressT[0] });
  }

  function drawLamps(t) {
    // 1回ぶん2小節の拍ランプ: 金=お手本のポーズ / ベル / 木=見習いのポーズ / 判定の拍(○×の結果)
    var k = Math.max(0, roundNow()), b = nowBeat();
    game.draw.rect(40, LAMP_Y - 44, W - 80, 88, '#3a2414', 0.85);
    game.draw.rect(40, LAMP_Y - 44, W - 80, 6, '#ffffff', 0.15);
    for (var i = 0; i < 8; i++) {
      var x = 110 + i * 123, beat = 4 + 8 * k + i;
      var on = running && Math.floor(b) === beat;
      var col = i < 3 ? C.gold : i === 3 ? C.paper : i === 4 ? C.wood : '#8a6a4a';
      game.draw.circle(x, LAMP_Y, on ? 30 : 24, col, on ? 1 : 0.55);
      if (i >= 5) {
        var a = ANS[k * 3 + i - 5];
        if (a && a.res >= 0) drawMark(x, LAMP_Y, 14, a.res === 0 ? -1 : (a.same ? 1 : 2));
      }
      if (on) game.draw.circle(x, LAMP_Y, 30 + 16 * beatFlash, '#ffffff', 0.3 * beatFlash);
    }
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 232, '#1a120a', 0.92);
    game.draw.rect(0, 226, W, 6, C.gold, 0.7);
    label('SCORE ' + score, 48, 66, 46, C.gold, 'left');
    label('BEST ' + prevBest, 48, 126, 30, C.paper, 'left');
    for (var m = 0; m < MISS_MAX; m++) {
      game.draw.sprite(BTNICON, { b: m < MISS_MAX - misses ? C.paper : '#4a3a2a' }, W - 76 - m * 86, 66, 11, { anchor: 'center' });
    }
    label(cur + ' / ' + ANS.length, W - 48, 136, 32, C.paper, 'right');
    if (combo >= 2) label('x' + combo, W / 2, 126, 40, C.ok);
    var progress = clamp(songT / (SONG_BEATS * SPB), 0, 1);
    game.draw.rect(48, 178, W - 96, 14, '#4a3a2a');
    game.draw.rect(48, 178, (W - 96) * progress, 14, C.gold);
    game.draw.rect(48, 178, (W - 96) * progress, 4, '#ffffff', 0.4);
  }

  function drawScene(t) {
    drawRoom(t);
    drawBoard(t);
    drawStage(t);
    drawLamps(t);
    drawButtons(t);
    if (flashT > 0) game.draw.rect(0, 0, W, H, C.ng, 0.16 * flashT / HIT_STOP);
  }

  // ---- ATTRACT: 実ロジックで 見習いのポーズを見て次の拍の頭で○×を叩く → 1回だけ押し間違えてMISS ----
  var demo = { t: 0, x: W / 2, y: BTN_Y + 60, press: false, fired: -1 };
  var DEMO_LEN = 10 * SPB;
  var DEMO_WRONG = 1;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.fired = -1; demo.x = W / 2; demo.y = BTN_Y + 60; }
    stepPlay(dt);
    demo.press = false;
    if (cur < ANS.length) {
      var a = ANS[cur], T = a.b * SPB;
      var choice = cur === DEMO_WRONG ? !a.same : a.same;
      var tx = choice ? OX : XX;
      if (songT >= T - SPB * 0.5) {
        demo.x += (tx - demo.x) * Math.min(1, dt * 12);
        demo.y += (BTN_Y + 20 - demo.y) * Math.min(1, dt * 12);
      }
      demo.press = songT >= T - 0.1;
      if (songT >= T - 0.01 && demo.fired !== cur) { demo.fired = cur; answer(choice); }
    }
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (beatFlash > 0) beatFlash -= dt * 3;
    if (popM > 0) popM -= dt * 6;
    if (popA > 0) popA -= dt * 6;
    if (stampT > 0) stampT -= dt;
    if (pressT) { if (pressT[0] > 0) pressT[0] -= dt; if (pressT[1] > 0) pressT[1] -= dt; }

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 15 });
      game.draw.rect(0, 0, W, 236, '#1a120a', 0.94);
      label(GAME_TITLE, W / 2, 92, 84 + Math.sin(t * 3) * 3, C.gold);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 34, C.paper);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.965, 42, C.gold);
      else label('TAP TO START', W / 2, H * 0.965, 40, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      game.draw.rect(90, H * 0.27, W - 180, H * 0.3, '#1a120a', 0.94);
      game.draw.rect(90, H * 0.27, W - 180, 8, won ? C.gold : C.ng);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.32, 96, won ? C.gold : C.ng);
      label('SCORE ' + score, W / 2, H * 0.38, 58, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.425, 32, C.paper);
      if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.47, 54, C.gold);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.47, 42, C.white);
      if (!won) label('あと' + Math.max(1, ANS.length - cur) + '回!', W / 2, H * 0.52, 50, C.ng);
      else label('COMBO x' + maxCombo, W / 2, H * 0.52, 46, C.ok);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.965, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, checks: ANS.length, spotted: spotted, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) startClock(0);
    } else {
      stepPlay(dt);
      if (!over && songT > TIME_LIMIT) finish(misses < MISS_MAX);
    }

    drawScene(t);
    drawHud(t);
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.4, 110, C.gold);
    if (over && won) label('FINISH', W / 2, H * 0.4, 100, C.gold);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
