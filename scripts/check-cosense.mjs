import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { transform } from 'esbuild';
import { buildCosense, byteLenSafe, MAX_LINE_BYTES, DIST_CSS, DIST_JS } from './cosense-build.mjs';

const failures = [];
const fail = (msg) => failures.push(msg);

function lineInfo(text) {
  const lines = text.split('\n');
  if (text.endsWith('\n')) lines.pop();
  return lines;
}

function checkCommon(name, text) {
  if (text.includes('\r')) fail(`${name}: 改行コードに CR が含まれています`);
  if (!text.endsWith('\n')) fail(`${name}: 末尾が LF で終わっていません`);
  if (/sourceMappingURL/.test(text)) fail(`${name}: sourceMappingURL が残っています`);
  const lines = lineInfo(text);
  let max = 0;
  let over = 0;
  for (const line of lines) {
    const n = byteLenSafe(line);
    if (n > max) max = n;
    if (n > MAX_LINE_BYTES) over++;
  }
  if (over > 0) fail(`${name}: ${MAX_LINE_BYTES} バイト超の行が ${over} 件あります`);
  return { lines: lines.length, max };
}

const { css, js } = await buildCosense();
let distCss = null;
let distJs = null;
try {
  distCss = await readFile(DIST_CSS, 'utf8');
} catch {
  fail('cosense/dist/style.min.css が存在しません（npm run build:cosense を実行してください）');
}
try {
  distJs = await readFile(DIST_JS, 'utf8');
} catch {
  fail('cosense/dist/script.min.js が存在しません（npm run build:cosense を実行してください）');
}

if (distCss !== null) {
  if (distCss !== css) fail('cosense/dist/style.min.css が再生成結果と一致しません（ビルド忘れ）');
  const info = checkCommon('style.min.css', distCss);
  if (!distCss.startsWith('@import')) fail('style.min.css: 先頭が @import ではありません');
  if (!/^@import[^]*?;\n/.test(distCss)) fail('style.min.css: 先頭の @import が1行目にありません');
  try {
    await transform(distCss, { loader: 'css', minify: false, target: ['chrome120', 'safari17', 'firefox120'] });
  } catch (e) {
    fail(`style.min.css: CSS パースに失敗: ${e.message}`);
  }
  console.log(`OK style.min.css: 行数 ${info.lines} / 最大行 ${info.max} バイト / @import 先頭 / CSS パース成功 / LF`);
}

if (distJs !== null) {
  if (distJs !== js) fail('cosense/dist/script.min.js が再生成結果と一致しません（ビルド忘れ）');
  const info = checkCommon('script.min.js', distJs);
  const res = spawnSync(process.execPath, ['--check', DIST_JS], { encoding: 'utf8' });
  if (res.status !== 0) fail(`script.min.js: ESM 構文チェック失敗: ${(res.stderr || '').trim()}`);
  console.log(`OK script.min.js: 行数 ${info.lines} / 最大行 ${info.max} バイト / ESM 構文エラー 0 / LF`);
}

if (failures.length) {
  console.error('\ncheck:cosense 失敗:');
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
console.log('\ncheck:cosense 成功: 再生成と dist がバイト一致（CSS / JS）');
