// K-X-0005v2-antique-pot-seal-rub.js
// 古壺の封こすり — 回る台の上の古い壺に封が回ってきて印が浮かぶ拍のあいだ、跳ねる拍(長く右へ・短く左へ)に乗って布を往復させ、印の点の数だけ往復して封を削り取る
// 操作: 下の布の台(画面のどこでも可)に指を置いて左右に往復させると、壺の封の上で布がこすれる。印が浮かぶ1拍前に封が回ってきてチャイムが鳴る。印の拍の頭で指を置き、拍の頭で右へ長く・拍の2/3で左へ短く折り返す(跳ねる8分)。指を置いた瞬間と折り返しの瞬間を、拍の頭/2/3からのずれでPERFECT/GOODと判定し、合うたびに封が削れて周りの目盛りが灯る。印の下の点の数=往復の数で、点は1拍ごとに消える。ずれた折り返しは空こすり(罰なし)。削り足りないまま印が消えるとMISS(封が残る)、印が消えた後も往復を続けて折り返すと壺の釉薬を引っかいてMISS
// 終わり: 6つの封(2往復→1→3→2→1→3、88BPMの跳ねる拍・20拍・約14秒)を回し終えて MISS 2回以内ならCLEAR(判定の点+削り切りボーナス)。MISS 3回でGAME OVER
// @mechanic: rub
// @theme: antique_pot_seal_rub
// 世界観: 骨董修復室の作業台で、修復師が回転台に載せた古い壺の口まわりに残る封の蝋を、跳ねる拍に合わせた往復の数だけ布でこすって削り取り、釉薬を傷つけずに壺を元の姿に戻す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・削り取った封の数・PERFECT/GOOD/MISS数・引っかき傷の数
// スタイル: 2010s FLAT MOBILE
// @art-direction: fabric
var STYLE = { bg: ['#f3eee5', '#ece5d8', '#dccfb9'], main: ['#2e6e68', '#e48a46', '#3a3a4a'], accent: ['#e2564a', '#f3c24f'] };

