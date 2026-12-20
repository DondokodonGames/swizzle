// K-X-0010v2-highland-berry-basket-sort.js
// 高原ベリーの裏拍かご分け — 茂みから裏拍(拍と拍のあいだ)ごとに落ちる実を、次の裏拍で同じ実の札のかごへドラッグして落とし込む
// 操作: 茂みで揺れて光った実が裏拍の「ン」で落ち、布の上に転がる(落ちている途中でもつまめる)。押さえてつまみ、下の5つのかごのうち同じ形と濃さの実の札が付いたかごの上まで運び、次の裏拍(かごのふたが一斉に跳ね上がる瞬間・実の下の目盛りが満ちる瞬間)に指を離す。裏拍の頭からのずれでPERFECT/GOOD。ふたが閉じている早すぎる離しは実がふたで跳ね返って布に戻る(やり直せる)。かごの外で離しても布に戻る。違うかご・次の裏拍を過ぎても入れられない実はMISS
// 終わり: 80BPM・前奏1小節+6小節(約22秒・14粒)。前半は真ん中の茂みだけ、中盤は左右の茂み、終盤は続けざまに落ちる。14粒を流し終えてMISS 2回以内ならCLEAR(判定の点×連続ボーナス+残りの命)。MISS 3回でGAME OVER
// @mechanic: drag_sort
// @theme: highland_berry_offbeat_sort
// 世界観: 霧の晴れた高原のベリー摘み農園で、麦わら帽子の摘み手が、裏拍ごとに茂みからこぼれ落ちる5種の実を、拾い上げては種類ごとの5つのかごへ振り分けていく
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・最大コンボ・かごごとの粒数
// スタイル: 8bit HANDHELD
// @art-direction: wood
var STYLE = { bg: ['#9bbc0f', '#8bac0f'], main: ['#0f380f', '#306230', '#8bac0f'], accent: ['#9bbc0f', '#0f380f'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit HANDHELD: 黄緑寄りの4階調だけ。低コントラスト、動く物には液晶の残像、外周に画面枠
  var D0 = STYLE.main[0], D1 = STYLE.main[1], D2 = STYLE.main[2], D3 = STYLE.accent[0];
  var PAL = { a: D0, b: D1, c: D2, d: D3 };
  var PAL_WHITE = { a: D3, b: D3, c: D3, d: D3 };

  var GAME_TITLE = 'BERRY OFFBEAT';
  var BPM = 80;
  var SPB = 60 / BPM;
  var HS = SPB / 2;
  var LEAD = 0.05;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.14;
  var MISS_MAX = 3;
  var FALL_T = 0.29;

  // 実の出る拍(その拍の裏で落ちる)・種類・茂み(0左 1中 2右)
  var SEQ = [
    { p: 4, k: 0, b: 1 }, { p: 6, k: 2, b: 1 }, { p: 8, k: 4, b: 1 }, { p: 10, k: 1, b: 1 },
    { p: 12, k: 3, b: 0 }, { p: 14, k: 0, b: 2 }, { p: 16, k: 1, b: 0 }, { p: 18, k: 4, b: 2 },
    { p: 20, k: 2, b: 0 }, { p: 21, k: 3, b: 2 }, { p: 23, k: 0, b: 1 }, { p: 24, k: 4, b: 0 }, { p: 25, k: 1, b: 2 }, { p: 27, k: 2, b: 1 },
  ];
  var DEMO_SEQ = [{ p: 1, k: 1, b: 1 }, { p: 3, k: 3, b: 0 }, { p: 5, k: 0, b: 2 }, { p: 7, k: 4, b: 1 }];
  var DEMO_WRONG = 2;   // デモは3粒目を違うかごへ入れてMISSを見せる

  var BUSH_X = [230, 540, 850];
  var BUSH_Y = 500;
  var LAND_Y = 1150;
  var MOUTH_Y = 1540;
  var BASKET_W = 188;
  function BX(i) { return 108 + i * 216; }

  // ---- ドット絵 ----
  var BERRY = [
    ['....c....', '...ccc...', '..aaaaa..', '.aabaaba.', '.aaaaaaa.', '.abaabaa.', '..aaaaa..', '...aba...', '....a....'],
    ['..a.a.a..', '..aaaaa..', '.bbbbbbb.', 'bbdbbbbbb', 'bdbbbbbbb', 'bbbbbbbbb', 'bbbbbbbbb', '.bbbbbbb.', '..bbbbb..'],
    ['....a....', '...aaa...', '..acbca..', '.acbcbca.', '.acbcbca.', '.acbcbca.', '.acbcbca.', '..acbca..', '...aaa...'],
    ['...aaaa..', '...a..a..', '..bba.bb.', '.bdbbbdbb', '.bbbbbbbb', '..bbbbbb.', '...bdbb..', '...bbbb..', '....bb...'],
    ['...ccc...', '..adada..', '.addddda.', 'adadadada', 'addddddda', 'adadadada', '.addddda.', '..adada..', '...aaa...'],
  ];
  var PICK_A = ['...aaaaa...', '.aaaaaaaaa.', 'aaaaaaaaaaa', '...cdddc...', '...dadad...', '...ddddd...', '....dbd....', '..bbbbbbb..', '.dbbcccbbd.', '...bcccb...', '...bcccb...', '...a...a...'];
  var PICK_B = ['...aaaaa...', '.aaaaaaaaa.', 'aaaaaaaaaaa', '.d.cdddc.d.', '.d.dadad.d.', '.b.ddddd.b.', '.bb.dbd.bb.', '..bbbbbbb..', '...bcccb...', '...bcccb...', '...bcccb...', '..a.....a..'];
  var PICK_OOPS = ['...aaaaa...', '.aaaaaaaaa.', 'aaaaaaaaaaa', '...cdddc...', '...adada...', '...ddddd...', '...daaad...', 'd.bbbbbbb.d', '.bbbcccbbb.', '...bcccb...', '...bcccb...', '...a...a...'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  var demoMode, seq, berries, endT, running, songT, halfN, schedH, endH, readyT, hitStop, pendingBad;
  var held, score, perfects, goods, misses, combo, maxCombo, inserted, binCount, over, won, outroT, prevBest;
  var milestone, oopsT, lidT, beatPulse, offPulse, bonk, shakeB, missFx, hoverC;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    seq = demoMode ? DEMO_SEQ : SEQ;
    berries = [];
    for (var i = 0; i < seq.length; i++) {
      var s = seq[i];
      berries.push({ k: s.k, lx: BUSH_X[s.b], popT: (s.p + 0.5) * SPB, dueT: (s.p + 1.5) * SPB, st: 'wait', x: BUSH_X[s.b], y: BUSH_Y, bounce: 0, trail: [] });
    }
    var last = seq[seq.length - 1].p + 1.5;
    endT = last * SPB + GOOD_W + 0.1;
    endH = Math.ceil(last * 2) + 2;
    running = false; songT = 0; halfN = 0; schedH = 0;
    readyT = demoMode ? 0 : 0.8;
    hitStop = 0; pendingBad = null;
    held = null; score = 0; perfects = 0; goods = 0; misses = 0; combo = 0; maxCombo = 0; inserted = 0;
    binCount = [0, 0, 0, 0, 0];
    over = false; won = false; outroT = 0; prevBest = game.best;
    milestone = false; oopsT = 0; lidT = 0; beatPulse = 0; offPulse = 0;
    bonk = [0, 0, 0, 0, 0]; shakeB = [0, 0, 0, 0, 0]; missFx = null; hoverC = -1;
    if (demoMode) startClock();
  }

  function startClock() { running = true; songT = 0; halfN = 0; schedH = 0; beatPulse = 1; }
  function sfx(f, d, o) { if (!demoMode) game.audio.tone(f, d, o); }

  // ---- 伴奏(オリジナル。表拍=低音と歌、裏拍=短い和音の刻み) ----
  var ROOT = ['G2', 'E2', 'C2', 'D2', 'G2', 'E2', 'C2', 'D2', 'G2'];
  var STAB = [['B3', 'D4'], ['G3', 'B3'], ['E3', 'G3'], ['F#3', 'A3'], ['B3', 'D4'], ['G3', 'B3'], ['E3', 'G3'], ['F#3', 'A3'], ['B3', 'D4']];
  var MEL = [['R', 'R', 'R', 'R'], ['G5', 'R', 'D5', 'E5'], ['G5', 'A5', 'B5', 'R'], ['E5', 'D5', 'C5', 'R'], ['D5', 'E5', 'F#5', 'A5'],
    ['B5', 'R', 'A5', 'G5'], ['E5', 'G5', 'B5', 'R'], ['C6', 'B5', 'A5', 'R'], ['G5', 'R', 'R', 'R']];
  function playHalf(h) {
    if (demoMode) return;
    var beat = Math.floor(h / 2), bar = Math.min(ROOT.length - 1, Math.floor(beat / 4));
    if (h % 2 === 0) {
      var m = MEL[bar][beat % 4];
      game.audio.melody([[m, 0.42], ['R', 0.08]], { tempo: BPM, wave: 'triangle', volume: 0.07, bass: [[ROOT[bar], 0.35], ['R', 0.15]], bassWave: 'triangle', bassVolume: 0.15 });
    } else {
      game.audio.melody([[STAB[bar][1], 0.16], ['R', 0.34]], { tempo: BPM, wave: 'square', volume: 0.045, bass: [[STAB[bar][0], 0.16], ['R', 0.34]], bassWave: 'square', bassVolume: 0.04 });
    }
  }

  // ---- かご ----
  function basketAt(x, y) {
    if (y < MOUTH_Y - 190 || y > MOUTH_Y + 230) return -1;
    for (var i = 0; i < 5; i++) if (Math.abs(x - BX(i)) <= BASKET_W / 2 + 8) return i;
    return -1;
  }

  // ---- 拍クロック(1本だけ・半拍単位で刻む) ----
  function stepPlay(dt) {
    if (!running) return;
    songT += dt;
    while (schedH < endH && songT >= schedH * HS - LEAD) { playHalf(schedH); schedH++; }
    while (songT >= (halfN + 1) * HS) {
      halfN++;
      if (halfN % 2 === 1) { lidT = 1; offPulse = 1; } else beatPulse = 1;
    }
    for (var i = 0; i < berries.length; i++) {
      var b = berries[i];
      if (b.st === 'wait' && songT >= b.popT - SPB) b.st = 'hang';
      if (b.st === 'hang' && songT >= b.popT) {
        b.st = 'fall';
        sfx(700, 0.06, { wave: 'square', volume: 0.05, slide: 500 });
      }
      if (b.st === 'fall') {
        var p = (songT - b.popT) / FALL_T;
        if (p >= 1) { b.st = 'cloth'; b.x = b.lx; b.y = LAND_Y; b.bounce = 0.22; sfx(180, 0.05, { wave: 'triangle', volume: 0.08 }); }
        else { b.x = b.lx; b.y = BUSH_Y + (LAND_Y - BUSH_Y) * p * p; }
      }
      if (b.st === 'fall' || b.st === 'held') {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 4) b.trail.shift();
      } else if (b.trail.length) b.trail.shift();
      if (b.bounce > 0) b.bounce -= dt;
      if ((b.st === 'fall' || b.st === 'cloth' || b.st === 'held') && songT > b.dueT + GOOD_W) {
        if (held === b) held = null;
        b.st = 'gone';
        missAt(b, b.x, b.y);
        if (over) return;
      }
    }
    if (songT >= endT) {
      running = false;
      if (!demoMode && !over) finish(misses < MISS_MAX);
    }
  }

  function missAt(b, x, y) {
    misses++; combo = 0; oopsT = 0.8;
    hitStop = 0.4;
    missFx = { k: b.k, x: x, y: y, t: 0.4 };
    pendingBad = { x: x, y: y - 90 };
    sfx(140, 0.25, { wave: 'sawtooth', volume: 0.06, slide: -50 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function liveBerry() {
    var best = null;
    for (var i = 0; i < berries.length; i++) {
      var b = berries[i];
      if ((b.st === 'fall' || b.st === 'cloth') && (!best || b.dueT < best.dueT)) best = b;
    }
    return best;
  }

  function grabAt(x, y) {
    if (!running || hitStop > 0 || over || held) return false;
    var pick = null, pd = 150;
    for (var i = 0; i < berries.length; i++) {
      var b = berries[i];
      if (b.st !== 'fall' && b.st !== 'cloth') continue;
      var d = Math.sqrt((x - b.x) * (x - b.x) + (y - b.y) * (y - b.y));
      if (d < pd) { pd = d; pick = b; }
    }
    if (!pick) return false;
    pick.st = 'held'; held = pick; pick.x = x; pick.y = y - 50;
    sfx(520, 0.05, { wave: 'square', volume: 0.05, slide: 300 });
    return true;
  }

  function moveHeld(x, y) { if (held) { held.x = x; held.y = y - 50; } }

  function backToCloth(b) { b.st = 'cloth'; b.x = b.lx; b.y = LAND_Y; b.bounce = 0.3; }

  function releaseAt(x, y) {
    var b = held;
    if (!b) return 'none';
    held = null;
    var c = basketAt(x, y);
    if (c < 0) { backToCloth(b); sfx(300, 0.07, { wave: 'triangle', volume: 0.05, slide: -80 }); return 'back'; }
    var off = songT - b.dueT;
    if (off < -GOOD_W) {
      // ふたが閉じている: 実は跳ね返って布へ戻る(やり直せる)
      backToCloth(b); bonk[c] = 0.3;
      sfx(240, 0.06, { wave: 'square', volume: 0.05 });
      return 'early';
    }
    if (c !== b.k) { b.st = 'gone'; shakeB[c] = 0.45; missAt(b, BX(c), MOUTH_Y); return 'miss'; }
    var a = Math.abs(off);
    var w = a <= PERFECT_W ? 'PERFECT' : 'GOOD';
    b.st = 'in'; binCount[c]++; inserted++;
    combo++; if (combo > maxCombo) maxCombo = combo;
    score += Math.round((w === 'PERFECT' ? 100 : 60) * (1 + Math.floor(combo / 4) * 0.5));
    if (w === 'PERFECT') perfects++; else goods++;
    if (demoMode) game.fx.popup(w, BX(c), MOUTH_Y - 160, { color: D0, size: 50 });
    else game.feedback.good(BX(c), MOUTH_Y - 160, { text: w, color: D0, size: w === 'PERFECT' ? 56 : 46, count: 12, volume: 0.15 });
    sfx(['G5', 'A5', 'B5', 'D6', 'E6'][c], 0.19, { wave: 'triangle', volume: 0.09 });
    sfx(210, 0.065, { wave: 'sine', volume: 0.08, slide: -98 });
    if (!demoMode && combo === 5 && !milestone) {
      milestone = true;
      game.audio.play('se_milestone', 0.5);
      game.fx.popup('5 COMBO', W / 2, H * 0.40, { color: D0, size: 80 });
      game.fx.burst(W / 2, H * 0.40, { color: D1, count: 20, speed: 380 });
    }
    return 'ok';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 2.2; running = false;
    if (held) { held.st = 'gone'; held = null; }
    if (ok) {
      score += (MISS_MAX - 1 - misses) * 150;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(BX(i), MOUTH_Y - 40, { color: i % 2 ? D1 : D0, count: 16, speed: 420 });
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
          if (demoMode) { game.fx.popup('MISS', pendingBad.x, pendingBad.y, { color: D0, size: 58 }); game.fx.shake(4, 0.2); }
          else game.feedback.bad(pendingBad.x, pendingBad.y, { text: 'MISS', shake: 9 });
          pendingBad = null;
        }
      }
      return;
    }
    stepPlay(dt);
    if (oopsT > 0) oopsT -= dt;
    if (lidT > 0) lidT = Math.max(0, lidT - dt * 4);
    for (var i = 0; i < 5; i++) { if (bonk[i] > 0) bonk[i] -= dt; if (shakeB[i] > 0) shakeB[i] -= dt; }
  }

  // ---- 入力 ----
  var dragId = null;
  game.onPress(function(x, y, id) {
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (grabAt(x, y)) { dragId = id; game.fx.burst(x, y - 50, { color: D2, count: 5, speed: 140 }); return; }
    game.audio.play('se_tap', 0.15);
    game.fx.burst(x, y, { color: D2, count: 4, speed: 100 });
  });
  game.onMove(function(x, y, id) {
    if (state !== S.PLAYING || id !== dragId) return;
    moveHeld(x, y);
    var c = held ? basketAt(x, y) : -1;
    if (c !== hoverC) {
      hoverC = c;
      if (c >= 0) game.audio.tone(1200 + c * 120, 0.025, { wave: 'square', volume: 0.025 });
    }
  });
  game.onRelease(function(x, y, id) {
    if (state !== S.PLAYING || id !== dragId) return;
    dragId = null; hoverC = -1;
    var r = releaseAt(x, y);
    if (r === 'back' || r === 'early') game.fx.burst(x, y - 50, { color: D1, count: 6, speed: 160 });
  });
  game.onTap(function(x, y) {
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); dragId = null; return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 3, { size: sz, color: D2, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function drawField() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, D3], [0.45, D3], [0.62, D2], [1, D2]]);
    // 遠い山並み(ディザ)
    for (var m = 0; m < 4; m++) {
      var mx = 140 + m * 280, mh = 120 + (m % 2) * 70;
      for (var s = 0; s < mh; s += 10) game.draw.rect(mx - s * 1.4, 400 - mh + s, s * 2.8, 10, (s / 10) % 2 ? D2 : D3, 0.9);
    }
    // 霧の帯
    for (var f = 0; f < 3; f++) game.draw.rect(((t * 30 + f * 380) % (W + 400)) - 300, 330 + f * 26, 300, 10, D3, 0.8);
    // 牧草の畝
    for (var r = 0; r < 8; r++) game.draw.rect(0, 640 + r * 90, W, 6, D1, 0.18);
    // 茂み
    for (var i = 0; i < 3; i++) {
      var bx = BUSH_X[i], sway = Math.sin(t * 1.5 + i) * 4;
      game.draw.circle(bx - 90, BUSH_Y - 20, 80, D1);
      game.draw.circle(bx + 90, BUSH_Y - 20, 80, D1);
      game.draw.circle(bx + sway, BUSH_Y - 70, 105, D1);
      for (var dd = 0; dd < 5; dd++) game.draw.circle(bx - 80 + dd * 40, BUSH_Y - 30 + (dd % 2) * 36, 12, D0, 0.8);
      for (var l = 0; l < 6; l++) game.draw.rect(bx - 110 + l * 40 + sway, BUSH_Y - 120 + (l % 3) * 40, 16, 8, D2);
      game.draw.rect(bx - 12, BUSH_Y + 60, 24, 70, D0);
    }
    for (var stalk = 0; stalk < 24; stalk++) {
      var gx = (stalk * 127) % W;
      var gy = 615 + (stalk * 167) % 415;
      var bend = Math.sin(t * 1.8 + stalk) * 9;
      game.draw.line(gx, gy, gx + bend, gy - 40, D1, 3, 0.6);
      game.draw.circle(gx + bend, gy - 40, 5, D3, 0.7);
    }
    // 布
    game.draw.rect(70, LAND_Y - 40, W - 140, 130, D3);
    for (var c = 0; c < 9; c++) game.draw.rect(90 + c * 104, LAND_Y - 40, 6, 130, D2, 0.6);
    game.draw.rect(70, LAND_Y + 90, W - 140, 8, D1);
    // 足元の草地
    game.draw.rect(0, H - 170, W, 170, D1);
    for (var g = 0; g < 27; g++) game.draw.rect(g * 40 + 10, H - 186 + (g % 2) * 6, 8, 20, D1);
  }

  function drawPicker() {
    var art = oopsT > 0 ? PICK_OOPS : (offPulse > 0.4 ? PICK_B : PICK_A);
    var y = 890 - offPulse * 14 + Math.sin(game.time.elapsed * 2) * 3;
    game.draw.rect(890, 990, 150, 14, D1, 0.5);
    game.draw.sprite(art, PAL, 965, y, 14, { anchor: 'center' });
  }

  function drawBerry(b, sc, ghost) {
    var art = BERRY[b.k];
    if (ghost) { game.draw.sprite(art, PAL, b.x, b.y, 10 * sc, { anchor: 'center', alpha: 0.2 }); return; }
    game.draw.sprite(art, PAL, b.x, b.y, 10 * sc, { anchor: 'center' });
  }

  function drawBerries() {
    for (var i = 0; i < berries.length; i++) {
      var b = berries[i];
      if (b.st === 'hang') {
        // 落ちる前の1拍: 茂みで揺れ、最後の半拍は点滅して予告
        var left = b.popT - songT;
        var wob = Math.sin(game.time.elapsed * 30) * (left < HS ? 8 : 3);
        var blink = left < HS && Math.floor(game.time.elapsed * 14) % 2 === 0;
        game.draw.circle(b.lx, BUSH_Y + 60, 60, blink ? D3 : D2, 0.7);
        game.draw.sprite(BERRY[b.k], PAL, b.lx + wob, BUSH_Y + 60, 9, { anchor: 'center' });
        continue;
      }
      if (b.st !== 'fall' && b.st !== 'cloth' && b.st !== 'held') continue;
      for (var tIdx = 0; tIdx < b.trail.length - 1; tIdx++) drawBerry({ k: b.k, x: b.trail[tIdx].x, y: b.trail[tIdx].y }, 1.1, true);
      var by = b.y - (b.bounce > 0 ? Math.sin(b.bounce * 16) * 24 : 0);
      if (b.st !== 'held') game.draw.rect(b.x - 40, LAND_Y + 46, 80, 10, D1, 0.5);
      drawBerry({ k: b.k, x: b.x, y: by }, b.st === 'held' ? 1.35 : 1.1, false);
      // 次の裏拍までの目盛り(満ちた瞬間が入れ時)
      var p = clamp(1 - (b.dueT - songT) / SPB, 0, 1);
      var gx = b.x - 70, gy = by + 70;
      game.draw.rect(gx, gy, 140, 18, D0);
      game.draw.rect(gx + 4, gy + 4, 132, 10, D3);
      var hot = Math.abs(songT - b.dueT) <= GOOD_W;
      game.draw.rect(gx + 4, gy + 4, 132 * p, 10, hot && Math.floor(game.time.elapsed * 16) % 2 === 0 ? D2 : D1);
    }
    if (missFx) {
      var sc = 1.6 + (0.4 - missFx.t);
      var fl = Math.floor(missFx.t * 20) % 2 === 0;
      game.draw.circle(missFx.x, missFx.y, 90 * sc * 0.6, fl ? D3 : D0, 0.9);
      game.draw.sprite(BERRY[missFx.k], fl ? PAL_WHITE : PAL, missFx.x, missFx.y, 10 * sc, { anchor: 'center' });
    }
  }

  function drawBaskets() {
    for (var i = 0; i < 5; i++) {
      var x = BX(i) + (shakeB[i] > 0 ? Math.sin(shakeB[i] * 60) * 10 : 0);
      var hw = BASKET_W / 2;
      var glow = held && hoverC === i;
      game.draw.rect(x - hw, MOUTH_Y, BASKET_W, 200, D1);
      for (var r = 0; r < 5; r++) game.draw.rect(x - hw, MOUTH_Y + 20 + r * 38, BASKET_W, 6, D0, 0.7);
      for (var row = 0; row < 5; row++) {
        for (var strand = 0; strand < 7; strand++) {
          var sx = x - hw + strand * 26 + row % 2 * 12;
          game.draw.line(sx, MOUTH_Y + row * 39 + 8, sx + 8, MOUTH_Y + row * 39 + 26, D0, 4, 0.52);
        }
      }
      // 札(このかごに入れる実)
      game.draw.rect(x - 56, MOUTH_Y + 46, 112, 112, D3);
      game.draw.rect(x - 56, MOUTH_Y + 46, 112, 6, D0);
      game.draw.sprite(BERRY[i], PAL, x, MOUTH_Y + 104, 10, { anchor: 'center' });
      // 入った粒
      for (var n = 0; n < Math.min(4, binCount[i]); n++) game.draw.sprite(BERRY[i], PAL, x - 60 + n * 40, MOUTH_Y - 14, 4, { anchor: 'center' });
      // ふた: 裏拍ごとに跳ね上がる
      var lift = lidT * 46 + (bonk[i] > 0 ? Math.sin(bonk[i] * 50) * 8 : 0);
      game.draw.rect(x - hw - 8, MOUTH_Y - 30 - lift, BASKET_W + 16, 26, glow ? D0 : D2);
      game.draw.rect(x - hw - 8, MOUTH_Y - 30 - lift, BASKET_W + 16, 6, D0);
      game.draw.rect(x - 20, MOUTH_Y - 44 - lift, 40, 14, D0);
      if (glow) game.draw.rect(x - hw, MOUTH_Y + 196, BASKET_W, 10, D0);
    }
  }

  // 拍ランプ: 表拍は小さい丸、裏拍は大きいひし形(裏拍が主役)
  function drawBeatLamps() {
    var y = 266;
    game.draw.rect(60, y - 30, W - 120, 60, D3, 0.9);
    for (var i = 0; i < 8; i++) {
      var x = 130 + i * 117;
      var on = running && (halfN % 8) === i;
      if (i % 2 === 0) game.draw.circle(x, y, on ? 16 : 11, on ? D1 : D2);
      else {
        var s = on ? 26 + offPulse * 8 : 18;
        game.draw.rect(x - s, y - 6, s * 2, 12, on ? D0 : D2);
        game.draw.rect(x - 6, y - s, 12, s * 2, on ? D0 : D2);
      }
    }
  }

  function drawFrame() {
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, D0, 0.06);
    game.draw.rect(0, 0, W, 14, D0); game.draw.rect(0, H - 14, W, 14, D0);
    game.draw.rect(0, 0, 14, H, D0); game.draw.rect(W - 14, 0, 14, H, D0);
    game.draw.rect(14, 14, W - 28, 6, D1); game.draw.rect(14, H - 20, W - 28, 6, D1);
  }

  function drawScene() {
    drawField();
    drawPicker();
    drawBeatLamps();
    drawBaskets();
    drawBerries();
    if (state === S.PLAYING && !over) {
      var inTime = held && Math.abs(songT - held.dueT) <= GOOD_W;
      var cue = !held ? '実をつまんで 同じ札のかごへ' : inTime ? '今！ 指を離す' : 'ふたが開くまで待つ';
      label(cue, W / 2, H - 52, 40, inTime ? D3 : D0);
    }
  }

  function drawHud() {
    game.draw.rect(14, 14, W - 28, 216, D3);
    game.draw.rect(14, 222, W - 28, 8, D1);
    label('SCORE ' + score, 60, 100, 52, D0, 'left');
    label('BEST ' + prevBest, 60, 168, 32, D1, 'left');
    label(inserted + ' / ' + seq.length, W - 60, 100, 52, D0, 'right');
    for (var i = 0; i < MISS_MAX; i++) {
      var x = W - 220 + i * 62;
      game.draw.circle(x, 170, 20, i < misses ? D0 : D2);
      if (i < misses) game.draw.rect(x - 12, 166, 24, 8, D3);
    }
    game.draw.rect(14, 222, (W - 28) * clamp(songT / endT, 0, 1), 8, D0);
  }

  function drawResult(t) {
    game.draw.rect(90, H * 0.24, W - 180, H * 0.37, D3);
    game.draw.rect(90, H * 0.24, W - 180, 12, D0);
    game.draw.rect(90, H * 0.61 - 12, W - 180, 12, D0);
    label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.30, 96, D0);
    label('SCORE ' + score, W / 2, H * 0.36, 58, D0);
    label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.405, 34, D1);
    label(maxCombo + ' COMBO', W / 2, H * 0.445, 42, D1);
    for (var c = 0; c < 5; c++) {
      var x = W / 2 - 320 + c * 160;
      game.draw.sprite(BERRY[c], PAL, x, H * 0.49, 7, { anchor: 'center' });
      label('' + binCount[c], x, H * 0.49 + 84, 38, D0);
    }
    if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.575, 50, D0);
    else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.575, 40, D1);
    if (!won) label('あと' + Math.max(1, seq.length - inserted) + '粒', W / 2, H * 0.21, 60, D0);
    if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.66, 38, D0);
  }

  // ---- ATTRACT: 実ロジックで実を拾い、次の裏拍で同じ札のかごへ。3粒目は違うかごに入れてMISS ----
  var demo = { t: 0, x: W / 2, y: LAND_Y + 200, press: false };
  var DEMO_LEN = (DEMO_SEQ[DEMO_SEQ.length - 1].p + 1.5) * SPB + 1.6;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.press = false; demo.x = W / 2; demo.y = LAND_Y + 200; }
    tickWorld(dt);
    if (!running || hitStop > 0) { demo.press = false; return; }
    var tx = W / 2, ty = LAND_Y + 200;
    if (held) {
      var idx = berries.indexOf(held);
      var target = idx === DEMO_WRONG ? (held.k + 2) % 5 : held.k;
      tx = BX(target); ty = MOUTH_Y - 20;
      moveHeld(demo.x, demo.y);
      demo.press = true;
      if (songT >= held.dueT - 0.01 && Math.abs(demo.x - tx) < 30 && Math.abs(demo.y - ty) < 30) { releaseAt(demo.x, demo.y); demo.press = false; }
    } else {
      var b = liveBerry();
      demo.press = false;
      if (b) {
        tx = b.x; ty = b.y + 50;
        if (b.st === 'cloth' && Math.abs(demo.x - tx) < 30 && Math.abs(demo.y - ty) < 30) { grabAt(demo.x, demo.y); demo.press = true; }
      }
    }
    var k = Math.min(1, dt * 15);
    demo.x += (tx - demo.x) * k;
    demo.y += (ty - demo.y) * k;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (beatPulse > 0) beatPulse = Math.max(0, beatPulse - dt * 5);
    if (offPulse > 0) offPulse = Math.max(0, offPulse - dt * 4);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 15 });
      game.draw.rect(14, 14, W - 28, 216, D3);
      label(GAME_TITLE, W / 2, 112, 80 + Math.sin(t * 3) * 3, D0);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 190, 36, D1);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H - 70, 48, D3);
      else label('TAP TO START', W / 2, H - 70, 46, D3);
      drawFrame();
      return;
    }

    if (state === S.RESULT) {
      drawScene();
      drawResult(t);
      drawFrame();
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      tickWorld(dt);
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo, sorted: inserted };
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
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.40, 110, D0);
    if (over && outroT > 1.4) label(won ? 'FINISH' : 'GAME OVER', W / 2, H * 0.40, 100, D0);
    else if (over) drawResult(t);
    drawFrame();
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
