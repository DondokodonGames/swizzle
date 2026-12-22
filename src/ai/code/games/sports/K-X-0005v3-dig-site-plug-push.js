// K-X-0005v3-dig-site-plug-push.js
// 発掘場の石栓押し — 三拍子の3拍目に石の栓の上へ金の印が浮かんだら次の1拍目に槌で叩いて栓を一歩押し出し、赤い×の小節は叩かずに見送る。日が沈む前に台座の外へ落とす
// 操作: 画面のどこでもタップで槌を打つ(タップの瞬間で判定)。各小節の3拍目(1拍前)に、栓の上と下の灯に次の小節の合図が出る: 金の印=次の1拍目に叩く / 赤い×=叩かない(低いうなり付き)。金の小節の1拍目の頭からのずれでPERFECT/GOOD、栓が一歩右へ進む。2拍目・3拍目や拍の間を叩く・赤い×の小節で叩くと、栓が噛んで一歩押し戻される(MISS)。金の小節を見送ると一歩ぶんの機会を失うだけ
// 終わり: 栓を8歩押して台座の右端から砂の穴へ落とせばCLEAR(判定の点+残り小節ボーナス)。14小節(132BPMの三拍子・約20秒)で夕日が地平に沈むまでに落とせなければTIME UP
// @mechanic: push_out
// @theme: dig_site_stone_plug_push
// 世界観: 夕暮れの遺跡の発掘現場で、日よけ帽の発掘者が石の台座の穴に詰まった石の栓に木の槌でのみを当て、三拍子の1拍目ごとに叩いて一歩ずつ押し出し、日が沈む前に台座の外の砂の穴へ落とす
// 残るもの: 正誤(CLEAR/TIME UP) + スコア・押し出した歩数・PERFECT/GOOD/MISS数・残った小節数
// スタイル: 90s 16bit
// @art-direction: stone
var STYLE = { bg: ['#2a1a4a', '#c8506a', '#f6a04a'], main: ['#d8b070', '#8a6a4a', '#5a8ac8'], accent: ['#ffe066', '#e83a3a'] };

