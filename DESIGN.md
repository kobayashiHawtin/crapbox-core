# Design — 3つの世界観プロトタイプ + 比較ポータル

crapbox-core は、ブログコア化に向けた **3つの独立した世界観プロトタイプ（A / B / C）** と、それを1クリックで切り替える比較ポータル、そして旧 UserCSS 資産（`legacy-usercss.html` と `themes/*.css`）で構成します。

旧「1つの同じレイアウトに色だけ変えたテンプレ」は置換済み（redesign）。A・B・C は HTML 構造・地色・書体・1-bit ディザ図像・インタラクションのすべてを別物として作り切っています。

## 共通基盤

- **データ**（`prototypes/data.js`）：公開 `crapbox` の実公開ページに基づく14件。公開タイトル・実 URL・公開要旨のみで、個人情報・本名・勤務先・住所は含めない。
- **メンバーグリフ**：`kbyshwtn`（歩く人）／`nozakimugai`（眼）／`Kai`（丘の上のボール）／`shomabo333`（フィルム枠）／`toreytak`（階段）。各 8×8 の1-bit ビットマップを Canvas に描き、`image-rendering: pixelated` で拡大。
- **Bayer 4×4 ディザ**：`bayer(x, y) = (matrix[y&3][x&3] + 0.5) / 16`。セルごとの濃淡が閾値を超えたら1ピクセル塗る。A・B の最上部 Canvas は低解像度バッファを拡大して描く。
- **日付グリフ**（案Bのみ）：雨粒／波紋／湯気／雲の 8×8 コバルト 1-bit を各ページ行の日付横に置く。
- **アクセシビリティ**：3案とも本文コントラスト 4.5:1 以上、最小文字 12px、`prefers-reduced-motion: reduce` で動きを停止、キーボードフォーカス、`::selection` を地色に合わせる。

## 案A：メンテ中のモエレ沼（`prototypes/a-moere.html`）

- **地色・配色**：地 `#B8BBB2`、面 `#C3C6BD`、墨 `#181A17`、補助 `#3F433C`、唯一のアクセントは安全オレンジ `#C84316`（白文字専用プレートで 4.92:1）。
- **書体**：Shippori Mincho（本文・見出し）、JetBrains Mono（座標・日付・メンテ標示のみ）。
- **最上部**：1行ステータス帯（`crapbox — 3,851 pages` / `質量観測` / `現在 1区画メンテナンス中`）＋全幅 Canvas 高さ210px。台形の丘、ガラスのピラミッド、手前の削り出された石塊、点描の空を墨×地色の完全2値で描く。
- **綻び**：ZONE 01〜04 のうち現在の1区画に斜線ハッチ（Canvas 内 `(x+y)%6 < 2`）＋安全オレンジの破線枠＋`ZONE 0n / 草刈り中・立入制限` プレート。右リストの対応する1〜2件は斜線ハッチ行＋「※草刈り・調整中のため一時閉鎖（クリックで強行突破）」。
- **構造**：左60%読書面（明朝体・最大36em・引用は面＋1px全枠）｜1px縦罫線｜右40%（メンテ調整パネル、INDEX 全14件、他メンバーの断片ログ）。
- **いらない機能**：草刈り区画移動ボタン（ZONE と閉鎖行と Canvas ハッチが移動）、質量（削り深度）スライダー（石塊の削り幅と明暗閾値をリアルタイム変更）、右下幅いっぱいの漆黒「引き返す（ランダムなページへ）」ボタン。
- **対話インデント**：`.talk-list` を左にオフセットし、各 `.talk` は 26px の 1px 枠グリフ箱＋モノラベル＋明朝本文。

## 案B：ケトルと雨の観測盤（`prototypes/b-kettle-rain.html`）

