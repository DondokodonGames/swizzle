// K-DS-0060v2-chapel-choir-clap-hush.js
// 最後列のしずまり手拍子 — 周りの手拍子に合わせて打ち続け、指揮者の静止の合図が鳴った拍からは響きが戻るまで手をぴたりと止め、戻った拍の頭でまた打つ
// 操作: 画面のどこでも押すと自分の両手が打ち合わさる(押した瞬間で判定)。周りが手拍子する拍の頭で押すとPERFECT/GOOD。静止の合図の1拍前に指揮者が左手を挙げ、立てた指の数で止まる拍数(1〜4)を示す。合図の拍(音叉がチーンと鳴って右手を握る)から伴奏・手拍子・手すりの拍の灯がすべて消えるので、心の中で拍を数え、響きが戻る拍の頭で押す(戻りボーナス)。止まっている間に押す・手拍子の拍を打ち漏らす・ずれすぎはMISS。後半は止まっている間に天井からこだまの手拍子(拍の裏)が返ってくるおとり。最初の1小節は打ち漏らしてもMISSにならない
// 終わり: 7小節+締めの和音(116BPM・約15秒・静止5回)を終えて MISS 2回以内ならCLEAR(判定の点+止まり切りボーナス+戻りボーナス)。MISS 3回でGAME OVER
// @mechanic: freeze
// @theme: chapel_choir_clap_hush
// 世界観: 石造りの教会の聖歌隊の最後列で、いちばん小柄な少年が周りの手拍子に合わせて打ち続け、指揮者の静止の合図にぴたりと止まって、響きが戻る拍で再び手を合わせる
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・止まり切った回数・戻りの拍を合わせた数
// スタイル: 90s PRE-RENDER
// @art-direction: stone
var STYLE = { bg: ['#0d0a11', '#211924', '#3b2d31'], main: ['#c9a45a', '#8d8895', '#5e1f2c'], accent: ['#ffdf9a', '#ff5a3c'] };

