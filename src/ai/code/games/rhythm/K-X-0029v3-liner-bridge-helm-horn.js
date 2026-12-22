// K-X-0029v3-liner-bridge-helm-horn.js
// 客船操舵室の舵と汽笛 — 海図の画面を下りてくる合図が「舵の区間」か「汽笛の区間」かを見分け、拍の頭で舵輪か汽笛ボタンを叩く。拍型が行進(4拍子)→ワルツ(3拍子)→ポルカ(2拍子)と切り替わる
// 操作: 画面の左半分=舵輪、右半分=汽笛ボタン(指が触れた瞬間で判定)。海図の画面を航路の印が下りてきて、船の印の線に重なる瞬間が拍の頭。水色の丸に曲がる矢印=舵の区間→左、黄色の四角に音の弧=汽笛の区間→右。ずれでPERFECT/GOOD、遅すぎ・早すぎ・押し違い・押し逃しはMISS(正しい方が点滅して見える)。合図のない拍で押しても連続が切れるだけ。印は霧の中では灰色の丸で、霧を抜けると種類が見える。霧を抜ける位置は区間ごとに近づく(行進=2拍前、ワルツ=1.5拍前、ポルカ=1拍前)
// 終わり: 120BPM・前奏1小節(4拍)+行進2小節(4拍子・1拍目と3拍目)+ワルツ3小節(3拍子・毎拍)+ポルカ3小節(2拍子・毎拍)の27拍・13.5秒・合図19回を通してMISS 3回以内ならCLEAR。拍型の切り替えは1小節前に号鐘の二点打ち+次の拍型のランプ点滅+海図の縁の点滅で予告。MISS 4回でGAME OVER
// @mechanic: judge
// @theme: liner_bridge_helm_horn
// 世界観: 夕暮れの海を行く大型客船の操舵室で、当直の航海士が海図の画面に下りてくる合図の種類を見分け、曲がる区間では舵輪を、見通しの悪い区間では汽笛を、拍の型が変わる航海の節目ごとに使い分けて港まで船を進める
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・最大連続・押し違いの数
// スタイル: 8bit PC MONITOR
// @art-direction: water
var STYLE = { bg: ['#000000', '#1830a0'], main: ['#48d8e8', '#f8f8f8', '#38c858'], accent: ['#f8e848', '#e03838'] };

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 8bit PC MONITOR: 8色ベタ・細線・枠線のテキスト窓。中間色は市松で作る
  var K = {
    blk: STYLE.bg[0], blu: STYLE.bg[1], cya: STYLE.main[0], wht: STYLE.main[1], grn: STYLE.main[2],
    yel: STYLE.accent[0], red: STYLE.accent[1], mag: '#c048c8'
  };

  var TITLE = 'HELM & HORN';
  var BPM = 120;
  var SPB = 60 / BPM;
  var P_WIN = 0.05, G_WIN = 0.12, M_WIN = 0.2;
  var MISS_MAX = 4;
  var HALT = 0.36;

  // 区間: meter=拍子, on=合図のある拍, look=霧を抜ける拍数
  var SECTIONS = [
    { meter: 4, bars: 1, on: [], look: 2 },
    { meter: 4, bars: 2, on: [0, 2], look: 2 },
    { meter: 3, bars: 3, on: [0, 1, 2], look: 1.5 },
    { meter: 2, bars: 3, on: [0, 1], look: 1 }
  ];
  var ORDERS = [
    ['L', 'R', 'R', 'L', 'L', 'L', 'R', 'R', 'L', 'R', 'L', 'R', 'R', 'R', 'L', 'L', 'R', 'R', 'L'],
    ['R', 'L', 'L', 'R', 'L', 'R', 'R', 'L', 'L', 'R', 'R', 'L', 'R', 'L', 'R', 'R', 'L', 'R', 'L']
  ];
  var DEMO_SECTIONS = [
    { meter: 4, bars: 1, on: [0, 2], look: 2 },
    { meter: 3, bars: 1, on: [0, 1, 2], look: 1.5 }
  ];
  var DEMO_ORDER = ['L', 'R', 'L', 'R', 'L'];
  // 実演の押し方(合図ごと): 0=ぴったり、数値=ずれ(秒)、'X'=押し違い
  var DEMO_PLAY = [0, 0.02, -0.06, 'X', 0.01];

  // 伴奏(オリジナル): 行進 / ワルツ / ポルカ
  var MUSIC = {
    4: { mel: [['D5', 1], ['F#5', 1], ['A5', 1], ['F#5', 1]], bass: [['D3', 1], ['A3', 1], ['A2', 1], ['A3', 1]], wave: 'square' },
    3: { mel: [['B4', 1.5], ['A4', 0.5], ['G4', 1]], bass: [['G2', 1], ['B3', 1], ['D4', 1]], wave: 'triangle' },
    2: { mel: [['E5', 0.5], ['D5', 0.5], ['C#5', 0.5], ['A4', 0.5]], bass: [['A2', 0.5], ['E3', 0.5], ['E2', 0.5], ['E3', 0.5]], wave: 'square' }
  };
  var MEL_ALT = {
    4: [['E5', 1], ['G5', 1], ['F#5', 1], ['D5', 1]],
    3: [['C5', 1], ['B4', 1], ['D5', 1]],
    2: [['F#5', 0.5], ['E5', 0.5], ['D5', 0.5], ['R', 0.5]]
  };

  // ---- 配置 ----
  var HUD_H = Math.round(H * 0.112);
  var WIN = { x: 30, y: Math.round(H * 0.124), w: W - 60, h: 410 };
  var CH = { x: 60, y: Math.round(H * 0.355), w: W - 120, h: 720 };
  var NOW_Y = Math.round(H * 0.69);
  var PXB = 150;
  var CTRL_Y = Math.round(H * 0.865);

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var soundOn = false;
  var runs = 0;

  var demoOn, secs, bars, cues, totalBeats, songT, beatNo, barNo, countIn;
  var score, perfects, goods, misses, wrongs, chain, bestChain, ended, cleared, outro, oldBest, midShown;
  var halt, haltCue, wheelSpin, wheelHit, hornHit, hornArcs, bowSwing, bellT, switchT, navPose;

  function buildVoyage(list, order) {
    secs = list; bars = []; cues = [];
    var beat = 0, k = 0;
    for (var s = 0; s < list.length; s++) {
      for (var b = 0; b < list[s].bars; b++) {
        bars.push({ start: beat, meter: list[s].meter, sec: s, idx: bars.length });
        for (var j = 0; j < list[s].on.length; j++) {
          cues.push({ beat: beat + list[s].on[j], type: order[k % order.length], look: list[s].look, sec: s, res: '' });
          k++;
        }
        beat += list[s].meter;
      }
    }
    totalBeats = beat;
  }

  function initGame(demo) {
    demoOn = !!demo;
    buildVoyage(demo ? DEMO_SECTIONS : SECTIONS, demo ? DEMO_ORDER : ORDERS[runs % ORDERS.length]);
    songT = demo ? -1.0 : 0;
    beatNo = Math.floor(songT / SPB); barNo = -1;
    countIn = demo ? 0 : 0.8;
    score = 0; perfects = 0; goods = 0; misses = 0; wrongs = 0; chain = 0; bestChain = 0;
    ended = false; cleared = false; outro = 0; oldBest = game.best; midShown = false;
    halt = 0; haltCue = null; wheelSpin = 0; wheelHit = 0; hornHit = 0; hornArcs = 0; bowSwing = 0; bellT = 0; switchT = 0; navPose = 0;
  }

  function q(v) { return demoOn ? v * 0.4 : v; }
  function snd(f, d, o) { if (soundOn) game.audio.tone(f, d, o); }

  function barAtBeat(bt) {
    for (var i = bars.length - 1; i >= 0; i--) if (bt >= bars[i].start) return bars[i];
    return null;
  }

  // ---- 拍クロック(1本) ----
  function startBar(i) {
    var br = bars[i];
    if (!soundOn || !br) return;
    var m = MUSIC[br.meter];
    var mel = br.sec === 0 && !demoOn ? [['R', br.meter]] : (i % 2 ? MEL_ALT[br.meter] : m.mel);
    game.audio.melody(mel, { tempo: BPM, wave: m.wave, volume: q(0.035), bass: m.bass, bassWave: 'triangle', bassVolume: q(0.085) });
  }

  function tickBeat(n) {
    if (n < 0 || n >= totalBeats) return;
    var br = barAtBeat(n);
    var head = br && n === br.start;
    snd(head ? 1047 : 784, 0.03, { wave: 'square', volume: q(head ? 0.05 : 0.03) });
    // 次の小節で拍型が変わるなら、この小節の頭で号鐘の二点打ち
    if (head) {
      var nx = bars[br.idx + 1];
      if (nx && nx.meter !== br.meter) {
        switchT = br.meter * SPB;
        bellT = 0.5;
        if (soundOn) game.audio.melody([['G6', 0.25], ['R', 0.25], ['G6', 0.25]], { tempo: BPM, wave: 'triangle', volume: q(0.09) });
      }
      if (br.idx > 0 && bars[br.idx - 1].meter !== br.meter && !demoOn) {
        game.fx.popup(br.meter + '/4', W / 2, CH.y + 110, { color: K.mag, size: 72 });
      }
    }
  }

  function sail(dt) {
    songT += dt;
    while (beatNo < Math.floor(songT / SPB)) { beatNo++; tickBeat(beatNo); }
    for (var i = barNo + 1; i < bars.length; i++) {
      if (songT >= bars[i].start * SPB - 0.06) { barNo = i; startBar(i); } else break;
    }
    for (var c = 0; c < cues.length; c++) {
      var cu = cues[c];
      if (!cu.res && songT > cu.beat * SPB + M_WIN) { cu.res = 'miss'; misjudge(cu, 'none'); }
    }
    if (!demoOn && !ended && songT >= totalBeats * SPB + 0.2) closeVoyage(misses < MISS_MAX);
  }

  // ---- 判定 ----
  function press(side) {
    if (side === 'L') { wheelHit = 0.18; wheelSpin += 0.6; snd(330, 0.06, { wave: 'triangle', volume: q(0.08), slide: -80 }); }
    else { hornHit = 0.18; snd(110, 0.22, { wave: 'sawtooth', volume: q(0.07) }); }
    var best = null, bd = 9;
    for (var i = 0; i < cues.length; i++) {
      var cu = cues[i];
      if (cu.res) continue;
      var d = songT - cu.beat * SPB;
      if (Math.abs(d) <= M_WIN && Math.abs(d) < Math.abs(bd)) { best = cu; bd = d; }
    }
    if (!best) {
      chain = 0;
      game.fx.burst(side === 'L' ? W * 0.25 : W * 0.75, CTRL_Y, { color: K.blu, count: 5, speed: 160 });
      return;
    }
    if (best.type !== side) { best.res = 'miss'; wrongs++; misjudge(best, 'wrong'); return; }
    var ad = Math.abs(bd);
    if (ad > G_WIN) { best.res = 'miss'; misjudge(best, bd < 0 ? 'early' : 'late'); return; }
    chain++; bestChain = Math.max(bestChain, chain);
    var cx = side === 'L' ? W * 0.25 : W * 0.75;
    if (side === 'L') bowSwing = best.beat % 2 ? 1 : -1; else hornArcs = 0.6;
    navPose = 0.25;
    if (ad <= P_WIN) {
      best.res = 'perfect'; perfects++;
      score += 100 + chain * 8;
      game.feedback.good(cx, NOW_Y - 70, { text: 'PERFECT', color: K.yel, size: 60, count: 14, volume: soundOn ? q(0.28) : 0.001 });
    } else {
      best.res = 'good'; goods++;
      score += 55 + chain * 4;
      game.feedback.good(cx, NOW_Y - 70, { text: 'GOOD', color: K.cya, size: 52, count: 8, volume: soundOn ? q(0.22) : 0.001 });
    }
    snd(523 * Math.pow(1.06, Math.min(chain, 10)), 0.06, { wave: 'square', volume: q(0.06) });
    if (!demoOn && !midShown && chain === 8) {
      midShown = true;
      game.audio.play('se_milestone', 0.45);
      game.fx.popup('x' + chain, W / 2, NOW_Y - 220, { color: K.yel, size: 96 });
    }
  }

  function misjudge(cu, why) {
    misses++; chain = 0;
    if (halt <= 0) { halt = HALT; haltCue = cu; }
    navPose = -0.5;
    var cx = cu.type === 'L' ? W * 0.25 : W * 0.75;
    game.feedback.bad(why === 'wrong' ? W - cx : cx, NOW_Y - 40, { text: 'MISS', shake: demoOn ? 4 : 10, volume: soundOn ? q(0.45) : 0.001 });
    if (!demoOn && misses >= MISS_MAX) closeVoyage(false);
  }

  function closeVoyage(ok) {
    if (ended) return;
    ended = true; cleared = ok; outro = 1.6;
    game.audio.stopBgm();
    if (ok) {
      score += bestChain * 15 + (MISS_MAX - 1 - misses) * 50;
      game.audio.play('se_success', 0.55);
      hornArcs = 1.2;
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(120, 960), game.random(300, 600), { color: i % 2 ? K.yel : K.cya, count: 22, speed: 440 });
      if (score > oldBest && oldBest > 0) game.fx.popup('NEW RECORD', W / 2, WIN.y + 200, { color: K.yel, size: 80 });
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y, id) {
    soundOn = true;
    if (state !== S.PLAYING || ended) return;
    if (countIn > 0) { game.audio.play('se_tap', 0.2); return; }
    if (y < CH.y) { game.audio.play('se_tap', 0.1); return; }
    press(x < W / 2 ? 'L' : 'R');
  });
  game.onTap(function(x, y) {
    soundOn = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; runs++; initGame(true); demo.t = 0; return; }
  });

  // ---- 絵(細線・枠窓・市松) ----
  function box(x, y, w, h, col, fill) {
    game.draw.rect(x, y, w, h, fill || K.blk);
    game.draw.line(x, y, x + w, y, col, 3); game.draw.line(x, y + h, x + w, y + h, col, 3);
    game.draw.line(x, y, x, y + h, col, 3); game.draw.line(x + w, y, x + w, y + h, col, 3);
    game.draw.line(x + 7, y + 7, x + w - 7, y + 7, col, 1); game.draw.line(x + 7, y + h - 7, x + w - 7, y + h - 7, col, 1);
  }
  function checker(x, y, w, h, a, b, c) {
    game.draw.rect(x, y, w, h, a);
    for (var yy = 0; yy < h; yy += c) for (var xx = ((yy / c) % 2) * c; xx < w; xx += c * 2) game.draw.rect(x + xx, y + yy, c, c, b);
  }
  function txt(s, x, y, sz, col, al) { game.draw.text(s, x, y, { size: sz, color: col, bold: true, align: al || 'center', font: 'monospace' }); }

  var NAV = [
    '..wwwwwwww..', '.wwwwwwwwww.', '..kkkkkkkk..', '...ffffff...', '...fkffkf...', '...ffffff...', '....fmmf....',
    '..bbbbbbbb..', '.bbbybbybbb.', '.bbbbbbbbbb.', '.fbbbybbbbf.', '..bbbbbbbb..', '..bb....bb..', '..kk....kk..'
  ];
  function navFrame(rows) { var c = NAV.slice(); for (var r in rows) c[+r] = rows[r]; return c; }
  var NAV_POINT = navFrame({ 9: '.bbbbbbbbbbf', 10: '.fbbbybbbb..' });
  var NAV_OOPS = navFrame({ 4: '...kffffk...', 6: '....fkkf....' });
  var NAV_CHEER = navFrame({ 4: '...kffffk...', 6: '...fmmmmf...', 8: 'fbbbybbybbbf', 10: '..bbbybbbb..' });
  var NPAL = { w: K.wht, k: K.blk, f: '#f0c090', m: K.red, b: K.blu, y: K.yel };
  var SHIP = ['...w...', '..www..', '.wwwww.', '.wwcww.', '.wwwww.', '.wwcww.', '.wwwww.', '..www..'];

  function drawBridge(t) {
    box(WIN.x, WIN.y, WIN.w, WIN.h, K.cya, K.blk);
    var ix = WIN.x + 10, iy = WIN.y + 10, iw = WIN.w - 20;
    // 夕暮れの空(青と黒の市松)と海
    game.draw.gradient(iy, iy + 180, [[0, K.blk], [1, K.blu]]);
    for (var st = 0; st < 14; st++) game.draw.rect(ix + (st * 173) % iw, iy + 14 + (st * 47) % 110, 3, 3, K.wht);
    var sunX = ix + iw * 0.78 - bowSwing * 16;
    game.draw.circle(sunX, iy + 182, 70, K.red);
    game.draw.circle(sunX, iy + 182, 52, K.yel);
    checker(ix, iy + 150, iw, 30, K.blu, K.mag, 10);
    var sway = bowSwing * 40;
    var hz = iy + 190;
    game.draw.line(ix, hz, ix + iw, hz, K.wht, 2);
    checker(ix, hz + 2, iw, WIN.h - 202, K.blu, K.blk, 12);
    // 遠くの島と灯台(拍の1拍目で光る)
    var isx = 260 - sway;
    for (var s = 0; s < 6; s++) game.draw.rect(isx + s * 22 - 60, hz - 14 - s * 5 + (s > 3 ? (s - 3) * 12 : 0), 22, 14 + s * 5 - (s > 3 ? (s - 3) * 12 : 0), K.grn);
    game.draw.rect(isx + 90, hz - 70, 14, 70, K.wht);
    var br = barAtBeat(Math.floor(songT / SPB));
    var lit = br && Math.floor(songT / SPB) === br.start && (songT / SPB) % 1 < 0.4;
    if (lit) { game.draw.line(isx + 97, hz - 66, isx - 40, hz - 90, K.yel, 4); game.draw.line(isx + 97, hz - 66, isx + 240, hz - 92, K.yel, 4); }
    game.draw.circle(isx + 97, hz - 70, lit ? 12 : 6, K.yel);
    // 船首(白い細線)と旗竿
    var bx = W / 2 + sway * 0.4, by = WIN.y + WIN.h - 10;
    for (var r = 0; r < 120; r += 6) game.draw.rect(bx - r * 1.6, by - 120 + r, r * 3.2, 6, K.wht);
    game.draw.line(bx, by - 120, bx, by - 230, K.wht, 3);
    game.draw.rect(bx, by - 230, 34, 20, K.red);
    if (hornArcs > 0) {
      for (var a = 1; a <= 3; a++) {
        var rr = a * 40 + (0.6 - Math.min(0.6, hornArcs)) * 120;
        game.draw.line(bx + 30, by - 230 - rr * 0.4, bx + 30 + rr, by - 230, K.yel, 3);
        game.draw.line(bx + 30 + rr, by - 230, bx + 30, by - 230 + rr * 0.4, K.yel, 3);
      }
    }
    // 窓枠
    game.draw.line(ix + iw / 3, iy, ix + iw / 3, WIN.y + WIN.h - 10, K.cya, 6);
    game.draw.line(ix + iw * 2 / 3, iy, ix + iw * 2 / 3, WIN.y + WIN.h - 10, K.cya, 6);
    // 航海士
    var pose = NAV;
    if (ended && state !== S.ATTRACT) pose = cleared ? NAV_CHEER : NAV_OOPS;
    else if (navPose < 0) pose = NAV_OOPS;
    else if (navPose > 0) pose = NAV_POINT;
    var breathe = Math.floor(t * 1.6) % 2 * 4;
    game.draw.sprite(pose, NPAL, WIN.x + 150, WIN.y + WIN.h - 76 + breathe, 10, { anchor: 'center' });
  }

  function cueY(cu) { return NOW_Y - (cu.beat * SPB - songT) / SPB * PXB; }

  function drawChart(t) {
    var edge = switchT > 0 && Math.floor(t * 8) % 2 === 0 ? K.mag : K.grn;
    box(CH.x, CH.y, CH.w, CH.h, edge, K.blk);
    var top = CH.y + 110, bot = CH.y + CH.h - 12;
    var cx = W / 2;
    // 拍型ランプ(今の小節 / 拍型が変わる時は次の小節の型を点滅)
    var br = barAtBeat(Math.max(0, Math.floor(songT / SPB)));
    var shown = br;
    if (switchT > 0 && br && bars[br.idx + 1] && Math.floor(t * 6) % 2 === 0) shown = bars[br.idx + 1];
    if (shown) {
      var m = shown.meter;
      for (var l = 0; l < m; l++) {
        var lx = cx + (l - (m - 1) / 2) * 110;
        var on = shown === br && Math.floor(songT / SPB) - br.start === l;
        game.draw.rect(lx - (l === 0 ? 30 : 22), CH.y + 36, l === 0 ? 60 : 44, 44, on ? K.yel : (shown === br ? K.blu : K.mag));
      }
      txt(m + '/4', CH.x + 70, CH.y + 58, 40, K.cya);
    }
    // 霧の帯(この上では印の種類が見えない)
    var cur = br ? secs[br.sec] : secs[0];
    var fogY = NOW_Y - cur.look * PXB;
    checker(CH.x + 10, top, CH.w - 20, Math.max(0, fogY - top), K.blk, K.blu, 8);
    game.draw.line(CH.x + 10, fogY, CH.x + CH.w - 10, fogY, K.blu, 3);
    // 航路(中央の縦線)と拍の線
    game.draw.line(cx, top, cx, bot, K.grn, 2);
    var b0 = Math.floor(songT / SPB) - 1;
    for (var b = b0; b < b0 + 7; b++) {
      if (b < 0 || b > totalBeats) continue;
      var y = NOW_Y - (b * SPB - songT) / SPB * PXB;
      if (y < top || y > bot) continue;
      var bb = barAtBeat(b);
      var isHead = bb && b === bb.start;
      game.draw.line(CH.x + 30, y, CH.x + CH.w - 30, y, isHead ? K.cya : K.blu, isHead ? 4 : 2);
    }
    // 合図の印
    for (var i = 0; i < cues.length; i++) {
      var cu = cues[i];
      var yy = cueY(cu);
      if (yy < top - 30 || yy > bot + 30) continue;
      if (cu.res && cu.res !== 'miss' && yy > NOW_Y + 10) continue;
      var reveal = (cu.beat * SPB - songT) <= cu.look * SPB || cu.res;
      var flash = halt > 0 && haltCue === cu;
      drawMark(cu, cx, yy, reveal, flash);
    }
    // 船の印と「今」の線
    var stop = halt > 0;
    game.draw.line(CH.x + 20, NOW_Y, CH.x + CH.w - 20, NOW_Y, stop ? K.red : K.wht, 4);
    game.draw.sprite(SHIP, { w: stop ? K.red : K.wht, c: K.cya }, cx, NOW_Y + 40, 7, { anchor: 'center' });
  }

  function drawMark(cu, x, y, reveal, flash) {
    var big = flash ? 1 + (1 - halt / HALT) * 0.6 : 1;
    if (flash) game.draw.circle(x, y, 80 * big, K.wht, 0.45);
    if (!reveal) { game.draw.circle(x, y, 34, K.wht); game.draw.circle(x, y, 26, K.blu); return; }
    var done = cu.res === 'perfect' || cu.res === 'good';
    if (cu.type === 'L') {
      // 舵の区間: 小さな舵輪(下の舵輪と同じ形・色)
      var col = flash ? K.wht : (done ? K.grn : K.cya);
      game.draw.line(x - 160, y, x - 56 * big, y, col, 2);
      miniWheel(x, y, 30 * big, col, songT * 2);
    } else {
      // 汽笛の区間: 小さなラッパと音の弧(下の汽笛ボタンと同じ形・色)
      var c2 = flash ? K.wht : (done ? K.grn : K.yel);
      game.draw.line(x + 56 * big, y, x + 160, y, c2, 2);
      game.draw.rect(x - 44 * big, y - 44 * big, 88 * big, 88 * big, c2);
      game.draw.rect(x - 36 * big, y - 36 * big, 72 * big, 72 * big, K.blk);
      hornIcon(x - 6 * big, y, 0.55 * big, c2);
    }
    if (cu.res === 'miss') { game.draw.line(x - 30, y - 30, x + 30, y + 30, K.red, 6); game.draw.line(x + 30, y - 30, x - 30, y + 30, K.red, 6); }
  }

  function arc(cx, cy, r, a0, a1, col, w) {
    var n = 8, px = cx + Math.cos(a0) * r, py = cy + Math.sin(a0) * r;
    for (var i = 1; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n, nx = cx + Math.cos(a) * r, ny = cy + Math.sin(a) * r;
      game.draw.line(px, py, nx, ny, col, w); px = nx; py = ny;
    }
  }
  function miniWheel(x, y, r, col, rot) {
    for (var s = 0; s < 6; s++) {
      var a = rot + s * Math.PI / 3;
      game.draw.line(x, y, x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35, col, 5);
    }
    game.draw.circle(x, y, r, col);
    game.draw.circle(x, y, r * 0.7, K.blk);
    game.draw.circle(x, y, r * 0.3, col);
  }
  function hornIcon(x, y, sc, col) {
    // 管 + 広がる朝顔 + 音の弧
    game.draw.rect(x - 60 * sc, y - 10 * sc, 40 * sc, 20 * sc, col);
    for (var i = 0; i < 6; i++) {
      var hh = (12 + i * 7) * sc;
      game.draw.rect(x - 22 * sc + i * 6 * sc, y - hh, 7 * sc, hh * 2, col);
    }
    for (var k = 0; k < 3; k++) arc(x + 22 * sc, y, (26 + k * 22) * sc, -0.7, 0.7, col, Math.max(3, 7 * sc));
  }

  function drawControls(t) {
    var ty = CTRL_Y;
    // 押し違いの時は正しい側を点滅
    var hint = halt > 0 && haltCue && Math.floor(t * 12) % 2 === 0 ? haltCue.type : '';
    box(24, CH.y + CH.h + 16, W / 2 - 36, H - CH.y - CH.h - 40, hint === 'L' ? K.wht : K.cya, hint === 'L' ? K.blu : K.blk);
    box(W / 2 + 12, CH.y + CH.h + 16, W / 2 - 36, H - CH.y - CH.h - 40, hint === 'R' ? K.wht : K.yel, hint === 'R' ? K.blu : K.blk);
    // 舵輪
    var wx = W * 0.25, rot = wheelSpin + bowSwing * 0.3;
    var rw = 150 - (wheelHit > 0 ? 10 : 0);
    game.draw.circle(wx, ty, rw + 8, K.cya);
    game.draw.circle(wx, ty, rw - 8, K.blk);
    for (var s = 0; s < 8; s++) {
      var a = rot + s * Math.PI / 4;
      game.draw.line(wx, ty, wx + Math.cos(a) * (rw + 34), ty + Math.sin(a) * (rw + 34), K.cya, 8);
      game.draw.circle(wx + Math.cos(a) * (rw + 36), ty + Math.sin(a) * (rw + 36), 12, K.wht);
    }
    game.draw.circle(wx, ty, 34, wheelHit > 0 ? K.wht : K.blu);
    // 汽笛ボタン
    var hx = W * 0.75, hr = 140 - (hornHit > 0 ? 14 : 0);
    checker(hx - 170, ty - 170, 340, 340, K.blk, K.blu, 10);
    game.draw.circle(hx, ty, hr + 14, K.wht);
    game.draw.circle(hx, ty, hr, hornHit > 0 ? K.wht : K.yel);
    hornIcon(hx - 30, ty, 1.35, K.blk);
  }

  function drawHud() {
    box(16, 14, W - 32, HUD_H, K.cya, K.blk);
    txt('SCORE ' + score, 54, 72, 46, K.wht, 'left');
    txt('BEST ' + oldBest, 54, 140, 32, K.yel, 'left');
    for (var m = 0; m < MISS_MAX; m++) game.draw.rect(W - 110 - m * 64, 52, 44, 40, m < misses ? K.red : K.blu);
    if (chain >= 3) txt('x' + chain, W - 60, 140, 46, K.yel, 'right');
    var p = Math.max(0, Math.min(1, songT / (totalBeats * SPB)));
    game.draw.rect(54, 180, (W - 108) * p, 10, K.grn);
  }

  function drawWorld(t) {
    game.draw.gradient(0, H, [[0, K.blk], [1, K.blu]]);
    drawBridge(t);
    drawChart(t);
    drawControls(t);
  }

  function age(dt) {
    if (halt > 0) halt -= dt;
    if (wheelHit > 0) wheelHit -= dt;
    if (hornHit > 0) hornHit -= dt;
    if (hornArcs > 0) hornArcs -= dt;
    if (bellT > 0) bellT -= dt;
    if (switchT > 0) switchT -= dt;
    if (navPose > 0) navPose = Math.max(0, navPose - dt); else if (navPose < 0) navPose = Math.min(0, navPose + dt);
    bowSwing *= Math.max(0, 1 - dt * 2.5);
  }

  function scan() { for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, K.blk, 0.15); }

  // ---- ATTRACT: 実ロジックで 舵→汽笛→舵(早め)→押し違いでMISS→汽笛 と拍型の切り替え ----
  var demo = { t: 0, n: 0, hx: W * 0.5, hy: CTRL_Y, down: 0 };
  var DEMO_LEN = 1.0 + 7 * SPB + 0.9;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.n = 0; }
    sail(dt);
    if (demo.n < cues.length) {
      var cu = cues[demo.n];
      var act = DEMO_PLAY[demo.n % DEMO_PLAY.length];
      var off = act === 'X' ? 0 : act;
      var side = act === 'X' ? (cu.type === 'L' ? 'R' : 'L') : cu.type;
      var tx = side === 'L' ? W * 0.25 : W * 0.75;
      demo.hx += (tx - demo.hx) * Math.min(1, dt * 9);
      demo.hy += (CTRL_Y - 20 - demo.hy) * Math.min(1, dt * 9);
      if (songT >= cu.beat * SPB + off) {
        if (!cu.res) press(side);
        demo.n++; demo.down = 0.14;
      }
    }
    if (demo.down > 0) demo.down -= dt;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    age(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawWorld(t);
      game.draw.hand(demo.hx, demo.hy, { press: demo.down > 0, scale: 15 });
      box(16, 14, W - 32, HUD_H, K.cya, K.blk);
      var bob = Math.sin(t * 2) * 5;
      txt(TITLE, W / 2 + 4, 86 + bob + 4, 84, K.blu);
      txt(TITLE, W / 2, 86 + bob, 84, K.cya);
      txt('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 172, 34, K.yel);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, WIN.y + 60, 46, K.yel);
      else txt('TAP TO START', W / 2, WIN.y + 60, 42, K.wht);
      scan();
      return;
    }

    if (state === S.RESULT) {
      drawWorld(t);
      box(80, WIN.y + 20, W - 160, 600, cleared ? K.yel : K.red, K.blk);
      txt(cleared ? 'CLEAR' : 'GAME OVER', W / 2, WIN.y + 110, 92, cleared ? K.grn : K.red);
      txt('SCORE ' + score, W / 2, WIN.y + 210, 56, K.wht);
      txt('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, WIN.y + 285, 32, K.cya);
      txt((perfects + goods) + ' / ' + cues.length, W / 2, WIN.y + 350, 44, K.wht);
      if (cleared && score > oldBest) txt('NEW RECORD', W / 2, WIN.y + 425, 56, K.yel);
      else txt('BEST ' + Math.max(oldBest, cleared ? score : 0), W / 2, WIN.y + 425, 40, K.yel);
      if (!cleared) {
        var left = 0;
        for (var i = 0; i < cues.length; i++) if (!cues[i].res) left++;
        txt('あと' + Math.max(1, left) + '回', W / 2, WIN.y + 500, 54, K.red);
      }
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, WIN.y + 570, 36, K.wht);
      scan();
      return;
    }

    // ---- PLAYING ----
    if (ended) {
      outro -= dt;
      if (outro <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, wrong: wrongs, maxChain: bestChain };
        if (cleared) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (countIn > 0) {
      countIn -= dt;
      if (countIn <= 0) { game.audio.play('se_tap', 0.4); beatNo = -1; }
    } else {
      sail(dt);
    }

    drawWorld(t);
    drawHud();
    if (countIn > 0) {
      var rt = countIn > 0.35 ? 'READY?' : 'GO!';
      txt(rt, W / 2 + 4, CH.y + 300 + 4, 110, K.blu);
      txt(rt, W / 2, CH.y + 300, 110, K.yel);
    }
    if (ended && cleared) txt('FINISH', W / 2, CH.y + 300, 100, K.yel);
    scan();
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
