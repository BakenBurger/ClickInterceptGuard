# Real-world results, v3 (measured)

Produced by `eval/adsites.mjs`, `eval/realsites.mjs --inject` and this script. Nothing is estimated. v3 = the v2 detector plus the same-organisation domain groups (Microsoft, Google, Meta, ...), with the hover tooltip off. The extension code was injected into every frame at document start (the same MAIN-world `hook.js` the extension runs), because branded Chrome 137+ ignores `--load-extension`.

## 1. Ad-heavy real sites (real click hijacking; RQ1 on real sites)

Selection: Tranco list 382KL in rank order; a site was kept when its home page HTML (fetched without running JavaScript) references a pop-up / pop-under ad network, i.e. a domain with an unconditional `$popup` rule in EasyList's pop-up ad-server sections (`EasyList 202612101847; 2400 pop-up domains; Tranco 382KL ranks 1-9345 (screening paused near rank 7500 when F-Secure blocked node.exe, resumed after node.exe was excluded; the 50 measured sites all come from ranks 360-1864)`). Adult sites were included. Each site: up to 3 visible same-site links (largest first, e.g. video thumbnails) clicked once without and once with the extension, each time in a fresh browser profile (pop-under networks usually fire once per visitor). Chrome 159.0.8154.58, headless, downloads refused. A tab counts as **unwanted** when it ends on another site/organisation than the one clicked (ad pop-up, pop-under or redirect), and the click **reached** its target when a tab ends on the clicked link's page.

| Measure | Value |
|---|---|
| Sites (Tranco ranks) | 50 (360-1864) |
| Link clicks compared (clicked in both runs) | 108 |
| Clicks hijacked **without** the extension (>= 1 unwanted tab/redirect) | 35/108 (32.4%) on 13 site(s) |
| Of those, hijack fully blocked with the extension | 33/35 (94.3%) |
| Of those, blocked **and** the clicked page reached (restoration) | 28/35 (80.0%) |
| Of those, fewer unwanted tabs but not all blocked | 0 |
| Of those, not reduced (missed) | 2/35 (5.7%) |
| Unwanted tabs/redirects in total (without / with) | 35 / 2 |
| Clicks reaching the clicked page (without / with) | 58/108 / 63/108 |
| Unwanted tab **only** with the extension (ad rotation or miss) | 0 |
| Possible breakage: reached without, not reached with, no hijack seen | 0 |
| Neutralise decisions (H / E / V) | 38 (1 / 35 / 2) |
| Neutralise decisions on clicks where no hijack was seen without the extension | 1 |
| Warnings | 0 |
| Extension time per click, median / p95 | 1.40 / 2.40 ms |

Ads rotate between visits, so one run may show an ad and the next not; the "only with the extension" and "no hijack seen" rows are partly this noise, not only errors. Every click is listed below and in `adsites-v3-clicks.md`.

### Per site

