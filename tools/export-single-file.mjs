#!/usr/bin/env node
// Builds Therapion-app.html: the production build in app/dist inlined into ONE
// self-contained, double-clickable HTML file (CSS, JS and the emblem PNG inlined;
// zero external asset refs — it still talks to the live Supabase backend).
//
// Usage (from the repo root):
//   npm run build --prefix app
//   node tools/export-single-file.mjs            # writes ./Therapion-app.html
//   node tools/export-single-file.mjs --out x.html
//
// Blobs are spliced with indexOf + slice, never String.prototype.replace with a
// string argument: minified JS contains `$'` / `$\`` sequences that replace()
// expands into copies of the surrounding document (once produced a 3.7 MB file).

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'app', 'dist');
const outArg = process.argv.indexOf('--out');
const outPath = outArg > -1 ? process.argv[outArg + 1] : join(root, 'Therapion-app.html');

const read = (p) => readFileSync(p, 'utf8');
const dataUri = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;

function splice(haystack, needle, replacement, label) {
  const i = haystack.indexOf(needle);
  if (i < 0) throw new Error(`export: could not find ${label} (${needle.slice(0, 60)}…)`);
  if (haystack.indexOf(needle, i + needle.length) > -1) throw new Error(`export: ${label} occurs more than once`);
  return haystack.slice(0, i) + replacement + haystack.slice(i + needle.length);
}

function tagFor(html, re, label) {
  const m = html.match(re);
  if (!m) throw new Error(`export: no ${label} tag in dist/index.html — did the build run?`);
  return m;
}

let html = read(join(dist, 'index.html'));
const assets = readdirSync(join(dist, 'assets'));

// 1. favicon → data URI (public/therapion-emblem.png is copied to dist root)
html = splice(html, 'href="/therapion-emblem.png"', `href="${dataUri(join(dist, 'therapion-emblem.png'))}"`, 'favicon');

// 2. JS bundle → inline module script; the in-app emblem path inside it → data URI
const [jsTag, jsSrc] = tagFor(html, /<script type="module" crossorigin src="([^"]+)"><\/script>/, 'module script');
let js = read(join(dist, jsSrc.replace(/^\//, '')));
for (const png of assets.filter((a) => a.endsWith('.png'))) {
  js = js.split(`/assets/${png}`).join(dataUri(join(dist, 'assets', png))); // split/join: no $-pattern expansion
}
html = splice(html, jsTag, `<script type="module">${js}</script>`, 'module script');

// 3. stylesheet → inline <style>
const [cssTag, cssHref] = tagFor(html, /<link rel="stylesheet" crossorigin href="([^"]+)">/, 'stylesheet');
html = splice(html, cssTag, `<style>${read(join(dist, cssHref.replace(/^\//, '')))}</style>`, 'stylesheet');

if (html.includes('/assets/')) throw new Error('export: an /assets/ reference is still left in the output');
writeFileSync(outPath, html);
console.log(`export: wrote ${outPath} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB, 0 external asset refs)`);
