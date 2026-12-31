import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { buildCosense, stats, DIST_CSS, DIST_JS } from './cosense-build.mjs';

function row(label, s) {
  return `${label}: 行数 ${s.lines} / 最大行バイト ${s.maxLineBytes} / 文字数 ${s.chars} / 生バイト ${s.rawBytes} / gzip9 ${s.gzip9Bytes}`;
}

const { css, js, srcCss, srcJs } = await buildCosense();
await mkdir(dirname(DIST_CSS), { recursive: true });
await mkdir(dirname(DIST_JS), { recursive: true });
await writeFile(DIST_CSS, css, 'utf8');
await writeFile(DIST_JS, js, 'utf8');

for (const [name, before, after] of [
  ['cosense/style.css', srcCss, css],
  ['cosense/script.js', srcJs, js],
]) {
  const b = stats(before);
  const a = stats(after);
  const rawCut = ((1 - a.rawBytes / b.rawBytes) * 100).toFixed(1);
  const gzCut = ((1 - a.gzip9Bytes / b.gzip9Bytes) * 100).toFixed(1);
  console.log(`\n${name}`);
  console.log(`  可読: ${row('前', b)}`);
  console.log(`  圧縮: ${row('後', a)}`);
  console.log(`  削減: 生 ${rawCut}% / gzip9 ${gzCut}%`);
}
console.log(`\n生成: ${DIST_CSS}`);
console.log(`生成: ${DIST_JS}`);
