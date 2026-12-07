# WP72: Codex 引継ぎ — ゲーム内容の確認と、画像・音楽の生成

このファイルは、Codex(別の AI コーディングエージェント)にそのまま読ませる引継ぎプロンプトです。
前提知識なしで作業を始められるように書いてあります。**まず全文を読み、§0 の約束を守ってください。**

依頼は2つです。

- **タスクA**: 棚バリエーションとして作ったコードゲーム 537 本の内容確認(必要なら修正)
- **タスクB**: それらのゲーム用の画像・音楽の生成と、ゲームへの組み込み

---

## 0. 守ること(最優先)

1. **作業ブランチ**: `main` には直接 push しない(Ruleset で保護。マージは人間がレビュー後に行う)。
   新しいブランチを切って作業し、PR で出すこと。土台は次のどちらか:
   - PR #10(`claude/dreamy-einstein-dmr3y8` → `main`)がマージ済みなら `main`
   - まだなら `claude/dreamy-einstein-dmr3y8`
2. **本番データベースに触らない**: `npm run ai:upload:games`(Supabase へのアップロード)は実行しない。人間が行う。
   `.env.local` や API キー・トークンを読み出したり、ログやコミットに出したりしない。
3. **権利**: 実在の作品名・キャラクター・企業名・商標を、コード・画像・音楽・ファイル名・コミットメッセージのどこにも入れない。
   「〇〇(実在作品)風」で画像や曲を作らない。ルールは `docs/specifications/IP_SAFETY_RULES.md`。
   既存のメロディや有名曲に似せた曲を作らない。
4. **表現**: 賭博(コイン・スロット・賭け)、武器、流血・危害、宗教や文化の戯画化を入れない。
   爆弾は花火玉・水風船、武器はおもちゃ、が原則。
5. **小さく試してから量産**: タスクBは、まず 10 本前後のパイロットで仕組みと見た目を人間に確認してもらってから量産する。
6. **作業を失わない**: 作業用コンテナは予告なくリセットされることがある。こまめに commit して自分のブランチへ push すること。

---

## 1. プロジェクトの概要

- Swizzle は 5〜30 秒のミニゲームのプラットフォーム。React + Canvas 2D + Supabase + Vite + TypeScript。
- 全体の説明は `CLAUDE.md`(リポジトリ直下)。まずここを読むこと。
- 各ゲームは `src/ai/code/games/<系統>/<id>-<slug>.js` の 1 ファイル。
  系統フォルダは adv / board / fight / fish / luck / puzzle / quiz / race / rhythm / run / shoot / sim / sports。
- ゲームはサンドボックス(iframe)で動く。エンジンは `src/services/code-game/iframeTemplate.ts`、
  使える API は `docs/specifications/SANDBOX_API_V2.md`。
- 本番アプリは Supabase の `user_games` テーブルからゲームを読む。git に入れただけでは本番に出ない(アップロードは人間)。

### 1-1. 対象のゲーム(棚バリエーション 537 本)

| 棚 | 中身 | 本数 | 行ごとの計画(id / 遊び / 状態 / mechanic / 世界観) |
|---|---|---|---|
| I | プチゲーム集風(数秒の即決課題を難度を上げて繰り返す) | v2/v3 計 237 | `docs/work-plans/ledger/sources/plays/I-var.tsv` |
| J | ボードパーティのミニゲーム集風(1人プレイ、相手は AI) | v2 計 34 | `docs/work-plans/ledger/sources/plays/J-var.tsv` |
| K | リズムゲーム集風(1つの BPM の拍に乗る) | v2/v3 計 266 | `docs/work-plans/ledger/sources/plays/K-var.tsv` |

一覧の出し方:

```bash
ls src/ai/code/games/*/*v[23]-*.js | wc -l        # 537
ls src/ai/code/games/*/K-*v[23]-*.js              # K だけ、など
```

制作の指示書(ゲームが満たすべき仕様)は `docs/work-plans/70-shelf-variation-batch-brief.md`。
アップロード・確認の手順は `docs/work-plans/71-upload-and-verify-handoff.md`。

### 1-2. ゲームファイルの形

