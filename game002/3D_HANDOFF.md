# RE:CAUSES — 3D SKILL STUDIO 申し送り

対象は Sites の編集元 v0.12.4（Sites 保存版 12、コミット 68eefc39af21b0238a7bcfe861d6c308cf4d3082）。同じコミットが Sites で公開されている。GitHub では既存の komarinet/instant の `game002/` に Sites の `dist/` を対応させる。本書の相対パスは `game002/` から。今回の作業範囲は現状保存と制作の申し送り。

## ゲーム構造と描画

- ビルド不要の静的な HTML / CSS / JavaScript。独自の縦スクロール STG と ADV を Canvas 2D に描き、背景の一部を CDN 配信の Three.js r159（WebGL）で描く。`index.html` の `bgCanvas` が背面、`gameCanvas` が前面。ブラウザーから相対 URL で画像・音源・モジュールを読むため、HTTP(S) で起動する。
- `js/main.js` がタイトル、キャラ選択、ADV、操作ガイド、戦闘、ボス前会話、戦闘再開、結果画面を遷移させる。`js/data_core.js` と `js/scenario_*.js` が人物と話数を定義し、`stgId` が `window.StageConfigs` の設定に対応する。`js/stg_core.js` が敵・弾・得点・当たり判定を更新する。`js/stg_common.js` はプレイヤー・弾・アイテム等、`js/player_*.js` はキャラ別の武器・奥義。
- `js/adv.js` は背景、一枚絵、立ち絵、会話ウィンドウ、効果を描く。`editor.html` と `js/editor*.js` は ADV のプレビューと編集案の JSON / Markdown 入出力。`emo.html` は画像閲覧用。BGM・効果音は `js/audio.js` と `js/soundtrack.js`、事前ロード対象は `js/config.js`。
- 各務・G・O・D・A・I・神宮寺は人物とステージ配列、および空のシナリオ枠がある。背景制作の対象面は `stgId` で指定し、シナリオの完成状況と区別する。

## ルートとステージ

| ルート・話数 | `stgId` | 現行の背景・戦闘表現 | 主なファイル |
|---|---|---|---|
| 猪狩 1・椎名 2 | `kagami` | テクスチャ付きの箱型ビル、地面と雲を Three.js でスクロール。敵機とボスは画像。 | `js/stg_kagami.js`, `js/3dbg_objects.js`, `img/build_{top,side}.webp`, `img/ground01.webp` |
| 猪狩 2 | `hiragi` | 地面と炎のろうそくを Three.js で描画。敵とボスは画像。 | `js/stg_hiragi.js`, `js/3dbg_objects.js`, `img/ground02.webp`, `img/candle.webp` |
| 猪狩 3 | `shiina` | 山岳背景の画像スクロールと Canvas の雲。式神のシートとボス画像。 | `js/stg_shiina.js`, `img/mountain.webp`, `img/shiki.webp`, `img/shiinaboss.webp` |
| 猪狩 4・椎名 5 | `jingu` | 雪景色の画像スクロール、家電型の敵とロボットの画像。 | `js/stg_jingu.js`, `img/snow.webp`, `img/{rei,renji,sui,tv,robot}.webp` |
| 猪狩 5 | `godai` | Three.js の星の点群と月の球体。敵機とボスは画像。 | `js/stg_godai.js`, `js/3dbg_objects.js`, `img/moon.webp`, `img/gtype*.webp` |
| 猪狩 6 | `final` | Three.js のトレンチ床・壁、コアへの遷移と回転する球体。敵機は画像、コアはゲーム側のフェーズと連動。 | `js/stg_cap.js`, `js/3dbg_objects.js`, `img/trench_{floor,wall}.webp`, `img/core_{bg,reactor}.webp` |
| 椎名 1 | `eiji` | 夜山の画像と Canvas の雲。対戦機の表示、時間制限付きの段階制御。 | `js/stg_eiji.js`, `img/nightmtstg.webp`, `img/playereiji.webp` |
| 椎名 3 | `invader` | Canvas の星空・インベーダー風の画面と敵、ミニゲームの段階進行。 | `js/stg_invader.js` |
| 椎名 4 | `mind` | Three.js の精神世界用シーン。渦は CanvasTexture、戦闘表示は画像と Canvas。 | `js/3dbg_mind.js`, `js/stg_mind.js`, `img/{sea,torii,urashiina}.webp` |
| 椎名 6 | `zonbi` | Three.js の地面・木と霧。ヤマタノオロチは画面側の頭部・胴体画像と段階進行。 | `js/3dbg_zonbi.js`, `js/stg_zonbi.js`, `img/{tsuti,tree,yamahead,yamauro,yamata}.webp` |
| 柊 1 | `hiragi_city` | 独自の湾岸・高層街・低層街・要塞広場。市街地と要塞は Three.js。WebGL なしの場合も同じ区画を Canvas 2D で投影し、要塞画像を使う。 | `js/hiragi_city_visuals.js`, `js/stg_hiragi_city.js`, `img/hiragi_stage1_build_{top,side}.webp`, `img/hir_fortress_*.webp` |

