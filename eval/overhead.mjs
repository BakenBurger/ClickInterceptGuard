// Controlled overhead measurement on the local benchmark (no internet noise):
// every benign test page is loaded REPS times without and with the extension (alternating order),
// recording load-event time, JS heap and script time from the Chrome DevTools Protocol.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../bench/server.mjs';
import { launch } from './run-bench.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPS = Number(process.argv[2] || 5);
const PORT = 8300;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function measure(ctx, url) {
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await sleep(300);
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { load: n.loadEventEnd - n.startTime, dcl: n.domContentLoadedEventEnd - n.startTime }; });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  await page.close();
  return { ...nav, heapMB: m.JSHeapUsedSize / 1048576, scriptMs: m.ScriptDuration * 1000 };
}

const { srv, cases } = await startServer(PORT);
const pages = cases.filter((c) => c.split === 'test' && c.label === 0);
const none = await launch('none', null, {}, PORT);
const cig = await launch('cig', path.join(ROOT, 'results', '5-overhead', 'config.json'), {}, PORT);
for (const c of pages.slice(0, 3)) { await measure(none, c.url); await measure(cig, c.url); } // warm-up
const rows = [];
for (const c of pages) {
  for (let i = 0; i < REPS; i++) {
    const order = i % 2 ? [['cig', cig], ['none', none]] : [['none', none], ['cig', cig]];
    for (const [k, ctx] of order) rows.push({ id: c.id, mode: k, ...(await measure(ctx, c.url)) });
  }
}
await none.close(); await cig.close(); srv.close();
fs.writeFileSync(path.join(ROOT, 'results', '5-overhead', 'overhead-bench.json'), JSON.stringify({ reps: REPS, pages: pages.length, rows }, null, 1));
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (const k of ['load', 'dcl', 'heapMB', 'scriptMs']) {
  const a = rows.filter((r) => r.mode === 'none').map((r) => r[k]); const b = rows.filter((r) => r.mode === 'cig').map((r) => r[k]);
  console.log(k, 'median none', med(a).toFixed(2), 'cig', med(b).toFixed(2));
}
