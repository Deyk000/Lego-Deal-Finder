# Task ledger
Each row gives the objective, implementation scope, dependency, acceptance check, files, status, tests and remaining issues. Planned paths may change when a task starts. A dash in Tests means untested. A dash in Issues means no specific issue recorded. Phase exit criteria are binding in PROJECT_SPEC.md. Dependencies below express the default order. Record any independent work taken around a blocker.

## Phase 00 — Initialization and Continuity

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T00.01 | Initialize Git; preserve the specification | — | Git reports the intended root and the specification matches the attachment byte for byte | PROJECT_SPEC.md | Verified | cmp, git rev-parse | — |
| T00.02 | Create durable documentation, acceptance criteria, phase ledger and checkpoint protocol | T00.01 | A clean checkout passes the continuity check and identifies a single recovery action | AGENTS.md, TASKS.md, HANDOFF.md | Verified | check_continuity.py in clean index export | — |
| T00.03 | Inspect the available development tools | T00.02 | Record actual versions and missing native build or device tools | docs/research/toolchain.md | Verified | PATH, runtime version and SDK path checks | — |
| T00.04 | Prepare offline and GitHub-safe backups | T00.03 | Restore exact refs and verify filtered export | BACKUP.md | Completed | bundle restore and reachable-object audit detailed in BACKUP.md | Remote private status unverified |

## Phase 01 — Research and Feasibility

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T01.01 | Investigate Pazaruvaj and additional Bulgarian retailers | T00.03 | Cite access terms or blockers, distinguish merchant feeds from outbound data and record retailer coverage | DATA_SOURCES.md | Verified | public pages, partner portal and terms read | Outbound rights unresolved |
| T01.02 | Evaluate catalogue identity, lifecycle and image rights | T01.01 | For each proposed field record an authoritative source, rights evidence or an explicit gap | DATA_SOURCES.md | Verified | official product title and public API docs inspected | Lifecycle feed and image license unavailable |
| T01.03 | Verify real product, price and stock retrieval | T01.02 | Trace one exact set through a permitted retailer source including currency, time, orderability and stock contradictions | docs/research/offer-sample.md | Verified | real Product JSON-LD and delivery section cross-checked | Sample excluded; online stock unresolved |
| T01.04 | Evaluate mobile stack and camera options | T01.03 | Compare native build, barcode, OCR, push, operating costs and platform constraints | ARCHITECTURE.md | Verified | official camera, push and OCR documentation inspected | Hardware verification pending |

## Phase 02 — Architecture and Foundation

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T02.01 | Select technology stack; Establish project structure; Scaffold mobile application and backend | T01.04 | Build native shell and API from documented commands | ARCHITECTURE.md, README.md | Blocked | both Hermes bundles; HTTP health 200 and unknown route 404 | Android prebuild passed; launch blocked by missing SDK and adb; iOS host required |
| T02.02 | Configure database; Establish migrations | T02.01 | Apply migrations twice on a clean database without data loss | ARCHITECTURE.md, README.md | Verified | concurrent migration, rerun with existing data, rollback | — |
| T02.03 | Configure automated testing; Configure environment variables; Establish reproducible execution commands | T02.02 | Execute automated checks from a fresh checkout | ARCHITECTURE.md, README.md | Verified | clean clone: npm ci, Android and iOS bundles, HTTP 200 and 404, migrations, continuity | Native launch tracked in T02.01 |

