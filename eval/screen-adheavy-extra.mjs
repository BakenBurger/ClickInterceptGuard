// Screens MORE ad-heavy sites that load pop-up / pop-under ad networks, for the 7:3-split rerun (split73).
// Same EasyList pop-up-network HTML check as eval/pick-adsites.mjs (home page fetched as plain HTML, no JavaScript,
// nothing clicked), plus a strict content screen (excluded categories, gambling and infrastructure sites) applied BEFORE any browser
// run. Sources: (1) the unused rows of data/adsites-candidates-adheavy.csv, (2) Tranco ranks after the earlier
// screening (default from 18953).
// A candidate is dropped when:
//   adult-domain   an adult term (several languages) is in the domain
//   adult-meta     RTA label, rating=adult/mature/RTA/restricted meta tag, or isFamilyFriendly=false
//   adult-text     an adult term is in <title>, meta description/keywords or og:title/og:description
//   adult-body     adult terms appear >= 3 times anywhere in the HTML (e.g. link lists to adult sites)
//   adult-network  the page uses an adult-only ad network (TrafficStars, JuicyAds, BongaCams, ...)
//   gambling       betting/casino term in the domain or title/description
//   infra          random-string / cdn-like host, an ad-network or parked landing page (title), fewer than 8 links, or no <title>
//   weak-network   only display/native/affiliate networks that never opened a pop-up in earlier runs
// Usage: node eval/screen-adheavy-extra.mjs [--start 18953] [--maxrank 120000] [--want 60] [--conc 40] [--minutes 90]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const START = Number(args.start || 18953), MAXRANK = Number(args.maxrank || 120000), WANT = Number(args.want || 60), CONC = Number(args.conc || 40);
const DEADLINE = Date.now() + Number(args.minutes || 90) * 60000;
// --out: where to write the kept sites (default: the 39-site extra list of 11 Dec); the dropped list goes next to it
const OUT = path.resolve(args.out || path.join(ROOT, 'data', 'site-lists', 'sites-adheavy-extra.csv'));
const DROPPED = OUT.replace(/\.csv$/, '-dropped.csv');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
process.on('uncaughtException', (e) => process.stdout.write(`(ignored uncaught: ${String(e.message || e).slice(0, 80)})\n`));
process.on('unhandledRejection', () => {});

