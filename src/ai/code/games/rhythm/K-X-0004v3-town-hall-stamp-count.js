// K-X-0004v3-town-hall-stamp-count.js
// 窓口の判子返し — 隣の先輩が1小節で続けて押した判子の数を聞き取り、次の小節で同じ数ぴったりを8分の拍に乗せて書類に押し、続く8分で卓上ベルを鳴らして止める
// 操作: 1人の客は2小節。1小節目は左の先輩が自分の書類に判子を続けて押し(ドン)、押し終えた次の8分で自分のベルを鳴らす(チン)。2小節目は自分の番: 右下のベル以外のどこをタップしても判子を1つ押し、書類の枠が左から1つずつ埋まる。カウンター奥の灯が8分ごとに枠の上を進むので、灯の来た枠に押すように8分の頭からのずれでPERFECT/GOOD。先輩と同じ数を押したら次の8分でベルをタップして止める(ベルも判定)。打ち遅れ・同じ枠の二度押し・押しすぎ・数が足りないままのベル・ベルの鳴らし忘れはMISS。先輩の小節に叩いても吸い取り紙を叩くだけ(罰なし)。3人目と4人目は書類の山を抱えた同僚が先輩の前で立ち止まり手元が隠れるので音で数える(0.6秒前に足音と影で予告)
// 終わり: 4人(3つ→5つ→4つ→6つ、104BPM・9小節・約21秒)を通して MISS 2回以内ならCLEAR(判定の点+ぴったりボーナス)。MISS 3回でGAME OVER
// @mechanic: count_exact
// @theme: town_hall_stamp_count
// 世界観: 町役場の窓口で、新米の係員が隣の先輩の押した判子の数を聞き取り、窓口に並ぶ町の人の書類に同じ数だけ拍に乗って判子を押し、卓上ベルを鳴らして書類を返す
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・数ぴったりで返した書類の数・PERFECT/GOOD/MISS数・押した判子の数
// スタイル: 90s PRE-RENDER
// @art-direction: wood
var STYLE = { bg: ['#101014', '#22222a', '#3a3640'], main: ['#b8986a', '#7c8a98', '#dcd6c6'], accent: ['#d8503a', '#5ac4d4'] };

