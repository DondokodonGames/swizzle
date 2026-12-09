// J-Switch-0018v2-sock-line-rival.js
// 靴下そろえ対決 — 物干し綱にずらりと吊られた裏返しの靴下を2つずつめくり、同じ柄の左右を、物干し竿でめくる先輩ひつじと番を替わりながら取り合う
// 操作: 自分の番に靴下をタップしてめくる。2つが同じ柄なら自分の籠に入り続けてめくれる。違えば先輩の番。1枚ごとに持ち時間あり。最初に全部の柄を一瞬だけ見せる。左右(つま先の向き)が逆の2つが組(社内メモ。画面には出さない)
// 終わり: 6組を取り切るか時間切れで決着。先輩より多く組にできればCLEAR、同数以下ならGAME OVER
// @mechanic: pair_match
// @theme: sock_factory_line_rival
// 世界観: 夜明け前の靴下工場の仕上げ場で、新米の仕上げ係が、物干し綱に裏返しで吊るされた片方ずつの靴下を、居眠りがちな先輩ひつじと番を替わりながらめくり合い、同じ柄の左右を先輩より多く組にして自分の籠へ入れる
// 残るもの: 正誤(CLEAR/GAME OVER) + 自分と先輩の組数・最長の連続組・めくった回数
// スタイル: 8bit HOME
// @art-direction: fabric

