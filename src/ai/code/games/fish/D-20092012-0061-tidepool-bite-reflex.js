// D-20092012-0061-tidepool-bite-reflex.js
// タイドプール・バイトリフレックス — 浮きが沈んだ瞬間を見切って即座に竿を上げ、魚を釣り上げる
// 操作: 浮きが水面下にクイッと沈んだ瞬間にタップして合わせる。沈む前のフェイントで押すと空振り
// 終わり: 1匹釣り上げれば成功。フェイントに引っかかる/合わせ損ねれば失敗
// @mechanic: reaction_duel
// @theme: tidepool_angler
// 世界観: 岩場の潮だまりで糸を垂らす釣り人。魚が餌をつつくフェイントの後、本当に食いつく一瞬だけ浮きが沈む。その刹那を見切って竿を上げる
// 残るもの: 正誤(CLEAR/GAME OVER) + 反応タイム(ms)
// スタイル: 2000s HANDHELD PASTEL
// @art-direction: water

(function(game) {
  var W = game.canvas.width;
  var H = game.canvas.height;

  // 2000s HANDHELD PASTEL: 白縁の丸い形、パステル、上下に情報帯を分ける名残
  var C = {
    bg: '#bfe8f0', bg2: '#eaf9fb', water: '#8fd4e6', waterDeep: '#5cb8d0',
    rod: '#c98a5a', line: '#3a3a3a', bobber: '#ff6f91', bobberDip: '#c94060',
    fish: '#ffd166', fishDark: '#e0a030', good: '#39c77a', bad: '#ff5a6e',
    gold: '#ff9f1c', white: '#ffffff', ink: '#2a2a2a',
  };

  var GAME_TITLE = 'BITE REFLEX';
  var CX = W * 0.5, WATER_Y = H * 0.42, POOL_BOT = H * 0.72;

  var S = { ATTRACT: 0, PLAYING: 1, RESULT: 2 };
  var state = S.ATTRACT;
  var ok = false;

  var phase, phaseT, feints, feintCount, reactMs, dipT, caught, done, endWait, finished;
  var ready, hitStop, shake;

  function txt(str, x, y, sz, color, align) {
    game.draw.text(str, x + 2, y + 3, { size: sz, color: C.ink, bold: true, align: align || 'center' });
    game.draw.text(str, x, y, { size: sz, color: color, bold: true, align: align || 'center' });
  }

  var ANGLER = [
    '......hhh......', '.....hhhhhh....', '...hhhhhhhhhh..', '......fdf......',
    '......fff......', '.....cccc......', '....cccddcf....', '....cccccc.ff..',
    '....cccbbc.....', '.....bbbbbb....', '.....bb...bb...', '....ddd...ddd..'
  ];
  var FISH = [
    '..........oo....', '...g....oggoo...', '..ogggooggwggo..', '.oooooggggggggoo',
    '..oggggggggooo..', '...g..ooooo.....', '........oo......'
  ];
  var anglerPalette = { h: '#e7bb7d', f: '#ffce9c', d: '#433947', c: '#ca6451', b: '#285465' };
  var fishPalette = { o: '#c46935', g: '#fbc866', w: '#fff4ce' };

  function bg() {
    updatePhase(dt);
    if (shake > 0) shake -= dt;

    bg();
    drawAngler();
    if (caught) drawCatch();
    else drawBobber(phase);
    drawLineTension();

    if (ready > 0) txt(ready > 0.35 ? 'READY?' : 'GO!', W / 2, H * 0.28, 54, C.gold);
  });

  game.onStart(function() {
    state = S.ATTRACT;
    initGame();
  });
})(game);
