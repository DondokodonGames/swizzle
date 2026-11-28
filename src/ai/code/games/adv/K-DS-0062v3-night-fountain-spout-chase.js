// K-DS-0062v3-night-fountain-spout-chase.js
// 夜の噴水おいかけ — 裏拍ごとに別の口へ跳ねていく床噴水を追いかけ、噴き上がった口を次の拍の頭で踏んでしぶきを上げる
// 操作: 広場の丸い通路に並ぶ8つの噴水口のどれかを押すと、子どもがそこへ跳んで踏む。噴水は裏拍(拍と拍のまん中)で別の口へ移って噴き上がる(移る半拍前から行き先の口がぶくぶく泡立つ)。噴き上がった口を、縮む輪が閉じる次の拍の頭で押す。ずれでPERFECT/GOOD。噴き上がっている途中で早く踏む・拍の頭に違う口を踏む・踏み逃すとMISS(子どもがびしょぬれ)。拍から遠い時にほかの口へ跳ぶのは罰なし
// 終わり: 7小節(96BPM・約17.5秒・20回)を追い切ればCLEAR(8つの口が一斉に噴き上がる)。MISS 4回(しずく4つ)でびしょぬれになりGAME OVER。前半は2拍おき、4小節目から毎拍、6小節目から広場の向こう側への大跳び
// @mechanic: chase
// @theme: night_fountain_spout_chase
// 世界観: 夏の夜の噴水広場で、長靴をはいた子どもが、裏拍で次々に口を移して噴き上がる床噴水を追いかけ、噴き上がった口を拍の頭で踏んではしぶきを浴びてはしゃぐ
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・最大コンボ・大跳びの成功数
// スタイル: NEO-RETRO
var STYLE = { bg: ['#0c0c22', '#1d1f45'], main: ['#2c2f5c', '#6c70b0', '#9ff3ff'], accent: ['#ff3d6e', '#ffd86b'] };

