// J-GC4-0045v2-greenhouse-care-cards.js
// 温室の世話札 — 上の棚の「元気のない鉢」札と下の壁の「手入れ道具」札を1枚ずつめくり、合う組を覚えて揃える。ときどき差す朝日が伏せ札を一瞬だけ透かす
// 操作: 上の鉢札と下の道具札を1枚ずつタップしてめくる(片方をめくるともう片方の段だけが光る)。症状と道具が合えば鉢が元気になる。1枚めくるごとにじょうろの水を1滴使う。朝日の帯が通ると伏せ札が透けて見える(社内メモ。画面には出さない)
// 終わり: 6組すべて揃えればCLEAR。水が尽きる/時間切れでGAME OVER
// @mechanic: pair_match
// @theme: university_greenhouse_care_cards
// 世界観: 雨上がりの朝の大学の温室で、植物学科の院生が、しおれた鉢・葉先の枯れた鉢・虫食いの鉢などの伏せ札と、じょうろ・霧吹き・虫取りピンセットなどの伏せ札を1枚ずつめくり、どの鉢にどの道具が要るかの対を覚えて世話の段取りを組んでいく
// 残るもの: 正誤(CLEAR/GAME OVER) + 揃えた組数・残った水・連続で揃えた最大数
// スタイル: TOON SHADE
// @art-direction: foliage

