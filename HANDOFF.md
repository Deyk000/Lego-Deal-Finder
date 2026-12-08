# Resume Brickwatch

2026-12-08 recovery: main and regional-lifecycle-import both resolve to 7a027d3. This separate checkout retains all 17 tags. The legacy Node/Android workspace had no common Git history and remains preserved in its own verified full bundle. Continue from this checkout on feature/comsed-live.

Run `python3 -m backend.comsed_sync` alongside the API. The worker uses public robot-permitted sitemaps and paced product pages, the 1-hour freshness gate, a nominal 40-minute refresh interval and SQLite scheduling state. Outages do not renew observations. It also refreshes enrolled Ozone listings. Retain the merchant HTTP response age when importing evidence. Manually captured Ozone research without that timestamp is archived and does not qualify.

At verification the catalogue exceeded 20 active COMSED sets across multiple themes. Ozone Bonsai Tree 10281 qualified at €36.99 alongside COMSED at €58.75. Ozone Mini Orchid 10343 returned cache evidence older than 1 hour and was withheld. 42226 remains excluded because COMSED displays 5702018140604 while Brickset reports European EAN 5702018067680. No identifier equivalence was established.

Next action: measure additional catalogue coverage, expand eligible Ozone product enrollment and verify a full normal-interval live refresh. Continue monitoring source freshness and Pazaruvaj authorization. On native builds, set EXPO_PUBLIC_BRICKWATCH_API_URL. Captures and the SQLite observations stay outside Git.

Run python3 -m unittest discover -s tests -v, python3 scripts/check_continuity.py and python3 -m backend.database. Start python3 -m backend.server and GET /catalogue. Use python3 -m backend.diagnostics to inspect local coverage. See README.md for importer commands. The tests cover identical replays, conflicts, expiry, order-independent import, regional redirects, store shortages, retirement and cheapest-offer fallback. Physical-device appearance, camera, gallery, native OCR and push delivery remain unverified.

GitHub accepted reads at the base revision. Git push --dry-run returned HTTP 403. No remote development branch or pull request was verified. Resume from the local feature branch until write access is available.
