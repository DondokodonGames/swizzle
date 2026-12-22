// K-X-0010v3-candy-shop-pair-bag.js
// 駄菓子屋の飴玉ふたつ詰め — 拍ごとに瓶からざるへ転がり込む飴玉の中から同じ色の二つを見つけ、指していい拍の頭で一つずつ続けて指して袋に詰める。拍型が 4拍子→3拍子→裏打ち と切り替わる
// 操作: 瓶が傾いた拍に飴玉が一つずつざるに落ちる。ざるに同じ色の飴玉が二つそろったら、指していい拍(上の拍ランプの手の印)の頭で片方を指し、次の手の印の拍の頭でもう片方を指すと袋に詰まる。拍の頭からのずれでPERFECT/GOOD。手の印のない拍や拍の頭から外れた指し・違う色を二つ目に指す・次の手の印の拍までに二つ目を指さない はMISS。次の組の飴玉が落ちるまで(曲の終わりまで)に詰めないと、そろった二つは縁から転がり落ちてMISS。ざるが満杯のまま次が落ちると一番古い飴玉が転がり落ち、それがそろいの片方ならMISS(どちらも0.7秒前から震えて赤く点滅)
// 終わり: 120BPM・前奏1小節のあと 4拍子3小節(どの拍でも指せる・色と形が一致)→3拍子4小節(2・3拍目だけ指せる・形はばらばら)→裏打ち3小節(2・4拍目だけ指せる)の約20秒・7組。切り替わりの2拍前に鈴が鳴り、左上の拍子札と拍ランプが点滅して次の型を見せる。MISS 2回以内で流し終えればCLEAR(判定の点+組の点×連続ボーナス)。MISS 3回でGAME OVER
// @mechanic: pair_match
// @theme: candy_shop_pair_bagging
// 世界観: 下町の駄菓子屋の奥の間で、店番の少女が大瓶から拍ごとにざるへ転がり出る色とりどりの飴玉の中から同じ色の二つを見つけ、拍に乗って二つずつ紙袋に詰めていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・詰めた組数・PERFECT/GOOD/MISS数・最大コンボ
// スタイル: 90s HANDHELD COLOR
// @art-direction: wood
var STYLE = { bg: ['#e9dcb8', '#c9b48a'], main: ['#6b4a32', '#c8584f', '#5a86b8'], accent: ['#d8c860', '#3a2a20'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 90s HANDHELD COLOR: 彩度を落とした少ない色、太く単純な形、密度を上げない。日焼けした液晶の黄ばみ
  var C = { ink: STYLE.accent[1], wood: STYLE.main[0], woodL: '#9a7652', paper: '#ece4d0', gold: STYLE.accent[0], red: STYLE.main[1], blue: STYLE.main[2], green: '#6f9a52', glass: '#b8ccc8' };
  var CANDY = ['#c8584f', '#d8924a', '#d8c860', '#7aa858', '#5a86b8', '#9a6aa8', '#ece4d4'];
  var CANDY_D = ['#8a3a34', '#9a6230', '#9a8c3a', '#4e7038', '#3a5a80', '#6a4676', '#b0a690'];

  var GAME_TITLE = 'CANDY PAIRS';
  var BPM = 120;
  var SPB = 60 / BPM;
  var LEAD = 0.05;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.13;
  var MISS_MAX = 3;
  var CAP = 6;
  var DROP_T = 0.4;           // 瓶の口からざるまで(拍)
  var WARN_B = 1.4;           // 転がり落ちる予告(拍)
  var END_BEAT = 40;
  var CHANGES = [16, 28];
  // 落ちる拍と「組を作る」印
  var DROPS = [{ b: 2 }, { b: 4 }, { b: 6, pair: 1 }, { b: 8 }, { b: 10 }, { b: 12, pair: 1 }, { b: 14 },
    { b: 16, pair: 1 }, { b: 19 }, { b: 22, pair: 1 }, { b: 25 }, { b: 28, pair: 1 }, { b: 30 }, { b: 32, pair: 1 }, { b: 34 }, { b: 36, pair: 1 }];
  var DEMO_DROPS = [{ b: 0 }, { b: 2, pair: 1 }, { b: 4 }, { b: 6, pair: 1 }, { b: 8 }, { b: 10 }];
  var DEMO_END = 12;
  var TOTAL = 7;

  var SLOTS = [{ x: 330, y: 990 }, { x: 540, y: 935 }, { x: 750, y: 990 }, { x: 330, y: 1170 }, { x: 540, y: 1215 }, { x: 750, y: 1170 }];
  var JAR_X = 540, JAR_Y = 540, MOUTH_Y = 690;
  var BAG_X = 300, BAG_Y = 1640;
  var GIRL_X = 820, GIRL_Y = 1600;

  // ---- ドット絵 ----
  var BALL = ['..kkkkk..', '.kccccck.', 'kchhcccck', 'kchccccck', 'kccccccck', 'kcccccdck', 'kccccddck', '.kcdddck.', '..kkkkk..'];
  var TWIST = ['....kkkkk....', 'w..kchccck..w', 'ww.kchccck.ww', 'wwwkccccckwww', 'wwwkcccdckwww', 'ww.kccddck.ww', 'w..kcdddck..w', '....kkkkk....'];
  var STRIPE = ['..kkkkk..', '.kccccck.', 'khhhhhhhk', 'kccccccck', 'khhhhhhhk', 'kccccccck', 'khhhhhhhk', '.kcdddck.', '..kkkkk..'];
  var SHAPES = [BALL, TWIST, STRIPE];
  var GIRL_A = ['...kkkkkk...', '..kkkkkkkk..', '.kkrrkkkkkk.', '.kssssssssk.', '.kskssssksk.', '..ssssssss..', '...ssppss...', '....ssss....', '..aaaaaaaa..', '.saawwwwaas.', '.saawwwwaas.', '..aawwwwaa..', '...aa..aa...', '...kk..kk...'];
  var GIRL_B = ['...kkkkkk...', '..kkkkkkkk..', '.kkrrkkkkkk.', '.kssssssssk.', '.kskssssksk.', '..ssssssss..', 's..ssppss..s', 's...ssss...s', '.saaaaaaaas.', '..aawwwwaa..', '..aawwwwaa..', '..aawwwwaa..', '...aa..aa...', '...kk..kk...'];
  var GIRL_OOPS = ['...kkkkkk...', '..kkkkkkkk..', '.kkrrkkkkkk.', '.kssssssssk.', '.kskksskksk.', '..ssssssss..', '...spppps...', '....ssss....', '..aaaaaaaa..', '.saawwwwaas.', '.saawwwwaas.', '..aawwwwaa..', '...aa..aa...', '...kk..kk...'];
  var PAL_GIRL = { k: '#3a2a20', r: '#c8584f', s: '#e8c8a0', p: '#c87060', a: '#5a86b8', w: '#ece4d0' };
  var PAL_FLASH = { k: '#ffffff', c: '#ffffff', d: '#ffffff', h: '#ffffff', w: '#ffffff' };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, drops, dropIdx, candies, songT, beatN, schedB, running, readyT, hitStop, pendingBad, missFx;
  var sel, score, perfects, goods, misses, combo, maxCombo, bagged, over, won, outroT, prevBest, milestone;
  var girlT, oopsT, beatPulse, jarTilt, seed, endBeat, chimeDone, signFlash;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(n) {
    if (demoMode) { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); }
    return Math.floor(game.random(0, n)) % n;
  }

  // ---- 拍型(メドレー) ----
  function partOf(b) { if (demoMode || b < CHANGES[0]) return 0; return b < CHANGES[1] ? 1 : 2; }
  function meterOf(part) { return part === 1 ? 3 : 4; }
  function beatInBar(b) {
    var p = partOf(b);
    if (p === 0) return ((b % 4) + 4) % 4;
    if (p === 1) return (b - CHANGES[0]) % 3;
    return (b - CHANGES[1]) % 4;
  }
  function isTapBeat(b) {
    if (b < 0) return false;
    var p = partOf(b), i = beatInBar(b);
    if (p === 0) return true;
    if (p === 1) return i !== 0;
    return i === 1 || i === 3;
  }
  function nextTapBeat(b) { var n = b + 1; while (!isTapBeat(n) && n < b + 8) n++; return n; }
  function isDropBeat(b) { for (var i = 0; i < drops.length; i++) if (drops[i].b === b) return true; return false; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    seed = 7;
    drops = demoMode ? DEMO_DROPS : DROPS;
    endBeat = demoMode ? DEMO_END : END_BEAT;
    dropIdx = 0; candies = [];
    songT = 0; beatN = 0; schedB = 0; running = false;
    readyT = demoMode ? 0 : 0.8;
    hitStop = 0; pendingBad = null; missFx = null;
    sel = null; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; bagged = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    girlT = 0; oopsT = 0; beatPulse = 0; jarTilt = 0; chimeDone = {}; signFlash = 0;
    var used = [];
    for (var i = 0; i < 3; i++) {
      var col = freeColor(used); used.push(col);
      candies.push({ col: col, shape: col % 3, slot: i * 2, x: SLOTS[i * 2].x, y: SLOTS[i * 2].y, st: 'in', born: -10 + i, wob: 0, lift: 0 });
    }
    if (demoMode) startClock();
  }

  function startClock() { running = true; songT = 0; beatN = 0; schedB = 0; beatPulse = 1; }
  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  function trayCandies() {
    var arr = [];
    for (var i = 0; i < candies.length; i++) if (candies[i].st === 'in' || candies[i].st === 'drop') arr.push(candies[i]);
    return arr;
  }
  function freeColor(usedCols) {
    var opts = [];
    for (var c = 0; c < CANDY.length; c++) if (usedCols.indexOf(c) < 0) opts.push(c);
    return opts.length ? opts[rnd(opts.length)] : rnd(CANDY.length);
  }
  function findPair() {
    var t = [];
    for (var i = 0; i < candies.length; i++) if (candies[i].st === 'in') t.push(candies[i]);
    for (var a = 0; a < t.length; a++) for (var b = a + 1; b < t.length; b++) if (t[a].col === t[b].col) return [t[a], t[b]];
    return null;
  }
  function oldestIn() {
    var o = null;
    for (var i = 0; i < candies.length; i++) { var c = candies[i]; if (c.st === 'in' && (!o || c.born < o.born)) o = c; }
    return o;
  }

  // ---- 伴奏(オリジナル。4拍子=行進、3拍子=ワルツ、裏打ち=2・4拍目に手拍子) ----
  var MEL = ['R', 'R', 'G4', 'B4',
    'C5', 'E5', 'G5', 'E5', 'F5', 'A5', 'G5', 'E5', 'D5', 'F5', 'E5', 'D5',
    'E5', 'R', 'G5', 'C6', 'R', 'B5', 'A5', 'R', 'F5', 'G5', 'R', 'R',
    'C5', 'R', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5', 'E5', 'D5', 'R', 'C5', 'R'];
  var ROOTS = ['C3', 'C3', 'F2', 'G2', 'C3', 'F2', 'C3', 'G2', 'C3', 'F2', 'G2', 'C3'];
  function barIndex(b) {
    if (b < CHANGES[0]) return Math.floor(b / 4);
    if (b < CHANGES[1]) return 4 + Math.floor((b - CHANGES[0]) / 3);
    return 8 + Math.floor((b - CHANGES[1]) / 4);
  }
  function playBeat(b) {
    if (demoMode) return;
    var p = partOf(b), i = beatInBar(b), root = ROOTS[Math.min(ROOTS.length - 1, barIndex(b))];
    var m = MEL[Math.min(MEL.length - 1, b)];
    var line = [[m, 0.45], ['R', 0.05]];
    if (p === 0) {
      if (i % 2 === 0) game.audio.melody(line, { tempo: BPM, wave: 'square', volume: 0.05, bass: [[root, 0.4], ['R', 0.1]], bassWave: 'triangle', bassVolume: 0.15 });
      else game.audio.melody(line, { tempo: BPM, wave: 'square', volume: 0.05, bass: [['G3', 0.15], ['R', 0.35]], bassWave: 'square', bassVolume: 0.03 });
    } else if (p === 1) {
      if (i === 0) game.audio.melody(line, { tempo: BPM, wave: 'triangle', volume: 0.08, bass: [[root, 0.6], ['R', 0.1]], bassWave: 'triangle', bassVolume: 0.16 });
      else game.audio.melody(line, { tempo: BPM, wave: 'triangle', volume: 0.06, bass: [['E4', 0.2], ['R', 0.3]], bassWave: 'square', bassVolume: 0.035 });
    } else {
      if (i % 2 === 0) game.audio.melody(line, { tempo: BPM, wave: 'square', volume: 0.05, bass: [[root, 0.3], ['R', 0.2]], bassWave: 'triangle', bassVolume: 0.16 });
      else game.audio.melody(line, { tempo: BPM, wave: 'square', volume: 0.05, bass: [['C6', 0.08], ['R', 0.42]], bassWave: 'square', bassVolume: 0.05 });
    }
  }

  // ---- 拍クロック(1本だけ) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedB < endBeat && songT >= schedB * SPB - LEAD) { playBeat(schedB); schedB++; }
    while (songT >= (beatN + 1) * SPB) { beatN++; beatPulse = 1; }
    // 拍型の切り替え予告(2拍前): 鈴と札の点滅
    if (!demoMode) {
      for (var ci = 0; ci < CHANGES.length; ci++) {
        if (!chimeDone[ci] && songT >= (CHANGES[ci] - 2) * SPB) {
          chimeDone[ci] = true; signFlash = 2 * SPB;
          game.audio.tone('E6', 0.18, { wave: 'triangle', volume: 0.08 });
          game.audio.tone('B6', 0.3, { wave: 'triangle', volume: 0.06 });
          game.audio.play('se_powerup', 0.3);
        }
      }
    }
    // 落ちる飴玉
    while (dropIdx < drops.length && songT >= (drops[dropIdx].b - DROP_T) * SPB) { spawnDrop(drops[dropIdx]); dropIdx++; if (over) return; }
    for (var i = 0; i < candies.length; i++) {
      var c = candies[i];
      if (c.st === 'drop') {
        var p = clamp((songT - c.t0) / (DROP_T * SPB), 0, 1);
        c.x = JAR_X + (SLOTS[c.slot].x - JAR_X) * p;
        c.y = MOUTH_Y + (SLOTS[c.slot].y - MOUTH_Y) * p * p;
        if (p >= 1) { c.st = 'in'; c.wob = 0.25; sfx(1320 + c.col * 40, 0.05, { wave: 'square', volume: 0.04 }); }
      } else if (c.st === 'roll') {
        c.vx -= 900 * dt; c.vy += 2200 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.y > H + 120) c.st = 'gone';
      } else if (c.st === 'bag') {
        c.p += dt / 0.35;
        var q = clamp(c.p, 0, 1);
        c.x = c.fx + (BAG_X - c.fx) * q; c.y = c.fy + (BAG_Y - 60 - c.fy) * q - Math.sin(q * Math.PI) * 220;
        if (c.p >= 1) c.st = 'gone';
      }
      if (c.wob > 0) c.wob -= dt;
      if (c.lift > 0 && c !== (sel && sel.c)) c.lift = Math.max(0, c.lift - dt * 4);
    }
    // 二つ目の締め切り
    if (sel && songT > nextTapBeat(sel.nb) * SPB + GOOD_W) {
      var sc = sel.c; sel = null;
      missAt(sc, sc.x, sc.y);
      if (over) return;
    }
    if (songT >= endBeat * SPB + GOOD_W) {
      running = false;
      if (!demoMode && !over) {
        var left = findPair();
        if (left) { rollOut(left[0]); rollOut(left[1]); missAt(left[0], left[0].x, left[0].y); }
        if (!over) finish(misses < MISS_MAX);
      }
    }
  }

  function rollOut(c) {
    if (sel && sel.c === c) sel = null;
    c.st = 'roll'; c.vx = -200 - game.random(0, 120); c.vy = -300;
  }

  function spawnDrop(d) {
    // 前の組を詰めないまま次の組の飴が来ると、前の組は縁から転がり落ちる(MISS)
    var old2 = d.pair ? findPair() : null;
    if (old2) {
      rollOut(old2[0]); rollOut(old2[1]);
      sfx(300, 0.15, { wave: 'triangle', volume: 0.06, slide: -150 });
      missAt(old2[0], old2[0].x, old2[0].y);
      if (over) return;
    }
    var tray = trayCandies();
    if (tray.length >= CAP) {
      var old = oldestIn();
      if (old) {
        var pr = findPair();
        var wasPair = pr && (pr[0] === old || pr[1] === old);
        rollOut(old);
        sfx(300, 0.15, { wave: 'triangle', volume: 0.06, slide: -150 });
        if (wasPair) { missAt(old, old.x, old.y); if (over) return; }
      }
      tray = trayCandies();
    }
    var used = [];
    for (var i = 0; i < tray.length; i++) used.push(tray[i].col);
    var col;
    var hasPair = !!findPair();
    var ins = [];
    for (var j = 0; j < candies.length; j++) if (candies[j].st === 'in') ins.push(candies[j]);
    ins.sort(function(a, b) { return b.born - a.born; });
    if (d.pair && !hasPair && ins.length) col = ins[rnd(Math.min(3, ins.length))].col;
    else col = freeColor(used);
    var free = [];
    for (var s = 0; s < SLOTS.length; s++) {
      var taken = false;
      for (var k = 0; k < tray.length; k++) if (tray[k].slot === s) taken = true;
      if (!taken) free.push(s);
    }
    var slot = free.length ? free[rnd(free.length)] : 0;
    var shape = partOf(d.b) === 0 ? col % 3 : rnd(3);
    candies.push({ col: col, shape: shape, slot: slot, x: JAR_X, y: MOUTH_Y, st: 'drop', t0: songT, born: d.b, wob: 0, lift: 0 });
    jarTilt = 1;
    sfx(660, 0.04, { wave: 'triangle', volume: 0.04 });
  }

  function missAt(c, x, y) {
    misses++; combo = 0; oopsT = 0.8;
    hitStop = 0.4;
    missFx = { c: c, x: x, y: y, t: 0.4 };
    pendingBad = { x: x, y: y - 110 };
    sfx(150, 0.25, { wave: 'sawtooth', volume: 0.06, slide: -60 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function candyAt(x, y) {
    var best = null, bd = 100;
    for (var i = 0; i < candies.length; i++) {
      var c = candies[i];
      if (c.st !== 'in') continue;
      var d = Math.sqrt((x - c.x) * (x - c.x) + (y - c.y) * (y - c.y));
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  // 指したときの判定(実プレイとデモで共通)
  function judgeTap(c) {
    if (!running || hitStop > 0 || over || !c) return 'none';
    var nb = Math.round(songT / SPB), off = songT - nb * SPB;
    if (!isTapBeat(nb) || Math.abs(off) > GOOD_W) {
      c.wob = 0.4;
      if (sel) sel = null;
      missAt(c, c.x, c.y);
      return 'off';
    }
    var w = Math.abs(off) <= PERFECT_W ? 'PERFECT' : 'GOOD';
    if (!sel) {
      sel = { c: c, nb: nb, w: w }; c.lift = 1;
      if (w === 'PERFECT') perfects++; else goods++;
      score += w === 'PERFECT' ? 100 : 50;
      sfx(880 + c.col * 60, 0.07, { wave: 'square', volume: 0.06 });
      game.fx.popup(w, c.x, c.y - 120, { color: CANDY_D[c.col], size: 42 });
      return 'first';
    }
    if (c === sel.c) { c.wob = 0.2; return 'same'; }
    if (nb === sel.nb) { var s0 = sel.c; sel = null; s0.wob = 0.4; missAt(c, c.x, c.y); return 'rush'; }
    if (c.col !== sel.c.col) { sel.c.wob = 0.4; sel = null; missAt(c, c.x, c.y); return 'wrong'; }
    var a = sel.c;
    sel = null;
    if (w === 'PERFECT') perfects++; else goods++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    bagged++;
    score += (w === 'PERFECT' ? 100 : 50) + Math.round(200 * (1 + (combo - 1) * 0.5));
    a.st = 'bag'; a.p = 0; a.fx = a.x; a.fy = a.y;
    c.st = 'bag'; c.p = -0.25; c.fx = c.x; c.fy = c.y;
    girlT = 0.45;
    if (demoMode) game.fx.popup(w, c.x, c.y - 120, { color: CANDY_D[c.col], size: 50 });
    else game.feedback.good(c.x, c.y - 120, { text: w, color: CANDY_D[c.col], size: 52, count: 14, volume: 0.15 });
    sfx(1046 + c.col * 60, 0.15, { wave: 'triangle', volume: 0.09 });
    sfx(192, 0.075, { wave: 'sine', volume: 0.075, slide: -88 });
    if (!demoMode && bagged === 4 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('4 / ' + TOTAL, W / 2, H * 0.27, { color: C.red, size: 80 });
      game.fx.burst(BAG_X, BAG_Y - 120, { color: C.gold, count: 20, speed: 380 });
    }
    return 'pair';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.2; running = false; sel = null;
    if (ok) {
      score += (MISS_MAX - 1 - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 6; i++) game.fx.burst(game.random(200, 880), game.random(900, 1300), { color: CANDY[i], count: 16, speed: 420 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  function tickWorld(dt) {
    if (hitStop > 0) {
      hitStop -= dt;
      if (missFx) missFx.t = hitStop;
      if (hitStop <= 0) {
        missFx = null;
        if (pendingBad) {
          if (demoMode) { game.fx.popup('MISS', pendingBad.x, pendingBad.y, { color: C.red, size: 58 }); game.fx.shake(4, 0.2); }
          else game.feedback.bad(pendingBad.x, pendingBad.y, { text: 'MISS', shake: 9 });
          pendingBad = null;
        }
      }
      return;
    }
    stepPlay(dt);
    if (girlT > 0) girlT -= dt;
    if (oopsT > 0) oopsT -= dt;
    if (jarTilt > 0) jarTilt = Math.max(0, jarTilt - dt * 3);
    if (signFlash > 0) signFlash -= dt;
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    var c = candyAt(x, y);
    if (!c) { game.audio.play('se_tap', 0.12); game.fx.burst(x, y, { color: C.woodL, count: 4, speed: 100 }); return; }
    var r = judgeTap(c);
    if (r === 'first' || r === 'same') game.fx.burst(c.x, c.y, { color: CANDY[c.col], count: 6, speed: 160 });
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: 'rgba(58,42,32,0.35)', bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function partTint(p) { return p === 0 ? '#e9dcb8' : (p === 1 ? '#d6dcc0' : '#e2d0c4'); }

  function drawShop() {
    var p = running ? partOf(Math.max(0, beatN)) : 0;
    game.draw.gradient(0, H, [[0, partTint(p)], [0.6, STYLE.bg[1]], [1, '#a88e66']]);
    // 奥の棚(太く単純に・少ない数)
    for (var r = 0; r < 2; r++) {
      var sy = 420 + r * 220;
      game.draw.rect(40, sy, W - 80, 22, C.wood);
      for (var j = 0; j < 4; j++) {
        if (r === 0 && (j === 1 || j === 2)) continue;
        var jx = 130 + j * 270;
        game.draw.rect(jx - 55, sy - 130, 110, 130, C.glass, 0.7);
        game.draw.rect(jx - 60, sy - 150, 120, 26, C.wood);
        game.draw.rect(jx - 47, sy - 113, 8, 92, '#ffffff', 0.48);
        game.draw.rect(jx - 38, sy - 100, 76, 24, C.paper, 0.7);
        for (var q = 0; q < 3; q++) game.draw.circle(jx - 30 + q * 30, sy - 30 - (q % 2) * 30, 18, CANDY[(j * 3 + q + r) % 7], 0.8);
      }
    }
    // 畳の間と座卓
    game.draw.rect(0, 800, W, 6, C.wood, 0.5);
    game.draw.rect(0, 1380, W, H - 1380, '#8a7048');
    for (var t = 0; t < 6; t++) game.draw.rect(t * 190, 1380, 8, H - 1380, '#6b5438', 0.5);
  }

  function drawJar() {
    var tilt = Math.sin(jarTilt * Math.PI) * 26;
    game.draw.rect(JAR_X - 140 + tilt, JAR_Y - 150, 280, 270, C.glass, 0.85);
    game.draw.rect(JAR_X - 140 + tilt, JAR_Y - 150, 26, 270, '#ffffff', 0.35);
    game.draw.rect(JAR_X - 160 + tilt, JAR_Y - 186, 320, 46, C.red);
    game.draw.rect(JAR_X - 160 + tilt, JAR_Y - 186, 320, 10, '#e08a80');
    for (var i = 0; i < 9; i++) game.draw.circle(JAR_X - 90 + (i % 3) * 90 + tilt, JAR_Y + 70 - Math.floor(i / 3) * 60, 30, CANDY[i % 7], 0.9);
    game.draw.rect(JAR_X - 50 + tilt * 1.6, JAR_Y + 120, 100, 30, C.glass);
  }

  function drawSieve() {
    var cx = 540, cy = 1080;
    for (var dy = -270; dy < 270; dy += 6) {
      var k = 1 - Math.pow((dy + 3) / 270, 2);
      if (k <= 0) continue;
      var hw = 440 * Math.sqrt(k);
      game.draw.rect(cx - hw, cy + dy, hw * 2, 6.5, '#c8a868');
    }
    for (var dy2 = -230; dy2 < 230; dy2 += 6) {
      var k2 = 1 - Math.pow((dy2 + 3) / 230, 2);
      if (k2 <= 0) continue;
      var hw2 = 390 * Math.sqrt(k2);
      game.draw.rect(cx - hw2, cy + dy2, hw2 * 2, 6.5, '#ddc48a');
    }
    for (var row = -200; row <= 200; row += 22) {
      var half = 384 * Math.sqrt(1 - Math.pow(row / 230, 2));
      for (var reed = -half; reed < half - 15; reed += 26) {
        game.draw.line(cx + reed, cy + row, cx + reed + 13, cy + row + 8, '#ae8a53', 3, 0.55);
      }
    }
  }

  function drawCandy(c, scale, pal) {
    var art = SHAPES[c.shape];
    var p = pal || { k: '#3a2a20', c: CANDY[c.col], d: CANDY_D[c.col], h: '#fffaf0', w: '#ece4d0' };
    game.draw.sprite(art, p, c.x, c.y, 12 * scale, { anchor: 'center' });
  }

  function drawCandies() {
    // 転がり落ちる予告(満杯で次が落ちる1.4拍前から)
    var doomed = null, doomed2 = null;
    if (running && dropIdx < drops.length) {
      var ds = (drops[dropIdx].b - DROP_T) * SPB;
      if (songT >= ds - WARN_B * SPB) {
        var pr = drops[dropIdx].pair ? findPair() : null;
        if (pr) { doomed = pr[0]; doomed2 = pr[1]; }
        else if (trayCandies().length >= CAP) doomed = oldestIn();
      }
    }
    for (var i = 0; i < candies.length; i++) {
      var c = candies[i];
      if (c.st === 'gone') continue;
      if (missFx && missFx.c === c) continue;
      var ox = c.wob > 0 ? Math.sin(c.wob * 60) * 10 : 0, oy = -c.lift * 40;
      if (c === doomed || c === doomed2) {
        ox += Math.sin(game.time.elapsed * 40) * 7;
        if (Math.floor(game.time.elapsed * 10) % 2 === 0) game.draw.circle(c.x, c.y, 74, C.red, 0.45);
      }
      if (c.st === 'in') game.draw.rect(c.x - 40, c.y + 52, 80, 10, C.ink, 0.15);
      if (sel && sel.c === c) {
        game.draw.circle(c.x, c.y + oy, 78, C.gold, 0.9);
        game.draw.circle(c.x, c.y + oy, 66, '#fff6d8');
      }
      drawCandy({ col: c.col, shape: c.shape, x: c.x + ox, y: c.y + oy }, c.st === 'bag' ? 0.7 : 1, null);
    }
    if (missFx) {
      var sc = 1.3 + (0.4 - missFx.t) * 1.2;
      var fl = Math.floor(missFx.t * 20) % 2 === 0;
      drawCandy({ col: missFx.c.col, shape: missFx.c.shape, x: missFx.x, y: missFx.y }, sc, fl ? PAL_FLASH : null);
    }
  }

  function drawGirlAndBag() {
    var art = oopsT > 0 ? GIRL_OOPS : (girlT > 0 ? GIRL_B : GIRL_A);
    var bob = beatPulse * 10;
    game.draw.rect(GIRL_X - 90, GIRL_Y + 130, 180, 16, C.ink, 0.2);
    game.draw.sprite(art, PAL_GIRL, GIRL_X, GIRL_Y - bob, 18, { anchor: 'center' });
    // 紙袋
    var sq = girlT > 0 ? Math.sin(girlT * 20) * 8 : 0;
    game.draw.rect(BAG_X - 110 - sq, BAG_Y - 120, 220 + sq * 2, 240, C.paper);
    game.draw.rect(BAG_X - 110 - sq, BAG_Y - 120, 220 + sq * 2, 18, '#cfc4a8');
    game.draw.rect(BAG_X - 110, BAG_Y + 100, 220, 20, '#cfc4a8');
    game.draw.circle(BAG_X, BAG_Y, 50, C.red, 0.85);
    game.draw.circle(BAG_X, BAG_Y, 30, C.paper);
    label('' + bagged, BAG_X, BAG_Y + 14, 40, C.red);
  }

  // 拍ランプ: 手の印=指していい拍、小さい丸=飴の落ちる拍。左に拍子札
  function lampRow(part, baseBeat, y, alpha) {
    var m = meterOf(part);
    var x0 = 300, gap = m === 3 ? 230 : 180;
    for (var i = 0; i < m; i++) {
      var b = baseBeat + i;
      var x = x0 + i * gap;
      var tapB = part === 0 ? true : (part === 1 ? i !== 0 : (i === 1 || i === 3));
      var cur = running && beatN === b && alpha >= 1;
      var r = tapB ? 34 : 22;
      game.draw.circle(x, y, r + (cur ? beatPulse * 10 : 0), cur ? C.gold : (tapB ? C.blue : C.woodL), alpha);
      if (tapB) game.draw.rect(x - 6, y - 24, 12, 30, '#fff6d8', alpha);
      if (!demoMode && isDropBeat(b)) game.draw.circle(x + r, y - r, 10, C.red, alpha);
    }
  }
  function drawBeatLamps() {
    var y = 300;
    game.draw.rect(30, y - 56, W - 60, 112, C.paper, 0.85);
    var part = running ? partOf(Math.max(0, beatN)) : 0;
    var barStart = beatN - beatInBar(Math.max(0, beatN));
    var blinkNext = signFlash > 0 && Math.floor(game.time.elapsed * 8) % 2 === 0;
    var showPart = part, showBase = barStart;
    if (blinkNext && part < 2) { showPart = part + 1; showBase = CHANGES[part]; }
    lampRow(showPart, showBase, y, blinkNext ? 0.75 : 1);
    // 拍子札
    game.draw.rect(56, y - 46, 150, 92, blinkNext ? C.red : C.wood);
    label(meterOf(showPart) + '/4', 131, y + 18, 48, '#fff6d8');
  }

  function drawScene() {
    drawShop();
    drawJar();
    drawSieve();
    drawGirlAndBag();
    drawCandies();
    drawBeatLamps();
    if (state === S.PLAYING && !over) {
      var beat = Math.round(songT / SPB);
      var canTap = running && isTapBeat(beat) && Math.abs(songT - beat * SPB) <= GOOD_W;
      var cue = sel ? '次の印でもう片方' : '同じ色を二つ選ぶ';
      label((canTap ? '今！ ' : '') + cue, W / 2, H - 64, 43, canTap ? C.red : C.ink);
    }
  }

  function drawOverlay() {
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, '#3a2a20', 0.05);
    game.draw.rect(0, 0, W, H, '#d8c860', 0.06);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, 230, C.wood);
    game.draw.rect(0, 222, W, 8, C.ink);
    label('SCORE ' + score, 50, 96, 54, '#fff6d8', 'left');
    label('BEST ' + prevBest, 50, 168, 32, C.gold, 'left');
    label(bagged + ' / ' + TOTAL, W - 50, 100, 54, '#fff6d8', 'right');
    for (var i = 0; i < MISS_MAX; i++) game.draw.circle(W - 230 + i * 64, 172, 22, i < misses ? C.red : '#9a7652');
    game.draw.rect(0, 222, W * clamp(songT / (endBeat * SPB), 0, 1), 8, C.gold);
  }

  function drawResult(t) {
    game.draw.rect(80, H * 0.24, W - 160, H * 0.36, C.paper, 0.97);
    game.draw.rect(80, H * 0.24, W - 160, 14, won ? C.green : C.red);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.30, 96, won ? C.green : C.red);
    label('SCORE ' + score, W / 2, H * 0.36, 58, C.ink);
    label(bagged + ' / ' + TOTAL, W / 2, H * 0.41, 52, C.red);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.45, 34, C.wood);
    label(maxCombo + ' COMBO', W / 2, H * 0.49, 42, C.blue);
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.55, 52, C.red);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.55, 40, C.wood);
    if (!won) label('あと' + Math.max(1, TOTAL - bagged) + '組', W / 2, H * 0.21, 60, C.red);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.585, 36, C.ink);
  }

  // ---- ATTRACT: 実ロジックで、そろった二つを手の印の拍に続けて指す。2組目は違う色を指してMISS、次の拍で取り直す ----
  var demo = { t: 0, x: 540, y: 1300, press: 0, wrongDone: false, lastB: -1 };
  var DEMO_LEN = DEMO_END * SPB + 1.4;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = 0; demo.wrongDone = false; demo.lastB = -1; demo.x = 540; demo.y = 1300; }
    tickWorld(dt);
    if (demo.press > 0) demo.press -= dt;
    if (!running || hitStop > 0) return;
    var pair = findPair();
    var nb = Math.round(songT / SPB);
    var tgt = null, wrong = false;
    if (sel) {
      var mate = null;
      for (var i = 0; i < candies.length; i++) if (candies[i].st === 'in' && candies[i] !== sel.c && candies[i].col === sel.c.col) mate = candies[i];
      if (mate && bagged === 1 && !demo.wrongDone) {
        for (var j = 0; j < candies.length; j++) if (candies[j].st === 'in' && candies[j].col !== sel.c.col) { tgt = candies[j]; wrong = true; break; }
      }
      if (!tgt) tgt = mate;
      var due = nextTapBeat(sel.nb) * SPB;
      if (tgt && songT >= due - 0.01) {
        demo.lastB = nextTapBeat(sel.nb);
        judgeTap(tgt); demo.press = 0.18;
        if (wrong) demo.wrongDone = true;
      }
    } else if (pair) {
      var bornMax = Math.max(pair[0].born, pair[1].born);
      tgt = pair[0].born < pair[1].born ? pair[1] : pair[0];
      // そろった次の手の印の拍の頭で一つ目を指す
      var tb = nextTapBeat(Math.max(bornMax, demo.lastB));
      if (songT >= tb * SPB - 0.005 && nb === tb) { demo.lastB = tb; judgeTap(tgt); demo.press = 0.18; }
    }
    var tx = tgt ? tgt.x : 540, ty = tgt ? tgt.y + 30 : 1300;
    var k = Math.min(1, dt * 12);
    demo.x += (tx - demo.x) * k;
    demo.y += (ty - demo.y) * k;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 5);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y, { press: demo.press > 0, scale: 15 });
      game.draw.rect(0, 0, W, 230, C.wood);
      label(GAME_TITLE, W / 2, 112, 84 + Math.sin(t * 3) * 3, CANDY[Math.floor(t * 2) % 7]);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.gold);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H - 90, 50, '#fff6d8');
      else label('TAP TO START', W / 2, H - 90, 46, C.gold);
      drawOverlay();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawResult(t);
      drawOverlay();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, pairs: bagged, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) { startClock(); game.audio.play('se_jump', 0.3); }
    } else {
      tickWorld(dt);
    }

    drawScene();
    drawHud();
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.40, 110, C.red);
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.40, 100, won ? C.green : C.red);
    else if (over) drawResult(t);
    drawOverlay();
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
