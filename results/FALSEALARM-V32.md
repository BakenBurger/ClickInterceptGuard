# False-alarm stress test, v3.2 (measured)

v3.2 = v3.1 plus the overlay check at action time and the close button. Produced by `eval/fpsites.mjs` and `eval/report_fp.py`.

The earlier real-site runs clicked only same-site links, which the redirect/pop-up module (it only judges navigations that leave the site) barely sees, so their 0 false alarms say little. This test clicks the legitimate actions most likely to be mistaken for a hijack: **share buttons/links**, **links to another site that open a new tab**, and **other links to another site**. Each is clicked once without and once with the extension, each time in a fresh browser profile. A click is only counted when the target was the element under the mouse in both runs (not covered by a consent banner or menu). Links/buttons about login, sign-up, account, checkout, payment, subscription, donation, download, mail or phone were never clicked, links to known ad domains were skipped, nothing was typed. Headless Chrome, extension injected into every frame at document start.

## Result

| Measure | Value |
|---|---|
| Sites (Tranco 382KL ranks) | 101 (2042-2294): the 50 normal sites of the v3 run where a target could be clicked, plus fresh sites from rank 2126 |
| Legitimate clicks compared | 241 (blank 145, out 86, share 10) |
| **False alarms** (legitimate click blocked) | **10/241 clicks (4.1%), 95% upper bound 7.5%** |
| Sites with a false alarm | 6/101 (5.9%), 95% upper bound 12.5% |
| False alarms on clicks whose destination opened without the extension | 9/213 |
| Warnings (no block) | 2 clicks |
| Blocks of known ad domains during these clicks (not false alarms) | 0 |
| Breakage: destination reached without, not with the extension | 5/241 |
| Destination reached without / with the extension | 213 / 210 of 241 |
| Extension time per click, median | 2.00 ms |

A destination may not open in either run (the link is handled by the site, opens only after consent, or the click did nothing); the "reached" rows show how often that happens without the extension.

## Every decision the extension made

| Site | Clicked | Decision | Module:score | Blocked target | Script | Verdict |
|---|---|---|---|---|---|---|
| utoronto.ca | blank: https://twitter.com/uoft | neutralise | V:1 | I.fa-brands | None | false alarm |
| utoronto.ca | blank: https://www.facebook.com/universitytoronto | neutralise | V:1 | I.fa-brands | None | false alarm |
| utoronto.ca | blank: https://www.instagram.com/uoft/ | neutralise | V:1 | I.fa-brands | None | false alarm |
| jino.ru | out: https://clck.ru/3KZSR2 | neutralise | V:1 | A.absolute | None | false alarm |
| census.gov | share: uscb-footer-social-icon o-facebook-1 | neutralise | V:1 | I.uscb-footer-social-icon | None | false alarm |
| census.gov | blank: https://www.facebook.com/uscensusbureau | neutralise | V:1 | A.uscb-share-icon | None | false alarm |
| constellix.com | out: https://support.constellix.com/ | warn | H:0.647 | https://support.constellix.com/?adobe_mc=MCMID%3D781819482244086003874 | https://transcend-cdn.com/cm/11d09020-8c40-4962-b7b6-e4f2271 | warning |
| constellix.com | out: https://support.constellix.com/ | warn | H:0.647 | https://support.constellix.com/?adobe_mc=MCMID%3D781819482244086003874 | https://transcend-cdn.com/cm/11d09020-8c40-4962-b7b6-e4f2271 | warning |
| constellix.com | out: https://support.constellix.com/ | warn | H:0.647 | https://support.constellix.com/?adobe_mc=MCMID%3D781819482244086003874 | https://transcend-cdn.com/cm/11d09020-8c40-4962-b7b6-e4f2271 | warning |
| techtarget.com | out: https://www.informatechtarget.com/ | neutralise | V:1 | SPAN.itt-brand-name | None | false alarm |
| techtarget.com | out: https://www.informatechtarget.com/ | warn | H:0.647 | https://www.informatechtarget.com/?_sp=ca10af12-f4ec-49c9-9383-073382b | https://static.iris.informa.com/widgets/v3.0/iris-t.js | warning |
| techtarget.com | out: https://www.informatechtarget.com/ | warn | H:0.647 | https://www.informatechtarget.com/?_sp=ca10af12-f4ec-49c9-9383-073382b | https://static.iris.informa.com/widgets/v3.0/iris-t.js | warning |
| techtarget.com | out: https://www.informatechtarget.com/ | neutralise | V:1 | IFRAME players.brightcove.net/1367663370/Hy0Za2OJz_default/index.html | None | false alarm |
| cursor.com | blank: https://x.com/cursor_ai | neutralise | V:1 | SPAN.inline-block | None | false alarm |
| ubc.ca | blank: https://www.facebook.com/universityofbc?fref=ts | neutralise | V:1 | SPAN.icon-facebook-sign | None | false alarm |
| ubc.ca | blank: https://instagram.com/universityofbc | neutralise | V:1 | SPAN.icon-instagram-sign | None | false alarm |

