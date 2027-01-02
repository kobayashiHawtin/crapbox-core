# 本家 Cosense（`scrapbox.io/crapbox/`）に案Cを導入する

案C「無地フープ × おもちゃ装置」を、本家 Cosense の `https://scrapbox.io/crapbox/` にそのまま適用するための UserCSS と UserScript です。
コピーボタン付きの導入ガイドは **https://kobayashihawtin.github.io/crapbox-core/cosense-install.html** にあります。

## ファイル

- `cosense/dist/style.min.css` — **配信推奨の UserCSS**。`cosense/style.css` を minify し、1行 3,500 バイト未満の安全な境界で折り返した圧縮版（先頭に `@import` を保持）
- `cosense/dist/script.min.js` — **配信推奨の UserScript**。`cosense/script.js` を `oxc-minify` で minify し、トークン境界で安全に折り返した圧縮版
- `cosense/style.css` — UserCSS の可読ソース（正典）。自分のユーザーページ（例：`kbyshwtn`）から読み込むと、ログイン中の自分にだけ適用される（他メンバーの画面は変わらない）
- `cosense/script.js` — UserScript の可読ソース（正典）。左下に完全無音のテキスト FX **ミニスキフ（ユーロラック／ペダルボード構成）** を出し、別枠で**上部ワイド風景ステージ（`#crapbox-concept-walker`）** を配置する。`MOD // ENV FOLLOWER` ＋ `MIDI FX (3)` ＋ `AUDIO FX (4)` ＋ `◎ CV` パッチジャック ＋ `PATCH 01〜04` を1枚に収める。外部ライブラリ依存なし・Web Audio API 不使用

### 配信用ビルド（圧縮版）

`cosense/dist/` は `cosense/style.css` と `cosense/script.js` から決定論的に生成します。正典は常に可読ソースの2ファイルで、`cosense/dist/` は生成物を Git 管理（GitHub Pages 公開・Cosense 貼付用）しています。`node_modules/` はコミットしません。

```powershell
npm install
npm run build:cosense   # 生成＋前後比較表を出力
npm run check:cosense   # dist とのバイト一致・行長・@import・ESM 構文・LF を検証
```

Cosense の `previewEdit` API は 1 リクエスト約 25〜30KB で `HTTP 413 Payload Too Large` になるため、圧縮版は 1 行最大 3,500 バイト未満（CSS は約 1,900 バイト、JS は最大 3,400 バイト）に折り返しています。コードブロックへは**数行ずつ（25〜30KB 以内のチャンクに分けて）貼り付けて保存**してください。可読ソースは 1 行が長く 1 回の貼付量も大きいので比較・保守用です。

配信サイズ（2027-01-02 実測）：`style.min.css` 26行 / 47,181 B / gzip9 7,589 B、`script.min.js` 18行 / 53,797 B / gzip9 21,616 B。

## 1. UserCSS を自分のページだけに適用する（他メンバーと位相をズラす）

`settings` ページには書かず、自分のユーザーページ（例：`kbyshwtn`）にだけ読み込みます。他のメンバーからは通常の `crapbox` のまま見え、自分だけ案Cの位相で閲覧・編集できます。

1. `https://scrapbox.io/crapbox/` で **`crapbox-core-style`** ページを新規作成する。
2. `style.css` というコードブロックを作り、`cosense/dist/style.min.css`（推奨・圧縮版）の中身を 25〜30KB 以内のチャンクに分けて貼り付けて保存する。可読版 `cosense/style.css` でも同じ見た目になる。
3. 自分のページ（例：`kbyshwtn`）の `style.css` コードブロックに、次の1行を追加して保存する。

```css
@import '/api/code/crapbox/crapbox-core-style/style.css';
```

これで `kbyshwtn` としてログインしている間だけ `crapbox` 内の全ページに案Cの見た目が適用されます。
既存の `@import '/api/code/crapbox/xx202import/style.css';` はそのまま残して併用できます。
他メンバーも自分のページに同じ1行を足せば、同じ位相に参加できます（全員に一括適用したくなった場合のみ `settings` へ移せます）。

## 2. UserScript を自分のページだけに適用する

1. `crapbox-core-script` ページを新規作成し、`script.js` というコードブロックに `cosense/dist/script.min.js`（推奨・圧縮版）の中身を 25〜30KB 以内のチャンクに分けて貼り付けて保存する。可読版 `cosense/script.js` でも同じ挙動になる。
2. 自分のページ（例：`kbyshwtn`）の `script.js` コードブロックに、次の1行を追加して保存する（初回のみ Cosense のアカウント設定 → `Extensions` で UserScript を有効化）。

```js
import '/api/code/crapbox/crapbox-core-script/script.js';
```

