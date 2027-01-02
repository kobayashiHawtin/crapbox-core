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

- `tapes` 風の1行ステータスバー（`NOT PLAYING | crapbox-core | 3,851 PAGES | …`）＋太枠2.5pxの大きなナビタブ（`INDEX` / `READ` / `TOY FX` / `引き返す`、アクティブは黒塗り白文字イタリック）。
- 太枠2.5px＋硬い影のクラシック窓（タイトルバー `● ○ ○   crapbox — 役を与えない場`）：左にチャンネル木＋チャームプレート＋物理スイッチ3連、右に無地で読みやすい本文＆対話エリア。
- **FORS 盤に切り替え**：筐体地色を冷たいアルミ灰へ1クリックで変更（ミント緑・深い紫のアクセントに切替）。
- **TOY FX 物理スイッチ3連**
  - `YORE（線のヨレ・襞化）`：SVG フィルター（`feTurbulence` + `feDisplacementMap`）で窓枠と見出しが手描きのようにうねる。
  - `伏せ帯フィルター（プロトタイプ固有）`：本文と一覧の一部語句を 1-bit ディザの黒い伏せ帯で覆い、ホバー／クリックした行・語句だけ透けて読める。本家 Cosense 実装では黒実線＋紙色スリットの2値掠れ `KASURE` へ差し替え済み。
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

