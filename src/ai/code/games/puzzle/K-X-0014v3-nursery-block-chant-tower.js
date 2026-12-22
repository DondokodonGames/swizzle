// K-X-0014v3-nursery-block-chant-tower.js
// 保育園の積み木唱え — 先生が1小節で唱えて掲げた積み木の色の順を覚え、次の小節の拍の頭ごとに同じ順の積み木を箱から選んで落とし、塔を積み上げる。オルガンが止む小節も拍を保つ
// 操作: 下の4つのおもちゃ箱(赤=丸印/青=しま/黄=三角印/緑=アーチ形)を押すと、その積み木を塔の上へ落とす(押した瞬間で判定)。1回は2小節: 1小節目は先生が拍ごとに積み木を掲げて唱える(吹き出しに順に並ぶ。2回目からは小節の終わりで吹き出しが消える)。2小節目は自分の番で、拍の頭ごとに同じ順の積み木を落とす。拍のずれでPERFECT/GOOD(ずれた分だけ横にずれて載る)。色違い・ずれすぎ・先生の小節や休みの拍に落とす・落とし漏らしはMISSで積み木は転げ落ちる。3回目の自分の番はオルガンが止み(0.7秒前に先生が口に指を当て、しーっと鳴ってオルガンの蓋が閉じる)、4回目は拍のチューリップ灯も消える
// 終わり: 100BPM・8小節(約19秒、積み木15個)をMISS4回未満で積み終えればCLEAR(判定点+連続+静かな小節のボーナス)。MISS4回で塔が崩れてGAME OVER
// @mechanic: stack
// @theme: nursery_block_chant_tower
// 世界観: 保育園の積み木の時間に、年長の子が先生の唱えた順の色の積み木を拍に合わせて一つずつ積み、オルガンが止んで部屋が静かになっても拍を数えて背比べの印の高さまで塔を積み上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・積めた積み木の数・PERFECT/GOOD/MISS数・オルガンが止んだ間に積めた数・最大連続
// スタイル: 90s HANDHELD COLOR
// @art-direction: stone
var STYLE = { bg: ['#d2cea6', '#a6a888'], main: ['#b65a4c', '#5672a0', '#c4a23e'], accent: ['#5e8c54', '#2e3429'] };

