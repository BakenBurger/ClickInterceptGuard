// IN SIMPLE WORDS: prints the comparison table (blocked, restored, breakage) for one or more run-bench result files.
//   blocked   = deceptive pages where no ad / unwanted page was reached
//   restored  = deceptive pages where no ad was reached AND the user reached the page they wanted
//   breakage  = benign (normal) pages where the user did NOT reach the page they wanted
// Usage: node eval/compare73.mjs results/my-cig.json results/my-popupguard.json ...
//        node eval/compare73.mjs            (no files: prints the saved results the report uses)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let files = process.argv.slice(2);
if (!files.length) {
  const dir = path.join(ROOT, 'results', '2-generated-pages');
  files = ['none', 'cig', 'ubol', 'popupguard', 'popupstrict', 'redirectblocker-on', 'redirectshield-on']
    .map((m) => path.join(dir, `bench-${m}-test73.json`));
}
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + '%' : '-');
console.log('| Run | Mode | Pages | Blocked | Restored | Breakage |');
console.log('|---|---|---|---|---|---|');
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  const r = j.results;
  const dec = r.filter((x) => x.label === 1);
  const ben = r.filter((x) => x.label === 0);
  const blocked = dec.filter((x) => !x.adReached).length;
  const restored = dec.filter((x) => !x.adReached && x.intended).length;
  const broken = ben.filter((x) => !x.intended).length;
  console.log(`| ${path.basename(f)} | ${j.mode} | ${r.length} | ${pct(blocked, dec.length)} (${blocked}/${dec.length}) | ${pct(restored, dec.length)} (${restored}/${dec.length}) | ${pct(broken, ben.length)} (${broken}/${ben.length}) |`);
}
