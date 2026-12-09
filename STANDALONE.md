# Brickwatch standalone migration

## Phase 1 storage boundary

The shipped Android app at commit 0da3dea uses the Python API for live catalogue, match and wishlist operations. The work on feature/standalone-local-first keeps those protocols and the approved five destinations. Native storage uses Expo SQLite. The Web preview uses an AsyncStorage adapter with the same repository behavior. Installed Android retains its bundled application shell when the PC and Tailscale are unavailable.

Versioned migrations create indexed set and barcode identities, cached metadata, daily price lows, keyed retailer and evidence records, preferences, refresh jobs and notification history. Phase 1 imports scheduling records as archival evidence. It does not execute them. Each live snapshot writes in one transaction. Repeated observations deduplicate by listing and original verification epoch. Full migrated observations are retained beside compact daily lows. Unchanged live payloads skip redundant writes. The native image cache is separate and capped at 12 MiB, with up to 1 MiB per photo. Previously uncached photographs remain placeholders offline.

Only a successful current backend response in the running session can enable live stock, purchase links or deals. Cached and imported observations always remain historical. The app preserves verified timestamps, and a failed or empty refresh does not erase the catalogue. Known identities support exact offline set-number and barcode lookup. Theme, language and wishlist settings persist, and existing AsyncStorage wishlist revisions migrate without resetting the backend pairing token. Existing backend mirroring remains available.

## Move data from the private Windows backup

Run a Python 3 interpreter from the restored Brickwatch checkout with access to the private backup. The command creates a new file and refuses to overwrite an existing one.

```sh
python -m backend.mobile_export brickwatch-runtime-2026-12-09.sqlite3 brickwatch-mobile-private.json
```

The exporter validates the SQLite schema and integrity, then reads a single transaction. It exports set and lifecycle metadata, public listing and observation fields, daily lows and public scheduling fields. It omits users, device credentials, push tokens, private wishlist records and free-form runtime diagnostics. The existing phone wishlist stays available separately.

Transfer the JSON privately to the phone. Open **Settings → Import catalogue backup** in the Phase 1 build. The importer validates format, version, SHA-256 and data structure, then merges records atomically. Import never promotes stock. Re-imports retain the same evidence keys and historical lows. **Export private backup** creates a checksum-protected JSON of the phone's catalogue and local wishlist/appearance, with no bearer or push tokens. Existing wishlist entries take precedence on restore. Keep this file private and use existing local device encryption or an encrypted archive for off-phone storage. Its checksum detects accidental corruption and does not authenticate a third-party file.

The private December 9 Windows snapshot was not supplied in Cloud. Export tests used the actual Python schema populated with synthetic isolated records. SQLite transaction and persistence tests run on Node 24 using the same SQL as the native repository. Web testing blocked only the catalogue and recognition requests after the genuine data had been loaded. The Android JavaScript export is supplementary. It does not verify installed native SQLite, photo caching or Android share-sheet behavior.

## Remaining phases

Phase 2 will add independent on-device permitted retailer and lifecycle adapters, preserving exact identifiers and the current gates. **LEGO BravoStore Bulgaria is a priority source** alongside the existing COMSED, Ozone.bg and Bricks.bg adapters. Obtain legitimate access and validate policies, EAN mapping, lifecycle and online ordering before activation. Pazaruvaj authorization remains unresolved. The Python backend remains usable as an optional utility and reference implementation.

Phase 3 will use the repository's due-work records for foreground priority and progress. Phase 4 will use Android background scheduling with bounded requests, persistent retries and charging/network constraints. Phase 5 will evaluate local alerts and expand verified scanner coverage using the same local identities, with no required FCM. Phase 6 will test native migration, offline launch, scheduling, battery and local notifications on the Xiaomi before replacing the approved APK. Cache expiry and lifecycle validity will continue to govern displayed offers independently of the scheduling targets.

## Phase 2 — BravoStore Sofia collection

Scope is `https://lego.bravostore.bg/collections/lego-store-sofia`. The adapter accepts collection product-grid links and same-collection pagination. It ignores recommendations outside the grid, external links and the wider sitemap/archive. The mobile repository commits each discovery cursor with its candidate queue, and each processed job with its corresponding catalogue evidence. One bounded pass reserves time for discovery and favors due wishlist listings. Targets are 12 hours for wishlist checks and 24 hours for catalogue checks and discovery. Positive offers retain the existing one-hour maximum and end earlier if the corroborating lifecycle proof expires. These targets do not schedule Android background work in this checkpoint.