(function (game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s HANDHELD COLOR: 日焼けした液晶の低彩度・少色。太く単純な形で密度を上げない
  var BG1 = STYLE.bg[0], BG2 = STYLE.bg[1];
  var BLOCK_COL = [STYLE.main[0], STYLE.main[1], STYLE.main[2], STYLE.accent[0]];
  var DARK = STYLE.accent[1];
  var LIGHT = '#ece6c6', WALL = '#d9d2ac', FLOOR = '#a88a5c', SKIN = '#e2bc94', HAIR = '#4c3c2c', SMOCK = '#8fa6b8', CAP = '#d8b440';
  var CHANT_PITCH = ['C5', 'E5', 'G5', 'C6'];
  var DROP_PITCH = ['C4', 'E4', 'G4', 'C5'];

  var TITLE = 'BLOCK CHANT';
  var BPM = 100;
  var SPB = 60 / BPM;          // 0.6秒
  var BAR = 4 * SPB;           // 2.4秒
  var ROUND_LEN = [3, 4, 4, 4];
  var BREAK_ROUND = 2;         // 3回目から自分の番でオルガンが止む / 4回目は拍の灯も消える
  var DARK_ROUND = 3;
  var BARS = ROUND_LEN.length * 2;
  var PERF_W = 0.05, GOOD_W = 0.11, NEAR_W = 0.22;
  var MAX_MISS = 4, HIT_STOP = 0.35, LEAD = 0.06, SHH_TELE = 0.7;
  var TIME_LIMIT = 19.8;       // 8小節 = 19.2秒。放置でも READY 0.8 + 19.8 + 余韻 1.6 = 22.2秒以内に終わる

  var LAMP_Y = Math.round(H * 0.165);
  var TEACH_X = 200, TEACH_Y = Math.round(H * 0.43);
  var BUB_Y = Math.round(H * 0.245);
  var TOWER_X = 690, FLOOR_Y = Math.round(H * 0.728);
  var BW = 116, BH = 56;
  var KID_X = 420, KID_Y = Math.round(H * 0.655);
  var BIN_Y = Math.round(H * 0.84), BIN_W = 270;

  // 伴奏(オリジナル): 先生の小節はベースだけ、自分の小節は8分のおもちゃのピアノ+ベース(止む小節は無音)
  var MEL = [
    null, ['C5', 'R', 'E5', 'R', 'G5', 'R', 'E5', 'R'],
    null, ['F5', 'E5', 'D5', 'R', 'C5', 'R', 'G4', 'R'],
    null, ['A4', 'R', 'C5', 'R', 'F5', 'R', 'C5', 'R'],
    null, ['G4', 'B4', 'D5', 'R', 'G5', 'R', 'C5', 'R']
  ];
  var ROOT = [['C3', 'G3'], ['C3', 'G3'], ['F2', 'C3'], ['G2', 'D3'], ['A2', 'E3'], ['F2', 'C3'], ['G2', 'D3'], ['C3', 'G3']];

  // ---- スプライト ----
  var PAL = { H: HAIR, S: SKIN, K: DARK, M: '#a04a40', A: '#d88a7a', P: LIGHT, L: '#6a5a4a', D: DARK, T: SMOCK, Y: CAP, B: '#5a6a7a' };
  var TEACHER = [
    '....HHHH....', '...HHHHHH...', '..HHSSSSHH..', '..HSKSSKSH..', '..HSSSSSSH..', '...SSMMSS...', '....SSSS....',
    '..AAAAAAAA..', '.AAAAAAAAAA.', 'SAAPPPPPPAAS', 'S.AAPPPPAA.S', '..AAAAAAAA..', '..AAAAAAAA..', '...LL..LL...', '..DDD..DDD..'
  ];
  var TEACHER_UP = [
    'S...HHHH...S', 'S..HHHHHH..S', 'SAHHSSSSHHAS', '.AHSKSSKSHA.', '.AHSSSSSSHA.', '..ASSMMSSA..', '..AASSSSAA..',
    '..AAAAAAAA..', '.AAAAAAAAAA.', '.AAPPPPPPAA.', '..AAPPPPAA..', '..AAAAAAAA..', '..AAAAAAAA..', '...LL..LL...', '..DDD..DDD..'
  ];
  var TEACHER_SHH = [
    '....HHHH....', '...HHHHHH...', '..HHSSSSHH..', '..HSKSSKSH..', '..HSSSSSSH..', '...SSSSSS...', '....SSSS....',
    '..AAAASAAA..', '.AAAAASAAAA.', 'SAAPPPSPPAA.', 'S.AAPPPPAA..', '..AAAAAAAA..', '..AAAAAAAA..', '...LL..LL...', '..DDD..DDD..'
  ];
  var KID = [
    '...YYYY...', '..YYYYYY..', '..HSSSSH..', '..SKSSKS..', '..SSMMSS..', '..TTTTTT..', '.TTTTTTTT.',
    '.STTTTTTS.', '..TTTTTT..', '..BB..BB..', '.DDD..DDD.'
  ];
  var KID_REACH = [
    '...YYYY..S', '..YYYYYYS.', '..HSSSSHS.', '..SKSSKS..', '..SSMMSS..', '..TTTTTT..', '.TTTTTTTT.',
    '.STTTTTT..', '..TTTTTT..', '..BB..BB..', '.DDD..DDD.'
  ];
  var KID_OOPS = [
    '...YYYY...', '..YYYYYY..', '..HSSSSH..', '..SKSSKS..', '..SSKKSS..', 'S.TTTTTT.S', '.STTTTTTS.',
    '..TTTTTT..', '..TTTTTT..', '..BB..BB..', '.DDD..DDD.'
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, rounds, chants, notes, tower, tumbles, running, songT, schedBar, bars, readyT, headN, beatPulse;
  var singT, singKind, kidT, oopsT, stopT, stopBlock, judgeW, judgeT, shhDone, collapse, binFlash;
  var score, perfects, goods, misses, placed, silentHits, combo, maxCombo, over, won, outroT, prevBest, milestone, comboMile, totalBlocks;

  var DEMO_ROUND = [[0, 2, 1]];
  var DEMO_WRONG = 2;          // デモは3つ目を緑の箱と取り違えてMISS

  function initGame(isDemo) {
    demoMode = !!isDemo;
    rounds = [];
    if (demoMode) rounds = DEMO_ROUND;
    else {
      for (var r = 0; r < ROUND_LEN.length; r++) {
        var seq = [], pool = r === 0 ? 3 : 4;
        for (var i = 0; i < ROUND_LEN[r]; i++) {
          var k = Math.floor(game.random(0, pool - 0.001));
          if (i >= 2 && seq[i - 1] === k && seq[i - 2] === k) k = (k + 1) % pool;
          seq.push(k);
        }
        rounds.push(seq);
      }
    }
    bars = rounds.length * 2;
    chants = []; notes = [];
    totalBlocks = 0;
    for (var q = 0; q < rounds.length; q++) {
      for (var j = 0; j < rounds[q].length; j++) {
        chants.push({ t: (q * 2) * BAR + j * SPB, kind: rounds[q][j], round: q, idx: j, sung: false });
        notes.push({ t: (q * 2 + 1) * BAR + j * SPB, want: rounds[q][j], round: q, idx: j, res: '' });
        totalBlocks++;
      }
    }
    tower = []; tumbles = [];
    running = demoMode; songT = 0; schedBar = 0; readyT = demoMode ? 0 : 0.8; headN = -1; beatPulse = 0;
    singT = 0; singKind = 0; kidT = 0; oopsT = 0; stopT = 0; stopBlock = null; judgeW = ''; judgeT = 0;
    shhDone = {}; collapse = false; binFlash = [0, 0, 0, 0];
    score = 0; perfects = 0; goods = 0; misses = 0; placed = 0; silentHits = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; comboMile = false;
  }

  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function isBreakBar(b) { return !demoMode && b % 2 === 1 && Math.floor(b / 2) >= BREAK_ROUND; }
  function isDarkBar(b) { return !demoMode && b % 2 === 1 && Math.floor(b / 2) >= DARK_ROUND; }

  function playBar(b) {
    if (demoMode || over || b >= bars || isBreakBar(b)) return;
    var r = ROOT[b % ROOT.length];
    var bass = [[r[0], 1], [r[1], 1], [r[0], 1], [r[1], 1]];
    var m = MEL[b % MEL.length], mel = [];
    if (m) for (var i = 0; i < 8; i++) mel.push([m[i], 0.5]);
    else mel = [['R', 4]];
    game.audio.melody(mel, { tempo: BPM, wave: 'triangle', volume: 0.045, bass: bass, bassWave: 'triangle', bassVolume: 0.1 });
  }

  // ---- 拍クロック(1本だけ)。ヒットストップ中も止めない ----
  function stepClock(dt) {
    if (!running) return;
    songT += dt;
    while (schedBar < bars && songT >= schedBar * BAR - LEAD) { playBar(schedBar); schedBar++; }
    while (songT >= (headN + 1) * SPB) {
      headN++;
      var b = Math.floor(headN / 4);
      if (!isBreakBar(b)) { beatPulse = 1; if (!over && headN < bars * 4) sfx(headN % 4 === 0 ? 880 : 660, 0.025, { wave: 'square', volume: 0.025 }); }
      else if (!isDarkBar(b)) beatPulse = 1;
    }
    for (var i = 0; i < chants.length; i++) {
      var c = chants[i];
      if (!c.sung && songT >= c.t) {
        c.sung = true;
        if (over) continue;
        singT = SPB * 0.8; singKind = c.kind;
        sfx(CHANT_PITCH[c.kind], 0.22, { wave: 'square', volume: 0.09 });
      }
    }
    // 静かな小節の予告(0.7秒前): 先生が口に指を当てて、しーっ
    for (var r = BREAK_ROUND; r < rounds.length; r++) {
      var at = (r * 2 + 1) * BAR - SHH_TELE;
      if (!demoMode && !over && !shhDone[r] && songT >= at) {
        shhDone[r] = true;
        sfx(2400, 0.45, { wave: 'sawtooth', volume: 0.02, slide: -900 });
        sfx(196, 0.12, { wave: 'square', volume: 0.05 });
      }
    }
  }

  function say(w) { judgeW = w; judgeT = 0.45; }

  function towerTop() { return FLOOR_Y - tower.length * BH; }

  function addHit(n, perfect, off) {
    n.res = 'ok'; placed++;
    sfx(165, 0.075, { wave: 'triangle', volume: 0.10, slide: -65 });
    combo++; if (combo > maxCombo) maxCombo = combo;
    if (perfect) perfects++; else goods++;
    var silent = isBreakBar(n.round * 2 + 1);
    if (silent) silentHits++;
    score += (perfect ? 100 + combo * 8 : 50 + combo * 4) + (silent ? 40 : 0);
    say(perfect ? 'PERFECT' : 'GOOD');
    var shift = perfect ? 0 : Math.max(-26, Math.min(26, off / GOOD_W * 26));
    var y = towerTop() - BH / 2;
    tower.push({ kind: n.want, x: TOWER_X + shift, fall: 0.12 });
    if (!demoMode) game.feedback.good(TOWER_X, y, { text: null, color: BLOCK_COL[n.want], count: perfect ? 12 : 7, volume: 0.25 });
    else game.fx.burst(TOWER_X, y, { color: BLOCK_COL[n.want], count: 8, speed: 220 });
    if (!demoMode && !milestone && placed >= 7) {
      milestone = true;
      game.audio.play('se_milestone', 0.4);
      game.fx.popup(placed + ' / ' + totalBlocks, W / 2, Math.round(H * 0.33), { color: LIGHT, size: 76 });
    }
    if (!demoMode && !comboMile && combo >= 6) {
      comboMile = true;
      game.fx.popup(combo + ' COMBO', W / 2, Math.round(H * 0.39), { color: CAP, size: 60 });
    }
  }

  function addMiss(n, kind) {
    misses++; combo = 0;
    if (n) n.res = 'miss';
    stopT = HIT_STOP; oopsT = 0.7;
    stopBlock = { kind: kind >= 0 ? kind : (n ? n.want : 0), x: TOWER_X, y: towerTop() - BH / 2 - 30, ghost: kind < 0 };
    say('MISS');
    sfx(150, 0.2, { wave: 'sawtooth', volume: 0.07, slide: -60 });
  }

  // ---- 箱を押して積み木を落とす(押した瞬間の時刻で判定) ----
  function drop(kind, t) {
    kidT = 0.25; binFlash[kind] = 0.25;
    sfx(DROP_PITCH[kind], 0.08, { wave: 'triangle', volume: 0.09 });
    if (!running || over) return 'none';
    if (notes.length && t < notes[0].t - SPB) return 'free';      // 最初の自分の番の前は咎めない
    var best = null, bd = 99;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.res) continue;
      var d = Math.abs(t - n.t);
      if (d < bd) { bd = d; best = n; }
    }
    if (best && bd <= GOOD_W && kind === best.want) { addHit(best, bd <= PERF_W, t - best.t); return 'ok'; }
    if (best && bd <= NEAR_W) { addMiss(best, kind); return 'miss'; }
    addMiss(null, kind);           // 先生の小節・休みの拍に落とした
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6;
    if (ok) {
      score += 300 + (MAX_MISS - 1 - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(140, 940), game.random(400, 1300), { color: BLOCK_COL[i % 4], count: 16, speed: 380 });
    } else {
      collapse = true;
      for (var j = 0; j < tower.length; j++) {
        var b = tower[j];
        tumbles.push({ kind: b.kind, x: b.x, y: FLOOR_Y - j * BH - BH / 2, vx: game.random(-260, 260), vy: game.random(-300, -60), life: 1.6 });
      }
      tower = [];
      game.audio.play('se_break', 0.5);
      game.audio.play('se_failure', 0.45);
    }
  }

  function stepTumbles(dt) {
    for (var k = tumbles.length - 1; k >= 0; k--) {
      var u = tumbles[k];
      u.vy += 1600 * dt; u.x += u.vx * dt; u.y += u.vy * dt; u.life -= dt;
      if (u.life <= 0 || u.y > H + 80) tumbles.splice(k, 1);
    }
  }

  function tickWorld(dt) {
    stepClock(dt);
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 4);
    if (judgeT > 0) judgeT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (singT > 0) singT -= dt;
    if (kidT > 0) kidT -= dt;
    for (var f = 0; f < 4; f++) if (binFlash[f] > 0) binFlash[f] -= dt;
    for (var i = 0; i < tower.length; i++) if (tower[i].fall > 0) tower[i].fall = Math.max(0, tower[i].fall - dt);
    stepTumbles(dt);
    if (!running) return;
    if (stopT > 0) {
      stopT -= dt;
      if (stopT <= 0) {
        stopT = 0;
        var sb = stopBlock;
        if (sb && !sb.ghost) tumbles.push({ kind: sb.kind, x: sb.x, y: sb.y, vx: game.random(-1, 1) < 0 ? -280 : 280, vy: -200, life: 1.4 });
        if (!demoMode) game.feedback.bad(TOWER_X, sb ? sb.y : FLOOR_Y - 200, { text: null, shake: 10 });
        else game.fx.shake(5, 0.15);
        stopBlock = null;
        if (!demoMode && misses >= MAX_MISS) finish(false);
      }
    }
    if (over) return;
    for (var j = 0; j < notes.length; j++) {
      var n = notes[j];
      if (!n.res && songT > n.t + NEAR_W) addMiss(n, -1);
    }
    if (!demoMode && songT >= bars * BAR) finish(misses < MAX_MISS);
    if (!demoMode && songT > TIME_LIMIT) finish(false);
  }

  // ---- 描画 ----
  function txt(str, x, y, sz, col, align) {
    var a = align || 'center', o = Math.max(3, Math.round(sz * 0.06));
    game.draw.text(str, x - o, y, { size: sz, color: DARK, bold: true, align: a });
    game.draw.text(str, x + o, y, { size: sz, color: DARK, bold: true, align: a });
    game.draw.text(str, x, y + o, { size: sz, color: DARK, bold: true, align: a });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: a });
  }

  // 積み木: 赤=丸印 / 青=しま / 黄=三角印 / 緑=アーチ形(色が見分けにくくても形と柄で分かる)
  function drawBlock(kind, cx, cy, s, white, alpha) {
    var w = BW * s, h = BH * s, a = alpha === undefined ? 1 : alpha;
    var col = white ? '#ffffff' : BLOCK_COL[kind], ink = white ? '#ffffff' : DARK, mark = white ? '#ffffff' : LIGHT;
    game.draw.rect(cx - w / 2 - 5 * s, cy - h / 2 - 5 * s, w + 10 * s, h + 10 * s, ink, a);
    game.draw.rect(cx - w / 2, cy - h / 2, w, h, col, a);
    if (white) return;
    game.draw.line(cx - w / 2 + 5 * s, cy - h / 2 + 5 * s, cx + w / 2 - 5 * s, cy - h / 2 + 5 * s, LIGHT, 3 * s, 0.58 * a);
    game.draw.line(cx + w / 2 - 5 * s, cy - h / 2 + 8 * s, cx + w / 2 - 5 * s, cy + h / 2, DARK, 6 * s, 0.25 * a);
    if (kind === 0) {
      game.draw.circle(cx, cy, h * 0.3, mark, a);
    } else if (kind === 1) {
      for (var i = 0; i < 3; i++) game.draw.rect(cx - w / 2, cy - h / 2 + h * (0.14 + i * 0.3), w, h * 0.13, mark, a);
    } else if (kind === 2) {
      var th = h * 0.62, top = cy - th / 2;
      for (var r = 0; r < th; r += 3 * s) {
        var hw = (r / th) * w * 0.3;
        game.draw.rect(cx - hw, top + r, hw * 2, 3 * s, mark, a);
      }
    } else {
      game.draw.rect(cx - w * 0.22, cy, w * 0.44, h / 2, BG2, a);
      game.draw.circle(cx, cy, w * 0.22, BG2, a);
    }
  }

  function drawRoom() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, BG1], [0.7, WALL], [1, BG2]]);
    // 窓と遠景(園庭の木)
    game.draw.rect(60, 270, 300, 200, DARK);
    game.draw.rect(72, 282, 276, 176, '#b8c4a8');
    game.draw.circle(160 + Math.sin(t * 0.6) * 3, 420, 56, '#7f9a72');
    game.draw.circle(270, 430, 44, '#8fa880');
    game.draw.rect(206, 282, 8, 176, DARK);
    game.draw.rect(60, 461, 300, 18, '#84674c');
    game.draw.line(83, 391, 330, 294, '#f2efce', 5, 0.48);
    game.draw.rect(0, 622, W, 14, '#b7a17b', 0.67);
    for (var panel = 0; panel < 8; panel++) game.draw.rect(panel * 144 + 20, 636, 5, 730, '#ad9578', 0.26);
    // 背比べの柱(ゴールの印)
    game.draw.rect(910, FLOOR_Y - totalBlocks * BH - 40, 70, totalBlocks * BH + 40, '#c9b88a');
    for (var m = 0; m <= totalBlocks; m++) {
      var my = FLOOR_Y - m * BH;
      game.draw.rect(910, my - 3, m % 5 === 0 ? 70 : 36, 6, DARK);
    }
    var gy = FLOOR_Y - totalBlocks * BH;
    game.draw.circle(945, gy - 34, 26 + Math.sin(t * 4) * 3, CAP);
    game.draw.circle(945, gy - 34, 12, LIGHT);
    // 床と敷物
    game.draw.rect(0, FLOOR_Y, W, 1440 - FLOOR_Y, FLOOR);
    game.draw.rect(0, FLOOR_Y, W, 10, DARK);
    game.draw.rect(TOWER_X - 150, FLOOR_Y + 14, 300, 30, '#c9805e');
  }

  function drawLamps() {
    var dark = isDarkBar(Math.floor(Math.max(0, headN) / 4)) && running;
    for (var i = 0; i < 4; i++) {
      var x = 400 + i * 130;
      var cur = running && headN >= 0 && headN < bars * 4 && headN % 4 === i;
      var lit = cur && !dark;
      game.draw.rect(x - 6, LAMP_Y, 12, 54, '#5e8c54');
      game.draw.circle(x, LAMP_Y - 4, lit ? 36 + beatPulse * 8 : 30, DARK);
      game.draw.circle(x, LAMP_Y - 4, lit ? 30 + beatPulse * 8 : 24, lit ? CAP : (dark ? '#8a8a70' : LIGHT));
      game.draw.rect(x - 24, LAMP_Y - 34, 12, 18, lit ? CAP : '#9a9878');
      game.draw.rect(x + 12, LAMP_Y - 34, 12, 18, lit ? CAP : '#9a9878');
    }
    // おもちゃのオルガン(止む小節は蓋が閉じる)
    var b = Math.floor(Math.max(0, songT) / BAR);
    var shut = running && (isBreakBar(b) || (isBreakBar(b + 1) && songT > (b + 1) * BAR - SHH_TELE));
    game.draw.rect(870, 250, 170, 110, DARK);
    game.draw.rect(880, 260, 150, 90, '#b65a4c');
    if (shut) game.draw.rect(870, 250, 170, 60, '#7a3a30');
    else for (var k = 0; k < 6; k++) game.draw.rect(888 + k * 24, 300, 18, 44, k === headN % 6 && running ? CAP : LIGHT);
  }

  function drawChant() {
    // 吹き出し: 先生の唱えた順に積み木が並ぶ。2回目からは自分の番の頭で消える(1回目は薄く残る)
    var b = Math.floor(Math.max(0, songT) / BAR), r = Math.floor(b / 2);
    if (!running || r >= rounds.length) return;
    var chanting = b % 2 === 0;
    var hint = !chanting && (r === 0 || demoMode);
    if (!chanting && !hint) {
      // 消えた後は空の枠だけ(何個並べるかは分かる)
      bubble(rounds[r].length, 0.55);
      return;
    }
    bubble(rounds[r].length, 1);
    for (var i = 0; i < chants.length; i++) {
      var c = chants[i];
      if (c.round !== r || !c.sung) continue;
      var x = 430 + c.idx * 150;
      var pop = Math.max(0, 1 - (songT - c.t) / 0.2);
      drawBlock(c.kind, x, BUB_Y, 0.9 + pop * 0.3, false, hint ? 0.4 : 1);
    }
  }

  function bubble(n, a) {
    game.draw.rect(330, BUB_Y - 76, 4 * 150 + 40, 152, DARK, a);
    game.draw.rect(340, BUB_Y - 66, 4 * 150 + 20, 132, LIGHT, a);
    for (var t = 0; t < 30; t += 3) game.draw.rect(300 + t, BUB_Y + 20 + t, 40 - t, 3, LIGHT, a);
    for (var i = 0; i < n; i++) game.draw.rect(430 + i * 150 - 58, BUB_Y + 40, 116, 8, '#b8b090', a);
  }

  function drawPeople() {
    var t = game.time.elapsed;
    var bob = beatPulse * 4 + Math.sin(t * 2) * 3;
    var b = Math.floor(Math.max(0, songT) / BAR);
    var shh = running && !demoMode && ((isBreakBar(b + 1) && songT > (b + 1) * BAR - SHH_TELE) || (isBreakBar(b) && songT - b * BAR < 0.5));
    var art = shh ? TEACHER_SHH : (singT > 0 ? TEACHER_UP : TEACHER);
    game.draw.rect(TEACH_X - 80, TEACH_Y + 104, 160, 14, DARK, 0.3);
    game.draw.sprite(art, PAL, TEACH_X, TEACH_Y - bob, 14, { anchor: 'center' });
    if (singT > 0) drawBlock(singKind, TEACH_X, TEACH_Y - 170 - bob, 0.95);
    if (shh) { game.draw.circle(TEACH_X + 110, TEACH_Y - 120, 16, LIGHT); game.draw.circle(TEACH_X + 150, TEACH_Y - 150, 10, LIGHT); }
    // 年長の子(踏み台の上で塔の上に積み木を構える)
    var kb = Math.sin(t * 2.4) * 3;
    game.draw.rect(KID_X - 70, KID_Y + 70, 140, 60, '#9a7448');
    game.draw.rect(KID_X - 70, KID_Y + 70, 140, 10, DARK);
    var kart = oopsT > 0 ? KID_OOPS : (kidT > 0 ? KID_REACH : KID);
    game.draw.sprite(kart, PAL, KID_X, KID_Y - kb, 12, { anchor: 'center' });
    var hx = TOWER_X, hy = towerTop() - BH - 70;
    if (!collapse) game.draw.line(KID_X + 50, KID_Y - 40, hx - 30, hy + 10, SKIN, 14);
    if (!collapse) game.draw.circle(hx - 30, hy + 10, 16, SKIN);
  }

  function drawTower() {
    for (var i = 0; i < tower.length; i++) {
      var b = tower[i];
      var y = FLOOR_Y - i * BH - BH / 2 - (b.fall / 0.12) * 90;
      var lean = misses >= 2 && !over ? Math.sin(game.time.elapsed * (misses >= 3 ? 14 : 5)) * i * (misses >= 3 ? 1.4 : 0.6) : 0;
      game.draw.rect(b.x - BW / 2, FLOOR_Y + 4, BW, 8, DARK, i === 0 ? 0.3 : 0);
      drawBlock(b.kind, b.x + lean, y, 1);
    }
    for (var k = 0; k < tumbles.length; k++) {
      var u = tumbles[k];
      drawBlock(u.kind, u.x, u.y, 0.9, false, Math.min(1, u.life));
    }
    if (stopT > 0 && stopBlock) {
      // ヒットストップ: 取り違え・ずれた積み木(見送った時は正しい積み木の影)を白く光らせて大きく見せる
      drawBlock(stopBlock.kind, stopBlock.x, stopBlock.y, 1.3, true);
      if (!stopBlock.ghost) drawBlock(stopBlock.kind, stopBlock.x, stopBlock.y, 1.05);
      else drawBlock(stopBlock.kind, stopBlock.x, stopBlock.y, 1.05, false, 0.45);
    }
  }

  function drawBins(gi) {
    game.draw.rect(0, 1440, W, H - 1440, '#8a7050');
    game.draw.rect(0, 1440, W, 12, DARK);
    for (var i = 0; i < 4; i++) {
      var cx = BIN_W / 2 + i * BIN_W;
      var press = binFlash[i] > 0 || gi === i;
      var dy = press ? 10 : Math.sin(game.time.elapsed * 3 + i) * 3;
      game.draw.rect(cx - 116, BIN_Y - 96 + dy, 232, 210, DARK);
      game.draw.rect(cx - 106, BIN_Y - 86 + dy, 212, 190, press ? LIGHT : '#c9a878');
      game.draw.rect(cx - 106, BIN_Y - 86 + dy, 212, 26, BLOCK_COL[i]);
      drawBlock(i, cx, BIN_Y + 20 + dy, 1.2);
    }
  }

  function drawHud(showPlay) {
    game.draw.rect(0, 0, W, 230, BG2);
    game.draw.rect(0, 222, W, 8, DARK);
    if (!showPlay) return;
    txt('SCORE ' + score, 40, 74, 46, LIGHT, 'left');
    txt('BEST ' + prevBest, 40, 128, 30, CAP, 'left');
    txt(placed + ' / ' + totalBlocks, W - 40, 74, 46, LIGHT, 'right');
    for (var m = 0; m < MAX_MISS; m++) {
      var mx = W - 60 - m * 54;
      game.draw.rect(mx - 18, 114, 36, 36, DARK);
      game.draw.rect(mx - 13, 119, 26, 26, m < MAX_MISS - misses ? CAP : '#7a3a30');
    }
    if (combo >= 3) txt(combo + ' COMBO', W / 2, 196, 34, CAP);
  }

  function drawScene(gi) {
    drawRoom();
    drawLamps();
    drawTower();
    drawPeople();
    drawChant();
    drawBins(gi);
    if (state === S.PLAYING && !over) {
      var bar = Math.floor(songT / BAR);
      var cue = bar % 2 === 0 ? '先生の積み木の順を覚える' : isDarkBar(bar) ? '拍を数えて同じ順に積む' : '拍に合わせて同じ順に積む';
      txt(cue, W / 2, H - 48, 43, LIGHT);
    }
    if (judgeT > 0) txt(judgeW, TOWER_X - 40, Math.round(H * 0.4), judgeW === 'MISS' ? 84 : 66, judgeW === 'MISS' ? '#d86a5a' : LIGHT);
  }

  // ---- ATTRACT: ゴーストが先生の唱えた順に箱を押して積む。3つ目は緑の箱と取り違えてMISS ----
  var DEMO_LEN = 2 * BAR + 0.9;
  var demo = { t: 0, i: 0, ht: 0, bin: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.i = 0; demo.ht = 0; }
    var n = notes[demo.i];
    if (n && songT >= n.t) {
      var kind = demo.i === DEMO_WRONG ? 3 : n.want;
      demo.bin = kind; demo.ht = 0.22;
      drop(kind, songT);
      demo.i++;
    } else if (n && songT >= n.t - 0.5) demo.bin = n.want;
    if (demo.ht > 0) demo.ht -= dt;
    tickWorld(dt);
  }

  game.onPress(function (x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (y < 1440) { game.audio.tone(200, 0.03, { wave: 'square', volume: 0.03 }); return; }
    var k = Math.max(0, Math.min(3, Math.floor(x / BIN_W)));
    var r = drop(k, songT);
    if (r === 'free') game.fx.burst(BIN_W / 2 + k * BIN_W, BIN_Y - 60, { color: BLOCK_COL[k], count: 4, speed: 120 });
  });
  game.onTap(function () {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(demo.ht > 0 ? demo.bin : -1);
      drawHud(false);
      var hx = BIN_W / 2 + demo.bin * BIN_W + 30;
      game.draw.hand(hx, BIN_Y + (demo.ht > 0 ? 0 : -30 + Math.sin(t * 4) * 6), { press: demo.ht > 0, scale: 16 });
      txt(TITLE, W / 2, 96 + Math.sin(t * 3) * 5, 92, LIGHT);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 180, 38, CAP);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H - 40, 46, CAP);
      else txt('TAP TO START', W / 2, H - 40, 42, LIGHT);
      return;
    }

    if (state === S.RESULT) {
      stepTumbles(dt);
      drawScene(-1);
      drawHud(false);
      game.draw.rect(70, 280, W - 140, 960, DARK, 0.94);
      game.draw.rect(84, 294, W - 168, 932, '#4a5440');
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 420, 100, won ? CAP : '#d86a5a');
      txt('SCORE ' + score, W / 2, 540, 62, LIGHT);
      txt(placed + ' / ' + totalBlocks, W / 2, 640, 56, CAP);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, 740, 36, LIGHT);
      game.draw.rect(W / 2 - 150, 800, 100, 80, DARK);
      game.draw.rect(W / 2 - 140, 810, 80, 40, '#7a3a30');
      txt('× ' + silentHits, W / 2 - 20, 860, 48, LIGHT, 'left');
      txt(maxCombo + ' COMBO', W / 2, 960, 42, CAP);
      if (won && score > prevBest) { if (Math.floor(t * 6) % 2) txt('NEW RECORD', W / 2, 1060, 64, CAP); }
      else txt('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, 1060, 46, CAP);
      if (!won) txt('あと' + Math.max(1, totalBlocks - placed) + '個', W / 2, 1160, 52, LIGHT);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H - 40, 40, LIGHT);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, placed: placed, total: totalBlocks, perfect: perfects, good: goods, misses: misses, silentPlaced: silentHits, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      tickWorld(dt);
      if (readyT <= 0) { running = true; songT = 0; headN = -1; schedBar = 0; game.audio.play('se_tap', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene(-1);
    drawHud(true);
    if (readyT > 0) txt(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, Math.round(H * 0.36), 120, CAP);
    if (over) txt(won ? 'FINISH' : 'GAME OVER', W / 2, Math.round(H * 0.36), 104, won ? CAP : '#d86a5a');
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
