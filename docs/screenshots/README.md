# Visual checkpoints
No mobile captures or approved references yet. Record device, viewport, locale, theme, revision and approval status alongside each capture.

## First visual review
See [side by side](review/directions.jpg) and individual PNGs in review/. Files identify direction, screen and viewport width. English only, each direction's own palette, 820 logical pixels tall, release web renderer from the native review component. Credits in mobile/review/images/CREDITS.md. Source at f3c47a2. No approval yet.

To reproduce, from mobile run `EXPO_NO_WEB_SETUP=1 EXPO_PUBLIC_DESIGN_REVIEW=1 npx expo export --platform web --output-dir /tmp/bw-web`, serve that directory on 127.0.0.1:3241 and run `python3 docs/screenshots/review/capture.py` from the repository root with Playwright, Pillow and Chromium available.

## Fourth direction
The first three studies were reviewed and declined. The current [private shopping review](shop/README.md) includes six full-size screens, a long Product Details capture, alternate states and light/dark examples in English and Bulgarian. All approvals remain pending.