## Phase 03 — Mobile UI and UX Foundation

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T03.01 | Define user journeys; Explore three visual directions; Design the five-item bottom navigation; Design Home, Browse, Deals, Wishlist and Scanner; Design Product Details; Establish typography, spacing and colour system | T02.03 | Compare three directions and navigation treatments for the core journeys | DESIGN.md, docs/screenshots/ | Verified | compared three rendered layouts at 360 and 390 px | All three declined; preserved at visual-review-01 |
| T03.02 | Implement representative working screens; Capture actual mobile screenshots | T03.01 | Run representative screens and inspect narrow-device screenshots in both languages and themes | DESIGN.md, docs/screenshots/ | In Progress | First review plus fourth-direction EN/BG, light/dark and narrow viewport sweep | Physical device still pending |
| T03.03 | Establish the user review checkpoint | T03.02 | Record approval status and reference screenshots at the review checkpoint | DESIGN.md, docs/screenshots/ | Verified | owner approved the fourth direction; baseline retained | — |
| T03.04 | Fourth direction and price-tracking review | T03.01 | Six full-size screen renders, EN/BG, narrow widths, light/dark and disclosure of fixture status | mobile/review/shop/, docs/screenshots/shop/ | Verified | all six screens at two widths, both languages and themes; bundles and fixture isolation checked | Fourth direction approved at approved-design |
| T03.05 | Refine shopping comparisons and tracking controls | T03.04 | Exercise filters, sorting, targets and chart controls without changing navigation | mobile/review/shop | Completed | Chromium shopping interactions and header/navigation pixel regression passed | Live inputs depend on retailer integrations |

## Phase 04 — LEGO Catalogue and Product Imagery

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T04.01 | Implement canonical product model; Integrate verified LEGO catalogue sources; Import eligible active sets; Verify product metadata; Implement lifecycle verification | T03.03 | Resolve canonical variants, verified metadata and lifecycle provenance | backend/catalogue/ | In Progress | Original 12 identities previously tested; scoped lifecycle importer, replay, conflict, regional expiry and offer tests pass | Exact EU SKU and retailer EAN route verified for three live Technic sets; wider coverage pending |
| T04.02 | Integrate legitimate high-quality image sources; Implement image matching and caching | T04.01 | Match authorized images to exact identities and exercise caching | backend/catalogue/ | Not Started | — | — |
| T04.03 | Implement automatic new-product discovery; Measure catalogue coverage | T04.02 | Run discovery twice and measure eligible coverage without duplicates | backend/catalogue/ | In Progress | 19 distinct candidates on one official collection and 21 candidate IDs from one COMSED capture; exact origin and deduplication tested | 14 exact Technic candidate numbers matched across source captures; scheduled acquisition and denominator pending |

## Phase 05 — Retailer Integrations and Stock Verification

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T05.01 | Implement retailer adapter architecture; Implement exact set-number matching; Deduplicate syndicated offers | T04.03 | Validate adapter isolation and deduplicate exact retailer/set matches | backend/retailers/ | In Progress | archived six exact direct observations twice without duplicates; COMSED capture replay and 42234 inspection passed | Scheduled source access and live display pending |
| T05.02 | Integrate Pazaruvaj where legitimate access permits; Integrate additional Bulgarian retailers; Test actual retailer offers | T05.01 | Verify legitimate Pazaruvaj access or document a concrete blocker; test additional retailers | backend/retailers/ | Not Started | — | — |
| T05.03 | Implement direct retailer stock verification; Handle conflicting stock information; Detect expired and unavailable listings; Implement source-specific freshness policies | T05.02 | Reject contradictory, expired and stale offers using retailer-specific evidence | backend/retailers/ | Not Started | — | — |

## Phase 06 — Price Tracking and Historical Data

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T06.01 | Implement scheduled price collection; Store historical observations; Test source failure and retry behaviour | T05.03 | Collect dated observations repeatedly without duplicates and recover from source outages | backend/prices/ | Not Started | — | — |
| T06.02 | Implement cheapest in-stock offer selection; Implement shipping-aware comparison; Implement automatic stale-offer exclusion; Test stock transitions | T06.01 | Exercise fallback to next eligible offer, unknown shipping and stale/stock transitions | backend/prices/ | Not Started | — | — |
| T06.03 | Implement historical calculations | T06.02 | Validate historical median, mean and recorded low against stored observations | backend/prices/ | Not Started | — | — |

