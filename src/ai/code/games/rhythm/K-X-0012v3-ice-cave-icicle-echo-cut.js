// K-X-0012v3-ice-cave-icicle-echo-cut.js
// つららの返し切り — 親方が1小節で拍ごとに見せた鋸の向きを覚え、次の小節で同じ拍に8方向から伸びてくるつららを同じ向きの一線で切り落とす
// 操作: 青い小節は親方の番(見るだけ)。つららが洞窟の壁から伸び、拍の頭に親方の青い鋸の線(横・縦・斜め2種のどれか)が切り口を通る。その向きが上の札に一枚ずつ刻まれる。金の小節は自分の番で、同じ拍に同じ場所のつららが伸びてくるので、切り口(点線の輪が縮み切る所)を親方と同じ向きの線でなぞり抜く。拍の頭からのずれでPERFECT/GOOD。向き違い(30度以上)・早すぎ・遅すぎはつららが割れてMISS、切り逃すとつららが真ん中の作業台まで伸びてMISS。最後の組は自分の番で札が霜で隠れる(覚えて切る)。親方の番になぞっても罰なし
// 終わり: 100BPM・親方と自分の3往復6小節(約14秒・自分の切り9本)を通してMISS 3回以内ならCLEAR(判定点+連続+揃い切りBONUS)。MISS 4回で作業台がつららに埋もれてGAME OVER
// @mechanic: slice
// @theme: ice_cave_icicle_echo_cut
// 世界観: 青く凍った洞窟の奥の作業場で、見習いのつらら職人が、天井と壁と床から8方向に伸びるつららを、親方が一小節で見せた氷挽き鋸の向きどおりに次の小節で切り落とし、氷細工の材料を集める
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・切り落とした本数・PERFECT/GOOD/MISS数・向き違いの数・最大コンボ
// スタイル: TOON SHADE
// @art-direction: ice
var STYLE = { bg: ['#14234a', '#1f3c74', '#2f5e9e'], main: ['#d6f6ff', '#6cbfe6', '#ffc94a'], accent: ['#ff6a4a', '#101828'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: 先に一回り大きい黒で輪郭、内側は明・暗の2色だけ。中間調を作らない(背景も硬い段のグラデ)
  var C = {
    night: STYLE.bg[0], wall: STYLE.bg[1], wallLite: STYLE.bg[2],
    ice: STYLE.main[0], iceShade: STYLE.main[1], gold: STYLE.main[2], goldShade: '#d08a1c',
    red: STYLE.accent[0], ink: STYLE.accent[1], white: '#ffffff',
    master: '#4aa8ff', masterShade: '#1f64c0', floor: '#a6dcf4', floorShade: '#74b6dc'
  };

  var TITLE = 'ICICLE ECHO';
  var BPM = 100;
  var SPB = 60 / BPM;              // 0.6秒
  var BAR = 4 * SPB;
  var TIME_LIMIT = 14.8;           // 6小節=14.4秒。放置でも READY 0.8 + 14.55 + 余韻 1.6 = 17秒で終わる
  var LEAD = 0.06;
  var PERFECT_W = 0.07, GOOD_W = 0.14, NEAR_W = 0.3;
  var MAX_MISS = 4;
  var HIT_STOP = 0.4;
  var CX = 540, CY = 930, R_WALL = 430, R_CUT = 250, TIP_IN = 90, R_TABLE = 92, CROSS_R = 55, ORI_TOL = 30;
  var ORI_ANG = [0, 90, -45, 45];  // 横・縦・右上がり・右下がり(画面座標の角度)
  var ORI_NOTE = ['E5', 'A5', 'C6', 'G5'];
  // 組ごとの切り: [拍(0-3), 方向0-7(0=上から時計回り), 鋸の向き]
  var PAIRS = [
    [[1, 0, 0], [3, 6, 1]],
    [[0, 2, 1], [1, 1, 3], [3, 7, 2]],
    [[0, 0, 2], [1, 3, 0], [2, 5, 1], [3, 6, 3]]
  ];
  var DEMO_PAIRS = [[[1, 0, 0], [3, 2, 1]]];
  var DEMO_WRONG = 1;              // デモは自分の番の2本目を斜めに切ってしまう(向き違いMISSの実演)

  var BASS_CALL = ['A2', 'E3', 'A2', 'E3'];
  var BASS_RESP = [['F2', 'C3', 'F2', 'C3'], ['G2', 'D3', 'G2', 'D3'], ['E2', 'B2', 'E2', 'G#2']];

  // ---- スプライト(輪郭k + 明暗2色) ----
  var MASTER_PAL = { k: '#101828', f: '#f4f4f4', g: '#a8b4c8', s: '#ffd6b0', w: '#ffffff', v: '#b8c8dc', r: '#e0503a', d: '#962a20' };
  var MASTER_A = [
    '...kkkkkk...',
    '..kffffffk..',
    '.kffggggffk.',
    '.kfssssssfk.',
    '.kfsksskssk.',
    '.kfsssssssk.',
    '.kwwwsswwwk.',
    '.kwwwwwwwwk.',
    '..kwwvvwwk..',
    '.kkrrwwrrkk.',
    'krrrrvvrrrrk',
    'krrddrrddrrk',
    'krrrrrrrrrrk',
    '.kkkkkkkkkk.'
  ];
  var MASTER_B = MASTER_A.slice(0, 6).concat(['.kwwwkkwwwk.', '.kwwwkkwwwk.']).concat(MASTER_A.slice(8));
  var CRAFT_PAL = { k: '#101828', o: '#ffb03a', p: '#c06a1a', s: '#ffd6b0', t: '#d09a78', b: '#3a8ad8', n: '#1f5a9e', w: '#ffffff' };
  var CRAFT_A = [
    '....kkkk....',
    '...kwoook...',
    '..koooooopk.',
    '..kppppppk..',
    '.ksssssssk..',
    '.kskssskstk.',
    '.ksssssstk..',
    '..kssttttk..',
    '.kbbbbbbbbk.',
    'kbbwwbbbbnnk',
    'kbbbbbbbbnnk',
    'kbbbbbbbbnnk',
    '.kkkk..kkkk.'
  ];
  var CRAFT_B = CRAFT_A.slice(0, 7).concat(['..ksskktk...']).concat(CRAFT_A.slice(8));
  var CRAFT_OOPS = CRAFT_A.slice(0, 5).concat(['.kswksswktk.', '.kskkskkstk.', '..kskkktk...']).concat(CRAFT_A.slice(8));

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, bars, cuts, respTotal, endT, running, songT, beatN, schedBar, readyT, beatPulse;
  var stroke, trail, mstrokes, pieces, stopT, failCut, failX, failY, oopsT, craftAct, masterAct, judgeW, judgeT, judgeX, judgeY;
  var score, perfects, goods, misses, wrongs, cutOk, combo, maxCombo, over, won, outroT, prevBest, barOk, barMiss, bonusN, mile;

  function initGame(isDemo) {
    demoMode = !!isDemo;
    var pairs = demoMode ? DEMO_PAIRS : PAIRS;
    bars = pairs.length * 2;
    cuts = []; respTotal = 0;
    for (var p = 0; p < pairs.length; p++) {
      for (var side = 0; side < 2; side++) {
        for (var c = 0; c < pairs[p].length; c++) {
          var sp = pairs[p][c], bar = p * 2 + side;
          cuts.push({ bar: bar, beat: sp[0], d: sp[1], ori: sp[2], t: (bar * 4 + sp[0]) * SPB, call: side === 0, pair: p, n: c, res: '', resT: 0 });
          if (side === 1) respTotal++;
        }
      }
    }
    endT = bars * BAR;
    running = false; songT = 0; beatN = -1; schedBar = 0;
    readyT = demoMode ? 0 : 0.8;
    beatPulse = 0;
    stroke = null; trail = []; mstrokes = []; pieces = [];
    stopT = 0; failCut = null; failX = CX; failY = CY; oopsT = 0; craftAct = 0; masterAct = 0;
    judgeW = ''; judgeT = 0; judgeX = CX; judgeY = CY;
    score = 0; perfects = 0; goods = 0; misses = 0; wrongs = 0; cutOk = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; barOk = 0; barMiss = 0; bonusN = 0; mile = false;
    if (demoMode) { running = true; songT = 0; }
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // 伴奏(オリジナル): 親方の小節は切りの拍に旋律の音(鋸の向きごとの音程)、自分の小節はベースだけ(切ると同じ音が返る)
  function playBar(b) {
    if (demoMode || over || b >= bars) return;
    var mel = [], bass = [];
    var isCall = b % 2 === 0;
    for (var i = 0; i < 4; i++) {
      var note = 'R';
      if (isCall) for (var j = 0; j < cuts.length; j++) if (cuts[j].bar === b && cuts[j].beat === i) note = ORI_NOTE[cuts[j].ori];
      mel.push([note, 1]);
      bass.push([isCall ? BASS_CALL[i] : BASS_RESP[Math.floor(b / 2) % 3][i], 1]);
    }
    game.audio.melody(mel, { tempo: BPM, wave: 'triangle', volume: 0.12, bass: bass, bassWave: 'square', bassVolume: 0.05 });
  }

  // ---- 拍クロック(1本だけ) ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; beatPulse = 1; }
  }

  function axis(d) { var a = -Math.PI / 2 + d * Math.PI / 4; return { a: a, cs: Math.cos(a), sn: Math.sin(a) }; }
  function cutPoint(c) { var ax = axis(c.d); return { x: CX + ax.cs * R_CUT, y: CY + ax.sn * R_CUT }; }
  function tipR(c, t) {
    var t0 = c.t - SPB;
    if (t < t0) return R_WALL;
    if (t <= c.t) return R_WALL - (R_WALL - (R_CUT - TIP_IN)) * ((t - t0) / SPB);
    return Math.max(R_TABLE + 10, (R_CUT - TIP_IN) - ((R_CUT - TIP_IN) - R_TABLE) * Math.min(1, (t - c.t) / 0.3));
  }
  function curBarOf(t) { return Math.max(0, Math.floor(t / BAR)); }

  function say(word, x, y) { judgeW = word; judgeT = 0.45; judgeX = x; judgeY = y; }

  function spawnPiece(c, messy) {
    var ax = axis(c.d), p = cutPoint(c);
    pieces.push({ x: p.x, y: p.y, a: ax.a + Math.PI, vx: -ax.cs * 120 + (messy ? game.random(-160, 160) : 0), vy: -ax.sn * 120 - 260, spin: messy ? game.random(-9, 9) : game.random(-3, 3), len: TIP_IN, t: 0 });
  }

  function addHit(perfect, c) {
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    cutOk++; barOk++;
    var pts = perfect ? 120 + combo * 10 : 60 + combo * 5;
    score += pts;
    c.res = 'ok'; c.resT = songT;
    craftAct = 0.25;
    var p = cutPoint(c);
    spawnPiece(c, false);
    say(perfect ? 'PERFECT' : 'GOOD', p.x, p.y - 100);
    if (!demoMode) game.feedback.good(p.x, p.y, { text: '+' + pts, color: perfect ? C.gold : C.ice, count: perfect ? 14 : 8, volume: 0.45 });
    else game.fx.burst(p.x, p.y, { color: C.ice, count: 10, speed: 320 });
    sfx(ORI_NOTE[c.ori], 0.18, { wave: 'triangle', volume: 0.12 });
    sfx(2160, 0.09, { wave: 'sine', volume: 0.065, slide: -740 });
    if (!demoMode && !mile && cutOk >= 5) {
      mile = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(cutOk + ' / ' + respTotal, CX, CY, { color: C.gold, size: 88 });
    }
  }

  function addMiss(c, x, y, word) {
    misses++; combo = 0; barMiss++;
    stopT = HIT_STOP; failCut = c; failX = x; failY = y; oopsT = 0.8;
    say(word || 'MISS', x, y - 100);
    sfx(150, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -60 });
    if (!demoMode) game.audio.play('se_break', 0.35);
  }

  // ---- 線を引く(実入力とデモで共通) ----
  function strokeStart(x, y) {
    stroke = { pts: [{ x: x, y: y }] };
    trail.push({ x: x, y: y, t: game.time.elapsed, cut: true });
    sfx(1400, 0.03, { wave: 'triangle', volume: 0.03, slide: -500 });
  }
  function strokeEnd() { stroke = null; }
  function strokeMove(x, y) {
    if (!stroke) return 'none';
    stroke.pts.push({ x: x, y: y });
    trail.push({ x: x, y: y, t: game.time.elapsed });
    if (stroke.pts.length > 40) stroke.pts.shift();
    if (!running || over) return 'none';
    // 120px前の点から今の点までを「一線」として向きと通過を見る
    var back = stroke.pts[0];
    for (var i = stroke.pts.length - 1; i >= 0; i--) {
      var q = stroke.pts[i];
      if (Math.hypot(x - q.x, y - q.y) >= 120) { back = q; break; }
    }
    var vx = x - back.x, vy = y - back.y, len = Math.hypot(vx, vy);
    if (len < 36) return 'wait';
    var best = null, bd = 1e9;
    for (var j = 0; j < cuts.length; j++) {
      var c = cuts[j];
      if (c.res || c.call) continue;
      var off = songT - c.t;
      if (off < -NEAR_W || off > GOOD_W) continue;
      var p = cutPoint(c), d = distSeg(p.x, p.y, back.x, back.y, x, y);
      if (d > CROSS_R) continue;
      if (d < bd) { bd = d; best = c; }
    }
    if (!best) return 'free';
    var ang = Math.atan2(vy, vx) * 180 / Math.PI;
    var delta = (((ang - ORI_ANG[best.ori]) % 180) + 180) % 180;
    if (delta > 90) delta = 180 - delta;
    var off2 = songT - best.t, cp = cutPoint(best);
    if (Math.abs(off2) > GOOD_W) { best.res = 'crack'; best.resT = songT; spawnPiece(best, true); addMiss(best, cp.x, cp.y); return 'miss'; }
    if (delta > ORI_TOL) { best.res = 'crack'; best.resT = songT; wrongs++; spawnPiece(best, true); addMiss(best, cp.x, cp.y); return 'miss'; }
    addHit(Math.abs(off2) <= PERFECT_W, best);
    return 'ok';
  }
  function distSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    var u = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    return Math.hypot(px - (ax + dx * u), py - (ay + dy * u));
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    stroke = null;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      game.fx.flash(C.ice, 0.2);
      for (var i = 0; i < 7; i++) game.fx.burst(game.random(180, 900), game.random(520, 1300), { color: i % 2 ? C.gold : C.ice, count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function onBarEnd(b) {
    // 自分の番の小節を全部切れたら揃い切りBONUS
    if (demoMode || b % 2 === 0) { barOk = 0; barMiss = 0; return; }
    if (barMiss === 0 && barOk > 0) {
      bonusN++;
      score += 150 * barOk;
      game.audio.play('se_powerup', 0.4);
      game.fx.popup('BONUS +' + (150 * barOk), CX, CY - 80, { color: C.gold, size: 70 });
    }
    barOk = 0; barMiss = 0;
  }

  var lastBar = -1;
  function tickWorld(dt) {
    stepClock(dt);
    var now = game.time.elapsed;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 3.5);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (craftAct > 0) craftAct -= dt;
    if (masterAct > 0) masterAct -= dt;
    while (trail.length && now - trail[0].t > 0.28) trail.shift();
    for (var m = mstrokes.length - 1; m >= 0; m--) { mstrokes[m].t += dt; if (mstrokes[m].t > 0.6) mstrokes.splice(m, 1); }
    for (var k = pieces.length - 1; k >= 0; k--) {
      var pc = pieces[k];
      pc.t += dt; pc.vy += 1400 * dt; pc.x += pc.vx * dt; pc.y += pc.vy * dt; pc.a += pc.spin * dt;
      if (pc.t > 1.4) pieces.splice(k, 1);
    }
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        if (!demoMode) game.feedback.bad(failX, failY, { text: null, shake: 10 });
        else { game.fx.shake(6, 0.15); game.fx.burst(failX, failY, { color: C.red, count: 8, speed: 220 }); }
        failCut = null;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    var cb = curBarOf(songT);
    if (cb !== lastBar) { if (lastBar >= 0) onBarEnd(lastBar); lastBar = cb; }
    for (var i = 0; i < cuts.length; i++) {
      var c = cuts[i];
      if (c.res) continue;
      if (c.call && songT >= c.t) {
        // 親方の切り(手本)
        c.res = 'master'; c.resT = songT;
        masterAct = 0.3;
        mstrokes.push({ x: cutPoint(c).x, y: cutPoint(c).y, ang: ORI_ANG[c.ori], t: 0 });
        spawnPiece(c, false);
        game.fx.burst(cutPoint(c).x, cutPoint(c).y, { color: C.master, count: 6, speed: 200 });
      } else if (!c.call && songT > c.t + GOOD_W) {
        c.res = 'grow'; c.resT = songT;
        var ax = axis(c.d);
        addMiss(c, CX + ax.cs * (R_TABLE + 30), CY + ax.sn * (R_TABLE + 30));
      }
    }
    if (!demoMode && songT >= endT + 0.15 && stopT <= 0) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT + 0.6) finish(false);
  }

  // ---- 描画(トゥーン: 黒い輪郭 → 明 → 暗) ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(4, sz * 0.07);
    game.draw.text(str, x - o, y, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y - o, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function toonLine(x1, y1, x2, y2, col, w) {
    game.draw.line(x1, y1, x2, y2, C.ink, w + 10);
    game.draw.line(x1, y1, x2, y2, col, w);
  }
  function toonCircle(x, y, r, lite, shade) {
    game.draw.circle(x, y, r + 6, C.ink);
    game.draw.circle(x, y, r, lite);
    game.draw.circle(x + r * 0.28, y + r * 0.28, r * 0.62, shade);
  }
  // つらら: 根元(r0)から先(r1)へ。太さは refTip を先とした形で決める
  function drawIcicle(a, r0, r1, refTip, white) {
    var len = r0 - r1;
    if (len < 6) return;
    var cs = Math.cos(a), sn = Math.sin(a);
    var px = -sn, py = cs;
    if (px + py < 0) { px = -px; py = -py; }
    var n = Math.max(3, Math.floor(len / 9));
    var pass, i, r, w, x, y;
    for (pass = 0; pass < 3; pass++) {
      for (i = 0; i <= n; i++) {
        r = r0 - len * (i / n);
        w = 5 + 34 * Math.max(0, Math.min(1, (r - refTip) / Math.max(1, R_WALL - refTip)));
        x = CX + cs * r; y = CY + sn * r;
        if (pass === 0) game.draw.circle(x, y, w + 6, C.ink);
        else if (pass === 1) game.draw.circle(x, y, w, white ? C.white : C.ice);
        else if (!white && w > 9) game.draw.circle(x + px * w * 0.4, y + py * w * 0.4, w * 0.5, C.iceShade);
      }
    }
  }
  function drawPiece(pc) {
    var cs = Math.cos(pc.a), sn = Math.sin(pc.a), n = 8, pass, i, u, w;
    for (pass = 0; pass < 2; pass++) {
      for (i = 0; i <= n; i++) {
        u = i / n; w = 4 + 18 * (1 - u);
        var x = pc.x + cs * pc.len * u, y = pc.y + sn * pc.len * u;
        game.draw.circle(x, y, pass === 0 ? w + 5 : w, pass === 0 ? C.ink : C.ice);
      }
    }
  }

  function drawCave() {
    var t = game.time.elapsed;
    // 硬い段のグラデ(セル調の空気遠近)
    game.draw.gradient(0, H, [[0, C.night], [0.3, C.night], [0.3, C.wall], [0.7, C.wall], [0.7, '#183266'], [1, '#183266']]);
    // 遠景: 奥の氷柱の並び(段ごとに2色)
    for (var i = 0; i < 12; i++) {
      var x = i * 96 + 20, hh = 90 + (i * 47) % 120;
      game.draw.rect(x - 4, 230, 52, hh + 4, C.ink);
      game.draw.rect(x, 230, 44, hh, C.wallLite);
      game.draw.rect(x + 26, 230, 18, hh, C.wall);
    }
    // 部屋(壁の輪 → 床)
    game.draw.circle(CX, CY, R_WALL + 70, C.ink);
    game.draw.circle(CX, CY, R_WALL + 62, C.wallLite);
    game.draw.circle(CX + 18, CY + 18, R_WALL + 40, C.wall);
    game.draw.circle(CX, CY, R_WALL + 6, C.ink);
    game.draw.circle(CX, CY, R_WALL, C.floor);
    game.draw.circle(CX + 60, CY + 60, R_WALL - 70, C.floorShade);
    for (var facet = 0; facet < 16; facet++) {
      var fa = facet * Math.PI / 8 + 0.08;
      var fb = fa + 0.17;
      var inner = R_WALL + 15;
      var outer = R_WALL + 58;
      game.draw.line(CX + Math.cos(fa) * inner, CY + Math.sin(fa) * inner, CX + Math.cos(fb) * outer, CY + Math.sin(fb) * outer, C.ice, 7, 0.45);
      game.draw.line(CX + Math.cos(fb) * outer, CY + Math.sin(fb) * outer, CX + Math.cos(fb + 0.14) * (outer - 12), CY + Math.sin(fb + 0.14) * (outer - 12), C.white, 4, 0.42);
    }
    // 切り口の輪(拍で脈打つ)
    var rp = R_CUT + beatPulse * 8;
    for (var k = 0; k < 56; k++) {
      var a = k / 56 * Math.PI * 2;
      game.draw.circle(CX + Math.cos(a) * rp, CY + Math.sin(a) * rp, 4, C.ink, 0.35);
    }
    // 8方向のつららの根(壁の氷のこぶ)
    for (var d = 0; d < 8; d++) {
      var ax = axis(d);
      toonCircle(CX + ax.cs * (R_WALL + 8), CY + ax.sn * (R_WALL + 8), 30, C.ice, C.iceShade);
    }
    // 中央の作業台(切ったつららが積まれていく)
    toonCircle(CX, CY, R_TABLE, '#c88a52', '#8a5a30');
    for (var s = 0; s < Math.min(cutOk, 9); s++) {
      var sx = CX - 56 + (s % 5) * 28, sy = CY - 14 + Math.floor(s / 5) * 30;
      game.draw.rect(sx - 4, sy - 16, 18, 34, C.ink);
      game.draw.rect(sx, sy - 12, 10, 26, C.ice);
    }
    // 灯り(ゆらぐ)
    game.draw.circle(CX, CY - R_TABLE - 4, 16 + Math.sin(t * 7) * 2, C.ink);
    game.draw.circle(CX, CY - R_TABLE - 4, 11 + Math.sin(t * 7) * 2, C.gold);
  }

  function drawIcicles() {
    var t = game.time.elapsed;
    for (var i = 0; i < cuts.length; i++) {
      var c = cuts[i], ax = axis(c.d);
      if (songT < c.t - SPB - 0.1) continue;
      var failing = failCut === c && stopT > 0;
      if (!c.res || c.res === 'grow' && (failing || songT - c.resT < 0.6)) {
        var r1 = tipR(c, songT);
        if (failing) r1 = tipR(c, c.resT);
        drawIcicle(ax.a, R_WALL, r1, r1, failing);
        // 根元の予告の光
        if (!c.res && songT < c.t) game.draw.circle(CX + ax.cs * (R_WALL - 6), CY + ax.sn * (R_WALL - 6), 18, c.call ? C.master : C.gold, 0.5 + 0.5 * Math.sin(t * 20));
        // 自分の番: 縮む点線の輪が拍の頭で切り口に重なる
        if (!c.call && !c.res) {
          var cp = cutPoint(c), toT = c.t - songT;
          var rr = 44 + Math.max(0, toT) / SPB * 150;
          for (var k = 0; k < 20; k++) {
            var a2 = k / 20 * Math.PI * 2;
            game.draw.circle(cp.x + Math.cos(a2) * rr, cp.y + Math.sin(a2) * rr, 6, C.ink);
            game.draw.circle(cp.x + Math.cos(a2) * rr, cp.y + Math.sin(a2) * rr, 4, C.gold);
          }
          game.draw.circle(cp.x, cp.y, 12 + beatPulse * 4, C.ink);
          game.draw.circle(cp.x, cp.y, 8, Math.floor(t * 8) % 2 ? C.white : C.gold);
        }
      } else {
        // 切った後の根元(壁へ引っ込む)
        var u = Math.min(1, (songT - c.resT) / 0.5);
        var stub = R_CUT + (R_WALL - R_CUT) * u;
        if (u < 1) drawIcicle(ax.a, R_WALL, stub, R_CUT - TIP_IN, failing);
        if (failing) {
          var fp = cutPoint(c);
          game.draw.circle(fp.x, fp.y, 70, C.white, 0.85);
          drawIcicle(ax.a, R_CUT + 40, R_CUT - TIP_IN - 30, R_CUT - TIP_IN - 30, true);
        }
      }
    }
    for (var p = 0; p < pieces.length; p++) drawPiece(pieces[p]);
    // 親方の青い鋸の線
    for (var m = 0; m < mstrokes.length; m++) {
      var ms = mstrokes[m], ra = ms.ang * Math.PI / 180, L = 190 * Math.min(1, ms.t / 0.08 + 0.3);
      var dx = Math.cos(ra) * L, dy = Math.sin(ra) * L;
      game.draw.line(ms.x - dx, ms.y - dy, ms.x + dx, ms.y + dy, C.ink, 26);
      game.draw.line(ms.x - dx, ms.y - dy, ms.x + dx, ms.y + dy, C.master, 14);
      game.draw.line(ms.x - dx * 0.8, ms.y - dy * 0.8, ms.x + dx * 0.8, ms.y + dy * 0.8, C.white, 4);
    }
    // 自分の金の鋸の線
    for (var j = 1; j < trail.length; j++) {
      if (trail[j].cut) continue;
      game.draw.line(trail[j - 1].x, trail[j - 1].y, trail[j].x, trail[j].y, C.ink, 26);
    }
    for (var j2 = 1; j2 < trail.length; j2++) {
      if (trail[j2].cut) continue;
      game.draw.line(trail[j2 - 1].x, trail[j2 - 1].y, trail[j2].x, trail[j2].y, C.gold, 14);
    }
  }

  function drawTop() {
    var t = game.time.elapsed;
    var cb = curBarOf(songT), isCall = cb % 2 === 0, pair = Math.floor(cb / 2);
    var callOn = running && cb < bars && isCall;
    // 親方(左上)
    var mb = callOn ? beatPulse * 10 + Math.sin(t * 3) * 3 : Math.sin(t * 1.5) * 2;
    game.draw.rect(40, 290, 200, 150, C.ink);
    game.draw.rect(46, 296, 188, 138, callOn ? C.master : '#2a4a86');
    game.draw.rect(46, 380, 188, 54, callOn ? C.masterShade : '#1a2e5c');
    game.draw.sprite(masterAct > 0 ? MASTER_B : MASTER_A, MASTER_PAL, 140, 360 - mb, 9, { anchor: 'center' });
    // 札(この組の4拍)
    var showPair = running ? Math.min(pair, (demoMode ? DEMO_PAIRS : PAIRS).length - 1) : 0;
    var lastPair = !demoMode && showPair === PAIRS.length - 1;
    for (var i = 0; i < 4; i++) {
      var x = 360 + i * 170, y = 362, on = running && beatN >= 0 && beatN % 4 === i && cb < bars;
      var sz = on ? 66 + beatPulse * 8 : 62;
      game.draw.rect(x - sz - 6, y - sz - 6, sz * 2 + 12, sz * 2 + 12, C.ink);
      game.draw.rect(x - sz, y - sz, sz * 2, sz * 2, on ? C.white : C.ice);
      game.draw.rect(x - sz, y + sz * 0.3, sz * 2, sz * 0.7, C.floorShade);
      for (var j = 0; j < cuts.length; j++) {
        var c = cuts[j];
        if (!c.call || c.pair !== showPair || c.beat !== i || songT < c.t || !running) continue;
        var hide = lastPair && !isCall;
        var ra = ORI_ANG[c.ori] * Math.PI / 180, dx = Math.cos(ra) * 44, dy = Math.sin(ra) * 44;
        if (hide) {
          game.draw.rect(x - 42, y - 25, 84, 50, C.white, 0.75);
          for (var f = 0; f < 6; f++) game.draw.circle(x - 40 + f * 16, y - 20 + (f % 2) * 30, 14, C.white);
        } else {
          game.draw.line(x - dx, y - dy, x + dx, y + dy, C.ink, 22);
          game.draw.line(x - dx, y - dy, x + dx, y + dy, C.master, 12);
        }
      }
      // 拍の灯
      game.draw.circle(x, 468, 13, C.ink);
      game.draw.circle(x, 468, 9, on ? (isCall ? C.master : C.gold) : '#2a4a86');
    }
  }

  function drawBottom() {
    var t = game.time.elapsed;
    var cb = curBarOf(songT), respOn = running && cb < bars && cb % 2 === 1;
    // 足場(親指ゾーン)
    game.draw.rect(0, 1440, W, H - 1440, C.ink);
    game.draw.rect(0, 1450, W, H - 1450, '#2a4a86');
    game.draw.rect(0, 1600, W, H - 1600, '#1f3c74');
    // 小節の灯(青=親方、金=自分)
    for (var b = 0; b < bars; b++) {
      var x = CX - (bars - 1) * 60 + b * 120, cur = running && b === cb;
      var col = b % 2 === 0 ? C.master : C.gold;
      game.draw.rect(x - 40, 1478, 80, 44, C.ink);
      game.draw.rect(x - 34, 1484, 68, 32, b < cb ? '#16284e' : (cur && Math.floor(t * 6) % 2 ? C.white : col));
    }
    // 見習い職人(自分)と鋸
    var bob = stopT > 0 ? 0 : (respOn ? beatPulse * 12 : 0) + Math.sin(t * 2.4) * 3;
    var art = oopsT > 0 ? CRAFT_OOPS : (craftAct > 0 ? CRAFT_B : CRAFT_A);
    game.draw.circle(CX, 1810, 90, C.ink, 0.35);
    game.draw.sprite(art, CRAFT_PAL, CX, 1690 - bob, 13, { anchor: 'center' });
    var sw = craftAct > 0 ? -1 : 1;
    toonLine(CX + 70, 1700 - bob, CX + 150, 1620 - bob - sw * 30, '#d8dce8', 12);
    toonLine(CX + 56, 1712 - bob, CX + 84, 1690 - bob, '#8a5a30', 14);
    if (respOn) {
      game.draw.circle(CX, 1560, 22 + beatPulse * 6, C.ink);
      game.draw.circle(CX, 1560, 16 + beatPulse * 6, C.gold);
    }
    // 集めたつらら(そり)
    game.draw.rect(780, 1730, 240, 60, C.ink);
    game.draw.rect(786, 1736, 228, 48, '#c88a52');
    game.draw.rect(786, 1764, 228, 20, '#8a5a30');
    for (var s = 0; s < respTotal; s++) {
      var sx = 806 + s * 24, got = s < cutOk;
      game.draw.rect(sx - 3, 1650, 18, 82, C.ink);
      game.draw.rect(sx, 1654, 12, 76, got ? C.ice : '#2a4a86');
      if (got) game.draw.rect(sx + 7, 1654, 5, 76, C.iceShade);
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 232, C.ink);
    game.draw.rect(0, 0, W, 224, '#1a2e5c');
    game.draw.rect(0, 150, W, 74, '#14234a');
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 84, 52, C.white, 'left');
    txt('BEST ' + prevBest, 40, 150, 34, C.gold, 'left');
    txt(cutOk + ' / ' + respTotal, W - 40, 84, 50, C.ice, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 52;
      game.draw.circle(mx, 150, 18, C.ink);
      game.draw.circle(mx, 150, 13, m >= MAX_MISS - misses ? C.red : C.iceShade);
    }
    if (combo >= 2) txt(combo + ' COMBO', W / 2, 206, 34, C.gold);
  }

  function drawScene() {
    drawCave();
    drawIcicles();
    drawTop();
    drawBottom();
    if (state === S.PLAYING && !over) {
      var bar = curBarOf(songT);
      var cue = bar % 2 === 0 ? '親方の線を覚える' : '輪が閉じたら同じ向きになぞる';
      txt(cue, W / 2, H - 45, 42, bar % 2 === 0 ? C.ice : C.gold);
    }
    if (judgeT > 0) txt(judgeW, judgeX, judgeY, judgeW === 'MISS' ? 66 : 58, judgeW === 'MISS' ? C.red : (judgeW === 'PERFECT' ? C.gold : C.ice));
  }

  function scanlines() { for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.07); }

  // ---- ATTRACT: 親方の小節 → ゴーストが同じ向きで1本目を切り、2本目は斜めに切って割ってしまう ----
  var DEMO_LEN = 2 * BAR + 0.8;
  var demo = { t: 0, gx: CX, gy: 1300, press: false, cur: null };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); lastBar = -1; demo.cur = null; demo.press = false; }
    var next = null, nIdx = 0;
    for (var i = 0; i < cuts.length; i++) {
      if (cuts[i].call) continue;
      if (!cuts[i].res) { next = cuts[i]; break; }
      nIdx++;
    }
    if (next) {
      var ang = ORI_ANG[next.ori] + (nIdx === DEMO_WRONG ? 45 : 0);
      var ra = ang * Math.PI / 180, ux = Math.cos(ra), uy = Math.sin(ra), cp = cutPoint(next);
      var s = (songT - next.t - 0.05) / 0.26;
      if (s >= -0.5 && s <= 0.6) {
        var gx = cp.x + ux * 300 * s, gy = cp.y + uy * 300 * s;
        if (!demo.press) { strokeStart(gx, gy); demo.press = true; }
        else strokeMove(gx, gy);
        demo.gx = gx; demo.gy = gy;
      } else {
        if (demo.press) { strokeEnd(); demo.press = false; }
        var hx = cp.x - ux * 150, hy = cp.y - uy * 150;
        demo.gx += (hx - demo.gx) * Math.min(1, dt * 5);
        demo.gy += (hy - demo.gy) * Math.min(1, dt * 5);
      }
    } else {
      if (demo.press) { strokeEnd(); demo.press = false; }
      demo.gx += (CX - demo.gx) * Math.min(1, dt * 3);
      demo.gy += (1300 - demo.gy) * Math.min(1, dt * 3);
    }
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 232) return;
    strokeStart(x, y);
    game.fx.burst(x, y, { color: C.ice, count: 3, speed: 60 });
  });
  game.onMove(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var r = strokeMove(x, y);
    if (r === 'free' && Math.random() < 0.3) game.fx.burst(x, y, { color: C.ice, count: 2, speed: 80 });
  });
  game.onRelease(function () {
    if (state !== S.PLAYING) return;
    if (stroke && stroke.pts.length <= 2) game.audio.play('se_tap', 0.12);
    strokeEnd();
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); lastBar = -1; return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); lastBar = -1; demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      drawHud(false);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      var ly = 98 + Math.sin(t * 3) * 5;
      txt(TITLE, W / 2, ly, 100, C.ice);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 190, 38, C.gold);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 46, C.gold);
      else txt('TAP TO START', W / 2, H * 0.975, 42, C.white);
      scanlines();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(64, H * 0.2 - 16, W - 128, H * 0.47 + 32, C.ink);
      game.draw.rect(76, H * 0.2 - 4, W - 152, H * 0.47 + 8, won ? '#1f5a9e' : '#5a1f2a');
      game.draw.rect(76, H * 0.5, W - 152, H * 0.17 + 4, won ? '#16437a' : '#40141e');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.26, 104, won ? C.ice : C.red);
      txt('SCORE ' + score, W / 2, H * 0.33, 62, C.white);
      txt(cutOk + ' / ' + respTotal, W / 2, H * 0.385, 56, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.435, 36, C.white);
      txt(maxCombo + ' COMBO   BONUS ' + bonusN, W / 2, H * 0.48, 40, C.ice);
      if (won && score > prevBest) txt('NEW RECORD', W / 2, H * 0.54, 62, Math.floor(t * 6) % 2 ? C.gold : C.white);
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.54, 46, C.gold);
      if (!won) txt('あと' + Math.max(1, respTotal - cutOk) + '本', W / 2, H * 0.6, 56, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.white);
      scanlines();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, cuts: cutOk, total: respTotal, perfect: perfects, good: goods, misses: misses, wrongAngle: wrongs, maxCombo: maxCombo, bonus: bonusN };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = -0.05; beatN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, CY + 30, 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, CY + 30, 104, won ? C.gold : C.red);
    scanlines();
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
    lastBar = -1;
  });
})(game);
