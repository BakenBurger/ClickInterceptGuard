// False-alarm stress test on normal sites: clicks the actions most likely to be mistaken for a hijack.
// The earlier real-site runs clicked only same-site links, which the E module (cross-site navigations only)
// barely judges. Here, per site, up to K targets are clicked, in this order of preference:
//   share   - share buttons/links (Facebook, X, WhatsApp, LinkedIn, ...), often opened by a script in a pop-up
//   blank   - links to another site that open in a new tab (target=_blank)
//   out     - other links to another site (partners, footer, sources)
// Each target is clicked once without and once with TruthClick, each time in a fresh browser profile.
// Safety: links/buttons about login, sign-up, account, checkout, payment, subscription, donation, download,
// mail or phone are never clicked, links to known ad domains (EasyList) are skipped, nothing is typed, downloads
// are refused, dialogs dismissed. The extension is injected into every frame at document start (branded Chrome
// 137+ ignores --load-extension).
// Usage: node eval/fpsites.mjs --list data/fpsites-a.csv [--n 25] [--k 3] [--out results/fpsites-v32-a.json]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const N = Number(args.n || 25), K = Number(args.k || 3);
const LIST = path.resolve(args.list);
const OUT = path.resolve(args.out || path.join(ROOT, 'results', 'fpsites-v32.json'));
const CHROME = process.env.CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cfg = { ...JSON.parse(fs.readFileSync(path.join(ROOT, 'results', 'config.json'), 'utf8')), mode: 'enforce' };
const HOOK = `self.__CIG_CFG = ${JSON.stringify(cfg)};\n` + fs.readFileSync(path.join(ROOT, 'extension', 'hook.js'), 'utf8');

const MULTI = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.jp', 'ne.jp', 'com.br', 'com.cn', 'com.hk', 'co.in', 'co.kr', 'com.my', 'com.sg', 'co.nz', 'com.tr', 'com.mx', 'co.za', 'com.tw', 'co.id', 'com.ar', 'com.vn', 'com.ph', 'com.pk', 'com.sa', 'edu.my', 'gov.my']);
const siteOfHost = (h) => { const p = h.toLowerCase().split('.'); if (p.length <= 2) return h.toLowerCase(); const l2 = p.slice(-2).join('.'); return MULTI.has(l2) ? p.slice(-3).join('.') : l2; };
const siteOf = (u) => { try { return siteOfHost(new URL(u).hostname); } catch (_) { return ''; } };
// the same organisation groups as hook.js (a link from youtube.com to google.com is not "another organisation")
const ENT = [['microsoft.com', 'live.com', 'office.com', 'microsoft365.com', 'sharepoint.com', 'bing.com', 'msn.com', 'outlook.com', 'skype.com', 'office.net', 'azure.com', 'windows.net', 'xbox.com'],
  ['google.com', 'youtube.com', 'gstatic.com', 'googleapis.com', 'gmail.com', 'blogger.com', 'googleusercontent.com', 'youtu.be', 'android.com', 'withgoogle.com'],
  ['facebook.com', 'instagram.com', 'whatsapp.com', 'messenger.com', 'fb.com', 'threads.net', 'threads.com', 'meta.com', 'wa.me'],
  ['amazon.com', 'amazon.co.uk', 'amazon.de', 'aws.amazon.com', 'primevideo.com', 'audible.com', 'twitch.tv'], ['apple.com', 'icloud.com'],
  ['x.com', 'twitter.com', 't.co'], ['linkedin.com', 'lnkd.in'], ['yahoo.com', 'yimg.com'], ['github.com', 'githubusercontent.com', 'github.io'], ['zoom.us', 'zoom.com']];
const partyOf = (u) => { const s = siteOf(u); const g = ENT.find((e) => e.includes(s)); return g ? g[0] : s; };

// known ad domains: every ||domain^ rule in EasyList without a domain= restriction
const AD = new Set();
for (const l of fs.readFileSync(path.join(ROOT, 'data', 'easylist.txt'), 'utf8').split('\n')) {
  const m = l.trim().match(/^\|\|([a-z0-9.-]+)\^(?:\$(.*))?$/i);
  if (m && !/domain=/.test(m[2] || '')) AD.add(m[1].toLowerCase());
}
const isAd = (u) => { let h; try { h = new URL(u).hostname.toLowerCase(); } catch (_) { return false; } const p = h.split('.'); for (let i = 0; i < p.length - 1; i++) if (AD.has(p.slice(i).join('.'))) return true; return false; };
const SHARE_HOSTS = ['facebook.com', 'twitter.com', 'x.com', 'linkedin.com', 'pinterest.com', 'whatsapp.com', 'wa.me', 'reddit.com', 't.me', 'telegram.me', 'tumblr.com', 'vk.com', 'line.me', 'threads.net', 'bsky.app'];
const UNSAFE = /log ?in|sign ?in|sign ?up|signin|signup|register|account|checkout|cart|basket|pay|donat|subscri|purchase|buy|order|download|install|delete|logout|log out|\.pdf|\.zip|\.apk|\.exe|\.dmg/i;

