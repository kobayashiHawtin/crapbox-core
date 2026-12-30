# 本家 Cosense（`scrapbox.io/crapbox/`）に案Cを導入する

案C「無地フープ × おもちゃ装置」を、本家 Cosense の `https://scrapbox.io/crapbox/` にそのまま適用するための UserCSS と UserScript です。
コピーボタン付きの導入ガイドは **https://kobayashihawtin.github.io/crapbox-core/cosense-install.html** にあります。

## ファイル

- `cosense/style.css` — **UserCSS 本体**。自分のユーザーページ（例：`kbyshwtn`）から読み込むと、ログイン中の自分にだけ適用される（他メンバーの画面は変わらない）
- `cosense/script.js` — **UserScript**。左下に完全無音のテキストツール用3段モジュラーFXラック `TOY FX`（`MIDI` / `AUDIO` / `EF・再帰`）を出す。外部ライブラリ依存なし・Web Audio API 不使用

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

### テキストツール用3段モジュラーFXラック（完全無音）

音（Web Audio API）は一切使わず、書く・読む・辿る感覚だけをテキストと DOM 属性で変調します。**DOM のテキストノードは1文字も書き換えません**。従来の黒帯で隠す方式は廃止し、`KASURE` へ完全差し替えしました。

#### 折りたたみ時・共通
- 左下に1行バー（`■ TOY FX` ＋ 超小型ライブ EF バー ＋ 時刻 ＋ `＋`）。右下（`right: 10px; bottom: 20px`）の「日記」ボタンとは重なりません。
- 展開時は幅 288px（モバイルは `calc(100vw - 24px)`、最大高さ `78dvh` で内部スクロール、横溢れ 0px）のクラシック窓。
- **上部**：EF 値で歩速が変わる 1-bit 歩く人チャーム Canvas（48×28、クリックで逆走）＋ `FORS盤` 切替 ＋ `引き返す`（実 API ランダム跳躍）。
- **オシロスコープ**：墨黒＋ミント緑の 1-bit 波形 Canvas（220×44、`image-rendering: pixelated`）。エンベロープ曲線・トランジェント縦バー・`EF 0.42` の現在値を常時表示。`prefers-reduced-motion: reduce` ではイベント発生時のみ静的スナップショット更新。
- **3タブ**：`EF・再帰` / `AUDIO (質感)` / `MIDI (構造)`。各タブに現在 ON の個数ドットを表示。
- **カーソル墨黒固定の即効保証**：起動時に `<style id="crapbox-core-cursor-fix">` を `document.head` 末尾へ注入し、`html[data-project-theme="default-dark"]` が後から被さっても `.cursor svg rect` は `var(--cb-ink)`（`rgb(21, 21, 21)`）、IME 変換背景は生成り紙、選択はミントを維持します。

#### AUDIO FX（キャリア＝文章の質感）
- **YORE（震え）** — 既存の SVG `#crapbox-yore-filter`（`feTurbulence` + `feDisplacementMap`）で窓枠・カード・ナビを揺らす。EF パッチ時は `scale` が `1.2〜8.5` でリアルタイム変動。
- **KASURE（掠れ）** — 半透明・グレーは禁止。黒100%の実線と紙色 `var(--cb-paper)` 100%の抜けだけによる2値バーコード状の縦スリット＋乾いたペン掠れ断片を、対象行・一覧説明の `::after` に重ねる（`.lines .line:not(.line-title):not(.cursor-line)` と `.page-list-item .description` の約半分に `data-crapbox-kasure="1"`）。強度 `--cb-kasure-amt`（0〜1、既定 0.62）でスリット幅・密度が変わり、EF パッチ時はリアルタイム変動。編集中の `.cursor-line` とホバー／フォーカス中の行は実線へ戻る。
- **FOLDBACK（折り返し反転）** — 文字数・インデント深さ・リンク数からなる密度スコアが閾値（基準 1.0）以上の行だけ `data-crapbox-fold="1"` を付け、墨黒背景×生成り文字へパキッと反転（`.cursor-line`・`.line-title` は除外）。EF パッチ時は閾値が出力に応じて下がり、濃い思考ほど折り返しが増える。
- **OTT（階層圧縮＋打鍵トランジェント）** — 深いインデント行（`data-cb-depth` 2〜4）は文字サイズと墨黒コントラストを上げて左へ引き寄せ、浅い行は補助色へ、タイトルは字間を詰めて階層の圧を均一化（`html[data-crapbox-ott="on"]`）。記事でキー入力（`keydown` を passive 観測のみ、入力は一切奪わない）するたび、`.cursor-line` の左端に墨黒＋ミントの inset バー／背景帯がパシッとフラッシュし、ドックの LED も応答。`.line` の `font-size`・`letter-spacing` は打鍵ごとに変えず、カーソル座標計算を狂わせない。

#### MIDI FX（読む・辿る・構造の変調／読み取り専用 GET）
- **BOUNCY（1-hop 跳ね覗き）** — 記事内 `a.page-link` にホバーすると 180ms（EF パッチ時は 160〜300ms と出現率が変動）後に同一オリジンの `GET /api/pages/v2/crapbox/<title>?followRename=true`（メモリキャッシュ最大60件・同時リクエスト重複排除）で冒頭3行を取得し、2px黒枠＋硬い影＋`pointer-events: none` の付箋をリンク近くに「ポコン」と跳ね表示。現行 Cosense では旧 `/api/pages/<project>/<title>` が 404 のため v2 を使う。
- **ECHO（残像ディレイ）** — ページ遷移のたびに、直前に見ていたページのタイトル＋冒頭1行を最大3ステップ（`ECHO -1 / -2 / -3`）のモノスペース帯として右上に残す（`sessionStorage`）。各帯はリンクでクリックすると戻れる。
- **GATE（関連ページ・一覧の間引き）** — 閾値未満の関連ページカード・一覧カード（`.related-page-list .page-list-item` / `.page-list .page-list-item`、ピン留め除外）に `data-crapbox-gated="1"` を付け、破線枠＋極細スリット（高さ40px）へ閉じる。ホバー／フォーカスでゲートが開き元通り読める。閾値は EF パッチ時に出力へ連動して上がる。

#### EF・再帰（Envelope Follower ＋ 再帰フィードバック）
- **信号ソース3択**：`CARRIER`（ビューポート内の文章の文字密度・リンク密度・インデント深さ）、`TYPING`（打鍵頻度・スクロール速度・マウス移動）、`POST-FX`（KASURE 適用率＋FOLDBACK 反転行率＋YORE 深度＋ECHO 活性度の総出力を戻す純フィードバック）。
- **整形**：`RISE`（速い＝トランジェント重視〜遅い＝じわっと追従）と `FALL`（短い＝わさび型〜長い＝唐辛子型の余韻）、`FF / FB` トグル＋`FB量`。FB は EF 出力自身と POST-FX 出力を掛け合わせてソースへ戻す再帰ループで、`tanh` により 0..1 へソフトクリップし無限発振しない。
- **パッチ先（複数同時 ON）**：`→ KASURE` / `→ YORE` / `→ FOLDBACK` / `→ OTT` / `→ BOUNCY` / `→ SELF(FALL)`。`SELF(FALL)` は EF 出力が高いほど自分自身の `FALL` ブレーキ時間が伸びる自己再帰。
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
