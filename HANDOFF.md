# Resume Brickwatch

2026-12-08 recovery: main and regional-lifecycle-import both resolve to 7a027d3. This separate checkout retains all 17 tags. The legacy Node/Android workspace had no common Git history and remains preserved in its own verified full bundle. Continue from this checkout on feature/comsed-live.

Phase 04, T04.01 In Progress, with The approved Expo screens now read /catalogue. The private Web export displays 42234, 42224 and 42235 while COMSED observations remain fresh. The European lane requires a fresh official DE/IE sale, Brickset launch and SKU corroboration, and a matching COMSED EAN. The local stock gate is separate. 42226 was excluded because its EAN differs. The verified captures remain outside Git in ../checks/comsed. The offer TTL is one hour.

Next action: refresh captures through a permitted recurring COMSED source and use `python3 -m backend.comsed_candidates RETAIL_PAGE LEGO_COLLECTION FINAL_LEGO_URL` to match additional themes. Validate each candidate's evidence and retain original observation times. On native builds, set EXPO_PUBLIC_BRICKWATCH_API_URL. Pazaruvaj authorization is unchanged.

Run python3 -m unittest discover -s tests -v, python3 scripts/check_continuity.py and python3 -m backend.database. Start python3 -m backend.server and GET /catalogue. Use python3 -m backend.diagnostics to inspect local coverage. See README.md for importer commands. The tests cover identical replays, conflicts, expiry, order-independent import, regional redirects, store shortages, retirement and cheapest-offer fallback. Physical-device appearance, camera, gallery, native OCR and push delivery remain unverified.

GitHub accepted reads at the base revision. Git push --dry-run returned HTTP 403. No remote development branch or pull request was verified. Resume from the local feature branch until write access is available.