- **配信推奨は圧縮版**：`cosense/dist/style.min.css` と `cosense/dist/script.min.js`。可読ソースの正典である `cosense/style.css` / `cosense/script.js` から `npm run build:cosense` で決定論的に生成し、`npm run check:cosense` で再生成とのバイト一致・全行 3,500 バイト以下・`@import` 先頭・JS の ESM 構文・LF 改行を検証します。Cosense の `previewEdit` は1リクエスト約25〜30KBで HTTP 413 になるため、圧縮版は安全な構文境界で折り返した複数行（CSS 26行／JS 18行）にしてチャンク貼り付けできるようにしています。
- **`cosense/style.css`（個人適用：`kbyshwtn` 等）**：`settings` は触らず自分のユーザーページから読み込むことで、他メンバーと位相をズラしたまま自分の画面だけ案Cへ切り替えます。Google Fonts（Space Grotesk / Zen Kaku Gothic New / JetBrains Mono）、`:root` のマスタード盤と `html[data-crapbox-theme="fors"]` の FORS盤、上部ナビ（生成り紙の検索フォーム・太枠四角の新規作成ボタン）、一覧の無地生成り紙カード＋ピン留めの上辺細線と右上の小さな折れ（文字・バッジ・アイコンなし）、記事のクラシック窓（`.page::before` に `● ○ ○   crapbox — 役を与えない場`）、関連ページ一覧、テキスト選択ポップアップ（`.popup-menu` を生成り紙×墨黒×2px枠、ホバー/選択はミント地×墨黒）を CSS だけで成立させます。
- **上部ワイド風景ステージ（`#crapbox-concept-walker`）**：高精細マーチングスクエア等高線（16水準）＋1-bit Bayer ディザ陰影＋座標目盛りで描く地形ステージ（地形寄り `terrain` 配合固定）。旧来の棒人間・黒いニコちゃん・`quick-launch::after` の静的チャームと試作用コントロールバーは持ちません。一覧は `.container` 内の `.quick-launch` 直上に幅100%×140px（モバイル112px）、記事は `.page-wrapper` 内の `.page` 直上に幅100%×84px（モバイル72px）のスリム横長帯として置き、本文や右ツールボタンと重なりません。等高線に沿う軌跡・極小マーカー・折り返し印と、繊細な1pxの雨・風・霧が動き、EF レベルと連動します。クリックでページ遷移せず向きを反転し、折り返し印を刻んで風雨を慣性ごと逆再生します。`HIKIKAESU` 二重表記・`REV` 枠・`↺` アイコンは撤去し、右下に重なる素の `引き返す` ボタン1つだけにしました。
- **`cosense/script.js`（任意・自分のページだけ）**：左下固定（`left: 14px; bottom: 16px; z-index: 900`）の折りたたみ式 **完全無音・テキスト FX ミニスキフ（ユーロラック／ペダルボード構成）**。右下（`right: 10px; bottom: 20px`）の既存「日記」ボタンとは重なりません。Web Audio API は一切使わず（音を鳴らさず）、ページへの書き込みも一切しません（`GET` のみ）。DOM のテキストノードは1文字も書き換えません。タブ・一般向けの長文説明は置かず、上から下へ実機のシグナルフロー順に1枚へ収めます。
  - **カーソル墨黒固定の即効保証**：起動時に `<style id="crapbox-core-cursor-fix">` を `document.head` 末尾へ注入。`html[data-project-theme="default-dark"]` が後読み・強制されても `.cursor svg rect` の実測 `fill` は **`rgb(21, 21, 21)`** 固定、IME 変換背景は生成り紙、選択はミントのまま。
  - **折りたたみバー（左下固定）**：`● FX RACK`（いずれか ON でミント LED 点灯）＋ 超小型ライブ CV バー ＋ `HH:MM` ＋ `+`。
  - **展開パネル（Mini Skiff）**：幅 **316px**（モバイル `calc(100vw - 24px)`、最大高さ **82dvh**、必要時のみ縦スクロール、横溢れ 0px）。案Cの2px墨黒枠・生成り紙・硬いオフセット影・ミント LED に、四隅ネジ `⊕`・モジュール間2px仕切り線・LED インジケータ・3.5mm ジャック風 `◎` ソケット・信号経路ラベルを追加。マスタード盤／FORS盤の両方に対応。
  - **SKIFF TOP BAR**：`FX SKIFF` の見出し ＋ `FORS` 盤切替スイッチ ＋ 赤い／反転の `BYPASS`（全 FX・CV パッチ・FB を一括バイパス）のシンプルな1行。歩く人チャームと `HIKIKAESU` は上部風景ステージへ分離しました。
  - **PATCH（1行4等分のバンクボタン、選択中は墨黒反転＋ミント点）**：`01 CRUNCH`（SRC: TRIG → KASURE + OTT、CV 刺し済み）／`02 FOLD`（SRC: CARRIER → FOLDBACK + KASURE、CV 刺し済み）／`03 1-HOP`（BOUNCE + ECHO + GATE）／`04 SELF`（SRC: POST + FB 72% → EROSION + KASURE + `◎ SELF`）。
  - **MOD // ENV FOLLOWER（Abacus / M4L Envelope Follower 風）**：ヘッダに `OUT 0.64`。全幅×38px の 1-bit オシロ（黒縦バー＝入力トランジェント、ミント階段カーブ＝包絡線）。`SRC` 3連トグルは `CARRIER`（視界テキスト密度：元 carrier）／`TRIG`（打鍵・スクロール：元 typing）／`POST`（FX 後出力：元 postfx）。`RISE` / `FALL` / `FB` の1行3列ミニフェーダー＋ `FF/FB` トグル（FF 時は FB フェーダーを無効・薄表示、FB 時は点灯）。`CV OUT ──▶` に刺さっている先を `KASURE · EROSION` のように極短表示（未接続は `UNPATCHED`）、右端の `◎ SELF` で OUT を自身の FALL へ再帰パッチ（`selfFall`）。
  - **FX CHAIN（縦列ペダルボード）**：左端を貫く細い信号線（`MIDI → AUDIO`）に沿って7台が並ぶ（各行 30px）。各ペダルは **LED ランプ（8px丸・ON=ミント点灯／OFF=紙色消灯）＋ エフェクター名 ＋ 極短タグ ＋ 右寄せ CV メーター（CV 刺し中かつ ON のときだけミントで伸縮）** のフットスイッチと、右端に **3.5mm ジャック風 `◎ CV` ボタン**（CV IN ソケット）。
    - `── MIDI FX (3) ──`：**`BOUNCE`** `1-HOP` ＋ `◎ CV`（旧 BOUNCY：`GET /api/pages/v2/crapbox/<title>?followRename=true` の冒頭3行を跳ね覗き）／**`ECHO`** `DELAY`（旧 ECHO：CV ジャックなし、右端に `3-TAP`。前ページ履歴を右上へ最大3件残像）／**`GATE`** `THRESH` ＋ `◎ CV`（旧 GATE：関連カードを閾値で閉じホバーで開く）。
    - `── AUDIO FX (4) ──`：**`KASURE`** `CRUNCH` ＋ `◎ CV`（旧 KASURE：2値バーコード掠れ・`--cb-kasure-amt` 0〜1）／**`EROSION`** `WOBBLE` ＋ `◎ CV`（旧 YORE：SVG `feTurbulence`＋`feDisplacementMap`）／**`FOLDBACK`** `INVERT` ＋ `◎ CV`（旧 FOLDBACK：高密度行の墨地×紙色折り返し反転）／**`OTT`** `COMP` ＋ `◎ CV`（旧 OTT：階層ダイナミクス圧縮＋打鍵トランジェント）。
  - **◎ CV パッチジャック**：対象は `BOUNCE / KASURE / EROSION / FOLDBACK / OTT / GATE` の6台。クリック1回で抜き差しし、ON は外枠が太黒＋中心ミント点灯。OFF のペダルに刺すと本体も自動 ON（`data-crapbox-<fx>="on"` 即反映）、ペダルを OFF にすると CV パッチも連動解除。`BYPASS` 中にジャックを刺すと BYPASS を解除して本体も点灯。
  - **軽さ・永続化**：従来の EF エンジン（約15fps・64ms スロットリング、`tanh` ソフトクリップ）を維持し、ドック閉＋全FX OFF時は rAF を止め CPU 0%。上部風景ステージは FX RACK とは別管理の低負荷 30fps 上限 rAF ループで、画面内に見えている間だけ動き、`document.hidden`・画面外・`prefers-reduced-motion` で停止します（全 FX OFF でも地形・軌跡・微風は軽く動き続け、雨・風・マーカー速度は EF 出力に連動）。`prefers-reduced-motion` では静止風景のまま（クリックで1回反転）・付箋アニメ停止・オシロはイベント時のみ更新。FORS盤・各FX・EF（CV パッチ含む）は `localStorage` に永続化。旧 `crapbox-core:opacity` キーは無視します。
  - **引き返す（SPA 遷移）**：上部風景ステージ右下の素の `引き返す` ボタン。折り返し印＋風雨の慣性逆再生＋120ms の `data-crapbox-flash="1"` 反転のあと、`GET /api/pages/crapbox?limit=100&skip=<ランダム>` で実ページを取得し、画面上の内部リンクまたは `.app` 配下の一時アンカーを `.click()` して **Cosense の SPA ルーティングでフルリロード・FOUC なしに** ランダムな1ページへ遷移します（SPA 遷移できない例外時のみ `location.assign` へフォールバック）。遷移後もステージ・FX ドック・テーマ・FX 状態はそのまま維持されます。
