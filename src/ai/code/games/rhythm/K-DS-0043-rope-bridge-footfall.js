// K-DS-0043-rope-bridge-footfall.js
// 吊り橋足運び — 板が軋む音の合図に合わせ、決まった左右の順で踏み鳴らして渡る
// 操作: 左足と右足の表示が交互に光る。対応する側を合図の瞬間にタップする
// 終わり: 規定歩数(10歩)を正しい順とタイミングで渡り切れば成功。3回外せば失敗
// @mechanic: alternate_tap
// @theme: rope_bridge_footfall
// 世界観: 山峡に架かる吊り橋。飛脚が、軋む板の音の合図に合わせて決まった左足・右足の順で踏み鳴らし、渡り切る
// 残るもの: 正誤(渡り切り/落下)+ 踏めた歩数と最大連続数
// スタイル: PIXEL GORGE
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // PIXEL GORGE: 峡谷の稜線と踏むたびに揺れる板
  var C = {
    bg: '#0a0a12', ropeMain: '#e8a838', ropeDim: '#5a4418', plank: '#c8905a',
    valley: '#1a2438', good: '#4dffa0', bad: '#ff5050', gold: '#ffd400', white: '#f0f0f8', ink: '#050508',
  };

  var GAME_TITLE = 'ROPE STEP';
  var TOTAL = 10;
  var MAX_MISS = 3;
  var CX = W * 0.5;
  var BRIDGE_Y = H * 0.5;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var step, miss, done, endWait, finished;
  var ready, hitStop;
  var beatT, beatDur, beatPhase, side; // side: -1 left, 1 right (expected next foot)
  var courierProg;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var COURIER = [
    '...hhh.....', '..hhhhh....', '..ssss.....', '...sss.....',
    '..nrrrn....', '.nnrrrnn...', '.snnnnns...', '..nnnnn....',
    '..nn.nn....', '..nn..nn...', '.ww....ww..'
  ];
  var PAL = { h: '#ba543e', s: '#ffd0a0', r: '#da7b49', n: '#343a59', w: '#ffe0a3' };
  var OPEN = 0.32, CLOSE = 0.68;
  var footFlash = 0;

  function deckY(x) {
    var sag = Math.sin(x / W * Math.PI);
    return BRIDGE_Y + 78 * sag + Math.sin(footFlash * 52 + x * 0.01) * footFlash * 44 * sag;
  }

  function bg() {
    game.draw.gradient(0, H, [[0, '#152336'], [0.49, '#526d7b'], [1, '#111c34']]);
    for (var layer = 0; layer < 3; layer++) {
      for (var x = 0; x < W; x += 18) {
        var height = Math.abs(Math.sin(x / (217 - layer * 47) + layer)) * (215 + layer * 42);
        var ridge = 630 + layer * 225 - height;
        game.draw.rect(x, ridge, 18, H - ridge, ['#425970', '#30445d', '#21425b'][layer]);
      }
    }
    for (var stripe = 0; stripe < 8; stripe++) {
      var y = H * 0.69 + stripe * 59;
      game.draw.line(0, y, W, y + 54, '#64909c', 3, 0.45);
    }
    for (var plank = 0; plank < 24; plank++) {
      var left = plank * W / 24, right = (plank + 1) * W / 24;
      var d0 = deckY(left), d1 = deckY(right);
      game.draw.line(left, d0, right, d1, '#563d41', 34);
      game.draw.line(left + 3, d0 - 8, right - 3, d1 - 8, C.plank, 16);
      game.draw.line(left, d0 - 119, right, d1 - 119, C.ropeMain, 7);
      if (plank % 2 === 0) game.draw.line(left, d0 - 119, left, d0, C.ropeDim, 7);
    }
  }

  function nextBeatDur() {
    return Math.max(0.55, 0.85 - step * 0.02);
  }

  function initGame() {
    step = 0; miss = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; footFlash = 0;
    beatT = 0; beatDur = nextBeatDur(); beatPhase = 0; side = -1;
    courierProg = 0;
  }

  function zoneX(s) { return s < 0 ? W * 0.28 : W * 0.72; }

  function stomp(inputSide) {
    if (ready > 0 || done || hitStop > 0 || finished) return;
    game.audio.play('se_tap', 0.05);
    var inWindow = beatPhase > OPEN && beatPhase < CLOSE;
    var correctSide = inputSide === side;
    var zx = zoneX(side);
    if (inWindow && correctSide) {
      step++; courierProg = step / TOTAL;
      hitStop = 0.08;
      game.feedback.good(zx, BRIDGE_Y, { text: 'GOOD', color: C.good });
      game.fx.burst(zx, BRIDGE_Y, { color: C.gold, count: 12, speed: 260 });
      footFlash = 0.26;
      game.audio.tone(inputSide < 0 ? 182 : 230, 0.12, { wave: 'triangle', slide: -90, volume: 0.2 });
      if (step === Math.ceil(TOTAL / 2)) game.fx.popup('HALFWAY!', CX, BRIDGE_Y - 220, { color: C.gold, size: 40 });
      side = -side; beatT = 0; beatPhase = 0; beatDur = nextBeatDur();
      if (step >= TOTAL) { ok = true; finished = true; finish(); }
    } else {
      miss++;
      hitStop = 0.28;
      game.feedback.bad(zx, BRIDGE_Y, { text: 'MISS' });
      game.audio.play('se_bad', 0.4);
      side = -side; beatT = 0; beatPhase = 0; beatDur = nextBeatDur();
      if (miss >= MAX_MISS) { ok = false; finished = true; finish(); }
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
    if (state === S.PLAYING) stomp(x < CX ? -1 : 1);
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawZones(activeSide, phase) {
    if (!activeSide) return;
    var canStep = phase > OPEN && phase < CLOSE && hitStop <= 0;
    var y = H * 0.76;
    for (var s = -1; s <= 1; s += 2) {
      var x = zoneX(s), active = s === activeSide;
      game.draw.rect(x - 137, y - 85, 274, 170, active ? '#453749' : '#172638');
      game.draw.rect(x - 137, y + 76, 274, 9, active ? C.gold : '#496778');
      var col = active && canStep ? C.gold : C.white;
      txt(s < 0 ? '左足' : '右足', x, y, 52, col);
      if (active) txt(canStep ? 'いま踏む' : '次の足', x, y + 53, 32, col);
    }
    txt('光った側をタップ', CX, H * 0.865, 42, C.white);
  }

  function drawCourier(x) {
    var lift = Math.max(0, footFlash * 94);
    game.draw.sprite(COURIER, PAL, x, deckY(x) - 153 - lift, 24, { anchor: 'center' });
  }

  var demo = { t: 0, gx: zoneX(-1), gy: H * 0.76, press: false, bt: 0, bd: 0.75, s: -1, prog: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 4.4;
    if (cyc < dt || demo.t <= dt) { demo.bt = 0; demo.s = -1; demo.prog = 0; demo.struck = false; }
    demo.bt += dt;
    var p = demo.bt / demo.bd;
    beatPhase = Math.min(1, p);
    side = demo.s;
    if (p > OPEN && p < CLOSE && !demo.struck) {
      demo.struck = true;
      demo.gx = zoneX(demo.s); demo.press = true;
      demo.prog += 1 / TOTAL;
      courierProg = demo.prog;
      game.audio.play('se_good', 0.18);
    }
    if (p >= 1) { demo.bt = 0; demo.struck = false; demo.press = false; demo.s = -demo.s; }
  }

  game.onUpdate(function(dt) {
    footFlash = Math.max(0, footFlash - dt);
    var courierX = W * 0.15 + (W * 0.7) * Math.min(1, courierProg || 0);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      bg();
      drawZones(side, beatPhase);
      drawCourier(courierX);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 22 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.white);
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
      drawCourier(courierX);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(step + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt('あと' + (TOTAL - step) + '歩!', W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(step, { step: step, total: TOTAL });
        else game.end.failure({ step: step, miss: miss });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      var prev = beatPhase;
      beatT += dt;
      beatPhase = Math.min(1, beatT / beatDur);
      if (prev <= OPEN && beatPhase > OPEN) {
        game.audio.tone(side < 0 ? 380 : 490, 0.075, { wave: 'triangle', slide: -150, volume: 0.11 });
      }
      if (beatPhase >= 1) {
        miss++;
        hitStop = 0.28;
        game.feedback.bad(zoneX(side), BRIDGE_Y, { text: 'MISS' });
        game.audio.play('se_bad', 0.4);
        side = -side; beatT = 0; beatPhase = 0; beatDur = nextBeatDur();
        if (miss >= MAX_MISS) { ok = false; finished = true; finish(); }
      }
    }

    bg();
    drawZones(finished ? 0 : side, beatPhase);
    drawCourier(courierX);

    txt(step + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (step / TOTAL), 16, C.gold);
    for (var mi = 0; mi < MAX_MISS; mi++) {
      game.draw.circle(W - 70 - mi * 44, 200, 14, mi < miss ? C.bad : '#ffffff33');
    }
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.32, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