(function (game) {
  // NEO-RETRO: 7色だけのパレットで完結。12pxの大きなドット(丸も12px刻みの段で描く)。差し色は子どもの雨合羽のピンクだけ
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    night: STYLE.bg[0], night2: STYLE.bg[1], stone: STYLE.main[0], stoneL: STYLE.main[1], water: STYLE.main[2],
    pink: STYLE.accent[0], lamp: STYLE.accent[1], white: '#f4f6ff', skin: '#f6dcc8'
  };

  var GAME_TITLE = 'SPOUT CHASE';
  var BPM = 96;
  var SPB = 60 / BPM;
  var SONG_BEATS = 28;
  var TIME_LIMIT = 18.5;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.13;
  var MISS_MAX = 4;
  var HIT_STOP = 0.35;
  var PX = 12;
  var CX = W / 2, CY = H * 0.52, R = 372, NOZ_R = 118, BASIN_R = 216;
  var NOZ = [];
  for (var ni = 0; ni < 8; ni++) {
    var na = -Math.PI / 2 + ni * Math.PI / 4;
    NOZ.push({ x: snap(CX + Math.cos(na) * R), y: snap(CY + Math.sin(na) * R) });
  }

  // ---- 譜面: [踏む拍, 前の口からいくつ先へ移るか]。噴水は踏む拍の半拍前(裏拍)に移る ----
  var CHART = [[4, 1], [6, 1], [8, 2], [10, -1],
    [12, 1], [13, 1], [14, -2], [15, -1], [16, 2], [17, 1], [18, -1], [19, -2],
    [20, 4], [21, 1], [22, 4], [23, -1],
    [24, 3], [25, -2], [26, 4], [27, 1]];

  // ---- 伴奏(オリジナル): 旋律は裏に食い込み、裏拍ごとに和音を刻む。ベースは拍の頭 ----
  var MEL = [
    [['R', 2.5], ['E5', 0.5], ['R', 0.5], ['A5', 0.5]],
    [['R', 0.5], ['A5', 0.5], ['R', 0.5], ['C6', 0.5], ['B5', 1], ['R', 0.5], ['G5', 0.5]],
    [['R', 0.5], ['A5', 0.5], ['R', 0.5], ['E5', 0.5], ['G5', 1], ['R', 0.5], ['E5', 0.5]],
    [['R', 0.5], ['F5', 0.5], ['A5', 0.5], ['C6', 0.5], ['R', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5]],
    [['R', 0.5], ['E5', 0.5], ['G5', 0.5], ['B5', 0.5], ['R', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5]],
    [['R', 0.5], ['D6', 0.5], ['R', 0.5], ['C6', 0.5], ['R', 0.5], ['B5', 0.5], ['R', 0.5], ['A5', 0.5]],
    [['R', 0.5], ['E6', 0.5], ['D6', 0.5], ['C6', 0.5], ['B5', 0.5], ['C6', 0.5], ['A5', 1]]
  ];
  var BASS = [['A2', 'A2', 'E2', 'E2'], ['A2', 'C3', 'E3', 'C3'], ['F2', 'A2', 'C3', 'A2'], ['F2', 'C3', 'G2', 'D3'],
    ['E2', 'B2', 'E3', 'B2'], ['D3', 'A2', 'F2', 'A2'], ['E2', 'E3', 'A2', 'A2']];
  var CHORD = [['A4', 'C5'], ['A4', 'E5'], ['F4', 'A4'], ['F4', 'C5'], ['E4', 'G#4'], ['D4', 'F4'], ['E4', 'G#4']];

  // ---- ドット絵(12px) ----
  var KID_A = ['...pppp...', '..pppppp..', '..psksks..', '..pssssp..', '.pppppppp.', 'p.pppppp.p', '..pppppp..', '..pp..pp..', '..yy..yy..'];
  var KID_B = ['...pppp...', '..pppppp..', '..psksks..', '..pssssp..', '.pppppppp.', '.ppppppppp', '..pppppp..', '.pp....pp.', '.yy....yy.'];
  var KID_S = ['...pppp...', '..pppppp..', '..pskssk..', '..pssssp..', 'pppppppppp', '..pppppp..', '..pppppp..', '..pp..pp..', '.yyy..yyy.'];
  var KPAL = { p: C.pink, s: C.skin, k: C.night, y: C.lamp };
  var KPAL_HIT = { p: C.white, s: C.white, k: C.white, y: C.white };
  var GRATE = ['..ddd..', '.dLdLd.', 'dLdLdLd', 'ddLdLdd', 'dLdLdLd', '.dLdLd.', '..ddd..'];
  var GPAL = { d: C.stone, L: C.night };
  var GPAL_ON = { d: C.water, L: C.stone };
  var DROP = ['..w..', '.www.', 'wwwww', 'wwwww', '.www.'];
  var DPAL = { w: C.water };
  var DPAL_OFF = { w: C.stone };
  var BOWL = ['wwwwwwwww', '.sssssss.', '...sss...', '...sss...', '.sssssss.'];
  var BPAL = { w: C.water, s: C.stoneL };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, nextBar, lastHalf, readyT, hitStop, flashT, beatFlash, offFlash;
  var ST, cur, kid, score, combo, maxCombo, perfects, goods, misses, leaps, over, won, outroT, prevBest, milestone, finaleT;

  function vol() { return demoMode ? 0.4 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function snap(v) { return Math.round(v / PX) * PX; }

  function buildChart(flip) {
    ST = [];
    var n = 4;
    for (var i = 0; i < CHART.length; i++) {
      n = (n + CHART[i][1] * flip + 80) % 8;
      ST.push({ b: CHART[i][0], n: n, res: -1, leap: Math.abs(CHART[i][1]) >= 3 });
    }
  }
  function stT(j) { return ST[j].b * SPB; }
  function jumpT(j) { return (ST[j].b - 0.5) * SPB; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0; nextBar = 0; lastHalf = -1;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; beatFlash = 0; offFlash = 0; finaleT = 0;
    buildChart(isDemo ? 1 : (game.random(0, 1) < 0.5 ? -1 : 1));
    cur = 0;
    kid = { x: NOZ[4].x, y: NOZ[4].y, fx: NOZ[4].x, fy: NOZ[4].y, tx: NOZ[4].x, ty: NOZ[4].y, hop: 0, stomp: 0, face: false, at: 4 };
    score = 0; combo = 0; maxCombo = 0; perfects = 0; goods = 0; misses = 0; leaps = 0;
    over = false; won = false; outroT = 0; prevBest = game.best || 0; milestone = false;
    if (isDemo) startClock(2);
  }

  // ---- 拍クロック(1本だけ)。半拍ごとに 表=ベースと波紋 / 裏=和音の刻みと噴水の移動 ----
  function playBar(b) {
    if (!armed || b >= MEL.length) return;
    var n = BASS[b];
    game.audio.melody(MEL[b], {
      tempo: BPM, wave: 'square', volume: 0.04 * vol(),
      bass: [[n[0], 1], [n[1], 1], [n[2], 1], [n[3], 1]], bassWave: 'triangle', bassVolume: 0.1 * vol()
    });
  }

  function startClock(b0) {
    running = true; beatN = b0; beatT = 0; songT = b0 * SPB;
    nextBar = Math.ceil(b0 / 4); lastHalf = b0 * 2 - 1;
    if (b0 === 0) { playBar(0); nextBar = 1; }
  }

  function onHalf(h) {
    var b = h / 2;
    if (h % 2 === 0) {
      beatFlash = 1;
      if (b < 4) tone(b === 0 ? 1568 : 1046, 0.03, { wave: 'square', volume: 0.035 * vol() });
      return;
    }
    offFlash = 1;
    var ch = CHORD[clamp(Math.floor(b / 4), 0, CHORD.length - 1)];
    tone(ch[0], 0.07, { wave: 'square', volume: 0.028 * vol() });
    tone(ch[1], 0.07, { wave: 'square', volume: 0.028 * vol() });
    for (var j = cur; j < ST.length; j++) {
      if (ST[j].b - 0.5 === b) {
        // 噴水が裏拍で移って噴き上がる(大跳びは高い音)
        tone(ST[j].leap ? 520 : 330, 0.16, { wave: 'sawtooth', volume: 0.03 * vol(), slide: ST[j].leap ? 900 : 500 });
        break;
      }
    }
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; }
    songT = beatN * SPB + beatT;
    if (nextBar < MEL.length && songT >= nextBar * 4 * SPB - 0.06) { playBar(nextBar); nextBar++; }
    var hb = Math.floor(songT / (SPB / 2));
    while (lastHalf < hb) { lastHalf++; onHalf(lastHalf); }
    while (cur < ST.length && songT > stT(cur) + GOOD_W) { missStomp(cur, 'late'); if (over) return; }
    if (!demoMode && songT >= SONG_BEATS * SPB) finish(misses < MISS_MAX);
  }

  // ---- 踏む(本番もゴーストも同じ処理) ----
  function nozzleAt(x, y) {
    var best = -1, bd = NOZ_R * NOZ_R;
    for (var i = 0; i < 8; i++) {
      var dx = x - NOZ[i].x, dy = y - NOZ[i].y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function hopTo(k) {
    kid.fx = kid.x; kid.fy = kid.y; kid.tx = NOZ[k].x; kid.ty = NOZ[k].y;
    kid.face = NOZ[k].x < kid.x; kid.hop = 0.14; kid.at = k;
  }

  function stompAt(k) {
    hopTo(k);
    if (!running || over || cur >= ST.length) return 0;
    var s = ST[cur], T = stT(cur), off = songT - T;
    if (Math.abs(off) <= GOOD_W) {
      if (k === s.n) hitStomp(cur, off); else missStomp(cur, 'wrong');
      return 1;
    }
    if (k === s.n && songT >= jumpT(cur) && off < -GOOD_W) { missStomp(cur, 'early'); return 1; }
    return 0;
  }

  function hitStomp(j, off) {
    var perfect = Math.abs(off) <= PERFECT_W;
    var s = ST[j];
    s.res = perfect ? 1 : 2; cur = j + 1;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (s.leap) leaps++;
    score += Math.round((perfect ? 100 + Math.min(combo, 10) * 10 : 50) * (s.leap ? 1.5 : 1));
    kid.stomp = 0.22;
    var p = NOZ[s.n], vv = armed ? (perfect ? 0.22 : 0.16) : 0.001;
    if (perfect) { perfects++; game.feedback.good(p.x, p.y - 170, { text: 'PERFECT', color: C.lamp, size: 50, count: 10, volume: vv }); }
    else { goods++; game.feedback.good(p.x, p.y - 170, { text: 'GOOD', color: C.water, size: 44, count: 6, volume: vv }); }
    game.fx.burst(p.x, p.y - 40, { color: C.water, count: 16, speed: 360 });
    tone(perfect ? 1760 : 1320, 0.06, { wave: 'triangle', volume: 0.05 * vol(), slide: -600 });   // しぶきの音
    if (combo >= 4 && combo % 4 === 0) game.fx.popup('COMBO x' + combo, p.x, p.y - 260, { color: C.white, size: 46 });
    if (!demoMode && !milestone && cur >= 10) {
      milestone = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('あと' + (ST.length - cur) + '回', W / 2, H * 0.27, { color: C.lamp, size: 72 });
    }
  }

  function missStomp(j, why) {
    ST[j].res = 0; cur = j + 1;
    misses++; combo = 0;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    game.feedback.bad(kid.x, kid.y - 170, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.5 : 0.001 });
    game.fx.burst(kid.x, kid.y - 60, { color: C.water, count: 10, speed: 200 });
    tone(why === 'late' ? 220 : 300, 0.24, { wave: 'sawtooth', volume: 0.05 * vol(), slide: -160 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      finaleT = 1.6;
      score += (MISS_MAX - misses) * 120;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 8; i++) game.fx.burst(NOZ[i].x, NOZ[i].y - 120, { color: i % 2 ? C.water : C.lamp, count: 12, speed: 380 });
      if (score > prevBest && prevBest > 0) game.fx.popup('NEW RECORD', W / 2, H * 0.27, { color: C.lamp, size: 70 });
    } else {
      hitStop = 0.5;
      game.audio.play('se_failure', 0.5);
    }
  }

  game.onPress(function (x, y) {
    armed = true;
    if (state !== S.PLAYING || over) return;
    var k = nozzleAt(x, y);
    if (k < 0) {
      game.fx.burst(x, y, { color: C.stoneL, count: 3, speed: 70 });
      game.audio.tone(180, 0.04, { wave: 'square', volume: 0.025 });
      return;
    }
    var judged = stompAt(k);
    if (!judged) {
      game.fx.burst(NOZ[k].x, NOZ[k].y, { color: C.stoneL, count: 4, speed: 100 });
      game.audio.tone(520, 0.04, { wave: 'triangle', volume: 0.03 });
    }
  });
  game.onTap(function () {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 4, { size: sz, color: C.night, bold: true, align: align || 'center', font: 'monospace' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center', font: 'monospace' });
  }

  // 12px刻みの段で円盤・輪を塗る(大きなドットの丸)
  function pxDisc(cx, cy, r, col, alpha) {
    for (var gy = snap(cy - r); gy < cy + r; gy += PX) {
      var yy = gy + PX / 2 - cy;
      if (Math.abs(yy) >= r) continue;
      var hw = Math.sqrt(r * r - yy * yy);
      var x0 = snap(cx - hw), x1 = snap(cx + hw);
      if (x1 > x0) game.draw.rect(x0, gy, x1 - x0, PX, col, alpha);
    }
  }
  function pxRing(cx, cy, r1, r2, col, alpha) {
    for (var gy = snap(cy - r2); gy < cy + r2; gy += PX) {
      var yy = gy + PX / 2 - cy;
      if (Math.abs(yy) >= r2) continue;
      var ho = Math.sqrt(r2 * r2 - yy * yy);
      var hi = Math.abs(yy) < r1 ? Math.sqrt(r1 * r1 - yy * yy) : 0;
      var a0 = snap(cx - ho), a1 = snap(cx + ho);
      if (hi > 0) {
        var b0 = snap(cx - hi), b1 = snap(cx + hi);
        if (b0 > a0) game.draw.rect(a0, gy, b0 - a0, PX, col, alpha);
        if (a1 > b1) game.draw.rect(b1, gy, a1 - b1, PX, col, alpha);
      } else if (a1 > a0) game.draw.rect(a0, gy, a1 - a0, PX, col, alpha);
    }
  }

  function drawPlaza(t) {
    game.draw.gradient(0, H, [[0, C.night], [0.3, C.night2], [1, C.night]]);
    // 遠景: 夜の街並み(窓の灯りが裏拍で瞬く)
    for (var bx = 0; bx < W; bx += 120) {
      var bh = 96 + ((bx * 7) % 5) * 36;
      game.draw.rect(bx, 400 - bh, 108, bh, C.stone);
      for (var wy = 400 - bh + 24; wy < 384; wy += 36) {
        var on = ((bx / 120 + wy / 36) | 0) % 3 === 0;
        game.draw.rect(bx + 24, wy, 24, 24, on ? C.lamp : C.night2, on ? 0.5 + 0.4 * offFlash : 1);
        game.draw.rect(bx + 60, wy, 24, 24, C.night2);
      }
    }
    // 広場の敷石(96pxの大きな石を市松に)
    for (var gy = 408; gy < H; gy += 96) {
      for (var gx = 0; gx < W; gx += 96) {
        game.draw.rect(gx, gy, 96, 96, ((gx + gy) / 96) % 2 === 0 ? C.night2 : C.night);
        game.draw.rect(gx, gy, 96, PX / 2, C.stone, 0.5);
      }
    }
    // 丸い通路と噴水池
    pxRing(CX, CY, R - 96, R + 96, C.stone);
    pxRing(CX, CY, R - 96, R - 84, C.stoneL, 0.6);
    pxRing(CX, CY, R + 84, R + 96, C.stoneL, 0.6);
    pxDisc(CX, CY, BASIN_R, C.stoneL);
    pxDisc(CX, CY, BASIN_R - 24, C.night2);
    // 拍の頭で池に広がる波紋
    var wr = 40 + (1 - beatFlash) * (BASIN_R - 70);
    if (beatFlash > 0) pxRing(CX, CY, wr, wr + PX, C.water, 0.5 * beatFlash);
    game.draw.sprite(BOWL, BPAL, CX, CY + 6, PX, { anchor: 'center' });
    var jet = 3 + Math.floor(offFlash * 4);
    for (var k = 0; k < jet; k++) game.draw.rect(CX - 6, CY - 36 - k * PX, PX, PX, C.water, 1 - k * 0.14);
    // 四隅の街灯(裏拍で明るむ)
    var lamps = [[96, 520], [W - 96, 520], [96, 1480], [W - 96, 1480]];
    for (var li = 0; li < 4; li++) {
      var lx = lamps[li][0], ly = lamps[li][1];
      game.draw.circle(lx, ly - 120, 90, C.lamp, 0.07 + 0.08 * offFlash);
      game.draw.rect(lx - 6, ly - 120, PX, 132, C.stoneL);
      game.draw.rect(lx - 24, ly - 144, 48, 36, C.lamp);
    }
  }

  function spoutState(t) {
    // いま噴いている口(最後に移った先)と、その高さ
    var j = -1;
    for (var i = 0; i < ST.length; i++) { if (jumpT(i) <= t) j = i; else break; }
    return j;
  }

  function drawSpout(x, y, h, wob, t) {
    var cols = 4, w = cols * PX;
    for (var yy = 0; yy < h; yy += PX) {
      var sway = Math.round(Math.sin(t * 18 + yy * 0.05) * wob) * PX;
      game.draw.rect(snap(x - w / 2 + sway), snap(y - yy - PX), w, PX, yy % 36 === 0 ? C.white : C.water);
    }
    var top = y - h;
    game.draw.rect(snap(x - w), snap(top - PX), w * 2, PX, C.water);
    game.draw.rect(snap(x - w * 0.5), snap(top - PX * 2), w, PX, C.white);
    for (var d = 0; d < 4; d++) {
      var ph = (t * 1.8 + d * 0.25) % 1;
      game.draw.rect(snap(x + (d - 1.5) * 30 * (0.6 + ph)), snap(top + ph * h * 0.8), PX, PX, C.water, 1 - ph);
    }
  }

  function drawNozzles(t) {
    var sj = running || over ? spoutState(songT) : -1;
    for (var i = 0; i < 8; i++) {
      var p = NOZ[i];
      var active = sj >= 0 && ST[sj].n === i && ST[sj].res !== 1 && ST[sj].res !== 2;
      game.draw.sprite(GRATE, active ? GPAL_ON : GPAL, p.x, p.y, PX, { anchor: 'center' });
    }
    // 次の行き先: 移る半拍前から泡立つ(予告) → 裏拍で噴き上がり、縮む輪が拍の頭で閉じる
    if (running && cur < ST.length) {
      var s = ST[cur], q = NOZ[s.n], tj = jumpT(cur), T = stT(cur);
      if (songT >= tj - SPB / 2 && songT < tj) {
        for (var b = 0; b < 5; b++) {
          var ph = (t * 3 + b * 0.2) % 1;
          game.draw.rect(snap(q.x + (b - 2) * 22), snap(q.y - ph * 60), PX, PX, C.water, 1 - ph);
        }
        game.audio.tone && null;
      }
      if (songT >= tj) {
        var u = clamp((T - songT) / (T - tj), 0, 1);
        var rr = NOZ_R * 0.5 + NOZ_R * 0.9 * u;
        pxRing(q.x, q.y, rr, rr + PX, s.leap ? C.lamp : C.pink, 0.9);
      }
    }
    if (sj >= 0) {
      var a = ST[sj], ap = NOZ[a.n];
      var hitDown = a.res === 1 || a.res === 2;
      if (!hitDown) {
        var rise = clamp((songT - jumpT(sj)) / 0.12, 0, 1);
        drawSpout(ap.x, ap.y - 20, (a.leap ? 312 : 252) * rise, a.res === 0 ? 1 : 0.3, t);
      }
    }
    if (finaleT > 0) {
      for (var f = 0; f < 8; f++) drawSpout(NOZ[f].x, NOZ[f].y - 20, 280 * Math.min(1, (1.6 - finaleT) * 5), 0.4, t + f);
    }
  }

  function drawKid(t) {
    var u = kid.hop > 0 ? 1 - kid.hop / 0.14 : 1;
    kid.x = kid.fx + (kid.tx - kid.fx) * u;
    kid.y = kid.fy + (kid.ty - kid.fy) * u;
    var lift = kid.hop > 0 ? Math.sin(u * Math.PI) * 70 : 0;
    var idle = running ? -Math.abs(Math.sin(songT / SPB * Math.PI)) * 10 : Math.sin(t * 3) * 8;
    var sway = running ? 0 : Math.round(Math.sin(t * 1.3) * 2) * PX;
    var hs = hitStop > 0;
    var frame = kid.stomp > 0 ? KID_S : (kid.hop > 0 || Math.floor(t * 6) % 2 === 0 ? KID_A : KID_B);
    game.draw.rect(snap(kid.x - 48 + sway), snap(kid.y + 12), 96, PX, C.night, 0.7);
    if (hs) pxDisc(kid.x, kid.y - 60, 96, C.white, 0.35 * clamp(hitStop / HIT_STOP, 0, 1));
    game.draw.sprite(frame, hs ? KPAL_HIT : KPAL, snap(kid.x + sway), snap(kid.y - 56 - lift + idle), PX * (hs ? 1.3 : 1), { anchor: 'center', flipX: kid.face });
    // ぬれたぶんだけ雫が垂れる
    for (var d = 0; d < misses; d++) {
      var ph = (t * 1.5 + d * 0.3) % 1;
      game.draw.rect(snap(kid.x - 36 + d * 24), snap(kid.y - 90 + ph * 80), PX, PX, C.water, 1 - ph);
    }
  }

  function drawLamps(t) {
    // 親指ゾーン: 1小節ぶん「1 と 2 と 3 と 4 と」。ピンク=踏む拍の頭 / 水色=噴水が移る裏拍
    var y = H - 120, bar = Math.floor(Math.max(0, lastHalf) / 8);
    game.draw.rect(36, y - 66, W - 72, 132, C.night, 0.85);
    game.draw.rect(36, y - 66, W - 72, PX / 2, C.stoneL);
    for (var i = 0; i < 8; i++) {
      var h = bar * 8 + i, b = h / 2, x = 120 + i * 120;
      var head = i % 2 === 0;
      var mark = false;
      for (var j = 0; j < ST.length; j++) if ((head && ST[j].b === b) || (!head && ST[j].b - 0.5 === b)) mark = true;
      var on = running && h === lastHalf;
      var col = head ? C.pink : C.water;
      var sz = head ? 48 : 24;
      game.draw.rect(x - sz / 2, y - sz / 2, sz, sz, mark ? col : C.stone, on ? 1 : (mark ? 0.55 : 0.6));
      if (on) game.draw.rect(x - sz / 2 - PX, y - sz / 2 - PX, sz + PX * 2, PX / 2, C.white);
    }
  }

  function drawHud(t) {
    game.draw.rect(0, 0, W, 228, C.night, 0.92);
    game.draw.rect(0, 222, W, 6, C.stoneL);
    label('SCORE ' + score, 48, 66, 44, C.lamp, 'left');
    label('BEST ' + prevBest, 48, 124, 30, C.white, 'left');
    for (var m = 0; m < MISS_MAX; m++) game.draw.sprite(DROP, m < misses ? DPAL : DPAL_OFF, W - 72 - m * 84, 66, PX, { anchor: 'center' });
    label(cur + ' / ' + ST.length, W - 48, 132, 32, C.white, 'right');
    if (combo >= 2) label('x' + combo, W / 2, 124, 40, C.water);
    var progress = clamp(songT / (SONG_BEATS * SPB), 0, 1);
    game.draw.rect(48, 172, W - 96, PX, C.stone);
    game.draw.rect(48, 172, snap((W - 96) * progress), PX, C.pink);
  }

  function drawScene(t) {
    drawPlaza(t);
    drawNozzles(t);
    drawKid(t);
    if (flashT > 0) game.draw.rect(0, 0, W, H, C.water, 0.2 * flashT / HIT_STOP);
  }

  // ---- ATTRACT: 実ロジックで 裏拍に移った口へ手を運び、拍の頭で踏む → 1回だけ早踏みでびしょぬれ ----
  var demo = { t: 0, x: CX, y: CY, press: false, fired: -1 };
  var DEMO_LEN = 13.6 * SPB;
  var DEMO_EARLY = 5;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.x = NOZ[4].x; demo.y = NOZ[4].y + 40; demo.fired = -1; }
    stepPlay(dt);
    demo.press = false;
    if (cur < ST.length) {
      var j = cur, q = NOZ[ST[j].n];
      var tapAt = stT(j) + (j === DEMO_EARLY ? -0.26 : -0.02);
      if (songT >= jumpT(j) - SPB / 2) {
        demo.x += (q.x - demo.x) * Math.min(1, dt * 12);
        demo.y += (q.y + 30 - demo.y) * Math.min(1, dt * 12);
      }
      demo.press = songT >= tapAt - 0.08;
      if (songT >= tapAt && demo.fired !== j) { demo.fired = j; stompAt(ST[j].n); }
    }
  }

  game.onUpdate(function (dt) {
    var t = game.time.elapsed;
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (beatFlash > 0) beatFlash -= dt * 3;
    if (offFlash > 0) offFlash -= dt * 4;
    if (finaleT > 0) finaleT -= dt;
    if (kid && kid.hop > 0) kid.hop = Math.max(0, kid.hop - dt);
    if (kid && kid.stomp > 0) kid.stomp -= dt;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.x, demo.y, { press: demo.press, scale: 15 });
      game.draw.rect(0, 0, W, 236, C.night, 0.92);
      label(GAME_TITLE, W / 2, 92, 80 + Math.sin(t * 3) * 3, C.pink);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 178, 34, C.water);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, H * 0.93, 46, C.lamp);
      else label('TAP TO START', W / 2, H * 0.93, 42, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawHud(t);
      game.draw.rect(84, H * 0.27, W - 168, H * 0.3, C.night, 0.94);
      game.draw.rect(84, H * 0.27, W - 168, PX, won ? C.lamp : C.pink);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, H * 0.32, 92, won ? C.lamp : C.pink);
      label('SCORE ' + score, W / 2, H * 0.38, 56, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, H * 0.425, 30, C.water);
      if (won && score > prevBest) label('NEW RECORD', W / 2, H * 0.47, 54, C.lamp);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, H * 0.47, 42, C.white);
      if (!won) label('あと' + Math.max(1, ST.length - cur) + '回!', W / 2, H * 0.52, 50, C.pink);
      else label('COMBO x' + maxCombo, W / 2, H * 0.52, 46, C.water);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, H * 0.93, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, stomps: ST.length - misses, total: ST.length, leaps: leaps, maxCombo: maxCombo };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) startClock(0);
    } else {
      stepPlay(dt);
      if (!over && songT > TIME_LIMIT) finish(misses < MISS_MAX);
    }

    drawScene(t);
    drawLamps(t);
    drawHud(t);
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.3, 110, C.lamp);
    if (over && won) label('FINISH', W / 2, H * 0.3, 100, C.lamp);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
