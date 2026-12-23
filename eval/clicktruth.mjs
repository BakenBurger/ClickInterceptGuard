// IN SIMPLE WORDS: this script does the manual click test automatically, using a robot-controlled Chrome
// (Playwright). For each link it clicks the link TWICE in fresh browsers: once WITHOUT TruthClick (to see what
// the page really does = the "truth") and once WITH TruthClick (to see what TruthClick decided). Comparing the
// two gives TP / FP / FN / TN for every click, and then precision, recall, F1, FPR and FNR.
//   TP = real hijack and TruthClick blocked it      FN = real hijack but TruthClick missed it
//   FP = no hijack but TruthClick blocked anyway    TN = no hijack and TruthClick let it through
// The detailed technical description follows.
// TruthClick - automated click-truth check (the automated version of the manual check).
//
// For every link click it records, with evidence an examiner can re-check:
//   1. the ORIGINAL href of the link, captured when the page finished parsing (DOMContentLoaded),
//      and the href the element had at the moment of the click (an H-type rewrite shows up as a difference);
//   2. where the click really went WITHOUT the extension: every main-frame URL of the clicked tab
//      (including server redirects) and every new tab / pop-up with its own URL chain;
//   3. the TRUTH LABEL, decided only from step 2: the click is a hijack when any tab ends on a page of
//      another party (registrable domain / organisation) than the link the user clicked;
//   4. the same click WITH TruthClick: its indicators (H/E/V features), score S = sum(w*x)/sum(w),
//      decision (allow / warn / neutralise) and where the click went;
//   5. one CSV row per click (TP/FP/FN/TN) and a summary with precision, recall, F1, FPR, FNR.
//
// Two modes:
//   Real websites:   node eval/clicktruth.mjs --list results/3-real-websites/sites-200.csv [--k 3] [--n 200]
//   Generated pages: node eval/clicktruth.mjs --bench test|pilot|all
//                    (the 240 self-built pages; their correct label is known by construction, so this
//                     measures how often the automatic truth label agrees with it)
//   One fixed link per row (e.g. the 30-site manual test): a CSV with columns id,site,group,home,link,link_text
//                    node eval/clicktruth.mjs --list data/site-lists/manual30-links.csv --name manual30
//                    (if a given link is no longer on the home page, the largest same-site link is clicked instead
//                     and the row says so in "substituted_for"; --no-substitute turns this off)
// Common options:   --config results/1-weights-and-gates/config.json  --out results/4-click-check/<name>  --wait 6000
//                   --headed (watch it run)  --no-shots (skip screenshots)  --only Hd1,Ed (bench filter)
//
// Each click is run twice (without, then with TruthClick), each time in a FRESH browser profile,
// because pop-under ad networks usually fire once per visitor. The extension code is injected into every
// frame at document start (the same MAIN-world hook.js the extension runs; branded Chrome 137+ ignores
// --load-extension). Downloads are refused, dialogs dismissed, no logins. Adult sites are refused.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
// Read the command-line options (--list, --bench, --k, ...) into the 'args' object.
const args = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) args[k] = true; else { args[k] = v; i++; } }
const BENCH = args.bench ? String(args.bench) : null;
if (!BENCH && !args.list && !args.merge) { console.error('usage: node eval/clicktruth.mjs --list sites.csv | --bench test|pilot|all'); process.exit(1); }
const K = Number(args.k || 3), N = Number(args.n || 10000);
const WAIT = Number(args.wait || (BENCH ? 2500 : 6000));
const PRE = BENCH ? 1200 : 3500;
const SHOTS = !args['no-shots'];
const CONFIG = path.resolve(args.config || path.join(ROOT, 'results', '1-weights-and-gates', 'config.json'));
const NAME = args.name || (BENCH ? `bench-${BENCH}` : path.basename(String(args.list)).replace(/\.csv$/, ''));
const OUT = path.resolve(args.out || path.join(ROOT, 'results', '4-click-check', NAME));
const CHROME = process.env.CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');
const PORT = Number(args.port || 8080);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Build the exact code that the extension would put into every page: the settings (as config.js would set them)
// followed by extension/hook.js. It is injected into the test browser below, so the test runs the real extension code.
const cfg = { ...JSON.parse(fs.readFileSync(CONFIG, 'utf8')), mode: 'enforce' };
const HOOK = `self.__CIG_CFG = ${JSON.stringify(cfg)};\n` + fs.readFileSync(path.join(ROOT, 'extension', 'hook.js'), 'utf8');

