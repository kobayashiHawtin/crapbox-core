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

## 本家 Cosense 実装（案C → `cosense/style.css` + `cosense/script.js`）

採用された案Cを、本家 `https://scrapbox.io/crapbox/` の実 DOM に直接効く UserCSS と UserScript へ移植しました。比較用の [`cosense-install.html`](cosense-install.html) はワンクリックコピー付きの導入ガイドです。

### 実 DOM に合わせた設計

- **トークン**：`:root` に `--cb-bg: #E8D48C` / `--cb-paper: #F6F3EA` / `--cb-ink: #151515` / `--cb-muted: #47443B` / `--cb-mint: #3BC093` / `--cb-mint-ink: #0E2A1F` / `--cb-shadow: 4px 4px 0 #151515`。`html[data-crapbox-theme="fors"]` で `--cb-bg: #DFDFE2` / `--cb-paper: #F4F4F5` / `--cb-ink: #141418` / `--cb-muted: #44464F` / `--cb-mint: #3BC093` / `--cb-accent: #6E5699` / `--cb-shadow: 4px 4px 0 #141418`。ピン留めカードの上辺ラインは通常墨 3px、FORS盤では `--cb-accent` 紫 2px へ切り替わる。
- **Cosense テーマ変数**：`html:root` で `--page-bg` / `--page-text-color` / `--card-*` / `--navbar-*` / `--search-form-*` / `--telomere-*` / `--code-*` を上書きし、`html[data-project-theme="default-dark"]` と同詳細度・後勝ちで全画面を生成り紙と墨へ寄せる。
- **ナビ**：`.navbar` は実測 `position: fixed` の 41px だったが、`border-bottom: 2px solid` で 42px に。`.app { padding-top: 56px }` のまま 14px の余白を保つ。検索フォームは生成り紙＋2px黒枠＋`2px 2px 0`、新規作成ボタン（`.new-button`）は太枠四角＋ホバーで墨反転（`60ms steps(1)`）。ブランドアイコンは `--brand-icon-*` を墨系グラデーションに上書き。
- **一覧**：`.page-list > .grid` は `aspect-ratio: 1/1.1` のまま、`.page-list-item > a` を生成り紙＋2px黒枠＋`3px 3px 0` に。`.hover` は非表示にし、ホバーは `translate(2px, 2px)` ＋影 `1px 1px 0` へ締める。ピン留めカードは文字・バッジ・アイコンを使わず、緑帯や偽ウィンドウボタンも置かず、無地のまま上辺の細線（通常は墨 3px／FORS盤は紫 2px）＋右上の小さな三角形の折れ（7px、`::before` の `content: ""`）＋影 `4px 4px 0` だけで静かに差別化する（`title` の右余白は 0）。`xx202import` の `grid-column-start: 1 !important` はそのまま生きる。
- **上部ワイド風景ステージ（`#crapbox-concept-walker`）**：`.quick-launch::after` の静的チャーム（棒人間＋黒いニコちゃん）は撤去。一覧は `.container` 内の `.quick-launch` 直上に幅100%×140px（PC）／112px（モバイル）、記事は `.page-wrapper` 内の `.page` 直上に幅100%×84px（モバイル72px）のスリム横長帯として置き、本文・右サイドツールボタンと重ならない。Canvas は高精細マーチングスクエア等高線（16水準）＋1-bit Bayer ディザ陰影＋座標目盛りの地形（地形寄り `terrain` 配合固定）へ、等高線沿いの軌跡・極小マーカー・折り返し印・繊細な1pxの雨と風と霧を重ねて 30fps 上限で動かす。PAPER 盤は `#F6F3EA`/`#151515`/`#1F8F6C`、FORS 盤は `#F4F4F5`/`#141418`/`#6E5699`。クリックでページ遷移せず向きを反転して折り返し印を刻み、風雨を慣性ごと逆再生する。EF 出力と連動し、全 FX OFF でも地形・軌跡・微風は軽く動き続ける。ラベル・二重表記・`↺` アイコン・`REV` 枠は持たず、右下に重なる素の `引き返す` ボタン1つだけ。
- **選択ポップアップ（`.popup-menu`）**：外側は透明のオーバーレイ（`width: 100%`）に保ち、`.button-container` は生成り紙×墨黒×2px墨黒枠＋硬い影、`.button`／`button`／`a` は生成り紙×墨黒、区切り線は 2px 墨黒、吹き出し三角は墨黒、ホバー／`.selected` はミント地×墨黒文字。FORS盤・プロジェクトダークテーマ下でも同じコントラストを保ち、390px 幅でも横溢れしない。
- **記事**：`.page` は `background: var(--cb-paper)` ＋2px黒枠＋`box-shadow: 6px 6px 0` ＋`border-radius: 0`、上端に `.page::before` のタイトルバー（36px、`● ○ ○   crapbox — 役を与えない場`、`pointer-events: none`）。`padding-top` を 66px（768–991px は 64px、767px以下は 54px）に広げ、既存の `.page` ブレークポイント（49px / 42px / 18px）を打ち消す。
- **タイトル行**：実 DOM では `.line-title` が編集中の `<textarea id="text-input">` とセットになるため、`.editor .lines .line.line-title` と `.editor .text-input.line-title` の両方に同じ `--cb-title-size`（`clamp(26px, 3.2vw, 36px)`）・`Space Grotesk` 700・`line-height: 1.3` を当てて編集時の重なりを防ぐ。タイトル行は `border-bottom: 2px solid var(--cb-ink)`。
- **本文**：`.editor` は `Zen Kaku Gothic New` 15px / 28px のまま（Cosense のカーソル計測を変えない）。`.lines` は透明で生成り紙をそのまま見せる無地のフープ。リンクは墨＋点線下線、ホバーで墨地×生成り文字のステップ反転（`.icon` は除外）。`xx202import` の行番号・インデント縦線は残し、コード番号色とアクセント色だけ `--code-number-color` / `--code-accent-color` で調和させる。
- **関連ページ**：`.related-page-list { overflow: visible }` にして硬い影が切れないようにし、カードは一覧と同じ生成り紙＋2px黒枠＋`3px 3px 0`。検索・並び替えタブは生成り紙＋黒枠＋モノ書体、`relation-label` は墨地×生成り文字に統一。
- **KASURE（旧黒帯伏せの完全差し替え）**：`html[data-crapbox-kasure="on"] .lines .line[data-crapbox-kasure="1"]::after` などに、紙色 `var(--cb-paper)` 100%と透明だけのハードストップ縦スリット（バーコード状）＋乾いたペン掠れ断片を `inset: 0; pointer-events: none; z-index: 2` で重ねる。グレー中間値は禁止。背景サイズは `calc(10% + var(--cb-kasure-amt) * 62%)` 等で、`--cb-kasure-amt`（既定 0.62）に応じてスリット幅・密度が変わる。`:hover` / `:focus-within` / `.cursor-line` と FOLDBACK 反転行では `background-image: none` にして実線へ戻す。DOM テキストノードは1文字も触らない。
- **FOLDBACK / OTT / GATE**：`html[data-crapbox-foldback="on"] .line[data-crapbox-fold="1"]:not(.line-title):not(.cursor-line)` は墨地 `var(--cb-ink)`×生成り文字へ反転＋ミント影。`html[data-crapbox-ott="on"]` では `[data-cb-depth="0"]` を補助色・詰め、`[data-cb-depth="2〜4"]` を拡大・墨黒・負の左マージンで手前へ引き寄せ、タイトルは字間 `-0.035em`。打鍵時は `.cursor-line[data-crapbox-keyflash="1"]` の inset box-shadow／背景帯だけを 130ms 点灯し、`font-size`・`letter-spacing` は揺らさない。GATE は `[data-crapbox-gated="1"] > a` を破線枠・影なし・`max-height: 40px` の極細スリットへ閉じ、ホバー／フォーカスで開く。
- **YORE**：`html[data-crapbox-yore="on"]` で `.page` / `.page-list-item` / `.navbar` に `filter: url(#crapbox-yore-filter)`（`feTurbulence baseFrequency="0.018 0.05"` ＋ `feDisplacementMap scale="9"`）。`prefers-reduced-motion` でも無効化せず、静的フィルタとして残す。
- **FLASH**：`html[data-crapbox-flash="1"] { filter: invert(1) !important }`。120ms で解除。`prefers-reduced-motion` では無効。

