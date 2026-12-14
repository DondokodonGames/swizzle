// J-N6424-0023v2-beach-stake-sink.js
// 砂浜の杭沈め — 店長と交互に1回ずつ大きな木槌で杭を打ち込み、相手の板を支える杭を沈めて、先に相手の足場を砂へ沈める
// 操作: 店長の板を支える3本の杭(または画面下の3つの杭ボタン)を押し続けて木槌を振り上げ、離して打ち込む。振り上げきった所で離すと強く入り、持ちすぎると腕が疲れて下がる。寄せ波をかぶって黒く濡れた砂の杭はよく沈み、白い貝殻まじりの砂は1回目は跳ね返る。3.5秒迷うと手番を飛ばされる(社内メモ。画面には出さない)
// 終わり: 店長の足場を先に沈めればCLEAR。自分の足場が先に沈む、またはTIME UPで店長より高く残っていなければGAME OVER
// @mechanic: turn_attack
// @theme: beach_hut_stake_sink_duel
// 世界観: 夏の海の家の裏の砂浜で、アルバイトの大学生が店長と交互に杭を1回ずつ打ち込み、相手の立つ板を先に砂へ沈め合う力比べ。店長はいつも一番高い杭を力まかせに叩くだけなので、寄せ波で濡れた杭を見極めて振り下ろし、店長をくるぶしまで砂に埋める
// 残るもの: 正誤(CLEAR/GAME OVER) + 店長の足場を沈めた深さ・自分の足場の残り・会心の一打の数のスコア
// スタイル: 90s BIG SPRITE
// @art-direction: water