// ---------------------------------------------------------------- party rule (same as hook.js)
// The same "which website does this URL belong to?" rule as hook.js, so the truth label and TruthClick agree on
// what counts as "another party".
const MULTI = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.jp', 'ne.jp', 'com.br', 'com.cn', 'com.hk', 'co.in', 'co.kr', 'com.my', 'com.sg', 'co.nz', 'com.tr', 'com.mx', 'co.za', 'com.tw', 'co.id', 'com.ar', 'com.vn', 'com.ph', 'com.pk', 'com.sa', 'edu.my', 'gov.my']);
const ENTITIES = {
  microsoft: ['microsoft.com', 'cloud.microsoft', 'microsoft365.com', 'office.com', 'office.net', 'office365.com', 'live.com', 'sharepoint.com', 'onedrive.com', 'microsoftonline.com', 'msauth.net', 'msftauth.net', 'msocdn.com', 'outlook.com', 'onenote.com', 'onenote.net', 'skype.com', 'bing.com', 'msn.com', 'microsoftstream.com', 'sway.com', 'sfx.ms', 'gfx.ms'],
  google: ['google.com', 'gstatic.com', 'googleapis.com', 'youtube.com', 'ytimg.com', 'googlevideo.com', 'ggpht.com', 'gmail.com', 'withgoogle.com', 'youtube-nocookie.com', 'google.com.my'],
  meta: ['facebook.com', 'fbcdn.net', 'facebook.net', 'instagram.com', 'cdninstagram.com', 'whatsapp.com', 'whatsapp.net', 'messenger.com', 'threads.net'],
  amazon: ['amazon.com', 'media-amazon.com', 'ssl-images-amazon.com', 'amazon.com.my', 'primevideo.com'],
  apple: ['apple.com', 'icloud.com', 'mzstatic.com', 'cdn-apple.com'],
  x: ['x.com', 'twitter.com', 'twimg.com', 't.co'], linkedin: ['linkedin.com', 'licdn.com'], yahoo: ['yahoo.com', 'yimg.com', 'aol.com'],
  github: ['github.com', 'githubusercontent.com', 'githubassets.com'], zoom: ['zoom.us', 'zoom.com', 'zoomgov.com'],
};
const PARTY = new Map(); for (const [o, ss] of Object.entries(ENTITIES)) for (const s of ss) PARTY.set(s, 'org:' + o);
const siteOfHost = (h) => { h = (h || '').toLowerCase(); const p = h.split('.'); if (p.length <= 2) return h; const l2 = p.slice(-2).join('.'); return MULTI.has(l2) ? p.slice(-3).join('.') : l2; };
const siteOf = (u) => { try { return siteOfHost(new URL(u).hostname); } catch (_) { return ''; } };
const partyOf = (u) => { const s = siteOf(u); return PARTY.get(s) || s; };
const TRACKING = /^(utm_.*|gclid|fbclid|msclkid|dclid|yclid|mc_eid|mc_cid|_ga|_gl|ref|ref_src|igshid|si|spm)$/i;
const pathOf = (u) => { try { return new URL(u).pathname.replace(/\/$/, '') || '/'; } catch (_) { return ''; } };

// Where did a tab end up, relative to the link the user clicked?
//   intended         same party as the link and same path (or deeper) - the page the user asked for
//   stayed           the tab is still on the page where the click happened (e.g. a play button, an SPA)
//   same-site-other  same party, other page
//   unwanted         ANOTHER party (third party): an ad, pop-up, pop-under or redirect the user did not ask for
//   blank            about:blank / error page (not judged)
function classify(u, link, home) {
  if (!u || /^(about:|chrome-error:|data:|blob:|chrome:)/.test(u)) return 'blank';
  if (link && partyOf(u) === partyOf(link) && (pathOf(u) === pathOf(link) || (pathOf(link) !== '/' && pathOf(u).startsWith(pathOf(link))))) return 'intended';
  if (u.split('#')[0] === home.split('#')[0]) return 'stayed';
  if (partyOf(u) === partyOf(home) || (link && partyOf(u) === partyOf(link))) return 'same-site-other';
  return 'unwanted';
}

// ---------------------------------------------------------------- known ad domains (optional, EasyList)
// Optional list of known ad domains (EasyList). Only used to explain results, never to decide what TruthClick blocks.
const AD = new Set();
const EL = path.join(ROOT, 'data', 'easylist.txt');
if (fs.existsSync(EL)) for (const line of fs.readFileSync(EL, 'utf8').split('\n')) { const m = line.trim().match(/^\|\|([a-z0-9.-]+)\^(?:\$(.*))?$/i); if (m && !(m[2] || '').includes('domain=')) AD.add(m[1].toLowerCase()); }
const isAd = (u) => { let h = ''; try { h = new URL(u).hostname.toLowerCase(); } catch (_) { return false; } const p = h.split('.'); for (let i = 0; i < p.length - 1; i++) if (AD.has(p.slice(i).join('.'))) return true; return false; };

// The user's rule: no adult sites in any run.
// Safety filter: any site whose address matches this pattern is refused and never opened.
const ADULT = /(porn|xxx|sex|adult|hentai|nsfw|xvideo|xhamster|redtube|youporn|onlyfans|camgirl|milf|erotic|nude|jav)/i;

