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

- **`cosense/style.css`（個人適用：`kbyshwtn` 等）**：`settings` は触らず自分のユーザーページから読み込むことで、他メンバーと位相をズラしたまま自分の画面だけ案Cへ切り替えます。Google Fonts（Space Grotesk / Zen Kaku Gothic New / JetBrains Mono）、`:root` のマスタード盤と `html[data-crapbox-theme="fors"]` の FORS盤、上部ナビ（生成り紙の検索フォーム・太枠四角の新規作成ボタン）、一覧の無地生成り紙カード＋ピン留めのクラシック窓バー、記事のクラシック窓（`.page::before` に `● ○ ○   crapbox — 役を与えない場`）、関連ページ一覧を CSS だけで成立させます。
- **`.quick-launch::after` の固有チャーム**：ミント緑 `#3BC093` のプレート＋1-bit 歩く人＋脱力スマイルの `data:image/svg+xml`。`pointer-events: none` で一覧ボタンの操作を妨げません。
- **`cosense/script.js`（任意・自分のページだけ）**：左下固定（`left: 14px; bottom: 16px; z-index: 900`）の折りたたみ式 **完全無音・テキストツール用3段モジュラー FX ラック `TOY FX`**。右下（`right: 10px; bottom: 20px`）の既存「日記」ボタンとは重なりません。Web Audio API は一切使わず（音を鳴らさず）、ページへの書き込みも一切しません（`GET` のみ）。DOM のテキストノードは1文字も書き換えません。
  - **カーソル墨黒固定の即効保証**：起動時に `<style id="crapbox-core-cursor-fix">` を `document.head` 末尾へ注入。`html[data-project-theme="default-dark"]` が後読み・強制されても `.cursor svg rect` の実測 `fill` は `rgb(21, 21, 21)`、IME 変換背景は生成り紙、選択はミントのまま。
  - **折りたたみ時**：`■ TOY FX` ＋ 超小型ライブ EF バー ＋ 時刻 ＋ `＋` の1行バー。**展開時**：幅 288px（モバイル `calc(100vw - 24px)`、最大高さ `78dvh`、内部スクロール、横溢れ 0px）。上部に EF 値で歩速が変わる 48×28 の 1-bit 歩く人チャーム Canvas（クリックで逆走）＋ `FORS盤` ＋ `引き返す`、常時表示の 220×44 1-bit オシロスコープ Canvas（墨黒＋ミントのエンベロープ曲線・トランジェント縦バー・`EF 0.42` 表示）、3タブ（`EF・再帰` / `AUDIO (質感)` / `MIDI (構造)`、各タブに ON 数ドット）。
  - **AUDIO（質感）**：`YORE`（SVG `feTurbulence`＋`feDisplacementMap`、EF パッチで `scale` 1.2〜8.5 変動）／`KASURE`（従来の黒帯伏せを完全廃止して差し替え。黒100%実線と紙色 `var(--cb-paper)` 100%抜けのみの2値バーコード状縦スリット＋乾いたペン掠れ。`--cb-kasure-amt` 0〜1 で幅・密度が変動、編集中 `.cursor-line` とホバー行は実線へ戻る）／`FOLDBACK`（密度スコア閾値超えの行だけ `data-crapbox-fold="1"` で墨黒背景×生成り文字へ反転、EF パッチで閾値低下）／`OTT`（`data-cb-depth` で深い行を大きく墨黒へ・浅い行とタイトルを引き締め、`keydown` passive 観測で `.cursor-line` に左バーのトランジェント応答。打鍵で `font-size`/`letter-spacing` を揺らさずカーソル座標を守る）。
  - **MIDI（構造・GETのみ）**：`BOUNCY`（`a.page-link` ホバーで `GET /api/pages/v2/crapbox/<title>?followRename=true` をメモリキャッシュ付き取得し、2px黒枠＋硬い影＋`pointer-events:none` の跳ね付箋で冒頭3行を覗く。EF パッチで遅延 160〜300ms・出現率が変動）／`ECHO`（前ページのタイトル＋冒頭1行を `ECHO -1/-2/-3` の残像帯で保持、クリックで戻る）／`GATE`（閾値未満の関連・一覧カードに `data-crapbox-gated="1"`、破線枠＋極細スリットへ閉じ、ホバーで開く。閾値は EF パッチ時に連動）。
  - **EF・再帰**：ソース3択 `CARRIER`（ビューポート内の文章密度・リンク・インデント）／`TYPING`（打鍵・スクロール・マウス）／`POST-FX`（KASURE 適用率＋FOLDBACK 反転率＋YORE 深度＋ECHO 活性度の戻し）。`RISE` / `FALL`、`FF / FB`＋`FB量`（`tanh` で 0..1 にソフトクリップする再帰）、パッチ先 `→ KASURE / → YORE / → FOLDBACK / → OTT / → BOUNCY / → SELF(FALL)`（出力が高いほど自分の FALL ブレーキが伸びる）。約15fps（64ms）スロットリングで、ドック閉＋全FX OFF時は rAF を止め CPU 0%。`prefers-reduced-motion` ではチャーム静止・付箋アニメ停止・オシロはイベント時のみ更新。
  - `引き返す` は 120ms の `data-crapbox-flash="1"` 反転とチャーム逆走のあと、`GET /api/pages/crapbox?limit=100&skip=<ランダム>` で実ページを取得。初回は `count` を読み、その件数全体からランダムに1ページへ遷移します。
  - 全設定（FORS盤・各FX・EF・タブ）は `localStorage` に永続化。旧 `crapbox-core:opacity` キーは無視します。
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