## カメラ、座標、スケール

| 対象 | 現行仕様 |
|---|---|
| 戦闘・ADV | 画面左上が原点。右が +X、下が +Y。戦闘は CSS ピクセル相当の論理座標で、Canvas の実バッファは devicePixelRatio 倍。`main.js` がリサイズ時に二つの Canvas と 3D カメラのアスペクトを更新する。 |
| 共通 3D 背景 | Three.js は +Y が上、地面は XZ 平面。透視 FOV 75°、near 0.1、far 8000、カメラ初期位置 (0, 60, 0)、X 回転 −π/2.5。通常は背景物を +Z 側へ移動し遠方へ戻す。通常スクロール係数 0.65、雲 1.3、トレンチ 2.5。`3dbg.js` と `3dbg_objects.js` を参照。 |
| 椎名の専用 3D | `mind` はカメラ Y=15、X 回転 −0.1 rad。`zonbi` は (0, 180, 250)、X 回転 −π/3.5。専用クラスにシーン生成・復元処理がある。 |
| 柊の街 | 透視 FOV 56°、near 1、far 1000。進行距離は `min(stageTimer, 4000) * 1.12`、区画長 280。カメラの Z は 95−進行距離、注視点の Z は −38−進行距離。Y は 223 を中心に上下 17、X は経路に沿って横移動。ボス広場で止まる。3D と Canvas フォールバックが区画定義とカメラ値を共有する。 |
| 柊の要塞 | 別シーンを正射影（左右 ±101、上下 ±77、near 0.5、far 500）で描く。カメラ (7, 163, 133) から (0, 20, 0) を見る。ボスの論理座標を中心に `size * 2.16 × size * 1.65` のビューポートを割り当てる。底面の目安は幅 188・奥行 111 ワールド単位、地面は Y=0。描画時だけ地面下をクリップする。 |

Blender の Z-up からゲームの Three.js Y-up へ変換し、地面基準、前面の砲門、原点、実寸を引き継ぐ。要塞の前面はモデルの +Z 側。ワールド単位と当たり判定の論理ピクセルは別の値。見た目を合わせるときは、ビューポート上で現行の輪郭と発射口を比較する。

## 敵機、ボスと当たり判定

- 柊面のミサイル・ドローン・戦闘機・迎撃機は `img/hir_enemy_*.webp` の 2D 素材。`getEnemyData`、`updateEnemy`、`shootEnemy` を `stg_hiragi_city.js` が定義する。飛行中の回転と向きの基準は `transformEnemy` にある。各ルートの通常敵は、画像、スプライトシートまたは Canvas の図形を使う。
- 要塞は `createFortress` が裾の広い面取り外壁、屋上の段、紫のライン、発射口、塔、アンテナを組み立てる。立ち上がりは地面下から Y=0 へ移動。地割れ、瓦礫、煙を Canvas で重ねる。ボス前 ADV 後に上昇し、`riseFrame >= 128` で攻撃と当たり判定が有効になる。2D 用は `img/hir_fortress_boss.webp`、ADV は `img/hir_fortress_rise.webp` と `img/hir_fortress_blast.webp`。
- 柊面の要塞は `x = 画面幅 / 2`、`y = 画面高 * 0.27`、`size = min(106, 幅 * 0.39, 高さ * 0.29)`。当たり判定の半幅 `size * 0.94`、半高 `size * 0.53`。プレイヤー弾の外接判定には弾半径を加える。要塞の HP は 375。通常敵への弾の命中は円判定で、当たり半径は敵と弾の `size` の和。描画メッシュからの物理衝突判定は行わない。
- 柊自身の被弾は中心点を使い、敵弾半径や敵本体の指定範囲と比較する。他ルートには別の半径計算や独自のフェーズがある。柊のショットは通常が橙の直進弾、接近時は左右に振幅 9 px でうねる紫の貫通弾。五列の最大構成、列間隔 18 px、タイムストップとボス登場との関係を保つ。

## 3D 素材の受け渡しと変更範囲

