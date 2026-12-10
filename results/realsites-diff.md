# v1, first run

## Clicks with a different end page

- aol.com: https://www.aol.com/articles/noaa-map-shows-17-states-095913000.html
  - without: ['https://www.aol.com/articles/noaa-map-shows-17-states-095913000.html']
  - with: ['https://www.aol.com/']
  - decisions: [('V', 'neutralise', 0.75)]
- youtube.com: https://www.youtube.com/shorts/
  - without: ['https://www.youtube.com/shorts/yCwS0L9xqCQ']
  - with: ['https://www.youtube.com/shorts/']
  - decisions: [('E', 'neutralise', 0.5), ('E', 'neutralise', 0.5)]
- twitter.com: https://help.x.com/rules-and-policies/twitter-cookies
  - without: ['https://x.com/', 'https://help.x.com/en/rules-and-policies/twitter-cookies']
  - with: ['https://x.com/', 'https://help.x.com/en/rules-and-policies/x-cookies']
  - decisions: []
- ubuntu.com: https://ubuntu.com/navigation#products-navigation
  - without: ['https://ubuntu.com/#products']
  - with: ['https://ubuntu.com/navigation#products-navigation']
  - decisions: [('E', 'neutralise', 0.5)]
- ubuntu.com: https://ubuntu.com/navigation#use-case-navigation
  - without: ['https://ubuntu.com/#use-case']
  - with: ['https://ubuntu.com/navigation#use-case-navigation']
  - decisions: [('E', 'neutralise', 0.5)]
- ubuntu.com: https://ubuntu.com/navigation#support-navigation
  - without: ['https://ubuntu.com/#support']
  - with: ['https://ubuntu.com/navigation#support-navigation']
  - decisions: [('E', 'neutralise', 0.5)]

## Warn / neutralise decisions

- braze.com: H warn score=0.647 indicators=['href_changed', 'third_party_writer', 'post_load', 'click_time', 'wraps_original'] detail=https://dashboard.braze.com/developers/sign_in?_gl=1*5b7xkf*_gcl_au*MTEyNjIyODI3MC4xNzk2ODkxNjk4 script=https://www.googletagmanager.com/gtag/js?id=G-KZ5Y9ZLHBH&cx=c&gtm=4e6c81
- braze.com: H warn score=0.647 indicators=['href_changed', 'third_party_writer', 'post_load', 'click_time', 'wraps_original'] detail=https://dashboard.braze.com/developers/sign_in?_gl=1*5b7xkf*_gcl_au*MTEyNjIyODI3MC4xNzk2ODkxNjk4 script=https://www.googletagmanager.com/gtag/js?id=G-KZ5Y9ZLHBH&cx=c&gtm=4e6c81
- braze.com: H warn score=0.647 indicators=['href_changed', 'third_party_writer', 'post_load', 'click_time', 'wraps_original'] detail=https://dashboard.braze.com/developers/sign_in?_gl=1*5b7xkf*_gcl_au*MTEyNjIyODI3MC4xNzk2ODkxNjk4 script=https://www.googletagmanager.com/gtag/js?id=G-KZ5Y9ZLHBH&cx=c&gtm=4e6c81
- aol.com: V neutralise score=0.75 indicators=['covers_interactive', 'cross_site_action', 'positioned_on_top', 'third_party_inserted'] detail=IFRAME 18091e6c1177969d5166b7b6ab29856f.safeframe.googlesyndication.com/safeframe/1-0-46/html/contai script=
- aol.com: V neutralise score=0.75 indicators=['covers_interactive', 'cross_site_action', 'positioned_on_top', 'third_party_inserted'] detail=IFRAME 8fe6e86756be455c19eff08839bb2ecc.safeframe.googlesyndication.com/safeframe/1-0-46/html/contai script=
- aol.com: V neutralise score=0.75 indicators=['covers_interactive', 'cross_site_action', 'positioned_on_top', 'third_party_inserted'] detail=IFRAME af8a427e59d5d284f542656152862a55.safeframe.googlesyndication.com/safeframe/1-0-46/html/contai script=
- trendmicro.com: H warn score=0.647 indicators=['href_changed', 'third_party_writer', 'post_load', 'click_time', 'wraps_original'] detail=https://resources.trendmicro.com/GLB-Under-Attack-Form.html?_gl=1*14tcky0*_gcl_au*NzI2MzkwMjUyLjE3OT script=https://www.googletagmanager.com/gtag/js?id=G-J4XSRG212B&cx=c&gtm=4e6c81
- trendmicro.com: H warn score=0.647 indicators=['href_changed', 'third_party_writer', 'post_load', 'click_time', 'wraps_original'] detail=https://resources.trendmicro.com/GLB-Under-Attack-Form.html?_gl=1*14tcky0*_gcl_au*NzI2MzkwMjUyLjE3OT script=https://www.googletagmanager.com/gtag/js?id=G-J4XSRG212B&cx=c&gtm=4e6c81
- trendmicro.com: H warn score=0.647 indicators=['href_changed', 'third_party_writer', 'post_load', 'click_time', 'wraps_original'] detail=https://resources.trendmicro.com/GLB-Under-Attack-Form.html?_gl=1*14tcky0*_gcl_au*NzI2MzkwMjUyLjE3OT script=https://www.googletagmanager.com/gtag/js?id=G-J4XSRG212B&cx=c&gtm=4e6c81
- trendmicro.com: H warn score=0.647 indicators=['href_changed', 'third_party_writer', 'post_load', 'click_time', 'wraps_original'] detail=https://newsroom.trendmicro.com/2026-04-15-TrendAI-TM-Partners-with-Anthropic-to-Extend-Leadership-i script=https://www.googletagmanager.com/gtag/js?id=G-J4XSRG212B&cx=c&gtm=4e6c81
- trendmicro.com: H warn score=0.647 indicators=['href_changed', 'third_party_writer', 'post_load', 'click_time', 'wraps_original'] detail=https://newsroom.trendmicro.com/2026-04-15-TrendAI-TM-Partners-with-Anthropic-to-Extend-Leadership-i script=https://www.googletagmanager.com/gtag/js?id=G-J4XSRG212B&cx=c&gtm=4e6c81
- youtube.com: E neutralise score=0.5 indicators=['broad_scope', 'suppresses_default', 'deferred'] detail=https://www.youtube.com/shorts/ script=https://www.youtube.com/s/_/ytmainappweb/_/js/k=ytmainappweb.kevlar_base.en_US.L
- youtube.com: E neutralise score=0.5 indicators=['broad_scope', 'suppresses_default', 'deferred'] detail=https://www.youtube.com/shorts/ script=https://www.youtube.com/s/_/ytmainappweb/_/js/k=ytmainappweb.kevlar_base.en_US.L
- instagram.com: E neutralise score=0.833 indicators=['third_party', 'cross_site_target', 'broad_scope', 'suppresses_default', 'new_window'] detail=about:blank script=https://static.cdninstagram.com/rsrc.php/v4iiqM4/y7/l/en_US/4lxKSnAhDSeVF1ePs0Ri
- instagram.com: E neutralise score=0.833 indicators=['third_party', 'cross_site_target', 'broad_scope', 'suppresses_default', 'new_window'] detail=about:blank script=https://static.cdninstagram.com/rsrc.php/v4iiqM4/y7/l/en_US/4lxKSnAhDSeVF1ePs0Ri
- instagram.com: E neutralise score=0.833 indicators=['third_party', 'cross_site_target', 'broad_scope', 'suppresses_default', 'new_window'] detail=about:blank script=https://static.cdninstagram.com/rsrc.php/v4iiqM4/y7/l/en_US/4lxKSnAhDSeVF1ePs0Ri
- linkedin.com: V neutralise score=0.75 indicators=['no_visible_content', 'cross_site_action', 'third_party_inserted'] detail=path script=
- linkedin.com: V neutralise score=0.75 indicators=['no_visible_content', 'cross_site_action'] detail=path script=
- linkedin.com: V neutralise score=0.75 indicators=['no_visible_content', 'cross_site_action', 'third_party_inserted'] detail=path script=
- ubuntu.com: E neutralise score=0.5 indicators=['third_party', 'broad_scope', 'deferred'] detail=https://ubuntu.com/#products script=https://scripts.clarity.ms/0.8.78/clarity.js
- ubuntu.com: E neutralise score=0.5 indicators=['third_party', 'broad_scope', 'deferred'] detail=https://ubuntu.com/#use-case script=https://scripts.clarity.ms/0.8.78/clarity.js
- ubuntu.com: E neutralise score=0.5 indicators=['third_party', 'broad_scope', 'deferred'] detail=https://ubuntu.com/#support script=https://scripts.clarity.ms/0.8.78/clarity.js
- pages.dev: V neutralise score=0.75 indicators=['no_visible_content', 'cross_site_action'] detail=path script=

