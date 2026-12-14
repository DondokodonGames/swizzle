// K-X-0024v2-beach-shell-whistle-pair.js
// 貝笛ふたつ — 沖の笛吹きが法螺貝で鳴らした音を聞き分け、同じ音で鳴る貝殻を浜から二つ見つけて、返しの小節で続けて踏み鳴らす
// 操作: 1回は2小節(120BPM)。1小節目(手本)は沖の岩の笛吹きが拍ごとに法螺貝を吹く。続く2拍だけ同じ音(吹き出しにその音の貝の形が出て、同じ色・同じ数の波紋が広がる)、残りの拍は息だけ(灰色の吐息)。上の4つの拍ランプに型が残る。2小節目(返し)は、笛と同じ2拍の頭に、浜の貝殻のうち同じ音の貝を一つずつ(違う二つを)押して踏む。拍の頭からのずれでPERFECT/GOOD。違う音の貝・同じ貝を二度・息の拍で踏む・拍から外れた踏み・踏み遅れはMISSでその回は終わり。手本の小節に貝を押すと鳴るだけ(試し聞き)。貝の形・色・足元の点の数・波紋の数は音ごとに決まっている。回の変わり目に波が浜を洗って貝が並べ替わり(0.45秒前から波が寄せる)、4回目からは貝が8つに増えて浜が左右に揺れる
// 終わり: 5回(10小節・20秒)のうち3組そろえればCLEAR。3回しくじった時点でGAME OVER
// @mechanic: pair_match
// @theme: beach_shell_whistle_pair
// 世界観: 朝の砂浜で、麦わら帽子の少年が、沖の岩に立つ笛吹きの老人が法螺貝で吹いた音と同じ音で鳴る貝殻の笛を、波が並べ替える浜の貝の中から二つ探し出し、次の小節で続けて踏み鳴らして吹き返す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・そろえた組数・PERFECT/GOOD/MISS数
// スタイル: MODE7 PSEUDO
// @art-direction: stone
var STYLE = { bg: ['#5fb4f0', '#f4e6c4'], main: ['#e9c98e', '#d3ad6e', '#2f8fc4'], accent: ['#ffd24a', '#1b2a4a'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // MODE7 PSEUDO: 地平線から下を横ストリップで描き、奥ほど縦に圧縮した砂と海の帯 + 地平線へ収束する筋
  var C = {
    sky0: STYLE.bg[0], sky1: STYLE.bg[1], sand: STYLE.main[0], sandD: STYLE.main[1], sea: STYLE.main[2],
    gold: STYLE.accent[0], navy: STYLE.accent[1],
    seaD: '#1f6f9e', seaL: '#7fd0ee', foam: '#f4fbff', wet: '#b99862', haze: '#e6f1f2',
    rock: '#6b6258', rockD: '#433d36', ink: '#1d2230', white: '#ffffff', good: '#4fd98a', bad: '#ff4f5e',
    skin: '#f1c08f', gray: '#9aa3ad', puff: '#c9d2da'
  };

  var TITLE = 'SHELL DUET';
  var BPM = 120;
  var SPB = 60 / BPM;              // 1拍 0.5秒
  var BAR = SPB * 4;               // 1小節 2秒
  var LEAD = 0.06;                 // melody の発音遅れ補正
  var PERF = 0.06, GOOD = 0.13;    // 拍の頭からのずれ
  var ROUNDS = 5;
  var NEEDED = 3, MAX_FAIL = 3;
  var TIME_LIMIT = 20;             // 5回 x 2小節 x 2秒。放置でも READY 0.8 + 最長20 + 余韻1.5 で終わる
  var HIT_STOP = 0.4, OUTRO = 1.5;

  // 奥行き z の床は y = HY + K / z、横は 1ワールド単位 = S0 / z px
  var HY = Math.round(H * 0.3125);
  var K = H - HY;
  var S0 = 1320;
  var ROW_NEAR = 1.45, ROW_FAR = 2.3, BOY_Z = 1.04, ELDER_Z = 4.4, SHORE_Z = 3.6;
  var STRIP_Y = Math.round(H * 0.17);
  var LAMP_X0 = 300, LAMP_DX = 160;

  // ---- 貝殻(a=明 b=暗 w=白) 4つの音で形・色・点の数・波紋の数が違う ----
  var CONCH = ['.....a....', '....aba...', '...ababa..', '..abbabba.', '.ababbaba.', 'abbbabbbba', '.wwwwwwww.', '..ww..ww..'];
  var SCALLOP = ['..ababab..', '.abababab.', 'abababab.a', 'ababababab', '.abababab.', '..ababab..', '....bb....', '...bbbb...'];
  var AUGER = ['aa........', 'abaa......', '.ababaa...', '..ababab..', '...abababa', '....aababa', '......aabb', '..........'];
  var CLAM = ['...aaaa...', '.abbbbbba.', 'abaaaaaaba', 'ababbbbaba', 'abaaaaaaba', '.abbbbbba.', '..aaaaaa..', '..........'];
  var VOICES = [
    { note: 'C5', hz: 523, a: '#ffb36b', b: '#d9622b', rings: 1, art: CONCH },
    { note: 'E5', hz: 659, a: '#ff8fc0', b: '#c93a78', rings: 2, art: SCALLOP },
    { note: 'G5', hz: 784, a: '#d6f06a', b: '#6f9a20', rings: 3, art: AUGER },
    { note: 'C6', hz: 1047, a: '#8fe3ff', b: '#2b84bd', rings: 4, art: CLAM }
  ];
  for (var vi = 0; vi < VOICES.length; vi++) {
    VOICES[vi].pal = { a: VOICES[vi].a, b: VOICES[vi].b, w: '#fff7ea' };
  }
  var WHITE_PAL = { a: '#ffffff', b: '#ffffff', w: '#ffffff' };

  // ---- 人物(2コマ) ----
  var BOY = [
    ['...yyyy...', '..yyyyyy..', 'yyyyyyyyyy', '...ssss...', '...sksk...', '...ssss...', '..tuuuut..', '.stttttts.',
     '.s.uuuu.s.', '...tttt...', '...pppp...', '...p..p...', '...s..s...', '..kk..kk..'],
    ['...yyyy...', '..yyyyyy..', 'yyyyyyyyyy', '...ssss...', '...sksk...', 's..ssss..s', '.stuuuuts.', '..tttttt..',
     '...uuuu...', '...tttt...', '..pppppp..', '.pp....pp.', '.s......s.', 'kk......kk']
  ];
  var BOY_PAL = { y: '#f2d36b', s: C.skin, k: C.ink, t: '#ffffff', u: '#3b7fd6', p: '#e2483a' };
  var BOY_WHITE = { y: '#ffffff', s: '#ffffff', k: '#ffffff', t: '#ffffff', u: '#ffffff', p: '#ffffff' };
  var ELDER = [
    ['....hhhh....', '..hhhhhhhh..', 'hhhhhhhhhhhh', '...ssssss...', '...sksssks..', '...wwsswww..', '...wwwwwww..', '....wwwww...',
     '..jjjjjjjj..', '.jjjjjjjjjj.', '.sjjjjjjjjs.', '..jjjjjjjj..', '..jjjjjjjj..', '...nnnnnn...', '...nn..nn...', '..kkk..kkk..'],
    ['....hhhh....', '..hhhhhhhh..', 'hhhhhhhhhhhh', '...ssssss...', '...sksssks..', '...wwssooooo', '...wwwwoOOOo', '....wwwsoooo',
     '..jjjjjjss..', '.jjjjjjjjj..', '.sjjjjjjjj..', '..jjjjjjjj..', '..jjjjjjjj..', '...nnnnnn...', '...nn..nn...', '..kkk..kkk..']
  ];
  var ELDER_PAL = { h: '#e8c76a', s: C.skin, k: C.ink, w: '#f4f4f0', j: '#2f5f9a', n: '#5a4a3a', o: '#ffb36b', O: '#d9622b' };
  var GULL = [['k.....k', '.kk.kk.', '...k...'], ['.......', 'kkk.kkk', '...k...']];
  var GULL_PAL = { k: '#3a4656' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, rounds, running, songT, beatN, schedBar, readyT, endT, dispRound, camX, camAmp, tideCued;
  var score, perfects, goods, misses, paired, failed, streak, maxStreak, over, won, outroT, prevBest, milestone;
  var stopT, stopShell, stopRound, hintT, hintRound, blowT, blowVoice, puffT, beatPulse, ripples, boy, joyT, demoTaps;

  function rint(n) { return Math.floor(game.random(0, n)) % n; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = rint(i + 1), tmp = a[i];
      a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function buildRound(v, k, list, jitter) {
    var cols = list.length / 2;
    var xs = cols === 3 ? [-0.34, 0, 0.34] : [-0.39, -0.13, 0.13, 0.39];
    var shells = [];
    for (var s = 0; s < list.length; s++) {
      var row = Math.floor(s / cols), col = s % cols;
      shells.push({ voice: list[s], wx: xs[col] + (jitter ? game.random(-0.025, 0.025) : 0), z: row === 0 ? ROW_FAR : ROW_NEAR, glow: 0 });
    }
    return { voice: v, k: k, shells: shells, steps: [false, false], perf: [false, false], first: -1, failed: false, done: false, marks: [0, 0, 0, 0] };
  }

  function makeRound(i, pv, pk) {
    var v = rint(4);
    if (v === pv) v = (v + 1 + rint(3)) % 4;
    var others = [];
    for (var o = 0; o < 4; o++) if (o !== v) others.push(o);
    shuffle(others);
    var list;
    if (i < 2) list = [v, v, others[0], others[0], others[1], others[1]];
    else if (i === 2) list = [v, v, others[0], others[0], others[1], others[2]];
    else list = [v, v, others[0], others[0], others[1], others[1], others[2], others[2]];
    shuffle(list);
    var k = i < 3 ? i : rint(3);
    if (i >= 3 && k === pk) k = (k + 1) % 3;
    return buildRound(v, k, list, true);
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    rounds = [];
    if (demoMode) {
      rounds.push(buildRound(1, 0, [0, 1, 2, 1, 0, 2], false));
      rounds.push(buildRound(3, 2, [3, 2, 0, 0, 2, 3], false));
      // 1回目は正しい二つを拍の頭に、2回目は違う音の貝を踏んでしまう
      demoTaps = [{ t: BAR, s: 1, done: false }, { t: BAR + SPB, s: 3, done: false }, { t: 3 * BAR + 2 * SPB, s: 4, done: false }];
    } else {
      var pv = -1, pk = -1;
      for (var i = 0; i < ROUNDS; i++) {
        var r = makeRound(i, pv, pk);
        rounds.push(r); pv = r.voice; pk = r.k;
      }
      demoTaps = [];
    }
    endT = rounds.length * 2 * BAR;
    running = demoMode; songT = 0; beatN = -1; schedBar = 0; readyT = demoMode ? 0 : 0.8;
    dispRound = 0; camX = 0; camAmp = 0.025; tideCued = {};
    score = 0; perfects = 0; goods = 0; misses = 0; paired = 0; failed = 0; streak = 0; maxStreak = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    stopT = 0; stopShell = -1; stopRound = 0; hintT = 0; hintRound = 0;
    blowT = 0; blowVoice = 0; puffT = 0; beatPulse = 0; ripples = []; joyT = 0;
    boy = { wx: 0, z: BOY_Z, fx: 0, fz: BOY_Z, tx: 0, tz: BOY_Z, hopT: 0 };
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 投影 ----
  function projY(z) { return HY + K / z; }
  function projS(z) { return S0 / z; }
  function projX(wx, z) { return W / 2 + (wx - camX) * S0 / z; }
  function shellPos(sh) { return { x: projX(sh.wx, sh.z), y: projY(sh.z), r: 0.105 * projS(sh.z) }; }

  // ---- 伴奏(拍クロックの小節頭に合わせて1小節ずつ) ----
  var ACC_CALL = [['R', 0.5], ['E4', 0.5], ['R', 0.5], ['G4', 0.5], ['R', 0.5], ['E4', 0.5], ['R', 0.5], ['A4', 0.5]];
  var BASS_CALL = [['C3', 1], ['G2', 1], ['A2', 1], ['G2', 1]];
  var ACC_RESP = [['R', 0.5], ['A4', 0.5], ['R', 0.5], ['C5', 0.5], ['R', 0.5], ['B4', 0.5], ['R', 0.5], ['D5', 0.5]];
  var BASS_RESP = [['F2', 1], ['C3', 1], ['G2', 1], ['C3', 1]];
  var TICKS = [['A6', 0.08], ['R', 0.92], ['E6', 0.08], ['R', 0.92], ['E6', 0.08], ['R', 0.92], ['E6', 0.08], ['R', 0.92]];
  function playBar(b) {
    if (demoMode || over) return;
    var q = Math.floor(b / 2), r = rounds[q];
    if (!r) return;
    if (b % 2 === 0) {
      game.audio.melody(ACC_CALL, { tempo: BPM, wave: 'triangle', volume: 0.06, bass: BASS_CALL, bassWave: 'triangle', bassVolume: 0.11 });
      var line = [];
      for (var j = 0; j < 4; j++) line.push(j === r.k || j === r.k + 1 ? [VOICES[r.voice].note, 1] : ['R', 1]);
      game.audio.melody(line, { tempo: BPM, wave: 'sine', volume: 0.2 });
    } else {
      game.audio.melody(ACC_RESP, { tempo: BPM, wave: 'triangle', volume: 0.06, bass: BASS_RESP, bassWave: 'triangle', bassVolume: 0.11 });
      game.audio.melody(TICKS, { tempo: BPM, wave: 'square', volume: 0.025 });
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function onBeat(n) {
    beatPulse = 1;
    var bar = Math.floor(n / 4), j = n % 4, q = Math.floor(bar / 2);
    var r = rounds[q];
    if (!r || bar % 2 !== 0) return;
    if (j === r.k || j === r.k + 1) {
      r.marks[j] = 1;
      blowT = 0.42; blowVoice = r.voice;
      ripples.push({ elder: true, voice: r.voice, t: 0 });
    } else {
      r.marks[j] = 2;
      puffT = 0.4;
      sfx(170, 0.14, { wave: 'triangle', volume: 0.035, slide: -50 });
    }
  }

  function shoreZ() {
    var z = SHORE_Z;
    for (var q = 1; q < rounds.length; q++) {
      var p = songT - (q * 2 * BAR - 0.45);
      if (p >= 0 && p < 1.15) {
        var c = p < 0.65 ? p / 0.65 : 1 - (p - 0.65) / 0.5;
        c = c * c * (3 - 2 * c);
        z = SHORE_Z + (0.95 - SHORE_Z) * c;
      }
    }
    return z;
  }

  function hopTo(wx, z) {
    boy.fx = boy.wx; boy.fz = boy.z; boy.tx = wx; boy.tz = z; boy.hopT = 0.16;
  }

  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < rounds.length * 2 && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (beatN + 1) * SPB && (beatN + 1) * SPB < endT) { beatN++; onBeat(beatN); }
    // 回の変わり目の波: 0.45秒前から寄せて、覆った瞬間に貝が並べ替わる
    var q = Math.floor((songT + 0.45) / (2 * BAR));
    if (q >= 1 && q < rounds.length) {
      if (!tideCued[q]) {
        tideCued[q] = true;
        sfx(900, 0.5, { wave: 'sawtooth', volume: 0.025, slide: -700 });
        hopTo(0, BOY_Z);
      }
      if (dispRound < q && songT >= q * 2 * BAR + 0.2) dispRound = q;
    }
    checkLate();
  }

  function targetShell(r) {
    for (var s = 0; s < r.shells.length; s++) if (r.shells[s].voice === r.voice && s !== r.first) return s;
    return 0;
  }

  function checkLate() {
    var cur = Math.floor(songT / (2 * BAR));
    for (var q = Math.max(0, cur - 1); q <= cur && q < rounds.length; q++) {
      var r = rounds[q];
      if (r.failed || r.done) continue;
      var rs = (2 * q + 1) * BAR;
      for (var ti = 0; ti < 2; ti++) {
        if (r.steps[ti]) continue;
        if (songT > rs + (r.k + ti) * SPB + GOOD) { missRound(q, targetShell(r), 'late'); break; }
      }
    }
  }

  function ripple(sh, voice) { ripples.push({ elder: false, wx: sh.wx, z: sh.z, voice: voice, t: 0 }); }

  // 試し聞き(手本の小節・判定の無い時)
  function audition(idx) {
    var sh = rounds[dispRound].shells[idx];
    sh.glow = 0.25;
    ripple(sh, sh.voice);
    sfx(VOICES[sh.voice].hz, 0.22, { wave: 'sine', volume: 0.12 });
    if (!demoMode) game.audio.play('se_tap', 0.2);
  }

  // ---- 踏む(プレイヤーとゴーストが同じ関数を使う) ----
  function respond(idx) {
    if (!running || over) return 'none';
    var q = Math.floor((songT + GOOD) / (2 * BAR));
    var inResp = (songT + GOOD) - q * 2 * BAR >= BAR;
    if (q >= rounds.length || !inResp || q !== dispRound) { audition(idx); return 'free'; }
    var r = rounds[q], sh = r.shells[idx];
    if (r.failed || r.done || stopT > 0) { audition(idx); return 'free'; }
    var rs = (2 * q + 1) * BAR;
    var j = Math.max(0, Math.min(3, Math.round((songT - rs) / SPB)));
    var d = songT - (rs + j * SPB);
    var ti = j - r.k;
    if (ti === 0 || ti === 1) {
      if (r.steps[ti]) { audition(idx); return 'free'; }
      if (Math.abs(d) > GOOD || (ti === 1 && !r.steps[0])) { missRound(q, idx, 'off'); return 'miss'; }
      if (sh.voice !== r.voice || idx === r.first) { missRound(q, idx, 'wrong'); return 'miss'; }
      stepOk(q, idx, ti, Math.abs(d) <= PERF);
      return 'ok';
    }
    missRound(q, idx, 'rest');
    return 'miss';
  }

  function stepOk(q, idx, ti, perfect) {
    var r = rounds[q], sh = r.shells[idx], p = shellPos(sh);
    r.steps[ti] = true; r.perf[ti] = perfect;
    if (ti === 0) r.first = idx;
    sh.glow = 0.6;
    hopTo(sh.wx, sh.z);
    ripple(sh, sh.voice);
    sfx(VOICES[sh.voice].hz, 0.3, { wave: 'sine', volume: 0.2 });
    var gain = perfect ? 100 : 60;
    score += gain;
    if (perfect) perfects++; else goods++;
    if (!demoMode) {
      game.feedback.good(p.x, p.y - p.r - 30, { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? C.gold : C.good, volume: 0.35 });
      game.fx.popup('+' + gain, p.x + 90, p.y - p.r - 120, { color: C.white, size: 44 });
    } else {
      game.fx.burst(p.x, p.y, { color: C.gold, count: 6, speed: 220 });
    }
    if (r.steps[0] && r.steps[1]) {
      r.done = true; paired++; streak++;
      if (streak > maxStreak) maxStreak = streak;
      var bonus = 150 + 50 * (streak - 1);
      score += bonus;
      joyT = 0.8;
      for (var s = 0; s < r.shells.length; s++) if (r.shells[s].voice === r.voice) { r.shells[s].glow = 0.9; ripple(r.shells[s], r.voice); }
      sfx(VOICES[r.voice].hz * 1.5, 0.35, { wave: 'sine', volume: 0.12 });
      if (!demoMode) {
        game.audio.play('se_good', 0.3);
        game.fx.popup('+' + bonus, W / 2, Math.round(H * 0.47), { color: C.gold, size: 64 });
        if (!milestone && paired >= NEEDED) {
          milestone = true;
          game.audio.play('se_milestone', 0.5);
          game.fx.popup('NICE', W / 2, Math.round(H * 0.4), { color: C.gold, size: 96 });
        }
      }
    }
  }

  function missRound(q, idx, kind) {
    var r = rounds[q];
    if (r.failed || r.done) return;
    r.failed = true; failed++; misses++; streak = 0;
    stopT = HIT_STOP; stopShell = idx; stopRound = q;
    if (kind !== 'late') hopTo(r.shells[idx].wx, r.shells[idx].z);
    sfx(140, 0.2, { wave: 'square', volume: 0.06, slide: -60 });
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = OUTRO;
    if (ok) {
      score += 300;
      if (!demoMode) game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(120, 960), game.random(700, 1500), { color: VOICES[i % 4].a, count: 14, speed: 360 });
    } else if (!demoMode) {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    var frozen = stopT > 0;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var sh = rounds[stopRound].shells[stopShell], p = shellPos(sh);
        hintT = 0.9; hintRound = stopRound;
        if (!demoMode) game.feedback.bad(p.x, p.y - p.r, { text: 'MISS', shake: 10 });
        else game.fx.shake(6, 0.15);
        game.fx.burst(p.x, p.y, { color: C.foam, count: 10, speed: 300 });
        if (!demoMode && failed >= MAX_FAIL) finish(false);
      }
    }
    if (!frozen) {
      if (boy.hopT > 0) {
        boy.hopT = Math.max(0, boy.hopT - dt);
        var k = 1 - boy.hopT / 0.16;
        boy.wx = boy.fx + (boy.tx - boy.fx) * k;
        boy.z = boy.fz + (boy.tz - boy.fz) * k;
      }
      for (var i = ripples.length - 1; i >= 0; i--) {
        ripples[i].t += dt;
        if (ripples[i].t > 0.9) ripples.splice(i, 1);
      }
      var shs = rounds[dispRound].shells;
      for (var s = 0; s < shs.length; s++) if (shs[s].glow > 0) shs[s].glow = Math.max(0, shs[s].glow - dt);
    }
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (blowT > 0) blowT -= dt;
    if (puffT > 0) puffT -= dt;
    if (hintT > 0) hintT -= dt;
    if (joyT > 0) joyT -= dt;
    // 4回目からは浜が左右に揺れる
    var want = dispRound >= 3 ? 0.11 : 0.025;
    camAmp += (want - camAmp) * Math.min(1, dt * 2);
    camX = camAmp * Math.sin(songT * 1.4 + game.time.elapsed * 0.2);
    if (!demoMode && !over && running && songT >= endT && stopT <= 0) finish(paired >= NEEDED);
    if (!demoMode && !over && songT > TIME_LIMIT + 1.5) finish(paired >= NEEDED);
  }

  // ---- 描画ヘルパー ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center';
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }
  function ell(x, y, rx, ry, col, alpha) {
    for (var dy = -ry; dy <= ry; dy += 3) {
      var hw = rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
      game.draw.rect(x - hw, y + dy, hw * 2, 3, col, alpha);
    }
  }
  function ring(x, y, rx, ry, col, w) {
    var px = x + rx, py = y;
    for (var i = 1; i <= 20; i++) {
      var a = (i / 20) * Math.PI * 2;
      var nx = x + Math.cos(a) * rx, ny = y + Math.sin(a) * ry;
      game.draw.line(px, py, nx, ny, col, w);
      px = nx; py = ny;
    }
  }

  function drawSky() {
    var t = game.time.elapsed;
    game.draw.gradient(230, HY, [[0, C.sky0], [0.75, '#bfe2f4'], [1, C.sky1]]);
    for (var b = 3; b >= 1; b--) game.draw.circle(860, 470, 40 + b * 26, '#fff4c8', 0.18);
    game.draw.circle(860, 470, 44, '#fff8dc');
    for (var c = 0; c < 3; c++) {
      var cx = ((c * 430 + t * 14) % 1400) - 160, cy = 430 + (c % 2) * 60;
      game.draw.rect(cx - 70, cy, 170, 22, '#ffffff', 0.85);
      game.draw.rect(cx - 30, cy - 16, 100, 18, '#ffffff', 0.85);
    }
    for (var g = 0; g < 3; g++) {
      var gx = ((g * 380 + t * 60) % 1300) - 110, gy = 300 + g * 70 + Math.sin(t * 2 + g) * 10;
      game.draw.sprite(GULL[Math.floor(t * 4 + g) % 2], GULL_PAL, gx, gy, 6, { anchor: 'center' });
    }
  }

  function drawFloor() {
    var t = game.time.elapsed;
    var sz = shoreZ();
    for (var y = HY; y < H; y += 4) {
      var z = K / (y - HY + 2), col;
      if (z > sz + 0.22) col = Math.floor(z * 2.4 + t * 0.9) % 2 ? C.sea : C.seaD;
      else if (z > sz) col = C.foam;
      else if (z > sz - 0.4) col = C.wet;
      else col = Math.floor(z * 6) % 2 ? C.sand : C.sandD;
      game.draw.rect(0, y, W, 4, col);
      var fog = Math.min(0.8, Math.max(0, (z - 2.5) / 9));
      if (fog > 0.02) game.draw.rect(0, y, W, 4, C.haze, fog);
    }
    // 砂に入った筋(地平線へ収束)
    var zTop = Math.min(sz, 30);
    var yTop = projY(zTop);
    for (var n = -10; n <= 10; n++) {
      var wx = n * 0.2;
      game.draw.line(projX(wx, zTop), yTop, projX(wx, 0.95), projY(0.95), '#a8834f55', 3);
    }
    // 打ち寄せる泡の縁
    var fy = projY(sz);
    if (fy < H) {
      for (var f = 0; f < 9; f++) {
        var fx = ((f * 137 + t * 30) % 1180) - 50;
        game.draw.rect(fx, fy - 4 + Math.sin(t * 3 + f) * 3, 80, 6, '#ffffff', 0.8);
      }
    }
  }

  function drawElder() {
    var x = projX(0, ELDER_Z), y = projY(ELDER_Z);
    ell(x, y + 6, 90, 22, C.rockD);
    ell(x, y - 2, 78, 20, C.rock);
    var blowing = blowT > 0;
    var sway = Math.sin(game.time.elapsed * 2.2) * 3;
    game.draw.sprite(ELDER[blowing ? 1 : 0], ELDER_PAL, x + sway, y - 52, 6, { anchor: 'center' });
    var cx = x + 34, cy = y - 78;
    for (var i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      if (!rp.elder) continue;
      var v = VOICES[rp.voice];
      for (var n = 0; n < v.rings; n++) {
        var rr = 30 + rp.t * 260 - n * 34;
        if (rr > 10) ring(cx, cy, rr, rr, v.b, 6);
      }
    }
    // 吹き出し(吹いた音の貝の形)
    if (blowing) {
      var bv = VOICES[blowVoice];
      game.draw.circle(x + 120, y - 190, 78, C.ink, 0.25);
      game.draw.circle(x + 116, y - 196, 74, '#ffffff');
      game.draw.circle(x + 70, y - 120, 14, '#ffffff');
      game.draw.sprite(bv.art, bv.pal, x + 116, y - 206, 9, { anchor: 'center' });
      drawPips(x + 116, y - 148, bv.rings, 7, bv.b);
    }
    if (puffT > 0) {
      var k = 1 - puffT / 0.4;
      for (var p = 0; p < 3; p++) game.draw.circle(cx + 20 + k * 60 + p * 22, cy - 10 - k * 30 - p * 8, 12 + p * 4, C.puff, 0.8 - k * 0.6);
    }
  }

  function drawPips(x, y, n, r, col) {
    for (var i = 0; i < n; i++) game.draw.circle(x + (i - (n - 1) / 2) * r * 2.8, y, r, col);
  }

  function drawShell(sh, idx, r) {
    var p = shellPos(sh);
    var v = VOICES[sh.voice];
    var under = sh.z > shoreZ();
    var px = Math.max(4, Math.round(projS(sh.z) * 0.015));
    ell(p.x, p.y + p.r * 0.45, p.r * 1.05, p.r * 0.32, '#000000', 0.18);
    var stopNow = stopT > 0 && dispRound === stopRound && idx === stopShell;
    if (stopNow) {
      game.draw.circle(p.x, p.y - p.r * 0.2, p.r * 1.5, '#ffffff', 0.5);
      game.draw.sprite(v.art, WHITE_PAL, p.x, p.y - p.r * 0.2, px * 1.35, { anchor: 'center' });
      return;
    }
    if (hintT > 0 && dispRound === hintRound && sh.voice === r.voice) ring(p.x, p.y, p.r * 1.35, p.r * 0.55, C.gold, 6);
    if (sh.glow > 0) game.draw.circle(p.x, p.y - p.r * 0.2, p.r * (1.1 + sh.glow * 0.5), v.a, 0.35);
    var bob = Math.sin(game.time.elapsed * 3 + idx) * 2;
    game.draw.sprite(v.art, v.pal, p.x, p.y - p.r * 0.2 + bob, px, { anchor: 'center', alpha: under ? 0.4 : 1 });
    drawPips(p.x, p.y + p.r * 0.75, v.rings, Math.max(4, p.r * 0.08), v.b);
  }

  function drawShellRipples() {
    for (var i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      if (rp.elder) continue;
      var v = VOICES[rp.voice];
      var x = projX(rp.wx, rp.z), y = projY(rp.z), s = projS(rp.z);
      for (var n = 0; n < v.rings; n++) {
        var rr = (0.13 + rp.t * 0.42 - n * 0.06) * s;
        if (rr > 8) ring(x, y, rr, rr * 0.36, v.b, 5);
      }
    }
  }

  function drawBoy() {
    var hopK = boy.hopT > 0 ? Math.sin((1 - boy.hopT / 0.16) * Math.PI) : 0;
    var x = projX(boy.wx, boy.z), y = projY(boy.z) - hopK * 60;
    var px = Math.max(5, Math.round(projS(boy.z) * 0.011));
    var jump = joyT > 0 ? Math.abs(Math.sin(joyT * 14)) * 20 : beatPulse * 6;
    ell(x, projY(boy.z) + 4, px * 5, px * 1.4, '#000000', 0.22);
    var fr = boy.hopT > 0 || joyT > 0 ? 1 : 0;
    var hit = stopT > 0;
    game.draw.sprite(BOY[fr], hit ? BOY_WHITE : BOY_PAL, x, y - jump - px * 7, px, { anchor: 'center' });
  }

  function drawField() {
    var r = rounds[dispRound];
    var shs = r.shells, order = [];
    for (var i = 0; i < shs.length; i++) order.push(i);
    order.sort(function (a, b) { return shs[b].z - shs[a].z; });
    var boyDrawn = false;
    for (var o = 0; o < order.length; o++) {
      var sh = shs[order[o]];
      if (!boyDrawn && boy.z > sh.z + 0.01) { drawBoy(); boyDrawn = true; }
      drawShell(sh, order[o], r);
    }
    drawShellRipples();
    if (!boyDrawn) drawBoy();
  }

  // ---- 上の拍ランプ(手本の型が残る) ----
  function drawStrip() {
    var t = game.time.elapsed;
    var q = running ? Math.min(rounds.length - 1, Math.floor(songT / (2 * BAR))) : 0;
    var r = rounds[q];
    var inResp = running && songT - q * 2 * BAR >= BAR;
    var bs = q * 2 * BAR + (inResp ? BAR : 0);
    var cur = running ? Math.floor((songT - bs) / SPB) : -1;
    game.draw.rect(60, STRIP_Y - 76, W - 120, 152, inResp ? '#ff9a3c' : C.navy, 0.55);
    // 左の印: 手本=法螺貝 / 返し=足あと
    if (inResp) { ell(150, STRIP_Y - 18, 16, 26, '#ffffff'); ell(186, STRIP_Y + 22, 16, 26, '#ffffff'); }
    else game.draw.sprite(CONCH, VOICES[0].pal, 168, STRIP_Y, 7, { anchor: 'center' });
    for (var j = 0; j < 4; j++) {
      var x = LAMP_X0 + j * LAMP_DX + 20, y = STRIP_Y;
      var on = j === cur;
      game.draw.circle(x, y, 56 + (on ? beatPulse * 8 : 0), on ? C.gold : '#ffffff', on ? 0.95 : 0.35);
      game.draw.circle(x, y, 48, inResp ? '#fff1dc' : '#e8f2ff');
      var mk = r.marks[j];
      if (mk === 1) {
        var v = VOICES[r.voice];
        game.draw.sprite(v.art, v.pal, x, y - 8, 5, { anchor: 'center' });
        drawPips(x, y + 30, v.rings, 4, v.b);
        if (inResp && !r.failed) {
          var ti = j - r.k;
          var tt = bs + j * SPB;
          if (r.steps[ti]) {
            game.draw.circle(x, y, 56, r.perf[ti] ? C.gold : C.good, 0.45);
          } else if (songT > tt - 0.6 && songT < tt + GOOD) {
            var k = Math.max(0, (tt - songT) / 0.6);
            ring(x, y, 56 + k * 70, 56 + k * 70, C.gold, 7);
          }
        }
        if (inResp && r.failed && !(r.steps[j - r.k])) {
          game.draw.line(x - 30, y - 30, x + 30, y + 30, C.bad, 8);
          game.draw.line(x + 30, y - 30, x - 30, y + 30, C.bad, 8);
        }
      } else if (mk === 2) {
        for (var p = 0; p < 3; p++) game.draw.circle(x - 18 + p * 18, y + Math.sin(t * 3 + p) * 3, 9, C.gray);
      }
    }
  }

  function drawHud(showPlay) {
    game.draw.gradient(0, 230, [[0, '#24407a'], [1, C.navy]]);
    game.draw.rect(0, 222, W, 8, C.gold);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, Math.round(H * 0.036), 50, C.white, 'left');
    txt('BEST ' + prevBest, 40, 140, 32, C.gold, 'left');
    for (var i = 0; i < rounds.length; i++) {
      var r = rounds[i], x = W - 400 + i * 80, y = 70;
      var col = r.done ? C.gold : r.failed ? '#4a5262' : '#ffffff';
      game.draw.circle(x, y, 28, col, r.done || r.failed ? 1 : 0.3);
      if (r.done) game.draw.sprite(VOICES[r.voice].art, VOICES[r.voice].pal, x, y, 4, { anchor: 'center' });
    }
    txt(paired + ' / ' + NEEDED, W - 160, 160, 40, C.gold, 'center');
    for (var m = 0; m < MAX_FAIL; m++) {
      game.draw.circle(W - 400 + m * 60, 160, 18, m < MAX_FAIL - failed ? '#ffb36b' : '#4a5262');
    }
  }

  function drawScene() {
    drawSky();
    drawFloor();
    drawElder();
    drawField();
    drawStrip();
  }

  // ---- ATTRACT: 1回目はそろえて成功、2回目は違う音の貝を踏んでMISS ----
  var demo = { t: 0, press: 0, hx: W / 2, hy: Math.round(H * 0.85) };
  var DEMO_LEN = 4 * BAR + 0.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; }
    for (var i = 0; i < demoTaps.length; i++) {
      var tp = demoTaps[i];
      if (!tp.done && songT >= tp.t) { tp.done = true; respond(tp.s); demo.press = 0.16; }
    }
    if (demo.press > 0) demo.press -= dt;
    tickWorld(dt);
    // 次に踏む貝へ手を運ぶ
    var tx = W / 2 + 160, ty = Math.round(H * 0.85);
    for (var n = 0; n < demoTaps.length; n++) {
      var nt = demoTaps[n];
      if (nt.done && songT - nt.t > 0.15) continue;
      if (Math.floor(nt.t / (2 * BAR)) === dispRound && nt.t - songT < 1.2) {
        var p = shellPos(rounds[dispRound].shells[nt.s]);
        tx = p.x + 10; ty = p.y - p.r * 0.1;
      }
      break;
    }
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 7);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 7);
  }

  function shellAt(x, y) {
    var shs = rounds[dispRound].shells, best = -1, bd = 1e9;
    for (var i = 0; i < shs.length; i++) {
      var p = shellPos(shs[i]);
      var dx = x - p.x, dy = (y - (p.y - p.r * 0.2)) * 0.9;
      var dd = Math.sqrt(dx * dx + dy * dy);
      if (dd < p.r * 1.45 + 18 && dd < bd) { bd = dd; best = i; }
    }
    return best;
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0 || y < 230) return;
    var idx = shellAt(x, y);
    if (idx >= 0) { respond(idx); return; }
    game.fx.burst(x, y, { color: C.sand, count: 4, speed: 120 });
    game.audio.tone(320, 0.04, { wave: 'triangle', volume: 0.04 });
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
      game.draw.hand(demo.hx, demo.hy, { press: demo.press > 0, scale: 14 });
      txt(TITLE, W / 2, 86 + Math.sin(t * 3) * 4, 96, C.gold);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, Math.round(H * 0.96), 52, C.gold);
      else txt('TAP TO START', W / 2, Math.round(H * 0.96), 48, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawHud(false);
      game.draw.rect(70, 300, W - 140, 860, C.ink, 0.88);
      game.draw.rect(86, 316, W - 172, 828, C.navy, 0.95);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 400, 104, won ? C.good : C.bad);
      txt('SCORE ' + score, W / 2, 530, 66, C.white);
      txt(paired + ' / ' + rounds.length, W / 2, 630, 64, C.gold);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 730, 36, C.white);
      if (won && score > prevBest) {
        if (Math.floor(t * 3) % 2 === 0) txt('NEW RECORD', W / 2, 840, 60, C.gold);
      } else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 840, 46, C.gold);
      if (!won && paired < NEEDED) txt('あと' + (NEEDED - paired) + '組', W / 2, 950, 58, C.bad);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, 1070, 42, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, pairs: paired, rounds: rounds.length, perfect: perfects, good: goods, miss: misses, maxStreak: maxStreak };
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
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.42), 120, C.gold);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.42), 110, won ? C.good : C.bad);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