既存の `import '/api/code/crapbox/xx202import/script.js';` はそのまま併用できます。
ドックは左下固定（`left: 14px; bottom: 16px; z-index: 900`）なので、右下（`right: 10px; bottom: 20px`）の「日記」ボタンとは重なりません。

### 完全無音のテキスト FX ミニスキフ（ユーロラック／ペダルボード構成）

音（Web Audio API）は一切使わず、書く・読む・辿る感覚だけをテキストと DOM 属性で変調します。**DOM のテキストノードは1文字も書き換えません**。タブや長文説明は置かず、上から下へ実機のシグナルフロー順に1枚のスキフへ収めます。

#### 折りたたみバー（左下固定）
- `● FX RACK`（いずれか ON でミント LED 点灯）＋ 超小型ライブ CV バー ＋ `HH:MM` ＋ `+`。右下の「日記」ボタンとは重なりません。

#### 展開パネル（Mini Skiff）
- 幅 **316px**（モバイルは `calc(100vw - 24px)`）、最大高さ **82dvh**（必要時のみ縦スクロール、横溢れ 0px）。案Cの2px墨黒枠・生成り紙・硬いオフセット影・ミント LED に、ユーロラックの四隅ネジ（`⊕`）・2px仕切り線・信号経路ラベルを重ねています。

#### 1. SKIFF TOP BAR（ヘッダ）
- 左：`FX SKIFF` の見出し ＋ `FORS` 盤切替スイッチ。歩く人チャームと `HIKIKAESU` はここから分離し、上部ワイド風景ステージへ移しました。
- 右：赤い／反転の **`BYPASS`** ボタン。ON で全 FX・CV パッチ・FB を一括バイパス（状態はボタンが赤反転で点灯）。

#### 上部ワイド風景ステージ（`#crapbox-concept-walker`・常時表示）
- FX RACK の開閉や全 FX OFF と無関係に常時表示される、等高線地形のワイド風景ステージ（地形寄り `terrain` 配合固定）。旧来の棒人間・黒いニコちゃんと試作用コントロールバーは持ちません。2px墨黒枠＋硬いオフセット影。
- **配置**：一覧ページは `.container` 内の `.quick-launch` 直上に幅100%×高さ140px（PC）、モバイルは幅100%×112px。記事ページは `.page-wrapper` 内の `.page` 直上に幅100%×84px（モバイル72px）のスリム横長帯として置き、本文や右サイドツールボタンと重なりません。SPA 遷移に追従して同じ DOM のまま配置だけ切り替わります。
- **風景 Canvas（`<button class="cb-walker-stage">`）**：高精細マーチングスクエア等高線（16水準・主曲線4本ごと）＋1-bit Bayer ディザ陰影＋座標目盛りを DPR 対応 Canvas へ描きます。等高線沿いの軌跡が極小マーカーとともに伸び、折り返し印と繊細な1pxの雨・風・霧が動きます。PAPER 盤は生成り `#F6F3EA` × 墨 `#151515` × 緑 `#1F8F6C`、FORS 盤は `#F4F4F5` × `#141418` × 紫 `#6E5699` へ即時切替。クリックでページ遷移せず進行方向が反転し、折り返し印を刻んで風雨を慣性ごと逆再生します。
- **引き返すボタン**：右下にそっと重なる素の日本語テキスト `引き返す` のみ（`↺` などのアイコンなし、二重ラベル・`REV` 枠・仕切り箱なし）。クリックすると 120ms のステップ反転のあと、`GET /api/pages/crapbox?limit=100&skip=<ランダム>` で実ページを取得し、**Cosense の SPA ルーティング（内部リンクまたは `.app` 配下の一時アンカーを `.click()`）** でフルリロード・FOUC なしにランダムな1ページへ遷移します（SPA 遷移できない例外時のみ `location.assign` にフォールバック）。
- **省電力・EF 連動**：風景の更新は画面内に見えている間だけ 30fps 上限の `requestAnimationFrame` で動き、`document.hidden` や画面外、`prefers-reduced-motion` では停止します。雨・風の本数と速度、マーカー速度は EF 出力（`state.ef.value`）に連動し、全 FX OFF でも地形・軌跡・微風は軽く動き続けます。`prefers-reduced-motion: reduce` では静止風景のまま、クリックで1回反転します。
- **旧静的チャーム**：`quick-launch::after` の1-bit 歩く人＋スマイルのプレートは撤去済みです（UserScript 無効時も表示しません）。
- **選択ポップアップ（`.popup-menu`）**：記事内のテキスト選択で出る「リンク／強調／斜体／打ち消し／プレーンテキストをコピー」等のメニューは、外側 `.popup-menu` を透明の全幅オーバーレイに保ち、`.button-container` を生成り紙 `var(--cb-paper)` × 墨黒 `var(--cb-ink)` × 2px墨黒枠＋硬い影、`.button`／`button`／`a` を生成り紙×墨黒、区切り線と吹き出し三角（`.triangle`）を墨黒、ホバー／選択中はミント地×墨黒文字に統一します。通常・FORS盤・プロジェクトダークテーマ下のいずれでも高コントラスト（墨/生成り 16.46、FORS 16.72、墨/ミント 7.95、FORS 8.00）で、幅は親の100%に収めスマホでも横溢れしません。