On December 9, 2026 the public `robots.txt` and `agents.md` identified Shopify. The public `/.well-known/ucp` bootstrap returned HTTP 200 and advertised catalogue search and lookup. BravoStore's `agents.md` requires Web Bot Auth for agent server-to-server traffic and its public read-only listing access. Cloud has no configured signed identity or merchant-approved product feed. UCP capabilities alone do not confer access or prove that market-specific delivery or EAN data is present. No collection pages or live offers were fetched. No payments, account actions, cart operations or purchases are involved.

Connect an authorized read-only provider to `retailerCollection(bravoAdapter(hash), repository.retailerStore, reader, clock)`. Its `page(url)` returns `{body, url}` for the exact permitted page. Its `product(url)` supplies normalized merchant variant evidence and regional LEGO and Brickset captures. The provider handles authentication, collection policy, status codes, request pacing and `Retry-After`, reported to the collector with `SourcePause`. The app currently has no BravoStore provider configured. Existing Python retailer collection, alerts and UI continue to use their existing paths. COMSED, Ozone and Bricks.bg mobile ports follow the verified BravoStore pass.

### Private authorized capture export

Use `node scripts/export-bravostore.mjs capture-manifest.json brickwatch-bravostore-private.json` with an authorized capture. The manifest contains:

- `collection` with the exact Sofia collection URL.
- `pages` with `{requested, final, file}` for every linked page, using actual request and final URLs plus a UTF-8 capture relative to the manifest.
- `products` with `{product, official, brickset}` entries keyed by each canonical `/products/` URL. `official` and `brickset` each contain `{url, checked, file}` with their actual final URL and observed Unix seconds.
- Each normalized `product` records `url`, `number`, `brand`, `kind`, `condition`, `market`, `variant`, `variantId`, `ean`, `checked`, `stock`, `deliveryToBulgaria`, `onlineOrderable`, `unconditional`, `currency` and `price`. The provider must map these from written merchant evidence. The online flags must come from variant-specific Bulgarian delivery evidence. Explicit excluded classifications only require the corresponding `kind`, `url`, `market` and `checked` fields.

The exporter follows sequential collection pages and reports verified, withheld, excluded, unresolved and uncaptured counts. Output requires at least one current verified offer. It produces the Phase 1 checksum-validated JSON and a SHA-256 sidecar, with no raw pages, credentials or customer information. Import through Settings. Imported prices are historical and cannot enable purchase links. A fresh match requires an official European single-variant LEGO identity, corroborating Brickset EU SKU and EAN, the same exact retailer EAN and a new EUR offer orderable online in Bulgaria. Preorders, pickup-only and physical stock do not qualify. Review live response fields and catalogue markup before enabling a provider, then run one authorized page and product through the importer before processing the entire collection.

## Phase 2 — direct collection on Android

Use **Settings → Check Bulgarian stores**. This starts one foreground pass for COMSED, Ozone.bg and Bricks.bg. The control reports the store being checked, verified offers, failures and whether more work can be done. Repeat the check to continue from its saved cursor. The original catalogue refresh still works with the optional Python API. Web keeps the Python API and import flow because these stores do not provide a supported browser CORS collection interface.

The collectors use the German official LEGO product sitemap for candidate identities independently of retailers. A candidate URL is insufficient for eligibility. Positive observations require the exact regional LEGO single variant and consistent official availability, plus Brickset launch and EU SKU/EAN corroboration, the matching Bulgarian retailer identifier, a new EUR price, and shipping and online ordering evidence. Themes and optional pieces, age and subthemes come from these identity sources when present. Retailer categories never establish theme. Unknown, changed, or ambiguous proof is withheld. The public reader checks site robots rules and exact routes, paces requests per host, holds the same host during redirects, uses a response timeout and size budget, and persists cooldowns for denied or rate-limited responses. The official index uses conditional requests when the server supplies validators. These are catalogue fetches, with no cart or checkout actions.

The direct observation and queue progress share a transaction. SQLite v3 stores latest direct evidence separately from imported or cached history. Older captures cannot overwrite newer stock state. The live view combines verified local readings and compatible optional API data, expires the result within one hour or when lifecycle evidence ends, and retains original checked times. Deals use the same seven-prior-day minimum, verified regional LEGO list price or current competitor evidence as the Python reference. Snapshot import remains historical. Wishlist and catalogue due targets remain 12 and 24 hours. The manual runner has an optional Wi-Fi restriction through local preferences. Battery and charging information should govern future automatic scheduling. No Android worker, recurring infrastructure or local notification delivery was enabled here.

