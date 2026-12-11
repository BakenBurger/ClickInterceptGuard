# Real-world results, v3.1 (measured)

v3.1 = v3 (same-organisation domain groups) plus the tab-under rule. Produced by `eval/adsites.mjs`, `eval/realsites.mjs --inject` and `eval/report_v31.py`; nothing is estimated. The extension code was injected into every frame at document start (the same MAIN-world `hook.js` the extension runs), because branded Chrome 137+ ignores `--load-extension`. The tab-under rule was written after the v3 run, from hdtube.porn, which is in the adult sample below.

## 1. Sample

| Group | Sites | Tranco ranks | Link clicks compared | Selection |
|---|---|---|---|---|
| Adult ad-heavy | 25 | 1328-5641 | 73 | `adult ad-heavy sites, checked by hand, from data/adsites-candidates.csv (EasyList 202612101847; 2400 pop-up domains; Tranco 382KL ranks 1-9345)` |
| Non-adult ad-heavy | 25 | 1497-16242 | 69 | `non-adult ad-heavy sites, checked by hand (page title and description) from data/adsites-candidates-nonadult.csv; adult sites and ad-network infrastructure domains (Surveza, Monetag pages) removed` |
| Normal (no ad-network filter) | 50 | 2041-2125 | 108 | Tranco 382KL from rank 2041, ad-heavy sample left out |

Ad-heavy sites: the home page HTML (fetched without JavaScript) references a pop-up / pop-under ad network from EasyList's pop-up ad-server sections. Non-adult sites additionally: no RTA adult label or adult meta rating in the page, no adult word in the domain (checked by hand as well), and display / native / affiliate networks (adform, mgid, creativecdn, ...) do not count, because none of them opened a pop-up on any click in the v3 run. Each site: up to 3 visible same-site links (largest first) clicked once without and once with the extension, each in a fresh browser profile. A site counts only when at least one link was clicked in both runs; sites where no link could be clicked (age gate, consent layer) were replaced by the next candidate and are listed at the end.

## 2. Detection: precision, recall, F1 (click level)

A click is a **hijack** (positive) when an unwanted tab or redirect to another site appeared in either run, or the extension blocked a destination that is a known ad domain (EasyList). A click is **flagged** when the extension neutralised something. Clicks on the 50 normal sites are all negatives.

| Set | Clicks | Hijacks | TP | FN | FP | TN | Precision | Recall | F1 | FPR |
|---|---|---|---|---|---|---|---|---|---|---|
| Adult ad-heavy | 73 | 44 | 41 | 3 | 0 | 29 | 1.000 | 0.932 | 0.965 | 0.000 |
| Non-adult ad-heavy | 69 | 3 | 2 | 1 | 0 | 66 | 1.000 | 0.667 | 0.800 | 0.000 |
| All ad-heavy | 142 | 47 | 43 | 4 | 0 | 95 | 1.000 | 0.915 | 0.956 | 0.000 |
| Normal sites | 108 | 0 | 0 | 0 | 0 | 108 | nan | nan | nan | 0.000 |
| **All real sites** | 250 | 47 | 43 | 4 | 0 | 203 | 1.000 | 0.915 | 0.956 | 0.000 |
| All, strict (hijack only if seen without the extension) | 250 | 42 | 38 | 4 | 5 | 203 | 0.884 | 0.905 | 0.894 | 0.024 |

Of the 47 hijacks, 5 were counted only because the blocked destination is a known ad domain (the ad did not fire in the run without the extension). The strict row leaves those out: they then count as false positives, so the strict precision is a lower bound.

## 3. Protection and restoration

Counted on the clicks hijacked **without** the extension (the hijack was seen, so these are certain positives):

- **Block rate** = hijacked clicks with no unwanted tab when the extension is on / hijacked clicks
- **Restoration rate** = hijacked clicks where, with the extension on, no unwanted tab appeared **and** a tab ended on the page the user clicked / hijacked clicks. This is the share of hijacked clicks where the user ends up exactly where they wanted.
- **Restoration rate of blocked clicks** = the same, divided by the blocked clicks only: when the extension stops a hijack, how often it also delivers the original click.