- **地色・配色**：`linear-gradient(180deg, #CFD9E3 0%, #DFE1DF 48%, #EDE5DA 100%)`、インク `#15202B`、補助 `#3D4C5C`、アクセントはコバルト `#1F4FD1`（ディザ図像・ピクセルグリフ・選択強調専用）。
- **書体**：Atkinson Hyperlegible Next + Zen Kaku Gothic New + JetBrains Mono。
- **最上部**：全幅 Canvas 高さ200px、コバルト1色の透過 1-bit ディザ。左寄りに湯気の立つケトル（楕円本体＋取っ手リング＋注ぎ口＋蓋）、右から空全体に斜めに降る雨、下端の水面と2組の同心波紋。
- **構造**：左レール260px（`/ links`：`<details>` の概念カテゴリ4つ＋メンバー絞り込み、`OBSERVATION` 計器パネル：1px 枠・丸角14px、SVG 波形コイル、雨量マトリクス 7×4、`pathLength=100` の 68% 円弧ゲージ、物理ピルトグル2つ）｜右メイン（1px 下線だけの検索欄、`/ date | / links | / text` 3列ログ表、行クリックで記事リーダー展開・戻るで一覧復帰）。
- **反転**：行ホバー/フォーカスは `60ms steps(1, end)` のインク地＋紙色反転、アクティブ行はコバルト地＋白文字。
- **いらない機能**
  - `明滅 / 雨の摩擦`：ON で雨と湯気が250ms（約4fps）のコマ送り、記事内リンクに `steps(1)` の微かな明滅。
  - `脊髄モード（言語野OFF）`：本文・ログ文字を `filter: blur(1.5px)` でぼかし、`wave`（文字コード由来の棒波形 SVG）とインデント構造だけを見せる。
- **対話インデント**：`.talks` を左にオフセットし、`20px グリフ＋モノのメンバー名＋本文＋波形` のグリッド。脊髄モードでもインデント構造は残る。

## 案C：無地フープ×おもちゃ装置（`prototypes/c-hoop-toy.html`）

- **地色・配色**：マニラ盤 `--bg: #E8D48C` / 生成り紙 `#F6F3EA` / 太線 `#151515` / ミント `#3BC093` / 硬い影 `4px 4px 0 #151515`。`body[data-board="fors"]` で `--bg: #DFDFE2`、スマイリーバッジ `#6E5699`＋白、チャンネル選択 `#6E5699` に切り替え。
- **書体**：見出し Space Grotesk + Zen Kaku Gothic New 700、本文 Shippori Mincho、ステータス・ボタン JetBrains Mono。
- **最上部**：1行ステータスバー（`NOT PLAYING | crapbox-core | 3,851 PAGES | OPACITY: HIGH | 現在時刻`）＋太枠 2.5px のナビタブ（`INDEX` / `READ` / `TOY FX` / `引き返す`、アクティブは黒塗り白文字イタリック）。`引き返す` タブはミント地。
- **構造**：太枠 2.5px＋硬い影のクラシック窓。タイトルバー `● ○ ○   crapbox — 役を与えない場`。左カラムにチャンネル木（`# すべて` ほか4カテゴリ）＋ミント緑のチャームプレート＋TOY FX スイッチ3連、右カラムに無地の INDEX / READ / TOY FX 装置室の3ビュー。
- **チャームプレート**：64×30 の 1-bit Canvas に、2倍ドットの脱力した人影が地面の点線を歩いては引き返すループ（180ms ごと）。右上に極太線画スマイルのバッジ。
- **いらない機能**
  - `YORE`：`#yore`（`feTurbulence baseFrequency="0.018 0.05"` + `feDisplacementMap scale="9"`）を `.win-outline`・見出し・窓タイトル・バッジへ `filter: url(#yore)`。
  - `OPACITY`：本文・対話・一覧の一部語句を `.veil` で包み、`opacity-on` 時に 4px 45°チェッカーの黒ディザ帯で伏せる。行・段落・語句のホバー/クリック/フォーカスで `color: inherit; background: none` に戻る。
  - `HIKIKAESU`：画面を150ms `filter: invert(1)`、ウォーカーを1秒間逆走、ランダムな別ページへ跳躍して READ ビューへ。
- **対話インデント**：`.talks` を左にオフセットし、22px の 1-bit グリフ＋モノのメンバー名＋明朝本文。

