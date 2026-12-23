// Real-world hijack run on ad-heavy sites (site list: data/site-lists/sites-adheavy.csv, sites-adheavy-extra.csv).
// For each site, up to K visible same-site links (largest first, e.g. video thumbnails) are clicked once
// WITHOUT and once WITH TruthClick, each time in a fresh browser profile (pop-under networks usually
// fire once per visitor, so a reused profile would hide them). After each click every tab is classified:
//   intended  - the page of the link the user clicked (same site, same path or a deeper path)
//   unwanted  - a page on another site/organisation (pop-up, pop-under or redirect the user did not ask for)
// The extension is injected into every frame at document start (the same MAIN-world code the extension runs;
// branded Chrome 137+ ignores --load-extension). Downloads are refused, dialogs dismissed, no logins.
// Usage: node eval/adsites.mjs [--list data/site-lists/sites-adheavy.csv] [--n 50] [--k 3] [--out results/3-real-websites/raw/adsites-s73-adheavy.json]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const N = Number(args.n || 50), K = Number(args.k || 3);
const LIST = path.resolve(args.list || path.join(ROOT, 'data', 'site-lists', 'sites-adheavy.csv'));
const OUT = path.resolve(args.out || path.join(ROOT, 'results', '3-real-websites', 'raw', 'adsites-s73-adheavy.json'));
const CONFIG = path.resolve(args.config || path.join(ROOT, 'results', '1-weights-and-gates', 'config.json'));
const CHROME = process.env.CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const cfg = { ...JSON.parse(fs.readFileSync(CONFIG, 'utf8')), mode: 'enforce' };
const HOOK = `self.__CIG_CFG = ${JSON.stringify(cfg)};\n` + fs.readFileSync(path.join(ROOT, 'extension', 'hook.js'), 'utf8');

// same registrable-site / organisation rule as the extension (short suffix list + organisation groups)
const MULTI = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.jp', 'ne.jp', 'com.br', 'com.cn', 'com.hk', 'co.in', 'co.kr', 'com.my', 'com.sg', 'co.nz', 'com.tr', 'com.mx', 'co.za', 'com.tw', 'co.id', 'com.ar', 'com.vn', 'com.ph', 'com.pk', 'com.sa', 'edu.my', 'gov.my']);
const siteOfHost = (h) => { const p = h.toLowerCase().split('.'); if (p.length <= 2) return h.toLowerCase(); const l2 = p.slice(-2).join('.'); return MULTI.has(l2) ? p.slice(-3).join('.') : l2; };
const siteOf = (u) => { try { return siteOfHost(new URL(u).hostname); } catch (_) { return ''; } };
const pathOf = (u) => { try { return new URL(u).pathname.replace(/\/$/, '') || '/'; } catch (_) { return ''; } };

function classify(u, link, homeSite) {
  if (!u || /^(about:|chrome-error:|data:|blob:)/.test(u)) return 'blank';
  const s = siteOf(u);
  if (s === siteOf(link) && (pathOf(u) === pathOf(link) || (pathOf(link) !== '/' && pathOf(u).startsWith(pathOf(link))))) return 'intended';
  if (s === homeSite || s === siteOf(link)) return 'same-site-other';
  return 'unwanted';
}

async function newCtx(browser, ua, withCig) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: ua, locale: 'en-US', acceptDownloads: false, permissions: [] });
  if (withCig) await ctx.addInitScript({ content: HOOK });
  ctx.on('page', (p) => p.on('dialog', (d) => d.dismiss().catch(() => {})));
  return ctx;
}

async function openHome(ctx, url, logs) {
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  if (logs) page.on('console', (m) => { const t = m.text(); if (t.startsWith('[CIG] ')) { try { logs.push(JSON.parse(t.slice(6))); } catch (_) {} } });
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await sleep(3500);
  return { page, status: resp ? resp.status() : 0 };
}

// visible same-site links, largest first (thumbnails / main content), whether or not something covers them
async function pickTargets(page, k) {
  return page.evaluate((k) => {
    const host = location.hostname.split('.').slice(-2).join('.');
    const seen = new Set(), c = [];
    for (const a of document.querySelectorAll('a[href]')) {
      const raw = a.getAttribute('href');
      if (!raw || raw.startsWith('#') || /^(javascript|mailto|tel):/i.test(raw)) continue;
      let u; try { u = new URL(a.href); } catch (_) { continue; }
      if (!/^https?:$/.test(u.protocol) || !u.hostname.endsWith(host)) continue;
      if (u.href.split('#')[0] === location.href.split('#')[0] || u.pathname === '/' ) continue;
      if (/login|signin|sign-in|signup|register|logout|account|download|\.pdf|\.zip|\.apk|\.exe/i.test(u.href)) continue;
      const r = a.getBoundingClientRect();
      if (r.width < 30 || r.height < 15 || r.top < 60 || r.bottom > innerHeight - 10 || r.left < 0 || r.right > innerWidth) continue;
      if (seen.has(u.href)) continue;
      seen.add(u.href);
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      c.push({ raw, href: u.href, area: r.width * r.height, covered: !(top && (top === a || a.contains(top))), text: (a.innerText || a.getAttribute('aria-label') || a.title || '').trim().slice(0, 40) });
    }
    return c.sort((x, y) => y.area - x.area).slice(0, k);
  }, k);
}

