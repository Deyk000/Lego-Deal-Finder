# Resume Brickwatch
**Phase 02 — Architecture and Foundation.** Latest stable checkpoint is the tag `foundation-checks`. Last verified task T02.03. Current task T02.01 is blocked at native installation and launch. T02.02 and T02.03 are verified independently. The intended working tree is clean. No configured remote.

## Exact next action
Read PROJECT_SPEC.md sections 19–20, 27 and Phase 02, TASKS.md, ARCHITECTURE.md and DESIGN.md. Inspect git status -sb and git log --oneline --decorate -5. Resume T02.01 on an Android development host with a JDK, Android SDK, adb and an emulator or attached phone. In mobile run npm ci and npm run android. Verify native launch and record device, build and outcome. Verify iOS separately on macOS with Xcode. Then begin T03.01, the comparative design study and primary journeys. No design has been user-approved.

## What runs
The Expo shell in mobile/index.js builds Android and iOS Hermes bundles. backend/server.py serves local liveness. backend/database.py applies the SQLite source/job migration. No retailer adapters or production offers are enabled. All source feasibility claims and the excluded observation for 10281 are in DATA_SOURCES.md and docs/research/offer-sample.md.

## Verification and commands
From the repository root run python3 scripts/check_continuity.py, python3 -m unittest discover -s tests -v and python3 -m backend.server. For mobile run npm ci and npm run bundle from mobile. These commands passed from a clean clone, including health HTTP 200, missing route 404, migration rollback, concurrent startup and preservation across restart. In the clean clone, npm run android -- --no-install generated the Android native project and then stopped at SDK discovery and missing adb. No native device screenshots, install or delivery tests exist. No partially implemented uncommitted changes expected. See README.md for detailed commands.

## External dependencies
Authorized retailer data and image rights, reliable lifecycle evidence and source-specific stock freshness agreements remain outstanding. Pazaruvaj requires prior consent for content use. Push credentials, signing and store accounts will be needed in later phases. No credentials in Git, no deployment and no remote backup.

Resumed 89d7936. Check SDK 58 Expo Go on a physical phone, revise disclaimer interpretation and exercise direct-source integration. Then build three review-only rendered directions and stop for selection.
Direct-source research checkpoint. Next implement opt-in mobile review and verify the phone preview path.

Three opt-in review components are implemented in mobile/review. Exact-set licensed photography and manufacturer records are in review/images/CREDITS.md. Web render and screenshot checks are in progress. Do not select or expand a direction before user approval.
