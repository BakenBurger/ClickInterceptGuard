// Legitimate-site evaluation on Tranco top sites (RQ2: false positives, breakage, overhead).
// For each site: load the home page without and with the extension, measure load time and JS heap,
// then click up to K visible same-site links in both browsers and compare where each click ends up.
// Usage: node eval/realsites.mjs --n 60 --k 3 [--start 1] [--config results/1-weights-and-gates/config.json] [--inject] [--version v3]
// --inject: inject config + extension/hook.js into every frame at document start instead of --load-extension
// (branded Chrome 137+ ignores --load-extension; the injected code is the same MAIN-world hook the extension runs).
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extensionsFor } from './run-bench.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const N = Number(args.n || 60), K = Number(args.k || 3), START = Number(args.start || 1), MAXRANK = Number(args.maxrank || 300);
const CONFIG = path.resolve(args.config || path.join(ROOT, 'results', '1-weights-and-gates', 'config.json'));
const VERSION = args.version || (JSON.parse(fs.readFileSync(CONFIG, 'utf8')).eGate ? 'v2' : 'v1');
const INJECT = 'inject' in args;
// --skip file.csv: domains (2nd column) to leave out, e.g. the ad-heavy sample, so the two samples do not overlap
const SKIP = new Set(args.skip ? fs.readFileSync(path.resolve(args.skip), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(',')[1]) : []);
const OUT = args.out || path.join(ROOT, 'results', 'realsites.json');
const CHROME = process.env.CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, '')).toLowerCase(); } catch (_) { return u; } };

async function launch(mode) {
  const exts = INJECT ? [] : extensionsFor(mode, CONFIG);
  const a = ['--no-first-run', '--no-default-browser-check', '--lang=en-US'];
  if (exts.length) a.push(`--disable-extensions-except=${exts.join(',')}`, `--load-extension=${exts.join(',')}`);
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'cig-real-')), {
    executablePath: CHROME, headless: true, args: a, viewport: { width: 1280, height: 800 }, locale: 'en-US',
    ignoreDefaultArgs: ['--disable-extensions', '--disable-component-extensions-with-background-pages'],
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
  });
  if (INJECT && mode === 'cig') {
    const cfg = { ...JSON.parse(fs.readFileSync(CONFIG, 'utf8')), mode: 'enforce' };
    await ctx.addInitScript({ content: `self.__CIG_CFG = ${JSON.stringify(cfg)};\n` + fs.readFileSync(path.join(ROOT, 'extension', 'hook.js'), 'utf8') });
  }
  await sleep(exts.length ? 2000 : 300);
  return ctx;
}

async function openPage(ctx, url, cig) {
  const page = await ctx.newPage();
  page.on('console', (m) => { const t = m.text(); if (t.startsWith('[CIG] ')) { try { cig.push(JSON.parse(t.slice(6))); } catch (_) {} } });
  const resp = await page.goto(url, { waitUntil: 'load', timeout: 25000 });
  await sleep(2500);
  return { page, status: resp ? resp.status() : 0 };
}

async function loadMetrics(page) {
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return n ? { load: n.loadEventEnd - n.startTime, dcl: n.domContentLoadedEventEnd - n.startTime } : null; });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  await cdp.detach().catch(() => {});
  return { ...nav, heapMB: m.JSHeapUsedSize / 1048576, scriptSec: m.ScriptDuration, taskSec: m.TaskDuration };
}

async function pickLinks(page, k) {
  return page.evaluate((k) => {
    const site = location.hostname.split('.').slice(-2).join('.');
    const seen = new Set(), out = [];
    for (const a of document.querySelectorAll('a[href]')) {
      const raw = a.getAttribute('href');
      if (!raw || raw.startsWith('#') || /^(javascript|mailto|tel):/i.test(raw)) continue;
      let u; try { u = new URL(a.href); } catch (_) { continue; }
      if (!/^https?:$/.test(u.protocol) || !u.hostname.endsWith(site) || u.href.split('#')[0] === location.href.split('#')[0]) continue;
      if (/login|signin|sign-in|logout|account|download|\.pdf|\.zip/i.test(u.href)) continue;
      const r = a.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const topEl = document.elementFromPoint(cx, cy);
      if (!topEl || !(a === topEl || a.contains(topEl))) continue;
      if (seen.has(u.href)) continue;
      seen.add(u.href);
      out.push({ raw, href: u.href, text: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 40) });
      if (out.length >= k) break;
    }
    return out;
  }, k);
}