async function trial(browser, ua, home, homeSite, link, withCig) {
  const ctx = await newCtx(browser, ua, withCig);
  const logs = [];
  const out = { clicked: false };
  try {
    const { page } = await openHome(ctx, home, withCig ? logs : null);
    const loc = page.locator(`a[href="${link.raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`).first();
    const box = await loc.boundingBox({ timeout: 4000 }).catch(() => null);
    if (box && box.y >= 0 && box.y + box.height <= 800) {
      await page.mouse.move(box.x + box.width / 2 - 3, box.y + box.height / 2);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      out.clicked = true;
      await sleep(6000);
    }
    const toast = await page.evaluate(() => { const h = document.querySelector('cig-toast'); return h ? [...h.shadowRoot.children].map((b) => b.innerText.split('\n')[0]) : []; }).catch(() => []);
    const tabs = ctx.pages().map((p, i) => ({ url: p.url(), main: i === 0 }));
    tabs.forEach((t) => { t.kind = classify(t.url, link.href, homeSite); });
    Object.assign(out, {
      tabs, toast,
      unwanted: tabs.filter((t) => t.kind === 'unwanted').length,
      reached: tabs.some((t) => t.kind === 'intended'),
      cig: logs.filter((e) => ['H', 'E', 'V'].includes(e.module) && e.decision !== 'allow')
        .map((e) => ({ module: e.module, src: e.src, score: e.score, decision: e.decision, features: e.features, target: e.target || e.current || e.element, initiator: e.initiator || e.writer })),
      costs: logs.filter((e) => e.module === 'perf').map((e) => e.cost_ms),
    });
  } catch (e) {
    out.error = String(e.message || e).slice(0, 160);
  } finally {
    await ctx.close().catch(() => {});
  }
  return out;
}

async function main() {
  const rows = fs.readFileSync(LIST, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const [rank, domain, hits] = l.split(','); return { rank: Number(rank), domain, popNetworks: (hits || '').split(' ').filter(Boolean) }; });
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--no-default-browser-check', '--lang=en-US'] });
  const ua = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browser.version()} Safari/537.36`;
  // --resume: keep the sites already in OUT and continue after them
  const sites = 'resume' in args && fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).sites : [];
  const unusable = 'resume' in args && fs.existsSync(OUT) ? (JSON.parse(fs.readFileSync(OUT, 'utf8')).unusable || []) : [];
  const done = new Set([...sites, ...unusable].map((x) => x.domain));
  const write = () => fs.writeFileSync(OUT, JSON.stringify({ tranco_list: '382KL', version: 'v3', chrome: browser.version(), date: new Date().toISOString(), selection: fs.readFileSync(LIST, 'utf8').split('\n')[0], k: K, group: args.group || null, sites, unusable }, null, 1));
  // retry: antivirus scanning can lock the file for a moment (EBUSY / UNKNOWN on Windows)
  const save = () => { for (let i = 0; ; i++) { try { return write(); } catch (e) { if (i >= 9) throw e; const t = Date.now() + 1000; while (Date.now() < t); } } };
  for (const r of rows) {
    if (sites.length >= N) break;
    if (done.has(r.domain)) continue;
    const rec = { ...r, ok: false };
    try {
      const probe = await newCtx(browser, ua, false);
      let home, links = [];
      try {
        const { page, status } = await openHome(probe, `https://${r.domain}/`);
        if (status >= 400 || status === 0) throw new Error('status ' + status);
        home = page.url();
        links = await pickTargets(page, K);
      } finally { await probe.close().catch(() => {}); }
      if (!links.length) { process.stdout.write(`skip ${r.rank} ${r.domain} (no visible same-site links)\n`); continue; }
      const homeSite = siteOf(home);
      const clicks = [];
      for (const link of links) {
        const none = await trial(browser, ua, home, homeSite, link, false);
        const cig = await trial(browser, ua, home, homeSite, link, true);
        clicks.push({ link, none, cig });
      }
      Object.assign(rec, { ok: true, home, clicks });
      // a site counts only when at least one link was clicked in BOTH runs (otherwise there is nothing to compare,
      // e.g. an age gate or consent layer moved the link between visits); others are kept in "unusable"
      if (!clicks.some((c) => c.none.clicked && c.cig.clicked)) { unusable.push(rec); process.stdout.write(`unusable ${r.rank} ${r.domain} (no link clicked in both runs)\n`); save(); continue; }
      sites.push(rec);
      const s = (m) => clicks.map((c) => `${c[m].unwanted}${c[m].reached ? 'R' : '-'}`).join(' ');
      process.stdout.write(`site ${sites.length}/${N} ${r.rank} ${r.domain} none[${s('none')}] cig[${s('cig')}] decisions=${clicks.reduce((n, c) => n + (c.cig.cig || []).length, 0)}\n`);
    } catch (e) {
      process.stdout.write(`skip ${r.rank} ${r.domain} (${String(e.message || e).slice(0, 80)})\n`);
    }
    save();
  }
  save();
  await browser.close();
  console.log('wrote', OUT, sites.length, 'sites');
}
main().catch((e) => { console.error(e); process.exit(1); });