(function (game) {
  var STYLE = { bg: ['#bfe8ff', '#eaf7ff'], main: ['#1c1c24', '#6cc24a', '#e07a4a'], accent: ['#ffd23a', '#4aa8e0'] };
  var W = game.canvas.width;
  var H = game.canvas.height;
  var INK = STYLE.main[0], LEAF = STYLE.main[1], CLAY = STYLE.main[2];
  var SUN = STYLE.accent[0], WATER_C = STYLE.accent[1];
  var PAPER = '#fffaf0', SHADE = '#e6dcc4', RED = '#e8445a', SLATE = '#5d7a99', SLATE_D = '#455d78', CLAY_D = '#b85a32';

  var GAME_TITLE = 'GREENHOUSE CARE';
  var TIME_LIMIT = 20;
  var NEEDED = 6;
  var WATER = 24;            // 完全記憶なら最悪でも22枚で揃う
  var READY_T = 0.8;
  var HIT_T = 0.3;
  var SHOW_T = 0.45;
  var MATCH_T = 0.3;
  var BEAM_EVERY = 4.5;
  var BEAM_DUR = 1.3;
  var CW = 270, CH = 214;
  var COLS = [200, 540, 880];
  var ROWS = [[420, 664], [962, 1206]];   // [上=鉢の段, 下=道具の段]
  var CAN = { x: 420, y: 1600 };
  var STUDENT = { x: 165, y: 1610 };

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;

  // ── ドット絵(黒の輪郭を先に描き、明暗2色で塗る) ──
  var POT = ['..KKKKKKKKKK..', '..KooooooOOK..', '...KoooooOK...', '...KoooooOK...', '...KKKKKKKK...'];
  var PLANTS = [
    // 0 しおれ
    ['..............', '...KKKKK......', '..KgggGGK.....', '.KgKKKKKgK....', '.KgK...KgK....', '.KGK...KgK....', '.KGK...KgK....', '..K....KgK....', '.......KGK....'].concat(POT),
    // 1 葉先の枯れ
    ['......bb......', '.....KggK.....', '.bb..KgGK..bb.', '.KgK.KgGK.KgK.', '..KgKKgGKKgK..', '...KggGGggK...', '....KKgGKK....', '.....KgGK.....', '.....KgGK.....'].concat(POT),
    // 2 虫食い
    ['......KK......', '.....KgGK.....', '.KK..Kg.K..KK.', '.Kg.KKgGK.KgK.', '..KgKKgGKKgK..', '...KggGGggK...', '....KKgGKKcc..', '.....KgGKcec..', '.....KgGK.....'].concat(POT),
    // 3 倒れかけの茎
    ['..........KKK.', '.........KrrrK', '........KgKrK.', '.......KgK.K..', '......KgK.....', '.....KgK......', '....KgK.......', '....KgK.......', '.....KgK......'].concat(POT),
    // 4 色の抜けた葉
    ['......KK......', '.....KyYK.....', '.KK..KyYK..KK.', '.KyK.KyYK.KyK.', '..KyKKyYKKyK..', '...KyyYYyyK...', '....KKyYKK....', '.....KgGK.....', '.....KgGK.....'].concat(POT),
    // 5 根づまり(鉢底から根)
    ['..............', '....KK..KK....', '...KgGKKgGK...', '..KggGKKgGGK..', '..KgGGKKggGK..', '...KKgGgGKK...', '.....KgGK.....', '.....KgGK.....', '.....KgGK.....',
     '..KKKKKKKKKK..', '..KooooooOOK..', '...KoooooOK...', '...KoooooOK...', '..bKKbKKKbKb..', '..b..b...b.b..'],
  ];
  var PLANT_PAL = { K: INK, g: '#8ed65a', G: '#4f9a34', o: CLAY, O: CLAY_D, b: '#a8642a', c: '#f0a030', e: INK, r: RED, y: '#f2e07a', Y: '#c8b440' };
  var TOOLS = [
    // 0 じょうろ
    ['..............', '....KKKKK.....', '...K.....K....', '..KKKKKKKKK..K', '..KuuuuuuUK.KK', '..KuuuuuuUKKuK', '..KuuuuuuUKuK.', '..KuuuuuuUuK..', '..KuuuuuuUK...', '..KUUUUUUUK...', '..KKKKKKKKK...'],
    // 1 霧吹き
    ['w.w...........', '.w.w.KKKKK....', 'w.w.KKmmmK....', '.....KKKKKK...', '.......KmK.K..', '......KmmMK.K.', '.....KmmmmMK..', '.....KmmmmMK..', '.....KmmmmMK..', '.....KmmmmMK..', '.....KMMMMMK..', '.....KKKKKKK..'],
    // 2 虫取りピンセット
    ['.....KKKK.....', '.....KssK.....', '....KsKKsK....', '....KsKKsK....', '...KsK..KsK...', '...KsK..KsK...', '..KsK....KsK..', '..KsK....KsK..', '..KsK....KsK..', '...KK.cc.KK...', '......ce......'],
    // 3 支柱とひも
    ['......KK......', '.....KnNK.....', '.....KnNK.....', '...wwKnNKww...', '..w..KnNK..w..', '...wwKnNKww...', '.....KnNK.....', '.....KnNK.....', '.....KnNK.....', '.....KnNK.....', '......KK......'],
    // 4 肥料の袋
    ['...KKKKKKKK...', '...KfKfKfKK...', '..KffffffFFK..', '..KffgffffFK..', '..KfggGfffFK..', '..KffgGfffFK..', '..KfffffffFK..', '..KFFFFFFFFK..', '..KKKKKKKKKK..', '.p..p...p.p...'],
    // 5 移植ごて
    ['......KK......', '.....KnNK.....', '.....KnNK.....', '.....KnNK.....', '......KK......', '....KKKKKK....', '...KssssSSK...', '...KssssSSK...', '...KssssSSK...', '....KsssSK....', '.....KsSK.....', '......KK......'],
  ];
  var TOOL_PAL = { K: INK, u: '#7cc8f0', U: '#3a88c0', w: '#ffffff', m: '#9ee6d2', M: '#4fb39a', s: '#e4e8ee', S: '#98a2b0', c: '#f0a030', e: INK, n: '#e8c870', N: '#b08a3a', f: '#f6ecd0', F: '#cbb98a', g: '#8ed65a', G: '#4f9a34', p: '#7a5a3a' };
  var HAPPY = ['....KK..KK....', '...KggKKggK...', '..KggGKKGggK..', '...KKgggGKK...', '....KgKgKGK...', '....KggggGK...', '.....KKgKK....', '......KgK.....'].concat(POT);
  var STUDENT_A = [
    '...HHHHHH...', '..HHHHHHHH..', '..HsssssssH.', '..sGGsGGss..', '..ssssssss..', '..sssKKsss..', '...ssssss...',
    '.wwwwwwwwww.', 'wwwwbwwbwwww', 'swwwbwwbwwws', 's.wwbbbbww.s', '..wwwwwwww..', '..wwwwwwww..', '..LL....LL..', '..KK....KK..',
  ];
  var STUDENT_B = STUDENT_A.slice(0, 7).concat(['swwwwwwwwwws', 'swwwbwwbwwws', '.wwwbwwbwww.', '..wwbbbbww..', '..wwwwwwww..', '..wwwwwwww..', '..LL....LL..', '..KK....KK..']);
  var STUDENT_PAL = { H: '#3a2a20', s: '#f6caa0', G: INK, K: INK, w: '#ffffff', b: WATER_C, L: '#55607a' };

  function blackPal(pal) {
    var o = {};
    for (var k in pal) o[k] = INK;
    return o;
  }
  var STUDENT_INK = blackPal(STUDENT_PAL);

  // ── 状態 ──
  var cards, open, hitT, showT, matchT, water, pairs, combo, bestCombo, timeLeft, readyT, flips;
  var beam, nextBeam, beamCount, ended, endWait, endHit, endCause, won, score, mood, tense, milestoneDone, bestAtStart, doneList, flyers, cheerT;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(game.random(0, i + 0.999));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function initGame(fixed) {
    var pk = [0, 1, 2, 3, 4, 5], tk = [3, 5, 0, 1, 4, 2];
    if (!fixed) { shuffle(pk); shuffle(tk); }
    cards = [];
    for (var z = 0; z < 2; z++) {
      for (var s = 0; s < 6; s++) {
        cards.push({ zone: z, k: z ? tk[s] : pk[s], x: COLS[s % 3], y: ROWS[z][Math.floor(s / 3)], up: false, done: false, flipT: 0, ph: s * 0.9 + z * 2 });
      }
    }
    open = []; hitT = 0; showT = 0; matchT = 0;
    water = WATER; pairs = 0; combo = 0; bestCombo = 0; timeLeft = TIME_LIMIT; readyT = READY_T; flips = 0;
    beam = null; nextBeam = 1.0; beamCount = 0;
    ended = false; endWait = 0; endHit = 0; endCause = ''; won = false; score = 0; mood = 0; tense = false;
    milestoneDone = false; bestAtStart = game.best || 0; doneList = []; flyers = []; cheerT = 0;
  }

  function cardAt(x, y) {
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.done) continue;
      if (Math.abs(x - c.x) < CW / 2 + 10 && Math.abs(y - c.y) < CH / 2 + 10) return i;
    }
    return -1;
  }
  function lockedZone() { return open.length === 1 ? cards[open[0]].zone : -1; }
  function busy() { return hitT > 0 || showT > 0 || matchT > 0 || readyT > 0 || ended; }

  // ── 朝日の帯: 通り過ぎる間だけ伏せ札が透ける(組がそろうほど細く・速く) ──
  function beamWidth() { return Math.max(90, 230 - pairs * 28); }
  function beamX(y) {
    if (!beam) return -9999;
    var k = beam.t / beam.dur;
    var span = W + beamWidth() * 2 + 300;
    var x = -beamWidth() - 150 + span * k;
    if (beam.dir < 0) x = W - x;
    return x + (y - 300) * 0.22 * beam.dir;
  }
  function inBeam(c) { return beam && Math.abs(c.x - beamX(c.y)) < beamWidth() / 2; }
  function startBeam(demo) {
    beamCount++;
    beam = { t: 0, dur: Math.max(0.9, BEAM_DUR - pairs * 0.06), dir: beamCount % 2 ? 1 : -1 };
    if (!demo) game.audio.tone('E6', 0.12, { wave: 'triangle', volume: 0.05, slide: 300 });
  }

  function flip(i, demo) {
    if (busy() || i < 0) return false;
    var c = cards[i];
    if (c.done || c.up || open.length >= 2 || water <= 0) return false;
    if (c.zone === lockedZone()) return false;   // 同じ段の2枚目はめくれない
    c.up = true;
    c.flipT = 0.18;
    open.push(i);
    flips++;
    water--;
    if (!demo) {
      game.audio.play('se_tap', 0.35);
      game.audio.tone(water <= 4 ? 330 : 990, 0.05, { wave: 'triangle', volume: 0.05 });
    }
    if (open.length === 2) {
      var a = cards[open[0]], b = cards[open[1]];
      if (a.k === b.k) matchT = MATCH_T;
      else hitT = HIT_T;   // hit-stop
    }
    return true;
  }

  function onMatched(demo) {
    var a = cards[open[0]], b = cards[open[1]];
    var plant = a.zone === 0 ? a : b;
    a.done = true; b.done = true;
    flyers.push({ k: plant.k, x0: plant.x, y0: plant.y, t: 0, slot: pairs });
    var tool = a.zone === 1 ? a : b;
    flyers.push({ tool: true, k: tool.k, x0: tool.x, y0: tool.y, t: 0, slot: pairs });
    pairs++;
    combo++;
    bestCombo = Math.max(bestCombo, combo);
    var pts = 120 * combo;
    score += pts;
    mood = 1;
    open = [];
    game.feedback.good((a.x + b.x) / 2, (a.y + b.y) / 2, { text: combo > 1 ? 'x' + combo : 'GOOD', color: LEAF, count: 20, volume: demo ? 0 : undefined });
    game.fx.popup('+' + pts, (a.x + b.x) / 2, (a.y + b.y) / 2 - 90, { color: SUN, size: 50 });
    if (!demo) game.audio.play('se_coin', 0.35);
    if (!demo && pairs === 3 && !milestoneDone) {
      milestoneDone = true;
      game.fx.popup('3 / ' + NEEDED, W / 2, H * 0.27, { color: WATER_C, size: 74 });
      game.audio.play('se_milestone', 0.5);
    }
    if (pairs >= NEEDED && !demo) {
      ended = true; won = true; endWait = 1.6;
      score += water * 15 + Math.round(timeLeft * 10);
      game.audio.stopBgm();
      game.audio.play('se_success', 0.6);
      game.fx.burst(W / 2, H * 0.4, { color: SUN, count: 40, speed: 600 });
    }
  }

  function afterHit(demo) {
    var a = cards[open[0]], b = cards[open[1]];
    combo = 0;
    mood = -1;
    game.feedback.bad((a.x + b.x) / 2, (a.y + b.y) / 2, { text: 'MISS', volume: demo ? 0 : undefined, shake: 8, flashColor: '#ffffff' });
    showT = SHOW_T;
  }

  function closeBoth() {
    for (var q = 0; q < open.length; q++) { cards[open[q]].up = false; cards[open[q]].flipT = 0.18; }
    open = [];
  }

  function failEnd(cause) {
    if (ended) return;
    ended = true; won = false; endCause = cause;
    endHit = 0.5; endWait = 1.5;
    closeBoth();
    game.feedback.bad(cause === 'water' ? CAN.x : W / 2, cause === 'water' ? CAN.y - 60 : 180, { text: cause === 'water' ? 'MISS' : 'TIME UP' });
    game.audio.stopBgm();
    game.audio.play('se_failure', 0.6);
    mood = -2;
  }

  function step(dt, demo) {
    for (var i = 0; i < cards.length; i++) if (cards[i].flipT > 0) cards[i].flipT = Math.max(0, cards[i].flipT - dt);
    for (var f = flyers.length - 1; f >= 0; f--) {
      flyers[f].t += dt * 1.8;
      if (flyers[f].t >= 1) {
        if (!flyers[f].tool) doneList.push(flyers[f].k);
        flyers.splice(f, 1);
      }
    }
    mood = mood > 0 ? Math.max(0, mood - dt) : Math.min(0, mood + dt);
    if (ended) {
      if (endHit > 0) endHit -= dt;
      return;
    }
    if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0 && !demo) game.audio.play('se_jump', 0.35);
      return;
    }
    if (hitT > 0) {
      hitT -= dt;
      if (hitT <= 0) afterHit(demo);
      return;
    }
    if (!demo) {
      timeLeft -= dt;
      if (!tense && timeLeft < 5) { tense = true; startBgm(176); }
      if (timeLeft <= 0) { timeLeft = 0; failEnd('time'); return; }
    }
    if (beam) {
      beam.t += dt;
      if (beam.t >= beam.dur) beam = null;
    } else if (!demo) {
      nextBeam -= dt;
      if (nextBeam <= 0) { nextBeam = BEAM_EVERY + pairs * 0.4; startBeam(demo); }
    }
    if (matchT > 0) {
      matchT -= dt;
      if (matchT <= 0) onMatched(demo);
      return;
    }
    if (showT > 0) {
      showT -= dt;
      if (showT <= 0) closeBoth();
      return;
    }
    if (!demo && water <= 0 && pairs < NEEDED) failEnd('water');
  }

  // ── 描画 ──
  function txt(s, x, y, size, color, align) {
    game.draw.text(s, x + 4, y + 4, { size: size, color: INK, bold: true, align: align || 'center' });
    game.draw.text(s, x, y, { size: size, color: color, bold: true, align: align || 'center' });
  }
  function toonBox(cx, cy, w, h, light, dark, line) {
    var lw = line || 7;
    game.draw.rect(cx - w / 2 - lw, cy - h / 2 - lw, w + lw * 2, h + lw * 2, INK);
    game.draw.rect(cx - w / 2, cy - h / 2, w, h, light);
    game.draw.rect(cx - w / 2, cy + h / 2 - h * 0.3, w, h * 0.3, dark);
  }
  function toonSprite(art, pal, x, y, px, alpha) {
    var ink = blackPal(pal);
    var o = px * 0.45;
    game.draw.sprite(art, ink, x - o, y, px, { anchor: 'center', alpha: alpha });
    game.draw.sprite(art, ink, x + o, y, px, { anchor: 'center', alpha: alpha });
    game.draw.sprite(art, ink, x, y - o, px, { anchor: 'center', alpha: alpha });
    game.draw.sprite(art, ink, x, y + o, px, { anchor: 'center', alpha: alpha });
    game.draw.sprite(art, pal, x, y, px, { anchor: 'center', alpha: alpha });
  }

  function drawBg() {
    var t = game.time.elapsed;
    game.draw.gradient(0, H, [[0, STYLE.bg[0]], [0.5, STYLE.bg[1]], [1, '#d8f0d0']]);
    // 温室の骨組みとガラスを伝う雨だれ
    for (var gx = 0; gx <= W; gx += 270) {
      game.draw.rect(gx - 9, 230, 18, 1170, INK);
      game.draw.rect(gx - 4, 230, 8, 1170, '#ffffff');
    }
    game.draw.rect(0, 284, W, 12, INK);
    game.draw.rect(0, 287, W, 6, '#ffffff');
    for (var d = 0; d < 9; d++) {
      var dx = 60 + d * 118 + (d % 3) * 17;
      var dy = 300 + ((t * (40 + d * 7) + d * 260) % 1100);
      game.draw.circle(dx, dy, 9, INK, 0.35);
      game.draw.circle(dx, dy, 6, '#ffffff', 0.8);
    }
    // 棚(鉢の段)と道具の壁
    game.draw.rect(30, 300, W - 60, 500, '#ffffff', 0.25);
    game.draw.rect(20, 792, W - 40, 26, INK);
    game.draw.rect(26, 796, W - 52, 12, '#c89a5a');
    game.draw.rect(26, 808, W - 52, 6, '#9a6e3a');
    game.draw.rect(30, 838, W - 60, 494, SLATE_D);
    game.draw.rect(30, 838, W - 60, 494, SLATE, 0.6);
    for (var hy = 870; hy < 1320; hy += 56) for (var hx = 60; hx < W - 40; hx += 56) game.draw.circle(hx, hy, 5, INK, 0.35);
    // 足元
    game.draw.rect(0, 1380, W, H - 1380, '#7aa85a');
    game.draw.rect(0, 1380, W, 12, INK);
    game.draw.rect(0, 1392, W, 30, '#5a8a40');
  }

  function drawBeam() {
    if (!beam) return;
    var w = beamWidth();
    for (var y = 300; y < 1340; y += 40) {
      var x = beamX(y + 20);
      game.draw.rect(x - w / 2 - 30, y, w + 60, 40, SUN, 0.12);
      game.draw.rect(x - w / 2, y, w, 40, '#fff6c0', 0.32);
    }
  }

  function drawCard(i) {
    var c = cards[i];
    if (c.done) return;
    var t = game.time.elapsed;
    var inOpen = open.indexOf(i) >= 0;
    var flash = hitT > 0 && inOpen;
    var glow = matchT > 0 && inOpen;
    var sc = flash ? 1.1 : (c.flipT > 0 ? 1 - Math.sin(c.flipT / 0.18 * Math.PI) * 0.12 : 1);
    var bob = c.up ? 0 : Math.sin(t * 2.2 + c.ph) * 3;
    var w = CW * sc, h = CH * sc;
    var y = c.y + bob;
    if (c.up) {
      toonBox(c.x, y, w, h, PAPER, SHADE);
      if (c.zone === 0) toonSprite(PLANTS[c.k], PLANT_PAL, c.x, y, 11 * sc);
      else toonSprite(TOOLS[c.k], TOOL_PAL, c.x, y, 12 * sc);
    } else {
      if (c.zone === 0) {
        toonBox(c.x, y, w, h, CLAY, CLAY_D);
        game.draw.circle(c.x, y - 10, 46, INK);
        game.draw.circle(c.x, y - 10, 38, '#f4a070');
        game.draw.circle(c.x - 12, y - 22, 14, '#ffffff', 0.6);
      } else {
        toonBox(c.x, y, w, h, '#7d9cbd', SLATE_D);
        for (var r = 0; r < 3; r++) for (var q = 0; q < 4; q++) game.draw.circle(c.x - 75 + q * 50, y - 60 + r * 50, 7, INK, 0.7);
      }
      if (inBeam(c)) {
        game.draw.rect(c.x - w / 2, y - h / 2, w, h, '#fff6c0', 0.55);
        if (c.zone === 0) game.draw.sprite(PLANTS[c.k], PLANT_PAL, c.x, y, 11, { anchor: 'center', alpha: 0.8 });
        else game.draw.sprite(TOOLS[c.k], TOOL_PAL, c.x, y, 12, { anchor: 'center', alpha: 0.8 });
      }
    }
    if (flash) game.draw.rect(c.x - w / 2, y - h / 2, w, h, '#ffffff', Math.floor(t * 24) % 2 ? 0.75 : 0.3);
    if (glow) {
      game.draw.rect(c.x - w / 2 - 16, y - h / 2 - 16, w + 32, 9, SUN);
      game.draw.rect(c.x - w / 2 - 16, y + h / 2 + 7, w + 32, 9, SUN);
    }
  }

  function drawZoneCue() {
    if (ended || readyT > 0) return;
    var t = game.time.elapsed;
    var lz = lockedZone();
    if (lz < 0) return;
    var dimY = lz === 0 ? 300 : 838, dimH = lz === 0 ? 492 : 494;
    game.draw.rect(30, dimY, W - 60, dimH, INK, 0.28);
    var on = lz === 0 ? 838 : 300, onH = lz === 0 ? 494 : 492;
    var a = 0.35 + 0.35 * Math.sin(t * 9);
    game.draw.rect(22, on - 8, W - 44, 10, '#ffffff', a);
    game.draw.rect(22, on + onH - 2, W - 44, 10, '#ffffff', a);
  }

  function drawFlyers() {
    for (var f = 0; f < flyers.length; f++) {
      var F = flyers[f];
      var tx = 610 + F.slot * 76, ty = 1640;
      var k = F.t;
      var x = F.x0 + (tx - F.x0) * k, y = F.y0 + (ty - F.y0) * k - Math.sin(k * Math.PI) * 200;
      if (F.tool) game.draw.sprite(TOOLS[F.k], TOOL_PAL, x, y, 8 * (1 - k * 0.6), { anchor: 'center', alpha: 1 - k });
      else toonSprite(HAPPY, PLANT_PAL, x, y, 11 - k * 6.5);
    }
  }

  function drawFloor() {
    var t = game.time.elapsed;
    // 院生
    var art = mood > 0 ? STUDENT_B : STUDENT_A;
    var hop = mood > 0 ? -Math.abs(Math.sin(t * 11)) * 26 : Math.sin(t * 2.4) * 3;
    var sx = STUDENT.x + (mood < 0 ? Math.sin(t * 40) * 6 : 0), sy = STUDENT.y + hop;
    game.draw.circle(STUDENT.x, STUDENT.y + 92, 60, INK, 0.2);
    var o = 4;
    game.draw.sprite(art, STUDENT_INK, sx - o, sy, 10, { anchor: 'center' });
    game.draw.sprite(art, STUDENT_INK, sx + o, sy, 10, { anchor: 'center' });
    game.draw.sprite(art, STUDENT_INK, sx, sy - o, 10, { anchor: 'center' });
    game.draw.sprite(art, STUDENT_INK, sx, sy + o, 10, { anchor: 'center' });
    game.draw.sprite(art, STUDENT_PAL, sx, sy, 10, { anchor: 'center' });
    if (mood < 0) { game.draw.circle(sx + 62, sy - 50, 12, INK); game.draw.circle(sx + 62, sy - 50, 8, '#9ee0ff'); }
    // じょうろの水(めくれる残り枚数)
    var low = water <= 4 && !ended;
    var blink = low && Math.floor(t * 6) % 2 === 0;
    var flashCan = ended && endCause === 'water' && endHit > 0;
    var cs = flashCan ? 1.15 : 1;
    toonBox(CAN.x, CAN.y, 150 * cs, 150 * cs, blink ? '#ffd0d6' : '#e8f4ff', blink ? '#f08a98' : '#b8d8f0');
    var lvl = Math.max(0, water / WATER);
    game.draw.rect(CAN.x - 64, CAN.y + 66 - 132 * lvl, 128, 132 * lvl, WATER_C, 0.85);
    game.draw.rect(CAN.x + 82, CAN.y - 70, 60, 14, INK);
    game.draw.rect(CAN.x + 128, CAN.y - 92, 14, 36, INK);
    if (flashCan) game.draw.rect(CAN.x - 90, CAN.y - 90, 180, 180, '#ffffff', 0.6);
    txt(String(water), CAN.x, CAN.y + 150, 56, low ? RED : WATER_C);
    // 世話が済んだ鉢の棚
    game.draw.rect(560, 1700, 480, 18, INK);
    game.draw.rect(566, 1703, 468, 8, '#c89a5a');
    for (var s = 0; s < NEEDED; s++) {
      var px = 610 + s * 76;
      if (s < doneList.length) toonSprite(HAPPY, PLANT_PAL, px, 1640 + Math.sin(t * 4 + s) * 4, 4.4);
      else game.draw.circle(px, 1676, 18, INK, 0.25);
    }
  }

  function drawHud() {
    var t = game.time.elapsed;
    game.draw.rect(0, 0, W, 228, '#ffffff', 0.55);
    game.draw.rect(0, 224, W, 8, INK);
    txt(pairs + ' / ' + NEEDED, 60, 112, 64, LEAF, 'left');
    txt('SCORE ' + score, W - 60, 104, 38, INK, 'right');
    // 太陽の時計: 弧に沿って昇り、尽きると赤くなる
    var k = 1 - Math.max(0, timeLeft / TIME_LIMIT);
    game.draw.rect(60, 176, W - 120, 18, INK);
    game.draw.rect(64, 180, (W - 128) * (1 - k), 10, timeLeft < 5 ? RED : SUN);
    var sx = 80 + (W - 160) * k, sy = 185 - Math.sin(k * Math.PI) * 40;
    var hot = timeLeft < 5 && Math.floor(t * 6) % 2 === 0;
    game.draw.circle(sx, sy, 30, INK);
    game.draw.circle(sx, sy, 24, hot ? RED : SUN);
    game.draw.circle(sx - 7, sy - 7, 8, '#fff6c0');
  }

  function drawScene() {
    drawBg();
    drawBeam();
    for (var i = 0; i < cards.length; i++) drawCard(i);
    drawZoneCue();
    drawFloor();
    drawFlyers();
  }

  // ── ATTRACT ゴースト実演(時刻表): はずれ → 朝日の帯で透ける → 覚えた組を揃える ──
  var demo = { t: 0, cyc: 0, idx: 0, gx: W / 2, gy: 1300, press: 0 };
  var DEMO = [
    { at: 0.5, card: 0 },
    { at: 1.1, card: 6 },
    { at: 2.0, beam: true },
    { at: 3.6, card: 0 },
    { at: 4.2, card: 8 },
    { at: 5.6, reset: true },
  ];
  function stepDemo(dt) {
    demo.t += dt;
    demo.cyc += dt;
    if (demo.t <= dt || demo.idx >= DEMO.length) {
      initGame(true);
      readyT = 0;
      demo.cyc = 0;
      demo.idx = 0;
    }
    step(dt, true);
    var ev = DEMO[demo.idx];
    var aim = null;
    for (var n = demo.idx; n < DEMO.length; n++) if (DEMO[n].card !== undefined) { aim = cards[DEMO[n].card]; break; }
    var tx = aim ? aim.x + 20 : STUDENT.x + 160, ty = aim ? aim.y + 30 : STUDENT.y - 120;
    demo.gx += (tx - demo.gx) * Math.min(1, dt * 7);
    demo.gy += (ty - demo.gy) * Math.min(1, dt * 7);
    if (demo.press > 0) demo.press -= dt;
    if (ev && demo.cyc >= ev.at) {
      if (ev.card !== undefined) { flip(ev.card, true); demo.press = 0.2; }
      if (ev.beam) startBeam(true);
      if (ev.reset) { demo.idx = DEMO.length; return; }
      demo.idx++;
    }
  }

  function startBgm(tempo) {
    game.audio.melody(
      [['E5', 0.5], ['G5', 0.5], ['A5', 1], ['G5', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 0.5], ['D5', 0.5], ['E5', 0.5], ['G5', 0.5], ['E5', 2]],
      { tempo: tempo, wave: 'triangle', volume: 0.07, loop: true,
        bass: [['C3', 2], ['A2', 2], ['F2', 2], ['G2', 2]] }
    );
  }

  game.onTap(function (x, y) {
    if (state === S.ATTRACT) {
      game.audio.play('se_coin', 0.5);
      state = S.PLAYING;
      initGame(false);
      startBgm(128);
      return;
    }
    if (state === S.RESULT) {
      state = S.ATTRACT;
      initGame(true);
      demo.t = 0;
      return;
    }
    var i = cardAt(x, y);
    if (i >= 0 && flip(i, false)) return;
    // めくれない所: 段がロックされている/ほかの判定中
    game.audio.tone(196, 0.05, { wave: 'triangle', volume: 0.05 });
    game.fx.burst(x, y, { color: '#ffffff', count: 5, speed: 140 });
  });

  game.onUpdate(function (dt) {
    if (!cards) initGame(true);
    var t = game.time.elapsed;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene();
      game.draw.hand(demo.gx, demo.gy, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, 228, '#ffffff', 0.6);
      txt(GAME_TITLE, W / 2, H * 0.055, 80, LEAF);
      txt('HI-SCORE ' + (game.best || 0), W / 2, H * 0.095, 38, INK);
      if (Math.floor(t * 2) % 2 === 0) txt('► 100円 投入 ◄', W / 2, H * 0.96, 46, CLAY);
      else txt('TAP TO START', W / 2, H * 0.96, 42, INK);
      return;
    }

    if (state === S.RESULT) {
      step(dt, true);
      if (won) {
        mood = Math.max(mood, 0.5);
        cheerT -= dt;
        if (cheerT <= 0) { cheerT = 0.28; game.fx.burst(game.random(120, 960), game.random(380, 1250), { color: [SUN, LEAF, WATER_C, '#ffffff'][Math.floor(game.random(0, 3.99))], count: 16, speed: 420 }); }
      }
      drawScene();
      toonBox(W / 2, 520, 900, 520, '#ffffff', '#eef6ff', 9);
      txt(won ? 'CLEAR' : 'GAME OVER', W / 2, 380, 100, won ? LEAF : RED);
      txt('SCORE ' + score, W / 2, 480, 56, INK);
      txt(pairs + ' / ' + NEEDED, W / 2 - 180, 570, 46, LEAF);
      txt(String(water), W / 2 + 80, 570, 46, WATER_C);
      game.draw.circle(W / 2 + 150, 556, 18, INK);
      game.draw.circle(W / 2 + 150, 556, 13, WATER_C);
      txt('x' + bestCombo, W / 2 + 270, 570, 46, SUN);
      if (won && score > bestAtStart) {
        if (Math.floor(t * 4) % 2 === 0) txt('NEW RECORD', W / 2, 670, 52, CLAY);
      } else {
        txt('BEST ' + Math.max(bestAtStart, won ? score : 0), W / 2, 670, 40, INK);
      }
      if (!won) txt('あと' + (NEEDED - pairs) + '組!', W / 2, 1460, 60, CLAY);
      if (Math.floor(t * 2) % 2 === 0) txt('TAP TO CONTINUE', W / 2, H * 0.96, 40, INK);
      return;
    }

    // PLAYING
    step(dt, false);
    if (ended) {
      endWait -= dt;
      if (endWait <= 0) {
        state = S.RESULT;
        var stats = { pairs: pairs, water: water, flips: flips, bestCombo: bestCombo };
        if (won) {
          game.fx.popup('CLEAR', W / 2, H * 0.3, { color: SUN, size: 90 });
          if (score > bestAtStart) game.audio.play('se_milestone', 0.5);
          game.end.success(score, stats);
        } else {
          game.end.failure(stats);
        }
      }
    }
    drawScene();
    drawHud();
    if (readyT > 0) txt(readyT > 0.3 ? 'READY?' : 'GO!', W / 2, H * 0.42, 110, CLAY);
  });

  game.onStart(function () {
    state = S.ATTRACT;
    initGame(true);
    startBgm(128);
  });
})(game);
