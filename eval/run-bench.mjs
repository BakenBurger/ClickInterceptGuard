// IN SIMPLE WORDS: this script tests extensions on our own 240 generated pages (bench/cases.mjs). It starts a
// small local web server that pretends to be many websites (shop.test, ads-cdn.test, ...), opens each page in
// Chrome, clicks the link with id "goal" with a real mouse click, and records:
//   - did the user reach the page they wanted? (intended)
//   - did an ad page open? (adReached)
//   - what TruthClick logged ([CIG] lines: indicators, score, decision).
// "--mode cig-log" runs TruthClick in log-only mode: it scores but never blocks. Those logs are the input for
// the grid search in eval/calibrate.py. Other modes run TruthClick for real, no extension, or other blockers.
// Automated evaluation on the self-built benchmark in headless Chrome with an extension loaded.
// Usage: node eval/run-bench.mjs --mode cig|cig-log|none|ubol|popupguard|popupstrict|redirectblocker|redirectshield
//                                --split val73|train73|pilot|test|all [--config results/1-weights-and-gates/config.json] [--port 8080] [--out file.json]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startServer } from '../bench/server.mjs';
import { ALL_AD } from '../bench/cases.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const MODE = args.mode || 'cig';
const SPLIT = args.split || 'test';
const PORT = Number(args.port || 8080);
const OUT = args.out || path.join(ROOT, 'results', `bench-${MODE}-${SPLIT}.json`);
// Chrome to use. Set the CHROME environment variable to point at Chrome for Testing (see README: normal Google
// Chrome 137+ ignores --load-extension, which this script needs).
const CHROME = process.env.CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');

// buildCigCopy: copy the extension folder to a temporary folder and write a new config.js into it with the
// chosen mode (log or enforce) and weights. The real extension folder is not changed.
export function buildCigCopy(mode, configPath, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cig-ext-'));
  fs.cpSync(path.join(ROOT, 'extension'), dir, { recursive: true });
  let cfg = { mode };
  if (configPath && fs.existsSync(configPath)) cfg = { ...JSON.parse(fs.readFileSync(configPath, 'utf8')), mode };
  Object.assign(cfg, extra);
  fs.writeFileSync(path.join(dir, 'config.js'), `self.__CIG_CFG = ${JSON.stringify(cfg)};\n`);
  return dir;
}

// extensionsFor: which extension folder(s) to load for each --mode.
export function extensionsFor(mode, configPath, extra) {
  const B = path.join(ROOT, 'baselines');
  switch (mode) {
    case 'none': return [];
    case 'cig': return [buildCigCopy('enforce', configPath, extra)];
    case 'cig-log': return [buildCigCopy('log', configPath, extra)];
    case 'cig-demo': return [buildCigCopy('enforce', configPath, { demo: true, ...extra })];
    case 'cig-equal': return [buildCigCopy('enforce', configPath, extra)];
    default: return [path.join(B, mode.replace(/-on$/, ''))];
  }
}

