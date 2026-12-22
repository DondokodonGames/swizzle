// GH-PS-0090-golf-charge-power.js
// ゴルフチャージ・パワー — パワーゲージを溜めて離し、距離と精度でカップを狙う
// 操作: 押し続けるとパワーゲージが伸びる(伸びすぎるとオーバーチャージで失速)。狙った強さで指を離して打つ
// 終わり: 3打の合計スコアが目標以上ならCLEAR。届かなければGAME OVER。3打目は追い風の黄金ショット。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: voxel_links_course
// 世界観: ボクセルブロックで組まれたミニリンクス。3打でカップに近づけるほど高得点。溜めすぎると逆にオーバーチャージで失速する
// 残るもの: 正誤(CLEAR/GAME OVER) + 合計スコア
// スタイル: VOXEL BLOCK
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;   // 1080
  var H = game.canvas.height;  // 1920

  // VOXEL BLOCK: 立方体を上面/左面/右面の3明度で。等角に積む
  var C = {
    sky1: '#bfe8ff', sky2: '#eaf7ff', fairway: '#6fd06a', fairwayDark: '#4aa848', fairwayLight: '#8fe08a',
    cup: '#2a2a2a', flag: '#ff4d5e', golfer: '#f0c860', golferDark: '#c89830',
    good: '#4de08a', bad: '#ff4d5e', gold: '#ffd400', white: '#ffffff', ink: '#182018',
  };

  var GAME_TITLE = 'CHARGE SHOT';
  var SHOTS = 3, TARGET_SCORE = 6;
  var CX = W / 2;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var shotIdx, totalScore, charging, chargeT, flying, flyT, wind, pressId, inBand;
  var done, endWait, finished, ready, hitStop;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 3, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var CHARGE_MAX = 1.1; // これを超えて溜めるとオーバーチャージ
  var TEE_Y = H * 0.66, CUP_Y = H * 0.30;
  var TEE_X = CX - 110;
  var DISTANCES = [0.72, 0.89, 0.82];

  function voxelStrip(x, y, w, h, top, left) {
    game.draw.rect(x, y, w, h * 0.5, top);
    game.draw.rect(x, y + h * 0.5, w, h * 0.5, left);
  }

  function courseBg() {
    game.draw.gradient(0, H, [[0, '#77badd'], [0.24, C.sky2], [0.25, '#659865'], [1, '#28674a']]);
    for (var hill = 0; hill < 11; hill++) {
      var x = hill * W / 10;
      var height = 40 + (hill * 97) % 120;
      voxelStrip(x - 70, H * 0.24 - height, 144, height + 60, '#82a875', '#598469');
    }
    for (var lane = 0; lane < 24; lane++) {
      var y = H * 0.26 + lane * H * 0.024;
      var half = 95 + lane * 18;
      var x = CX - half - lane * 6;
      game.draw.rect(x, y, half * 2, H * 0.024 + 1, lane % 2 ? '#73b967' : '#88c777');
    }
    for (var block = 0; block < 5; block++) {
      voxelStrip(W * 0.72 - block * 20, H * 0.41 + block * 23, 126 + block * 14, 34, '#e9d49a', '#b89968');
      voxelStrip(W * 0.03 + block * 8, H * 0.34 + block * 33, 142 + block * 10, 44, '#69bfcb', '#318ba8');
    }
    game.draw.circle(CX, CUP_Y, 23, C.cup);
    game.draw.line(CX, CUP_Y, CX, CUP_Y - 132, '#fff0cf', 7);
    var flagEnd = CX + 74 + Math.sin(game.time.elapsed * 10) * 9;
    game.draw.line(CX + 2, CUP_Y - 127, flagEnd, CUP_Y - 114, C.flag, 25);
  }

  var GOLFER = [
    '...gggg...', '..gggggg..', '..gssss...', '...ssss...',
    '..bbbss...', '.bbbbss...', 'bbbbb.ss..', '.bbbb..ss.',
    '..kkkk....', '..kk.kk...', '..kk..kk..', '.www..www.'
  ];
  var CLOTHES = { g: '#f5c95c', s: '#df9967', b: '#385785', k: '#273749', w: '#ffefce' };

  function drawGolfer(swinging) {
    var x = TEE_X - 130;
    game.draw.sprite(GOLFER, CLOTHES, x, TEE_Y - 80, 18, { anchor: 'center' });
    var grip = swinging ? Math.min(1, chargeT / CHARGE_MAX) : 0;
    var headX = x + 124 - grip * 156;
    var headY = TEE_Y - grip * 192;
    game.draw.line(x + 55, TEE_Y - 79, headX, headY, '#e9e6d4', 8);
    game.draw.line(headX - 16, headY, headX + 17, headY, '#223a42', 13);
  }

  function landing(power) {
    var ratio = (power + wind) / DISTANCES[Math.min(shotIdx, SHOTS - 1)];
    return {
      x: TEE_X + (CX - TEE_X) * ratio,
      y: TEE_Y - (TEE_Y - CUP_Y) * ratio,
    };
  }

  function drawPower() {
    var x = W * 0.14, y = H * 0.85, width = W * 0.72;
    var target = DISTANCES[Math.min(shotIdx, SHOTS - 1)] - wind;
    var power = chargeT / CHARGE_MAX;
    var near = Math.abs(power - target) <= 0.075;
    game.draw.rect(x, y, width, 34, '#153a3e');
    game.draw.rect(x + width * (target - 0.075), y, width * 0.15, 34, '#c1e38b');
    game.draw.rect(x + width * Math.min(1, power) - 4, y - 8, 8, 50, power > 1 ? C.bad : C.white);
    var cue = !charging ? '長押しで距離を合わせる' : power > 1 ? '溜めすぎ！' : near ? 'いま離す！' : '目印の帯で離す';
    if (!done) txt(cue, CX, y - 44, 43, power > 1 ? C.bad : near ? C.gold : C.white);
    if (charging && power <= 1) {
      var spot = landing(power);
      game.draw.circle(spot.x, spot.y, 24, near ? C.gold : C.white, 0.85);
      game.draw.circle(spot.x, spot.y, 13, '#315848');
    }
  }

  function newShot() {
    charging = false; chargeT = 0; flying = false; flyT = 0; pressId = null; inBand = false;
    wind = shotIdx === SHOTS - 1 ? (0.15 + Math.random() * 0.1) : 0;
  }

  function initGame() {
    shotIdx = 0; totalScore = 0; finished = false; done = false; endWait = 0;
    ready = 0.8; hitStop = 0; roundTimeLeft = ROUND_DEADLINE;
    newShot();
  }

  function startCharge(id) {
    if (done || ready > 0 || hitStop > 0 || finished || flying || charging) return;
    charging = true; chargeT = 0; pressId = id;
    game.audio.play('se_tap', 0.08);
  }

  function releaseCharge() {
    if (!charging) return;
    charging = false;
    var over = chargeT > CHARGE_MAX;
    var power = over ? Math.max(0.15, 1 - (chargeT - CHARGE_MAX) * 1.4) : Math.min(1, chargeT / CHARGE_MAX);
    hitStop = 0.14;
    game.audio.play('se_jump', 0.35);
    flyT = 0;
    flying = { spot: landing(power), power: power, over: over };
  }

  function landShot() {
    var res = flying;
    flying = false;
    var miss = Math.abs(res.power + wind - DISTANCES[shotIdx]);
    var accuracy = Math.max(0, 1 - miss * 2.2);
    var pts = res.over ? 0 : Math.round(accuracy * 3);
    totalScore += pts;
    var landX = res.spot.x;
    var landY = res.spot.y;
    hitStop = 0.2;
    if (pts >= 3) {
      game.feedback.good(landX, landY, { text: shotIdx === SHOTS - 1 ? 'GOLDEN!' : 'PERFECT', color: C.good });
      game.fx.burst(landX, landY, { color: C.gold, count: 20, speed: 380 });
      game.audio.play('se_success', 0.4);
    } else if (pts > 0) {
      game.feedback.good(landX, landY, { text: 'GOOD', color: C.good });
      game.fx.burst(landX, landY, { color: C.gold, count: 10, speed: 300 });
      game.audio.play('se_good', 0.35);
    } else {
      game.feedback.bad(landX, landY, { text: res.over ? 'OVER CHARGE' : 'MISS' });
      game.audio.play('se_bad', 0.35);
    }
    if (shotIdx === Math.floor(SHOTS / 2)) { game.fx.popup(totalScore + ' PT', CX, H * 0.14, { color: C.gold, size: 40 }); game.audio.play('se_milestone', 0.4); }
    shotIdx++;
    if (shotIdx >= SHOTS) {
      ok = totalScore >= TARGET_SCORE;
      finished = true;
      finish();
    } else {
      newShot();
    }
  }

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; demo.press = false; return; }
  });
  game.onPress(function(x, y, id) { if (state === S.PLAYING) startCharge(id); });
  game.onRelease(function(x, y, id) { if (state === S.PLAYING && !done && pressId === id) releaseCharge(); });

  function stepPlay(dt) {
    if (charging) {
      chargeT += dt;
      var near = Math.abs(chargeT / CHARGE_MAX + wind - DISTANCES[shotIdx]) <= 0.075;
      if (near && !inBand) game.audio.tone('G5', 0.11, { wave: 'triangle', volume: 0.15 });
      inBand = near;
    }
    if (flying) {
      flyT += dt;
      if (flyT > 0.5) landShot();
    }
  }

  function drawFlight(spot, fraction) {
    var x = TEE_X + (spot.x - TEE_X) * fraction;
    var y = TEE_Y + (spot.y - TEE_Y) * fraction - Math.sin(fraction * Math.PI) * 150;
    game.draw.circle(x, y, 14, C.white);
  }

  var demo = { t: 0, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cycle = demo.t % 2.7;
    var hold = CHARGE_MAX * DISTANCES[0];
    charging = cycle >= 0.25 && cycle < 0.25 + hold;
    chargeT = charging ? cycle - 0.25 : 0;
    demo.press = charging;
    var flight = (cycle - 0.25 - hold) / 0.5;
    if (flight >= 0) drawFlight(landing(DISTANCES[0]), Math.min(1, flight));
    else game.draw.circle(TEE_X, TEE_Y, 14, C.white);
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft = ROUND_DEADLINE;

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      roundTimeLeft = ROUND_DEADLINE;
      if (totalScore === undefined) initGame();
      courseBg();
      stepDemo(dt);
      drawGolfer(charging);
      drawPower();
      game.draw.hand(TEE_X, H * 0.91, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, CX, H * 0.06, 42, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best + ' PT' : '-'), CX, H * 0.10, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', CX, H * 0.94, 38, C.gold);
      } else {
        txt('INSERT COIN', CX, H * 0.94, 26, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      courseBg();
      drawGolfer(false);
      txt(ok ? 'CLEAR' : 'GAME OVER', CX, H * 0.06, 48, ok ? C.good : C.bad);
      txt(totalScore + ' / ' + TARGET_SCORE, CX, H * 0.10, 30, C.ink);
      if (!ok && totalScore === TARGET_SCORE - 1) txt('あと1打分!', CX, H * 0.14, 26, C.gold);
      if (ok && (game.best === 0 || totalScore > game.best)) txt('NEW RECORD', CX, H * 0.14, 26, C.gold);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', CX, H * 0.94, 26, C.ink);
      return;
    }

    // ── PLAYING ──
    if (state === S.PLAYING && !done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; finished = true; finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(totalScore, { score: totalScore }); else game.end.failure({ score: totalScore });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      stepPlay(dt);
    }

    courseBg();
    drawGolfer(charging);
    if (flying) {
      drawFlight(flying.spot, Math.min(1, flyT / 0.5));
    } else if (!done) {
      game.draw.circle(TEE_X, TEE_Y, 14, C.white);
    }
    drawPower();
    if (wind > 0 && !done) txt('追い風', W * 0.82, H * 0.14, 39, C.ink);

    txt(shotIdx + ' / ' + SHOTS, CX, H * 0.06, 32, C.ink);
    txt(totalScore + ' PT', CX, H * 0.10, 26, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', CX, H * 0.48, 52, C.gold);
    if (state === S.PLAYING) {
      game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
      game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    }
  });

  game.onStart(function() {
    game.audio.melody([['C5', 0.3], ['G5', 0.3], ['E5', 0.3], ['C6', 0.5]], { tempo: 122, wave: 'triangle', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