(function(game) {
  // 2010s FLAT MOBILE: 影もグラデも使わないベタ塗り。丸角・大きい余白・アイコン的な形。判定はUIの色の変化で示す
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    bg: STYLE.bg[0], bg2: STYLE.bg[1], sand: STYLE.bg[2],
    teal: STYLE.main[0], wax: STYLE.main[1], ink: STYLE.main[2],
    red: STYLE.accent[0], gold: STYLE.accent[1],
    tealLt: '#4f9a92', tealDk: '#1f504c', cream: '#f8f2e2', waxDk: '#b8662e', gray: '#b4ada0', white: '#ffffff',
    wood: '#c9a57a', woodDk: '#a8845c', skin: '#f0c8a0', apron: '#5a7a9a', off: '#d6cdbd'
  };

  var GAME_TITLE = 'SEAL SCRAPE';
  var BPM = 88;
  var SPB = 60 / BPM;
  var SW = 2 / 3;
  var TIME_LIMIT = 14;
  var END_BEAT = 20;
  var PERFECT_W = 0.05;
  var GOOD_W = 0.09;
  var MISS_MAX = 3;
  var HIT_STOP = 0.4;
  var TURN_D = 28;
  // 封: s = 印の浮かぶ拍、e = 印の消える拍(往復の数 = e - s)
  var SEALS_DEF = [{ s: 2, e: 4 }, { s: 5, e: 6 }, { s: 7, e: 10 }, { s: 11, e: 13 }, { s: 14, e: 15 }, { s: 16, e: 19 }];
  var HUD_H = Math.round(H * 0.12);
  var POT_X = 600, POT_Y = Math.round(H * 0.42), POT_R = 230;
  var SEAL_Y = POT_Y - 30, SEAL_R = 92;
  var TABLE_Y = Math.round(H * 0.6);
  var PAD_X0 = 80, PAD_X1 = W - 80, PAD_Y0 = Math.round(H * 0.77), PAD_Y1 = Math.round(H * 0.92);
  var PAD_CX = W / 2, PAD_CY = Math.round((PAD_Y0 + PAD_Y1) / 2);
  var LAMP_Y = Math.round(H * 0.72);
  var REST_X = 170, REST_Y = Math.round(H * 0.44);
  var MID_Y = Math.round(H * 0.5);

  // 跳ねる伴奏(オリジナル): 拍の頭=長い音、2/3=短い音
  var MEL_A = ['G4', 'B4', 'D5', 'B4', 'C5', 'E5', 'D5', 'B4'];
  var MEL_B = ['A4', 'C5', 'E5', 'A4', 'D5', 'F#5', 'C5', 'A4'];
  var BASS = ['G2', 'G2', 'C3', 'C3', 'D3', 'D3', 'G2', 'D3'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, swDone, readyT, hitStop, flashT, lampA, lampB;
  var seals, sIdx, lastEnd, prevSeal, potRot, flakes, scratches, fingerX, rub;
  var score, perfects, goods, misses, cleared, scratchN, over, won, outroT, prevBest, milestone, mood;

  function vol() { return demoMode ? 0.4 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0; swDone = false;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; lampA = 0; lampB = 0;
    seals = [];
    for (var i = 0; i < SEALS_DEF.length; i++) {
      var d = SEALS_DEF[i], slots = [];
      for (var b = d.s; b < d.e; b++) { slots.push(b * SPB); slots.push((b + SW) * SPB); }
      seals.push({ s: d.s, e: d.e, n: d.e - d.s, start: d.s * SPB, end: d.e * SPB, slots: slots, used: [], good: 0, perfect: 0, state: 'wait' });
    }
    sIdx = 0; lastEnd = -9; prevSeal = null; potRot = 0; flakes = []; scratches = [];
    fingerX = PAD_CX; rub = { down: false, x: 0, dir: 0, ext: 0, extT: 0 };
    score = 0; perfects = 0; goods = 0; misses = 0; cleared = 0; scratchN = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; mood = 0;
    if (isDemo) startClock(1);
  }

  // ---- 拍クロック(1本だけ。拍の頭と2/3で鳴らす) ----
  function startClock(from) {
    running = true; beatN = from || 0; beatT = 0; songT = beatN * SPB; swDone = false;
    onBeat(beatN);
  }

  function onBeat(k) {
    swDone = false;
    if (k >= END_BEAT) {
      if (armed) game.audio.melody([['G4', 0.67], ['B4', 0.33], ['D5', 2]], { tempo: BPM, wave: 'triangle', volume: 0.06 * vol(), bass: [['G2', 3]], bassWave: 'triangle', bassVolume: 0.1 * vol() });
      return;
    }
    lampA = 1;
    tone(MEL_A[k % 8], SPB * SW * 0.9, { wave: 'triangle', volume: 0.06 * vol() });
    tone(BASS[k % 8], SPB * 0.8, { wave: 'triangle', volume: 0.1 * vol() });
    tone(66, 0.08, { wave: 'triangle', volume: 0.14 * vol() });
    // 次の封の予告(1拍前): 封が回ってきてチャイム
    var nx = seals[sIdx];
    if (nx && nx.s - 1 === k) tone('E6', 0.25, { wave: 'sine', volume: 0.06 * vol() });
  }
  function onSwing(k) {
    if (k >= END_BEAT) return;
    lampB = 1;
    tone(MEL_B[k % 8], SPB * (1 - SW) * 0.9, { wave: 'triangle', volume: 0.045 * vol() });
    tone(3800, 0.02, { wave: 'square', volume: 0.015 * vol() });
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; onBeat(beatN); }
    if (!swDone && beatT >= SPB * SW) { swDone = true; onSwing(beatN); }
    songT = beatN * SPB + beatT;
    var sl = seals[sIdx];
    if (sl) {
      if (sl.state === 'wait' && songT >= sl.start - GOOD_W) sl.state = 'active';
      if (songT >= sl.end + GOOD_W) evaluate(sl);
    }
    if (!demoMode && !over && (songT >= END_BEAT * SPB + 0.25 || songT > TIME_LIMIT + 0.5)) finish(misses < MISS_MAX);
  }

  // 印が消えた: 削り切ったか
  function evaluate(sl) {
    lastEnd = sl.end; prevSeal = sl; sIdx++;
    var need = sl.n * 2;
    if (sl.good >= need - 1) {
      sl.state = 'done'; cleared++; mood = 1;
      var full = sl.good >= need;
      score += sl.n * (full ? 120 : 60);
      game.feedback.good(POT_X, SEAL_Y - SEAL_R - 50, { text: full && sl.perfect >= need - 1 ? 'PERFECT' : 'GOOD', color: full ? C.teal : C.wax, size: 50, count: 10, volume: armed ? 0.2 : 0.001 });
      for (var i = 0; i < 16; i++) flakes.push({ x: POT_X + game.random(-60, 60), y: SEAL_Y + game.random(-60, 60), vx: game.random(-260, 260), vy: game.random(-420, -120), life: 1 });
      if (!demoMode && cleared === 3 && !milestone) {
        milestone = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(cleared + ' / ' + seals.length, W / 2, MID_Y - 40, { color: C.teal, size: 84 });
      }
    } else {
      sl.state = 'failed';
      missFx(POT_X, SEAL_Y);
    }
  }

  function missFx(x, y) {
    misses++; mood = -1;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    game.feedback.bad(x, y - 120, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.45 : 0.001 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  // 指を置いた瞬間 / 折り返しの瞬間
  function rubEvent(tEv, kind) {
    if (!running || over) return false;
    var sl = seals[sIdx];
    if (sl && tEv >= sl.start - GOOD_W && tEv <= sl.end - GOOD_W) {
      var best = -1, bo = 99;
      for (var i = 0; i < sl.slots.length; i++) {
        var o = tEv - sl.slots[i];
        if (Math.abs(o) < Math.abs(bo)) { bo = o; best = i; }
      }
      if (Math.abs(bo) <= GOOD_W && !sl.used[best]) {
        sl.used[best] = true; sl.good++;
        if (Math.abs(bo) <= PERFECT_W) { sl.perfect++; perfects++; score += 50; } else { goods++; score += 25; }
        tone(best % 2 === 0 ? 260 : 365, 0.075, { wave: 'triangle', volume: 0.065 * vol(), slide: -90 });
        for (var f = 0; f < 4; f++) flakes.push({ x: clothX() + game.random(-30, 30), y: SEAL_Y + game.random(-40, 40), vx: game.random(-200, 200), vy: game.random(-260, -60), life: 0.7 });
        return true;
      }
      tone(140, 0.04, { wave: 'triangle', volume: 0.04 * vol() }); // 空こすり
      return false;
    }
    // 印が消えた後も往復を続けた: 釉薬を引っかく
    if (kind === 'turn' && tEv > lastEnd + GOOD_W && tEv < lastEnd + SPB * 0.75) {
      scratchN++;
      scratches.push({ x: clothX(), y: SEAL_Y + game.random(-30, 30) });
      missFx(clothX(), SEAL_Y);
    }
    return false;
  }

  function rubDown(x) {
    rub.down = true; rub.x = x; rub.dir = 0; rub.ext = x; rub.extT = songT;
    fingerX = x;
    return rubEvent(songT, 'down');
  }
  // 折り返しを検出したら true
  function rubMove(x) {
    if (!rub.down) return false;
    fingerX = x;
    if (rub.dir === 0) {
      if (Math.abs(x - rub.ext) < TURN_D) return false;
      rub.dir = x > rub.ext ? 1 : -1; rub.ext = x; rub.extT = songT;
      return false;
    }
    if ((x - rub.ext) * rub.dir > 0) { rub.ext = x; rub.extT = songT; return false; }
    if ((rub.ext - x) * rub.dir >= TURN_D) {
      var tEv = rub.extT;
      rub.dir = -rub.dir; rub.ext = x; rub.extT = songT;
      rubEvent(tEv, 'turn');
      return true;
    }
    return false;
  }
  function rubUp() { rub.down = false; rub.dir = 0; }

  function clothX() { return POT_X + Math.max(-110, Math.min(110, (fingerX - PAD_CX) * 0.26)); }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false; rubUp();
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(140, 940), game.random(HUD_H + 60, TABLE_Y), { color: i % 2 ? C.teal : C.gold, count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) {
        game.fx.popup('NEW RECORD', W / 2, MID_Y - 160, { color: C.wax, size: 72 });
        game.audio.play('se_powerup', 0.4);
      }
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    armed = true;
    if (state !== S.PLAYING || over || readyT > 0 || y < HUD_H) return;
    var hit = rubDown(x);
    game.audio.tone(hit ? 600 : 260, 0.03, { wave: 'triangle', volume: 0.05 });
  });
  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !rub.down || over) return;
    if (rubMove(x)) game.fx.burst(clothX(), SEAL_Y + 40, { color: C.wax, count: 3, speed: 140 });
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING) { rubUp(); return; }
    if (rub.down) { rubUp(); game.audio.tone(200, 0.03, { wave: 'triangle', volume: 0.03 }); }
  });
  game.onTap(function(x, y) {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画(影なし・丸角のベタ塗り) ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function rrect(x, y, w, h, r, col) {
    game.draw.rect(x + r, y, w - 2 * r, h, col);
    game.draw.rect(x, y + r, w, h - 2 * r, col);
    game.draw.circle(x + r, y + r, r, col);
    game.draw.circle(x + w - r, y + r, r, col);
    game.draw.circle(x + r, y + h - r, r, col);
    game.draw.circle(x + w - r, y + h - r, r, col);
  }
  function swingPos(bp) {
    var f = bp - Math.floor(bp);
    return f < SW ? f / SW : 1 - (f - SW) / (1 - SW);
  }

  function drawRoom(t) {
    game.draw.gradient(0, H, [[0, C.bg], [1, C.bg2]]);
    // 棚と修復待ちの壺(遠景アイコン)
    var shY = Math.round(H * 0.2);
    rrect(60, shY, W - 120, 18, 9, C.woodDk);
    var cols = [C.tealLt, C.wax, C.gray, C.teal, C.gold];
    for (var i = 0; i < 5; i++) {
      var px = 150 + i * 195, bob = Math.sin(t * 1.5 + i) * 2;
      game.draw.circle(px, shY - 50 + bob, 44, cols[i]);
      rrect(px - 22, shY - 112 + bob, 44, 30, 10, cols[i]);
      game.draw.rect(px - 30, shY - 14, 60, 14, cols[i]);
    }
    // 作業台
    rrect(30, TABLE_Y, W - 60, 70, 24, C.wood);
    game.draw.rect(30, TABLE_Y + 46, W - 60, 24, C.woodDk);
    for (var grain = 0; grain < 11; grain++) {
      var grainX = 49 + grain * 89;
      game.draw.line(grainX, TABLE_Y + 20 + grain % 3 * 7, grainX + 77, TABLE_Y + 23 + grain % 3 * 7, C.woodDk, 2, 0.55);
    }
    // 拡大鏡のアーム(右上)
    game.draw.line(W - 90, HUD_H + 40, W - 90, POT_Y - 160, C.ink, 10);
    game.draw.line(W - 90, POT_Y - 160, W - 190, POT_Y - 220, C.ink, 10);
    game.draw.circle(W - 190, POT_Y - 220, 46, C.ink);
    game.draw.circle(W - 190, POT_Y - 220, 34, C.cream);
  }

  function drawPot(t) {
    var fl = flashT > 0 && Math.floor(t * 20) % 2 === 0;
    var body = fl ? C.white : C.teal;
    // ろくろ台
    rrect(POT_X - 270, POT_Y + POT_R + 10, 540, 46, 23, C.ink);
    rrect(POT_X - 150, POT_Y + POT_R - 26, 300, 50, 18, C.tealDk);
    game.draw.circle(POT_X, POT_Y, POT_R + 5, C.tealDk);
    game.draw.circle(POT_X, POT_Y, POT_R, body);
    if (!fl) {
      for (var shade = 0; shade < 10; shade++) {
        game.draw.circle(POT_X - 6 - shade * 4, POT_Y - 3 - shade * 3, POT_R - 15 - shade * 9, '#80c3ab', 0.038);
      }
      for (var groove = 0; groove < 13; groove++) {
        var offset = -190 + groove * 31;
        var half = Math.sqrt(POT_R * POT_R - offset * offset) - 6;
        game.draw.line(POT_X - half, POT_Y + offset, POT_X + half, POT_Y + offset, C.tealDk, 2, 0.26);
      }
    }
    rrect(POT_X - 100, POT_Y - POT_R - 80, 200, 120, 24, fl ? C.white : C.tealDk);
    rrect(POT_X - 140, POT_Y - POT_R - 108, 280, 44, 22, body);
    rrect(POT_X - 114, POT_Y - POT_R - 103, 228, 24, 12, C.tealDk);
    // 帯の模様(台が回ると流れる)
    for (var b = 0; b < 2; b++) {
      var by = POT_Y + 110 + b * 46;
      var hw = Math.sqrt(Math.max(0, POT_R * POT_R - (by + 9 - POT_Y) * (by + 9 - POT_Y)));
      game.draw.rect(POT_X - hw, by, hw * 2, 18, C.tealLt);
      for (var d = 0; d < 12; d++) {
        var px = ((d * 60 + potRot + b * 30) % 720 + 720) % 720 - 360;
        if (Math.abs(px) < hw - 14) game.draw.circle(POT_X + px, by + 9, 6, C.cream);
      }
    }
    // 引っかき傷
    for (var s = 0; s < scratches.length; s++) {
      var sc = scratches[s];
      game.draw.line(sc.x - 40, sc.y - 10, sc.x - 10, sc.y + 12, C.red, 6);
      game.draw.line(sc.x - 10, sc.y + 12, sc.x + 20, sc.y - 8, C.red, 6);
      game.draw.line(sc.x + 20, sc.y - 8, sc.x + 44, sc.y + 10, C.red, 6);
    }
  }

  // 封: 回ってきて印が浮かぶ → 削れる
  function drawSealAt(sl, x, scale, t, bp) {
    var r = SEAL_R * scale;
    var failed = sl.state === 'failed';
    var need = sl.n * 2;
    var left = 1 - (sl.good / need) * 0.55;
    // 目盛り(往復の判定ごとに灯る)
    if (scale > 0.95 && !failed) {
      for (var i = 0; i < need; i++) {
        var a = -Math.PI / 2 + (i / need) * Math.PI * 2;
        game.draw.circle(x + Math.cos(a) * (r + 30), SEAL_Y + Math.sin(a) * (r + 30), 11, sl.used[i] ? C.gold : C.off);
      }
    }
    game.draw.circle(x, SEAL_Y, r * left + 6, failed ? C.gray : C.waxDk);
    game.draw.circle(x, SEAL_Y, r * left, failed ? C.off : C.wax);
    // 印(浮かぶ間だけ。予告中は金色に脈打つ)
    var up = bp >= sl.s - 1 && bp < sl.e;
    if (up && !failed) {
      var pre = bp < sl.s;
      var pr = pre ? 30 + 8 * Math.abs(Math.sin(t * 12)) : 30;
      game.draw.circle(x, SEAL_Y - 12, pr + 12, pre ? C.gold : C.cream);
      game.draw.circle(x, SEAL_Y - 12, pr, pre ? C.wax : C.waxDk);
      game.draw.rect(x - 6, SEAL_Y - 12 - pr + 6, 12, pr * 2 - 12, C.cream);
      game.draw.rect(x - pr + 6, SEAL_Y - 18, pr * 2 - 12, 12, C.cream);
      // 点 = 往復の数(1拍ごとに消える)
      for (var p = 0; p < sl.n; p++) {
        var gone = bp >= sl.s + p + 1;
        var lit = !gone && bp >= sl.s + p;
        var px = x - (sl.n - 1) * 26 + p * 52;
        game.draw.circle(px, SEAL_Y - r - 74, lit ? 17 : 13, gone ? C.waxDk : (lit ? C.white : C.cream));
      }
    }
    if (failed) {
      game.draw.line(x - 34, SEAL_Y - 34, x + 34, SEAL_Y + 34, C.red, 10);
      game.draw.line(x + 34, SEAL_Y - 34, x - 34, SEAL_Y + 34, C.red, 10);
    }
  }

  function drawSeals(t) {
    var bp = running ? songT / SPB : 0;
    // 回り去る前の封(削り残し)
    if (prevSeal && prevSeal.state === 'failed') {
      var q = Math.min(1, (songT - prevSeal.end) / (SPB * 0.6));
      if (q < 1) drawSealAt(prevSeal, POT_X - q * POT_R * 0.8, 1 - q * 0.5, t, bp);
    }
    var sl = seals[sIdx];
    if (!sl) return;
    var appear = sl.start - SPB;
    var p = Math.max(0, Math.min(1, (songT - appear) / (SPB * 0.5)));
    if (!running) p = sIdx === 0 ? 0 : 1;
    if (p <= 0) return;
    drawSealAt(sl, POT_X + (1 - p) * POT_R * 0.8, 0.5 + 0.5 * p, t, bp);
  }

  // こする布と修復師
  var REST = [
    '...hhhhhh...', '..hhhhhhhh..', '..hffffffh..', '..gggfgggf..', '..gkgfgkgf..', '..ffffffff..',
    '...ffmmff...', '....ffff....', '..aaaaaaaa..', '.aaaaaaaaaa.', '.aaawwaaaaa.', '.aaaaaaaaaa.', '.aaaaaaaaaa.'
  ];
  var REST_BLINK = REST.slice(); REST_BLINK[4] = '..gggfgggf..';
  var REST_HAPPY = REST.slice(); REST_HAPPY[6] = '..mffffffm..'; REST_HAPPY[7] = '...mmmmmm...';
  var REST_OOPS = REST.slice(); REST_OOPS[4] = '..gkkfgkkf..'; REST_OOPS[6] = '....mmmm....'; REST_OOPS[7] = '....mmmm....';
  var RPAL = { h: '#6a4a3a', f: C.skin, g: C.ink, k: C.ink, m: '#b0503a', a: C.apron, w: C.cream };
  var RPAL_FLASH = { h: C.white, f: C.white, g: C.red, k: C.red, m: C.red, a: C.white, w: C.white };
  function drawRestorer(t) {
    var fl = flashT > 0;
    var blink = Math.floor(t * 1.2) % 4 === 3 && (t * 1.2) % 1 < 0.15;
    var spr = fl ? REST_OOPS : (mood > 0 ? REST_HAPPY : (blink ? REST_BLINK : REST));
    var sc = 13 * (fl ? 1 + (flashT / HIT_STOP) * 0.2 : 1);
    var bob = fl ? 0 : Math.sin(t * 2.4) * 3 + (rub.down ? Math.sin(t * 18) * 2 : 0);
    rrect(REST_X - 78, REST_Y + 70, 156, TABLE_Y - REST_Y - 60, 34, fl ? C.white : C.apron);
    game.draw.rect(REST_X - 34, REST_Y + 110, 68, 60, C.cream);
    game.draw.sprite(spr, fl && Math.floor(t * 20) % 2 === 0 ? RPAL_FLASH : RPAL, REST_X, REST_Y + bob, sc, { anchor: 'center' });
    // 腕と布
    var cx = clothX();
    var cy = SEAL_Y + (rub.down ? 44 : 90);
    game.draw.line(REST_X + 60, REST_Y + 40 + bob, cx - 30, cy + 20, C.apron, 26);
    game.draw.circle(cx - 30, cy + 20, 18, C.skin);
    rrect(cx - 46, cy - 26, 92, 52, 18, rub.down ? C.cream : C.off);
    game.draw.rect(cx - 32, cy - 4, 64, 8, C.sand);
  }

  // 布の台(親指ゾーン)と跳ねる拍の灯
  function drawPad(t) {
    var bp = running ? songT / SPB : 0;
    var sl = seals[sIdx];
    var active = sl && bp >= sl.s && bp < sl.e;
    rrect(PAD_X0, PAD_Y0, PAD_X1 - PAD_X0, PAD_Y1 - PAD_Y0, 40, rub.down ? C.sand : C.off);
    rrect(PAD_X0 + 16, PAD_Y0 + 16, PAD_X1 - PAD_X0 - 32, PAD_Y1 - PAD_Y0 - 32, 30, active ? C.cream : C.bg);
    if (!demoMode && !over) {
      var tip = active ? '玉に合わせて左右にこする' : rub.down ? '指を離して次の封を待つ' : '印が光ったら布をこする';
      label(tip, PAD_CX, PAD_Y1 - 33, 42, active ? C.tealDk : C.ink);
    }
    // 往復の矢じり(アイコン)
    for (var s = -1; s <= 1; s += 2) {
      var ax = PAD_CX + s * 360;
      game.draw.line(ax, PAD_CY, ax - s * 34, PAD_CY - 34, C.gray, 12);
      game.draw.line(ax, PAD_CY, ax - s * 34, PAD_CY + 34, C.gray, 12);
    }
    // 手本の玉: 長く右へ・短く左へ
    var gx = PAD_X0 + 140 + (active ? swingPos(bp) : 0) * (PAD_X1 - PAD_X0 - 280);
    game.draw.circle(gx, PAD_CY, active ? 34 : 24, active ? C.wax : C.gray);
    // 指の位置
    if (rub.down) game.draw.circle(fingerX, PAD_CY, 46, C.teal);
    // 跳ねる拍の灯(頭=大 / 2/3=小)
    game.draw.circle(PAD_CX - 50, LAMP_Y, 26, lampA > 0 ? C.wax : C.off);
    game.draw.circle(PAD_CX + 40, LAMP_Y, 16, lampB > 0 ? C.gold : C.off);
  }

  function drawFlakes(dt) {
    for (var i = flakes.length - 1; i >= 0; i--) {
      var f = flakes[i];
      f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 900 * dt; f.life -= dt * 1.4;
      if (f.life <= 0) { flakes.splice(i, 1); continue; }
      game.draw.rect(f.x - 6, f.y - 6, 12, 12, C.wax);
    }
  }

  function drawScene(t, dt) {
    drawRoom(t);
    drawPot(t);
    drawSeals(t);
    drawRestorer(t);
    drawFlakes(dt);
    drawPad(t);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, HUD_H, C.ink);
    label('SCORE ' + score, 50, 96, 52, C.cream, 'left');
    label('BEST ' + prevBest, 50, 164, 30, C.gold, 'left');
    label(cleared + ' / ' + seals.length, W - 50, 96, 54, C.wax, 'right');
    for (var m = 0; m < MISS_MAX; m++) game.draw.circle(W - 210 + m * 64, 160, 18, m < misses ? C.red : '#5a5a6a');
    game.draw.rect(0, HUD_H - 8, W, 8, '#5a5a6a');
    game.draw.rect(0, HUD_H - 8, W * Math.min(1, songT / (END_BEAT * SPB)), 8, C.gold);
  }

  // ---- ATTRACT: 実ロジックで 1つ目を2往復ぴったり → 2つ目は往復しすぎて引っかきMISS ----
  var demo = { t: 0, down: false, x: PAD_CX };
  var DEMO_LEN = 5.6 * SPB;
  function demoPlan(bp) {
    // 指を置いている区間と、その間の位置
    if (bp >= 2 && bp < 4) return { down: true, x: PAD_X0 + 140 + swingPos(bp) * (PAD_X1 - PAD_X0 - 280) };
    if (bp >= 5 && bp < 6.85) return { down: true, x: PAD_X0 + 140 + swingPos(bp) * (PAD_X1 - PAD_X0 - 280) };
    return { down: false, x: PAD_X0 + 140 };
  }
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.down = false; }
    stepPlay(dt);
    var plan = demoPlan(songT / SPB);
    if (plan.down && !demo.down) { demo.down = true; rubDown(plan.x); }
    else if (plan.down && demo.down) rubMove(plan.x);
    else if (!plan.down && demo.down) { demo.down = false; rubUp(); }
    demo.x = plan.x;
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (!seals) initGame(true);
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (lampA > 0) lampA -= dt * 4;
    if (lampB > 0) lampB -= dt * 6;
    // 封の入れ替わりの間、台が回る
    var sl = seals[sIdx];
    if (running && sl && songT > sl.start - SPB && songT < sl.start - SPB * 0.5) potRot += dt * 700;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t, dt);
      game.draw.hand(demo.x, PAD_CY + 20, { press: demo.down, scale: 14 });
      game.draw.rect(0, 0, W, HUD_H, C.ink);
      label(GAME_TITLE, W / 2, 112, 84 + Math.sin(t * 3) * 3, C.wax);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.cream);
      var cy = Math.round(H * 0.965);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, cy, 50, C.red);
      else label('TAP TO START', W / 2, cy, 46, C.ink);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t, dt);
      var ry = Math.round(H * 0.22);
      rrect(70, ry, W - 140, 620, 40, C.ink);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, ry + 130, 100, won ? C.gold : C.red);
      label('SCORE ' + score, W / 2, ry + 230, 58, C.cream);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, ry + 310, 34, C.tealLt);
      label(cleared + ' / ' + seals.length, W / 2, ry + 390, 52, C.wax);
      if (won && score > prevBest) label('NEW RECORD', W / 2, ry + 500, 54, C.gold);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, ry + 500, 42, C.gold);
      if (!won) label('あと' + Math.max(1, seals.length - cleared) + '個!', W / 2, ry - 40, 54, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, ry + 700, 40, C.ink);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, seals: cleared, perfect: perfects, good: goods, miss: misses, scratches: scratchN };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) startClock(0);
    } else {
      stepPlay(dt);
    }

    drawScene(t, dt);
    drawHud();
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MID_Y + 20, 110, C.wax);
    if (over && won) label('FINISH', W / 2, MID_Y + 20, 100, C.teal);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
