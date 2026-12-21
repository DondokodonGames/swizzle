// D-20132016-0083-line-push-charge.js
// ライン・プッシュ・チャージ — 膠着した前線を、一度きりの全軍突撃で押し切る
// 操作: 画面を長押しして突撃力を溜め、適正圏内で指を離して突撃を放つ
// 終わり: 適正圏内で離せば戦線突破で成功。圏外での解放/溜めすぎは失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: frontline_wave_charge
// 世界観: 荒れた国境の最前線、寄せ集めの義勇兵部隊を率いる指揮官が、たった一度の全軍突撃で膠着したラインを押し切る
// 残るもの: 正誤(CLEAR/GAME OVER) + 到達した突撃力%
// スタイル: 90s BIG SPRITE
// @art-direction: wood

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s BIG SPRITE: 太い輪郭、大きめの塊状スプライト、限定色
  var C = {
    bg: '#1a1408', bg2: '#241c0e', ground: '#3a2e18', groundEdge: '#5a4826',
    ally: '#3d7dff', allyDark: '#1c3a80', enemy: '#ff3d3d', enemyDark: '#7a1414',
    zone: '#4dff8a', zoneWarn: '#ffcf3d', bad: '#ff4d5e', gold: '#ffd400',
    white: '#f4ecd8', ink: '#0a0806',
  };

  var GAME_TITLE = 'LINE PUSH';
  var CX = W * 0.5;
  var LOW = 55, HIGH = 75, OVERLOAD = 100;
  var RATE = 25; // charge per second

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var TROOP = ['...hh....','..hhhh...','..hss....','...ss....','..ccccc..','.ccwccsc.','..cccccc.','..bbbbb..','..bb.bb..','.dd...dd.'];
  var ALLY = { h: '#374c63', s: '#dfad88', c: '#5f98a6', w: '#b2c3b7', b: '#37475e', d: '#d9b394' };
  var ENEMY = { h: '#6b4b5b', s: '#d9a281', c: '#ad7068', w: '#d8aa84', b: '#5a4155', d: '#c8a58d' };
  var holdId, advanceLine, reason;

  function bg() {
    game.draw.gradient(0, H, [[0, '#433d58'], [0.47, '#ac846f'], [1, '#453842']]);
    for (var ridge = 0; ridge < 8; ridge++) {
      var x = ridge * 167;
      game.draw.circle(x, H * 0.43 + ridge % 3 * 38, 136, '#70606c');
      game.draw.circle(x + 35, H * 0.49 + ridge % 2 * 48, 121, '#63505b');
    }
    game.draw.rect(0, H * 0.54, W, H * 0.2, '#826652');
    for (var stone = 0; stone < 27; stone++) {
      var sx = stone * 113 % W, sy = H * 0.56 + stone * 59 % 325;
      game.draw.line(sx, sy, sx + 35 + stone % 3 * 13, sy - 7, '#b69070', 5);
    }
  }

  var chargeVal, holdActive, released, warnedOverload;
  var pushLine, done, endWait, finished;
  var ready, hitStop, shake, milestoneShown;

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    holdId = null; advanceLine = 0.5; reason = ''; ok = false; chargeVal = 0; holdActive = false; released = false; warnedOverload = false;
    pushLine = 0.5; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; milestoneShown = false;
  }

  function resolve(val) {
    if (finished) return;
    finished = true;
    var success = val >= LOW && val <= HIGH;
    ok = success;
    if (success) {
      pushLine = 0.92;
      hitStop = 0.12;
      game.feedback.good(CX, H * 0.4, { text: 'CLEAR', color: C.zone });
      game.fx.burst(CX, H * 0.4, { color: C.gold, count: 20, speed: 400 });
      game.audio.play('se_success', 0.5);
    } else {
      pushLine = Math.min(0.75, 0.5 + val / 200);
      hitStop = 0.35;
      reason = val > HIGH ? 'ためすぎた' : '力が足りなかった';
      game.feedback.bad(CX, H * 0.4, { text: reason });
      shake = 0.3;
      game.audio.play('se_failure', 0.4);
    }
    finish();
  }

  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || ready > 0 || finished || done || holdActive) return;
    holdId = id;
    holdActive = true;
    game.audio.play('se_tap', 0.15);
    game.fx.burst(x, y, { color: C.gold, count: 6, speed: 160 });
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || !holdActive || id !== holdId || done) return;
    holdId = null;
    holdActive = false;
    game.audio.play('se_tap', 0.2);
    resolve(chargeVal);
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    endWait = 1.3;
  }

  function drawScene(val, line) {
    var bobT = game.time.elapsed;
    advanceLine += (line - advanceLine) * 0.14;
    var progress = (advanceLine - 0.5) / 0.42;
    for (var i = 0; i < 4; i++) {
      var dy = i * 52 + 5 * Math.sin(bobT * 6 + i);
      var x = W * 0.24 + progress * W * 0.29 - (i % 2) * 45;
      var ex = W * 0.71 + progress * W * 0.18 + (i % 2) * 48;
      var y = H * 0.45 + dy;
      game.draw.sprite(TROOP, ALLY, x, y, 18, { anchor: 'center' });
      game.draw.sprite(TROOP, ENEMY, ex, y, 18, { anchor: 'center', flipX: true });
    }
    var marker = W * (0.5 + progress * 0.24);
    game.draw.line(marker, H * 0.39, marker, H * 0.606, '#e8b991', 8);
    game.draw.rect(marker + 4, H * 0.391, 77, 40, '#c28279');
    // charge gauge
    var gx = 120, gy = H * 0.68, gw = W - 240, gh = 64;
    game.draw.rect(gx, gy, gw, gh, C.ink, 0.6);
    game.draw.rect(gx + (LOW / OVERLOAD) * gw, gy, ((HIGH - LOW) / OVERLOAD) * gw, gh, C.zone, 0.5);
    var danger = val >= HIGH;
    var warnBlink = Math.floor(bobT * 8) % 2 === 0;
    if (danger && warnBlink) game.draw.rect(gx + (HIGH / OVERLOAD) * gw, gy, ((OVERLOAD - HIGH) / OVERLOAD) * gw, gh, C.bad, 0.5);
    game.draw.rect(gx, gy, Math.max(2, (val / OVERLOAD) * gw), gh, C.gold, 0.25);
    game.draw.rect(gx + Math.min(val / OVERLOAD, 1) * gw - 4, gy - 8, 8, gh + 16, C.white);
    game.draw.rect(gx, gy, gw, gh, C.white, 0);
    if (!done) txt(val >= LOW && val <= HIGH ? 'いま指を離す' : val > HIGH ? '帯を越えた' : '長押しで緑の帯までためる', CX, H * 0.769, 44, C.white);
    txt(Math.round(val) + '%', gx + gw / 2, gy + gh / 2 + 12, 34, C.white);
  }

  var demo = { t: 0, gx: CX, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.4;
    if (cyc < dt || demo.t <= dt) { chargeVal = 0; pushLine = 0.5; }
    if (cyc < 2.4) {
      chargeVal = Math.min(OVERLOAD, (cyc / 2.4) * 68);
      demo.press = true;
      demo.gx = CX;
    } else if (cyc < 2.6) {
      demo.press = false;
      pushLine = 0.92;
    } else {
      pushLine = 0.92;
      demo.press = false;
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      bg();
      stepDemo(dt);
      drawScene(chargeVal, pushLine);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.08, 46, C.white);
      txt('BEST ' + (game.best > 0 ? game.best + '%' : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene(chargeVal, pushLine);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.zone : C.bad);
      txt(Math.round(chargeVal) + '%', W / 2, H * 0.13, 32, C.gold);
      if (!ok) {
        var near = reason;
        txt(near, W / 2, H * 0.18, 26, C.white);
      }
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (!done) {
      roundTimeLeft = Math.max(0, roundTimeLeft - dt);
      if (roundTimeLeft === 0) { ok = false; reason = '時間切れ'; finish(); }
    }
    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var pct = Math.round(chargeVal);
        if (ok) game.end.success(pct, { pct: pct }); else game.end.failure({ pct: pct });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (holdActive) {
        chargeVal += RATE * dt;
        if (!milestoneShown && chargeVal >= LOW) {
          milestoneShown = true;
          game.fx.popup('GOOD', CX, H * 0.4, { color: C.gold, size: 36 });
          game.audio.tone(815, 0.12, { wave: 'sine', volume: 0.12 });
        }
        if (chargeVal > HIGH && !warnedOverload) {
          warnedOverload = true;
          game.audio.play('se_bad', 0.15);
        }
        if (chargeVal >= OVERLOAD) {
          resolve(OVERLOAD);
        }
      }
    }
    if (shake > 0) shake -= dt;

    bg();
    drawScene(chargeVal, pushLine);
    game.draw.rect(60, H * 0.06, W - 120, 14, C.ink, 0.5);
    game.draw.rect(60, H * 0.06, (W - 120) * pushLine, 14, C.zone);
    txt(Math.round(pushLine * 100) + ' / ' + 100, W / 2, H * 0.045, 26, C.white);

    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['C3', 0.4], ['C3', 0.4], ['G3', 0.4], ['C4', 0.8]], { tempo: 100, wave: 'square', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