## Phase 07 — Browse and Product Details

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T07.01 | Connect approved UI to real data; Implement complete active catalogue browsing; Implement search, filters and sorting | T06.03 | Exercise search, sort, filters and pagination against the active catalogue | mobile/ | In Progress | 42234 rendered via live API at 320 and 390 CSS px; image and direct listing link exercised | Physical-device verification and broader catalogue pending |
| T07.02 | Implement product image galleries; Implement product details; Implement retailer comparisons; Implement historical charts; Implement purchase links; Verify actual mobile layouts | T07.01 | Compare real retailer offers, shipping, gallery, charts and purchase links on device | mobile/ | Not Started | — | — |

## Phase 08 — Deals and Home Recommendations

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T08.01 | Implement verified reference-price selection; Implement deal-scoring algorithm; Implement deal ranking; Implement automatic deal expiration; Implement the Deals destination | T07.02 | Recompute ranked deals from documented compatible reference prices and expire invalid offers | backend/discovery/, mobile/ | Not Started | — | — |
| T08.02 | Implement Home recommendations; Implement new-release discovery; Implement preference-based suggestions; Ensure all recommendations have confirmed in-stock offers | T08.01 | Check cold-start and preference-driven Home suggestions against active offers | backend/discovery/, mobile/ | Not Started | — | — |

## Phase 09 — Wishlist

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T09.01 | Implement wishlist persistence; Implement save and remove actions; Implement target prices; Implement synchronization where appropriate | T08.02 | Persist saved sets and targets across restarts and synchronization | mobile/, backend/wishlist/ | Not Started | — | — |
| T09.02 | Implement price movement information; Implement unavailable-product handling; Implement notification preferences; Implement the Wishlist destination | T09.01 | Edit preferences and show unavailable items and price movement in wishlist rows | mobile/, backend/wishlist/ | Not Started | — | — |

## Phase 10 — Push Notifications

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T10.01 | Configure notification infrastructure; Implement device registration; Implement alert evaluation; Implement mandatory pre-notification stock verification | T09.02 | Register a device and evaluate preferences with fresh pre-send stock evidence | backend/notifications/, mobile/ | Not Started | — | — |
| T10.02 | Implement target-price alerts; Implement price-drop alerts; Implement recorded-low alerts; Implement optional restock alerts; Implement deduplication; Implement deep links; Test actual device delivery | T10.01 | Test target, drop, low and restock triggers, deduplication and deep links with app closed | backend/notifications/, mobile/ | Not Started | — | — |

## Phase 11 — Camera and Product Recognition

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T11.01 | Implement central scanner navigation action; Implement camera access; Implement barcode recognition; Implement set-number OCR; Implement gallery uploads; Implement visual recognition where feasible; Test with real LEGO packaging | T10.02 | Open live camera from center action and test gallery, OCR and barcodes on real packaging | mobile/scanner/ | Not Started | — | — |
| T11.02 | Implement verified catalogue matching; Implement match confirmation; Implement manual fallback; Implement price comparison; Implement direct wishlist saving | T11.01 | Confirm verified matches, manual fallback, comparison and wishlist saving | mobile/scanner/ | Not Started | — | — |

## Phase 12 — Settings, Localization and Reliability

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T12.01 | Implement settings; Implement English and Bulgarian localization; Implement privacy controls; Implement notification management; Implement account functionality where appropriate | T11.02 | Verify settings, account, privacy and notification controls in both languages | mobile/ | Not Started | — | — |
| T12.02 | Implement offline handling; Refine light and dark themes; Test permissions and error states | T12.01 | Exercise offline, permission and error states in light and dark themes | mobile/ | Not Started | — | — |

## Phase 13 — Comprehensive Quality Assurance

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T13.01 | Audit catalogue coverage; Verify retired-set exclusion; Audit product image accuracy; Compare sampled prices against actual retailer listings; Test unavailable and misleading offers; Verify stale-price exclusion; Test stock-status contradictions; Verify automatic product discovery; Test recommendation quality | T12.02 | Audit sampled product, imagery, catalogue, recommendation, availability and price evidence | docs/research/, docs/screenshots/ | Not Started | — | — |
| T13.02 | Test wishlist persistence; Verify push notifications; Test camera recognition; Perform mobile usability testing; Perform visual regression testing; Audit security and privacy; Optimize performance; Resolve critical bugs | T13.01 | Run device workflows, visual regressions, performance and privacy audits; resolve critical defects | docs/research/, docs/screenshots/ | Not Started | — | — |

