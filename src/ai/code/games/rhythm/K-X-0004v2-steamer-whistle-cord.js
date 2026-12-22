// K-X-0004v2-steamer-whistle-cord.js
// 蒸気船の汽笛綱 — 信号盤に連なった玉の拍数ぶん汽笛の綱を引き下ろし続け、連なりの終わりの拍で手を戻す。霧で伴奏と針が消える区間も拍を数えて吹き分ける
// 操作: 画面のどこでも押して指を下へ引き下ろすと綱が下がり汽笛が鳴る(引き下ろしが線を越えた瞬間で判定。押しただけでは鳴らない)。指を離すか上へ戻すと汽笛が止まる(その瞬間で判定)。右の信号盤(8拍で一周)を針が回り、玉の連なりの先頭(白い輪)に針が来た拍の頭で引き、終わり(四角)の拍の頭で戻す。引く・戻すとも拍の頭からのずれでPERFECT/GOOD。早引き・引き遅れ・早戻し・引きすぎはMISS、玉の無い所で吹くのもMISS。青い連なりは霧の区間: 1拍前に伝声管から船橋の鐘が2回鳴り霧が盤を覆って、伴奏・針・拍の灯・玉の進みが消えるので自分で拍を数える
// 終わり: 6本の汽笛(2拍→3拍→4拍→霧の3拍→2拍→霧の4拍、128BPM・32拍・15秒)を吹き終えて MISS 2回以内ならCLEAR(判定の点+吹き切りボーナス、霧の回は2倍)。MISS 3回でGAME OVER
// @mechanic: hold_duration
// @theme: steamer_whistle_cord
// 世界観: 河口を行く蒸気船の汽笛室で、当番の船員が船橋の信号盤に示された玉の数の拍だけ汽笛の綱を引き下ろし続け、霧で伴奏の消える間も拍を数えて汽笛を吹き分ける
// 残るもの: 正誤(CLEAR/GAME OVER) + スコア・PERFECT/GOOD/MISS数・吹き切った汽笛の数・霧の中で吹き切った数
// スタイル: 70s MONO
// @art-direction: water
var STYLE = { bg: ['#000000', '#05080a', '#0b1012'], main: ['#f2f2ea', '#ffb63a', '#62ff8e'], accent: ['#ff4a3a', '#46c4ff'] };

