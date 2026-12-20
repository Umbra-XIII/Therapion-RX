// One-off: pull unique base64 PNGs out of the minified prototype into real asset files,
// so the React app references clean files instead of inlining megabytes of base64.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const html = readFileSync('Therapion.html', 'utf8');
const re = /data:image\/png;base64,([A-Za-z0-9+/=]+)/g;
const seen = new Map();
let m;
while ((m = re.exec(html))) {
  const b64 = m[1];
  seen.set(b64, (seen.get(b64) || 0) + 1);
}

mkdirSync('app/src/assets', { recursive: true });
const summary = [];
let idx = 0;
for (const [b64, count] of seen) {
  const buf = Buffer.from(b64, 'base64');
  const name = `prototype-png-${idx}.png`;
  writeFileSync(`app/src/assets/${name}`, buf);
  summary.push({ name, bytes: buf.length, occurrences: count });
  idx++;
}
console.log(JSON.stringify(summary, null, 2));