## Phase 14 — Deployment and Release

| ID | Objective and implementation | Depends on | Acceptance criterion | Relevant files | Status | Tests | Issues |
|---|---|---|---|---|---|---|---|
| T14.01 | Configure production environment; Configure scheduled backend jobs; Configure monitoring; Configure backups and recovery; Document required credentials | T13.02 | Validate authorized production jobs, monitoring, restore and secret configuration | README.md, HANDOFF.md | Not Started | — | — |
| T14.02 | Prepare Android application build; Prepare iOS build where supported; Document installation | T14.01 | Build signed mobile artifacts on supported platforms and verify documented installation | README.md, HANDOFF.md | Not Started | — | — |
| T14.03 | Verify production setup; Create final stable Git checkpoint | T14.02 | Check every final acceptance item and record release checkpoint and remaining external dependencies | README.md, HANDOFF.md | Not Started | — | — |

Recovery checkpoint: restored 7a027d3 and its tags in a separate checkout. The legacy workspace is separately backed up. T04.01 and T05.01 remain the active work.

Refresh priority checkpoint: bounded due refreshes precede discovery across COMSED, Ozone and Bricks.bg. Keep measuring due lag and candidate dispositions. Push and scanner verification follow.

Push checkpoint: event selection, opt-in, queue, freshness recheck and receipt handling implemented. Physical delivery and tap verification are pending credentials and hardware.

Scanner and recovery checkpoint: exact canonical matching and production web confirmation, compare and save verified. SQLite online backup and independent restore verified. Native device testing, configured provider delivery and full-scale refresh timing remain open.

Full COMSED first pass completed. Retailer refresh health is measured with backend.refresh_health. Native test preparation is next.

Device checkpoint: photo decoders, controlled Expo push test and internal APK profile implemented. Native APK creation and hardware testing remain blocked here. Deploy examples prepared locally without provisioning.

Compared the master specification in FEATURE-AUDIT.md. Both mobile-web acceptance flows and isolated push registration/throttle HTTP checks passed. Remaining native and deployment gates are explicit.

Standalone Phase 1: local storage, offline catalogue, existing wishlist migration and portable import/export implemented. Automated SQLite and Web flow verified. Installed Xiaomi verification remains open. See the Phase 2 entry below.

Standalone Phase 2 — In Progress. Sofia collection adapter, exact identity and stock gates, resumable collection and importable export verified with fixtures. Blocked for live data pending BravoStore Web Bot Auth or a merchant-approved feed. Existing Python retailers remain active.

Standalone retailer continuation — Verified in Node for bounded COMSED, Ozone and Bricks.bg live samples, with Android manual entry implemented and fixture-tested. Snapshot restores independently. Installed Android acceptance, full coverage, automatic scheduling and local alerts remain open.

Phase 3 adaptive interface — Verified in Chromium for compact and unfolded grids, two-pane Browse, navigation and editing state. Collection remount and process-interruption behavior covered by unit tests. Physical Android acceptance remains open. Next: automatic foreground refresh.

Native fixes core — Verified by regression tests for mixed historical/live catalogue and collection progress. Physical retest pending.

Native fixes follow-up — Verified by JS/Chromium for thumbnail queue, mixed catalogue visibility, preference retention and bounded reporting. Actual Android image and upgrade acceptance remain open.

Phase 4 coordinator — Verified with isolated queues and controlled time. Automatic launch/resume and resource settings are in progress.

Phase 4 automatic foreground refresh — Verified with controlled fixtures and JS exports. Live coordinator smoke: COMSED and Bricks.bg positive, Ozone stale and backlogged. Installed device verification remains open. Next: Phase 5 Android background collection.
