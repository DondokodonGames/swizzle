// K-DS-0060v3-civic-hall-clap-tally.js
// 客席係の拍手かぞえ — 客席の手拍子が鳴った拍だけを数え(鳴らない拍は数えない)、舞台の静止の合図の拍の頭で、浮かび上がった数の玉から正しい数を押して記録する
// 操作: 1回ごとに客席が拍に乗って手拍子を始める。太鼓とピアノは毎拍鳴り続けるが、手拍子は途中で1〜2拍抜けることがあるので、手拍子の鳴った拍だけを数える。合図の1.5拍前に舞台の歌い手が両腕を上げ、下の床から数の玉(前半3つ・後半4つ)がせり上がる。歌い手が両手を前に突き出す静止の合図の拍の頭で、数えた数の玉を押す(拍の頭からのずれでPERFECT/GOOD)。違う玉・早すぎ・押し遅れはMISS。玉の外を押しても何も起きない
// 終わり: 4回(136BPM・約15秒)答えて MISS 1回以内ならCLEAR(判定の点+数の大きさボーナス)。MISS 2回でGAME OVER
// @mechanic: counting
// @theme: civic_hall_clap_tally
// 世界観: 市民会館の音楽会で、客席係の少年が通路の後ろに立ち、歌い手に合わせて客席から湧く手拍子の数を数え、静止の合図の拍で記録板の玉を押して拍手の数を書き留める
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・正しく数えた回数・PERFECT/GOOD/MISS数
// スタイル: HYPERCASUAL 3D
// @art-direction: wood
var STYLE = { bg: ['#fbf8f3', '#efe9f4'], main: ['#ff7a6b', '#3fc1b0', '#ffc94a'], accent: ['#6b5bd6', '#2b2a3a'] };

