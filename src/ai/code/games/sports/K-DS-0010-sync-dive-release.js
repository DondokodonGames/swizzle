// K-DS-0010-sync-dive-release.js
// シンクロダイブ — 息を溜めて構え、相方の合図とぴったり重なる瞬間に指を離して飛び込む
// 操作: 指を押さえて息を溜め、ゲージが示す合図の窓に入った瞬間に指を離して飛び込む
// 終わり: 合図の窓ぴったりで離せば成功(判定PERFECT/GOOD)。早すぎ/溜めすぎれば失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: synchronized_dive_pair
// 世界観: プールサイドに並んで立つ飛び込みペア。息を溜めながら構え、相方の合図とぴったり重なる瞬間に手を離して同時に飛び込む
// 残るもの: 正誤(CLEAR/GAME OVER) + 判定(PERFECT/GOOD/MISS)
// スタイル: SKEUOMORPH
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  var C = {
    good: '#2ecc71', bad: '#ff4757', gold: '#ffcc00', white: '#ffffff', ink: '#122430',
  };

  var GAME_TITLE = 'SYNC DIVE';
  var CX = W * 0.5, PLAT_Y = H * 0.42;
  var CHARGE_TIME = 1.5;
  var LO = 0.78, HI = 0.94, TIGHT_LO = 0.84, TIGHT_HI = 0.90;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;
  var grade = '';

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var DIVER = [
    '...ccc...', '..cccc...', '..csss...', '...sss...', '....s....',
    '..sskss..', '.sskkkss.', '.s.kkk.s.', '...kkk...', '...s.s...', '...s.s...', '..ss.ss..'
  ];
  var DIVER_COIL = [
    '.........', '.........', '....ccc..', '....ssss.', '...ksss..',
    '..kkkss..', '..kkkss..', '...ks.s..', '...ss.s..', '...s.ss..', '..ss.ss..'
  ];
  var DIVER_AIR = [
    '....s....', '....s....', '...sss...', '...ccc...', '...sss...',
    '...kkk...', '...kkk...', '...s.s...', '...s.s...', '...s.s...', '...s.s...'
  ];
  var PLAYER = { c: '#f4e3b2', k: '#b84342', s: '#a76554' };
  var PARTNER = { c: '#f4e3b2', k: '#255e94', s: '#d28e71' };
  var POOL_Y = H * 0.63;
  var DIVE_TIME = 0.68;
  var holding, charge, done, endWait, readyIn, pressId, diveAge, playerDelay, partnerDelay;

  function bg() {
    game.draw.gradient(0, H, [[0, '#d8edf2'], [0.5, '#8fb0bb'], [1, '#315276']]);
    for (var pane = 0; pane < 6; pane++) {
      game.draw.rect(pane * W / 6 + 10, H * 0.16, W / 6 - 20, H * 0.19, '#e9f5f2', 0.72);
      game.draw.line(pane * W / 6 + 20, H * 0.31, (pane + 1) * W / 6 - 16, H * 0.18, C.white, 8);
    }
    game.draw.rect(0, PLAT_Y + 46, W, POOL_Y - PLAT_Y - 46, '#4b6476');
    for (var col = 0; col < 14; col++) {
      for (var row = 0; row < 5; row++) {
        game.draw.rect(col * W / 14 + 2, PLAT_Y + 51 + row * 70, W / 14 - 4, 66,
          (row + col) % 3 ? '#b7d6de' : '#7eaab9');
      }
    }
    game.draw.rect(0, PLAT_Y, W, 54, '#f5f8ee');
    game.draw.rect(0, PLAT_Y + 44, W, 10, '#578291');
    game.draw.gradient(POOL_Y, H, [[0, '#72d2df'], [0.4, '#358fad'], [1, '#145178']]);
    for (var i = 0; i < 24; i++) {
      var x = (i * 137 + game.time.elapsed * 24) % W;
      var y = POOL_Y + 11 + (i * 47) % (H - POOL_Y);
      game.draw.line(x, y, x + 30 + i % 4 * 24, y, '#bcf5f7', 4);
    }
  }

  function initGame() {
    holding = false; charge = 0; done = false; endWait = 0; readyIn = 0.8;
    grade = ''; pressId = null; diveAge = null;
  }

  function beginHold(id) {
    if (readyIn > 0 || done || holding) return;
    holding = true;
    pressId = id;
    game.audio.tone(220, 0.5, { wave: 'sine', volume: 0.05, slide: 320 });
  }

  function startDive(c) {
    diveAge = 0;
    playerDelay = Math.max(0, c - (TIGHT_LO + TIGHT_HI) / 2) * CHARGE_TIME;
    partnerDelay = Math.max(0, (TIGHT_LO + TIGHT_HI) / 2 - c) * CHARGE_TIME;
  }

  function release() {
    if (!holding || done) return;
    holding = false;
    ok = charge >= LO && charge <= HI;
    grade = !ok ? 'MISS' : charge >= TIGHT_LO && charge <= TIGHT_HI ? 'PERFECT' : 'GOOD';
    startDive(charge);
    finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; }
  });
  game.onPress(function(x, y, id) { if (state === S.PLAYING) beginHold(id); });
  game.onRelease(function(x, y, id) { if (state === S.PLAYING && id === pressId) release(); });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    if (diveAge === null) game.audio.play('se_failure', 0.5);
    endWait = 2.25;
  }

  function stepCharge(dt) {
    if (!holding) return;
    var previous = charge;
    charge = Math.min(1, charge + dt / CHARGE_TIME);
    if (previous < LO && charge >= LO) {
      game.audio.tone('A5', 0.14, { wave: 'triangle', volume: 0.17 });
    }
    if (charge >= 1) release();
  }

  var demo = { t: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cycle = demo.t % 3.4;
    var target = (TIGHT_LO + TIGHT_HI) / 2;
    var holdSeconds = Math.max(0, cycle - 0.3);
    holding = cycle >= 0.3 && holdSeconds < target * CHARGE_TIME;
    charge = Math.min(target, holdSeconds / CHARGE_TIME);
    diveAge = cycle > 0.3 + target * CHARGE_TIME ? cycle - 0.3 - target * CHARGE_TIME : null;
    playerDelay = 0; partnerDelay = 0;
  }

  function drawDiver(x, palette, delay) {
    var t = diveAge === null ? -1 : diveAge - delay;
    if (t < 0) {
      game.draw.sprite(holding ? DIVER_COIL : DIVER, palette, x, PLAT_Y - 105, 19, { anchor: 'center' });
    } else if (t < DIVE_TIME) {
      var p = t / DIVE_TIME;
      var y = PLAT_Y - 105 + (POOL_Y - PLAT_Y + 130) * p * p - 95 * Math.sin(p * Math.PI);
      game.draw.sprite(DIVER_AIR, palette, x, y, 19, { anchor: 'center' });
    } else {
      var spread = (t - DIVE_TIME) * 260;
      var alpha = Math.max(0, 1 - spread / 220);
      for (var i = 0; i < 12; i++) {
        var angle = i * Math.PI / 11;
        game.draw.circle(x + Math.cos(angle) * spread, POOL_Y - Math.sin(angle) * spread * 0.67,
          10 - i % 3, C.white, alpha);
      }
    }
  }

  function drawScene() {
    bg();
    drawDiver(CX - 155, PLAYER, playerDelay);
    drawDiver(CX + 155, PARTNER, partnerDelay);
    var bx = W * 0.13, by = H * 0.76, bw = W * 0.74, bh = 46;
    game.draw.rect(bx, by, bw, bh, '#132d44');
    game.draw.rect(bx + bw * LO, by - 8, bw * (HI - LO), bh + 16, C.good);
    game.draw.rect(bx + bw * TIGHT_LO, by - 8, bw * (TIGHT_HI - TIGHT_LO), bh + 16, C.gold);
    game.draw.line(bx + bw * charge, by - 14, bx + bw * charge, by + bh + 14, C.white, 9);
    if (state !== S.RESULT && !done) {
      var cue = charge >= LO && charge <= HI ? 'いま離す！' : '長押しして、合図の帯で離す';
      txt(cue, CX, by - 45, 44, holding && charge >= LO && charge <= HI ? C.gold : C.white);
    }
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft = ROUND_DEADLINE;

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      roundTimeLeft = ROUND_DEADLINE;
      stepDemo(dt);
      drawScene();
      game.draw.hand(CX, H * 0.86, { press: holding, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.ink);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 38, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 26, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 46, ok ? C.good : C.bad);
      if (grade) txt(grade, W / 2, H * 0.13, 34, ok ? C.gold : C.bad);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 24, C.ink);
      return;
    }

    if (state === S.PLAYING && !done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; holding = false; grade = 'TIME UP'; finish(); }
    }
    if (done) {
      if (diveAge !== null) {
        var splashAt = DIVE_TIME + Math.max(playerDelay, partnerDelay);
        if (diveAge < splashAt && diveAge + dt >= splashAt) {
          game.audio.play('se_break', 0.25);
          game.audio.play(ok ? 'se_success' : 'se_failure', 0.35);
          if (ok) game.feedback.good(CX, POOL_Y - 165, { text: grade, color: C.gold });
          else game.feedback.bad(CX, POOL_Y - 165, { text: grade });
        }
        diveAge += dt;
      }
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(grade === 'PERFECT' ? 2 : 1, { grade: grade });
        else game.end.failure({ grade: grade });
      }
    } else if (readyIn > 0) {
      readyIn -= dt;
      if (readyIn <= 0) game.audio.play('se_tap');
    } else {
      stepCharge(dt);
    }

    drawScene();

    txt(Math.floor(Math.min(1, charge) * 100) + ' / ' + 100, W / 2, H * 0.06, 30, C.ink);
    if (readyIn > 0) txt(readyIn > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.24, 54, C.gold);
    if (state === S.PLAYING) {
      game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
      game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    }
  });

  game.onStart(function() {
    game.audio.bgm('bgm_cute', 0.06);
    state = S.ATTRACT;
    initGame();
  });
})(game);