- **選択ポップアップ修正**：記事内テキスト選択時の `.popup-menu` は、外側を透明の全幅オーバーレイ、`.button-container` を生成り紙×墨黒×2px枠＋硬い影、`.button` を生成り紙×墨黒、区切り線と三角を墨黒、ホバー/`.selected` をミント地×墨黒文字に統一。通常・FORS盤・プロジェクトダークテーマ下で 7:1 以上のコントラストを確保します。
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
- Playwright で4画面（`index.html` と A/B/C 単体）を PC 1440×900・モバイル 390×844 で実測：コンソールエラー0・ページエラー0、横溢れ0px、Canvas 非単色描画、本文コントラスト AA 以上、最小文字12px以上、各案の全インタラクション（A: 草刈り移動・削り深度・閉鎖行強行突破・引き返す、B: 明滅・脊髄モード・絞り込み・検索・記事展開/復帰、C: YORE・伏せ帯・FORS 盤切替・HIKIKAESU・チャンネル・ビュー切替）を確認済み。

## 圧縮配信ビルドと一致検証（2026-12-31）

- ビルド：`npm install` → `npm run build:cosense`（CSS は `esbuild` で minify し、文字列・括弧ネストを理解した折り返しで 1,900 バイト目標／上限 3,500 バイトに分割。JS は `oxc-minify` で minify し、`acorn` のトークン境界（`;` / `}` の直後）で 3,400 バイト目標／上限 3,500 バイトに折り返し）。
- チェック：`npm run check:cosense` で再生成結果と `cosense/dist/` のバイト一致、全行 3,500 バイト以下、CSS の `@import` 先頭、JS の ESM 構文（`node --check`）、LF 改行を確認。
- Playwright 実サイト注入（`https://scrapbox.io/crapbox/` の記事・一覧 × PC 1440×900 / 1280×800 / モバイル 390×844、`serviceWorkers: 'block'`、同一オリジン `/api/code/crapbox/_test.{css,js}` をルート横取り）で可読版と圧縮版を比較し、主要要素＋全要素＋疑似要素の算出スタイル差分 0 件、コンソールエラー・ページエラー・CSP 違反 0 件を確認（カスタムプロパティの数値表記 `.5` / `0.5` のみ数値等価として正規化）。
- 機能比較（可読版 vs 圧縮版で状態スナップショット 45 ステップが完全一致・各 34 チェック通過）：`PATCH 01〜04`・`BYPASS`・`FORS` 盤切替・7ペダル個別 ON/OFF・`◎CV` 6台の直刺しと連動解除・`◎SELF`・`FF/FB`・`SRC` 3択・カーソル墨黒 `rgb(21, 21, 21)` 固定。
- `reducedMotion: 'reduce'`：上部風景ステージは静止し、クリックで1回反転（`dir` 反転＋`rev` カウントアップ）。
- 初期化時間中央値（注入→ready、5回）：記事 可読 530.7ms / 圧縮 519.9ms、コード記事 可読 1253.7ms / 圧縮 999.4ms。