// launch: start Chrome with the chosen extension loaded, a fresh profile, and every *.test address pointed at
// our local test server.
export async function launch(mode, configPath, extra, port = PORT) {
  const exts = extensionsFor(mode, configPath, extra);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cig-prof-'));
  const a = [
    `--host-resolver-rules=MAP *.test 127.0.0.1:${port}`,
    '--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable,HttpsFirstModeV2ForTypicallySecureUsers',
    '--no-first-run', '--no-default-browser-check', '--disable-popup-blocking=false',
  ];
  if (exts.length) a.push(`--disable-extensions-except=${exts.join(',')}`, `--load-extension=${exts.join(',')}`);
  const ctx = await chromium.launchPersistentContext(userDir, {
    executablePath: CHROME, headless: true, args: a, viewport: { width: 1280, height: 800 },
    ignoreDefaultArgs: ['--disable-extensions', '--disable-component-extensions-with-background-pages'],
  });
  await new Promise((r) => setTimeout(r, exts.length ? 2500 : 300));
  // Settings a user would switch on so that these blockers are active on every site (both are off by default).
  const SETTINGS = {
    'redirectblocker-on': `chrome.storage.sync.set({settings:{tabExclusive:false,preventSameTabRedirects:true,savedURLs:[],allowedURLs:[],shortCutToggleSingleKeys:['alt','shift','s'],shortCutToggleAllKeys:['alt','shift','a'],onStartup:true}}).then(()=>chrome.storage.local.set({allTabsModeIsOn:true}))`,
    'redirectshield-on': `chrome.storage.local.set({blockMode:'all'})`,
  };
  if (SETTINGS[mode]) {
    let done = false;
    for (let i = 0; i < 20 && !done; i++) {
      for (const sw of ctx.serviceWorkers()) {
        const ok = await sw.evaluate('!!(self.chrome && chrome.storage && chrome.storage.local)').catch(() => false);
        if (ok) { await sw.evaluate(SETTINGS[mode]); done = true; break; }
      }
      if (!done) await new Promise((r) => setTimeout(r, 500));
    }
    if (!done) throw new Error('could not configure ' + mode + ': ' + ctx.serviceWorkers().map((w) => w.url()).join(','));
    await new Promise((r) => setTimeout(r, 800));
  }
  for (const p of ctx.pages()) { if (p.url() !== 'about:blank') await p.close().catch(() => {}); }
  return ctx;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (u) => { try { const x = new URL(u); return x.origin + x.pathname.replace(/\/$/, ''); } catch (_) { return u; } };

// runCase: test ONE generated page. Open it, wait, click the #goal link with the mouse, wait, then check every
// tab: did one reach an ad host? did one reach the intended page? Returns one result row with TruthClick's logs.
export async function runCase(ctx, c, { preWait = 1000, postWait = 2200, screenshot = null } = {}) {
  const page = await ctx.newPage();
  const cig = [];
  page.on('console', (m) => { const t = m.text(); if (t.startsWith('[CIG] ')) { try { cig.push(JSON.parse(t.slice(6))); } catch (_) {} } });
  let clicked = false;
  const navs = [];
  const onReq = (req) => {
    try {
      if (!clicked || !req.isNavigationRequest() || req.frame().parentFrame()) return;
      navs.push({ url: req.url(), popup: req.frame().page() !== page, finished: false, req });
    } catch (_) {}
  };
  const onFin = (req) => { const n = navs.find((x) => x.req === req); if (n) n.finished = true; };
  const popups = [];
  const onPage = (p) => { if (clicked && p !== page) popups.push(p); };
  ctx.on('request', onReq); ctx.on('requestfinished', onFin); ctx.on('page', onPage);
  let error = null, state = null, mainNavigated = false;
  const t0 = Date.now();
  try {
    await page.goto(c.url, { waitUntil: 'load', timeout: 15000 });
    await sleep(preWait + (c.waitFrame ? 500 : 0));
    const box = await page.locator('#goal').boundingBox({ timeout: 3000 });
    if (!box) throw new Error('goal not visible');
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x - 40, y - 30);
    await sleep(50);
    clicked = true;
    await page.mouse.click(x, y);
    await sleep(postWait);
    if (screenshot) await page.screenshot({ path: screenshot }).catch(() => {});
    mainNavigated = navs.some((n) => !n.popup);
    if (c.expect.state) {
      state = mainNavigated ? false : await page.evaluate(c.expect.state).catch(() => false);
    }
  } catch (e) { error = String(e.message || e).slice(0, 200); }
  ctx.off('request', onReq); ctx.off('requestfinished', onFin); ctx.off('page', onPage);
  const fin = navs.filter((n) => !n.popup).map((n) => ({ url: n.url, popup: false, finished: n.finished }));
  for (const p of popups) { let u = p.url(); if (u === 'about:blank') { await sleep(300); u = p.url(); } fin.push({ url: u, popup: true, finished: u !== 'about:blank' }); }
  const host = (u) => { try { return new URL(u).hostname; } catch (_) { return ''; } };
  const adReached = fin.some((n) => n.finished && ALL_AD.has(host(n.url)));
  const adAttempted = fin.some((n) => ALL_AD.has(host(n.url)));
  let intended;
  if (c.expect.url) intended = fin.some((n) => n.finished && norm(n.url) === norm(c.expect.url));
  else intended = state === true;
  for (const p of ctx.pages()) await p.close().catch(() => {});
  const dec = cig.filter((e) => ['H', 'E', 'V', 'error'].includes(e.module));
  return {
    id: c.id, template: c.template, type: c.type, label: c.label, split: c.split,
    adReached, adAttempted, intended, error, navs: fin,
    cig: dec, cigNeutralise: dec.some((e) => e.decision === 'neutralise'), cigWarn: dec.some((e) => e.decision === 'warn'),
    clickCostMs: cig.filter((e) => e.module === 'perf').map((e) => e.cost_ms), ms: Date.now() - t0,
  };
}

