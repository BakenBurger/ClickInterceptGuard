// Screenshots of the extension acting on test pages (for the poster Results tab).
// For each chosen case: (a) without extension after the click, (b) with extension right after the click
// (warning toast + outlined culprit), (c) with extension after restoration.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../bench/server.mjs';
import { launch } from './run-bench.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'results', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PICK = (process.argv[2] || 'Hd2-v2,Ed3-v2,Vd1-v3,Vd2-v2').split(',');
const PORT = 8200;

async function shoot(ctx, c, tag) {
  const page = await ctx.newPage();
  const popups = [];
  ctx.on('page', (p) => popups.push(p));
  await page.goto(c.url, { waitUntil: 'load' });
  await sleep(1300);
  await page.screenshot({ path: path.join(OUT, `${c.id}-0-before.png`) });
  const box = await page.locator('#goal').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x - 40, y - 30);
  await sleep(50);
  await page.mouse.click(x, y);
  // draw a click marker so the reader sees where the user clicked
  const mark = async (p) => p.evaluate(([x, y]) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${x - 14}px;top:${y - 14}px;width:28px;height:28px;border:4px solid #ffb300;border-radius:50%;z-index:2147483646;pointer-events:none`; document.documentElement.appendChild(d); }, [x, y]).catch(() => {});
  await sleep(900);
  if (tag === 'with') { await mark(page); await page.screenshot({ path: path.join(OUT, `${c.id}-1-with-ext-detect.png`) }); }
  await sleep(3200);
  const target = popups.length ? popups[popups.length - 1] : page;
  await target.waitForLoadState('load').catch(() => {});
  await target.screenshot({ path: path.join(OUT, `${c.id}-${tag === 'with' ? '2-with-ext-after' : '1-no-ext-after'}.png`) }).catch(() => {});
  const urls = [page.url(), ...popups.map((p) => p.url())];
  for (const p of ctx.pages()) await p.close().catch(() => {});
  return urls;
}

const { srv, cases } = await startServer(PORT);
const noExt = await launch('none', null, {}, PORT);
const demo = await launch('cig-demo', path.join(ROOT, 'results', 'config.json'), {}, PORT);
const meta = [];
for (const id of PICK) {
  const c = cases.find((x) => x.id === id);
  const a = await shoot(noExt, c, 'without');
  const b = await shoot(demo, c, 'with');
  meta.push({ id, desc: c.desc, without: a, with: b });
  console.log(id, a, b);
}
fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(meta, null, 1));
await noExt.close(); await demo.close(); srv.close();