### TOY FX テキストFXラック（`cosense/script.js`）

- 多重起動ガード `window.__crapboxCoreToyLoaded`、外部ライブラリ依存なし、**Web Audio API 不使用（完全無音）**。`#crapbox-toy-dock` は `document.body` 直下（`left: 14px; bottom: 16px; z-index: 900`）で、`flex-direction: column-reverse` によりトグルが下、パネルが上に開く。右下の既存「日記」ボタン（`right: 10px; bottom: 20px; width/height: 50px`）と重ならない（モバイルは `gap: 30px` でパネル下端を日記ボタン上端より上へ逃がす）。
- 折りたたみ時は生成り紙＋2px黒枠＋`3px 3px 0` の1行バー（`■ TOY FX` ＋ 超小型 EF バー ＋ `HH:MM` ＋ `＋`）。展開時は幅 288px（モバイル `calc(100vw - 24px)`）・最大高さ `78dvh`・内部スクロールのクラシック窓で、墨地×生成り文字＋ミント影に反転する。
  - 上部：`FORS` 盤切替 ＋ `BYPASS`（`/api/pages/<project>?limit=100&skip=<n>` からランダム遷移する `引き返す` は上部ワイド風景ステージへ分離）。
  - 常時表示の 220×44 1-bit オシロスコープ Canvas（紙色・墨黒・ミントの3色のみ、エンベロープ実線＋トランジェント縦バー＋`EF 0.42` 表示、`image-rendering: pixelated`）。
  - 3タブ：`EF・再帰` / `AUDIO (質感)` / `MIDI (構造)`。各タブに ON 数のドット（`.cb-tab-count`）。
  - **AUDIO**：`YORE` / `KASURE` / `FOLDBACK` / `OTT` の4スイッチ（`localStorage` キーは `crapbox-core:yore` / `:kasure` / `:foldback` / `:ott`）。
  - **MIDI**：`BOUNCY`（`a.page-link` ホバーで `GET /api/pages/v2/<project>/<title>?followRename=true` をメモリキャッシュ付き取得し、2px黒枠＋硬い影＋`pointer-events: none` の跳ね付箋で冒頭3行を表示）／`ECHO`（前ページのタイトル＋冒頭1行を `sessionStorage` に最大3件残し、右上に `ECHO -1/-2/-3` の帯。クリックで戻る）／`GATE`（関連・一覧カードを破線スリットへ間引き）。
  - **EF・再帰**：ソース3択 `CARRIER` / `TYPING` / `POST-FX`、`RISE` / `FALL`、`FF / FB`＋`FB量`（`tanh` で 0..1 にソフトクリップ）、パッチ6種 `→ KASURE / YORE / FOLDBACK / OTT / BOUNCY / SELF(FALL)`。`SELF(FALL)` は `fallMs *= 1 + ef.value * 3.5` の自己再帰。約15fps（64ms）スロットリング、ドック閉＋全FX OFFで rAF 停止。
  - `MutationObserver`（childList / 子孫 / class 属性）で SPA 遷移・編集中行の変化に 110ms デバウンスで追従。`.cursor-line` になった行からは KASURE 属性を外す。入力は `keydown` / `scroll` / `mousemove` を passive 観測のみ。
  - 起動時に `<style id="crapbox-core-cursor-fix">` を `<head>` 末尾へ注入し、カーソル墨黒・ミント選択・IME 変換背景生成りを `!important` で固定。
