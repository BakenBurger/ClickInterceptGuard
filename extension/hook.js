// =====================================================================================================
//  READ THIS FIRST (plain-English guide to this file)
// =====================================================================================================
//  This is the "brain" of TruthClick. Chrome runs this file inside every web page (and every frame
//  inside a page) BEFORE the page's own scripts start. Because it runs first, it can quietly watch
//  what the page's scripts do.
//
//  The idea in one sentence: when you click, TruthClick checks whether a script has secretly changed
//  where your click goes; if it looks like a hijack it blocks it and sends you where you meant to go.
//
//  There are three kinds of click hijack (taken from Zhang et al., USENIX Security 2019):
//    H = Hyperlink: a script secretly changes a link's address (href), so the link goes to an ad.
//    E = Event handler: a script "listens" for your click and opens a pop-up or redirects the page.
//    V = Visual / transparent overlay: an invisible layer sits on top of the real button and
//        catches your click instead.
//
//  The file works in four steps (search for the "----------" section titles below):
//    (1) OBSERVE  - remember every link's original address, which script changed a link, which script
//                   added which element, and which script is listening for clicks.
//    (2) EXTRACT  - turn what was seen into yes/no "indicators" (1 = yes, 0 = no).
//                   Example for H: "did the link change?", "does it now go to another site?".
//    (3) SCORE    - score = (sum of weight x indicator) / (sum of weights). Always between 0 and 1.
//                   The weights come from config.js (found by grid search on the training pages).
//    (4) DECIDE   - score below "warn"         -> allow (do nothing)
//                   score between warn and act -> warn (show an orange message)
//                   score at or above "act"    -> neutralise (block it, red message)
//                   ...and then RESTORE: open the link the user really clicked, or pass the click
//                   to the real button under the invisible layer.
//
//  Words used a lot in this file:
//    "site" / "party"  - the website a URL belongs to, e.g. www.shop.com and img.shop.com are both
//                        "shop.com". A "third party" is any other site (for example an ad network).
//    "listener"        - a function a page script asks the browser to run when something happens
//                        (here: a click).
//    "hook"            - we replace a built-in browser function with our own version that first takes
//                        notes and then calls the original, so the page still works normally.
//    "toast"           - the small message box TruthClick shows in the top-right corner.
//    "[CIG]"           - old working name (Click Intent Guard). Kept in log lines so the test scripts
//                        still find them. Every scored event is printed as "[CIG] {...}" in the console.
// =====================================================================================================
/*
 * TruthClick - page-world hook (MV3, world: MAIN, run_at: document_start).
 *
 * Pipeline: (1) Observe  -> records original link targets, who registers click listeners,
 *                            who rewrites links / inserts elements, and the element stack at each click.
 *           (2) Extract  -> H (hyperlink), E (event-handler) and V (transparent overlay) indicators,
 *                            following the click-interception taxonomy of Zhang et al. (USENIX Sec 2019).
 *           (3) Score    -> S_m = sum(w_i * x_i) / sum(w_i) per module, in [0, 1].
 *           (4) Decide   -> allow (S < tau_warn), warn, or neutralise (S >= tau_act),
 *                            then restore the intended click where the target is known.
 * Every scored event is written to the console as "[CIG] {json}" so the evaluation harness can read it.
 */