## 実サイト注入検証（2026-12-30・テキストFXラック版）

Playwright（Chromium）で `https://scrapbox.io/crapbox/`（一覧）と `https://scrapbox.io/crapbox/%E7%A7%81%E3%81%AB%E5%BD%B9%E3%82%92%E4%B8%8E%E3%81%88%E3%81%AA%E3%81%84`（記事）を開き、`cosense/style.css` を同一オリジンの外部スタイルシート、`cosense/script.js` を `type="module"` として注入して実測しました（`serviceWorkers: 'block'`、ページへの書き込みなし）。

- 自動チェック **121件すべて通過**（テーマ／スクリプト由来のコンソールエラー・ページエラー・CSP 違反 0。第三者の広告配信・既存 gyazo 画像の失敗のみ除外）。
- カーソル：`html[data-project-theme="default-dark"]` を強制しても `.cursor svg rect` の computed `fill` は `rgb(21, 21, 21)`。`<style id="crapbox-core-cursor-fix">` が `<head>` 末尾にあり、`--cursor-color` も墨黒。編集モードでも同じ。
- `KASURE` ON：本文・説明に行／カード単位で `data-crapbox-kasure="1"` が付き、`.lines` の `textContent` は完全一致。`.line-title`・`.cursor-line` への付与 0、編集中行の `::after` は `background-image: none`、ホバー行も実線へ復帰。`::after` の色は `rgb(246, 243, 234)`（紙色）と `rgba(0, 0, 0, 0)`（透明）の2値のみでグレー中間値なし。既定 `--cb-kasure-amt` 0.62 は背景サイズ `48.44%` に反映。
- `FOLDBACK` ON：密度スコア上位の行に `data-crapbox-fold="1"` が付き、背景 `rgb(21, 21, 21)`・文字 `rgb(246, 243, 234)`・リンクも生成り文字。`.line-title`・`.cursor-line` への付与 0。EF パッチ `→ FOLDBACK` で閾値が 1.1 から 0.95 前後へ下がり、反転行が 12 → 19 行に増加。FOLDBACK 反転行では KASURE のスリットを重ねず実線反転として読ませる。
- `OTT` ON：`data-cb-depth` 0〜4 を全行へ付与。depth0 は 15px・補助色 `rgb(71, 68, 59)`、depth2 は 16.28px・墨黒・負の左マージン、depth3+ はさらに大きい。タイトルは字間 `-0.525px`。`#text-input` への合成 `keydown` で `.cursor-line[data-crapbox-keyflash="1"]` が付き、inset box-shadow の左バーが点灯、130ms で解除。打鍵前後で depth2 の `font-size` は不変。
- `EF・再帰`：3ソース（CARRIER / TYPING / POST-FX）、RISE / FALL / FB量スライダー、FF / FB、6パッチを確認。オシロ Canvas 220×44 は紙色・墨黒・ミントの3色で非単色描画。CARRIER はスクロール位置で実値が変化、TYPING は合成キー連打＋スクロールで立ち上がり、停止で減衰、POST-FX は正の信号として変動。FB 85% でも値は 0..1 に収まる。
- パッチ連動：`→ KASURE` でインライン `--cb-kasure-amt` が 0.16〜1.0 の範囲で実変動、`→ YORE` で `feDisplacementMap` の `scale` が 1.2〜8.5 で実変動、`→ FOLDBACK` で閾値低下、`→ OTT` で `--cb-ott-amt` が 0.15〜1.0 で変動し depth2 の computed font-size に反映、`→ SELF(FALL)` で `effectiveFallMs = (60 + fall×1200) × (1 + EF×3.5)` を確認。
- `BOUNCY` ON：記事内リンクにホバーすると `GET /api/pages/v2/crapbox/2026%2F09%2F06?followRename=true` を取得（現行 Cosense では旧 `/api/pages/<project>/<title>` が 404 のため v2 を使用）。付箋は 2px solid 墨黒枠・硬い影・`pointer-events: none` で、タイトル＋冒頭3行を表示。マウスを離すと非表示、再ホバーはメモリキャッシュで追加リクエストなし。
- `ECHO` ON：一覧 → about → 記事の順に巡回すると `ECHO -1 about — 成り立ち`、`ECHO -2 crapbox — 成り立ち当初…` が右上に表示され、クリックで about へ戻れる。
- `GATE` ON：関連ページカードに `data-crapbox-gated="1"` が付き、破線枠・影なし・`max-height: 40px`・説明非表示の極細スリットへ。ホバーで `max-height > 500px`・実線枠・説明表示へ開く。EF パッチ時は閾値 0.3〜0.66 で連動変化。
- `引き返す`：`GET /api/pages/crapbox?limit=100&skip=…` のあと実ページ URL へ遷移し、遷移先エラー0。
- レイアウト：PC 1440×900 のドック展開は幅 288px、モバイル 390×844 は幅 366px（`calc(100vw - 24px)`）・最大高さ 78dvh 以内・内部スクロール可。全タブ・全FX ON で一覧／記事とも横溢れ 0px、パネル内横溢れ 0px。最小文字 12px 以上。折りたたみバー・展開パネルとも右下の模擬「日記」ボタンと非重複（モバイルは `gap: 30px` でパネル下端を日記ボタン上端より上へ逃がす）。
- 永続化：FORS盤・KASURE・ECHO を ON にして再読み込みすると状態・属性・FX が復元。旧 `crapbox-core:opacity` キーは無視され `data-crapbox-opacity` / `data-crapbox-redact` は付かない。
- アイドル：全 FX OFF＋ドック閉で rAF 停止（`running: false`, `raf: 0`）。reduced-motion ではチャーム静止・クリックで反転のみ・BOUNCY 付箋はアニメなし静的表示。
- ローカル `cosense-install.html`：PC／モバイルで横溢れ0・エラー0・最小文字12px以上、`style.css` / `script.js` のコピー内容が実ファイルと一致。
- `impeccable detect --json cosense/style.css cosense-install.html`：エラー0・低コントラスト0。警告は既存指定の `Space Grotesk` に対する `overused-font` 2件、助言1件は KASURE の2値スリット用グラデーションを格子背景と判定したもの（1-bit 掠れ表現として意図）。
- コントラスト（計算値）：墨/生成り 16.46、墨/マスタード 12.37、補助/生成り 8.77、墨/ミント 7.95、白/紫 6.08、FORS 墨/生成り 16.72。最小は白/紫の 6.08 で WCAG AA 以上。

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
