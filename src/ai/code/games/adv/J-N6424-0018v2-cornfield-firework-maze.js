// J-N6424-0018v2-cornfield-firework-maze.js
// 花火あかりのトウモロコシ迷路 — 花火が開いた一瞬だけ見える畑の道筋から曲がり角の向きの順番を覚え、暗がりの分かれ道で同じ向きを選んで出口の灯りへ進む
// 操作: 花火の光で道筋を見て覚える → 暗くなると子どもが歩き出し、分かれ道で止まるので下の矢印ボタン(左・右、後半はまっすぐも)で進む向きをタップ(社内メモ。画面には出さない)
// 終わり: 2枚の畑(分かれ道4つ・5つ)を抜けて出口の灯りに着けばCLEAR。行き止まりに3回ぶつかる(迷って立ち止まり過ぎも1回)/時間切れでGAME OVER
// @mechanic: memory_sequence
// @theme: cornfield_firework_maze
// 世界観: 秋祭りの夜の村はずれ、背の高いトウモロコシ畑の迷路の肝試しに参加した子どもが、打ち上げ花火の光で一瞬だけ見えた曲がり角の順番を覚え、小さな手提げ灯りだけを頼りに出口で待つ友だちの所まで歩き抜ける
// 残るもの: 正誤(CLEAR/GAME OVER) + 抜けた畑の数・正しく曲がった角の数・行き止まりの回数
// スタイル: HD POST 3D
// @art-direction: light
var STYLE = { bg: ['#1c1820', '#3a3028'], main: ['#8a7a4a', '#6a5a44', '#b8a070'], accent: ['#ffcf7a', '#d86a4a'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // HD POST 3D: 全体を褐色〜灰に寄せ、花火と灯りはブルーム(半透明円の重ね)、四辺はビネット。コントラストは潰し気味
  var C = {
    night: STYLE.bg[0], soil: STYLE.bg[1], corn: STYLE.main[0], path: STYLE.main[1], pathHi: STYLE.main[2],
    warm: STYLE.accent[0], red: STYLE.accent[1], cornDark: '#4e4630', leaf: '#6f7046', stalk: '#9a8a56',
    hay: '#c9a85a', hayDark: '#8a7038', white: '#f4ecdc', ink: '#120e12', sky: '#2a2a3c', good: '#b8d08a'
  };

  var GAME_TITLE = 'FIREWORK MAZE';
  var TIME_LIMIT = 20;
  var FORKS = [4, 5];
  var NEEDED = 9;                    // 曲がる角の総数
  var FLASH = [1.6, 1.25];           // 花火で明るい時間(2枚目は短い)
  var LIVES = 3;
  var CHOOSE_LIMIT = 2.5;
  var SPEED = 560;
  var LAMP_R = 135;
  var FIELD_T = Math.round(H * 0.15), FIELD_B = Math.round(H * 0.74);
  var BTN_Y = Math.round(H * 0.875);
  var BTN = { L: { x: 220, y: BTN_Y }, S: { x: 540, y: BTN_Y }, R: { x: 860, y: BTN_Y } };
  var DX = { L: -150, S: 0, R: 150 };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var field, map, phase, phT, walker, jIdx, lives, turnsOk, bumps, chooseT, light, sparks, bonkBale, fieldsDone;
  var timeLeft, ready, hitStop, finished, ok, done, endWait, score, warnBeep, kidFace, pressBtn;

  // ── sprites ───────────────────────────────────────────
  var KID_A = ['..oooo....', '.oooooo...', '.oOoOoo...', '..ssss....', '..sksk....', '..ssss....', '.rrrrrr...', 'bbbbbbbbl.', 'bbbbbbbbY.', '.bbbbbb.l.', '.bb..bb...', '.dd..dd...'];
  var KID_B = ['..oooo....', '.oooooo...', '.oOoOoo...', '..ssss....', '..sksk....', '..ssss....', '.rrrrrr...', 'bbbbbbbbl.', 'bbbbbbbbY.', '.bbbbbb.l.', '..bbbb....', '..dddd....'];
  var KID_SAD = ['..........', '..oooo....', '.oooooo...', '.oOoOoo...', '..ssss....', '..s--s....', '..ssss....', 'brrrrrrb..', 'bbbbbbbbl.', 'bbbbbbbbY.', '.bbbbbb...', '.dd..dd...'];
  var KID_PAL = { o: '#d8844a', O: '#f0c070', s: '#f0d0b0', k: '#2a1e1a', '-': '#2a1e1a', r: '#c85a4a', b: '#5a6a8a', d: '#3a3030', l: '#8a7a5a', Y: '#ffcf7a' };
  var FRIEND_A = ['.hhhh.', 'hhhhhh', '.sksk.', '.ssss.', 'wgggg.', '.gggg.', '.g..g.', '.d..d.'];
  var FRIEND_B = ['.hhhh.', 'hhhhhh', '.sksk.', '.ssss.', '.ggggw', '.gggg.', '.g..g.', '.d..d.'];
  var FRIEND_PAL = { h: '#3a2a22', s: '#f0d0b0', k: '#2a1e1a', w: '#f0d0b0', g: '#7a9a6a', d: '#3a3030' };
  var OWL_A = ['.bb.bb.', 'bwwbwwb', 'bwkbwkb', 'bbbybbb', '.bbbbb.', '.bbbbb.', '..y.y..'];
  var OWL_B = ['.bb.bb.', 'bbbbbbb', 'bbbbbbb', 'bbbybbb', '.bbbbb.', '.bbbbb.', '..y.y..'];
  var OWL_PAL = { b: '#7a6248', w: '#e8dcc0', k: '#1a1410', y: '#e0b060' };
  var CORN = ['..y..', '.gyg.', 'g.G.g', '.gGg.', 'g.G.g', '..G..'];
  var CORN_PAL = { y: '#c8a860', g: '#6f7046', G: '#9a8a56' };
  var BALE = ['.hhhhhh.', 'hHhhHhhh', 'hhhHhhHh', 'hHhhhHhh', '.hhhhhh.'];
  var BALE_PAL = { h: '#c9a85a', H: '#8a7038' };
  var BALE_HIT = { h: '#ffffff', H: '#ffe8b0' };
  var ARROW_L = ['...w....', '..ww....', '.wwwwwww', 'wwwwwwww', '.wwwwwww', '..ww....', '...w....'];
  var ARROW_U = ['...ww...', '..wwww..', '.wwwwww.', 'wwwwwwww', '..wwww..', '..wwww..', '..wwww..'];
  var LAMP = ['.ll.', 'lYYl', 'lYYl', '.ll.'];
  var LAMP_PAL = { l: '#8a7a5a', Y: '#ffcf7a' };
  var LAMP_OFF = { l: '#4a4238', Y: '#2a2622' };

  function txt(s, x, y, sz, col, align) {
    game.draw.text(s, x + 3, y + 4, { size: sz, color: 'rgba(0,0,0,0.55)', bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  // ── 畑の地図: 分かれ道の鎖。正しい枝は次の分かれ道へ、外れの枝は干し草の行き止まり ──
  function samplePts(pts, out, step) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      var len = Math.hypot(b.x - a.x, b.y - a.y);
      var n = Math.max(1, Math.ceil(len / step));
      for (var k = 0; k < n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n });
    }
    out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
  }

  function makeMap(fi) {
    var n = FORKS[fi];
    var top = FIELD_T + 70, bot = FIELD_B - 30;
    var segH = (bot - top) / (n + 1);
    var bendY = Math.min(90, segH * 0.48);
    var x = 540 + (game.random(0, 1) < 0.5 ? -150 : 150) * (game.random(0, 1) < 0.5 ? 1 : 0);
    var start = { x: x, y: bot };
    var J = [];
    var cy = bot - segH;
    for (var k = 0; k < n; k++) {
      var three = fi === 1 && (k === 1 || k === 3);
      var dirs = three ? ['L', 'S', 'R'] : ['L', 'R'];
      var opts = dirs.filter(function(d) { var nx = x + DX[d]; return nx >= 250 && nx <= 830 && !(d === 'S' && !three); });
      if (three) opts = opts.filter(function(d) { return d !== 'S' || game.random(0, 1) < 0.6; });
      var correct = opts[Math.floor(game.random(0, opts.length - 0.01))];
      var nx = x + DX[correct];
      var nextY = k === n - 1 ? top : cy - segH;
      var edge = correct === 'S' ? [{ x: x, y: cy }, { x: x, y: cy - bendY }, { x: x, y: nextY }] : [{ x: x, y: cy }, { x: nx, y: cy - bendY }, { x: nx, y: nextY }];
      var stubs = {};
      for (var d = 0; d < dirs.length; d++) {
        var dd = dirs[d];
        if (dd === correct) continue;
        var sx = x + DX[dd];
        stubs[dd] = dd === 'S' ? [{ x: x, y: cy }, { x: x, y: cy - bendY - 70 }] : [{ x: x, y: cy }, { x: sx, y: cy - bendY }, { x: sx, y: cy - bendY - 30 }];
      }
      J.push({ x: x, y: cy, dirs: dirs, correct: correct, edge: edge, stubs: stubs });
      x = nx; cy = nextY;
    }
    var exit = { x: x, y: top };
    var dots = [];
    samplePts([start, { x: J[0].x, y: J[0].y }], dots, 18);
    var bales = [];
    for (var j = 0; j < J.length; j++) {
      samplePts(J[j].edge, dots, 18);
      for (var key in J[j].stubs) {
        var sp = J[j].stubs[key];
        samplePts(sp, dots, 18);
        bales.push({ x: sp[sp.length - 1].x, y: sp[sp.length - 1].y - 16, j: j, dir: key });
      }
    }
    samplePts([exit, { x: exit.x, y: exit.y - 60 }], dots, 18);
    return { J: J, start: start, exit: exit, dots: dots, bales: bales };
  }

  function makeWalker(pts) {
    var segs = [], len = 0;
    for (var i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(l); len += l; }
    return { pts: pts, segs: segs, len: len, s: 0, x: pts[0].x, y: pts[0].y, face: 1 };
  }
  function stepWalker(w, ds) {
    w.s = Math.max(0, Math.min(w.len, w.s + ds));
    var acc = 0;
    for (var i = 0; i < w.segs.length; i++) {
      if (w.s <= acc + w.segs[i] || i === w.segs.length - 1) {
        var f = w.segs[i] > 0 ? (w.s - acc) / w.segs[i] : 1;
        var a = w.pts[i], b = w.pts[i + 1];
        var nx = a.x + (b.x - a.x) * Math.min(1, f), ny = a.y + (b.y - a.y) * Math.min(1, f);
        if (Math.abs(nx - w.x) > 0.5) w.face = nx < w.x ? -1 : 1;
        w.x = nx; w.y = ny;
        return;
      }
      acc += w.segs[i];
    }
  }

  function startField() {
    map = makeMap(field);
    phase = 'launch'; phT = 0; jIdx = 0; light = 0; chooseT = 0; bonkBale = null;
    walker = makeWalker([map.start, { x: map.J[0].x, y: map.J[0].y }]);
  }

  function initGame() {
    field = 0; lives = LIVES; turnsOk = 0; bumps = 0; sparks = []; fieldsDone = 0;
    timeLeft = TIME_LIMIT; ready = 0.8; hitStop = 0; finished = false; ok = false; done = false; endWait = 0;
    score = 0; warnBeep = 0; kidFace = 0; pressBtn = { L: 0, S: 0, R: 0 };
    startField();
  }

  function burstFirework(x, y, live) {
    var cols = ['#ffd08a', '#ff9a7a', '#c8d8ff'];
    var col = cols[field % 3];
    for (var i = 0; i < 30; i++) {
      var a = i / 30 * Math.PI * 2;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, life: 1.5, col: col });
      if (i % 2 === 0) sparks.push({ x: x, y: y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: 1.3, col: C.white });
    }
    if (live) { game.audio.play('se_break', 0.35); game.audio.tone('C3', 0.3, { wave: 'noise', volume: 0.08 }); }
  }

  // 向きを選ぶ — プレイもデモもここを通る
  function choose(dir, live) {
    if (phase !== 'choose') return;
    var J = map.J[jIdx];
    if (J.dirs.indexOf(dir) < 0) { if (live) game.audio.play('se_tap', 0.1); return; }
    pressBtn[dir] = 0.2;
    if (dir === J.correct) {
      turnsOk++; score += 50 + (chooseT < 0.8 ? 30 : 0);
      walker = makeWalker(J.edge);
      phase = 'walk';
      if (live) {
        game.audio.tone(['C5', 'D5', 'E5', 'G5', 'A5'][Math.min(4, jIdx)], 0.1, { wave: 'triangle', volume: 0.08 });
        game.fx.burst(J.x, J.y, { color: C.warm, count: 6, speed: 140 });
        if (chooseT < 0.8) game.fx.popup('NICE', J.x, J.y - 70, { color: C.good, size: 40 });
      }
    } else {
      walker = makeWalker(J.stubs[dir]);
      phase = 'stub';
      bonkBale = null;
      for (var b = 0; b < map.bales.length; b++) if (map.bales[b].j === jIdx && map.bales[b].dir === dir) bonkBale = map.bales[b];
      if (live) game.audio.play('se_tap', 0.25);
    }
  }

  function loseLife(live, why) {
    lives--; bumps++; kidFace = 0.8;
    if (live) game.feedback.bad(walker.x, walker.y - 60, { text: why, shake: 8 });
    if (lives <= 0) {
      phase = 'fail';
      if (live) { finished = true; ok = false; hitStop = 0.5; }
      return true;
    }
    return false;
  }

  function stepField(dt, live) {
    phT += dt;
    if (kidFace > 0) kidFace -= dt;
    for (var k in pressBtn) if (pressBtn[k] > 0) pressBtn[k] -= dt;
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i];
      s.vx *= 1 - dt * 1.6; s.vy = s.vy * (1 - dt * 1.6) + 140 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }
    if (phase === 'launch') {
      if (live && phT < dt + 0.0001) game.audio.tone(330, 0.55, { wave: 'sine', volume: 0.06, slide: 600 });
      if (phT >= 0.6) { phase = 'flash'; phT = 0; burstFirework(map.exit.x < 540 ? 760 : 320, FIELD_T - 40, live); }
    } else if (phase === 'flash') {
      var F = FLASH[field];
      light = phT < 0.12 ? phT / 0.12 : phT < F * 0.55 ? 1 : Math.max(0, 1 - (phT - F * 0.55) / (F * 0.45));
      if (phT >= F) { light = 0; phase = 'walk'; phT = 0; if (live) game.audio.play('se_tap', 0.3); }
    } else if (phase === 'walk') {
      stepWalker(walker, SPEED * dt);
      if (walker.s >= walker.len) {
        if (walker.pts[walker.pts.length - 1].y <= map.exit.y + 1) {
          phase = 'arrive'; phT = 0; fieldsDone++; score += 150;
          if (live) {
            game.feedback.good(map.exit.x, map.exit.y - 40, { text: 'NICE', color: C.warm, count: 18 });
            burstFirework(map.exit.x, FIELD_T + 20, false);
            if (fieldsDone === 1) { game.audio.play('se_milestone', 0.5); game.fx.popup(fieldsDone + ' / ' + FORKS.length, W / 2, H * 0.42, { color: C.warm, size: 76 }); }
          }
        } else {
          if (walker.pts.length === 2 && jIdx === 0 && walker.pts[0].y === map.start.y) { /* スタートから最初の分かれ道 */ }
          else jIdx++;
          phase = 'choose'; chooseT = 0; warnBeep = 0;
        }
      }
    } else if (phase === 'choose') {
      chooseT += dt;
      if (live && chooseT > CHOOSE_LIMIT - 0.7) {
        warnBeep -= dt;
        if (warnBeep <= 0) { game.audio.tone('A5', 0.05, { wave: 'square', volume: 0.05 }); warnBeep = 0.16; }
      }
      if (live && chooseT >= CHOOSE_LIMIT) {
        if (!loseLife(true, 'MISS')) { phase = 'bonk'; phT = 0; bonkBale = null; }
        chooseT = 0;
      }
    } else if (phase === 'stub') {
      stepWalker(walker, SPEED * dt);
      if (walker.s >= walker.len) {
        if (live) game.audio.play('se_break', 0.25);
        if (!loseLife(live, 'MISS')) { phase = 'bonk'; phT = 0; }
      }
    } else if (phase === 'bonk') {
      if (phT >= 0.4) { phase = bonkBale ? 'back' : 'choose'; phT = 0; chooseT = 0; }
    } else if (phase === 'back') {
      stepWalker(walker, -SPEED * 1.2 * dt);
      if (walker.s <= 0) { phase = 'choose'; chooseT = 0; bonkBale = null; }
    } else if (phase === 'arrive') {
      if (phT >= 0.7) {
        field++;
        if (field >= FORKS.length) {
          field = FORKS.length - 1; phase = 'done';
          if (live) { finished = true; ok = true; hitStop = 0.45; score += Math.round(timeLeft * 25) + lives * 50; }
        } else startField();
      }
    }
  }

  // ── 入力 ─────────────────────────────────────────────
  function btnAt(x, y) {
    if (y < H * 0.78) return null;
    var best = null, bd = 170;
    for (var k in BTN) { var d = Math.hypot(x - BTN[k].x, y - BTN[k].y); if (d < bd) { bd = d; best = k; } }
    return best;
  }

  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin', 0.5); state = S.PLAYING; initGame(); return; }
    if (state === S.RESULT) { state = S.ATTRACT; initGame(); demo.t = 0; demo.cyc = 0; music(); return; }
    if (finished || ready > 0) return;
    var b = btnAt(x, y);
    if (phase !== 'choose' || !b) {
      game.audio.play('se_tap', 0.1);
      game.fx.burst(x, y, { color: C.warm, count: 3, speed: 70 });
      return;
    }
    choose(b, true);
  });

  // ── ATTRACT: 本物の stepField/choose。2つ目の分かれ道で一度わざと外れの枝へ入り、干し草にぶつかってから戻って正解へ ──
  var demo = { t: 0, cyc: 0, gx: W / 2, gy: BTN_Y, press: false, wait: 0, wrongDone: false };
  function stepDemo(dt) {
    demo.t += dt;
    if (demo.t <= dt || demo.restart) {
      demo.restart = false; initGame(); ready = 0; demo.wait = 0; demo.wrongDone = false; demo.cyc++;
    }
    stepField(dt, false);
    var tx = W / 2, ty = BTN_Y + 120;
    if (phase === 'choose') {
      var J = map.J[jIdx];
      var dir = J.correct;
      if (jIdx === 1 && !demo.wrongDone) {
        for (var i = 0; i < J.dirs.length; i++) if (J.dirs[i] !== J.correct) dir = J.dirs[i];
      }
      tx = BTN[dir].x; ty = BTN[dir].y;
      demo.wait += dt;
      demo.press = demo.wait > 0.4 && demo.wait < 0.56;
      if (demo.wait > 0.55) {
        demo.wait = 0;
        if (dir !== J.correct) demo.wrongDone = true;
        choose(dir, false);
      }
    } else { demo.press = false; demo.wait = 0; }
    if (phase === 'arrive' && phT > 0.65) demo.restart = true;
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 9);
    demo.gy += (ty - demo.gy) * Math.min(1, dt * 9);
  }

  // ── 描画 ─────────────────────────────────────────────
  function drawField(t, L) {
    if (game.draw.hasImage && game.draw.hasImage('scene')) {
      game.draw.image('scene', 0, 0, W, H);
    } else {
      game.draw.gradient(0, H, [[0, C.sky], [0.14, C.night], [0.5, C.soil], [1, C.night]]);
      // 遠景: 村の灯りと山影
      for (var m = 0; m < 6; m++) game.draw.circle(90 + m * 190, FIELD_T + 10, 120, '#262230');
      for (var v = 0; v < 7; v++) game.draw.circle(80 + v * 150, FIELD_T - 30 + (v % 2) * 14, 5, C.warm, 0.55 + 0.3 * Math.sin(t * 2 + v));
      // 畑(トウモロコシの列)
      game.draw.rect(60, FIELD_T, W - 120, FIELD_B - FIELD_T + 40, C.cornDark);
      for (var r = 0; r < 18; r++) {
        var ry = FIELD_T + 20 + r * 64;
        if (ry > FIELD_B + 20) break;
        game.draw.rect(60, ry + 30, W - 120, 10, C.ink, 0.25);
        for (var c = 0; c < 14; c++) {
          var cx = 90 + c * 70 + (r % 2) * 35;
          if (cx > W - 80) continue;
          var sway = Math.sin(t * 1.3 + r * 0.7 + c) * 3;
          game.draw.sprite(CORN, CORN_PAL, cx + sway, ry, 9, { anchor: 'center' });
        }
      }
    }
    // 道(土の粒を重ねた太い道)
    var dots = map.dots;
    for (var i = 0; i < dots.length; i++) game.draw.circle(dots[i].x, dots[i].y, 36, C.path);
    for (var j = 0; j < dots.length; j++) game.draw.circle(dots[j].x, dots[j].y, 22, C.pathHi, 0.45);
    // 行き止まりの干し草
    for (var b = 0; b < map.bales.length; b++) {
      var bl = map.bales[b];
      var hit = bonkBale === bl && (phase === 'bonk' || hitStop > 0);
      if (hit) game.draw.circle(bl.x, bl.y, 70, C.white, 0.6);
      game.draw.circle(bl.x + 8, bl.y + 26, 34, C.ink, 0.35);
      game.draw.sprite(BALE, hit ? BALE_HIT : BALE_PAL, bl.x, bl.y, hit ? 13 : 10, { anchor: 'center' });
    }
    // 暗闇(花火の光の分だけ薄くなる)
    game.draw.rect(60, FIELD_T, W - 120, FIELD_B - FIELD_T + 40, C.ink, 0.9 * (1 - L));
    // 手提げ灯り: 足もとだけ道が見える(枝の先は見えない)
    if (L < 1) {
      var kx = walker.x, ky = walker.y;
      var fl = phase === 'choose' && chooseT > CHOOSE_LIMIT - 0.7 ? (Math.floor(t * 14) % 2 ? 0.5 : 1) : 1;
      game.draw.circle(kx, ky, LAMP_R + 20, C.warm, 0.08 * fl);
      for (var q = 0; q < dots.length; q++) {
        var d = Math.hypot(dots[q].x - kx, dots[q].y - ky);
        if (d > LAMP_R) continue;
        var a = (1 - d / LAMP_R) * (1 - L) * fl;
        game.draw.circle(dots[q].x, dots[q].y, 30, C.path, a);
        game.draw.circle(dots[q].x, dots[q].y, 18, C.pathHi, a * 0.6);
      }
      game.draw.circle(kx, ky, LAMP_R * 0.7, C.warm, 0.1 * fl);
      // ぶつかった干し草だけは灯りの中で見せる(失敗の因果)
      for (var e = 0; e < map.bales.length; e++) {
        var be = map.bales[e];
        var hitE = bonkBale === be && (phase === 'bonk' || phase === 'back' || hitStop > 0 || phase === 'fail');
        if (!hitE) continue;
        if (phase === 'bonk' || hitStop > 0) game.draw.circle(be.x, be.y, 74, C.white, 0.55);
        game.draw.sprite(BALE, phase === 'bonk' || hitStop > 0 ? BALE_HIT : BALE_PAL, be.x, be.y, phase === 'bonk' || hitStop > 0 ? 13 : 10, { anchor: 'center' });
      }
    }
  }

  function drawExit(t) {
    var ex = map.exit.x, ey = map.exit.y;
    // ゴールは暗くても常に光っている
    game.draw.circle(ex, ey - 30, 110, C.warm, 0.12 + 0.05 * Math.sin(t * 3));
    game.draw.circle(ex, ey - 30, 60, C.warm, 0.2);
    game.draw.rect(ex - 90, ey - 110, 14, 110, '#6a5038'); game.draw.rect(ex + 76, ey - 110, 14, 110, '#6a5038');
    game.draw.rect(ex - 100, ey - 118, 200, 16, '#7a5e40');
    game.draw.sprite(LAMP, LAMP_PAL, ex - 83, ey - 80, 9, { anchor: 'center' });
    game.draw.sprite(LAMP, LAMP_PAL, ex + 83, ey - 80, 9, { anchor: 'center' });
    game.draw.sprite(Math.floor(t * 0.7) % 4 === 0 ? OWL_B : OWL_A, OWL_PAL, ex + 83, ey - 150, 8, { anchor: 'center' });
    var wave = phase === 'arrive' || (finished && ok) ? Math.floor(t * 8) % 2 : Math.floor(t * 2) % 2;
    game.draw.sprite(wave ? FRIEND_B : FRIEND_A, FRIEND_PAL, ex - 10, ey - 50 - (phase === 'arrive' ? Math.abs(Math.sin(t * 12)) * 20 : 0), 9, { anchor: 'center' });
  }

  function drawKid(t) {
    var moving = phase === 'walk' || phase === 'stub' || phase === 'back';
    var art = kidFace > 0 || (phase === 'fail' && hitStop <= 0) || (finished && !ok) ? KID_SAD : (moving && Math.floor(t * 9) % 2 ? KID_B : KID_A);
    var shake = phase === 'bonk' ? Math.sin(t * 60) * 6 : 0;
    game.draw.circle(walker.x, walker.y + 34, 30, C.ink, 0.4);
    game.draw.circle(walker.x + 30 * walker.face, walker.y + 10, 26, C.warm, 0.25 + 0.08 * Math.sin(t * 11));
    game.draw.sprite(art, KID_PAL, walker.x + shake, walker.y - 20 + (moving ? 0 : Math.sin(t * 3) * 2), 8, { anchor: 'center', flipX: walker.face < 0 });
  }

  function drawSparks(t) {
    for (var i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      var a = Math.min(1, s.life / 0.8);
      game.draw.circle(s.x, s.y, 16, s.col, 0.15 * a);
      game.draw.circle(s.x, s.y, 6, s.col, a);
    }
    if (phase === 'launch') {
      var lx = map.exit.x < 540 ? 760 : 320;
      var ly = FIELD_T + 260 - phT / 0.6 * 300;
      game.draw.circle(lx, ly, 8, C.warm);
      for (var k = 1; k < 6; k++) game.draw.circle(lx + Math.sin(t * 30 + k) * 3, ly + k * 22, 5 - k * 0.6, C.warm, 0.5 - k * 0.08);
    }
    if (phase === 'flash' && phT < 0.5) {
      var bx = map.exit.x < 540 ? 760 : 320;
      game.draw.circle(bx, FIELD_T - 40, 220, '#fff0d0', 0.25 * (1 - phT / 0.5));
      game.draw.circle(bx, FIELD_T - 40, 110, '#ffffff', 0.35 * (1 - phT / 0.5));
    }
  }

  function drawButtons(t) {
    game.draw.rect(0, H * 0.79, W, H * 0.21, '#141016', 0.85);
    var J = map.J[Math.min(jIdx, map.J.length - 1)];
    var active = phase === 'choose';
    var keys = ['L', 'S', 'R'];
    for (var i = 0; i < 3; i++) {
      var k = keys[i], b = BTN[k];
      var avail = active ? J.dirs.indexOf(k) >= 0 : k !== 'S' || (field === 1);
      var pr = pressBtn[k] > 0;
      var pulse = active && avail ? 0.5 + 0.3 * Math.sin(t * 7 + i) : 0.2;
      game.draw.circle(b.x, b.y, 118, C.white, avail ? pulse * 0.5 : 0.06);
      game.draw.circle(b.x, b.y, 104, pr ? C.warm : '#3a3028', avail ? 1 : 0.4);
      game.draw.circle(b.x - 20, b.y - 26, 40, C.white, 0.08);
      var art = k === 'S' ? ARROW_U : ARROW_L;
      game.draw.sprite(art, { w: avail ? C.white : '#6a5e50' }, b.x, b.y, 12, { anchor: 'center', flipX: k === 'R' });
    }
    if (phase === 'choose') {
      var kk = Math.max(0, 1 - chooseT / CHOOSE_LIMIT);
      game.draw.rect(W / 2 - 300, H * 0.8, 600 * kk, 12, chooseT > CHOOSE_LIMIT - 0.7 ? C.red : C.warm);
    }
  }

  function drawVignette() {
    game.draw.rect(0, 0, 70, H, '#000000', 0.35);
    game.draw.rect(W - 70, 0, 70, H, '#000000', 0.35);
    game.draw.rect(0, 0, W, 50, '#000000', 0.3);
    game.draw.rect(0, H - 60, W, 60, '#000000', 0.3);
  }

  function drawHud(t) {
    txt(fieldsDone + ' / ' + FORKS.length, W / 2, H * 0.04, 62, C.warm);
    for (var i = 0; i < LIVES; i++) game.draw.sprite(LAMP, i < lives ? LAMP_PAL : LAMP_OFF, 110 + i * 62, H * 0.04, 10, { anchor: 'center' });
    txt(String(score), W - 100, H * 0.04, 44, C.white, 'right');
    var low = timeLeft < 4 && Math.floor(t * 6) % 2 === 0;
    game.draw.rect(100, H * 0.085, W - 200, 16, '#3a3028');
    game.draw.rect(100, H * 0.085, (W - 200) * Math.max(0, timeLeft / TIME_LIMIT), 16, low ? C.red : C.warm);
  }

  function currentLight() {
    if (state === S.RESULT || (finished && hitStop <= 0)) return 0.85;
    if (phase === 'flash') return light;
    if (phase === 'arrive') return 0.25;
    return 0;
  }

  function drawScene(t) {
    var L = currentLight();
    drawField(t, L);
    drawExit(t);
    drawKid(t);
    drawSparks(t);
    drawButtons(t);
    drawVignette();
  }

  function drawResult(t) {
    game.draw.rect(100, H * 0.3, W - 200, 470, '#1a1418', 0.85);
    game.draw.rect(100, H * 0.3, W - 200, 8, ok ? C.good : C.red);
    txt(ok ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.34, 96, ok ? C.warm : C.red);
    game.draw.sprite(ARROW_U, { w: C.good }, W / 2 - 170, H * 0.4, 8, { anchor: 'center' });
    txt(turnsOk + ' / ' + NEEDED, W / 2 - 40, H * 0.4, 54, C.white, 'left');
    game.draw.sprite(BALE, BALE_PAL, W / 2 + 200, H * 0.4, 7, { anchor: 'center' });
    txt('x ' + bumps, W / 2 + 260, H * 0.4, 44, C.white, 'left');
    if (ok) {
      txt('SCORE ' + score, W / 2, H * 0.455, 54, C.warm);
      if (score > game.best) txt('NEW RECORD', W / 2, H * 0.5, 52, C.good);
      else txt('BEST ' + game.best, W / 2, H * 0.5, 40, C.white);
    } else {
      txt('あと' + Math.max(1, NEEDED - turnsOk) + '角!', W / 2, H * 0.455, 56, C.warm);
      txt('BEST ' + game.best, W / 2, H * 0.5, 40, C.white);
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (map === undefined) initGame();

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.gx, demo.gy, { press: demo.press, scale: 14 });
      txt(GAME_TITLE, W / 2, H * 0.045, 84, C.warm);
      txt('HI-SCORE ' + game.best, W / 2, H * 0.09, 40, C.white);
      if (Math.floor(t * 1.8) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.975, 44, C.warm);
      else txt('INSERT COIN', W / 2, H * 0.975, 40, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      drawResult(t);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.975, 40, C.white);
      return;
    }

    if (done) {
      endWait -= dt;
      for (var i = sparks.length - 1; i >= 0; i--) { sparks[i].life -= dt; sparks[i].y += 60 * dt; if (sparks[i].life <= 0) sparks.splice(i, 1); }
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { fields: fieldsDone, turns: turnsOk, bumps: bumps };
        if (ok) { game.audio.play('se_success', 0.6); game.end.success(score, stats); }
        else { game.audio.play('se_failure', 0.6); game.end.failure(stats); }
      }
    } else if (hitStop > 0) {
      hitStop -= dt;
      if (hitStop <= 0) {
        if (ok) {
          game.feedback.good(map.exit.x, map.exit.y, { text: 'CLEAR', color: C.warm, count: 30 });
          burstFirework(300, FIELD_T + 60, false); burstFirework(780, FIELD_T + 40, false);
        } else {
          game.feedback.bad(walker.x, walker.y - 40, { text: timeLeft <= 0 ? 'TIME UP' : 'GAME OVER', size: 60 });
        }
        done = true; endWait = 1.0;
      }
    } else if (ready > 0) {
      ready -= dt;
      if (ready <= 0) game.audio.play('se_tap', 0.4);
    } else if (!finished) {
      timeLeft -= dt;
      stepField(dt, true);
      if (!finished && timeLeft <= 0) { timeLeft = 0; finished = true; ok = false; hitStop = 0.45; phase = 'fail'; kidFace = 2; }
    }

    drawScene(t);
    drawHud(t);
    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.45, 110, C.warm);
  });

  function music() {
    game.audio.melody([
      ['A4', 1], ['C5', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 0.5], ['B4', 0.5],
      ['A4', 0.5], ['G4', 0.5], ['A4', 1], ['E4', 1], ['R', 1]
    ], { tempo: 92, wave: 'triangle', volume: 0.05, loop: true, bass: [['A2', 2], ['F2', 2], ['G2', 2], ['E2', 2]] });
  }

  game.onStart(function() {
    music();
    state = S.ATTRACT;
    initGame();
  });
})(game);
