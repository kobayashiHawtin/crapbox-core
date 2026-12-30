# 本家 Cosense（`scrapbox.io/crapbox/`）に案Cを導入する

案C「無地フープ × おもちゃ装置」を、本家 Cosense の `https://scrapbox.io/crapbox/` にそのまま適用するための UserCSS と UserScript です。
コピーボタン付きの導入ガイドは **https://kobayashihawtin.github.io/crapbox-core/cosense-install.html** にあります。

## ファイル

- `cosense/style.css` — **UserCSS 本体**。自分のユーザーページ（例：`kbyshwtn`）から読み込むと、ログイン中の自分にだけ適用される（他メンバーの画面は変わらない）
- `cosense/script.js` — **UserScript**。左下に完全無音のテキストFXラック `TOY FX`（お試しプリセット4種＋`全部OFF`、`FX` / `連動 (EF)` の2タブ、日本語ラベル7種のFX）を出す。外部ライブラリ依存なし・Web Audio API 不使用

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

### 完全無音のテキストFXラック「TOY FX」

音（Web Audio API）は一切使わず、書く・読む・辿る感覚だけをテキストと DOM 属性で変調します。**DOM のテキストノードは1文字も書き換えません**。画面上部のプリセットから、専門用語を考えずに1クリックで体感できます。

#### 折りたたみ時・共通
- 左下に1行バー（`■ TOY FX` ＋ ミニレベルバー ＋ 時刻 ＋ `＋`）。右下（`right: 10px; bottom: 20px`）の「日記」ボタンとは重なりません。
- 展開時は幅 312px（モバイルは `calc(100vw - 24px)`、最大高さ `86dvh` で内部スクロール、横溢れ 0px）のクラシック窓。
- **上部**：反応レベルで歩速が変わる 1-bit 歩く人チャーム Canvas（48×28、クリックで逆走）＋ `FORS盤` 切替 ＋ `引き返す`（実 API ランダム跳躍）。
- **お試しプリセット（4種＋`全部OFF`）**：2列グリッド。アクティブなプリセットは墨黒反転で表示。
  - `掠れ執筆`：操作の勢い ＋ `掠れ` ＋ `執筆圧` ＋パッチ `→ 掠れ` / `→ 執筆圧`
  - `濃さで反転`：文章の濃さ ＋ `反転` ＋ `掠れ` ＋パッチ `→ 反転` / `→ 掠れ`
  - `リンク跳ね`：`覗き見` ＋ `残像` ＋ `間引き`
  - `再帰カオス`：FXの戻り ＋ FB ON（`戻し量 0.72`）＋ `揺れ` ＋ `掠れ` ＋パッチ `→ 揺れ` / `→ 掠れ` / `→ 余韻自身`
- **オシロスコープ**：左に `反応レベル 0.42`、右に現在の反応元（`操作の勢い` / `文章の濃さ` / `FXの戻り·再帰`）。墨黒＋ミント緑の 1-bit 波形 Canvas（220×44、`image-rendering: pixelated`）。`prefers-reduced-motion: reduce` ではイベント発生時のみ静的スナップショット更新。
- **ライブステータス**：波形の下に「いま何が起きているか」を平易な日本語1行で表示（`.cb-live-status`）。例：`すべてOFF。上のプリセットか下のスイッチを押して試せます` / `実行中：掠れ・執筆圧（固定で適用中）` / `操作の勢い → 掠れ・執筆圧 を自動で動かしています` / `FXの戻り(再帰) → 揺れ・掠れ・余韻 を自動で動かしています`。
- **2タブ**：`FX`（初期表示・ON件数バッジ）と `連動 (EF)`（ONパッチ件数バッジ）。長文の説明ボックスは置きません。
- **カーソル墨黒固定の即効保証**：起動時に `<style id="crapbox-core-cursor-fix">` を `document.head` 末尾へ注入し、`html[data-project-theme="default-dark"]` が後から被さっても `.cursor svg rect` は `var(--cb-ink)`（`rgb(21, 21, 21)`）、IME 変換背景は生成り紙、選択はミントを維持します。

#### FXタブ（7種を2グループで一覧）
各行は日本語の短い名前＋具体的な変化。クリック1回で即反映し、EF に連動中の行には `連動` 印が付きます。
- **見た目・執筆**
  - **掠れ** — `文字が白く掠れる`（旧 KASURE）。黒100%の実線と紙色 `var(--cb-paper)` 100%の抜けだけによる2値バーコード掠れ。編集中行とホバー行は実線へ戻る。
  - **揺れ** — `枠と文字がうねる`（旧 YORE）。SVG `feTurbulence`＋`feDisplacementMap` で窓枠・カード・ナビを揺らす。連動時は `scale` が `1.2〜8.5` で変動。
  - **反転** — `濃い行を黒反転`（旧 FOLDBACK）。密度スコアが閾値を超えた行だけ `data-crapbox-fold="1"` で墨黒背景×生成り文字へ反転（`.cursor-line`・`.line-title` は除外）。
  - **執筆圧** — `階層圧縮＋打鍵反応`（旧 OTT）。深い行（`data-cb-depth`）を大きく墨黒へ寄せ、タイトルと浅い行を引き締める。記事でキー入力（passive 観測のみ）するたび `.cursor-line` 左端に墨黒＋ミントのバーがフラッシュ。打鍵で `font-size` を揺らさずカーソル座標を守る。
