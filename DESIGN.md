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

## Fourth direction — shopping and price tracking

Home opens with a search affordance and a horizontal collection sized for two suggested sets. A short list of price drops puts current price, reference and savings together. Browse uses a searchable two-column grid with theme selection and price ordering. Deals ranks the sample by percentage saved and includes a 30-day sparkline where observations exist. Wishlist puts target editing and alerts beside each saved model and keeps the retired sample visible.

Use system sans-serif, near-white or charcoal surfaces, a blue interaction accent and green for savings. Official assembled-model photographs sit on white image plates in both appearances. Detail galleries show the matching package, other angles and lifestyle images where available. Prioritize the lowest eligible item price and comparisons, then history. Show known delivery, total and unknown shipping separately. Camera entry remains centered with the previous destination kept mounted underneath.

This direction replaces the experimental selector in the opt-in review. Product photos and names are real. Historical observations, stock and prices in the review are fixtures. The screenshot matrix covers 320 and 390 logical pixels in both languages and appearances. Physical-device and accessibility-scale validation remain pending. The next design decision belongs to the owner. [Review gallery](docs/screenshots/shop/README.md)
Owner approval on 2026-12-08 supersedes the pending review above. The fourth direction at visual-review-02 is the permanent foundation. Further changes are targeted functional refinements.