(function(game) {
  // 70s MONO: 黒地に白ドット。画面の帯ごとにセロハンの単色(上=琥珀・中=白・下=緑)。霧の区間だけ青のセロハン。
  // 伴奏は矩形波の単音+三角波のベース。霧の間は無音にして緊張を作る
  var W = game.canvas.width;
  var H = game.canvas.height;
  var C = {
    black: STYLE.bg[0], bg2: STYLE.bg[1], bg3: STYLE.bg[2],
    white: STYLE.main[0], amber: STYLE.main[1], green: STYLE.main[2],
    red: STYLE.accent[0], blue: STYLE.accent[1],
    dim: '#4a4a44', dimG: '#1f5a32', dimA: '#5a4018', dimB: '#1a4a66', gray: '#a4a49a', wall: '#070a0b'
  };

  var GAME_TITLE = 'STEAM WHISTLE';
  var BPM = 128;
  var SPB = 60 / BPM;
  var TIME_LIMIT = 15;
  var END_BEAT = 32;
  var PERFECT_W = 0.07;
  var GOOD_W = 0.14;
  var MISS_MAX = 3;
  var HIT_STOP = 0.4;
  var PULL_D = 64;
  // 汽笛の注文: a = 引く拍、b = 戻す拍(拍番号)。fog = 霧の区間の回
  var HOLDS_DEF = [
    { a: 2, b: 4 }, { a: 6, b: 9 }, { a: 10, b: 14 },
    { a: 17, b: 20, fog: true }, { a: 22, b: 24 }, { a: 26, b: 30, fog: true }
  ];
  var FOGS = [[16, 21], [26, 31]];   // 伴奏が抜ける拍(両端含む)
  var HUD_H = Math.round(H * 0.12);
  var ROOF_Y = Math.round(H * 0.25);
  var BAND_MID = Math.round(H * 0.62);
  var FLOOR_Y = Math.round(H * 0.84);
  var DX = 650, DY = Math.round(H * 0.42), DR = 240;
  var CORD_X = 200;
  var WHX = CORD_X, WHY = Math.round(H * 0.17);
  var HANDLE_Y = Math.round(H * 0.79);
  var SX = 410, SY = Math.round(H * 0.69);
  var PX = 900, PY = Math.round(H * 0.68);
  var TUBE_X = 470, TUBE_Y = Math.round(H * 0.33);
  var MID_Y = Math.round(H * 0.5);

  // 伴奏(オリジナル): 16拍で一巡。0 は休み
  var MEL = ['D5', 0, 'F#5', 'A5', 'G5', 0, 'E5', 0, 'D5', 0, 'B4', 'D5', 'E5', 'F#5', 'E5', 0];
  var BASS = ['D3', 'A2', 'D3', 'A2', 'G2', 'D3', 'A2', 'E3', 'B2', 'F#2', 'G2', 'D3', 'A2', 'E3', 'A2', 'C#3'];

  var STARS = [];
  (function() {
    for (var i = 0; i < 34; i++) STARS.push([(i * 263) % W, HUD_H + 10 + ((i * 71) % (ROOF_Y - HUD_H - 70)), i * 0.7]);
  })();

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var armed = false;

  var demoMode, running, beatN, beatT, songT, halfDone, readyT, hitStop, flashT;
  var holds, hIdx, open, grab, pullY, puffT, whT, puffs, beatGlow, tubeT;
  var score, perfects, goods, misses, blown, fogBlown, combo, maxCombo, over, won, outroT, prevBest, milestone;

  function vol() { return demoMode ? 0.4 : 1; }
  function tone(f, d, o) { if (armed) game.audio.tone(f, d, o); }

  function initGame(isDemo) {
    demoMode = !!isDemo;
    running = false; beatN = 0; beatT = 0; songT = 0; halfDone = false;
    readyT = isDemo ? 0 : 0.8;
    hitStop = 0; flashT = 0;
    holds = [];
    for (var i = 0; i < HOLDS_DEF.length; i++) {
      var d = HOLDS_DEF[i];
      holds.push({ a: d.a, b: d.b, press: d.a * SPB, release: d.b * SPB, fog: !!d.fog, state: 'pending' });
    }
    hIdx = 0; open = false; grab = null; pullY = 0; puffT = 0; whT = 0; puffs = []; beatGlow = 0; tubeT = 0;
    score = 0; perfects = 0; goods = 0; misses = 0; blown = 0; fogBlown = 0; combo = 0; maxCombo = 0;
    over = false; won = false; outroT = 0; prevBest = game.best; milestone = false;
    if (isDemo) startClock();
  }

  // ---- 拍クロック(1本だけ) ----
  function startClock() {
    running = true; beatN = 0; beatT = 0; songT = 0;
    onBeat(0);
  }

  function inFog(k) {
    for (var i = 0; i < FOGS.length; i++) if (k >= FOGS[i][0] && k <= FOGS[i][1]) return true;
    return false;
  }
  function fogEve(k) {
    for (var i = 0; i < FOGS.length; i++) if (k === FOGS[i][0] - 1) return true;
    return false;
  }
  // 霧の濃さ: 入る1拍前から寄せ、明ける拍で晴れる
  function fogLevel(bp) {
    var lv = 0;
    for (var i = 0; i < FOGS.length; i++) {
      var s = FOGS[i][0], e = FOGS[i][1] + 1;
      if (bp >= s - 1 && bp < s) lv = Math.max(lv, (bp - (s - 1)) * 0.7);
      else if (bp >= s && bp < e) lv = 1;
      else if (bp >= e && bp < e + 0.5) lv = Math.max(lv, 1 - (bp - e) * 2);
    }
    return lv;
  }

  function onBeat(k) {
    halfDone = false;
    if (k >= END_BEAT) {
      // 霧明けの締め: 汽笛に応える船橋の和音
      if (armed) game.audio.melody([['D5', 1], ['A5', 2]], { tempo: BPM, wave: 'square', volume: 0.05 * vol(), bass: [['D3', 3]], bassWave: 'triangle', bassVolume: 0.09 * vol() });
      return;
    }
    if (!inFog(k)) {
      beatGlow = 1;
      var m = MEL[k % 16];
      if (m) tone(m, SPB * 0.55, { wave: 'square', volume: 0.045 * vol() });
      tone(BASS[k % 16], SPB * 0.8, { wave: 'triangle', volume: 0.11 * vol() });
      if (k % 4 === 0) tone(70, 0.09, { wave: 'triangle', volume: 0.16 * vol() });
    }
    if (fogEve(k)) { tubeT = 1; tone('E6', 0.12, { wave: 'square', volume: 0.06 * vol() }); }
  }

  function stepPlay(dt) {
    if (!running) return;
    beatT += dt;
    while (beatT >= SPB) { beatT -= SPB; beatN++; onBeat(beatN); }
    if (!halfDone && beatT >= SPB / 2) {
      halfDone = true;
      // 裏拍: 機関のシュッ(霧の間は止む)。霧の前の拍は鐘の2打目
      if (!inFog(beatN) && beatN < END_BEAT) tone(1900, 0.025, { wave: 'square', volume: 0.018 * vol() });
      if (fogEve(beatN)) tone('E6', 0.12, { wave: 'square', volume: 0.06 * vol() });
    }
    songT = beatN * SPB + beatT;
    var h = holds[hIdx];
    if (h) {
      if (h.state === 'pending' && songT > h.press + GOOD_W) { h.state = 'failed'; missFx(); }
      else if (h.state === 'holding' && songT > h.release + GOOD_W) { h.state = 'failed'; missFx(); }
      if (h.state === 'failed' && songT > h.release + GOOD_W) hIdx++;
    }
    if (!demoMode && !over && (songT >= END_BEAT * SPB + 0.25 || songT > TIME_LIMIT + 0.6)) finish(misses < MISS_MAX);
  }

  function missFx() {
    misses++; combo = 0;
    hitStop = HIT_STOP; flashT = HIT_STOP;
    game.feedback.bad(CORD_X + 120, HANDLE_Y - 200, { text: 'MISS', shake: demoMode ? 4 : 12, volume: armed ? 0.45 : 0.001 });
    if (!demoMode && misses >= MISS_MAX) finish(false);
  }

  function judge(off, x, y, pts) {
    if (Math.abs(off) <= PERFECT_W) {
      perfects++; score += pts;
      game.feedback.good(x, y, { text: 'PERFECT', color: C.white, size: 50, count: 10, volume: armed ? 0.2 : 0.001 });
      return;
    }
    goods++; score += Math.round(pts / 2);
    game.feedback.good(x, y, { text: 'GOOD', color: C.green, size: 44, count: 6, volume: armed ? 0.16 : 0.001 });
  }

  // 綱が線を越えた瞬間(汽笛が開く)
  function pressAction() {
    if (!running || over) return;
    open = true; puffT = 0; whT = 0;
    var h = holds[hIdx];
    if (h && h.state === 'failed' && songT < h.release + GOOD_W) return; // 失敗した回の間は咳き込むだけ
    if (h && h.state === 'pending') {
      var off = songT - h.press;
      if (Math.abs(off) <= GOOD_W) {
        h.state = 'holding';
        judge(off, DX, DY - DR - 60, h.fog ? 200 : 100);
        return;
      }
      if (off < 0 && off > -SPB) { h.state = 'failed'; missFx(); return; } // 早引き
    }
    missFx(); // 玉の無い所で吹いた
  }

  // 綱を戻した瞬間(汽笛が閉じる)
  function releaseAction() {
    if (!open) return;
    open = false;
    if (!running || over) return;
    var h = holds[hIdx];
    if (!h || h.state !== 'holding') return;
    var off = songT - h.release;
    if (Math.abs(off) <= GOOD_W) {
      h.state = 'done'; hIdx++; blown++; combo++; maxCombo = Math.max(maxCombo, combo);
      if (h.fog) fogBlown++;
      judge(off, DX, DY + DR + 70, h.fog ? 300 : 150);
      score += (h.b - h.a) * 40 * (h.fog ? 2 : 1);
      game.fx.burst(WHX, WHY - 40, { color: C.white, count: 18, speed: 360 });
      if (h.fog) game.fx.popup('NICE', DX, DY, { color: C.blue, size: 64 });
      if (!demoMode && blown === 3 && !milestone) {
        milestone = true;
        game.audio.play('se_milestone', 0.45);
        game.fx.popup(blown + ' / ' + holds.length, W / 2, MID_Y - 120, { color: C.amber, size: 84 });
      }
      return;
    }
    if (off < -GOOD_W) { h.state = 'failed'; missFx(); } // 早戻し
  }

  function finish(ok) {
    if (over) return;
    over = true; won = ok; outroT = 1.6; running = false; open = false; grab = null;
    game.audio.stopBgm();
    if (ok) {
      score += (MISS_MAX - misses) * 100;
      game.audio.play('se_success', 0.55);
      for (var i = 0; i < 5; i++) game.fx.burst(game.random(120, 960), game.random(HUD_H + 40, ROOF_Y + 200), { color: i % 2 ? C.white : C.amber, count: 22, speed: 420 });
      if (score > prevBest && prevBest > 0) {
        game.fx.popup('NEW RECORD', W / 2, MID_Y - 200, { color: C.amber, size: 72 });
        game.audio.play('se_powerup', 0.4);
      }
    } else {
      game.audio.play('se_failure', 0.5);
    }
  }

  // ---- 入力: 押して下へ引き下ろす ----
  game.onPress(function(x, y) {
    armed = true;
    if (state !== S.PLAYING || over || readyT > 0) return;
    grab = { y0: y }; pullY = 0;
    game.audio.tone(180, 0.05, { wave: 'triangle', volume: 0.05 });
  });
  game.onMove(function(x, y) {
    if (state !== S.PLAYING || !grab || over) return;
    pullY = Math.max(0, Math.min(150, y - grab.y0));
    if (!open && pullY >= PULL_D) {
      pressAction();
      game.fx.burst(CORD_X, HANDLE_Y + pullY, { color: C.green, count: 4, speed: 120 });
    } else if (open && pullY < PULL_D * 0.35) {
      releaseAction();
      game.audio.tone(320, 0.04, { wave: 'triangle', volume: 0.04 });
    }
  });
  game.onRelease(function(x, y) {
    if (state !== S.PLAYING) { grab = null; return; }
    if (open) { releaseAction(); game.audio.tone(300, 0.05, { wave: 'triangle', volume: 0.04 }); }
    grab = null; pullY = 0;
  });
  game.onTap(function(x, y) {
    armed = true;
    if (state === S.ATTRACT) { game.audio.play('se_coin'); state = S.PLAYING; initGame(false); return; }
    if (state === S.RESULT) { game.audio.play('se_tap', 0.3); state = S.ATTRACT; initGame(true); demo.t = 0; return; }
  });

  // ---- 汽笛の湯気と音 ----
  function stepPuffs(dt) {
    var h = holds[hIdx];
    var blowing = open && h && h.state === 'holding';
    if (open && running) {
      puffT -= dt;
      if (puffT <= 0) {
        puffT = blowing ? 0.05 : 0.13;
        puffs.push({ x: WHX + 6, y: WHY - 40, vx: game.random(40, 110), vy: blowing ? -260 : -90, r: blowing ? 16 : 7, life: 1, good: blowing });
      }
      whT -= dt;
      if (whT <= 0) {
        whT = blowing ? 0.11 : 0.17;
        if (blowing) {
          tone(349, 0.16, { wave: 'triangle', volume: 0.06 * vol() });
          tone(523, 0.13, { wave: 'sine', volume: 0.035 * vol() });
        } else {
          tone(98, 0.1, { wave: 'square', volume: 0.025 * vol() });
        }
      }
    }
    for (var i = puffs.length - 1; i >= 0; i--) {
      var p = puffs[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += 34 * dt; p.life -= dt * 1.1;
      if (p.life <= 0 || p.y < HUD_H - 40) puffs.splice(i, 1);
    }
  }

  // ---- 描画 ----
  function label(str, x, y, sz, col, align) {
    game.draw.text(str, x + 3, y + 4, { size: sz, color: C.black, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: col, bold: true, align: align || 'center' });
  }
  function dotLine(x1, y1, x2, y2, step, sz, col, a) {
    var dx = x2 - x1, dy = y2 - y1;
    var n = Math.max(1, Math.floor(Math.sqrt(dx * dx + dy * dy) / step));
    for (var i = 0; i <= n; i++) game.draw.rect(x1 + dx * i / n - sz / 2, y1 + dy * i / n - sz / 2, sz, sz, col, a);
  }
  function beatXY(bp, rr) {
    var a = -Math.PI / 2 + ((bp % 8) / 8) * Math.PI * 2;
    return [DX + Math.cos(a) * rr, DY + Math.sin(a) * rr];
  }

  // 屋根の上: 星・岸の灯・煙突・汽笛
  function drawSky(t) {
    for (var i = 0; i < STARS.length; i++) {
      var s = STARS[i];
      game.draw.rect(s[0], s[1], 4, 4, C.white, 0.15 + 0.4 * Math.abs(Math.sin(t * 1.1 + s[2])));
    }
    // 岸の丘と灯(ゆっくり流れる)
    var off = (t * 24) % 60;
    for (var x = -60; x < W + 60; x += 20) {
      var hy = ROOF_Y - 40 - Math.abs(Math.sin((x + t * 24) * 0.006)) * 50;
      game.draw.rect(x - off + 60, hy, 6, 6, C.dim);
    }
    for (var l = 0; l < 6; l++) game.draw.rect(((l * 211 - t * 24) % (W + 100) + W + 100) % (W + 100) - 50, ROOF_Y - 52, 6, 6, C.amber, 0.5 + 0.4 * Math.sin(t * 3 + l));
    // 煙突と煙
    game.draw.rect(560, ROOF_Y - 210, 110, 210, C.bg3);
    dotLine(560, ROOF_Y - 210, 560, ROOF_Y, 14, 5, C.white, 0.8);
    dotLine(670, ROOF_Y - 210, 670, ROOF_Y, 14, 5, C.white, 0.8);
    game.draw.rect(552, ROOF_Y - 222, 126, 16, C.white);
    for (var k = 0; k < 8; k++) {
      var ph = (t * 0.45 + k / 8) % 1;
      game.draw.circle(615 - ph * 420, ROOF_Y - 238 - ph * 10 + Math.sin(ph * 7 + k) * 8, 10 + ph * 26, C.gray, 0.28 * (1 - ph));
    }
    // 汽笛(綱の真上)
    var h = holds[hIdx];
    var blowing = open && h && h.state === 'holding';
    var jit = blowing ? Math.sin(t * 90) * 3 : 0;
    var fl = flashT > 0 && Math.floor(t * 20) % 2 === 0;
    game.draw.rect(WHX - 10, WHY + 60, 20, ROOF_Y - WHY - 60, C.gray);
    game.draw.rect(WHX - 34 + jit, WHY - 40, 68, 110, fl ? C.white : C.bg3);
    dotLine(WHX - 34 + jit, WHY - 40, WHX - 34 + jit, WHY + 70, 12, 6, C.white, 0.9);
    dotLine(WHX + 34 + jit, WHY - 40, WHX + 34 + jit, WHY + 70, 12, 6, C.white, 0.9);
    for (var b = 0; b < 3; b++) dotLine(WHX - 34 + jit, WHY + b * 34, WHX + 34 + jit, WHY + b * 34, 10, 4, C.white, 0.7);
    game.draw.rect(WHX - 40 + jit, WHY - 30, 80, 8, blowing ? C.white : C.dim);
    game.draw.circle(WHX + jit, WHY - 52, 14, C.white);
    // 湯気
    for (var p = 0; p < puffs.length; p++) {
      var q = puffs[p];
      game.draw.circle(q.x, q.y, q.r, q.good ? C.white : C.gray, (q.good ? 0.55 : 0.35) * q.life);
    }
    // 屋根(リベットの列)
    game.draw.rect(0, ROOF_Y, W, 14, C.bg3);
    dotLine(0, ROOF_Y, W, ROOF_Y, 16, 6, C.white, 0.8);
  }

  // 汽笛室の中: 壁・伝声管・丸窓・床
  function drawRoom(t) {
    game.draw.gradient(ROOF_Y + 14, H, [[0, '#242623'], [0.6, '#111819'], [1, C.wall]]);
    for (var seam = ROOF_Y + 140; seam < FLOOR_Y; seam += 226) {
      game.draw.line(0, seam, W, seam, '#070c0c', 5);
      game.draw.line(0, seam + 6, W, seam + 6, '#3d4136', 2);
    }
    for (var sx = 30; sx < W; sx += 270) dotLine(sx, ROOF_Y + 40, sx, FLOOR_Y - 20, 26, 4, C.dim);
    // 伝声管(船橋の鐘が鳴ると震えて光る = 霧の予告)
    var tf = tubeT > 0 ? tubeT : 0;
    game.draw.line(TUBE_X, ROOF_Y + 14, TUBE_X, TUBE_Y - 20, C.gray, 14);
    game.draw.circle(TUBE_X + (tf > 0 ? Math.sin(t * 60) * 3 : 0), TUBE_Y, 30, tf > 0 ? C.white : C.gray);
    game.draw.circle(TUBE_X, TUBE_Y + 4, 18, C.black);
    if (tf > 0) {
      game.draw.circle(TUBE_X, TUBE_Y, 40 + (1 - tf) * 90, C.blue, 0.3 * tf);
      game.draw.circle(TUBE_X, TUBE_Y, 20 + (1 - tf) * 50, C.blue, 0.35 * tf);
    }
    // 丸窓: 川面と浮標
    game.draw.circle(PX, PY, 99, '#513a23');
    game.draw.circle(PX, PY, 92, '#ae8954');
    game.draw.circle(PX, PY, 78, C.bg2);
    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 9; c++) {
        var wx = PX - 72 + c * 18 + ((t * 30 + r * 9) % 18);
        var wy = PY + 6 + r * 16 + Math.sin(t * 2 + c + r) * 4;
        if (Math.pow(wx - PX, 2) + Math.pow(wy - PY, 2) < 70 * 70) game.draw.rect(wx, wy, 5, 5, C.green, 0.4 + r * 0.1);
      }
    }
    var bx = PX + 40 - ((t * 20) % 160), by = PY + 4 + Math.sin(t * 2.2) * 6;
    if (Math.abs(bx - PX) < 60) {
      game.draw.rect(bx - 8, by - 26, 16, 26, C.green);
      game.draw.circle(bx, by - 32, 7, C.red, 0.5 + 0.5 * Math.sin(t * 5));
    }
    for (var rv = 0; rv < 12; rv++) { var a = rv * Math.PI / 6; game.draw.rect(PX + Math.cos(a) * 85 - 3, PY + Math.sin(a) * 85 - 3, 6, 6, C.black); }
    // 床
    game.draw.rect(0, FLOOR_Y, W, H - FLOOR_Y, C.bg2);
    dotLine(0, FLOOR_Y, W, FLOOR_Y, 14, 6, C.green, 0.8);
    for (var fl = 1; fl < 6; fl++) dotLine(0, FLOOR_Y + fl * 58, W, FLOOR_Y + fl * 58, 40, 4, C.dimG);
  }

  // 信号盤: 8拍で一周。玉の連なり = 汽笛の長さ
  // ring = 描く半径、ka = 濃さ(次の注文は内側に薄く予告)
  function drawChain(h, bp, t, ring, ka) {
    if ((h.state === 'done' || h.state === 'failed') && bp > h.b + 0.6) return;
    var alpha = ka;
    if (bp > h.b) alpha *= Math.max(0, 1 - (bp - h.b) / 0.6);
    var pre = ka < 1;
    var bright = h.state === 'failed' ? C.red : (h.fog ? C.blue : C.white);
    var dark = h.state === 'failed' ? C.red : (h.fog ? C.dimB : '#7a7a70');
    var steps = (h.b - h.a) * 4;
    for (var s = 0; s <= steps; s++) {
      var q = h.a + s / 4;
      var p = beatXY(q, ring);
      var lit = h.state === 'done' || (h.state === 'holding' && !h.fog && q <= bp);
      var big = s % 4 === 0;
      game.draw.circle(p[0], p[1], (big ? 13 : 8) * (pre ? 0.7 : 1), lit ? bright : dark, alpha);
    }
    // 先頭 = 白い輪(引く拍)、終わり = 四角(戻す拍)
    var ps = beatXY(h.a, ring), pe = beatXY(h.b, ring);
    var warn = !pre && h.state === 'pending' && !h.fog && running && h.press - songT > 0 && h.press - songT < 0.6;
    var rr = (pre ? 18 : 26) + (warn ? 8 * Math.abs(Math.sin(t * 16)) : 0);
    var sq = pre ? 12 : 18;
    game.draw.circle(ps[0], ps[1], rr, bright, alpha);
    game.draw.circle(ps[0], ps[1], rr - (pre ? 6 : 9), C.bg3, alpha);
    game.draw.rect(pe[0] - sq, pe[1] - sq, sq * 2, sq * 2, bright, alpha);
    game.draw.rect(pe[0] - sq / 2, pe[1] - sq / 2, sq, sq, h.state === 'done' ? bright : C.bg3, alpha);
  }

  function drawDial(t) {
    var bp = running ? songT / SPB : 0;
    var fog = fogLevel(bp);
    var fx0 = DX - DR - 74, fy0 = DY - DR - 74, fw = (DR + 74) * 2;
    game.draw.rect(fx0 - 9, fy0 - 9, fw + 18, fw + 18, '#725535');
    game.draw.rect(fx0, fy0, fw, fw, C.bg3);
    dotLine(fx0, fy0, fx0 + fw, fy0, 18, 6, C.white, 0.8);
    dotLine(fx0, fy0 + fw, fx0 + fw, fy0 + fw, 18, 6, C.white, 0.8);
    dotLine(fx0, fy0, fx0, fy0 + fw, 18, 6, C.white, 0.8);
    dotLine(fx0 + fw, fy0, fx0 + fw, fy0 + fw, 18, 6, C.white, 0.8);
    for (var j = 0; j < 64; j++) { var d = beatXY(j / 8, DR); game.draw.rect(d[0] - 2, d[1] - 2, 4, 4, C.dim); }
    // 拍の灯(8つ。小節の頭は大きい)
    var curB = Math.floor(bp) % 8;
    for (var i = 0; i < 8; i++) {
      var p = beatXY(i, DR + 44);
      var on = running && i === curB && fog < 0.5;
      game.draw.circle(p[0], p[1], i % 4 === 0 ? 15 : 10, on ? C.white : C.dim);
      if (on) game.draw.circle(p[0], p[1], 30, C.white, 0.3 * Math.max(0, beatGlow));
    }
    if (hIdx > 0) drawChain(holds[hIdx - 1], bp, t, DR, 1);
    if (holds[hIdx + 1]) drawChain(holds[hIdx + 1], bp, t, DR - 66, 0.45);
    if (holds[hIdx]) drawChain(holds[hIdx], bp, t, DR, 1);
    // 針
    if (fog < 0.5) {
      var hp = beatXY(bp, DR - 36);
      game.draw.line(DX, DY, hp[0], hp[1], C.white, 8);
      game.draw.circle(hp[0], hp[1], 11, C.white);
    }
    game.draw.circle(DX, DY, 24, C.white);
    game.draw.circle(DX, DY, 11, C.black);
    // 霧(青のセロハン+漂う粒)
    var h = holds[hIdx];
    if (running && h) {
      var hidden = fog >= 0.5;
      var cue = hidden ? '霧：拍を数える' : '○ で引く　■ で戻す';
      var due = h.state === 'holding' ? h.release : h.press;
      if (!hidden && h.state !== 'failed' && Math.abs(songT - due) <= GOOD_W) {
        cue = h.state === 'holding' ? '戻す / 離す' : '下へ引く';
      }
      label(cue, DX, fy0 + fw + 50, 34, hidden ? C.blue : C.white);
    }
    if (fog > 0) {
      game.draw.rect(fx0, fy0, fw, fw, C.blue, 0.2 * fog);
      for (var f = 0; f < 46; f++) {
        var gx = fx0 + ((f * 97 + t * 50) % fw);
        var gy = fy0 + ((f * 61) % fw) + Math.sin(t * 1.5 + f) * 10;
        game.draw.rect(gx, gy, 8, 8, C.blue, 0.4 * fog);
      }
    }
  }

  // 綱とT字の握り
  function drawCord(t) {
    var hy = HANDLE_Y + pullY;
    var fl = flashT > 0;
    var sc = fl ? 1 + (flashT / HIT_STOP) * 0.25 : 1;
    game.draw.line(CORD_X, ROOF_Y + 14, CORD_X, hy - 52, C.gray, 10);
    for (var k = 0; k < 14; k++) {
      var ky = ROOF_Y + 40 + k * ((hy - ROOF_Y - 100) / 14);
      game.draw.rect(CORD_X - 6, ky, 12, 5, C.dim);
    }
    // 引き下ろしの線(ここを越えると鳴る)
    dotLine(CORD_X - 120, HANDLE_Y + PULL_D, CORD_X + 120, HANDLE_Y + PULL_D, 16, 6, open ? C.green : C.dimG);
    var h = holds[hIdx];
    if (h && h.state === 'pending' && !h.fog && running && h.press - songT > 0 && h.press - songT < 0.6) {
      game.draw.circle(CORD_X, hy - 20, 110, C.green, 0.12 + 0.1 * Math.sin(t * 22));
    }
    var hw = 74 * sc;
    game.draw.rect(CORD_X - hw, hy - 34 * sc, hw * 2, 34 * sc, fl ? C.white : C.amber);
    game.draw.rect(CORD_X - hw + 8, hy - 28 * sc, hw * 2 - 16, 8, '#ffe1aa');
    game.draw.rect(CORD_X - hw + 8, hy - 9 * sc, hw * 2 - 16, 5, '#614823');
    game.draw.rect(CORD_X - 14 * sc, hy - 64 * sc, 28 * sc, 32 * sc, fl ? C.white : C.green);
  }

  // 当番の船員(左向き)
  var SAILOR = [
    '....wwwwww....', '...wwwwwwww...', '..wwwwwwwwwwww', '...ffffffff...', '...ffffkffk...', '...fffffffff..',
    '...ffffmmff...', '....ffffff....', '...ssssssss...', '..wwwwwwwwww..', '..ssssssssss..', '..wwwwwwwwww..',
    '..ssssssssss..', '..wwwwwwwwww..', '...pppppppp...', '...ppp..ppp...', '...ppp..ppp...', '..oooo..oooo..'
  ];
  var SAILOR_BLINK = SAILOR.slice(); SAILOR_BLINK[4] = '...ffffffff...';
  var SAILOR_OOPS = SAILOR.slice(); SAILOR_OOPS[4] = '...fffkkfkk...'; SAILOR_OOPS[6] = '...fffkkkff...';
  var SPAL = { w: C.green, f: '#d8ffe2', k: C.black, m: C.dimG, s: C.dimG, p: C.green, o: C.green };
  var SPAL_FLASH = { w: C.white, f: C.white, k: C.red, m: C.red, s: C.white, p: C.white, o: C.white };
  function drawSailor(t) {
    var fl = flashT > 0;
    var bp = running ? songT / SPB : 0;
    var tapBeat = running && fogLevel(bp) < 0.5 ? Math.max(0, beatGlow) : 0;
    var breath = fl ? 0 : Math.sin(t * 2.4) * 3;
    var lean = open ? 10 : 0;
    var sc = 12 * (fl ? 1 + (flashT / HIT_STOP) * 0.2 : 1);
    var blink = Math.floor(t * 1.2) % 4 === 3 && (t * 1.2) % 1 < 0.15;
    var spr = fl ? SAILOR_OOPS : (blink ? SAILOR_BLINK : SAILOR);
    game.draw.rect(SX - 90, SY + 108, 180, 14, C.dimG);
    game.draw.sprite(spr, fl && Math.floor(t * 20) % 2 === 0 ? SPAL_FLASH : SPAL, SX - lean, SY + breath + lean - tapBeat * 4, sc, { anchor: 'center', flipX: true });
    // 腕: 握りへ
    var hy = HANDLE_Y + pullY - 18;
    game.draw.line(SX - 50 - lean, SY - 10 + breath, CORD_X + 46, hy, C.green, 22);
    game.draw.line(SX - 50 - lean, SY - 16 + breath, CORD_X + 46, hy - 6, C.dimG, 6);
    game.draw.circle(CORD_X + 46, hy, 18, '#d8ffe2');
  }

  function drawScene(t) {
    game.draw.gradient(0, H, [[0, C.black], [0.5, C.bg2], [1, C.bg3]]);
    drawRoom(t);
    drawSky(t);
    drawDial(t);
    drawCord(t);
    drawSailor(t);
  }

  // セロハンの帯 + 走査線
  function drawBands() {
    game.draw.rect(0, 0, W, HUD_H, C.amber, 0.06);
    game.draw.rect(0, BAND_MID, W, H - BAND_MID, C.green, 0.05);
    for (var s = 0; s < H; s += 8) game.draw.rect(0, s, W, 2, C.black, 0.16);
  }

  function drawHud() {
    game.draw.rect(0, 0, W, HUD_H, C.black, 0.8);
    label('SCORE ' + score, 50, 96, 52, C.amber, 'left');
    label('BEST ' + prevBest, 50, 164, 30, C.amber, 'left');
    label(blown + ' / ' + holds.length, W - 50, 96, 54, C.amber, 'right');
    for (var m = 0; m < MISS_MAX; m++) game.draw.circle(W - 210 + m * 64, 160, 18, m < misses ? C.red : C.dimA);
    game.draw.rect(0, HUD_H - 8, W, 8, C.dimA);
    game.draw.rect(0, HUD_H - 8, W * Math.min(1, songT / (END_BEAT * SPB)), 8, C.amber);
  }

  // ---- ATTRACT: 実ロジックで 1本目をぴったり → 2本目は早く戻してMISS ----
  var demo = { t: 0, holding: false, done: {} };
  var DEMO_LEN = HOLDS_DEF[2].a * SPB - 0.2;
  var DEMO_ACTS = [
    { at: HOLDS_DEF[0].a * SPB, act: 'press' }, { at: HOLDS_DEF[0].b * SPB, act: 'release' },
    { at: HOLDS_DEF[1].a * SPB, act: 'press' }, { at: HOLDS_DEF[1].b * SPB - 0.35, act: 'release' }
  ];
  function stepDemo(dt) {
    demo.t += dt;
    var cyc = demo.t % DEMO_LEN;
    if (cyc < dt || demo.t <= dt) { initGame(true); demo.done = {}; demo.holding = false; }
    var lead = false;
    for (var i = 0; i < DEMO_ACTS.length; i++) {
      var a = DEMO_ACTS[i];
      if (!demo.done[i] && a.act === 'press' && a.at - songT < 0.12) lead = true;
      if (!demo.done[i] && songT + dt >= a.at - 0.005) {
        demo.done[i] = true;
        if (a.act === 'press') { demo.holding = true; pullY = Math.max(pullY, PULL_D); pressAction(); }
        else { demo.holding = false; releaseAction(); }
      }
    }
    var target = demo.holding ? 110 : (lead ? PULL_D - 8 : 0);
    pullY += (target - pullY) * Math.min(1, dt * 16);
    stepPlay(dt);
  }

  game.onUpdate(function(dt) {
    var t = game.time.elapsed;
    if (!holds) initGame(true);
    if (hitStop > 0) hitStop -= dt;
    if (flashT > 0) flashT -= dt;
    if (beatGlow > 0) beatGlow -= dt * 3;
    if (tubeT > 0) tubeT -= dt * 1.2;
    stepPuffs(dt);

    if (state === S.ATTRACT) {
      stepDemo(dt);
      drawScene(t);
      game.draw.hand(CORD_X + 30, HANDLE_Y + pullY + 4, { press: demo.holding, scale: 14 });
      drawBands();
      game.draw.rect(0, 0, W, HUD_H, C.black, 0.8);
      label(GAME_TITLE, W / 2, 110, 82 + Math.sin(t * 3) * 3, C.amber);
      label('HI-SCORE ' + (game.best > 0 ? game.best : 0), W / 2, 190, 34, C.white);
      game.draw.rect(W / 2 - 330, BAND_MID - 40, 660, 100, C.black, 0.75);
      if (Math.floor(t * 2) % 2 === 0) label('► 100円 投入 ◄', W / 2, BAND_MID + 30, 50, C.amber);
      else label('TAP TO START', W / 2, BAND_MID + 30, 46, C.white);
      return;
    }

    if (state === S.RESULT) {
      drawScene(t);
      drawBands();
      var ry = Math.round(H * 0.22);
      game.draw.rect(70, ry, W - 140, 600, C.black, 0.9);
      dotLine(70, ry, W - 70, ry, 16, 6, C.amber);
      label(won ? 'CLEAR' : 'GAME OVER', W / 2, ry + 130, 100, won ? C.green : C.red);
      label('SCORE ' + score, W / 2, ry + 230, 58, C.white);
      label('PERFECT ' + perfects + '  GOOD ' + goods + '  MISS ' + misses, W / 2, ry + 310, 34, C.white);
      label(blown + ' / ' + holds.length, W / 2, ry + 390, 52, C.amber);
      label(fogBlown + ' / 2', W / 2 + 230, ry + 390, 32, C.blue);
      if (won && score > prevBest) label('NEW RECORD', W / 2, ry + 490, 54, C.amber);
      else label('BEST ' + Math.max(prevBest, won ? score : 0), W / 2, ry + 490, 42, C.amber);
      if (!won) label('あと' + Math.max(1, holds.length - blown) + '本!', W / 2, ry - 40, 54, C.red);
      if (Math.floor(t * 2) % 2 === 0) label('TAP TO CONTINUE', W / 2, ry + 680, 40, C.white);
      return;
    }

    // ---- PLAYING ----
    if (over) {
      outroT -= dt;
      if (outroT <= 0) {
        state = S.RESULT;
        var stats = { score: score, whistles: blown, fog: fogBlown, perfect: perfects, good: goods, miss: misses, maxCombo: maxCombo };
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
    drawBands();
    drawHud();
    if (readyT > 0) label('下へ引いて汽笛を鳴らす', W / 2, MID_Y + 130, 54, C.amber);
    if (over && won) label('FINISH', W / 2, MID_Y + 40, 100, C.amber);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame(true);
  });
})(game);
