// I-3DS-0010-lantern-wish-blow.js
// ウィッシュブリーズ — 夜祭りの提灯守りが息を溜め願い札をちょうど良い強さで空へ吹き上げる
// 操作: 画面を長押しして息ゲージを溜め、狙いの帯に入ったら指を離して吹く。弱すぎ・溜めすぎは失敗
// 終わり: 規定回数(2回)、帯の中で離せば成功。帯を外す・溜めすぎて燃えれば失敗。開始から26秒で時間切れ
// @mechanic: hold_charge
// @theme: lantern_wish_blow
// 世界観: 夜祭りの提灯守りが、灯芯の願い札に息を吹きかけて空へ舞い上げる。溜めすぎれば札が燃え尽きる
// 残るもの: 正誤(CLEAR/GAME OVER) + 成功させた回数
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: light
(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: 淡いパステル基調+丸みのある太アウトライン
  var C = {
    bg: '#2a2440', bg2: '#453a63', lantern: '#ffcf8a', lanternDark: '#e08a4a',
    gauge: '#3a3255', sweet: '#8affc0', over: '#ff6b8a', good: '#8affc0', bad: '#ff6b8a',
    gold: '#ffe07a', white: '#fff6ea', ink: '#1c1730',
  };

  var GAME_TITLE = 'WISH BREEZE';
  var TOTAL = 2;
  var CX = W * 0.5, CY = H * 0.42;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var won, done, endWait, finished;
  var ready, hitStop, shake;
  var charge, holding, sweetLo, sweetHi, overWarned, burst;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var GUARDIAN = ['....hhhh....','...hhhhhh...','...hsssh....','....sks.....','....sss.....','...rtttr....','..rrtttrr...','..srtttrs...','...ttttt....','...bb.bb....','..cc...cc...'];
  var PAL = { h: '#513e5a', s: '#d9a891', k: '#3c3047', r: '#8b6e97', t: '#a47b94', b: '#4e5878', c: '#e5c5aa' };
  var owner, reason;

  function sweetFor(idx) {
    // 2回目は帯が狭くなる(精度プレッシャー)
    var w = idx === 0 ? 0.16 : 0.10;
    var center = 0.62;
    return { lo: center - w, hi: center + w };
  }

  function bg() {
    game.draw.gradient(0, H, [[0, C.bg2], [1, C.bg]]);
    var t = game.time.elapsed;
    for (var i = 0; i < 32; i++) {
      var x = i * 173 % W, y = 234 + i * 103 % 630;
      game.draw.circle(x, y, 2 + i % 3, '#ecdcbc', 0.45);
    }
    game.draw.circle(W * 0.74, H * 0.23, 79, '#e7d5bd');
    game.draw.circle(W * 0.766, H * 0.216, 68, C.bg2);
    for (var roof = 0; roof < 7; roof++) {
      var rx = roof * 168, ry = H * 0.57 + roof % 3 * 45;
      game.draw.rect(rx, ry, 154, H * 0.29, '#493952');
      game.draw.line(rx - 7, ry, rx + 76, ry - 39, '#664b68', 12);
      game.draw.line(rx + 76, ry - 39, rx + 162, ry, '#664b68', 12);
      game.draw.rect(rx + 51, ry + 41, 37, 67, '#b78178');
    }
    for (var lamp = 0; lamp < 9; lamp++) {
      var lx = lamp * W / 8 + Math.sin(t + lamp) * 4, ly = H * 0.47 + Math.sin(lamp * Math.PI / 8) * 92;
      game.draw.circle(lx, ly, 26, '#f2af82', 0.23);
      game.draw.rect(lx - 12, ly - 15, 24, 32, '#c78a7c');
    }
    game.draw.rect(0, H * 0.84, W, H * 0.16, '#392d46');
  }

  function drawLantern(lift) {
    var flying = burst > 0 ? (1 - burst) * 370 : 0;
    var ly = CY - lift;
    game.draw.circle(CX, ly, 138, '#f6bb83', 0.19);
    game.draw.rect(CX - 92, ly - 109, 184, 218, '#6f4560');
    game.draw.rect(CX - 81, ly - 92, 162, 184, '#d99585');
    game.draw.rect(CX - 62, ly - 79, 124, 158, '#f9ce95');
    for (var rib = -2; rib <= 2; rib++) game.draw.line(CX + rib * 28, ly - 84, CX + rib * 28, ly + 83, '#bd7e7a', 4);
    game.draw.line(CX - 84, ly - 103, CX + 84, ly - 103, '#a16c73', 10);
    game.draw.line(CX, ly + 21, CX, ly + 51, '#937566', 6);
    var paperX = CX + Math.sin(flying * 0.02) * 46;
    var paperY = ly + 34 - flying;
    game.draw.rect(paperX - 17, paperY, 34, 64, reason === '札が燃えた' ? '#6a414e' : '#fff0ce');
    game.draw.line(paperX - 7, paperY + 13, paperX + 5, paperY + 45, '#ac6b79', 4);
    game.draw.sprite(GUARDIAN, PAL, CX - 201, H * 0.714, 23, { anchor: 'center' });
  }

  function drawGauge() {
    var inRange = charge >= sweetLo && charge <= sweetHi;
    var x = W * 0.2, w = W * 0.6, y = H * 0.615;
    game.draw.rect(x, y, w, 25, C.gauge);
    game.draw.rect(x + sweetLo * w, y, (sweetHi - sweetLo) * w, 25, '#a9d8ad');
    game.draw.rect(x + Math.min(1, charge) * w - 5, y - 9, 10, 43, charge > sweetHi ? C.over : C.gold);
    if (!done) {
      var hint = burst > 0 ? '願い札が舞い上がった' : inRange ? 'いま指を離す' : charge > sweetHi ? '息が強すぎる' : '長押しで息をためる';
      game.draw.rect(W * 0.11, H * 0.815, W * 0.78, 92, '#382d48');
      txt(hint, CX, H * 0.839, 43, inRange ? '#d5efb8' : C.white);
    }
  }

  var ROUND_DEADLINE = 26;
  var roundTimeLeft;

  function initGame() {
    roundTimeLeft = ROUND_DEADLINE;
    won = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; shake = 0; owner = null; reason = ''; ok = false;
    charge = 0; holding = false; overWarned = false; burst = 0;
    var sw = sweetFor(0); sweetLo = sw.lo; sweetHi = sw.hi;
  }

  function startHold() {
    if (done || ready > 0 || finished || hitStop > 0) return;
    holding = true;
  }

  function releaseHold() {
    if (!holding || done || ready > 0 || finished) return;
    holding = false;
    var p = charge;
    if (p >= sweetLo && p <= sweetHi) {
      won++;
      hitStop = 0.15;
      burst = 1;
      game.feedback.good(CX, CY, { text: 'NICE', color: C.good });
      game.fx.burst(CX, CY, { color: C.gold, count: 18, speed: 360 });
      game.audio.play('se_powerup', 0.4);
      if (won === 1 && TOTAL > 1) {
        game.fx.popup('あと1回!', CX, CY - 200, { color: C.gold, size: 34 });
        game.audio.play('se_milestone', 0.4);
      }
      if (won >= TOTAL) { ok = true; finished = true; hitStop = 0.2; finish(); return; }
      var sw = sweetFor(won); sweetLo = sw.lo; sweetHi = sw.hi;
      charge = 0; overWarned = false;
    } else {
      hitStop = 0.3;
      reason = p < sweetLo ? '息が足りなかった' : '息が強すぎた';
      game.feedback.bad(CX, CY, { text: reason });
      shake = 0.3;
      game.audio.play('se_bad', 0.4);
      ok = false; finished = true; finish();
    }
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; return; }
  });
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || owner !== null) return;
    startHold();
    if (holding) { owner = id; game.audio.play('se_tap', 0.06); }
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== owner) return;
    owner = null;
    releaseHold();
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  var demo = { t: 0, gx: CX, gy: H * 0.86, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 3.4;
    if (cyc < dt || demo.t <= dt) { charge = 0; burst = 0; var sw = sweetFor(0); sweetLo = sw.lo; sweetHi = sw.hi; }
    if (cyc < 2.0) {
      demo.press = true;
      charge = (cyc / 2.0) * ((sweetLo + sweetHi) / 2);
    } else if (cyc < 2.15) {
      demo.press = false;
      if (burst <= 0) {
        burst = 1;
        game.feedback.good(CX, CY, { text: 'NICE', color: C.good });
        game.audio.play('se_powerup', 0.25);
      }
    } else {
      demo.press = false;
    }
    if (burst > 0) burst -= dt;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (charge === undefined) initGame();
      bg();
      stepDemo(dt);
      drawLantern(charge * 60);
      drawGauge();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.92, 40, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.92, 28, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawLantern(0);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(won + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      if (!ok) txt(reason, W / 2, H * 0.18, 26, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.92, 26, C.white);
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
        if (ok) game.end.success(won, { won: won, total: TOTAL });
        else game.end.failure({ won: won, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (holding) {
        var before = charge;
        charge += dt * 0.5;
        if (before < sweetLo && charge >= sweetLo) game.audio.tone(829, 0.14, { wave: 'sine', volume: 0.13 });
        // telegraph: 溜めすぎ(燃え尽き)ゾーンに入る0.5〜0.8秒前から警告
        if (charge > sweetHi + 0.08 && !overWarned) {
          overWarned = true;
        }
        if (charge > 1.0) {
          charge = 1.0; reason = '札が燃えた';
          hitStop = 0.35;
          holding = false;
          game.feedback.bad(CX, CY, { text: '札が燃えた' });
          shake = 0.35;
          game.audio.play('se_bad', 0.4);
          ok = false; finished = true; finish();
        }
      }
    }
    if (shake > 0) shake -= dt;
    if (burst > 0) burst -= dt;

    bg();
    drawLantern(charge * 60);
    drawGauge();

    txt(won + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(52, 16, W - 104, 9, '#182032', 0.6);
    game.draw.rect(52, 16, (W - 104) * roundTimeLeft / ROUND_DEADLINE, 9, roundTimeLeft <= 5 ? '#f57377' : '#cde9e8');
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.30, 58, C.gold);
  });

  game.onStart(function() {
    game.audio.melody([['A4', 0.5], ['C5', 0.5], ['E5', 0.5], ['A5', 1]], { tempo: 100, wave: 'sine', volume: 0.06, loop: true });
    state = S.ATTRACT;
    initGame();
  });
})(game);