先頭 9 行がヘッダー(社内メモ。画面には出ない):

```
// <id>-<slug>.js
// <日本語タイトル> — <一言説明>
// 操作: ...
// 終わり: ...
// @mechanic: <メカニクスID>
// @theme: <english_snake_case>
// 世界観: <舞台・主役・目的>
// 残るもの: ...
// スタイル: <スタイルパック名>
```

本体は `(function(game){ ... })(game);`、状態は ATTRACT → PLAYING → RESULT。
`// 世界観:` がそのゲームの正しい世界観(TSV の world 列から変えたものがあるため、**ヘッダーを正とする**)。
`// スタイル:` は `src/ai/code/stylePacks.ts` のラベル。見た目の方針は `docs/specifications/ARCADE_ART_DIRECTION.md`。

### 1-3. 検査ツール(すでにある)

```bash
npm ci                                                   # 依存の準備
npx tsx scripts/check-game.ts <file>                     # 1 本の検査。valid: true かつ score 80 以上で合格
npx tsx scripts/smoke-code-games.ts --files <f1> <f2> ... --out <dir>   # 実ブラウザで起動(Playwright)。全 PASS で合格
npm run games:ip                                         # 権利チェック。error 0 本で合格
npx tsx scripts/dup-plays.ts --games                     # 遊びの重複検査(code_sim≥0.6 かつ text_sim≥0.35 の組を見る)
npm run games:ledger                                     # 台帳 docs/work-plans/ledger/game-ledger.csv を作り直す(手で編集しない)
npm run test && npx tsc --noEmit --skipLibCheck && npm run build
```

- smoke は **1 回に 20 本以下**で回すこと。数百本を 1 回で回すと、テスト用ブラウザの音声が壊れて
  `The AudioContext encountered an error from the audio device or the WebAudio renderer.` で大量に失敗する
  (2026-12-07 に 537 本を 1 回で回して 405 本がこれで失敗し、20 本ずつ回し直すと全部合格した)。ゲームの不具合ではない。
- smoke の打ち切りは 15 秒で、それより長いゲームは「打ち切りで終了」と出る。不具合ではない。
- smoke はランダムにタップするため、終わり方は GAME OVER になることが多い。これも想定どおり。
- 重複検査で基準を超えている組は、既存の `GH-PS-0051` / `GH-PS-0062` の 1 組だけ(今回の 537 本とは無関係)。
- 実際に遊んで確かめる画面がある: `npm run dev` → `http://localhost:3000/admin/local-games`
  (`profiles.is_admin = true` のアカウントでログインが必要。検索欄にファイル名の一部や mechanic 名を入れて絞り込める)。

---

## 2. タスクA: ゲーム内容の確認

### 2-1. 目的

537 本が「仕様どおりに、気持ちよく遊べる」状態かを確かめ、問題があれば直す。
自動検査(上の 4 つ)はすべて通っているので、**自動検査では見つからない問題**を探すのが主眼。

### 2-2. 確認項目(1 本ごと)

1. **遊びが伝わるか**: 文字の説明なしで、タイトル画面(ATTRACT)の手のアイコンの実演だけで遊び方が分かるか。
   実演が実際のロジックで動き、成功例と(危険があれば)失敗例を見せているか。
2. **ヘッダーと中身が一致しているか**: `操作` / `終わり` / `@mechanic` / `世界観` / `スタイル` の記述と実装が合っているか。
   K 棚は TSV の `beat` 列(straight / offbeat / call_response / waltz / swing / syncopation / tempo_ramp / break / medley)が
   その意味どおりに実装されているか(ブリーフ §2.6)。
3. **画面の文字**: 許可された文字(数字・スコア・READY?/GO!・CLEAR/GAME OVER・PERFECT/GOOD/MISS・「あと+数値+単位」・タイトルロゴなど。
   `docs/specifications/PLAY_GRAMMAR_V3.md` のホワイトリスト)以外の文章が出ていないか。
4. **時間**: 何もしないで放置しても、カウントイン + 本編 + 結果表示が合計 28 秒以内に自分で終わるか。
5. **手触り**: 危険の予告が 0.5〜0.8 秒前にあるか、失敗時の一瞬の停止(ヒットストップ)があるか、効果音が 3 種以上あるか、
   結果画面に BEST(`game.best` の実値)が出るか。
