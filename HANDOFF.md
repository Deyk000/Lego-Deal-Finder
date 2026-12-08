# Resume at visual-review-02

**Phase 03, fourth-direction review.** Last verified task T03.04. Current task T03.03 waits for owner approval or revisions. The checkpoint is tagged `visual-review-02`. The first three directions were reviewed and declined, and `30073bf` remains tagged `visual-review-01`. The intended working tree is clean. Git checkpoints are local.

## Exact next action
Read DESIGN.md, TASKS.md, PROGRESS.md and docs/screenshots/shop/README.md. Inspect git status -sb and git log --oneline --decorate -5. Stop at this checkpoint until the owner reviews the shopping direction. If approved, record which screenshots and constraints were approved, commit them with AGENTS.md updates and resume outstanding native validation. If revisions are requested, update the task and handoff before editing.

## What is implemented
mobile/review/shop/Shop.js owns navigation and the private English/Bulgarian light/dark review. Screens.js, Scanner.js and ui.js contain the shopping screens. Products and linked official photos are local, with hashes and provenance in docs/research/shop/lego-records.json. fixtures.js owns simulated prices, stock, targets and history. No review data was imported into the backend. The default native shell has zero bundled review assets.
No partial work intended at this checkpoint. The screenshot gallery includes a phone-height view, a complete detail view, an empty wishlist and insufficient price history. Scanner uses a sample box in the browser. Physical operation and OCR require device checks.

## Reproduce verification
Open docs/screenshots/shop/README.md for the two-terminal, loopback-only browser capture procedure. From mobile run npm ci when dependencies are absent, then EXPO_PUBLIC_DESIGN_REVIEW=1 npm run bundle for the private Android/iOS exports. Use EXPO_PUBLIC_DESIGN_REVIEW=0 npm run bundle for the default shell. README.md documents Expo Go. Cached photos need no download.
Run python3 -m unittest discover -s tests -v, python3 scripts/check_continuity.py and python3 -m backend.server from the root. Four tests and continuity passed. The browser interaction sweep passed in eight combinations (320/390 width, EN/BG, light/dark) including scanned-sample confirmation and scroll preservation. Both review and default platform bundles exported. No unresolved failed check in this review.

## External requirements
Nothing was published. Official photographs are limited to the owner's private, non-commercial use. A licensed image feed or distribution rights, authorized Pazaruvaj outbound access, verified retailer feeds, signing and notification credentials remain external dependencies. Native installation, hardware camera and device appearance remain unverified.