### サイズ（2027-01-02 実測）

| ファイル | 行数 | 生バイト | gzip9 |
| --- | ---: | ---: | ---: |
| `cosense/style.css` | 2015 | 53,362 | 8,142 |
| `cosense/script.js` | 2522 | 103,648 | 29,689 |
| `cosense/dist/style.min.css` | 26 | 47,181 | 7,589 |
| `cosense/dist/script.min.js` | 18 | 53,797 | 21,616 |

- 旧版（`main` の `614f881`）比：配信 CSS 生 -0.9% / gzip9 -0.6%、配信 JS 生 -11.0% / gzip9 -1.8%。可読 CSS 生 -11.2% / gzip9 -26.1%、可読 JS 生 -9.8% / gzip9 -3.4%。
- ランタイム（ローカル固定フィクスチャ・同一 DOM 比較、新旧交互5回中央値）：定常レイアウト読み取り 300→0回/2.5秒、初期化時レイアウト読み取り 5→2回、初期化時間 -1〜9%、1フレーム平均描画時間 -8〜14%。

## 実サイト注入検証（2026-12-31・TOY FX ミニスキフ刷新版）

Playwright（Chromium）で `https://scrapbox.io/crapbox/`（一覧）と `https://scrapbox.io/crapbox/%E7%A7%81%E3%81%AB%E5%BD%B9%E3%82%92%E4%B8%8E%E3%81%88%E3%81%AA%E3%81%84`（記事）を開き、`cosense/style.css` を同一オリジンの外部スタイルシート、`cosense/script.js` を `type="module"` として注入して実測しました（`serviceWorkers: 'block'`、本家への書き込み・`submitEdit` なし）。

