# Resume Brickwatch

2026-12-08 recovery: main and regional-lifecycle-import both resolve to 7a027d3. This separate checkout retains all 17 tags. The legacy Node/Android workspace had no common Git history and remains preserved in its own verified full bundle. Continue from this checkout on feature/comsed-live.

Phase 04, T04.01 In Progress, with The European lifecycle lane corroborates a fresh official DE/IE sale with Brickset launch and European SKU data. Local offers still require independent Bulgarian stock verification and the matching EAN. The current 42234 captures yielded the first eligible catalogue API result at €49.90 from COMSED. Captures expire automatically.

Next action: connect the approved mobile interface to the live catalogue payload and verify the COMSED listing there. Then automate capture processing for additional candidates. Pazaruvaj authorization is unchanged.

Run python3 -m unittest discover -s tests -v, python3 scripts/check_continuity.py and python3 -m backend.database. Start python3 -m backend.server and GET /catalogue. Use python3 -m backend.diagnostics to inspect local coverage. See README.md for importer commands. The tests cover identical replays, conflicts, expiry, order-independent import, regional redirects, store shortages, retirement and cheapest-offer fallback. Physical-device appearance, camera, gallery, native OCR and push delivery remain unverified.

GitHub accepted reads at the base revision. Git push --dry-run returned HTTP 403. No remote development branch or pull request was verified. Resume from the local feature branch until write access is available.