BravoStore remains inactive. Shopify documents tokenless support for products and collections, but this does not remove BravoStore's site-specific Web Bot Auth requirement for agent access. Shopify documents self-signing without Cloudflare enrolment. That still needs a stable public verification key and does not establish permission to retain a historical merchant catalogue. No store-authorized periodic catalogue feed or historical storage entitlement was exposed in the site's published discovery documents. Shopify's general affiliate programme covers referrals to Shopify and supplies no BravoStore product feed. Preserve the Sofia collection adapter and use only a permitted signing identity or feed if one becomes available. Pazaruvaj.bg remains a mandatory future integration with unresolved access. [Shopify Storefront API](https://shopify.dev/docs/api/storefront/latest#authentication) · [BravoStore access policy](https://lego.bravostore.bg/agents.md)

For permitted desktop verification or a historical snapshot, run `node scripts/collect-direct.mjs brickwatch-direct-catalogue.json 20 3` with Node 24. Optional set numbers after the limits prioritize members of the discovered catalogue. Check the per-source summary for pagination, accepted and unresolved records, failures and request counts. The command creates a new checksummed private export only when at least one source verifies an offer. It does not import from the old PC runtime database or require that database.

### Live sample and recovery

The 9 December 2026 run processed the COMSED sitemap and bounded Ozone and Bricks page sets. It exported 18 unique LEGO sets across nine themes, 21 retailer listings and observations, and 18 regional lifecycle records. Importing the actual file twice into a clean SQLite v3 repository kept those counts and left the trusted direct-offer table empty. No private runtime database or device record was used.

| Source | Pages processed | Candidates matched to official index | Without an official candidate | Listing attempts | Eligible sets / online listings | Withheld or unsuccessful |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| COMSED | 1 | 637 | 60 | 20 | 13 / 13 | 7 with unclear online evidence |
| Ozone.bg | 3 | 140 | 2 | 20 | 1 / 1 | 15 stale or changed paths, 4 unresolved regional proofs |
| Bricks.bg | 2 | 44 | 3 | 20 | 7 / 7 | 1 discontinued, 7 unresolved regional proofs, 2 unmatched identifiers or condition, 3 listing request failures and 1 discovery request failure |
| BravoStore | 0 | 0 | 0 | 0 | 0 / 0 | Signed access unavailable |

No duplicate candidate URLs were counted within a source. The raw sitemap and link candidates do not support separate accessory, retired and physical-only totals. No record was classified as one of those categories in this bounded sample. The live reader made 133 requests, including 22 COMSED, 24 Ozone and 24 Bricks requests, and 63 identity-source requests. Five Bricks HTTP or transport failures included one confirmed discontinued listing. The 44,964-byte snapshot has SHA-256 `5c0887b98cb10514afa3ce43f72f83e38af8caec3e25e1aaa99b34ef9f157aa0`. The counts describe the bounded sample.

To restore the source checkpoint on Windows, first compare `Get-FileHash .\brickwatch-standalone-phase2-direct.bundle -Algorithm SHA256` with its checksum. Run the following in the existing clone with a clean working tree. The cumulative bundle requires `7a027d3`, which is already in the recovered feature branch's ancestry.

```powershell
git bundle verify .\brickwatch-standalone-phase2-direct.bundle
git fetch .\brickwatch-standalone-phase2-direct.bundle refs/heads/feature/standalone-local-first:refs/remotes/recovery/standalone-local-first
git switch feature/standalone-local-first
git merge --ff-only refs/remotes/recovery/standalone-local-first
```

If GitHub already contains the checkpoint, use `git pull --ff-only origin feature/standalone-local-first` on that branch instead. The snapshot is a separate download. Compare its PowerShell SHA-256, then import it in Settings as historical data if desired. Direct collection remains independent of the snapshot.

## Phase 3 — adaptive shopping interface

The shopping shell measures logical window width and subtracts the left and right safe insets. One layout model supplies gutters, card widths, panel limits and font-scale-aware column counts. Below the two-pane threshold, a selected product opens in the existing full-width detail flow. On a sufficiently wide Browse window the same mounted catalogue stays on the left and the selected product appears on the right. Other destinations retain the same five-item navigation. Wide Deals and Wishlist use paired rows, Home fits more suggestions, and Scanner and Settings get bounded widths and scrollable controls for short windows. The chart measures its actual pane instead of assuming it fills the device. The same layout rules apply to every device.

The local navigation session saves the destination, exact selected set number, Browse search/filters/sort, detail choices, target-price draft, scanner's manual number and recent scroll offsets. The existing appearance and wishlist stores remain authoritative for preferences and saved items. The same mounted views retain their state across an ordinary resize. A local session reload restores the saved state after content is available. If grid reflow shortens a list, the available scroll extent still determines where scrolling can stop. The navigation store holds UI state only.

The Android scanner mounts the live camera while the scanner is active and the app is in the foreground. Camera recognition and checkout data use the existing paths. A running retailer check and its progress subscribers are independent of the screen component lifecycle inside a running JS process. A process death interrupts the foreground request. The persisted retailer queues and last progress summary remain available for the next manual check. Phase 3 adds no automatic retailer runs.

