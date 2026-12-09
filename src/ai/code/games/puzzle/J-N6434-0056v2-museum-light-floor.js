// J-N6434-0056v2-museum-light-floor.js
// 科学館のひかり床 — 六角形の床パネルが音といっしょに一枚ずつ光る順番を覚え、消灯後に解説員を同じ順に跳び移らせて踏んでみせる
// 操作: 光り終わって床が暗くなったら、光った順番どおりに六角パネルをタップ(解説員がそのパネルへ跳ぶ)。同じパネルが2回続けて光ったら2回タップ(社内メモ。画面には出さない)
// 終わり: 3回の実演(3枚・4枚・5枚)を間違えずに踏めばCLEAR。違うパネルを踏む/3秒止まる/時間切れでGAME OVER
// @mechanic: memory_sequence
// @theme: museum_light_floor
// 世界観: 休日の科学館の展示ホールで、新人の解説員が六角パネルの光る床の展示が灯った順番を覚え、ベンチで見学する子どもたちの前で同じ順にぴょんぴょん踏んで床を鳴らしてみせる
// 残るもの: 正誤(CLEAR/GAME OVER) + 正しく踏んだ枚数・ためらわず踏めたPERFECT数・残り秒スコア
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: light
var STYLE = { bg: ['#fde8f0', '#e6f0ff'], main: ['#ffb3d1', '#9fe0d0', '#c8b8ff'], accent: ['#ffd76a', '#ff7a8a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: パステル、白縁の丸い形。上の画面=見学席と情報、下の画面=遊ぶ床(2画面の名残)
  var C = {
    bgTop: STYLE.bg[0], bgLow: STYLE.bg[1], pink: STYLE.main[0], mint: STYLE.main[1], lilac: STYLE.main[2],
    gold: STYLE.accent[0], red: STYLE.accent[1], white: '#ffffff', ink: '#5a4a72', wall: '#fff6fa', wall2: '#f0e8ff',
    floor: '#e9e2f7', floor2: '#d9d0ee', unlit: '#d8cff0', lit: '#fff2a8', bench: '#c99f7a', panel: '#fbf9ff'
  };

  var GAME_TITLE = 'LIGHT FLOOR';
  var TIME_LIMIT = 18;
  var NEEDED = 3;
  var LENS = [3, 4, 5];
  var GAPS = [0.55, 0.45, 0.38];      // 光る間隔(回を追うごとに速くなる)
  var IDLE_LIMIT = 3;
  var HEX_PX = 13;
  var FCX = W / 2, FCY = Math.round(H * 0.677);   // 下の画面(床)の中心
  var HUD_Y = Math.round(H * 0.042);
  var DX = 180, DY = 196;
  var TILES = [
    { x: FCX, y: FCY }, { x: FCX, y: FCY - DY }, { x: FCX + DX, y: FCY - DY / 2 }, { x: FCX + DX, y: FCY + DY / 2 },
    { x: FCX, y: FCY + DY }, { x: FCX - DX, y: FCY + DY / 2 }, { x: FCX - DX, y: FCY - DY / 2 }
  ];
  var NOTES = ['G4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'];
  var MAT = { x: 165, y: 1690 };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var round, seq, phase, phT, inputIdx, idleT, lastStepT, stepsOk, perfects, guide, wrongTile, kidMood, kidT;
  var timeLeft, ready, hitStop, finished, ok, done, endWait, score, warnBeep, roundStart;

  // ── sprites ───────────────────────────────────────────
  var HEX = ['....RRRRRRR....', '...RFFFFFFFR...', '..RFFFFFFFFFR..', '.RFFFFFFFFFFFR.', 'RFFFFFFFFFFFFFR', 'RFFFFLFLFLFFFFR', 'RFFFFFFFFFFFFFR', 'RFFFFLFLFLFFFFR', 'RFFFFFFFFFFFFFR', '.RFFFFFFFFFFFR.', '..RFFFFFFFFFR..', '...RFFFFFFFR...', '....RRRRRRR....'];
  var HEX_PAL = {
    unlit: { R: '#ffffff', F: '#d8cff0', L: '#c6bce4' },
    lit: { R: '#ffffff', F: '#fff2a8', L: '#ffffff' },
    done: { R: '#ffffff', F: '#bfeedd', L: '#9fe0d0' },
    bad: { R: '#ffffff', F: '#ff9aa6', L: '#ff7a8a' },
    hint: { R: '#ffffff', F: '#ffd76a', L: '#fff2a8' },
    side: { R: '#b9addb', F: '#b9addb', L: '#b9addb' }
  };
  var GUIDE_A = ['...hhhh...', '..hhhhhh..', '..hksskh..', '..hssssh..', '...smms...', '..wwttww..', '.swwttwws.', '.swwwwwws.', '..wwwwww..', '..wwwwww..', '..ww..ww..', '..pp..pp..', '..pp..pp..', '.kkk..kkk.'];
  var GUIDE_B = ['...hhhh...', '..hhhhhh..', '..hksskh..', '..hssssh..', '...sOOs...', 's.wwttww.s', '.swwttwws.', '..wwwwww..', '..wwwwww..', '..wwwwww..', '.ww....ww.', '.pp....pp.', '.pp....pp.', 'kkk....kkk'];
  var GUIDE_PAL = { h: '#6a4a3a', k: '#3a2a3a', s: '#ffd9c0', m: '#e07a8a', O: '#e07a8a', w: '#ffffff', t: '#9fe0d0', p: '#8a7ab8' };
  var KID_A = ['..hhhh..', '.hhhhhh.', '.hksskh.', '.hssssh.', '..smms..', '.cccccc.', 'sccccccs', '.cccccc.', '..p..p..', '..k..k..'];
  var KID_B = ['s.hhhh.s', 'shhhhhhs', '.hksskh.', '.hssssh.', '..sOOs..', '.cccccc.', '.cccccc.', '.cccccc.', '..p..p..', '..k..k..'];
  var KID_C = ['..hhhh..', '.hhhhhh.', '.hnssnh.', '.hssssh.', '..snns..', '.cccccc.', 'sccccccs', '.cccccc.', '..p..p..', '..k..k..'];
  var KID_PALS = [
    { h: '#7a5038', k: '#3a2a3a', n: '#3a2a3a', s: '#ffd9c0', m: '#e07a8a', O: '#e07a8a', c: '#ffb3d1', p: '#8a7ab8' },
    { h: '#2e2a3a', k: '#3a2a3a', n: '#3a2a3a', s: '#f5c9a8', m: '#e07a8a', O: '#e07a8a', c: '#9fe0d0', p: '#6a8ab8' },
    { h: '#e0a040', k: '#3a2a3a', n: '#3a2a3a', s: '#ffe0cc', m: '#e07a8a', O: '#e07a8a', c: '#c8b8ff', p: '#7a6a9a' }
  ];
  var BULB = ['.yyy.', 'yyyyy', 'yywyy', '.yyy.', '.ggg.', '.ggg.'];

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 3, { size: sz, color: C.white, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function roundPanel(x, y, w, h, col, rim) {
    var r = 36;
    game.draw.rect(x - 8, y + r, w + 16, h - 2 * r, rim);
    game.draw.rect(x + r, y - 8, w - 2 * r, h + 16, rim);
    game.draw.circle(x + r, y + r, r + 8, rim); game.draw.circle(x + w - r, y + r, r + 8, rim);
    game.draw.circle(x + r, y + h - r, r + 8, rim); game.draw.circle(x + w - r, y + h - r, r + 8, rim);
    game.draw.rect(x, y + r, w, h - 2 * r, col);
    game.draw.rect(x + r, y, w - 2 * r, h, col);
    game.draw.circle(x + r, y + r, r, col); game.draw.circle(x + w - r, y + r, r, col);
    game.draw.circle(x + r, y + h - r, r, col); game.draw.circle(x + w - r, y + h - r, r, col);
  }

  function tileAt(x, y) {
    var best = -1, bd = 104;
    for (var i = 0; i < TILES.length; i++) {
      var d = Math.hypot(x - TILES[i].x, y - TILES[i].y);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function makeSeq(len, withRepeat) {
    var out = [], prev = -1;
    for (var i = 0; i < len; i++) {
      var k;
      do { k = Math.floor(game.random(0, 6.99)); } while (k === prev);
      out.push(k); prev = k;
    }
    if (withRepeat) { var j = 1 + Math.floor(game.random(0, len - 1.01)); out[j] = out[j - 1]; if (j + 1 < len && out[j + 1] === out[j]) out[j + 1] = (out[j] + 3) % 7; }
    return out;
  }

  function startRound() {
    seq = makeSeq(LENS[round], round === 2);
    phase = 'show'; phT = -0.45; inputIdx = 0; idleT = 0; lastStepT = 0; roundStart = true;
  }

  function initGame() {
    round = 0; stepsOk = 0; perfects = 0; wrongTile = -1; kidMood = 0; kidT = 0;
    guide = { x: MAT.x, y: MAT.y, fx: MAT.x, fy: MAT.y, tx: MAT.x, ty: MAT.y, hop: 1, on: -1 };
    timeLeft = TIME_LIMIT; ready = 0.8; hitStop = 0; finished = false; ok = false; done = false; endWait = 0;
    score = 0; warnBeep = 0;
    startRound();
  }

  function hopTo(x, y, on) {
    guide.fx = guide.x; guide.fy = guide.y; guide.tx = x; guide.ty = y; guide.hop = 0; guide.on = on;
  }

  function showIndex() {
    // いま光っているパネル(同じパネルの連続は間に一瞬消える)
    if (phase !== 'show' || phT < 0) return -1;
    var g = GAPS[round];
    var k = Math.floor(phT / g);
    if (k >= seq.length) return -1;
    if (phT - k * g > g * 0.72) return -1;
    return k;
  }

  // 1枚踏む — プレイもデモもここを通る
  function stepOn(i, live) {
    if (phase !== 'answer') return;
    var p = TILES[i];
    hopTo(p.x, p.y, i);
    if (i === seq[inputIdx]) {
      var quick = idleT < 0.8;
      inputIdx++; stepsOk++; score += quick ? 30 : 20; if (quick) perfects++;
      idleT = 0; kidMood = 1; kidT = 0.35;
      if (live) {
        game.audio.tone(NOTES[i], 0.14, { wave: 'triangle', volume: 0.09 });
        game.fx.burst(p.x, p.y, { color: C.gold, count: 7, speed: 160 });
        if (quick) game.fx.popup('PERFECT', p.x, p.y - 120, { color: C.pink, size: 40 });
      }
      if (inputIdx >= seq.length) {
        score += 100;
        phase = 'clear'; phT = 0; kidMood = 1; kidT = 0.8;
        if (live) {
          game.feedback.good(FCX, FCY - 330, { text: 'NICE', color: C.mint, count: 18 });
          if (round === 1) { game.audio.play('se_milestone', 0.5); game.fx.popup((round + 1) + ' / ' + NEEDED, W / 2, 560, { color: C.gold, size: 72 }); }
          else game.audio.play('se_coin', 0.35);
        }
      }
      return true;
    }
    wrongTile = i; kidMood = -1; kidT = 2;
    phase = 'fail';
    if (live) { finished = true; ok = false; hitStop = 0.5; game.audio.play('se_break', 0.4); }
    return false;
  }

  function stepRound(dt, live) {
    phT += dt;
    if (kidT > 0) { kidT -= dt; if (kidT <= 0) kidMood = 0; }
    if (guide.hop < 1) {
      guide.hop = Math.min(1, guide.hop + dt / 0.2);
      var e = guide.hop;
      guide.x = guide.fx + (guide.tx - guide.fx) * e;
      guide.y = guide.fy + (guide.ty - guide.fy) * e - Math.sin(e * Math.PI) * 70;
    }
    if (phase === 'show') {
      var g = GAPS[round];
      if (live && phT >= 0) {
        var k = Math.floor(phT / g);
        if (k < seq.length && phT - k * g < dt + 0.0001) game.audio.tone(NOTES[seq[k]], 0.16, { wave: 'triangle', volume: 0.07 });
      }
      if (phT > seq.length * g + 0.2) {
        phase = 'answer'; phT = 0; idleT = 0;
        if (live) game.audio.play('se_tap', 0.35);
      }
    } else if (phase === 'answer') {
      idleT += dt;
      if (live && idleT > IDLE_LIMIT - 0.7) {
        warnBeep -= dt;
        if (warnBeep <= 0) { game.audio.tone('E6', 0.05, { wave: 'square', volume: 0.05 }); warnBeep = 0.17; }
        kidMood = -1; kidT = 0.2;
      }
      if (live && idleT >= IDLE_LIMIT) {
        wrongTile = seq[inputIdx]; phase = 'fail'; finished = true; ok = false; hitStop = 0.5; kidMood = -1; kidT = 2;
      }
    } else if (phase === 'clear') {
      if (phT > 0.6) {
        round++;
        if (round >= NEEDED) {
          round = NEEDED - 1; phase = 'done';
          if (live) { finished = true; ok = true; hitStop = 0.4; score += Math.round(timeLeft * 20); }
        } else { startRound(); hopTo(MAT.x, MAT.y, -1); }
      }
    }
  }

  // ── 入力 ─────────────────────────────────────────────
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.5); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; demo.cyc = 0; music(); return; }
    if (finished || ready > 0) return;
    if (phase !== 'answer') {
      game.audio.play('se_tap', 0.1);
      game.fx.burst(x, y, { color: C.lilac, count: 3, speed: 70 });
      return;
    }
    var i = tileAt(x, y);
    if (i < 0) { game.audio.play('se_tap', 0.15); game.fx.burst(x, y, { color: C.lilac, count: 4, speed: 90 }); return; }
    stepOn(i, true);
  });

  // ── ATTRACT: 本物の stepRound/stepOn。1回目は正しく踏み、2回目は2枚目で隣のパネルを踏んで失敗する ──
  var demo = { t: 0, cyc: 0, gx: W * 0.7, gy: 1650, press: false, wait: 0, hold: 0 };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || demo.restart) {
      demo.restart = false; initGame(); ready = 0; demo.wait = 0; demo.hold = 0; demo.cyc++;
    }
    if (phase === 'fail') {
      demo.hold += dt; demo.press = false;
      if (kidT > 0) kidT -= dt;
      if (demo.hold > 1.4) demo.restart = true;
      return;
    }
    stepRound(dt, false);
    var tx = W * 0.82, ty = 1690;
    if (phase === 'answer') {
      var goWrong = round === 1 && inputIdx === 1;
      var target = seq[inputIdx];
      if (goWrong) target = (target + 1) % 7 === seq[inputIdx + 1] ? (target + 2) % 7 : (target + 1) % 7;
      tx = TILES[target].x; ty = TILES[target].y;
      demo.wait += dt;
      demo.press = demo.wait > 0.32 && demo.wait < 0.48;
      if (demo.wait > 0.45) { demo.wait = 0; stepOn(target, false); }
    } else { demo.press = false; demo.wait = 0; }
    if (phase === 'done') demo.restart = true;
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 12);
    demo.gy += (ty - demo.gy) * Math.min(1, dt * 12);
  }

  // ── 描画 ─────────────────────────────────────────────
  function drawTop(t) {
    game.draw.gradient(0, H, [[0, C.bgTop], [0.45, C.bgLow], [1, C.bgTop]]);
    game.draw.rect(0, 0, W, H, C.pink, 0.03 + 0.03 * Math.sin(t * 1.4));
    // 上の画面: 展示ホールの壁と見学ベンチ
    roundPanel(60, 250, W - 120, 560, C.wall, C.white);
    for (var gb = 0; gb < 6; gb++) game.draw.rect(60, 300 + gb * 70, W - 120, 70, C.wall2, gb * 0.09);
    // 天井の吊り下げ電球(ゆれる)
    for (var b = 0; b < 4; b++) {
      var bx = 210 + b * 220, sw = Math.sin(t * 1.6 + b) * 10;
      game.draw.line(bx, 262, bx + sw, 330, C.lilac, 4);
      var lit = showIndex() >= 0;
      if (lit) game.draw.circle(bx + sw, 345, 40, C.lit, 0.5);
      game.draw.sprite(BULB, { y: lit ? C.lit : '#fff8d8', w: C.white, g: C.lilac }, bx + sw, 350, 8, { anchor: 'center' });
    }
    // 展示の案内板(六角の絵)と、今回の枚数スロット
    roundPanel(250, 400, 580, 150, C.panel, C.lilac);
    var shown = phase === 'show' && phT >= 0 ? Math.floor(phT / GAPS[round]) : -1;
    for (var i = 0; i < seq.length; i++) {
      var sx = 540 - (seq.length - 1) * 50 + i * 100;
      var filled = phase === 'show' ? i <= shown : i < inputIdx || phase === 'clear' || phase === 'done';
      game.draw.sprite(HEX, filled ? HEX_PAL.lit : HEX_PAL.unlit, sx, 475, 4, { anchor: 'center' });
    }
    // ベンチの子どもたち(見学のAI)
    game.draw.rect(170, 730, 740, 26, C.bench);
    game.draw.rect(190, 756, 20, 50, C.bench); game.draw.rect(870, 756, 20, 50, C.bench);
    for (var k = 0; k < 3; k++) {
      var kx = 330 + k * 210;
      var art = kidMood > 0 ? KID_B : kidMood < 0 ? KID_C : KID_A;
      var jump = kidMood > 0 ? Math.abs(Math.sin(t * 12 + k)) * 28 : 0;
      var fid = kidMood < 0 ? Math.sin(t * 22 + k) * 6 : 0;
      game.draw.sprite(art, KID_PALS[k], kx + fid, 668 - jump + Math.sin(t * 2 + k) * 3, 11, { anchor: 'center' });
    }
    // ちょうつがい
    game.draw.rect(140, 828, 220, 36, C.lilac); game.draw.rect(W - 360, 828, 220, 36, C.lilac);
    game.draw.rect(150, 838, 200, 8, C.white, 0.6); game.draw.rect(W - 350, 838, 200, 8, C.white, 0.6);
  }

  function drawFloor(t) {
    // 下の画面: 光る床
    roundPanel(60, 890, W - 120, 900, C.floor, C.white);
    for (var r = 0; r < 8; r++) game.draw.rect(96, 940 + r * 108, W - 192, 4, C.floor2, 0.6);
    var cur = showIndex();
    var warn = phase === 'answer' && idleT > IDLE_LIMIT - 0.7 && Math.floor(t * 12) % 2 === 0;
    for (var i = 0; i < TILES.length; i++) {
      var p = TILES[i];
      var pal = HEX_PAL.unlit, sc = HEX_PX;
      if (phase === 'show' && cur >= 0 && seq[cur] === i) pal = HEX_PAL.lit;
      if ((phase === 'answer' || phase === 'clear' || phase === 'done') && guide.on === i && guide.hop >= 1) pal = HEX_PAL.done;
      if (phase === 'clear' || phase === 'done') { if (seq.indexOf(i) >= 0 && Math.floor(t * 8) % 2 === 0) pal = HEX_PAL.lit; }
      if (phase === 'fail') {
        if (i === wrongTile && i !== seq[inputIdx]) { pal = HEX_PAL.bad; if (hitStop > 0) sc = HEX_PX + 3; }
        else if (i === seq[inputIdx]) pal = Math.floor(t * 6) % 2 ? HEX_PAL.hint : HEX_PAL.unlit;
      }
      if (warn) pal = pal === HEX_PAL.unlit ? HEX_PAL.bad : pal;
      game.draw.sprite(HEX, HEX_PAL.side, p.x, p.y + 14, sc, { anchor: 'center' });
      if (pal === HEX_PAL.lit) { game.draw.circle(p.x, p.y, 115, C.lit, 0.45); game.draw.circle(p.x, p.y, 150, C.white, 0.2); }
      if (phase === 'fail' && i === wrongTile && hitStop > 0) game.draw.circle(p.x, p.y, 150, C.white, 0.6);
      game.draw.sprite(HEX, pal, p.x, p.y, sc, { anchor: 'center' });
    }
    if (phase === 'answer' && roundStart && phT < 0.9) {
      // 自分の番の合図: 床の縁がふわっと光る
      game.draw.circle(FCX, FCY, 330 + phT * 60, C.white, 0.25 * (1 - phT / 0.9));
    }
    // 出発マット
    game.draw.circle(MAT.x, MAT.y + 40, 70, C.pink, 0.6);
    game.draw.circle(MAT.x, MAT.y + 40, 54, C.white, 0.6);
  }

  function drawGuide(t) {
    var airborne = guide.hop < 1;
    var fr = airborne || (phase === 'clear' && Math.floor(t * 8) % 2) ? GUIDE_B : GUIDE_A;
    var fall = phase === 'fail' && hitStop <= 0 ? 12 : 0;
    game.draw.circle(guide.tx, guide.ty + 40, 46, C.ink, 0.15);
    game.draw.sprite(fr, GUIDE_PAL, guide.x, guide.y - 40 + fall + (airborne ? 0 : Math.sin(t * 3) * 3), 10, { anchor: 'center' });
  }

  function drawHud(t) {
    var doneRounds = round + (phase === 'clear' || phase === 'done' ? 1 : 0);
    txt(doneRounds + ' / ' + NEEDED, W / 2, HUD_Y, 64, C.ink);
    txt(String(score), W - 90, HUD_Y, 44, C.pink, 'right');
    for (var r = 0; r < NEEDED; r++) game.draw.circle(110 + r * 54, HUD_Y, 18, r < doneRounds ? C.gold : C.white);
    var low = timeLeft < 4 && Math.floor(t * 6) % 2 === 0;
    game.draw.rect(90, 170, W - 180, 20, C.white);
    game.draw.rect(90, 170, (W - 180) * Math.max(0, timeLeft / TIME_LIMIT), 20, low ? C.red : C.mint);
    if (phase === 'answer') {
      var k = Math.max(0, 1 - idleT / IDLE_LIMIT);
      game.draw.rect(330, 212, 420 * k, 10, idleT > IDLE_LIMIT - 0.7 ? C.red : C.lilac);
    }
  }

  function drawScene(t) {
    drawTop(t);
    drawFloor(t);
    drawGuide(t);
  }

  function drawResult(t) {
    roundPanel(140, 380, W - 280, 400, C.white, ok ? C.mint : C.pink);
    txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, 450, 96, ok ? C.mint : C.red);
    game.draw.sprite(HEX, HEX_PAL.done, W / 2 - 150, 560, 5, { anchor: 'center' });
    txt('x ' + stepsOk, W / 2 - 50, 562, 54, C.ink, 'left');
    txt('PERFECT ' + perfects, W / 2 + 160, 562, 40, C.pink);
    if (ok) {
      txt('SCORE ' + score, W / 2, 640, 54, C.ink);
      if (score > game.best) txt('NEW RECORD', W / 2, 715, 52, C.red);
      else txt('BEST ' + game.best, W / 2, 715, 40, C.ink);
    } else {
      txt('あと' + Math.max(1, seq.length - inputIdx) + '枚!', W / 2, 640, 56, C.red);
      txt('BEST ' + game.best, W / 2, 715, 40, C.ink);
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (seq === undefined) initGame();

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      txt(GAME_TITLE, W / 2, 86, 92, C.pink);
      txt('HI-SCORE ' + game.best, W / 2, 180, 40, C.ink);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.965, 46, C.red);
      else txt('INSERT COIN', W / 2, H * 0.965, 40, C.ink);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      drawResult(t);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.965, 42, C.ink);
      return;
    }

    if (done) {
      endWait -= dt;
      if (kidT > 0) kidT -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { steps: stepsOk, rounds: round + (ok ? 1 : 0), perfect: perfects };
        if (ok) { game.audio.play('se_success', 0.6); game.end.success(score, stats); }
        else { game.audio.play('se_failure', 0.6); game.end.failure(stats); }
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0) {
        if (ok) {
          game.feedback.good(FCX, FCY, { text: 'CLEAR', color: C.gold, count: 30 });
          game.fx.burst(330, 672, { color: C.pink, count: 14, speed: 420 });
          game.fx.burst(750, 672, { color: C.mint, count: 14, speed: 420 });
          kidMood = 1; kidT = 2;
        } else {
          var p = TILES[wrongTile >= 0 ? wrongTile : 0];
          game.feedback.bad(p.x, p.y, { text: timeLeft <= 0 ? 'TIME UP' : 'MISS' });
        }
        done = true; endWait = 1.0;
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap', 0.4);
    } else if (!finished) {
      timeLeft -= dt;
      stepRound(dt, true);
      if (phase === 'answer' && phT > 0.9) roundStart = false;
      if (!finished && timeLeft <= 0) {
        timeLeft = 0; finished = true; ok = false; hitStop = 0.45; kidMood = -1; kidT = 2;
        wrongTile = seq[Math.min(inputIdx, seq.length - 1)]; phase = 'fail';
      }
    }

    drawScene(t);
    drawHud(t);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, FCY, 110, C.pink);
  });

  function music() {
    game.audio.melody([
      ['E5', 0.5], ['G5', 0.5], ['C6', 1], ['B5', 0.5], ['G5', 0.5], ['A5', 1],
      ['F5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 1.5], ['R', 0.5]
    ], { tempo: 112, wave: 'sine', volume: 0.05, loop: true, bass: [['C3', 2], ['A2', 2], ['F2', 2], ['G2', 2]] });
  }

  game.onStart(function() {
    music();
    state = S.ATTRACT;
    initGame();
  });
})(game);