## Clicks reached without but not with the extension

- census.gov: share uscb-footer-social-icon o-facebook-1 - without: ['same-site https://www.census.gov/', 'intended https://www.facebook.com/uscensusbureau'] - with: ['same-site https://www.census.gov/']
- census.gov: blank https://www.facebook.com/uscensusbureau - without: ['same-site https://www.census.gov/', 'intended https://www.facebook.com/uscensusbureau'] - with: ['same-site https://www.census.gov/']
- ubc.ca: blank https://www.facebook.com/universityofbc?fref=ts - without: ['same-site https://www.ubc.ca/', 'intended https://www.facebook.com/universityofbc?fref=ts'] - with: ['same-site https://www.ubc.ca/']
- ubc.ca: blank https://instagram.com/universityofbc - without: ['same-site https://www.ubc.ca/', 'intended https://www.instagram.com/universityofbc'] - with: ['same-site https://www.ubc.ca/']
- eskimi.com: blank https://x.com/eskimidsp?mx=2 - without: ['same-site https://www.eskimi.com/', 'intended https://x.com/eskimidsp?mx=2'] - with: ['same-site https://www.eskimi.com/']

## Sites

| Rank | Site | Clicks (kind: reached without -> with) | Decisions |
|---|---|---|---|
| 2042 | hostpoint.ch | blank: Y->Y | - |
| 2045 | intentiq.com | share: n->n; blank: n->n | - |
| 2047 | railway.app | blank: Y->Y; blank: Y->Y | - |
| 2049 | ninjarmm.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2050 | segment.io | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2051 | crowdstrike.com | share: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2055 | xinhuanet.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2057 | meetup.com | blank: Y->Y; blank: Y->Y | - |
| 2061 | google.it | out: n->n; out: Y->Y | - |
| 2062 | mongodb.com | out: Y->Y | - |
| 2063 | scientificamerican.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2065 | vice.com | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2066 | ssl.com | blank: Y->Y; out: Y->Y | - |
| 2067 | loopia.se | blank: Y->Y; out: Y->Y | - |
| 2069 | npmjs.com | blank: Y->Y; out: Y->Y; out: n->n | - |
| 2070 | iqiyi.com | blank: Y->Y; blank: Y->Y | - |
| 2073 | oreilly.com | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2075 | stripe.network | out: Y->Y; out: Y->Y | - |
| 2079 | coinbase.com | blank: n->n; blank: Y->Y | - |
| 2085 | freebsd.org | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2087 | bls.gov | blank: Y->Y; out: n->n; blank: n->n | - |
| 2089 | mitre.org | share: n->n; blank: n->n; blank: n->n | - |
| 2091 | toasttab.com | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2094 | mega.nz | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2095 | logitech.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2096 | tawk.to | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2099 | mindbox.ru | blank: Y->Y; blank: Y->Y | - |
| 2100 | vivox.com | blank: Y->Y; blank: Y->Y | - |
| 2102 | datto.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2104 | ex.co | blank: n->Y; blank: Y->Y | - |
| 2109 | thousandeyes.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2115 | ubnt.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2118 | utoronto.ca | blank: Y->Y; blank: Y->Y; blank: Y->Y | V:neutralise, V:neutralise, V:neutralise |
| 2125 | feishu.cn | share: Y->Y; blank: Y->Y; out: Y->Y | - |
| 2130 | truste.com | blank: Y->Y | - |
| 2132 | elegantthemes.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2134 | wunderground.com | out: Y->Y | - |
| 2135 | globenewswire.com | out: n->n | - |
| 2136 | bitbucket.org | blank: Y->Y; out: Y->Y; out: Y->Y | - |
| 2138 | jino.ru | blank: Y->Y; out: n->n; blank: Y->Y | V:neutralise |
| 2139 | bootstrapcdn.com | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2140 | 1password.com | blank: Y->Y; out: n->n; blank: Y->Y | - |
| 2142 | asu.edu | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2144 | badoo.com | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2147 | jhu.edu | blank: Y->Y | - |
| 2149 | privacymanager.io | blank: Y->Y | - |
| 2153 | semrush.com | blank: Y->Y; out: Y->Y; out: Y->Y | - |
| 2154 | proofpoint.com | blank: Y->Y; out: n->n; blank: Y->Y | - |
| 2157 | segment.com | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2158 | acronis.com | blank: Y->Y; blank: Y->Y | - |
| 2161 | ed.gov | blank: n->n; blank: n->n | - |
| 2165 | census.gov | share: Y->n; blank: Y->n; out: Y->Y | V:neutralise, V:neutralise |
| 2166 | wikihow.com | out: Y->Y | - |
| 2168 | beeline.ru | blank: Y->Y; blank: Y->Y | - |
| 2169 | constellix.com | out: Y->Y | H:warn, H:warn, H:warn |
| 2170 | adthrive.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2174 | hhs.gov | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2175 | msu.edu | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2177 | nip.io | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2178 | ufl.edu | blank: Y->Y; out: Y->Y; blank: n->Y | - |
| 2179 | typepad.com | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2182 | quantummetric.com | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2183 | techtarget.com | out: Y->Y | V:neutralise, H:warn, H:warn, V:neutralise |
| 2187 | squareup.com | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2189 | justice.gov | blank: Y->Y; blank: Y->Y | - |
| 2190 | timeanddate.com | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2192 | aditude.io | out: Y->Y; blank: Y->Y | - |
| 2193 | house.gov | blank: Y->Y | - |
| 2194 | island.io | out: Y->Y; out: Y->Y | - |
| 2196 | apple.news | share: n->n; blank: Y->Y; out: n->n | - |
| 2197 | unicef.org | blank: Y->Y; blank: Y->Y | - |
| 2199 | wa.link | share: n->n; share: n->n; share: n->n | - |
| 2201 | moe.video | blank: Y->Y; out: n->n; out: Y->Y | - |
| 2202 | nodejs.org | blank: Y->Y; out: n->n; blank: Y->Y | - |
| 2203 | cymru.com | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2205 | ahrefs.com | out: Y->Y | - |
| 2209 | useinsider.com | blank: n->n; blank: Y->Y; blank: Y->Y | - |
| 2210 | cursor.com | blank: Y->Y; out: Y->Y; blank: Y->Y | V:neutralise |
| 2217 | ubc.ca | blank: Y->n; out: Y->Y; blank: Y->n | V:neutralise, V:neutralise |
| 2246 | about.com | blank: Y->Y; blank: Y->Y | - |
| 2251 | eskimi.com | blank: Y->Y; blank: Y->n; blank: Y->Y | - |
| 2252 | web.app | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2254 | barnesandnoble.com | out: Y->Y | - |
| 2257 | abcnews.com | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2260 | example.org | out: Y->Y | - |
| 2261 | asana.com | share: Y->Y; blank: Y->Y | - |
| 2267 | wikisource.org | out: Y->Y; out: Y->Y; out: Y->Y | - |
| 2270 | business.site | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2274 | mgid.com | out: Y->Y | - |
| 2276 | typekit.com | out: Y->Y; out: Y->Y | - |
| 2280 | jumpcloud.com | blank: Y->Y | - |
| 2281 | trustedstack.com | blank: Y->Y | - |
| 2283 | axios.com | blank: Y->Y | - |
| 2284 | automattic.com | blank: Y->Y; out: Y->Y; out: Y->Y | - |
| 2285 | mashable.com | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2286 | rockstargames.com | blank: Y->Y; blank: Y->Y | - |
| 2288 | samba.tv | blank: Y->Y; out: Y->Y; blank: Y->Y | - |
| 2289 | www.gov.cn | blank: n->n | - |
| 2290 | adp.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2293 | betterstackdata.com | blank: Y->Y; blank: Y->Y; blank: Y->Y | - |
| 2294 | google.nl | out: n->n; out: Y->Y | - |