- 検証用に `window.__crapboxCoreToy = { version: '2.0.0', jump, applyAllDom, setTab, setOpen, setFx, getState(), getEf(), getLastJump() }` を公開（デバッグ入口）。

### 導入ガイド（`cosense-install.html`）

- 44pxダークバー（`crapbox-core` / 比較ポータルへのリンク）＋マスタードの盤に、案Cのチャームプレート（インライン SVG）と2枚のクラシック窓（UserCSS 手順、任意の UserScript 手順）＋元に戻す窓を置く。
- `style.css` / `script.js` は `fetch('cosense/…')` で読み込み、クリップボードへコピー（`navigator.clipboard` → `execCommand` フォールバック）。1行の `@import` / `import` もワンクリックコピー。失敗時は GitHub の raw URL へ案内する。
- `index.html` の右上に `本家Cosense用`（モバイルは `本家`）リンクを追加。既存の `A/B/C` 切替・`legacy-usercss.html`・`themes/` はそのまま。

## 比較ポータル（`index.html`）

- 固定44pxバー `#141414`／文字 `#F2F2EE`。左 `crapbox-core`、中央に3切替ボタン（デスクトップは `A: メンテ中のモエレ沼` / `B: ケトルと雨の観測盤` / `C: 無地フープ×おもちゃ装置`、1080px以下は `A` `B` `C` に畳む）、右に `本家Cosense用`（`cosense-install.html`、モバイルは `本家`）・`単体で開く ↗`・控えめな `旧UserCSS`。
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
- `impeccable detect --json cosense/style.css cosense-install.html`：エラー0・低コントラスト0・助言0。警告は2件のみで、いずれもブリーフ指定の `Space Grotesk` に対する `overused-font`（デザイン世界の指定を優先）。硬いオフセット影は `cosense-install.html` の3窓に `data-impeccable-ignore="hard-offset-shadow"` を付けて意図を明示した。`index.html` の detect は 0 件。
- 本家 Cosense 実サイト注入（Playwright・書き込みなし）：テキストFXラック版 `verify` 121項目すべて通過。CSP 違反0・テーマ由来コンソールエラー0・ページエラー0。PC/モバイル × 一覧/記事、全タブ・全FX ON・FORS盤のすべてで横溢れ0px、最小文字12px以上。KASURE / FOLDBACK / OTT / BOUNCY / ECHO / GATE / EF再帰パッチ・SELF(FALL)・引き返す・永続化・reduced-motion を実測。`impeccable detect` はエラー0・低コントラスト0（警告は Space Grotesk の `overused-font` 2件、助言1件は KASURE スリットの意図的グラデーション）。詳細は `README.md`「実サイト注入検証」を参照。
- 2027-01-01 改修（ピン留めの文字撤去・SPA 引き返す・上部ワイド風景ステージ・選択ポップアップ修正）：PC 1440×900／モバイル 390×844 の実サイトで、`引き返す` の SPA 遷移がメイン文書ナビゲーション 0 回・`load` 再発火 0 回・rAF 監視で舞台の欠落 0 フレーム、遷移後もテーマ/FX/ドックを維持。全景ステージは一覧 1184×128（モバイル 374×96）、記事 960×76（モバイル 374×72）で横溢れ 0px。ポップアップは生成り紙×墨黒 16.46（FORS 16.72）、選択中ミント×墨黒 7.95（FORS 8.00）で 7:1 以上、モバイル横溢れ 0px。
- ローカル（`cosense-install.html`・`index.html`）：42項目すべて通過。PC 1440×900・モバイル 390×844 で横溢れ0、コピー4種（`style.css` 30,796字、`script.js` 20,800字、`@import`、`import`）が実ファイルと一致、コピー完了表示・ステータス更新・コンソールエラー0を確認（Windows クリップボードの CRLF 正規化のみ差分）。
