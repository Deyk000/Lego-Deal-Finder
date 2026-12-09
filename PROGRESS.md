# Progress
T00.01 verified. Local repository initialized, specification copied byte for byte. Next task T00.02 establishes persistent records.
T00.02 verified in the working tree and a clean Git index export. The ledger contains 39 tasks across all 15 phases.
T00.03 verified. Phase 00 exit criteria met. Available and missing build tools recorded.
T01.01 completed the initial source survey. Pazaruvaj requires prior consent. No operational integration.
T01.02 documented official sample identity, catalogue candidates and outstanding lifecycle and image rights.
T01.03 verified real price retrieval for 10281 and documented why the sample cannot qualify as an actionable offer.
T01.04 verified the documented stack capabilities. Phase 01 feasibility study finished with explicit rights, stock and device gaps.
T02.01 partially implemented. Bundled both platforms and exercised the live HTTP API. Native binaries and device launch remain outstanding.
T02.02 verified transactional migrations, concurrent initialization and retention of existing data. The local API migrates the database on startup.
T02.03 verified from a clean clone. Android prebuild succeeded. Native launch stopped at missing Android SDK and adb. Phase 02 remains open at T02.01.
Resumed from foundation-checks. Verified Ozone extraction from a real response, corrected the interpretation of generic warnings and identified the Pazaruvaj publisher authorization route.
T03.01 compared three rendered directions. T03.02 captured thirty viewport renders and exercised navigation, details, saving, manual recognition confirmation and scanner entry. Expo CLI served exposdk:58.0.0 without an Android SDK. T03.03 is paused for user approval. Physical phone and broader language/accessibility verification remain open.
T03.04 verified for the requested private rendered review on 2026-12-08. Reused the complete asset cache and checked all 47 hashes. Delivered 48 phone screenshots across 8 combinations, eight complete Details captures, two additional state captures and a high-resolution overview. Verified target editing, theme filter, sort, search, sample recognition, removal, empty state and scanner return position. Four backend regression tests passed. Android and iOS review exports list 47 assets each; the default exports list zero. No native binary or device observation. T03.03 awaits approval of visual-review-02.
T03.03 verified: owner approved the fourth direction. Next refine shopping controls then proceed to T04.01.
T03.05: verified shopping controls and pixel comparison of the approved header and five-tab navigation. Offline review has confirmed direct purchase URLs for Ozone only; extra shop actions await exact listings.
T04.01: synced 12 official product pages twice; 12 registry entries and zero eligible offers. Live loopback API returned empty EUR catalogue and rejected out-of-range pagination. Five backend tests pass, including loss and recovery of cheapest stock, expiry and retirement.
T05.01 partially implemented. Replayed seven real retailer responses twice. Six unique EUR observations retained with content digests; 10316 excluded for insufficient exact-match evidence. All are historical. Registry and archive data are local ignored SQLite files.
T00.04 prepared owner-only Git and SQLite recovery plus a separate GitHub-safe lineage. Application and approved design unchanged. No remote push.

T04.01 importer subtask tested on three real US pages, including a Bulgarian URL that redirected to the US. T04.03 collection parser found 19 distinct candidates in one US page. Local sample has three identities, three observations of LEGO store/lifecycle evidence and zero Bulgarian offers. The 12/6 private database was not in the export. Ten backend tests pass and continuity validates 42 ledger tasks. The live retailer milestone requires regional lifecycle authority and permitted direct inventory. No mobile or native-device testing in this checkpoint.

## 2026-12-08

Restored repository history at 7a027d3 with 17 tags. The available older Node/Android application and its checks remain separate. The restored baseline passed all 10 unit tests, continuity validation and local SQLite migrations.

Verified the COMSED capture importer on the 42234 listing. It independently checks canonical URLs, LEGO number, new EUR price, explicit stock and the cart control. The preserved real capture recorded an observed price of €49.90 and discovered 21 candidate IDs. Germany and Ireland show the same EU SKU, with no qualifying lifecycle assertion. The Bulgarian request redirected to the US. The catalogue still returns zero eligible offers. All 12 tests and continuity validation passed.

European eligibility now accepts a fresh official EU sale corroborated by Brickset release data and an exact EU SKU and retailer EAN match. Bulgarian stock and offer freshness remain independent. A fresh capture of 42234 verified the first eligible offer, COMSED €49.90, through the catalogue API.

