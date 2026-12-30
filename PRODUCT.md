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

- 利用者は比較ページで CERAMIC / ALUMINUM / OLED とトップ一覧（INDEX）・記事ページ（PAGE）を見比べる。
- 選んだ素材を `crapbox/settings` の `style.css` に貼る。現行 Cosense の CSP は `github.io` からの `@import` を拒否するため、実サイトでは `themes/<name>.css` の中身をそのまま貼る（2026-12-30 実測）。
- 変更は GitHub の PR で提案できる。

## Capabilities and Constraints

- `themes/ceramic.css`: マットセラミック紙（既定）。
- `themes/aluminum.css`: 冷たいアルミ筐体。
- `themes/oled.css`: 暗室計器のマット黒。
- `themes/current.css`: 既定の CERAMIC を読み込む切替用 1 行ファイル。
- 3 素材は構造が同一の「1 枚の計器スペック表（Patch-Bank Spec Sheet）」で、各ファイルが自己完結している。
- プレビューは `themes/*.css` を `<link id="theme-css">` で直接切り替える。
- 外部ビルド・秘密情報・個人情報は置かない。サンプル本文は公開情報の雰囲気をもとにした架空テキスト。

## Brand Commitments

- 参照する空気感: `Aeonik Fono` / `fors.fm` / `if-tah.com` の「1 枚の計器スペック表」。カードグリッド・偽バッジ・影・グラデーション・複数アクセント色は使わない。
- 指定書体: Atkinson Hyperlegible Next + Zen Kaku Gothic New（本文・UI）、JetBrains Mono（番号・日付・コード・計測ラベル）。
- 指定色: CERAMIC は `#ECEFE7` / `#161816`（補助 `#555C50` / 面 `#E2E6DC`）、ALUMINUM は `#E1E0E2` / `#0B0B0C`（補助 `#4F4E54` / 面 `#D5D4D7`）、OLED は `#111211` / `#E7EAE2`（補助 `#989E93` / 面 `#1B1D1B`）。

## Evidence on Hand

- 依頼に含まれるテーマ仕様・配色・書体・参照先の記述（画像 3 枚の内容は説明文ベース）。
- `https://scrapbox.io/crapbox/` の公開ページ構成と、`https://scrapbox.io/api/code/akashi/Settings/style.css` の実 DOM セレクタ。
- 既存のデザインシステムやロゴ素材はなし。プレビュー内の検索アイコンはインライン SVG 1 点のみで、装飾アイコンやタイルは置かない。

## Product Principles

- 本番 Cosense でそのまま効くセレクタと `!important` を優先する。
- 3 素材は筐体の色・質感だけを変え、構造（ピン留め 2 モジュール、1 列の水平罫線スペック行、60ms の LCD 反転、760px / 65ch の記事面）は共通にする。
- 比較ページの操作バーはテーマの干渉を受けない 1 行の最小構成にする。
- 参加者が 1 行で導入でき、PR で足せる最小構成を保つ。

## Accessibility & Inclusion

本文コントラスト 4.5:1 以上、キーボードフォーカス、文字選択色、スクロールバー、`prefers-reduced-motion`、レスポンシブ表示（横溢れなし）を必須とする。
