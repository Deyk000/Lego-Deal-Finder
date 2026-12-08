# Brickwatch shopping review

[Open the six-screen overview at full resolution](overview.jpg). Individual phone captures are 780 × 1688 pixels at the 390-point width and 640 × 1688 pixels at the 320-point width. The complete Details capture extends the viewport vertically to show the retailer rows and chart together. Settings in the application switches language and appearance.

| Screen | English · light | English · dark | Bulgarian · narrow light | Bulgarian · narrow dark |
|---|---|---|---|---|
| Home | [Open](en-light-390/Home.png) | [Open](en-dark-390/Home.png) | [Open](bg-light-320/Home.png) | [Open](bg-dark-320/Home.png) |
| Browse | [Open](en-light-390/Browse.png) | [Open](en-dark-390/Browse.png) | [Open](bg-light-320/Browse.png) | [Open](bg-dark-320/Browse.png) |
| Deals | [Open](en-light-390/Deals.png) | [Open](en-dark-390/Deals.png) | [Open](bg-light-320/Deals.png) | [Open](bg-dark-320/Deals.png) |
| Wishlist | [Open](en-light-390/Wishlist.png) | [Open](en-dark-390/Wishlist.png) | [Open](bg-light-320/Wishlist.png) | [Open](bg-dark-320/Wishlist.png) |
| Product Details | [Open](en-light-390/Details-complete.png) | [Open](en-dark-390/Details-complete.png) | [Open](bg-light-320/Details-complete.png) | [Open](bg-dark-320/Details-complete.png) |
| Scanner | [Open](en-light-390/Scanner.png) | [Open](en-dark-390/Scanner.png) | [Open](bg-light-320/Scanner.png) | [Open](bg-dark-320/Scanner.png) |

[Empty wishlist](en-light-390/Wishlist-empty.png) · [Insufficient observations](en-light-390/History-pending.png) · [Product detail at normal viewport height](en-light-390/Details.png).

These are Chromium renders from the implemented Expo components at two device-pixel units per logical pixel. The scanner shows its sample-box mode. Confirmation, manual entry and navigation can be exercised without a physical camera. The gallery, hardware torch, barcode recognition, photo OCR, native rendering and dynamic text still require device verification.

All prices, availability, reference values, notification settings and historical series in these captures belong to an isolated in-memory scenario. The checkout uses cached official product photographs © the LEGO Group and respective licensors under the owner's private, non-commercial use scope. Keep these screenshots and assets private. [Image provenance](../../../DATA_SOURCES.md)

## Reproduce the review locally

Use installed project dependencies. From mobile, export with the review flag and start a loopback-only server. Run the capture script in a second terminal at the repository root. Chromium, Python Playwright, Pillow and DejaVu Sans are used for rendering and assembling the overview.

    EXPO_PUBLIC_DESIGN_REVIEW=1 EXPO_NO_WEB_SETUP=1 EXPO_NO_TELEMETRY=1 npx expo export --platform web --max-workers 3 --output-dir /tmp/brickwatch-shop
    python3 -m http.server 3242 --bind 127.0.0.1 --directory /tmp/brickwatch-shop

    python3 docs/screenshots/shop/capture.py

This gallery is the approved baseline at visual-review-02. Capture reruns now write to /tmp/brickwatch-shopping-captures. Run python3 scripts/qa/approved_shop.py against the same local server to compare the header and navigation pixels with the approved originals and exercise the refined controls.