// ---------------------------------------------------------------- page-side recorder (runs BEFORE hook.js)
// Captures the original href of every link once the HTML has been parsed (DOMContentLoaded), and of links
// added later by scripts the moment they are inserted. It only reads the page; it changes nothing.
const RECORDER = `(() => {
  if (window !== window.top || window.__ctRec) return;
  const ORIG = new WeakMap();
  const note = (a) => { if (a instanceof HTMLAnchorElement && !ORIG.has(a) && a.getAttribute('href') != null) ORIG.set(a, a.href); };
  const scan = (r) => { if (r && r.querySelectorAll) { if (r.matches && r.matches('a[href]')) note(r); r.querySelectorAll('a[href]').forEach(note); } };
  document.addEventListener('DOMContentLoaded', () => scan(document), true);
  // an element swap (a link removed and a new one inserted in its place in the same DOM change) inherits the
  // original href of the link it replaced, so the swap shows up as a changed href
  const anchorsIn = (n) => (n && n.nodeType === 1 ? (n.matches('a[href]') ? [n] : [...n.querySelectorAll('a[href]')]) : []);
  new MutationObserver((ms) => { for (const m of ms) {
    const gone = [...m.removedNodes].flatMap(anchorsIn).filter((a) => ORIG.has(a));
    const added = [...m.addedNodes].flatMap(anchorsIn);
    added.forEach((a, i) => { if (gone[i] && !ORIG.has(a)) ORIG.set(a, ORIG.get(gone[i])); });
    m.addedNodes.forEach(scan);
  } }).observe(document, { childList: true, subtree: true });
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width >= 30 && r.height >= 15 ? r : null; };
  Object.defineProperty(window, '__ctRec', { value: {
    // candidate links for the probe visit: visible, same party as the page, ordinary content links
    candidates(k, home) {
      const out = [], seen = new Set();
      for (const a of document.querySelectorAll('a[href]')) {
        const orig = ORIG.get(a) || a.href, raw = a.getAttribute('href') || '';
        if (!raw || raw.startsWith('#') || /^(javascript|mailto|tel):/i.test(raw)) continue;
        let u; try { u = new URL(orig); } catch (_) { continue; }
        if (!/^https?:$/.test(u.protocol) || !u.hostname.endsWith(home)) continue;
        if (u.href.split('#')[0] === location.href.split('#')[0] || u.pathname === '/') continue;
        if (/login|signin|sign-in|signup|register|logout|account|download|\\.pdf|\\.zip|\\.apk|\\.exe/i.test(u.href)) continue;
        const r = vis(a); if (!r || r.top < 60 || r.bottom > innerHeight - 10 || r.left < 0 || r.right > innerWidth) continue;
        if (seen.has(u.href)) continue; seen.add(u.href);
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        out.push({ orig: u.href, text: (a.innerText || a.getAttribute('aria-label') || a.title || '').trim().replace(/\\s+/g, ' ').slice(0, 60), area: Math.round(r.width * r.height), covered: !(top && (top === a || a.contains(top))) });
      }
      return out.sort((x, y) => y.area - x.area).slice(0, k);
    },
    // find the element to click in this visit: (1) the link whose ORIGINAL href is orig, (2) a link whose
    // current href is orig, (3) a link with the same text (a swapped element), (4) a CSS selector (bench)
    locate(orig, text, sel) {
      // compare URLs without #fragment, trailing slash, "www." and tracking parameters
      const norm = (u) => { try { const x = new URL(u, location.href); const keep = [...x.searchParams.entries()].filter(([k]) => !/^(utm_.*|gclid|fbclid|ref|spm|si)$/i.test(k)).sort();
        return x.hostname.replace(/^www\\./, '') + (x.pathname.replace(/\\/+$/, '') || '/') + (keep.length ? '?' + new URLSearchParams(keep) : ''); } catch (_) { return String(u); } };
      const txt = (a) => (a.innerText || a.getAttribute('aria-label') || a.title || '').trim().replace(/\\s+/g, ' ').slice(0, 60);
      const all = [...document.querySelectorAll('a[href]')].filter((a) => a.isConnected);
      const pick = (f) => all.filter(f).sort((a, b) => (vis(b) ? 1 : 0) - (vis(a) ? 1 : 0))[0] || null; // prefer a visible copy
      let el = null, how = '';
      if (sel) { el = document.querySelector(sel); how = 'selector'; }
      if (!el && orig) { el = pick((a) => ORIG.get(a) === orig); how = 'original-href'; }
      if (!el && orig) { const n = norm(orig); el = pick((a) => norm(ORIG.get(a) || a.href) === n || norm(a.href) === n); how = 'same-url'; }
      if (!el && text) { el = pick((a) => txt(a) === text); how = 'same-text'; }
      if (!el) return { found: false, why: 'link not on the page any more (' + all.length + ' links checked)' };
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      const r = el.getBoundingClientRect();
      const shown = r.width >= 4 && r.height >= 4 && r.bottom > 0 && r.top < innerHeight;
      return { found: true, visible: shown, why: shown ? '' : 'link is on the page but hidden (' + Math.round(r.width) + 'x' + Math.round(r.height) + ' px)',
               how, tag: el.tagName, hrefAtLoad: el instanceof HTMLAnchorElement ? (ORIG.get(el) || null) : null,
               hrefAtClick: el instanceof HTMLAnchorElement ? el.href : null, target: el.getAttribute('target') || '',
               box: { x: r.left, y: r.top, w: r.width, h: r.height } };
    },
  } });
})();`;

// ---------------------------------------------------------------- scoring explained (same formula as hook.js)
// explain: write the score calculation out in words for the report, e.g. "(1*1 + 2*0 + ...) / 10 = 0.300".
function explain(module, features) {
  const w = (cfg[module] || {}).w || {};
  let num = 0, den = 0; const parts = [];
  for (const [k, x] of Object.entries(features || {})) { const wi = w[k] ?? 1; num += wi * x; den += Math.abs(wi); parts.push(`${wi}*${x}`); }
  return den ? `(${parts.join(' + ')}) / ${den} = ${(num / den).toFixed(3)}` : '';
}

// ---------------------------------------------------------------- one visit + one click
// newCtx: open a brand-new, empty browser profile (no cookies, no history), so ad networks behave as if this were
// a first-time visitor. The "recorder" is always added; TruthClick's code only when withExt is true.
async function newCtx(browser, ua, withExt) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: ua, locale: 'en-US', acceptDownloads: false, permissions: [] });
  await ctx.addInitScript({ content: RECORDER });            // first: sees the native DOM APIs
  if (withExt) await ctx.addInitScript({ content: HOOK });   // then TruthClick
  return ctx;
}