- 自動チェック **107件すべて通過**（スクリプト由来のコンソールエラー・ページエラー・CSP 違反 0。第三者の広告配信・既存 gyazo 画像の失敗のみ除外）。
- 1枚スキフ構成：タブ 0 件。PC 1440×900／モバイル 390×844 の記事・一覧すべてで `PATCH`・`MOD // ENV FOLLOWER`・`MIDI FX (3)`・`AUDIO FX (4)` がスクロールなしで同一画面内に視認でき、パネル高さ 600px（最大 82dvh 以内）、`scrollHeight === clientHeight`。
- レイアウト：PC はパネル幅 **316px**、モバイルは **366px**（`calc(100vw - 24px)`）。記事・一覧の PC／モバイルすべてで画面横溢れ 0px・パネル内横溢れ 0px・最小文字 12px 以上。折りたたみバー・展開パネルとも右下の模擬「日記」ボタンと非重複。
- 構成部品：`PATCH` 4 バンク（`01 CRUNCH` / `02 FOLD` / `03 1-HOP` / `04 SELF`）、`SRC` 3連（`CARRIER` / `TRIG` / `POST`）、`RISE` / `FALL` / `FB` スライダー＋数値、`FF/FB` トグル、`CV OUT ──▶`＋`◎ SELF`、7台のペダル名・タグ（`BOUNCE 1-HOP` / `ECHO DELAY` / `GATE THRESH` / `KASURE CRUNCH` / `EROSION WOBBLE` / `FOLDBACK INVERT` / `OTT COMP`）、`◎ CV` ジャック 6 台、ECHO 行の `3-TAP`、`LED` 8px ランプを確認。
- プリセット切替：4種それぞれで FX 状態・CV/SELF パッチ・SRC/MODE・選択中の墨黒反転＋ミント点・`data-crapbox-*="on"` 属性を確認（`01 CRUNCH`＝TRIG / KASURE + OTT / CV `KASURE · OTT`、`02 FOLD`＝CARRIER / FOLDBACK + KASURE / CV `KASURE · FOLDBACK`、`03 1-HOP`＝BOUNCE + ECHO + GATE / CV `UNPATCHED`、`04 SELF`＝POST / FB 72% / EROSION + KASURE + SELF◎ / CV `KASURE · EROSION`）。
- `BYPASS`：全 FX・CV パッチ・FB・DOM 属性・掠れ／反転／ゲート行を一括解除（ボタン赤反転）。BYPASS 状態から `KASURE` の `◎ CV` をクリックすると BYPASS が解除され、`KASURE` 本体 LED が自動点灯（ミント `rgb(59, 192, 147)`）し、`data-crapbox-kasure="on"`・掠れ行 15 件が即反映。ジャック中心はミント点灯＋外枠太黒。逆にペダルを OFF にすると CV パッチも連動解除（`aria-pressed="false"`・掠れ行 0）。CV メーターは ON＋CV 刺し中のみミントで伸縮（OFF／未接続は 0%）。
- EF 操作：`◎ SELF` ON/OFF（ミント点灯＋`selfFall`）、`FF/FB` トグル（FF 時 FB スライダー `disabled`＋薄表示、FB 時 点灯＋有効）、`SRC` 3択、`RISE` / `FALL` / `FB` スライダー値と数値表示の一致を確認。
- `FORS` 盤切替（`#DFDFE2`／`#F4F4F5`）、`HIKIKAESU`（`GET /api/pages/crapbox?limit=100&skip=…` 発火＋対象 URL へ遷移）、`BOUNCE` の v2 API 取得（実 `GET /api/pages/v2/…?followRename=true` 200・冒頭3行の付箋）、`ECHO`（一覧→記事の履歴を `ECHO -1` として右上に表示）、`GATE`（一覧カード 28/100 件が高さ40pxに閉じ、ホバーで 171px に展開）、`FOLDBACK`＋`KASURE`（記事で反転行 19 件・墨地 `rgb(21, 21, 21)`）、`EROSION`（`#crapbox-yore-filter` の `feTurbulence` 適用）を確認。
- `OTT` 打鍵フラッシュ：記事で行をクリックしてローカル編集モードにした後、合成 keydown（文字入力なし）で `.cursor-line[data-crapbox-keyflash="1"]` とドックの `data-keyflash="1"` が点灯し、約200msで解除されることを確認。
- カーソル：`html[data-project-theme="default-dark"]` を強制しても `.cursor svg rect` の computed `fill` は **`rgb(21, 21, 21)`**（FORS 盤でも同じ）。
- rAF：全 FX OFF＋ドック閉で停止（`running: false`, `raf: 0`）。
- スクリーンショット2枚（記事ページ PC 1440×900、リポジトリ外へ保存）：`fx-v5-skiff-crunch.png`（マスタード盤・`01 CRUNCH` ON・1枚スキフ展開）、`fx-v5-skiff-self.png`（FORS盤・`04 SELF` ON＝FB再帰＋EROSION＋KASURE＋SELF◎点灯）。
- `impeccable detect --json cosense/style.css cosense-install.html`：エラー0・低コントラスト0。警告は既存指定の `Space Grotesk` に対する `overused-font` 2件、助言1件は KASURE の2値スリット用グラデーションを格子背景と判定したもの（1-bit 掠れ表現として意図）。
- コントラスト（計算値）：墨/生成り 16.46、墨/マスタード 12.37、補助/生成り 8.77、墨/ミント 7.95、白/赤 7.47、白/紫 6.08、FORS 墨/生成り 16.72。最小は白/紫の 6.08 で WCAG AA 以上。

