// K-X-0036-tandem-brake-duet.js
// タンデムブレーキデュエット — 画面上下で二人一組、伸びてくる光る綱を分担してタップする
// 操作: 画面上半分は上のプレイヤー、下半分は下のプレイヤーが担当。自分側の光点が制動機の枠に入ったとき、自分の画面半分を押す
// 終わり: 二人合わせて規定10点を取れれば成功。どちらかが3回外せば失敗
// @mechanic: coop_2zone
// @theme: tandem_cable_brakemen
// 世界観: 山あいのケーブルカーを操る二人一組の制動手。上下に分かれ、共有する光る制動綱の合図を分担してタップし速度を合わせる
// 残るもの: 正誤(CLEAR/GAME OVER) + 二人合計のヒット数
// スタイル: TOON SHADE
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // TOON SHADE: くっきりした縁取り+平坦な2階調シェード、明るい配色
  var C = {
    bg: '#1a2a3a', bg2: '#24384c', mid: '#0f1c28', rope: '#4a6a80',
    top: '#ff9d4d', bot: '#4dc8ff',
    good: '#39ff6a', bad: '#ff4455', gold: '#ffe066', white: '#ffffff', ink: '#04080c',
  };

  var GAME_TITLE = 'TANDEM DUET';
  var TARGET_SCORE = 10;
  var MAX_MISS = 3;
  var CX = W * 0.5;
  var MIDY = H * 0.5;
  var TOP_JUDGE = H * 0.30, BOT_JUDGE = H * 0.70;
  var GATE_X = W * 0.76;
  var EARLY = 0.55, LATE = 0.95;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var score, missTop, missBot, done, endWait, finished, notes, spawnDur, brakeTop, brakeBot;
  var ready, hitStop;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var BRAKEMAN = ['..hhh..', '.hhhhh.', '..sss..', '..sks..', '.jjjjj.', 'jjjjjjj', '.jjjjj.'];

  function drawLane(lane, color, response) {
    var y = judgeY(lane), x = W * 0.31;
    var lever = response > 0 ? -30 : 28;
    game.draw.line(W * 0.08, y - 127, W * 0.90, y - 171, C.ink, 7);
    game.draw.line(x - 20, y - 135, x - 20, y - 76, C.ink, 11);
    game.draw.rect(x - 134, y - 82, 268, 156, C.ink);
    game.draw.rect(x - 127, y - 75, 254, 142, color);
    game.draw.rect(x - 115, y - 63, 230, 83, '#224650');
    game.draw.sprite(BRAKEMAN, { h: '#3a2523', s: '#f3bb90', k: C.ink, j: color }, x - 42, y - 22, 12, { anchor: 'center' });
    game.draw.line(x + 56, y + 20, x + 83 + lever, y - 33, C.ink, 13);
    game.draw.circle(x + 83 + lever, y - 33, 13, C.gold);
    game.draw.rect(x - 141, y + 44, 282, 19, C.ink);
    game.draw.line(W * 0.12, y + 153, W * 0.92, y + 153, C.ink, 14);
    game.draw.line(W * 0.12, y + 153, W * 0.92, y + 153, color, 5);
  }

  function bg() {
    game.draw.gradient(0, H, [[0, '#9ac3ca'], [0.51, '#578d92'], [1, '#173940']]);
    for (var strip = 0; strip < 54; strip++) {
      var x = strip * W / 54;
      var ridge = H * (0.18 + 0.11 * Math.abs(Math.sin(strip * 0.16 + 1)));
      game.draw.rect(x, ridge, W / 54 + 1, H - ridge, '#487778');
      ridge = H * (0.54 + 0.14 * Math.abs(Math.sin(strip * 0.18)));
      game.draw.rect(x, ridge, W / 54 + 1, H - ridge, '#254f53');
    }
    game.draw.rect(0, MIDY - 6, W, 12, C.mid);
    drawLane('top', C.top, brakeTop);
    drawLane('bot', C.bot, brakeBot);
  }

  function newNote(lane, dur) {
    return { lane: lane, t: 0, dur: dur };
  }

  function initGame() {
    score = 0; missTop = 0; missBot = 0; done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; brakeTop = 0; brakeBot = 0; spawnDur = 1.1;
    notes = [newNote('top', spawnDur), newNote('bot', spawnDur + 0.5)];
  }

  function judgeY(lane) { return lane === 'top' ? TOP_JUDGE : BOT_JUDGE; }

  function resolveTap(lane) {
    var note = notes.find(function(n) { return n.lane === lane; });
    if (!note) return;
    var ratio = note.t / note.dur;
    var y = judgeY(lane) + 153;
    if (ratio < EARLY || ratio > LATE) { registerMiss(note); return; }
    score++;
    hitStop = 0.08;
    if (lane === 'top') brakeTop = 0.22; else brakeBot = 0.22;
    game.feedback.good(GATE_X, y, { text: 'GOOD', color: C.good });
    game.fx.burst(GATE_X, y, { color: C.gold, count: 12, speed: 280 });
    game.audio.tone(lane === 'top' ? 587 : 440, 0.16, { wave: 'triangle', volume: 0.2 });
    if (score >= TARGET_SCORE) { ok = true; finished = true; finish(); return; }
    replaceNote(note, 0.02);
  }

  function replaceNote(note, acceleration) {
    spawnDur = Math.max(0.7, spawnDur - acceleration);
    notes[notes.indexOf(note)] = newNote(note.lane, spawnDur);
  }

  function registerMiss(note) {
    if (note.lane === 'top') missTop++; else missBot++;
    hitStop = 0.2;
    game.feedback.bad(GATE_X, judgeY(note.lane) + 153, { text: 'MISS' });
    game.audio.play('se_bad', 0.35);
    if (missTop >= MAX_MISS || missBot >= MAX_MISS) { ok = false; finished = true; finish(); return; }
    replaceNote(note, 0.01);
  }

  game.onPress(function(x, y) {
    if (state !== S.PLAYING || ready > 0 || done || finished) return;
    resolveTap(y < MIDY ? 'top' : 'bot');
  });

  game.onTap(function() {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(); }
    else if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; }
  });

  function finish() {
    if (done) return;
    done = true;
    game.audio.stopBgm();
    game.audio.play(ok ? 'se_success' : 'se_failure', 0.5);
    endWait = 1.3;
  }

  function drawNotes() {
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i], y = judgeY(n.lane) + 153, p = n.t / n.dur;
      var track = W * 0.15, span = (GATE_X - track) / 0.75;
      var x = track + span * p;
      var active = p >= EARLY && p <= LATE;
      game.draw.rect(track + span * EARLY, y - 39, span * (LATE - EARLY), 78, active ? C.gold : C.ink, 0.8);
      game.draw.rect(track + span * EARLY + 6, y - 33, span * (LATE - EARLY) - 12, 66, '#274752');
      game.draw.circle(x, y, 32, active ? C.gold : n.lane === 'top' ? C.top : C.bot);
      game.draw.circle(x, y, 15, C.white);
    }
  }

  var demo = { t: 0, gy: TOP_JUDGE, press: false };
  function stepDemo(dt) {
    demo.t += dt;
    var progress = demo.t % 1.46;
    var lane = Math.floor(demo.t / 1.46) % 2 ? 'bot' : 'top';
    var note = newNote(lane, 1);
    note.t = Math.min(0.75, progress);
    notes = [note];
    demo.gy = judgeY(lane) + 153;
    demo.press = progress >= 0.75 && progress < 0.99;
    brakeTop = demo.press && lane === 'top' ? 1 : 0;
    brakeBot = demo.press && lane === 'bot' ? 1 : 0;
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      stepDemo(dt);
      bg();
      drawNotes();
      game.draw.hand(GATE_X, demo.gy, { press: demo.press, scale: 15 });
      txt(GAME_TITLE, W / 2, H * 0.06, 42, C.white);
      txt('光が枠に入ったら担当側を押す', CX, MIDY + 116, 42, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, MIDY - 30, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, MIDY + 44, 36, C.gold);
      } else {
        txt('INSERT COIN', W / 2, MIDY + 44, 26, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.06, 46, ok ? C.good : C.bad);
      txt(score + ' / ' + TARGET_SCORE, W / 2, MIDY - 20, 30, C.gold);
      if (!ok) txt('あと' + (TARGET_SCORE - score) + '点!', W / 2, MIDY + 20, 24, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, MIDY + 60, 24, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(score * 10, { score: score, missTop: missTop, missBot: missBot });
        else game.end.failure({ score: score, missTop: missTop, missBot: missBot });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      for (var i = notes.length - 1; i >= 0; i--) {
        var n = notes[i];
        n.t += dt;
        if (n.t / n.dur > LATE) {
          registerMiss(n);
          if (finished) break;
        }
      }
    }
    brakeTop = Math.max(0, brakeTop - dt);
    brakeBot = Math.max(0, brakeBot - dt);

    bg();
    if (!finished) drawNotes();

    txt(score + ' / ' + TARGET_SCORE, W / 2, H * 0.06, 30, C.white);
    txt('上の制動手  ·  MISS ' + missTop, CX, TOP_JUDGE + 256, 34, C.top);
    txt('下の制動手  ·  MISS ' + missBot, CX, BOT_JUDGE + 256, 34, C.bot);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, MIDY, 56, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