(function(game) {
  // HYPERCASUAL 3D: 白に近い淡色の背景に単色の丸い塊。真下に柔らかい楕円の影。押せる玉は見た目どおりの円で当たる
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    bg0: STYLE.bg[0], bg1: STYLE.bg[1],
    coral: STYLE.main[0], teal: STYLE.main[1], butter: STYLE.main[2],
    violet: STYLE.accent[0], ink: STYLE.accent[1],
    white: '#ffffff', shadow: '#2b2a3a', stage: '#e9e2f5', stageEdge: '#d6cbea', floor: '#f1ece6', ok: '#3fc1b0', red: '#ff4a5a', skin: '#ffd2b0',
  };

  var GAME_TITLE = 'CLAP TALLY';
  var BPM = 136;
  var SPB = 60 / BPM;
  var PERFECT_W = 0.07;
  var GOOD_W = 0.15;
  var MISS_MAX = 2;
  var HIT_STOP = 0.42;
  var TEL_BEATS = 1.5;                  // 予告: 合図の1.5拍前(約0.66秒)
  var TIME_LIMIT = 15;
  var ROUNDS = 4;
  // x=手拍子の鳴る拍 / .=手拍子の抜ける拍(太鼓だけ)。ここを数えて、続く拍が静止の合図
  var POOLS = [
    ['xxxx', 'xxxxx', 'xxx'],
    ['xx.xxx', 'xxx.x', 'xxxxxx'],
    ['x.xx.xx', 'xx.xxxx', 'xxx..x'],
    ['x.xxx.xx', 'xxxx.xxx', 'xx.x.xx'],
  ];
  var OPTS = [3, 3, 4, 4];              // 数の玉の数(後半は4つに増える)
  var HUD_H = Math.round(H * 0.12);
  var STAGE_Y = Math.round(H * 0.2);
  var SEAT_Y = Math.round(H * 0.36);
  var USHER_Y = Math.round(H * 0.69);
  var BALL_Y = Math.round(H * 0.865);
  var MID_Y = Math.round(H * 0.56);
  var BALL_R = 100;

  // 伴奏(オリジナル・ト長調の歌謡風)。毎拍、拍クロックから鳴らす
  var MEL = ['B4', 'D5', 'G5', 'D5', 'C5', 'E5', 'A5', 'G5', 'B4', 'D5', 'E5', 'D5', 'A4', 'C5', 'D5', 'F#5'];
  var BAS = ['G2', 'G2', 'G2', 'G2', 'C3', 'C3', 'C3', 'C3', 'E2', 'E2', 'E2', 'E2', 'D3', 'D3', 'D3', 'D3'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, readyT, hitStop, flashT, flashBall;
  var plan, rounds, curR, endBeat;
  var clapT, beatPulse, signalT, raiseT, writeT, tallies;
  var score, perfects, goods, misses, corrects, over, won, outroT, prevBest, milestone;

  function vol() { return demoMode ? 0.45 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }

  // 1プレイ分の拍の並びを作る(デモは固定の並び)
  function buildPlan(isDemo) {
    plan = []; rounds = [];
    var picks = isDemo ? [0, 0] : null;
    var nR = isDemo ? 2 : ROUNDS;
    for (var r = 0; r < nR; r++) {
      var pool = POOLS[r];
      var pi = picks ? picks[r] : Math.floor(game.random(0, pool.length)) % pool.length;
      var pat = pool[pi];
      var count = 0;
      for (var i = 0; i < pat.length; i++) {
        plan.push({ kind: pat.charAt(i) === 'x' ? 'clap' : 'rest', r: r });
        if (pat.charAt(i) === 'x') count++;
      }
      var stopBeat = plan.length;
      plan.push({ kind: 'stop', r: r });
      if (r < nR - 1) plan.push({ kind: 'gap', r: r });
      var n = OPTS[r];
      var shift = isDemo ? 1 : Math.floor(game.random(0, n)) % n;
      var lo = Math.max(1, count - shift);
      var cands = [];
      for (var c = 0; c < n; c++) cands.push(lo + c);
      rounds.push({ count: count, stop: stopBeat, cands: cands, correct: count - lo, tele: false, answered: false, pick: -1, result: '' });
    }
    endBeat = plan.length;
  }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; flashBall = -1;
    buildPlan(isDemo);
    curR = 0;
    clapT = 0; beatPulse = 0; signalT = 0; raiseT = 0; writeT = 0; tallies = [];
    score = 0; perfects = 0; goods = 0; misses = 0; corrects = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (isDemo) startClock();
  }

  // ---- 拍クロック(1本だけ) ----
  function startClock() {
    running = true; beatN = 0; beatT = 0; songT = 0;
    onBeat(0);
  }

  function onBeat(k) {
    if (k >= endBeat) return;
    var e = plan[k];
    beatPulse = 1;
    var p = k % 16;
    // 太鼓 + ピアノは毎拍(手拍子の有無にかかわらず)
    tone(70, 0.09, { wave: 'triangle', volume: 0.16 * vol() });
    if (armed && e.kind !== 'stop') {
      game.audio.melody([[MEL[p], 1]], { tempo: BPM, wave: 'triangle', volume: demoMode ? 0.03 : 0.06, bass: [[BAS[p], 1]], bassWave: 'triangle', bassVolume: demoMode ? 0.035 : 0.07 });
    }
    if (e.kind === 'clap') {
      // 客席の手拍子: 明るいパンッ + 頭上に手が上がる
      clapT = 0.22;
      tone(1500, 0.03, { wave: 'square', volume: 0.07 * vol() });
      tone(220, 0.04, { wave: 'square', volume: 0.08 * vol() });
      tone(3100, 0.02, { wave: 'square', volume: 0.03 * vol() });
    } else if (e.kind === 'stop') {
      // 静止の合図: 歌い手が両手を前に突き出し、和音でぴたりと止まる
      signalT = 1; raiseT = 0;
      if (armed) game.audio.melody([['G5', 1]], { tempo: BPM, wave: 'square', volume: demoMode ? 0.03 : 0.06, bass: [['G2', 1]], bassWave: 'square', bassVolume: demoMode ? 0.03 : 0.06 });
      tone('B4', 0.3, { wave: 'square', volume: 0.05 * vol() });
    }
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; onBeat(beatN); }
    songT = beatN * SPB + beatT;
    for (var r = 0; r < rounds.length; r++) {
      var rd = rounds[r];
      // 予告: 1.5拍前に歌い手が両腕を上げ、数の玉が床からせり上がる
      if (!rd.tele && songT >= (rd.stop - TEL_BEATS) * SPB) {
        rd.tele = true; rd.teleAt = songT; curR = r; raiseT = 1;
        tone(330, 0.3, { wave: 'sine', volume: 0.08 * vol(), slide: 330 });
      }
      // 押し遅れ
      if (rd.tele && !rd.answered && songT > rd.stop * SPB + GOOD_W) {
        rd.answered = true; rd.result = 'late';
        missFx(-1, rd);
      }
    }
    if (!demoMode && !over && (songT > (endBeat - 1) * SPB + 0.7 || songT > TIME_LIMIT)) finish(misses < MISS_MAX);
  }

  function ballPt(rd, i) {
    var n = rd.cands.length;
    var gap = n === 3 ? 300 : 245;
    return { x: W / 2 + (i - (n - 1) / 2) * gap, y: BALL_Y };
  }

  function missFx(i, rd) {
    misses++;
    hitStop = HIT_STOP; flashT = HIT_STOP; flashBall = i;
    var p = i >= 0 ? ballPt(rd, i) : ballPt(rd, rd.correct);
    game.feedback.bad(p.x, p.y - 150, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.45 : 0.001 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function goodFx(i, rd, off) {
    corrects++; writeT = 0.6;
    tallies.push(rd.count);
    var p = ballPt(rd, i);
    if (armed) game.audio.play('se_coin', 0.18 * vol());
    if (Math.abs(off) <= PERFECT_W) {
      perfects++; score += 300 + rd.count * 20;
      game.feedback.good(p.x, p.y - 160, { text: 'PERFECT', color: C.violet, size: 54, count: 12, volume: armed ? 0.22 : 0.001 });
    } else {
      goods++; score += 150 + rd.count * 20;
      game.feedback.good(p.x, p.y - 160, { text: 'GOOD', color: C.teal, size: 46, count: 8, volume: armed ? 0.18 : 0.001 });
    }
    if (!demoMode && corrects === 2 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(corrects + ' / ' + ROUNDS, W / 2, MID_Y, { color: C.violet, size: 84 });
    }
  }

  // 押した瞬間の判定(入力とデモで共通)
  function answer(x, y) {
    if (!running || over || hitStop > 0) return 'none';
    var rd = rounds[curR];
    if (!rd || !rd.tele || rd.answered) return 'none';
    var hitI = -1;
    for (var i = 0; i < rd.cands.length; i++) {
      var p = ballPt(rd, i);
      if (game.hit.circle(x, y, 8, p.x, p.y, BALL_R + 10)) hitI = i;
    }
    if (hitI < 0) return 'none';
    rd.answered = true; rd.pick = hitI;
    var off = songT - rd.stop * SPB;
    if (off < -GOOD_W) { rd.result = 'early'; missFx(hitI, rd); return 'miss'; }
    if (hitI !== rd.correct) { rd.result = 'wrong'; missFx(hitI, rd); return 'miss'; }
    rd.result = 'ok';
    goodFx(hitI, rd, off);
    return 'ok';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(160, 920), game.random(SEAT_Y, USHER_Y), { color: [C.coral, C.teal, C.butter, C.violet][i % 4], count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) {
        game.fx.popup('NEW RECORD', W / 2, MID_Y - 120, { color: C.violet, size: 72 });
        game.audio.play('se_milestone', 0.4);
      }
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    armed = true;
    if (state !== S.PLAYING || over || readyT > 0) return;
    var r = answer(x, y);
    if (r === 'none') { game.audio.tone(600, 0.03, { wave: 'sine', volume: 0.04 }); game.fx.burst(x, y, { color: C.stageEdge, count: 4, speed: 110 }); }
  });
  game.onTap(function(x, y) {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 2, y + 4, { size: sz, color: '#00000022', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  // 柔らかい楕円の影(横ストリップ)
  function oval(cx, cy, rx, ry, col, a) {
    for (var y = -ry; y < ry; y += 4) {
      var yy = y + 2;
      var hw = rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)));
      game.draw.rect(cx - hw, cy + y, hw * 2, 4, col, a);
    }
  }
  // 丸い塊: 影 → 本体 → 上の照り
  function blob(x, y, r, col, sq) {
    var s = sq || 0;
    oval(x, y + r * 0.95, r * 0.95, r * 0.22, C.shadow, 0.12);
    game.draw.circle(x, y + s * r * 0.15, r * (1 + s * 0.08), col);
    game.draw.circle(x - r * 0.32, y - r * 0.36 + s * r * 0.15, r * 0.3, C.white, 0.35);
  }

  function drawHall(t) {
    game.draw.gradient(0, H, [[0, C.bg0], [0.5, C.bg1], [1, C.floor]]);
    // 舞台(丸い台)と照明
    oval(W / 2, STAGE_Y + 200, 470, 110, C.stageEdge, 1);
    oval(W / 2, STAGE_Y + 180, 460, 100, C.stage, 1);
    for (var f = 0; f < 7; f++) {
      var fx = W / 2 - 360 + f * 120;
      var lit = beatPulse > 0 ? beatPulse : 0;
      game.draw.circle(fx, STAGE_Y + 270, 16, C.butter, 0.35 + lit * 0.65);
      if (lit > 0) game.draw.circle(fx, STAGE_Y + 270, 30 + lit * 10, C.butter, 0.18 * lit);
    }
  }

  // 歌い手: 丸い塊の体 + 腕。毎拍弾む / 予告で腕を上げる / 合図で両手を突き出す
  function drawSinger(t) {
    var x = W / 2, y = STAGE_Y + 110;
    var bounce = running && signalT <= 0 ? Math.max(0, beatPulse) * 12 : 0;
    oval(x, y + 92, 90, 20, C.shadow, 0.14);
    blob(x, y + 20 - bounce, 74, C.violet, beatPulse > 0.6 ? 0.4 : 0);
    blob(x, y - 80 - bounce, 46, C.skin, 0);
    game.draw.circle(x - 15, y - 84 - bounce, 6, C.ink);
    game.draw.circle(x + 15, y - 84 - bounce, 6, C.ink);
    var ax, ay;
    if (signalT > 0) { ax = 150; ay = -10; }
    else if (raiseT > 0 || (rounds[curR] && rounds[curR].tele && !rounds[curR].answered)) { ax = 100; ay = -150; }
    else { var sw = Math.sin((beatT / SPB) * Math.PI * 2) * 30; ax = 110; ay = 40 + sw; }
    for (var s = -1; s <= 1; s += 2) {
      game.draw.line(x + s * 60, y - 10 - bounce, x + s * ax, y + ay - bounce, C.violet, 26);
      game.draw.circle(x + s * ax, y + ay - bounce, 24, C.skin);
    }
    if (signalT > 0) {
      game.draw.circle(x, y - 10, 140 + (1 - signalT) * 220, C.violet, 0.2 * signalT);
      game.draw.circle(x, y - 10, 100 + (1 - signalT) * 120, C.white, 0.35 * signalT);
    }
  }

  // 客席(後ろ姿の丸い頭の列)。手拍子の拍に一斉に手が上がる
  var ROWS = [
    { y: SEAT_Y + 60, n: 6, r: 52, col: C.teal },
    { y: SEAT_Y + 200, n: 5, r: 60, col: C.butter },
    { y: SEAT_Y + 360, n: 6, r: 66, col: C.coral },
    { y: SEAT_Y + 530, n: 5, r: 72, col: C.teal },
  ];
  function drawAudience(t) {
    var up = clapT > 0;
    for (var rI = 0; rI < ROWS.length; rI++) {
      var row = ROWS[rI];
      var span = W - 160;
      for (var i = 0; i < row.n; i++) {
        var x = 80 + span * (i + 0.5) / row.n + (rI % 2 ? 0 : 20);
        if (rI === 3 && i === 2) continue;           // 通路
        var y = row.y + (up ? -6 : 0);
        blob(x, y, row.r, row.col, up ? 0.3 : 0);
        if (up) {
          var hy = y - row.r - 30;
          game.draw.circle(x - 14, hy, row.r * 0.28, C.skin);
          game.draw.circle(x + 14, hy, row.r * 0.28, C.skin);
          game.draw.circle(x, hy - 6, row.r * 0.55 * (clapT / 0.22), C.white, 0.6);
        }
      }
    }
  }

  // 客席係の少年(ドット絵・2フレーム: 待つ / 書く)
  var USHER = [
    ['...cccc.....', '..cccccc....', '..ccccccccc.', '...ffff.....', '...fefff....', '...ffff.....', '..uuuuuu....', '.uuuuuuuu...',
      '.uuuuubbbbb.', '.uuuuubwwwb.', '.uuuuubwwwb.', '.uuuuubbbbb.', '..uuuuuu....', '..uu..uu....', '..uu..uu....', '..kk..kkk...'],
    ['...cccc.....', '..cccccc....', '..ccccccccc.', '...ffff.....', '...fefff....', '...ffff..p..', '..uuuuuu.p..', '.uuuuuuuup..',
      '.uuuuubbbbb.', '.uuuuubwwwb.', '.uuuuubwwwb.', '.uuuuubbbbb.', '..uuuuuu....', '..uu..uu....', '..uu..uu....', '..kk..kkk...'],
  ];
  var UPAL = { c: C.violet, f: C.skin, e: C.ink, u: C.violet, b: C.coral, w: C.white, k: C.ink, p: C.butter };
  function drawUsher(t) {
    var x = 150, y = USHER_Y;
    oval(x, y + 125, 110, 22, C.shadow, 0.15);
    var fr = writeT > 0 && Math.floor(t * 12) % 2 === 0 ? 1 : 0;
    var bob = Math.sin(t * 3) * 4;
    game.draw.sprite(USHER[fr], UPAL, x, y + bob, 15, { anchor: 'center' });
    // 記録板の拍手の数(正しく数えた回ごとに丸の列)
    for (var i = 0; i < tallies.length; i++) {
      for (var d = 0; d < tallies[i]; d++) game.draw.circle(290 + d * 34, USHER_Y + 30 + i * 32, 12, [C.coral, C.teal, C.butter, C.violet][i % 4]);
    }
  }

  // 数の玉: 予告でせり上がり、合図の拍の頭で押す
  function drawBalls(t) {
    var rd = rounds[curR];
    var n = rd ? rd.cands.length : 3;
    var show = rd && rd.tele;
    for (var i = 0; i < n; i++) {
      var p = rd ? ballPt(rd, i) : { x: W / 2 + (i - 1) * 300, y: BALL_Y };
      // 床の受け皿(常に見える)
      oval(p.x, p.y + 92, BALL_R, 26, C.shadow, 0.12);
      if (!show) { oval(p.x, p.y + 80, BALL_R * 0.9, 22, C.stageEdge, 1); continue; }
      var age = Math.min(1, (songT - rd.teleAt) / 0.25);
      var rise = 1 - Math.pow(1 - age, 3);
      var y = p.y + 90 - rise * 90;
      var col = [C.coral, C.teal, C.butter, C.violet][i % 4];
      var r = BALL_R * (0.4 + rise * 0.6);
      if (rd.answered) {
        if (i === rd.correct) col = C.ok;
        else if (i === rd.pick) col = C.red;
        else { r *= 0.8; col = C.stageEdge; }
      }
      var wob = !rd.answered ? Math.sin(t * 9 + i) * 3 : 0;
      if (flashT > 0 && i === flashBall) { r *= 1 + (flashT / HIT_STOP) * 0.3; col = Math.floor(t * 20) % 2 ? C.white : C.red; }
      blob(p.x, y + wob, r, col, 0);
      if (!rd.answered) game.draw.circle(p.x, y + wob, r + 8, C.white, 0.25 + 0.2 * Math.sin(t * 12));
      label(rd.cands[i] + '', p.x, y + wob + 30, 92 * (0.4 + rise * 0.6), i === rd.correct && rd.answered ? C.white : C.ink);
      if (rd.answered && i === rd.correct && rd.result !== 'ok') game.draw.circle(p.x, y, r + 20, C.ok, 0.25 + 0.2 * Math.sin(t * 14));
    }
  }

  // 文字の下敷き(白い丸角の帯)
  function pill(y) {
    game.draw.rect(W / 2 - 300, y - 80, 600, 120, C.white, 0.92);
    game.draw.circle(W / 2 - 300, y - 20, 60, C.white, 0.92);
    game.draw.circle(W / 2 + 300, y - 20, 60, C.white, 0.92);
  }

  function drawScene(t) {
    drawHall(t);
    drawSinger(t);
    drawAudience(t);
    drawUsher(t);
    drawBalls(t);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, HUD_H, C.white, 0.85);
    label('SCORE ' + score, 50, 96, 52, C.ink, 'left');
    label('BEST ' + prevBest, 50, 164, 30, C.violet, 'left');
    label(corrects + ' / ' + ROUNDS, W - 50, 96, 54, C.teal, 'right');
    for (var m = 0; m < MISS_MAX; m++) game.draw.circle(W - 150 + m * 64, 160, 18, m < misses ? C.red : C.stageEdge);
    game.draw.rect(0, HUD_H - 8, W, 8, C.stageEdge);
    game.draw.rect(0, HUD_H - 8, W * Math.min(1, songT / (endBeat * SPB)), 8, C.violet);
  }

  // ---- ATTRACT: 実ロジックで 4回の手拍子を数えて正しい玉(4) → 抜けのある5回で違う玉を押してMISS ----
  var demo = { t: 0, press: 0, x: W / 2, y: BALL_Y + 200, done: {} };
  var DEMO_BEATS = 14;
  var DEMO_PICK = [1, 2];                 // 1回目は正解の玉、2回目はわざと1つ多い玉
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % (DEMO_BEATS * SPB);
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; }
    var rd = rounds[curR];
    var tx = W / 2 + 160, ty = BALL_Y + 240;
    if (rd && rd.tele && !rd.answered) { var bp = ballPt(rd, DEMO_PICK[curR]); tx = bp.x + 20; ty = bp.y + 10; }
    demo.x += (tx - demo.x) * Math.min(1, dt * 9);
    demo.y += (ty - demo.y) * Math.min(1, dt * 9);
    if (rd && rd.tele && !rd.answered && !demo.done[curR] && songT + dt >= rd.stop * SPB - 0.005) {
      demo.done[curR] = true; demo.press = 0.2;
      var p = ballPt(rd, DEMO_PICK[curR]);
      answer(p.x, p.y);
    }
    stepPlay(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (clapT > 0) clapT -= dt;
    if (beatPulse > 0) beatPulse -= dt * 3;
    if (signalT > 0) signalT -= dt * 1.6;
    if (raiseT > 0) raiseT -= dt;
    if (writeT > 0) writeT -= dt;
    if (demo.press > 0) demo.press -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.x, demo.y, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, HUD_H, C.white, 0.85);
      label(GAME_TITLE, W / 2, 112, 88 + Math.sin(t * 3) * 3, C.violet);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.coral);
      pill(MID_Y);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, MID_Y, 50, C.coral);
      else label('TAP TO START', W / 2, MID_Y, 46, C.violet);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      var ry = Math.round(H * 0.27);
      game.draw.rect(80, ry, W - 160, 600, C.white, 0.94);
      game.draw.rect(80, ry, W - 160, 10, won ? C.teal : C.red);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, ry + 130, 100, won ? C.teal : C.red);
      label('SCORE ' + score, W / 2, ry + 230, 58, C.ink);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, ry + 310, 34, C.violet);
      label(corrects + ' / ' + ROUNDS, W / 2, ry + 390, 52, C.teal);
      if (won && score > prevBest) label('NEW RECORD', W / 2, ry + 490, 54, C.coral);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, ry + 490, 42, C.coral);
      if (!won) label('あと' + Math.max(1, ROUNDS - 1 - corrects) + '回!', W / 2, ry - 40, 54, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, ry + 680, 40, C.violet);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, correct: corrects, perfect: perfects, good: goods, miss: misses };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) startClock();
    } else {
      stepPlay(dt);
    }

    drawScene(t);
    drawHud();
    if (readyT > 0) { pill(MID_Y); label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MID_Y + 20, 110, C.coral); }
    if (over && won) { pill(MID_Y); label('FINISH', W / 2, MID_Y + 20, 100, C.violet); }
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
