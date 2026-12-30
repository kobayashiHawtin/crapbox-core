# Design — Patch-Bank Spec Sheet

crapbox-core は 1 つの比較プレビューと 3 つの Cosense UserCSS 素材で構成する。
3 素材は構造が完全に同一で、`themes/ceramic.css` / `themes/aluminum.css` / `themes/oled.css` がそれぞれ自己完結（Google Fonts の `@import` + 本体 CSS）している。`themes/current.css` は既定の CERAMIC を読み込む。

## 設計原則

- 1 枚のハードウェア計器スペック表として見せる。色はインク 1 色・筐体面 1 色・面（コード／引用／ピンホバー）1 色のみ。
- 差し色、カラフルなタグ、グラデーション、ドロップシャドウ、3 列カードグリッド、偽バッジ（`[PIN]` 等）、偽アイコンタイル、マーケティング帯は使わない。
- トップ一覧も記事下の関連ページもカードにしない。通常行は幅 100% の水平罫線テーブル行。
- 動きは 2 種類だけ。行・リンクのホバー／フォーカスで 60ms `steps(1, end)` の白黒完全反転（LCD 反転）と、ピン留めモジュールの静かな面色変化。

## 素材トークン（`themes/*.css` の `:root`）

| トークン | CERAMIC | ALUMINUM | OLED |
| --- | --- | --- | --- |
| `--cb-bg` 筐体面 | `#ECEFE7` | `#E1E0E2` | `#111211` |
| `--cb-ink` インク | `#161816` | `#0B0B0C` | `#E7EAE2` |
| `--cb-muted` 補助 | `#555C50` | `#4F4E54` | `#989E93` |
| `--cb-surface` 面 | `#E2E6DC` | `#D5D4D7` | `#1B1D1B` |
| `--cb-surface-sub` 面 | `#E2E6DC` | `#D5D4D7` | `#1B1D1B` |
| `color-scheme` | `light` | `light` | `dark` |

コントラスト実測（Playwright、2026-12-30）: 補助文字／筐体面は CERAMIC 5.96、ALUMINUM 6.26、OLED 6.84。インク／筐体面は 14.95〜15.44。コード・引用の面でも 13.33〜14.10。すべて 4.5:1 以上。

## 書体

- 読み取り・本文・タイトル・UI: `"Atkinson Hyperlegible Next", "Zen Kaku Gothic New", sans-serif`。欧文・数字は Atkinson、和文は Zen Kaku Gothic New にフォールバックする。
- 番号・日付・コード・計測ラベルだけ `"JetBrains Mono", monospace` に `font-variant-numeric: tabular-nums`。本文を等幅の「技術コスプレ」にしない。

## 構造

### 1. フェイスプレート（`.navbar`）

- 筐体面と同色、影なし、罫線なし。左に `crapbox`（`clamp(28px, 3.6vw, 40px)`、weight 400、letter-spacing `-0.02em`）。
- プロジェクトロゴ・ストリームボタン・折りたたみメニューは隠す。
- 右に丸カプセル検索（`1px solid var(--cb-ink)`、`border-radius: 999px`、背景透明、高さ 38px）と正円の `+` ボタン（38×38px、ホバーで白黒反転）。
- 実 Cosense の `.navbar` は `position: fixed` なので、テーマ側で `position: relative` と `.app { padding-top: 0 }` に戻して紙面に流す。

### 2. ピン留めモジュール（`.page-list li.page-list-item.pin`）

- 上部 2 カラム（モバイルは 1 カラム）、`1px solid var(--cb-ink)`、角丸 16px、影なし。背景は筐体面、ホバーで面へ静かに変化（浮かせない）。
- アイコン画像（`.icon`）・`.hover`・`a > .pin` は非表示。
- 左上に CSS カウンタ `content: counter(cb-pin, decimal-leading-zero)` の `01` / `02`（11px 等幅、枠なし）。
- その下にタイトル 20px、乾いた 2 行抜粋（`-webkit-line-clamp: 2`）で余白を大きく取る。
- 実 Cosense はピンが 4 件あり、2×2 のモジュール欄になる。

