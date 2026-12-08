# Private Android testing

Use a signed APK with the Brickwatch native modules bundled. Expo Go is unsuitable for acceptance because the app uses native text extraction and remote Android push. The Web preview can test manual set entry and the approved screens.

## Build and connect

1. Give the phone and the backend a reachable private HTTPS origin. A Linux backend with Tailscale Serve on the same personal tailnet is one option. Install Tailscale on the phone and connect it to that tailnet. Confirm `https://<server-name>.<tailnet-name>.ts.net/health` opens on the phone. The existing Codex preview requires browser session authentication and is unsuitable as a bare APK API URL.
2. Install a supported JDK and Android Studio. This checkout generates Gradle 9.4.1 and requires SDK Platform 37, Build Tools 37.0.0, NDK 27.1.12297006 and CMake 3.30.5 when requested by Gradle. Check Android Studio's SDK Manager for available versions. Set `ANDROID_HOME` and `JAVA_HOME` before building. Keep adequate disk space for the NDK and Gradle cache.
3. From `mobile/` run `npm ci`, set `EXPO_PUBLIC_BRICKWATCH_API_URL` to the HTTPS origin without a trailing slash, then run `npx expo prebuild --platform android --no-install` and `cd android && ./gradlew :app:assembleRelease`. The generated private test APK is `app/build/outputs/apk/release/app-release.apk`. Keep the signing key private. The generated default debug signing setup is for local testing.
4. If the local toolchain is unavailable, link a real Expo project from `mobile/` with `npx eas-cli@latest init`. Set the HTTPS API URL and EAS project UUID in the preview environment and use `npx eas-cli@latest build --platform android --profile android-test`. Check the account's free quota before starting any cloud build. Open the signed internal distribution APK link on the phone and install it. No build was submitted to EAS from this workspace.

On the test phone, open Scan and check camera permission, the live viewfinder, flashlight, EAN barcode capture and manual entry. Then take a picture with the product number visible, and select a photo of the barcode from the gallery. Confirm the matches, open prices and save the exact set. Photos stay local. The API receives only decoded identifiers.

## Controlled push test

Configure an Expo project UUID in `EXPO_PUBLIC_EAS_PROJECT_ID`, register Android package `bg.brickwatch.mobile` with Firebase, and supply the matching `google-services.json` through the local file path or EAS file variable `BRICKWATCH_GOOGLE_SERVICES_JSON`. Upload the FCM v1 service-account credential to EAS credentials. Keep that key outside the repo and APK. Enable enhanced push security with a backend-only `EXPO_ACCESS_TOKEN` if configured in Expo.

For a test build, also set `EXPO_PUBLIC_BRICKWATCH_PUSH_TEST=1`. Run the API and push worker with `BRICKWATCH_PUSH_TEST_ENABLED=1` and use `BRICKWATCH_PUSH_ENABLED=1` for the worker. On the phone, tap the notification bell, enable device alerts and grant permission. Tap **Send test notification**, background the app and open the notification labelled **Brickwatch notification test**. It contains no retailer price and opens the selected canonical set. Only the enrolled device can queue the test, at most once per ten minutes. Disable the test flags after acceptance.

Watch the worker logs for an Expo ticket and receipt. Confirm lock-screen delivery and the correct product on tap before marking the flow verified. The test queue cannot bypass fresh stock validation for genuine alerts.
