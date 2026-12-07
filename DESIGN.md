# Design record
User approval pending. Home, Browse, Scan, Deals and Wishlist in that order. Scan opens the camera and returns to the previous destination with state preserved. Put imagery, current verified price and retailer comparisons first. Prefer compact native typography, restrained surfaces and one accent.
Phase 03 requires three distinct directions, alternative navigation treatments and actual screenshots of representative screens before review. Verify narrow phones, both languages, text scaling and both themes. Track approved references in docs/screenshots and commit them with permanent constraints.

## Phase 03 review
[Compare all three Home renders](docs/screenshots/review/directions.jpg). The preview is opt-in. The top-right selector switches directions without changing the saved sample or current destination.

| Direction | Composition and purchasing journey | Trade-off |
|---|---|---|
| Folio | Warm paper, serif product names, rust accents. One wide suggested model leads into two compact alternatives. A reader can inspect the model, check offers and save it. | Offers the most room for an assembled model. Fewer suggestions fit above the fold. |
| Lightbox | Charcoal surfaces, a lime scanner and a swipeable strip of large photographs. The next image peeks into view. | Makes browsing by sight easy. Comparing names requires horizontal movement. |
| Index | Blue ink, ruled rows, prominent monospaced set numbers and right-aligned thumbnails. | Compact and fast for collectors who know a number. The photographs carry less detail at this size. |

Home uses historical references to test suggested-set composition. Browse keeps its empty active catalogue distinct from the searchable reference archive. Inspect a model to see the explicit empty-offer state and save it to the session wishlist. The center action opens camera permission or preview immediately, with set-number entry available. Deals accurately remains empty. Production UI, scoring, camera recognition and persisted wishlist behavior are outside this review implementation.

All three have 44-point or larger primary controls and contained photographs. Screenshots cover 360 and 390 logical pixels by 820. Rendered with Chromium from Expo's React Native Web output. Native phone, Bulgarian strings, text scaling and theme switching remain to verify after direction selection. All alternatives are provisional. Stop here for user selection.

Review outcome: Folio, Lightbox and Index reviewed and declined. Fourth direction must support shopping and price decisions with exact official assembled-model photographs, box and gallery, neutral light/dark palettes, modern sans typography, compact collections, comparison prices and tracking actions. Keep central Scan, no direction picker. Review-only price, stock and history fixtures must be visible as such in every capture.