Connected the approved Expo screens to the live catalogue. At 320 and 390 CSS px, verified the COMSED offer, exact official image, timestamp and direct retailer link for 42234. Cross-source discovery matched 14 Technic candidates. 42224 qualified at €117.90 and 42235 at €49.90. 42226 was excluded because COMSED and Brickset reported different EANs. No price history or discounts are asserted from these single observations.

COMSED now has a standalone, rate-limited SQLite worker. The live first pass matched 647 sitemap candidates and refreshed the three previously eligible offers. Tests exercise persistent retry state, idempotent observations, explicit stock removal and restock restoration.

The scheduler surpassed 20 eligible COMSED sets across multiple themes. Ozone passed exact-set, seller, visible price, stock, add-to-cart and delivery checks for Bonsai Tree and now refreshes from the same worker. An overly old cached Ozone response was excluded. The approved screens consume the retailer offers, and the API exposes recorded daily lows using original observation dates.

Added repeatable COMSED candidate accounting with separate categories for untouched, attempted, explicit retirement or stock exclusion, identity mismatch, expired evidence and unresolved orderability. The discovery queue was still running. Unknown categories do not imply retirement or no stock.

COMSED audit ran against 647 sitemap candidates. Ozone automatically discovered and enrolled additional live products. Bricks.bg supplied three verified comparisons; Hippoland and eMAG remained excluded. The Deals and Wishlist flows passed at 320 and 390 CSS px, including removal of an unavailable set from the live catalogue while its wishlist record and alert preference survived reload.

Added a foreground refresh priority guard and public Bricks.bg product discovery. Identified a recurring COMSED campaign where no coupon is required, with dates corroborated by the product markup. Other unresolved records remain held.

Push logic and mocked Expo submission passed. The native app can enroll devices and route notification taps into product details. Actual notification delivery requires EAS and hardware.

Exact scanner recognition and private SQLite recovery passed. Native and web bundles built. The live scanner manual flow passed at 320 and 390 CSS px; actual camera, OCR and push delivery remain unverified. A live SQLite snapshot restored into an independent file with matching content and intact wishlist preferences, evidence and scheduling state.

Observed normal COMSED refresh cycles for 42235 and 42224 after 40 minutes 11 seconds and 40 minutes 17 seconds respectively. Neither crossed the one-hour freshness limit. Bricks.bg discovery extracted 34 numbered homepage links and joined 28 to the official product index. A further Patilanci.bg scout found accessible product discovery and EUR stock markup for 10281. The sampled listing did not expose its corroborating EAN, so it remains unenrolled.

All 647 COMSED candidates received a first attempt. In the 60-minute benchmark COMSED wrote 270 observations, with 208 active offers and a 2,445-second median gap. Ozone wrote 25 observations and 64 previously verified in-stock listings had expired. Browse reads of 100 products took 443–506 ms locally.

Added Android still-image barcode recognition alongside local OCR, a separate device-enrolled Expo test path, and an EAS internal APK build profile. Added private hosting service and backup examples. Home now uses verified deals, dated releases, and locally stored wishlist/view signals.

Measured a full live retailer window, verified that all 647 COMSED candidates had a first pass, and added rotating public Bricks theme pages. Runtime snapshot restored with 2,619 observations. APK output was blocked by Gradle plugin resolution and an incomplete SDK. The private HTTPS deployment and EAS paths are documented.

## 2026-12-09

Standalone Phase 1 branched from confirmed GitHub main at 0da3dea. Added versioned Expo SQLite with local matching, offline catalogue and history, wishlist/settings persistence and checksum-validated portable backups. The Python API remains compatible. SQLite and paused-API Web regression checks passed. No native device verification or Windows private snapshot import was performed.

Standalone Phase 2 checkpoint: BravoStore public UCP discovery confirmed, including search and lookup capabilities. Its Web Bot Auth requirement prevents this environment from collecting the Sofia assortment. Added independently tested Sofia pagination, resumable refresh state, EU identity and Bulgarian delivery gates, and a private capture exporter. No production snapshot created. All 25 Python and 14 JavaScript tests and the continuity ledger check passed.