6. **表現と権利**: §0 の 3・4 に反するものがないか。
7. **同じ型どうしの違い**: 同じ `@mechanic` のゲームどうしで、操作・画面構成・デモが実質同じになっていないか。

### 2-3. 制作中に実際に見つかった不具合の型(全 537 本を grep で総点検すること)

- `game.draw.gradient(y0, y1, stops)` の第 2 引数は**終点の y 座標**。高さを渡していて画面が塗りつぶされていた例がある。
- ミスを連打するとヒットストップが延び続け、終わりが遅れる(28 秒を超える)例があった。延長しない作りになっているか。
- 拍の判定を `onTap` で行うと、指を離した時点の判定になって遅れる。判定は `onPress` で行うべき。
- タイトル画面(最初のタップ前)で音を鳴らすと、溜まった音が開始時に一斉に鳴る。ATTRACT は無音か、タップ後に鳴らす。
- 変数名が権利チェックに誤検出された例(`segA` など)。
- `game.onUpdate(` は 1 ファイルに 1 回だけ(2 回呼ぶと最初のものが無言で消える)。

### 2-4. 進め方と成果物

1. 537 本を棚・mechanic ごとに分けて確認する。全部を手で遊ぶのが難しければ、grep による総点検(§2-3)と、
   mechanic ごとの抜き取り(各 mechanic 最低 2 本)を組み合わせてよい。抜き取りにした範囲は報告に明記する。
2. 結果を `docs/work-plans/ledger/codex-review.csv` にまとめる。列:
   `id, file, verdict(ok/fixed/needs_human), issues(; 区切り), fix_summary, checked_by(auto/manual)`
3. 直してよいもの: バグ、仕様違反、読みにくい表示、ヘッダーと中身のずれ(ヘッダーを中身に合わせるのが原則)。
   **遊びそのもの(mechanic・世界観・スタイル)を変える修正はしない**。必要なら `needs_human` にして理由を書く。
4. 直したら、そのファイルについて §1-3 の検査(check-game・smoke 2 回・games:ip・dup-plays)をやり直し、すべて合格させる。
5. 最後に `npm run games:ledger` で台帳を作り直し、`npm run test` / `tsc` / `build` が通ることを確認してから PR を出す。
6. PR 本文に、確認した本数(手で遊んだ本数・自動のみの本数)、直した本数、`needs_human` の一覧を書く。

---

## 3. タスクB: 画像・音楽の生成と組み込み

### 3-1. いまの仕組み(重要)

- 今のゲームは、絵をすべてコードで描いている(`game.draw.rect/circle/line/sprite` など。`draw.sprite` は文字列ビットマップ+パレット)。
  画像ファイルは 1 枚も使っていない(`game.draw.image` の使用は 0 本)。
- 音もすべてコード: 効果音は `game.audio.play('se_*')`(合成プリセットへ自動フォールバック)と `game.audio.tone`、
  BGM は `game.audio.melody(...)` でゲームごとの自作メロディを鳴らしている。
- エンジンは画像・音声アセットを**受け取れる**:
  - 起動時の `INIT` メッセージで `assets: [{ id, dataUrl, type: 'image'|'audio' }]` を渡すと、
    `game.draw.image(id, x, y, w, h, rotation?)` で描け、`game.audio.play(id)` で鳴らせる(`src/services/code-game/iframeTemplate.ts`)。
  - アセットの一覧はプロジェクトの `assets`(`background` / `objects[]` / `audio.bgm` / `audio.se[]`、各要素に `id` と `dataUrl` か `storageUrl`)から
    `src/services/code-game/CodeGameRunner.ts` の `buildAssetList` が作る。
  - 未登録の id は描画をスキップ(画像)・合成プリセットで代用(`se_*`)し、`WARN` を出すだけで落ちない。