async function newCtx(browser, ua, withCig) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: ua, locale: 'en-US', acceptDownloads: false, permissions: [] });
  if (withCig) await ctx.addInitScript({ content: HOOK });
  ctx.on('page', (p) => p.on('dialog', (d) => d.dismiss().catch(() => {})));
  return ctx;
}
async function openHome(ctx, url, logs) {
  const page = await ctx.newPage();
  if (logs) page.on('console', (m) => { const t = m.text(); if (t.startsWith('[CIG] ')) { try { logs.push(JSON.parse(t.slice(6))); } catch (_) {} } });
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
  await sleep(3500);
  return { page, status: resp ? resp.status() : 0 };
}

// candidates: share buttons/links and links to other sites, anywhere on the page (scrolled into view before clicking)
async function candidates(page) {
  return page.evaluate((SHARE_HOSTS) => {
    const out = [];
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width >= 8 && r.height >= 8 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05; };
    const label = (el) => (el.getAttribute('aria-label') || el.title || el.innerText || el.getAttribute('data-network') || el.className.toString() || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    for (const a of document.querySelectorAll('a[href]')) {
      if (!vis(a) || a.closest('form')) continue;
      const raw = a.getAttribute('href');
      let u; try { u = new URL(a.href); } catch (_) { continue; }
      if (!/^https?:$/.test(u.protocol)) continue;
      const h = u.hostname.replace(/^www\./, '');
      const share = SHARE_HOSTS.some((s) => h === s || h.endsWith('.' + s)) && /share|sharer|intent|sharing|send|submit|pin\/create|shareArticle/i.test(u.href);
      out.push({ kind: share ? 'share' : a.target === '_blank' ? 'blank' : 'out', tag: 'a', raw, href: u.href, text: label(a), target: a.target || '' });
    }
    for (const b of document.querySelectorAll('button,[role=button],[data-share],[class*=share] [class*=facebook],[class*=share] [class*=twitter],[class*=share] [class*=whatsapp]')) {
      if (b.tagName === 'A' || !vis(b) || b.closest('form')) continue;
      const l = label(b);
      if (!/share|facebook|twitter|whatsapp|linkedin|pinterest|telegram|reddit|tweet/i.test(l)) continue;
      out.push({ kind: 'share', tag: 'btn', aria: b.getAttribute('aria-label') || '', cls: (b.className.toString() || '').split(/\s+/).filter(Boolean).slice(0, 3).join('.'), text: l });
    }
    return out;
  }, SHARE_HOSTS);
}

function pick(cands, homeSite) {
  const seen = new Set(), picked = { share: [], blank: [], out: [] };
  for (const c of cands) {
    if (UNSAFE.test(c.text || '') || UNSAFE.test(c.href || '')) continue;
    if (c.tag === 'a') {
      if (partyOf(c.href) === partyOf('https://' + homeSite + '/') && c.kind !== 'share') continue; // same site/organisation
      if (isAd(c.href)) continue; // an ad link is not a legitimate target here
      const key = siteOf(c.href) + (c.kind === 'share' ? ':share' : '');
      if (seen.has(key)) continue;
      seen.add(key);
    } else {
      const key = 'btn:' + (c.aria || c.text);
      if (seen.has(key)) continue;
      seen.add(key);
    }
    picked[c.kind].push(c);
  }
  // one of each kind first, then fill up
  const res = [];
  for (const k of ['share', 'blank', 'out']) if (picked[k].length && res.length < K) res.push(picked[k].shift());
  for (const k of ['blank', 'out', 'share']) while (picked[k].length && res.length < K) res.push(picked[k].shift());
  return res;
}

function locatorFor(page, t) {
  if (t.tag === 'a') return page.locator(`a[href="${t.raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`).first();
  if (t.aria) return page.locator(`[aria-label="${t.aria.replace(/"/g, '\\"')}"]`).first();
  if (t.cls) return page.locator('.' + t.cls.split('.').map((c) => CSS_ESC(c)).join('.')).first();
  return page.getByText(t.text, { exact: true }).first();
}
const CSS_ESC = (s) => s.replace(/([^a-zA-Z0-9_-])/g, '\\$1');

