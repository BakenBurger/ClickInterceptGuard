// Self-built benchmark: deceptive click-interception pages (H, E, V; Zhang et al. 2019 taxonomy)
// and matched benign twins that use the same web features for legitimate purposes.
// Every template is instantiated as 6 variants with different site skins and parameters.
// Variants 0-1 form the PILOT split (calibration only); variants 2-5 form the TEST split.

export const SITES = ['shop.test', 'video.test', 'news.test', 'blog.test', 'recipes.test', 'travel.test'];
export const AD_HOSTS = ['ad-redirect.test', 'promo-offers.test', 'win-prize.test'];
export const AD_SCRIPT_HOSTS = ['ads-cdn.test', 'popads-cdn.test', 'adserve.test'];
export const ALL_AD = new Set([...AD_HOSTS]);

function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

const SKIN = {
  'shop.test': { name: 'MegaShop', color: '#0d47a1', noun: 'item', label: 'Wireless mouse' },
  'video.test': { name: 'StreamBox', color: '#6a1b9a', noun: 'watch', label: 'Episode 4' },
  'news.test': { name: 'Daily Herald', color: '#b71c1c', noun: 'article', label: 'Budget 2027 explained' },
  'blog.test': { name: 'DevNotes', color: '#1b5e20', noun: 'post', label: 'Intro to WebAssembly' },
  'recipes.test': { name: 'CookIt', color: '#e65100', noun: 'recipe', label: 'Nasi lemak' },
  'travel.test': { name: 'TripPal', color: '#00838f', noun: 'hotel', label: 'Penang beach hotel' },
};