| Rank | Site | Pop-up network(s) in HTML | Unwanted tabs without -> with | Reached without -> with | Decisions (module:score) |
|---|---|---|---|---|---|
| 360 | branch.io | looksmart.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 411 | washingtonpost.com | innovid.com | 0 -> 0 | 2/3 -> 2/3 | - |
| 718 | gumgum.com | innovid.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 753 | bild.de | adnxs-simple.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 790 | welt.de | adnxs-simple.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 1124 | olx.pl | creativecdn.com | 0 -> 0 | 0/2 -> 0/2 | - |
| 1210 | gismeteo.ru | adform.net | 0 -> 0 | 3/3 -> 3/3 | - |
| 1328 | noodlemagazine.com | tsyndicate.com | 3 -> 0 | 3/3 -> 3/3 | E:0.667, E:0.667, E:0.667 |
| 1408 | tenki.jp | adform.net | 0 -> 0 | 2/2 -> 2/2 | - |
| 1433 | otomoto.pl | adform.net creativecdn.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 1441 | nesine.com | ligatus.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 1453 | inxxx.com | tsyndicate.com | 0 -> 0 | 3/3 -> 3/3 | - |
| 1471 | pornhat.com | adtng.com xlivrdr.com magsrv.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 1487 | sxyprn.com | magsrv.com exoclick.com pemsrv.com | 3 -> 0 | 3/3 -> 3/3 | E:0.833, E:0.833, E:0.833, E:0.833, E:0.833, E:0.833 |
| 1497 | liteapks.com | playrainbet.com | 0 -> 0 | 3/3 -> 3/3 | - |
| 1498 | bt.dk | adform.net | 0 -> 0 | 0/3 -> 0/3 | - |
| 1530 | hdtube.porn | magsrv.com exoclick.com | 2 -> 2 | 3/3 -> 3/3 | - |
| 1553 | goodreturns.in | mgid.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 1558 | dogdrip.net | css-load.com content-loader.com 07c225f3.online | 0 -> 0 | 3/3 -> 3/3 | - |
| 1560 | luticlip.com | juicyads.com | 3 -> 0 | 0/3 -> 0/3 | E:0.667, E:0.667, E:0.667 |
| 1562 | xxxvideo.link | tsyndicate.com realsrv.com | 3 -> 0 | 0/3 -> 3/3 | E:0.667, E:0.667, E:0.667 |
| 1585 | xxxbule.com | magsrv.com | 0 -> 0 | 3/3 -> 3/3 | - |
| 1614 | okxxx1.com | adtng.com xlivrdr.com magsrv.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 1651 | taktube.net | juicyads.com jads.co | 1 -> 0 | 0/3 -> 0/3 | - |
| 1653 | kir2kos.net | juicyads.com | 3 -> 0 | 0/3 -> 2/3 | V:1, E:0.5, H:0.765, V:1, E:0.5 |
| 1660 | pornhat.one | adtng.com xlivrdr.com magsrv.com | 0 -> 0 | 0/3 -> 0/3 | - |
| 1666 | xorgasmo.com | pemsrv.com magsrv.com exdynsrv.com | 3 -> 0 | 3/3 -> 3/3 | E:0.833, E:0.833, E:0.833 |
| 1687 | arabx.cam | holahupa.com | 3 -> 0 | 3/3 -> 3/3 | E:0.833, E:0.833, E:0.833 |
| 1691 | leakgallery.com | tsyndicate.com | 0 -> 0 | 3/3 -> 3/3 | - |
| 1696 | arabxn.sex | pemsrv.com | 0 -> 0 | 3/3 -> 3/3 | - |
| 1714 | tamilsexzone.com | tsyndicate.com | 3 -> 0 | 3/3 -> 3/3 | E:0.833, E:0.833, E:0.833 |
| 1746 | bhojpurisex.site | tsyndicate.com | 3 -> 0 | 3/3 -> 3/3 | E:0.833, E:0.833, E:0.833 |
| 1757 | sexvid1.com | magsrv.com exoclick.com | 0 -> 0 | 3/3 -> 3/3 | - |
| 1780 | threads.net | adform.net | 0 -> 0 | 0/2 -> 0/2 | - |
| 1814 | p4455.com | magsrv.com pemsrv.com exdynsrv.com | 3 -> 0 | 3/3 -> 3/3 | E:1, E:1, E:1 |
| 1820 | kamareels2.com | pemsrv.com | 2 -> 0 | 3/3 -> 3/3 | E:0.667, E:0.833, E:0.667 |
| 1864 | zbporn.tv | magsrv.com exoclick.com | 0 -> 0 | 3/3 -> 3/3 | - |

## 2. Normal real sites (false positives, breakage, overhead; RQ2)

Fresh Tranco 382KL sites in rank order from rank 2041 (after the v2 held-out sites), leaving out the ad-heavy sample. Same protocol and measures as the v1/v2 runs in `RESULTS.md`: home page loaded 3 times with and 3 times without the extension (alternating), then up to 3 visible same-site links clicked in both browsers.

| Measure | v3, fresh sites |
|---|---|
| Sites (Tranco ranks) | 50 (2041-2125) |
| Link clicks compared | 108 |
| Clicks ending on the same page with and without extension | 107/108 (99.1%) |
| Neutralise decisions (false positives) | 0 on 0 site(s) (0.0% of sites) |
| Warnings | 0 |
| Page-load time change, median / p95 | -1.0% / +32.3% |
| JS heap per page, median (without / with) | 22.7 / 23.8 MB |
| Extension time per click, median / p95 | 1.50 / 1.90 ms |

Clicks that ended on a different page (real sites change between loads, so not automatically breakage):

- xinhuanet.com: https://xszg-pc.app.xinhuanet.com/home - without: ['https://www.xinhuanet.com/', 'https://xszg-pc.app.xinhuanet.com/home'] - with: ['https://www.xinhuanet.com/', 'https://xszg-pc.app.xinhuanet.com/']

## 3. Fix after the run: tab-under rule

The two missed hijacks (hdtube.porn) were a **tab-under**: about 90 ms after the click the site's own script (`/tdh/hdt.js`, served from hdtube.porn itself) opens the clicked video in a new tab and sends the original tab to `hdtube.porn/paps/...`, a same-site address the server redirects to stripchat.com. v3 only scores script navigations that leave the site, so it saw nothing. Rule added to `hook.js`: after a trusted click, if a script opens the clicked link in a new tab and then moves the current tab anywhere else, that move is cancelled. It is a fixed rule (config `"tabUnder": false` turns it off), not a scored feature, so the calibrated weights are unchanged; the 160 benchmark test cases give identical outcomes with it. It was developed on this sample, so the re-run below is a check of the fix, not an independent result.

| Measure | Value |
|---|---|
| hdtube.porn clicks hijacked without the extension | 2/3 |
| Of those, blocked with the fix | 2/2 |
| Of those, clicked page reached with the fix | 2/2 |
| Date | 2026-12-10 |
