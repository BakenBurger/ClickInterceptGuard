// Picks "ad-heavy" real sites for the real-world hijack run (RQ1 on real sites).
// Selection rule: walk the Tranco list in rank order, fetch each home page as plain HTML (no JavaScript is run),
// and keep the site if the HTML references a pop-up / pop-under ad network: a domain with an unconditional
// ||domain^$popup rule (no domain= restriction) in EasyList's two pop-up ad-server sections
// (easylist_adservers_popup.txt, adult_adservers_popup.txt). doubleclick.net (Google Ads) and html-load.com
// (ad recovery) are excluded: they are general ad servers present on most news sites, not pop-up networks.
// The sites themselves are never opened in a browser here.
// Usage: node eval/pick-adsites.mjs [--want 120] [--start 1] [--maxrank 200000] [--conc 40] [--out data/adsites-candidates.csv] [--append]
// --start/--append resume an interrupted screening (e.g. after a firewall blocked node.exe) and add to the existing file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const WANT = Number(args.want || 120), MAXRANK = Number(args.maxrank || 200000), CONC = Number(args.conc || 40), START = Number(args.start || 1);
const APPEND = 'append' in args;
const OUT = path.resolve(args.out || path.join(ROOT, 'data', 'adsites-candidates.csv'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

// EasyList pop-up domains
const easy = fs.readFileSync(path.join(ROOT, 'data', 'easylist.txt'), 'utf8');
const version = (easy.match(/^! Version: (\S+)/m) || [])[1];
const EXCLUDE = new Set(['doubleclick.net', 'html-load.com']);
const POP = new Set();
let section = '';
for (const line of easy.split('\n')) {
  if (line.startsWith('! *** easylist:')) { section = line; continue; }
  if (!/adservers_popup\.txt/.test(section)) continue;
  const m = line.trim().match(/^\|\|([a-z0-9.-]+)\^\$(.*)$/i);
  if (m && /(^|,)popup(,|$)/.test(m[2]) && !/domain=/.test(m[2]) && !EXCLUDE.has(m[1].toLowerCase())) POP.add(m[1].toLowerCase());
}
const popDomainOf = (host) => {
  const p = host.split('.');
  for (let i = 0; i < p.length - 1; i++) { const d = p.slice(i).join('.'); if (POP.has(d)) return d; }
  return null;
};

const lines = fs.readFileSync(path.join(ROOT, 'data', 'top-1m.csv'), 'utf8').split('\n').slice(START - 1, MAXRANK);
const prev = APPEND && fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').split('\n').filter((l) => l.trim()) : [];
const found = [];
const prevHits = prev.filter((l) => !l.startsWith('#')).length;
let next = 0, checked = 0, fetched = 0;

async function check(rank, domain) {
  if (popDomainOf(domain)) return; // an ad network's own domain, not a publisher site
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`https://${domain}/`, { headers: { 'user-agent': UA, accept: 'text/html' }, redirect: 'follow', signal: ctl.signal });
    if (!r.ok || !/html/i.test(r.headers.get('content-type') || '')) return;
    const html = (await r.text()).slice(0, 2_000_000);
    fetched++;
    const hits = new Set();
    for (const m of html.matchAll(/(?:https?:)?\/\/([a-z0-9][a-z0-9.-]*\.[a-z]{2,})/gi)) { const d = popDomainOf(m[1].toLowerCase()); if (d) hits.add(d); }
    for (const m of html.matchAll(/["'`]([a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.[a-z]{2,})["'`]/gi)) { const d = popDomainOf(m[1].toLowerCase()); if (d) hits.add(d); }
    if (hits.size) {
      found.push({ rank, domain, hits: [...hits] });
      process.stdout.write(`hit ${rank} ${domain} -> ${[...hits].join(' ')}\n`);
    }
  } catch (_) {
    // unreachable, timeout, TLS error: skip
  } finally { clearTimeout(timer); }
}

async function worker() {
  while (prevHits + found.length < WANT && next < lines.length) {
    const i = next++;
    const [rank, domain] = (lines[i] || '').trim().split(',');
    if (!domain) continue;
    await check(Number(rank), domain);
    if (++checked % 500 === 0) process.stdout.write(`... checked ${checked} (rank ${rank}), html ${fetched}, hits ${found.length}\n`);
  }
}
await Promise.all(Array.from({ length: CONC }, worker));
found.sort((a, b) => a.rank - b.rank);
const header = `# EasyList ${version}; ${POP.size} pop-up domains; Tranco 382KL ranks ${START}-${START + next - 1}; checked ${checked}, html fetched ${fetched}`;
fs.writeFileSync(OUT, [...prev.filter((l) => l.startsWith('#')), header, ...prev.filter((l) => !l.startsWith('#')),
  ...found.map((f) => `${f.rank},${f.domain},${f.hits.join(' ')}`)].join('\n') + '\n');
console.log(`wrote ${OUT}: ${found.length} candidates from ${checked} sites checked (EasyList ${version}, ${POP.size} pop-up domains)`);