1. **柊の街**は `hiragi_city_visuals.js` の `layout` が区画と建物を配置し、`createCity` が Three.js の形状、`drawCityFallback` が 2D 描画を担当する。トップは 4×3、側面は 3×2 のアトラス。`img/hiragi_stage1_build_top.webp` と `img/hiragi_stage1_build_side.webp` を同じ構成で差し替えれば両方の描画に反映できる。区画を変える場合は、縦画面で道路・ビル・要塞の広場のつながりを両方で確認する。
2. **要塞**は `createFortress` 内の形状か、将来追加する GLB を使う部分を描画に閉じる。原点を地面中央に置き、+Z 側の発射口と Y=0 のクリップを合わせる。現行には GLB ローダーがないため、GLB 採用時は Three.js r159 と互換のローダー、プリロード、エラー時の既存画像描画を用意する。ADV 一枚絵、2D 要塞、3D モデルのシルエットを揃える。
3. **画像背景の面**は表の WebP と各 `drawBackground`、ステージ画像のロード先は `js/config.js` の `combatImages` を確認する。既存スプライトシートの行列・透明部分・基準位置を保つ。柊の ADV と要塞の画像には `adv.js` がキャッシュ用のクエリを付ける。
4. **制作素材の保存**では、Blender の作業原本（.blend、元テクスチャ、途中書き出し）は Pages の配信対象から切り離す。将来、原本が大容量なら Git LFS を使用し、配信用の最適化済み WebP / GLB / OGG は実ファイルを配信する。今回の Sites ソースに .blend / .glb / .gltf / .fbx / .obj はなく、3D 形状はコードで復元できる。配信用の実ファイルは最大約 2.75 MB、合計約 78.2 MB なので LFS は不要。
5. **スマホの制約**として、60 FPS を目標に描画とゲーム更新を分けて測る。現行の DPR はブラウザー値で、共通 3D のアンチエイリアスとシャドウマップは無効。街は材質ごとのインスタンシング、近傍区画のみの描画、アトラス、距離フォグを使用する。同一材質・低ポリゴンを優先し、テクスチャは可能な範囲でまとめる。縦長の実機で前景の敵弾・UI が読めること、起動時ロード、描画落ち、WebGL なしでの表示も確認する。

**変更から守る仕様**は、ルート・話数・ADV の順序、入力と操作ガイド、当たり判定、敵・弾の生成時刻と発射位置、HP・得点・アイテム、奥義、クリア条件、BGM / 効果音のタイミング。柊はキャラ決定 → オープニング → 第1話。背景の移動と要塞の見た目は、敵と弾の論理座標や会話イベントから独立させる。柊市街地で使う BGM の現行割当は `audio.js` の `stage_hiragi_city` と `boss_hiragi_city`（各務曲へのエイリアス）。

## 移行時の確認

- Sites の静的配信設定は元が `.openai/hosting.json` の `static.directory: dist`。GitHub の `game002/` が同じ中身を配信する。復元時はサイト配信元の `dist/` として戻す。Sites の公開履歴、共有・アクセス制御、ホスティング設定はサービス側に残る。
- カメラ用の設定や素材、シナリオ、ADV エディターを含む。エディターで編集中の変更は画面内の状態で、書き出し済みの個別 JSON / Markdown とブラウザー内の未書き出し編集はこのソースに含まれない。外部にある制作原本・作品データは別途管理する。
- カメラや地形のコードとアトラスは今回のゲーム本体に含まれる。以前から GitHub にある MP3 20 本は既存リンクとの互換のため残し、Sites の保存対象 205 ファイルと区別する。

## GitHub 版 v0.12.5 への申し送り

基準は komarinet/instant の 3044638db670f875fca8736a3c7b769c46fda33f。上記は v0.12.4 の記録。柊編ステージ1の最新実装は GitHub の game002 にある。Sites の編集元は v0.12.4 のまま。Sites で次の編集を始める前に、Sites の変更を退避し、GitHub の最新 game002 と差分を比較して dist に反映する。特に index.html、js/{config,main,hiragi_city_visuals,hiragi-coast,hiragi-gltf159}.js、models/hiragi-{city,fortress}.glb を一緒に移す。制作用の本書は配信不要。既存の dist 配信設定を保ち、キャッシュキー、GLBの相対URL、縦画面・WebGLと2Dを確認後に公開する。旧 dist からの一括上書きは避ける。

Three.js r159 のグローバルに接続した同版の GLTFLoader を柊1の読込時だけ使う。通信失敗時は既存の立体表示、WebGL初期化失敗時は従来のCanvasへ戻る。viewAt と区画長、riseFrame、戦闘側の描画領域は継続使用。新しい区画は hiragi-coast.js の block、表示範囲とインスタンスは refresh、要塞は hiragi_city_visuals.js で管理。GLB は配信用の実ファイル。Blender原本、生成コード、検証結果は komarinet/3d-skill-studio の checkpoints/recauses-3d-hiragi-stage1 から復旧する。復旧後の out/recauses-3d-hiragi-stage1/qa で blender -b --factory-startup -P atelier.py -- city または -- fortress を実行する。
