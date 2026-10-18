#!/usr/bin/env node
/**
 * 1017 · 掀翻底牌 — single-file packer
 *
 * Usage:
 *   node build.js                 -> dist/deepseek-1017.html
 *   node build.js --out=foo.html  -> custom output path
 *
 * It inlines fonts.css, styles.css and app.js into index.html. The result is
 * a standalone HTML file with zero local dependencies (fonts are already
 * base64-encoded in fonts.css). No npm dependencies required.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const SRC_HTML = path.join(ROOT, 'index.html');
const FONTS_CSS = path.join(ROOT, 'fonts.css');
const STYLES_CSS = path.join(ROOT, 'styles.css');
const APP_JS = path.join(ROOT, 'app.js');

const args = process.argv.slice(2);
const outArg = args.find(a => a.startsWith('--out='));
const OUT = path.resolve(ROOT, outArg ? outArg.slice('--out='.length) : 'dist/deepseek-1017.html');

function read(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`Missing source file: ${path.relative(ROOT, file)}`);
  }
  return fs.readFileSync(file, 'utf8');
}

function escapeInline(code, tag) {
  // A literal </script> or </style> inside inline content would close the tag.
  return code.replace(new RegExp(`</${tag}`, 'gi'), `<\\/${tag}`);
}

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

try {
  const html = read(SRC_HTML);
  const fontsCss = read(FONTS_CSS);
  const stylesCss = read(STYLES_CSS);
  const appJs = read(APP_JS);

  const fontsLink = '<link rel="stylesheet" href="fonts.css">';
  const stylesLink = '<link rel="stylesheet" href="styles.css">';
  const scriptTag = '<script src="app.js"></script>';

  for (const [needle, label] of [[fontsLink, 'fonts.css link'], [stylesLink, 'styles.css link'], [scriptTag, 'app.js script']]) {
    if (!html.includes(needle)) fail(`Could not find ${label} in index.html. The source layout may have changed.`);
  }

  const inlinedCss = [
    '/* ===== fonts.css · SIL OFL fonts, base64-embedded ===== */',
    escapeInline(fontsCss, 'style'),
    '/* ===== styles.css ===== */',
    escapeInline(stylesCss, 'style'),
  ].join('\n\n');

  const styleBlock = `<style>\n${inlinedCss}\n</style>`;
  const scriptBlock = `<script>\n${escapeInline(appJs, 'script')}\n</script>`;

  // NOTE: use replacement *functions* here. Replacement strings treat `$`
  // specially (e.g. `$$` -> `$`), and app.js contains `const $$ = ...`.
  let out = html
    .replace(fontsLink + '\n' + stylesLink, () => styleBlock)
    .replace(scriptTag, () => scriptBlock);

  if (out === html) fail('Inlining produced no changes — check source markers.');

  const builtAt = new Date().toISOString();
  const banner = `<!--
  1017 · 掀翻底牌 — single-file build
  This HTML is fully self-contained. Fonts, CSS and JS are inlined.
  Generated from index.html + fonts.css + styles.css + app.js
  Built at ${builtAt}
  Non-official, non-commercial visual review of DeepSeek V4.1-Flash-1017.
-->\n`;
  out = out.replace(/<!doctype html>/i, match => `${match}\n${banner}`);

  // Fail loudly if any local asset reference survived.
  const localRefs = [];
  const refRe = /(?:src|href)="([^"]+)"/g;
  let match;
  while ((match = refRe.exec(out))) {
    const ref = match[1];
    if (!/^(?:https?:|#|data:)/.test(ref)) localRefs.push(ref);
  }
  if (localRefs.length) fail(`Local references survived the build: ${[...new Set(localRefs)].join(', ')}`);

  const outputBytes = Buffer.byteLength(out, 'utf8');
  const hash = crypto.createHash('sha256').update(out).digest('hex');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, out, 'utf8');

  console.log('\n✔ single-file build complete');
  console.log(`  output   ${path.relative(ROOT, OUT)}`);
  console.log(`  size     ${(outputBytes / 1024 / 1024).toFixed(2)} MiB (${outputBytes.toLocaleString('en-US')} bytes)`);
  console.log(`  sha256   ${hash}`);
  console.log('  local references: 0');
  console.log('\n  Open the output by double-clicking it; it works offline.\n');
} catch (error) {
  fail(error.message);
}