Not usable (no cross-site link/share button, or none clickable in both runs): 44 sites - julydns.com, dhl.com, semanticscholar.org, lego.com, acrobat.com, adswizz.com, broadcom.com, bing-pe.com, udemy.com, sony.com, trip.com, medal.tv, fb.watch, m.me, connatix.com, evergage.com, amazonaws.com.cn, a.co, ay.delivery, tenda.com.cn, fyber.com, mmcdn.com, ign.com, iponweb.net, sap.com, bazaarvoice.com, ionos.de, salesforce-scrt.com, itu.int, collegeboard.org, engadget.com, roche.com, didiglobal.com, unity.com, thesun.co.uk, photobucket.com, im-apps.net, nielsen.com, ihg.com, goguardian.com, coinmarketcap.com, innovid.com, messenger.com, altervista.org.

**Not covered:** logged-in use (web mail, office suites, banking), sign-in with Google/Microsoft/Apple, payment and 3-D Secure pop-ups, forms. The one known real-use false alarm (Microsoft 365 -> SharePoint, fixed in v3) was of that kind.


## After the fix (v3.3): overlay must cover another clickable element

9 of the 10 false alarms above came from the overlay (V) module, on icons or text **inside** the link that was clicked (icon fonts such as Font Awesome are drawn by CSS, so the element has no "visible content" by our test). All 9 had `covers_interactive = 0`; every real overlay hijack seen so far (30 deceptive benchmark cases, kir2kos.net, manwa.me) had `covers_interactive = 1`. v3.3 adds a gate: V only judges a layer that covers another clickable element (config `"vCovers": false` turns it off). No weight changed; the 160 benchmark test cases give identical outcomes.

| Set | Sites | Clicks | False alarms | 95% upper bound | Sites with a false alarm | Breakage | Warnings |
|---|---|---|---|---|---|---|---|
| v3.2 before the fix (above) | 101 | 241 | 10 (4.1%) | 7.5% | 6 | 5 | 2 |
| v3.3, the 6 sites that had false alarms (re-test) | 5 | 15 | 0 (0.0%) | 21.8% | 0 | 0 | 0 |
| **v3.3, fresh held-out sites (never used before)** | 16 | 30 | 0 (0.0%) | 11.6% | 0 | 0 | 0 |

Held-out sites: Tranco ranks 2402-2435: sardine.ai, register.com, nubank.com.br, mos.ru, lastpass.com, wasabisys.com, mydramawave.com, earthlink.net, politico.com, locaweb.com.br, uiuc.edu, imf.org, hoyoverse.com, trustindex.io, cctv.com, splashtop.com.