## 実サイト注入検証（2027-01-01・上部ワイド風景ステージ／SPA 引き返す／ポップアップ修正版）

Playwright（Chromium）で `https://scrapbox.io/crapbox/` を実際に開き、ローカルの `cosense/dist/style.min.css` / `script.min.js` を同一オリジンの外部 CSS / `type="module"` スクリプトとして注入して実測しました（`serviceWorkers: 'block'`、本家への書き込みなし、PC 1440×900・モバイル 390×844）。

- **ピン留めカード**：全4件で `PIN` テキスト・緑帯・`● ○ ○` が存在せず、`::before` の `content` は `""`（7px の折れ三角形のみ）、`.title` の `padding-right` は 0px。上辺線は通常 `3px rgb(21, 21, 21)`、FORS盤 `2px rgb(110, 86, 153)`。
- **上部ワイド風景ステージ**：一覧PC `1184×128px`（`.quick-launch` 直上・Canvas 295×31）、一覧モバイル `374×96px`（Canvas 92×23）、記事PC `960×76px`（`.page` 直上・Canvas 318×24）、記事モバイル `374×72px`（Canvas 123×22）。全状態で非単色 Canvas（3色）、時間経過で描画変化、`HIKIKAESU` テキスト・`REV` 表示・`↺` アイコン 0件、ボタン文言は `引き返す` のみ。ステージクリックで URL 不変のまま `dir` 反転・`rev` 増加。FORS盤で紫アクセントへ切替。
- **SPA による引き返す**：一覧→記事の遷移でメイン文書ナビゲーション（`document` リクエスト）**0回**、`load` 再発火 **0回**、`performance.navigation` エントリ 1 のまま、`window.__spa.marker` 継続。遷移中の rAF 監視（PC 80 フレーム／モバイル 76 フレーム）で `#crapbox-concept-walker` の欠落・高さ 0 は **0 フレーム**。遷移後も `#crapbox-toy-dock`・開いていた FX パネル・`FORS` テーマ・`KASURE` ON（`data-crapbox-kasure="on"`）を維持し、ステージは記事用 `76px`（モバイル `72px`）へ即時切替。記事→一覧の SPA 復帰でも同様に欠落なし。
- **選択ポップアップ**：実サイトの `.popup-menu` を発火させて計測。通常 `.button-container` / `.button` は背景 `rgb(246, 243, 234)`・文字 `rgb(21, 21, 21)`・枠 2px 墨黒でコントラスト **16.46:1**、`.selected`（ホバー同一規則）は背景 `rgb(59, 192, 147)`・文字 `rgb(21, 21, 21)` で **7.95:1**。FORS盤は背景 `rgb(244, 244, 245)`・文字 `rgb(20, 20, 24)` で **16.72:1**、選択中 **8.00:1**。実測時のプロジェクトテーマは `default-dark`。吹き出し三角は墨黒、外側 `.popup-menu` は透明で親幅 100% に収まり、PC・モバイルとも横溢れ 0px。
- **横溢れ・エラー**：PC／モバイル × 一覧／記事 × 通常／FORS盤の全条件で `scrollWidth - clientWidth = 0px`、CSP 違反 0件、スクリプト／ページエラー 0件（実ページ本文に元からある外部画像の 404 読み込み失敗のみ除外）。
- `npm run build:cosense` / `npm run check:cosense` 成功、`impeccable detect --json --changed` 成功。

