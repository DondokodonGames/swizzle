// K-X-0022-ensemble-part-cue.js
// アンサンブルパートキュー — 合奏の中、自分の担当パートに流れてくる音符を判定ラインで打つ
// 操作: 上から降りてくる音符が判定ラインに重なった瞬間にタップする
// 終わり: 全9音をミス2回以内で終えれば成功。3回外せば失敗
// @mechanic: rhythm
// @theme: ensemble_solo_part
// 世界観: 合奏の輪の中、自分の持ち場に立つ演奏者。他の奏者は自動で音を刻み続け、自分は流れてくる自分のパートの音符だけを判定ラインで打つ
// 残るもの: 正誤(CLEAR/GAME OVER) + 打てた音符数とPERFECT数
// スタイル: 8bit HANDHELD
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HANDHELD: 限定パレット、大きいドット、くっきりした縁取り
  var C = {
    bg: '#132022', bg2: '#0a1214', lane: '#1e3436', laneEdge: '#2f5254',
    note: '#ffd23f', accent: '#3fd6ff', good: '#4dff8a', bad: '#ff4d5e',
    gold: '#ffd400', white: '#eaf7f6', ink: '#040a0a',
  };

  var GAME_TITLE = 'PART CUE';
  var TOTAL = 9;
  var MISS_LIMIT = 3;
  var LINE_Y = H * 0.74;
  var SPAWN_Y = H * 0.24;
  var CX = W * 0.5;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var hits, misses, perfects, combo, fever, round, note, score;
  var done, endWait, finished, ready, hitStop, flashLine;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var PLAYER = ['...hhh...', '..hhhhh..', '..hsssh..', '..sksks..', '...sss...', '..jjjjj..', '.jjjsjjj.', 'jjjjjjjjj', '..jjjjj..'];
  var BACKUP = ['...hhh...', '..hhhhh..', '..sssss..', '..sksks..', '...sss...', '..jjjjj..', '.jjjjjjj.', 'jjjjjjjjj'];
  var SKIN = '#cea57b';
  var BASS = [98, 110, 131, 110, 98, 87, 98, 110, 98];
  var VIBES = [392, 440, 523, 587, 523, 440, 392, 330, 392];

  function newNote() {
    return { t: 0, dur: 1.0, resolved: false, beat: -1 };
  }

  function bg() {
    game.draw.gradient(0, H, [[0, '#102738'], [0.54, '#335b68'], [1, '#1b2731']]);
    game.draw.circle(W * 0.82, H * 0.18, 62, '#efd0a2', 0.76);
    for (var i = 0; i < 11; i++) {
      var x = i * 104, top = H * 0.30 + (i * 53) % 210;
      game.draw.rect(x, top, 100, H * 0.62 - top, '#283a48');
      for (var y = top + 30; y < H * 0.58; y += 80) {
        game.draw.rect(x + 16, y, 16, 25, '#b9925a', 0.72);
        game.draw.rect(x + 54, y, 19, 25, '#e5c47d', 0.68);
      }
    }
    game.draw.rect(0, H * 0.62, W, H * 0.38, '#55443e');
    for (var floor = 0; floor < 7; floor++) game.draw.rect(0, H * 0.62 + 29 * floor + floor * floor * 9, W, 4, '#7a5e4b');
    if (fever > 0) game.draw.rect(0, 0, W, H, C.gold, 0.08 + Math.sin(game.time.elapsed * 10) * 0.02);
  }

  function drawBackup() {
    var p = note ? note.t / note.dur : 0;
    var bob = Math.max(0, 1 - (p % 0.5) * 10) * 15;
    var bassX = W * 0.20, kitX = W * 0.80, y = H * 0.584;
    game.draw.sprite(BACKUP, { h: '#26212b', s: SKIN, k: C.ink, j: '#5c735e' }, bassX, y + bob, 18, { anchor: 'center' });
    game.draw.circle(bassX + 31, y + 56, 51, '#aa6043');
    game.draw.circle(bassX + 25, y + 21, 37, '#bd7b4e');
    game.draw.line(bassX + 26, y + 65, bassX + 57, y - 84, '#664139', 22);
    game.draw.line(bassX + 26, y + 65, bassX + 58, y - 84, '#e7c08c', 4);
    game.draw.sprite(BACKUP, { h: '#362733', s: SKIN, k: C.ink, j: '#5d6386' }, kitX, y - bob, 18, { anchor: 'center' });
    game.draw.circle(kitX, y + 66, 63, '#303a50');
    game.draw.circle(kitX, y + 66, 52, '#c8b383');
    game.draw.circle(kitX, y + 66, 38, '#8d594c');
    game.draw.line(kitX + 85, y + 64, kitX + 85, y - 23, '#30303c', 7);
    game.draw.line(kitX + 63, y - 21, kitX + 112, y - 27, '#d4af60', 10);
  }

  function drawPlayer(color) {
    var y = H * 0.86;
    game.draw.sprite(PLAYER, { h: '#24212b', s: SKIN, k: C.ink, j: color }, CX, y + 24, 20, { anchor: 'center' });
    for (var bar = 0; bar < 7; bar++) {
      var x = CX - 129 + bar * 38;
      game.draw.rect(x, y - 74, 30, 62 + bar * 5, flashLine > 0 ? '#f2de84' : '#ae9e6d');
    }
    game.draw.line(CX - 151, y - 37, CX + 151, y - 37, '#555060', 8);
  }

  function drawLane() {
    var active = note && Math.abs(note.t / note.dur - 1) <= 0.12 && !finished;
    game.draw.rect(CX - 140, SPAWN_Y - 40, 280, LINE_Y - SPAWN_Y + 80, C.ink, 0.83);
    game.draw.rect(CX - 150, LINE_Y - 25, 300, 50, active ? C.gold : C.laneEdge);
    game.draw.rect(CX - 140, LINE_Y - 15, 280, 30, flashLine > 0 ? C.white : C.lane);
  }

  function drawNote(n) {
    if (!n) return;
    var p = Math.min(1.3, n.t / n.dur);
    var y = SPAWN_Y + (LINE_Y - SPAWN_Y) * p;
    game.draw.rect(CX - 39, y - 25, 78, 50, C.ink);
    game.draw.rect(CX - 32, y - 18, 64, 36, C.note);
    game.draw.rect(CX - 29, y - 15, 58, 7, C.white, 0.62);
  }

  function initGame() {
    hits = 0; misses = 0; perfects = 0; combo = 0; fever = 0; round = 0; score = 0;
    note = newNote();
    done = false; endWait = 0; finished = false;
    ready = 0.8; hitStop = 0; flashLine = 0;
  }

  function resolveHit() {
    if (state !== S.PLAYING || ready > 0 || hitStop > 0 || done || finished || !note || note.resolved) return;
    note.resolved = true;
    var ratio = note.t / note.dur;
    if (ratio >= 0.88 && ratio <= 1.12) {
      hits++; perfects++; combo++; score += 100 + combo * 5;
      flashLine = 0.15; hitStop = 0.08;
      game.audio.tone(VIBES[round], 0.18, { wave: 'sine', volume: 0.18 });
      game.feedback.good(CX, LINE_Y, { text: 'PERFECT', color: C.gold });
      if (combo === 5) { fever = 2.5; game.fx.popup('FEVER!', CX, LINE_Y - 300, { color: C.gold, size: 38 }); game.audio.play('se_milestone', 0.4); }
    } else if (ratio >= 0.65 && ratio <= 1.3) {
      hits++; combo++; score += 50 + combo * 3;
      flashLine = 0.1; hitStop = 0.06;
      game.audio.tone(VIBES[round], 0.14, { wave: 'sine', volume: 0.12 });
      game.feedback.good(CX, LINE_Y, { text: 'GOOD', color: C.good });
    } else {
      misses++; combo = 0;
      hitStop = 0.25;
      game.feedback.bad(CX, LINE_Y, { text: 'MISS' });
    }
    advance();
  }

  function advance() {
    round++;
    if (misses >= MISS_LIMIT) { ok = false; finished = true; finish(); return; }
    if (round >= TOTAL) { ok = true; finished = true; finish(); return; }
    note = newNote();
  }

  game.onPress(resolveHit);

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

  var demo = { t: 0, gx: CX, gy: LINE_Y, press: false, n: null, did: false };
  function stepDemo(dt) {
    demo.t += dt;
    var dur = 1.9;
    var cyc = demo.t % dur;
    if (cyc < dt || demo.t <= dt) { demo.n = newNote(); demo.n.dur = 1.6; demo.did = false; }
    demo.n.t += dt;
    note = demo.n;
    demo.gx = CX + Math.sin(game.time.elapsed * 2.4) * 12;
    demo.gy = LINE_Y + Math.cos(game.time.elapsed * 2.0) * 8;
    var ratio = demo.n.t / demo.n.dur;
    demo.press = ratio >= 0.98 && ratio < 1.10;
    if (demo.press && !demo.did) {
      demo.did = true;
      game.feedback.good(CX, LINE_Y, { text: 'PERFECT', color: C.gold });
      flashLine = 0.15;
    }
  }

  game.onUpdate(function(dt) {
    flashLine = Math.max(0, flashLine - dt);
    if (state === S.ATTRACT) {
      if (round === undefined) initGame();
      bg();
      stepDemo(dt);
      drawBackup();
      drawLane();
      drawNote(note);
      drawPlayer('#507991');
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt('音符がラインに重なったら押す', CX, H * 0.91, 40, C.white);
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
      drawBackup();
      drawLane();
      drawPlayer(ok ? '#507955' : '#99594f');
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 50, ok ? C.good : C.bad);
      txt(hits + ' / ' + TOTAL, W / 2, H * 0.13, 32, C.gold);
      txt('PERFECT ' + perfects, W / 2, H * 0.18, 22, C.white);
      if (!ok) txt('あと' + (MISS_LIMIT - misses) + '!', W / 2, H * 0.23, 22, C.white);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(score, { hits: hits, perfects: perfects, total: TOTAL });
        else game.end.failure({ hits: hits, perfects: perfects, total: TOTAL });
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      note.t += dt;
      var beat = Math.floor(note.t / (note.dur * 0.5));
      if (beat < 2 && beat > note.beat) {
        note.beat = beat;
        game.audio.tone(beat === 0 ? BASS[round] : BASS[round] * 1.5, 0.21, { wave: 'triangle', volume: 0.12 });
      }
      if (note.t / note.dur > 1.35 && !note.resolved) {
        note.resolved = true;
        misses++; combo = 0;
        hitStop = 0.25;
        game.feedback.bad(CX, LINE_Y, { text: 'MISS' });
        advance();
      }
    }
    if (fever > 0) fever -= dt;

    bg();
    drawBackup();
    drawLane();
    if (!finished) drawNote(note);
    drawPlayer('#507991');

    txt(hits + ' / ' + TOTAL, W / 2, H * 0.06, 32, C.white);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.5);
    game.draw.rect(60, 150, (W - 120) * (hits / TOTAL), 16, C.gold);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.5, 58, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
