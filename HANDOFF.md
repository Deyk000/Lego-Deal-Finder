# Resume Brickwatch

2026-12-08 recovery: main and regional-lifecycle-import both resolve to 7a027d3. This separate checkout retains all 17 tags. The legacy Node/Android workspace had no common Git history and remains preserved in its own verified full bundle. Continue from this checkout on feature/comsed-live.

Phase 04, T04.01 In Progress, with COMSED capture intake verified on feature/comsed-live. The original 16 checkpoint tags, including approved-design and portability-backup, are intact. The approved mobile UI is at approved-design. Private media and the previous SQLite database are available only in the owner's offline backup.

The regional importer, catalogue gate, collection link discovery and developer diagnostics are tested. Start with backend/lifecycle.py, migration 003, backend/discovery.py and DATA_SOURCES.md. The recovered GitHub checkout began empty. Three independently captured US records (10334, 10281, 21375) were imported locally and replayed. Zero Bulgarian lifecycle records and zero eligible offers. The previous checkpoint's 12 identities and six historical Ozone observations belong to the separate private database.

COMSED capture intake is implemented in backend/retailers/comsed.py. The real 42234 capture yielded €49.90 with page-level stock and online ordering controls. Brickset corroborates EU SKU 6588583. The exact German variant has storefront availability without a verified lifecycle assertion. Bulgaria's URL redirects to the US variant. The approved app therefore still has zero eligible real offers. See docs/research/comsed-42234.md for dated evidence and replay commands.

Exact next action: obtain dated active lifecycle evidence eligible for Bulgaria and confirm permitted recurring COMSED access. Then join verified deliveries and pricing to the existing catalogue API, connect the approved interface and expand from the 21 discovered candidate IDs. The Pazaruvaj authorization issue is still open.

Run python3 -m unittest discover -s tests -v, python3 scripts/check_continuity.py and python3 -m backend.database. Start python3 -m backend.server and GET /catalogue. Use python3 -m backend.diagnostics to inspect local coverage. See README.md for importer commands. The tests cover identical replays, conflicts, expiry, order-independent import, regional redirects, store shortages, retirement and cheapest-offer fallback. Physical-device appearance, camera, gallery, native OCR and push delivery remain unverified.

GitHub accepted reads at the base revision. Git push --dry-run returned HTTP 403. No remote development branch or pull request was verified. Resume from the local feature branch until write access is available.