### 3. 通常ページ一覧（`.page-list li.page-list-item:not(.pin)`）

- `ul.grid` は 2 カラムグリッドだが、ピンだけが 1 カラムを占有し、通常行は `grid-column: 1 / -1` で全幅を取る。
- 行は左右の枠線なし、背景透明、`border-bottom: 1px solid var(--cb-ink)`。先頭行の上にも 1px 罫線。
- `.content` は `grid-template-columns: 48px minmax(200px, 34%) minmax(0, 1fr)`、`gap: 16px`、`align-items: baseline`、`padding: 13px 8px`。
  - 1 列目: `::before` の `counter(cb-row, decimal-leading-zero)`（12px 等幅）。
  - 2 列目: タイトル 15px（`text-wrap: balance`）。
  - 3 列目: 本文 1 行抜粋 13px（`white-space: nowrap` + `text-overflow: ellipsis`）。実 Cosense の `<p class="line">` は `inline` にして `<br>` を消す。
- モバイル `< 680px`: 番号＋タイトルを 1 行目、抜粋をタイトル下の 2 行目に置く。
- ホバー／フォーカス: 行全体が `background: var(--cb-ink); color: var(--cb-bg)` に 60ms で反転。番号・タイトル・抜粋・中の `.page-link` も `--cb-bg` へ完全反転。

### 4. 記事ページ（`.page`）

- `.page-column` は最大幅 760px、左寄せ（コンテナ左端と揃える）。`.page` は枠・影なし、`padding: 52px 0 56px`。
- ページタイトル `.line.line-title` は 30px・weight 500、直下に 1px フル幅罫線のみ。
- 本文 `.line` は 16px、行間 1.95、最大幅 65ch。`telomere` / `cursor-container` / `compute-line` / `text-input` / `.page-menu` / `.page-alert` は隠す。
- セクション見出し `.line.section-title:not(.line-title)` は 19px・weight 700。
- 本文リンク `a.page-link` はインク色 + 1px 下線（`text-underline-offset: 4px`）。ホバー／フォーカスで背景インク・文字 `--cb-bg`・下線なしに 60ms で反転。
- 引用は `var(--cb-surface-sub)` + `1px solid var(--cb-ink)`、左バーなし。
- コードブロックは `.line:has(> .code-block)` を基本にし、`var(--cb-surface-sub)` + 左右 1px 枠、先頭行に上枠と上余白、最終行に下枠と下余白。黒背景ターミナルにしない。シンタックスハイライト色は `color: inherit` でインクに統一し、`code-block-start` ラベルだけ補助色。
- 実 Cosense のコード行は `.line` に `code-line` クラスを持たないため、`:has(> .code-block)` を主セレクタにしている（プレビューは `.code-line` も併記）。

### 5. 関連ページ（`.related-page-list`）

- 記事下の最大幅 760px。ツールバーは並び替えタブだけを 11px 等幅のプレーン文字で置き、検索欄・ドロップダウン・2 ホップ以降（`.links-2-hop`）は隠す。
- 実 Cosense の `.links-container > .links-1-hop > ul.grid` と、プレビュー直下の `ul.grid` の両方に対応。
- 行は通常一覧と同じ水平罫線スペック行。1 列目は番号ではなく極小の `→`。ホバー／フォーカスで同じ LCD 反転。
- `.relation-label` は実 Cosense の「Links」見出しを等幅 11px のプレーン文字として残す（アイコン・矢印は隠す）。`.icon` / `.link-direction-badge` / `.hover` は非表示。

### 6. アクセシビリティ・ブラウザ面