### 追記（地形寄り `terrain` プリセット移植版）

- 実サイト注入（一覧・記事 × PC 1440×900 / 1280×800 / モバイル 390×844、`serviceWorkers: 'block'`、同一オリジンのローカル CSS/JS 差し替えのみ）で、コンソールエラー・ページエラー・CSP 違反 **0**、横溢れ **0px**、最小文字 **12px** を確認。
- ステージ寸法：一覧PC `1184×140px`（Canvas 1180×136）、一覧モバイル `374×112px`（370×108）、記事PC `956×84px`（956×80）、記事モバイル `374×72px`（370×68）。Canvas は地形寄り `terrain` 固定で非単色（400色以上）・時間経過で変化・クリックで `dir` 反転＋折り返し印（`folds` 増加）＋`dirValue` 慣性逆転を確認。
- PAPER 盤（`#F6F3EA`/`#151515`/`#1F8F6C`）⇄ FORS 盤（`#F4F4F5`/`#141418`/`#6E5699`）は FORS スイッチで即時切替し、切替後もアニメーション継続。全 FX OFF でも描画変化が続き、EF 出力（`state.ef.value`）は雨・風の本数と速度に一致して連動。
- `document.hidden`・画面外・`prefers-reduced-motion` で rAF 停止（静止時もクリックで1回反転）、復帰で再開。`引き返す` は折り返し印＋逆転と同時に SPA 遷移（`document` リクエスト 0・`load` 再発火 0・同一 document マーカー継続・遷移後 `context=article`）。スクリプトの API 呼び出しは `GET /api/pages/crapbox?limit=100&skip=…` のみ（Cosense 自身の `POST …/accessed` は検証で遮断）。
- スクリーンショット：`hero-terrain-list-1440.png`（一覧PC・PAPER盤）、`hero-terrain-article-390-fors.png`（記事モバイル・FORS盤）。

## ローカルで見る

```powershell
cd C:\Users\rikir\my_dev\crapbox-core
python -m http.server 8000
```

`http://localhost:8000/` を開いてください。`http://localhost:8000/prototypes/a-moere.html` など単体でも開けます。

Cosense 配信物の再生成と検証：

```powershell
npm install
npm run build:cosense
npm run check:cosense
```

## 構成

```text
crapbox-core/
├─ index.html                 比較ポータル（44pxダークバー + iframe #stage、#a/#b/#c、本家Cosense用リンク）
├─ cosense-install.html       本家 Cosense 導入ガイド（案C・ワンクリックコピー）
├─ legacy-usercss.html        旧 UserCSS 比較プレビュー（退避）
├─ preview.css / preview.js   旧比較プレビュー用
├─ package.json / package-lock.json   Cosense 配信ビルド用（esbuild・oxc-minify・acorn、node_modules は除外）
├─ scripts/
│  ├─ cosense-build.mjs        minify・安全折り返し・統計の共通処理
│  ├─ build-cosense.mjs        npm run build:cosense
│  └─ check-cosense.mjs        npm run check:cosense
├─ cosense/
│  ├─ style.css               本家 Cosense 用 UserCSS 正典（案C・個人ページ適用で位相をズラす）
│  ├─ script.js               本家 Cosense 用 UserScript 正典（TOY FX ミニスキフ＋上部ワイド風景ステージ・個人ページ適用）
│  ├─ dist/
│  │  ├─ style.min.css        配信推奨：圧縮＋安全折り返し版 UserCSS（生成物）
│  │  └─ script.min.js        配信推奨：圧縮＋安全折り返し版 UserScript（生成物）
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
