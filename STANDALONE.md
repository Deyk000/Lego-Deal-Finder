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
