// K-X-0028-rival-accuracy-duel.js
// ライバルアキュラシーデュエル — 同じ譜面を上下に分かれたライバルと同時に叩き、正確さで得点を競う
// 操作: 下段の自分のラインに音符が重なった瞬間にタップする。上段はライバルが自動で演奏する
// 終わり: 全12音符を終えた時点で自分の得点がライバルを上回れば成功。届かなければ失敗
// @mechanic: duel_2p
// @theme: rival_accuracy_duel
// 世界観: 一台の筐体を上下に分けた対戦演奏台。同じ譜面が上下同時に流れ、上段のライバルと下段の自分、正確に打てた分だけ得点が積み上がる
// 残るもの: 正誤(CLEAR/GAME OVER) + 自分とライバルの得点
// スタイル: HD POST 3D
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HD POST 3D: 深い陰影とハイライトの帯、少し彩度を落とした質感
  var C = {
    bg: '#0e1420', bg2: '#060a12', panel: '#182236', accent: '#3fa0ff',
    rival: '#ff5f6d', good: '#4dff8a', bad: '#ff4d5e', gold: '#ffd400',
    white: '#eef3fb', ink: '#03060c',
  };

  var GAME_TITLE = 'RIVAL BEAT';
  var TOTAL = 12;
  var CX = W * 0.5;
  var R_LINE = H * 0.30, R_SPAWN = H * 0.14;
  var P_LINE = H * 0.80, P_SPAWN = H * 0.56;
  var MID = H * 0.5;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var round, note, playerScore, rivalScore, rivalResult, rivalFlashed, flashP, flashR;
  var done, endWait, finished, ready;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PLAYER_S = ['...hhh...', '..hhhhh..', '..sssss..', '..sksks..', '...sss...', '..bbbbb..', '.bbbbbbb.', 'bb.bbb.bb'];
  var RIVAL_S = ['..hhhhh..', '.hhhhhhh.', '..sssss..', '..skkks..', '...sss...', '..bbbbb..', '.bbbbbbb.', 'bb.bbb.bb'];

  function beatDur(i) { return Math.max(1.15, 1.5 - i * (0.35 / (TOTAL - 1))); }

  function newNote() { return { t: 0, dur: beatDur(round), resolved: false }; }

  function bg() {
    game.draw.gradient(0, H, [[0, '#302233'], [0.5, '#151827'], [1, '#172c46']]);
    for (var side = -1; side <= 1; side += 2) {
      var x = CX + side * 440 - 36;
      game.draw.rect(x, 0, 72, H, '#725043');
      for (var i = 0; i < 5; i++) game.draw.rect(x + 9 + i * 13, 0, 2, H, '#976545', 0.58);
      game.draw.rect(x + (side < 0 ? 60 : 0), 0, 12, H, C.ink);
    }
    game.draw.rect(122, MID - 13, W - 244, 26, '#835642');
    game.draw.rect(122, MID - 14, W - 244, 4, '#c39565');
  }

  function drawLane(rival, flashHot) {
    var color = rival ? C.rival : C.accent;
    var y = rival ? R_LINE : P_LINE, spawn = rival ? R_SPAWN : P_SPAWN;
    var p = note ? note.t / note.dur : 0;
    var waiting = note && !(rival ? rivalFlashed : note.resolved) && !finished;
    var near = waiting && p >= 0.9 && p <= 1.1;
    game.draw.rect(CX - 218, spawn - 31, 436, y - spawn + 140, C.ink);
    game.draw.rect(CX - 204, spawn - 18, 408, y - spawn + 115, C.panel);
    game.draw.rect(CX - 105, spawn - 18, 210, y - spawn + 115, '#111c2d');
    game.draw.rect(CX - 191, y - 29, 382, 58, flashHot ? C.white : near ? color : '#52627c');
    game.draw.rect(CX - 177, y - 21, 354, 42, '#151b2b');
    for (var lamp = 0; lamp < 3; lamp++) {
      var padX = CX - 154 + lamp * 154;
      game.draw.circle(padX, y, 10, flashHot ? C.white : color, flashHot || near ? 1 : 0.40);
    }
    if (waiting) {
      var ny = spawn + (y - spawn) * Math.min(1.25, p);
      game.draw.circle(CX, ny, 43, C.ink);
      game.draw.circle(CX, ny, 34, color);
      game.draw.circle(CX, ny, 17, near ? C.white : '#ced9ec', 0.85);
    }
    var x = CX + (rival ? 305 : -305);
    game.draw.sprite(rival ? RIVAL_S : PLAYER_S, { h: '#222130', s: '#d8a280', k: C.ink, b: color }, x, y - 110, 15, { anchor: 'center' });
    game.draw.line(x, y - 63, x + (rival ? -39 : 39), y - (flashHot ? 8 : 43), color, 17);
    txt(rival ? 'ライバル' : 'あなた', x, y + 33, 34, color);
  }

  function drawRival(flashHot) { drawLane(true, flashHot); }
  function drawPlayer(flashHot) { drawLane(false, flashHot); }

  function initGame() {
    round = 0; note = newNote(); playerScore = 0; rivalScore = 0;
    rivalResult = null; rivalFlashed = false; flashP = 0; flashR = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8;
  }

  function rollRival() {
    var r = Math.random();
    if (r < 0.62) return { grade: 2, pts: 100 };
    if (r < 0.9) return { grade: 1, pts: 55 };
    return { grade: 0, pts: 0 };
  }

  function checkEnd() {
    if (round >= TOTAL) {
      ok = playerScore > rivalScore;
      finished = true; finish(); return true;
    }
    return false;
  }

  function resolvePlayer() {
    if (state !== S.PLAYING || ready > 0 || done || finished || !note || note.resolved) return;
    note.resolved = true;
    var ratio = note.t / note.dur;
    flashP = 0.15;
    if (ratio >= 0.9 && ratio <= 1.1) {
      playerScore += 100;
      game.audio.tone(660, 0.12, { wave: 'triangle', volume: 0.18 });
      game.feedback.good(CX, P_LINE, { text: 'PERFECT', color: C.gold });
    } else if (ratio >= 0.7 && ratio <= 1.3) {
      playerScore += 55;
      game.audio.tone(523, 0.10, { wave: 'triangle', volume: 0.15 });
      game.feedback.good(CX, P_LINE, { text: 'GOOD', color: C.good });
    } else {
      game.feedback.bad(CX, P_LINE, { text: 'MISS' });
    }
  }

  function advance() {
    round++;
    if (checkEnd()) return;
    note = newNote();
    rivalResult = rollRival();
    rivalFlashed = false;
  }

  game.onPress(function(x, y) { if (y >= MID) resolvePlayer(); });

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); rivalResult = rollRival(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  var demo = { t: 0, gx: CX, gy: P_LINE, press: false, n: null, did: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.0;
    if (cyc < dt || demo.t <= dt) { demo.n = newNote(); demo.n.dur = 1.7; demo.did = false; rivalFlashed = false; }
    demo.n.t += dt;
    note = demo.n;
    demo.gx = CX + Math.sin(game.time.elapsed * 2.3) * 12;
    demo.gy = P_LINE + Math.cos(game.time.elapsed * 2.0) * 8;
    var ratio = demo.n.t / demo.n.dur;
    demo.press = ratio > 0.99 && ratio < 1.1;
    if (demo.press && !demo.did) { demo.did = true; flashP = 0.15; game.feedback.good(CX, P_LINE, { text: 'PERFECT', color: C.gold }); }
    if (ratio >= 0.96 && !rivalFlashed) { rivalFlashed = true; flashR = 0.15; }
  }

  game.onUpdate(function(dt) {
    if (flashP > 0) flashP -= dt;
    if (flashR > 0) flashR -= dt;
    if (state === S.ATTRACT) {
      if (round === undefined) initGame();
      bg();
      stepDemo(dt);
      drawRival(flashR > 0);
      drawPlayer(flashP > 0);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, CX, H * 0.06, 66, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), CX, H * 0.09, 30, C.gold);
      txt('下段で音符とラインが重なったら押す', CX, H * 0.46, 37, C.white);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.96, 36, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.96, 24, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawRival(false);
      drawPlayer(false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.42, 54, ok ? C.good : C.bad);
      txt('YOU ' + playerScore, W / 2, H * 0.46, 32, C.accent);
      txt('RIVAL ' + rivalScore, W / 2, H * 0.53, 32, C.rival);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.96, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(playerScore, { playerScore: playerScore, rivalScore: rivalScore });
        else game.end.failure({ playerScore: playerScore, rivalScore: rivalScore });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      note.t += dt;
      var ratio = note.t / note.dur;
      if (rivalResult && !rivalFlashed && ratio >= 1) {
        rivalFlashed = true;
        flashR = rivalResult.pts ? 0.15 : 0;
        rivalScore += rivalResult.pts;
        var grade = ['MISS', 'GOOD', 'PERFECT'][rivalResult.grade];
        game.fx.popup(grade, CX, R_LINE + 124, { color: C.rival, size: 42 });
        if (rivalResult.grade > 0) game.audio.tone(330, 0.10, { wave: 'triangle', volume: 0.12 });
      }
      if (ratio > 1.3 && !note.resolved) resolvePlayer();
      if (note.resolved && rivalFlashed && ratio >= 1.22) advance();
    }

    bg();
    drawRival(flashR > 0);
    drawPlayer(flashP > 0);

    txt('YOU ' + playerScore + '  RIVAL ' + rivalScore, W / 2, H * 0.44, 26, C.white);
    txt(round + ' / ' + TOTAL, W / 2, H * 0.06, 28, C.white);
    game.draw.rect(60, H * 0.47, W - 120, 14, C.ink, 0.5);
    game.draw.rect(60, H * 0.47, (W - 120) * (round / TOTAL), 14, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.60, 54, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