#### 2. PATCH（1クリック・プリセット4連）
1行4等分のバンクボタン。選択中は墨黒反転＋ミント点。`title` に短いヒントのみ持ちます。
- `01 CRUNCH` — `SRC: TRIG` → `KASURE` + `OTT`（CV 刺し済み）
- `02 FOLD` — `SRC: CARRIER` → `FOLDBACK` + `KASURE`（CV 刺し済み）
- `03 1-HOP` — `BOUNCE` + `ECHO` + `GATE`
- `04 SELF` — `SRC: POST` + `FB 72%` → `EROSION` + `KASURE` + `◎ SELF`

#### 3. MOD // ENV FOLLOWER（Abacus / M4L Envelope Follower 風）
- ヘッダ行：`MOD // ENV FOLLOWER` ＋ 右に等幅の `OUT 0.64`（ENV 出力値）。
- **オシロスコープ窓**：全幅×38px の 1-bit Canvas。黒縦バー＝入力トランジェント、ミントの階段カーブ＝包絡線（`prefers-reduced-motion` ではイベント更新時のみ）。
- **SRC 3連トグル**：`CARRIER`（視界テキスト密度：元 carrier）/ `TRIG`（打鍵・スクロール：元 typing）/ `POST`（FX 後出力：元 postfx）。短いヒントは `title` のみ。
- **ENV フェーダー**：`RISE`（立ち上がり 0–100）/ `FALL`（余韻 0–100）/ `FB`（フィードバック量 0–100）＋ 隣に `FF/FB` トグル。`FF` 時は FB フェーダーを無効・薄表示、`FB` 時はトグル点灯＋有効化。
- **CV OUT ──▶ パッチバー**：左に刺さっている CV 先を `KASURE · EROSION` のように極短表示（未接続は `UNPATCHED`）。右に自己フィードバック専用ジャック **`◎ SELF`**（クリックで ON/OFF、ON でミント点灯し、OUT が自身の `FALL` へ再帰パッチ＝`selfFall`）。

#### 4. FX CHAIN（縦列ペダルボード：`MIDI FX (3)` → `AUDIO FX (4)`）
左端を貫く細い縦の信号線に沿って7台のミニペダルが並びます（各行 30px）。各ペダルは **LED ランプ（8px丸・ON=ミント点灯／OFF=紙色消灯）＋ エフェクター名 ＋ 極短タグ ＋ 右寄せ CV メーター（CV 刺し中かつ ON のときだけミントで伸縮）** のフットスイッチと、右端に **3.5mm ジャック風 `◎ CV` ボタン**（CV IN ソケット）。

- `── MIDI FX (3) ──`
  - **`BOUNCE`** `1-HOP` ＋ `◎ CV`（旧 BOUNCY）。リンクホバーで同一オリジン `GET /api/pages/v2/crapbox/<title>?followRename=true`（キャッシュ最大60件）から冒頭3行を跳ね覗き。
  - **`ECHO`** `DELAY`（旧 ECHO）。CV ジャックなし、右端に `3-TAP`。前ページ履歴を右上へ最大3件残像表示しクリックで戻る。
  - **`GATE`** `THRESH` ＋ `◎ CV`（旧 GATE）。関連ページ・一覧カードを閾値で破線スリット（40px）に閉じ、ホバー／フォーカスで開く。
- `── AUDIO FX (4) ──`
  - **`KASURE`** `CRUNCH` ＋ `◎ CV`（旧 KASURE）。黒100%実線＋紙色100%抜けだけの2値バーコード掠れ（`--cb-kasure-amt` 0〜1、編集中行・ホバー行は実線へ戻る）。
  - **`EROSION`** `WOBBLE` ＋ `◎ CV`（旧 YORE）。SVG `feTurbulence`＋`feDisplacementMap` で窓枠・カード・ナビを揺らす（連動時 `scale` 1.2〜8.5）。
  - **`FOLDBACK`** `INVERT` ＋ `◎ CV`（旧 FOLDBACK）。密度スコアが閾値を超えた行だけ `data-crapbox-fold="1"` で墨地×生成り紙へ折り返し反転（`.cursor-line`・`.line-title` 除外）。
  - **`OTT`** `COMP` ＋ `◎ CV`（旧 OTT）。深い行（`data-cb-depth`）を大きく墨黒へ寄せる階層ダイナミクス圧縮＋打鍵トランジェント（`.cursor-line` 左端に墨黒＋ミントのバーがフラッシュ、`font-size` を揺らさずカーソル座標を守る）。