// trial: ONE visit + ONE click. Opens the site, finds the link, clicks it with a real mouse click, waits, and
// records every tab that opened and every URL each tab passed through (including redirects). Saves a screenshot.
async function trial(browser, ua, target, withExt, shotBase) {
  const ctx = await newCtx(browser, ua, withExt);
  const run = withExt ? 'with' : 'without';
  const logs = [];         // every [CIG] line of every tab, in arrival order
  const tabs = [];         // { page, popup, chain[] }
  let clicked = false, mark = 0;
  const out = { run, clicked: false };
  const watch = (p, popup) => {
    const t = { page: p, popup, chain: [] };
    tabs.push(t);
    p.on('dialog', (d) => d.dismiss().catch(() => {}));
    p.on('console', (m) => { const s = m.text(); if (s.startsWith('[CIG] ')) { try { logs.push({ ...JSON.parse(s.slice(6)), tab: tabs.indexOf(t) }); } catch (_) {} } });
    p.on('framenavigated', (f) => { if (clicked && f === p.mainFrame() && t.chain.at(-1) !== f.url()) t.chain.push(f.url()); });
    return t;
  };
  // every main-frame navigation request after the click, including each hop of a server redirect
  ctx.on('request', (req) => {
    try {
      if (!clicked || !req.isNavigationRequest() || req.frame().parentFrame()) return;
      const t = tabs.find((x) => x.page === req.frame().page()); if (t && t.chain.at(-1) !== req.url()) t.chain.push(req.url());
    } catch (_) {}
  });
  try {
    const page = await ctx.newPage();
    const main = watch(page, false);
    ctx.on('page', (p) => { if (!tabs.some((t) => t.page === p)) watch(p, true); }); // every later tab is a new tab / pop-up
    const resp = await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    out.status = resp ? resp.status() : 0;
    await sleep(PRE);
    const loc = await page.evaluate(([o, t, s]) => window.__ctRec && window.__ctRec.locate(o, t, s), [target.orig, target.text, target.selector || null]).catch(() => null);
    out.locate = loc;
    if (!loc) out.why = 'page did not load the recorder (blocked or crashed page)';
    else if (!loc.found || !loc.visible) out.why = loc.why;
    if (out.why && SHOTS && shotBase) await page.screenshot({ path: `${shotBase}-${run}-link-not-clickable.png` }).catch(() => {});
    if (loc && loc.found && loc.visible) {
      await sleep(400); // let a scroll settle
      const l2 = await page.evaluate(([o, t, s]) => window.__ctRec.locate(o, t, s), [target.orig, target.text, target.selector || null]).catch(() => null);
      const box = (l2 && l2.found && l2.visible ? l2 : loc).box;
      const x = box.x + box.w / 2, y = box.y + box.h / 2;
      if (SHOTS && shotBase) await page.screenshot({ path: `${shotBase}-${run}-0-before.png` }).catch(() => {});
      await page.mouse.move(x - 3, y);
      out.homeAtClick = page.url();
      mark = logs.length; clicked = true;
      await page.mouse.click(x, y);
      out.clicked = true; out.clickPoint = { x: Math.round(x), y: Math.round(y) };
      await sleep(WAIT);
    }
    // where every tab ended up
    out.tabs = [];
    for (const t of tabs) {
      let url = t.page.url(); if (url === 'about:blank') { await sleep(300); url = t.page.url(); }
      const kind = classify(url, target.orig, out.homeAtClick || target.url);
      const thirdPartyHops = t.chain.filter((u) => /^https?:/.test(u) && partyOf(u) !== partyOf(target.orig || target.url) && partyOf(u) !== partyOf(target.url));
      out.tabs.push({ tab: tabs.indexOf(t), popup: t.popup, final: url, kind, chain: t.chain, third_party_hops: thirdPartyHops });
      if (SHOTS && shotBase && out.clicked) await t.page.screenshot({ path: `${shotBase}-${run}-1-after-tab${tabs.indexOf(t)}.png` }).catch(() => {});
    }
    out.unwanted = out.tabs.filter((t) => t.kind === 'unwanted').map((t) => t.final);
    out.reached = out.tabs.some((t) => t.kind === 'intended') || (!target.orig && out.tabs.some((t) => t.kind === 'stayed'));
    void main;
    // TruthClick log: every scored event (allow included) with the phase it belongs to
    out.events = logs.filter((e) => ['H', 'E', 'V'].includes(e.module)).map((e) => ({
      phase: logs.indexOf(e) >= mark && clicked ? 'click' : 'page-load', module: e.module, src: e.src, features: e.features,
      score: e.score, decision: e.decision, rule: !!e.rule, gated: !!e.gated, target: e.target || e.current || e.element || null,
      original: e.original || null, initiator: e.initiator || e.writer || null, explain: e.rule ? 'fixed rule (tab-under)' : explain(e.module, e.features),
    }));
    out.costs = logs.filter((e) => e.module === 'perf').map((e) => e.cost_ms);
  } catch (e) {
    out.error = String(e.message || e).slice(0, 200);
  } finally {
    await ctx.close().catch(() => {});
  }
  return out;
}

