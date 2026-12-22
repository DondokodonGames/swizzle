// J-Switch-0039v2-playroom-crank-sumo.js
// 遊戯室のくるくる人形ずもう — 大きなねじを指でくるくる回して巻き、取っ手の向いた方へ巻いた強さで人形を歩かせ、子どもたちの人形を長机の端から押し出す
// 操作: 下の大きなねじの周りを指で円を描くようになぞると巻ける(半周=1目盛り、最大6)。指を離した瞬間の取っ手の向きへ、巻いた分の強さで人形が歩き出す(巻いている間は踏ん張って止まり、取っ手の向きを向く)。正面からぶつかると巻きの残りが多い方が押し勝ち、横や後ろから当てると少ない巻きでも押せる。子どもの人形は巻き終えると赤い点線で狙いを見せてから歩き出す(社内メモ。画面には出さない)
// 終わり: 子ども3人の人形を机から押し出せばCLEAR。自分の人形が2回落ちる/24秒でTIME UPならGAME OVER
// @mechanic: push_out
// @theme: playroom_crank_doll_sumo
// 世界観: 冬休みの児童館の遊戯室で、児童館の先生が長机を土俵に、順番に挑んでくる子どもたちのぜんまい人形と押し出し相撲を取り、ねじの巻き加減と向きを決めて机の端から相手の人形を押し出す
// 残るもの: 正誤(CLEAR/GAME OVER) + 押し出した人数・横押しの数・落ちた回数のスコア
// スタイル: HD POST 3D
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HD POST 3D: 全体を褐色〜灰に寄せ、窓と吊り灯りのブルーム(半透明円の重ね)、四辺のビネット、最後に褐色の膜でコントラストを潰す
  var STYLE = { bg: ['#2b2520', '#4a3f36', '#5e5246'], main: ['#8e7861', '#c9b99d', '#6d7b73'], accent: ['#d8945c', '#efe3cb'] };
  var C = {
    wall0: STYLE.bg[1], wall1: STYLE.bg[2], dark: STYLE.bg[0], deskTop: '#9a8164', deskTop2: '#856d55', deskLip: '#5f4d3c', deskFace: '#4e3f31', deskLeg: '#3f342a',
    cream: STYLE.accent[1], warm: STYLE.accent[0], teal: STYLE.main[2], sand: STYLE.main[1], ink: '#1e1a17', danger: '#c4584a', good: '#a9c79a', panel: '#2a2420', brass: '#b89a62', brassD: '#7c6640'
  };

  var GAME_TITLE = 'KURU-KURU SUMO';
  var TIME_LIMIT = 24;
  var NEEDED = 3;
  var LIVES = 2;
  var DX0 = 110, DX1 = 970, DY0 = Math.round(H * 0.229), DY1 = Math.round(H * 0.599);
  var R = 52;
  var V0 = 120, VK = 50, DRAIN = 1.6;
  var MAX_PIPS = 6, PIP_ANG = Math.PI;
  var PLANT = 0.5;
  var CRX = 540, CRY = Math.round(H * 0.867), CRR = 165;
  var ME0 = { mx: 540, my: 960, fx: 540, fy: 640 };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  // ── キャラ(ぜんまい人形と持ち主の子ども) ─────────────────────
  var BEAR = [
    ['.bb.....bb.', 'bbbbbbbbbbb', 'bbkbbbbbkbb', 'bbbbmmmbbbb', '.bbbmnmbbb.', '..bbbbbbb..', '.ttttttttt.', 'bttyttttytb', '..ttttttt..', '..ttttttt..', '..bb...bb..', '..bb...bb..'],
    ['.bb.....bb.', 'bbbbbbbbbbb', 'bbkbbbbbkbb', 'bbbbmmmbbbb', '.bbbmnmbbb.', '..bbbbbbb..', '.ttttttttt.', 'bttyttttytb', '..ttttttt..', '..ttttttt..', '...bb.bb...', '..bb...bb..']
  ];
  var HEN = [
    ['....rr.....', '...rrrr....', '..wwwwww...', '.wwkwwwwo..', '.wwwwwwwoo.', '.wwwwwww...', 'wwwwwwwwww.', 'wwwwwwwwwww', '.wwwwwwwwww', '..wwwwwwww.', '...o....o..', '..oo...oo..'],
    ['....rr.....', '...rrrr....', '..wwwwww...', '.wwkwwwwo..', '.wwwwwwwoo.', '.wwwwwww...', 'wwwwwwwwww.', 'wwwwwwwwwww', '.wwwwwwwwww', '..wwwwwwww.', '....o..o...', '...oo.oo...']
  ];
  var ROBO = [
    ['.....a.....', '.....g.....', '.ggggggggg.', '.gkgggggkg.', '.gggdddggg.', '.ggggggggg.', 'gsssssssssg', 'g.sssssss.g', '..sssssss..', '..sssssss..', '..gg...gg..', '..gg...gg..'],
    ['.....a.....', '.....g.....', '.ggggggggg.', '.gkgggggkg.', '.gggdddggg.', '.ggggggggg.', 'gsssssssssg', 'g.sssssss.g', '..sssssss..', '..sssssss..', '...gg.gg...', '..gg...gg..']
  ];
  var FROG = [
    ['.gg.....gg.', 'gwkg...gwkg', 'ggggggggggg', 'ggggggggggg', 'ggrrrrrrrgg', '.ggggggggg.', '..lllllll..', '.lllllllll.', '.lllllllll.', '..lllllll..', '.gg.....gg.', 'gg.......gg'],
    ['.gg.....gg.', 'gwkg...gwkg', 'ggggggggggg', 'ggggggggggg', 'ggrrrrrrrgg', '.ggggggggg.', '..lllllll..', '.lllllllll.', '.lllllllll.', '..lllllll..', '..gg...gg..', '.gg.....gg.']
  ];
  var BEAR_PAL = { b: '#8a6448', k: '#1e1a17', m: '#c9a988', n: '#3a2a20', t: '#5f7f7a', y: '#d8b25c' };
  var DOLLS = [
    { spr: HEN, pal: { r: '#b8574a', w: '#e2d8c6', k: '#1e1a17', o: '#d08a3c' } },
    { spr: ROBO, pal: { a: '#c46a4a', g: '#8d949a', k: '#1e1a17', d: '#5a6066', s: '#6f8aa0' } },
    { spr: FROG, pal: { g: '#6f9460', w: '#e2d8c6', k: '#1e1a17', r: '#a5584c', l: '#c8cf9a' } }
  ];
  var KID = {
    idle: ['...hhhh...', '..hhhhhh..', '.hhffffhh.', '.hfkffkfh.', '..ffmmff..', '...ffff...', '.cccccccc.', 'cccccccccc', 'cccccccccc'],
    work: ['...hhhh...', '..hhhhhh..', '.hhffffhh.', '.hfkffkfh.', '..ffmmff..', '...ffff...', '.cccccccc.', 'ccfccccfcc', 'cccccccccc'],
    cheer: ['f..hhhh..f', 'c.hhhhhh.c', 'chhffffhhc', 'chfkffkfhc', 'c.ffmmff.c', 'cc.ffff.cc', '.cccccccc.', 'cccccccccc', 'cccccccccc'],
    sad: ['...hhhh...', '..hhhhhh..', '.hhffffhh.', '.hfkffkfh.', '..ffkkff..', '...ffff...', '.cccccccc.', 'cccccccccc', 'cccccccccc']
  };
  // 子どもの性格: 0=慎重(ゆっくり巻いて真っすぐ、端の手前で止まる) 1=突進(速く満タンまで巻いて突っ込む) 2=回り込み(横へ回ってから押す)
  var KIDS = [
    { hair: '#3b2f28', shirt: '#a7707a', rest: 1.0, windRate: 0.34, aimT: 0.75, plan: 'straight', careful: true, turn: 2.2 },
    { hair: '#26262a', shirt: '#6b80a0', rest: 0.5, windRate: 0.2, aimT: 0.6, plan: 'rush', careful: false, turn: 3.0 },
    { hair: '#5a4630', shirt: '#7f9a6a', rest: 0.45, windRate: 0.24, aimT: 0.62, plan: 'flank', careful: true, turn: 2.6 }
  ];
  function kidPal(i) { return { h: KIDS[i].hair, f: '#d6b592', k: '#2a221d', m: '#a8605a', c: KIDS[i].shirt }; }

  var me, foe, kidIdx, crank, wins, lives, timeLeft, ready, hitStop, hl, finished, ok, endWait, score, flanks, falls;
  var boutT, after, afterKind, halfShown, bestAtStart, contactT, flankThisBout, cheer, sulk, dust, hintT, pipFlash, dud, beaten;

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrapA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function distFor(p) { return V0 * p / DRAIN + VK * p * p / (2 * DRAIN); }
  function pipsFor(d) { for (var p = 1; p <= MAX_PIPS; p++) if (distFor(p) >= d) return p; return MAX_PIPS; }
  function onDesk(x, y) { return x >= DX0 && x <= DX1 && y >= DY0 && y <= DY1; }

  function newDoll(x, y, h) { return { x: x, y: y, h: h, w: 0, walking: false, pips: 0, fall: null, keyA: 0, bump: 0 }; }

  function setupBout(k, L) {
    kidIdx = k;
    L = L || ME0;
    me = newDoll(L.mx, L.my, -Math.PI / 2);
    foe = newDoll(L.fx, L.fy, Math.PI / 2);
    foe.ai = { phase: 'rest', t: 0, goal: 0, tx: me.x, ty: me.y, locked: false, mode: 0 };
    crank = { on: false, lastA: -Math.PI / 2, a: -Math.PI / 2, acc: 0, peak: 0 };
    after = 0; afterKind = ''; boutT = 0; contactT = 0; flankThisBout = false; hl = null;
  }

  function initGame() {
    wins = 0; lives = LIVES; timeLeft = TIME_LIMIT; ready = 0.8; hitStop = 0;
    finished = false; ok = false; endWait = 0; score = 0; flanks = 0; falls = 0; halfShown = false;
    bestAtStart = game.best || 0; cheer = 0; sulk = 0; hintT = 1.6; pipFlash = 0; dud = 0; beaten = [];
    dust = [];
    for (var i = 0; i < 18; i++) dust.push({ x: game.random(620, 1060), y: game.random(260, 1100), v: game.random(8, 24), p: game.random(0, 6) });
    setupBout(0);
  }

  // ── ねじ(本番とデモで共用) ─────────────────────────────
  function boutLive() { return !finished && ready <= 0 && hitStop <= 0 && after <= 0; }
  function canCrank() { return boutLive() && !me.walking && !me.fall; }
  function angAt(x, y) { return Math.atan2(y - CRY, x - CRX); }

  function crankPress(x, y) {
    if (!canCrank()) return false;
    var a = angAt(x, y);
    crank.on = true; crank.lastA = a; crank.a = a; crank.acc = 0; crank.peak = 0;
    me.h = a; me.pips = 0;
    return true;
  }

  function crankMove(x, y) {
    if (!crank.on) return;
    if (!canCrank()) { crank.on = false; return; }
    var dx = x - CRX, dy = y - CRY;
    if (dx * dx + dy * dy < 40 * 40) return;
    var a = angAt(x, y);
    crank.acc += wrapA(a - crank.lastA);
    crank.lastA = a; crank.a = a; me.h = a;
    crank.peak = Math.max(crank.peak, Math.abs(crank.acc));
    var p = Math.min(MAX_PIPS, Math.floor(crank.peak / PIP_ANG));
    if (p > me.pips) {
      me.pips = p; pipFlash = 0.15;
      if (p === MAX_PIPS) game.audio.play('se_powerup', 0.3);
      return true;
    }
    return false;
  }

  function crankRelease() {
    if (!crank.on) return 0;
    crank.on = false;
    if (!canCrank() || me.pips <= 0) return 0;
    var p = me.pips;
    me.walking = true; me.w = p; me.pips = 0;
    return p;
  }

  // ── 押し合いの物理 ───────────────────────────────────────
  function stepDoll(d, dt) {
    if (d.fall) return;
    if (d.walking) {
      var v = V0 + VK * d.w;
      d.x += Math.cos(d.h) * v * dt;
      d.y += Math.sin(d.h) * v * dt;
      d.w -= DRAIN * dt;
      d.keyA += dt * (5 + d.w * 3);
      if (d.w <= 0) { d.w = 0; d.walking = false; }
    }
    d.bump = Math.max(0, d.bump - dt);
  }

  // 接触の法線(nx,ny)方向へ押す力。歩いている人形は向きの成分×残りの巻き、止まっている人形は踏ん張り(正面ほど強い)
  function drive(d, nx, ny) {
    if (d.fall) return 0;
    var c = Math.cos(d.h) * nx + Math.sin(d.h) * ny;
    if (d.walking) return Math.max(0, c) * (0.8 + d.w);
    return PLANT * (0.4 + 0.6 * Math.max(0, c));
  }

  function touching() {
    var dx = foe.x - me.x, dy = foe.y - me.y;
    return dx * dx + dy * dy < (R * 2 + 3) * (R * 2 + 3);
  }

  function resolveContact(dt, isDemo) {
    if (me.fall || foe.fall) return;
    var dx = foe.x - me.x, dy = foe.y - me.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
    if (dist >= R * 2) { contactT = 0; return; }
    var nx = dx / dist, ny = dy / dist, o = R * 2 - dist;
    var dm = drive(me, nx, ny), df = drive(foe, -nx, -ny);
    var sum = dm + df + 0.0001;
    foe.x += nx * o * dm / sum; foe.y += ny * o * dm / sum;
    me.x -= nx * o * df / sum; me.y -= ny * o * df / sum;
    if (contactT === 0) {
      me.bump = 0.2; foe.bump = 0.2;
      game.audio.tone(dm >= df ? 240 : 150, 0.07, { wave: 'square', volume: 0.07 });
      var fc = Math.cos(foe.h) * -nx + Math.sin(foe.h) * -ny;
      if (me.walking && fc < 0.35 && !flankThisBout) {
        flankThisBout = true;
        if (!isDemo) flanks++;
        game.fx.popup('NICE', foe.x, foe.y - 150, { color: C.good, size: 52 });
      }
    }
    contactT += dt;
  }

  function startFall(d) {
    var ox = 0, oy = 0;
    if (d.x < DX0) ox = -1; else if (d.x > DX1) ox = 1;
    if (d.y < DY0) oy = -1; else if (d.y > DY1) oy = 1;
    d.fall = { t: 0, ox: ox, oy: oy, x0: d.x, y0: d.y };
    d.walking = false;
    game.audio.tone(520, 0.25, { wave: 'triangle', slide: -380, volume: 0.07 });
  }

  function checkFalls(isDemo) {
    if (!foe.fall && !onDesk(foe.x, foe.y)) startFall(foe);
    if (!me.fall && !onDesk(me.x, me.y)) startFall(me);
    if (me.fall) loseBout(isDemo);
    else if (foe.fall) winBout(isDemo);
  }

  function winBout(isDemo) {
    after = 0.95; afterKind = 'win';
    me.walking = false; me.w = 0; crank.on = false;
    sulk = 1.1;
    var fx = clamp(foe.fall.x0, DX0, DX1), fy = clamp(foe.fall.y0, DY0, DY1) - 90;
    if (isDemo) { game.feedback.good(fx, fy, { text: 'GOOD', color: C.good }); return; }
    wins++;
    beaten.push(kidIdx);
    var pts = 400 + (flankThisBout ? 200 : 0) + Math.max(0, Math.round((7 - boutT) * 40));
    score += pts;
    game.feedback.good(fx, fy, { text: flankThisBout ? 'NICE' : 'GOOD', color: C.good, count: 14 });
    game.fx.popup('+' + pts, fx, fy - 80, { color: C.cream, size: 44 });
    if (!halfShown && wins === 2) {
      halfShown = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(wins + ' / ' + NEEDED, W / 2, 330, { color: C.warm, size: 70 });
    }
    if (wins >= NEEDED) finish(true);
  }

  function loseBout(isDemo) {
    after = 0.95; afterKind = 'lose';
    hitStop = 0.45; hl = me;
    foe.walking = false; foe.w = 0; foe.pips = 0; foe.ai.phase = 'rest'; foe.ai.t = 0;
    crank.on = false; me.pips = 0;
    cheer = 1.2;
    game.feedback.bad(clamp(me.fall.x0, DX0, DX1), clamp(me.fall.y0, DY0, DY1) - 90, { text: 'MISS', shake: 12 });
    if (isDemo) return;
    lives--; falls++;
    if (lives <= 0) finish(false);
  }

  function nextBout() {
    if (afterKind === 'win') setupBout(Math.min(NEEDED - 1, kidIdx + 1));
    else setupBout(kidIdx);
  }

  // ── 子どもの人形のAI(性格ごと。狙いは赤い点線で見せてから歩く) ──
  function turnToward(d, tx, ty, rate) {
    var want = Math.atan2(ty - d.y, tx - d.x);
    var diff = wrapA(want - d.h);
    d.h = wrapA(d.h + clamp(diff, -rate, rate));
  }

  function aimTarget() {
    var kid = KIDS[kidIdx], ai = foe.ai;
    if (kid.plan === 'rush') {
      var lead = me.walking ? (V0 + VK * me.w) * 0.3 : 0;
      ai.tx = me.x + Math.cos(me.h) * lead; ai.ty = me.y + Math.sin(me.h) * lead;
    } else if (kid.plan === 'flank' && ai.mode === 0) {
      // 先生の人形のいちばん近い机の端と反対側へ回り込む
      var gl = me.x - DX0, gr = DX1 - me.x, gt = me.y - DY0, gb = DY1 - me.y;
      var g = Math.min(gl, gr, gt, gb), ex = 0, ey = 0;
      if (g === gl) ex = -1; else if (g === gr) ex = 1; else if (g === gt) ey = -1; else ey = 1;
      ai.tx = clamp(me.x - ex * 230 + ey * 120, DX0 + 90, DX1 - 90);
      ai.ty = clamp(me.y - ey * 230 + ex * 120, DY0 + 90, DY1 - 90);
    } else {
      ai.tx = me.x; ai.ty = me.y;
    }
  }

  function planAI() {
    var kid = KIDS[kidIdx], ai = foe.ai;
    aimTarget();
    var dx = ai.tx - foe.x, dy = ai.ty - foe.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (kid.plan === 'rush') ai.goal = 5;
    else if (kid.plan === 'straight') ai.goal = clamp(pipsFor(d + 130), 2, 4);
    else ai.goal = ai.mode === 0 ? clamp(pipsFor(d), 1, 3) : 4;
  }

  function stepAI(dt) {
    var kid = KIDS[kidIdx], ai = foe.ai;
    if (foe.fall || me.fall) return;
    ai.t += dt;
    if (ai.phase === 'rest') {
      if (ai.t >= kid.rest) { planAI(); ai.phase = 'wind'; ai.t = 0; foe.pips = 0; }
    } else if (ai.phase === 'wind') {
      aimTarget();
      turnToward(foe, ai.tx, ai.ty, kid.turn * dt);
      if (ai.t >= kid.windRate) {
        ai.t -= kid.windRate;
        foe.pips++; foe.keyA += 0.9;
        game.audio.tone(170 + foe.pips * 30, 0.04, { wave: 'triangle', volume: 0.05 });
        if (foe.pips >= ai.goal) {
          ai.phase = 'aim'; ai.t = 0; ai.locked = false;
          game.audio.tone(880, 0.1, { wave: 'square', volume: 0.06 });
        }
      }
    } else if (ai.phase === 'aim') {
      if (!ai.locked) {
        aimTarget();
        turnToward(foe, ai.tx, ai.ty, kid.turn * 2 * dt);
        if (ai.t >= kid.aimT * 0.45) {
          ai.locked = true;
          game.audio.tone(660, 0.12, { wave: 'square', volume: 0.07, slide: 220 });
        }
      }
      if (ai.t >= kid.aimT) {
        foe.walking = true; foe.w = foe.pips; foe.pips = 0;
        ai.phase = 'walk'; ai.t = 0;
      }
    } else if (ai.phase === 'walk') {
      if (kid.careful && foe.walking && !touching()) {
        var ax = foe.x + Math.cos(foe.h) * 45, ay = foe.y + Math.sin(foe.h) * 45;
        if (!onDesk(ax, ay)) { foe.walking = false; foe.w = 0; }
      }
      if (!foe.walking) { ai.phase = 'rest'; ai.t = 0; ai.mode = 1 - ai.mode; }
    }
  }

  // ── 1フレームの進行(本番とデモで共用) ─────────────────────
  function stepAmbient(dt) {
    for (var i = 0; i < dust.length; i++) {
      var p = dust[i];
      p.y += p.v * dt; p.p += dt;
      if (p.y > 1120) { p.y = 260; p.x = game.random(620, 1060); }
    }
    cheer = Math.max(0, cheer - dt); sulk = Math.max(0, sulk - dt);
    pipFlash = Math.max(0, pipFlash - dt); dud = Math.max(0, dud - dt);
  }

  function stepFall(d, dt) { if (d.fall) d.fall.t += dt; }

  function stepGame(dt, isDemo, countTime) {
    stepAmbient(dt);
    if (countTime && !finished && ready <= 0) {
      timeLeft -= dt;
      if (timeLeft <= 0) { timeUp(); return; }
    }
    if (hitStop > 0) { hitStop -= dt; if (hitStop <= 0) hl = null; return; }
    stepFall(me, dt); stepFall(foe, dt);
    if (finished) return;
    if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.tone(990, 0.12, { wave: 'square', volume: 0.07 });
      return;
    }
    if (after > 0) {
      after -= dt;
      if (after <= 0 && !isDemo) nextBout();
      return;
    }
    if (me.fall || foe.fall) return;
    boutT += dt;
    stepAI(dt);
    stepDoll(me, dt); stepDoll(foe, dt);
    resolveContact(dt, isDemo);
    checkFalls(isDemo);
  }

  function timeUp() {
    timeLeft = 0;
    hitStop = 0.45; hl = foe.fall ? null : foe;
    me.walking = false; foe.walking = false; crank.on = false;
    game.feedback.bad(clamp(foe.x, DX0, DX1), clamp(foe.y, DY0, DY1) - 100, { text: 'TIME UP', shake: 8 });
    finish(false);
  }

  function finish(win) {
    if (finished) return;
    finished = true; ok = win; endWait = 1.4;
    if (win) score += Math.round(timeLeft * 25) + lives * 150;
    if (state !== S.PLAYING) return;
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      game.fx.flash(C.cream, 0.18);
      game.fx.burst(W / 2, 600, { color: C.warm, count: 30, speed: 520 });
    } else {
      game.audio.play('se_failure', 0.6);
    }
  }

  // ── 描画 ──────────────────────────────────────────────
  function bloom(x, y, r, col, a) {
    game.draw.circle(x, y, r, col, a * 0.45);
    game.draw.circle(x, y, r * 0.66, col, a * 0.7);
    game.draw.circle(x, y, r * 0.36, col, a);
  }

  function drawRoom(t) {
    game.draw.gradient(0, H, [[0, '#3a312a'], [0.12, C.wall1], [0.58, C.wall0], [1, '#211c18']]);
    // 窓(冬の白い光)と外の雪
    game.draw.rect(690, 236, 330, 196, '#8f8a7e', 1);
    game.draw.rect(704, 250, 302, 168, '#bfc2bb', 1);
    for (var s = 0; s < 14; s++) {
      var sx = 704 + ((s * 53 + t * 18) % 300);
      var sy = 250 + ((s * 37 + t * (30 + s * 3)) % 165);
      game.draw.rect(sx, sy, 6, 6, '#f2efe6', 0.9);
    }
    game.draw.rect(851, 250, 8, 168, '#8f8a7e', 1);
    game.draw.rect(704, 330, 302, 6, '#8f8a7e', 1);
    bloom(855, 334, 300, '#f4ead2', 0.09 + 0.02 * Math.sin(t * 0.9));
    // 本棚(左)
    game.draw.rect(20, 250, 230, 190, '#4a3b2e', 1);
    var bookCols = ['#7f6a58', '#6d7b73', '#8e6f5a', '#9a8a6a', '#6a5f70'];
    for (var b = 0; b < 9; b++) game.draw.rect(34 + b * 24, 270 + (b % 3) * 8, 18, 70 - (b % 3) * 8, bookCols[b % 5], 1);
    for (var b2 = 0; b2 < 8; b2++) game.draw.rect(36 + b2 * 26, 356 + (b2 % 2) * 10, 20, 70 - (b2 % 2) * 10, bookCols[(b2 + 2) % 5], 1);
    // 折り紙の輪飾り(ゆれる)
    for (var g = 0; g < 18; g++) {
      var gx = 40 + g * 58;
      var gy = 250 + Math.sin(g / 17 * Math.PI) * 40 + Math.sin(t * 1.4 + g * 0.6) * 5;
      game.draw.circle(gx, gy, 15, ['#b36b5e', '#c9a25e', '#6f8a7a', '#8a7aa0'][g % 4], 0.85);
      game.draw.circle(gx, gy, 8, C.wall1, 1);
    }
    // 窓の光に舞うほこり(常時)
    for (var i = 0; i < dust.length; i++) {
      var p = dust[i];
      game.draw.rect(p.x + Math.sin(p.p) * 14, p.y, 4, 4, '#f4ead2', 0.35);
    }
  }

  function drawKids(t) {
    // 待っている子(右)と押し出された子(左)
    var waitX = 920;
    for (var k = kidIdx + 1; k < NEEDED; k++) {
      var bob = Math.sin(t * 3 + k) * 4;
      game.draw.sprite(KID.idle, kidPal(k), waitX, 392 + bob, 8, { anchor: 'center' });
      waitX -= 96;
    }
    for (var j = 0; j < beaten.length; j++) {
      var clap = Math.floor(t * 6 + j) % 2 === 0;
      game.draw.sprite(clap ? KID.work : KID.idle, kidPal(beaten[j]), 160 + j * 96, 392 + Math.sin(t * 4 + j) * 3, 8, { anchor: 'center' });
    }
    // いまの相手の子(机の向こう、真ん中)
    var ai = foe.ai, frame = KID.idle;
    if (cheer > 0) frame = Math.floor(t * 8) % 2 ? KID.cheer : KID.idle;
    else if (sulk > 0) frame = KID.sad;
    else if (ai.phase === 'wind') frame = Math.floor(ai.t / KIDS[kidIdx].windRate * 2) % 2 ? KID.work : KID.idle;
    else if (ai.phase === 'aim') frame = KID.work;
    var kb = Math.sin(t * 2.4) * 5 + (cheer > 0 ? -Math.abs(Math.sin(t * 12)) * 14 : 0);
    game.draw.sprite(frame, kidPal(kidIdx), 540, 372 + kb, 12, { anchor: 'center' });
    // 狙いを固めた合図: 頭の上の赤い「!」
    if (ai.phase === 'aim' && !foe.fall && !finished) {
      var on = !ai.locked || Math.floor(t * 12) % 2 === 0;
      if (on) {
        game.draw.rect(532, 230 + kb, 16, 44, C.danger, 1);
        game.draw.rect(532, 282 + kb, 16, 14, C.danger, 1);
      }
    }
  }

  function edgeNear(side) {
    var ds = [me, foe];
    for (var i = 0; i < 2; i++) {
      var d = ds[i];
      if (d.fall) continue;
      if (side === 0 && d.y - DY0 < 110) return true;
      if (side === 1 && DY1 - d.y < 110) return true;
      if (side === 2 && d.x - DX0 < 110) return true;
      if (side === 3 && DX1 - d.x < 110) return true;
    }
    return false;
  }

  function spike(x, y, dx, dy, col, a) {
    // 机の内側へ向いたトゲ(危険の記号)
    if (dy !== 0) {
      game.draw.rect(x - 12, y, 24, 7 * dy, col, a);
      game.draw.rect(x - 7, y + 7 * dy, 14, 7 * dy, col, a);
      game.draw.rect(x - 3, y + 14 * dy, 6, 7 * dy, col, a);
    } else {
      game.draw.rect(x, y - 12, 7 * dx, 24, col, a);
      game.draw.rect(x + 7 * dx, y - 7, 7 * dx, 14, col, a);
      game.draw.rect(x + 14 * dx, y - 3, 7 * dx, 6, col, a);
    }
  }

  function drawDesk(t) {
    // 脚と床の影
    game.draw.rect(DX0 - 40, DY1 + 250, DX1 - DX0 + 80, 30, '#000000', 0.3);
    game.draw.rect(DX0 + 30, DY1 + 50, 44, 220, C.deskLeg, 1);
    game.draw.rect(DX1 - 74, DY1 + 50, 44, 220, C.deskLeg, 1);
    game.draw.rect(W / 2 - 22, DY1 + 50, 44, 200, C.deskLeg, 0.8);
    // 天板
    game.draw.rect(DX0 - 24, DY0 - 24, DX1 - DX0 + 48, DY1 - DY0 + 48, C.deskLip, 1);
    game.draw.rect(DX0, DY0, DX1 - DX0, DY1 - DY0, C.deskTop, 1);
    for (var y = DY0 + 80; y < DY1; y += 118) game.draw.rect(DX0, y, DX1 - DX0, 4, C.deskTop2, 0.9);
    for (var k = 0; k < 6; k++) game.draw.rect(DX0 + 60 + k * 150, DY0 + 30 + (k % 3) * 210, 70, 3, C.deskTop2, 0.6);
    game.draw.rect(DX0 - 24, DY1 + 24, DX1 - DX0 + 48, 34, C.deskFace, 1);
    // 吊り灯りのブルーム
    bloom(540, 790, 420, '#f1e4c8', 0.09 + 0.015 * Math.sin(t * 1.7));
    // 仕切り線(白いテープ)
    game.draw.rect(470, ME0.my - 64, 140, 8, C.cream, 0.5);
    game.draw.rect(470, ME0.fy + 56, 140, 8, C.cream, 0.5);
    // 机の縁の赤いトゲ(人形が近いと明滅)
    var blink = Math.floor(t * 9) % 2 === 0;
    var aT = edgeNear(0) ? (blink ? 1 : 0.5) : 0.45;
    var aB = edgeNear(1) ? (blink ? 1 : 0.5) : 0.45;
    var aL = edgeNear(2) ? (blink ? 1 : 0.5) : 0.45;
    var aR = edgeNear(3) ? (blink ? 1 : 0.5) : 0.45;
    for (var x = DX0 + 30; x < DX1; x += 62) { spike(x, DY0 - 22, 0, 1, C.danger, aT); spike(x, DY1 + 22, 0, -1, C.danger, aB); }
    for (var yy = DY0 + 40; yy < DY1; yy += 62) { spike(DX0 - 22, yy, 1, 0, C.danger, aL); spike(DX1 + 22, yy, -1, 0, C.danger, aR); }
  }

  function dottedPath(d, len, col, a, w) {
    var steps = Math.max(1, Math.floor(len / 30));
    var ex = d.x + Math.cos(d.h) * len, ey = d.y + Math.sin(d.h) * len;
    for (var i = 1; i <= steps; i++) {
      var px = d.x + Math.cos(d.h) * i * 30, py = d.y + Math.sin(d.h) * i * 30;
      game.draw.circle(px, py, w, onDesk(px, py) ? col : C.danger, a);
    }
    var off = !onDesk(ex, ey);
    game.draw.circle(ex, ey, w * 2.4, off ? C.danger : col, a * 0.8);
    game.draw.circle(ex, ey, w * 1.2, C.cream, a * 0.6);
  }

  function drawPaths(t) {
    if (finished) return;
    // 先生の人形: 巻いている間、歩く先と距離の予告
    if (crank.on && !me.fall) {
      dottedPath(me, me.pips > 0 ? distFor(me.pips) : 40, C.warm, 0.85, 7);
    }
    // 子どもの人形: 狙い(赤い点線)
    var ai = foe.ai;
    if (ai.phase === 'aim' && !foe.fall) {
      var on = !ai.locked || Math.floor(t * 12) % 2 === 0;
      dottedPath(foe, distFor(foe.pips), C.danger, on ? 0.95 : 0.35, ai.locked ? 9 : 6);
    }
  }

  function dollPos(d) {
    if (!d.fall) return { x: d.x, y: d.y, s: 1, a: 1 };
    var f = d.fall, tt = f.t;
    if (f.oy < 0) return { x: f.x0 + f.ox * 60 * tt, y: f.y0 - 160 * tt, s: Math.max(0.3, 1 - tt * 0.8), a: Math.max(0, 1 - tt * 1.1) };
    return { x: f.x0 + f.ox * 170 * tt, y: f.y0 + Math.max(0, f.oy) * 60 * tt + 1000 * tt * tt, s: 1, a: Math.max(0, 1 - Math.max(0, tt - 0.6) * 2) };
  }

  function drawDoll(d, spr, pal, isMe, t) {
    var P = dollPos(d);
    if (P.a <= 0.02) return;
    var walking = d.walking;
    var f = walking ? Math.floor(t * 12) % 2 : 0;
    var hop = walking ? -Math.abs(Math.sin(t * 24)) * 6 : Math.sin(t * 2.4 + (isMe ? 0 : 1.7)) * 2;
    var px = Math.round(10 * P.s);
    var flip = Math.cos(d.h) < 0;
    var tumble = d.fall ? Math.floor(d.fall.t * 8) % 2 === 1 : false;
    var squish = d.bump > 0 ? 6 : 0;
    // 接地影(柔らかく)
    if (!d.fall) {
      game.draw.circle(P.x, P.y + 6, 56, '#000000', 0.16);
      game.draw.circle(P.x, P.y + 6, 36, '#000000', 0.14);
    }
    var bx = P.x + (d.bump > 0 ? Math.sin(t * 60) * 4 : 0);
    game.draw.sprite(spr[f], pal, bx, P.y - 5.5 * px + hop + squish, px, { anchor: 'center', flipX: flip, flipY: tumble, alpha: P.a });
    if (hl === d && hitStop > 0) {
      var wp = {};
      for (var key in pal) wp[key] = '#ffffff';
      game.draw.sprite(spr[f], wp, bx, P.y - 5.5 * px, Math.round(px * 1.3), { anchor: 'center', flipX: flip, alpha: 0.75 });
    }
    if (d.fall) return;
    // 背中のぜんまい(回る)
    var kx = P.x + (flip ? 50 : -50), ky = P.y - 88 + hop;
    var ka = d.keyA;
    game.draw.line(kx - Math.cos(ka) * 22, ky - Math.sin(ka) * 6, kx + Math.cos(ka) * 22, ky + Math.sin(ka) * 6, C.brass, 8);
    game.draw.circle(kx + Math.cos(ka) * 22, ky + Math.sin(ka) * 6, 9, C.brass, 1);
    game.draw.circle(kx - Math.cos(ka) * 22, ky - Math.sin(ka) * 6, 9, C.brass, 1);
    // 巻きの残り(頭の上の粒)
    var n = d.walking ? Math.ceil(d.w) : d.pips;
    for (var i = 0; i < n; i++) {
      game.draw.circle(P.x - (n - 1) * 12 + i * 24, P.y - 145 + hop, 9, isMe ? C.warm : C.sand, 1);
    }
    // 向きの矢印(足もと)
    var ax = P.x + Math.cos(d.h) * 62, ay = P.y + 4 + Math.sin(d.h) * 30;
    game.draw.line(P.x + Math.cos(d.h) * 30, P.y + 4 + Math.sin(d.h) * 14, ax, ay, isMe ? C.warm : C.sand, 6);
    game.draw.circle(ax, ay, 8, isMe ? C.warm : C.sand, 1);
  }

  function drawDolls(t) {
    var fd = DOLLS[KIDS[kidIdx] ? kidIdx : 0];
    var list = [{ d: me, spr: BEAR, pal: BEAR_PAL, me: true }, { d: foe, spr: fd.spr, pal: fd.pal, me: false }];
    // 奥(上)から描く。机の向こうへ落ちる人形は先に
    list.sort(function(a, b) { return dollPos(a.d).y - dollPos(b.d).y; });
    for (var i = 0; i < list.length; i++) drawDoll(list[i].d, list[i].spr, list[i].pal, list[i].me, t);
  }

  function drawCrank(t) {
    game.draw.rect(0, 1440, W, H - 1440, C.panel, 1);
    game.draw.rect(0, 1440, W, 6, C.deskLip, 1);
    var active = canCrank();
    var glow = active ? 0.18 + 0.1 * Math.sin(t * 5) : 0.04;
    game.draw.circle(CRX, CRY, CRR + 70, C.warm, glow);
    game.draw.circle(CRX, CRY, CRR + 44, '#3d352e', 1);
    game.draw.circle(CRX, CRY, CRR - 44, C.panel, 1);
    // 回す向きの山形(ゆっくり回る)
    for (var c = 0; c < 6; c++) {
      var ca = t * 0.8 + c * Math.PI / 3;
      var cx = CRX + Math.cos(ca) * CRR, cy = CRY + Math.sin(ca) * CRR;
      var tx = -Math.sin(ca), ty = Math.cos(ca);
      game.draw.line(cx - tx * 14 + Math.cos(ca) * 12, cy - ty * 14 + Math.sin(ca) * 12, cx + tx * 8, cy + ty * 8, C.sand, 5);
      game.draw.line(cx - tx * 14 - Math.cos(ca) * 12, cy - ty * 14 - Math.sin(ca) * 12, cx + tx * 8, cy + ty * 8, C.sand, 5);
    }
    // 巻き目盛り(6灯)
    var lit = crank.on ? me.pips : (me.walking ? Math.ceil(me.w) : 0);
    for (var i = 0; i < MAX_PIPS; i++) {
      var la = Math.PI * (-0.86 + i * 0.144);
      var lx = CRX + Math.cos(la) * (CRR + 92), ly = CRY + Math.sin(la) * (CRR + 92);
      var on = i < lit;
      game.draw.circle(lx, ly, 22, '#1c1815', 1);
      game.draw.circle(lx, ly, 16, on ? C.warm : '#4a4038', 1);
      if (on && pipFlash > 0 && i === lit - 1) game.draw.circle(lx, ly, 30, C.cream, 0.5);
    }
    // 大きなねじ(取っ手=歩く向き)
    var a = crank.on ? crank.a : me.h;
    var wob = dud > 0 ? Math.sin(t * 50) * 0.15 : 0;
    var hx = CRX + Math.cos(a + wob) * (CRR - 6), hy = CRY + Math.sin(a + wob) * (CRR - 6);
    game.draw.line(CRX, CRY, hx, hy, C.brassD, 30);
    game.draw.line(CRX, CRY, hx, hy, C.brass, 18);
    var px = -Math.sin(a + wob), py = Math.cos(a + wob);
    game.draw.circle(hx + px * 34, hy + py * 34, 38, C.brassD, 1);
    game.draw.circle(hx - px * 34, hy - py * 34, 38, C.brassD, 1);
    game.draw.circle(hx + px * 34, hy + py * 34, 28, C.brass, 1);
    game.draw.circle(hx - px * 34, hy - py * 34, 28, C.brass, 1);
    game.draw.circle(hx + px * 34, hy + py * 34, 10, C.panel, 1);
    game.draw.circle(hx - px * 34, hy - py * 34, 10, C.panel, 1);
    game.draw.circle(CRX, CRY, 44, C.brassD, 1);
    game.draw.circle(CRX, CRY, 32, C.brass, 1);
    bloom(CRX - 10, CRY - 12, 60, '#fff2d8', crank.on ? 0.2 : 0.08);
  }

  function post(t) {
    // ビネット(四辺の黒い半透明)とコントラストを潰す褐色の膜
    for (var i = 0; i < 4; i++) {
      var s = 30 + i * 40;
      game.draw.rect(0, 0, W, s, '#000000', 0.09);
      game.draw.rect(0, H - s, W, s, '#000000', 0.09);
      game.draw.rect(0, 0, s * 0.8, H, '#000000', 0.09);
      game.draw.rect(W - s * 0.8, 0, s * 0.8, H, '#000000', 0.09);
    }
    game.draw.rect(0, 0, W, H, '#6b5644', 0.1 + 0.015 * Math.sin(t * 1.3));
  }

  function drawScene(t) {
    drawRoom(t);
    drawKids(t);
    drawDesk(t);
    drawPaths(t);
    drawDolls(t);
    drawCrank(t);
    post(t);
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 226, '#1e1a17', 0.55);
    for (var i = 0; i < NEEDED; i++) {
      var done = i < wins;
      game.draw.sprite(KID.idle, done ? { h: '#4a4038', f: '#4a4038', k: '#2a221d', m: '#2a221d', c: '#4a4038' } : kidPal(i), 70 + i * 92, 104, 6, { anchor: 'center' });
      if (done) {
        game.draw.line(40 + i * 92, 74, 100 + i * 92, 134, C.warm, 7);
        game.draw.line(100 + i * 92, 74, 40 + i * 92, 134, C.warm, 7);
      }
    }
    txt(wins + ' / ' + NEEDED, 350, 122, 44, C.cream);
    txt('SCORE ' + score, 640, 122, 40, C.cream);
    for (var l = 0; l < LIVES; l++) {
      var alive = l < lives;
      game.draw.sprite(BEAR[0], alive ? BEAR_PAL : { b: '#4a4038', k: '#2a221d', m: '#4a4038', n: '#2a221d', t: '#4a4038', y: '#4a4038' }, W - 70 - l * 90, 104, 5, { anchor: 'center' });
    }
    var low = timeLeft < 5 && Math.floor(t * 6) % 2 === 0;
    game.draw.rect(60, 184, W - 120, 18, '#1e1a17', 1);
    game.draw.rect(60, 184, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 18, low ? C.danger : C.sand, 1);
  }

  // ── ATTRACTデモ(実ロジック): 2周半巻いて相手へ放ち押し出す → ゆっくり巻いている間に赤い点線の突進で押し出される ──
  var DEMO_A = { mx: 540, my: 960, fx: 540, fy: 640 };
  var DEMO_B = { mx: 540, my: 1072, fx: 540, fy: 770 };
  var DEMO_CYC = 7.6, DEMO_B_AT = 3.7;
  var demo = { t: 0, gx: CRX, gy: CRY + CRR, press: false, stage: 0 };
  function ghostAt(a) {
    demo.gx = CRX + Math.cos(a) * CRR; demo.gy = CRY + Math.sin(a) * CRR;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var c = demo.t % DEMO_CYC;
    if (c < dt || demo.t <= dt) {
      initGame(); ready = 0; lives = 9;
      setupBout(0, DEMO_A); demo.stage = 0;
    }
    if (demo.stage === 0 && c >= DEMO_B_AT) {
      setupBout(1, DEMO_B); demo.stage = 1; hitStop = 0; hl = null; cheer = 0; sulk = 0;
    }
    demo.press = false;
    if (demo.stage === 0) {
      var a0 = 0.25, a1 = 1.3, endA = -Math.PI / 2, sweep = Math.PI * 5 + 0.3;
      if (c < a0) ghostAt(endA - sweep);
      else if (c < a1) {
        ghostAt(endA - sweep * (1 - (c - a0) / (a1 - a0)));
        if (!crank.on) crankPress(demo.gx, demo.gy);
        else if (crankMove(demo.gx, demo.gy)) game.audio.tone(300 + me.pips * 70, 0.05, { wave: 'square', volume: 0.05 });
        demo.press = crank.on;
      } else if (crank.on) {
        ghostAt(endA);
        crankMove(demo.gx, demo.gy);
        if (crankRelease() > 0) game.audio.play('se_jump', 0.3);
      }
    } else {
      var b0 = DEMO_B_AT + 0.3;
      if (c >= b0 && !me.fall && after <= 0) {
        ghostAt(0.3 + (c - b0) * 2.1);
        if (!crank.on) crankPress(demo.gx, demo.gy); else crankMove(demo.gx, demo.gy);
        demo.press = crank.on;
      }
    }
    stepGame(dt, true, false);
  }

  // ── 入力 ─────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING) return;
    hintT = 0;
    if (crankPress(x, y)) {
      game.audio.play('se_tap', 0.3);
      game.fx.burst(CRX + Math.cos(crank.a) * CRR, CRY + Math.sin(crank.a) * CRR, { color: C.cream, count: 5, speed: 160 });
    } else {
      game.audio.play('se_tap', 0.12);
    }
  });
  game.onMove(function(x, y) {
    if (state !== S.PLAYING) return;
    if (crankMove(x, y)) game.audio.tone(300 + me.pips * 70, 0.05, { wave: 'square', volume: 0.06 });
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING) return;
    var had = crank.on;
    var p = crankRelease();
    if (p > 0) {
      game.audio.play('se_jump', 0.4);
      game.fx.burst(me.x, me.y - 50, { color: C.warm, count: 6 + p * 2, speed: 240 });
    } else if (had) {
      dud = 0.25;
      game.audio.tone(140, 0.08, { wave: 'square', volume: 0.06 });
    }
  });

  // ── メインループ(1本だけ) ─────────────────────────────
  game.onUpdate(function(dt) {
    if (me === undefined) initGame();
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      var lb = Math.sin(t * 2) * 6;
      txt(GAME_TITLE, W / 2, 112 + lb, 84, C.warm);
      txt('HI-SCORE ' + (game.best || 0), W / 2, 186, 36, C.cream);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 36, 44, C.warm);
      else txt('INSERT COIN', W / 2, H - 36, 38, C.cream);
      return;
    }

    if (state === S.RESULT) {
      stepAmbient(dt);
      for (var q = 0; q < 2; q++) { stepFall(me, dt * 0.5); stepFall(foe, dt * 0.5); }
      drawScene(t);
      game.draw.rect(0, 520, W, 420, '#1e1a17', 0.6);
      if (ok) {
        for (var s = 0; s < 6; s++) bloom(140 + s * 160, 600 + Math.sin(t * 3 + s) * 30, 90, C.cream, 0.08);
        txt('CLEAR', W / 2, 650 + Math.sin(t * 5) * 8, 120, C.warm);
      } else {
        txt('GAME OVER', W / 2, 640, 100, C.danger);
        txt('あと' + (NEEDED - wins) + '人!', W / 2, 740, 56, C.cream);
      }
      txt('SCORE ' + score, W / 2, 830, 56, C.cream);
      txt('NICE ' + flanks, W / 2 - 170, 900, 40, C.good);
      txt('MISS ' + falls, W / 2 + 170, 900, 40, C.danger);
      if (ok && score > bestAtStart) txt('NEW RECORD', W / 2, 1000, 56, C.warm);
      else txt('BEST ' + Math.max(bestAtStart, ok ? score : 0), W / 2, 1000, 44, C.cream);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 36, 40, C.cream);
      return;
    }

    // PLAYING
    if (finished) {
      endWait -= dt;
      stepGame(dt, false, false);
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { pushed: wins, nice: flanks, falls: falls, timeLeft: Math.round(timeLeft) };
        if (ok) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else {
      stepGame(dt, false, true);
    }
    drawScene(t);
    drawHud(t);
    if (hintT > 0 && !finished) {
      hintT -= dt;
      var ha = t * 5;
      game.draw.hand(CRX + Math.cos(ha) * CRR, CRY + Math.sin(ha) * CRR, { press: true, scale: 13, alpha: 0.55 });
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, 640, 110, C.warm);
    if (finished) txt(ok ? 'FINISH' : (timeLeft <= 0 ? 'TIME UP' : 'GAME OVER'), W / 2, 640, 96, ok ? C.warm : C.danger);
  });

  game.onStart(function() {
    game.audio.melody([
      ['E4', 0.5], ['G4', 0.5], ['A4', 0.5], ['G4', 0.5], ['E4', 1], ['D4', 1],
      ['E4', 0.5], ['G4', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 1.5], ['R', 0.5],
      ['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5], ['A4', 1], ['E4', 1],
      ['D4', 0.5], ['E4', 0.5], ['G4', 0.5], ['E4', 0.5], ['D4', 2]
    ], { tempo: 112, wave: 'triangle', volume: 0.05, loop: true, bass: [['C3', 2], ['G2', 2], ['A2', 2], ['E2', 2]] });
    state = S.ATTRACT;
    initGame();
  });
})(game);