const ADULT = /porn|sex|xxx|hentai|nsfw|adult|\bcams?\b|webcam|camgirl|nude|naked|erotic|erotik|milf|onlyfans|escort|xvideo|xnxx|xhamster|redtube|youjizz|fuck|boob|tits|lesbian|fetish|hardcore|bokep|ngentot|jilbab|chudai|antarvasna|kamababa|kamuk|desikahani|masala|\bmms\b|\bjav\b|\bav\s?(?:idol|actress)|yaoi|yuri|ecchi|\br-?18\b|18\+|18禁|doujin|lewd|smut|\bfap|leaked|rule34|stripchat|chaturbate|sexo|sesso|seks|phim\s?sex|порно|секс|эрот|интим|色情|成人|黄色|无码|無碼|av女優|アダルト|エロ|야동|성인|섹스|เย็ด|โป๊|หนังโป๊|ثقافة جنسية|سكس|نيك/i;
const ADULT_DOMAIN = /porn|sex|xxx|hentai|nsfw|adult|cam|nude|naked|erot|milf|xvideo|xnxx|xham|fuck|boob|tits|lesb|fetish|bokep|chudai|kama|desi|masala|mms|jav|yaoi|ecchi|r18|doujin|lewd|fap|leak|rule34|nude|hot|babe|girl|tube|porno|sexo|seks|av-|avjb|69/i;
const ADULT_META = /RTA-5042-1996-1400-1577-RTA|<meta[^>]+name=["']?rating["']?[^>]+content=["']?(adult|mature|RTA|restricted|18)|isFamilyFriendly["']?\s*:\s*["']?false/i;
const GAMBLING = /\bbet|bet\b|betting|casino|kasino|slot|poker|judi|togel|baccarat|sportsbook|jackpot|1xbet|1win|melbet|mostbet|parimatch|baji|krikya|jeet|babu88|roulette|bookmaker|apuestas|scommesse|ставк|казино|博彩|赌|娱乐城|카지노|토토/i;
const ADULT_NETS = new Set(['tsyndicate.com', 'juicyads.com', 'jads.co', 'bongacams.com', 'traffichaus.com', 'xlivrdr.com', 'adtng.com', 'twinrdengine.com', 'xxxjmp.com', 'go-srv.com', 'reebr.com', 'trafficjunky.net', 'trafficjunky.com', 'ero-advertising.com', 'stripchat.com', 'chaturbate.com', 'awempire.com', 'livejasmin.com', 'crakrevenue.com', 'holahupa.com']);
const WEAK = new Set(['adform.net', 'creativecdn.com', 'mgid.com', 'innovid.com', 'adnxs-simple.com', 'looksmart.com', 'ligatus.com', 'shortpixel.ai', 'adzerk.net', 'redirectingat.com',
  'postaffiliatepro.com', 'connexity.net', 'eskimi.com', 'audrte.com', 'adtelligent.com', 'adentifi.com', 's.id', 'content-loader.com', 'css-load.com', 'webgains.com', 'clicktripz.com',
  'totaladblock.com', 'admitad.com', 'a-ads.com', 'adglare.net', 'eacdn.com', 'entainpartners.com', 'trafficdok.com']);
const CATEGORY = /manga|manhwa|manhua|comic|webtoon|anime|donghua|movie|film|cinema|series|episode|watch|stream|tv\b|live|sport|football|soccer|cricket|torrent|magnet|download|upload|file|apk|mod|game|shorten|short link|link|subtitle|drama|novel|pdf|book/i;

// EasyList pop-up domains (same parsing as pick-adsites.mjs)
const easy = fs.readFileSync(path.join(ROOT, 'data', 'easylist.txt'), 'utf8');
const version = (easy.match(/^! Version: (\S+)/m) || [])[1];
const POP = new Set();
let section = '';
for (const line of easy.split('\n')) {
  if (line.startsWith('! *** easylist:')) { section = line; continue; }
  if (!/adservers_popup\.txt/.test(section)) continue;
  const m = line.trim().match(/^\|\|([a-z0-9.-]+)\^\$(.*)$/i);
  if (m && /(^|,)popup(,|$)/.test(m[2]) && !/domain=/.test(m[2]) && !['doubleclick.net', 'html-load.com'].includes(m[1].toLowerCase())) POP.add(m[1].toLowerCase());
}
const popDomainOf = (host) => { const p = host.split('.'); for (let i = 0; i < p.length - 1; i++) { const d = p.slice(i).join('.'); if (POP.has(d)) return d; } return null; };

// random-string / cdn-like host: digits mixed into a short label, cdn/static/srv words, or a long label with few vowels
function infraHost(domain) {
  const label = domain.split('.')[0];
  if (/cdn|static|srv|track|redir|cloudfront|-load|adserv/.test(label)) return true;
  if (/\d/.test(label) && /[a-z]/.test(label) && label.length <= 6) return true;
  if (/^[a-z0-9]{8,}$/.test(label) && (label.match(/[aeiou]/g) || []).length / label.length < 0.2) return true;
  if (/^xn--/.test(label)) return false;
  return false;
}
const metaOf = (html, re) => [...html.matchAll(re)].map((m) => m[1]).join(' ');
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"');

const used = new Set();
for (const f of ['sites-adheavy.csv', 'sites-normal.csv', ...('out' in args ? ['sites-adheavy-extra.csv', 'sites-adheavy-extra-dropped.csv'] : [])]) for (const l of (fs.existsSync(path.join(ROOT, 'data', 'site-lists', f)) ? fs.readFileSync(path.join(ROOT, 'data', 'site-lists', f), 'utf8') : '').split('\n')) if (l && !l.startsWith('#')) used.add(l.split(',')[1]);
const queue = [];
// data/adsites-candidates-adheavy.csv (raw EasyList/Tranco candidates) is not in the repo; without it only Tranco ranks are screened.
const CAND = path.join(ROOT, 'data', 'adsites-candidates-adheavy.csv');
for (const l of (fs.existsSync(CAND) ? fs.readFileSync(CAND, 'utf8') : '').split('\n')) {
  if (!l || l.startsWith('#')) continue;
  const [rank, domain] = l.split(',');
  if (!used.has(domain)) queue.push({ rank: Number(rank), domain, src: 'old-candidates' });
}
const tr = fs.readFileSync(path.join(ROOT, 'data', 'top-1m.csv'), 'utf8').split('\n').slice(START - 1, MAXRANK);
// --catdomain: only Tranco domains whose name points to a category known for pop-unders (manga/anime readers, free
// movie/TV/sports streaming, torrents, file hosts, link shorteners, APK/mod and free game sites)
const CATDOMAIN = /mang|manhw|manhu|anime|anim[ae]|toon|comic|kiss|movie|movi|film|flix|cine|series|drama|watch|stream|sport|soccer|footb|cricket|live|tv|torrent|magnet|pirat|yts|1337|apk|mod|game|games|crack|shrt|short|link|ouo|adf|file|upload|drive|share|mega|subs|sub|hd|4k|720|1080|episode|novel|scan/i;
for (const l of tr) { const [rank, domain] = l.trim().split(','); if (domain && !used.has(domain) && (!('catdomain' in args) || CATDOMAIN.test(domain))) queue.push({ rank: Number(rank), domain, src: 'tranco' }); }

const kept = [], dropped = [];
let next = 0, checked = 0, fetched = 0, lastRank = 0;
const drop = (c, reason, nets = []) => { dropped.push({ ...c, reason, nets }); };
const save = () => {
  const ks = [...kept].sort((a, b) => (b.cat - a.cat) || (a.rank - b.rank));
  fs.writeFileSync(OUT, [`# split73 extra ad-heavy pop-network sites; EasyList ${version}; unused rows of adsites-candidates-adheavy.csv + Tranco 382KL ranks ${START}-${lastRank}${'catdomain' in args ? ' (only domains with a category word, --catdomain)' : ''}; checked ${checked}, html ${fetched}; strict adult/gambling/infra screen (eval/screen-adheavy-extra.mjs); category-matching sites first`,
    ...ks.map((k) => `${k.rank},${k.domain},${k.nets.join(' ')}`)].join('\n') + '\n');
  fs.writeFileSync(DROPPED, ['rank,domain,source,reason,networks', ...dropped.filter((d) => d.reason !== 'no-pop-network').sort((a, b) => a.rank - b.rank).map((d) => `${d.rank},${d.domain},${d.src},${d.reason},${d.nets.join(' ')}`)].join('\n') + '\n');
};

async function check(c) {
  const { domain } = c;
  if (popDomainOf(domain)) return drop(c, 'infra (ad network domain)');
  if (ADULT_DOMAIN.test(domain)) return drop(c, 'adult-domain');
  if (GAMBLING.test(domain)) return drop(c, 'gambling');
  if (infraHost(domain)) return drop(c, 'infra (random/cdn-like host)');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`https://${domain}/`, { headers: { 'user-agent': UA, accept: 'text/html' }, redirect: 'follow', signal: ctl.signal });
    if (!r.ok || !/html/i.test(r.headers.get('content-type') || '')) return c.src === 'old-candidates' ? drop(c, 'unreachable') : undefined;
    const html = (await r.text()).slice(0, 2_000_000);
    fetched++;
    const nets = new Set();
    for (const m of html.matchAll(/(?:https?:)?\/\/([a-z0-9][a-z0-9.-]*\.[a-z]{2,})/gi)) { const d = popDomainOf(m[1].toLowerCase()); if (d) nets.add(d); }
    for (const m of html.matchAll(/["'`]([a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.[a-z]{2,})["'`]/gi)) { const d = popDomainOf(m[1].toLowerCase()); if (d) nets.add(d); }
    if (!nets.size) return c.src === 'old-candidates' ? drop(c, 'no-pop-network') : undefined;
    const n = [...nets];
    const finalHost = (() => { try { return new URL(r.url).hostname; } catch (_) { return domain; } })();
    if (ADULT_DOMAIN.test(finalHost)) return drop(c, 'adult-domain (redirect target)', n);
    if (ADULT_META.test(html)) return drop(c, 'adult-meta', n);
    const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
    const text = decode([title, metaOf(html, /<meta[^>]+(?:name|property)=["']?(?:description|keywords|og:title|og:description|twitter:title|twitter:description)["']?[^>]+content=["']([^"']*)/gi),
      metaOf(html, /<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["']?(?:description|keywords|og:title|og:description)/gi)].join(' '));
    if (ADULT.test(text)) return drop(c, 'adult-text', n);
    const body = html.match(new RegExp(ADULT.source, 'gi')) || [];
    if (body.length >= 3) return drop(c, `adult-body (${body.length} terms)`, n);
    if (n.some((d) => ADULT_NETS.has(d))) return drop(c, 'adult-network', n);
    if (GAMBLING.test(text)) return drop(c, 'gambling', n);
    if (!title) return drop(c, 'infra (no title)', n);
    if (/surveza|monetag|propeller|adsterra|ad-?maven|exoclick|popads|popcash|hilltop|clickadu|galaksion|richads|adcash|onclicka|parked|domain (is )?for sale/i.test(title)) return drop(c, 'infra (ad-network / parked page)', n);
    if ((html.match(/<a\s[^>]*href=/gi) || []).length < 8) return drop(c, 'infra (fewer than 8 links: not a publisher page)', n);
    const strong = n.filter((d) => !WEAK.has(d));
    if (!strong.length) return drop(c, 'weak-network', n);
    kept.push({ ...c, nets: strong, cat: CATEGORY.test(text + ' ' + domain) ? 1 : 0 });
    process.stdout.write(`keep ${c.rank} ${domain} -> ${strong.join(' ')}${CATEGORY.test(text + ' ' + domain) ? ' [cat]' : ''}\n`);
    save();
  } catch (_) {
    if (c.src === 'old-candidates') drop(c, 'unreachable');
  } finally { clearTimeout(timer); }
}

async function worker() {
  while (kept.length < WANT && next < queue.length && Date.now() < DEADLINE) {
    const c = queue[next++];
    if (c.src === 'tranco') lastRank = Math.max(lastRank, c.rank);
    await check(c);
    if (++checked % 1000 === 0) { process.stdout.write(`... checked ${checked} (rank ${lastRank}), html ${fetched}, kept ${kept.length}, dropped ${dropped.filter((d) => d.reason !== 'no-pop-network').length}\n`); save(); }
  }
}
await Promise.all(Array.from({ length: CONC }, worker));
save();
console.log(`wrote ${OUT}: ${kept.length} kept; ${DROPPED}: ${dropped.filter((d) => d.reason !== 'no-pop-network').length} dropped; checked ${checked} (Tranco up to rank ${lastRank})`);
process.exit(0);