The Android activity configuration already supports window and screen-layout changes and keyboard resize. Safe-area insets cover platform-reported cutouts and system bars. No hinge-region API or dual-display occlusion support is claimed. Verify actual Fold5 cover-to-inner transitions, split-screen edge insets, Flex Mode, camera and the Android keyboard on hardware. Browser viewport changes and a reload verify layout and persistence behavior; Metro export verifies the Android JavaScript bundle.


### Adaptive verification and Windows recovery

Run `python scripts/qa/adaptive_shop.py --captures /path/to/private/captures` against the local Web export and a live catalogue API. The suite exercised widths of 280, 320, 360, 390, 412, 600, 673, 720, 768, 840 and 1024 logical pixels. It checked split Browse and compact details while resizing without reload, a short window, all five destinations, English/light and Bulgarian/dark, increased browser text size, scanner manual recognition, price sorting, target drafts, filter restoration and scroll recovery. The private screenshot pack contains cover and unfolded details, expanded price history, compact Browse, the landscape scanner and short Settings. The 25 Python and 23 JavaScript tests and continuity validation passed. Web and Android Metro exports passed. Physical Fold5 and Xiaomi acceptance remains open.

Place `brickwatch-standalone-phase3-adaptive.bundle` in the clean Windows clone and compare its SHA-256 before restoring. The cumulative source bundle uses `7a027d3` as its prerequisite and includes the `standalone-phase3-adaptive` checkpoint.

```powershell
Get-FileHash .\brickwatch-standalone-phase3-adaptive.bundle -Algorithm SHA256
git bundle verify .\brickwatch-standalone-phase3-adaptive.bundle
git fetch .\brickwatch-standalone-phase3-adaptive.bundle refs/heads/feature/standalone-local-first:refs/remotes/recovery/standalone-local-first refs/tags/standalone-phase3-adaptive:refs/tags/standalone-phase3-adaptive
git switch feature/standalone-local-first
git merge --ff-only refs/remotes/recovery/standalone-local-first
```

The next implementation milestone is automatic foreground refresh. Use the existing due queues and retain the one-hour maximum positive offer freshness, source backoff and manual check.

## Phase 4 — foreground retailer collection

Android shows its saved catalogue immediately. After catalogue and wishlist hydration, launching or returning to the foreground checks the persisted due queues. The foreground controller coalesces repeated events, prioritizes due wishlist jobs across retailers, then rotates COMSED, Ozone.bg and Bricks.bg in batches of up to three jobs per source. It continues discovery cursors and respects per-source retry times. A run stops when eligible work is exhausted, when paused or cancelled, or at 60 queue actions, 120 requests or six minutes before starting another operation. The request currently in flight has its existing 15-second deadline. Completed observations remain committed. The automatic trigger does not poll while the app stays open or register Android background work.

Automatic refresh, Wi-Fi-only catalogue collection and low-battery protection are enabled by default. Charging-only is optional. On cellular, automatic work is limited to previously discovered wishlist jobs. It reuses the saved official index and defers the large sitemap to Wi-Fi. Power Saver and an unplugged battery at or below 20% hold automatic collection. A manual check remains available with network connectivity. Pause or Stop holds automatic collection until the user checks again or re-enables it. Leaving the foreground or losing connectivity interrupts active collection and preserves pending jobs.

Settings labels cumulative progress, eligible and pending listing jobs, the last confirmed offer, the next due time when resources allow, and sanitized per-retailer reason counts. Connection failures, timeouts, HTTP errors, source limits and parsing failures are distinct from withheld identity, lifecycle, stock and online delivery evidence. Retry-After remains authoritative. Old app runs without reason fields cannot be diagnosed retroactively.

The 12-hour wishlist and 24-hour catalogue/discovery targets describe when work becomes due. Positive offers still expire within one hour or at an earlier lifecycle boundary. Stock, purchase links and Deals can disappear between scheduled checks. Historical prices and original timestamps remain visible, and the next manual check can pick up due work. A selected-product recheck remains a separate follow-up.

Android thumbnails retain the 96 MiB persistent cache, two-download limit and visible-row priority. A failed thumbnail can fall back to the exact approved photo, with the same 1 MiB per-photo limit. Explicitly missing responses receive a 24-hour in-process cooldown. Physical image acceptance remains open.

The bounded Cloud smoke run used 11 real requests and attempted one public listing per store. COMSED and Bricks.bg verified an offer each. The Ozone response was stale and remained pending with backoff. No new assessment of BravoStore or Pazaruvaj access was made. Foreground scheduling and power behavior still need Xiaomi and Fold5 testing on an installed build. Phase 5 is battery-efficient Android background collection, followed by local notifications.