(function(game) {
  // 90s 16bit: 空のグラデ+遠くの岩山(シルエット)+手前の砂丘の3層で奥行き。暗色の輪郭とハイライトのある大きめのドット絵
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    night: STYLE.bg[0], rose: STYLE.bg[1], dusk: STYLE.bg[2],
    sand: STYLE.main[0], earth: STYLE.main[1], blue: STYLE.main[2],
    gold: STYLE.accent[0], red: STYLE.accent[1],
    mesa: '#5a2a4a', mesa2: '#7a3a4a', dune: '#b8804a', dune2: '#9a6a3a', pit: '#4a3020', pitDk: '#2a1a10',
    stone: '#a89a88', stoneHi: '#d8ccb8', stoneDk: '#6a5e52', outline: '#2a2018', white: '#ffffff', ink: '#1a1018', sun: '#ffd060'
  };

  var GAME_TITLE = 'PLUG PUSH';
  var BPM = 132;
  var SPB = 60 / BPM;
  var BAR = SPB * 3;
  var TIME_LIMIT = 20.5;
  // 小節ごとの合図: G = 叩く(金の印) / R = 叩かない(赤い×)。0小節目は前奏
  var PLAN = [null, 'G', 'G', 'R', 'G', 'G', 'G', 'R', 'G', 'R', 'G', 'G', 'G', 'R', 'G'];
  var END_BAR = PLAN.length;
  var NEED = 8;
  var STEP_PX = 56;
  var PERFECT_W = 0.06;
  var GOOD_W = 0.12;
  var HIT_STOP = 0.4;
  var HUD_H = Math.round(H * 0.12);
  var HORIZON = Math.round(H * 0.4);
  var PED_X0 = 150, PED_X1 = 720, PED_Y = Math.round(H * 0.5), PED_H = 300;
  var PLUG_Y = PED_Y + 80, PLUG_H = 120, PLUG_L = 360, PLUG_X0 = 230;
  var PIT_X0 = 760;
  var DIG_X = 120, DIG_Y = Math.round(H * 0.45);
  var LAMP_Y = Math.round(H * 0.83);
  var MID_Y = Math.round(H * 0.5);

  // 砂漠のワルツ(オリジナル): 1拍目=ベース、2・3拍目=和音
  var MEL = ['D5', 'F5', 'A5', 'G5', 'E5', 'C#5', 'D5', 'A4', 'F5', 'E5', 'D5', 'C#5'];
  var BASS = ['D3', 'A2', 'Bb2', 'A2'];
  var CHORD = [['F4', 'A4'], ['E4', 'G4'], ['F4', 'Bb4'], ['E4', 'A4']];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, readyT, hitStop, flashT, lampT;
  var steps, plugX, struck, cue, cueT, swingT, strikeT, toppleT, dust;
  var score, perfects, goods, misses, passed, over, won, outroT, prevBest, milestone, tickT;

  function vol() { return demoMode ? 0.4 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; lampT = 0;
    steps = 0; plugX = PLUG_X0; struck = {}; cue = null; cueT = 0; swingT = 0; strikeT = 0; toppleT = -1; dust = [];
    score = 0; perfects = 0; goods = 0; misses = 0; passed = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false; tickT = 0;
    if (isDemo) startClock(2);
  }

  // ---- 拍クロック(1本だけ。3拍で1小節) ----
  function startClock(from) {
    running = true; beatN = from || 0; beatT = 0; songT = beatN * SPB;
    onBeat(beatN);
  }

  function onBeat(k) {
    var bar = Math.floor(k / 3), pos = k % 3;
    lampT = 1;
    if (bar >= END_BAR) return;
    if (pos === 0) {
      tone(BASS[bar % 4], SPB * 0.9, { wave: 'triangle', volume: 0.12 * vol() });
      tone(60, 0.1, { wave: 'triangle', volume: 0.16 * vol() });
      cue = PLAN[bar]; cueT = 0;
    } else {
      var ch = CHORD[bar % 4];
      tone(ch[0], SPB * 0.4, { wave: 'square', volume: 0.025 * vol() });
      tone(ch[1], SPB * 0.4, { wave: 'square', volume: 0.025 * vol() });
    }
    tone(MEL[(bar * 3 + pos) % 12], SPB * 0.8, { wave: 'triangle', volume: 0.05 * vol() });
    // 3拍目: 次の小節の合図(1拍前 = 約0.45秒前の予告に、前の拍からの影と音を重ねる)
    if (pos === 2) {
      var nx = PLAN[bar + 1];
      if (nx === 'G') { swingT = 1; tone('A5', 0.2, { wave: 'sine', volume: 0.07 * vol(), slide: 300 }); }
      else if (nx === 'R') tone(98, 0.35, { wave: 'square', volume: 0.06 * vol() });
    }
    // 日没が近い: 最後の2小節は拍ごとに時を刻む音
    if (bar >= END_BAR - 2) tone(1400, 0.03, { wave: 'square', volume: 0.04 * vol() });
  }

  // 次の小節の合図(2拍目の後半から出して 0.6秒ほど前に見せる)
  function upcoming() {
    var bar = Math.floor(beatN / 3), pos = beatN % 3;
    var into = pos + beatT / SPB;
    if (into >= 1.65) return PLAN[bar + 1] || null;
    return null;
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; onBeat(beatN); }
    songT = beatN * SPB + beatT;
    // 金の小節を見送った
    var b = Math.round(songT / BAR);
    var pb = b - 1;
    if (PLAN[pb] === 'G' && !struck[pb] && songT > pb * BAR + GOOD_W) { struck[pb] = 'pass'; passed++; }
    if (PLAN[b] === 'G' && !struck[b] && songT > b * BAR + GOOD_W) { struck[b] = 'pass'; passed++; tone(180, 0.12, { wave: 'triangle', volume: 0.05 * vol() }); }
    if (toppleT >= 0) {
      toppleT += dt;
      if (toppleT >= 0.7 && !over && !demoMode) finish(true);
      return;
    }
    if (!demoMode && !over && (songT >= END_BAR * BAR || songT > TIME_LIMIT)) finish(false);
  }

  function slip() {
    misses++;
    tone(81, 0.16, { wave: 'sawtooth', volume: 0.055 * vol(), slide: -38 });
    steps = Math.max(0, steps - 1);
    hitStop = HIT_STOP; flashT = HIT_STOP;
    game.feedback.bad(plugX + PLUG_L / 2, PLUG_Y - 120, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.45 : 0.001 });
  }

  // 槌を打つ
  function strike() {
    if (!running || over || toppleT >= 0) return;
    swingT = 0; strikeT = 1;
    var b = Math.round(songT / BAR);
    var off = songT - b * BAR;
    tone(128, 0.085, { wave: 'triangle', volume: 0.13 * vol(), slide: -61 });
    if (Math.abs(off) <= GOOD_W) {
      if (b === 0 || b >= END_BAR) return;
      if (PLAN[b] === 'G' && !struck[b]) {
        struck[b] = 'hit'; steps++;
        tone(460, 0.05, { wave: 'triangle', volume: 0.06 * vol(), slide: -170 });
        if (Math.abs(off) <= PERFECT_W) {
          perfects++; score += 150;
          game.feedback.good(plugX, PLUG_Y - 100, { text: 'PERFECT', color: C.gold, size: 50, count: 12, volume: armed ? 0.2 : 0.001 });
        } else {
          goods++; score += 80;
          game.feedback.good(plugX, PLUG_Y - 100, { text: 'GOOD', color: C.blue, size: 44, count: 7, volume: armed ? 0.16 : 0.001 });
        }
        for (var i = 0; i < 6; i++) dust.push({ x: plugX + PLUG_L, y: PLUG_Y + game.random(-40, 40), vx: game.random(60, 260), vy: game.random(-200, -40), life: 1 });
        if (!demoMode && steps === NEED / 2 && !milestone) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup(steps + ' / ' + NEED, W / 2, HORIZON - 60, { color: C.gold, size: 84 });
        }
        if (steps >= NEED) {
          toppleT = 0;
          score += (END_BAR - 1 - b) * 60;
          game.audio.play('se_break', 0.5);
        }
        return;
      }
      if (PLAN[b] === 'G') return; // 同じ小節の二度打ちは空振り
    }
    slip(); // 2・3拍目、拍の間、赤い×の小節
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      game.audio.play('se_success', 0.55);
      // 栓が落ちた祝いのワルツ(オリジナル)
      if (armed) game.audio.melody([['D5', 1], ['F5', 1], ['A5', 1], ['D6', 3]], { tempo: BPM, wave: 'triangle', volume: 0.06, bass: [['D3', 3], ['A2', 3]], bassWave: 'triangle', bassVolume: 0.1 });
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(140, 940), game.random(HUD_H + 60, PED_Y), { color: i % 2 ? C.gold : C.blue, count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) {
        game.fx.popup('NEW RECORD', W / 2, MID_Y - 260, { color: C.gold, size: 72 });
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
    strike();
    game.fx.burst(plugX - 10, PLUG_Y, { color: C.stoneHi, count: 4, speed: 160 });
  });
  game.onTap(function(x, y) {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 4, y + 5, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }

  // 層1: 空と夕日 / 層2: 遠くの岩山 / 層3: 手前の砂丘
  function drawSky(t) {
    var p = running || over ? Math.min(1, songT / (END_BAR * BAR)) : 0.15;
    game.draw.gradient(HUD_H, HORIZON + 40, [[0, C.night], [0.55, C.rose], [1, C.dusk]]);
    for (var s = 0; s < 18; s++) game.draw.rect((s * 173) % W, HUD_H + 20 + (s * 37) % 160, 4, 4, C.white, (0.2 + 0.3 * Math.abs(Math.sin(t + s))) * (0.4 + p));
    var sy = HUD_H + 120 + p * (HORIZON - HUD_H - 100);
    var late = p > (END_BAR - 2) / END_BAR;
    var pulse = late ? 0.5 + 0.5 * Math.sin(t * 12) : 0;
    game.draw.circle(860, sy, 120, C.sun, 0.12 + 0.1 * pulse);
    game.draw.circle(860, sy, 80, late ? C.red : C.sun, 0.9);
    game.draw.circle(840, sy - 20, 26, C.white, 0.3);
    // 遠くの岩山(ゆっくり揺れる陽炎)
    var sw = Math.sin(t * 0.4) * 6;
    game.draw.rect(40 + sw, HORIZON - 130, 220, 170, C.mesa);
    game.draw.rect(70 + sw, HORIZON - 170, 150, 50, C.mesa);
    game.draw.rect(420 + sw, HORIZON - 90, 300, 130, C.mesa2);
    game.draw.rect(470 + sw, HORIZON - 120, 180, 40, C.mesa2);
    game.draw.rect(880 + sw, HORIZON - 70, 220, 110, C.mesa);
    game.draw.rect(40 + sw, HORIZON - 170, 180, 6, C.rose, 0.6);
    // 手前の砂丘
    for (var d = 0; d < 7; d++) game.draw.circle(d * 190 - 40, HORIZON + 130, 190, d % 2 ? C.dune : C.dune2);
    game.draw.rect(0, HORIZON + 60, W, H - HORIZON - 60, C.dune);
    // 砂ぼこり
    for (var m = 0; m < 10; m++) {
      var mx = ((m * 131 + t * 40) % (W + 80)) - 40;
      game.draw.rect(mx, HORIZON + 80 + (m * 53) % 200 + Math.sin(t * 2 + m) * 6, 6, 6, C.sand, 0.5);
    }
  }

  // 発掘の穴・台座・砂の穴
  function drawSite(t) {
    var py0 = PED_Y - 60;
    game.draw.rect(60, py0, W - 120, PED_H + 160, C.pit);
    game.draw.rect(60, py0, W - 120, 14, C.pitDk);
    for (var l = 0; l < 4; l++) {
      var soilY = py0 + 60 + l * 90;
      for (var cell = 0; cell < 16; cell++) {
        var soilX = 60 + cell * 60;
        var edge = soilY + Math.round(Math.sin(cell * 1.2 + l) * 12);
        game.draw.rect(soilX, edge, 59, 34, l % 2 ? '#754938' : '#9a6545', 0.6);
        game.draw.rect(soilX + 9, edge + 21, 15 + cell % 4 * 3, 6, C.sand, 0.4);
      }
    }
    // 砂の穴(落とし先)
    game.draw.rect(PIT_X0 + 20, PED_Y + 120, W - PIT_X0 - 100, PED_H - 20, C.pitDk);
    game.draw.rect(PIT_X0 + 20, PED_Y + PED_H - 40, W - PIT_X0 - 100, 60, C.dune2);
    for (var g = 0; g < 4; g++) game.draw.rect(PIT_X0 + 60 + g * 50, PED_Y + PED_H - 40 - (g % 2) * 10, 30, 12, C.sand);
    // 縄張り(調査区の目印)
    game.draw.line(70, py0 - 30, W - 70, py0 - 30, C.sand, 4);
    for (var k = 0; k < 6; k++) { var kx = 70 + k * ((W - 140) / 5); game.draw.rect(kx - 5, py0 - 50, 10, 60, C.earth); game.draw.rect(kx - 5, py0 - 50, 10, 6, C.red); }
    // 台座(輪郭+ハイライト)
    game.draw.rect(PED_X0 - 6, PED_Y - 6, PED_X1 - PED_X0 + 12, PED_H + 12, C.outline);
    game.draw.rect(PED_X0, PED_Y, PED_X1 - PED_X0, PED_H, C.stone);
    game.draw.rect(PED_X0, PED_Y, PED_X1 - PED_X0, 14, C.stoneHi);
    game.draw.rect(PED_X1 - 20, PED_Y, 20, PED_H, C.stoneDk);
    for (var b = 0; b < 3; b++) {
      var bx = PED_X0 + 30 + b * 180;
      game.draw.rect(bx, PED_Y + 173, 144, 100, C.stoneDk);
      game.draw.rect(bx + 6, PED_Y + 179, 132, 88, C.stoneHi, 0.52);
      game.draw.line(bx + 22, PED_Y + 248, bx + 72, PED_Y + 197, C.stoneDk, 7);
      game.draw.line(bx + 72, PED_Y + 197, bx + 121, PED_Y + 248, C.stoneDk, 7);
      game.draw.line(bx + 42, PED_Y + 248, bx + 102, PED_Y + 248, C.stoneDk, 7);
    }
    // 栓の通る穴
    game.draw.rect(PED_X0, PLUG_Y - PLUG_H / 2 - 10, PED_X1 - PED_X0, PLUG_H + 20, C.outline);
    // 右端の目印(ここを越えると落ちる)
    game.draw.rect(PED_X1 - 6, PED_Y - 40, 12, 40, C.gold);
    // 台座の上のトカゲ: 1拍目に首を上げる
    var lx = 520, ly = PED_Y - 18;
    var nod = lampT > 0 && beatN % 3 === 0 ? 8 : 0;
    game.draw.sprite(LIZARD, LPAL, lx, ly - nod * 0.5, 6, { anchor: 'center' });
  }
  var LIZARD = ['......gg.', 'g....gkgg', '.gggggggg', '..g.g.g..'];
  var LPAL = { g: '#6a9a4a', k: C.ink };

  function drawPlug(t) {
    var fl = flashT > 0;
    var sc = fl ? 1 + (flashT / HIT_STOP) * 0.12 : 1;
    var x = plugX;
    var drop = 0, tilt = 0;
    if (toppleT >= 0) { drop = Math.min(1, toppleT / 0.6); tilt = drop; }
    var h = PLUG_H * sc;
    var y = PLUG_Y - h / 2 + drop * drop * 220;
    // 横1pxストリップで傾けて描く(落ちるときに前が下がる)
    for (var s = 0; s < PLUG_L; s += 6) {
      var sy = y + tilt * s * 0.5;
      game.draw.rect(x + s, sy - 4, 6, h + 8, C.outline);
      game.draw.rect(x + s, sy, 6, h, fl && Math.floor(t * 20) % 2 === 0 ? C.white : C.stone);
      game.draw.rect(x + s, sy + 8, 6, 12, C.stoneHi);
      game.draw.rect(x + s, sy + h - 22, 6, 16, C.stoneDk);
    }
    for (var chip = 0; chip < 11; chip++) {
      var chipX = 12 + (chip * 89) % 286;
      var chipY = 26 + (chip * 41) % 62;
      game.draw.rect(x + chipX, y + chipY + tilt * chipX * 0.5, 8 + chip % 3 * 6, 5, C.stoneDk, 0.62);
    }
    // 彫られた輪(栓の面)
    var fx = x + PLUG_L - 30, fy = y + tilt * (PLUG_L - 30) * 0.5 + h / 2;
    game.draw.circle(fx, fy, 40, C.stoneDk);
    game.draw.circle(fx, fy, 28, C.stone);
    game.draw.circle(fx, fy, 10, C.stoneDk);
  }

  // 次の小節の合図(栓の上に浮かぶ)
  function drawCue(t) {
    var nx = upcoming();
    if (!nx) return;
    var cx = plugX + 110, cy = PLUG_Y - 160 + Math.sin(t * 6) * 8;
    if (nx === 'G') {
      game.draw.circle(cx, cy, 54, C.gold, 0.3);
      game.draw.circle(cx, cy, 40, C.outline);
      game.draw.circle(cx, cy, 34, C.gold);
      for (var r = 0; r < 8; r++) { var a = r * Math.PI / 4 + t * 2; game.draw.rect(cx + Math.cos(a) * 50 - 5, cy + Math.sin(a) * 50 - 5, 10, 10, C.gold); }
      game.draw.circle(cx, cy, 14, C.white);
    } else {
      game.draw.circle(cx, cy, 50, C.red, 0.25 + 0.15 * Math.sin(t * 20));
      game.draw.line(cx - 30, cy - 30, cx + 30, cy + 30, C.outline, 22);
      game.draw.line(cx + 30, cy - 30, cx - 30, cy + 30, C.outline, 22);
      game.draw.line(cx - 30, cy - 30, cx + 30, cy + 30, C.red, 14);
      game.draw.line(cx + 30, cy - 30, cx - 30, cy + 30, C.red, 14);
    }
  }

  // 発掘者: 日よけ帽(首の覆い付き)・丸眼鏡・作業ベスト
  var DIGGER = [
    '....wwwwww....', '...wwwwwwww...', '..wwwwwwwwwww.', '..wffffffffw..', '..wfggfggffw..', '..wfgkfgkffw..',
    '..wffffffffw..', '...ffmmmff....', '....ffff......', '...vvbbbvv....', '..vvvbbbvvv...', '..vvvbbbvvv...',
    '..vvvvvvvvv...', '...pppppppp...', '...ppp..ppp...', '...ppp..ppp...', '..kkkk..kkkk..'
  ];
  var DIGGER_OOPS = DIGGER.slice(); DIGGER_OOPS[5] = '..wfkkfkkffw..'; DIGGER_OOPS[7] = '....fmmff.....';
  var DPAL = { w: '#f0ead8', f: '#e0a878', g: C.outline, k: C.ink, m: '#9a4a3a', v: '#8a7a4a', b: '#c8b88a', p: '#5a4a3a' };
  var DPAL_FLASH = { w: C.white, f: C.white, g: C.red, k: C.red, m: C.red, v: C.white, b: C.white, p: C.white };
  function drawDigger(t) {
    var fl = flashT > 0;
    var sc = 13 * (fl ? 1 + (flashT / HIT_STOP) * 0.2 : 1);
    var sway = fl ? 0 : Math.sin((songT / BAR) * Math.PI * 2) * 6;
    var bob = fl ? 0 : Math.sin(t * 2.3) * 3;
    var x = Math.min(plugX - 110, PED_X1 - 260), y = DIG_Y + 150;
    game.draw.circle(x, y + 120, 70, C.ink, 0.3);
    game.draw.sprite(fl ? DIGGER_OOPS : DIGGER, fl && Math.floor(t * 20) % 2 === 0 ? DPAL_FLASH : DPAL, x + sway, y + bob, sc, { anchor: 'center' });
    // のみ(栓の後ろに当てる)と木の槌
    var cx = plugX - 6, cy = PLUG_Y;
    game.draw.line(cx - 70, cy - 10, cx, cy, C.outline, 16);
    game.draw.line(cx - 70, cy - 10, cx, cy, '#c8c8d0', 8);
    var raised = swingT > 0 ? 1 : 0;
    var ang = strikeT > 0 ? -0.15 : (raised ? -1.9 : -0.9);
    var hx = x + 40 + sway, hy = y - 40 + bob;
    var mx = hx + Math.cos(ang) * 120, my = hy + Math.sin(ang) * 120;
    game.draw.line(hx, hy, mx, my, '#8a5a2a', 12);
    game.draw.rect(mx - 30, my - 22, 60, 44, C.outline);
    game.draw.rect(mx - 26, my - 18, 52, 36, '#a8743a');
    game.draw.rect(mx - 26, my - 18, 52, 8, '#d8a060');
  }

  // 親指ゾーン: 三拍子の灯(1拍目=大)と合図の写し
  function drawLamps(t) {
    var cur = running ? beatN % 3 : -1;
    for (var i = 0; i < 3; i++) {
      var lx = W / 2 - 220 + i * 220, r = i === 0 ? 70 : 44;
      var on = i === cur && lampT > 0;
      game.draw.circle(lx, LAMP_Y, r + 8, C.outline);
      game.draw.circle(lx, LAMP_Y, r, on ? (i === 0 ? C.gold : C.sand) : C.earth);
      label(String(i + 1), lx, LAMP_Y + 13, i === 0 ? 53 : 40, on ? C.ink : C.white);
    }
    var nx = upcoming();
    var first = W / 2 - 220;
    if (nx === 'G') game.draw.circle(first, LAMP_Y, 100 + 10 * Math.sin(t * 14), C.gold, 0.3);
    if (nx === 'R') {
      game.draw.line(first - 50, LAMP_Y - 50, first + 50, LAMP_Y + 50, C.red, 16);
      game.draw.line(first + 50, LAMP_Y - 50, first - 50, LAMP_Y + 50, C.red, 16);
    }
    if (!demoMode && !over && toppleT < 0) {
      var bar = Math.round(songT / BAR);
      var canStrike = PLAN[bar] === 'G' && !struck[bar] && Math.abs(songT - bar * BAR) <= GOOD_W;
      var guide = canStrike ? '今だ！ タップ' : nx === 'G' ? '次の1でタップ' : nx === 'R' || PLAN[bar] === 'R' ? '×：叩かずに待つ' : '金の合図を待つ';
      label(guide, W / 2, LAMP_Y - 125, 48, canStrike ? C.gold : C.white);
    }
    // 歩数の目盛り(残り)
    for (var s = 0; s < NEED; s++) {
      var sx = W / 2 - (NEED - 1) * 50 + s * 100;
      game.draw.rect(sx - 30, LAMP_Y + 140, 60, 30, C.outline);
      game.draw.rect(sx - 26, LAMP_Y + 144, 52, 22, s < steps ? C.gold : C.pit);
    }
  }

  function stepDust(dt) {
    for (var i = dust.length - 1; i >= 0; i--) {
      var d = dust[i];
      d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 500 * dt; d.life -= dt * 1.5;
      if (d.life <= 0) { dust.splice(i, 1); continue; }
      game.draw.rect(d.x, d.y, 10, 10, C.sand, d.life);
    }
  }

  function drawScene(t, dt) {
    game.draw.gradient(0, H, [[0, C.night], [0.4, C.dusk], [1, C.dune2]]);
    drawSky(t);
    drawSite(t);
    drawPlug(t);
    drawDigger(t);
    drawCue(t);
    stepDust(dt);
    drawLamps(t);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, HUD_H, C.ink, 0.8);
    label('SCORE ' + score, 50, 96, 52, C.white, 'left');
    label('BEST ' + prevBest, 50, 164, 30, C.gold, 'left');
    label(steps + ' / ' + NEED, W - 50, 96, 54, C.gold, 'right');
    label('MISS ' + misses, W - 50, 164, 30, C.red, 'right');
    var p = Math.min(1, songT / (END_BAR * BAR));
    game.draw.rect(0, HUD_H - 10, W, 10, C.pitDk);
    game.draw.rect(0, HUD_H - 10, W * (1 - p), 10, p > 0.85 ? C.red : C.sun);
  }

  // ---- ATTRACT: 実ロジックで 金の2小節をぴったり叩く → 赤い×の小節で叩いて押し戻される ----
  var demo = { t: 0, done: {}, lastAt: -9 };
  var DEMO_ACTS = [1 * BAR, 2 * BAR, 3 * BAR];
  var DEMO_LEN = 3 * BAR + 0.7 - 2 * SPB;
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.lastAt = -9; }
    stepPlay(dt);
    for (var i = 0; i < DEMO_ACTS.length; i++) {
      if (!demo.done[i] && songT + dt >= DEMO_ACTS[i] - 0.005) { demo.done[i] = true; demo.lastAt = songT; strike(); }
    }
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (steps === undefined) initGame(true);
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (lampT > 0) lampT -= dt * 3;
    if (swingT > 0) swingT -= dt * 2.2;
    if (strikeT > 0) strikeT -= dt * 6;
    var target = PLUG_X0 + steps * STEP_PX;
    plugX += (target - plugX) * Math.min(1, dt * 14);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t, dt);
      game.draw.hand(W / 2 - 200, LAMP_Y + 30, { press: songT - demo.lastAt < 0.1, scale: 14 });
      game.draw.rect(0, 0, W, HUD_H, C.ink, 0.8);
      label(GAME_TITLE, W / 2, 112, 84 + Math.sin(t * 3) * 3, C.gold);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.white);
      var cy = Math.round(H * 0.965);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, cy, 50, C.gold);
      else label('TAP TO START', W / 2, cy, 46, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t, dt);
      var ry = Math.round(H * 0.22);
      game.draw.rect(70, ry, W - 140, 600, C.ink, 0.88);
      game.draw.rect(70, ry, W - 140, 8, C.gold);
      label(won ? 'CLEAR' : 'TIME UP', W / 2, ry + 130, 100, won ? C.gold : C.red);
      label('SCORE ' + score, W / 2, ry + 230, 58, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, ry + 310, 34, C.sand);
      label(steps + ' / ' + NEED, W / 2, ry + 390, 52, C.gold);
      if (won && score > prevBest) label('NEW RECORD', W / 2, ry + 490, 54, C.gold);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, ry + 490, 42, C.gold);
      if (!won) label('あと' + Math.max(1, NEED - steps) + '歩!', W / 2, ry - 40, 54, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, ry + 680, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var barsLeft = Math.max(0, END_BAR - Math.ceil(songT / BAR));
        var stats = { score: score, steps: steps, perfect: perfects, good: goods, miss: misses, passed: passed, barsLeft: barsLeft };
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
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, HORIZON - 40, 110, C.gold);
    if (over) label(won ? 'FINISH' : 'GAME OVER', W / 2, HORIZON - 40, 100, won ? C.gold : C.red);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
