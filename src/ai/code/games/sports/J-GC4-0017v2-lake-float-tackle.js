// J-GC4-0017v2-lake-float-tackle.js
// 浮き台のてっぺん守り — 丸い浮き台の四方からよじ登ってくる子を体当たりで湖へ押し戻し、足踏みの波で登りかけの子をまとめて揺すり落とす
// 操作: 上下左右にはらうと、その方向の台の縁まで体当たりで走る(縁でしがみつく子・進路に立つ子を湖へ押し出す)。縁に走り込むとその縁が沈み、反対側の縁が跳ね上がって、まだ登りかけの子も振り落とせる。反対側の縁から真ん中を突っ切る長い体当たりだけが大きい子を押し出せる。タップは真ん中へ跳び戻って足踏みし、波で登り始めの子を落とす(少し間をおかないと次の波は出ない)。縁に立ったまま同じ方向へはらうと自分が湖へ落ちる。台に立った子は両手を上げて赤い矢印で狙ってから突進してくる(社内メモ。画面には出さない)
// 終わり: 12人を湖へ押し出せばCLEAR。自分が2回落ちる/24秒でTIME UPならGAME OVER
// @mechanic: push_out
// @theme: lake_float_king_tackle
// 世界観: 夏休みの湖の水上アスレチックで、ライフジャケットの小学生が丸い浮き台のてっぺんを守り、四方から次々よじ登ってくる友だちを体当たりと足踏みの波で湖へ押し戻す(落ちても笑って泳ぐ水遊び)
// 残るもの: 正誤(CLEAR/GAME OVER) + 押し出した人数・波で落とした数・最大まとめ落としのスコア
// スタイル: 2000s BILLBOARD 3D
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s BILLBOARD 3D: 人物も木も板(sprite)のまま、奥ほど小さく・彩度を落とし、真下に楕円の接地影を必ず置く
  var STYLE = { bg: ['#7cc8f0', '#bfe6f7', '#2f8fc0'], main: ['#ff7a2a', '#f6f6f2', '#2aa0d8'], accent: ['#ffd23a', '#ff3d5a'] };
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], lake0: '#4fb0d8', lake1: STYLE.bg[2], lake2: '#1f6f9a', foam: '#ffffff',
    fl0: STYLE.main[1], fl1: STYLE.main[0], flSide: '#c9541a', flSide2: '#d9d9d2', yellow: STYLE.accent[0], red: STYLE.accent[1],
    blue: STYLE.main[2], ink: '#14324a', shadow: '#0b2a40', wood: '#b98a52', woodD: '#8a6234', good: '#3ed07a'
  };

  var GAME_TITLE = 'FLOAT KING';
  var TIME_LIMIT = 24;
  var NEEDED = 12;
  var LIVES = 2;
  var FX = 540, FY = Math.round(H * 0.5), RX = 380, RY = 165;
  var RIM = 0.72;
  var TILT_PX = 24;
  var HORIZON = Math.round(H * 0.25);
  var PAD_X = 540, PAD_Y = Math.round(H * 0.86);
  var SWIM_T = 0.7, WIND_T = 0.75, CHARGE_T = 0.22;
  var CLIMB_T = [1.5, 1.0, 1.8];
  var MASS = [1, 1, 2];
  var STOMP_TH = 0.3, STOMP_CD = 1.6;
  // 0=北(奥) 1=東 2=南(手前) 3=西 4=真ん中
  var DIR = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
  var NODE = [{ x: 0, y: -RIM }, { x: RIM, y: 0 }, { x: 0, y: RIM }, { x: -RIM, y: 0 }, { x: 0, y: 0 }];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  // ── キャラ(ライフジャケットの子どもたち) ──────────────────
  var STAND = [
    ['..cccccc..', '.cccccccc.', '.cffffffc.', '.fkffffkf.', '..ffmmff..', '.vvvvvvvv.', 'fvvyvvyvvf', 'f.vvvvvv.f', '..vvvvvv..', '..ssssss..', '..ff..ff..', '..ff..ff..'],
    ['..cccccc..', '.cccccccc.', '.cffffffc.', '.fkffffkf.', '..ffmmff..', '.vvvvvvvv.', 'fvvyvvyvvf', 'f.vvvvvv.f', '..vvvvvv..', '..ssssss..', '...ff.ff..', '..ff...ff.']
  ];
  var ARMSUP = ['f.cccccc.f', 'fccccccccf', 'fcffffffcf', '.fkffffkf.', '..ffmmff..', '.vvvvvvvv.', '.vvyvvyvv.', '..vvvvvv..', '..vvvvvv..', '..ssssss..', '..ff..ff..', '..ff..ff..'];
  var CLIMB = [
    ['..cccccc..', '.cccccccc.', '.cffffffc.', '.fkffffkf.', 'f.ffmmff.f', 'ffvvvvvvff', '.vvvvvvvv.'],
    ['..cccccc..', '.cccccccc.', '.cffffffc.', '.fkffffkf.', '..ffmmff..', 'ffvvvvvvff', 'fvvvvvvvvf']
  ];
  var SWIM = ['..cccccc..', '.cccccccc.', '.cffffffc.', '.fkffffkf.', '..fmmmmf..', '.vvvvvvvv.'];
  var KID_PAL = [
    { c: '#ffd23a', f: '#f2c49a', k: '#14324a', m: '#d0584a', v: '#ff8a2a', y: '#ffffff', s: '#2f6fb0' },
    { c: '#ff3d5a', f: '#f2c49a', k: '#14324a', m: '#d0584a', v: '#ff8a2a', y: '#ffffff', s: '#3a3a6a' },
    { c: '#9a5ae0', f: '#e8b88c', k: '#14324a', m: '#d0584a', v: '#ff8a2a', y: '#ffffff', s: '#2a7a4a' }
  ];
  var ME_PAL = { c: '#ffffff', f: '#f2c49a', k: '#14324a', m: '#d0584a', v: '#2aa0d8', y: '#ffd23a', s: '#ff3d5a' };
  var TREE = ['..ggg..', '.ggggg.', 'ggggggg', '.ggggg.', 'ggggggg', '...t...', '...t...'];

  var player, kids, tilt, bob, splashed, waveOuts, lives, timeLeft, ready, hitStop, hlKid, hlMe, finished, ok, endWait, score, maxChain;
  var spawnT, elapsed, stompCd, rings, buffered, halfShown, bestAtStart, respawnT, playerOn, fallFx, ptr, hintT, leapDir, isDemo;

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 4, { size: sz, color: 'rgba(11,42,64,0.55)', bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * (2 - t); }

  function initGame() {
    player = { node: 4, from: 4, to: 4, mt: 1, dur: 0.15, moving: false, power: 1, kind: 'idle', hopT: 0, face: false };
    kids = []; rings = [];
    tilt = { x: 0, y: 0, vx: 0, vy: 0 }; bob = { y: 0, v: 0 };
    splashed = 0; waveOuts = 0; lives = LIVES; timeLeft = TIME_LIMIT; ready = 0.8; hitStop = 0; hlKid = null; hlMe = false;
    finished = false; ok = false; endWait = 0; score = 0; maxChain = 0;
    spawnT = 0.35; elapsed = 0; stompCd = 0; buffered = null; halfShown = false; bestAtStart = game.best || 0;
    respawnT = 0; playerOn = true; fallFx = null; ptr = null; hintT = 1.5; leapDir = 0; isDemo = false;
  }

  // ── 座標(奥行きの投影と傾き) ─────────────────────────────
  function floatH(wx, wy) { return (tilt.x * wx + tilt.y * wy) * TILT_PX + bob.y; }
  function proj(wx, wy, onFloat) {
    return { x: FX + wx * RX, y: FY + wy * RY + (onFloat ? floatH(wx, wy) : bob.y * 0.3), s: 1 + wy * 0.22 };
  }
  function playerWorld() {
    if (!player.moving) return NODE[player.node];
    var a = NODE[player.from];
    var b = player.kind === 'leap' ? { x: DIR[leapDir].x * 1.25, y: DIR[leapDir].y * 1.25 } : NODE[player.to];
    var t = ease(player.mt);
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
  }
  function kidWorld(k) {
    if (k.phase === 'swim') { var d = 1.35 - 0.3 * Math.min(1, k.t / SWIM_T); return { x: DIR[k.rim].x * d, y: DIR[k.rim].y * d }; }
    if (k.phase === 'climb') return { x: DIR[k.rim].x * 0.98, y: DIR[k.rim].y * 0.98 };
    if (k.phase === 'charge') {
      var a = NODE[k.from], b = NODE[k.target], t = ease(k.mt);
      return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
    }
    return NODE[k.node];
  }

  // ── 子どもの出現 ─────────────────────────────────────────
  function rimBusy(r) {
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if ((k.phase === 'swim' || k.phase === 'climb') && k.rim === r) return true;
      if ((k.phase === 'stand' || k.phase === 'charge') && k.node === r) return true;
    }
    return false;
  }
  function activeCount() {
    var n = 0;
    for (var i = 0; i < kids.length; i++) if (kids[i].phase !== 'off') n++;
    return n;
  }
  function spawnKid(rim, type) {
    kids.push({ rim: rim, type: type, phase: 'swim', t: 0, delay: 0, prog: 0, node: rim, target: 4, from: rim, mt: 0, stun: 0, wob: 0, ox: 0, oy: 0, dx: 0, dy: 0, kind: '', warned: false });
    game.audio.tone(520, 0.06, { wave: 'sine', volume: 0.05, slide: 180 });
  }
  function autoSpawn(dt) {
    spawnT -= dt;
    if (spawnT > 0) return;
    var p = Math.min(1, elapsed / TIME_LIMIT);
    spawnT = 1.5 - 0.65 * p;
    if (activeCount() >= 3) { spawnT = 0.25; return; }
    var free = [];
    for (var r = 0; r < 4; r++) if (!rimBusy(r)) free.push(r);
    if (!free.length) { spawnT = 0.25; return; }
    var rim = free[Math.floor(game.random(0, free.length - 0.001))];
    var roll = game.random(0, 1), type = 0;
    if (elapsed > 9 && roll < 0.25) type = 2;
    else if (elapsed > 4 && roll < 0.55) type = 1;
    spawnKid(rim, type);
  }

  // ── プレイヤーの行動(本番とデモで共用) ───────────────────
  function live() { return !finished && ready <= 0 && hitStop <= 0; }
  function canAct() { return live() && playerOn && !player.moving; }
  function startMove(from, to, kind, dur, power) {
    player.from = from; player.to = to; player.kind = kind; player.dur = dur; player.power = power;
    player.mt = 0; player.moving = true;
    if (to >= 0 && to < 4) player.face = DIR[to].x < 0;
  }

  function doDash(dir) {
    if (!canAct()) {
      if (live() && playerOn && player.moving && !buffered) { buffered = { k: 'dash', d: dir }; return true; }
      return false;
    }
    var P = player.node;
    if (P === dir) {
      leapDir = dir;
      startMove(P, -1, 'leap', 0.22, 0);
      game.audio.play('se_jump', 0.35);
      return true;
    }
    var opp = P !== 4 && (P + 2) % 4 === dir;
    startMove(P, dir, 'dash', opp ? 0.28 : (P === 4 ? 0.15 : 0.2), opp ? 2 : 1);
    game.audio.play('se_jump', opp ? 0.5 : 0.35);
    return true;
  }

  function doStomp() {
    if (!canAct()) {
      if (live() && playerOn && player.moving && !buffered) { buffered = { k: 'stomp' }; return true; }
      return false;
    }
    if (player.node !== 4) {
      startMove(player.node, 4, 'hop', 0.15, 1);
      game.audio.play('se_tap', 0.3);
      return true;
    }
    stompEffect();
    return true;
  }

  function chain(n) {
    if (n >= 2) {
      maxChain = Math.max(maxChain, n);
      score += 100 * (n - 1);
      var pw = playerWorld(), pp = proj(pw.x, pw.y, true);
      game.fx.popup('x' + n, pp.x, pp.y - 220, { color: C.yellow, size: 70 });
    }
    if (splashed >= NEEDED && !finished && !isDemo) finish(true);
  }

  function kidOff(k, kind, dirIdx) {
    var w = kidWorld(k);
    var pp = proj(w.x, w.y, k.phase === 'stand' || k.phase === 'charge');
    k.phase = 'off'; k.t = 0; k.kind = kind;
    k.ox = w.x; k.oy = w.y; k.dx = DIR[dirIdx].x * (DIR[dirIdx].x ? 0.4 : 1); k.dy = DIR[dirIdx].y;
    var nice = kind !== 'slam';
    game.feedback.good(pp.x, pp.y - 120, { text: nice ? 'NICE' : 'GOOD', color: nice ? C.yellow : C.good, count: 10 });
    if (isDemo) return;
    splashed++;
    if (kind === 'wave') waveOuts++;
    score += nice ? 150 : 100;
    if (!halfShown && splashed === NEEDED / 2) {
      halfShown = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(splashed + ' / ' + NEEDED, W / 2, Math.round(H * 0.3), { color: C.yellow, size: 76 });
    }
  }

  function arriveDash() {
    var D = player.to, P = player.from, power = player.power;
    var nodes = P !== 4 && (P + 2) % 4 === D ? [4, D] : [D];
    var outs = 0, bounced = null;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if ((k.phase === 'stand' || k.phase === 'charge') && nodes.indexOf(k.phase === 'charge' ? k.from : k.node) >= 0) {
        if (power >= MASS[k.type]) { kidOff(k, 'slam', D); outs++; }
        else { bounced = k; k.stun = 0.8; k.t = Math.min(k.t, 0); k.phase = 'stand'; k.wob = 0.5; }
      }
    }
    if (bounced) {
      player.node = D;
      startMove(D, P, 'bounce', 0.2, 0);
      var bw = proj(NODE[D].x, NODE[D].y, true);
      game.audio.tone(130, 0.12, { wave: 'square', volume: 0.08 });
      game.fx.shake(6, 0.15);
      game.fx.burst(bw.x, bw.y - 80, { color: C.fl0, count: 8, speed: 200 });
      return;
    }
    for (var j = 0; j < kids.length; j++) {
      var c = kids[j];
      if (c.phase === 'climb' && c.rim === D) { kidOff(c, 'slam', D); outs++; }
      else if (c.phase === 'swim' && c.rim === D) c.delay += 0.3;
    }
    // 走り込んだ縁が沈み、反対側の縁が跳ね上がる
    var O = (D + 2) % 4;
    for (var q = 0; q < kids.length; q++) {
      var w = kids[q];
      if (w.phase !== 'climb') continue;
      if (w.rim === O && w.prog < 0.75) { kidOff(w, 'wave', O); outs++; }
      else if (w.rim !== D && w.rim !== O) w.prog = Math.max(0, w.prog - 0.2);
    }
    tilt.vx += DIR[D].x * 5; tilt.vy += DIR[D].y * 5;
    var rp = proj(DIR[D].x, DIR[D].y, true), ro = proj(DIR[O].x, DIR[O].y, true);
    rings.push({ x: rp.x, y: rp.y, r: 30, t: 0.6 });
    rings.push({ x: ro.x, y: ro.y, r: 20, t: 0.45 });
    if (outs === 0) game.audio.tone(300, 0.06, { wave: 'triangle', volume: 0.06 });
    chain(outs);
  }

  function stompEffect() {
    player.hopT = 0.3;
    if (stompCd > 0) { game.audio.play('se_tap', 0.2); return; }
    stompCd = STOMP_CD;
    bob.v += 260;
    game.audio.tone(110, 0.22, { wave: 'triangle', volume: 0.1, slide: -40 });
    var outs = 0;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k.phase === 'climb') {
        if (k.prog < STOMP_TH) { kidOff(k, 'wave', k.rim); outs++; }
        else k.prog = Math.max(0, k.prog - 0.25);
      } else if (k.phase === 'swim') k.delay += 0.35;
      else if (k.phase === 'stand' && k.node !== 4) { k.t = Math.min(k.t, Math.max(0, k.t - 0.35)); k.wob = 0.4; }
    }
    rings.push({ x: FX, y: FY + bob.y, r: 60, t: 0.8, big: true });
    chain(outs);
  }

  function arriveHop() {
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k.phase === 'stand' && k.node === 4) {
        // 跳び戻りは体当たりではない: 真ん中に立つ子にはじかれて元の縁へ戻る
        player.node = 4;
        startMove(4, player.from, 'bounce', 0.2, 0);
        k.wob = 0.4;
        game.audio.tone(130, 0.12, { wave: 'square', volume: 0.08 });
        game.fx.shake(5, 0.15);
        return;
      }
    }
    stompEffect();
  }

  function playerOff(k, dirIdx) {
    var w = playerWorld();
    hitStop = 0.45; hlKid = k; hlMe = true;
    playerOn = false; player.moving = false; buffered = null;
    fallFx = { x: w.x, y: w.y, dx: DIR[dirIdx].x * (DIR[dirIdx].x ? 0.55 : 1), dy: DIR[dirIdx].y, t: 0 };
    var pp = proj(w.x, w.y, true);
    game.feedback.bad(pp.x, pp.y - 140, { text: 'MISS', shake: 12 });
    respawnT = 1.4;
    if (isDemo) return;
    lives--;
    if (lives <= 0) finish(false);
  }

  function arrive() {
    var kind = player.kind;
    player.moving = false;
    if (kind === 'leap') { playerOff(null, leapDir); return; }
    player.node = player.to;
    if (kind === 'dash') arriveDash();
    else if (kind === 'hop') arriveHop();
    else if (kind === 'shoved') { tilt.vx += DIR[player.node].x * 4; tilt.vy += DIR[player.node].y * 4; }
    if (!player.moving && buffered && !finished) {
      var b = buffered; buffered = null;
      if (b.k === 'dash') doDash(b.d); else doStomp();
    }
  }

  // ── 子どもの動き(登る → 立つ → 両手を上げて狙う → 突進) ──────
  function resolveCharge(k) {
    var from = k.from, tgt = k.target;
    var nodes = from !== 4 && tgt !== 4 && (from + 2) % 4 === tgt ? [4, tgt] : [tgt];
    var pn = player.moving ? player.to : player.node;
    var dx = NODE[tgt].x - NODE[from].x, dy = NODE[tgt].y - NODE[from].y;
    var dirIdx = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    if (playerOn && player.kind !== 'leap' && pn >= 0 && nodes.indexOf(pn) >= 0) {
      if (pn === 4) {
        player.node = 4;
        startMove(4, dirIdx, 'shoved', 0.2, 0);
        game.audio.tone(180, 0.1, { wave: 'square', volume: 0.08 });
        game.fx.shake(8, 0.2);
        k.node = 4;
      } else {
        k.node = pn;
        playerOff(k, dirIdx);
      }
      k.phase = 'stand'; k.t = -0.9; k.warned = false;
    } else if (tgt !== 4) {
      kidOff(k, 'dodge', tgt);
      if (!isDemo) chain(1);
    } else {
      k.node = 4; k.phase = 'stand'; k.t = -0.6; k.warned = false;
    }
  }

  function stepKids(dt) {
    for (var i = kids.length - 1; i >= 0; i--) {
      var k = kids[i];
      k.wob = Math.max(0, k.wob - dt);
      if (k.phase === 'off') {
        k.t += dt;
        if (k.t > 2.2) kids.splice(i, 1);
        continue;
      }
      if (k.phase === 'swim') {
        k.t += dt;
        if (k.t >= SWIM_T + k.delay) { k.phase = 'climb'; k.t = 0; k.prog = 0; }
      } else if (k.phase === 'climb') {
        k.prog += dt / CLIMB_T[k.type];
        if (k.prog >= 1) {
          k.prog = 1;
          var occupied = player.node === k.rim && playerOn && !player.moving;
          for (var j = 0; j < kids.length; j++) if (kids[j] !== k && (kids[j].phase === 'stand' || kids[j].phase === 'charge') && kids[j].node === k.rim) occupied = true;
          if (occupied && player.node === k.rim) { k.prog = 0.55; k.wob = 0.4; }
          else if (!occupied) { k.phase = 'stand'; k.node = k.rim; k.t = -0.25; k.warned = false; }
        }
      } else if (k.phase === 'stand') {
        if (k.stun > 0) { k.stun -= dt; continue; }
        if (!playerOn) { k.t = Math.min(k.t, -0.2); continue; }
        k.t += dt;
        if (k.t < 0) continue;
        if (!k.warned) { k.warned = true; game.audio.tone(880, 0.09, { wave: 'square', volume: 0.06 }); }
        if (k.t < WIND_T * 0.5) {
          var tn = player.moving ? player.to : player.node;
          if (tn >= 0 && tn !== k.node) k.target = tn;
        }
        if (k.target === k.node) k.target = 4;
        if (k.t >= WIND_T) {
          k.phase = 'charge'; k.mt = 0; k.from = k.node;
          game.audio.tone(330, 0.1, { wave: 'sawtooth', volume: 0.05, slide: 200 });
        }
      } else if (k.phase === 'charge') {
        k.mt += dt / CHARGE_T;
        if (k.mt >= 1) resolveCharge(k);
      }
    }
  }

  // ── 1フレームの進行(本番とデモで共用) ─────────────────────
  function stepPhysics(dt) {
    var pw = playerOn ? playerWorld() : { x: 0, y: 0 };
    tilt.vx += ((pw.x * 0.9 - tilt.x) * 38 - tilt.vx * 5) * dt;
    tilt.vy += ((pw.y * 0.9 - tilt.y) * 38 - tilt.vy * 5) * dt;
    tilt.x += tilt.vx * dt; tilt.y += tilt.vy * dt;
    bob.v += (-bob.y * 60 - bob.v * 6) * dt;
    bob.y += bob.v * dt;
    for (var r = rings.length - 1; r >= 0; r--) {
      rings[r].t -= dt; rings[r].r += (rings[r].big ? 620 : 300) * dt;
      if (rings[r].t <= 0) rings.splice(r, 1);
    }
    player.hopT = Math.max(0, player.hopT - dt);
  }

  function stepGame(dt, countTime) {
    stepPhysics(dt);
    if (countTime && !finished && ready <= 0) {
      timeLeft -= dt;
      if (timeLeft <= 0) { timeUp(); return; }
    }
    if (hitStop > 0) { hitStop -= dt; if (hitStop <= 0) { hlKid = null; hlMe = false; } return; }
    if (fallFx) fallFx.t += dt;
    if (finished) { stepOffOnly(dt); return; }
    if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.tone(990, 0.12, { wave: 'square', volume: 0.07 });
      return;
    }
    elapsed += dt;
    stompCd = Math.max(0, stompCd - dt);
    if (!isDemo) autoSpawn(dt);
    if (player.moving) {
      player.mt += dt / player.dur;
      if (player.mt >= 1) { player.mt = 1; arrive(); }
    }
    if (!playerOn) {
      respawnT -= dt;
      if (respawnT <= 0) respawn();
    }
    stepKids(dt);
  }

  function stepOffOnly(dt) {
    for (var i = kids.length - 1; i >= 0; i--) if (kids[i].phase === 'off') kids[i].t += dt;
  }

  function respawn() {
    playerOn = true; fallFx = null;
    player.node = 4; player.moving = false; player.kind = 'idle'; player.hopT = 0.3;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if ((k.phase === 'stand' || k.phase === 'charge') && (k.node === 4 || k.phase === 'charge')) {
        for (var r = 0; r < 4; r++) if (!rimBusy(r)) { k.node = r; break; }
        k.phase = 'stand'; k.t = -0.8; k.warned = false;
      }
    }
    game.audio.play('se_tap', 0.3);
  }

  function timeUp() {
    timeLeft = 0;
    hitStop = 0.45; hlMe = false; hlKid = null;
    for (var i = 0; i < kids.length; i++) if (kids[i].phase === 'stand' || kids[i].phase === 'climb') { hlKid = kids[i]; break; }
    game.feedback.bad(W / 2, Math.round(H * 0.32), { text: 'TIME UP', shake: 8 });
    finish(false);
  }

  function finish(win) {
    if (finished) return;
    finished = true; ok = win; endWait = 1.3;
    if (win) { score += Math.round(timeLeft * 30) + lives * 200; hitStop = 0.35; hlMe = true; }
    if (state !== S.PLAYING) return;
    game.audio.stopBgm();
    if (win) {
      game.audio.play('se_success', 0.6);
      game.fx.flash('#ffffff', 0.2);
      game.fx.burst(FX, FY - 120, { color: C.yellow, count: 34, speed: 560 });
    } else {
      game.audio.play('se_failure', 0.6);
    }
  }

  // ── 描画 ──────────────────────────────────────────────
  function ellipse(cx, cy, rx, ry, col, a) {
    var n = Math.max(3, Math.round(ry / 3));
    for (var i = 0; i < n; i++) {
      var v = -1 + (i + 0.5) * 2 / n;
      var hw = rx * Math.sqrt(Math.max(0, 1 - v * v));
      game.draw.rect(cx - hw, cy + v * ry - ry / n, hw * 2, ry * 2 / n + 1, col, a);
    }
  }
  function ring(cx, cy, rx, ry, col, w) {
    var seg = 20, px = cx + rx, py = cy;
    for (var i = 1; i <= seg; i++) {
      var a = i / seg * Math.PI * 2;
      var nx = cx + Math.cos(a) * rx, ny = cy + Math.sin(a) * ry;
      game.draw.line(px, py, nx, ny, col, w);
      px = nx; py = ny;
    }
  }

  function drawBackdrop(t) {
    game.draw.gradient(0, HORIZON, [[0, C.sky0], [1, C.sky1]]);
    // 遠くの山と森(奥ほど彩度を落とす)
    for (var m = 0; m < 5; m++) game.draw.circle(80 + m * 240, HORIZON + 40, 170 + (m % 2) * 50, '#9fc3cf', 1);
    game.draw.rect(0, HORIZON - 30, W, 34, '#7fa894', 1);
    for (var i = 0; i < 14; i++) {
      game.draw.sprite(TREE, { g: i % 2 ? '#6f9a80' : '#5f8a74', t: '#7a6a5a' }, 30 + i * 78, HORIZON - 40 + (i % 3) * 4, 5, { anchor: 'center' });
    }
    // 湖面
    game.draw.gradient(HORIZON, 1440, [[0, '#8fcbe2'], [0.18, C.lake0], [0.7, C.lake1], [1, C.lake2]]);
    for (var y = HORIZON + 14; y < 1430; y += 30 + (y - HORIZON) * 0.06) {
      var k = (y - HORIZON) / (1440 - HORIZON);
      var off = Math.sin(t * 1.6 + y * 0.05) * 40 * k;
      game.draw.rect(60 + off + ((y * 7) % 200), y, 120 + 300 * k, 3 + 4 * k, '#ffffff', 0.18 + 0.12 * k);
      game.draw.rect(640 - off + ((y * 13) % 180), y + 8, 90 + 220 * k, 2 + 3 * k, '#ffffff', 0.14 + 0.1 * k);
    }
    // 遠くの見張り台とすべり台の浮き(小さな板)
    var tb = Math.sin(t * 1.3) * 3;
    ellipse(150, HORIZON + 112 + tb, 70, 14, '#e8e8e2', 1);
    game.draw.rect(132, HORIZON + 20 + tb, 36, 90, '#d9a070', 1);
    game.draw.rect(118, HORIZON + 8 + tb, 64, 16, '#ff9a6a', 1);
    game.draw.line(168, HORIZON + 30 + tb, 230, HORIZON + 106 + tb, '#7fc0e8', 12);
    ellipse(900, HORIZON + 140 + Math.sin(t * 1.1 + 1) * 3, 90, 16, '#f0d070', 1);
    game.draw.sprite(SWIM, KID_PAL[0], 880, HORIZON + 122 + Math.sin(t * 2) * 3, 3, { anchor: 'center', alpha: 0.75 });
    game.draw.sprite(SWIM, KID_PAL[1], 930, HORIZON + 126 + Math.sin(t * 2 + 1) * 3, 3, { anchor: 'center', alpha: 0.75 });
  }

  function floatLayer(r, col, side, sideCol) {
    var step = 10;
    for (var sx = -r * RX; sx < r * RX; sx += step) {
      var u = (sx + step / 2) / RX;
      var hd = Math.sqrt(Math.max(0, r * r - u * u));
      var y0 = FY - hd * RY + floatH(u, -hd), y1 = FY + hd * RY + floatH(u, hd);
      if (side) game.draw.rect(FX + sx, y1 - 4, step + 0.5, 50, sideCol, 1);
      game.draw.rect(FX + sx, y0, step + 0.5, y1 - y0, col, 1);
    }
  }

  function drawFloat(t) {
    // 水に落ちる影
    ellipse(FX, FY + 70 + bob.y * 0.5, RX * 1.06, RY * 0.9, C.shadow, 0.25);
    floatLayer(1, C.fl0, true, C.flSide2);
    floatLayer(0.88, C.fl1, false);
    floatLayer(0.66, C.fl0, false);
    floatLayer(0.44, C.fl1, false);
    // 真ん中の足踏みマーク(波が出せる時に光る)
    var ready2 = stompCd <= 0 && playerOn;
    var cp = proj(0, 0, true);
    ellipse(cp.x, cp.y, 70, 30, ready2 ? C.yellow : '#f0b060', 1);
    if (ready2) ellipse(cp.x, cp.y, 90 + Math.sin(t * 6) * 8, 40, C.yellow, 0.25);
    // 手前の水際の泡
    for (var i = 0; i < 9; i++) {
      var a = Math.PI * (0.1 + i * 0.1);
      var fp = proj(Math.cos(a), Math.sin(a), true);
      game.draw.circle(fp.x, fp.y + 46 + Math.sin(t * 4 + i) * 3, 12, C.foam, 0.55);
    }
    // 自分が縁に立っているとき、その縁の外は危険(赤いトゲ)
    if (playerOn && !player.moving && player.node < 4 && !finished) {
      var d = DIR[player.node];
      var blink = Math.floor(t * 8) % 2 === 0 ? 1 : 0.55;
      for (var s = -2; s <= 2; s++) {
        var ang = Math.atan2(d.y, d.x) + s * 0.16;
        var e1 = proj(Math.cos(ang) * 1.02, Math.sin(ang) * 1.02, true);
        var e2 = proj(Math.cos(ang) * 1.18, Math.sin(ang) * 1.18, true);
        game.draw.line(e1.x - 10, e1.y, e2.x, e2.y, C.red, 7);
        game.draw.line(e1.x + 10, e1.y, e2.x, e2.y, C.red, 7);
        game.draw.circle(e2.x, e2.y, 5, C.red, blink);
      }
    }
  }

  function shadowAt(x, y, s) { ellipse(x, y, 40 * s, 13 * s, '#000000', 0.25); }

  function whitePal(pal) { var o = {}; for (var key in pal) o[key] = '#ffffff'; return o; }

  function drawKid(k, t) {
    var pal = KID_PAL[k.type];
    var big = k.type === 2 ? 1.3 : 1;
    if (k.phase === 'off') {
      var tt = k.t;
      if (tt < 0.45) {
        var wx = k.ox + k.dx * tt * 1.4, wy = k.oy + k.dy * tt * 1.4;
        var pp = proj(wx, wy, false);
        var lift = Math.sin(tt / 0.45 * Math.PI) * 120;
        game.draw.sprite(ARMSUP, pal, pp.x, pp.y - 60 - lift, 9 * pp.s * big, { anchor: 'center', flipY: Math.floor(tt * 10) % 2 === 1 });
      } else {
        var lx = k.ox + k.dx * 0.63, ly = k.oy + k.dy * 0.63;
        var drift = (tt - 0.45) * 0.25;
        var sp = proj(lx + k.dx * drift, ly + k.dy * drift, false);
        var fresh = tt < 0.8;
        if (fresh) ring(sp.x, sp.y, 40 + (tt - 0.45) * 260, 14 + (tt - 0.45) * 90, 'rgba(255,255,255,0.8)', 5);
        if (fresh) for (var d = 0; d < 5; d++) game.draw.circle(sp.x - 50 + d * 25, sp.y - 30 - Math.sin((tt - 0.45) * 9 + d) * 40, 9, C.foam, 0.9);
        var al = Math.max(0, 1 - (tt - 1.4) * 1.3);
        game.draw.sprite(SWIM, pal, sp.x, sp.y - 20 + Math.sin(t * 5 + k.rim) * 5, 8 * sp.s * big, { anchor: 'center', alpha: Math.min(1, al) });
      }
      return;
    }
    var w = kidWorld(k);
    if (k.phase === 'swim') {
      var sp2 = proj(w.x, w.y, false);
      var rr = 30 + (k.t % 0.5) * 120;
      ring(sp2.x, sp2.y, rr, rr * 0.35, 'rgba(255,255,255,0.7)', 4);
      game.draw.circle(sp2.x + Math.sin(t * 9) * 20, sp2.y - 10 - (t * 80 % 40), 6, C.foam, 0.8);
      game.draw.sprite(SWIM, pal, sp2.x, sp2.y - 10 + Math.sin(t * 6) * 4, 8 * sp2.s * big, { anchor: 'center', alpha: Math.min(1, k.t / 0.3) });
      return;
    }
    if (k.phase === 'climb') {
      var cp = proj(w.x, w.y, true);
      var rise = k.prog * 70 * big;
      var shake = k.wob > 0 ? Math.sin(t * 50) * 8 : 0;
      game.draw.sprite(CLIMB[Math.floor(t * 4 + k.rim) % 2], pal, cp.x + shake, cp.y - 10 - rise, 9 * cp.s * big, { anchor: 'center' });
      // 立ち上がるまでの残り(縮むリング)
      var left = 1 - k.prog;
      ring(cp.x, cp.y - 40 - rise, 60 * cp.s * (0.4 + left * 0.6), 60 * cp.s * (0.4 + left * 0.6), k.prog > 0.7 ? C.red : 'rgba(255,255,255,0.85)', 5);
      if (hlKid === k && hitStop > 0) game.draw.sprite(CLIMB[0], whitePal(pal), cp.x, cp.y - 10 - rise, 11 * cp.s * big, { anchor: 'center', alpha: 0.7 });
      return;
    }
    var p = proj(w.x, w.y, true);
    shadowAt(p.x, p.y, p.s * big);
    var winding = k.phase === 'stand' && k.t >= 0 && k.stun <= 0 && playerOn;
    var wob = k.wob > 0 ? Math.sin(t * 40) * 10 : 0;
    var spr = winding || k.phase === 'charge' ? ARMSUP : STAND[Math.floor(t * 3 + k.rim) % 2];
    var px = 9 * p.s * big;
    game.draw.sprite(spr, pal, p.x + wob, p.y - 6 * px, px, { anchor: 'center', flipX: k.phase === 'charge' && DIR[k.target] && DIR[k.target].x < 0 });
    if (hlKid === k && hitStop > 0) game.draw.sprite(spr, whitePal(pal), p.x, p.y - 6 * px, px * 1.25, { anchor: 'center', alpha: 0.75 });
    if (winding && !finished) {
      // 狙いの予告: 頭上の赤い「!」と、狙う場所への赤い矢印
      var on = Math.floor(t * 12) % 2 === 0 || k.t < WIND_T * 0.5;
      if (on) {
        game.draw.rect(p.x - 8, p.y - 13 * px - 70, 16, 44, C.red, 1);
        game.draw.rect(p.x - 8, p.y - 13 * px - 18, 16, 14, C.red, 1);
      }
      var tw = NODE[k.target], tp = proj(tw.x, tw.y, true);
      for (var c = 1; c <= 4; c++) {
        var f = c / 5;
        var ax = lerp(p.x, tp.x, f), ay = lerp(p.y, tp.y, f);
        var ux = tp.x - p.x, uy = tp.y - p.y, ul = Math.sqrt(ux * ux + uy * uy) || 1;
        ux /= ul; uy /= ul;
        game.draw.line(ax - ux * 18 - uy * 16, ay - uy * 18 + ux * 16, ax + ux * 6, ay + uy * 6, C.red, on ? 8 : 4);
        game.draw.line(ax - ux * 18 + uy * 16, ay - uy * 18 - ux * 16, ax + ux * 6, ay + uy * 6, C.red, on ? 8 : 4);
      }
    }
    if (k.stun > 0) for (var st = 0; st < 3; st++) game.draw.circle(p.x + Math.cos(t * 8 + st * 2.1) * 40, p.y - 13 * px + Math.sin(t * 8 + st * 2.1) * 12, 7, C.yellow, 1);
  }

  function drawPlayer(t) {
    if (!playerOn) {
      if (!fallFx) return;
      var tt = fallFx.t;
      if (hitStop > 0 || tt < 0.4) {
        var q = Math.min(1, tt / 0.4);
        var fp = proj(fallFx.x + fallFx.dx * q * 0.6, fallFx.y + fallFx.dy * q * 0.6, false);
        var lift = Math.sin(q * Math.PI) * 110;
        game.draw.sprite(ARMSUP, ME_PAL, fp.x, fp.y - 70 - lift, 9.5 * fp.s, { anchor: 'center', flipY: hitStop <= 0 && Math.floor(tt * 10) % 2 === 1 });
        if (hlMe && hitStop > 0) game.draw.sprite(ARMSUP, whitePal(ME_PAL), fp.x, fp.y - 70, 12 * fp.s, { anchor: 'center', alpha: 0.75 });
      } else {
        var sp = proj(fallFx.x + fallFx.dx * 0.6, fallFx.y + fallFx.dy * 0.6, false);
        if (tt < 0.8) ring(sp.x, sp.y, 40 + (tt - 0.4) * 260, 14 + (tt - 0.4) * 90, 'rgba(255,255,255,0.85)', 5);
        game.draw.sprite(SWIM, ME_PAL, sp.x, sp.y - 20 + Math.sin(t * 5) * 5, 8.5 * sp.s, { anchor: 'center' });
      }
      return;
    }
    var w = playerWorld();
    var p = proj(w.x, w.y, true);
    shadowAt(p.x, p.y, p.s * 1.05);
    var hop = player.hopT > 0 ? Math.sin(player.hopT / 0.3 * Math.PI) * 50 : 0;
    var spr = player.moving || player.hopT > 0 ? ARMSUP : STAND[Math.floor(t * 3) % 2];
    var px = 9.5 * p.s;
    if (player.moving && player.kind === 'dash') {
      // 体当たりの勢い(後ろに残る板)
      var a = NODE[player.from], bp = proj(lerp(a.x, w.x, 0.6), lerp(a.y, w.y, 0.6), true);
      game.draw.sprite(STAND[0], ME_PAL, bp.x, bp.y - 6 * px, px, { anchor: 'center', alpha: 0.3 });
      if (player.power >= 2) game.draw.circle(p.x, p.y - 6 * px, 80, C.yellow, 0.3);
    }
    game.draw.sprite(spr, ME_PAL, p.x, p.y - 6 * px - hop + Math.sin(t * 3) * 2, px, { anchor: 'center', flipX: player.face });
    if (hlMe && hitStop > 0) game.draw.sprite(spr, whitePal(ME_PAL), p.x, p.y - 6 * px - hop, px * 1.25, { anchor: 'center', alpha: 0.7 });
    // 王さまの旗(てっぺんの印)
    game.draw.line(p.x + 30 * p.s, p.y - 13 * px - hop, p.x + 30 * p.s, p.y - 13 * px - 70 - hop, '#ffffff', 5);
    game.draw.rect(p.x + 30 * p.s, p.y - 13 * px - 70 - hop + Math.sin(t * 8) * 3, 44, 26, C.yellow, 1);
  }

  function drawWorld(t) {
    drawBackdrop(t);
    // 奥の縁の外(北)にいる子は台の後ろに
    var back = [], front = [];
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      var w = k.phase === 'off' ? { y: k.oy + k.dy } : kidWorld(k);
      if ((k.phase === 'swim' || k.phase === 'climb' || k.phase === 'off') && w.y < -0.5) back.push(k);
      else front.push(k);
    }
    for (var b = 0; b < back.length; b++) drawKid(back[b], t);
    drawFloat(t);
    for (var r = 0; r < rings.length; r++) {
      var rg = rings[r];
      ring(rg.x, rg.y, rg.r, rg.r * 0.4, rg.big ? 'rgba(255,240,150,0.9)' : 'rgba(255,255,255,0.85)', rg.big ? 7 : 5);
    }
    // 台の上と手前: 奥から順に
    var list = [];
    for (var f = 0; f < front.length; f++) {
      var fk = front[f];
      var fw = fk.phase === 'off' ? { y: fk.oy + fk.dy * 0.6 } : kidWorld(fk);
      list.push({ y: fw.y, k: fk });
    }
    var pw = playerOn ? playerWorld() : (fallFx ? { y: fallFx.y + fallFx.dy * 0.6 } : { y: 0 });
    list.push({ y: pw.y + 0.01, me: true });
    list.sort(function(a, c) { return a.y - c.y; });
    for (var n = 0; n < list.length; n++) {
      if (list[n].me) drawPlayer(t); else drawKid(list[n].k, t);
    }
  }

  function drawPad(t) {
    // 親指ゾーン: 桟橋の板と、はらう方向の山形+真ん中の足踏みボタン
    game.draw.rect(0, 1440, W, H - 1440, C.woodD, 1);
    for (var y = 1448; y < H; y += 64) game.draw.rect(0, y, W, 56, C.wood, 1);
    for (var x = 120; x < W; x += 280) game.draw.rect(x, 1440, 8, H - 1440, C.woodD, 0.6);
    var act = canAct();
    game.draw.circle(PAD_X, PAD_Y, 220, '#ffffff', act ? 0.16 + 0.06 * Math.sin(t * 5) : 0.06);
    game.draw.circle(PAD_X, PAD_Y, 214, C.woodD, 0.35);
    for (var d = 0; d < 4; d++) {
      var dx = DIR[d].x, dy = DIR[d].y;
      var cx = PAD_X + dx * 150, cy = PAD_Y + dy * 150;
      var at = playerOn && !player.moving && player.node === d;
      var col = at ? C.red : '#ffffff';
      var pulse = Math.sin(t * 6 + d) * 6;
      game.draw.line(cx - dx * 20 - dy * 34 + dx * pulse, cy - dy * 20 + dx * 34 + dy * pulse, cx + dx * 18 + dx * pulse, cy + dy * 18 + dy * pulse, col, 14);
      game.draw.line(cx - dx * 20 + dy * 34 + dx * pulse, cy - dy * 20 - dx * 34 + dy * pulse, cx + dx * 18 + dx * pulse, cy + dy * 18 + dy * pulse, col, 14);
    }
    var sr = stompCd <= 0;
    game.draw.circle(PAD_X, PAD_Y, 62, sr ? C.yellow : '#9a8a6a', 1);
    game.draw.circle(PAD_X, PAD_Y, 62 * (1 - stompCd / STOMP_CD), '#ffffff', sr ? 0.0 : 0.35);
    game.draw.circle(PAD_X, PAD_Y, 30, '#ffffff', 0.5);
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 228, '#0b2a40', 0.35);
    for (var i = 0; i < NEEDED; i++) {
      var got = i < splashed;
      var x = 52 + i * 64, y = 78;
      game.draw.sprite(SWIM, got ? { c: '#5a7a8a', f: '#5a7a8a', k: '#2a4a5a', m: '#2a4a5a', v: '#5a7a8a' } : KID_PAL[i % 3], x, y, 5, { anchor: 'center', alpha: got ? 0.6 : 1 });
      if (got) ring(x, y + 14, 24, 8, 'rgba(255,255,255,0.8)', 3);
    }
    txt(splashed + ' / ' + NEEDED, 60, 168, 46, '#ffffff', 'left');
    txt('SCORE ' + score, W / 2 + 60, 168, 40, '#ffffff');
    for (var l = 0; l < LIVES; l++) {
      var lx = W - 60 - l * 74;
      game.draw.circle(lx, 150, 28, l < lives ? C.fl1 : '#4a6a7a', 1);
      game.draw.circle(lx, 150, 14, l < lives ? '#ffffff' : '#2a4a5a', 1);
    }
    var low = timeLeft < 5 && Math.floor(t * 6) % 2 === 0;
    game.draw.rect(40, 204, W - 80, 16, '#0b2a40', 0.8);
    game.draw.rect(40, 204, (W - 80) * Math.max(0, timeLeft / TIME_LIMIT), 16, low ? C.red : C.yellow, 1);
  }

  // ── ATTRACTデモ(実ロジック): 右へはらって登りかけの子を押し出し、跳ね上がった左の縁の子も落とす → 縁に立ったまま奥の子の突進を受けて落ちる ──
  var DEMO_CYC = 7.2;
  var demo = { t: 0, gx: PAD_X, gy: PAD_Y, press: false, did: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var c = demo.t % DEMO_CYC;
    if (c < dt || demo.t <= dt) {
      initGame(); isDemo = true; ready = 0; lives = 9;
      spawnKid(1, 0); spawnKid(3, 0);
      demo.did = 0;
    }
    demo.press = false;
    demo.gx = PAD_X + Math.sin(demo.t * 1.7) * 20; demo.gy = PAD_Y + Math.cos(demo.t * 1.3) * 14;
    if (c >= 0.85 && c < 1.15) {
      var f = (c - 0.85) / 0.3;
      demo.gx = PAD_X - 60 + f * 260; demo.gy = PAD_Y; demo.press = true;
    } else if (c >= 1.15 && demo.did === 0) {
      demo.did = 1; doDash(1);
    }
    if (c >= 1.5 && demo.did === 1) { demo.did = 2; spawnKid(0, 1); }
    if (c >= 2.9 && c < 3.6) { demo.gx = PAD_X + 200 + Math.sin(c * 20) * 6; demo.gy = PAD_Y - 10; }
    stepGame(dt, false);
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
    ptr = { x: x, y: y };
    hintT = 0;
    game.fx.burst(x, y, { color: '#ffffff', count: 3, speed: 90 });
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || !ptr) return;
    var dx = x - ptr.x, dy = y - ptr.y;
    ptr = null;
    var done;
    if (dx * dx + dy * dy < 60 * 60) done = doStomp();
    else done = doDash(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
    if (!done) game.audio.play('se_tap', 0.12);
  });

  // ── メインループ(1本だけ) ─────────────────────────────
  game.onUpdate(function(dt) {
    if (player === undefined) initGame();
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawWorld(t);
      drawPad(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      var lb = Math.sin(t * 2) * 6;
      txt(GAME_TITLE, W / 2, 120 + lb, 96, C.yellow);
      txt('HI-SCORE ' + (game.best || 0), W / 2, 196, 38, '#ffffff');
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 40, 46, C.red);
      else txt('INSERT COIN', W / 2, H - 40, 38, '#ffffff');
      return;
    }

    if (state === S.RESULT) {
      stepPhysics(dt);
      stepOffOnly(dt);
      if (fallFx) fallFx.t += dt;
      drawWorld(t);
      drawPad(t);
      game.draw.rect(0, Math.round(H * 0.15), W, 520, '#0b2a40', 0.55);
      if (ok) {
        for (var s = 0; s < 8; s++) game.draw.circle(80 + s * 130, 330 + Math.sin(t * 4 + s) * 40, 16, [C.yellow, C.fl1, C.red, C.good][s % 4], 0.9);
        txt('CLEAR', W / 2, 420 + Math.sin(t * 5) * 8, 120, C.yellow);
      } else {
        txt('GAME OVER', W / 2, 410, 104, C.red);
        if (splashed < NEEDED) txt('あと' + (NEEDED - splashed) + '人!', W / 2, 500, 56, '#ffffff');
      }
      txt('SCORE ' + score, W / 2, 590, 58, '#ffffff');
      txt('NICE ' + waveOuts, W / 2 - 160, 660, 40, C.yellow);
      txt('x' + Math.max(1, maxChain), W / 2 + 160, 660, 40, C.yellow);
      if (ok && score > bestAtStart) txt('NEW RECORD', W / 2, 740, 56, C.yellow);
      else txt('BEST ' + Math.max(bestAtStart, ok ? score : 0), W / 2, 740, 44, '#ffffff');
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 40, 42, '#ffffff');
      return;
    }

    // PLAYING
    if (finished) {
      endWait -= dt;
      stepGame(dt, false);
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { pushed: splashed, wave: waveOuts, chain: maxChain, falls: LIVES - lives };
        if (ok) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else {
      stepGame(dt, true);
    }
    drawWorld(t);
    drawPad(t);
    drawHud(t);
    if (hintT > 0 && !finished) {
      hintT -= dt;
      var hf = (1.5 - hintT) % 0.75 / 0.75;
      game.draw.hand(PAD_X - 80 + hf * 240, PAD_Y, { press: hf < 0.8, scale: 13, alpha: 0.55 });
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.33), 112, C.yellow);
    if (finished) txt(ok ? 'FINISH' : (timeLeft <= 0 ? 'TIME UP' : 'GAME OVER'), W / 2, Math.round(H * 0.33), 100, ok ? C.yellow : C.red);
  });

  game.onStart(function() {
    game.audio.melody([
      ['G5', 0.5], ['E5', 0.5], ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['A5', 0.5], ['G5', 1],
      ['F5', 0.5], ['D5', 0.5], ['B4', 0.5], ['D5', 0.5], ['F5', 0.5], ['G5', 0.5], ['E5', 1],
      ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['C6', 0.5], ['B5', 0.5], ['G5', 0.5], ['A5', 1],
      ['G5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 2]
    ], { tempo: 150, wave: 'square', volume: 0.05, loop: true, bass: [['C3', 1], ['G3', 1], ['C3', 1], ['G3', 1], ['G2', 1], ['D3', 1], ['G2', 1], ['D3', 1]] });
    state = S.ATTRACT;
    initGame();
  });
})(game);