A click can miss its page for reasons unrelated to the extension (the site's own link handler, an age gate); the column "clicked page reached without -> with" shows how often that happens with no extension at all.

| Group | Hijacked without | Block rate | Restoration rate | Restoration rate of blocked clicks | Missed | Unwanted tabs without -> with | Clicked page reached without -> with | Broken (reached without, not with, no hijack) |
|---|---|---|---|---|---|---|---|---|
| Adult | 39/73 (53%) on 15 sites | 39/39 (100%) | 36/39 (92%) | 36/39 (92%) | 0 | 39 -> 0 | 51 -> 57 of 73 | 0 |
| Non-adult | 3/69 (4%) on 1 sites | 2/3 (67%) | 2/3 (67%) | 2/2 (100%) | 1 | 3 -> 1 | 25 -> 27 of 69 | 0 |
| **All ad-heavy** | 42 | 41/42 (98%) | 38/42 (90%) | 38/41 (93%) | | | | |

Blocks by module on ad-heavy sites: E 26, E (tab-under rule) 19, H 1, V 2. Extension time per click: median 1.60 ms, p95 3.50 ms.

Normal sites: 107/108 clicks ended on the same page with and without the extension; page-load time change median -1.0%.

## Per site: adult ad-heavy sites

Unwanted = tabs/redirects to another site after the click. Reached = clicks that got to the clicked page. Blocks: module:score (E = script redirect / pop-up after the click, H = link address swapped, V = invisible layer, TU = tab-under rule).

| Rank | Site | Pop-up network(s) in HTML | Unwanted without -> with | Reached without -> with | TP / FN / FP / TN | Blocks |
|---|---|---|---|---|---|---|
| 1328 | noodlemagazine.com | tsyndicate.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | E:0.667, E:0.667, E:0.667 |
| 1453 | inxxx.com | tsyndicate.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 1471 | pornhat.com | adtng.com xlivrdr.com magsrv.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 1487 | sxyprn.com | magsrv.com exoclick.com pemsrv.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | E:0.833, TU:1, E:0.833, TU:1, E:0.833, TU:1 |
| 1530 | hdtube.porn | magsrv.com exoclick.com | 0 -> 0 | 1/1 -> 1/1 | 0 / 0 / 0 / 1 | - |
| 1560 | luticlip.com | juicyads.com | 2 -> 0 | 0/3 -> 0/3 | 1 / 1 / 0 / 1 | E:0.667 |
| 1562 | xxxvideo.link | tsyndicate.com realsrv.com | 3 -> 0 | 0/3 -> 3/3 | 3 / 0 / 0 / 0 | E:0.667, E:0.667, E:0.667 |
| 1585 | xxxbule.com | magsrv.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 1614 | okxxx1.com | adtng.com xlivrdr.com magsrv.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 1651 | taktube.net | juicyads.com jads.co | 1 -> 0 | 0/3 -> 0/3 | 2 / 1 / 0 / 0 | E:0.667, E:0.667 |
| 1653 | kir2kos.net | juicyads.com | 1 -> 0 | 0/3 -> 2/3 | 3 / 0 / 0 / 0 | V:1, E:0.5, V:1, E:0.5, H:0.765 |
| 1660 | pornhat.one | adtng.com xlivrdr.com magsrv.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 1666 | xorgasmo.com | pemsrv.com magsrv.com exdynsrv.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | E:0.833, E:0.833, E:0.833 |
| 1687 | arabx.cam | holahupa.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | E:0.833, E:0.833, E:0.833 |
| 1691 | leakgallery.com | tsyndicate.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 1696 | arabxn.sex | pemsrv.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 1714 | tamilsexzone.com | tsyndicate.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | TU:1, TU:1, TU:1 |
| 1746 | bhojpurisex.site | tsyndicate.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | TU:1, TU:1, TU:1 |
| 1757 | sexvid1.com | magsrv.com exoclick.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 1814 | p4455.com | magsrv.com pemsrv.com exdynsrv.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | E:1, E:1, E:1 |
| 1820 | kamareels2.com | pemsrv.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | TU:1, E:1, TU:1 |
| 1864 | zbporn.tv | magsrv.com exoclick.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 1884 | freesexkahani.com | tsyndicate.com | 3 -> 0 | 3/3 -> 3/3 | 2 / 1 / 0 / 0 | TU:1, TU:1 |
| 5627 | bfvideo.site | tsyndicate.com | 2 -> 0 | 2/3 -> 3/3 | 3 / 0 / 0 / 0 | TU:1, TU:1, TU:1 |
| 5641 | xgroovy.com | tsyndicate.com | 3 -> 0 | 3/3 -> 3/3 | 3 / 0 / 0 / 0 | TU:1, TU:1, TU:1 |

Left out (no link clicked in both runs), replaced by the next candidate: xhamster46.desi, xhaccess.com, xhamster19.com, xhspot.com, xhamster1.desi, xhsocial.com, f95zone.to, xhopen.com, xhname.com, antarvasna3.com, xhfuck.com, xhfanclub.com, mobilexh.live, xhco.live, xhwide.com.

## Per site: non-adult ad-heavy sites

Unwanted = tabs/redirects to another site after the click. Reached = clicks that got to the clicked page. Blocks: module:score (E = script redirect / pop-up after the click, H = link address swapped, V = invisible layer, TU = tab-under rule).

| Rank | Site | Pop-up network(s) in HTML | Unwanted without -> with | Reached without -> with | TP / FN / FP / TN | Blocks |
|---|---|---|---|---|---|---|
| 1497 | liteapks.com | playrainbet.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 1558 | dogdrip.net | css-load.com content-loader.com 07c225f3.online | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 1946 | euronews.com | content-loader.com | 0 -> 0 | 1/3 -> 1/3 | 0 / 0 / 0 / 3 | - |
| 2545 | slate.com | content-loader.com | 0 -> 0 | 1/3 -> 1/3 | 0 / 0 / 0 / 3 | - |
| 5053 | hola.org | ad-maven.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 5557 | nationalpost.com | content-loader.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 5889 | nova.rs | rtmark.net | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 6628 | thenation.com | content-loader.com | 0 -> 0 | 2/3 -> 2/3 | 0 / 0 / 0 / 3 | - |
| 7255 | n1info.rs | rtmark.net | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 8934 | ilbe.com | magsrv.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 9830 | indiarace.com | refpa.top | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 9867 | naijaprey.tv | goonsupper.com | 0 -> 0 | 0/2 -> 0/2 | 0 / 0 / 0 / 2 | - |
| 10078 | gumtree.com | content-loader.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 10111 | animevost.org | admachina.com | 0 -> 0 | 1/1 -> 1/1 | 0 / 0 / 0 / 1 | - |
| 10167 | 77w19.com | prdredir.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 10532 | manwa.me | exdynsrv.com pemsrv.com | 3 -> 1 | 0/3 -> 2/3 | 2 / 1 / 0 / 0 | E:1, E:1 |
| 10533 | babu88q.com | exoclick.com rtmark.net | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 11086 | financialpost.com | content-loader.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 12409 | penguin.co.uk | webgains.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 13325 | vancouversun.com | content-loader.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |
| 13619 | premiumtimesng.com | aso1.net | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 14299 | torontosun.com | content-loader.com | 0 -> 0 | 3/3 -> 3/3 | 0 / 0 / 0 / 3 | - |
| 15250 | flyfrontier.com | clicktripz.com | 0 -> 0 | 0/1 -> 0/1 | 0 / 0 / 0 / 1 | - |
| 15651 | canada.com | content-loader.com | 0 -> 0 | 2/2 -> 2/2 | 0 / 0 / 0 / 2 | - |
| 16242 | robbreport.com | content-loader.com | 0 -> 0 | 0/3 -> 0/3 | 0 / 0 / 0 / 3 | - |

## 4. Fix after this run: overlay with an inline ad script (manwa.me)

The one non-adult miss: an invisible Adsterra layer (`DIV#creativeDisplayed-adsterra`) covers the links; its click handler comes from ad code pasted inline into the page, so the stack shows the page itself (first party). At pointerdown V saw an invisible layer covering a link but no off-site link, third-party frame or third-party listener, so `cross_site_action` (the only V feature with weight after calibration) was 0; E then saw a first-party `window.open` to seminarycentral.org (Adsterra, forwarding to a casino page) with no intended link and scored 0.333. Change in `hook.js`: when the click lands on an invisible layer that covers a link/button and its destination is unknown, `cross_site_action` is measured when the click actually opens or navigates somewhere instead of guessed at pointerdown; if it goes to another site, V is re-scored with the same weights, the pop-up/navigation is blocked and the click is passed to the element underneath (config `"vPending": false` turns this off). No weight changed; the 160 benchmark test cases give identical outcomes, and no click on the 50 normal sites went to another site, so it cannot have fired there. Developed on this sample, so the re-run below checks the fix; it is not an independent result.

| Measure | Value |
|---|---|
| manwa.me clicks compared | 3 |
| Hijacked without the extension | 2 |
| Unwanted tabs with the fix | 0 |
| Clicked page reached without -> with the fix | 1 -> 3 of 3 |
| Overlay blocks measured at action time | 3 |
