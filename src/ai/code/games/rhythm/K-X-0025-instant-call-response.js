// K-X-0025-instant-call-response.js
// インスタントコールレスポンス — 問いかけられた合図の直後、間を置かずに答えて返す
// 操作: 呼びかけの合図(吹き出し)が出た瞬間、すぐに画面をタップして答える。合図の前に押すと失格
// 終わり: 規定回数(6回)を間を置かず答えられれば成功。1回でも早押し/遅れれば失敗
// @mechanic: reaction_duel
// @theme: call_response_instant
// 世界観: 稽古場の問答。師が不定の間を置いて問いを投げ、弟子(プレイヤー)は合図が出た瞬間だけ間を置かずに答え返す
// 残るもの: 正誤(CLEAR/GAME OVER) + 答えられた回数とSCORE
// スタイル: 1BIT INK
// @art-direction: light

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 1BIT INK: 紙のような明るい下地に濃い墨色、差し色は朱一色のみ
  var C = {
    bg: '#f2ece0', bg2: '#e6ddc9', ink: '#171310', paper: '#f7f1e4',
    accent: '#b23a2c', good: '#2f6b3a', bad: '#b23a2c', gold: '#8a6d1f',
  };

  var GAME_TITLE = 'CALL BACK';
  var ROUNDS = 6;
  var CX = W * 0.5;
  var CUE_Y = H * 0.30, RESP_Y = H * 0.82;
  var CUE_LIMIT = 0.7;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var roundIdx, hits, score, phase, waitT, waitDur, cueT;
  var done, endWait, finished, ready, gapT;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.paper, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var CALLER = [
    '.......hhh.......', '......hhhhh......', '.....hhhhhhh.....', '.....hsssssh.....',
    '.....sksksks.....', '.....sssssss.....', '......skkks......', '.......sss.......',
    '.....jjwwwjj.....', '...jjjjwjwjjjj...', '..jjjjjjwjjjjjj..', '.jjjjjjjjjjjjjjj.',
    '.jjjjjssssjjjjjj.', '..jjjjwjjwjjjjj..', '...jjjjjjjjjjj...', '..jjjjjjjjjjjjj..'
  ];
  var RESPONDER = [
    '.......hhh.......', '.....hhhhhhh.....', '.....hhhhhhh.....', '.....hsssssh.....',
    '.....sskskss.....', '.....sssssss.....', '......sssss......', '.......sss.......',
    '.....rrwwwrr.....', '....rrrrwrrrr....', '...rrrrrwrrrrr...', '..rrrrrrrrrrrrr..',
    '..rrrrrrrrrrrrr..', '...rrrrssrrrrr...', '..rrrrrrrrrrrrr..'
  ];
  var ROBES = { h: C.ink, k: '#342622', s: '#b79c7f', j: '#4e453a', r: '#836353', w: '#e2d1b6' };

  function bg() {
    game.draw.gradient(0, H, [[0, '#e5dac4'], [0.54, '#f2ead9'], [1, '#cdbb98']]);
    game.draw.rect(38, H * 0.16, W - 76, H * 0.38, '#907e66');
    game.draw.rect(56, H * 0.17, W - 112, H * 0.36, '#eee3ce');
    for (var i = 1; i < 8; i++) game.draw.rect(56 + i * (W - 112) / 8, H * 0.17, 5, H * 0.36, '#b5a389');
    for (var j = 1; j < 4; j++) game.draw.rect(56, H * (0.17 + j * 0.09), W - 112, 5, '#b5a389');
    game.draw.rect(0, H * 0.54, W, 20, '#796550');
    for (var p = -6; p <= 6; p++) game.draw.line(CX + p * 80, H * 0.55, CX + p * 198, H, '#baab89', 5);
    for (var row = 0; row < 5; row++) game.draw.rect(0, H * 0.59 + row * row * 26, W, 5, '#c3b28d');
  }

  function drawScene(cueOn, reply) {
    var time = game.time.elapsed;
    game.draw.circle(CX, CUE_Y + 87, 200, '#d1bd99', 0.25);
    game.draw.rect(CX - 190, CUE_Y + 131, 380, 28, '#9c7d60');
    game.draw.rect(CX - 190, CUE_Y + 131, 380, 9, '#b59b77');
    game.draw.rect(CX - 201, RESP_Y + 135, 402, 19, '#9e896c', 0.4);
    game.draw.sprite(CALLER, ROBES, CX, CUE_Y + Math.sin(time * 2.2) * 6, 18, { anchor: 'center' });
    if (cueOn) {
      game.draw.rect(CX - 146, H * 0.445, 292, 112, C.accent);
      game.draw.rect(CX - 129, H * 0.445 + 13, 258, 86, C.paper);
      game.draw.line(CX + 44, H * 0.445, CX + 77, H * 0.414, C.accent, 14);
      txt('答える', CX, H * 0.445 + 66, 56, C.accent);
    }
    game.draw.sprite(RESPONDER, ROBES, CX, RESP_Y - (reply ? 18 : 0), 20, { anchor: 'center' });
    if (reply) {
      for (var i = -1; i <= 1; i++) {
        game.draw.line(CX + i * 65, RESP_Y - 180, CX + i * 100, RESP_Y - 220, C.accent, 9);
      }
    }
  }

  function initGame() {
    roundIdx = 0; hits = 0; score = 0;
    phase = 'wait'; waitT = 0; waitDur = game.random(0.9, 2.1); cueT = 0;
    done = false; endWait = 0; finished = false;
    ready = 0.8; gapT = 0;
  }

  function advance() {
    if (roundIdx >= ROUNDS) { ok = true; finished = true; finish(); return; }
    phase = 'wait'; waitT = 0; waitDur = game.random(0.85, 2.0); cueT = 0;
  }

  function fail(x, y) {
    game.feedback.bad(x, y, { text: 'MISS' });
    ok = false; finished = true; finish();
  }

  function resolveTap() {
    if (state !== S.PLAYING || ready > 0 || done || finished) return;
    if (phase === 'wait') { fail(CX, RESP_Y); return; }
    if (phase === 'cue') {
      hits++;
      score += cueT <= 0.25 ? 200 : 100;
      game.audio.tone(330, 0.12, { wave: 'triangle', volume: 0.17 });
      game.feedback.good(CX, RESP_Y, { text: cueT <= 0.25 ? 'PERFECT' : 'GOOD', color: cueT <= 0.25 ? C.gold : C.good });
      roundIdx++;
      phase = 'gap';
      gapT = 0.28;
      if (roundIdx >= ROUNDS) advance();
    }
  }

  game.onPress(resolveTap);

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

  var demo = { t: 0, gx: CX, gy: RESP_Y, press: false, phase: 'wait', wT: 0, wDur: 1.0, cT: 0, did: false };
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % 1.9;
    if (cyc < dt || demo.t <= dt) { demo.phase = 'wait'; demo.wT = 0; demo.wDur = 1.0; demo.cT = 0; demo.did = false; }
    demo.gx = CX + Math.sin(game.time.elapsed * 2.4) * 12;
    demo.gy = RESP_Y + Math.cos(game.time.elapsed * 2.0) * 8;
    demo.press = false;
    if (demo.phase === 'wait') {
      demo.wT += dt;
      if (demo.wT >= demo.wDur) { demo.phase = 'cue'; demo.cT = 0; }
    } else {
      demo.cT += dt;
      if (!demo.did && demo.cT >= 0.16) {
        demo.did = true;
        game.feedback.good(CX, RESP_Y, { text: 'PERFECT', color: C.gold });
      }
      demo.press = demo.cT >= 0.16 && demo.cT < 0.38;
    }
  }

  game.onUpdate(function(dt) {
    if (state === S.ATTRACT) {
      if (roundIdx === undefined) initGame();
      bg();
      stepDemo(dt);
      drawScene(demo.phase === 'cue' && !demo.did, demo.press);
      txt('「答える」が出たら押す', CX, H * 0.65, 44, C.ink);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 16 });
      txt(GAME_TITLE, W / 2, H * 0.08, 44, C.ink);
      txt('BEST ' + (game.best > 0 ? game.best : '-'), W / 2, H * 0.12, 24, C.accent);
      if (Math.floor(game.time.elapsed * 1.8) % 2 === 0) {
        txt('► 100円 投入 ◄', W / 2, H * 0.94, 38, C.accent);
      } else {
        txt('INSERT COIN', W / 2, H * 0.94, 26, C.ink);
      }
      return;
    }

    if (state === S.RESULT) {
      bg();
      drawScene(false, false);
      txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.08, 48, ok ? C.good : C.bad);
      txt(hits + ' / ' + ROUNDS, W / 2, H * 0.13, 30, C.gold);
      txt('SCORE ' + score, W / 2, H * 0.18, 22, C.ink);
      if (!ok) txt('あと' + (ROUNDS - hits) + '!', W / 2, H * 0.23, 22, C.ink);
      if (Math.floor(game.time.elapsed * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.94, 26, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        if (ok) game.end.success(score, { hits: hits, total: ROUNDS });
        else game.end.failure({ hits: hits, total: ROUNDS });
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap');
    } else if (!finished) {
      if (phase === 'wait') {
        waitT += dt;
        if (waitT >= waitDur) {
          phase = 'cue'; cueT = 0;
          game.audio.tone(554, 0.10, { wave: 'sine', volume: 0.23 });
        }
      } else if (phase === 'cue') {
        cueT += dt;
        if (cueT > CUE_LIMIT) { fail(CX, RESP_Y); }
      } else if (phase === 'gap') {
        gapT -= dt;
        if (gapT <= 0) advance();
      }
    }

    bg();
    drawScene(!finished && phase === 'cue', phase === 'gap');
    if (!finished && ready <= 0 && phase === 'wait') txt('合図を待つ', CX, H * 0.65, 44, C.ink);

    txt(hits + ' / ' + ROUNDS, W / 2, H * 0.06, 32, C.ink);
    game.draw.rect(60, 150, W - 120, 16, C.ink, 0.15);
    game.draw.rect(60, 150, (W - 120) * (hits / ROUNDS), 16, C.accent);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.56, 56, C.accent);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
