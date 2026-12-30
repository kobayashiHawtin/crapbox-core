# crapbox-core

Cosense（旧 Scrapbox）プロジェクト [`crapbox`](https://scrapbox.io/crapbox/) の「ブログコア化」Phase 1 です。
本番の Cosense にそのまま `@import` できる UserCSS テーマ 3 案と、実物の CSS を読み込んで見比べる比較プレビューを置いています。

- 比較プレビュー: https://kobayashihawtin.github.io/crapbox-core/
- GitHub: https://github.com/kobayashiHawtin/crapbox-core

## テーマ一覧

| テーマ | ファイル | 雰囲気 | 書体 | 地色 |
| --- | --- | --- | --- | --- |
| A: 計器ミニマル | `themes/a-instrument.css` | ウォーム電子ペーパー、極細罫線、静かな読書面 | JetBrains Mono / Zen Kaku Gothic New | `#ECEFE7` |
| B: レトロ窓×計器（推奨） | `themes/b-hybrid.css` | アーカイブ紙、ウィンドウバー付きカード、サーマル帯、点線リンクの紙面 | Chivo Mono / Zen Kaku Gothic New | `#F5F3EC` |
| C: 強レトロOS | `themes/c-retro-os.css` | ミントのデスクトップ、Classic Mac 風ウィンドウ、1-bit ハードシャドウ | Fragment Mono / M PLUS 1p | `#6BC46D` |

`themes/current.css` は初期状態で B を読み込みます。1 行の貼り替えだけで切り替えたいときに使ってください。

```css
@import url("./b-hybrid.css");
```

## `crapbox/settings` への適用（3 ステップ）

1. Cosense で `crapbox` プロジェクトの `settings` ページを開く。
2. `style.css` のコードブロックに、使いたいテーマの 1 行を貼る。
3. 保存してプロジェクトのトップページを開き直す。

### A: 計器ミニマル

```css
@import url("https://kobayashihawtin.github.io/crapbox-core/themes/a-instrument.css");
```

### B: レトロ窓×計器（推奨）

```css
@import url("https://kobayashihawtin.github.io/crapbox-core/themes/b-hybrid.css");
```

### C: 強レトロOS

```css
@import url("https://kobayashihawtin.github.io/crapbox-core/themes/c-retro-os.css");
```

### 1 行で切り替える

```css
@import url("https://kobayashihawtin.github.io/crapbox-core/themes/current.css");
```

`current.css` の中身を差し替えれば、`settings` 側はそのままでテーマを切り替えられます。すでに `style.css` に別の CSS がある場合は、その内容を残すか置き換えるかを確認してから貼ってください。

## 比較プレビューの使い方

- 画面最上部のバーで `A / B / C` と `トップ一覧 / 記事ページ` を切り替えます。
- `@import をコピー` を押すと、表示中テーマの 1 行がクリップボードに入ります。
- ナビゲーションバーの検索欄に入力すると、トップ一覧のカードを絞り込めます（記事表示中に入力すると一覧へ戻ります）。
- URL に `?theme=a&view=article` のように付けると、特定の組み合わせを直接開けます。
- プレビューの本文・カードは公開情報の雰囲気をもとにした架空のサンプルです。個人情報や秘密情報は含みません。

ローカルで見る場合:

```powershell
cd C:\Users\rikir\my_dev\crapbox-core
python -m http.server 8000
```

`http://localhost:8000/` を開いてください。CSS を直接開くだけなら `themes/` 以下のファイルをブラウザにドロップしても確認できます。

## PR でテーマや機能を足す

1. リポジトリを fork するか、作業ブランチを切る。
2. 新しいテーマは `themes/<name>.css` として追加する。
   - 先頭に Google Fonts の `@import` を置く。
   - Cosense の実 DOM（`#app-container`、`.navbar`、`.page-list`、`.page`、`.line`、`.page-link`、`.code-block`、`.quote`、`.related-page-list`）に対して書く。
   - 本文コントラスト 4.5:1 以上、キーボードフォーカス、文字選択色、スクロールバー、`prefers-reduced-motion` を入れる。
3. プレビューに出す場合は `index.html` のテーマボタン、`preview.js` の `THEMES`、`README.md` の一覧を更新する。
4. `impeccable detect --json index.html themes/*.css` と、ブラウザでの目視確認（デスクトップとモバイル）を通してから PR を出す。

既存テーマの調整だけなら `themes/a-instrument.css` などを直接編集する PR で構いません。PR には変更の意図と確認した画面幅を一言添えてください。

## Phase 2 以降

Phase 1 は「Cosense をブログの芯として使う」ための見た目と配布基盤です。Phase 2 では Astro で別館フロント（公開記事の一覧・記事ページ・RSS など）を作り、ここで決めた色・書体・余白の考え方を引き継ぐ予定です。

## 構成

```text
crapbox-core/
├─ index.html                比較プレビュー
├─ preview.css               スイッチャーバーとプレビュー用の橋渡し
├─ preview.js                テーマ切替・表示切替・コピー・絞り込み
├─ themes/
│  ├─ a-instrument.css       A: 計器ミニマル
│  ├─ b-hybrid.css           B: レトロ窓×計器
│  ├─ c-retro-os.css         C: 強レトロOS
│  └─ current.css            初期値 B の切替用
├─ PRODUCT.md                プロダクトの前提
├─ DESIGN.md                 テーマの設計トークン
└─ README.md
```
