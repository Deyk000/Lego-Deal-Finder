# Brickwatch project state

Read this file first when resuming Brickwatch. Update it after each checkpoint. The source of truth for scope is `PROJECT_SPEC.md`; `STANDALONE.md`, `HANDOFF.md` and `FEATURE-AUDIT.md` provide implementation and acceptance history.

## Checkpoints and architecture

- Repository `Deyk000/Lego-Deal-Finder`, branch `feature/standalone-local-first`. Phase 3 was backed up at `efbf88398bbbe24b39e7fe07496f2424a9051a49` (`standalone-phase3-adaptive`). The first native-fix checkpoint is `bc69074fd527d6f1b271b97b54dd2b3de84475bc` (`standalone-native-fixes-core`). Use `standalone-native-fixes` for the follow-up checkpoint.
- Expo/React Native with SQLite v3 on Android and AsyncStorage on Web. The Python API is optional on Android. Direct COMSED, Ozone.bg and Bricks.bg checks use persistent queues, strict identity and lifecycle proof, and a one-hour maximum positive offer lifetime. Imported prices are historical.
- Keep the approved Home, Browse, Scan, Deals and Wishlist, English and Bulgarian, light and dark, Fold5 adaptive layouts, offline browsing, target prices, scanner, and private portable backup. Phase 1 delivered local storage, Phase 2 direct retailer checks, and Phase 3 adaptive layouts and continuity.
- BravoStore requires authorized Shopify access. Pazaruvaj.bg authorization is unresolved. Both integration requirements remain open.

## Owner-reported Android findings

The installed APK upgraded and launched. Wishlist and the €50 Bonsai Tree target survived. Theme and language may have reset during upgrade and persisted after reselection. The genuine 18-set, 21-offer snapshot imported and persisted offline. Online Browse hid imported sets when live offers existed. Home recommendations and Deals showed the collected sample. The owner observed COMSED Bonsai Tree 10281 at €58.75, verified 9 December 2026 at 11:53, and an F1 ACADEMY LEGO Race Car offer at €23.12. This is strong evidence for direct COMSED collection. Settings reported an incorrect counter. Many product images were slow or missing. Native Ozone and Bricks.bg, scanner, Fold5 transitions and battery behavior remain unverified.

## Bugs and next work

- BW-003 and BW-002 are addressed in the core checkpoint. Browse retains eligible saved identities across connectivity changes. Settings reports validated per-run counts and distinguishes interrupted checks. Physical-device retest is pending.
- BW-005: the 18-set export has 17 approved photo URLs. Visible Browse rows get bounded thumbnails, the native app reuses its legacy image cache and saves new photographs in a persistent 96 MiB cache, and unavailable sources have a placeholder. One sample official JPEG returned HTTP 200 at 30,733 bytes. Native cache acceptance is still open.
- BW-001: the possible upgrade reset could not be reproduced here. No older persisted key was identified in the tracked app. The loader preserves choices made during startup and avoids writing defaults solely because it mounted.
- BW-004: the manual pass still checks up to three jobs per retailer. Automated tests verify that rate-limited retries and unprocessed jobs stay pending. Repeat manual checks to resume. Keep broader coverage and tuning for Phase 4.
- Next milestone after the bug fixes is Phase 4 automatic foreground refresh. Background jobs and local notifications follow separately.

## Tests and recovery

The owner independently passed 25 Python and 23 JavaScript tests on Windows for Phase 3. Run `python -m unittest discover -s tests -q`, `node --test tests/*.test.mjs` and `python scripts/check_continuity.py`. Web and Android Metro exports validate the bundles. This checkpoint passed 25 Python and 27 JavaScript tests, the continuity check, Web and Android Metro exports, and a Chromium import test using the genuine snapshot mixed with one live offer. The test switched the API off and back on and confirmed the historical sets remained searchable with zero live purchase actions. Retest the native fixes in an installed APK separately.

The larger private Windows backup has 333 LEGO identities, 363 listings, 3,093 historical observations and 421 lifecycle records. It remains on the other PC and has not been imported. Preserve private databases, tokens and credentials separately. `STANDALONE.md` documents sanitized export and import.

For Windows recovery, verify the bundle SHA-256, run `git bundle verify <bundle>`, then `git fetch <bundle> refs/heads/feature/standalone-local-first:refs/remotes/recovery/standalone-local-first`. With a clean tree, run `git switch feature/standalone-local-first` and `git merge --ff-only refs/remotes/recovery/standalone-local-first`. Cumulative source bundles require `7a027d3`.

## Phase 4 coordinator checkpoint

Start from `ba0fbddc9e881a2062f1568df9fbe41613ca7b35`. The owner independently passed 25 Python and 27 JavaScript tests and installed the corrected Android APK. The catalogue stayed visible online and showed last-known prices with timestamps. The counters displayed numbers. Previously loaded photos persisted, with some image gaps remaining. The reported native final check was 2 verified, 7 processed, 4 failed, 1 withheld and 869 pending listing jobs. At the Ozone stage it showed 1 verified, 4 processed, 2 failed, 1 withheld and 706 pending. At the Bricks stage it showed 1 verified, 5 processed, 3 failed, 1 withheld and 759 pending. These are listing jobs and can include multiple offers for a set. The older build recorded no per-failure reason, so the four historical failures cannot be classified retrospectively. BW-002 was confirmed fixed and BW-003 worked online. BW-004 coverage, BW-005 image gaps and BW-006 failure rate remain open for device retesting.

`standalone-phase4-coordinator` adds continued bounded passes, global wishlist priority, persisted retailer rotation, cancellation and sanitized diagnostics. The queue retains committed observations and each source retains its own retry state. The first checkpoint passed 31 JavaScript and 25 Python tests. The follow-up tag is `standalone-phase4-foreground`. Expo project `@hot_soser/brickwatch`, project ID `fa89241b-cd25-46e0-b968-ab4b03b3b62e`, Android package `bg.brickwatch.mobile`.


Phase 4 follow-up wires due-only launch/resume, Wi-Fi-only catalogue by default, low-battery and optional charging gates, persisted holds, next due time and last verified price time. One bounded Node smoke verified COMSED and Bricks.bg and classified stale Ozone correctly. The existing one-hour maximum positive lifetime still applies independently of the 12/24-hour scheduling targets. JS tests, both Metro exports and Chromium catalogue and adaptive regressions passed. Installed Android acceptance, scheduling impact on battery, broader coverage and image gaps remain open. The next implementation milestone is Phase 5 background collection after hardware retest. Restore `brickwatch-standalone-phase4-foreground.bundle` with the Windows steps above. Main, app identity and signed APK are unchanged.
