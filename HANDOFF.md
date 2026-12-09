# Resume Brickwatch

2026-12-08 recovery: main and regional-lifecycle-import both resolve to 7a027d3. This separate checkout retains all 17 tags. The legacy Node/Android workspace had no common Git history and remains preserved in its own verified full bundle. Continue from this checkout on feature/comsed-live.

Run `python3 -m backend.comsed_sync --batch 24` beside `python3 -m backend.server`. Use `python3 -m backend.coverage` for current COMSED exclusion counts and the span of fresh observations. Refresh targets stay at 40 minutes with a one-hour expiry. The worker prioritizes due verified listings, limits requests per host and retains backoff and discovery cursors across restarts.

Ozone discovers numbered listings via brand pagination. Bricks.bg is verified for 11039, 76330 and 77258 and refreshes enrolled products. Hippoland had prices and cart controls but the sampled pages lacked corroborating EANs. eMAG returned HTTP 410. Pazaruvaj authorization is unchanged.

Approved Deals shows labelled retailer comparisons and verified regional LEGO list prices. Historical price references require seven prior observation days. Wishlist persists per installation and mirrors target and alert preferences to SQLite using a device token. The alert delivery service is pending. See DEPLOYMENT.md for the simple standalone host approach.

Refresh priority checkpoint: due verified stock blocks lower-priority discovery. Bricks.bg homepage links enter a persisted exact-match queue. The standard COMSED campaign rule accepts a verified automatic price where the only restriction is no coupon stacking. Next action: verify push event creation, freshness checks and receipt tracking locally.

Push now has a standalone opt-in Expo worker, token enrollment, event deduplication, stock revalidation and tickets/receipts. See PUSH.md. No Expo credentials or physical device are configured. Next action: connect scanner lookups to canonical identities including unavailable sets, then verify private database restore.

Scanner uses exact verified barcode and canonical set-number lookups, including retained unpurchasable identities. The production web fallback, direct comparison and immediate save passed. Native camera/OCR and Expo delivery still need hardware. DEPLOYMENT.md has the standalone service requirements, cost estimate and tested private SQLite restore commands. The private snapshot and source bundle are separate.

Next action: monitor a full steady-state refresh at the new catalogue size, investigate the COMSED campaign dates that disallow automatic verification, and test the scanner and Expo notifications on a signed Android development build. A normal two-product refresh was verified at 40 minutes 11–17 seconds. Patilanci.bg is a possible next source if it can confirm an exact matching EAN.

Refresh benchmark: all COMSED candidates attempted; use python3 -m backend.refresh_health for per-retailer gaps, expiry, retry backlog and DB timings. Scheduled cycles now log HTTP attempts by host. Ozone cache age, rather than a matching-rule change, explains many withheld offers. Next action: test Android photo decoders and prepare controlled push and APK setup.

Device test preparation: ANDROID-TEST.md records native SDK and EAS APK setup, private backend connectivity, scanner acceptance and controlled push. Photo input combines native OCR with Android barcode extraction. Unit tests cover exact candidates and independent decoder failure. The Cloud Gradle build stopped at dependency resolution and the SDK is incomplete. Next action: build via the documented native toolchain or an authorized EAS project, then test on Android hardware.

Final audit and measured workload: FEATURE-AUDIT.md. No COMSED first attempts remain. Ozone still has repeated stale captures and its enrolment queue is unfinished; Bricks rotates category pages. The diagnostic private SQLite snapshot was restored. Exact next action: use ANDROID-TEST.md to link the authorized EAS project or supply the local native toolchain and private HTTPS API, then test on hardware before marking native acceptance complete.

Standalone Phase 1 is on feature/standalone-local-first, based on GitHub main 0da3dea. See STANDALONE.md for the SQLite boundary and sanitized Windows export/import. Automated SQLite and Web offline checks passed; the December 9 Windows backup was not supplied. Next action: install a new Phase 1 Android test build, import the private catalogue on the Xiaomi and test offline re-open, local scanning and backup restoration. Follow with Phase 2 permitted on-device retailer collection, prioritizing LEGO BravoStore Bulgaria.

Run python3 -m unittest discover -s tests -v, python3 scripts/check_continuity.py and python3 -m backend.database. Start python3 -m backend.server and GET /catalogue. Use python3 -m backend.diagnostics to inspect local coverage. See README.md for importer commands. The tests cover identical replays, conflicts, expiry, order-independent import, regional redirects, store shortages, retirement and cheapest-offer fallback. Physical-device appearance, camera, gallery, native OCR and push delivery remain unverified.

GitHub accepted reads at the base revision. Git push --dry-run returned HTTP 403. No remote development branch or pull request was verified. Resume from the local feature branch until write access is available.

Standalone Phase 2 checkpoint on feature/standalone-local-first. The Sofia adapter, resumable collection workflow, strict EU identity and Bulgarian orderability gates, and sanitized capture exporter pass fixture tests. BravoStore requires Web Bot Auth or a merchant-approved feed. No live Sofia assortment was collected or imported. Next action: connect a permitted read-only provider, verify one collection page and product against live evidence, follow all permitted Sofia pages and export the genuine snapshot before porting COMSED, Ozone and Bricks.bg. See STANDALONE.md.

Standalone retailer continuation from 075c95a. Android Settings now starts the COMSED, Ozone and Bricks.bg direct collector, and SQLite v3 separates verified direct evidence from history. COMSED live checks verified 13 offers from 20 examined listings. Web and Android Metro exports and Web offline checks passed. Node live checks exported 18 genuine sets and 21 observations across the three sources. The export imported twice into SQLite v3 without duplicates or live status. See STANDALONE.md for coverage and Windows recovery. Next development task: preserve the approved five-screen design while adapting its layout to the Galaxy Z Fold5. Keep installed Android direct-collection acceptance and automatic scheduling open.

Phase 3 adaptive checkpoint from 1f2a9ed. The cover layout, unfolded two-pane Browse, short landscape scanner and local activity state passed Web QA. Native JS export passed. Installed Android acceptance is still open. See STANDALONE.md for the matrix and verified recovery commands. Next action: add due-only automatic foreground refresh through the existing SQLite retailer queues while keeping manual collection and source freshness unchanged.

Native fixes core: BW-003 catalogue visibility and BW-002 collection metrics. See PROJECT_STATE.md for owner-reported Android findings and recovery. Next action after verifying the core bundle: review image caching, upgrade preferences and bounded manual queue coverage.

Native follow-up checkpoint: BW-005 visible thumbnail downloads and persistent cache, BW-001 guarded preference hydration, and BW-004 pending queue reporting. Read PROJECT_STATE.md first. Next action after installed-device retest is Phase 4 automatic foreground refresh.

Phase 4 coordinator checkpoint. Next action: attach automatic due-only foreground refresh to native AppState after saved catalogue and wishlist hydration. See PROJECT_STATE.md.

Phase 4 verified checkpoint: coordinator bundle first, then automatic foreground refresh, SQLite settings, resource gates, dashboard diagnostics and approved-image fallback. The bounded live smoke verified two of three attempted offers. Next action: test launch/background transitions, Wi-Fi/cellular/low-battery settings, continuation and cutoff on the Xiaomi and Fold5, then start Phase 5 Android background work. See PROJECT_STATE.md and STANDALONE.md.
