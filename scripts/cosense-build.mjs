import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';
import { tokenizer } from 'acorn';
import { minify } from 'oxc-minify';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SRC_CSS = join(ROOT, 'cosense', 'style.css');
export const SRC_JS = join(ROOT, 'cosense', 'script.js');
export const DIST_CSS = join(ROOT, 'cosense', 'dist', 'style.min.css');
export const DIST_JS = join(ROOT, 'cosense', 'dist', 'script.min.js');

export const MAX_LINE_BYTES = 3500;
export const TARGET_LINE_BYTES = 1900;

export const byteLen = (s) => Buffer.byteLength(s, 'utf8');
export const byteLenSafe = byteLen;

export function gzip9Size(text) {
  return gzipSync(Buffer.from(text, 'utf8'), { level: 9 }).length;
}

export function stats(text) {
  const lines = text.split('\n');
  if (text.endsWith('\n')) lines.pop();
  const lineBytes = lines.map(byteLen);
  return {
    lines: lines.length,
    maxLineBytes: lineBytes.length ? Math.max(...lineBytes) : 0,
    chars: [...text].length,
    rawBytes: byteLen(text),
    gzip9Bytes: gzip9Size(text),
  };
}

// CSS を文字列・エスケープ・括弧ネストを理解したうえで安全な境界だけで折り返す。
// 境界候補は paren 深さ 0 かつ文字列外の `;` と `}` の直後。1トークンが上限を超えたら失敗する。
export function wrapCss(code) {
  const segments = [];
  let start = 0;
  let quote = null;
  let escaped = false;
  let paren = 0;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(') {
      paren++;
    } else if (ch === ')') {
      if (paren > 0) paren--;
    } else if (paren === 0 && (ch === ';' || ch === '}')) {
      segments.push(code.slice(start, i + 1));
      start = i + 1;
    }
  }
  if (start < code.length) segments.push(code.slice(start));

  for (const seg of segments) {
    if (byteLen(seg) > MAX_LINE_BYTES) {
      throw new Error(`CSS の安全境界間が ${byteLen(seg)} バイトで上限 ${MAX_LINE_BYTES} を超えています: ${seg.slice(0, 80)}...`);
    }
  }

  const lines = [];
  let line = '';
  for (const seg of segments) {
    if (line && byteLen(line) + byteLen(seg) > TARGET_LINE_BYTES) {
      lines.push(line);
      line = '';
    }
    line += seg;
  }
  if (line) lines.push(line);
  return lines.join('\n') + '\n';
}

export const JS_WRAP_TARGET = 3400;

// JS をトークン境界（`;` / `}` の直後）だけで安全に折り返す。
export function wrapJs(code, target = JS_WRAP_TARGET) {
  const boundaries = [];
  for (const tok of tokenizer(code, { ecmaVersion: 2022 })) {
    const ch = code[tok.end - 1];
    if (ch === ';' || ch === '}') boundaries.push(tok.end);
  }
  const lines = [];
  let start = 0;
  let last = 0;
  for (const b of boundaries) {
    if (last > start && byteLen(code.slice(start, b)) > target) {
      lines.push(code.slice(start, last));
      start = last;
    }
    last = b;
  }
  if (start < code.length) lines.push(code.slice(start));
  for (const line of lines) {
    if (byteLen(line) > MAX_LINE_BYTES) throw new Error(`JS の行が ${byteLen(line)} バイトで上限 ${MAX_LINE_BYTES} を超えています`);
  }
  return lines.join('\n') + '\n';
}

export async function buildCosense() {
  const srcCss = await readFile(SRC_CSS, 'utf8');
  const srcJs = await readFile(SRC_JS, 'utf8');

  const cssMin = await transform(srcCss, {
    loader: 'css',
    minify: true,
    target: ['chrome120', 'safari17', 'firefox120'],
    legalComments: 'none',
  });
  if (!cssMin.code.startsWith('@import')) {
    throw new Error('minify 後の CSS が @import で始まっていません');
  }
  const wrapSource = cssMin.code.replace(/\n+$/, '');
  const css = wrapCss(wrapSource);

  const jsMin = await minify('script.js', srcJs, {});
  if (jsMin.errors && jsMin.errors.length) {
    throw new Error('JS の minify に失敗: ' + jsMin.errors[0].message);
  }
  if (!jsMin.code) throw new Error('JS の minify 結果が空です');
  if (/sourceMappingURL/.test(jsMin.code)) throw new Error('sourceMappingURL が残っています');
  const preamble = '/* generated from cosense/script.js — do not edit */\n';
  const js = preamble + wrapJs(jsMin.code.replace(/\n*$/, ''));
  return { css, js, srcCss, srcJs };
}