(function(game) {
  // 90s PRE-RENDER: 動かない1枚絵の聖堂(粒状ノイズ・金属のパイプのハイライト・窓からの光の帯)。動くのはドットの人物だけ
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    dark: STYLE.bg[0], dusk: STYLE.bg[1], stone: STYLE.bg[2],
    brass: STYLE.main[0], pewter: STYLE.main[1], robe: STYLE.main[2],
    light: STYLE.accent[0], alert: STYLE.accent[1],
    stone2: '#4a3b3d', mortar: '#2a2024', glassA: '#7a5a2e', glassB: '#2f5a5e', glassC: '#5a2a3a', lead: '#120e12',
    pipeDark: '#4a4450', pipeHi: '#e8e2ee', brassDark: '#6a5226', skin: '#f0c49a', skinDark: '#a8724e',
    hair: '#2a1e1a', white: '#f4efe6', suit: '#1c1a22', ink: '#08060a',
  };

  var GAME_TITLE = 'HUSH CLAP';
  var BPM = 116;
  var SPB = 60 / BPM;
  var END_BEAT = 28;                     // 7小節。28拍目に締めの和音
  var LEAD_IN = 4;                       // 最初の1小節は打ち漏らしをMISSにしない
  var STOPS = [                          // 静止の合図: at=合図の拍 / len=止まる拍数 / echo=こだまのおとり
    { at: 6, len: 2, echo: false },
    { at: 11, len: 1, echo: false },
    { at: 13, len: 3, echo: false },
    { at: 18, len: 2, echo: true },
    { at: 21, len: 4, echo: true },
  ];
  var PERFECT_W = 0.07;
  var GOOD_W = 0.14;
  var MISS_MAX = 3;
  var HIT_STOP = 0.36;
  var TIME_LIMIT = 15;
  var HUD_H = Math.round(H * 0.12);
  var MID_Y = Math.round(H * 0.578);
  var RAIL_Y = Math.round(H * 0.756);
  var HANDS_Y = Math.round(H * 0.854);

  function stopOf(k) { for (var i = 0; i < STOPS.length; i++) if (k >= STOPS[i].at && k < STOPS[i].at + STOPS[i].len) return i; return -1; }
  function stopStarting(k) { for (var i = 0; i < STOPS.length; i++) if (STOPS[i].at === k) return i; return -1; }
  function returnOf(k) { for (var i = 0; i < STOPS.length; i++) if (STOPS[i].at + STOPS[i].len === k) return i; return -1; }
  var CLAPS = [];
  for (var cb = 0; cb < END_BEAT; cb++) if (stopOf(cb) < 0) CLAPS.push(cb);

  // 伴奏(オリジナルの聖歌風コラール、ヘ長調)。拍クロックから1拍ずつ鳴らすので、静止の拍は伴奏ごと抜ける
  var SOP = ['F5', 'A5', 'C6', 'A5', 'Bb5', 'A5', 'G5', 'F5', 'E5', 'G5', 'C6', 'Bb5', 'A5', 'G5', 'A5', 'F5'];
  var ALT = ['C5', 'F5', 'F5', 'F5', 'F5', 'F5', 'E5', 'C5', 'C5', 'E5', 'G5', 'G5', 'F5', 'E5', 'E5', 'C5'];
  var BAS = ['F3', 'F3', 'A3', 'F3', 'Bb2', 'C3', 'C3', 'A2', 'C3', 'C3', 'E3', 'C3', 'F3', 'C3', 'C3', 'F2'];

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, readyT, hitStop, flashT, res, passIdx, stopMissed;
  var clapT, nbClapT, pipeGlow, plateLit, warnT, tingT, glareT, fingerN, cutoff, echoAt, rings, returnT;
  var score, perfects, goods, misses, freezes, backs, combo, over, won, outroT, prevBest, milestone;
  var grain = [];
  (function() {
    for (var i = 0; i < 520; i++) grain.push([(i * 389) % W, 240 + ((i * 677) % 1420), 2 + (i % 3), (i % 5) * 0.03 + 0.04, i % 2]);
  })();

  function vol() { return demoMode ? 0.45 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0; res = {}; passIdx = 0; stopMissed = [];
    for (var i = 0; i < STOPS.length; i++) stopMissed.push(false);
    clapT = 0; nbClapT = 0; pipeGlow = 0; plateLit = -1; warnT = 0; tingT = 0; glareT = 0;
    fingerN = 0; cutoff = false; echoAt = -1; rings = []; returnT = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; freezes = 0; backs = 0; combo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (isDemo) startClock();
  }

  // ---- 拍クロック(1本だけ) ----
  function startClock() {
    running = true; beatN = 0; beatT = 0; songT = 0;
    onBeat(0);
  }

  function onBeat(k) {
    if (k > END_BEAT) return;
    if (k === END_BEAT) {
      // 締めの和音
      fingerN = 0; cutoff = false; plateLit = -1; pipeGlow = 1;
      if (armed) game.audio.melody([['F5', 2]], { tempo: BPM, wave: 'square', volume: demoMode ? 0.02 : 0.045, bass: [['F2', 2]], bassWave: 'triangle', bassVolume: demoMode ? 0.04 : 0.09 });
      tone('C5', 0.9, { wave: 'triangle', volume: 0.05 * vol() });
      tone('A4', 0.9, { wave: 'triangle', volume: 0.05 * vol() });
      return;
    }
    var si = stopStarting(k);
    if (si >= 0) {
      // 静止の合図: 音叉がチーンと鳴り、指揮者が右手を握る。ここから響きが戻るまで無音
      tingT = 1; cutoff = true; plateLit = -1;
      tone(1760, 0.9, { wave: 'sine', volume: 0.12 * vol() });
      tone(2637, 0.5, { wave: 'sine', volume: 0.035 * vol() });
      if (STOPS[si].echo) echoAt = (k + 1.5) * SPB;
      return;
    }
    if (stopOf(k) >= 0) return;               // 静止の途中の拍: 何も鳴らない・何も灯らない

    // 響きのある拍: 伴奏 + 周りの手拍子 + 手すりの灯 + パイプの照り返し
    var ri = returnOf(k);
    if (ri >= 0) {
      fingerN = 0; cutoff = false; returnT = 0.5;
      if (!stopMissed[ri]) {
        freezes++;
        score += 40 * STOPS[ri].len;
        game.fx.burst(540, 760, { color: C.light, count: 12, speed: 260 });
        if (!demoMode && freezes === 3 && !milestone) {
          milestone = true;
          game.audio.play('se_milestone', 0.45);
          game.fx.popup(freezes + ' / ' + STOPS.length, W / 2, 640, { color: C.light, size: 84 });
        }
      }
    }
    plateLit = k % 4; pipeGlow = 1; nbClapT = 0.16;
    var p = k % 16;
    if (armed) {
      game.audio.melody([[SOP[p], 1]], { tempo: BPM, wave: 'square', volume: demoMode ? 0.018 : (ri >= 0 ? 0.05 : 0.035), bass: [[BAS[p], 1]], bassWave: 'triangle', bassVolume: demoMode ? 0.04 : 0.085 });
      tone(ALT[p], SPB * 0.8, { wave: 'triangle', volume: (ri >= 0 ? 0.05 : 0.03) * vol() });
    }
    // 周りの手拍子(自分の手拍子より暗く低い音)
    tone(170, 0.035, { wave: 'square', volume: 0.06 * vol() });
    tone(1300, 0.02, { wave: 'square', volume: 0.025 * vol() });
    // 予告(1拍前 = 0.56秒前): 指揮者が左手を挙げて止まる拍数を指で示す + 息を吸う音 + 手すりが琥珀色に
    var ns = stopStarting(k + 1);
    if (ns >= 0) {
      fingerN = STOPS[ns].len; warnT = SPB;
      tone(220, 0.4, { wave: 'sine', volume: 0.07 * vol(), slide: 140 });
    }
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; onBeat(beatN); }
    songT = beatN * SPB + beatT;
    // こだまのおとり(拍の裏で天井から返ってくる手拍子)
    if (echoAt > 0 && songT >= echoAt) {
      echoAt = -1;
      rings.push({ x: 540 + game.random(-260, 260), y: 330, t: 0 });
      tone(150, 0.04, { wave: 'square', volume: 0.04 * vol() });
      tone(1100, 0.03, { wave: 'square', volume: 0.018 * vol() });
    }
    // 打ち漏らした手拍子の拍
    while (passIdx < CLAPS.length && songT > CLAPS[passIdx] * SPB + GOOD_W) {
      var b = CLAPS[passIdx];
      if (!res[b] && b >= LEAD_IN) { res[b] = 'miss'; missFx('drop'); }
      passIdx++;
    }
    if (!demoMode && !over && (songT > END_BEAT * SPB + 0.4 || songT > TIME_LIMIT)) finish(misses < MISS_MAX);
  }

  function handsPt() { return { x: 540, y: HANDS_Y - 40 }; }

  function missFx(why) {
    misses++; combo = 0;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    if (why === 'moved') glareT = 0.9;
    var p = handsPt();
    game.feedback.bad(p.x, p.y - 200, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.45 : 0.001 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function hit(b, off) {
    res[b] = 'hit'; combo++;
    clapT = 0.2;
    var p = handsPt();
    // 自分の手拍子(周りより明るく大きい音)
    tone(240, 0.05, { wave: 'square', volume: 0.1 * vol() });
    tone(2100, 0.03, { wave: 'square', volume: 0.05 * vol() });
    var back = returnOf(b) >= 0;
    if (Math.abs(off) <= PERFECT_W) {
      perfects++; score += 100;
      game.feedback.good(p.x, p.y - 230, { text: 'PERFECT', color: C.light, size: 50, count: 10, volume: armed ? 0.2 : 0.001 });
    } else {
      goods++; score += 50;
      game.feedback.good(p.x, p.y - 230, { text: 'GOOD', color: C.pewter, size: 44, count: 6, volume: armed ? 0.16 : 0.001 });
    }
    if (back) {
      backs++; score += 80;
      game.fx.popup('NICE', p.x, p.y - 330, { color: C.brass, size: 58 });
      if (armed) game.audio.play('se_powerup', 0.22 * vol());
    }
    if (combo > 0 && combo % 8 === 0) game.fx.popup(combo + '', 880, 1300, { color: C.light, size: 64 });
  }

  // 押した瞬間の判定(入力とデモで共通)
  function clapAction() {
    if (!running || over || hitStop > 0) return 'none';
    var b = Math.round(songT / SPB);
    if (b < 0 || b >= END_BEAT) return 'none';
    var off = songT - b * SPB;
    var si = stopOf(b);
    if (si >= 0) {
      // 静止の間に手を動かした
      clapT = 0.12;
      if (stopMissed[si]) return 'none';
      stopMissed[si] = true;
      missFx('moved');
      return 'miss';
    }
    if (res[b]) { clapT = 0.1; tone(300, 0.03, { wave: 'triangle', volume: 0.03 }); return 'none'; }
    if (Math.abs(off) <= GOOD_W) { hit(b, off); return 'ok'; }
    clapT = 0.12;
    if (b < LEAD_IN) return 'none';
    res[b] = 'miss';
    missFx('off');
    return 'miss';
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(160, 920), game.random(500, 1200), { color: i % 2 ? C.light : C.brass, count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) {
        game.fx.popup('NEW RECORD', W / 2, 820, { color: C.light, size: 72 });
        game.audio.play('se_milestone', 0.4);
      }
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力 ----
  game.onPress(function(x, y) {
    armed = true;
    if (state !== S.PLAYING || over || readyT > 0) return;
    var r = clapAction();
    if (r === 'none' && hitStop <= 0) game.fx.burst(540, HANDS_Y - 80, { color: C.pewter, count: 3, speed: 90 });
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

  // 1枚絵の聖堂: 石壁・アーチ窓(幾何学模様の色ガラス)・パイプの列・光の帯・粒状ノイズ
  function arch(cx, top, w, h, col) {
    game.draw.circle(cx, top + w / 2, w / 2, col);
    game.draw.rect(cx - w / 2, top + w / 2, w, h - w / 2, col);
  }
  function drawBackdrop(t) {
    game.draw.gradient(0, H, [[0, C.dark], [0.18, C.dusk], [0.55, C.stone], [0.8, C.dusk], [1, C.dark]]);
    // 石積み
    for (var row = 0; row < 26; row++) {
      var y = 240 + row * 48;
      game.draw.rect(0, y, W, 2, C.mortar, 0.5);
      for (var col = 0; col < 9; col++) game.draw.rect(((row % 2) * 60 + col * 120) % W, y, 2, 48, C.mortar, 0.35);
    }
    // アーチ窓 x2(色ガラスは四角と丸の幾何学模様のみ)
    var wins = [[170, 270, 190, 470], [910, 270, 190, 470]];
    for (var i = 0; i < wins.length; i++) {
      var wx = wins[i][0], wy = wins[i][1], ww = wins[i][2], wh = wins[i][3];
      arch(wx, wy - 14, ww + 28, wh + 28, C.stone2);
      arch(wx, wy, ww, wh, C.lead);
      for (var gy = 0; gy < 9; gy++) for (var gx = 0; gx < 4; gx++) {
        var px = wx - ww / 2 + 12 + gx * 43, py = wy + 70 + gy * 44;
        var g = (gx + gy + i) % 3;
        game.draw.rect(px, py, 38, 38, g === 0 ? C.glassA : g === 1 ? C.glassB : C.glassC, 0.85);
        game.draw.rect(px + 12, py + 12, 14, 14, C.light, 0.18);
      }
      game.draw.circle(wx, wy + ww / 2, ww / 2 - 14, C.glassA, 0.8);
      game.draw.circle(wx, wy + ww / 2, ww / 4, C.glassB, 0.9);
      game.draw.circle(wx, wy + ww / 2, ww / 8, C.light, 0.35);
    }
    // パイプの列(金属のハイライト)。響きのある拍に照り返す
    var glow = pipeGlow > 0 ? pipeGlow : 0;
    for (var p = 0; p < 11; p++) {
      var d = Math.abs(p - 5);
      var ph = 420 - d * 46;
      var pxx = 316 + p * 41, pyy = 690 - ph;
      game.draw.rect(pxx, pyy, 34, ph, C.pipeDark);
      game.draw.rect(pxx + 4, pyy, 8, ph, C.pewter);
      game.draw.rect(pxx + 7, pyy, 3, ph, C.pipeHi, 0.75);
      game.draw.rect(pxx + 26, pyy, 6, ph, C.ink, 0.5);
      game.draw.rect(pxx, pyy + ph - 60, 34, 10, C.ink);
      game.draw.circle(pxx + 17, pyy + ph - 30, 8, C.ink);
      if (glow > 0) game.draw.rect(pxx + 4, pyy, 26, ph, C.light, 0.12 * glow);
    }
    game.draw.rect(290, 690, 500, 40, C.brassDark);
    game.draw.rect(290, 690, 500, 8, C.brass);
    // 窓からの光の帯(ゆっくり揺らぐ)。戻りの拍には堂内がふっと明るむ
    var sh = 0.05 + 0.025 * Math.sin(t * 0.9) + (returnT > 0 ? returnT * 0.12 : 0);
    for (var s = 0; s < 3; s++) {
      for (var st = 0; st < 22; st++) {
        var f = st / 22;
        var bw = 60 + f * 40, bx = 150 + s * 40 + f * 380;
        game.draw.rect(bx, 540 + st * 44, bw, 44, C.light, sh * (1 - f * 0.6));
        game.draw.rect(W - bx - bw, 540 + st * 44, bw, 44, C.light, sh * (1 - f * 0.6));
      }
    }
    // 粒状ノイズ(静止した1枚絵の質感)
    for (var n = 0; n < grain.length; n++) {
      var gr = grain[n];
      game.draw.rect(gr[0], gr[1], gr[2], gr[2], gr[4] ? C.white : C.ink, gr[3]);
    }
    // こだまの波紋(おとり)
    for (var r = 0; r < rings.length; r++) {
      var rg = rings[r];
      var a = Math.max(0, 1 - rg.t / 0.8);
      game.draw.circle(rg.x, rg.y, 30 + rg.t * 260, C.pewter, 0.18 * a);
      game.draw.circle(rg.x, rg.y, 16 + rg.t * 160, C.pewter, 0.12 * a);
    }
  }

  // 指揮者(こちらを向く)。2フレーム: ふだん / にらむ
  var COND = [
    '....gggggg....', '...gggggggg...', '..gggffffggg..', '...fffffffff..', '...fefffeff...', '...ffffffff...',
    '....ffmmff....', '.....ffff.....', '...kkwwwwkk...', '.kkkkwbbwkkkk.', 'kkkkkwwwwkkkkk', 'kkkkkkwwkkkkkk',
    'kkkkkkkkkkkkkk', 'kkkkkkkkkkkkkk', '.kkkkkkkkkkkk.', '.kkkkkkkkkkkk.', '.kkkkk..kkkkk.', '.kkkk....kkkk.',
  ];
  var CPAL = { g: '#b8b4bc', f: C.skin, e: '#1a1418', m: '#a8584a', k: C.suit, w: C.white, b: C.robe };
  var CPAL_GLARE = { g: '#b8b4bc', f: C.skin, e: C.alert, m: '#5a2a2a', k: C.suit, w: C.white, b: C.alert };
  var COND_X = 540, COND_Y = Math.round(H * 0.484);
  // 4拍子の振り(下・左・右・上)
  var BEAT_POSE = [[0, 120], [-170, 40], [170, 40], [20, -120]];

  function drawFingers(x, y, n, col) {
    game.draw.circle(x, y + 30, 34, col);
    for (var i = 0; i < 5; i++) {
      var up = i < n;
      var fx = x - 30 + i * 15;
      if (up) game.draw.rect(fx - 6, y - 40, 13, 62, col);
      else game.draw.rect(fx - 6, y + 4, 13, 22, col);
      if (up) game.draw.circle(fx, y - 40, 6.5, col);
    }
  }

  function drawConductor(t) {
    var x = COND_X, y = COND_Y;
    var silent = cutoff || (running && stopOf(beatN) >= 0);
    var bob = silent ? 0 : Math.sin((beatT / SPB) * Math.PI) * 6;
    // 床の影
    game.draw.circle(x, y + 200, 120, C.ink, 0.35);
    var pal = glareT > 0 && Math.floor(game.time.elapsed * 14) % 2 === 0 ? CPAL_GLARE : CPAL;
    game.draw.sprite(COND, pal, x, y + 40 + bob, 12, { anchor: 'center' });
    // 右手(タクト): 振りの軌跡を拍クロックでなめらかに補間。静止中は握った手を高く止める
    var rx, ry;
    if (silent) { rx = x + 150; ry = y - 150; }
    else {
      var cur = BEAT_POSE[beatN % 4], nxt = BEAT_POSE[(beatN + 1) % 4];
      var k = Math.min(1, beatT / SPB);
      var e = k * k * (3 - 2 * k);
      rx = x + 40 + cur[0] + (nxt[0] - cur[0]) * e;
      ry = y - 60 + cur[1] + (nxt[1] - cur[1]) * e;
    }
    game.draw.line(x + 70, y - 20, rx, ry, C.suit, 26);
    game.draw.circle(rx, ry, silent ? 24 : 20, C.skin);
    if (silent) game.draw.circle(rx, ry, 24, C.skinDark, 0.35);
    else game.draw.line(rx, ry, rx + 30, ry - 90, C.white, 6);
    // 音叉の響き(合図)
    if (tingT > 0) {
      game.draw.circle(rx, ry, 40 + (1 - tingT) * 120, C.light, 0.35 * tingT);
      game.draw.circle(rx, ry, 20 + (1 - tingT) * 60, C.white, 0.5 * tingT);
    }
    // 左手: 予告から静止の間、止まる拍数を指で示す(数えては減らない)
    var lx = x - 150, ly = y - 130;
    if (fingerN > 0) {
      var rise = warnT > 0 ? 1 - Math.max(0, warnT / SPB - 0.5) * 2 : 1;
      ly = y - 30 - rise * 110;
      game.draw.line(x - 70, y - 20, lx, ly + 30, C.suit, 26);
      game.draw.circle(lx, ly + 10, 70, C.light, 0.12 + 0.06 * Math.sin(game.time.elapsed * 10));
      drawFingers(lx, ly, fingerN, C.skin);
    } else {
      game.draw.line(x - 70, y - 20, x - 120, y + 90, C.suit, 26);
      game.draw.circle(x - 120, y + 100, 20, C.skin);
    }
  }

  // 前列の聖歌隊(後ろ姿)。響きのある拍に小さく揺れる
  function drawFrontRows() {
    var b = nbClapT > 0 ? 5 : 0;
    var rowA = [150, 345, 540, 735, 930], rowB = [245, 440, 640, 835];
    for (var i = 0; i < rowA.length; i++) {
      var x = rowA[i], y = 1200 - (i % 2 ? b : 0);
      game.draw.circle(x, y + 80, 92, C.robe);
      game.draw.rect(x - 92, y + 80, 184, 90, C.robe);
      game.draw.rect(x - 60, y + 22, 120, 22, C.white);
      game.draw.circle(x, y - 10, 46, C.hair);
      game.draw.circle(x - 14, y - 30, 14, '#4a3a30', 0.6);
    }
    for (var j = 0; j < rowB.length; j++) {
      var x2 = rowB[j], y2 = 1330 - (j % 2 ? 0 : b);
      game.draw.circle(x2, y2 + 80, 100, '#4a1822');
      game.draw.rect(x2 - 100, y2 + 80, 200, 80, '#4a1822');
      game.draw.rect(x2 - 64, y2 + 20, 128, 24, C.white);
      game.draw.circle(x2, y2 - 14, 50, C.hair);
    }
  }

  // 両隣の団員(手拍子する手だけ見える)
  function drawNeighbors() {
    var shut = nbClapT > 0;
    for (var s = 0; s < 2; s++) {
      var x = s === 0 ? 70 : W - 70;
      var dir = s === 0 ? 1 : -1;
      game.draw.rect(x - 90, 1480, 180, 260, C.robe);
      game.draw.rect(x - 90 + (dir > 0 ? 120 : 0), 1480, 60, 260, '#3a1018');
      var gap = shut ? 0 : 34;
      game.draw.circle(x + dir * 70, 1520 - gap, 30, C.skin);
      game.draw.circle(x + dir * 70, 1560 + gap, 30, C.skinDark);
      if (shut) game.draw.circle(x + dir * 70, 1540, 50, C.light, 0.18);
    }
  }

  // 手すりの拍の灯(4枚の真鍮の板)。予告で琥珀に、静止の間は全部消える
  function drawRail() {
    var y = RAIL_Y;
    game.draw.rect(140, y - 8, 800, 52, C.brassDark);
    game.draw.rect(140, y - 8, 800, 8, C.brass);
    game.draw.rect(140, y + 36, 800, 6, C.ink, 0.6);
    for (var i = 0; i < 4; i++) {
      var x = 230 + i * 207;
      var lit = plateLit === i && pipeGlow > 0;
      game.draw.rect(x - 70, y + 4, 140, 26, C.ink);
      if (lit) {
        game.draw.rect(x - 66, y + 8, 132, 18, warnT > 0 ? C.alert : C.light, 0.5 + pipeGlow * 0.5);
        game.draw.circle(x, y + 17, 70, warnT > 0 ? C.alert : C.light, 0.12 * pipeGlow);
      } else {
        game.draw.rect(x - 66, y + 8, 132, 18, C.brassDark, 0.6);
      }
    }
  }

  // 自分の両手(一人称)。2フレーム: 開き / 打ち合わせ
  var HAND = [
    '....oo.oo....', '...oSSoSSoo..', '..ooSSoSSoSo.', '.oSoSSoSSoSo.', '.oSoSSoSSoSo.', '.oSoSSSSSSSo.', 'oSSoSSSSSSSo.',
    'oSSSoSSSSSSo.', '.oSSSSSSSSSo.', '..oSSSSSSSo..', '..oSSSSSSSo..', '..owwwwwwwo..', '..owwwwwwwo..', '..orrrrrrro..', '..orrrrrrro..',
  ];
  var HPAL = { o: C.skinDark, S: C.skin, w: C.white, r: C.robe };
  var HPAL_FLASH = { o: '#ffffff', S: '#ffffff', w: '#ffffff', r: C.alert };
  function drawOwnHands(t) {
    var shut = clapT > 0;
    var stop = flashT > 0;
    var sc = 13 * (stop ? 1 + (flashT / HIT_STOP) * 0.25 : 1);
    var pal = stop && Math.floor(t * 20) % 2 === 0 ? HPAL_FLASH : HPAL;
    var gap = shut ? 46 : 170;
    var sway = Math.sin(t * 2.2) * 4;
    game.draw.circle(540, HANDS_Y + 150, 260, C.ink, 0.35);
    game.draw.sprite(HAND, pal, 540 - gap + sway, HANDS_Y, sc, { anchor: 'center', flipX: true });
    game.draw.sprite(HAND, pal, 540 + gap + sway, HANDS_Y, sc, { anchor: 'center' });
    if (shut && !stop) game.draw.circle(540, HANDS_Y - 80, 90, C.light, 0.25);
    if (running && !over) {
      var beat = Math.floor(songT / SPB);
      var hush = stopOf(beat) >= 0;
      var cue = !hush && beat >= 0 && beat < END_BEAT && !res[beat] &&
        songT - beat * SPB <= GOOD_W && hitStop <= 0;
      label(hush ? '響きが戻るまで待つ' : cue ? 'いま手拍子' : '歌の拍に合わせてタップ',
        540, HANDS_Y + 230, 42, cue ? C.light : C.white);
    }
  }

  function drawScene(t) {
    drawBackdrop(t);
    drawConductor(t);
    drawFrontRows();
    // 静止の間は堂内がしんと暗くなる
    if (cutoff) game.draw.rect(0, 240, W, 1680, C.ink, 0.22);
    drawRail();
    drawNeighbors();
    drawOwnHands(t);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, HUD_H + 0, C.ink, 0.7);
    label('SCORE ' + score, 50, 96, 52, C.white, 'left');
    label('BEST ' + prevBest, 50, 164, 30, C.brass, 'left');
    label(freezes + ' / ' + STOPS.length, W - 50, 96, 54, C.light, 'right');
    for (var m = 0; m < MISS_MAX; m++) game.draw.circle(W - 210 + m * 64, 160, 18, m < misses ? C.alert : '#3a3040');
    game.draw.rect(0, 222, W, 8, '#3a3040');
    game.draw.rect(0, 222, W * Math.min(1, songT / (END_BEAT * SPB)), 8, C.brass);
  }

  // ---- ATTRACT: 実ロジックで 手拍子 → 2拍止まる → 戻りで打つ → 1拍止まる → 3拍止まる途中で動いてMISS → 戻りで打つ ----
  var demo = { t: 0, press: 0, done: {} };
  var DEMO_BEATS = 19;
  var DEMO_TAPS = [0, 1, 2, 3, 4, 5, 8, 9, 10, 12, 14.1, 16, 17];
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % (DEMO_BEATS * SPB);
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; }
    for (var i = 0; i < DEMO_TAPS.length; i++) {
      var b = DEMO_TAPS[i];
      if (!demo.done[b] && songT + dt >= b * SPB - 0.005) { demo.done[b] = true; demo.press = 0.18; clapAction(); }
    }
    stepPlay(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (clapT > 0) clapT -= dt;
    if (nbClapT > 0) nbClapT -= dt;
    if (pipeGlow > 0) pipeGlow -= dt * 2.4;
    if (warnT > 0) warnT -= dt;
    if (tingT > 0) tingT -= dt * 1.4;
    if (glareT > 0) glareT -= dt;
    if (returnT > 0) returnT -= dt;
    if (demo.press > 0) demo.press -= dt;
    for (var r = rings.length - 1; r >= 0; r--) { rings[r].t += dt; if (rings[r].t > 0.8) rings.splice(r, 1); }

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(560, HANDS_Y - 40, { press: demo.press > 0, scale: 14 });
      game.draw.rect(0, 0, W, HUD_H + 0, C.ink, 0.7);
      label(GAME_TITLE, W / 2, 112, 88 + Math.sin(t * 3) * 3, C.light);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 192, 36, C.brass);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, MID_Y, 50, C.alert);
      else label('TAP TO START', W / 2, MID_Y, 46, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      var ry = 420;
      game.draw.rect(70, ry, W - 140, 600, C.ink, 0.88);
      game.draw.rect(70, ry, W - 140, 8, C.brass);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, ry + 130, 100, won ? C.light : C.alert);
      label('SCORE ' + score, W / 2, ry + 230, 58, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, ry + 310, 34, C.pewter);
      label(freezes + ' / ' + STOPS.length + '   NICE ' + backs, W / 2, ry + 380, 44, C.brass);
      if (won && score > prevBest) label('NEW RECORD', W / 2, ry + 480, 54, C.light);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, ry + 480, 42, C.brass);
      if (!won) label('あと' + Math.max(1, STOPS.length - freezes) + '回!', W / 2, ry - 50, 54, C.alert);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, MID_Y + 10, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, perfect: perfects, good: goods, miss: misses, freezes: freezes, backs: backs };
        if (won) game.end.success(score, stats);
        else game.end.failure(stats);
      }
    } else if (readyT > 0) {
      readyT -= dt;
      if (readyT <= 0) startClock();
    } else {
      stepPlay(dt);
    }

    drawScene(t);
    drawHud();
    if (readyT > 0) label(readyT > 0.35 ? 'READY?' : 'GO!', W / 2, MID_Y, 110, C.light);
    if (over && won) label('FINISH', W / 2, MID_Y, 100, C.light);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
