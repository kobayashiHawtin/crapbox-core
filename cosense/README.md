# 本家 Cosense（`scrapbox.io/crapbox/`）に案Cを導入する

案C「無地フープ × おもちゃ装置」を、本家 Cosense の `https://scrapbox.io/crapbox/` にそのまま適用するための UserCSS と UserScript です。
コピーボタン付きの導入ガイドは **https://kobayashihawtin.github.io/crapbox-core/cosense-install.html** にあります。

## ファイル

- `cosense/style.css` — **UserCSS 本体**。自分のユーザーページ（例：`kbyshwtn`）から読み込むと、ログイン中の自分にだけ適用される（他メンバーの画面は変わらない）
- `cosense/script.js` — **UserScript**。左下に `TOY FX` ミニドックを出す。外部ライブラリ依存なし

## 1. UserCSS を自分のページだけに適用する（他メンバーと位相をズラす）

`settings` ページには書かず、自分のユーザーページ（例：`kbyshwtn`）にだけ読み込みます。他のメンバーからは通常の `crapbox` のまま見え、自分だけ案Cの位相で閲覧・編集できます。

1. `https://scrapbox.io/crapbox/` で **`crapbox-core-style`** ページを新規作成する。
2. `style.css` というコードブロックを作り、`cosense/style.css` の中身をそのまま貼り付けて保存する。
3. 自分のページ（例：`kbyshwtn`）の `style.css` コードブロックに、次の1行を追加して保存する。

```css
@import '/api/code/crapbox/crapbox-core-style/style.css';
```

これで `kbyshwtn` としてログインしている間だけ `crapbox` 内の全ページに案Cの見た目が適用されます。
既存の `@import '/api/code/crapbox/xx202import/style.css';` はそのまま残して併用できます。
他メンバーも自分のページに同じ1行を足せば、同じ位相に参加できます（全員に一括適用したくなった場合のみ `settings` へ移せます）。

## 2. UserScript を自分のページだけに適用する

1. `crapbox-core-script` ページを新規作成し、`script.js` というコードブロックに `cosense/script.js` の中身を貼り付けて保存する。
2. 自分のページ（例：`kbyshwtn`）の `script.js` コードブロックに、次の1行を追加して保存する（初回のみ Cosense のアカウント設定 → `Extensions` で UserScript を有効化）。

```js
import '/api/code/crapbox/crapbox-core-script/script.js';
```

既存の `import '/api/code/crapbox/xx202import/script.js';` はそのまま併用できます。
ドックは左下固定（`left: 14px; bottom: 16px; z-index: 900`）なので、右下（`right: 10px; bottom: 20px`）の「日記」ボタンとは重なりません。

### ドックでできること

- **ミニ 1-bit 歩く人チャーム**（48×28 Canvas、ミント緑のプレート）— クリックで逆走。`prefers-reduced-motion: reduce` では静止
- **FORS盤** — マスタード盤 ⇄ 灰×ミントの FORS盤（`html[data-crapbox-theme]`、`localStorage` に保存）
- **YORE** — SVG フィルター（`feTurbulence` + `feDisplacementMap`）で窓枠・カード・ナビを揺らす
- **OPACITY** — 一覧の説明と記事本文の約35%を 1-bit ディザの黒帯で伏せる。ホバー・フォーカスで透けて読める。テキストノードは書き換えず、編集中の `.cursor-line` には付けない
- **引き返す** — 120ms のステップ反転とチャーム逆走のあと、同じオリジンの `GET /api/pages/crapbox?limit=100&skip=<ランダム>` で実ページを取得し、`count` 件全体からランダムに1ページへ移動する

UserScript はページへの書き込みを一切行いません（`GET` のみ）。`#text-input` と `scrapbox-select-suggestion` には触れません。

## 元に戻す

- UserCSS：自分のページ（例：`kbyshwtn`）の `style.css` から `@import '/api/code/crapbox/crapbox-core-style/style.css';` の1行を削除するか、`/* … */` でコメントアウトして保存する。
- UserScript：自分のページの `script.js` から `import '/api/code/crapbox/crapbox-core-script/script.js';` の行を削除するか、`//` でコメントアウトして保存する。
- 素材ページ（`crapbox-core-style` / `crapbox-core-script`）を消しても元に戻る。

## CSP・既存設定との関係

- 実測済みの CSP（`style-src 'self' fonts.googleapis.com ... 'unsafe-inline'`、`font-src 'self' cdnjs.cloudflare.com fonts.gstatic.com`、`img-src * data: blob:`、`script-src 'self' ...`、`connect-src 'self' ...`）の範囲内だけで動きます。
- 外部オリジンの CSS `@import` や画像 URL には依存しません（Google Fonts、`data:image/svg+xml`、同一オリジンの `/api/pages/crapbox` のみ）。
- `xx202import` が行うピン留め独立表示・コード行番号・インデント縦線・箇条書き半減・外部リンク区別はそのまま残します。
- 実サイトでの注入検証結果はルートの `DESIGN.md` と `README.md` に記録しています。