(function(game) {
  // 90s PRE-RENDER: 背景は描き込んだ1枚絵(奥の壁・すりガラス・遠近のついたカウンター)。粒状ノイズを毎フレーム散らし、
  // 真鍮と鋼のハイライトで金属感を出す。人物だけドットで動かす。光源は天井の2灯
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    ink: STYLE.bg[0], dark: STYLE.bg[1], wall: STYLE.bg[2],
    brass: STYLE.main[0], steel: STYLE.main[1], paper: STYLE.main[2],
    red: STYLE.accent[0], cyan: STYLE.accent[1],
    brassHi: '#f4e0aa', brassDk: '#6a5230', steelHi: '#e8eef6', steelDk: '#3a4450',
    wood: '#3e2c20', wood2: '#5a4030', woodHi: '#8a6440', glass: '#56666e',
    lampOff: '#2c2c32', amber: '#ffb040', white: '#ffffff', skin: '#e2ba92', paperDk: '#a49e8e', lineGray: '#8a867c'
  };

  var GAME_TITLE = 'STAMP DESK';
  var BPM = 104;
  var EIGHTH = 30 / BPM;
  var TIME_LIMIT = 21;
  var ROUNDS = [3, 5, 4, 6];
  var HIDE_FROM = 2;
  var END_BAR = 1 + ROUNDS.length * 2;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.11;
  var MISS_MAX = 3;
  var HIT_STOP = 0.4;
  var HUD_H = Math.round(H * 0.12);
  var COUNTER_Y0 = Math.round(H * 0.46), COUNTER_Y1 = Math.round(H * 0.77);
  var LAMP_Y = Math.round(H * 0.49);
  var DOC_Y = Math.round(H * 0.62);
  var BELL_X = 850, BELL_Y = Math.round(H * 0.86), BELL_R = 160;
  var PAD_X = 230, PAD_Y = Math.round(H * 0.87);
  var SEN_X = 230, SEN_Y = Math.round(H * 0.33);
  var DESK_Y = Math.round(H * 0.4);
  var CUS_X = 770, CUS_Y = Math.round(H * 0.32);
  var MID_Y = Math.round(H * 0.5);
  var BOX_X0 = 150, BOX_W = 98;

  // 窓口のBGM(オリジナル)。1拍ずつ拍クロックから鳴らす
  var MEL = ['A4', 'C5', 'F5', 'E5', 'D5', 0, 'A4', 'G4'];
  var BASS = ['F2', 'C3', 'D3', 'A2', 'Bb2', 'F2', 'C3', 'C3'];
  var CUST_PAL = [
    { q: '#5a6a3a', c: '#8a5a3a' }, { q: '#7a3a4a', c: '#4a5a7a' },
    { q: '#3a4a6a', c: '#6a6a5a' }, { q: '#8a7a4a', c: '#5a3a5a' }
  ];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, tickN, tickT, songT, readyT, hitStop, flashT, lampT;
  var rounds, score, perfects, goods, misses, cleared, stampsTotal, over, won, outroT, prevBest, milestone;
  var senStampT, senBellT, senMarks, stampT, bellT, glowT, custMood, custMoodR;

  function vol() { return demoMode ? 0.4 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }
  function modelBar(r) { return 1 + r * 2; }
  function respBar(r) { return 2 + r * 2; }
  function slotTime(bar, i) { return (bar * 8 + i) * EIGHTH; }
  function boxX(i) { return BOX_X0 + BOX_W * i + BOX_W / 2; }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; tickN = 0; tickT = 0; songT = 0;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; lampT = 0;
    rounds = [];
    for (var i = 0; i < ROUNDS.length; i++) rounds.push({ n: ROUNDS[i], k: 0, state: 'wait', marks: [] });
    score = 0; perfects = 0; goods = 0; misses = 0; cleared = 0; stampsTotal = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    senStampT = 0; senBellT = 0; senMarks = []; stampT = 0; bellT = 0; glowT = 0; custMood = 0; custMoodR = -1;
    if (isDemo) startClock(6);
  }

  // ---- 拍クロック(8分で刻む1本だけ) ----
  function startClock(from) {
    running = true; tickN = from || 0; tickT = 0; songT = tickN * EIGHTH;
    onTick(tickN);
  }

  function onTick(k) {
    var bar = Math.floor(k / 8), slot = k % 8;
    lampT = 1;
    if (bar >= END_BAR) {
      if (slot === 0 && armed) game.audio.melody([['F5', 1], ['A5', 1], ['C6', 2]], { tempo: BPM, wave: 'triangle', volume: 0.06 * vol(), bass: [['F2', 4]], bassWave: 'triangle', bassVolume: 0.1 * vol() });
      return;
    }
    tone(5200, 0.02, { wave: 'square', volume: 0.012 * vol() });
    if (slot % 2 === 0) {
      var bi = (bar * 4 + slot / 2) % 8;
      tone(BASS[bi], EIGHTH * 1.7, { wave: 'triangle', volume: 0.1 * vol() });
      if (MEL[bi]) tone(MEL[bi], EIGHTH * 1.4, { wave: 'sine', volume: 0.05 * vol() });
      if (slot === 0 || slot === 4) tone(62, 0.1, { wave: 'triangle', volume: 0.16 * vol() });
    }
    var r = Math.floor((bar - 1) / 2);
    if (bar >= 1 && (bar - 1) % 2 === 0 && r < rounds.length) {
      // 先輩のお手本: 続けて n 回押し、次の8分でベル
      var n = rounds[r].n;
      if (slot === 0) senMarks = [];
      if (slot < n) {
        senStampT = 1; senMarks.push({ i: slot, t: 1 });
        tone(225, 0.045, { wave: 'triangle', volume: 0.15 * vol(), slide: -100 });
        tone(80, 0.09, { wave: 'triangle', volume: 0.12 * vol() });
      } else if (slot === n) {
        senBellT = 1;
        tone('A6', 0.5, { wave: 'sine', volume: 0.07 * vol() });
        tone('E7', 0.3, { wave: 'sine', volume: 0.025 * vol() });
      }
      // 自分の番の予告(0.6秒前): 判子が光り上がる音
      if (slot === 6) glowT = 1;
      if (slot === (n === 6 ? 7 : 6)) tone('C5', 0.3, { wave: 'triangle', volume: 0.06 * vol(), slide: 260 });
    }
    // 次の客で同僚が横切る予告: 足音2つ
    if (bar >= 2 && bar % 2 === 0 && r + 1 >= HIDE_FROM && r + 1 < rounds.length && slot >= 6) {
      tone(slot === 6 ? 220 : 196, 0.05, { wave: 'square', volume: 0.05 * vol() });
    }
  }

  // いま返しの小節(前後の窓込み)にいる客
  function curRound() {
    for (var r = 0; r < rounds.length; r++) {
      var t0 = slotTime(respBar(r), 0) - GOOD_W, t1 = slotTime(respBar(r) + 1, 0) + GOOD_W;
      if (songT >= t0 && songT < t1) return r;
    }
    return -1;
  }
  // いま書類を出している客(先輩の小節から返しの小節まで)
  function docRound() {
    var bar = Math.floor(songT / (EIGHTH * 8));
    return Math.max(0, Math.min(rounds.length - 1, Math.floor((bar - 1) / 2)));
  }

  function stepPlay(dt) {
    if (!running) return;
    tickT += dt;
    while (tickT >= EIGHTH) { tickT -= EIGHTH; tickN++; onTick(tickN); }
    songT = tickN * EIGHTH + tickT;
    var r = curRound();
    if (r >= 0) {
      var R = rounds[r];
      if (R.state === 'wait') R.state = 'active';
      if (R.state === 'active') {
        if (R.k < R.n && songT > slotTime(respBar(r), R.k) + GOOD_W) failRound(r);
        else if (R.k >= R.n && songT > slotTime(respBar(r), R.n) + GOOD_W) failRound(r);
      }
    }
    if (!demoMode && !over && (songT >= slotTime(END_BAR, 0) + 0.3 || songT > TIME_LIMIT + 0.5)) finish(misses < MISS_MAX);
  }

  function failRound(r) {
    rounds[r].state = 'failed';
    custMood = -1; custMoodR = r;
    misses++;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    game.feedback.bad(boxX(Math.min(7, rounds[r].k)), DOC_Y - 150, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.45 : 0.001 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function judge(off, x, y, pts) {
    if (Math.abs(off) <= PERFECT_W) {
      perfects++; score += pts;
      game.feedback.good(x, y, { text: 'PERFECT', color: C.amber, size: 46, count: 8, volume: armed ? 0.18 : 0.001 });
      return;
    }
    goods++; score += Math.round(pts / 2);
    game.feedback.good(x, y, { text: 'GOOD', color: C.cyan, size: 40, count: 5, volume: armed ? 0.15 : 0.001 });
  }

  // 判子を押す
  function stampAction() {
    if (!running || over) return;
    stampT = 1;
    var r = curRound();
    if (r < 0 || rounds[r].state !== 'active') { tone(110, 0.06, { wave: 'triangle', volume: 0.05 * vol() }); return; } // 吸い取り紙を叩くだけ
    var R = rounds[r];
    tone(205, 0.045, { wave: 'triangle', volume: 0.15 * vol(), slide: -95 });
    tone(85, 0.09, { wave: 'triangle', volume: 0.12 * vol() });
    if (R.k >= R.n) { R.marks.push({ i: Math.min(7, R.k), bad: true }); failRound(r); return; } // 押しすぎ
    var off = songT - slotTime(respBar(r), R.k);
    if (Math.abs(off) <= GOOD_W) {
      R.marks.push({ i: R.k, bad: false }); R.k++; stampsTotal++;
      judge(off, boxX(R.k - 1), DOC_Y - 170, 100);
      return;
    }
    R.marks.push({ i: Math.min(7, R.k), bad: true }); failRound(r); // 早すぎ・二度押し
  }

  // ベルで止める
  function bellAction() {
    if (!running || over) return;
    bellT = 1;
    tone('A6', 0.5, { wave: 'sine', volume: 0.08 * vol() });
    tone('E7', 0.3, { wave: 'sine', volume: 0.03 * vol() });
    var r = curRound();
    if (r < 0 || rounds[r].state !== 'active') return;
    var R = rounds[r];
    if (R.k < R.n) { failRound(r); return; } // 数が足りないまま止めた
    var off = songT - slotTime(respBar(r), R.n);
    if (Math.abs(off) <= GOOD_W) {
      R.state = 'done'; cleared++; custMood = 1; custMoodR = r;
      judge(off, BELL_X, BELL_Y - 230, 200);
      score += R.n * 30;
      game.fx.burst(boxX(Math.max(0, R.n - 1)), DOC_Y, { color: C.amber, count: 14, speed: 300 });
      if (!demoMode && cleared === 2 && !milestone) {
        milestone = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(cleared + ' / ' + rounds.length, W / 2, MID_Y - 150, { color: C.amber, size: 84 });
      }
      return;
    }
    failRound(r); // 早いベル
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(140, 940), game.random(HUD_H + 80, COUNTER_Y0), { color: i % 2 ? C.amber : C.cyan, count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) {
        game.fx.popup('NEW RECORD', W / 2, MID_Y - 230, { color: C.amber, size: 72 });
        game.audio.play('se_powerup', 0.4);
      }
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    armed = true;
    if (state !== S.PLAYING || over || readyT > 0) return;
    if (Math.sqrt((x - BELL_X) * (x - BELL_X) + (y - BELL_Y) * (y - BELL_Y)) < BELL_R) {
      bellAction();
      game.fx.burst(BELL_X, BELL_Y - 90, { color: C.steelHi, count: 5, speed: 160 });
    } else if (y > HUD_H) {
      stampAction();
      game.fx.burst(boxX(Math.min(7, rounds[docRound()].k)), DOC_Y + 10, { color: C.red, count: 3, speed: 90 });
    }
  });
  game.onTap(function(x, y) {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  function drawBack(t) {
    game.draw.gradient(0, H, [[0, '#0c0c10'], [0.14, C.dark], [0.3, C.wall], [0.46, '#2a262e'], [0.8, C.ink], [1, '#08080a']]);
    // 天井の2灯(ブルーム)
    for (var l = 0; l < 2; l++) {
      var lx = l === 0 ? 300 : 790;
      game.draw.line(lx, HUD_H, lx, HUD_H + 40, C.steelDk, 4);
      game.draw.circle(lx, HUD_H + 60, 220, C.brassHi, 0.05);
      game.draw.circle(lx, HUD_H + 60, 120, C.brassHi, 0.07);
      game.draw.rect(lx - 50, HUD_H + 40, 100, 22, C.steel);
      game.draw.rect(lx - 50, HUD_H + 40, 100, 5, C.steelHi);
    }
    // 腰板
    var wy = Math.round(H * 0.38);
    game.draw.rect(0, wy, W, COUNTER_Y0 - wy, C.wood);
    for (var p = 0; p < 10; p++) {
      game.draw.rect(p * 112, wy, 4, COUNTER_Y0 - wy, C.ink, 0.5);
      game.draw.rect(p * 112 + 4, wy, 2, COUNTER_Y0 - wy, C.woodHi, 0.4);
    }
    game.draw.rect(0, wy, W, 6, C.woodHi);
    // 掛け時計: 秒針が拍で進む
    var cx = 540, cy = Math.round(H * 0.18);
    game.draw.circle(cx + 6, cy + 8, 66, C.ink, 0.5);
    game.draw.circle(cx, cy, 66, C.steel);
    game.draw.circle(cx - 14, cy - 16, 40, C.steelHi, 0.25);
    game.draw.circle(cx, cy, 54, C.paper);
    for (var m = 0; m < 12; m++) { var a = m * Math.PI / 6; game.draw.rect(cx + Math.cos(a) * 44 - 3, cy + Math.sin(a) * 44 - 3, 6, 6, C.ink); }
    var beat = Math.floor(tickN / 2);
    var sa = -Math.PI / 2 + beat * Math.PI / 15;
    game.draw.line(cx, cy, cx + Math.cos(-0.7) * 26, cy + Math.sin(-0.7) * 26, C.ink, 6);
    game.draw.line(cx, cy, cx + Math.cos(sa) * 46, cy + Math.sin(sa) * 46, C.red, 3);
    game.draw.circle(cx, cy, 5, C.red);
    // 窓口番号の札
    game.draw.rect(cx - 40, cy + 84, 80, 70, C.brassDk);
    game.draw.rect(cx - 34, cy + 90, 68, 58, C.brass);
    game.draw.rect(cx - 34, cy + 90, 68, 8, C.brassHi, 0.7);
    game.draw.text('2', cx, cy + 136, { size: 46, color: C.ink, bold: true, align: 'center' });
  }

  // 左: 先輩の机
  var SENIOR = [
    '....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '..hffffffh..', '..fggfggff..', '..fkffkfff..',
    '..ffffffff..', '...ffmmff...', '....ffff....', '..ccwwwccc..', '.cccwwwcccc.', '.ccccwccccc.', '.cccccccccc.', '.cccccccccc.'
  ];
  var SENIOR_BLINK = SENIOR.slice(); SENIOR_BLINK[5] = '..ffffffff..';
  var SPAL = { h: '#9a9aa2', f: C.skin, g: C.steelHi, k: C.ink, m: '#a04838', c: '#4a5a7a', w: C.paper };
  var COLLEAGUE = [
    '....dddd....', '...dddddd...', '...ffffff...', '...fkffkf...', '...ffffff...', '....ffff....',
    '..jjjjjjjj..', '.jjjjjjjjjj.', '.jjjjjjjjjj.', '.jjjjjjjjjj.', '..jjjjjjjj..', '..ll....ll..', '..ll....ll..', '.kkk....kkk.'
  ];
  var COLPAL = { d: '#3a2a1e', f: C.skin, k: C.ink, j: '#6a7a5a', l: '#2e2e3a' };

  function colleagueX() {
    for (var r = HIDE_FROM; r < rounds.length; r++) {
      var t0 = slotTime(modelBar(r), 0), t1 = slotTime(modelBar(r) + 1, 0);
      if (songT >= t0 - 0.6 && songT < t0) return -200 + (SEN_X + 200) * (songT - (t0 - 0.6)) / 0.6;
      if (songT >= t0 && songT < t1) return SEN_X + Math.sin(songT * 5) * 4;
      if (songT >= t1 && songT < t1 + 0.6) return SEN_X + (songT - t1) / 0.6 * 1000;
    }
    return null;
  }

  function drawSenior(t) {
    // 机
    game.draw.rect(40, DESK_Y, 440, 30, C.wood2);
    game.draw.rect(40, DESK_Y, 440, 6, C.woodHi);
    game.draw.rect(60, DESK_Y + 30, 20, COUNTER_Y0 - DESK_Y - 30, C.wood);
    game.draw.rect(440, DESK_Y + 30, 20, COUNTER_Y0 - DESK_Y - 30, C.wood);
    // 卓上の灯
    game.draw.rect(400, DESK_Y - 110, 8, 110, C.steelDk);
    game.draw.rect(360, DESK_Y - 130, 90, 30, '#2e5a44');
    game.draw.circle(405, DESK_Y - 60, 90, C.brassHi, 0.06);
    // 先輩
    var blink = Math.floor(t * 1.1) % 4 === 3 && (t * 1.1) % 1 < 0.15;
    var bob = senStampT > 0 ? senStampT * 6 : Math.sin(t * 2) * 2;
    game.draw.sprite(blink ? SENIOR_BLINK : SENIOR, SPAL, SEN_X, SEN_Y + bob, 11, { anchor: 'center' });
    // 先輩の書類と判子の跡(すぐ消える)
    game.draw.rect(250, DESK_Y - 26, 150, 22, C.paper);
    game.draw.rect(250, DESK_Y - 26, 150, 4, C.white, 0.5);
    for (var i = 0; i < senMarks.length; i++) {
      var mk = senMarks[i];
      if (mk.t > 0) game.draw.circle(262 + mk.i * 18, DESK_Y - 15, 7, C.red, mk.t);
    }
    // 腕と判子(押すと下がる)
    var lift = senStampT > 0 ? 0 : 34;
    var curMark = senMarks.length ? senMarks[senMarks.length - 1].i : 0;
    var hx = 262 + curMark * 18;
    game.draw.line(SEN_X + 44, SEN_Y + 30, hx, DESK_Y - 60 - lift, '#4a5a7a', 18);
    game.draw.rect(hx - 10, DESK_Y - 62 - lift, 20, 36, C.brass);
    game.draw.circle(hx, DESK_Y - 66 - lift, 12, C.brassHi);
    // 先輩のベル
    var bl = senBellT > 0 ? senBellT : 0;
    game.draw.circle(170, DESK_Y - 16, 30, C.steelDk);
    game.draw.circle(170, DESK_Y - 20, 26, bl > 0 ? C.steelHi : C.steel);
    game.draw.circle(170, DESK_Y - 48 + (bl > 0.5 ? 6 : 0), 8, C.brass);
    if (bl > 0) game.draw.circle(170, DESK_Y - 20, 40 + (1 - bl) * 60, C.cyan, 0.4 * bl);
    // 書類の山を抱えた同僚(先輩の手元を隠す)
    var cx = colleagueX();
    if (cx !== null) {
      game.draw.circle(Math.max(30, cx), DESK_Y + 120, 90, C.ink, 0.35);
      if (cx > -120) {
        game.draw.sprite(COLLEAGUE, COLPAL, cx, SEN_Y + 60, 12, { anchor: 'center' });
        for (var f = 0; f < 12; f++) {
          game.draw.rect(cx - 130 + (f % 2) * 8, SEN_Y - 130 + f * 24, 300, 22, f % 3 === 0 ? C.paperDk : C.paper);
          game.draw.rect(cx - 130 + (f % 2) * 8, SEN_Y - 130 + f * 24, 300, 3, C.white, 0.4);
        }
      }
    }
  }

  // 右: 窓口の客(すりガラス越し)
  var CUST = [
    '...qqqqqq...', '..qqqqqqqq..', '.qqqqqqqqqq.', '...ffffff...', '..ffkffkff..', '..ffffffff..',
    '...fmmmmf...', '....ffff....', '..cccccccc..', '.cccccccccc.', '.ccppcccccc.', '.ccppcccccc.', '.cccccccccc.', '.cccccccccc.'
  ];
  var CUST_HAPPY = CUST.slice(); CUST_HAPPY[6] = '...mffffm...'; CUST_HAPPY[7] = '....mmmm....';
  var CUST_SAD = CUST.slice(); CUST_SAD[4] = '..fkkffkkf..'; CUST_SAD[6] = '....mmmm....'; CUST_SAD[7] = '...mffffm...';
  function drawCustomer(t) {
    var r = docRound();
    var pal = CUST_PAL[r % CUST_PAL.length];
    var t0 = slotTime(modelBar(r), 0);
    var arrive = running && r > 0 ? Math.max(0, Math.min(1, (songT - t0) / 0.35)) : 1;
    var x = CUS_X + (1 - arrive) * 400;
    var mood = custMoodR === r ? custMood : 0;
    var spr = mood > 0 ? CUST_HAPPY : (mood < 0 ? CUST_SAD : CUST);
    var bob = Math.sin(t * 2.2 + 1) * 3 + (mood > 0 ? -Math.abs(Math.sin(t * 10)) * 10 : 0);
    game.draw.sprite(spr, { q: pal.q, f: C.skin, k: C.ink, m: '#7a3028', c: pal.c, p: C.paper }, x, CUS_Y + bob, 13, { anchor: 'center' });
    // すりガラスの仕切りと話し穴
    game.draw.rect(560, Math.round(H * 0.2), 480, COUNTER_Y0 - Math.round(H * 0.2), C.glass, 0.32);
    game.draw.rect(560, Math.round(H * 0.2), 8, COUNTER_Y0 - Math.round(H * 0.2), C.steelHi, 0.5);
    game.draw.rect(1032, Math.round(H * 0.2), 8, COUNTER_Y0 - Math.round(H * 0.2), C.steelDk);
    game.draw.rect(680, COUNTER_Y0 - 70, 180, 70, C.ink, 0.5);
    for (var g = 0; g < 5; g++) game.draw.circle(740 + g * 20, Math.round(H * 0.3), 4, C.ink, 0.5);
  }

  // カウンター(横1pxストリップで遠近を付けた天板)
  function drawCounter(t) {
    var y0 = COUNTER_Y0, y1 = COUNTER_Y1;
    for (var y = y0; y < y1; y += 4) {
      var p = (y - y0) / (y1 - y0);
      var xl = 120 - 120 * p, xr = 960 + 120 * p;
      game.draw.rect(xl, y, xr - xl, 4, Math.floor(y / 24) % 2 === 0 ? C.wood2 : '#523a2c');
    }
    for (var grain = 0; grain < 24; grain++) {
      var grainY = y0 + 17 + grain * 22;
      var grainX = 128 + (grain * 181) % 613;
      game.draw.line(grainX, grainY, grainX + 118 + grain % 3 * 32, grainY + 2, C.woodHi, 2, 0.48);
    }
    game.draw.rect(120, y0, 840, 5, C.woodHi);
    game.draw.rect(0, y1, W, 46, C.woodHi);
    game.draw.rect(0, y1, W, 6, C.brassHi, 0.6);
    game.draw.rect(0, y1 + 46, W, 10, C.ink, 0.6);
    // 灯の列(8分ごとに進む。先輩の小節=水色 / 自分の小節=琥珀)
    var bar = Math.floor(tickN / 8), slot = tickN % 8;
    var model = bar >= 1 && (bar - 1) % 2 === 0 && bar < END_BAR;
    var resp = bar >= 2 && bar % 2 === 0 && bar < END_BAR;
    for (var i = 0; i < 8; i++) {
      var on = running && i === slot && bar < END_BAR;
      var col = on ? (model ? C.cyan : (resp ? C.amber : C.steelHi)) : C.lampOff;
      game.draw.circle(boxX(i), LAMP_Y, 22, C.ink);
      game.draw.circle(boxX(i), LAMP_Y, i % 2 === 0 ? 17 : 12, col);
      if (on) game.draw.circle(boxX(i), LAMP_Y, 44, col, 0.25 * Math.max(0, lampT));
    }
  }

  // 書類と判子
  function drawDoc(t) {
    var r = docRound();
    var R = rounds[r];
    var t0 = slotTime(modelBar(r), 0);
    var slide = running && r > 0 ? Math.max(0, Math.min(1, (songT - t0) / 0.3)) : 1;
    var fl = flashT > 0;
    var sc = fl ? 1 + (flashT / HIT_STOP) * 0.08 : 1;
    var dy = DOC_Y + (1 - slide) * 300;
    var x0 = 130 - (sc - 1) * 400, wDoc = 820 * sc;
    game.draw.rect(x0 + 14, dy - 150 + 16, wDoc, 300, C.ink, 0.4);
    game.draw.rect(x0, dy - 150, wDoc, 300, fl && Math.floor(t * 20) % 2 === 0 ? C.white : C.paper);
    game.draw.rect(x0, dy - 150, wDoc, 6, C.white, 0.6);
    game.draw.line(x0 + 38, dy - 76, x0 + wDoc - 38, dy - 76, C.lineGray, 2);
    label('申請書', x0 + 184, dy - 93, 36, C.wood, 'left');
    label('受付 ' + (r + 1), x0 + wDoc - 42, dy - 93, 31, C.wood, 'right');
    for (var i = 0; i < 8; i++) {
      var bx = boxX(i);
      game.draw.rect(bx - 38, dy - 38, 76, 76, C.paperDk);
      game.draw.rect(bx - 34, dy - 34, 68, 68, C.paper);
    }
    for (var m = 0; m < R.marks.length; m++) {
      var mk = R.marks[m];
      var mx = boxX(mk.i);
      if (mk.bad) {
        game.draw.circle(mx + 10, dy + 6, 34, C.red, 0.55);
        game.draw.circle(mx - 12, dy - 8, 22, C.red, 0.45);
      } else {
        game.draw.circle(mx, dy, 30, C.red);
        game.draw.circle(mx, dy, 23, C.paper);
        label('印', mx, dy + 10, 31, C.red);
      }
    }
    // 判子(次に押す枠の上に構える)
    var k = Math.min(7, R.k);
    var sx = boxX(k);
    var down = stampT > 0 ? stampT : 0;
    var sy = dy - 70 - (1 - down) * 50;
    if (glowT > 0) game.draw.circle(sx, sy - 90, 90, C.amber, 0.25 * glowT);
    game.draw.rect(sx - 30, sy - 10, 60, 30, C.ink);
    game.draw.rect(sx - 24, sy - 80, 48, 74, fl ? C.white : C.brass);
    game.draw.rect(sx - 24, sy - 80, 12, 74, C.brassHi, 0.6);
    game.draw.rect(sx + 14, sy - 80, 10, 74, C.brassDk);
    game.draw.circle(sx, sy - 100, 36, fl ? C.white : C.brassDk);
    game.draw.circle(sx, sy - 104, 32, fl ? C.white : C.brass);
    game.draw.circle(sx - 10, sy - 114, 11, C.brassHi, 0.8);
  }

  // 手前: 朱肉と卓上ベル
  function drawFront(t) {
    game.draw.rect(PAD_X - 130, PAD_Y - 60, 260, 130, C.steelDk);
    game.draw.rect(PAD_X - 120, PAD_Y - 50, 240, 110, C.steel);
    game.draw.rect(PAD_X - 120, PAD_Y - 50, 240, 10, C.steelHi, 0.6);
    game.draw.rect(PAD_X - 100, PAD_Y - 32, 200, 76, '#7a1e18');
    game.draw.rect(PAD_X - 100, PAD_Y - 32, 200, 12, C.red, 0.6);
    var bl = bellT > 0 ? bellT : 0;
    game.draw.circle(BELL_X + 10, BELL_Y + 70, 130, C.ink, 0.45);
    game.draw.rect(BELL_X - 130, BELL_Y + 30, 260, 50, C.steelDk);
    game.draw.rect(BELL_X - 130, BELL_Y + 30, 260, 8, C.steel);
    game.draw.circle(BELL_X, BELL_Y + 30, 118, C.steelDk);
    game.draw.circle(BELL_X, BELL_Y + 24, 112, bl > 0.5 ? C.steelHi : C.steel);
    game.draw.circle(BELL_X - 34, BELL_Y - 24, 40, C.steelHi, 0.4);
    game.draw.circle(BELL_X - 44, BELL_Y - 34, 14, C.white, 0.6);
    game.draw.rect(BELL_X - 8, BELL_Y - 120 + bl * 18, 16, 40, C.brassDk);
    game.draw.circle(BELL_X, BELL_Y - 124 + bl * 18, 24, C.brass);
    game.draw.circle(BELL_X - 6, BELL_Y - 130 + bl * 18, 8, C.brassHi);
    label('ベル', BELL_X, BELL_Y + 111, 37, C.white);
    if (bl > 0) {
      game.draw.circle(BELL_X, BELL_Y, 130 + (1 - bl) * 120, C.cyan, 0.25 * bl);
      game.draw.circle(BELL_X, BELL_Y, 90 + (1 - bl) * 80, C.white, 0.2 * bl);
    }
  }

  function drawGrain() {
    for (var i = 0; i < 140; i++) game.draw.rect(game.random(0, W), game.random(HUD_H, H), 3, 3, i % 2 ? C.white : C.ink, 0.06);
  }

  function drawScene(t) {
    drawBack(t);
    drawCustomer(t);
    drawSenior(t);
    drawCounter(t);
    drawDoc(t);
    drawFront(t);
    drawGrain();
  }

  function drawHud() {
    game.draw.rect(0, 0, W, HUD_H, C.ink, 0.8);
    label('SCORE ' + score, 50, 96, 52, C.paper, 'left');
    label('BEST ' + prevBest, 50, 164, 30, C.brass, 'left');
    label(cleared + ' / ' + rounds.length, W - 50, 96, 54, C.amber, 'right');
    for (var m = 0; m < MISS_MAX; m++) game.draw.circle(W - 210 + m * 64, 160, 18, m < misses ? C.red : C.lampOff);
    if (!over) {
      var bar = Math.floor(tickN / 8);
      var prompt = bar === 0 ? '先輩と同じ数だけ押す' : bar % 2 ? '先輩の判子を数える' : '灯に合わせて押す・同じ数でベル';
      label(prompt, W / 2, HUD_H + 52, 43, bar % 2 ? C.cyan : C.brassHi);
    }
    game.draw.rect(0, HUD_H - 8, W, 8, C.lampOff);
    game.draw.rect(0, HUD_H - 8, W * Math.min(1, songT / slotTime(END_BAR, 0)), 8, C.brass);
  }

  // ---- ATTRACT: 実ロジックで 1人目をぴったり → 2人目は1つ押しすぎてMISS ----
  var demo = { t: 0, done: {}, hx: W / 2, hy: H * 0.8, lastAt: -9 };
  var DEMO_ACTS = [];
  (function() {
    for (var i = 0; i < ROUNDS[0]; i++) DEMO_ACTS.push({ at: slotTime(2, i), act: 'stamp' });
    DEMO_ACTS.push({ at: slotTime(2, ROUNDS[0]), act: 'bell' });
    for (var j = 0; j <= ROUNDS[1]; j++) DEMO_ACTS.push({ at: slotTime(4, j), act: 'stamp' });
  })();
  var DEMO_LEN = slotTime(5, 0) + 0.6 - 6 * EIGHTH;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.lastAt = -9; }
    var next = null;
    for (var i = 0; i < DEMO_ACTS.length; i++) {
      var a = DEMO_ACTS[i];
      if (demo.done[i]) continue;
      if (!next) next = a;
      if (songT + dt >= a.at - 0.005) {
        demo.done[i] = true; demo.lastAt = songT;
        if (a.act === 'stamp') stampAction(); else bellAction();
      }
    }
    var R = rounds[docRound()];
    var tx = next && next.act === 'bell' ? BELL_X + 20 : boxX(Math.min(7, R.k)) + 20;
    var ty = next && next.act === 'bell' ? BELL_Y - 110 : DOC_Y - 160;
    demo.hx += (tx - demo.hx) * Math.min(1, dt * 14);
    demo.hy += (ty - demo.hy) * Math.min(1, dt * 14);
    stepPlay(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (!rounds) initGame(true);
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (lampT > 0) lampT -= dt * 4;
    if (senStampT > 0) senStampT -= dt * 7;
    if (senBellT > 0) senBellT -= dt * 2.5;
    if (stampT > 0) stampT -= dt * 7;
    if (bellT > 0) bellT -= dt * 2.5;
    if (glowT > 0) glowT -= dt * 1.4;
    for (var i = 0; i < senMarks.length; i++) senMarks[i].t -= dt * 2.2;

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(demo.hx, demo.hy, { press: songT - demo.lastAt < 0.1, scale: 14 });
      game.draw.rect(0, 0, W, HUD_H, C.ink, 0.8);
      label(GAME_TITLE, W / 2, 112, 84 + Math.sin(t * 3) * 3, C.brass);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.cyan);
      var cy = Math.round(H * 0.96);
      game.draw.rect(W / 2 - 330, cy - 70, 660, 96, C.ink, 0.75);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, cy, 50, C.amber);
      else label('TAP TO START', W / 2, cy, 46, C.paper);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      var ry = Math.round(H * 0.22);
      game.draw.rect(70, ry, W - 140, 640, C.ink, 0.9);
      game.draw.rect(70, ry, W - 140, 8, C.brass);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, ry + 130, 100, won ? C.cyan : C.red);
      label('SCORE ' + score, W / 2, ry + 230, 58, C.paper);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, ry + 310, 34, C.cyan);
      label(cleared + ' / ' + rounds.length, W / 2, ry + 390, 52, C.amber);
      label(stampsTotal + '個', W / 2, ry + 450, 34, C.paper);
      if (won && score > prevBest) label('NEW RECORD', W / 2, ry + 540, 54, C.amber);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, ry + 540, 42, C.brass);
      if (!won) label('あと' + Math.max(1, rounds.length - cleared) + '人!', W / 2, ry - 40, 54, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, ry + 720, 40, C.paper);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, docs: cleared, stamps: stampsTotal, perfect: perfects, good: goods, miss: misses };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) startClock(0);
    } else {
      stepPlay(dt);
    }

    drawScene(t);
    drawHud();
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MID_Y - 60, 110, C.amber);
    if (over && won) label('FINISH', W / 2, MID_Y - 60, 100, C.amber);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
