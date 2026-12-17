# Automated click-truth check: manual30

Generated 2026-12-11T13:57:12.071Z by `eval/clicktruth.mjs`, config `results/split73/config.json`, wait 6000 ms after each click.

## Detection (one row per link click)

| Set | Clicks | Hijacks | TP | FP | FN | TN | Precision | Recall | F1 | FPR | FNR |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **All** | 29 | 6 | 4 | 1 | 2 | 22 | 0.800 | 0.667 | 0.727 | 0.043 | 0.333 |
| All, strict truth (hijack only if seen without the extension) | 29 | 6 | 4 | 1 | 2 | 22 | 0.800 | 0.667 | 0.727 | 0.043 | 0.333 |

Truth = hijack when, WITHOUT the extension, any tab ended on another party than the clicked link; also counted: a third-party tab that still appeared WITH the extension, or a block of a destination listed in EasyList. Strict truth uses only the run without the extension. Predicted = TruthClick neutralised something during the visit.

Protection on the 6 hijacked clicks: blocked 4, restored to the clicked page 3.

## Clicks

| Click | Original href | Without extension | Truth | TruthClick | Outcome |
|---|---|---|---|---|---|
| 5:todaytvseries.one | https://todaytvseries.one/tvshows/georgie-mandys-first-marriage/ | same tab: https://todaytvseries.one/tvshows/georgie-mandys-first-marriage/ [intended] | clean | allow (H 0) | TN |
| 9:farsi4hd.com | https://www.farsi4hd.com/series/jayi-ke-khorshid-tolou-mikonad-fa-sub/ | same tab: https://www.farsi4hd.com/series/ezdevaj-zibast-fa-sub/ [same-site-other] / new tab: https://flipspins.com/top-zombie-movies-you-can-stream-now/?utm_source=as&utm_campaign=zombie-movies&cep=WN2UamR-84DktCMeq1DwbGMUjVAupIFit8axhGvH0LqW_f86ZOD7IPvRMfU9p3rOIzvs-8OUsot4HYrseo4ImfjJRMI9ju8AaEIEVB5ebh5MVlvOOkm2ENgDe1fhq9a0RiKWOg5HzLFCoRwXlLGBwNECX5VdkI5I-iGmGRpgx_V3UsIAnPkaB526iQqpZN6OCziJu8CbANCfWYjlYdPp-FpmyGGNK9CFbLBW4SLE99Dho0qy9be7SehB-qlfbI7nZseKVC-ihEATm9pTtbduwSm52FeDY6gi8-zdxZIqPNnfZPbJxBuqWa6FbDDAzeaNo3heRTt8odvi-XKCfTV30cVWtO1-MllFyFkLQWDQohpYWzT0UgNxUj1KSC2zhtktgX7e93TxEdAshQkH9MyeOHS89O2wHl8vNOnkmtKew08&lptoken=17a496eb993e89b9661d&utm_medium=24690 [unwanted] | hijack | allow (H 0) | FN |
| 13:slate.com | https://slate.com/life/2026/12/nicky-hilton-rothschild-lobster-salad-nanny.html | same tab: https://slate.com/life/2026/12/nicky-hilton-rothschild-lobster-salad-nanny.html [intended] | clean | allow (H 0) | TN |
| 17:financialpost.com | https://financialpost.com/category/personal-finance/ | same tab: https://financialpost.com/ [stayed] | clean | allow (V 0) | TN |
| 21:hola.org | https://hola.org/products/tv | same tab: https://hola.org/ [stayed] | clean | allow (V 0) | TN |
| 25:torontosun.com | https://torontosun.com/opinion/columnists/no-more-bailouts-for-olivia-chows-big-spending-city-hall | same tab: https://torontosun.com/opinion/columnists/no-more-bailouts-for-olivia-chows-big-spending-city-hall [intended] | clean | allow (H 0) | TN |
| 29:premiumtimesng.com | https://www.premiumtimesng.com/endsars-dashboard-2 | same tab: https://www.premiumtimesng.com/endsars-dashboard-2 [intended] | clean | allow (H 0) | TN |
| 2:animeallstar30.com | https://animeallstar30.com/one-piece-manga-1202-espanol/ | same tab: https://www.suncabo.com/rentals [unwanted] / new tab: https://animeallstar30.com/one-piece-1202-espanol/ [same-site-other] | hijack | neutralise (E 1) | TP |
| 6:episodebd.com | https://episodebd.com/categorylist/40/Radio_Episode.html | same tab: https://jornalmeiahora.com/en/origins-major-music-genres-throughout-time [unwanted] / new tab: https://episodebd.com/categorylist/40/Radio_Episode.html [intended] | hijack | neutralise (E 1) | TP |
| 10:fsharetv.com | https://fsharetv.com/movie/mandingo-episode-1-tt0073349 | same tab: https://fsharetv.com/movie/mandingo-episode-1-tt0073349 [intended] | clean | allow (H 0) | TN |
| 14:nationalpost.com | https://nationalpost.com/category/news/canada/canadian-politics/ | same tab: https://nationalpost.com/ [stayed] | clean | allow (V 0) | TN |
| 18:penguin.co.uk | https://www.penguin.co.uk/discover | same tab: https://www.penguin.co.uk/ [stayed] | clean | allow (V 0) | TN |
| 22:nova.rs | https://nova.rs/vesti/hronika/brat-i-sestra-devojcice-preminule-u-jagodini-na-lecenju-u-tirsovoj-a-otac-hitno-prebacen-u-ukc-kragujevac/ | same tab: https://nova.rs/ [stayed] | clean | allow (V 0) | TN |
| 26:robbreport.com | https://robbreport.com/motors/cars/ | same tab: https://robbreport.com/ [stayed] / new tab: https://robbreport.com/partners/elevate-jet-more-personalized-jet-experience-1238756755/ [same-site-other] | clean | allow (V 0) | TN |
| 30:politika.rs | https://webshop.politika.rs/rs/page/politika | same tab: https://www.politika.rs/ [stayed] / new tab: https://webshop.politika.rs/rs/page/politika [intended] | clean | allow (H 0) | TN |
| 3:apksum.com | https://apksum.com/app/lenovo-launcher/com.lenovo.launcher | same tab: https://apksum.com/app/lenovo-launcher/com.lenovo.launcher [intended] | clean | allow (H 0) | TN |
| 7:devilnovels.com | https://devilnovels.com/esclavo-de-las-sombras/ | same tab: https://devilnovels.com/ [stayed] / new tab: https://ezextractpro.com/?UTM_SOURCE=1508766&UTM_CAMPAIGN=207390676657676800 [unwanted] | hijack | neutralise (E 1) | TP |
| 11:moviebaztv.com | https://moviebaztv.com/series/eshghe-ehtemali-fa-sub/ | same tab: https://moviebaztv.com/series/eshghe-ehtemali-fa-sub/ [intended] / new tab: https://aboutzenlife.com/10-of-the-worlds-best-hiking-trails/?utm_source=as&utm_campaign=best-hking-trails&cep=90ydgMWnfUieCNTDCwqHAXBlFpdgdx6r3z_zTVD8KD5G_y4i2aX8idIO2QiHQbv5rlm1oQaO1rEojpHWZPlF_6rN4RS8sfvuggF3oKtEfAgRBrUMM2YKKNdQ5Vu0Tl6DIzbGfbeWpsyl9hGb7wGkF3r6IBDMLn9jhEjHEwWXVt9QzoqHmSM42aMqFFWxkPimFo_InzZp5-wDqDots_bwRZF_zs_bGtXxRpfUonEEz7Sf--lldCULFM8nWkp3rZjB1V5isx0IHNRu99ztJzB3AUQU9Rm2uGsIfinyE4fRThOkl39LWJHavgY27DUH1wOht_7WmFMrtB8WgcB5T5TdSUpoMjm3Z3Cy2_LC9GSxbKzBLkD506nyXhNnPsSPALsu6cqmiSf8t3CvBR2mPJWP52fkaYYi-SatinVYoS0TaSvCqHGa7_mh1YztW_I-pY4_&lptoken=179d96e699ca89627027&utm_medium=24321 [unwanted] | hijack | allow (H 0) | FN |
| 15:thenation.com | https://www.thenation.com/article/politics/democrats-congress-committee-term-limts/ | same tab: https://www.thenation.com/article/politics/democrats-congress-committee-term-limts/ [intended] | clean | allow (H 0) | TN |
| 19:vancouversun.com | https://vancouversun.com/category/news/bc-news/bc-crime/ | same tab: https://vancouversun.com/ [stayed] | clean | allow (V 0) | TN |
| 23:n1info.rs | https://n1info.rs/vesti/porodica-preminule-devojcice-iz-jagodine-hospitalizovana-sumnja-na-pneumokokni-encefalitis/ | same tab: https://n1info.rs/ [stayed] | clean | allow (V 0) | TN |
| 27:flyfrontier.com | https://www.flyfrontier.com/checkIn | same tab: https://www.flyfrontier.com/ [stayed] | clean | neutralise (V 1) | FP |
| 4:mangayi.com | https://mangayi.com/read/jojos-bizarre-adventure-part-7-steel-ball-run-official-colored/ | same tab: https://mangayi.com/read/jojos-bizarre-adventure-part-7-steel-ball-run-official-colored/ [intended] / new tab: https://ajudeoplaneta.com/en/growing-at-home-simpler-than-it-seems [unwanted] | hijack | neutralise (E 1) | TP |
| 8:comichubfree.com | https://comichubfree.com/comic/thor-2026 | same tab: https://comichubfree.com/comic/thor-2026 [intended] | clean | allow (H 0) | TN |
| 12:euronews.com | https://www.euronews.com/2026/12/11/von-der-leyen-and-costa-to-meet-xi-in-miami-amid-trade-tensions-between-brussels-and-beiji | same tab: https://www.euronews.com/ [stayed] | clean | allow (V 0) | TN |
| 16:gumtree.com | https://www.gumtree.com/postad/category?source=home_banner | same tab: https://www.gumtree.com/ [stayed] | clean | allow (V 0) | TN |
| 20:liteapks.com | https://liteapks.com/app.html | same tab: https://liteapks.com/app.html [intended] | clean | allow (H 0) | TN |
| 24:indiarace.com | https://www.indiarace.com/Home/exNameSearch | same tab: https://www.indiarace.com/Home/exNameSearch [intended] | clean | allow (H 0) | TN |
| 28:canada.com | https://o.canada.com/travel/things-to-know-before-visiting-bangkok | same tab: https://o.canada.com/travel/things-to-know-before-visiting-bangkok [intended] | clean | allow (H 0) | TN |