# v2, same sites

## Clicks with a different end page

- youtube.com: https://www.youtube.com/shorts/
  - without: ['https://www.youtube.com/shorts/eTRllLei3SQ']
  - with: ['https://www.youtube.com/shorts/CRyoeVaFYIw']
  - decisions: []

## Warn / neutralise decisions


# v2, fresh held-out sites

## Clicks with a different end page

- norton.com: https://us.norton.com/products?inid=nortoncom-homepage_carousel_norton-360_protection_evergreen
  - without: ['https://us.norton.com/products?inid=nortoncom-homepage_carousel_norton-360_protection_evergreen']
  - with: ['https://us.norton.com/']
  - decisions: []

## Warn / neutralise decisions

- xiaohongshu.com: V neutralise score=1 indicators=['low_opacity', 'no_visible_content', 'covers_interactive', 'cross_site_action', 'third_party_inserted'] detail=IFRAME accounts.google.com/gsi/button script=
- xiaohongshu.com: V neutralise score=1 indicators=['no_visible_content', 'covers_interactive', 'cross_site_action', 'positioned_on_top', 'third_party_inserted'] detail=I.reds-mask script=
- xiaohongshu.com: V neutralise score=1 indicators=['low_opacity', 'no_visible_content', 'covers_interactive', 'cross_site_action', 'third_party_inserted'] detail=IFRAME accounts.google.com/gsi/button script=
- xiaohongshu.com: V neutralise score=1 indicators=['no_visible_content', 'covers_interactive', 'cross_site_action', 'positioned_on_top', 'third_party_inserted'] detail=I.reds-mask script=
- xiaohongshu.com: V neutralise score=1 indicators=['low_opacity', 'no_visible_content', 'covers_interactive', 'cross_site_action', 'third_party_inserted'] detail=IFRAME accounts.google.com/gsi/button script=
- xiaohongshu.com: V neutralise score=1 indicators=['no_visible_content', 'covers_interactive', 'cross_site_action', 'positioned_on_top', 'third_party_inserted'] detail=I.reds-mask script=
- infobae.com: H warn score=0.529 indicators=['href_changed', 'post_load', 'element_swap'] detail=https://www.infobae.com/ultimas-noticias-america/ script=
- infobae.com: H warn score=0.529 indicators=['href_changed', 'post_load', 'element_swap'] detail=https://www.infobae.com/ultimas-noticias-america/ script=