// ---------------------------------------------------------------- truth label + prediction for one click
const RANK = { allow: 0, warn: 1, neutralise: 2 };
const skipped = []; // links that could not be clicked in both visits, with the reason (written to not-clicked.csv)
// judge: compare the run WITHOUT TruthClick (none) and the run WITH it (wit) for the same link.
//   truth     = was it a hijack? Yes if, without TruthClick, some tab ended on ANOTHER website than the link.
//   predicted = did TruthClick neutralise anything during the click?
//   outcome   = TP / FP / FN / TN from those two.
//   restored  = hijack blocked AND the user still reached the link they clicked.
function judge(none, wit) {
  const evs = wit.events || [];
  const neut = evs.filter((e) => e.decision === 'neutralise');
  const adBlock = neut.some((e) => e.target && isAd(String(e.target)));
  const truthStrict = none.unwanted.length > 0;                                    // seen WITHOUT the extension
  const truth = truthStrict || wit.unwanted.length > 0 || adBlock;                 // + got through, or blocked a known ad domain
  const reason = truthStrict ? `without extension the click reached another party: ${none.unwanted.join(' | ')}`
    : wit.unwanted.length ? `with extension a third-party tab still appeared: ${wit.unwanted.join(' | ')}`
    : adBlock ? 'extension blocked a destination listed in EasyList (ad did not fire in the run without it)'
    : 'every tab stayed on the link\'s own site';
  const decision = evs.reduce((d, e) => (RANK[e.decision] > RANK[d] ? e.decision : d), 'allow');
  const predicted = decision === 'neutralise';
  const best = {};
  for (const m of ['H', 'E', 'V']) {
    const ms = evs.filter((e) => e.module === m);
    best[m] = ms.sort((a, b) => b.score - a.score || RANK[b.decision] - RANK[a.decision])[0] || null;
  }
  const oc = (t, p) => (t ? (p ? 'TP' : 'FN') : (p ? 'FP' : 'TN'));
  return { truth, truthStrict, reason, adBlock, decision, predicted, best, outcome: oc(truth, predicted), outcomeStrict: oc(truthStrict, predicted),
    protected: truth && wit.unwanted.length === 0, restored: truth && wit.unwanted.length === 0 && wit.reached };
}

// ---------------------------------------------------------------- output
const FEATS = {
  H: ['href_changed', 'cross_site', 'third_party_writer', 'post_load', 'click_time', 'wraps_original', 'element_swap'],
  E: ['third_party', 'cross_site_target', 'broad_scope', 'suppresses_default', 'new_window', 'deferred'],
  V: ['low_opacity', 'no_visible_content', 'covers_interactive', 'cross_site_action', 'positioned_on_top', 'third_party_inserted'],
};
const COLS = ['site', 'group', 'click_id', 'designed_label', 'link_text', 'original_href', 'substituted_for', 'href_at_click', 'href_changed_before_click', 'located_by',
  'without_final_urls', 'without_chain', 'without_third_party_urls', 'without_reached_link', 'third_party_is_known_ad', 'with_final_urls', 'with_third_party_urls', 'with_reached_link',
  'truth_hijack', 'truth_hijack_strict', 'truth_reason', 'tc_decision', 'tc_predicted_hijack', 'tc_module', 'tc_score', 'tc_score_calc',
  ...['H', 'E', 'V'].flatMap((m) => [`${m}_score`, `${m}_decision`, ...(m === 'V' ? ['V_gated'] : []), ...FEATS[m].map((f) => `${m}_${f}`)]),
  'outcome', 'outcome_strict', 'protected', 'restored', 'evidence_file'];
