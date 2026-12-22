// K-X-0027-shared-drum-split.js
// シェアードドラムスプリット — 隣同士で分担する一つの大太鼓を、光った側だけ叩き分ける
// 操作: 大太鼓の左右どちらかが光って膨らみきった瞬間、光った側をタップして打つ
// 終わり: 規定打数(10打)を叩き切れば成功。3回外せば失敗
// @mechanic: alternate_tap
// @theme: shared_drum_split
// 世界観: 祭り櫓の大太鼓を隣同士で分担する打ち手。太鼓は一つだが受け持ちは左右で分かれており、光った側の音符だけを自分の持ち場として打ち抜く
// 残るもの: 正誤(CLEAR/GAME OVER) + 打てた回数
// スタイル: 90s PRE-RENDER
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s PRE-RENDER: くすんだ質感、強いドロップシャドウ、少数の階調
  var C = {
    bg: '#2a1f16', bg2: '#160f0a', drum: '#5c3a22', drumEdge: '#2f1c10',
    hotL: '#ff8a3d', hotR: '#3dc9ff', good: '#4dff8a', bad: '#ff4d5e',
    gold: '#ffd400', white: '#f4ece0', ink: '#0a0603',
  };

  var GAME_TITLE = 'SPLIT DRUM';
  var TOTAL = 10;
  var MISS_LIMIT = 3;
  var LX = W * 0.28, RXp = W * 0.72, DY = H * 0.50;
  var DURS_BASE = 1.15;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var seq, round, hits, misses, beatT, resolved, score;
  var done, endWait, finished, ready, hitStop, flashTime, strikeSide;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var DRUMMER = ['...hhh...', '...hhh...', '..bbbbb..', '.bhbbbhb.', '...bbb...', '..bwbwb..', '..b...b..'];

  function bg() {
    game.draw.gradient(0, H, [[0, C.bg2], [1, C.bg]]);
    for (var post = 0; post < 2; post++) {
      var x = W * (post ? 0.91 : 0.09);
      game.draw.rect(x - 16, H * 0.18, 32, H * 0.77, '#56332a');
      game.draw.line(x, H * 0.31, x + (post ? -145 : 145), H * 0.19, '#56332a', 21);
    }
    for (var i = 0; i < 6; i++) {
      var x = W * (0.13 + i * 0.147), y = H * 0.25 + Math.sin(i * 0.62) * 35;
      game.draw.line(x, H * 0.18, x, y, '#83684b', 4);
      game.draw.circle(x, y + 24, 54, '#f29a44', 0.11);
      game.draw.rect(x - 23, y, 46, 57, '#bc6040');
      game.draw.rect(x - 11, y + 5, 22, 47, '#f4ba6b');
    }
  }

  function beatDur(i) { return Math.max(0.75, DURS_BASE - i * 0.035); }

  function buildSeq() {
    seq = [];
    var last = null, run = 0;
    for (var i = 0; i < TOTAL; i++) {
      var side = Math.random() < 0.5 ? 'L' : 'R';
      if (side === last) { run++; if (run >= 2) { side = side === 'L' ? 'R' : 'L'; run = 0; } } else { run = 0; }
      seq.push(side); last = side;
    }
  }

  function drawDrum(litSide, strikeSide, progress) {
    var center = W * 0.5;
    game.draw.circle(center, DY + 82, 327, C.drumEdge);
    game.draw.circle(center, DY + 40, 327, C.drum);
    for (var bolt = 0; bolt < 18; bolt++) {
      var angle = Math.PI * 2 * bolt / 18;
      game.draw.circle(center + Math.cos(angle) * 310, DY + 40 + Math.sin(angle) * 310, 10, '#b18950');
    }
    game.draw.circle(center, DY + 40, 289, '#d6ab79');
    game.draw.circle(center, DY + 29, 270, '#ead0ad');
    game.draw.line(center, DY - 183, center, DY + 239, '#a48160', 6);
    for (var i = 0; i < 2; i++) {
      var x = i ? RXp : LX, side = i ? 'R' : 'L', color = i ? C.hotR : C.hotL;
      if (litSide === side || strikeSide === side) {
        var radius = 30 + Math.min(1, progress) * 82;
        game.draw.circle(x, DY + 35, 113, color, 0.36);
        game.draw.circle(x, DY + 35, radius, strikeSide === side || progress >= 0.8 ? C.white : color, 0.85);
      }
      game.draw.sprite(DRUMMER, { h: '#d8a782', b: color, w: C.white }, x, H * 0.79, 22, { anchor: 'center' });
      game.draw.line(x, H * 0.76, x + (i ? -47 : 47), H * (strikeSide === side ? 0.62 : 0.69), '#ceab7a', 14);
    }
  }

  function initGame() {
    buildSeq(); round = 0; hits = 0; misses = 0; beatT = 0; resolved = false; score = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; flashTime = 0; strikeSide = null;
  }

  function resolveTap(x) {
    if (state !== S.PLAYING || ready > 0 || hitStop > 0 || done || finished || resolved) return;
    resolved = true;
    var side = x < W * 0.5 ? 'L' : 'R';
    var dur = beatDur(round);
    var ratio = beatT / dur;
    var wantSide = seq[round];
    var px = wantSide === 'L' ? LX : RXp;
    if (side === wantSide && ratio >= 0.8 && ratio <= 1.25) {
      hits++; score += 100; flashTime = 0.15; strikeSide = wantSide; hitStop = 0.08;
      game.feedback.good(px, DY, { text: ratio >= 0.9 && ratio <= 1.1 ? 'PERFECT' : 'GOOD', color: C.gold });
      game.audio.tone(side === 'L' ? 105 : 148, 0.16, { wave: 'triangle', volume: 0.28 });
    } else {
      misses++; hitStop = 0.25;
      game.feedback.bad(px, DY, { text: 'MISS' });
    }
    advance();
  }

  function advance() {
    round++;
    if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); return; }
    if (round >= TOTAL) { ok = true; finished = true; finish(); return; }
    beatT = 0; resolved = false;
  }

  game.onPress(function(x) { resolveTap(x); });

  game.onTap(function() {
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

  var demo = { t: 0, gx: LX, gy: DY, press: false, side: 'L', did: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 1.7;
    if (cyc < dt || demo.t <= dt) { demo.side = demo.side === 'L' ? 'R' : 'L'; beatT = 0; demo.did = false; }
    beatT = cyc;
    var px = demo.side === 'L' ? LX : RXp;
    demo.gx = px + Math.sin(game.time.elapsed * 2.4) * 10;
    demo.gy = DY + Math.cos(game.time.elapsed * 2.0) * 8;
    var ratio = cyc / 1.35;
    demo.press = ratio > 0.85 && ratio < 1.0;
    if (demo.press && !demo.did) { demo.did = true; flashTime = 0.15; strikeSide = demo.side; game.feedback.good(px, DY, { text: 'PERFECT', color: C.gold }); }
  }

  game.onUpdate(function(dt) {
    flashTime = Math.max(0, flashTime - dt);
    if (state === S.ATTRACT) {
      if (round === undefined) initGame();
      bg();
      stepDemo(dt);
      drawDrum(demo.side, flashTime > 0 ? strikeSide : null, beatT / 1.35);
      txt('光が広がったら、その側を叩く', W / 2, H * 0.88, 42, C.white);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.white);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.gold);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.95, 38, C.gold);
      } else {
        txt('INSERT COIN', W / 2, H * 0.95, 26, C.white);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawDrum(null, null, 0);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(hits + ' / ' + TOTAL, W / 2, H * 0.13, 30, C.gold);
      if (!ok) txt('あと' + (TOTAL - hits) + '打', W / 2, H * 0.18, 22, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.95, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(score, { hits: hits, total: TOTAL });
        else game.end.failure({ hits: hits, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      beatT += dt;
      var dur = beatDur(round);
      if (beatT / dur > 1.25 && !resolved) {
        resolved = true; misses++; hitStop = 0.25;
        var wantSide = seq[round];
        game.feedback.bad(wantSide === 'L' ? LX : RXp, DY, { text: 'MISS' });
        advance();
      }
    }

    bg();
    drawDrum(finished ? null : seq[round], flashTime > 0 ? strikeSide : null, finished ? 0 : beatT / beatDur(round));

    txt(hits + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (hits / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.58, 56, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
