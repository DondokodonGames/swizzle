// K-DS-0039-jump-clap-sync.js
// ジャンプクラップシンク — 掛け声の山に合わせて両手で同時に画面を叩き、跳びながら手を叩く動きを揃える
// 操作: 中央のゲージが山の頂点に来た瞬間、画面の左右を二本指でほぼ同時にタップする
// 終わり: 規定回数(6回)全て正しいタイミングで両手タップを決めれば成功。1回でも外せば失敗
// @mechanic: pinch_zone
// @theme: jump_clap_sync
// 世界観: 独自デザインの応援団員がスタンドで跳ねながら手拍子を打つ。掛け声の山に合わせて両手を同時に打ち鳴らす一体感の芸
// 残るもの: 正誤(CLEAR/GAME OVER) + 揃えられた回数
// スタイル: PIXEL STADIUM
// @art-direction: stone

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // PIXEL STADIUM: 夕暮れの観客席と跳ねる応援団
  var C = {
    bg: '#ffb23a', bg2: '#ff8a1a', stand: '#ffffff', standDark: '#e8c890',
    gauge: '#3a3a3a', gaugeFill: '#3ad4ff', good: '#2ad46a', bad: '#e8243a',
    gold: '#ffffff', white: '#2a1808', ink: '#2a1808',
  };

  var GAME_TITLE = 'JUMP CLAP';
  var TOTAL = 6;
  var CX = W * 0.5, CY = H * 0.42;
  var LX = W * 0.28, RX = W * 0.72, HY = H * 0.85;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var hits, done, endWait, finished;
  var ready, hitStop, shake, round, beatT, beatDur, jumpFlash;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: '#00000055', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var FAN = [
    '....nnnn....', '...nnnnnn...', '...ssssss...', '...sisiss...',
    '...ssssss...', '....ssss....', '..bbwwwwbb..', '.bbbwwwwbbb.',
    's.bbbbbbbb.s', '..bbbbbbbb..', '...nnnnnn...', '...nn..nn...',
    '...nn..nn...', '..ww....ww..'
  ];
  var FAN_COLORS = { n: '#213457', s: '#ffb58c', i: '#42253d', b: '#be394f', w: '#fff1c1' };
  var CLAP_WINDOW = 0.86;
  var PAIR_WINDOW = 0.12;
  var firstPress = null;

  function bg() {
    game.draw.gradient(0, H, [[0, '#ffc584'], [0.38, '#e48379'], [1, '#57486f']]);
    for (var row = 0; row < 5; row++) {
      var y = 420 + row * 145;
      game.draw.rect(0, y, W, 130, row % 2 ? '#8c5875' : '#956078');
      game.draw.line(0, y + 122, W, y + 122, '#e4a7a0', 4);
      for (var seat = 0; seat < 14; seat++) {
        var x = 28 + seat * 81 + (row % 2) * 20;
        var color = ['#433856', '#704362', '#824562'][((row * 7 + seat * 5) % 3)];
        game.draw.rect(x - 20, y + 65, 40, 44, color);
        game.draw.circle(x, y + 58, 16, color);
      }
    }
    game.draw.rect(0, H * 0.67, W, H * 0.33, '#302d4c');
    game.draw.line(0, H * 0.67, W, H * 0.67, '#ffce9a', 6);
  }

  function newBeatDur() {
    var n = Math.min(round, TOTAL - 1);
    return Math.max(1.0, 1.7 - n * 0.1);
  }

  function initGame() {
    hits = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; round = 0; jumpFlash = 0;
    beatT = 0; beatDur = 1.7; firstPress = null;
  }

  function peakVal() {
    // 0→1→0 の山。頂点付近が正解窓
    var p = beatT / beatDur;
    return Math.sin(Math.min(1, p) * Math.PI);
  }

  function resolveClap() {
    if (finished || ready > 0 || done) return;
    game.audio.play('se_tap', 0.05);
    var v = peakVal();
    if (v > CLAP_WINDOW) {
      hits++; hitStop = 0.08; jumpFlash = 0.18;
      game.feedback.good(CX, CY, { text: 'SYNC!', color: C.good });
      game.fx.burst(LX, HY, { color: C.gaugeFill, count: 10, speed: 260 });
      game.fx.burst(RX, HY, { color: C.gaugeFill, count: 10, speed: 260 });
      game.audio.tone(1180, 0.047, { wave: 'triangle', slide: -720, volume: 0.16 });
      game.audio.tone(260, 0.12, { wave: 'triangle', slide: 170, volume: 0.13 });
      if (hits === Math.ceil(TOTAL / 2)) game.fx.popup('FIRED UP!', CX, CY - 220, { color: C.good, size: 36 });
      if (hits >= TOTAL) { ok = true; finished = true; finish(); return; }
      round++;
      beatT = 0; beatDur = newBeatDur();
    } else {
      failClap();
    }
  }

  function failClap() {
    hitStop = 0.3;
    game.feedback.bad(CX, CY, { text: 'MISS' });
    shake = 0.28;
    game.audio.play('se_bad', 0.4);
    ok = false; finished = true; finish();
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || done || finished) return;
    if (game.touches.length === 1) {
      firstPress = { id: id, side: x < CX, time: game.time.elapsed };
      return;
    }
    if (game.touches.length !== 2 || !firstPress || firstPress.id === id) return;
    var first = firstPress;
    firstPress = null;
    if (first.side === (x < CX) || game.time.elapsed - first.time > PAIR_WINDOW) failClap();
    else resolveClap();
  });

  game.onRelease(function(x, y, id) {
    if (firstPress && firstPress.id === id) firstPress = null;
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawScene(v, jumped) {
    var lift = jumped ? 100 : 24 * v;
    var cue = v > CLAP_WINDOW;
    for (var i = -1; i <= 1; i++) {
      var x = CX + i * 295;
      var y = CY + 82 - lift * (i === 0 ? 1 : 0.82);
      game.draw.sprite(FAN, FAN_COLORS, x, y, i === 0 ? 23 : 18, { anchor: 'center' });
      if (jumped) {
        game.draw.line(x - 35, y - 165, x - 68, y - 208, '#fff1c1', 7);
        game.draw.line(x + 35, y - 165, x + 68, y - 208, '#fff1c1', 7);
      }
    }
    var gaugeX = CX - 290;
    game.draw.rect(gaugeX, H * 0.73, 580, 24, '#5c5475');
    game.draw.rect(gaugeX, H * 0.73, 580 * v, 24, cue ? '#ffcb78' : '#9ecadd');
    game.draw.line(gaugeX + 580 * CLAP_WINDOW, H * 0.729, gaugeX + 580 * CLAP_WINDOW, H * 0.747, '#fff1c1', 5);
    txt(cue ? 'いま両手で！' : 'ゲージが印を越えたら両側を同時にタップ', CX, H * 0.79, 39, '#fff1db');
    game.draw.circle(LX, HY, 79, cue ? '#ffcb78' : '#6f6689');
    game.draw.circle(RX, HY, 79, cue ? '#ffcb78' : '#6f6689');
    txt('左', LX, HY + 12, 40, cue ? C.ink : '#fff1db');
    txt('右', RX, HY + 12, 40, cue ? C.ink : '#fff1db');
  }

  var demo = { t: 0, gx1: LX, gx2: RX, gy: HY, press: false, bt: 0, bd: 1.3 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 2.6;
    if (cyc < dt || demo.t <= dt) { round = 0; demo.bt = 0; demo.bd = 1.3; demo.hit = false; }
    demo.bt += dt;
    beatT = demo.bt; beatDur = demo.bd;
    var v = peakVal();
    if (v > CLAP_WINDOW && !demo.hit) {
      demo.hit = true; demo.press = true; jumpFlash = 0.18;
      game.feedback.good(CX, CY, { text: 'SYNC!', color: C.good });
      game.audio.play('se_good', 0.2);
    }
    if (demo.bt >= demo.bd) { demo.bt = 0; demo.press = false; demo.hit = false; }
  }

  game.onUpdate(function(dt) {
    if (jumpFlash > 0) jumpFlash -= dt;

    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      var v0 = peakVal();
      drawScene(v0, jumpFlash > 0);
      game.draw.hand(demo.gx1, demo.gy, { press: demo.press, scale: 22 });
      game.draw.hand(demo.gx2, demo.gy, { press: demo.press, scale: 22 });
      txt(GAME_TITLE, W / 2, H * 0.1, 44, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.14, 24, C.white);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, '#fff1db');
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, '#fff1db');
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene(0, false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.1, 50, ok ? C.good : C.bad);
      txt(hits + ' / ' + TOTAL, W / 2, H * 0.15, 32, C.white);
      if (!ok) txt('あと' + (TOTAL - hits) + '回!', W / 2, H * 0.2, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, '#fff1db');
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(hits, { hits: hits, total: TOTAL });
        else game.end.failure({ hits: hits, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      var previous = peakVal();
      beatT += dt;
      if (previous <= CLAP_WINDOW && peakVal() > CLAP_WINDOW) {
        game.audio.tone('C4', 0.16, { wave: 'triangle', slide: 120, volume: 0.15 });
      }
      if (beatT >= beatDur) failClap();
    }
    if (shake > 0) shake -= dt;

    bg();
    var v = peakVal();
    if (!finished) drawScene(v, jumpFlash > 0);
    else drawScene(0, false);

    txt(hits + ' / ' + TOTAL, W / 2, H * 0.08, 32, C.white);
    game.draw.rect(60, 170, W - 120, 16, '#00000030');
    game.draw.rect(60, 170, (W - 120) * (hits / TOTAL), 16, C.good);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.55, 58, C.white);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