#### ◎ CV パッチジャックの挙動
- 対象は `BOUNCE / KASURE / EROSION / FOLDBACK / OTT / GATE` の6台（`ECHO` は `3-TAP` 表示のみ）。
- `◎ CV` をクリックしてパッチ ON：外枠が太黒＋中心がミント点灯（`aria-pressed="true"`）。そのペダルが OFF でも自動で ON になり、`data-crapbox-<fx>="on"` が即反映されます。
- ペダル本体をフットスイッチで OFF にすると、その CV パッチも連動解除して状態ズレを防ぎます。
- `BYPASS` 中に `◎ CV` を刺すと、BYPASS が解除されペダル本体も点灯します。
- CV 連動は従来の EF エンジン（約15fps・64ms スロットリングの `requestAnimationFrame`、`tanh` による 0..1 ソフトクリップ）をそのまま使用。全 FX OFF＋ドック閉で rAF は停止します（上部風景ステージは自前の低負荷 rAF ループで別管理）。

#### 引き返す（旧 HIKIKAESU）
- 上部風景ステージ右下の素の `引き返す` ボタンを押すと、折り返し印＋風雨の慣性逆再生＋120ms のステップ反転（`data-crapbox-flash="1"`）のあと、同一オリジン `GET /api/pages/crapbox?limit=100&skip=<ランダム>` で実ページを取得し、`count` 件全体からランダムに1ページへ **Cosense の SPA ルーティングで** 遷移します。フルページリロード・CSS 再読込による FOUC は発生しません。

#### FORS 盤／マスタード盤・カーソル墨黒固定
- `FORS` スイッチで地色をマスタード `#E8D48C` ⇄ アルミ灰 `#DFDFE2`（ピン留めカードの上辺ラインと右上の折れは紫、風景ステージも `#F4F4F5` / `#141418` / 紫 `#6E5699` へ即時切替）へ切替。`localStorage` に永続化します。
- 起動時に `<style id="crapbox-core-cursor-fix">` を `document.head` 末尾へ注入し、`html[data-project-theme="default-dark"]` が後から被さっても `.cursor svg rect` の実測 `fill` は **`rgb(21, 21, 21)`** 固定、IME 変換背景は生成り紙、選択はミントを維持します。

UserScript はページへの書き込みを一切行いません（`GET` のみ）。キー入力・スクロール・マウスは passive 観測のみで、`#text-input` の入力や `scrapbox-select-suggestion` を妨げません。

## 元に戻す

- UserCSS：自分のページ（例：`kbyshwtn`）の `style.css` から `@import '/api/code/crapbox/crapbox-core-style/style.css';` の1行を削除するか、`/* … */` でコメントアウトして保存する。
- UserScript：自分のページの `script.js` から `import '/api/code/crapbox/crapbox-core-script/script.js';` の行を削除するか、`//` でコメントアウトして保存する。
- 素材ページ（`crapbox-core-style` / `crapbox-core-script`）を消しても元に戻る。

## CSP・既存設定との関係

- 実測済みの CSP（`style-src 'self' fonts.googleapis.com ... 'unsafe-inline'`、`font-src 'self' cdnjs.cloudflare.com fonts.gstatic.com`、`img-src * data: blob:`、`script-src 'self' ...`、`connect-src 'self' ...`）の範囲内だけで動きます。
- 外部オリジンの CSS `@import` や画像 URL には依存しません（Google Fonts、`data:image/svg+xml`、同一オリジンの `/api/pages/…` のみ）。
- `cosense-install.html` が配る `cosense/dist/style.min.css` / `cosense/dist/script.min.js` は、実サイトで `serviceWorkers: 'block'` の Playwright から同一オリジンの `<link>` / `<script type="module">` として注入し、可読版 `cosense/style.css` / `cosense/script.js` と算出スタイル・挙動が一致することを検証しています（本番のキャッシュ済み素材ページとは別に、リポジトリの実ファイルを route で返す）。
- `xx202import` が行うピン留め独立表示・コード行番号・インデント縦線・箇条書き半減・外部リンク区別はそのまま残します。
- 実サイトでの注入検証結果はルートの `DESIGN.md` と `README.md` に記録しています。