- **リンク・探索**
  - **覗き見** — `ホバーでリンク先表示`（旧 BOUNCY）。記事内 `a.page-link` にホバーすると 180ms（連動時 160〜300ms）後に同一オリジンの `GET /api/pages/v2/crapbox/<title>?followRename=true`（キャッシュ最大60件）で冒頭3行を取得し、2px黒枠＋硬い影の跳ね付箋で表示。
  - **残像** — `前ページを右上に残す`（旧 ECHO）。直前に見たページのタイトル＋冒頭1行を最大3ステップ（`ECHO -1/-2/-3`）の帯として右上に残し、クリックで戻れる。
  - **間引き** — `関連カードを畳む`（旧 GATE）。関連ページ・一覧カード（ピン留め除外）を破線枠＋極細スリット（高さ40px）へ閉じる。ホバー／フォーカスで開く。

#### 連動 (EF) タブ（1 → 2 → 3 の配線図）
- **1. 何に反応させるか（3択）**：`文章の濃さ`（CARRIER：文章密度・リンク密度・字下げ）/ `操作の勢い`（TYPING：打鍵・スクロール・マウス移動）/ `FXの戻り`（POST-FX：KASURE 適用率＋FOLDBACK 反転率＋YORE 深度＋ECHO 活性度）。
- **2. 動きのクセ**：`立ち上がり`（速い〜遅い、旧 RISE）/ `余韻`（短い〜長い、旧 FALL）/ `再帰ループ（FB）` トグル。FB ON のときだけ `戻し量` スライダーを表示し、`tanh` で 0..1 にソフトクリップして無限発振を防ぐ。
- **3. どれを動かすか（複数ON可）**：`→ 掠れ` / `→ 揺れ` / `→ 反転` / `→ 執筆圧` / `→ 覗き見` / `→ 余韻自身`。押すと即反映。
- **自動連動**：パッチをONにすると対応するFXがOFFでも自動でONになります。逆に FX タブ側で FX をOFFにすると、そのFXへのパッチも自動でOFFになります。`余韻自身` は反応が高いほど自分の `余韻` ブレーキが伸びる自己再帰です。
- **軽さ**：約 15fps（64ms スロットリング）の `requestAnimationFrame`。ドックが閉じていて全 FX も OFF のときは rAF を止め CPU 0%。DOM 属性は値が変わったときだけ書き換える。

#### 引き返す
- 120ms のステップ反転とチャーム逆走のあと、同じオリジンの `GET /api/pages/crapbox?limit=100&skip=<ランダム>` で実ページを取得し、`count` 件全体からランダムに1ページへ移動する。

UserScript はページへの書き込みを一切行いません（`GET` のみ）。キー入力・スクロール・マウスは passive 観測のみで、`#text-input` の入力や `scrapbox-select-suggestion` を妨げません。

## 元に戻す

- UserCSS：自分のページ（例：`kbyshwtn`）の `style.css` から `@import '/api/code/crapbox/crapbox-core-style/style.css';` の1行を削除するか、`/* … */` でコメントアウトして保存する。
- UserScript：自分のページの `script.js` から `import '/api/code/crapbox/crapbox-core-script/script.js';` の行を削除するか、`//` でコメントアウトして保存する。
- 素材ページ（`crapbox-core-style` / `crapbox-core-script`）を消しても元に戻る。

## CSP・既存設定との関係

- 実測済みの CSP（`style-src 'self' fonts.googleapis.com ... 'unsafe-inline'`、`font-src 'self' cdnjs.cloudflare.com fonts.gstatic.com`、`img-src * data: blob:`、`script-src 'self' ...`、`connect-src 'self' ...`）の範囲内だけで動きます。
- 外部オリジンの CSS `@import` や画像 URL には依存しません（Google Fonts、`data:image/svg+xml`、同一オリジンの `/api/pages/…` のみ）。
- `cosense-install.html` に載せている `style.css` / `script.js` は、実サイトで `serviceWorkers: 'block'` の Playwright から同一オリジンの `<link>` / `<script type="module">` として注入して検証しています（本番のキャッシュ済み素材ページとは別に、リポジトリの実ファイルを route で返す）。
- `xx202import` が行うピン留め独立表示・コード行番号・インデント縦線・箇条書き半減・外部リンク区別はそのまま残します。
- 実サイトでの注入検証結果はルートの `DESIGN.md` と `README.md` に記録しています。
