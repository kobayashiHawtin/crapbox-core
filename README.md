# crapbox-core

Cosense（旧 Scrapbox）プロジェクト [`crapbox`](https://scrapbox.io/crapbox/) の「ブログコア化」に向けた、3つの独立した世界観プロトタイプと比較ポータルです。

- 比較ポータル: https://kobayashihawtin.github.io/crapbox-core/
- 本家 Cosense 導入ガイド（案C・ワンクリックコピー）: https://kobayashihawtin.github.io/crapbox-core/cosense-install.html
- 旧 UserCSS 比較ページ: https://kobayashihawtin.github.io/crapbox-core/legacy-usercss.html
- GitHub: https://github.com/kobayashiHawtin/crapbox-core

## 3つの世界観プロトタイプ（Experience / 置換）

旧「1つの同じレイアウトに色だけ変えたテンプレ」は `legacy-usercss.html` に退避し、新しい `index.html` は A / B / C を1クリックで切り替える比較専用ポータルにしました。A・B・C は HTML 構造・地色・書体・1-bit ディザ図像・インタラクションのすべてが別物です。

| 案 | ファイル | 世界観 | 地色・アクセント | 書体 | ビジュアルアンカー |
| --- | --- | --- | --- | --- | --- |
| A | `prototypes/a-moere.html` | メンテ中のモエレ沼（質量 × 綻び） | 灰緑 `#B8BBB2` / 面 `#C3C6BD` / 墨 `#181A17` / 安全オレンジ `#C84316` | Shippori Mincho + JetBrains Mono | 全幅 210px Canvas：台形の丘・ガラスのピラミッド・削り出された石塊・点描の空。ZONE 03 の斜線ハッチと破線枠 |
| B | `prototypes/b-kettle-rain.html` | ケトルと雨の観測盤（摩擦 × 明滅） | 空色→砂紙の縦グラデ / インク `#15202B` / コバルト `#1F4FD1` | Atkinson Hyperlegible Next + Zen Kaku Gothic New + JetBrains Mono | 全幅 200px Canvas：左に湯気の立つケトル、右から斜めに降る雨、下端の水面の波紋 |
| C | `prototypes/c-hoop-toy.html` | 無地フープ×おもちゃ装置（不透明性 × 逸脱） | マニラ黄 `#E8D48C`（1クリックで FORS 盤 `#DFDFE2`）/ 生成り紙 `#F6F3EA` / 太線 `#151515` / ミント `#3BC093` / 紫 `#6E5699` | Space Grotesk + Zen Kaku Gothic New + Shippori Mincho + JetBrains Mono | 左カラムのミント緑チャームプレート：歩いては引き返す 1-bit の人影ループ＋極太線画スマイルバッジ |

### 案A：メンテ中のモエレ沼

- 極細1px罫線のステータス帯（`crapbox — 3,851 pages` / `質量観測` / `現在 1区画メンテナンス中`）の下に、非対称2面（左60%の明朝体読書面｜1px縦罫線｜右40%のインデックス・断片ログ）。
- **草刈り区画を移す**：ボタンで ZONE 01〜04 が風景と右リスト上を巡回し、該当する1〜2件の行が斜線ハッチ＋「※草刈り・調整中のため一時閉鎖（クリックで強行突破）」に変わる。
- **質量（削り深度）調整**スライダーで、Canvas の石塊の削りと明暗閾値がリアルタイムに変わる。
- 右下幅いっぱいの漆黒ボタン**引き返す（ランダムなページへ）**。

### 案B：ケトルと雨の観測盤

- 左レール260px：折りたたみ式の概念カテゴリ `/ links`（`> 倫理・身振り` ほか）＋メンバー絞り込み、その下に 1px 極細丸角14px の `OBSERVATION` 計器パネル（波形コイル・雨量マトリクス・68% 円弧ゲージ・物理ピルトグル2つ）。
- 右メイン：1px 下線だけの検索欄、`/ date | / links | / text` の3列ログ表。行クリックでテーブル上部に記事リーダーが展開し、戻るボタンで一覧復帰。ホバーは 60ms `steps(1)` の白黒／コバルト反転。
- **明滅 / 雨の摩擦**：ON で上部 Canvas の雨粒と湯気が約4fpsのコマ送りになり、記事内リンクが微かにステップ明滅する。
- **脊髄モード（言語野OFF）**：ON で文字がぼやけ、行長・インデント構造・対話の「かたちの波形」だけがくっきり浮かぶ。
- 各ページ行の日付横に、8×8 ピクセルのコバルト「雨粒／波紋／湯気／雲」グリフを表示。

### 案C：無地フープ×おもちゃ装置

- `tapes` 風の1行ステータスバー（`NOT PLAYING | crapbox-core | 3,851 PAGES | OPACITY: HIGH | 現在時刻`）＋太枠2.5pxの大きなナビタブ（`INDEX` / `READ` / `TOY FX` / `引き返す`、アクティブは黒塗り白文字イタリック）。
- 太枠2.5px＋硬い影のクラシック窓（タイトルバー `● ○ ○   crapbox — 役を与えない場`）：左にチャンネル木＋チャームプレート＋物理スイッチ3連、右に無地で読みやすい本文＆対話エリア。
- **FORS 盤に切り替え**：筐体地色を冷たいアルミ灰へ1クリックで変更（ミント緑・深い紫のアクセントに切替）。
- **TOY FX 物理スイッチ3連**
  - `YORE（線のヨレ・襞化）`：SVG フィルター（`feTurbulence` + `feDisplacementMap`）で窓枠と見出しが手描きのようにうねる。
  - `OPACITY（不透明フィルター）`：本文と一覧の一部語句を 1-bit ディザの黒い伏せ帯で覆い、ホバー／クリックした行・語句だけ透けて読める。
  - `HIKIKAESU（引き返す）`：画面が一瞬ステップ反転し、チャームの1-bit人物が逆走してランダムな別ページへ跳躍する。

## 共通データ（`prototypes/data.js`）

- 公開 `crapbox` の実公開ページに基づく記事データ14件（公開タイトル・実 URL・公開要旨のみ）。個人情報・本名・勤務先・住所は含めません。
- メンバー5名（`kbyshwtn` / `nozakimugai` / `Kai` / `shomabo333` / `toreytak`）それぞれに固有の 8×8 モノクロ1-bitピクセルグリフを持ち、各案の `[name.icon]` 対話インデントと、案Bの日付グリフに使います。
- A・B・C はすべてこのファイルを読み込みます。すべてのページ一覧・関連リンクから実 Cosense URL の外部リンク（`target="_blank"`）を開けます。

## 比較ポータル（`index.html`）

- 最上部44pxの極薄ダークバー（`#141414`、白文字 `#F2F2EE`）。
  - 左：`crapbox-core`
  - 中央：`A: メンテ中のモエレ沼` / `B: ケトルと雨の観測盤` / `C: 無地フープ×おもちゃ装置` の切替ボタン（URL ハッシュ `#a` / `#b` / `#c` 同期、初期表示は `#a`）
  - 右：`本家Cosense用`（`cosense-install.html` への導線。モバイルでは `本家`）、`単体で開く ↗`（選択中のプロトタイプを別タブで開く）、`旧UserCSS`（`legacy-usercss.html`）への控えめなリンク
- 残りの全画面（`calc(100dvh - 44px)`）を `<iframe id="stage">` にして選択中のプロトタイプを表示します。
- モバイル幅ではブランド名と長いラベルを畳み、`A` `B` `C` の短い切替と `単体↗` / `旧UserCSS` だけを44pxバーに残します。

## 本家 Cosense 実装（案C：`cosense/`）

採用された案Cを、本家 `https://scrapbox.io/crapbox/` へ直接適用できる UserCSS と UserScript に移植しています。導入手順は [`cosense/README.md`](cosense/README.md)、ワンクリックコピー付きのガイドは [`cosense-install.html`](https://kobayashihawtin.github.io/crapbox-core/cosense-install.html) です。

- **`cosense/style.css`（個人適用：`kbyshwtn` 等）**：`settings` は触らず自分のユーザーページから読み込むことで、他メンバーと位相をズラしたまま自分の画面だけ案Cへ切り替えます。Google Fonts（Space Grotesk / Zen Kaku Gothic New / JetBrains Mono）、`:root` のマスタード盤と `html[data-crapbox-theme="fors"]` の FORS盤、上部ナビ（生成り紙の検索フォーム・太枠四角の新規作成ボタン）、一覧の無地生成り紙カード＋ピン留めのクラシック窓バー、記事のクラシック窓（`.page::before` に `● ○ ○   crapbox — 役を与えない場`）、関連ページ一覧を CSS だけで成立させます。
- **`.quick-launch::after` の固有チャーム**：ミント緑 `#3BC093` のプレート＋1-bit 歩く人＋脱力スマイルの `data:image/svg+xml`。`pointer-events: none` で一覧ボタンの操作を妨げません。
- **`cosense/script.js`（任意・自分のページだけ）**：左下固定（`left: 14px; bottom: 16px; z-index: 900`）の折りたたみ式 `TOY FX` ミニドック。右下（`right: 10px; bottom: 20px`）の既存「日記」ボタンとは重なりません。
  - 48×28 の 1-bit 歩く人チャーム Canvas（`image-rendering: pixelated`、`prefers-reduced-motion` で静止、クリックで逆走）
  - `FORS盤`・`YORE`・`OPACITY` の3スイッチ（`localStorage` 永続化）＋ `引き返す`
  - `OPACITY` は `.page-list-item .description` と `.lines .line:not(.line-title):not(.cursor-line)` の約35%に `data-crapbox-redact="1"` を付けるだけ。テキストノードは1文字も書き換えず、CSS の `::after`（4px 45°の1-bitディザ）で覆い、`:hover` / `:focus-within` で `opacity: 0` にして透けさせます。編集中の `.cursor-line` には付かず、`MutationObserver` で SPA 遷移にも追従します。
  - `引き返す` は 120ms の `data-crapbox-flash="1"` 反転とチャーム逆走のあと、`GET /api/pages/crapbox?limit=100&skip=<ランダム>` で実ページを取得。初回は `count` を読み、その件数全体からランダムな1ページへ遷移します（ページへの書き込みは一切しません）。
- **共存**：`xx202import` のピン留め独立表示（`.page-list > .grid > .page-list-item.pin + .page-list-item`）はそのまま効き、コード行番号・インデント縦線・箇条書き半減・外部リンク区別も維持します。外部オリジンの CSS/画像には依存せず、CSP は `fonts.googleapis.com` / `fonts.gstatic.com` / `data:` / 同一オリジンのみです。

## 1-bit ディザ図像の作り方

- A・B の最上部 Canvas は **本物の 4×4 Bayer ディザ行列**（`prototypes/data.js` の `bayer()`）で、セルごとの濃淡を閾値処理して描画します。
- Canvas は低解像度のバッファ（実測 3.5〜4px セル）を `image-rendering: pixelated` で拡大し、B はコバルト1色、A は墨×地色の完全2値で描きます。
- メンバーグリフ・日付グリフ・C のウォーカーも 1-bit ピクセル Canvas です。
- `prefers-reduced-motion: reduce` では B のコマ送り、C のウォーカー歩行・反転フラッシュ、各遷移を停止します。

## 旧 UserCSS（`themes/` — 削除せず保持）

旧比較ページ（`legacy-usercss.html` / `preview.css` / `preview.js`）と3素材はそのまま残しています。

| 素材 | ファイル | 筐体面 | インク | 補助 | 面（コード／引用） |
| --- | --- | --- | --- | --- | --- |
| CERAMIC（既定） | `themes/ceramic.css` | `#ECEFE7` | `#161816` | `#555C50` | `#E2E6DC` |
| ALUMINUM | `themes/aluminum.css` | `#E1E0E2` | `#0B0B0C` | `#4F4E54` | `#D5D4D7` |
| OLED | `themes/oled.css` | `#111211` | `#E7EAE2` | `#989E93` | `#1B1D1B` |

`themes/current.css` は既定 CERAMIC を読み込む切替用の1行です。旧ページは上部バーでテーマ・INDEX/PAGE・`@import COPY` を切り替えられます。

### `crapbox/settings` へ適用するときの注意（CSP、2026-12-30 実測）

`https://scrapbox.io/crapbox/` の CSP は `github.io` からの CSS 読み込みを許可していません。実 Cosense へ入れるときは `themes/<name>.css` の中身をそのまま同一オリジンの `settings` の `style.css` コードブロックへ貼ってください（同梱の Google Fonts `@import` は許可されます）。`@import url("https://kobayashihawtin.github.io/...")` の1行は CSP 許可環境・比較プレビュー向けです。

## 検証

- `impeccable detect --json index.html prototypes/a-moere.html prototypes/b-kettle-rain.html prototypes/c-hoop-toy.html`：エラー・低コントラスト・見出し飛びなし。助言（advisory）は3件のみで、いずれも設計意図によるもの（Aの草刈り閉鎖行の斜線ハッチ、Cのネオブルータリズム指定の硬いオフセット影）。
- Playwright で4画面（`index.html` と A/B/C 単体）を PC 1440×900・モバイル 390×844 で実測：コンソールエラー0・ページエラー0、横溢れ0px、Canvas 非単色描画、本文コントラスト AA 以上、最小文字12px以上、各案の全インタラクション（A: 草刈り移動・削り深度・閉鎖行強行突破・引き返す、B: 明滅・脊髄モード・絞り込み・検索・記事展開/復帰、C: YORE・OPACITY・FORS 盤切替・HIKIKAESU・チャンネル・ビュー切替）を確認済み。

## 実サイト注入検証（2026-12-30）

Playwright（Chromium）で `https://scrapbox.io/crapbox/`（一覧）と `https://scrapbox.io/crapbox/%E7%A7%81%E3%81%AB%E5%BD%B9%E3%82%92%E4%B8%8E%E3%81%88%E3%81%AA%E3%81%84`（記事）を開き、`cosense/style.css` を同一オリジンの外部スタイルシート、`cosense/script.js` を `type="module"` として注入して実測しました（ページへの書き込みなし）。

- 自動チェック **107件すべて通過**（テーマ／スクリプト由来のコンソールエラー・ページエラー・CSP 違反 0。既存の gyazo 画像 503 のみ除外）。
- PC 1440×900・モバイル 390×844 の一覧／記事、ドック開閉時、OPACITY ON 時、FORS 盤のいずれも `scrollWidth <= innerWidth`（横溢れ 0px）。表示中の文字は最小 12px 以上。
- マスタード盤の `body` 背景 `rgb(232, 212, 140)`、記事 `.page` の無地生成り紙 `rgb(246, 243, 234)`・2px黒枠・硬い影 `6px 6px 0`、`FORS盤` の `rgb(223, 223, 226)` / `rgb(244, 244, 245)` を実 DOM で確認。
- `OPACITY` ON：記事本文は候補42行中14行（33%）、一覧説明は候補67件中29件（43%）を伏せ（ハッシュ閾値35%のため標本で変動）、`textContent` は完全一致、`characterData` / `childList` 変更 0件、`.line-title`・`.cursor-line` への付与 0件、`:hover` で `::after` の `opacity: 0` を確認。
- `prefers-reduced-motion: reduce`：チャーム Canvas は歩かず（600ms後も同一ハッシュ）、クリックで1回だけ反転して静止。`YORE` のフィルタは有効のまま、フラッシュ反転は無効。
- `YORE` ON：`.page` / `.page-list-item` / `.navbar` に `filter: url("#crapbox-yore-filter")`、ドックには適用されないことを確認。
- `引き返す`：`/api/pages/crapbox?limit=100&skip=0` で `count`（検証時 3,852件。依頼時の 3,851 から1件増）を読み、続けてランダムな `skip`（実測 1,442）で100件を取得し、生成した `/crapbox/%E3%82%BD%E3%83%95%E3%83%88%E3%82%A6%E3%82%A7%E3%82%A2%E7%9A%84%E9%9F%B3%E6%A5%BD`（ソフトウェア的音楽）へ実際に遷移。反転フラグは 6,649ms→6,774ms（125ms）で解除。
- `localStorage` 永続化：FORS盤・YORE・OPACITY を ON にして再読み込みすると、3状態と伏せ帯が復元されることを確認。
- 右下の「日記」ボタン（`right: 10px; bottom: 20px; width/height: 50px`）を模擬配置し、ドック（開閉とも）と矩形が重ならないこと、クリックを遮らないことを PC／モバイルで確認。
- コントラスト（計算値）：墨/生成り 16.46、墨/マスタード 12.37、補助/生成り 8.77、補助/マスタード 6.59、墨/ミント 7.95、白/紫 6.08、FORS 墨/生成り 16.72、FORS 補助/生成り 8.55。最小は白/紫の 6.08 で WCAG AA 以上。

## ローカルで見る

```powershell
cd C:\Users\rikir\my_dev\crapbox-core
python -m http.server 8000
```

`http://localhost:8000/` を開いてください。`http://localhost:8000/prototypes/a-moere.html` など単体でも開けます。

## 構成

```text
crapbox-core/
├─ index.html                 比較ポータル（44pxダークバー + iframe #stage、#a/#b/#c、本家Cosense用リンク）
├─ cosense-install.html       本家 Cosense 導入ガイド（案C・ワンクリックコピー）
├─ legacy-usercss.html        旧 UserCSS 比較プレビュー（退避）
├─ preview.css / preview.js   旧比較プレビュー用
├─ cosense/
│  ├─ style.css               本家 Cosense 用 UserCSS 本体（案C・個人ページ適用で位相をズラす）
│  ├─ script.js               本家 Cosense 用 UserScript（TOY FX ミニドック・個人ページ適用）
│  └─ README.md               本家への導入手順・元に戻す手順
├─ prototypes/
│  ├─ data.js                 共通記事データ14件・メンバー5名の8×8グリフ・日付グリフ・Bayer 4×4
│  ├─ a-moere.html            案A：メンテ中のモエレ沼
│  ├─ b-kettle-rain.html      案B：ケトルと雨の観測盤
│  └─ c-hoop-toy.html         案C：無地フープ×おもちゃ装置
├─ themes/                    旧 UserCSS 4ファイル（ceramic / aluminum / oled / current）
├─ PRODUCT.md
├─ DESIGN.md
└─ README.md
```

## Phase 2 以降

案Cが採用され、`settings` を触らず自分のユーザーページ（`kbyshwtn`）だけに適用して他メンバーと位相をズラせる UserCSS と UserScript を用意しました。手順は `cosense/README.md` のとおり、`crapbox-core-style` と `crapbox-core-script` の素材ページを作り、自分のページへ `@import` / `import` を1行ずつ追加するだけです。興味を持った他メンバーも自分のページへ同じ行を足せば任意で参加できます。GitHub にコードを置いて参加者が自由に PR を出せる形は維持します。
