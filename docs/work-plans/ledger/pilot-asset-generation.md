# パイロット素材の生成記録

作成日 2026-12-07（JST）。`pilotAssetManifest.json` の `promptRef` と `panel` または `midi`・`timbre` で各ファイルを照合できます。

## art-atlas

ImageGen（モデルの具体的な識別子はツール出力で非公開）。生成した1枚から各セルを切り出し、余白調整・明るさ補正の上でWebPに変換。既存の作品や外部素材を入力に使用していません。

```text
Create a production game-art atlas, landscape 3:2, EXACTLY FIVE equal-width columns and TWO equal-height rows, 10 edge-to-edge rectangular panels. Absolutely NO gutters, margins, frame borders, labels, numbers, characters, text, icons, logos, UI, interface or overlays. Panel boundaries at 20%,40%,60%,80% x and 50% y, strictly aligned. Every tile is an independent tall 3:5 playable scene background for an original microgame. Let the tone and detail be most expressive around the outer sides, upper canopy and corners of each panel. Keep the middle and lower-middle readable and relatively understated for later game sprites. A cohesive premium artisan game-art quality, highly authored illustrations with light and depth, distinctly themed panels using specific art directions below. TOP ROW LEFT TO RIGHT: 1 luminous bamboo grove at night with emerald silhouettes, layered jade foliage and shallow moonlit pool, disciplined compact palette and graphic neo-retro pixels; no frogs. 2 space station interior looking out on stars and a crescent planet through wide deep-blue industrial panels, violet shadows, chunky early low-poly rendered look; no robot and no door in center. 3 cool pale enclosed ice rink, faint blue skate marks and soft daylight through skylights, pastel sculpted low-poly material, brighter quiet ice center, no cracks. 4 playful moonlit cornfield festival path amid golden rows of tall corn, distant gold lights, hand-painted 3D storybook rendering with pigment texture, dark earth path, no fireworks. 5 night-time backyard wash day with pixel hedges, pegged wooden fence and moon over distant silhouettes, limited indigo and ochre 8-bit palette, no socks or hanging lines. BOTTOM ROW LEFT TO RIGHT: 6 warm backstage costume atelier with drawn plum velvet curtains pulled open and little amber dressing mirror lights on the outer edges, richly crafted 16-bit large pixel details, empty gently lit plum middle, no people or face. 7 evening courtyard in a warm terracotta apartment neighborhood with silhouettes of old roofs, lit potted plants and dusky navy sky, crisp flat-mobile illustrated shapes with subtle editorial texture, no windows with grids, no cat. 8 underwater observation scene with distant deep-sea rock forms and teal caustic ribbons, dark blue background and restrained teal motif, gentle subtle depth, neoretro soft-pixel detailing, no fish, no glass or machine. 9 hand-built voxel canal town at twilight with tiny blocky rooflines along sides, indigo water and amber reflection, small stone bridges in distant upper half, no boat and no featured bridge in center. 10 green rural railway crossing valley at mellow golden dusk, illustrated low-poly billboard-era vegetation, patchwork green hills over distant indigo mountain silhouettes and a little signal keeper hut far left, no train or prominent track. Every cell independent, correct sequence, uniform geometric cells.
```

## original-jingle

Codexが各ゲームの舞台に合わせて3音の音列と音色を作曲。Python標準ライブラリで加算合成し、FFmpegで48/100秒のモノラルVorbisに変換。プロンプトは「各ゲームの舞台を連想させるオリジナルの3音による短い開始ジングル。既存の曲や効果音を使わない。拍判定やプレイ中の伴奏に重ねない」。

## premium-stage-atlas

2026-12-09（JST）。ImageGenで制作した4分割のオリジナル背景。制作時の指示は「左上にオーロラの氷山救助、右上に黄と紺の六角カーゴ倉庫、左下に青いネオンの夜間リング、右下に立体的な色ブロックの砂浜。キャラクター、文字、ロゴ、UIを入れず、中央の操作対象が読めるようにする」。4枚を切り出し、9:16のWebPに変換した。

## material-attack

2026-12-09（JST）。上記4ゲームに、作品ごとの異なる3音と倍音を組み合わせた開始ジングルを制作した。Pythonで加算合成し、FFmpegでモノラルVorbisに変換。音域は対応表の `midi` に記録している。RMS −18 dBFSを目標とし、ピーク上限は −8 dBFS。

## 潮だまりと深海（2026-12-10 UTC）
背景2枚はレビューで不採用となり、素材一覧と配布用ディレクトリから削除した。以下は制作履歴。

- `golden-tidepool/scene.webp` と `cyan-trench/scene.webp` は OpenAI ImageGen で生成した横並び2枚の画像から切り出し、405×720のWebPに書き出した。依頼した内容は、左に暖色の朝日を浴びた岩場の潮だまり、右に青緑の光が上から差す深海。どちらも画面中央にプレイ対象を置ける構図で、人物・魚・操作対象・文字・UIを入れていない。
- `golden-tidepool/start.ogg` は MIDI 69/76/78、倍音比 1/2.5/4.75。`cyan-trench/start.ogg` は MIDI 48/60/67、倍音比 1/2.1/3.5。Pythonで減衰する正弦波を重ね、FFmpegでOgg Vorbisに変換した。
