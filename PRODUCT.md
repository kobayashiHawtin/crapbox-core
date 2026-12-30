# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML, CSS, and vanilla JavaScript hosted on GitHub Pages (delegated: no build step is needed to distribute Cosense UserCSS and a single comparison page).

## Users

Cosense プロジェクト `crapbox` の参加者と、その見た目を選ぶ運営者。閲覧者も設定変更者もブラウザだけで完結したい。

## Product Purpose

`crapbox` のブログコア化 Phase 1 として、本番 Cosense にそのまま `@import` できる 3 つの UserCSS テーマを配布し、比較プレビューで見た目を選べるようにする。

## Positioning

実サイトと同じ Cosense DOM セレクタを使う UserCSS と、その CSS をそのまま読み込んで切り替える比較ページを 1 リポジトリにまとめる。テーマは 1 行の `@import` で導入でき、プレビューと本番の乖離を抑える。

## Operating Context

- 利用者は比較ページで A / B / C とトップ一覧・記事ページを見比べる。
- 選んだテーマの `@import url("...")` を `crapbox/settings` の `style.css` に貼る。
- 変更は GitHub の PR で提案できる。

## Capabilities and Constraints

- `themes/a-instrument.css`: 計器ミニマル。
- `themes/b-hybrid.css`: レトロ窓 × 計器ミックス（推奨）。
- `themes/c-retro-os.css`: 強レトロ OS。
- `themes/current.css`: 初期状態で B を読み込む切替用 1 行ファイル。
- プレビューは `themes/*.css` を `<link id="theme-css">` で直接切り替える。
- 外部ビルド・秘密情報・個人情報は置かない。サンプル本文は公開情報の雰囲気をもとにした架空テキスト。

## Brand Commitments

- 参照する空気感: `Aeonik Fono` / `fors.fm` / `tfukuo.com`、Classic Mac OS、Neobrutalism、`CRAFT, ENGINEERED.` のサーマル帯。
- 指定書体: A は JetBrains Mono + Zen Kaku Gothic New、B は Chivo Mono + Zen Kaku Gothic New、C は Fragment Mono + M PLUS 1p。
- 指定色: A は `#ECEFE7` / `#F4F6F0` / `#E3E7DC` / `#1A1D18` / `#4A5144` / `#3E5C3A`、B は `#F5F3EC` / `#FCFBF7` / `#181917` / `#1F43B8` / `#E8F03A`、C は `#6BC46D` / `#F7F5EC` / `#1E1E1E`。

## Evidence on Hand

- 依頼に含まれるテーマ仕様・配色・書体・参照先の記述（画像 3 枚の内容は説明文ベース）。
- `https://scrapbox.io/crapbox/` の公開ページ構成と、`https://scrapbox.io/api/code/akashi/Settings/style.css` の実 DOM セレクタ。
- 既存のデザインシステムやロゴ素材はなし。プレビュー内のアイコンは装飾用のインライン SVG。

## Product Principles

- 本番 Cosense でそのまま効くセレクタと `!important` を優先する。
- 3 テーマは色だけでなく、余白・カード・記事ページの読み方まで変える。
- 比較ページの操作バーはテーマの干渉を受けない。
- 参加者が 1 行で導入でき、PR で足せる最小構成を保つ。

## Accessibility & Inclusion

本文コントラスト 4.5:1 以上、キーボードフォーカス、文字選択色、スクロールバー、`prefers-reduced-motion`、レスポンシブ表示（横溢れなし）を必須とする。
