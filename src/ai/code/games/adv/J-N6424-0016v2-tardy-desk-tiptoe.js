// J-N6424-0016v2-tardy-desk-tiptoe.js
// 遅刻のしのび足 — 板書する先生の背中を見ながら押している間だけ忍び足、振り向く寸前のぎりぎりで指を離して止まるほど高得点
// 操作: 押している間だけ遅刻した生徒が通路を忍び足で進み、離すとしゃがんで止まる。チョークの音が止まり先生の肩が回り始めたら(赤い!+予告音)、顔がこちらを向く前に離す(社内メモ。画面には出さない)
// 終わり: 20秒以内に空いた自分の席に着けばCLEAR(止まった近さの得点の合計+残り時間)。顔が向いた瞬間に動いている/見られている間に動く/時間切れでGAME OVER
// @mechanic: near_miss
// @theme: winter_classroom_tardy_tiptoe
// 世界観: 冬の朝の中学校の教室で、遅刻した生徒が、黒板に向かって板書する先生の背中が振り向く寸前まで後ろの扉から忍び足で通路を進み、空いた自分の席へたどり着く
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア(止まった近さの合計・最接近の秒差・PERFECT数)
// スタイル: 90s 16bit
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s 16bit: 空グラデ+窓の外の雪屋根(遠景)+教室(近景)の3層。キャラは暗色輪郭+ハイライト
  var STYLE = { bg: ['#9cc2e6', '#e6eef8', '#d9cdb4'], main: ['#2f5a46', '#c8935a', '#2a3a6a'], accent: ['#e8443a', '#ffd84a'] };
  var C = {
    sky: STYLE.bg[0], snow: STYLE.bg[1], wall: STYLE.bg[2], wallD: '#b5a383', board: STYLE.main[0], boardD: '#1f3d2f', boardL: '#3f7058',
    wood: STYLE.main[1], woodD: '#94643a', woodL: '#e8bc84', floor: '#b8895a', floorD: '#a6784b', navy: STYLE.main[2],
    red: STYLE.accent[0], gold: STYLE.accent[1], chalk: '#f2f2e6', ink: '#1c1424', white: '#ffffff', good: '#78d860',
    roof: '#7d8fa8', hall: '#c9ced8', hallD: '#b4bac6'
  };

  var GAME_TITLE = 'TARDY TIPTOE';
  var TIME_LIMIT = 20;
  var SPEED = 86;                       // 忍び足の速さ(px/s)
  var PX_PER_M = 100;
  var TEACH_Y = 600;
  var PAD = { x: W / 2, y: Math.round(H * 0.88), w: 640, h: 250 };
  var PATH = [{ x: 1000, y: 1415 }, { x: 790, y: 1415 }, { x: 790, y: 1040 }, { x: 660, y: 1040 }];
  var SEG = [], PATH_LEN = 0;
  for (var pi = 1; pi < PATH.length; pi++) {
    var segL = Math.hypot(PATH[pi].x - PATH[pi - 1].x, PATH[pi].y - PATH[pi - 1].y);
    SEG.push(segL); PATH_LEN += segL;
  }
  var COLS = [170, 390, 660, 920], ROWS = [830, 990, 1150, 1310];
  var SEAT_C = 2, SEAT_R = 1;           // 空いた自分の席

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  // ラン状態(本番・デモ共通)
  var tPhase, phaseT, phaseDur, teleDur, lookDur, cycleN, dblNext, dblActive, turnBackT;
  var dist, moving, lastStopT, movedThisCycle, runT, stepSnd, caughtT, caughtFlash, seatedT;
  var tx, strokes, curX, bLine, chalkT, chalkFrame, lastGap, lastGapT, lastWord, padFlash;
  // 本番だけの状態
  var score, perfects, freezes, bestGap, chain, countIn, over, won, endT, prevBest, playT, timeUp, halfShown, hurry;

  // ── スプライト ──
  var TEA_W1 = [
    '.....bb.....', '....hhhh..w.', '...hhhhhh.s.', '...hhhhhh.s.', '...hhhhhh.j.', '....hhhh.jj.',
    '..jjjjjjjj..', '..jjjjjjj...', '..jjjjjjj...', '..jjjjjjj...', '..jjjjjjj...', '...kkkkk....',
    '...kkkkk....', '..kkkkkkk...', '...l...l....', '...l...l....', '...l...l....', '..ff...ff...'
  ];
  var TEA_W2 = [
    '.....bb.....', '....hhhh....', '...hhhhhh...', '...hhhhhh.w.', '...hhhhhh.s.', '....hhhh.js.',
    '..jjjjjjjj..', '..jjjjjjj...', '..jjjjjjj...', '..jjjjjjj...', '..jjjjjjj...', '...kkkkk....',
    '...kkkkk....', '..kkkkkkk...', '...l...l....', '...l...l....', '...l...l....', '..ff...ff...'
  ];
  var TEA_TURN = [
    '.....bb.....', '....hhhh....', '...hhhhss...', '...hhhsgs...', '...hhhsss...', '....hhss....',
    '..jjjjjjjj..', '.sjjjjjjj...', '..jjjjjjj...', '..jjjjjjj...', '..jjjjjjj...', '...kkkkk....',
    '...kkkkk....', '..kkkkkkk...', '...l...l....', '...l...l....', '...l...l....', '..ff...ff...'
  ];
  var TEA_FRONT = [
    '.....bb.....', '....hhhh....', '...hhhhhh...', '...hssssh...', '...gGsgGs...', '...ssssss...',
    '....smms....', '..jjjwwjjj..', '.sjjjwwjjjs.', '.s.jjwwjj.s.', '...jjjjjj...', '...kkkkkk...',
    '...kkkkkk...', '..kkkkkkkk..', '...l....l...', '...l....l...', '...l....l...', '..ff....ff..'
  ];
  var TEA_PAL = { b: '#4a2e22', h: '#5e3a2a', s: '#f0c8a0', j: '#c8a040', k: '#3a4670', l: '#4a3a40', f: '#2a2028', w: '#ffffff', g: '#2a2028', G: '#bfe6ff', m: '#b0503c' };

  var STU_W1 = [
    '...hhhh...', '..hhhhhh..', '..hhhhhh..', '.shhhhhhs.', '..rrrrrr..', '.cccrrccc.',
    'bcccrrcccb', 'bccccccccb', '.cccccccc.', '..pp..pp..', '..pp...pp.', '..kk...kk.'
  ];
  var STU_W2 = [
    '...hhhh...', '..hhhhhh..', '..hhhhhh..', '.shhhhhhs.', '..rrrrrr..', '.cccrrccc.',
    'bcccrrcccb', 'bccccccccb', '.cccccccc.', '..pp..pp..', '.pp...pp..', '.kk...kk..'
  ];
  var STU_CROUCH = [
    '..........', '..........', '...hhhh...', '..hhhhhh..', '..hhhhhh..', '.shhhhhhs.',
    '..rrrrrr..', 'bcccrrcccb', 'bccccccccb', '.cccccccc.', '.pp....pp.', '.kk....kk.'
  ];
  var STU_CAUGHT = [
    's..hhhh..s', 'c.hhhhhh.c', 'cchhhhhhcc', '.shhhhhhs.', '..rrrrrr..', '.cccrrccc.',
    '.cccrrccc.', '.cccccccc.', '.cccccccc.', '..pp..pp..', '..pp..pp..', '..kk..kk..'
  ];
  var STU_SEAT = ['...hhhh...', '..hhhhhh..', '..hhhhhh..', '.shhhhhhs.', '..rrrrrr..', 'bcccrrcccb', 'bccccccccb'];
  var STU_PAL = { h: '#3a2a26', s: '#f0c8a0', r: '#e8443a', c: '#2a3a6a', b: '#8a5a30', p: '#3a3440', k: '#f4f4f4' };

  var KID_BACK = ['..hhhh..', '.hhhhhh.', '.hhhhhh.', '..hhhh..', '.uwwwwu.', 'uuuuuuuu', 'uuuuuuuu'];
  var KID_LOOK = ['..hhhh..', '.hssssh.', '.sesses.', '..smms..', '.uwwwwu.', 'uuuuuuuu', 'uuuuuuuu'];
  var KID_WAVE = ['s.hhhh..', 's.hssssh', 'uhsesses', 'u..smms.', '.uwwwwu.', 'uuuuuuuu', 'uuuuuuuu'];
  var KID_PALS = [
    { h: '#2a2226', u: '#2a3a6a', w: '#f4f4f4', s: '#f0c8a0', e: '#1c1424', m: '#b0503c' },
    { h: '#5a3a28', u: '#2a3a6a', w: '#f4f4f4', s: '#f4d0b0', e: '#1c1424', m: '#b0503c' },
    { h: '#1c1a2a', u: '#3a2a5a', w: '#f4f4f4', s: '#e8c098', e: '#1c1424', m: '#b0503c' }
  ];

  function darkOf(pal) { var o = {}; for (var k in pal) o[k] = C.ink; return o; }
  var TEA_DK = darkOf(TEA_PAL), STU_DK = darkOf(STU_PAL), KID_DK = darkOf(KID_PALS[0]);

  // 16bit風: 暗色シルエットを4方向にずらして敷き、上に本体を描く(輪郭線)
  function outlined(rows, pal, dk, x, y, px, alpha) {
    var o = { anchor: 'center', alpha: alpha === undefined ? 1 : alpha };
    game.draw.sprite(rows, dk, x - px, y, px, o);
    game.draw.sprite(rows, dk, x + px, y, px, o);
    game.draw.sprite(rows, dk, x, y - px, px, o);
    game.draw.sprite(rows, dk, x, y + px, px, o);
    game.draw.sprite(rows, pal, x, y, px, o);
  }

  function label(str, x, y, sz, color, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  function posAt(d) {
    var r = Math.max(0, Math.min(PATH_LEN, d));
    for (var i = 0; i < SEG.length; i++) {
      if (r <= SEG[i] || i === SEG.length - 1) {
        var k = SEG[i] > 0 ? Math.min(1, r / SEG[i]) : 1;
        var a = PATH[i], b = PATH[i + 1];
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, left: b.x < a.x };
      }
      r -= SEG[i];
    }
    return { x: PATH[0].x, y: PATH[0].y, left: true };
  }

  function resetBoard() { strokes = []; curX = 220; bLine = 0; }

  function resetRun() {
    cycleN = 0; dist = 0; moving = false; lastStopT = -9; movedThisCycle = false; runT = 0; stepSnd = 0;
    caughtT = 0; caughtFlash = 0; seatedT = 0; dblNext = false; dblActive = false; turnBackT = 0;
    tx = 420; chalkT = 0; chalkFrame = 0; lastGap = 0; lastGapT = 0; lastWord = ''; padFlash = 0;
    resetBoard();
    nextCycle();
  }

  function initGame() {
    resetRun();
    score = 0; perfects = 0; freezes = 0; bestGap = -1; chain = 0; countIn = 0.8; over = false; won = false;
    endT = 0; prevBest = game.best; playT = 0; timeUp = false; halfShown = false; hurry = false;
  }

  // 見回り1周: 背中で板書 → 予告(チョークが止まり肩が回る) → 顔が向く。3周目以降は「二度見」(短い板書のあとすぐまた振り向く)が混じる
  function nextCycle() {
    cycleN++;
    var k = Math.min(1, (cycleN - 1) / 5);
    tPhase = 'write'; phaseT = 0; turnBackT = cycleN > 1 ? 0.25 : 0;
    if (state === S.ATTRACT) {
      phaseDur = cycleN === 1 ? 1.6 : 1.3; teleDur = 0.75; lookDur = 1.0; dblActive = false;
      return;
    }
    teleDur = 0.8 - 0.3 * k;                 // 予告 0.8s → 0.5s
    lookDur = 0.95 + 0.3 * k;
    if (dblNext) { dblNext = false; dblActive = true; phaseDur = game.random(0.65, 0.9); }
    else {
      dblActive = false;
      phaseDur = game.random(1.5, 2.4) * (1 - 0.35 * k);
      dblNext = cycleN >= 3 && game.random(0, 1) < 0.38;
    }
  }

  function chalkStep() {
    var y0 = 345 + bLine * 64;
    var nx = curX + game.random(16, 30);
    strokes.push([curX, y0 + game.random(-10, 10), nx, y0 + game.random(-10, 10)]);
    curX = nx;
    if (curX > 860) { curX = 220; bLine++; if (bLine > 2) resetBoard(); }
    if (strokes.length > 90) strokes.shift();
    chalkFrame = 1 - chalkFrame;
    if (state === S.PLAYING && chalkFrame) game.audio.tone(2300 + game.random(0, 500), 0.03, { wave: 'square', volume: 0.012 });
  }

  function stepRun(dt, hold) {
    runT += dt;
    if (padFlash > 0) padFlash -= dt;
    if (lastGapT > 0) lastGapT -= dt;
    if (turnBackT > 0) turnBackT -= dt;
    var wasMoving = moving;
    moving = !!hold && seatedT <= 0 && caughtT <= 0;
    if (moving) {
      dist = Math.min(PATH_LEN, dist + SPEED * dt);
      movedThisCycle = true;
      stepSnd -= dt;
      if (stepSnd <= 0) { stepSnd = 0.3; if (state === S.PLAYING) game.audio.tone(dist % 2 > 1 ? 262 : 247, 0.04, { wave: 'triangle', volume: 0.05 }); }
      if (tPhase === 'look') { caught(); return; }
      if (dist >= PATH_LEN) { reachSeat(); return; }
      if (state === S.PLAYING && !halfShown && dist >= PATH_LEN / 2) {
        halfShown = true;
        game.audio.play('se_milestone', 0.45);
        var hp = posAt(dist);
        game.fx.popup('50%', hp.x - 80, hp.y - 200, { color: C.gold, size: 66 });
      }
    } else if (wasMoving) {
      lastStopT = runT;
    }
    // 先生
    phaseT += dt;
    if (tPhase === 'write') {
      chalkT -= dt;
      if (chalkT <= 0) { chalkT = 0.13; chalkStep(); }
      var want = Math.max(250, Math.min(830, curX + 30));
      tx += (want - tx) * Math.min(1, dt * 2.5);
      if (phaseT >= phaseDur) {
        tPhase = 'tele'; phaseT = 0;
        game.audio.tone(520, 0.05, { wave: 'triangle', volume: 0.1 });
      }
    } else if (tPhase === 'tele') {
      if (phaseT >= teleDur * 0.5 && phaseT - dt < teleDur * 0.5) game.audio.tone(170, 0.14, { wave: 'sawtooth', volume: 0.08, slide: 80 });
      if (phaseT >= teleDur) { tPhase = 'look'; phaseT = 0; lookBegins(); }
    } else if (tPhase === 'look') {
      if (phaseT >= lookDur) nextCycle();
    }
  }

  // 顔が向いた瞬間の判定: 動いていれば見つかる。止まっていれば「止まってから何秒前だったか」で採点
  function lookBegins() {
    game.audio.tone(196, 0.16, { wave: 'triangle', volume: 0.1 });
    if (moving) { caught(); return; }
    if (!movedThisCycle) return;
    movedThisCycle = false;
    var gap = Math.max(0, runT - lastStopT);
    var w = '', pts = 20, col = C.white;
    if (gap <= 0.12) { w = 'PERFECT'; pts = 300; col = C.gold; }
    else if (gap <= 0.3) { w = 'GOOD'; pts = 150; col = C.good; }
    else if (gap <= 0.55) { w = 'NICE'; pts = 70; col = C.white; }
    var p = posAt(dist);
    if (state === S.PLAYING) {
      freezes++;
      if (bestGap < 0 || gap < bestGap) bestGap = gap;
      if (w === 'PERFECT') {
        perfects++; chain++; pts += (chain - 1) * 100;
        if (chain >= 2) { game.audio.play('se_powerup', 0.35); game.fx.popup('x' + chain, p.x + 150, p.y - 260, { color: C.gold, size: 70 }); }
      } else chain = 0;
      score += pts;
    }
    game.feedback.good(p.x, p.y - 150, { text: (w ? w + ' ' : '') + '+' + pts, color: col, size: w === 'PERFECT' ? 58 : 44, count: w === 'PERFECT' ? 18 : 6 });
    lastGap = gap; lastGapT = 1.1; lastWord = w;
  }

  function caught() {
    if (caughtT > 0) return;
    caughtT = 0.5; caughtFlash = 1;
    if (state === S.PLAYING) chain = 0;
    game.audio.tone(880, 0.2, { wave: 'sawtooth', volume: 0.12, slide: -520 });
    game.fx.flash('#ffffff', 0.12);
  }

  function reachSeat() {
    seatedT = 0.6; moving = false;
    game.audio.play('se_jump', 0.5);
    game.fx.burst(PATH[PATH.length - 1].x, PATH[PATH.length - 1].y - 40, { color: C.gold, count: 18, speed: 360 });
    if (state === S.PLAYING) {
      var bonus = Math.round(Math.max(0, TIME_LIMIT - playT) * 25);
      score += bonus;
      game.feedback.good(PATH[PATH.length - 1].x, PATH[PATH.length - 1].y - 200, { text: '+' + bonus, color: C.gold, size: 56 });
      game.audio.play('se_coin', 0.5);
    }
  }

  // ── 描画 ──
  function drawRoom() {
    var t = game.time.elapsed;
    // 遠景: 冬の空(左の窓帯にだけ見える)+ 雪の屋根
    game.draw.gradient(0, H, [[0, C.sky], [0.55, C.snow], [1, '#f6f8fc']]);
    for (var i = 0; i < 6; i++) {
      var ry = 320 + i * 196;
      game.draw.rect(6, ry + 64, 66, 76, C.roof);
      game.draw.rect(6, ry + 56, 66, 14, C.white);
      game.draw.rect(20, ry + 90, 14, 16, C.gold, 0.6);
    }
    for (var s = 0; s < 22; s++) {
      var sy = ((s * 97 + t * (40 + (s % 4) * 12)) % 1180) + 260;
      var sx = 10 + ((s * 37) % 54) + Math.sin(t * 1.5 + s) * 6;
      game.draw.rect(sx, sy, 6, 6, C.white, 0.9);
    }
    for (var f = 0; f < 5; f++) game.draw.rect(0, 246 + f * 300, 84, 16, C.woodD);
    game.draw.rect(70, 240, 16, 1225, C.woodD);
    // 前の壁・黒板
    game.draw.rect(86, 230, W - 86, 472, C.wall);
    game.draw.rect(86, 230, W - 86, 8, '#eadfc8');
    game.draw.rect(142, 282, 796, 288, C.woodD);
    game.draw.rect(150, 290, 780, 270, C.board);
    game.draw.rect(150, 290, 780, 10, C.boardL);
    game.draw.rect(150, 550, 780, 10, C.boardD);
    game.draw.rect(138, 566, 804, 14, C.woodL);
    game.draw.rect(300, 558, 30, 8, C.chalk); game.draw.rect(350, 558, 22, 8, '#f4b0b0'); game.draw.rect(760, 558, 26, 8, '#f6e890');
    for (var k = 0; k < strokes.length; k++) {
      var sg = strokes[k];
      game.draw.line(sg[0], sg[1], sg[2], sg[3], C.chalk, 5);
    }
    // 壁の時計(針はゆっくり回る: 始業はとっくに過ぎている)
    game.draw.circle(1012, 360, 52, C.ink);
    game.draw.circle(1012, 360, 44, C.white);
    var ma = t * 0.5, ha = -0.9 + t * 0.04;
    game.draw.line(1012, 360, 1012 + Math.sin(ma) * 36, 360 - Math.cos(ma) * 36, C.ink, 4);
    game.draw.line(1012, 360, 1012 + Math.sin(ha) * 22, 360 - Math.cos(ha) * 22, C.ink, 6);
    // 床(板目)・教壇
    for (var y = 702, n = 0; y < 1460; y += 38, n++) game.draw.rect(86, y, W - 86, 38, n % 2 ? C.floor : C.floorD);
    game.draw.rect(210, 652, 660, 56, C.woodD);
    game.draw.rect(210, 652, 660, 10, C.woodL);
    // 後ろの壁のロッカーと扉、廊下
    game.draw.rect(0, 1460, W, 74, '#8a7a64');
    for (var l = 0; l < 9; l++) game.draw.rect(16 + l * 102, 1468, 90, 56, '#ab9b80');
    game.draw.rect(940, 1460, 140, 74, '#5a4a3a');
    game.draw.rect(0, 1534, W, H - 1534, C.hall);
    for (var tl = 0; tl < 6; tl++) game.draw.rect(0, 1560 + tl * 64, W, 4, C.hallD);
    // 窓際のストーブの暖気
    game.draw.circle(110, 1380, 60 + Math.sin(t * 3) * 6, '#ff9a5a', 0.12);
    game.draw.rect(92, 1350, 40, 70, '#5a5a62');
    game.draw.rect(98, 1360, 28, 14, '#ff9a5a', 0.6 + Math.sin(t * 6) * 0.2);
  }

  function drawGaze() {
    var a = 0;
    if (tPhase === 'tele') a = Math.floor(game.time.elapsed * 16) % 2 ? 0.09 : 0.03;
    else if (tPhase === 'look') a = 0.2;
    if (a <= 0) return;
    for (var y = 560; y < 1460; y += 12) {
      var hw = (y - 520) * 0.58;
      game.draw.rect(tx - hw, y, hw * 2, 12, C.gold, a);
    }
  }

  function drawTeacher() {
    var t = game.time.elapsed;
    var spr = chalkFrame ? TEA_W1 : TEA_W2;
    if (tPhase === 'tele' || turnBackT > 0) spr = TEA_TURN;
    else if (tPhase === 'look') spr = TEA_FRONT;
    var shake = tPhase === 'tele' ? Math.sin(t * 40) * 3 : 0;
    game.draw.circle(tx, TEACH_Y + 110, 70, C.ink, 0.18);
    outlined(spr, TEA_PAL, TEA_DK, tx + shake, TEACH_Y, 12);
    if (tPhase === 'look' && Math.floor(t * 6) % 2 === 0) {
      game.draw.rect(tx - 38, TEACH_Y - 54, 10, 6, C.white);
      game.draw.rect(tx + 10, TEACH_Y - 54, 10, 6, C.white);
    }
    if (tPhase === 'tele' && Math.floor(t * 10) % 2 === 0) {
      var bx = tx + 120, by = TEACH_Y - 170;
      for (var i = 0; i < 10; i++) {
        var a = i / 10 * Math.PI * 2;
        game.draw.line(bx, by, bx + Math.cos(a) * 66, by + Math.sin(a) * 66, C.red, 9);
      }
      game.draw.circle(bx, by, 44, C.red);
      label('!', bx, by + 4, 66, C.white);
    }
  }

  function kidLooksBack() { return caughtT > 0 || (over && !won && !timeUp); }

  function drawDesks() {
    var t = game.time.elapsed;
    var near = dist > PATH_LEN - 170 || seatedT > 0 || (over && won);
    for (var r = 0; r < ROWS.length; r++) {
      for (var c = 0; c < COLS.length; c++) {
        var x = COLS[c], y = ROWS[r];
        game.draw.rect(x - 75, y - 23, 150, 46, C.wood);
        game.draw.rect(x - 75, y - 23, 150, 7, C.woodL);
        game.draw.rect(x - 75, y + 23, 150, 12, C.woodD);
        if (c === SEAT_C && r === SEAT_R) {
          game.draw.rect(x - 34, y + 46, 68, 40, C.woodD);
          if (!(seatedT > 0 || (over && won))) {
            var pulse = 0.35 + 0.3 * Math.sin(t * 6);
            game.draw.circle(x, y + 60, 64, C.white, pulse * 0.5);
            game.draw.rect(x - 80, y - 30, 160, 6, C.white, pulse);
            game.draw.rect(x - 80, y + 94, 160, 6, C.white, pulse);
          }
          continue;
        }
        var pal = KID_PALS[(r * 4 + c) % 3];
        var spr = KID_BACK;
        var bob = 0;
        if (kidLooksBack()) spr = KID_LOOK;
        else if (c === 3 && r === SEAT_R && near) spr = KID_WAVE;
        if (c === 1 && r === 0 && !kidLooksBack()) {
          bob = Math.max(0, Math.sin(t * 1.6)) * 14;
          if (Math.sin(t * 1.6) > 0.6) {
            game.draw.line(x + 40, y - 30, x + 60, y - 30, C.navy, 4);
            game.draw.line(x + 60, y - 30, x + 40, y - 50, C.navy, 4);
            game.draw.line(x + 40, y - 50, x + 60, y - 50, C.navy, 4);
          }
        }
        outlined(spr, pal, KID_DK, x, y + 44 + bob, 10);
      }
    }
  }

  function drawStudent() {
    var t = game.time.elapsed;
    if (seatedT > 0 || (over && won)) {
      var sp = PATH[PATH.length - 1];
      outlined(STU_SEAT, STU_PAL, STU_DK, sp.x, sp.y + 8 - Math.abs(Math.sin(t * 8)) * 10, 10);
      return;
    }
    var p = posAt(dist);
    var spr = STU_CROUCH;
    if (caughtT > 0 || (over && !won && !timeUp)) spr = STU_CAUGHT;
    else if (moving) spr = Math.floor(t * 7) % 2 ? STU_W1 : STU_W2;
    game.draw.circle(p.x, p.y + 52, 46, C.ink, 0.22);
    var px = 10;
    if (caughtFlash > 0) {
      game.draw.circle(p.x, p.y, 120 * (0.6 + caughtFlash * 0.5), C.white, caughtFlash * 0.7);
      px = 10 * (1 + caughtFlash * 0.4);
    }
    var lift = moving ? -Math.abs(Math.sin(t * 14)) * 6 : 0;
    outlined(spr, STU_PAL, STU_DK, p.x, p.y + lift, px);
    if (caughtT > 0 || (over && !won && !timeUp)) {
      game.draw.circle(p.x + 70, p.y - 70, 12, '#7ac8ff');
      game.draw.circle(p.x + 86, p.y - 40, 9, '#7ac8ff');
    }
    if (lastGapT > 0 && lastWord) {
      var a = Math.min(1, lastGapT * 2);
      game.draw.circle(p.x - 120, p.y - 110, 34, C.white, a);
      game.draw.circle(p.x - 120, p.y - 110, 26, C.gold, a);
      game.draw.line(p.x - 120, p.y - 110, p.x - 120, p.y - 128, C.ink, 4);
      label(lastGap.toFixed(2) + '秒', p.x - 120, p.y - 60, 40, lastWord === 'PERFECT' ? C.gold : C.white);
    }
  }

  function drawPad(press) {
    var t = game.time.elapsed;
    var lit = press ? 1 : 0;
    var x0 = PAD.x - PAD.w / 2, y0 = PAD.y - PAD.h / 2;
    game.draw.rect(x0 + 30, y0, PAD.w - 60, PAD.h, C.ink, 0.25 + lit * 0.1);
    game.draw.rect(x0, y0 + 30, PAD.w, PAD.h - 60, C.ink, 0.25 + lit * 0.1);
    game.draw.circle(x0 + 30, y0 + 30, 30, C.ink, 0.25 + lit * 0.1);
    game.draw.circle(x0 + PAD.w - 30, y0 + 30, 30, C.ink, 0.25 + lit * 0.1);
    game.draw.circle(x0 + 30, y0 + PAD.h - 30, 30, C.ink, 0.25 + lit * 0.1);
    game.draw.circle(x0 + PAD.w - 30, y0 + PAD.h - 30, 30, C.ink, 0.25 + lit * 0.1);
    game.draw.rect(x0 + 24, y0 + 8, PAD.w - 48, 8, C.white, 0.35 + lit * 0.5 + Math.sin(t * 5) * 0.1);
    // 足あと(靴下)2つ。押している間は交互に光る
    var step = press ? Math.floor(t * 7) % 2 : -1;
    for (var i = 0; i < 2; i++) {
      var fx = PAD.x + (i ? 90 : -90), fy = PAD.y + (i ? -20 : 20);
      var col = step === i ? C.gold : C.white;
      game.draw.circle(fx, fy + 30, 42, col, 0.9);
      game.draw.circle(fx, fy - 30, 34, col, 0.9);
      for (var k = 0; k < 4; k++) game.draw.circle(fx - 30 + k * 20, fy - 78 + Math.abs(k - 1.5) * 6, 10, col, 0.9);
    }
    if (padFlash > 0) game.draw.circle(PAD.x, PAD.y, 260, C.white, padFlash * 1.5);
  }

  function drawWorld(press) {
    drawRoom(); drawGaze(); drawTeacher(); drawDesks(); drawStudent(); drawPad(press);
  }

  function hud() {
    game.draw.rect(0, 0, W, 230, C.ink, 0.82);
    label(String(score), 60, Math.round(H * 0.045), 66, C.white, 'left');
    var progress = dist / PATH_LEN;
    game.draw.rect(560, 64, 380, 34, C.navy);
    game.draw.rect(560, 64, 380 * progress, 34, C.red);
    game.draw.rect(560, 64, 380, 6, C.white, 0.4);
    game.draw.rect(952, 52, 52, 58, C.wood);
    game.draw.rect(952, 52, 52, 10, C.woodL);
    label(Math.round(progress * 100) + '%', 750, 140, 36, C.gold);
    var left = Math.max(0, 1 - playT / TIME_LIMIT);
    game.draw.rect(60, 180, W - 120, 22, C.navy);
    game.draw.rect(60, 180, (W - 120) * left, 22, left < 0.25 ? C.red : C.good);
  }

  // ── 入力 ──
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.6); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (over || countIn > 0) game.audio.play('se_tap', 0.05);
  });
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || countIn > 0) return;
    padFlash = 0.12;
    game.audio.tone(330, 0.04, { wave: 'triangle', volume: 0.06 });
    if (tPhase === 'look') game.fx.flash(C.red, 0.08);
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING || over || countIn > 0 || caughtT > 0) return;
    var p = posAt(dist);
    game.audio.tone(220, 0.05, { wave: 'triangle', volume: 0.05 });
    game.fx.burst(p.x, p.y + 50, { color: C.wallD, count: 4, speed: 60 });
  });

  // ── ATTRACT: 実ロジックで1周目はぎりぎりで止まってPERFECT、2周目は止まり損ねて見つかる ──
  var demo = { t: 0, press: false, resetT: 0 };
  function demoStep(dt) {
    demo.t += dt;
    if (demo.t <= dt) { resetRun(); demo.resetT = 0; }
    if (demo.resetT > 0) {
      demo.press = false;
      demo.resetT -= dt;
      if (demo.resetT <= 0) resetRun();
      return;
    }
    if (caughtT > 0) {
      demo.press = true;
      caughtT -= dt; caughtFlash = Math.max(0, caughtFlash - dt * 1.6);
      if (caughtT <= 0) { var p = posAt(dist); game.feedback.bad(p.x, p.y - 120, { text: 'MISS' }); demo.resetT = 1.1; }
      return;
    }
    if (cycleN === 1) demo.press = tPhase === 'write' || (tPhase === 'tele' && phaseT < teleDur - 0.1);
    else demo.press = true;
    stepRun(dt, demo.press);
    if (dist >= PATH_LEN - 1) demo.resetT = 0.8;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (state === S.ATTRACT) {
      if (tPhase === undefined) initGame();
      demoStep(dt);
      drawWorld(demo.press);
      game.draw.hand(PAD.x + 40, PAD.y + 30, { press: demo.press, scale: 14 });
      game.draw.rect(0, 0, W, 230, C.ink, 0.82);
      label(GAME_TITLE, W / 2, 96 + Math.sin(t * 2) * 6, 88, C.gold);
      label('HI-SCORE ' + game.best, W / 2, 184, 38, C.white);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H - 60, 44, C.red);
      else label('TAP TO START', W / 2, H - 60, 42, C.navy);
      return;
    }

    if (state === S.RESULT) {
      drawWorld(false);
      game.draw.rect(0, 250, W, 380, C.ink, 0.72);
      label(won ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, 330, 100, won ? C.gold : C.red);
      label('SCORE ' + score, W / 2, 415, 58, C.white);
      label('PERFECT ' + perfects + '   ' + (bestGap >= 0 ? bestGap.toFixed(2) + '秒' : '-'), W / 2, 480, 40, C.white);
      if (score > prevBest && prevBest > 0) label('NEW RECORD', W / 2, 560, 54, C.gold);
      else label('BEST ' + Math.max(prevBest, score), W / 2, 560, 42, C.white);
      if (!won) label('あと' + ((PATH_LEN - dist) / PX_PER_M).toFixed(1) + 'm!', W / 2, 1490, 60, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H - 60, 40, C.navy);
      return;
    }

    // ── PLAYING ──
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        state = S.RESULT;
        var stats = { perfect: perfects, freezes: freezes, closestMs: bestGap >= 0 ? Math.round(bestGap * 1000) : 0, meters: Math.round(dist / PX_PER_M * 10) / 10 };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (caughtT > 0) {
      // hit-stop: 顔が向いた瞬間で止め、生徒を白く光らせて拡大(連打しても延びない)
      caughtT -= dt; caughtFlash = Math.max(0.25, caughtFlash - dt);
      if (caughtT <= 0) {
        var cp = posAt(dist);
        game.feedback.bad(cp.x, cp.y - 120, { text: 'MISS' });
        over = true; won = false; caughtFlash = 0; finish();
      }
    } else if (seatedT > 0) {
      seatedT -= dt;
      if (seatedT <= 0) { over = true; won = true; finish(); }
    } else if (countIn > 0) {
      countIn -= dt;
      if (countIn <= 0) game.audio.play('se_tap', 0.3);
    } else if (!over) {
      playT += dt;
      stepRun(dt, game.input.pressing);
      if (!hurry && TIME_LIMIT - playT < 5) { hurry = true; game.audio.melody(TUNE, { tempo: 160, wave: 'triangle', volume: 0.05, loop: true, bass: TUNE_BASS }); }
      if (playT >= TIME_LIMIT && caughtT <= 0 && seatedT <= 0) {
        over = true; won = false; timeUp = true;
        var tp = posAt(dist);
        game.feedback.bad(tp.x, tp.y - 120, { text: 'TIME UP' });
        finish();
      }
    }

    drawWorld(game.input.pressing && !over && countIn <= 0);
    hud();
    if (countIn > 0) label(countIn > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.42, 120, C.gold);
    if (endT > 0) {
      game.draw.rect(0, H * 0.36, W, 200, C.ink, 0.7);
      label(won ? 'CLEAR' : (timeUp ? 'TIME UP' : 'GAME OVER'), W / 2, H * 0.36 + 70, 100, won ? C.gold : C.red);
      label('SCORE ' + score, W / 2, H * 0.36 + 155, 50, C.white);
    }
  });

  function finish() {
    if (endT > 0) return;
    endT = 1.6;
    game.audio.stopBgm();
    game.audio.play(won ? 'se_success' : 'se_failure', 0.55);
    if (won) for (var i = 0; i < 6; i++) game.fx.burst(game.random(160, 920), game.random(700, 1350), { color: i % 2 ? C.gold : C.white, count: 20, speed: 420 });
  }

  // しのび足のピチカート(オリジナル)
  var TUNE = [
    ['D5', 0.5], ['R', 0.5], ['A4', 0.5], ['R', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 1],
    ['C5', 0.5], ['R', 0.5], ['A4', 0.5], ['R', 0.5], ['B4', 0.5], ['C#5', 0.5], ['D5', 1]
  ];
  var TUNE_BASS = [['D3', 2], ['A2', 2], ['G2', 2], ['A2', 2]];

  game.onStart(function() {
    game.audio.melody(TUNE, { tempo: 112, wave: 'triangle', volume: 0.05, loop: true, bass: TUNE_BASS });
    state = S.ATTRACT;
    initGame();
  });
})(game);