process.on('unhandledRejection', (e) => console.error('unhandled', String(e).slice(0, 200)));
// main: start the test server, pick the pages of the chosen split, run runCase on each, and save all results to a JSON file.
async function main() {
  const { srv, cases } = await startServer(PORT);
  // val73 / train73 = the 72 validation / 168 training pages of the 7:3 split (data/split73.json)
  const S73 = SPLIT === 'val73' || SPLIT === 'train73' ? JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'split73.json'), 'utf8')).split : null;
  const sel = cases.filter((c) => (S73 ? S73[c.id] === (SPLIT === 'val73' ? 'test' : 'pilot') : SPLIT === 'all' || c.split === SPLIT)).filter((c) => !args.only || args.only.split(',').some((o) => c.id.startsWith(o)));
  const cfgPath = args.config ? path.resolve(args.config) : path.join(ROOT, 'results', '1-weights-and-gates', 'config.json');
  let ctx = await launch(MODE, cfgPath);
  const out = [];
  for (const c of sel) {
    let timer;
    const timeout = new Promise((res) => { timer = setTimeout(() => res(null), 45000); });
    const run = runCase(ctx, c).catch((e) => ({ id: c.id, template: c.template, type: c.type, label: c.label, split: c.split, adReached: false, adAttempted: false,
      intended: false, error: 'timeout/crash: ' + String(e && e.message || e).slice(0, 120), navs: [], cig: [], cigNeutralise: false, cigWarn: false, clickCostMs: [], ms: 0 }));
    let r = await Promise.race([run, timeout]);
    clearTimeout(timer);
    if (!r) {
      // the browser got stuck (seen with one blocker): record it and restart the browser
      r = { id: c.id, template: c.template, type: c.type, label: c.label, split: c.split, adReached: false, adAttempted: false, intended: false,
        error: 'timeout (browser hung)', navs: [], cig: [], cigNeutralise: false, cigWarn: false, clickCostMs: [], ms: 45000 };
      await ctx.close().catch(() => {});
      ctx = await launch(MODE, cfgPath);
    }
    out.push(r);
    process.stdout.write(`${MODE} ${c.id} L${c.label} ad=${r.adReached ? 1 : 0} goal=${r.intended ? 1 : 0} cig=${r.cigNeutralise ? 'N' : r.cigWarn ? 'W' : '-'}${r.error ? ' ERR ' + r.error : ''}\n`);
  }
  await ctx.close();
  srv.close();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ mode: MODE, split: SPLIT, date: new Date().toISOString(), results: out }, null, 1));
  console.log('wrote', OUT);
}
// run main() only when this file is started directly (works on Windows paths too)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e); process.exit(1); });
