// K-X-0037v2-starless-owl-hoot-echo.js
// 星なし森のフクロウ返し — 真っ暗な森で親フクロウが1小節で鳴いた高・中・低の声の並びを耳で覚え、鳴き終わった直後の小節で同じ高さ・同じ拍のまま鳴き返す
// 操作: 画面下の3段の止まり木が声の高さ(上=高い声・中=中の声・下=低い声)。親の小節(拍の箱が青)は聞くだけで、押しても子は小さく身じろぎするだけ。返しの小節(拍の箱が橙、止まり木が明るむ)で、親と同じ8分の位置に同じ高さの止まり木を押す(押した瞬間で判定)。拍の頭からのずれでPERFECT/GOOD。高さ違い・拍外れ・余計な一声・鳴き漏らしはMISS。並びは画面に残らない(声が鳴った瞬間だけ、その高さの空気がかすかに揺れて親のくちばしが光る)。ラウンドが進むほど森が暗くなり、2ラウンド目から中の声が加わる
// 終わり: 112BPM・前奏1小節+4ラウンド(お手本1小節→返し1小節、3声→3声→4声→5声。36拍・約19秒・計15声)を返し切ってMISS 3回以内ならCLEAR(判定点+連続+きれいに返したラウンド+残りの羽根)。MISS 4回でGAME OVER
// @mechanic: memory_sequence
// @theme: starless_forest_owl_hoot_echo
// 世界観: 星のない夜の森で、巣立ち前のフクロウの子が、隣の木の親が暗闇で鳴いてみせた高い声・低い声の並びを耳だけで覚え、鳴き終わった直後に同じ並びを同じ拍で鳴き返して、夜の狩りへ連れて行ってもらう
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・返せた声の数・PERFECT/GOOD/MISS数・きれいに返したラウンド数・最大連続
// スタイル: VOXEL BLOCK
// @art-direction: foliage
var STYLE = { bg: ['#03040a', '#0c1426'], main: ['#5a4632', '#1c3a2a', '#c8b48c'], accent: ['#ffc23a', '#7ad8ff'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // VOXEL BLOCK: 立方体を上面/左面/右面の3明度で描いて等角に積む。影は落とさず明度差だけで立体を出す。星のない真っ暗な空
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], bark: STYLE.main[0], leaf: STYLE.main[1], owl: STYLE.main[2],
    amber: STYLE.accent[0], ice: STYLE.accent[1], ink: '#020308', white: '#f4f0e4', red: '#ff5a5a',
    blue: '#3a6ad8', dim: '#2a3048', good: '#8af0a8'
  };
  // 声の高さごとの色(0=低い 1=中 2=高い)
  var PCOL = ['#b07aff', '#6ae0a0', '#7ad8ff'];
  var PFREQ = [392, 587, 880];

  var GAME_TITLE = 'OWL ECHO';
  var BPM = 112;
  var SPB = 60 / BPM;               // 0.536秒
  var E8 = SPB / 2;
  var READY_T = 0.8;
  var FIRST = 4;                    // 前奏1小節
  var TIME_LIMIT = 19;              // 36拍 = 19.3秒
  var LEAD = 0.06;
  var PERFECT_W = 0.055, GOOD_W = 0.12, MATCH_W = 0.2;
  var MISS_MAX = 4;
  // [8分の位置(0..7), 声の高さ]
  var ROUNDS = [
    [[0, 2], [2, 0], [4, 2]],
    [[0, 1], [3, 2], [4, 0]],
    [[0, 2], [1, 2], [4, 1], [6, 0]],
    [[0, 0], [2, 1], [3, 2], [5, 1], [6, 0]]
  ];
  var DEMO_ROUNDS = [[[0, 2], [2, 0], [4, 2]], [[0, 1], [2, 2], [4, 0]]];
  var DEMO_WRONG = 5;               // デモはこの声(通し番号)だけ高さを取り違える

  // 画面配置
  var CX = W * 0.5;
  var LANE_Y = [Math.round(H * 0.47), Math.round(H * 0.38), Math.round(H * 0.29)];
  var PARENT_X = 250, PARENT_Y = Math.round(H * 0.37);
  var CHICK_X = 830, CHICK_Y = Math.round(H * 0.47);
  var BEAT_Y = Math.round(H * 0.69);
  var PAD_TOP = Math.round(H * 0.755);
  var PAD_H = 140, PAD_GAP = 12;

  // ── スプライト ─────────────────────────────────
  var CUBE = [
    '....TTTT....',
    '..TTTTTTTT..',
    'TTTTTTTTTTTT',
    'LLTTTTTTTTRR',
    'LLLLTTTTRRRR',
    'LLLLLLRRRRRR',
    'LLLLLLRRRRRR',
    'LLLLLLRRRRRR',
    'LLLLLLRRRRRR',
    '..LLLLRRRR..',
    '....LLRR....'
  ];
  var OWL_IDLE = [
    '.D..........D.',
    '.DD........DD.',
    '.DBBBBBBBBBBD.',
    'DBBAAAAAAAABBD',
    'DBwwwwAAwwwwBD',
    'DBwokwAAwkowBD',
    'DBwwwwyywwwwBD',
    'DBBAAAyyAAABBD',
    'DBAAcAAAAcAABD',
    'DBAcAAcAcAcABD',
    'DBAAAcAAAAAABD',
    'DDBAcAAcAcABDD',
    '.DBBAAAAAABBD.',
    '.DDBBBBBBBBDD.',
    '..DDDDDDDDDD..',
    '...yy....yy...'
  ];
  var OWL_HOOT = [
    '.D..........D.',
    '.DD........DD.',
    '.DBBBBBBBBBBD.',
    'DBBAAAAAAAABBD',
    'DBwwwwAAwwwwBD',
    'DBwokwAAwkowBD',
    'DBwwwwyywwwwBD',
    'DBBAAyrryAABBD',
    'DBAAcAyyAcAABD',
    'DBAcAAcAcAcABD',
    'DBAAAcAAAAAABD',
    'DDBAcAAcAcABDD',
    'DDBBAAAAAABBDD',
    '.DDBBBBBBBBDD.',
    '..DDDDDDDDDD..',
    '...yy....yy...'
  ];
  var OWL_BLINK = OWL_IDLE.slice(0, 4).concat(['DBBBBBAABBBBBD', 'DBkkkkAAkkkkBD']).concat(OWL_IDLE.slice(6));
  var CHICK_IDLE = [
    '.D......D.',
    '.DBBBBBBD.',
    'DBwwBBwwBD',
    'DwokBBkowD',
    'DBwwyywwBD',
    'DBAAyyAABD',
    'DBAAAAAABD',
    'DBAAAAAABD',
    '.DBAAAABD.',
    '..y....y..'
  ];
  var CHICK_HOOT = [
    '.D......D.',
    '.DBBBBBBD.',
    'DBwwBBwwBD',
    'DwokBBkowD',
    'DBwwyywwBD',
    'DBAyrryABD',
    'BDAAyyAADB',
    'DBAAAAAABD',
    '.DBAAAABD.',
    '..y....y..'
  ];
  var CHICK_RUFFLE = [
    'D.D....D.D',
    '.DBBBBBBD.',
    'DBwwBBwwBD',
    'DkkkBBkkkD',
    'DBwwyywwBD',
    'BDAAyyAADB',
    'DBAAAAAABD',
    'BDAAAAAADB',
    '.DBAAAABD.',
    '.y......y.'
  ];
  var CHICK_CHEER = [
    '.D......D.',
    'BDBBBBBBDB',
    'BBwwBBwwBB',
    'DwokBBkowD',
    'DBwwyywwBD',
    'DBAyrryABD',
    'DBAAAAAABD',
    'DBAAAAAABD',
    '.DBAAAABD.',
    '..y....y..'
  ];
  var OWL_PAL = { D: '#3a2c1c', B: '#7a6040', A: C.owl, w: '#e8dcc0', o: C.amber, k: '#100808', y: '#e0a020', c: '#8a7050', r: '#c0303a' };
  var CHICK_PAL = { D: '#5a5060', B: '#a49aa8', A: '#dcd4dc', w: '#f4f0f4', o: C.amber, k: '#100808', y: '#e0a020', r: '#c0303a' };
  var WHITE_PAL = { D: '#fff', B: '#fff', A: '#fff', w: '#fff', o: '#fff', k: '#fff', y: '#fff', c: '#fff', r: '#fff' };
  var FEATHER = ['...ww', '..wwB', '.wwB.', 'wwB..', 'B....'];

  var BARK = { T: '#6a5640', L: '#4a3a2a', R: '#2e241a' };
  var LEAF = { T: '#24442e', L: '#18301f', R: '#0e1e14' };
  var MOSS = { T: '#18241e', L: '#101a15', R: '#0a110d' };
  var BOX_OFF = { T: '#2e3450', L: '#20263c', R: '#151a2a' };
  var BOX_CALL = { T: '#4a72d8', L: '#3456a8', R: '#22387a' };
  var BOX_RESP = { T: '#ffc23a', L: '#c88a20', R: '#8a5a12' };
  function tint(hex) {
    return { T: hex, L: shade(hex, 0.72), R: shade(hex, 0.48) };
  }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  var PAD_PAL = [tint(PCOL[0]), tint(PCOL[1]), tint(PCOL[2])];
  var PAD_DIM = [tint(shade(PCOL[0], 0.4)), tint(shade(PCOL[1], 0.4)), tint(shade(PCOL[2], 0.4))];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var run = null;
  var resultT = 0;
  var padHi = { p: -1, t: 0 };

  function newRun(isDemo) {
    var rounds = isDemo ? DEMO_ROUNDS : ROUNDS;
    var calls = [], resp = [], idx = 0;
    for (var r = 0; r < rounds.length; r++) {
      var cs = FIRST + r * 8, rs = cs + 4;
      for (var i = 0; i < rounds[r].length; i++) {
        var sl = rounds[r][i][0], p = rounds[r][i][1];
        calls.push({ t: (cs + sl / 2) * SPB, p: p, r: r, sounded: false });
        resp.push({ t: (rs + sl / 2) * SPB, p: p, r: r, sl: sl, res: 0, n: idx++ });
      }
    }
    return {
      demo: isDemo, rounds: rounds, calls: calls, resp: resp, endB: FIRST + rounds.length * 8,
      clock: isDemo ? 2 * SPB : -READY_T, realT: 0, cueB: isDemo ? 1 : -1, lastBeat: isDemo ? 1 : -1,
      score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0, clean: 0, roundMiss: [0, 0, 0, 0],
      roundDone: -1, hitStop: 0, flash: 0, pendingBad: null, beatPulse: 0, extraCD: 0, idleCD: 0,
      over: false, won: false, outroT: 0, ended: false, prevBest: game.best || 0,
      parentHoot: 0, chickHoot: 0, chickRuffle: 0, cheer: 0, echoes: [], slotLit: [-1, -1, -1, -1, -1, -1, -1, -1],
      turnCued: -1
    };
  }

  function sfx(f, d, o) { if (!run.demo) game.audio.tone(f, d, o); }

  // ── 拍の位置 ─────────────────────────────────────
  function beatsIn() { return run.clock / SPB; }
  function roundAt(bi) { return bi < FIRST ? -1 : Math.floor((bi - FIRST) / 8); }
  function inResp(bi) { return bi >= FIRST && ((bi - FIRST) % 8) >= 4; }

  // ── 伴奏(オリジナル): 低い夜の持続音 + 拍の頭の木のコツ。親の小節は静かに、返しの小節だけ裏に細い鈴 ──
  var BASS = ['D3', 'Bb2', 'C3', 'A2'];
  function cueAudio() {
    for (var b = run.cueB + 1; b < run.endB; b++) {
      if (run.clock + LEAD < b * SPB) break;
      run.cueB = b;
      if (run.demo || run.over) continue;
      var resp = inResp(b);
      var bar = Math.floor(b / 4);
      game.audio.melody(resp ? [['R', 0.5], ['D6', 0.1], ['R', 0.4]] : [['R', 1]], {
        tempo: BPM, wave: 'triangle', volume: 0.025,
        bass: b % 4 === 0 ? [[BASS[bar % 4], 3.6], ['R', 0.4]] : [['R', 1]], bassWave: 'sine', bassVolume: 0.1
      });
    }
  }

  function owlVoice(p, parent) {
    var pitch = PFREQ[p];
    sfx(pitch, 0.19, { wave: 'sine', volume: parent ? 0.25 : 0.18, slide: -pitch * 0.07 });
    sfx(pitch * 2, 0.045, { wave: 'triangle', volume: 0.026 });
  }

  function onBeat(b) {
    run.beatPulse = 1;
    if (run.over) return;
    sfx(b % 4 === 0 ? 240 : 320, 0.035, { wave: 'triangle', volume: b % 4 === 0 ? 0.09 : 0.05 });
    // 返しの番の予告(親の小節の4拍目): 止まり木が明るみ、細い上がり音
    if (b >= FIRST && ((b - FIRST) % 8) === 3) {
      run.turnCued = roundAt(b);
      sfx(900, 0.08, { wave: 'sine', volume: 0.05, slide: 500 });
    }
    // ラウンドの締め
    var bi = b - FIRST;
    if (b > FIRST && bi % 8 === 0) closeRound(bi / 8 - 1);
    if (b === run.endB) closeRound(run.rounds.length - 1);
  }

  function closeRound(r) {
    if (r <= run.roundDone || r < 0) return;
    run.roundDone = r;
    if (run.roundMiss[r] === 0) {
      run.clean++;
      run.score += 200;
      if (!run.demo) {
        game.audio.play('se_milestone', 0.4);
        game.fx.popup('NICE', CHICK_X - 120, CHICK_Y - 200, { color: C.amber, size: 72 });
      }
    }
  }

  // ── 声の見える残響(鳴った瞬間だけ、その高さの空気が揺れる) ──
  function echo(p, who) {
    run.echoes.push({ p: p, who: who, t: 0 });
  }

  function soundCalls() {
    for (var i = 0; i < run.calls.length; i++) {
      var c = run.calls[i];
      if (!c.sounded && run.clock >= c.t) {
        c.sounded = true;
        run.parentHoot = 0.22;
        echo(c.p, 0);
        owlVoice(c.p, true);
      }
    }
  }

  // ── 判定(本番の指もATTRACTのゴーストも同じ関数) ──────────
  function hoot(p) {
    if (run.over || run.hitStop > 0 || run.clock < 0) return 'none';
    var bi = beatsIn();
    var r = roundAt(bi);
    var near = null, nd = 9;
    for (var i = 0; i < run.resp.length; i++) {
      var e = run.resp[i];
      if (e.res) continue;
      var d = Math.abs(run.clock - e.t);
      if (d <= MATCH_W && d < nd) { nd = d; near = e; }
    }
    if (!near && !(inResp(bi) && r >= 0 && r < run.rounds.length)) {
      // 親の小節: 子は小さく身じろぎするだけ(判定しない)
      if (run.idleCD > 0) return 'none';
      run.idleCD = 0.15;
      return 'idle';
    }
    run.chickHoot = 0.2;
    echo(p, 1);
    owlVoice(p, false);
    if (!near) {
      if (run.extraCD > 0) return 'none';
      run.extraCD = E8;
      missHoot(null, r);
      return 'miss';
    }
    var dd = run.clock - near.t;
    if (near.p !== p || Math.abs(dd) > GOOD_W) { missHoot(near, near.r); return 'miss'; }
    hitHoot(near, Math.abs(dd) <= PERFECT_W ? 1 : 2);
    return 'hit';
  }

  function hitHoot(e, grade) {
    e.res = grade;
    run.combo++; run.maxCombo = Math.max(run.maxCombo, run.combo);
    if (grade === 1) run.perfect++; else run.good++;
    run.score += (grade === 1 ? 100 : 60) + Math.min(8, run.combo) * 10;
    run.slotLit[e.sl] = e.p;
    game.feedback.good(CHICK_X - 40, CHICK_Y - 130, {
      text: grade === 1 ? 'PERFECT' : 'GOOD', color: grade === 1 ? C.amber : C.good, size: grade === 1 ? 54 : 46,
      count: grade === 1 ? 12 : 7, volume: run.demo ? 0 : 0.14
    });
  }

  function missHoot(e, r) {
    if (e) e.res = 3;
    run.miss++; run.combo = 0;
    if (r >= 0 && r < run.roundMiss.length) run.roundMiss[r]++;
    if (run.hitStop <= 0) run.hitStop = 0.35;
    run.flash = 0.35; run.chickRuffle = 0.9;
    run.pendingBad = { x: CHICK_X, y: CHICK_Y - 120 };
    sfx(150, 0.22, { wave: 'sawtooth', volume: 0.07, slide: -50 });
  }

  function flushBad() {
    if (!run.pendingBad) return;
    var pb = run.pendingBad;
    run.pendingBad = null;
    game.feedback.bad(pb.x, pb.y, { text: 'MISS', color: C.red, flashColor: '#1a2040', shake: run.demo ? 3 : 10, volume: run.demo ? 0 : 0.45 });
    if (!run.demo && run.miss >= MISS_MAX) finishRun(false);
  }

  function stepRun(dt) {
    run.clock += dt;
    cueAudio();
    var bi = Math.floor(run.clock / SPB);
    while (run.lastBeat < bi && run.lastBeat < run.endB) {
      run.lastBeat++;
      onBeat(run.lastBeat);
      if (inResp(run.lastBeat) && (run.lastBeat - FIRST) % 8 === 4) run.slotLit = [-1, -1, -1, -1, -1, -1, -1, -1];
    }
    soundCalls();
    if (run.over) return;
    for (var i = 0; i < run.resp.length; i++) {
      var e = run.resp[i];
      if (!e.res && run.clock > e.t + MATCH_W) { missHoot(e, e.r); return; }
    }
    if (run.clock >= run.endB * SPB + 0.1 && !run.demo) finishRun(run.miss < MISS_MAX);
  }

  function finishRun(ok) {
    if (run.over) return;
    run.over = true; run.won = ok; run.outroT = 2.0;
    if (run.demo) return;
    game.audio.stopBgm();
    if (ok) {
      run.score += (MISS_MAX - run.miss) * 100 + 300;
      run.cheer = 2.0;
      for (var i = 0; i < 6; i++) game.fx.burst(150 + i * 155, 520 + (i % 2) * 120, { color: i % 2 ? C.amber : PCOL[i % 3], count: 16, speed: 380 });
      game.fx.flash('#3a4a7a', 0.3);
      game.audio.play('se_success', 0.55);
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function returned() { return run.perfect + run.good; }

  function endGame() {
    var stats = { score: run.score, returned: returned(), perfect: run.perfect, good: run.good, miss: run.miss, cleanRounds: run.clean, maxCombo: run.maxCombo };
    if (run.won) game.end.success(run.score, stats); else game.end.failure(stats);
  }

  // ── 入力 ─────────────────────────────────────────
  function padOf(y) {
    for (var p = 2; p >= 0; p--) {
      var top = padY(p);
      if (y >= top && y <= top + PAD_H) return p;
    }
    return -1;
  }
  game.onTap(function (x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; run = newRun(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; run = newRun(true); demo.t = 0; return; }
  });
  game.onPress(function (x, y) {
    if (state !== S.PLAYING) return;
    var p = padOf(y);
    if (p < 0) { game.audio.tone(200, 0.03, { wave: 'triangle', volume: 0.03 }); return; }
    padHi.p = p; padHi.t = 0.16;
    var r = hoot(p);
    if (r === 'idle') { run.chickRuffle = Math.max(run.chickRuffle, 0.12); game.audio.tone(PFREQ[p] * 0.5, 0.04, { wave: 'sine', volume: 0.03 }); }
    else if (r === 'none') game.audio.tone(220, 0.03, { wave: 'triangle', volume: 0.03 });
  });

  // ── 描画 ─────────────────────────────────────────
  function label(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function cube(x, y, px, pal) { game.draw.sprite(CUBE, pal, x, y, px, { anchor: 'center' }); }

  function darkness() {
    var bi = Math.max(0, beatsIn());
    var r = roundAt(bi);
    return Math.min(0.72, 0.28 + Math.max(0, r) * 0.14);
  }

  function drawForest() {
    var t = game.time.elapsed;
    game.draw.gradient(230, PAD_TOP, [[0, C.sky0], [0.7, C.sky1], [1, '#060a14']]);
    // Layer silhouettes to leave an open listening space between the two owls.
    for (var i = 0; i < 14; i++) {
      var x = 30 + i * 81, y = 465 + (i * 91) % 350;
      var trunk = 14 + (i % 4) * 4;
      game.draw.rect(x, y - 145, trunk, 1190 - y, '#243940', 0.58);
      game.draw.line(x, y + 78, x - 51, y + 20, '#243940', 12);
      game.draw.line(x, y + 32, x + 47, y - 72, '#243940', 11);
      for (var leaf = 0; leaf < 4; leaf++) cube(x + leaf * 18 - 27, y - 90 + leaf % 2 * 21, 6, MOSS);
    }
    for (var m = 0; m < 3; m++) {
      game.draw.rect(0, 930 + 58 * m + Math.sin(t * 0.7 + m) * 18, W, 32, '#547184', 0.16);
    }
    for (var row = 0; row < 3; row++) {
      for (var col = -1; col < 12; col++) cube(col * 96 + (row % 2) * 48, 1170 + row * 26, 8, MOSS);
    }
    for (var i = 0; i < 2; i++) {
      var x = i === 0 ? 170 : 930, y = i === 0 ? PARENT_Y : CHICK_Y;
      var birdX = i === 0 ? PARENT_X : CHICK_X;
      game.draw.line(x - 25, 1210, x + 22, y - 280, '#291f21', 80);
      game.draw.line(x - 47, 1200, x - 2, y - 260, '#71523d', 16);
      game.draw.line(x, y + 112, birdX, y + 55, '#322624', 44);
      game.draw.line(x, y + 99, birdX, y + 47, '#78604c', 11);
      for (var c = 0; c < 8; c++) cube(x - 136 + c % 4 * 91, y - 245 - Math.floor(c / 4) * 64 + c % 2 * 29, 9, LEAF);
    }
  }

  function drawEchoes(dt) {
    // 声の高さの道(かすかな点)
    for (var p = 0; p < 3; p++) {
      for (var k = 0; k < 5; k++) game.draw.rect(440 + k * 50, LANE_Y[p] - 3, 14, 6, PCOL[p], 0.08);
    }
    for (var i = run.echoes.length - 1; i >= 0; i--) {
      var ec = run.echoes[i];
      ec.t += dt;
      if (ec.t > 0.55) { run.echoes.splice(i, 1); continue; }
      var y = LANE_Y[ec.p];
      var x0 = ec.who === 0 ? 360 : 720;
      var dir = ec.who === 0 ? 1 : -1;
      var a = 1 - ec.t / 0.55;
      // くちばしから広がる輪
      game.draw.circle(x0, y, 30 + ec.t * 220, PCOL[ec.p], 0.12 * a);
      game.draw.circle(x0, y, 18 + ec.t * 120, PCOL[ec.p], 0.18 * a);
      // 空気の揺れ(その高さを横切るきらめき)
      var gx = x0 + dir * ec.t * 520;
      game.draw.rect(gx - 50, y - 4, 100, 8, PCOL[ec.p], 0.5 * a);
      game.draw.rect(gx - 20, y - 10, 40, 20, C.white, 0.25 * a);
    }
  }

  function drawOwls() {
    var t = game.time.elapsed;
    var bob = run.beatPulse * 6;
    var blink = Math.floor(t * 0.7) % 5 === 0 && (t % 1.43) < 0.15;
    var pspr = run.parentHoot > 0 ? OWL_HOOT : blink ? OWL_BLINK : OWL_IDLE;
    var dk = darkness();
    game.draw.sprite(pspr, OWL_PAL, PARENT_X, PARENT_Y - bob, 9, { anchor: 'center' });
    // 暗闇でも目とくちばしだけは光る
    game.draw.rect(0, 230, W, PAD_TOP - 230, C.ink, dk);
    if (!blink) {
      game.draw.circle(PARENT_X - 27, PARENT_Y - 22 - bob, 12, C.amber, 0.6);
      game.draw.circle(PARENT_X + 27, PARENT_Y - 22 - bob, 12, C.amber, 0.6);
    }
    if (run.parentHoot > 0) {
      game.draw.circle(PARENT_X, PARENT_Y - 8 - bob, 26, C.amber, 0.7);
      game.draw.circle(PARENT_X, PARENT_Y - 8 - bob, 46, C.amber, 0.2);
    }
    // 子
    var cspr = CHICK_IDLE, cpal = CHICK_PAL, cpx = 9;
    if (run.cheer > 0) cspr = CHICK_CHEER;
    else if (run.chickRuffle > 0.15) cspr = CHICK_RUFFLE;
    else if (run.chickHoot > 0) cspr = CHICK_HOOT;
    if (run.flash > 0) { cpal = WHITE_PAL; cpx = 11; }
    var cb = run.cheer > 0 ? Math.abs(Math.sin(t * 9)) * 24 : bob * 0.6;
    var shiver = run.chickRuffle > 0.15 ? Math.sin(t * 50) * 5 : 0;
    game.draw.sprite(cspr, cpal, CHICK_X + shiver, CHICK_Y - cb, cpx, { anchor: 'center' });
    game.draw.circle(CHICK_X - 22 + shiver, CHICK_Y - 14 - cb, 8, C.amber, 0.35);
    game.draw.circle(CHICK_X + 22 + shiver, CHICK_Y - 14 - cb, 8, C.amber, 0.35);
    if (run.chickHoot > 0) game.draw.circle(CHICK_X, CHICK_Y + 6 - cb, 20, C.amber, 0.6);
  }

  function drawBeatBoxes() {
    var bi = run.clock >= 0 ? beatsIn() : -1;
    var r = roundAt(Math.max(0, bi));
    var resp = bi >= 0 && inResp(bi);
    var call = bi >= FIRST && !resp && r < run.rounds.length;
    var slot = bi >= 0 ? Math.floor(bi * 2) % 8 : -1;
    // 番の札: 親(青)か子(橙)
    var who = resp ? 1 : call ? 0 : -1;
    game.draw.rect(30, BEAT_Y - 70, 120, 130, who === 0 ? C.blue : who === 1 ? C.amber : C.dim, 0.35);
    game.draw.sprite(who === 1 ? CHICK_IDLE : OWL_IDLE, who === 1 ? CHICK_PAL : OWL_PAL, 90, BEAT_Y - 4, who === 1 ? 7 : 5, { anchor: 'center' });
    if (!run.over && (resp || call)) {
      label(resp ? '返す · 同じ高さ、同じ拍' : '聴く · 高さと間を覚える', CX, BEAT_Y - 95, 42, resp ? C.amber : C.blue);
    }
    for (var k = 0; k < 8; k++) {
      var x = 250 + k * 106;
      var head = k % 2 === 0;
      var pal = BOX_OFF;
      if (k === slot && bi >= 0) pal = resp ? BOX_RESP : BOX_CALL;
      if (resp && run.slotLit[k] >= 0) pal = PAD_PAL[run.slotLit[k]];
      cube(x, BEAT_Y - (head ? 6 : 0) - (k === slot ? run.beatPulse * 8 : 0), head ? 7 : 5, pal);
    }
  }

  function padY(p) { return PAD_TOP + (2 - p) * (PAD_H + PAD_GAP); }

  function drawPads(pressP) {
    var bi = run.clock >= 0 ? beatsIn() : -1;
    var r = roundAt(Math.max(0, bi));
    var live = (bi >= 0 && inResp(bi)) || (run.turnCued >= 0 && run.turnCued === r && bi >= 0);
    game.draw.rect(0, PAD_TOP - 24, W, H - PAD_TOP + 24, '#05070e');
    for (var p = 2; p >= 0; p--) {
      var y = padY(p);
      var on = live && !run.over;
      game.draw.rect(20, y, W - 40, PAD_H, on ? shade(PCOL[p], 0.22) : '#0c1020');
      game.draw.rect(26, y + 6, W - 52, 8, PCOL[p], on ? 0.58 : 0.18);
      for (var k = 0; k <= p; k++) cube(W - 156 - k * 42, y + PAD_H / 2, 6, on ? PAD_PAL[p] : PAD_DIM[p]);
      label(['低い声', '中の声', '高い声'][p], CX, y + PAD_H * 0.66, 45, on ? C.white : '#acb7d6');
      if (pressP === p) game.draw.rect(20, y, W - 40, PAD_H, C.white, 0.18);
      // 高さの目印: 上の段ほど高い位置に羽根
      game.draw.sprite(FEATHER, { w: PCOL[p], B: shade(PCOL[p], 0.5) }, 60, y + 30 + (2 - p) * 30, 8, { anchor: 'center' });
    }
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, '#080a16');
    game.draw.rect(0, 224, W, 6, C.amber, 0.5);
    label('SCORE ' + run.score, 40, 84, 46, C.white, 'left');
    if (run.combo >= 2) label('x' + run.combo, 40, 150, 40, C.amber, 'left');
    for (var i = 0; i < MISS_MAX; i++) {
      var on = i < MISS_MAX - run.miss;
      game.draw.sprite(FEATHER, { w: on ? C.white : '#2a2a3a', B: on ? C.owl : '#1a1a24' }, W - 60 - i * 64, 70, 9, { anchor: 'center' });
    }
    // ラウンドの卵(進み具合)
    var bi = Math.max(0, beatsIn());
    var cur = roundAt(bi);
    for (var r = 0; r < run.rounds.length; r++) {
      var pal = r < cur || run.over ? BOX_RESP : r === cur ? BOX_CALL : BOX_OFF;
      cube(W - 280 + r * 70, 170, 5, pal);
    }
    var progress = Math.max(0, Math.min(1, run.clock / (run.endB * SPB)));
    game.draw.rect(40, 212, (W - 80) * progress, 6, C.amber, 0.7);
  }

  function drawResult(showTap) {
    var y0 = H * 0.24, hh = H * 0.44;
    game.draw.rect(60, y0, W - 120, hh, '#05070e', 0.92);
    game.draw.rect(72, y0 + 12, W - 144, 8, C.amber, 0.8);
    label(run.won ? 'CLEAR' : 'GAME OVER', CX, H * 0.3, 96, run.won ? C.amber : C.red);
    label('SCORE ' + run.score, CX, H * 0.37, 60, C.white);
    label(returned() + ' / ' + run.resp.length, CX, H * 0.425, 64, C.ice);
    label('PERFECT ' + run.perfect + '  GOOD ' + run.good + '  MISS ' + run.miss, CX, H * 0.475, 34, C.white);
    label('NICE ' + run.clean + ' / ' + run.rounds.length + '   COMBO ' + run.maxCombo, CX, H * 0.515, 38, C.good);
    if (run.won && run.score > run.prevBest) label('NEW RECORD', CX, H * 0.575, 62, C.amber);
    else label('BEST ' + Math.max(run.prevBest, run.won ? run.score : 0), CX, H * 0.575, 46, C.amber);
    if (!run.won) label('あと' + Math.max(1, run.resp.length - returned()) + '回!', CX, H * 0.625, 52, C.red);
    if (showTap && Math.floor(game.time.elapsed * 2) % 2 === 0) label('TAP TO CONTINUE', CX, H * 0.665, 38, C.white);
  }

  function drawScanlines() {
    for (var s = 230; s < H; s += 8) game.draw.rect(0, s, W, 2, '#000000', 0.12);
  }

  function drawScene(dt, pressP) {
    drawForest();
    drawOwls();
    drawEchoes(dt);
    drawBeatBoxes();
    drawPads(pressP);
    drawScanlines();
  }

  // ── ATTRACT: 実ロジックで2ラウンド。2ラウンド目の最後の声だけ高さを取り違える(MISS)例 ──
  var demo = { t: 0, press: 0, hx: 540, hy: 1700, p: -1 };
  function ghost(dt) {
    demo.press = Math.max(0, demo.press - dt);
    if (demo.press <= 0) demo.p = -1;
    if (run.hitStop > 0 || run.over) return;
    var e = null;
    for (var i = 0; i < run.resp.length; i++) if (!run.resp[i].res) { e = run.resp[i]; break; }
    var bi = beatsIn();
    if (!e || !inResp(bi)) {
      demo.hx += (880 - demo.hx) * Math.min(1, dt * 4);
      demo.hy += (PAD_TOP - 60 - demo.hy) * Math.min(1, dt * 4);
      return;
    }
    var p = e.n === DEMO_WRONG ? (e.p + 1) % 3 : e.p;
    demo.hx += (560 - demo.hx) * Math.min(1, dt * 8);
    demo.hy += (padY(p) + PAD_H / 2 - demo.hy) * Math.min(1, dt * 10);
    if (run.clock + dt / 2 >= e.t) { demo.press = 0.16; demo.p = p; hoot(p); }
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % ((FIRST + 16 - 2) * SPB + 2.0);
    if (cyc < dt || demo.t <= dt) run = newRun(true);
    if (run.hitStop > 0) { run.hitStop -= dt; if (run.hitStop <= 0) flushBad(); return; }
    if (run.clock < run.endB * SPB + 1.2) stepRun(dt);
    ghost(dt);
  }

  function tickFx(dt) {
    run.beatPulse = Math.max(0, run.beatPulse - dt * 4);
    run.flash = Math.max(0, run.flash - dt);
    run.parentHoot = Math.max(0, run.parentHoot - dt);
    run.chickHoot = Math.max(0, run.chickHoot - dt);
    run.chickRuffle = Math.max(0, run.chickRuffle - dt);
    run.cheer = Math.max(0, run.cheer - dt);
    run.extraCD = Math.max(0, run.extraCD - dt);
    run.idleCD = Math.max(0, run.idleCD - dt);
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (!run) run = newRun(true);
    tickFx(dt);
    padHi.t = Math.max(0, padHi.t - dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(dt, demo.p);
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 230, '#080a16');
      label(GAME_TITLE, CX + 5, 110 + Math.sin(t * 2.5) * 6, 100, '#5a3a10');
      label(GAME_TITLE, CX, 104 + Math.sin(t * 2.5) * 6, 100, C.amber);
      label('HI-SCORE ' + game.best, CX, 194, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', CX, H * 0.155, 48, C.amber);
      else label('TAP TO START', CX, H * 0.155, 42, C.white);
      return;
    }

    if (state === S.RESULT) {
      resultT += dt;
      drawScene(dt, -1);
      drawHud();
      drawResult(true);
      if (resultT > 8) { state = S.ATTRACT; run = newRun(true); demo.t = 0; }
      return;
    }

    // ── PLAYING ──
    run.realT += dt;
    if (!run.over && run.realT >= READY_T + TIME_LIMIT + 2.5) { run.hitStop = 0; run.pendingBad = null; finishRun(run.miss < MISS_MAX); }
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

    drawScene(dt, padHi.t > 0 ? padHi.p : -1);
    drawHud();
    if (run.clock < 0) {
      game.draw.rect(0, H * 0.4, W, 170, C.ink, 0.85);
      label(run.clock < -0.35 ? 'READY?' : 'GO!', CX, H * 0.4 + 118, 110, C.amber);
    }
    if (run.over && run.hitStop <= 0 && run.outroT < 1.2) drawResult(false);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    run = newRun(true);
    demo.t = 0;
  });
})(game);
