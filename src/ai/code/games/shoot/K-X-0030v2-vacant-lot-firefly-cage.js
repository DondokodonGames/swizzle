// K-X-0030v2-vacant-lot-firefly-cage.js
// 空き地の蛍かご — 八方からふわふわ寄ってくる蛍が光の輪の門に入る拍の頭に、その蛍を狙って指でつまみ、虫かごへ入れる。テンポは三段で速まる
// 操作: 蛍そのものを押す(指が触れた瞬間で判定。押した場所が蛍の近くであること)。蛍は輪の外の8方向から揺れながら寄り、拍の頭ちょうどに輪の上の門(8つの点)に着く。着く0.6秒前にその門が黄色く大きくなる。門に着いた瞬間に押すとPERFECT/GOOD(ずれで判定)。早く押すと蛍が驚いて逃げてMISS、門を過ぎても押さないと輪をすり抜けてMISS。蛍のいない所を押しても連続が切れるだけ。テンポは96→112→128BPMと上がり、上がる1小節前に上昇音+左上のテンポ札が次の数字で点滅、上がった瞬間に新しい数字が出る。蛍の数も1小節2匹→3匹→4匹と増える
// 終わり: 前奏1小節+2小節ずつ3段(28拍・約15.5秒・蛍18匹)を通してMISS 4回以内ならCLEAR(最後にかごを開けて蛍を空へ帰す)。MISS 5回でGAME OVER
// @mechanic: aim_shoot
// @theme: vacant_lot_firefly_cage
// 世界観: 夏の夜の住宅街の空き地で、麦わら帽子の子どもが、草むらから八方へ寄ってくる蛍の光に狙いを定め、輪の門に入った瞬間にそっとつまんで虫かごに集め、最後にみんな空へ放してあげる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・つかまえた数・PERFECT/GOOD/MISS数・最大連続
// スタイル: 2010s FLAT MOBILE
// @art-direction: foliage
var STYLE = { bg: ['#1f2a4d', '#1c2646'], main: ['#2f8f6a', '#f4f1e8', '#ffb35c'], accent: ['#e6ff6e', '#ff6b6b'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2010s FLAT MOBILE: 影もグラデもないベタ塗り・丸角・余白。判定はUIの色変化で示す
  var F = {
    navy: STYLE.bg[0], navy2: STYLE.bg[1], grass: STYLE.main[0], paper: STYLE.main[1], straw: STYLE.main[2],
    glow: STYLE.accent[0], coral: STYLE.accent[1], sky: '#5aa9e6', dusk: '#2a3760', leaf: '#247055'
  };

  var TITLE = 'HOTARU';
  var STAGES = [
    { bpm: 96, bars: 1, on: [] },
    { bpm: 96, bars: 2, on: [0, 2] },
    { bpm: 112, bars: 2, on: [0, 1, 2] },
    { bpm: 128, bars: 2, on: [0, 1, 2, 3] }
  ];
  var DEMO_STAGES = [
    { bpm: 100, bars: 1, on: [0, 2] },
    { bpm: 124, bars: 1, on: [0, 1, 2, 3] }
  ];
  // 実演の押し方(蛍ごと): ずれの秒。'E'=早押しで驚かせる
  var DEMO_TAPS = [0, 0.02, -0.09, 'E', 0.01, 0];
  var GATE_ORDER = [[0, 3, 6, 1, 4, 7, 2, 5, 0, 6, 3, 1, 7, 4, 2, 5, 0, 4], [2, 6, 1, 5, 0, 4, 7, 3, 6, 2, 5, 1, 4, 0, 3, 7, 2, 6]];
  var P_W = 0.06, G_W = 0.13;
  var AIM_R = 125;
  var MISS_MAX = 5;
  var FREEZE = 0.36;

  // 伴奏(オリジナル): 夏の夜の五音階
  var TUNE = [
    [['E5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 0.5], ['E5', 0.5], ['D5', 1]],
    [['C5', 0.5], ['D5', 0.5], ['E5', 1], ['G5', 1], ['E5', 1]],
    [['A5', 0.5], ['G5', 0.5], ['E5', 1], ['D5', 0.5], ['C5', 0.5], ['D5', 1]],
    [['E5', 1], ['D5', 0.5], ['C5', 0.5], ['A4', 1], ['C5', 1]]
  ];
  var LOWS = [['A2', 'E3', 'A2', 'E3'], ['F2', 'C3', 'F2', 'C3'], ['G2', 'D3', 'G2', 'D3'], ['A2', 'E3', 'C3', 'E3']];

  // ---- 配置 ----
  var CX = W / 2, CY = Math.round(H * 0.45);
  var R_RING = 250, R_FAR = 500;
  var MOON_Y = Math.round(H * 0.17);
  var KID_Y = Math.round(H * 0.86);
  var CAGE = { x: 640, y: Math.round(H * 0.8), w: 260, h: 230 };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var soundOn = false;
  var plays = 0;

  var demoRun, stages, beatT, barT, bugs, songT, curBeat, nextBarCue, countT, endT;
  var score, caught, perfects, goods, misses, combo, topCombo, finished, success, outroT, bestBefore, halfPop;
  var freezeT, frozenBug, gatePulse, ringPulse, rampFlash, rampNext, swish, kidReach, released, tempoShow;

  function buildNight(list, gates) {
    stages = list; beatT = []; barT = []; bugs = [];
    var t = 0, n = 0, k = 0;
    for (var s = 0; s < list.length; s++) {
      var spb = 60 / list[s].bpm;
      for (var b = 0; b < list[s].bars; b++) {
        barT.push({ t: t, stage: s, spb: spb, beat: n });
        for (var j = 0; j < 4; j++) {
          if (list[s].on.indexOf(j) >= 0) {
            bugs.push({ arr: t, spb: spb, gate: gates[k % gates.length], seed: k * 1.7, res: '', stage: s, gone: 0 });
            k++;
          }
          beatT.push(t);
          t += spb; n++;
        }
      }
    }
    beatT.push(t);
    endT = t;
  }

  function initGame(demo) {
    demoRun = !!demo;
    buildNight(demo ? DEMO_STAGES : STAGES, GATE_ORDER[plays % GATE_ORDER.length]);
    songT = demo ? -1.2 : 0;
    curBeat = -1; nextBarCue = 0;
    countT = demo ? 0 : 0.8;
    score = 0; caught = 0; perfects = 0; goods = 0; misses = 0; combo = 0; topCombo = 0;
    finished = false; success = false; outroT = 0; bestBefore = game.best; halfPop = false;
    freezeT = 0; frozenBug = null; gatePulse = 0; ringPulse = 0; rampFlash = 0; rampNext = 0; swish = null; kidReach = 0; released = [];
    tempoShow = (demo ? DEMO_STAGES : STAGES)[0].bpm;
  }

  function v(x) { return demoRun ? x * 0.4 : x; }
  function beep(f, d, o) { if (soundOn) game.audio.tone(f, d, o); }

  function gateXY(g) {
    var a = g * Math.PI / 4;
    return { x: CX + Math.sin(a) * R_RING, y: CY - Math.cos(a) * R_RING };
  }

  // 蛍の位置: 拍の頭(arr)でちょうど門に着く。遠いほど大きく揺れる
  function bugXY(b, t) {
    var travel = 2.2 * b.spb;
    var u = (b.arr - t) / travel;
    var a = b.gate * Math.PI / 4 + Math.sin(t * 4.2 + b.seed) * 0.22 * Math.max(0, u);
    var r = R_RING + (R_FAR - R_RING) * Math.max(-0.3, u);
    return { x: CX + Math.sin(a) * r, y: CY - Math.cos(a) * r + Math.sin(t * 6 + b.seed) * 14 * Math.max(0, u), u: u };
  }

  // ---- 拍クロック(1本・テンポ表つき)----
  function onBarStart(i) {
    var br = barT[i];
    var st = stages[br.stage];
    // 1小節前の予告: 次の小節でテンポが上がる
    var nb = barT[i + 1];
    if (nb && stages[nb.stage].bpm > st.bpm) {
      rampFlash = 4 * br.spb; rampNext = stages[nb.stage].bpm;
      if (soundOn) game.audio.melody([['C5', 0.25], ['E5', 0.25], ['G5', 0.25], ['C6', 0.25]], { tempo: st.bpm, wave: 'triangle', volume: v(0.06) });
    }
    if (i > 0 && stages[barT[i - 1].stage].bpm < st.bpm) {
      tempoShow = st.bpm;
      if (!demoRun) {
        game.audio.play('se_powerup', 0.4);
        game.fx.popup('' + st.bpm, CX, CY, { color: F.glow, size: 120 });
      }
    }
    if (!soundOn) return;
    var mel = br.stage === 0 && !demoRun ? [['R', 4]] : TUNE[i % TUNE.length];
    var low = LOWS[i % LOWS.length], bass = [];
    for (var q = 0; q < 4; q++) bass.push([low[q], 1]);
    game.audio.melody(mel, { tempo: st.bpm, wave: 'triangle', volume: v(0.06), bass: bass, bassWave: 'sine', bassVolume: v(0.09) });
  }

  function onBeatHead(n) {
    ringPulse = 1;
    var head = n % 4 === 0;
    beep(head ? 1319 : 1047, 0.025, { wave: 'sine', volume: v(head ? 0.06 : 0.035) });
  }

  function night(dt) {
    songT += dt;
    while (curBeat + 1 < beatT.length - 1 && songT >= beatT[curBeat + 1]) { curBeat++; onBeatHead(curBeat); }
    while (nextBarCue < barT.length && songT >= barT[nextBarCue].t - 0.06) { onBarStart(nextBarCue); nextBarCue++; }
    for (var i = 0; i < bugs.length; i++) {
      var b = bugs[i];
      if (!b.res && b.arr - songT < 0.6 && b.arr - songT > 0 && !b.warned) { b.warned = true; gatePulse = 1; beep(1760, 0.02, { wave: 'sine', volume: v(0.025) }); }
      if (!b.res && songT > b.arr + G_W + 0.05) { b.res = 'miss'; b.why = 'pass'; slip(b); }
      if (b.res === 'miss' || b.res === 'gone') b.gone += dt;
    }
    if (!demoRun && !finished && songT >= endT + 0.25) wrapUp(misses < MISS_MAX);
  }

  // ---- 狙ってつまむ ----
  function pinch(x, y) {
    kidReach = 0.2;
    beep(520, 0.04, { wave: 'triangle', volume: v(0.06), slide: 200 });
    var pick = null, pd = 9;
    for (var i = 0; i < bugs.length; i++) {
      var b = bugs[i];
      if (b.res) continue;
      var p = bugXY(b, songT);
      if (p.u > 1) continue;
      if (Math.hypot(x - p.x, y - p.y) > AIM_R) continue;
      var d = songT - b.arr;
      if (Math.abs(d) < Math.abs(pd)) { pick = b; pd = d; }
    }
    swish = { x: x, y: y, t: 0.25 };
    if (!pick) { combo = 0; game.fx.burst(x, y, { color: F.dusk, count: 4, speed: 120 }); return; }
    var ad = Math.abs(pd);
    if (ad > G_W) { pick.res = 'miss'; pick.why = 'early'; slip(pick); return; }
    pick.res = ad <= P_W ? 'perfect' : 'good';
    pick.catchT = 0; pick.cx = bugXY(pick, songT).x; pick.cy = bugXY(pick, songT).y;
    caught++; combo++; topCombo = Math.max(topCombo, combo);
    var mul = 1 + pick.stage * 0.25;
    var g = gateXY(pick.gate);
    if (pick.res === 'perfect') {
      perfects++; score += Math.round((100 + combo * 5) * mul);
      game.feedback.good(g.x, g.y, { text: 'PERFECT', color: F.glow, size: 58, count: 14, volume: soundOn ? v(0.26) : 0.001 });
    } else {
      goods++; score += Math.round((60 + combo * 3) * mul);
      game.feedback.good(g.x, g.y, { text: 'GOOD', color: F.sky, size: 50, count: 8, volume: soundOn ? v(0.22) : 0.001 });
    }
    beep(880 * Math.pow(1.05, Math.min(combo, 12)), 0.07, { wave: 'sine', volume: v(0.07) });
    if (!demoRun && !halfPop && caught * 2 >= bugs.length) {
      halfPop = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup(caught + ' / ' + bugs.length, CAGE.x + CAGE.w / 2, CAGE.y - 60, { color: F.glow, size: 72 });
    }
  }

  function slip(b) {
    misses++; combo = 0;
    var p = bugXY(b, songT);
    b.fx = p.x; b.fy = p.y;
    if (freezeT <= 0) { freezeT = FREEZE; frozenBug = b; }
    game.feedback.bad(p.x, p.y, { text: 'MISS', shake: demoRun ? 3 : 8, volume: soundOn ? v(0.42) : 0.001 });
    if (!demoRun && misses >= MISS_MAX) wrapUp(false);
  }

  function wrapUp(ok) {
    if (finished) return;
    finished = true; success = ok; outroT = 1.8;
    game.audio.stopBgm();
    if (ok) {
      score += topCombo * 15 + caught * 10;
      game.audio.play('se_success', 0.55);
      // かごを開けて空へ帰す
      for (var i = 0; i < caught; i++) released.push({ x: CAGE.x + 40 + (i * 37) % (CAGE.w - 80), y: CAGE.y + 60 + (i * 23) % 120, vx: game.random(-60, 60), vy: game.random(-260, -160), s: i });
      for (var k = 0; k < 4; k++) game.fx.burst(game.random(200, 880), game.random(500, 1000), { color: F.glow, count: 18, speed: 380 });
      if (score > bestBefore && bestBefore > 0) game.fx.popup('NEW RECORD', CX, CY - 340, { color: F.glow, size: 80 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y, id) {
    soundOn = true;
    if (state !== S.PLAYING || finished) return;
    if (countT > 0) { game.audio.play('se_tap', 0.2); return; }
    pinch(x, y);
  });
  game.onTap(function(x, y) {
    soundOn = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; plays++; initGame(true); demo.t = 0; return; }
  });

  // ---- フラットな絵 ----
  function pill(x, y, w, h, col, al) {
    var r = Math.min(h, w) / 2;
    game.draw.rect(x + r, y, w - 2 * r, h, col, al);
    game.draw.circle(x + r, y + r, r, col, al);
    game.draw.circle(x + w - r, y + h - r, r, col, al);
    if (h > w) game.draw.rect(x, y + r, w, h - 2 * r, col, al);
  }
  function card(x, y, w, h, r, col, al) {
    game.draw.rect(x + r, y, w - 2 * r, h, col, al);
    game.draw.rect(x, y + r, w, h - 2 * r, col, al);
    game.draw.circle(x + r, y + r, r, col, al); game.draw.circle(x + w - r, y + r, r, col, al);
    game.draw.circle(x + r, y + h - r, r, col, al); game.draw.circle(x + w - r, y + h - r, r, col, al);
  }
  function hoop(x, y, r, col, w) {
    var n = 40, px = x, py = y - r;
    for (var i = 1; i <= n; i++) {
      var a = i / n * Math.PI * 2, nx = x + Math.sin(a) * r, ny = y - Math.cos(a) * r;
      game.draw.line(px, py, nx, ny, col, w); px = nx; py = ny;
    }
  }

  var KID = [
    '...oooooo...', '.oooooooooo.', '...ssssss...', '...sksksk...', '...ssssss...', '....smms....',
    '..tttttttt..', '.stttttttts.', '.s.tttttt.s.', '...bbbbbb...', '...bb..bb...', '...ss..ss...', '..kkk..kkk..'
  ];
  function kidVar(rows) { var c = KID.slice(); for (var r in rows) c[+r] = rows[r]; return c; }
  var KID_REACH = kidVar({ 6: '..ttttttttss', 7: '.stttttttt..', 8: '.s.tttttt...' });
  var KID_BLINK = kidVar({ 3: '...ssssss...' });
  var KID_YAY = kidVar({ 5: '...smmmms...', 6: 's.tttttttt.s', 7: '.stttttttts.' });
  var KID_SAD = kidVar({ 3: '...kssssk...', 5: '....skks....' });
  var KPAL = { o: F.straw, s: '#f2c49b', k: F.navy, m: F.coral, t: F.sky, b: F.leaf };
  var BUG = ['.ww.', 'wkkw', '.kk.', '.gg.'];
  var BUG2 = ['w..w', '.kk.', '.kk.', '.gg.'];

  function drawNight(t) {
    game.draw.gradient(0, H, [[0, F.navy], [1, F.navy2]]);
    // 月・電柱・家並み・フェンス(フラットなシルエット)
    game.draw.circle(880, MOON_Y, 70, F.paper);
    game.draw.circle(850, MOON_Y - 18, 70, F.navy);
    for (var s = 0; s < 18; s++) game.draw.circle((s * 167 + 50) % W, 260 + (s * 89) % 260, 3, F.paper, 0.6);
    game.draw.rect(0, H * 0.62, W, 70, F.dusk);
    for (var h = 0; h < 5; h++) {
      var hx = h * 230 - 30;
      game.draw.rect(hx, H * 0.58, 170, 120, F.dusk);
      game.draw.rect(hx + 30, H * 0.6, 40, 40, h % 2 ? F.straw : F.dusk);
    }
    game.draw.rect(130, H * 0.36, 18, H * 0.34, F.dusk);
    game.draw.rect(80, H * 0.39, 120, 12, F.dusk);
    // 空き地の草むら(ベタ塗りの丸い株)
    game.draw.rect(0, H * 0.7, W, H * 0.3, F.leaf);
    for (var g = 0; g < 9; g++) {
      var gx = g * 130 + 20, sway = Math.sin(t * 1.6 + g) * 8;
      game.draw.circle(gx + sway, H * 0.7 + 10, 70, F.grass);
      game.draw.circle(gx + 60 + sway, H * 0.7 - 10, 50, F.grass);
    }
  }

  function drawRing(t) {
    var w = 8 + ringPulse * 8;
    hoop(CX, CY, R_RING, F.paper, w);
    hoop(CX, CY, R_RING - 36, F.dusk, 3);
    for (var g = 0; g < 8; g++) {
      var p = gateXY(g);
      var soon = null;
      for (var i = 0; i < bugs.length; i++) {
        var b = bugs[i];
        if (!b.res && b.gate === g && b.arr - songT < 0.6 && b.arr - songT > -0.1) { soon = b; break; }
      }
      if (soon) {
        var k = Math.max(0, (soon.arr - songT) / 0.6);
        game.draw.circle(p.x, p.y, 44 + k * 30, F.glow, 0.25);
        game.draw.circle(p.x, p.y, 30, F.glow);
      } else {
        game.draw.circle(p.x, p.y, 18, F.paper);
      }
    }
  }

  function drawBugs(t) {
    for (var i = 0; i < bugs.length; i++) {
      var b = bugs[i];
      if (b.res === 'perfect' || b.res === 'good') {
        // かごへ飛んでいく
        b.catchT = (b.catchT || 0) + game.time.delta;
        var k = Math.min(1, b.catchT / 0.45);
        var tx = CAGE.x + CAGE.w / 2, ty = CAGE.y + CAGE.h / 2;
        if (k < 1) drawFly(b.cx + (tx - b.cx) * k, b.cy + (ty - b.cy) * k - Math.sin(k * Math.PI) * 120, 1, t, b.seed);
        continue;
      }
      if (b.res === 'miss') {
        if (freezeT > 0 && frozenBug === b) {
          var big = 1 + (1 - freezeT / FREEZE) * 0.8;
          game.draw.circle(b.fx, b.fy, 70 * big, F.paper, 0.5);
          game.draw.sprite(BUG, { w: F.paper, k: F.paper, g: F.paper }, b.fx, b.fy, 12 * big, { anchor: 'center' });
        } else if (b.gone < 1.5) {
          // 驚いて空へ逃げる(やさしく)
          drawFly(b.fx + Math.sin(b.gone * 5) * 40, b.fy - b.gone * 420, 1 - b.gone / 1.5, t, b.seed);
        }
        continue;
      }
      var p = bugXY(b, songT);
      if (p.u > 1.15) continue;
      var a = Math.min(1, (1.15 - p.u) / 0.3);
      drawFly(p.x, p.y, a, t, b.seed);
    }
  }

  function drawFly(x, y, a, t, seed) {
    var blink = 0.55 + 0.45 * Math.sin(t * 9 + seed);
    game.draw.circle(x, y + 16, 50, F.glow, 0.18 * a * blink);
    game.draw.circle(x, y + 16, 26, F.glow, 0.5 * a * blink + 0.2 * a);
    game.draw.sprite(Math.floor(t * 10 + seed) % 2 ? BUG : BUG2, { w: F.paper, k: F.navy, g: F.glow }, x, y, 13, { anchor: 'center', alpha: a });
  }

  function drawKidAndCage(t) {
    var spr = KID;
    if (finished && state !== S.ATTRACT) spr = success ? KID_YAY : KID_SAD;
    else if (freezeT > 0) spr = KID_SAD;
    else if (kidReach > 0) spr = KID_REACH;
    else if ((t % 3.2) < 0.12) spr = KID_BLINK;
    var bob = ringPulse > 0.6 ? -6 : 0;
    game.draw.sprite(spr, KPAL, 320, KID_Y + bob, 14, { anchor: 'center' });
    // 虫かご(丸角のベタ塗り)。中の蛍が多いほど明るい
    var c = CAGE;
    var inCage = caught;
    card(c.x - 12, c.y - 12, c.w + 24, c.h + 24, 30, F.straw);
    card(c.x, c.y, c.w, c.h, 22, F.navy);
    game.draw.circle(c.x + c.w / 2, c.y + c.h / 2, 40 + Math.min(10, inCage) * 9, F.glow, Math.min(0.45, 0.05 + inCage * 0.03));
    for (var j = 0; j < Math.min(inCage, 14); j++) {
      if (finished && success && state !== S.ATTRACT) break;
      var fx = c.x + 40 + ((j * 53) % (c.w - 80)) + Math.sin(t * 2 + j) * 14;
      var fy = c.y + 50 + ((j * 31) % (c.h - 100)) + Math.cos(t * 2.4 + j) * 10;
      game.draw.circle(fx, fy, 9, F.glow, 0.6 + 0.4 * Math.sin(t * 7 + j));
    }
    for (var bx = c.x + 30; bx < c.x + c.w; bx += 40) game.draw.rect(bx, c.y, 6, c.h, F.straw);
    pill(c.x + c.w / 2 - 60, c.y - 50, 120, 30, F.straw);
    // 帰してあげる蛍
    for (var r = 0; r < released.length; r++) {
      var f = released[r];
      f.x += f.vx * game.time.delta; f.y += f.vy * game.time.delta; f.vx += Math.sin(t * 3 + f.s) * 6;
      game.draw.circle(f.x, f.y, 12, F.glow, 0.7 + 0.3 * Math.sin(t * 8 + f.s));
    }
  }

  function drawHud(t) {
    card(24, 20, W - 48, 196, 36, F.dusk);
    game.draw.text('SCORE ' + score, 64, 78, { size: 46, color: F.paper, bold: true, align: 'left' });
    game.draw.text('BEST ' + bestBefore, 64, 146, { size: 32, color: F.straw, bold: true, align: 'left' });
    game.draw.text(caught + ' / ' + bugs.length, W - 64, 78, { size: 46, color: F.glow, bold: true, align: 'right' });
    for (var m = 0; m < MISS_MAX; m++) game.draw.circle(W - 84 - m * 52, 150, 16, m < misses ? F.coral : F.navy);
    // テンポ札(上がる前は次の数字で点滅)
    var flash = rampFlash > 0 && Math.floor(t * 8) % 2 === 0;
    pill(W / 2 - 90, 120, 180, 64, flash ? F.glow : F.navy);
    game.draw.text('' + (flash ? rampNext : tempoShow), W / 2, 152, { size: 40, color: flash ? F.navy : F.paper, bold: true });
    // 拍の4つの点
    var bi = curBeat >= 0 ? curBeat % 4 : -1;
    for (var d = 0; d < 4; d++) game.draw.circle(W / 2 - 66 + d * 44, 70, d === bi ? 16 : 10, d === bi ? F.glow : F.paper, d === bi ? 1 : 0.5);
    var p = Math.max(0, Math.min(1, songT / endT));
    pill(64, 196, Math.max(20, (W - 128) * p), 12, F.grass);
  }

  function drawScene(t) {
    drawNight(t);
    drawRing(t);
    drawBugs(t);
    drawKidAndCage(t);
    if (swish && swish.t > 0) {
      game.draw.circle(swish.x, swish.y, 40 + (0.25 - swish.t) * 200, F.paper, swish.t * 1.6);
    }
  }

  function settle(dt) {
    if (freezeT > 0) freezeT -= dt;
    if (gatePulse > 0) gatePulse -= dt;
    if (ringPulse > 0) ringPulse = Math.max(0, ringPulse - dt * 4);
    if (rampFlash > 0) rampFlash -= dt;
    if (kidReach > 0) kidReach -= dt;
    if (swish && swish.t > 0) swish.t -= dt;
  }

  // ---- ATTRACT: 実ロジックで 門に着く蛍をつまむ→テンポ上昇の予告→早押しで驚かせてMISS→つまむ ----
  var demo = { t: 0, n: 0, hx: CX, hy: CY + 200, down: 0 };
  var DEMO_LEN = 1.2 + 4 * 0.6 + 4 * (60 / 124) + 1.0;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.n = 0; }
    night(dt);
    while (demo.n < bugs.length && bugs[demo.n].res) demo.n++;
    if (demo.n < bugs.length) {
      var b = bugs[demo.n];
      var plan = DEMO_TAPS[demo.n % DEMO_TAPS.length];
      var when = plan === 'E' ? b.arr - 0.32 : b.arr + plan;
      var aim = bugXY(b, Math.max(songT, when));
      var k = Math.min(1, dt * (b.arr - songT < 0.7 ? 14 : 4));
      demo.hx += (aim.x - demo.hx) * k;
      demo.hy += (aim.y - demo.hy) * k;
      if (songT >= when) {
        var hit = bugXY(b, songT);
        demo.hx = hit.x; demo.hy = hit.y;
        pinch(hit.x, hit.y);
        demo.down = 0.15; demo.n++;
      }
    }
    if (demo.down > 0) demo.down -= dt;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    settle(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.hx, demo.hy, { press: demo.down > 0, scale: 14 });
      card(24, 20, W - 48, 196, 36, F.dusk);
      var bob = Math.sin(t * 2.3) * 6;
      game.draw.text(TITLE, CX, 88 + bob, { size: 96, color: F.glow, bold: true });
      game.draw.text('HI-SCORE ' + (game.best > 0 ? game.best : 0), CX, 170, { size: 36, color: F.paper, bold: true });
      if (Math.floor(t * 2) % 2 === 0) game.draw.text('► 100円 投入 ◄', CX, H * 0.69, { size: 48, color: F.glow, bold: true });
      else game.draw.text('TAP TO START', CX, H * 0.69, { size: 44, color: F.paper, bold: true });
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      card(100, 300, W - 200, 620, 48, F.paper);
      game.draw.text(success ? 'CLEAR' : 'GAME OVER', CX, 400, { size: 96, color: success ? F.grass : F.coral, bold: true });
      game.draw.text('SCORE ' + score, CX, 510, { size: 60, color: F.navy, bold: true });
      game.draw.text(caught + ' / ' + bugs.length, CX, 590, { size: 52, color: F.leaf, bold: true });
      game.draw.text('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, CX, 660, { size: 34, color: F.navy, bold: true });
      if (success && score > bestBefore) game.draw.text('NEW RECORD', CX, 740, { size: 60, color: F.coral, bold: true });
      else game.draw.text('BEST ' + Math.max(bestBefore, success ? score : 0), CX, 740, { size: 42, color: F.navy, bold: true });
      if (!success) {
        var left = 0;
        for (var i = 0; i < bugs.length; i++) if (!bugs[i].res) left++;
        game.draw.text('あと' + Math.max(1, left) + '匹', CX, 820, { size: 58, color: F.coral, bold: true });
      }
      if (Math.floor(t * 2) % 2 === 0) game.draw.text('TAP TO CONTINUE', CX, 885, { size: 38, color: F.navy, bold: true });
      return;
    }

    // ---- PLAYING ----
    if (finished) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, caught: caught, total: bugs.length, perfect: perfects, good: goods, miss: misses, maxCombo: topCombo };
        if (success) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (countT > 0) {
      countT -= dt;
      if (countT <= 0) game.audio.play('se_tap', 0.4);
    } else {
      night(dt);
    }

    drawScene(t);
    drawHud(t);
    if (countT > 0) game.draw.text(countT > 0.35 ? 'READY?' : 'GO!', CX, CY, { size: 120, color: F.glow, bold: true });
    if (finished && success) game.draw.text('FINISH', CX, CY, { size: 110, color: F.glow, bold: true });
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