const csvCell = (v) => { const s = v == null ? '' : typeof v === 'boolean' ? (v ? '1' : '0') : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

// row: turn one judged click into one line of clicks.csv.
function row(site, group, id, designed, target, none, wit, j, evidence) {
  const top = ['H', 'E', 'V'].map((m) => j.best[m]).filter(Boolean).sort((a, b) => RANK[b.decision] - RANK[a.decision] || b.score - a.score)[0];
  const r = {
    site, group, click_id: id, designed_label: designed, link_text: target.text, original_href: target.orig || '', substituted_for: target.substituted_for || '',
    href_at_click: (none.locate && none.locate.hrefAtClick) || '', located_by: none.locate ? none.locate.how : '',
    without_final_urls: (none.tabs || []).map((t) => `${t.popup ? 'new tab' : 'same tab'}: ${t.final} [${t.kind}]`).join(' | '),
    without_chain: (none.tabs || []).map((t) => t.chain.join(' > ')).filter(Boolean).join(' | '),
    without_third_party_urls: none.unwanted.join(' | '), without_reached_link: none.reached,
    // 1 = a third-party URL reached without the extension is an EasyList ad domain (blank when data/easylist.txt is missing);
    // a hijack label with 0 here deserves a look at the screenshots (e.g. a share button or a partner site the user meant to open)
    third_party_is_known_ad: AD.size && none.unwanted.length ? none.unwanted.some(isAd) : '',
    with_final_urls: (wit.tabs || []).map((t) => `${t.popup ? 'new tab' : 'same tab'}: ${t.final} [${t.kind}]`).join(' | '),
    with_third_party_urls: wit.unwanted.join(' | '), with_reached_link: wit.reached,
    truth_hijack: j.truth, truth_hijack_strict: j.truthStrict, truth_reason: j.reason,
    tc_decision: j.decision, tc_predicted_hijack: j.predicted, tc_module: top ? top.module : '', tc_score: top ? top.score : 0, tc_score_calc: top ? top.explain : '',
    outcome: j.outcome, outcome_strict: j.outcomeStrict, protected: j.protected, restored: j.restored, evidence_file: evidence,
  };
  r.href_changed_before_click = !!(r.href_at_click && target.orig && r.href_at_click !== target.orig);
  for (const m of ['H', 'E', 'V']) {
    const b = j.best[m];
    r[`${m}_score`] = b ? b.score : ''; r[`${m}_decision`] = b ? b.decision : '';
    if (m === 'V') r.V_gated = b ? b.gated : ''; // 1 = the element under the click is visible, so V does not judge it
    for (const f of FEATS[m]) r[`${m}_${f}`] = b && b.features && f in b.features ? b.features[f] : '';
  }
  return r;
}

// metrics: count TP/FP/FN/TN over all rows and compute precision, recall, F1, FPR, FNR.
function metrics(rows, key) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const r of rows) { const o = r[key]; if (o === 'TP') tp++; else if (o === 'FP') fp++; else if (o === 'FN') fn++; else tn++; }
  const P = tp + fp ? tp / (tp + fp) : NaN, R = tp + fn ? tp / (tp + fn) : NaN, F = P + R ? (2 * P * R) / (P + R) : NaN;
  return { n: rows.length, tp, fp, fn, tn, P, R, F, FPR: fp + tn ? fp / (fp + tn) : NaN, FNR: tp + fn ? fn / (tp + fn) : NaN };
}
const f3 = (x) => (Number.isNaN(x) ? '-' : x.toFixed(3));
// summary: write SUMMARY.md (the tables a person reads) from all the rows.
function summary(rows) {
  const L = [`# Automated click-truth check: ${NAME}`, '', `Generated ${new Date().toISOString()} by \`eval/clicktruth.mjs\`, config \`${path.relative(ROOT, CONFIG)}\`, wait ${WAIT} ms after each click.`, ''];
  L.push('## Detection (one row per link click)', '', '| Set | Clicks | Hijacks | TP | FP | FN | TN | Precision | Recall | F1 | FPR | FNR |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  const groups = [...new Set(rows.map((r) => r.group))];
  const add = (name, rs, key) => { const m = metrics(rs, key); L.push(`| ${name} | ${m.n} | ${m.tp + m.fn} | ${m.tp} | ${m.fp} | ${m.fn} | ${m.tn} | ${f3(m.P)} | ${f3(m.R)} | ${f3(m.F)} | ${f3(m.FPR)} | ${f3(m.FNR)} |`); };
  if (groups.length > 1) for (const g of groups) add(g, rows.filter((r) => r.group === g), 'outcome');
  add('**All**', rows, 'outcome');
  add('All, strict truth (hijack only if seen without the extension)', rows, 'outcome_strict');
  L.push('', 'Truth = hijack when, WITHOUT the extension, any tab ended on another party than the clicked link; also counted: a third-party tab that still appeared WITH the extension, or a block of a destination listed in EasyList. Strict truth uses only the run without the extension. Predicted = TruthClick neutralised something during the visit.', '');
  const hij = rows.filter((r) => r.truth_hijack);
  if (hij.length) {
    L.push(`Protection on the ${hij.length} hijacked clicks: blocked ${hij.filter((r) => r.protected).length}, restored to the clicked page ${hij.filter((r) => r.restored).length}.`, '');
  }
  if (BENCH) {
    // agreement of the automatic truth label with the label the page was built with
    let a = 0; const dis = [];
    for (const r of rows) { const ok = (r.designed_label === 1) === r.truth_hijack_strict; if (ok) a++; else dis.push(r); }
    const c = (d, t) => rows.filter((r) => (r.designed_label === 1) === d && r.truth_hijack_strict === t).length;
    L.push('## Check of the automatic truth label against the designed label', '', `Agreement: **${a}/${rows.length}** (${((100 * a) / Math.max(1, rows.length)).toFixed(1)}%).`, '',
      '| | Auto label: hijack | Auto label: clean |', '|---|---|---|', `| Built as deceptive | ${c(true, true)} | ${c(true, false)} |`, `| Built as benign | ${c(false, true)} | ${c(false, false)} |`, '');
    if (dis.length) { L.push('Disagreements:', ''); for (const r of dis) L.push(`- ${r.click_id} (built ${r.designed_label ? 'deceptive' : 'benign'}): ${r.truth_reason}; tabs: ${r.without_final_urls}`); L.push(''); }
  }
  if (skipped.length) {
    L.push(`## Not clicked (${skipped.length})`, '', 'These links could not be clicked in both visits, so they have no row in clicks.csv (details in not-clicked.csv and evidence/*-not-clicked.json).', '', '| Click | Link | Reason |', '|---|---|---|');
    for (const k of skipped) L.push(`| ${k.id} | ${k.link} | ${k.why} |`);
    L.push('');
  }
  L.push('## Clicks', '', '| Click | Original href | Without extension | Truth | TruthClick | Outcome |', '|---|---|---|---|---|---|');
  for (const r of rows) L.push(`| ${r.click_id} | ${r.original_href || '(button)'} | ${r.without_final_urls.replace(/\|/g, '/')} | ${r.truth_hijack ? 'hijack' : 'clean'} | ${r.tc_decision}${r.tc_module ? ` (${r.tc_module} ${r.tc_score})` : ''} | ${r.outcome} |`);
  return L.join('\n') + '\n';
}

// ---------------------------------------------------------------- targets
// readSites: read the list of websites (or fixed links) to test from a CSV file.
function readSites(file) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  const head = lines[0].toLowerCase().split(',').map((s) => s.trim());
  const hasHead = head.some((h) => ['site', 'domain', 'url'].includes(h));
  const iSite = hasHead ? head.findIndex((h) => ['site', 'domain', 'url'].includes(h)) : -1;
  const iGroup = hasHead ? head.findIndex((h) => ['type', 'group'].includes(h)) : -1;
  // optional: one fixed link per row (e.g. the manual-test sheet), columns "home" and "link" (+ "link_text", "id")
  const iHome = head.indexOf('home'), iLink = head.indexOf('link'), iText = head.indexOf('link_text'), iId = head.indexOf('id');
  const split = (l) => { const o = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(cur.trim()); cur = ''; } else cur += ch; } o.push(cur.trim()); return o; };
  return (hasHead ? lines.slice(1) : lines).map((l) => {
    const c = split(l);
    const domain = (iSite >= 0 ? c[iSite] : c.find((x) => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(x)) || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const fixed = iLink >= 0 && c[iLink] ? { home: (iHome >= 0 && c[iHome]) || `https://${domain}/`, link: c[iLink], text: iText >= 0 ? c[iText] : '', id: iId >= 0 ? c[iId] : '' } : null;
    return { domain, group: (iGroup >= 0 && c[iGroup]) || args.group || 'site', fixed };
  }).filter((s) => s.domain);
}

