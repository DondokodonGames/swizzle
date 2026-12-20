// K-X-0035-conduit-pulse-hold.js
// コンジットパルスホールド — 伸びてくる送電ラインの短点はタップ、長い帯は押しっぱなしで送電する
// 操作: ラインが点(短)ならタップ、帯(長)なら帯の間ずっと指を押さえ続けて離す
// 終わり: 規定8区画を全て正しく送電できれば成功。取りこぼせば失敗
// @mechanic: hold_duration
// @theme: power_line_lineman
// 世界観: 嵐の夜の送電線技師。判定ラインまで伸びてくる導線を、短い区画はタップで、長い区画は押さえ続けて通電させる
// 残るもの: 正誤(CLEAR/GAME OVER) + 送電できた区画数
// スタイル: PIXEL HD
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // PIXEL HD: 高解像ピクセル、なめらかなグラデーション、鋭いグロー
  var C = {
    bg: '#0a0f1a', bg2: '#121b30', line: '#233252', judge: '#ffd23f',
    note: '#3fd8ff', noteGlow: '#0c3a55', hold: '#4dffb0', holdGlow: '#0c4a3a',
    good: '#39ff6a', bad: '#ff4455', gold: '#ffe066', white: '#ffffff', ink: '#050810',
  };

  var GAME_TITLE = 'CONDUIT PULSE';
  var TOTAL = 8;
  var CX = W * 0.5;
  var JUDGE_Y = H * 0.66;
  var SPAWN_Y = H * 0.16;
  var TRAVEL = 1.05;
  var HOLD_LENGTH = 0.52;
  var WINDOW = 0.13;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var solved, done, endWait, finished, seg, round, holdId;
  var ready, hitStop;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var LINEMAN = ['..yyyy..', '.yyyyyy.', '..ssss..', '..skss..', '...ss...', '..oooo..', '.oobboo.', '.oobboo.', '..b..b..'];
  var CREW = { y: '#ffd26d', s: '#e4b08d', k: C.ink, o: '#e89654', b: '#37435d' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#121d36'], [0.62, '#39495a'], [1, C.bg]]);
    var t = game.time.elapsed;
    for (var i = 0; i < 46; i++) {
      var x = ((i * 103 - t * 145) % W + W) % W;
      var y = 245 + (i * 157 + t * 600) % (H - 245);
      game.draw.rect(x, y, 3, 12 + i % 3 * 7, '#7795b3', 0.23);
    }
    for (var tower = 0; tower < 2; tower++) {
      var x = tower ? 925 : 155;
      game.draw.line(x - 84, H * 0.86, x, H * 0.27, '#192635', 19);
      game.draw.line(x + 84, H * 0.86, x, H * 0.27, '#192635', 19);
      for (var r = 0; r < 4; r++) {
        var y = H * (0.40 + r * 0.115), span = 31 + r * 12;
        game.draw.line(x - span, y, x + span, y, '#1d2c3d', 12);
      }
    }
    game.draw.rect(CX - 114, SPAWN_Y - 36, 228, JUDGE_Y - SPAWN_Y + 145, C.ink, 0.74);
    game.draw.line(CX, SPAWN_Y - 30, CX, JUDGE_Y + 96, '#506481', 11);
    game.draw.rect(CX - 143, JUDGE_Y - 34, 286, 68, C.ink);
    game.draw.rect(CX - 133, JUDGE_Y - 25, 266, 50, '#546678');
    game.draw.line(CX - 121, JUDGE_Y, CX + 121, JUDGE_Y, C.judge, 9);
    for (var block = 0; block < TOTAL; block++) {
      var bx = 112 + block * 117, by = H * 0.91 - (block * 21) % 62;
      game.draw.rect(bx - 42, by, 84, H - by, '#192534');
      game.draw.rect(bx - 32, by - 8, 64, 8, '#374760');
      for (var floor = by + 19; floor < H - 12; floor += 40) {
        game.draw.rect(bx - 25, floor, 13, 22, block < solved ? '#f4ce78' : '#364860');
        game.draw.rect(bx + 12, floor, 13, 22, block < solved ? '#f4ce78' : '#364860');
      }
    }
    game.draw.line(W * 0.66, JUDGE_Y + 86, W * 0.91, JUDGE_Y + 86, '#b79e79', 13);
    game.draw.sprite(LINEMAN, CREW, W * 0.80, JUDGE_Y - 4, 20, { anchor: 'center' });
  }

  function newSeg(isHold, dur) {
    return { hold: isHold, t: 0, dur: dur, resolved: false };
  }

  function initGame() {
    solved = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; round = 0; holdId = null;
    seg = newSeg(false, TRAVEL);
  }

  function segY(s) { return SPAWN_Y + (JUDGE_Y - SPAWN_Y) * s.t / s.dur; }

  function succeedSeg() {
    solved++; hitStop = 0.1; holdId = null;
    game.feedback.good(CX, JUDGE_Y, { text: seg.hold ? 'GOOD' : 'PERFECT', color: C.good });
    game.fx.burst(CX, JUDGE_Y, { color: C.gold, count: 14, speed: 300 });
    game.audio.play('se_good', 0.35);
    if (solved >= TOTAL) { ok = true; finished = true; finish(); return; }
    round++;
    var isHold = round % 2 === 1;
    seg = newSeg(isHold, isHold ? TRAVEL * 1.1 : Math.max(0.6, TRAVEL - round * 0.03));
  }

  function failSeg() {
    hitStop = 0.35; holdId = null;
    game.feedback.bad(CX, JUDGE_Y, { text: 'MISS' });
    game.audio.play('se_bad', 0.4);
    ok = false; finished = true; finish();
  }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || hitStop > 0 || done || seg.resolved || holdId !== null) return;
    if (Math.abs(seg.t - seg.dur) > WINDOW) { seg.resolved = true; failSeg(); return; }
    if (seg.hold) {
      holdId = id;
      game.audio.tone(165, HOLD_LENGTH, { wave: 'triangle', volume: 0.13 });
    } else {
      seg.resolved = true;
      game.audio.tone(640, 0.09, { wave: 'sine', volume: 0.18 });
      succeedSeg();
    }
  });

  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || holdId === null || id !== holdId || seg.resolved || done) return;
    seg.resolved = true;
    if (Math.abs(seg.t - seg.dur - HOLD_LENGTH) <= WINDOW) succeedSeg();
    else failSeg();
  });

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawSeg(s) {
    if (!s) return;
    var y = segY(s);
    var tail = s.hold ? (JUDGE_Y - SPAWN_Y) * HOLD_LENGTH / s.dur : 0;
    var held = state === S.ATTRACT ? demo.press && s.hold : holdId !== null;
    var release = held && Math.abs(s.t - s.dur - HOLD_LENGTH) <= WINDOW;
    var open = Math.abs(s.t - s.dur) <= WINDOW;
    if (s.hold) {
      game.draw.line(CX, y, CX, y - tail, C.holdGlow, 43);
      game.draw.line(CX, y, CX, y - tail, held ? C.white : C.hold, 23);
      game.draw.circle(CX, y - tail, 24, release ? C.gold : C.hold);
    }
    game.draw.circle(CX, y, 28, open ? C.white : s.hold ? C.hold : C.note);
    if (open || release) game.draw.circle(CX, JUDGE_Y, 58, C.judge, 0.22);
    if (held) {
      var progress = Math.max(0, Math.min(1, (s.t - s.dur) / HOLD_LENGTH));
      game.draw.rect(CX - 165, JUDGE_Y + 100, 330, 14, C.ink);
      game.draw.rect(CX - 165, JUDGE_Y + 100, 330 * progress, 14, C.hold);
    }
    var action = release ? '帯の終点で離す' : held ? '押したまま' : s.hold ? '帯の先頭で長押し' : '点が線に重なったらタップ';
    txt(action, CX, H * 0.81, 43, release || open ? C.gold : C.white);
  }

  var demo = { t: 0, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var duration = TRAVEL + HOLD_LENGTH + 0.30;
    var cycle = Math.floor(demo.t / duration);
    seg.hold = cycle % 2 !== 0;
    seg.t = Math.min(demo.t % duration, seg.hold ? TRAVEL + HOLD_LENGTH : TRAVEL + 0.1);
    demo.press = seg.t >= TRAVEL && seg.t < TRAVEL + (seg.hold ? HOLD_LENGTH : 0.09);
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawSeg(seg);
      game.draw.hand(CX + 67, JUDGE_Y + 54, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.white);
      txt('8区画をつないで街に送電', CX, H * 0.20, 38, C.gold);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(solved + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - solved) + '区画!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(solved * 12, { solved: solved, total: TOTAL });
        else game.end.failure({ solved: solved, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      seg.t += dt;
      var deadline = seg.dur + (seg.hold && holdId !== null ? HOLD_LENGTH : 0) + WINDOW;
      if (seg.t > deadline && !seg.resolved) {
        seg.resolved = true;
        failSeg();
      }
    }

    bg();
    if (!finished) drawSeg(seg);

    txt(solved + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (solved / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