## 比較ポータル（`index.html`）

- 固定44pxバー `#141414`／文字 `#F2F2EE`。左 `crapbox-core`、中央に3切替ボタン（デスクトップは `A: メンテ中のモエレ沼` / `B: ケトルと雨の観測盤` / `C: 無地フープ×おもちゃ装置`、1080px以下は `A` `B` `C` に畳む）、右に `単体で開く ↗` と控えめな `旧UserCSS`。
- URL ハッシュ `#a` / `#b` / `#c` と同期（`history.replaceState` と `hashchange`）、初期表示は `#a`。不明なハッシュは `#a`。
- 残りの全画面 `calc(100dvh - 44px)` を `<iframe id="stage">` にして該当プロトタイプを表示。`単体で開く` の href は選択中ファイルへ追随する。
- モバイル（≤640px）はブランド名と長いラベルを隠し、44pxバーに `A B C`・`単体↗`・`旧UserCSS` だけを残す。

## 旧 UserCSS 資産（保持・削除しない）

| トークン | CERAMIC | ALUMINUM | OLED |
| --- | --- | --- | --- |
| `--cb-bg` | `#ECEFE7` | `#E1E0E2` | `#111211` |
| `--cb-ink` | `#161816` | `#0B0B0C` | `#E7EAE2` |
| `--cb-muted` | `#555C50` | `#4F4E54` | `#989E93` |
| `--cb-surface` | `#E2E6DC` | `#D5D4D7` | `#1B1D1B` |

- `legacy-usercss.html` / `preview.css` / `preview.js` は旧 Patch-Bank Spec Sheet 比較プレビュー。1行スイッチャー、テーマ CSS の差し替え、`@import COPY`、検索絞り込みを保持する。
- 旧3素材は構造同一で色のみ差し替えの UserCSS。Cosense の `#app-container` / `.navbar` / `.page-list` / `.page` / `.line` / `.page-link` / `.code-block` / `.quote` / `.related-page-list` に適用する。
- 実 Cosense の CSP は `github.io` からの `@import` を拒否する（2026-12-30 実測）。適用時は `themes/<name>.css` の中身を `settings` の `style.css` へ直貼りする。`themes/current.css` は相対 `@import` の切替用1行。

## 禁止事項（再発防止）

1. A / B / C を同じレイアウトの色違いにしない（構造・地色・書体・図像・操作を別物にする）。
2. 1-bit 図像を単調な SVG パスや絵文字で代用しない（4×4 Bayer ディザを Canvas で描く）。
3. 3列の同サイズ箱カードグリッド、偽バッジ、マーケティング帯を作らない。
4. 個人情報・本名・勤務先・住所をデータに入れない（公開タイトル・実 URL・公開要旨のみ）。
5. リポジトリ内にスクリーンショット PNG を残さない（検証画像は外部 scratch に保存）。

## 検証メモ（2026-12-30）

- `impeccable detect --json index.html prototypes/a-moere.html prototypes/b-kettle-rain.html prototypes/c-hoop-toy.html`：エラー0・低コントラスト0・見出し飛び0。助言3件は設計意図（Aの閉鎖行斜線ハッチ＝`repeating-linear-gradient` の意図的使用、Cの硬いオフセット影＝ブリーフ指定のネオブルータリズム）。
- Playwright（Chromium）実測：4画面 × PC 1440×900 / モバイル 390×844 の計8条件で、コンソールエラー0・ページエラー0、`scrollWidth <= innerWidth`、Canvas の非単色描画、最小文字12px以上を確認。A/B/C の全トグル・ボタン・遷移の DOM 状態変化も 113 項目すべて通過。
- コントラスト実測（計算値）：A 墨/地 9.00、補助/地 5.19、白/オレンジ 4.92。B 墨/空 11.53、補助/砂紙 7.05、コバルト/下端 5.43、白/コバルト 6.78。C 墨/マニラ 12.37、墨/生成り 16.46、墨/ミント 7.95、白/紫 6.08、紫/生成り 5.48。ポータル 白/`#141414` 16.41。