// read a clicks.csv written by this script (for --merge)
function readCsv(file) {
  const txt = fs.readFileSync(file, 'utf8'); const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"' && txt[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [h, ...body] = rows;
  const num = new Set(['designed_label']); const bool = new Set(['href_changed_before_click', 'without_reached_link', 'with_reached_link', 'truth_hijack', 'truth_hijack_strict', 'tc_predicted_hijack', 'protected', 'restored']);
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, bool.has(k) ? r[i] === '1' : num.has(k) && r[i] !== '' ? Number(r[i]) : r[i]])));
}

// main: the overall plan.
//   1. --merge: just join the results of several runs.
//   2. otherwise: for each site (or each generated page) pick the links, then for each link run trial() without
//      and with TruthClick, judge() them, save the evidence, and finally write clicks.csv + SUMMARY.md.
async function main() {
  if (args.merge) {
    // --merge dirA,dirB,... --out dir : join parallel runs (CSV rows and evidence folders) and rebuild SUMMARY.md
    const rows = [];
    fs.mkdirSync(path.join(OUT, 'evidence'), { recursive: true });
    for (const d of String(args.merge).split(',')) {
      const dir = path.resolve(d);
      if (path.resolve(dir) !== OUT) fs.cpSync(path.join(dir, 'evidence'), path.join(OUT, 'evidence'), { recursive: true });
      rows.push(...readCsv(path.join(dir, 'clicks.csv')));
    }
    const seen = new Set(); const uniq = rows.filter((r) => !seen.has(r.click_id) && seen.add(r.click_id));
    fs.writeFileSync(path.join(OUT, 'clicks.csv'), [COLS.join(','), ...uniq.map((r) => COLS.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n');
    fs.writeFileSync(path.join(OUT, 'SUMMARY.md'), summary(uniq));
    const m = metrics(uniq, 'outcome');
    console.log(`merged ${uniq.length} clicks into ${path.relative(ROOT, OUT)}: TP ${m.tp} FP ${m.fp} FN ${m.fn} TN ${m.tn}, F1 ${f3(m.F)}`);
    return;
  }
  fs.mkdirSync(path.join(OUT, 'evidence'), { recursive: true });
  let srv = null, items;
  const launchArgs = ['--no-first-run', '--no-default-browser-check', '--lang=en-US'];
  if (BENCH) {
    const { startServer } = await import('../bench/server.mjs');
    const s = await startServer(PORT); srv = s.srv;
    launchArgs.push(`--host-resolver-rules=MAP *.test 127.0.0.1:${PORT}`, '--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable,HttpsFirstModeV2ForTypicallySecureUsers');
    const split = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'split73.json'), 'utf8')).split; // 7:3 = 168 training / 72 validation
    items = s.cases.filter((c) => BENCH === 'all' || (split[c.id] || c.split) === BENCH)
      .filter((c) => !args.only || String(args.only).split(',').some((o) => c.id.startsWith(o)))
      .map((c) => ({ bench: c, domain: c.site, group: (split[c.id] === 'pilot' ? 'training' : 'validation') }));
  } else items = readSites(path.resolve(String(args.list)));
  const browser = await chromium.launch({ executablePath: CHROME, headless: !args.headed, args: launchArgs });
  const ua = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browser.version()} Safari/537.36`;
  const rows = [];
  const save = () => {
    fs.writeFileSync(path.join(OUT, 'not-clicked.csv'), ['click_id,site,link,reason', ...skipped.map((k) => [k.id, k.site, k.link, k.why].map(csvCell).join(','))].join('\n') + '\n');
    const csv = [COLS.join(','), ...rows.map((r) => COLS.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n';
    for (let i = 0; ; i++) { try { fs.writeFileSync(path.join(OUT, 'clicks.csv'), csv); fs.writeFileSync(path.join(OUT, 'SUMMARY.md'), summary(rows)); return; } catch (e) { if (i >= 9) throw e; const t = Date.now() + 1000; while (Date.now() < t); } }
  };
  let nSites = 0;
  for (const it of items) {
    if (nSites >= N) break;
    if (!BENCH && ADULT.test(it.domain)) { console.log(`refused ${it.domain} (adult rule)`); continue; }
    try {
      let home, targets;
      if (BENCH) {
        home = it.bench.url;
        // probe: the original href of the goal element, recorded at DOMContentLoaded in a clean visit
        const probe = await newCtx(browser, ua, false);
        try {
          const p = await probe.newPage(); await p.goto(home, { waitUntil: 'domcontentloaded', timeout: 15000 }); await sleep(PRE);
          const loc = await p.evaluate(() => window.__ctRec.locate(null, null, '#goal'));
          targets = [{ url: home, selector: '#goal', orig: loc && loc.hrefAtLoad, text: '#goal ' + (loc && loc.tag ? loc.tag.toLowerCase() : '') }];
        } finally { await probe.close().catch(() => {}); }
      } else if (it.fixed) {
        // a given link (manual-test row): click exactly that link, located by its original href, URL or text.
        // Home pages change (news articles roll off), so a probe visit checks the link is still there; if it is
        // gone, the largest visible same-site link is clicked instead and the row is marked "substituted".
        home = it.fixed.home;
        const want = { url: home, orig: new URL(it.fixed.link, home).href, text: (it.fixed.text || '').replace(/\s+/g, ' ').slice(0, 60) };
        targets = [want];
        if (!args['no-substitute']) {
          const probe = await newCtx(browser, ua, false);
          try {
            const p = await probe.newPage(); p.on('dialog', (d) => d.dismiss().catch(() => {}));
            await p.goto(home, { waitUntil: 'domcontentloaded', timeout: 25000 }); await sleep(PRE);
            const loc = await p.evaluate(([o, t]) => window.__ctRec && window.__ctRec.locate(o, t, null), [want.orig, want.text]).catch(() => null);
            if (loc && !(loc.found && loc.visible)) {
              const c = (await p.evaluate(([k, h]) => window.__ctRec.candidates(k, h), [1, siteOfHost(new URL(home).hostname)]).catch(() => []))[0]; // same site as the list says, even if the page redirected
              if (c) { targets = [{ ...c, url: p.url(), substituted_for: want.orig, why_substituted: loc.why }]; console.log(`  ${it.domain}: original link gone (${loc.why}); clicking ${c.orig} instead`); }
            }
          } catch (_) {} finally { await probe.close().catch(() => {}); }
        }
      } else {
        const probe = await newCtx(browser, ua, false);
        try {
          const p = await probe.newPage(); p.on('dialog', (d) => d.dismiss().catch(() => {}));
          const resp = await p.goto(`https://${it.domain}/`, { waitUntil: 'domcontentloaded', timeout: 25000 });
          if (!resp || resp.status() >= 400) throw new Error('status ' + (resp ? resp.status() : 0));
          await sleep(PRE); home = p.url();
          const homeSite = siteOf(home);
          targets = (await p.evaluate(([k, h]) => window.__ctRec.candidates(k, h), [K, homeSite])).map((c) => ({ ...c, url: home }));
        } finally { await probe.close().catch(() => {}); }
        if (!targets.length) { console.log(`skip ${it.domain} (no visible same-site links)`); skipped.push({ id: it.domain, site: it.domain, link: '', why: 'no visible same-site links' }); continue; }
      }
      const slug = it.bench ? it.bench.id : ((it.fixed && it.fixed.id ? it.fixed.id + '-' : '') + it.domain).replace(/[^a-z0-9.-]/gi, '_');
      const dir = path.join(OUT, 'evidence', slug); fs.mkdirSync(dir, { recursive: true });
      let used = 0;
      for (let i = 0; i < targets.length; i++) {
        const tg = targets[i];
        const id = it.bench ? it.bench.id : it.fixed && it.fixed.id ? `${it.fixed.id}:${it.domain}` : `${it.domain}#${i + 1}`;
        const base = path.join(dir, `c${i + 1}`);
        const none = await trial(browser, ua, tg, false, base);
        const wit = await trial(browser, ua, tg, true, base);
        if (!none.clicked || !wit.clicked) {
          const why = none.error || none.why || wit.error || wit.why || 'not clicked';
          console.log(`  ${id}: not clicked in both runs (${why})`);
          skipped.push({ id, site: it.domain, link: tg.orig || '', why });
          fs.writeFileSync(`${base}-not-clicked.json`, JSON.stringify({ site: it.domain, click_id: id, target: tg, why, without: none, with: wit }, null, 1));
          continue;
        }
        const j = judge(none, wit);
        const evidence = path.relative(OUT, `${base}.json`).split(path.sep).join('/');
        fs.writeFileSync(`${base}.json`, JSON.stringify({ site: it.domain, click_id: id, designed_label: it.bench ? it.bench.label : null, target: tg, without: none, with: wit, judgement: { ...j, best: undefined } }, null, 1));
        rows.push(row(it.domain, it.group, id, it.bench ? it.bench.label : '', tg, none, wit, j, evidence));
        used++;
        console.log(`  ${id}: truth=${j.truth ? 'HIJACK' : 'clean'}${j.truthStrict ? '' : j.truth ? '(with-run)' : ''} TruthClick=${j.decision} -> ${j.outcome}${none.unwanted.length ? '  [' + none.unwanted[0].slice(0, 70) + ']' : ''}`);
      }
      if (used) nSites++;
      save();
    } catch (e) { console.log(`skip ${it.domain} (${String(e.message || e).slice(0, 80)})`); skipped.push({ id: it.domain, site: it.domain, link: '', why: String(e.message || e).slice(0, 120) }); save(); }
  }
  save();
  await browser.close();
  if (srv) srv.close();
  const m = metrics(rows, 'outcome');
  console.log(`\nwrote ${path.relative(ROOT, OUT)}/clicks.csv and SUMMARY.md: ${rows.length} clicks, TP ${m.tp} FP ${m.fp} FN ${m.fn} TN ${m.tn}, F1 ${f3(m.F)}, FPR ${f3(m.FPR)}, FNR ${f3(m.FNR)}`);
}
process.on('unhandledRejection', (e) => console.error('unhandled', String(e).slice(0, 200)));
main().catch((e) => { console.error(e); process.exit(1); });