async function clickLink(ctx, home, link) {
  const cig = [];
  const { page } = await openPage(ctx, home, cig);
  const popups = [];
  const onPage = (p) => popups.push(p);
  ctx.on('page', onPage);
  let clickedOk = false;
  try {
    const loc = page.locator(`a[href="${link.raw.replace(/"/g, '\\"')}"]`).first();
    const box = await loc.boundingBox({ timeout: 4000 });
    if (box && box.y >= 0 && box.y + box.height <= 800) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      clickedOk = true;
      await sleep(3500);
    }
  } catch (_) {}
  ctx.off('page', onPage);
  const finals = [page.url(), ...popups.map((p) => p.url())];
  for (const p of ctx.pages()) await p.close().catch(() => {});
  return { clickedOk, finals, cig: cig.filter((e) => ['H', 'E', 'V'].includes(e.module)), costs: cig.filter((e) => e.module === 'perf').map((e) => e.cost_ms) };
}

async function main() {
  const lines = args.domains ? fs.readFileSync(path.resolve(args.domains), 'utf8').split('\n')
    : fs.readFileSync(path.join(ROOT, 'data', 'top-1m.csv'), 'utf8').split('\n').slice(START - 1, MAXRANK);
  const none = await launch('none');
  const cig = await launch('cig');
  const sites = [];
  for (const line of lines) {
    if (sites.length >= N) break;
    const [rank, domain] = line.trim().split(',');
    if (!domain || SKIP.has(domain)) continue;
    const rec = { rank: Number(rank), domain, ok: false };
    try {
      const home = `https://${domain}/`;
      const c0 = [];
      const r0 = await openPage(none, home, c0).catch((e) => ({ err: e }));
      if (r0.err || r0.status >= 400 || r0.status === 0) { await Promise.all(none.pages().map((p) => p.close().catch(() => {}))); rec.skip = 'no page'; process.stdout.write(`skip ${rank} ${domain}\n`); continue; }
      const finalHome = r0.page.url();
      const links = await pickLinks(r0.page, K);
      const mNone = [await loadMetrics(r0.page)];
      for (const p of none.pages()) await p.close().catch(() => {});
      if (links.length === 0) { rec.skip = 'no clickable same-site link'; process.stdout.write(`skip ${rank} ${domain} (no links)\n`); continue; }
      // home page with the extension (scan decisions during load = potential false positives)
      const cHome = [];
      const r1 = await openPage(cig, finalHome, cHome);
      const mCig = [await loadMetrics(r1.page)];
      for (const p of cig.pages()) await p.close().catch(() => {});
      // two more alternating loads for overhead
      for (let i = 0; i < 2; i++) {
        const a = await openPage(none, finalHome, []); mNone.push(await loadMetrics(a.page)); for (const p of none.pages()) await p.close().catch(() => {});
        const b = await openPage(cig, finalHome, []); mCig.push(await loadMetrics(b.page)); for (const p of cig.pages()) await p.close().catch(() => {});
      }
      const clicks = [];
      for (const l of links) {
        const a = await clickLink(none, finalHome, l);
        const b = await clickLink(cig, finalHome, l);
        clicks.push({ link: l, none: a, cig: b, same: a.finals.map(norm).join('|') === b.finals.map(norm).join('|') });
      }
      Object.assign(rec, { ok: true, home: finalHome, links, mNone, mCig, homeCig: cHome.filter((e) => ['H', 'E', 'V'].includes(e.module)), clicks });
      sites.push(rec);
      const flags = [...rec.homeCig, ...clicks.flatMap((c) => c.cig.cig || c.cig)].filter((e) => e.decision !== 'allow').length;
      process.stdout.write(`site ${rank} ${domain} links=${links.length} same=${clicks.filter((c) => c.same).length}/${clicks.length} flags=${flags}\n`);
    } catch (e) {
      process.stdout.write(`error ${rank} ${domain} ${String(e.message || e).slice(0, 120)}\n`);
      for (const ctx of [none, cig]) for (const p of ctx.pages()) await p.close().catch(() => {});
    }
    fs.writeFileSync(OUT, JSON.stringify({ tranco_list: '382KL', version: VERSION, date: new Date().toISOString(), sites }, null, 1));
  }
  await none.close(); await cig.close();
  fs.writeFileSync(OUT, JSON.stringify({ tranco_list: '382KL', version: VERSION, date: new Date().toISOString(), sites }, null, 1));
  console.log('wrote', OUT, sites.length, 'sites');
}
main().catch((e) => { console.error(e); process.exit(1); });
