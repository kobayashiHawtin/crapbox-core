# crapbox-core

Cosense（旧 Scrapbox）プロジェクト [`crapbox`](https://scrapbox.io/crapbox/) の「ブログコア化」Phase 1 です。
本番の Cosense にそのまま `@import` できる UserCSS 3 素材と、実物の CSS を読み込んで見比べる比較プレビューを置いています。

- 比較プレビュー: https://kobayashihawtin.github.io/crapbox-core/
- GitHub: https://github.com/kobayashiHawtin/crapbox-core

## 設計：1 枚の計器スペック表（Patch-Bank Spec Sheet）

`Aeonik Fono` × `fors.fm` × `if-tah.com` の空気感を、ハードウェア計器のスペック表として組み直した UserCSS です。

- 色はインク 1 色と筐体面 1 色だけ。差し色・グラデーション・影・3 列カードは使いません。
- トップ上部は 2 カラムのピン留めモジュール（見出し番号 `01` / `02` は CSS カウンタ）。
- 通常ページは幅 100% の水平罫線スペック表。番号・タイトル・1 行抜粋の 3 カラムで、ホバー／フォーカス時に 60ms で白黒が完全反転します（LCD 反転）。
- 記事ページは最大幅 760px・本文 65ch の左寄せデータシート。リンクもホバーで白黒反転します。
- 書体は Atkinson Hyperlegible Next（判読性特化）＋ Zen Kaku Gothic New。番号・日付・コード・計測ラベルだけ JetBrains Mono（`tabular-nums`）。

## テーマ一覧

| 素材 | ファイル | 筐体面 | インク | 補助 | 面（コード／引用） |
| --- | --- | --- | --- | --- | --- |
| CERAMIC（既定） | `themes/ceramic.css` | `#ECEFE7` | `#161816` | `#555C50` | `#E2E6DC` |
| ALUMINUM | `themes/aluminum.css` | `#E1E0E2` | `#0B0B0C` | `#4F4E54` | `#D5D4D7` |
| OLED | `themes/oled.css` | `#111211` | `#E7EAE2` | `#989E93` | `#1B1D1B` |

3 ファイルは構造が完全に同一で、各ファイルが Google Fonts の読み込みを含めて自己完結しています（1 リクエストで完結）。
`themes/current.css` は既定の CERAMIC を読み込む切替用の 1 行ファイルです。

```css
@import url("./ceramic.css");
```

## `crapbox/settings` への適用（3 ステップ）

> **CSP の注意（2026-12-30 実測）**: `https://scrapbox.io/crapbox/` の応答ヘッダは
> `style-src 'self' fonts.googleapis.com cdnjs.cloudflare.com 'unsafe-inline' ...` で、`github.io` を許可していません。
> そのため GitHub Pages の CSS を `@import url("https://kobayashihawtin.github.io/...")` する 1 行は、実 Cosense では CSP に拒否されます。
> 実 Cosense で使うときは、下の各素材ファイルの**中身をそのまま** `settings` の `style.css` コードブロックへ貼ってください
> （同梱の Google Fonts `@import` は `fonts.googleapis.com` なので許可されます）。
> 以下の 1 行 `@import` は、CSP が許可する環境や比較プレビュー向けです。

1. Cosense で `crapbox` プロジェクトの `settings` ページを開く。
2. `style.css` のコードブロックに、使いたい素材の CSS を貼る（実 Cosense では `themes/ceramic.css` などの中身を丸ごと。1 行 `@import` は下記のとおり CSP で止まる）。
3. 保存してプロジェクトのトップページを開き直す。

実 Cosense で確実に効く貼り方（現行 CSP 対応）:

- `themes/ceramic.css` / `themes/aluminum.css` / `themes/oled.css` のどれか 1 ファイルの中身をそのまま `style.css` へ貼る。
- `themes/current.css` は相対 `@import` を含むため、Cosense へ直貼りする用途では使わない（GitHub Pages 上の比較・切替用）。

### CERAMIC（既定・マットセラミック紙）— GitHub Pages から 1 行で読む場合（CSP 許可環境向け）

```css
@import url("https://kobayashihawtin.github.io/crapbox-core/themes/ceramic.css");
```

### ALUMINUM（冷たいアルミ筐体）

```css
@import url("https://kobayashihawtin.github.io/crapbox-core/themes/aluminum.css");
```

### OLED（暗室計器）

```css
@import url("https://kobayashihawtin.github.io/crapbox-core/themes/oled.css");
```

### 1 行で切り替える

```css
@import url("https://kobayashihawtin.github.io/crapbox-core/themes/current.css");
```

`current.css` の中身を差し替えれば、`settings` 側はそのままで素材を切り替えられます。すでに `style.css` に別の CSS がある場合は、その内容を残すか置き換えるかを確認してから貼ってください。

## 比較プレビューの使い方

- 画面最上部の 1 行バーで `CERAMIC / ALUMINUM / OLED`、`INDEX / PAGE`、`@import COPY` を切り替えます。
- `@import COPY` を押すと、表示中テーマの 1 行がクリップボードに入ります。
- ナビゲーションバーの検索欄に入力すると、INDEX のスペック行を絞り込めます（PAGE 表示中に入力すると INDEX へ戻ります）。
- URL に `?theme=ceramic&view=article` のように付けると、特定の組み合わせを直接開けます（旧 `?theme=a|b|c` は CERAMIC / OLED へ読み替えます）。
- プレビューの本文・ページ一覧は公開情報の雰囲気をもとにした架空のサンプルです。個人情報や秘密情報は含みません。

ローカルで見る場合:

```powershell
cd C:\Users\rikir\my_dev\crapbox-core
python -m http.server 8000
```

`http://localhost:8000/` を開いてください。CSS を直接開くだけなら `themes/` 以下のファイルをブラウザにドロップしても確認できます。

## テーマや機能を足す

1. リポジトリを fork するか、作業ブランチを切る。
2. 新しい素材は `themes/<name>.css` として追加する。
   - 先頭に Google Fonts の `@import` を置き、1 ファイルで自己完結させる。
   - `:root` の `--cb-bg` / `--cb-ink` / `--cb-muted` / `--cb-surface` を差し替えるだけで構造は共通。
   - Cosense の実 DOM（`#app-container`、`.navbar`、`.page-list`、`.page`、`.line`、`.page-link`、`.code-block`、`.quote`、`.related-page-list`）に対して書く。
   - 3 列カード・偽バッジ・影・グラデーション・複数アクセント色を入れない。
   - 本文コントラスト 4.5:1 以上、キーボードフォーカス、文字選択色、スクロールバー、`prefers-reduced-motion` を入れる。
3. プレビューに出す場合は `index.html` のテーマボタン、`preview.js` の `THEMES`、`README.md` の一覧を更新する。
4. `impeccable detect --json index.html themes/ceramic.css themes/aluminum.css themes/oled.css` と、ブラウザでの目視確認（デスクトップ 1440×900 とモバイル 390×844、実 Cosense 注入）を通してから PR を出す。

## Phase 2 以降

Phase 1 は「Cosense をブログの芯として使う」ための見た目と配布基盤です。Phase 2 では Astro で別館フロント（公開記事の一覧・記事ページ・RSS など）を作り、ここで決めた色・書体・余白の考え方を引き継ぐ予定です。

## 構成

```text
crapbox-core/
├─ index.html                比較プレビュー（架空サンプル 2 ピン + 14 行 + 記事 1 本）
├─ preview.css               1 行スイッチャーとプレビュー用の橋渡し
├─ preview.js                素材切替・画面切替・コピー・絞り込み
├─ themes/
│  ├─ ceramic.css            CERAMIC（既定・自己完結）
│  ├─ aluminum.css           ALUMINUM（自己完結）
│  ├─ oled.css               OLED（自己完結）
│  └─ current.css            既定 CERAMIC の切替用 1 行
├─ PRODUCT.md                プロダクトの前提
├─ DESIGN.md                 計器スペック表の設計トークンと Cosense DOM メモ
└─ README.md
```
