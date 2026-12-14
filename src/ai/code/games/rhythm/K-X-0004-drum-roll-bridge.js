// K-X-0004-drum-roll-bridge.js
// ドラムロールブリッジ — 連続する音符の間、太鼓を連打して吊り橋を張り続ける
// 操作: ロール区間が表示されている間、太鼓を連打してゲージを保つ。ゲージが落ち切る前に区間を抜ける
// 終わり: 3つのロール区間すべてをゲージ維持で渡り切れば成功。ゲージが空になれば失敗
// @mechanic: mash
// @theme: rope_bridge_drum_span
// 世界観: 谷にかかる吊り橋の太鼓仕掛け。連打が途切れると橋板が沈み、打ち手は連続する音符の間、絶え間なく太鼓を叩いて橋を張り渡す
// 残るもの: 正誤(CLEAR/GAME OVER) + 渡り切った区間数
// スタイル: 2000s ARCADE POP
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s ARCADE POP: 原色+白縁。明るい背景、光の柱と祝祭演出
  var C = {
    bg1: '#2a6a8a', bg2: '#123a52', canyon: '#0a2438',
    plank: '#c88a3c', plankDark: '#8a5c22', rope: '#e8d0a0',
    drumBody: '#a85830', drumRim: '#e0a850', drumCenter: '#402014',
    good: '#4dff9a', bad: '#ff4d5e', gold: '#ffd44d', white: '#ffffff', ink: '#0a1a28',
  };

  var GAME_TITLE = 'ROLL BRIDGE';
  var DX = W * 0.5, DY = H * 0.84;
  var R = 170;
  var SEGMENTS = 3;
  var SEG_DUR = [1.6, 1.9, 2.2];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var WALKER = ['..HHH..','.HHHHH.','..SSS..','..SDS..','.TTTBB.','STTTBBS','..TTT..','..D.D..','.DD.DD.'];
  var WALKER_COLORS = { H: '#e5ac57', S: '#e8ba92', D: '#142733', T: '#4cae9d', B: '#8e4638' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#243246'], [0.32, '#eaad77'], [0.61, '#577e83'], [1, C.canyon]]);
    game.draw.circle(W * 0.77, H * 0.23, 85, '#ffe6ae', 0.86);
    for (var layer = 0; layer < 3; layer++) {
      var color = ['#83929b', '#516c7c', '#304956'][layer];
      for (var band = 0; band < 27; band++) {
        var x = band * W / 27;
        var top = H * (0.36 + layer * 0.1) + 100 * Math.sin(band * 0.41 + layer);
        game.draw.rect(x, top, W / 27 + 1, H - top, color);
      }
    }
    for (var bank = 0; bank < 4; bank++) {
      var edge = 70 + bank * 13;
      var y = H * 0.65 + bank * 74;
      game.draw.rect(0, y, edge, H - y, bank % 2 ? '#34434b' : '#45535a');
      game.draw.rect(W - edge, y, edge, H - y, bank % 2 ? '#34434b' : '#45535a');
    }
  }

  function drawBridge(planks, progress) {
    var segW = (W - 160) / SEGMENTS;
    for (var i = 0; i < SEGMENTS; i++) {
      var x = 80 + i * segW;
      var sag = i < planks ? 0 : (i === planks ? (1 - gauge) * 112 : 54);
      var deck = H * 0.66;
      for (var board = 0; board < 7; board++) {
        var step = segW / 7;
        var y = deck + Math.sin((board + 0.5) * Math.PI / 7) * sag;
        game.draw.rect(x + board * step, y, step - 4, 24, board % 2 ? C.plankDark : C.plank);
        game.draw.line(x + board * step, y + 2, x + board * step + step - 5, y + 2, '#edbd7a', 4);
        game.draw.line(x + board * step, y - 72, x + board * step, y + 18, C.rope, 4);
        var nextY = deck + Math.sin((board + 1.5) * Math.PI / 7) * sag;
        game.draw.line(x + board * step, y - 72, x + (board + 1) * step, nextY - 72, C.rope, 6);
      }
    }
    var travelerX = 82 + (W - 164) * progress / SEGMENTS;
    var stride = finished ? 0 : Math.sin(game.time.elapsed * 17) * 5;
    var travelerY = H * 0.66 - 48 + stride;
    if (finished && !ok) travelerY += Math.min(160, (1.3 - endWait) * 170);
    game.draw.sprite(WALKER, WALKER_COLORS, travelerX, travelerY, 11, { anchor: 'center' });
  }

  function oval(x, y, rx, ry, color, alpha) {
    for (var row = -ry; row < ry; row += 4) {
      var halfWidth = rx * Math.sqrt(1 - Math.pow((row + 2) / ry, 2));
      game.draw.rect(x - halfWidth, y + row, halfWidth * 2, 4, color, alpha);
    }
  }

  function drawDrum(flash) {
    var y = H * 0.84;
    for (var stave = 0; stave < 13; stave++) {
      var x = DX - R + stave * 26;
      game.draw.rect(x, y, 26, 124, stave % 2 ? '#874a33' : C.drumBody);
      game.draw.line(x + 13, y + 12, x + 22, y + 110, C.rope, 5);
    }
    game.draw.rect(DX - R, y + 111, R * 2, 20, C.drumCenter);
    oval(DX, y, R, 80, C.drumRim);
    oval(DX, y - 9, R - 18, 63, flash ? C.white : '#f5d6a4');
    if (flash) oval(DX, y - 9, 96, 36, C.gold, 0.46);
  }

  var seg, gauge, taps, done, endWait, finished, active, activeT, flashT;
  var ready, hitStop, shake, milestoneShown;

  function initGame() {
    seg = 0; gauge = 1; taps = 0; done = false; endWait = 0; finished = false;
    active = true; activeT = SEG_DUR[0]; flashT = 0;
    ready = 0.8; hitStop = 0; shake = 0; milestoneShown = false;
  }

  function onHit(x, y) {
    if (done || ready > 0 || finished || !active) { game.audio.play('se_tap', 0.05); return; }
    taps++;
    gauge = Math.min(1, gauge + 0.15);
    flashT = 0.08;
    game.feedback.good(DX, DY, { text: null, color: C.good, count: 2 });
    game.audio.tone(taps % 2 ? 118 : 148, 0.07, { wave: 'triangle', volume: 0.16, slide: -48 });
  }

  game.onPress(function(x, y) { if (state === S.PLAYING) onHit(x, y); });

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

  var demo = { t: 0, gx: DX, gy: DY, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.4;
    if (cyc < dt || demo.t <= dt) { gauge = 1; }
    gauge = Math.max(0, gauge - 0.35 * dt);
    demo.press = Math.floor(demo.t * 7) % 2 === 0;
    if (demo.press && !demo.did) { demo.did = true; gauge = Math.min(1, gauge + 0.1); game.audio.play('se_tap', 0.06); }
    if (!demo.press) demo.did = false;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (gauge === undefined) initGame();
      bg();
      stepDemo(dt);
      drawBridge(1, 1 + demo.t % 3.4 / 3.4);
      drawDrum(demo.press);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 22 });
      txt(GAME_TITLE, W / 2, H * 0.08, 42, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 22, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 26, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawBridge(seg, seg);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(seg + ' / ' + SEGMENTS, W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt('連打が途切れて橋が緩んだ', W / 2, H * 0.17, 36, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(seg, { seg: seg, total: SEGMENTS, taps: taps });
        else game.end.failure({ seg: seg, total: SEGMENTS, taps: taps });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      gauge = Math.max(0, gauge - 0.68 * dt);
      activeT -= dt;
      if (gauge <= 0) {
        hitStop = 0.32; shake = 0.28;
        game.feedback.bad(DX, DY, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        ok = false; finished = true; finish();
      } else if (activeT <= 0) {
        seg++;
        game.fx.popup((seg) + ' / ' + SEGMENTS, DX, H * 0.16, { color: C.gold, size: 36 });
        game.audio.play('se_milestone', 0.35);
        if (seg >= SEGMENTS) { ok = true; finished = true; finish(); }
        else { activeT = SEG_DUR[seg]; gauge = 1; }
      }
    }
    if (flashT > 0) flashT -= dt;
    if (shake > 0) shake -= dt;

    bg();
    drawBridge(seg, seg + (finished ? 0 : 1 - activeT / SEG_DUR[seg]));
    if (!finished) drawDrum(flashT > 0);

    txt(seg + ' / ' + SEGMENTS, W / 2, H * 0.06, 30, C.white);
    game.draw.rect(60, 150, W - 120, 20, C.ink, 0.4);
    game.draw.rect(60, 150, (W - 120) * gauge, 20, gauge > 0.3 ? C.good : C.bad);
    if (!finished && ready <= 0) txt('連打して橋を張り続ける', W / 2, H * 0.74, 48, C.white);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.34, 56, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['G4', 0.15], ['B4', 0.15], ['D5', 0.15], ['G5', 0.3]], { tempo: 146, wave: 'triangle', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