- ただし、**ゲームファイルとアセットを結びつける仕組みがまだ無い**:
  - アップロード(`src/ai/v2/run-upload-games.ts`)は `assets` を空で登録している。
  - 確認画面 `/admin/local-games`(`src/pages/admin/LocalGamesPage.tsx`)も `.js` しか読まない。
  - `src/ai/publishers/SupabaseUploader.ts` には、1MB を超えるアセットを Supabase Storage に上げて `storageUrl` に置き換える処理がある。
  - 旧パイプラインの `src/ai/code/CodeAssetPlanner.ts` に、アセット計画の型(`obj_xxx` / `se_xxx` / `bgm_main`)がある。参考にしてよい。

### 3-2. 最初にやること: 設計とパイロット(量産の前に人間の確認を取る)

次を短い設計メモ(`docs/work-plans/73-game-assets-design.md`)にまとめ、10 本前後で試作して PR にし、人間の確認を待つ。

1. **置き場所と結びつけ方**: 例えば
   - ゲームごとのアセット置き場(例 `src/ai/code/assets/<id>/` か `public/game-assets/<id>/`)と、
     一覧ファイル(例 `manifest.json`: id・種類・ファイル名・用途)
   - アップロード時にアセットを Storage へ上げて `project.assets` に入れる処理(`run-upload-games.ts` / `SupabaseUploader.ts` の改修)
   - `/admin/local-games` でもアセット付きで遊べるようにする改修
   - **アプリのバンドルを重くしない**こと(全ゲームの画像をビルドに埋め込まない。`LocalGamesPage` はすでに全 `.js` を埋め込んでいる)
2. **ゲーム側の使い方**: アセットが無くても今まで通り遊べること(**コード描画・自作メロディへのフォールバックを必ず残す**)。
   例: `game.draw.image` で描き、読み込めていなければ従来の描画をする。音も同様。
3. **画像の仕様**: ゲームの `// スタイル:` のスタイルパックに合わせる(8bit なら少ない色数のドット絵、70s VECTOR なら線画、など。
   `docs/specifications/ARCADE_ART_DIRECTION.md` と `src/ai/code/stylePacks.ts` の色)。
   画面は 1080 幅の座標系。透過 PNG(または WebP)、1 ゲームあたりの合計サイズの上限を決める。
   人物は特定の実在人物・既存キャラクターに似せない。文字(読める単語・ロゴ)を絵に入れない(文字なしで遊びを伝える方針のため)。
4. **音楽・効果音の仕様**: OGG/MP3 のどちらか、ループする BGM はループ点のつなぎ目が切れないこと、音量をそろえる(ラウドネスの目標値を決める)。
   - **K 棚(リズムゲーム)の伴奏は差し替えに特に注意**: 判定は 1 本の BPM の拍クロックで行っていて、伴奏はその拍に同期させている。
     生成した音源に差し替えるなら、ゲームの BPM(コード内の定数)と完全に一致し、拍頭が 0 秒から正確に始まり、
     テンポが変わる回(`tempo_ramp`)や伴奏が抜ける回(`break`)、拍子が変わる回(`medley`)の構成もコードと一致していること。
     一致させられない場合は、K 棚の伴奏は今の自作メロディのままにし、効果音や環境音だけを足す。
   - 既存曲や有名なゲーム音楽に似たフレーズを使わない。
5. **生成の記録**: 生成に使ったツール・モデル・プロンプト・日付を、アセットごとに一覧ファイルへ残す(後で権利確認できるように)。
   ライセンス上、商用利用できる生成手段だけを使う。

### 3-3. パイロットが承認されたら: 量産

- 棚・系統ごとに少しずつ進め、こまめに commit / push する。
- 1 本ごとに: アセットあり・なしの両方で起動すること、§1-3 の検査がすべて合格すること、画面の文字ルールを守っていること。
- 進み具合を `docs/work-plans/ledger/codex-assets.csv`(`id, images, audio, total_kb, status, note`)で管理する。

---

## 4. 報告の形(日本語で)

PR ごとに次を書く:

- 何本を確認・修正・生成したか(棚ごと)
- 検査結果(check-game / smoke / games:ip / dup-plays / test / tsc / build)
- 人間の判断が要るもの(`needs_human` の一覧と理由、設計上の選択肢)
- まだ終わっていないもの