(function (game) {
  var STYLE = { bg: ['#6ac8f0', '#f0d8a0'], main: ['#e8c890', '#3a8ad8', '#c8864a'], accent: ['#ff5a3a', '#ffe04a'] };
  var W = game.canvas.width;
  var H = game.canvas.height;
  // 90s BIG SPRITE: 画面の1/3を占める2人、足元に楕円の影、背景は横1層(海の家の裏壁と海)
  var C = {
    sky0: '#5ab8f0', sky1: '#bfe8fa', sea: '#2a8ad8', seaL: '#6ac8f8', hut: '#b8864a', hutD: '#8a5a2a', hutL: '#d8a868',
    sand: '#e8c890', sandL: '#f4dcb0', sandD: '#c8a060', wet: '#9a7a4a', wetL: '#c8a878', shell: '#ffffff', shellD: '#e8d0c0',
    foam: '#ffffff', water: '#4aa8e8',
    post: '#a8743a', postL: '#d8a060', postD: '#6a4420', board: '#c8964a', boardL: '#e8bc78', boardD: '#7a5020',
    head: '#b07840', headL: '#d8a060', headD: '#6a4420', handle: '#8a5a2a',
    good: '#ffe04a', bad: '#ff4a3a', white: '#ffffff', ink: '#1a1018', shadow: '#5a4020'
  };

  var GAME_TITLE = 'STAKE DOWN';
  var TIME_LIMIT = 24;
  var POSTS = 3;
  var POST_H = 3;
  var FULL = POSTS * POST_H;
  var UNIT = 40;
  var TURN_T = 3.5;
  var WIND_T = 0.7;
  var STRIKE_T = 0.45;
  var CHARGE_T = 0.55, TIRE_T = 0.95;
  var MGR_POW = 1.6;
  var BASE_Y = 1170;
  var SEA_Y = 1400;
  var WAVE_T = 1.6;
  var ME_X = 280, MG_X = 800;
  var POST_DX = [-140, 0, 140];
  var BTN_X = [230, 540, 850];
  var BTN_Y = Math.round(H * 0.84);
  var WAVE_SEQ = [4, 0, 5, 3, 2, 4, 1, 3, 5, 0, 4, 2];
  var SHELLS = [[1, 4], [2, 3], [0, 5]];
  var FACTOR = { wet: 2, dry: 1, shell: 0.25 };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var demoMode = true;
  var layoutNo = 0;
  var posts, sub, subT, turnT, charging, target, waveClock, strikeInfo, hitStop, stopAt, pendingBad;
  var timeLeft, phase, ready, endStop, outro, ok, timeUpEnd, finalScore, perfects, myHits, halfShown, moodMe, moodMg, moodT, sinkAnim;

  var ST = {
    idle: ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '..osmmmmso..', '...owwwwo...', '.owwbbbbwwo.', 'osbwbbbbwbso', 'osbbbbbbbbso', '.s.bbbbbb.s.', '...pppppp...', '..pppPPppp..', '..ppp..ppp..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..'],
    idle2: ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '..osmmmmso..', '...owwwwo...', '.owwbbbbwwo.', 'osbwbbbbwbso', '.sbbbbbbbbs.', '..sbbbbbbs..', '...pppppp...', '..pppPPppp..', '..ppp..ppp..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..'],
    swing: ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '..osmmmmso..', 's..owwwwo..s', 'sowwbbbbwwos', '.obwbbbbwbo.', '.obbbbbbbbo.', '...bbbbbb...', '...pppppp...', '..pppPPppp..', '..ppp..ppp..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..'],
    strike: ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '..osmkkmso..', '...owwwwo...', '.owwbbbbwwo.', 'obwbbbbwbsss', 'obbbbbbbbsss', '..bbbbbb....', '...pppppp...', '..pppPPppp..', '.ppp....ppp.', '.ss......ss.', '.ss......ss.', 'yyy......yyy'],
    cheer: ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohssssssho.', '.osksssskso.', '.osssssssso.', '..osmkkmso..', 's..owwwwo..s', 'sowwbbbbwwos', '.obwbbbbwbo.', '.obbbbbbbbo.', '...bbbbbb...', '...pppppp...', '..pppPPppp..', '..ppp..ppp..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..'],
    sink: ['...oooooo...', '..ohhhhhho..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '..osskksso..', '...owwwwo...', '.owwbbbbwwo.', 'osbwbbbbwbso', 'osbbbbbbbbso', '.s.bbbbbb.s.', '...pppppp...', '..pppPPppp..', '..ppp..ppp..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..']
  };
  var ST_PAL = { o: '#1a1018', h: '#2a1a14', s: '#f4c090', e: '#1a1018', m: '#c8504a', k: '#5a1a1a', w: '#ffffff', b: '#3a8ad8', p: '#ff8a3a', P: '#c85a1a', y: '#ffd04a' };
  var MG = {
    idle: ['...oooooo...', '..orrwwrro..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '.osggggggso.', '..osmmmmso..', '.oaaafaaaao.', 'oaafaaaafaao', 'saaaaaaaaaas', 'saafaaaafaas', '.oaaaaaaaao.', '..kkkkkkkk..', '..kkk..kkk..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..'],
    idle2: ['...oooooo...', '..orrwwrro..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '.osggggggso.', '..osmmmmso..', '.oaaafaaaao.', 'oaafaaaafaao', '.saaaaaaaas.', '.saafaafaas.', '.oaaaaaaaao.', '..kkkkkkkk..', '..kkk..kkk..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..'],
    swing: ['...oooooo...', '..orrwwrro..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '.osggggggso.', 's.osmmmmso.s', 'soaaafaaaaos', '.aafaaaafaa.', '.aaaaaaaaaa.', '.aafaaaafaa.', '.oaaaaaaaao.', '..kkkkkkkk..', '..kkk..kkk..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..'],
    strike: ['...oooooo...', '..orrwwrro..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '.osggggggso.', '..osmkkmso..', '.oaaafaaaao.', 'sssfaaaafaao', 'sssaaaaaaaao', '....aafaaaa.', '.oaaaaaaaao.', '..kkkkkkkk..', '.kkk....kkk.', '.ss......ss.', '.ss......ss.', 'yyy......yyy'],
    laugh: ['...oooooo...', '..orrwwrro..', '.ohhhhhhhho.', '.ohssssssho.', '.osksssskso.', '.osssssssso.', '.osggggggso.', '..osmkkmso..', '.oaaafaaaao.', 'oaafaaaafaao', 'saaaaaaaaaas', 'saafaaaafaas', '.oaaaaaaaao.', '..kkkkkkkk..', '..kkk..kkk..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..'],
    sink: ['...oooooo...', '..orrwwrro..', '.ohhhhhhhho.', '.ohssssssho.', '.osesssseso.', '.osssssssso.', '.osggggggso.', '..osskksso..', '.oaaafaaaao.', 'oaafaaaafaao', 'saaaaaaaaaas', 'saafaaaafaas', '.oaaaaaaaao.', '..kkkkkkkk..', '..kkk..kkk..', '...ss..ss...', '...ss..ss...', '..yyy..yyy..']
  };
  var MG_PAL = { o: '#1a1018', r: '#e8302a', w: '#ffffff', h: '#6a6a6a', s: '#e8b080', e: '#1a1018', g: '#5a4a40', m: '#c8504a', k: '#2a3a5a', a: '#ff9a3a', f: '#ffe8a0', y: '#ffd04a' };
  var GULL = [['o...o', '.o.o.', '..o..'], ['.....', 'oo.oo', '..o..']];

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function sfx(id, v) { if (!demoMode) game.audio.play(id, v); }
  function beep(n, d, o) { if (!demoMode) game.audio.tone(n, d, o); }
  function ellipse(x, y, rx, ry, col, a) {
    var n = 8;
    for (var i = 0; i < n; i++) {
      var yy = -ry + (i + 0.5) * 2 * ry / n;
      var ww = rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)));
      game.draw.rect(x - ww, y + yy - ry / n, ww * 2, 2 * ry / n + 1, col, a);
    }
  }

  function sideSum(s) { var n = 0; for (var i = s * 3; i < s * 3 + 3; i++) n += posts[i].h; return n; }
  function sandOf(i) { return posts[i].shell ? 'shell' : posts[i].wetT > 0 ? 'wet' : 'dry'; }

  function initGame() {
    posts = [];
    var sh = SHELLS[layoutNo % SHELLS.length];
    for (var i = 0; i < 6; i++) posts.push({ x: (i < 3 ? ME_X : MG_X) + POST_DX[i % 3], h: POST_H, wetT: 0, shell: i === sh[0] || i === sh[1], flash: 0 });
    phase = 'ready'; ready = 0.8; timeLeft = TIME_LIMIT; endStop = 0; outro = 0; ok = false; timeUpEnd = false; finalScore = 0;
    sub = 'you'; subT = 0; turnT = TURN_T; charging = null; target = -1; waveClock = 0.4; strikeInfo = null;
    hitStop = 0; stopAt = null; pendingBad = false;
    perfects = 0; myHits = 0; halfShown = false; moodMe = 'idle'; moodMg = 'idle'; moodT = 0; sinkAnim = 0;
  }

  // ── 波: WAVE_T 秒ごとに、どこか1本の杭の根元まで寄せてくる ──
  function waveEnv() {
    var u = (waveClock % WAVE_T) / WAVE_T;
    if (u < 0.4) return Math.sin(u / 0.4 * Math.PI / 2);
    if (u < 0.7) return Math.cos((u - 0.4) / 0.3 * Math.PI / 2);
    return 0;
  }
  function waveCenter() { return posts[WAVE_SEQ[Math.floor(waveClock / WAVE_T) % WAVE_SEQ.length]].x; }
  function reachAt(x) { var d = (x - waveCenter()) / 150; return (110 + 170 * Math.exp(-d * d)) * waveEnv(); }
  function stepWave(dt) {
    waveClock += dt;
    for (var i = 0; i < posts.length; i++) {
      if (posts[i].wetT > 0) posts[i].wetT -= dt;
      if (reachAt(posts[i].x) >= SEA_Y - BASE_Y - 10) posts[i].wetT = 1.0;
      if (posts[i].flash > 0) posts[i].flash -= dt;
    }
  }

  function chargeVal(held) {
    if (held < CHARGE_T) return held / CHARGE_T;
    if (held < TIRE_T) return 1;
    return 0.4 + 0.08 * Math.sin(held * 18);
  }

  function beginCharge(j) {
    if (sub !== 'you' || charging || j < 3 || posts[j].h <= 0) return false;
    charging = { j: j, held: 0 };
    moodMe = 'swing';
    return true;
  }

  function releaseCharge() {
    if (!charging) return;
    var c = chargeVal(charging.held);
    var pow = c >= 0.98 ? 1.5 : c >= 0.5 ? 1 : 0.5;
    var j = charging.j;
    charging = null;
    strike(j, pow, 1);
  }

  // 打ち込み(自分・店長共用)
  function strike(j, pow, who) {
    var p = posts[j], sand = sandOf(j);
    var drop = Math.min(p.h, FACTOR[sand] * pow);
    p.h = Math.max(0, p.h - drop);
    p.flash = 0.3;
    if (sand === 'shell') p.shell = false;
    strikeInfo = { j: j, who: who, sand: sand, pow: pow, drop: drop };
    sub = 'strike'; subT = STRIKE_T;
    game.fx.shake(drop >= 2 ? 14 : 7, 0.2);
    game.fx.burst(p.x, BASE_Y, { color: sand === 'wet' ? C.wetL : sand === 'shell' ? C.shell : C.sandL, count: 8 + Math.round(drop * 4), speed: 260 });
    if (who === 1) {
      myHits++;
      moodMe = 'strike'; moodT = 0.5;
      if (sand === 'shell') {
        beep('A5', 0.08, { wave: 'square', volume: 0.07 });
        sfx('se_break', 0.4);
        if (hitStop <= 0) { hitStop = 0.3; pendingBad = true; stopAt = { x: p.x, y: BASE_Y - p.h * UNIT - 40 }; }
      } else if (pow >= 1.5 && sand === 'wet') {
        perfects++;
        if (demoMode) game.fx.flash(C.good, 0.1);
        else game.feedback.good(p.x, BASE_Y - 260, { text: 'PERFECT', color: C.good, count: 18 });
        moodMg = 'sink'; moodT = 0.7;
      } else if (pow >= 1 || sand === 'wet') {
        if (pow >= 1.5) perfects++;
        if (demoMode) game.fx.burst(p.x, BASE_Y - 200, { color: C.good, count: 8, speed: 200 });
        else game.feedback.good(p.x, BASE_Y - 260, { text: 'GOOD', color: C.good, count: 10 });
      } else {
        sfx('se_tap', 0.4);
        game.fx.popup(String(Math.round(drop * 10)), p.x, BASE_Y - 240, { color: C.white, size: 48 });
      }
      if (!halfShown && sideSum(1) <= FULL / 2 && !demoMode) {
        halfShown = true;
        game.audio.play('se_milestone', 0.6);
        game.fx.popup(Math.round(sideSum(1) * 10) + ' / ' + FULL * 10, MG_X, 560, { color: C.good, size: 64 });
      }
    } else {
      moodMg = 'strike'; moodT = 0.5;
      if (sand === 'shell') { beep('A5', 0.08, { wave: 'square', volume: 0.07 }); moodMg = 'laugh'; moodT = 0.8; }
      else {
        beep('C3', 0.2, { wave: 'square', volume: 0.07, slide: -40 });
        moodMe = 'sink'; moodT = 0.6;
        if (drop >= 1 && hitStop <= 0) { hitStop = 0.35; pendingBad = true; stopAt = { x: p.x, y: BASE_Y - p.h * UNIT - 40 }; }
      }
    }
  }

  function afterStrike() {
    var who = strikeInfo ? strikeInfo.who : 1;
    strikeInfo = null;
    if (sideSum(1) <= 0.5) { endMatch(true); return; }
    if (sideSum(0) <= 0.5) { endMatch(false); return; }
    if (who === 1) startMgr();
    else { sub = 'you'; turnT = TURN_T; }
  }

  // 店長: いつも一番高い自分側(こちら)の杭を、力まかせに叩く(同じ高さなら店長に近い方)
  function startMgr() {
    target = -1;
    var best = -1;
    for (var i = 2; i >= 0; i--) if (posts[i].h > best + 0.01) { best = posts[i].h; target = i; }
    sub = 'mgrWind'; subT = WIND_T;
    moodMg = 'swing'; moodT = WIND_T + 0.1;
    beep('E3', 0.12, { wave: 'sawtooth', volume: 0.05, slide: 60 });
  }

  function skipTurn() {
    if (hitStop <= 0) { hitStop = 0.3; pendingBad = true; stopAt = { x: ME_X, y: 760 }; }
    moodMe = 'sink'; moodT = 0.6;
    startMgr();
  }

  function fireBad() {
    if (!stopAt) return;
    if (demoMode) { game.fx.flash(C.bad, 0.12); game.fx.burst(stopAt.x, stopAt.y, { color: C.bad, count: 8, speed: 200 }); }
    else game.feedback.bad(stopAt.x, stopAt.y - 40, { text: 'MISS', color: C.bad });
    stopAt = null;
  }

  function endMatch(win) {
    if (demoMode) { sub = 'done'; subT = 2.2; sinkAnim = 0; moodMe = win ? 'cheer' : 'sink'; moodMg = win ? 'sink' : 'laugh'; moodT = 2.2; return; }
    finish(win, false);
  }

  function score() {
    return Math.round((FULL - sideSum(1)) * 100 + sideSum(0) * 80 + perfects * 100 + timeLeft * 10);
  }

  function finish(win, timeUp) {
    if (phase !== 'play') return;
    ok = win; timeUpEnd = timeUp; phase = 'stop'; endStop = 0.5; finalScore = ok ? score() : 0; sinkAnim = 0;
    charging = null;
    game.audio.stopBgm();
    if (win) {
      game.fx.flash(C.good, 0.3);
      game.audio.play('se_success', 0.6);
      game.feedback.good(MG_X, 600, { text: 'CLEAR', color: C.good, count: 28 });
      moodMe = 'cheer'; moodMg = 'sink'; moodT = 4;
    } else {
      game.feedback.bad(ME_X, 700, { text: timeUp ? 'TIME UP' : 'MISS', color: C.bad });
      game.audio.play('se_failure', 0.6);
      moodMe = 'sink'; moodMg = 'laugh'; moodT = 4;
    }
  }

  function stepTurn(dt) {
    stepWave(dt);
    if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0 && pendingBad) { pendingBad = false; fireBad(); }
      return;
    }
    if (moodT > 0) { moodT -= dt; if (moodT <= 0) { moodMe = 'idle'; moodMg = 'idle'; } }
    if (sub === 'you') {
      if (charging) {
        charging.held += dt;
        if (charging.held > 2.2) releaseCharge();
      } else {
        turnT -= dt;
        if (turnT <= 0) skipTurn();
      }
    } else if (sub === 'mgrWind') {
      subT -= dt;
      if (subT <= 0) strike(target, MGR_POW, 2);
    } else if (sub === 'strike') {
      subT -= dt;
      if (subT <= 0) afterStrike();
    }
  }

  function postAt(x, y) {
    if (y > BTN_Y - 110 && y < BTN_Y + 120) {
      for (var b = 0; b < 3; b++) if (Math.abs(x - BTN_X[b]) < 150) return 3 + b;
    }
    if (y > 820 && y < SEA_Y) {
      for (var i = 3; i < 6; i++) if (Math.abs(x - posts[i].x) < 70) return i;
    }
    return -1;
  }

  function startBgm() {
    game.audio.melody([
      ['A4', 0.5], ['C5', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['A4', 1],
      ['G4', 0.5], ['A4', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 2],
      ['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 1], ['A4', 1],
      ['G4', 0.5], ['E4', 0.5], ['G4', 1], ['A4', 2]
    ], { tempo: 132, wave: 'sawtooth', volume: 0.035, loop: true, bass: [['A2', 1], ['E3', 1], ['F2', 1], ['C3', 1], ['G2', 1], ['D3', 1], ['E2', 2]] });
  }

  // ── input ─────────────────────────────────────────────────────────
  game.onPress(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.6);
      state = S.PLAYING; demoMode = false; layoutNo++; initGame(); startBgm();
      return;
    }
    if (state === S.RESULT) { state = S.ATTRACT; demoMode = true; initGame(); demo.t = 0; return; }
    if (phase !== 'play' || hitStop > 0 || sub !== 'you') {
      game.audio.tone('D3', 0.05, { wave: 'square', volume: 0.03 });
      return;
    }
    var j = postAt(x, y);
    if (j >= 0 && beginCharge(j)) { game.audio.play('se_tap', 0.4); return; }
    game.audio.tone('D3', 0.06, { wave: 'square', volume: 0.04 });
    game.fx.burst(x, y, { color: C.sandL, count: 4, speed: 90 });
  });

  game.onRelease(function () {
    if (state !== S.PLAYING || !charging) return;
    if (phase !== 'play') { charging = null; game.audio.tone('D3', 0.04, { wave: 'square', volume: 0.03 }); return; }
    releaseCharge();
  });

  // ── demo(濡れた杭を待って振り上げきって打つ。3打目は白い貝殻の杭を叩いて跳ね返される)──
  var demo = { t: 0, gx: W / 2, gy: BTN_Y, n: 0, wait: 0, hold: 0 };
  function demoRestart() { layoutNo++; initGame(); phase = 'play'; demo.n = 0; demo.wait = 0; demo.hold = 0; }
  function demoPick() {
    if (demo.n % 3 === 2) { for (var s = 3; s < 6; s++) if (posts[s].shell && posts[s].h > 0) return s; }
    var best = -1;
    for (var i = 3; i < 6; i++) if (!posts[i].shell && posts[i].h > 0 && posts[i].wetT > 0.75) best = i;
    if (best < 0 && demo.wait > 2.4) { var bh = 0; for (var k = 3; k < 6; k++) if (!posts[k].shell && posts[k].h > bh) { bh = posts[k].h; best = k; } }
    return best;
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 26;
    if (cyc < dt || demo.t <= dt) demoRestart();
    if (sub === 'done') {
      subT -= dt; sinkAnim = Math.min(1, sinkAnim + dt * 2); stepWave(dt);
      if (subT <= 0) demoRestart();
      return;
    }
    var aimX = W / 2;
    if (sub === 'you' && hitStop <= 0) {
      turnT = Math.max(turnT, 1);
      if (charging) {
        aimX = BTN_X[charging.j - 3];
        if (charging.held >= demo.hold) { releaseCharge(); demo.n++; demo.wait = 0; }
      } else {
        demo.wait += dt;
        var j = demoPick();
        if (j >= 0) { aimX = BTN_X[j - 3]; if (Math.abs(demo.gx - aimX) < 30) { beginCharge(j); demo.hold = 0.7; } }
      }
    }
    demo.gx += (aimX - demo.gx) * Math.min(1, dt * 7);
    demo.gy += (BTN_Y + 20 - demo.gy) * Math.min(1, dt * 7);
    stepTurn(dt);
  }

  // ── drawing ───────────────────────────────────────────────────────
  function drawBack(t) {
    game.draw.gradient(0, H, [[0, C.sky0], [0.2, C.sky1], [0.27, C.seaL], [0.32, C.sand], [1, C.sandD]]);
    game.draw.rect(0, 420, W, 100, C.sea);
    for (var w = 0; w < 9; w++) game.draw.rect(((w * 150 + t * 40) % (W + 100)) - 60, 440 + (w % 3) * 24, 60, 6, C.white, 0.6);
    // 海の家の裏壁(横1層)
    game.draw.rect(0, 250, 470, 280, C.hut);
    for (var b = 0; b < 8; b++) game.draw.rect(0, 262 + b * 34, 470, 4, C.hutD);
    game.draw.rect(0, 236, 500, 24, C.hutD);
    game.draw.rect(60, 330, 120, 100, C.hutD);
    game.draw.circle(300, 380, 44, '#ff6a8a');
    game.draw.circle(300, 380, 20, C.hut);
    game.draw.circle(400, 400, 34, '#4ac8f0');
    game.draw.circle(400, 400, 15, C.hut);
    var g = Math.floor(t * 4) % 2;
    game.draw.sprite(GULL[g], { o: C.white }, 700 + Math.sin(t * 0.5) * 120, 300 + Math.sin(t * 1.3) * 20, 10, { anchor: 'center' });
    game.draw.sprite(GULL[1 - g], { o: C.white }, 900 + Math.sin(t * 0.4) * 80, 340, 8, { anchor: 'center' });
    // 寄せ波(砂の手前から杭の根元へ)
    var cx = waveCenter(), env = waveEnv();
    for (var x = 0; x < W; x += 24) {
      var d = (x + 12 - cx) / 150, r = (110 + 170 * Math.exp(-d * d)) * env;
      if (r > 4) {
        game.draw.rect(x, SEA_Y - r, 24, r, C.water, 0.55);
        game.draw.rect(x, SEA_Y - r - 6, 24, 10, C.foam, 0.9);
      }
    }
    game.draw.rect(0, SEA_Y, W, 50, C.sea);
    game.draw.rect(0, SEA_Y, W, 8, C.foam, 0.8);
  }

  function drawPosts(t) {
    for (var i = 0; i < posts.length; i++) {
      var p = posts[i], sand = sandOf(i);
      var col = sand === 'wet' ? C.wet : C.sandL;
      ellipse(p.x, BASE_Y + 6, 64, 22, col, sand === 'wet' ? 0.9 : 0.7);
      if (sand === 'wet') ellipse(p.x - 16, BASE_Y + 2, 24, 6, C.wetL, 0.6 + 0.3 * Math.sin(t * 9 + i));
      if (sand === 'shell') for (var s = 0; s < 5; s++) game.draw.rect(p.x - 50 + s * 22, BASE_Y + (s % 2) * 10, 14, 10, s % 2 ? C.shellD : C.shell);
      var top = BASE_Y - p.h * UNIT;
      var targeted = sub === 'mgrWind' && i === target;
      var fl = p.flash > 0 || (targeted && Math.floor(t * 12) % 2 === 0);
      game.draw.rect(p.x - 22, top, 44, BASE_Y - top + 8, fl ? (targeted ? C.bad : C.white) : C.post);
      game.draw.rect(p.x - 22, top, 10, BASE_Y - top + 8, C.postL);
      game.draw.rect(p.x + 12, top, 10, BASE_Y - top + 8, C.postD);
      game.draw.rect(p.x - 26, top - 8, 52, 12, C.postD);
      for (var n = 1; n < POST_H; n++) if (BASE_Y - n * UNIT > top) game.draw.rect(p.x - 22, BASE_Y - n * UNIT, 44, 3, C.postD, 0.6);
    }
  }

  function boardEnds(side) {
    var a = posts[side * 3].h, m = posts[side * 3 + 1].h, b = posts[side * 3 + 2].h;
    var cx = side ? MG_X : ME_X;
    var sunk = (phase === 'stop' || phase === 'outro' || state === S.RESULT || sub === 'done') && sideSum(side) <= 0.5 ? sinkAnim * 46 : 0;
    return { x0: cx - 190, y0: BASE_Y - UNIT * (a * 0.7 + m * 0.3) - 22 + sunk, x1: cx + 190, y1: BASE_Y - UNIT * (b * 0.7 + m * 0.3) - 22 + sunk };
  }

  function drawSide(side, t) {
    var e = boardEnds(side);
    var cx = side ? MG_X : ME_X;
    var feet = (e.y0 + e.y1) / 2;
    ellipse(cx, BASE_Y + 20, 170, 26, C.shadow, 0.35);
    for (var k = 0; k < 20; k++) {
      var x = e.x0 + (e.x1 - e.x0) * k / 20, y = e.y0 + (e.y1 - e.y0) * k / 20;
      game.draw.rect(x, y, 20, 24, C.board);
      game.draw.rect(x, y, 20, 6, C.boardL);
      game.draw.rect(x, y + 20, 20, 4, C.boardD);
    }
    var bob = Math.sin(t * (side ? 1.6 : 2.2)) * 5;
    var mood = side ? moodMg : moodMe;
    var set = side ? MG : ST;
    var fr = mood !== 'idle' && set[mood] ? set[mood] : (Math.floor(t * (side ? 1.6 : 2)) % 2 ? set.idle2 : set.idle);
    var px = 22;
    game.draw.sprite(fr, side ? MG_PAL : ST_PAL, cx, feet - 18 * px / 2 + bob * 0.4, px, { anchor: 'center', flipX: side === 1 });
    if (feet > BASE_Y - 30) game.draw.rect(cx - 120, BASE_Y - 10, 240, 70, C.sand);
    var active = (side === 0 && sub === 'you') || (side === 1 && sub === 'mgrWind');
    if (active && phase === 'play') {
      for (var a = 0; a < 3; a++) game.draw.rect(cx - 12, 430 - a * 26 + Math.sin(t * 8) * 6, 24, 16, C.good, 0.9 - a * 0.25);
    }
  }

  function drawMallet(t) {
    var mx = -1, my = 0, fromX = 0, fromY = 0;
    if (charging) {
      var c = chargeVal(charging.held);
      var p = posts[charging.j];
      mx = p.x; my = BASE_Y - p.h * UNIT - 70 - c * 260 + (c >= 0.98 ? Math.sin(t * 30) * 3 : 0);
      fromX = ME_X + 70; fromY = boardEnds(0).y0 - 260;
      // 振り上げゲージ: 一番上で光る
      game.draw.rect(p.x + 80, 620, 26, 300, C.ink, 0.5);
      game.draw.rect(p.x + 80, 920 - 300 * c, 26, 300 * c, c >= 0.98 ? C.good : C.white);
      game.draw.rect(p.x + 72, 620, 42, 8, C.good);
    } else if (sub === 'mgrWind' && target >= 0) {
      var k = 1 - subT / WIND_T;
      var q = posts[target];
      mx = q.x; my = BASE_Y - q.h * UNIT - 70 - k * 260;
      fromX = MG_X - 70; fromY = boardEnds(1).y0 - 260;
    } else if (sub === 'strike' && strikeInfo) {
      var r = posts[strikeInfo.j];
      var down = Math.min(1, (STRIKE_T - subT) / 0.1);
      mx = r.x; my = BASE_Y - r.h * UNIT - 70 - (1 - down) * 200;
      fromX = strikeInfo.who === 1 ? ME_X + 70 : MG_X - 70; fromY = 820;
    }
    if (mx < 0) return;
    for (var i = 0; i <= 12; i++) {
      var u = i / 12;
      game.draw.rect(fromX + (mx - fromX) * u - 7, fromY + (my - fromY) * u - 7, 14, 14, C.handle);
    }
    game.draw.rect(mx - 76, my - 46, 152, 92, C.ink);
    game.draw.rect(mx - 70, my - 40, 140, 80, C.head);
    game.draw.rect(mx - 70, my - 40, 140, 16, C.headL);
    game.draw.rect(mx - 70, my + 26, 140, 14, C.headD);
  }

  function drawButtons(t) {
    game.draw.rect(0, H * 0.76, W, H * 0.24, C.ink, 0.25);
    for (var b = 0; b < 3; b++) {
      var p = posts[3 + b], sand = sandOf(3 + b);
      var x = BTN_X[b], y = BTN_Y;
      var on = charging && charging.j === 3 + b;
      var base = sand === 'wet' ? C.wet : sand === 'shell' ? C.shellD : C.sandL;
      game.draw.rect(x - 140, y - 100, 280, 200, C.ink, 0.6);
      game.draw.rect(x - 132, y - 92, 264, 184, base);
      if (sand === 'wet') game.draw.rect(x - 132, y - 92, 264, 30, C.wetL, 0.5 + 0.3 * Math.sin(t * 9 + b));
      if (sand === 'shell') for (var s = 0; s < 6; s++) game.draw.rect(x - 110 + s * 40, y + 50 + (s % 2) * 14, 22, 14, C.shell);
      var hh = p.h / POST_H * 130;
      game.draw.rect(x - 22, y + 40 - hh, 44, hh, p.h > 0 ? C.post : C.postD);
      game.draw.rect(x - 22, y + 40 - hh, 10, hh, C.postL);
      game.draw.rect(x - 60, y + 40, 120, 10, C.postD);
      if (on) game.draw.rect(x - 140, y - 100, 280, 200, C.good, 0.3);
      else if (sub === 'you' && phase === 'play' && p.h > 0) game.draw.rect(x - 140, y - 100, 280, 8, C.good, 0.5 + 0.4 * Math.sin(t * 6));
    }
    if (sub === 'you' && phase === 'play' && !charging) {
      var pr = Math.max(0, turnT / TURN_T);
      game.draw.rect(W * 0.1, H * 0.93, W * 0.8, 18, C.ink, 0.6);
      game.draw.rect(W * 0.1, H * 0.93, W * 0.8 * pr, 18, pr < 0.35 && Math.floor(t * 8) % 2 ? C.bad : C.good);
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 225, C.ink, 0.82);
    txt(String(Math.ceil(timeLeft)), W / 2, 96, 56, C.white);
    var me = sideSum(0) / FULL, mg = sideSum(1) / FULL;
    game.draw.rect(60, 120, 380, 30, '#3a3040');
    game.draw.rect(60, 120, 380 * me, 30, '#3a8ad8');
    game.draw.rect(W - 440, 120, 380, 30, '#3a3040');
    game.draw.rect(W - 440 + 380 * (1 - mg), 120, 380 * mg, 30, '#ff9a3a');
    txt(String(Math.round(sideSum(0) * 10)), 60, 90, 44, '#8ac8ff', 'left');
    txt(String(Math.round(sideSum(1) * 10)), W - 60, 90, 44, '#ffc08a', 'right');
    game.draw.rect(60, 180, W - 120, 18, '#3a3040');
    game.draw.rect(60, 180, (W - 120) * Math.max(0, timeLeft / TIME_LIMIT), 18, timeLeft < 6 ? C.bad : C.good);
  }

  function drawScene(t) {
    drawBack(t);
    drawPosts(t);
    drawSide(0, t);
    drawSide(1, t);
    drawMallet(t);
    if (hitStop > 0 && stopAt) {
      var e = 1 + 0.08 * Math.sin(t * 30);
      game.draw.circle(stopAt.x, stopAt.y, 70 * e, C.white, 0.75);
      game.draw.circle(stopAt.x, stopAt.y, 40 * e, C.bad, 0.5);
    }
    drawButtons(t);
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.06);
  }

  // ── main loop ─────────────────────────────────────────────────────
  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      if (phase === undefined) { initGame(); phase = 'play'; }
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: !!charging, scale: 14 });
      game.draw.rect(0, 0, W, 230, C.ink, 0.82);
      txt(GAME_TITLE, W / 2, 96 + Math.sin(t * 2) * 6, 84, C.good);
      txt('HI-SCORE ' + game.best, W / 2, 182, 36, C.white);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 42, C.good);
      else txt('INSERT COIN', W / 2, H * 0.965, 36, C.white);
      return;
    }

    if (state === S.RESULT) {
      stepWave(dt);
      drawScene(t);
      drawHud();
      game.draw.rect(0, H * 0.3, W, H * 0.13, C.ink, 0.85);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.35, 90, ok ? C.good : C.bad);
      txt('BEST ' + game.best, W / 2, H * 0.4, 40, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.965, 38, C.white);
      return;
    }

    if (phase === 'ready') {
      ready -= dt;
      stepWave(dt);
      if (ready <= 0) { phase = 'play'; game.audio.play('se_tap', 0.5); }
    } else if (phase === 'play') {
      timeLeft -= dt;
      stepTurn(dt);
      if (phase === 'play' && timeLeft <= 0) { timeLeft = 0; finish(sideSum(1) < sideSum(0), true); }
    } else if (phase === 'stop') {
      endStop -= dt; stepWave(dt);
      sinkAnim = Math.min(1, sinkAnim + dt * 2);
      if (endStop <= 0) { phase = 'outro'; outro = 1.5; }
    } else if (phase === 'outro') {
      outro -= dt; stepWave(dt);
      sinkAnim = Math.min(1, sinkAnim + dt * 2);
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { sunk: Math.round((FULL - sideSum(1)) * 10), kept: Math.round(sideSum(0) * 10), perfects: perfects, hits: myHits };
        if (ok) game.end.success(finalScore, stats);
        else game.end.failure(stats);
        return;
      }
    }

    drawScene(t);
    drawHud();
    if (phase === 'ready') txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.3, 100, C.good);
    if (phase === 'outro') {
      game.draw.rect(0, H * 0.3, W, H * 0.14, C.ink, 0.88);
      txt(ok ? 'CLEAR' : (timeUpEnd ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.345, 90, ok ? C.good : C.bad);
      txt('SCORE ' + finalScore, W / 2, H * 0.39, 44, C.white);
      if (ok && finalScore > game.best) txt('NEW RECORD', W / 2, H * 0.43, 40, C.good);
      else if (!ok) txt('あと' + Math.max(1, Math.round(sideSum(1) * 10)) + 'cm!', W / 2, H * 0.43, 44, C.white);
      else txt('BEST ' + game.best, W / 2, H * 0.43, 36, C.white);
    }
  });

  game.onStart(function () {
    startBgm();
    state = S.ATTRACT;
    demoMode = true;
    initGame();
    phase = 'play';
  });
})(game);
