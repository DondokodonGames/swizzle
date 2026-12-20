// K-X-0026-dual-string-button.js
// デュアルストリングボタン — 音符に合わせて右手でボタンを押しながら、左手で弦をかき鳴らす
// 操作: 右半分は流れる音符が判定ラインに来た瞬間タップ。左半分は弦が光ったら素早く横に指をドラッグしてかき鳴らす
// 終わり: 両方の役目をやり切れば成功。見逃し累計4回で失敗
// @mechanic: coop_2zone
// @theme: dual_string_button
// 世界観: 路上に立つ一人の弾き語り。右手は判定ラインに合わせてフレットボタンを押さえ、左手は光る弦をかき鳴らす。両手を同時に操って一曲を弾き切る
// 残るもの: 正誤(CLEAR/GAME OVER) + 押せた音符数とかき鳴らせた回数
// スタイル: 90s BIG SPRITE
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s BIG SPRITE: 大きめのブロック単位、濃い縁取りと単純な陰影
  var C = {
    bg: '#20161c', bg2: '#120b10', panel: '#3a2530', accent: '#ff9d3f',
    string: '#5fd3ff', good: '#4dff8a', bad: '#ff4d5e', gold: '#ffd400',
    white: '#f6efe9', ink: '#0a0608',
  };

  var GAME_TITLE = 'DUAL STRING';
  var RX = W * 0.72, LX = W * 0.28;
  var LINE_Y = H * 0.74, SPAWN_Y = H * 0.24;
  var STRING_Y0 = H * 0.55, STRING_Y1 = H * 0.85;
  var TOTAL_NOTES = 10, TOTAL_STRUMS = 5, MISS_LIMIT = 4;
  var STRUM_WINDOW = 1.0;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var rightRound, rightHits, note, strumIdx, strumHits, strumActive, strumWinT, misses, score, playT;
  var pressLeftId, pressLeftX;
  var done, endWait, finished, ready, hitStop, flashLine, flashString;
  var STRUM_TIMES;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var BUSKER = [
    '....hhhh....', '...hhhhhh...', '...hssssh...', '...ssksks...',
    '....ssss....', '...jjssjj...', '..jjsrrjjj..', '.jjjjrjjjjj.',
    '.jjjjrjjjjj.', '..jjjrjjjj..', '...jjjjjj...', '...kk..kk...'
  ];
  var BUSKER_COLORS = { h: '#30252b', s: '#dca480', k: '#20151c', j: '#336e78', r: '#e8a14e' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#17162b'], [0.58, '#483043'], [1, '#221b28']]);
    for (var i = 0; i < 8; i++) {
      var x = i * 145 - 20, roof = 280 + (i * 79) % 210;
      game.draw.rect(x, roof, 138, H * 0.426 - roof, '#292435');
      for (var floor = roof + 50; floor < H * 0.393; floor += 113) {
        game.draw.rect(x + 22, floor, 25, 48, '#745148');
        game.draw.rect(x + 75, floor, 25, 48, '#a47753');
      }
    }
    game.draw.rect(0, H * 0.426, W, H * 0.574, '#302733');
    for (var row = 0; row < 7; row++) game.draw.rect(0, H * 0.426 + row * 30 + row * row * 17, W, 4, '#52404a');
    game.draw.rect(RX - 130, SPAWN_Y - 30, 260, LINE_Y - SPAWN_Y + 60, C.ink, 0.68);
  }

  function newNote() { return { t: 0, dur: 1.05 }; }

  function drawRight() {
    var lit = note && note.t >= note.dur * 0.75 && note.t <= note.dur * 1.25;
    game.draw.rect(RX - 140, LINE_Y - 22, 280, 44, C.ink);
    game.draw.rect(RX - 135, LINE_Y - 6, 270, 12, flashLine > 0 ? C.white : lit ? C.accent : '#9c8084');
    if (note && !finished) {
      var p = Math.min(1.3, note.t / note.dur);
      var y = SPAWN_Y + (LINE_Y - SPAWN_Y) * p;
      game.draw.circle(RX, y, 44, C.ink);
      game.draw.circle(RX, y, 34, lit ? C.white : C.accent);
    }
    txt('右 · ラインでタップ', RX, H * 0.83, 37, C.white);
  }

  function drawLeft() {
    var hot = strumActive || flashString > 0;
    game.draw.rect(LX - 125, STRING_Y0 - 70, 250, STRING_Y1 - STRING_Y0 + 70, C.ink, 0.78);
    for (var i = 0; i < 6; i++) {
      var x = LX - 86 + i * 34;
      var wave = flashString > 0 ? Math.sin(game.time.elapsed * 88 + i) * 12 : 0;
      game.draw.line(x, STRING_Y0 - 43, x + wave, (STRING_Y0 + STRING_Y1) / 2, hot ? C.white : C.string, hot ? 6 : 3);
      game.draw.line(x + wave, (STRING_Y0 + STRING_Y1) / 2, x, STRING_Y1 - 12, hot ? C.white : C.string, hot ? 6 : 3);
    }
    if (strumActive) {
      var y = STRING_Y0 + 88;
      game.draw.line(LX - 104, y, LX + 104, y, C.gold, 12);
      for (var d = -1; d <= 1; d += 2) {
        game.draw.line(LX + d * 104, y, LX + d * 69, y - 31, C.gold, 12);
        game.draw.line(LX + d * 104, y, LX + d * 69, y + 31, C.gold, 12);
      }
    }
    txt('左 · 光ったら横にスワイプ', LX, H * 0.89, 34, C.white);
  }

  function drawBusker() {
    var x = W * 0.30, y = H * 0.34 + Math.sin(game.time.elapsed * 2.4) * 6;
    game.draw.circle(x, y, 168, '#d09a65', 0.10);
    game.draw.rect(x - 96, H * 0.414, 192, 11, C.ink, 0.64);
    game.draw.sprite(BUSKER, BUSKER_COLORS, x, y, 23, { anchor: 'center' });
    game.draw.circle(x - 33, y + 29, 58, '#ad633d');
    game.draw.circle(x - 2, y + 15, 44, '#c9854f');
    game.draw.circle(x - 10, y + 18, 17, C.ink);
    game.draw.line(x - 10, y + 18, x + 143, y - 26, '#86533f', 22);
    game.draw.line(x - 53, y + 30, x + 143, y - 26, '#efd5a9', 4);
  }

  function playStrum() {
    if (state !== S.PLAYING) return;
    [164.81, 246.94, 329.63].forEach(function (pitch) {
      game.audio.tone(pitch, 0.22, { wave: 'triangle', volume: 0.10 });
    });
  }

  function scheduleStrums() {
    STRUM_TIMES = [];
    for (var i = 0; i < TOTAL_STRUMS; i++) STRUM_TIMES.push(1.4 + i * 2.9);
  }

  function initGame() {
    rightRound = 0; rightHits = 0; note = newNote();
    strumIdx = 0; strumHits = 0; strumActive = false; strumWinT = 0;
    misses = 0; score = 0; playT = 0;
    pressLeftId = null; pressLeftX = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; flashLine = 0; flashString = 0;
    scheduleStrums();
  }

  function checkEnd() {
    if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); return true; }
    if (rightRound >= TOTAL_NOTES && strumIdx >= TOTAL_STRUMS) { ok = true; finished = true; finish(); return true; }
    return false;
  }

  function resolveRight() {
    if (state !== S.PLAYING || ready > 0 || done || finished || !note) return;
    var ratio = note.t / note.dur;
    if (ratio >= 0.75 && ratio <= 1.25) {
      rightHits++; score += 80;
      flashLine = 0.15; hitStop = 0.06;
      game.feedback.good(RX, LINE_Y, { text: 'GOOD', color: C.good });
      game.audio.tone(329.63, 0.14, { wave: 'triangle', volume: 0.19 });
    } else {
      misses++; hitStop = 0.2;
      game.feedback.bad(RX, LINE_Y, { text: 'MISS' });
    }
    rightRound++;
    if (rightRound === Math.ceil(TOTAL_NOTES / 2)) { game.fx.popup('HALFWAY!', RX, LINE_Y - 260, { color: C.gold, size: 32 }); game.audio.play('se_milestone', 0.4); }
    if (checkEnd()) return;
    note = rightRound < TOTAL_NOTES ? newNote() : null;
  }

  function resolveStrum(dx) {
    strumActive = false;
    pressLeftId = null;
    if (Math.abs(dx) >= 120) {
      strumHits++; score += 120;
      flashString = 0.2; hitStop = 0.08;
      game.feedback.good(LX, STRING_Y0, { text: 'NICE', color: C.gold });
      playStrum();
    } else {
      misses++; hitStop = 0.2;
      game.feedback.bad(LX, STRING_Y0, { text: 'MISS' });
    }
    strumIdx++;
    checkEnd();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || done || finished) return;
    if (x >= W * 0.5) { resolveRight(); return; }
    if (!strumActive || pressLeftId !== null) return;
    pressLeftId = id;
    pressLeftX = x;
  });
  game.onMove(function(x, y, id) {
    if (!done && strumActive && id === pressLeftId && Math.abs(x - pressLeftX) >= 120) resolveStrum(x - pressLeftX);
  });
  game.onRelease(function(x, y, id) {
    if (id === pressLeftId) pressLeftId = null;
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  var demo = { t: 0, gx: RX, gy: LINE_Y, press: false, side: 'r', n: null, did: false, sx: LX };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.8;
    if (cyc < dt || demo.t <= dt) { demo.n = newNote(); demo.n.dur = 1.0; demo.did = false; demo.side = 'r'; strumActive = false; }
    if (cyc < 1.3) {
      demo.side = 'r';
      demo.n.t += dt;
      note = demo.n;
      var ratio = demo.n.t / demo.n.dur;
      demo.gx = RX + Math.sin(game.time.elapsed * 2.4) * 10;
      demo.gy = LINE_Y + Math.cos(game.time.elapsed * 2) * 8;
      demo.press = ratio > 0.8 && ratio < 1.0;
      if (demo.press && !demo.did) { demo.did = true; flashLine = 0.15; game.feedback.good(RX, LINE_Y, { text: 'GOOD', color: C.good }); }
    } else {
      if (demo.side !== 'l') { demo.side = 'l'; demo.did = false; note = null; }
      var lp = (cyc - 1.3) / 1.5;
      strumActive = lp < 0.6;
      demo.gx = LX + Math.sin(lp * Math.PI * 3) * 90;
      demo.gy = STRING_Y0 + 60 + Math.sin(game.time.elapsed * 3) * 6;
      demo.press = lp < 0.6;
      if (lp >= 0.6 && !demo.did) { demo.did = true; flashString = 0.2; game.feedback.good(LX, STRING_Y0, { text: 'NICE', color: C.gold }); }
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (rightRound === undefined) initGame();
      bg();
      stepDemo(dt);
      drawRight();
      drawLeft();
      drawBusker();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 40, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.95, 36, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.95, 24, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawRight();
      drawLeft();
      drawBusker();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 46, ok ? C.good : C.bad);
      txt(rightHits + ' / ' + TOTAL_NOTES, W / 2, H * 0.13, 26, C.gold);
      txt(strumHits + ' / ' + TOTAL_STRUMS, W / 2, H * 0.17, 26, C.string);
      if (!ok) txt('あと' + Math.max(0, MISS_LIMIT - misses) + '!', W / 2, H * 0.22, 22, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.95, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(score, { rightHits: rightHits, strumHits: strumHits });
        else game.end.failure({ rightHits: rightHits, strumHits: strumHits });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      playT += dt;
      if (note) {
        note.t += dt;
        if (note.t / note.dur > 1.25) resolveRight();
      }
      if (done) return;
      if (!strumActive && strumIdx < TOTAL_STRUMS && STRUM_TIMES && playT >= STRUM_TIMES[strumIdx]) {
        strumActive = true; strumWinT = 0;
        game.audio.play('se_tap', 0.06);
      }
      if (strumActive) {
        strumWinT += dt;
        if (strumWinT > STRUM_WINDOW) { resolveStrum(0); }
      }
    }
    if (flashLine > 0) flashLine -= dt;
    if (flashString > 0) flashString -= dt;

    bg();
    drawBusker();
    drawRight();
    drawLeft();

    txt(rightHits + '/' + TOTAL_NOTES + '  ' + strumHits + '/' + TOTAL_STRUMS, W / 2, H * 0.06, 28, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * Math.max(0, (MISS_LIMIT - misses) / MISS_LIMIT), 16, C.accent);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 54, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