function classify(u, t, homeSite) {
  if (!u || /^(about:|chrome-error:|data:|blob:)/.test(u)) return 'blank';
  const s = partyOf(u);
  if (t.tag === 'a' && s === partyOf(t.href)) return 'intended';
  if (t.kind === 'share' && SHARE_HOSTS.some((h) => siteOf(u) === siteOfHost(h))) return 'intended';
  if (s === partyOf('https://' + homeSite + '/')) return 'same-site';
  return isAd(u) ? 'ad' : 'other';
}

async function trial(browser, ua, home, homeSite, t, withCig) {
  const ctx = await newCtx(browser, ua, withCig);
  const logs = [];
  const out = { clicked: false };
  try {
    const { page } = await openHome(ctx, home, withCig ? logs : null);
    const loc = locatorFor(page, t);
    await loc.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
    await sleep(400);
    const box = await loc.boundingBox({ timeout: 3000 }).catch(() => null);
    // only click when the target itself is under the mouse (a consent banner or menu layer covering it would eat the click)
    const free = box && await loc.evaluate((el, p) => { const t = document.elementFromPoint(p.x, p.y); return !!t && (t === el || el.contains(t) || t.contains(el)); }, { x: box.x + box.width / 2, y: box.y + box.height / 2 }).catch(() => false);
    if (box && !free) out.covered = true;
    if (box && free && box.y >= 0 && box.y + box.height <= 800 && box.width > 0) {
      await page.mouse.move(box.x + box.width / 2 - 3, box.y + box.height / 2);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      out.clicked = true;
      await sleep(5000);
    }
    const toast = await page.evaluate(() => { const h = document.querySelector('cig-toast'); return h ? [...h.shadowRoot.children].map((b) => b.innerText.split('\n')[0]) : []; }).catch(() => []);
    const tabs = ctx.pages().map((p, i) => ({ url: p.url(), main: i === 0 }));
    tabs.forEach((x) => { x.kind = classify(x.url, t, homeSite); });
    Object.assign(out, {
      tabs, toast,
      reached: tabs.some((x) => x.kind === 'intended'),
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
  const rows = fs.readFileSync(LIST, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const [rank, domain] = l.split(','); return { rank: Number(rank), domain: domain.trim() }; });
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--no-default-browser-check', '--lang=en-US'] });
  const ua = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browser.version()} Safari/537.36`;
  const sites = [], unusable = [];
  const write = () => fs.writeFileSync(OUT, JSON.stringify({ tranco_list: '382KL', version: 'v3.2', chrome: browser.version(), date: new Date().toISOString(), list: path.basename(LIST), k: K, sites, unusable }, null, 1));
  const save = () => { for (let i = 0; ; i++) { try { return write(); } catch (e) { if (i >= 9) throw e; const t = Date.now() + 1000; while (Date.now() < t); } } };
  for (const r of rows) {
    if (sites.length >= N) break;
    try {
      const probe = await newCtx(browser, ua, false);
      let home, targets = [];
      try {
        const { page, status } = await openHome(probe, `https://${r.domain}/`);
        if (status >= 400 || status === 0) throw new Error('status ' + status);
        home = page.url();
        targets = pick(await candidates(page), siteOf(home));
      } finally { await probe.close().catch(() => {}); }
      if (!targets.length) { unusable.push({ ...r, why: 'no cross-site link or share button' }); process.stdout.write(`unusable ${r.rank} ${r.domain} (no cross-site target)\n`); save(); continue; }
      const homeSite = siteOf(home);
      const clicks = [];
      for (const t of targets) clicks.push({ target: t, none: await trial(browser, ua, home, homeSite, t, false), cig: await trial(browser, ua, home, homeSite, t, true) });
      const rec = { ...r, home, clicks };
      if (!clicks.some((c) => c.none.clicked && c.cig.clicked)) { unusable.push({ ...rec, why: 'no target clicked in both runs' }); process.stdout.write(`unusable ${r.rank} ${r.domain} (not clicked in both runs)\n`); save(); continue; }
      sites.push(rec);
      const s = (m) => clicks.map((c) => `${c.target.kind[0]}${c[m].clicked ? (c[m].reached ? 'R' : '-') : 'x'}`).join(' ');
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