- 文字選択はインク地に `--cb-bg`、キャレット・アクセント色はインク。
- スクロールバーは `--cb-bg` トラック + `--cb-ink` サム。
- フォーカスは 2px インクのアウトライン（反転リンクは反転自体がフォーカス表示）。
- `prefers-reduced-motion: reduce` で全トランジションを停止。
- 検索入力は `.form-group:focus-within` でアウトラインを出す。

## 比較プレビュー（`index.html` / `preview.css` / `preview.js`）

- スイッチャー `#theme-switcher` は COSENSE DOM の外。高さ 42px、背景 `#101110`、文字 `#E7EAE2`、等幅 11px 大文字。選択中ボタンは白黒反転。ボタンは角丸なし・影なし。
- 1 行に `CRAPBOX-CORE` / `CERAMIC ALUMINUM OLED` / `INDEX PAGE` / `@import COPY` / 現在の CSS パス。
- テーマは `<link id="theme-css">` の `href` を差し替えるだけで、本番と同じ CSS ファイルを読み込む。
- プレビュー用の橋渡し（`.app` の上余白リセット、`[hidden]` 制御、空検索結果の表示）だけを `preview.css` に置く。

## 配布と CSP（2026-12-30 実測）

- `https://scrapbox.io/crapbox/` の CSP は `style-src 'self' fonts.googleapis.com cdnjs.cloudflare.com 'unsafe-inline' helpfeel-tweaks.helpfeel.com local.adguard.org`。`github.io` は含まれない。
- そのため GitHub Pages の CSS を `@import url("https://kobayashihawtin.github.io/...")` する 1 行は実 Cosense で `Refused to load the stylesheet ... Content Security Policy` になる。
- 実 Cosense へ入れるときは、`themes/<name>.css` の中身をそのまま同一オリジンの `settings` の `style.css` コードブロックへ貼る。同梱の Google Fonts `@import`（`fonts.googleapis.com`）と `fonts.gstatic.com` は CSP で許可されている。
- 実 DOM の検証は Playwright で `themes/ceramic.css` の内容を `<style>` として注入して行った（`style-src 'unsafe-inline'` の範囲）。ログイン状態の設定変更は行っていない。
- 記事本文の `.telomere` は隠すが、インデント表示（`.indent-mark` / `.indent` の margin）は残す。コード行内の `.indent-mark` だけ隠す。リスト説明内の `img.inline-icon` はスペック行を崩すため非表示にする。

## 禁止事項（前回却下の再発防止）

1. 3 列の同サイズ箱カードグリッドを作らない（トップも関連ページも）。
2. `[PIN]` / `[PAGE]` / `[LOG]` などの偽バッジ、偽アイコンタイル、偽マーケティング帯を作らない。
3. 影・グラデーション・複数アクセント色・浮き上がるホバーを作らない。

## Cosense DOM notes（2026-12-30 実測）

- トップ: `#app-container .app > .navbar + .container > .quick-launch + .page-list > ul.grid > li.page-list-item.grid-style-item`。ピンは `li.page-list-item.pin`（実サイトは 4 件、うち 2 件は `.pin.image` で `.icon > img` を持つ）。
- ページ: `.container > .page-column > .col-page > .page-wrapper > main.page + section.related-page-list`。`.page-menu` は `.col-page` の兄弟。
- 記事行: `main.page > .editor > ... > .lines > .line`。タイトルは `.line.line-title.section-title`、本文は `.line > .telomere + .text`。
- コード行: `div.line > .telomere + span.text.code-block(.start) > .indent-mark + .indent > code.code-body(.highlight) | code.code-start > .code-block-start`。`.line` 自体に `code-line` クラスは付かない。
- 関連ページ: `.related-page-list > .toolbar + .links-container > .links-1-hop > ul.grid`。先頭に `li.relation-label.links`、行は `li.page-list-item.grid-style-item`（`.icon` と `a > .link-direction-badge` を含む場合がある）。
- ナビゲーションバーは実サイトでは `position: fixed; height: 41px` と `.app { padding-top: 56px }`。テーマ側で `relative` + `padding-top: 0` に戻す。
