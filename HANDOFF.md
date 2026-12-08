# Approved design foundation

Owner approved visual-review-02. Last verified T03.03. Stable checkpoint approved-design. Next refine shopping controls and begin canonical catalogue eligibility; device validation remains pending.

## What is implemented
mobile/review/shop/Shop.js owns navigation and the private English/Bulgarian light/dark review. Screens.js, Scanner.js and ui.js contain the shopping screens. Products and linked official photos are local, with hashes and provenance in docs/research/shop/lego-records.json. fixtures.js owns simulated prices, stock, targets and history. No review data was imported into the backend. The default native shell has zero bundled review assets.
No partial work intended at this checkpoint. The screenshot gallery includes a phone-height view, a complete detail view, an empty wishlist and insufficient price history. Scanner uses a sample box in the browser. Physical operation and OCR require device checks.

## Reproduce verification
Open docs/screenshots/shop/README.md for the two-terminal, loopback-only browser capture procedure. From mobile run npm ci when dependencies are absent, then EXPO_PUBLIC_DESIGN_REVIEW=1 npm run bundle for the private Android/iOS exports. Use EXPO_PUBLIC_DESIGN_REVIEW=0 npm run bundle for the default shell. README.md documents Expo Go. Cached photos need no download.
Run python3 -m unittest discover -s tests -v, python3 scripts/check_continuity.py and python3 -m backend.server from the root. Four tests and continuity passed. The browser interaction sweep passed in eight combinations (320/390 width, EN/BG, light/dark) including scanned-sample confirmation and scroll preservation. Both review and default platform bundles exported. No unresolved failed check in this review.

## External requirements
Nothing was published. Official photographs are limited to the owner's private, non-commercial use. A licensed image feed or distribution rights, authorized Pazaruvaj outbound access, verified retailer feeds, signing and notification credentials remain external dependencies. Native installation, hardware camera and device appearance remain unverified.
T03.05 in progress. Extend controls in the approved components; preserve the tagged baseline.
Shopping controls passed regression checks. Next T04.01: persistent canonical registry, provenance-bearing observations, expiry and a paged active-catalogue API. Never import preview commerce data.
Stable catalogue-registry checkpoint: local SQL registry and paged /catalogue API verified. Next independent unit is direct retailer evidence import. Production discovery and market coverage remain incomplete.