// Everything is wrapped in one function that runs immediately, so our variables do not leak into the page
// and the page's scripts cannot see or change them.
(() => {
  'use strict';
  // Only install once per page, even if Chrome injects this file twice.
  if (window.__cigInstalled) return;
  Object.defineProperty(window, '__cigInstalled', { value: true });

  // Read the settings that config.js left for us (weights, thresholds, switches). If config.js is missing we
  // only log (never block). Then delete the global copy so page scripts cannot read or change our settings.
  const CFG = self.__CIG_CFG || { mode: 'log' };
  try { delete self.__CIG_CFG; } catch (_) {}
  // ENFORCE: true = really block hijacks. false ("log" mode) = only write scores to the console (used when
  //           collecting data for the grid search).
  // DEMO:    slows things down and draws red outlines, used only for demo screenshots.
  // CLICK_WINDOW_MS: anything a script does within 1.5 seconds after a click counts as "caused by the click".
  // TAB_UNDER: extra fixed rule for "tab-under" tricks (explained near the navigate handler below).
  // IS_TOP:  true when this copy runs in the main page, false inside a frame (iframe).
  const ENFORCE = CFG.mode === 'enforce';
  const DEMO = !!CFG.demo;
  const CLICK_WINDOW_MS = 1500;
  const TAB_UNDER = CFG.tabUnder !== false; // rule added after the v3 real-world run (a tab-under site)
  const IS_TOP = window === window.top;

  // ---------- native references (so the page cannot fool our own calls) ----------
  // Save the browser's ORIGINAL built-in functions now, before any page script runs. Later we replace some of
  // these with our own "hooked" versions, and page scripts might replace them too. By always calling the
  // saved originals (N.open, N.preventDefault, ...) TruthClick cannot be fooled by a page that tampers with them.
  const N = {
    addEL: EventTarget.prototype.addEventListener,
    removeEL: EventTarget.prototype.removeEventListener,
    open: window.open,
    preventDefault: Event.prototype.preventDefault,
    stopProp: Event.prototype.stopPropagation,
    stopImm: Event.prototype.stopImmediatePropagation,
    hrefDesc: Object.getOwnPropertyDescriptor(HTMLAnchorElement.prototype, 'href'),
    setAttribute: Element.prototype.setAttribute,
    getAttribute: Element.prototype.getAttribute,
    gcs: window.getComputedStyle.bind(window),
    efp: Document.prototype.elementsFromPoint,
    assign: window.location.assign, // unforgeable own property of location
    now: performance.now.bind(performance),
    stringify: JSON.stringify,
    log: console.debug.bind(console),
    MO: window.MutationObserver,
    setTimeout: window.setTimeout.bind(window),
    click: HTMLElement.prototype.click,
  };

  // ---------- helpers ----------
  // siteOfHost: turn a host name into its "site", e.g. "ads.example.co.uk" -> "example.co.uk".
  // Usually the site is the last two parts (example.com); for country endings like .co.uk or .com.my
  // it is the last three parts. This is how we tell first party (same site) from third party.
  const MULTI_SUFFIX = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.jp', 'ne.jp',
    'com.br', 'com.cn', 'com.hk', 'co.in', 'co.kr', 'com.my', 'com.sg', 'co.nz', 'com.tr', 'com.mx', 'co.za', 'com.tw', 'co.id', 'com.ar', 'com.vn', 'com.ph', 'com.pk', 'com.sa', 'edu.my', 'gov.my']);
  function siteOfHost(h) {
    if (!h) return '';
    h = h.toLowerCase().replace(/\.$/, '');
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return h;
    const p = h.split('.');
    if (p.length <= 2) return h;
    const last2 = p.slice(-2).join('.');
    if (MULTI_SUFFIX.has(last2)) return p.slice(-3).join('.');
    return last2;
  }
  function siteOf(url) { try { return siteOfHost(new URL(url, location.href).hostname); } catch (_) { return ''; } }
  const PAGE_SITE = siteOfHost(location.hostname);

  // Same-organisation groups (v3, after a false block on Microsoft 365 -> SharePoint): registrable domains
  // run by one organisation count as one party, so e.g. a script from office.net opening a document on
  // sharepoint.com from microsoft365.com is first party. Ad and tracking domains (doubleclick.net,
  // googlesyndication.com, googletagmanager.com, ...) are deliberately left out, so ad scripts stay third
  // party; generic hosting shared by many customers (azureedge.net, windows.net, googleusercontent.com,
  // amazonaws.com, cloudfront.net) is left out too. Turn off with "entities": false in the config.
  // In simple words: some companies own several domains (google.com + gstatic.com + youtube.com).
  // We treat those as ONE party so normal company behaviour is not mistaken for a hijack.
  // Ad domains are NOT in this list on purpose, so ads always count as third party.
  const ENTITIES = {
    microsoft: ['microsoft.com', 'cloud.microsoft', 'microsoft365.com', 'office.com', 'office.net', 'office365.com',
      'live.com', 'sharepoint.com', 'onedrive.com', 'microsoftonline.com', 'msauth.net',
      'msftauth.net', 'msocdn.com', 'outlook.com', 'onenote.com', 'onenote.net', 'skype.com', 'bing.com', 'msn.com',
      'microsoftstream.com', 'sway.com', 'sfx.ms', 'gfx.ms'],
    google: ['google.com', 'gstatic.com', 'googleapis.com', 'youtube.com', 'ytimg.com', 'googlevideo.com',
      'ggpht.com', 'gmail.com', 'withgoogle.com', 'youtube-nocookie.com', 'google.com.my'],
    meta: ['facebook.com', 'fbcdn.net', 'facebook.net', 'instagram.com', 'cdninstagram.com', 'whatsapp.com',
      'whatsapp.net', 'messenger.com', 'threads.net'],
    amazon: ['amazon.com', 'media-amazon.com', 'ssl-images-amazon.com', 'amazon.com.my', 'primevideo.com'],
    apple: ['apple.com', 'icloud.com', 'mzstatic.com', 'cdn-apple.com'],
    x: ['x.com', 'twitter.com', 'twimg.com', 't.co'],
    linkedin: ['linkedin.com', 'licdn.com'],
    yahoo: ['yahoo.com', 'yimg.com', 'aol.com'],
    github: ['github.com', 'githubusercontent.com', 'githubassets.com'],
    zoom: ['zoom.us', 'zoom.com', 'zoomgov.com'],
  };
  // partyOf(url)     -> the "party" of a URL (its site, or the company group above).
  // PAGE_PARTY       -> the party of the page we are on.
  // isThirdParty(url)-> true when the URL belongs to a different party than the page.
  const PARTY = new Map();
  if (CFG.entities !== false) for (const [org, sites] of Object.entries(ENTITIES)) for (const s of sites) PARTY.set(s, 'org:' + org);
  const partyOfSite = (s) => PARTY.get(s) || s;
  const partyOf = (url) => partyOfSite(siteOf(url));
  const PAGE_PARTY = partyOfSite(PAGE_SITE);
  const isThirdParty = (url) => !!url && partyOf(url) !== PAGE_PARTY;

  // Removes link decoration (tracking parameters) so that a change that only adds them is not counted (PURL, USENIX Sec 2024).
  // normalise(url): clean a URL before comparing two URLs. It drops tracking parameters such as utm_source
  // or fbclid, so a link that only gained tracking tags is NOT counted as "changed".
  const TRACKING = /^(utm_.*|gclid|fbclid|msclkid|dclid|yclid|mc_eid|mc_cid|_ga|_gl|ref|ref_src|igshid|si|spm)$/i;
  function normalise(url) {
    try {
      const u = new URL(url, location.href);
      const keep = [...u.searchParams.entries()].filter(([k]) => !TRACKING.test(k)).sort();
      return u.origin + u.pathname.replace(/\/$/, '') + (keep.length ? '?' + new URLSearchParams(keep) : '');
    } catch (_) { return String(url); }
  }

  // The script responsible for the current call: first http(s) frame on the stack that is not this extension.
  // callerScript(): "which script is doing this right now?"
  // It creates an Error just to read its stack trace (the list of functions that led here) and returns the
  // first web address of a script file in that list. That is how we know, for example, that a link was
  // changed by a script from an ad network and not by the website itself. Returns null when no page script
  // is involved (the browser itself did it).
  function callerScript() {
    const lim = Error.stackTraceLimit;
    Error.stackTraceLimit = 40;
    const st = new Error().stack || '';
    Error.stackTraceLimit = lim;
    const lines = st.split('\n');
    for (let i = 1; i < lines.length; i++) {
      const m = lines[i].match(/(https?:\/\/[^\s)]+?):\d+:\d+\)?\s*$/);
      if (m) return m[1];
    }
    return null; // no page script on the stack: the browser (default action / parser) did it
  }

  // Remember the moment the page's HTML finished loading (DOMContentLoaded). Changes made after this time
  // are "post-load" changes, which is one of the H indicators.
  const DCL = { t: Infinity };
  N.addEL.call(document, 'DOMContentLoaded', () => { DCL.t = N.now(); }, true);

  // ---------- (1) OBSERVE ----------
  // Memory tables used by the OBSERVE step (WeakMap = a table keyed by page elements that forgets an
  // element when the page removes it, so it does not waste memory):
  //   BASE     - for each link: its ORIGINAL address and when we first saw it.
  //   WRITES   - for each link: the last change to its address (when, by which script, from, to).
  //   INSERT   - for each element: which script added it to the page.
  //   LISTENERS- every click listener a script registered (target element, type, which script).
  //   ACTIVE   - the listener that is running at this moment (so we know who calls window.open etc.).
  //   CLICK    - everything about the click being handled right now (time, element, intended link...).
  const BASE = new WeakMap();    // anchor -> { href, t, swappedFrom?, swapWriter? }
  const WRITES = new WeakMap();  // anchor -> { t, script, from, to }
  const INSERT = new WeakMap();  // element -> { t, script }
  const LISTENERS = [];          // { target, type, capture, script, disabled }
  const WRAPPED = new WeakMap(); // listener -> wrapper
  let ACTIVE = null;             // listener record currently running
  let PENDING_WRITER = null;     // last script that changed the DOM via an HTML-string API
  let CLICK = null;              // context of the click being handled
  let SELF_NAV = false;
  const CLICK_TYPES = new Set(['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'auxclick', 'touchstart', 'touchend']);

  // recordAnchor: the first time we see a link (<a> element), save its address as the "original" one.
  // Later changes are compared against this saved address.
  function recordAnchor(a, writer) {
    if (!(a instanceof HTMLAnchorElement) || BASE.has(a) || !a.isConnected) return;
    const href = N.getAttribute.call(a, 'href') != null ? N.hrefDesc.get.call(a) : '';
    BASE.set(a, { href, t: N.now() });
    if (writer && writer.script) INSERT.set(a, writer);
  }
  // scanAnchors: run recordAnchor on a whole part of the page (an element and all links inside it).
  function scanAnchors(root, writer) {
    if (!root || root.nodeType !== 1) return;
    if (root.tagName === 'A') recordAnchor(root, writer);
    if (root.querySelectorAll) for (const a of root.querySelectorAll('a')) recordAnchor(a, writer);
  }

  // Mutation observer: parser-inserted links get their baseline here; element swaps (same text, new href) are detected.
  // MutationObserver = a browser feature that tells us every time the page changes (elements added or
  // removed, attributes changed). We use it to:
  //   - record the original address of every new link as soon as it appears;
  //   - spot an "element swap": a link is removed and a new link with the SAME text but a DIFFERENT
  //     address is put in its place (a sneaky H hijack that never edits the old link);
  //   - catch address changes that our hooks below did not see.
  const mo = new N.MO((records) => {
    const removedByText = new Map();
    for (const r of records) {
      for (const n of r.removedNodes) {
        if (n.nodeType !== 1) continue;
        const as = n.tagName === 'A' ? [n] : (n.querySelectorAll ? [...n.querySelectorAll('a')] : []);
        for (const a of as) { const b = BASE.get(a); if (b) removedByText.set((a.textContent || '').trim(), b.href); }
      }
    }
    const writer = PENDING_WRITER && N.now() - PENDING_WRITER.t < 50 ? PENDING_WRITER : null;
    for (const r of records) {
      if (r.type === 'attributes' && r.target instanceof HTMLAnchorElement && !WRITES.has(r.target) && BASE.has(r.target)) {
        // attribute change not seen by our setter hooks (e.g. made before hooks ran) - record without attribution
        const cur = N.hrefDesc.get.call(r.target);
        if (normalise(cur) !== normalise(BASE.get(r.target).href)) WRITES.set(r.target, { t: N.now(), script: null, from: BASE.get(r.target).href, to: cur });
      }
      for (const n of r.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (writer && !INSERT.has(n)) INSERT.set(n, writer);
        const as = n.tagName === 'A' ? [n] : (n.querySelectorAll ? [...n.querySelectorAll('a')] : []);
        for (const a of as) {
          if (BASE.has(a)) continue;
          const txt = (a.textContent || '').trim();
          recordAnchor(a, writer || INSERT.get(n));
          if (txt && removedByText.has(txt) && DCL.t !== Infinity) {
            const old = removedByText.get(txt);
            const b = BASE.get(a);
            if (normalise(old) !== normalise(b.href)) {
              b.swappedFrom = old; // keep the original destination as the baseline
              WRITES.set(a, { t: N.now(), script: writer ? writer.script : null, from: old, to: b.href, swap: true });
              b.href = old;
            }
          }
        }
      }
    }
  });
  mo.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });

  // Hook href writes (property and setAttribute) to attribute them to a script.
  // noteHrefWrite: called every time a script tries to change a link's address.
  // It records who changed it and when. If the change happens on the very link the user is clicking,
  // at the moment of the click, it is scored straight away and blocked if the score is high enough
  // (return false = "do not apply this change").
  function noteHrefWrite(a, newVal) {
    if (!a.isConnected) return true; // not in the page yet: its baseline is taken when it is inserted
    recordAnchor(a);
    const script = callerScript();
    const from = N.hrefDesc.get.call(a);
    let to; try { to = new URL(newVal, location.href).href; } catch (_) { to = String(newVal); }
    const w = { t: N.now(), script, from, to, during: !!(CLICK && CLICK.anchor === a && N.now() - CLICK.t0 < CLICK_WINDOW_MS) };
    // A rewrite of the link the user is clicking right now: score it before letting it through.
    if (w.during && ENFORCE && normalise(to) !== normalise(BASE.get(a).href)) {
      const r = evalH(a, to, w, 'write');
      if (r.decision === 'neutralise') {
        CLICK.hBlocked = { to, r };
        toast('neutralise', 'link hijack blocked', `A script tried to change this link at click time to ${esc(short(to))} (score ${r.score}).\nKept original: ${esc(short(BASE.get(a).href))}`, proceed(to, a.target === '_blank'));
        return false;
      }
    }
    WRITES.set(a, w);
    return true;
  }
  // The two hooks below replace the ways a script can change a link's address (a.href = ... and
  // a.setAttribute('href', ...)). Our version calls noteHrefWrite first, then (if allowed) does the real change.
  Object.defineProperty(HTMLAnchorElement.prototype, 'href', {
    configurable: true, enumerable: true,
    get: N.hrefDesc.get,
    set(v) { if (noteHrefWrite(this, v)) N.hrefDesc.set.call(this, v); },
  });
  Element.prototype.setAttribute = function (name, value) {
    if (this instanceof HTMLAnchorElement && String(name).toLowerCase() === 'href') {
      if (!noteHrefWrite(this, value)) return;
    }
    return N.setAttribute.call(this, name, value);
  };

  // Hook DOM insertion so that inserted elements (overlays, swapped links) are attributed to a script.
  // tagInsert + the hooks below: whenever a script adds an element to the page (appendChild, innerHTML, ...),
  // remember which script added it. This later tells us whether an invisible overlay was put there by a
  // third-party (ad) script.
  function tagInsert(nodes) {
    const script = callerScript();
    if (!script) return;
    const w = { t: N.now(), script };
    for (const n of nodes) if (n && n.nodeType === 1) INSERT.set(n, w);
  }
  for (const [proto, names] of [[Node.prototype, ['appendChild', 'insertBefore', 'replaceChild']],
    [Element.prototype, ['append', 'prepend', 'before', 'after', 'replaceWith']]]) {
    for (const name of names) {
      const orig = proto[name];
      proto[name] = function (...args) {
        const nodes = args.filter((x) => x && x.nodeType === 1);
        if (nodes.length) tagInsert(nodes);
        return orig.apply(this, args);
      };
    }
  }
  for (const prop of ['innerHTML', 'outerHTML']) {
    const d = Object.getOwnPropertyDescriptor(Element.prototype, prop);
    Object.defineProperty(Element.prototype, prop, {
      configurable: true, enumerable: true, get: d.get,
      set(v) { const s = callerScript(); if (s) PENDING_WRITER = { t: N.now(), script: s }; return d.set.call(this, v); },
    });
  }
  const origIAH = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (...a) { const s = callerScript(); if (s) PENDING_WRITER = { t: N.now(), script: s }; return origIAH.apply(this, a); };

  // Hook listener registration: who (which script) listens for clicks, and on what.
  // Click listener hooks. Whenever a script registers something to run on a click (addEventListener or
  // onclick = ...), we record WHICH script registered it and on WHICH element, and wrap the function so
  // that while it runs we know it is the "ACTIVE" one. If TruthClick later decides that script is a
  // hijacker, it sets rec.disabled = true and the wrapper simply stops calling it.
  function wrapListener(rec, fn) {
    const w = function (...args) {
      if (rec.disabled) return undefined;
      const prev = ACTIVE; ACTIVE = rec;
      try { return typeof fn === 'function' ? fn.apply(this, args) : fn.handleEvent(...args); } finally { ACTIVE = prev; }
    };
    return w;
  }
  EventTarget.prototype.addEventListener = function (type, listener, opts) {
    if (listener && CLICK_TYPES.has(type)) {
      const capture = typeof opts === 'boolean' ? opts : !!(opts && opts.capture);
      const rec = { target: this, type, capture, script: callerScript(), disabled: false };
      let w = WRAPPED.get(listener);
      if (!w) { w = wrapListener(rec, listener); WRAPPED.set(listener, w); }
      LISTENERS.push(rec);
      return N.addEL.call(this, type, w, opts);
    }
    return N.addEL.call(this, type, listener, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, listener, opts) {
    return N.removeEL.call(this, type, (listener && WRAPPED.get(listener)) || listener, opts);
  };
  for (const proto of [HTMLElement.prototype, Document.prototype]) {
    for (const p of ['onclick', 'onmousedown', 'onmouseup', 'onpointerdown']) {
      const d = Object.getOwnPropertyDescriptor(proto, p);
      if (!d || !d.set) continue;
      Object.defineProperty(proto, p, {
        configurable: true, enumerable: true, get: d.get,
        set(fn) {
          if (typeof fn !== 'function') return d.set.call(this, fn);
          const rec = { target: this, type: p.slice(2), capture: false, script: callerScript(), disabled: false };
          LISTENERS.push(rec);
          return d.set.call(this, wrapListener(rec, fn));
        },
      });
    }
  }

  // Hook default-suppression calls made during a click.
  // Hooks on preventDefault / stopPropagation: these let a script cancel the normal action of a click
  // (e.g. stop a link from opening). We note who did it, because "suppresses_default" is an E indicator
  // and because restoring the click needs to know whether the normal action was lost.
  function noteSuppress(ev, kind) {
    if (CLICK && CLICK_TYPES.has(ev.type)) CLICK.suppress.push({ kind, script: ACTIVE ? ACTIVE.script : callerScript(), rec: ACTIVE });
  }
  Event.prototype.preventDefault = function () { noteSuppress(this, 'preventDefault'); return N.preventDefault.call(this); };
  Event.prototype.stopPropagation = function () { noteSuppress(this, 'stopPropagation'); return N.stopProp.call(this); };
  Event.prototype.stopImmediatePropagation = function () { noteSuppress(this, 'stopImmediatePropagation'); return N.stopImm.call(this); };

  // ---------- (2)+(3) FEATURES AND SCORING ----------
  // score(module, x) - THE FORMULA. x is the list of indicators (each 0 or 1) for module H, E or V.
  //   score = (w1*x1 + w2*x2 + ...) / (w1 + w2 + ...)       -> a number from 0 to 1
  // Then compare with the two thresholds from config.js:
  //   score >= act  -> "neutralise"     score >= warn -> "warn"     otherwise -> "allow"
  // Example (H, weights from config.js): link changed (1) + now cross-site (1) + changed after load (1)
  //   = (1 + 1 + 1) / (1+1+2+1+1+1+3 = 10) = 0.30 -> reaches H warn level 0.30, below act level 0.55 -> warn.
  function score(module, x) {
    const m = CFG[module] || {};
    const w = m.w || {};
    let num = 0, den = 0;
    for (const k of Object.keys(x)) { const wi = w[k] ?? 1; num += wi * x[k]; den += Math.abs(wi); }
    const s = den ? Math.max(0, num / den) : 0;
    const decision = s >= (m.act ?? 0.5) ? 'neutralise' : s >= (m.warn ?? 0.3) ? 'warn' : 'allow';
    return { score: Math.round(s * 1000) / 1000, decision };
  }
  // emit: write one scored event to the browser console as "[CIG] {json}". The test scripts read these
  // lines to get every indicator, score and decision. If the decision is warn/neutralise, it also tells
  // bridge.js, which tells background.js to update the red badge counter.
  function emit(entry) {
    entry.page = location.href;
    entry.ts = Math.round(N.now());
    try { N.log('[CIG]', N.stringify(entry)); } catch (_) {}
    if (entry.decision !== 'allow') { try { window.postMessage({ __cig: true, decision: entry.decision, module: entry.module }, '*'); } catch (_) {} }
  }

  // H: hyperlink interception.
  // hFeatures has no side effects, so the hover tooltip can reuse it; atClick=false keeps click_time at 0.
  // H MODULE (hyperlink hijack). Compares the link's original address with its current address and fills in
  // the 7 H indicators:
  //   href_changed        - the address is different from the original one
  //   cross_site          - ...and it now points to another party (another website)
  //   third_party_writer  - the change was made by a script from another site
  //   post_load           - the change happened after the page finished loading
  //   click_time          - the change happened at the moment of the click
  //   wraps_original      - the new address contains the old one inside it (typical ad redirect)
  //   element_swap        - the whole link element was swapped for a new one
  // If the address did not change, the score is 0 and the decision is "allow".
  function hFeatures(a, cur, write, atClick) {
    const b = BASE.get(a) || { href: cur };
    const w = write || WRITES.get(a) || null;
    const changed = normalise(cur) !== normalise(b.href);
    const x = {
      href_changed: changed ? 1 : 0,
      cross_site: changed && partyOf(cur) !== partyOf(b.href) ? 1 : 0,
      third_party_writer: changed && w && isThirdParty(w.script) ? 1 : 0,
      post_load: changed && w && w.t > DCL.t ? 1 : 0,
      click_time: atClick && changed && w && CLICK && w.t >= CLICK.t0 - 50 ? 1 : 0,
      wraps_original: changed && (cur.includes(encodeURIComponent(b.href)) || decodeURIComponent(cur).includes(b.href)) ? 1 : 0,
      element_swap: changed && w && w.swap ? 1 : 0,
    };
    const r = changed ? score('H', x) : { score: 0, decision: 'allow' };
    return { x, r, changed, original: b.href, writer: w && w.script };
  }
  // evalH: compute the H indicators and score, and log them (emit).
  function evalH(a, cur, write, src) {
    const h = hFeatures(a, cur, write, true);
    emit({ module: 'H', src, features: h.x, ...h.r, original: h.original, current: cur, writer: h.writer });
    return h.r;
  }

  // E: event-handler interception (scored when a navigation is attempted shortly after a trusted click).
  // v2 gates (added after the first Tranco run, see results): an E event is only scored when the navigation
  // leaves the site (a same-site navigation cannot take the user to an unintended third party), and a blank
  // pop-up (about:blank, later filled by the page) is not judged.
  // E MODULE (event-handler hijack): a script reacts to the click by opening a pop-up (window.open)
  // or sending the page somewhere else.
  // eGated(url) = "skip this one". With the eGate switch on, we only judge navigations that LEAVE the site.
  // A move to another page of the same site cannot take the user to an ad network, so it is not scored.
  // Blank pop-ups (about:blank) are also skipped.
  const E_GATE = CFG.eGate !== false;
  function eGated(url) {
    if (!E_GATE) return false;
    if (!url || /^about:blank/i.test(url) || /^javascript:/i.test(url)) return true;
    return partyOf(url) === PAGE_PARTY;
  }
  // evalE: fill in the 6 E indicators for a pop-up / redirect that happened right after a click:
  //   third_party        - the script doing it comes from another site
  //   cross_site_target  - it sends the user to another site (and not to the link they clicked)
  //   broad_scope        - the script listens on the WHOLE page (window/document/body), not one button;
  //                        hijack scripts do this so that ANY click on the page triggers the ad
  //   suppresses_default - the same script cancelled the click's normal action
  //   new_window         - it opened a new window/tab (pop-up) instead of redirecting
  //   deferred           - it happened later (e.g. after a timer), not inside the click listener itself
  // Then score it with the E weights.
  function evalE(kind, url, script) {
    const rec = ACTIVE;
    const intended = CLICK.intended;
    const scriptSite = siteOf(script || '');
    const broad = LISTENERS.some((l) => (l === rec || (script && l.script && siteOf(l.script) === scriptSite)) &&
      (l.target === window || l.target === document || l.target === document.documentElement || l.target === document.body));
    const suppressed = CLICK.suppress.some((s) => s.script && script && siteOf(s.script) === scriptSite);
    const x = {
      third_party: isThirdParty(script) ? 1 : 0,
      cross_site_target: partyOf(url) !== PAGE_PARTY && (!intended || partyOf(url) !== partyOf(intended)) ? 1 : 0,
      broad_scope: broad ? 1 : 0,
      suppresses_default: suppressed ? 1 : 0,
      new_window: kind === 'open' ? 1 : 0,
      deferred: rec ? 0 : 1,
    };
    const r = score('E', x);
    emit({ module: 'E', src: kind, features: x, ...r, target: url, initiator: script, intended });
    return r;
  }

  // V: transparent-overlay interception.
  // V MODULE (transparent overlay). Helper functions first:
  // effOpacity: how see-through an element really is, multiplying its opacity with all its parents'
  // (an element inside a 0.5-opacity box with 0.1 opacity is really 0.05 visible).
  function effOpacity(el) {
    let o = 1;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = N.gcs(e);
      o *= parseFloat(cs.opacity);
      if (cs.visibility === 'hidden') return 0;
    }
    return o;
  }
  // transparentColor: true when a CSS colour is fully transparent.
  function transparentColor(c) { return !c || c === 'transparent' || /rgba\([^)]*,\s*0(\.0+)?\)$/.test(c); }
  // hasVisibleContent: can the user actually SEE anything in this element? (a picture, a video, a frame,
  // a background colour, a border, or some text). An overlay hijack usually has nothing visible.
  function hasVisibleContent(el, op) {
    if (op < 0.1) return false;
    if (el.tagName === 'IFRAME' || el.tagName === 'IMG' || el.tagName === 'VIDEO' || el.tagName === 'CANVAS' || el instanceof SVGElement) return true;
    const cs = N.gcs(el);
    if (!transparentColor(cs.backgroundColor) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none') return true;
    if (parseFloat(cs.borderTopWidth) > 0 && !transparentColor(cs.borderTopColor)) return true;
    if ((el.innerText || '').trim().length) return true;
    if (el.querySelector && el.querySelector('img,svg,video,canvas,iframe')) return true;
    return false;
  }
  // isInteractive: is this something people click on purpose (link, button, form field, or an element with a click listener)?
  function isInteractive(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches('a[href],button,input,select,textarea,summary,label,[onclick],[role=button],[role=link],iframe')) return true;
    return LISTENERS.some((l) => l.target === el && (l.type === 'click' || l.type === 'mousedown'));
  }
  // v2 gate: the V module only judges layers the user cannot see (the definition of a transparent overlay);
  // a visible element (e.g. a normal ad frame) is never neutralised by V.
  // In simple words: the two "gates" below stop V from blocking normal things.
  //   V_GATE:   only judge layers the user cannot see (a visible ad is not a TRANSPARENT overlay).
  //   V_COVERS: only judge layers that sit on top of another clickable thing.
  const V_GATE = CFG.vGate !== false;
  // v3.3 gate: an overlay hijack sits ON TOP of something the user meant to click. A layer that covers no other
  // clickable element is part of what was clicked (e.g. an icon-font glyph inside a social link, which has no
  // "visible content" by our test because CSS draws it), not an overlay. Found by the false-alarm stress test.
  const V_COVERS = CFG.vCovers !== false;
  // vScore: apply the two gates, then use the normal score() formula with the V weights.
  function vScore(x) {
    if (V_GATE && !x.low_opacity && !x.no_visible_content) return { score: 0, decision: 'allow', gated: true };
    if (V_COVERS && !x.covers_interactive) return { score: 0, decision: 'allow', gated: true };
    return score('V', x);
  }
  // vFeatures: fill in the 6 V indicators for the TOP element under the mouse ("stack" = every element at
  // that point, from top to bottom):
  //   low_opacity          - almost invisible (opacity below 0.1)
  //   no_visible_content   - nothing in it can be seen
  //   covers_interactive   - it lies on top of a link/button the user probably wanted
  //   cross_site_action    - clicking it would lead to another site
  //   positioned_on_top    - it is fixed/absolute with a high z-index or covers a big part of the screen
  //   third_party_inserted - a script from another site added it to the page
  function vFeatures(top, stack, clickAnchor) {
    const op = effOpacity(top);
    const vw = innerWidth * innerHeight || 1;
    const r = top.getBoundingClientRect();
    let positioned = false;
    for (let e = top, i = 0; e && e.nodeType === 1 && i < 4; e = e.parentElement, i++) {
      const cs = N.gcs(e);
      if (cs.position === 'fixed' || cs.position === 'absolute' || cs.position === 'sticky') {
        const z = parseInt(cs.zIndex, 10);
        if ((z >= 100) || (r.width * r.height) / vw > 0.3) { positioned = true; break; }
      }
    }
    let crossSite = false;
    const a = clickAnchor || (top.closest && top.closest('a[href]'));
    if (a && partyOf(a.href) !== PAGE_PARTY) crossSite = true;
    if (top.tagName === 'IFRAME' && isThirdParty(top.src)) crossSite = true;
    for (let e = top; e && e !== document.body && e.nodeType === 1; e = e.parentElement) {
      if (LISTENERS.some((l) => l.target === e && isThirdParty(l.script))) { crossSite = true; break; }
    }
    let inserted3p = false;
    for (let e = top; e && e !== document.body && e.nodeType === 1; e = e.parentElement) {
      const ins = INSERT.get(e);
      if (ins && isThirdParty(ins.script)) { inserted3p = true; break; }
    }
    const covers = stack.slice(1).some((el) => !top.contains(el) && !el.contains(top) && isInteractive(el));
    return {
      low_opacity: op < 0.1 ? 1 : 0,
      no_visible_content: hasVisibleContent(top, op) ? 0 : 1,
      covers_interactive: covers ? 1 : 0,
      cross_site_action: crossSite ? 1 : 0,
      positioned_on_top: positioned ? 1 : 0,
      third_party_inserted: inserted3p ? 1 : 0,
    };
  }

  // ---------- (4) DECIDE AND RESTORE ----------
  // (4) DECIDE AND RESTORE - what the user sees, and how the intended click is given back.
  // toast(): show the small message box in the top-right corner (red = blocked, orange = warning).
  // It lives in a "shadow root" so the page's CSS cannot hide or restyle it. Buttons in it only react to
  // REAL user clicks (e.isTrusted), so a page script cannot press "Proceed anyway" by itself.
  let toastHost = null;
  function toast(kind, title, detail, actions) {
    if (!IS_TOP || !document.documentElement) return;
    try {
      if (!toastHost) {
        toastHost = document.createElement('cig-toast');
        toastHost.style.cssText = 'all:initial;position:fixed;top:12px;right:12px;z-index:2147483647;';
        toastHost.attachShadow({ mode: 'open' });
      }
      if (!toastHost.isConnected) Node.prototype.appendChild.call(document.documentElement, toastHost);
      const col = kind === 'neutralise' ? '#c62828' : '#ef8f00';
      const box = document.createElement('div');
      box.style.cssText = `font:13px/1.35 system-ui,Segoe UI,Arial,sans-serif;background:#fff;color:#222;border-left:6px solid ${col};box-shadow:0 4px 18px rgba(0,0,0,.25);border-radius:8px;padding:10px 12px;margin-bottom:8px;width:330px;`;
      box.innerHTML = `<div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:4px"><div style="flex:1;font-weight:700;color:${col}">&#128737; TruthClick - ${title}</div></div><div style="white-space:pre-line">${detail}</div>`;
      // close button (x): only removes this message, so a scripted click by the page can do no harm
      const x = document.createElement('button');
      x.textContent = '\u00d7'; x.title = 'Close'; x.setAttribute('aria-label', 'Close');
      x.style.cssText = 'all:unset;cursor:pointer;font:18px/1 system-ui,Arial,sans-serif;color:#777;padding:0 2px;margin:-2px -2px 0 0';
      N.addEL.call(x, 'click', (e) => { N.stopProp.call(e); box.remove(); });
      box.firstChild.appendChild(x);
      if (actions) {
        const row = document.createElement('div'); row.style.cssText = 'margin-top:8px;display:flex;gap:8px';
        for (const [label, fn] of actions) {
          const b = document.createElement('button'); b.textContent = label;
          b.style.cssText = 'font:12px system-ui;padding:4px 8px;border-radius:5px;border:1px solid #bbb;background:#f6f6f6;cursor:pointer';
          // only a real user click counts: the page cannot press these buttons with a scripted click
          N.addEL.call(b, 'click', (e) => { N.stopProp.call(e); if (!e.isTrusted) return; fn(); box.remove(); });
          row.appendChild(b);
        }
        box.appendChild(row);
      }
      toastHost.shadowRoot.appendChild(box);
      N.setTimeout(() => box.remove(), DEMO ? 60000 : actions ? 15000 : 7000);
    } catch (_) {}
  }
  // esc: make text safe to put inside the message box (so a URL cannot inject HTML).
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // "Proceed anyway": lets the user go to the destination that was blocked (user's choice overrides the guard).
  const proceed = (url, newTab) => (url && /^https?:/i.test(url) ? [['Proceed anyway \u2192', () => selfNavigate(url, !!newTab)]] : undefined);
  const short = (u) => { try { const x = new URL(u); return x.host + x.pathname; } catch (_) { return String(u).slice(0, 60); } };
  function outline(el) { if (DEMO && el && el.style) { el.style.setProperty('outline', '4px dashed #c62828', 'important'); el.style.setProperty('outline-offset', '-4px', 'important'); el.style.setProperty('background', 'rgba(198,40,40,.12)', 'important'); el.style.setProperty('opacity', '1', 'important'); } }

  // selfNavigate: TruthClick itself opens a URL (used to RESTORE the link the user really clicked).
  // SELF_NAV is set for a moment so our own navigate check below does not block our own navigation.
  function selfNavigate(url, newTab) {
    const go = () => {
      SELF_NAV = true;
      try { if (newTab) N.open.call(window, url, '_blank'); else N.assign.call(location, url); } finally { N.setTimeout(() => { SELF_NAV = false; }, 0); }
    };
    if (DEMO) N.setTimeout(go, 2500); else go();
  }

  // window.open: E-module check when called shortly after a trusted click.
  // Hook on window.open (how scripts open pop-ups). If a script opens something within 1.5 s of a real
  // click, and it is not the link the user clicked, we score it with the E module. High score -> return null
  // (no pop-up opens) and restore. Medium score -> warn but let it open.
  window.open = function (url, ...rest) {
    if (CLICK && !CLICK.restoring && N.now() - CLICK.t0 < CLICK_WINDOW_MS && url) {
      let abs; try { abs = new URL(url, location.href).href; } catch (_) { abs = String(url); }
      if (vOnAction(abs)) return null; // an invisible layer's click opened another site: block, pass the click on
      // tab-under, step 1: the clicked link is opened in a NEW tab by a script (see the navigate handler)
      if (TAB_UNDER && CLICK.intended && normalise(abs) === normalise(CLICK.intended)) CLICK.tabUnder = { t: N.now(), script: callerScript() };
      if (!(CLICK.intended && normalise(abs) === normalise(CLICK.intended)) && !eGated(abs)) {
        const script = callerScript();
        const r = evalE('open', abs, script);
        if (ENFORCE && r.decision === 'neutralise') {
          blockedBy(script, 'open', abs, r);
          return null;
        }
        if (ENFORCE && r.decision === 'warn') toast('warn', 'suspicious pop-up', `A script opened ${esc(short(abs))} after your click (score ${r.score}).`);
      }
    }
    return N.open.call(window, url, ...rest);
  };

  // Navigation API: cancel script-initiated top-level navigations that hijack a click.
  // Watch every navigation of the main page (Chrome's Navigation API fires "navigate" before the page leaves).
  // Within 1.5 s of a click:
  //   - going to the link the user clicked -> fine;
  //   - an invisible layer led somewhere else -> V check (vOnAction);
  //   - "tab-under": the link opened in a NEW tab and a script now moves THIS tab to an ad -> always blocked
  //     (a fixed rule, not a score);
  //   - a SCRIPT is sending the page elsewhere -> E score; neutralise = cancel the navigation and restore;
  //   - no script, but the link's address changed -> H score; neutralise = cancel and go to the original link.
  if (window.navigation && IS_TOP) {
    N.addEL.call(window.navigation, 'navigate', (e) => {
      if (SELF_NAV || !CLICK || N.now() - CLICK.t0 > CLICK_WINDOW_MS || e.hashChange || e.downloadRequest != null) return;
      const url = e.destination.url;
      if (CLICK.intended && normalise(url) === normalise(CLICK.intended)) return;
      if (vOnAction(url)) { if (e.cancelable) N.preventDefault.call(e); return; }
      const script = callerScript();
      // tab-under, step 2: after opening the clicked link in a new tab, a script moves THIS tab elsewhere
      // (often through a same-site redirector such as /paps/ that the server forwards to the ad, so the
      // cross-site gate cannot see it). A fixed rule, not a scored feature: the calibrated weights are unchanged.
      if (CLICK.tabUnder && !e.userInitiated && e.cancelable) {
        emit({ module: 'E', src: 'tabunder', features: { tab_under: 1 }, score: 1, decision: 'neutralise', rule: true, target: url, initiator: script || CLICK.tabUnder.script, intended: CLICK.intended });
        if (ENFORCE) { N.preventDefault.call(e); CLICK.navCancelled = true; }
        if (ENFORCE) toast('neutralise', 'tab-under blocked', `Your link opened in a new tab, and a script tried to send this tab to ${esc(short(url))}.\nThis tab was kept.`, proceed(url, false));
        return;
      }
      if (script) {
        if (eGated(url)) return;
        const r = evalE('navigate', url, script);
        if (ENFORCE && r.decision === 'neutralise' && e.cancelable) {
          N.preventDefault.call(e);
          CLICK.navCancelled = true;
          blockedBy(script, 'navigate', url, r);
        } else if (ENFORCE && r.decision === 'warn') toast('warn', 'suspicious redirect', `A script is sending you to ${esc(short(url))} (score ${r.score}).`);
      } else if (CLICK.anchor && e.cancelable) {
        // default link activation whose href no longer matches the original one
        const r = evalH(CLICK.anchor, url, null, 'navigate');
        if (ENFORCE && r.decision === 'neutralise') {
          N.preventDefault.call(e);
          toast('neutralise', 'link hijack blocked', `Link was changed to ${esc(short(url))}.\nRestored original: ${esc(short(CLICK.intended))}`);
          selfNavigate(CLICK.intended, false);
        }
      }
    });
  }

  // blockedBy: called when an E hijack is neutralised. It switches OFF every click listener that came from the
  // same site as the hijacking script (the rest of the page keeps working), shows the red message, and then
  // restores the user's click.
  function blockedBy(script, kind, url, r) {
    const c = CLICK;
    c.blocked = c.blocked || [];
    c.blocked.push({ script, kind, url });
    // Detach the hijacking listeners of that script (restore = remove the hijacker, keep the page).
    const s = siteOf(script || '');
    for (const l of LISTENERS) if (l.script && siteOf(l.script) === s && CLICK_TYPES.has(l.type)) l.disabled = true;
    if (ACTIVE) ACTIVE.disabled = true;
    toast('neutralise', kind === 'open' ? 'pop-up hijack blocked' : 'redirect hijack blocked',
      `Blocked ${esc(short(url))}\nfrom script ${esc(short(script || 'unknown'))} (score ${r.score}).` + (c.intended ? `\nRestoring your link: ${esc(short(c.intended))}` : '\nYour click was kept on this page.'),
      proceed(url, kind === 'open'));
    if (!c.inDispatch) restoreE(c);
  }

  // restoreE: RESTORATION after an E block.
  //   - If the user clicked a link and its normal action was cancelled, open that link ourselves.
  //   - If the user clicked a button and the hijacker stopped the click from reaching the page's own code,
  //     click that button again for the user.
  function restoreE(c) {
    if (!c.blocked || c.restoredE) return;
    c.restoredE = true;
    const blockedSites = new Set(c.blocked.map((b) => siteOf(b.script || '')));
    const byHijacker = c.suppress.filter((s) => s.script && blockedSites.has(siteOf(s.script)));
    if (c.anchor && c.intended) {
      const defaultLost = c.navCancelled || byHijacker.some((s) => s.kind === 'preventDefault');
      if (defaultLost) selfNavigate(c.intended, (c.anchor.target || '') === '_blank');
    } else if (byHijacker.some((s) => s.kind !== 'preventDefault') && c.target && c.target.isConnected) {
      // the hijacker stopped the event before the page's own handler: deliver the click again
      c.restoring = true;
      try { N.click.call(c.target); } finally { c.restoring = false; }
    }
  }

  // Click pipeline, registered first so it runs before any page listener.
  // neutraliseOverlay: RESTORATION after a V block. Make the invisible layer (and any invisible wrappers
  // around it) "click-through" (pointer-events: none), find the real element underneath at the same point,
  // and click that element for the user.
  function neutraliseOverlay(ov, r, blockedUrl) {
    const ovA = ov.closest ? ov.closest('a[href]') : null; // where the hidden layer would have sent the user
    // Neutralise: make the overlay click-through, then pass the click to the element the user saw.
    // Disable the overlay and any invisible wrapper layers above the real content.
    const disabled = [];
    const disable = (el) => { el.style.setProperty('pointer-events', 'none', 'important'); disabled.push(el); };
    disable(ov);
    for (let i = 0; i < 6; i++) {
      const s2 = N.efp.call(document, CLICK.x, CLICK.y).filter((el) => el !== toastHost);
      const t2 = s2[0];
      if (!t2 || t2 === document.body || t2 === document.documentElement) break;
      if (!t2.contains(ov) || hasVisibleContent(t2, effOpacity(t2))) break;
      disable(t2);
    }
    outline(disabled[disabled.length - 1]);
    const under = N.efp.call(document, CLICK.x, CLICK.y).find((el) => !disabled.includes(el) && el !== toastHost);
    toast('neutralise', 'hidden overlay removed', `An invisible layer covered what you clicked (score ${r.score}).\nYour click was passed to: ${esc(under ? (under.innerText || under.tagName).trim().slice(0, 40) : 'page')}`,
      blockedUrl ? proceed(blockedUrl, true) : ovA ? proceed(N.hrefDesc.get.call(ovA), ovA.target === '_blank') : undefined);
    if (under) {
      const go = () => { CLICK.restoring = true; try { N.click.call(under.closest('a[href],button,[onclick],[role=button]') || under); } finally { CLICK.restoring = false; } };
      // re-target the click context to the element the user meant
      const a2 = under.closest('a[href]');
      CLICK.target = under; CLICK.anchor = a2; CLICK.intended = a2 ? (BASE.get(a2) || { href: a2.href }).href : null;
      if (DEMO) N.setTimeout(go, 2500); else go();
    }
  }

  // V measured at action time: the pending invisible layer's click opened / navigated to another site.
  // vOnAction: sometimes we cannot tell at pointer-down time where an invisible layer will send the user.
  // In that case the click is marked "pending" and we check again when it actually opens or navigates
  // somewhere: if it goes to another site, score V again with cross_site_action = 1.
  const V_PENDING = CFG.vPending !== false;
  function vOnAction(url) {
    const p = CLICK && CLICK.vPending;
    if (!p || CLICK.restoring || !url || partyOf(url) === PAGE_PARTY) return false;
    CLICK.vPending = null;
    const x = { ...p.x, cross_site_action: 1 };
    const r = vScore(x);
    emit({ module: 'V', src: 'action', features: x, ...r, target: url, element: p.el.tagName + (p.el.id ? '#' + p.el.id : '') });
    if (!(ENFORCE && r.decision === 'neutralise')) return false;
    N.setTimeout(() => neutraliseOverlay(p.el, r, url), 0);
    return true;
  }
  let vBlock = null;
  // THE CLICK PIPELINE. onPointerDown runs first, as soon as the mouse button goes down (before any page code):
  //   1. ignore fake (script-made) clicks and clicks on our own message box;
  //   2. remember the click in CLICK: time, element, the link under it and its ORIGINAL address (= intended);
  //   3. look at all elements under the mouse and run the V check on the top one;
  //   4. V neutralise -> stop the event here so the overlay never receives it (vBlock),
  //      V warn -> orange message.
  function onPointerDown(e) {
    if (!e.isTrusted || e.button !== 0) return;
    // clicks on our own toast/tooltip are not page clicks: do not score them (a V check here could swallow the button click)
    if (toastHost && e.composedPath().includes(toastHost)) { CLICK = null; vBlock = null; return; }
    const t0 = N.now();
    const target = e.composedPath()[0];
    const a0 = target && target.closest ? target.closest('a[href]') : null;
    const a = a0 instanceof HTMLAnchorElement ? a0 : null;
    if (a) recordAnchor(a);
    CLICK = { t0, target, anchor: a, intended: a ? (BASE.get(a) || { href: a.href }).href : null, suppress: [], inDispatch: true, x: e.clientX, y: e.clientY };
    vBlock = null;
    if (IS_TOP && target && target.nodeType === 1) {
      const stack = N.efp.call(document, e.clientX, e.clientY).filter((el) => el !== toastHost);
      const top = stack[0] || target;
      let x;
      try { x = vFeatures(top, stack, a); } catch (err) { emit({ module: 'error', where: 'vFeatures', msg: String(err && err.stack || err) }); throw err; }
      const r = vScore(x);
      emit({ module: 'V', src: 'click', features: x, ...r, element: top.tagName + (top.id ? '#' + top.id : '') + (top.className && typeof top.className === 'string' ? '.' + top.className.split(' ')[0] : '') });
      // An invisible layer over a link/button whose click destination cannot be seen yet (e.g. an inline ad script
      // attaches the handler, so no third-party listener or off-site link is visible): cross_site_action is measured
      // when the click actually opens or navigates somewhere (see vOnAction), instead of being guessed now.
      if (V_PENDING && r.gated !== true && !x.cross_site_action && x.covers_interactive && r.decision === 'allow') CLICK.vPending = { el: top, x, stack };
      if (ENFORCE && r.decision === 'neutralise') {
        vBlock = { el: top, r };
        N.stopImm.call(e); N.preventDefault.call(e);
      } else if (ENFORCE && r.decision === 'warn') {
        toast('warn', 'possible hidden layer', `The element under your click looks hidden (score ${r.score}).`);
      }
    }
    CLICK.cost = N.now() - t0;
  }
  // swallowIfOverlay: while an overlay is blocked, also stop the mousedown/mouseup events from reaching it.
  function swallowIfOverlay(e) {
    if (!vBlock || !e.isTrusted) return false;
    N.stopImm.call(e); N.preventDefault.call(e);
    return true;
  }
  // Register our listeners on the window in the "capture" phase, which runs BEFORE page listeners on
  // the element itself. Ours were added first because this file runs at document_start.
  N.addEL.call(window, 'pointerdown', onPointerDown, true);
  for (const t of ['mousedown', 'pointerup', 'mouseup']) N.addEL.call(window, t, swallowIfOverlay, true);
  // The "click" step:
  //   - if V blocked an overlay: hand the click to the real element underneath (neutraliseOverlay);
  //   - otherwise, if a link was clicked: H check (was its address changed?). Neutralise = put the original
  //     address back before the browser follows it, so the user goes where they meant to go;
  //   - after all page listeners have run (setTimeout 0): restoreE, in case an E hijack was blocked meanwhile.
  // Each click also logs "perf" = how many milliseconds TruthClick's checks took (overhead).
  N.addEL.call(window, 'click', (e) => {
    if (!CLICK) return;
    if (!e.isTrusted) {
      // re-delivered click (restoration) - let it through
      return;
    }
    const t1 = N.now();
    if (vBlock) {
      N.stopImm.call(e); N.preventDefault.call(e);
      neutraliseOverlay(vBlock.el, vBlock.r);
      vBlock = null;
      CLICK.cost += N.now() - t1;
      emit({ module: 'perf', cost_ms: Math.round(CLICK.cost * 1000) / 1000 });
      return;
    }
    const c = CLICK;
    if (DEMO && c.hBlocked && c.anchor) { N.preventDefault.call(e); outline(c.anchor); selfNavigate(c.intended, c.anchor.target === '_blank'); return; }
    if (c.anchor && IS_TOP) {
      const cur = N.hrefDesc.get.call(c.anchor);
      const r = evalH(c.anchor, cur, null, 'click');
      if (ENFORCE && r.decision === 'neutralise') {
        N.hrefDesc.set.call(c.anchor, c.intended);
        toast('neutralise', 'link hijack blocked', `Link had been changed to ${esc(short(cur))}.\nRestored original: ${esc(short(c.intended))}`, proceed(cur, c.anchor.target === '_blank'));
        if (DEMO) { N.preventDefault.call(e); outline(c.anchor); selfNavigate(c.intended, c.anchor.target === '_blank'); }
      } else if (ENFORCE && r.decision === 'warn') {
        toast('warn', 'link was changed', `This link now goes to ${esc(short(cur))} instead of ${esc(short(c.intended))} (score ${r.score}).`);
      }
    }
    c.cost += N.now() - t1;
    emit({ module: 'perf', cost_ms: Math.round(c.cost * 1000) / 1000 });
    // After every listener has run: restore if a hijack was blocked during dispatch.
    N.setTimeout(() => { c.inDispatch = false; restoreE(c); }, 0);
  }, true);

  // ---------- HOVER SCORE (optional: CFG.hover) ----------
  // Shows the H (link) and V (hidden layer) score of whatever is under the pointer:
  //   - always while Alt is held, and
  //   - by itself when a score reaches that module's warn level.
  // It is a "so far" score: E hijacks and click-time rewrites only happen at the click, which the
  // click pipeline above still handles. Nothing here is logged or emitted, and hover is off unless the
  // config sets it, so evaluation runs (whose config is rebuilt from results/1-weights-and-gates/config.json) are unchanged.
  // In simple words: hold the Alt key over a link or element to see its H/V score so far in a small tooltip.
  // This only DISPLAYS information; it never blocks anything.
  let tipHost = null;
  if (CFG.hover && IS_TOP) {
    const H_TXT = {
      href_changed: 'link changed after it appeared', cross_site: 'now points to a different site',
      third_party_writer: 'changed by a third-party script', post_load: 'changed after the page loaded',
      click_time: 'changed at click time', wraps_original: 'original URL wrapped inside the new one',
      element_swap: 'link element was swapped',
    };
    const V_TXT = {
      low_opacity: 'nearly invisible (opacity < 0.1)', no_visible_content: 'no visible content',
      covers_interactive: 'covers a clickable element', cross_site_action: 'leads to another site',
      positioned_on_top: 'positioned on top of the page', third_party_inserted: 'inserted by a third-party script',
    };
    const COL = { allow: '#2e7d32', warn: '#ef8f00', neutralise: '#c62828' };
    const LABEL = { allow: 'low risk', warn: 'warning', neutralise: 'would block' };
    let tipBox = null, last = null, alt = false, timer = null, shownKey = null;

    const tip = () => {
      if (!tipHost) {
        tipHost = document.createElement('cig-hover');
        tipHost.style.cssText = 'all:initial;position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;display:none;';
        tipBox = document.createElement('div');
        tipBox.style.cssText = 'font:12px/1.4 system-ui,Segoe UI,Arial,sans-serif;background:#fff;color:#222;box-shadow:0 4px 18px rgba(0,0,0,.25);border-radius:8px;padding:8px 10px;max-width:340px;word-break:break-all;';
        tipHost.attachShadow({ mode: 'open' }).appendChild(tipBox);
      }
      if (!tipHost.isConnected && document.documentElement) Node.prototype.appendChild.call(document.documentElement, tipHost);
      return tipHost;
    };
    const hide = () => { if (tipHost) tipHost.style.display = 'none'; shownKey = null; };

    // Feature list for one module: fired indicators with their weight (weight 0 = shown but not counted).
    const fired = (mod, x, txt) => Object.keys(x).filter((k) => x[k]).map((k) => {
      const w = (CFG[mod] && CFG[mod].w && CFG[mod].w[k]) ?? 1;
      return `<div style="color:${w ? '#222' : '#999'}">&#10003; ${esc(txt[k] || k)} <span style="color:#888">(w${w})</span></div>`;
    }).join('');
    const head = (mod, name, r) => {
      const m = CFG[mod] || {};
      return `<div style="font-weight:700;color:${COL[r.decision]}">${name}: ${r.score.toFixed(2)} &middot; ${LABEL[r.decision]}</div>` +
        `<div style="color:#888;font-size:11px">warn &ge; ${m.warn ?? 0.3}, block &ge; ${m.act ?? 0.5}</div>`;
    };

    function assess() {
      if (!last) return;
      const { x: px, y: py, target } = last;
      const a0 = target && target.closest ? target.closest('a[href]') : null;
      const a = a0 instanceof HTMLAnchorElement ? a0 : null;
      const stack = N.efp.call(document, px, py).filter((el) => el !== toastHost && el !== tipHost);
      const top = stack[0];

      let h = null;
      if (a) { recordAnchor(a); h = hFeatures(a, N.hrefDesc.get.call(a), null, false); }
      let v = null;
      if (top && top !== document.body && top !== document.documentElement) {
        const vx = vFeatures(top, stack, a);
        v = { x: vx, r: vScore(vx) };
      }
      const hHit = h && h.r.decision !== 'allow';
      const vHit = v && v.r.decision !== 'allow';
      if (!alt && !hHit && !vHit) return hide();
      if (!h && !(v && !v.r.gated)) return hide(); // Alt over plain page content: nothing to score

      let html = '<div style="font-weight:700;margin-bottom:4px">&#128737; TruthClick <span style="font-weight:400;color:#888">(score so far)</span></div>';
      if (h) {
        html += head('H', 'Link', h.r);
        html += `<div style="margin-top:2px">Goes to: ${esc(short(N.hrefDesc.get.call(a)))}</div>`;
        if (h.changed) html += `<div>Original: ${esc(short(h.original))}</div>` + fired('H', h.x, H_TXT);
        else html += '<div style="color:#666">Unchanged since it appeared.</div>';
      }
      if (v && !v.r.gated) {
        html += `<div style="margin-top:${h ? 6 : 0}px">` + head('V', 'Hidden layer', v.r) + fired('V', v.x, V_TXT) + '</div>';
      }
      if (alt) {
        // E cannot be scored before a click; list third-party scripts that would see this click.
        const sites = new Set();
        for (const l of LISTENERS) {
          if (!l.script || !isThirdParty(l.script) || !CLICK_TYPES.has(l.type)) continue;
          const t = l.target;
          if (t === window || t === document || (t && t.nodeType === 1 && top && t.contains(top))) sites.add(siteOf(l.script));
        }
        if (sites.size) html += `<div style="margin-top:6px;color:#666">Click listeners from: ${esc([...sites].slice(0, 4).join(', '))}${sites.size > 4 ? ' &hellip;' : ''}<br>(handler hijacks are only scored at the click)</div>`;
      }

      tip();
      if (html !== shownKey) { tipBox.innerHTML = html; shownKey = html; }
      tipHost.style.display = 'block';
      const bw = tipBox.offsetWidth, bh = tipBox.offsetHeight;
      const left = Math.min(px + 14, innerWidth - bw - 8), topY = py + 18 + bh > innerHeight ? py - bh - 12 : py + 18;
      tipHost.style.left = Math.max(4, left) + 'px';
      tipHost.style.top = Math.max(4, topY) + 'px';
    }
    const schedule = () => { if (!timer) timer = N.setTimeout(() => { timer = null; try { assess(); } catch (_) { hide(); } }, 80); };

    N.addEL.call(window, 'mousemove', (e) => {
      last = { x: e.clientX, y: e.clientY, target: e.composedPath()[0] };
      alt = e.altKey;
      schedule();
    }, true);
    N.addEL.call(window, 'keydown', (e) => { if (e.key === 'Alt' && !alt) { alt = true; N.preventDefault.call(e); schedule(); } }, true);
    N.addEL.call(window, 'keyup', (e) => { if (e.key === 'Alt') { alt = false; N.preventDefault.call(e); schedule(); } }, true);
    N.addEL.call(window, 'blur', () => { alt = false; hide(); });
    N.addEL.call(window, 'scroll', hide, true);
    N.addEL.call(document.documentElement || document, 'mouseleave', hide);
  }

  // Proactive scan for transparent cross-site iframes (clicks inside them never reach this document).
  // Frame scan: an invisible iframe (frame from another site) covering the page is a special case, because
  // clicks INSIDE a frame never reach this page's listeners. So every 0.5 s for the first ~10 s we look at
  // each large frame, run the V check on it, and if it is neutralised we make it click-through. The user
  // can undo this with the "Re-enable frame" button.
  const scanned = new WeakSet();
  function scanFrames() {
    if (!IS_TOP || !document.body) return;
    for (const f of document.querySelectorAll('iframe')) {
      if (scanned.has(f)) continue;
      const r = f.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue;
      const stack = N.efp.call(document, cx, cy);
      if (stack[0] !== f) continue;
      scanned.add(f);
      const x = vFeatures(f, stack, null);
      const s = vScore(x);
      emit({ module: 'V', src: 'scan', features: x, ...s, element: 'IFRAME ' + short(f.src) });
      if (ENFORCE && s.decision === 'neutralise') {
        f.style.setProperty('pointer-events', 'none', 'important');
        outline(f);
        toast('neutralise', 'hidden frame disabled', `An invisible frame from ${esc(short(f.src))} covered the page (score ${s.score}).\nClicks now reach the page underneath.`,
          [['Re-enable frame', () => f.style.removeProperty('pointer-events')]]);
      }
    }
  }
  if (IS_TOP) {
    N.addEL.call(document, 'DOMContentLoaded', scanFrames);
    N.addEL.call(window, 'load', scanFrames);
    let n = 0;
    const iv = setInterval(() => { scanFrames(); if (++n > 20) clearInterval(iv); }, 500);
  }
})();
