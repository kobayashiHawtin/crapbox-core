# Design

crapbox-core は 1 つのプレビューと 3 つの Cosense UserCSS テーマで構成する。テーマは独立して `@import` でき、プレビューは同じ CSS ファイルを `<link id="theme-css">` で読み替える。

## Shared surface rules

- プレビュー操作バー `#theme-switcher` は Cosense DOM の外に置く。背景 `#151613`、文字 `#F4F1E6`、選択中は `#E8F03A`。テーマ CSS から干渉させない。
- 本文の可読幅は 66〜68ch、行間は 1.9 前後。記事タイトルは clamp で 1.85〜2.65rem。
- キーボードフォーカスは `:focus-visible` で 2〜3px のアウトラインを出す。
- 動きはテーマ切替・カードのホバー・ボタンの押下のみ。`prefers-reduced-motion: reduce` で停止する。
- サンプル本文は架空。サンプルのアイコンはインライン SVG のデータ URI で、外部画像に依存しない。

## Theme A — Instrument Minimal

- 地色 `#ECEFE7`、面 `#F4F6F0`、面 2 `#E3E7DC`、インク `#1A1D18`、補助 `#4A5144`、差し色 `#3E5C3A`。
- UI・メタ: `JetBrains Mono`（tabular-nums）。本文・見出し: `Zen Kaku Gothic New`。
- ナビゲーは 56px、罫線は 1px `#2A2E26`、影なし。
- カードは 12 カラムグリッド。通常は 4 カラム、`.pin` は 6 カラム。角丸 10px、極細罫線、面の色差で区切る。
- `.pin` の上端に目盛り風の極細ステータスライン（緑の 3px ライン＋1px ティック）。
- 記事ページは枠なしの電子ペーパー面。余白を広く取り、1.95 の行間で静かに読む。リンクは緑の下線、コードは面 2 の角丸パネル。

## Theme B — Retro Window × Instrument

- 地色 `#F5F3EC`、面 `#FCFBF7`、面 2 `#ECE9DF`、インク `#181917`、補助 `#55534A`、コバルト `#1F43B8`、サーマルイエロー `#E8F03A`。
- UI・コード: `Chivo Mono`。見出し・本文: `Zen Kaku Gothic New`。
- トップの `.page-list::before` にだけ `CRAFT, ENGINEERED.` の帯バナーを置く。左 54% はコバルト地のクリーム文字、右はコバルト×イエローのチェッカー（`repeating-conic-gradient`）。イエローは帯バナー以外に使わない。
- カードは 1.5px インク枠、角丸 8px、ハードシャドウ `3px 3px 0 #181917`。上部はウィンドウバー風のヘッダで、`PAGE / PIN / LOG` の小さなラベルを付ける。ホバーで `translate(-1px, -1px)`。
- 記事ページは 840px の紙面を 1px の淡い枠だけで包む。本文は 66ch、リンクはコバルトの点線下線、見出しは 900 ウェイト。
- コードブロックは `#ECE9DF` の計測ログ風パネル。先頭行にインク地のラベル。

## Theme C — Retro OS

- デスクトップ地 `#6BC46D` に 8px 周期のほのかな 1-bit ドット。ウィンドウ面 `#F7F5EC`、インク `#1E1E1E`。
- UI・タイトルバー: `Fragment Mono`。本文: `M PLUS 1p`。
- 枠は 2px `#1E1E1E`、角丸 0、ハードシャドウは通常 `3px 3px 0`、`.pin` と記事ウィンドウは `5px 5px 0`。
- `.navbar` はクリーム地のタイトルバー。左に `● ○ ○`、下端に 2px インク線と 1-bit チェッカーの帯。
- カードの `.pin` は `● ○ ○` のタイトルバーと反転した `PIN` ラベルを持つ Classic Mac ウィンドウ。通常カードは `▪` の小さなウィンドウバー。
- 記事 `.page` は `CRAPBOX / NOTE` のタイトルバー付きウィンドウ。`::before` でタイトルバーを描き、本文は 68ch・行間 1.95。
- ページスクロールバーは `#F7F5EC` トラックに 4px チェッカーのサム。

## Cosense DOM notes

- テーマ CSS は `#app-container` 配下を主戦場にし、必要に応じて `html` / `body` の地色とフォントだけを上書きする。
- トップのページ一覧は `.page-list ul.grid > li.page-list-item` を CSS Grid に組み替える。実 DOM の `.hover` と `a > .pin` は非表示にする。
- カード説明は `.description` を `max-height` で 3 行に切る。Cosense 実 DOM では説明が複数の `p.line` になるため、`-webkit-line-clamp` ではなく高さで制御する。
- 記事のコードブロックは `.line:has(> .code-block)` を基本にし、プレビューでは `.line.code-line` も併用する。
- プレビューだけの橋渡し（`.app` の上余白リセット、`.navbar` の static 化、`[hidden]` 制御）は `preview.css` に隔離する。