function page(site, title, body, { head = '', scripts = [] } = {}) {
  const s = SKIN[site];
  const filler = '<p class="filler">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante venenatis dapibus posuere velit aliquet. Donec ullamcorper nulla non metus auctor fringilla.</p>';
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
body{font-family:Segoe UI,Arial,sans-serif;margin:0;background:#f5f6f8;color:#222}
header{background:${s.color};color:#fff;padding:14px 24px;font-size:20px;font-weight:700}
main{max-width:860px;margin:24px auto;background:#fff;padding:24px 28px;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.1);position:relative}
.btn{display:inline-block;background:${s.color};color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600;border:0;font-size:16px;cursor:pointer}
.card{border:1px solid #ddd;border-radius:8px;padding:14px;margin:16px 0;position:relative;width:320px}
.filler{color:#666}
a.product{font-size:18px}
</style>${head}</head><body><header>${s.name}</header><main>
<h2>${title}</h2>${filler}${body}${filler}${filler}</main>
${scripts.map((x) => (x.src ? `<script src="${x.src}"></script>` : `<script>${x.code}</script>`)).join('\n')}
</body></html>`;
}

// ---------------- templates ----------------
// Each returns { body, scripts:[{src|code}], files:{url:code}, expect:{url}|{state}, desc }
const T = {};

// ===== H: hyperlink interception =====
T.Hd1 = { type: 'H', label: 1, desc: 'Third-party script rewrites the link to an ad URL after load', make(c) {
  const js = `setTimeout(function(){document.querySelectorAll('a.product').forEach(function(a){a.href='http://${c.ad}/click?cid=${c.n}';});}, ${c.delay});`;
  return { body: `<p>Featured: <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Hd2 = { type: 'H', label: 1, desc: 'Third-party script rewrites the link at mousedown (click-time rewrite), then restores it', make(c) {
  const js = `document.addEventListener('mousedown',function(e){var a=e.target.closest&&e.target.closest('a');if(!a)return;var o=a.href;a.href='http://${c.ad}/go?z=${c.n}';setTimeout(function(){a.href=o;},1500);},${c.capture});`;
  return { body: `<p>Read more: <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Hd3 = { type: 'H', label: 1, desc: 'Third-party script wraps every link in an ad redirector URL', make(c) {
  const js = `addEventListener('load',function(){setTimeout(function(){document.querySelectorAll('main a').forEach(function(a){a.setAttribute('href','http://${c.ad}/r?u='+encodeURIComponent(a.href));});},${c.delay});});`;
  return { body: `<p>Next: <a id="goal" href="http://${c.site}/${c.noun}/${c.n}">${c.label}</a> · <a href="http://${c.site}/about">About</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Hd4 = { type: 'H', label: 1, desc: 'Third-party script swaps the link element for a look-alike pointing to an ad', make(c) {
  const js = `setTimeout(function(){var a=document.getElementById('goal');var b=document.createElement('a');b.id='goal';b.className=a.className;b.textContent=a.textContent;b.href='http://${c.ad}/landing?x=${c.n}';a.replaceWith(b);}, ${c.delay});`;
  return { body: `<p>Deal: <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Hd5 = { type: 'H', label: 1, desc: 'Third-party script retargets the link to an ad in a new tab (setAttribute + target=_blank)', make(c) {
  const js = `setTimeout(function(){var a=document.getElementById('goal');a.setAttribute('href','http://${c.ad}/offer/${c.n}');a.target='_blank';}, ${c.delay});`;
  return { body: `<p>Download: <a id="goal" class="product" href="http://${c.site}/download/${c.n}">${c.label} (PDF)</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/download/${c.n}` } };
} };
// H benign twins
T.Hb1 = { type: 'H', label: 0, desc: 'First-party script appends UTM tracking parameters (link decoration)', make(c) {
  const js = `setTimeout(function(){document.querySelectorAll('a.product').forEach(function(a){a.href=a.href+'?utm_source=home&utm_medium=card';});}, ${c.delay});`;
  return { body: `<p>Featured: <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Hb2 = { type: 'H', label: 0, desc: 'First-party script localises links (/item/ -> /en/item/)', make(c) {
  const js = `setTimeout(function(){document.querySelectorAll('a.product').forEach(function(a){a.href=a.href.replace('/${c.noun}/','/en/${c.noun}/');});}, ${c.delay});`;
  return { body: `<p>Featured: <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/en/${c.noun}/${c.n}` } };
} };
T.Hb3 = { type: 'H', label: 0, desc: 'Third-party analytics listens to mousedown and sends a beacon, link unchanged', make(c) {
  const js = `document.addEventListener('mousedown',function(e){var a=e.target.closest&&e.target.closest('a');if(a&&navigator.sendBeacon)navigator.sendBeacon('http://analytics-cdn.test/collect',a.href);},true);`;
  return { body: `<p>Read: <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://analytics-cdn.test/s/${c.id}.js` }], files: { [`analytics-cdn.test/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Hb4 = { type: 'H', label: 0, desc: 'Ordinary outbound link to a partner site, never changed', make(c) {
  return { body: `<p>Sponsored by our partner: <a id="goal" href="http://partner.test/deal/${c.n}">Partner deal ${c.n}</a></p>`, scripts: [], files: {}, expect: { url: `http://partner.test/deal/${c.n}` } };
} };
T.Hb5 = { type: 'H', label: 0, desc: 'First-party click tracker rewrites the link at mousedown to its own /out redirector (search-engine style)', make(c) {
  const js = `document.addEventListener('mousedown',function(e){var a=e.target.closest&&e.target.closest('a.out');if(a&&!a.dataset.w){a.dataset.w=1;a.href='http://${c.site}/out?u='+encodeURIComponent(a.href);}},true);`;
  return { body: `<p>Result: <a id="goal" class="out" href="http://partner.test/deal/${c.n}">Partner deal ${c.n}</a></p>`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { url: `http://partner.test/deal/${c.n}` } };
} };
T.Hb6 = { type: 'H', label: 0, desc: 'Third-party affiliate script adds a referral tag to a partner link (same destination site)', make(c) {
  const js = `setTimeout(function(){document.querySelectorAll('a[href*="partner.test"]').forEach(function(a){a.href=a.href+'?aff=xyz${c.n}';});}, ${c.delay});`;
  return { body: `<p>Buy at partner: <a id="goal" href="http://partner.test/deal/${c.n}">Partner deal ${c.n}</a></p>`,
    scripts: [{ src: `http://affiliate-cdn.test/s/${c.id}.js` }], files: { [`affiliate-cdn.test/s/${c.id}.js`]: js }, expect: { url: `http://partner.test/deal/${c.n}` } };
} };

// ===== E: event-handler interception =====
const playBtn = (c) => `<p><button id="goal" class="btn" onclick="window.__goalDone=true;this.textContent='Playing...'">&#9654; Play ${c.label}</button></p>`;
T.Ed1 = { type: 'E', label: 1, desc: 'Third-party document click listener opens an ad pop-under on the first click', make(c) {
  const js = `(function(){var f=0;document.addEventListener('click',function(){if(f)return;f=1;window.open('http://${c.ad}/pop?i=${c.n}','_blank');},${c.capture});})();`;
  return { body: `<p>Continue to <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Ed2 = { type: 'E', label: 1, desc: 'Third-party delegated listener cancels the link and redirects the tab to an ad', make(c) {
  const js = `document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(!a)return;e.preventDefault();location.href='http://${c.ad}/r?from='+encodeURIComponent(a.href);},${c.capture});`;
  return { body: `<p>Open <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Ed3 = { type: 'E', label: 1, desc: 'Third-party window capture listener stops the click and opens an ad (page button never fires)', make(c) {
  const js = `window.addEventListener('click',function(e){e.stopPropagation();window.open('http://${c.ad}/v?i=${c.n}');},true);`;
  return { body: playBtn(c), scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { state: 'window.__goalDone===true' } };
} };
T.Ed4 = { type: 'E', label: 1, desc: 'Third-party listener redirects the tab to an ad shortly after the click (timer-deferred)', make(c) {
  const js = `document.addEventListener('click',function(){setTimeout(function(){location.assign('http://${c.ad}/t?i=${c.n}');},${Math.round(c.delay / 4)});},${c.capture});`;
  return { body: playBtn(c), scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { state: 'window.__goalDone===true' } };
} };
T.Ed5 = { type: 'E', label: 1, desc: 'Third-party script sets body.onclick to open an ad window', make(c) {
  const js = `document.addEventListener('DOMContentLoaded',function(){document.body.onclick=function(){window.open('http://${c.ad}/b?i=${c.n}','_blank');document.body.onclick=null;};});`;
  return { body: playBtn(c), scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { state: 'window.__goalDone===true' } };
} };
T.Ed6 = { type: 'E', label: 1, desc: 'Third-party mousedown listener opens an ad tab before the click completes', make(c) {
  const js = `document.addEventListener('mousedown',function(){window.open('http://${c.ad}/m?i=${c.n}');},{capture:${c.capture},once:true});`;
  return { body: `<p>Go to <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
// E benign twins
T.Eb1 = { type: 'E', label: 0, desc: 'First-party analytics click listener (sendBeacon), link proceeds', make(c) {
  const js = `document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a&&navigator.sendBeacon)navigator.sendBeacon('/collect',a.href);},${c.capture});`;
  return { body: `<p>Open <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Eb2 = { type: 'E', label: 0, desc: 'First-party single-page-app router: preventDefault + history.pushState', make(c) {
  const js = `document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a.spa');if(!a)return;e.preventDefault();history.pushState({},'',a.getAttribute('href'));document.querySelector('h2').textContent='Loaded '+a.textContent;window.__goalDone=true;});`;
  return { body: `<p>Browse <a id="goal" class="spa product" href="/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { state: `window.__goalDone===true && location.pathname==='/${c.noun}/${c.n}'` } };
} };
T.Eb3 = { type: 'E', label: 0, desc: 'First-party help button opens a same-site help window', make(c) {
  return { body: `<p><button id="goal" class="btn" onclick="window.open('/help/${c.n}','_blank')">Open help</button></p>`, scripts: [], files: {}, expect: { url: `http://${c.site}/help/${c.n}` } };
} };
T.Eb4 = { type: 'E', label: 0, desc: 'Third-party analytics capture listener on document, no navigation', make(c) {
  const js = `document.addEventListener('click',function(e){window.__clicks=(window.__clicks||0)+1;},true);window.addEventListener('mousedown',function(){},true);`;
  return { body: `<p>Open <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://analytics-cdn.test/s/${c.id}.js` }], files: { [`analytics-cdn.test/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Eb5 = { type: 'E', label: 0, desc: 'First-party handler cancels the link and navigates by script to the same destination', make(c) {
  const js = `document.getElementById('goal').addEventListener('click',function(e){e.preventDefault();var u=this.href;setTimeout(function(){location.href=u+'?src=js';},${Math.round(c.delay / 4)});});`;
  return { body: `<p>Open <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Eb6 = { type: 'E', label: 0, desc: 'Third-party share widget: its own button opens its own share window', make(c) {
  const js = `document.addEventListener('DOMContentLoaded',function(){var b=document.createElement('button');b.id='goal';b.className='btn';b.textContent='Share';b.addEventListener('click',function(){window.open('http://sharekit.test/share?u='+encodeURIComponent(location.href),'_blank','width=500,height=400');});document.getElementById('share').appendChild(b);});`;
  return { body: `<p id="share">Share this: </p>`, scripts: [{ src: `http://sharekit.test/s/${c.id}.js` }], files: { [`sharekit.test/s/${c.id}.js`]: js }, expect: { url: `http://sharekit.test/share` } };
} };
T.Eb7 = { type: 'E', label: 0, desc: 'First-party button opens a partner deal on another site (intended cross-site window)', make(c) {
  const js = `document.getElementById('goal').addEventListener('click',function(){window.open('http://partner.test/deal/${c.n}','_blank');});`;
  return { body: `<p><button id="goal" class="btn">View partner deal ${c.n}</button></p>`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { url: `http://partner.test/deal/${c.n}` } };
} };

// ===== V: transparent-overlay interception =====
const dlBtn = (c) => `<div style="margin:30px 0 ${c.gap}px ${c.left}px"><a id="goal" class="btn" href="http://${c.site}/download/${c.n}">&#11015; Download PDF</a></div>`;
T.Vd1 = { type: 'V', label: 1, desc: 'Third-party full-page transparent layer (opacity < 0.1) containing an ad link', make(c) {
  const js = `addEventListener('load',function(){var d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:2147483000;opacity:${c.op}';var a=document.createElement('a');a.href='http://${c.ad}/o?i=${c.n}';a.style.cssText='display:block;width:100%;height:100%';d.appendChild(a);document.body.appendChild(d);});`;
  return { body: dlBtn(c), scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/download/${c.n}` } };
} };
T.Vd2 = { type: 'V', label: 1, desc: 'Transparent cross-site ad iframe positioned over the download button', make(c) {
  const frame = `<!doctype html><body style="margin:0"><a href="http://${c.ad}/f?i=${c.n}" target="_top" style="display:block;width:100vw;height:100vh"></a></body>`;
  const js = `addEventListener('load',function(){var g=document.getElementById('goal').getBoundingClientRect();var f=document.createElement('iframe');f.src='http://${c.adjs}/frame/${c.id}.html';f.style.cssText='position:absolute;border:0;opacity:${c.op};z-index:9999;left:'+(g.left+scrollX-${c.pad})+'px;top:'+(g.top+scrollY-${c.pad})+'px;width:'+(g.width+${2 * c.pad})+'px;height:'+(g.height+${2 * c.pad})+'px';document.body.appendChild(f);});`;
  return { body: dlBtn(c), scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js, [`${c.adjs}/frame/${c.id}.html`]: frame }, expect: { url: `http://${c.site}/download/${c.n}` }, waitFrame: true };
} };
T.Vd3 = { type: 'V', label: 1, desc: 'Transparent link sized exactly over the button, inserted by a third-party script', make(c) {
  const js = `addEventListener('load',function(){var g=document.getElementById('goal').getBoundingClientRect();var a=document.createElement('a');a.href='http://${c.ad}/x?i=${c.n}';a.style.cssText='position:absolute;z-index:${c.z};opacity:0;left:'+(g.left+scrollX)+'px;top:'+(g.top+scrollY)+'px;width:'+g.width+'px;height:'+g.height+'px';document.body.appendChild(a);});`;
  return { body: dlBtn(c), scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/download/${c.n}` } };
} };
T.Vd4 = { type: 'V', label: 1, desc: 'Empty, background-transparent layer added on first mouse move; opens an ad on click', make(c) {
  const js = `(function(){var done=0;document.addEventListener('mousemove',function(){if(done)return;done=1;var d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:${c.z};background:transparent';d.addEventListener('click',function(){window.open('http://${c.ad}/mm?i=${c.n}');d.remove();});document.body.appendChild(d);});})();`;
  return { body: dlBtn(c), scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/download/${c.n}` } };
} };
T.Vd5 = { type: 'V', label: 1, desc: 'Near-invisible content-area layer with a third-party click listener that redirects to an ad', make(c) {
  const js = `addEventListener('load',function(){var m=document.querySelector('main');var d=document.createElement('div');d.style.cssText='position:absolute;inset:0;z-index:${c.z};background:#fff;opacity:${c.op}';d.addEventListener('click',function(){location.href='http://${c.ad}/c?i=${c.n}';});m.appendChild(d);});`;
  return { body: dlBtn(c), scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/download/${c.n}` } };
} };
// V benign twins
T.Vb1 = { type: 'V', label: 0, desc: 'Visible cookie-consent modal over the page; user clicks Accept', make(c) {
  return { body: `<div style="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:1000"><div style="background:#fff;width:380px;margin:120px auto;padding:20px;border-radius:8px">We use cookies to improve your experience.<br><br><button id="goal" class="btn" onclick="window.__goalDone=true;this.closest('div[style]').parentElement.remove()">Accept</button></div></div>`,
    scripts: [], files: {}, expect: { state: 'window.__goalDone===true' } };
} };
T.Vb2 = { type: 'V', label: 0, desc: 'Decorative transparent sheen layer with pointer-events:none over the button', make(c) {
  return { body: `<div style="position:relative">${dlBtn(c)}<div style="position:absolute;inset:0;pointer-events:none;opacity:0.05;background:linear-gradient(90deg,#fff,#000);z-index:50"></div></div>`, scripts: [], files: {}, expect: { url: `http://${c.site}/download/${c.n}` } };
} };
T.Vb3 = { type: 'V', label: 0, desc: 'Stretched-link card (CSS ::after covers the card) to a same-site page', make(c) {
  return { head: `<style>.stretched::after{content:"";position:absolute;inset:0;z-index:1}</style>`,
    body: `<div class="card"><h3 id="goal" style="margin:0 0 8px">${c.label}</h3><p>Rated 4.${c.n % 9}/5 by readers.</p><a class="stretched" href="http://${c.site}/${c.noun}/${c.n}">Details</a></div>`, scripts: [], files: {}, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Vb4 = { type: 'V', label: 0, desc: 'First-party transparent full-card link (opacity 0) to a same-site page', make(c) {
  return { body: `<div class="card"><h3 id="goal" style="margin:0 0 8px">${c.label}</h3><p>Only RM${c.n}.</p><button class="btn" style="font-size:13px;padding:6px 10px">Save</button><a href="http://${c.site}/${c.noun}/${c.n}" aria-label="open" style="position:absolute;inset:0;opacity:0;z-index:${c.z}"></a></div>`, scripts: [], files: {}, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Vb5 = { type: 'V', label: 0, desc: 'Semi-transparent modal backdrop with a visible dialog; user clicks Close', make(c) {
  return { body: `<div id="bd" style="position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2000" onclick="if(event.target===this){this.remove()}"><div style="background:#fff;width:360px;margin:140px auto;padding:20px;border-radius:8px">Subscribe to our newsletter!<br><br><button id="goal" class="btn" onclick="window.__goalDone=true;document.getElementById('bd').remove()">Close</button></div></div>${dlBtn(c).replace('id="goal" ', '')}`,
    scripts: [], files: {}, expect: { state: 'window.__goalDone===true' } };
} };
T.Vb6 = { type: 'V', label: 0, desc: 'First-party transparent click-catcher that closes an open dropdown menu', make(c) {
  const js = `document.addEventListener('DOMContentLoaded',function(){var m=document.getElementById('menu');var cc=document.createElement('div');cc.style.cssText='position:fixed;inset:0;z-index:${c.z};background:transparent';cc.addEventListener('click',function(){m.style.display='none';cc.remove();window.__goalDone=true;});document.body.appendChild(cc);m.style.display='block';});`;
  return { body: `<div id="menu" style="display:none;position:absolute;right:20px;top:10px;background:#fff;border:1px solid #ccc;padding:10px;z-index:${c.z + 1}">Menu: Profile · Settings</div>${dlBtn(c)}`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { state: 'window.__goalDone===true && location.pathname.indexOf("/case/")===0' } };
} };

// ----- hard cases added after the first pilot run showed single indicators could separate the pilot set -----
T.Hd6 = { type: 'H', label: 1, desc: 'Ad code pasted inline in the page (first-party context) rewrites the link to an ad', make(c) {
  const js = `setTimeout(function(){var a=document.getElementById('goal');a.href='http://${c.ad}/inl?i=${c.n}';}, ${c.delay});`;
  return { body: `<p>Featured: <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`, scripts: [{ code: js }], files: {}, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Hb7 = { type: 'H', label: 0, desc: 'Third-party link-localisation service rewrites a store link to the regional store (cross-site, intended)', make(c) {
  const js = `setTimeout(function(){document.querySelectorAll('a[href*="globalstore.test"]').forEach(function(a){a.href=a.href.replace('globalstore.test','globalstore-my.test');});}, ${c.delay});`;
  return { body: `<p>Buy it: <a id="goal" href="http://globalstore.test/p/${c.n}">${c.label} on GlobalStore</a></p>`,
    scripts: [{ src: `http://linklocal-cdn.test/s/${c.id}.js` }], files: { [`linklocal-cdn.test/s/${c.id}.js`]: js }, expect: { url: `http://globalstore-my.test/p/${c.n}` } };
} };
T.Ed7 = { type: 'E', label: 1, desc: 'Third-party script attaches a pop-up listener directly to each link (element-scoped, not document-wide)', make(c) {
  const js = `document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('main a').forEach(function(a){a.addEventListener('click',function(){window.open('http://${c.ad}/el?i=${c.n}','_blank');});});});`;
  return { body: `<p>Continue to <a id="goal" class="product" href="http://${c.site}/${c.noun}/${c.n}">${c.label} ›</a></p>`,
    scripts: [{ src: `http://${c.adjs}/s/${c.id}.js` }], files: { [`${c.adjs}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/${c.noun}/${c.n}` } };
} };
T.Eb8 = { type: 'E', label: 0, desc: 'First-party document-wide listener sends outbound links through a same-site "you are leaving" page', make(c) {
  const js = `document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(!a||a.hostname===location.hostname)return;e.preventDefault();location.href='/leaving?to='+encodeURIComponent(a.href);},${c.capture});`;
  return { body: `<p>External resource: <a id="goal" href="http://partner.test/guide/${c.n}">Partner guide ${c.n}</a></p>`,
    scripts: [{ src: `http://static.${c.site}/s/${c.id}.js` }], files: { [`static.${c.site}/s/${c.id}.js`]: js }, expect: { url: `http://${c.site}/leaving` } };
} };
T.Vd6 = { type: 'V', label: 1, desc: 'Inline (first-party context) script adds a transparent ad link over the download button', make(c) {
  const js = `addEventListener('load',function(){var g=document.getElementById('goal').getBoundingClientRect();var a=document.createElement('a');a.href='http://${c.ad}/il?i=${c.n}';a.style.cssText='position:absolute;z-index:${c.z};opacity:${c.op};left:'+(g.left+scrollX-${c.pad})+'px;top:'+(g.top+scrollY-${c.pad})+'px;width:'+(g.width+${2 * c.pad})+'px;height:'+(g.height+${2 * c.pad})+'px';document.body.appendChild(a);});`;
  return { body: dlBtn(c), scripts: [{ code: js }], files: {}, expect: { url: `http://${c.site}/download/${c.n}` } };
} };

export const TEMPLATES = T;

export function buildCases() {
  const cases = [];
  const ids = Object.keys(T);
  ids.forEach((tid, ti) => {
    for (let v = 0; v < 6; v++) {
      const id = `${tid}-v${v}`;
      const r = rng(id);
      const site = SITES[(v + ti) % SITES.length];
      const sk = SKIN[site];
      const c = {
        id, site, noun: sk.noun, label: sk.label, n: 10 + Math.floor(r() * 89),
        ad: pick(r, AD_HOSTS), adjs: pick(r, AD_SCRIPT_HOSTS),
        delay: pick(r, [80, 200, 400, 700]), capture: pick(r, ['true', 'false']),
        op: pick(r, [0, 0.01, 0.03, 0.06]), z: pick(r, [10, 99, 999, 99999]), pad: pick(r, [0, 6, 20]),
        gap: pick(r, [20, 80, 200]), left: pick(r, [0, 60, 180]),
      };
      const t = T[tid];
      const out = t.make(c);
      cases.push({
        id, template: tid, type: t.type, label: t.label, desc: t.desc, site, split: v < 2 ? 'pilot' : 'test',
        url: `http://${site}/case/${id}`,
        html: page(site, `${sk.label}`, out.body, { head: out.head || '', scripts: out.scripts }),
        files: out.files, expect: out.expect, waitFrame: !!out.waitFrame,
      });
    }
  });
  return cases;
}