(function (game) {
  var STYLE = { bg: ['#0c1c5c', '#000000'], main: ['#fcfcfc', '#d82800', '#3cbcfc'], accent: ['#fcb800', '#58d854'] };
  var W = game.canvas.width;
  var H = game.canvas.height;
  var WHITE = STYLE.main[0], RED = STYLE.main[1], SKY = STYLE.main[2];
  var YEL = STYLE.accent[0], GRN = STYLE.accent[1];
  var NAVY = STYLE.bg[0], BLACK = STYLE.bg[1];
  var GREY = '#7c7c7c', DGREY = '#3c3c3c', SKIN = '#fcbcb0', WOOD = '#ac7c00';

  var GAME_TITLE = 'SOCK DUEL';
  var TIME_LIMIT = 20;
  var NEEDED = 6;            // 綱に吊るされた組の数
  var INTRO_T = 2.6;         // 柄の下見 1.8秒 → 裏返し → READY?/GO! 0.8秒
  var COUNT_T = 0.8;
  var TURN_MAX = 3.0;        // 1枚めくるまでの持ち時間(取られた組が増えるほど短く)
  var TURN_MIN = 1.9;
  var AIM_T = 0.5;           // 先輩が竿を向けてからめくるまで(予告)
  var SHOW_T = 0.55;
  var HIT_T = 0.35;
  var MATCH_T = 0.32;
  var MEM_SIZE = 3;          // 先輩は直近3枚しか覚えていない
  var PX = 11;
  var SH = 13 * PX;
  var COL_X = [115, 285, 455, 625, 795, 965];
  var LINE_Y = [560, 1010];
  var SAG = 44;
  var KID = { x: 200, y: 1630 };
  var SHEEP = { x: 905, y: 345 };
  var P_BASKET = { x: 470, y: 1690 };
  var R_BASKET = { x: 660, y: 400 };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  // ── ドット絵 ──
  var MASK = [
    '..cccccc....',
    '..cccccc....',
    '..######....',
    '..######....',
    '..######....',
    '..######....',
    '..######....',
    '..#######...',
    '.h########..',
    'hh#########.',
    'hh########tt',
    'hh########tt',
    '.h#######tt.',
  ];
  var PATS = [
    { cuff: 'R', f: function (x, y) { return (y >> 1) % 2 ? 'R' : 'W'; } },
    { cuff: 'W', f: function (x, y) { return (x % 3 === 1 && y % 3 === 1) ? 'W' : 'B'; } },
    { cuff: 'G', f: function (x, y) { return ((x >> 1) + (y >> 1)) % 2 ? 'Y' : 'G'; } },
    { cuff: 'Y', f: function (x, y) { return ((y + Math.abs((x % 4) - 2)) % 4 === 0) ? 'W' : 'G'; } },
    { cuff: 'B', f: function (x, y) { return x % 2 ? 'B' : 'W'; } },
    { cuff: 'W', f: function (x, y) { return ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) ? 'Y' : 'R'; } },
  ];
  var PAL = { W: WHITE, R: RED, B: SKY, Y: YEL, G: GRN, K: BLACK, g: GREY, d: DGREY };

  function paint(fn) {
    var rows = [];
    for (var y = 0; y < MASK.length; y++) {
      var s = '';
      for (var x = 0; x < MASK[y].length; x++) s += MASK[y].charAt(x) === '.' ? '.' : fn(MASK[y].charAt(x), x, y);
      rows.push(s);
    }
    return rows;
  }
  function thin(rows) {
    var out = [];
    for (var i = 0; i < rows.length; i++) out.push(rows[i].charAt(3) + rows[i].charAt(5) + rows[i].charAt(7) + rows[i].charAt(9));
    return out;
  }
  var FACE_ART = [], FACE_THIN = [];
  PATS.forEach(function (p) {
    var art = paint(function (m, x, y) { return m === '#' ? p.f(x, y) : p.cuff; });
    FACE_ART.push(art);
    FACE_THIN.push(thin(art));
  });
  // 裏返し(縫い目の見える灰色)
  var BACK_ART = paint(function (m, x, y) {
    if (m === 'c') return y === 1 ? 'd' : 'g';
    if (m === 'h' || m === 't') return 'd';
    return ((x * 7 + y * 3) % 11 === 0) ? 'd' : 'g';
  });
  var BACK_THIN = thin(BACK_ART);

  var SHEEP_A = [
    '....wwwww...',
    '..wwwwwwwww.',
    '.wwwwwwwwwww',
    'kkkwwwwwwwww',
    'kekkwwwwwwww',
    'kkkkwwwwwwww',
    '.kkwwwwwwww.',
    '..wwwwwwwww.',
    '...k.k..k.k.',
    '...k.k..k.k.',
  ];
  var SHEEP_B = SHEEP_A.slice(0, 8).concat(['..k..k.k..k.', '..k...k....k']);
  var SHEEP_Z = SHEEP_A.slice(0, 4).concat(['kkkkwwwwwwww']).concat(SHEEP_A.slice(5));
  var SHEEP_PAL = { w: WHITE, k: DGREY, e: WHITE };
  var ZZ = ['kkk', '..k', '.k.', 'kkk'];

  var KID_A = [
    '...RRRR...',
    '..RRRRRRR.',
    '..ssssss..',
    '..sKssKs..',
    '..ssssss..',
    '...ssss...',
    '.BBBBBBBB.',
    'sBBBBBBBBs',
    's.BBBBBB.s',
    '..BBBBBB..',
    '..BB..BB..',
    '..KK..KK..',
  ];
  var KID_B = [
    '...RRRR...',
    '..RRRRRRR.',
    's.ssssss.s',
    's.sKssKs.s',
    's.ssssss.s',
    'sB.ssss.Bs',
    '.BBBBBBBB.',
    '..BBBBBB..',
    '..BBBBBB..',
    '..BBBBBB..',
    '..BB..BB..',
    '..KK..KK..',
  ];
  var KID_PAL = { R: RED, s: SKIN, K: BLACK, B: SKY };
  var BASKET = [
    'dYdYdYdYdYdYdY',
    'YdYdYdYdYdYdYd',
    '.dYdYdYdYdYdY.',
    '.YdYdYdYdYdYd.',
    '..dYdYdYdYdY..',
  ];
  var BASKET_PAL = { Y: YEL, d: WOOD };

  // ── 状態 ──
  var socks, open, mem, flyers, phase, introT, introFlip, hitT, judgeT, judgeKind, turnT, aim, planned;
  var pPairs, rPairs, pList, rList, streak, bestStreak, flips, score, timeLeft, ended, endWait, won;
  var comboShown, halfShown, tense, rivalMood, kidMood, tickT, bestAtStart, recordShown, cheerT;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(game.random(0, i + 0.999));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function initGame(demoBoard) {
    var faces, firstSide = {};
    if (demoBoard) {
      faces = [0, 1, 0, 2, 3, 1, 4, 5, 2, 3, 4, 5];
      for (var d = 0; d < NEEDED; d++) firstSide[d] = d % 2 ? -1 : 1;
    } else {
      faces = [];
      for (var p = 0; p < NEEDED; p++) { faces.push(p, p); firstSide[p] = game.random(0, 1) < 0.5 ? 1 : -1; }
      shuffle(faces);
    }
    var seen = {};
    socks = [];
    for (var i = 0; i < faces.length; i++) {
      var f = faces[i];
      var side = seen[f] ? -firstSide[f] : firstSide[f];   // 組の2つは必ずつま先の向きが逆(左右)
      seen[f] = true;
      socks.push({ p: f, side: side, row: i < 6 ? 0 : 1, col: i % 6, up: true, owner: 0, flipT: 0, ph: i * 0.7 });
    }
    open = []; mem = []; flyers = [];
    phase = 'intro'; introT = INTRO_T; introFlip = false;
    hitT = 0; judgeT = 0; judgeKind = ''; turnT = TURN_MAX; aim = null; planned = -1;
    pPairs = 0; rPairs = 0; pList = []; rList = []; streak = 0; bestStreak = 0; flips = 0; score = 0;
    timeLeft = TIME_LIMIT; ended = false; endWait = 0; won = false;
    comboShown = false; halfShown = false; tense = false; rivalMood = 0; kidMood = 0; tickT = 0;
    bestAtStart = game.best || 0; recordShown = false; cheerT = 0;
  }

  function lineY(row, x) { return LINE_Y[row] + SAG * Math.sin(Math.PI * x / W); }
  function sockPos(i) {
    var s = socks[i];
    var x = COL_X[s.col] + Math.sin(game.time.elapsed * 1.6 + s.ph) * 4;
    return { x: x, y: lineY(s.row, COL_X[s.col]) + 4 };
  }
  function sockAt(x, y) {
    for (var i = 0; i < socks.length; i++) {
      if (socks[i].owner) continue;
      var p = sockPos(i);
      if (x > p.x - 82 && x < p.x + 82 && y > p.y - 24 && y < p.y + SH + 20) return i;
    }
    return -1;
  }
  function isHidden(i) { return i >= 0 && !socks[i].owner && !socks[i].up; }
  function turnMax() { return TURN_MAX - (TURN_MAX - TURN_MIN) * ((pPairs + rPairs) / NEEDED); }

  // ── 先輩ひつじの記憶(直近3枚だけ) ──
  function remember(i) {
    var k = mem.indexOf(i);
    if (k >= 0) mem.splice(k, 1);
    mem.push(i);
    while (mem.length > MEM_SIZE) mem.shift();
  }
  function forget(i) {
    var k = mem.indexOf(i);
    if (k >= 0) mem.splice(k, 1);
  }

  function reveal(i, demo, byRival) {
    var s = socks[i];
    s.up = true;
    s.flipT = 0.16;
    open.push(i);
    remember(i);
    if (!byRival) flips++;
    if (!demo) {
      if (byRival) game.audio.tone(330, 0.07, { wave: 'square', volume: 0.06 });
      else game.audio.play('se_tap', 0.4);
    }
    if (open.length === 2) {
      var a = socks[open[0]], b = socks[open[1]];
      if (a.p === b.p) { judgeKind = byRival ? 'rmatch' : 'match'; judgeT = MATCH_T; }
      else if (byRival) { judgeKind = 'rmiss'; judgeT = SHOW_T; }
      else { judgeKind = 'miss'; hitT = HIT_T; }   // hit-stop: 止めて2つを白く光らせ大きく見せる
    }
  }

  function afterHit(demo) {
    var pa = sockPos(open[0]), pb = sockPos(open[1]);
    game.feedback.bad((pa.x + pb.x) / 2, Math.min(pa.y, pb.y) + SH / 2, { text: 'MISS', volume: demo ? 0 : undefined, shake: 8 });
    judgeT = SHOW_T;
    kidMood = -0.8;
    streak = 0;
  }

  function closeOpen() {
    for (var q = 0; q < open.length; q++) { socks[open[q]].up = false; socks[open[q]].flipT = 0.16; }
    open = [];
  }

  function resolveJudge(demo) {
    var k = judgeKind;
    judgeKind = '';
    if (k === 'match' || k === 'rmatch') {
      var mine = k === 'match';
      var mid = sockPos(open[0]);
      for (var j = 0; j < 2; j++) {
        var i = open[j], s = socks[i], p = sockPos(i);
        s.owner = mine ? 1 : 2;
        forget(i);
        var dst = mine ? P_BASKET : R_BASKET;
        flyers.push({ p: s.p, side: s.side, x0: p.x, y0: p.y + SH / 2, x1: dst.x + (j ? 34 : -34), y1: dst.y - 50, t: 0 });
      }
      var pat = socks[open[0]].p;
      open = [];
      if (mine) {
        pPairs++; pList.push(pat);
        streak++; bestStreak = Math.max(bestStreak, streak);
        var pts = 100 * streak;
        score += pts;
        kidMood = 0.9;
        game.feedback.good(mid.x, mid.y + SH / 2, { text: streak > 1 ? 'x' + streak : 'NICE', color: GRN, count: 18, volume: demo ? 0 : undefined });
        game.fx.popup('+' + pts, mid.x, mid.y - 30, { color: YEL, size: 52 });
        if (!demo && streak >= 2 && !comboShown) {
          comboShown = true;
          game.fx.popup(streak + ' COMBO', W / 2, H * 0.27, { color: YEL, size: 72 });
          game.audio.play('se_milestone', 0.55);
        } else if (!demo && pPairs === 3 && !halfShown) {
          halfShown = true;
          game.fx.popup('3 / ' + NEEDED, W / 2, H * 0.27, { color: SKY, size: 72 });
          game.audio.play('se_milestone', 0.5);
        }
      } else {
        rPairs++; rList.push(pat);
        rivalMood = 0.9;
        game.fx.burst(mid.x, mid.y + SH / 2, { color: WHITE, count: 10, speed: 260 });
        if (!demo) game.audio.tone(196, 0.2, { wave: 'square', volume: 0.07, slide: -60 });
      }
      if (pPairs + rPairs >= NEEDED) { finish(demo, false); return; }
      if (mine) turnT = turnMax();
      else rivalNext(demo);
      return;
    }
    closeOpen();
    if (k === 'miss') startRival(demo);
    else {
      phase = 'player';
      turnT = turnMax();
      rivalMood = -0.8;
      if (!demo) game.audio.tone(523, 0.06, { wave: 'square', volume: 0.05 });
    }
  }

  // ── 先輩の番: 覚えている組 → 覚えていない左端から ──
  function rivalFirst() {
    planned = -1;
    for (var a = 0; a < mem.length; a++) {
      for (var b = a + 1; b < mem.length; b++) {
        if (isHidden(mem[a]) && isHidden(mem[b]) && socks[mem[a]].p === socks[mem[b]].p) { planned = mem[b]; return mem[a]; }
      }
    }
    for (var i = 0; i < socks.length; i++) if (isHidden(i) && mem.indexOf(i) < 0) return i;
    for (var j = 0; j < socks.length; j++) if (isHidden(j)) return j;
    return -1;
  }
  function rivalSecond(first) {
    if (planned >= 0 && isHidden(planned)) return planned;
    for (var m = 0; m < mem.length; m++) {
      if (mem[m] !== first && isHidden(mem[m]) && socks[mem[m]].p === socks[first].p) return mem[m];
    }
    for (var i = 0; i < socks.length; i++) if (isHidden(i) && mem.indexOf(i) < 0) return i;
    for (var j = 0; j < socks.length; j++) if (isHidden(j)) return j;
    return -1;
  }
  function startRival(demo) {
    phase = 'rival';
    rivalNext(demo);
  }
  function rivalNext(demo) {
    var i = rivalFirst();
    if (i < 0) { phase = 'player'; turnT = turnMax(); return; }
    aim = { idx: i, t: AIM_T };
    if (!demo) game.audio.tone(880, 0.05, { wave: 'square', volume: 0.05 });
  }
  function rivalStep(dt, demo) {
    if (!aim) return;
    aim.t -= dt;
    if (aim.t > 0) return;
    var idx = aim.idx;
    aim = null;
    if (!isHidden(idx)) {
      if (open.length === 0) { rivalNext(demo); return; }
      var alt = rivalSecond(open[0]);
      if (alt >= 0) aim = { idx: alt, t: AIM_T };
      return;
    }
    reveal(idx, demo, true);
    if (open.length === 1) {
      var j = rivalSecond(idx);
      if (j >= 0) {
        aim = { idx: j, t: AIM_T };
        if (!demo) game.audio.tone(880, 0.05, { wave: 'square', volume: 0.05 });
      }
    }
  }

  function playerFlip(i, demo) {
    if (phase !== 'player' || ended || hitT > 0 || judgeT > 0 || open.length >= 2) return false;
    if (!isHidden(i)) return false;
    reveal(i, demo, false);
    turnT = turnMax();
    return true;
  }

  function playerTimeout(demo) {
    closeOpen();
    streak = 0;
    kidMood = -0.8;
    game.feedback.bad(KID.x, KID.y - 120, { text: 'MISS', volume: demo ? 0 : undefined });
    startRival(demo);
  }

  function finish(demo, timeUp) {
    if (ended) return;
    ended = true;
    phase = 'end';
    aim = null;
    won = pPairs > rPairs;
    endWait = 1.6;
    if (demo) return;
    game.fx.popup(timeUp ? 'TIME UP' : 'FINISH', W / 2, H * 0.45, { color: YEL, size: 90 });
    if (won) score += Math.round(timeLeft * 10) + (pPairs - rPairs) * 50;
    game.audio.stopBgm();
    game.audio.play(won ? 'se_success' : 'se_failure', 0.6);
    if (won) { kidMood = 1.5; game.fx.burst(KID.x, KID.y - 60, { color: YEL, count: 30, speed: 520 }); }
    else { rivalMood = 1.5; kidMood = -1.5; }
  }

  function stepPlay(dt, demo) {
    for (var i = 0; i < socks.length; i++) if (socks[i].flipT > 0) socks[i].flipT = Math.max(0, socks[i].flipT - dt);
    for (var f = flyers.length - 1; f >= 0; f--) {
      flyers[f].t += dt * 2;
      if (flyers[f].t >= 1) { if (!demo) game.audio.play('se_coin', 0.3); flyers.splice(f, 1); }
    }
    kidMood = kidMood > 0 ? Math.max(0, kidMood - dt) : Math.min(0, kidMood + dt);
    rivalMood = rivalMood > 0 ? Math.max(0, rivalMood - dt) : Math.min(0, rivalMood + dt);
    if (ended) return;
    if (introT > 0) {
      introT -= dt;
      if (!introFlip && introT <= COUNT_T) {
        introFlip = true;
        for (var k = 0; k < socks.length; k++) { socks[k].up = false; socks[k].flipT = 0.16; }
        if (!demo) game.audio.tone(392, 0.08, { wave: 'square', volume: 0.06 });
      }
      if (introT <= 0) {
        introT = 0;
        phase = 'player';
        turnT = turnMax();
        if (!demo) game.audio.play('se_jump', 0.35);
      }
      return;
    }
    if (hitT > 0) {
      hitT -= dt;
      if (hitT <= 0) afterHit(demo);
      return;
    }
    if (!demo) {
      timeLeft -= dt;
      if (!tense && timeLeft < 5) { tense = true; startBgm(true); }
      if (timeLeft <= 0) { timeLeft = 0; finish(demo, true); return; }
    }
    if (judgeT > 0) {
      judgeT -= dt;
      if (judgeT <= 0) resolveJudge(demo);
      return;
    }
    if (phase === 'player') {
      if (open.length < 2) {
        turnT -= dt;
        if (!demo && turnT < 0.7) {
          tickT -= dt;
          if (tickT <= 0) { tickT = 0.22; game.audio.tone(1046, 0.03, { wave: 'square', volume: 0.05 }); }
        }
        if (turnT <= 0) playerTimeout(demo);
      }
    } else if (phase === 'rival') {
      rivalStep(dt, demo);
    }
  }

  // ── 描画 ──
  function txt(s, x, y, size, color, align) {
    game.draw.text(s, x + 4, y + 4, { size: size, color: BLACK, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: size, color: color, bold: true, align: align || 'center' });
  }
  function frame(x, y, w, h, col, th, alpha) {
    game.draw.rect(x, y, w, th, col, alpha);
    game.draw.rect(x, y + h - th, w, th, col, alpha);
    game.draw.rect(x, y + th, th, h - th * 2, col, alpha);
    game.draw.rect(x + w - th, y + th, th, h - th * 2, col, alpha);
  }

  function drawBg() {
    var t = game.time.elapsed;
    if (game.draw.hasImage && game.draw.hasImage('scene')) {
      game.draw.image('scene', 0, 0, W, H);
    } else {
      game.draw.gradient(0, H, [[0, NAVY], [0.55, '#081448'], [1, BLACK]]);
      // タイル反復のレンガ壁
      for (var by = 240; by < 1400; by += 48) {
        var off = (Math.round(by / 48) % 2) * 48;
        for (var bx = -48; bx < W; bx += 96) game.draw.rect(bx + off, by, 88, 40, '#102070', 0.5);
      }
      // 高窓の夜明け
      for (var wi = 0; wi < 3; wi++) {
        var wx = 40 + wi * 230;
        game.draw.rect(wx, 250, 190, 130, BLACK);
        game.draw.rect(wx + 8, 258, 174, 114, YEL, 0.16 + 0.05 * Math.sin(t * 0.8 + wi));
        game.draw.rect(wx + 91, 258, 8, 114, BLACK);
        game.draw.rect(wx + 8, 312, 174, 8, BLACK);
      }
    }
    // 床とベルト(一方向スクロール)
    game.draw.rect(0, 1400, W, H - 1400, '#081040');
    game.draw.rect(0, 1400, W, 40, DGREY);
    var off2 = (t * 120) % 64;
    for (var cx = -64; cx < W + 64; cx += 64) game.draw.rect(cx + off2, 1408, 32, 24, GREY);
    for (var fx = 0; fx < W; fx += 64) game.draw.rect(fx + ((fx / 64) % 2) * 32, 1800, 32, 32, NAVY, 0.6);
  }

  function drawLines() {
    for (var r = 0; r < 2; r++) {
      game.draw.rect(0, LINE_Y[r] - 40, 24, 90, WOOD);
      game.draw.rect(W - 24, LINE_Y[r] - 40, 24, 90, WOOD);
      for (var x = 0; x < W; x += 12) game.draw.rect(x, Math.round(lineY(r, x) / 4) * 4, 12, 6, '#bcbcbc');
    }
  }

  function drawSock(i) {
    var s = socks[i];
    if (s.owner) return;
    var t = game.time.elapsed;
    var pos = sockPos(i);
    var inOpen = open.indexOf(i) >= 0;
    var flash = hitT > 0 && inOpen;
    var good = judgeT > 0 && (judgeKind === 'match' || judgeKind === 'rmatch') && inOpen;
    var px = flash ? PX * 1.2 : PX;
    var cy = pos.y + SH / 2;
    var art = s.flipT > 0 ? (s.up ? FACE_THIN[s.p] : BACK_THIN) : (s.up ? FACE_ART[s.p] : BACK_ART);
    game.draw.sprite(art, PAL, pos.x, cy, px, { anchor: 'center', flipX: s.side < 0 });
    if (s.flipT > 0) game.draw.rect(pos.x - 24, pos.y, 48, SH, WHITE, 0.5);
    if (flash) game.draw.rect(pos.x - 6.6 * px, cy - 6.5 * px, 13.2 * px, 13 * px, WHITE, Math.floor(t * 20) % 2 ? 0.65 : 0.25);
    if (good) frame(pos.x - 84, pos.y - 14, 168, SH + 26, YEL, 8);
    if (aim && aim.idx === i && Math.floor(t * 12) % 2 === 0) frame(pos.x - 84, pos.y - 14, 168, SH + 26, RED, 10);
    if (phase === 'player' && !ended && !s.up && open.length < 2 && judgeT <= 0 && hitT <= 0) {
      frame(pos.x - 78, pos.y - 8, 156, SH + 14, WHITE, 4, 0.18 + 0.14 * Math.sin(t * 6 + i));
    }
    // 洗濯ばさみ
    var pinX = pos.x - s.side * PX;
    game.draw.rect(pinX - 9, pos.y - 20, 18, 30, YEL);
    game.draw.rect(pinX - 2, pos.y - 20, 4, 30, WOOD);
  }

  function drawFlyers() {
    for (var f = 0; f < flyers.length; f++) {
      var F = flyers[f];
      var k = F.t;
      var x = F.x0 + (F.x1 - F.x0) * k;
      var y = F.y0 + (F.y1 - F.y0) * k - Math.sin(k * Math.PI) * 160;
      game.draw.sprite(FACE_ART[F.p], PAL, x, y, PX * (1 - k * 0.55), { anchor: 'center', flipX: F.side < 0 });
    }
  }

  function drawBasket(b, list) {
    for (var k = 0; k < list.length; k++) {
      var sx = b.x - 50 + (k % 3) * 50, sy = b.y - 40 - Math.floor(k / 3) * 34;
      game.draw.sprite(FACE_ART[list[k]], PAL, sx - 8, sy, 4, { anchor: 'center' });
      game.draw.sprite(FACE_ART[list[k]], PAL, sx + 8, sy, 4, { anchor: 'center', flipX: true });
    }
    game.draw.sprite(BASKET, BASKET_PAL, b.x, b.y, 10, { anchor: 'center' });
  }

  function drawRival() {
    var t = game.time.elapsed;
    var turn = phase === 'rival' && !ended;
    game.draw.rect(780, 400, 250, 26, WOOD);
    game.draw.rect(800, 426, 20, 40, WOOD);
    game.draw.rect(990, 426, 20, 40, WOOD);
    if (turn) frame(770, 240, 270, 236, YEL, 6, Math.floor(t * 4) % 2 ? 0.9 : 0.5);
    var dozing = !turn && rivalMood <= 0 && Math.floor(t * 0.7) % 3 === 0;
    var art = (rivalMood < 0 || dozing) ? SHEEP_Z : (Math.floor(t * 4) % 2 ? SHEEP_A : SHEEP_B);
    var hop = rivalMood > 0 ? -Math.abs(Math.sin(t * 12)) * 30 : Math.sin(t * 2) * 4;
    var shakeX = rivalMood < 0 ? Math.sin(t * 30) * 5 : 0;
    game.draw.sprite(art, SHEEP_PAL, SHEEP.x + shakeX, SHEEP.y + hop, 10, { anchor: 'center' });
    if (dozing || rivalMood < 0) {
      game.draw.sprite(ZZ, { k: WHITE }, SHEEP.x + 70, SHEEP.y - 80 - (t * 20) % 30, 6, { anchor: 'center' });
    }
    // 物干し竿(めくる先を予告)
    if (aim) {
      var tp = sockPos(aim.idx);
      var k = Math.min(1, 1 - aim.t / AIM_T + 0.25);
      var hx = SHEEP.x - 60, hy = SHEEP.y + 10;
      var ex = hx + (tp.x - hx) * k, ey = hy + (tp.y + 30 - hy) * k;
      game.draw.line(hx, hy, ex, ey, WOOD, 12);
      game.draw.line(hx, hy, ex, ey, YEL, 5);
      game.draw.circle(ex, ey, 12, RED);
    }
    // 先輩の覚えている柄(吹き出し)
    if (mem.length && !ended) {
      var bx = SHEEP.x - 120, by = 280;
      game.draw.circle(SHEEP.x - 40, 320, 8, WHITE, 0.8);
      game.draw.rect(bx - 90, by - 34, 180, 68, WHITE, 0.85);
      for (var m = 0; m < mem.length; m++) {
        game.draw.sprite(FACE_ART[socks[mem[m]].p], PAL, bx - 55 + m * 55, by, 4, { anchor: 'center' });
      }
    }
  }

  function drawKid() {
    var t = game.time.elapsed;
    var turn = phase === 'player' && !ended;
    if (turn) frame(KID.x - 120, KID.y - 120, 240, 270, YEL, 6, Math.floor(t * 4) % 2 ? 0.9 : 0.5);
    var art = kidMood > 0 ? KID_B : KID_A;
    var hop = kidMood > 0 ? -Math.abs(Math.sin(t * 12)) * 30 : Math.sin(t * 3) * 3;
    var shakeX = kidMood < 0 ? Math.sin(t * 40) * 6 : 0;
    game.draw.sprite(art, KID_PAL, KID.x + shakeX, KID.y + hop, 11, { anchor: 'center' });
    if (turn && introT <= 0 && open.length < 2) {
      var f = Math.max(0, turnT / turnMax());
      var warn = turnT < 0.7;
      game.draw.rect(KID.x - 110, KID.y + 104, 220, 24, BLACK);
      game.draw.rect(KID.x - 106, KID.y + 108, 212 * f, 16, warn && Math.floor(t * 8) % 2 ? RED : GRN);
    }
  }

  function drawHud() {
    var t = game.time.elapsed;
    game.draw.rect(0, 0, W, 226, BLACK, 0.6);
    game.draw.sprite(KID_A, KID_PAL, 70, 110, 6, { anchor: 'center' });
    txt(String(pPairs), 130, 140, 84, GRN, 'left');
    game.draw.sprite(SHEEP_A, SHEEP_PAL, W - 75, 110, 6, { anchor: 'center' });
    txt(String(rPairs), W - 140, 140, 84, WHITE, 'right');
    txt('SCORE ' + score, W / 2, 74, 34, YEL);
    // 組の取り合いメーター(左=自分 / 右=先輩)
    for (var k = 0; k < NEEDED; k++) {
      var col = k < pPairs ? GRN : (k >= NEEDED - rPairs ? WHITE : DGREY);
      game.draw.rect(330 + k * 72, 104, 60, 26, col);
    }
    var low = timeLeft < 5 && Math.floor(t * 6) % 2 === 0;
    game.draw.rect(300, 150, 480, 28, DGREY);
    game.draw.rect(304, 154, 472 * Math.max(0, timeLeft / TIME_LIMIT), 20, low ? RED : SKY);
    if (phase === 'intro' && introT > COUNT_T) {
      var pf = (introT - COUNT_T) / (INTRO_T - COUNT_T);
      game.draw.rect(W / 2 - 200, 196, 400 * Math.min(1, pf), 14, YEL);
    }
  }

  function drawScene() {
    drawBg();
    drawLines();
    for (var i = 0; i < socks.length; i++) drawSock(i);
    drawBasket(R_BASKET, rList);
    drawRival();
    drawBasket(P_BASKET, pList);
    drawKid();
    drawFlyers();
  }

  // ── ATTRACT ゴースト実演: 自分のはずれ → 先輩が覚えていた組を取る → 先輩のはずれ → 覚えていた組を取る ──
  var demo = { t: 0, gx: W / 2, gy: 1300, press: 0, queue: [], wait: 0, doneT: 0, cycT: 0, restart: false };
  function demoReset() {
    initGame(true);
    introT = 1.4;
    demo.queue = [0, 1, 1, 5];
    demo.wait = 0.35;
    demo.doneT = 0;
    demo.cycT = 0;
  }
  function stepDemo(dt) {
    demo.t += dt;
    demo.cycT += dt;
    if (demo.t <= dt || demo.restart || demo.cycT > 14) { demo.restart = false; demoReset(); }
    stepPlay(dt, true);
    if (demo.press > 0) demo.press -= dt;
    var tx = KID.x + 150, ty = KID.y - 90;
    if (phase === 'player' && demo.queue.length && hitT <= 0 && judgeT <= 0 && introT <= 0) {
      var tp = sockPos(demo.queue[0]);
      tx = tp.x; ty = tp.y + SH / 2;
      demo.wait -= dt;
      var near = Math.abs(demo.gx - tx) < 30 && Math.abs(demo.gy - ty) < 30;
      if (demo.wait <= 0 && near) {
        playerFlip(demo.queue.shift(), true);
        demo.press = 0.18;
        demo.wait = 0.35;
      }
    }
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 10);
    demo.gy += (ty - demo.gy) * Math.min(1, dt * 10);
    if (!demo.queue.length && open.length === 0 && judgeT <= 0) {
      demo.doneT += dt;
      if (demo.doneT > 0.9) demo.restart = true;
    }
  }

  function startBgm(fast) {
    game.audio.melody(
      [['G4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5], ['C5', 0.5], ['E5', 0.5], ['D5', 1],
       ['B4', 0.5], ['G4', 0.5], ['A4', 0.5], ['C5', 0.5], ['B4', 0.5], ['D5', 0.5], ['G5', 1]],
      { tempo: fast ? 196 : 150, wave: 'square', volume: 0.05, loop: true,
        bass: [['G2', 1], ['D3', 1], ['C3', 1], ['D3', 1], ['G2', 1], ['E3', 1], ['D3', 1], ['G2', 1]] }
    );
  }

  game.onTap(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame(false);
      startBgm(false);
      return;
    }
    if (state === S.RESULT) {
      state = S.ATTRACT;
      initGame(true);
      demo.t = 0;
      return;
    }
    if (phase !== 'player' || ended) {
      game.audio.tone(220, 0.04, { wave: 'triangle', volume: 0.04 });
      return;
    }
    var i = sockAt(x, y);
    if (i >= 0 && playerFlip(i, false)) return;
    game.fx.burst(x, y, { color: WHITE, count: 4, speed: 120 });
    game.audio.tone(262, 0.04, { wave: 'triangle', volume: 0.04 });
  });

  game.onUpdate(function (dt) {
    if (!socks) initGame(true);
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 226, BLACK, 0.6);
      txt(GAME_TITLE, W / 2, H * 0.06, 92, YEL);
      txt('HI-SCORE ' + (game.best || 0), W / 2, H * 0.1, 38, WHITE);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.95, 48, YEL);
      else txt('TAP TO START', W / 2, H * 0.95, 42, WHITE);
      return;
    }

    if (state === S.RESULT) {
      stepPlay(dt, true);
      if (won) kidMood = Math.max(kidMood, 0.5); else rivalMood = Math.max(rivalMood, 0.5);
      if (won) {
        cheerT -= dt;
        if (cheerT <= 0) { cheerT = 0.3; game.fx.burst(game.random(150, 930), game.random(500, 1200), { color: [YEL, GRN, SKY, RED][Math.floor(game.random(0, 3.99))], count: 14, speed: 380 }); }
      }
      drawScene();
      game.draw.rect(0, 240, W, 540, BLACK, 0.82);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 350, 100, won ? GRN : RED);
      game.draw.sprite(KID_A, KID_PAL, W / 2 - 230, 450, 7, { anchor: 'center' });
      game.draw.sprite(SHEEP_A, SHEEP_PAL, W / 2 + 230, 450, 7, { anchor: 'center' });
      txt(pPairs + ' - ' + rPairs, W / 2, 480, 84, WHITE);
      txt('SCORE ' + score, W / 2, 580, 52, YEL);
      game.draw.sprite(BACK_ART, PAL, W / 2 - 200, 640, 4, { anchor: 'center' });
      txt(String(flips), W / 2 - 150, 652, 38, SKY, 'left');
      txt('x' + bestStreak, W / 2 + 130, 652, 38, GRN);
      if (won && score > bestAtStart) {
        if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, 720, 50, YEL);
        if (!recordShown) { recordShown = true; game.audio.play('se_milestone', 0.5); }
      } else {
        txt('BEST ' + Math.max(bestAtStart, won ? score : 0), W / 2, 720, 40, WHITE);
      }
      if (!won) txt('あと' + (Math.floor((rPairs - pPairs) / 2) + 1) + '組!', W / 2, 1300, 56, YEL);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.95, 40, WHITE);
      return;
    }

    // PLAYING
    if (ended) {
      endWait -= dt;
      stepPlay(dt, false);
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { pairs: pPairs, rivalPairs: rPairs, bestStreak: bestStreak, flips: flips };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else {
      stepPlay(dt, false);
    }
    drawScene();
    drawHud();
    if (phase === 'intro' && introT <= COUNT_T) txt(introT > 0.3 ? 'READY?' : 'GO!', W / 2, H * 0.43, 110, YEL);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
    startBgm(false);
  });
})(game);
