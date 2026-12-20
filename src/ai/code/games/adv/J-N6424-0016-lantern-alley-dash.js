// J-N6424-0016-lantern-alley-dash.js
// ランタン・アレイ・ダッシュ — 見回り灯りが背を向けた合図の間だけタップしてダッシュし、路地の先の出口まで進む
// 操作: 見回り灯りが緑に開いた合図の時だけタップしてダッシュする。赤や黄色の間に押すと発覚
// 終わり: 発覚せず規定歩数ダッシュして出口に到達すれば成功。合図が開く前にタップすると即失格
// @mechanic: cooldown_tap
// @theme: watch_lamp_alley
// 世界観: 夜の裏路地を行く配達人が、見回り番の掲げるランタンが背を向ける合図の一瞬だけを狙ってダッシュを刻み、路地の先の出口まで駆け抜ける
// 残るもの: 正誤(CLEAR/GAME OVER) + 到達歩数
// スタイル: 80s ISO
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 80s ISO: 菱形グリッド、6〜8色、影で高さを示す
  var C = {
    bg: '#26203a', bg2: '#14101f', tileA: '#3a3258', tileB: '#2c2646',
    watchman: '#c99a6a', lampWatch: '#ff4a4a', lampWarn: '#ffcf3f', lampOpen: '#4dff9e',
    hero: '#4fc9ff', heroDark: '#1d6f96', gold: '#ffd24a', good: '#4dff9e', bad: '#ff4a4a',
    ink: '#efeaff', white: '#ffffff',
  };

  var GAME_TITLE = 'ALLEY DASH';
  var MAX_TIME = 12;
  var NEEDED = 6;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 1, y + 2, { size: sz, color: '#0a0714', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var WATCHMAN = ['....hh....', '..hhhhhh..', '....ss....', '...tttt...', '..tttttts.', '..ttttt.as', '...bb...aa', '..bb.b..aa', '..cc.cc...'];
  var HERO = ['...nnn....', '...nsn....', '..rrsss...', '.ggrrrr...', '.ggrrr....', '..bbbb....', '..b..b....', '.cc..cc...'];
  var GUARD_PAL = { h: '#b88963', s: '#dcaa7c', t: '#52394e', b: '#2a273c', a: '#e3a168', c: '#b7a0a4' };
  var HERO_PAL = { n: '#294150', s: '#ffcca0', r: '#56879c', g: '#cb925f', b: '#263c52', c: '#dce1d8' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#201a35'], [0.52, '#423753'], [1, '#1d293c']]);
    for (var row = 0; row < 11; row++) {
      var y = H * 0.47 + row * row * 7;
      var w = 190 + 58 * row;
      game.draw.line(W / 2 - w, y, W / 2 + w, y, row % 2 ? '#68586c' : C.tileA, 7);
      for (var col = -3; col <= 3; col++) {
        var x = W / 2 + col * (42 + row * 12) + row % 2 * 21;
        game.draw.line(x, y + 3, x - 18, y + 14 + row * 5, '#25253a', 5);
      }
    }
    for (var side = 0; side < 2; side++) {
      var base = side ? W - 235 : 0;
      game.draw.rect(base, H * 0.19, 235, H * 0.36, '#293146');
      game.draw.rect(base, H * 0.20, 235, 17, '#715866');
      for (var plank = 0; plank < 5; plank++) {
        game.draw.rect(base + 14 + plank * 46, H * 0.22, 8, H * 0.32, '#405066');
      }
      for (var pane = 0; pane < 2; pane++) {
        var wx = base + 37 + pane * 98;
        game.draw.rect(wx, H * 0.29, 64, 118, '#997660');
        game.draw.rect(wx + 6, H * 0.29 + 5, 51, 106, '#d7ac79');
        game.draw.line(wx + 33, H * 0.29, wx + 33, H * 0.29 + 118, '#664c56', 8);
      }
    }
  }

  var progress, cycle, phase, phaseT, done, endWait, ready, milestoneAt, playTime, dashT, outcome;

  function cycleLens() {
    var cyc = Math.max(1.05, cycle);
    return { watch: cyc * 0.55, warn: cyc * 0.25, open: cyc * 0.2 };
  }

  function initGame() {
    progress = 0; cycle = 1.65; phase = 'watch'; phaseT = cycleLens().watch;
    milestoneAt = 0;
    done = false; endWait = 0; ok = false;
    ready = 0.8; playTime = 0; dashT = 0; outcome = '';
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function caught(reason) {
    ok = false; outcome = reason;
    game.feedback.bad(W / 2, H * 0.57, { text: reason });
    game.fx.flash(C.bad, 0.2);
    game.audio.play('se_bad', 0.45);
    finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state !== S.PLAYING || ready > 0 || done) return;
    if (phase === 'open') {
      progress++;
      dashT = 0.24;
      game.audio.tone(210, 0.10, { wave: 'triangle', volume: 0.11, slide: -75 });
      game.feedback.good(heroX(progress), H * 0.64, { color: C.good, size: 18 });
      var m = Math.floor(progress / (NEEDED / 3));
      if (m > milestoneAt && m < 3) {
        milestoneAt = m;
        game.fx.popup('NICE', W * 0.5, H * 0.4, { color: C.gold, size: 30 });
        game.audio.play('se_milestone', 0.28);
      }
      if (progress >= NEEDED) {
        ok = true;
        game.feedback.good(x, y, { text: 'CLEAR', color: C.good });
        game.fx.burst(x, y, { color: C.gold, count: 22, speed: 400 });
        game.audio.play('se_success', 0.5);
        finish();
      } else {
        cycle = Math.max(1.05, cycle - 0.06);
        phase = 'watch'; phaseT = cycleLens().watch;
      }
    } else {
      caught('見つかった');
    }
  });

  function stepCycle(dt) {
    phaseT -= dt;
    if (phaseT > 0) return;
    var lens = cycleLens();
    if (phase === 'watch') {
      phase = 'warn'; phaseT += lens.warn;
      if (state === S.PLAYING) game.audio.tone(385, 0.085, { wave: 'triangle', volume: 0.10 });
    } else if (phase === 'warn') {
      phase = 'open'; phaseT += lens.open;
      if (state === S.PLAYING) game.audio.tone(840, 0.13, { wave: 'sine', volume: 0.13 });
    } else {
      phase = 'watch'; phaseT += lens.watch;
    }
  }

  function heroX(step) { return W * (0.12 + 0.74 * step / NEEDED); }

  function drawScene() {
    var open = phase === 'open';
    var warn = phase === 'warn';
    var lampCol = open ? C.lampOpen : warn ? C.lampWarn : C.lampWatch;
    var local = Math.min(1, Math.max(0, phaseT / cycleLens()[phase]));
    var t = game.time.elapsed;
    var gx = W * 0.52, gy = H * 0.37;
    var lampX = gx + (open ? 120 : 65 + (warn ? (1 - local) * 50 : 0));
    var endX = open ? W * 0.94 : W * (0.25 + Math.sin(t * 3.8) * 0.16);
    var endY = H * (open ? 0.28 : 0.68);
    for (var ray = -6; ray <= 6; ray++) {
      game.draw.line(lampX, gy + 30, endX + ray * 15, endY + ray * 2, lampCol, 9, 0.11);
    }
    game.draw.sprite(WATCHMAN, GUARD_PAL, gx, gy, 19, { anchor: 'center', flipX: open });
    game.draw.circle(lampX, gy + 31, 47, lampCol, 0.22);
    game.draw.rect(lampX - 24, gy + 7, 48, 53, '#503c46');
    game.draw.rect(lampX - 16, gy + 15, 32, 36, lampCol);

    for (var i = 0; i <= NEEDED; i++) {
      var x = heroX(i);
      game.draw.rect(x - 31, H * 0.706, 62, 9, i <= progress ? '#82b2a7' : '#6a677e');
    }
    var hx = heroX(progress) - (progress ? (heroX(1) - heroX(0)) * dashT / 0.24 : 0);
    var bob = dashT > 0 ? Math.sin(dashT / 0.24 * Math.PI) * 25 : Math.sin(t * 5) * 3;
    var gate = heroX(NEEDED);
    game.draw.rect(gate - 66, H * 0.48, 132, H * 0.15, '#705867');
    game.draw.rect(gate - 51, H * 0.49, 102, H * 0.14, '#b49179');
    game.draw.rect(gate - 37, H * 0.506, 74, H * 0.124, '#efcca0');
    txt('出口', gate, H * 0.465, 33, C.ink);
    if (dashT > 0) game.draw.line(hx - 94, H * 0.65, hx - 38, H * 0.65, '#a3d9df', 5);
    game.draw.sprite(HERO, HERO_PAL, hx, H * 0.641 - bob, 16, { anchor: 'center' });

    if (!done) {
      game.draw.rect(W * 0.17, H * 0.777, W * 0.66, 111, '#192337');
      var title = ready > 0 ? '緑の合図でタップ' : open ? 'いまタップ' : warn ? 'もうすぐ　待つ' : '見回り中　待つ';
      txt(title, W / 2, H * 0.802, 50, lampCol);
      game.draw.rect(W * 0.23, H * 0.827, W * 0.54 * local, 9, lampCol);
    }
  }

  var demo = { t: 0, gx: W * 0.5, gy: H * 0.9, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 6.0;
    if (cyc < dt || demo.t <= dt) initGame();
    stepCycle(dt);
    if (phase === 'open' && phaseT < cycleLens().open - 0.10 && !demo.press) {
      demo.press = true;
      progress++;
      dashT = 0.24;
      var m2 = Math.floor(progress / (NEEDED / 3));
      if (m2 > milestoneAt && m2 < 3) { milestoneAt = m2; game.fx.popup('NICE', W * 0.5, H * 0.4, { color: C.gold, size: 30 }); game.audio.play('se_milestone', 0.2); }
      game.feedback.good(W * 0.5, H * 0.9, { color: C.good, size: 14 });
      if (progress >= NEEDED) { progress = 0; }
      else { cycle = Math.max(1.05, cycle - 0.06); phase = 'watch'; phaseT = cycleLens().watch; }
    } else if (phase !== 'open') {
      demo.press = false;
    }
    demo.gx = W * 0.5; demo.gy = H * 0.9;
  }

  game.onUpdate(function(dt) {
    dashT = Math.max(0, (dashT || 0) - dt);
    if (state === S.ATTRACT) {
      if (progress === undefined) initGame();
      bg();
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.09, 38, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.13, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.gold);
      else txt('INSERT COIN', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.09, 44, ok ? C.good : C.bad);
      txt(progress + ' / ' + NEEDED, W / 2, H * 0.14, 28, C.gold);
      if (!ok) txt(outcome, W / 2, H * 0.18, 38, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(progress, { steps: progress, needed: NEEDED });
        else game.end.failure({ steps: progress, needed: NEEDED });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else {
      playTime += dt;
      stepCycle(dt);
      if (playTime >= MAX_TIME) caught('時間切れ');
    }

    bg();
    drawScene();
    txt(progress + ' / ' + NEEDED, W / 2, H * 0.06, 28, C.ink);
    var barW = W - 120;
    game.draw.rect(60, 150, barW, 16, C.tileB, 1);
    game.draw.rect(60, 150, barW * Math.max(0, 1 - playTime / MAX_TIME), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.48, 54, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['E3', 0.3], ['G3', 0.3], ['B3', 0.3], ['E4', 0.5]], { tempo: 108, wave: 'sawtooth', volume: 0.045, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
