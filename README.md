# Brickwatch
Android-first native mobile LEGO price comparison for Bulgaria, with iOS support planned. Start at HANDOFF.md for the current phase and next action. PROJECT_SPEC.md contains the full product contract.

## Local setup
Open this directory as the repository root. Continuity verification requires Git and Python 3. No credentials or dependencies are required for that check.

    python3 scripts/check_continuity.py
    git status --short --branch
    git log --oneline --decorate -5


## Foundation commands
From the repository root, run `python3 -m backend.server`. Read `http://127.0.0.1:3001/health` for liveness. The loopback server is a local development entry point. Set BRICKWATCH_API_PORT to override the port.

For the native shell, enter mobile and run `npm ci`. With a configured Android SDK, JDK and device, run `npm run android`. On macOS with Xcode run `npm run ios`. Use `npm run bundle` to validate Android and iOS JavaScript bundles. The initial shell displays an empty catalogue state.

The API applies SQLite migrations at startup. Run `python3 -m backend.database` to initialize the database independently. BRICKWATCH_DB_PATH overrides var/brickwatch.sqlite3. SQL files under backend/migrations are immutable once applied. Run `python3 -m unittest discover -s tests -v` for backend checks.

## Physical phone preview with Expo Go
SDK 58 is the version in the lockfile. On the phone install Expo Go from Google Play (Android) or the App Store (iPhone). The [official release manifest](https://api.expo.dev/v2/versions) listed SDK 58 as the current Expo Go version when checked. On Android a matching official APK is available from [Expo Go downloads](https://expo.dev/go). On a physical iPhone the App Store client must support the project SDK.

On this remote Linux workspace Node and npm are already installed. In a workspace terminal run:

    cd /workspace/brickwatch/mobile
    export npm_config_cache=/tmp/brickwatch-npm-cache
    export __UNSAFE_EXPO_HOME_DIRECTORY=/tmp/brickwatch-expo-settings
    mkdir -p "$__UNSAFE_EXPO_HOME_DIRECTORY"
    chmod 700 "$__UNSAFE_EXPO_HOME_DIRECTORY"
    npm ci
    npm install --no-save --package-lock=false '@expo/ngrok@^4.1.0'
    EXPO_PUBLIC_DESIGN_REVIEW=1 npx expo start --go --tunnel --port 3031

Keep Metro running and scan the terminal QR using Expo Go on Android or the system camera on iPhone. The HTTPS tunnel requires network access to ngrok and creates a shareable development endpoint. Stop with Ctrl+C. A Cloud HTTP browser preview alone cannot start Expo Go. If developing from a local checkout on the phone's Wi-Fi, omit the ngrok install and use `EXPO_PUBLIC_DESIGN_REVIEW=1 npx expo start --go --lan --port 3031`. Allow inbound TCP 3031 on the private LAN. For the original shell omit EXPO_PUBLIC_DESIGN_REVIEW. Neither route requires Android Studio, adb or an Android SDK. Device pairing and native camera permission still need verification on a phone.

## Current private design review
[Open the fourth-direction gallery](docs/screenshots/shop/README.md). The existing assets are sufficient for offline rendering. For this personal-use asset set, use the loopback export described in the gallery or Expo Go on a trusted local LAN. Keep review exports and screenshots private. The native OCR module requires a compatible development build. Expo Go supports the permission and manual-entry paths available to its installed runtime.

## Local catalogue
Run python3 -m backend.database. To register identity from previously obtained, permitted official product HTML, run python3 -m backend.lego_registry PAGE [PAGE ...]. To record a matching historical Ozone response, run python3 -m backend.retailers.ozone_archive PAGE DIRECT_URL SET_NUMBER CAPTURE_UNIX_SECONDS. Both support --database. Keep original capture timestamps on retries. Neither command loads preview data.
The local API serves GET /catalogue?q=TEXT&limit=40&offset=0. Prices are EUR cents. Only eligible sets appear. The identity importer leaves regional lifecycle unresolved until evidence is available.

## Move or back up this project
Use [the portability guide](BACKUP.md) for the exact-history personal restore and separate private-GitHub upload. The canonical checkout contains personal-use media throughout its Git history.

### Regional lifecycle and discovery
Use permitted original HTML captures. Supply the final product URL after redirects, the actual capture time and its original expiry as UTC Unix seconds. Register the product with backend.lego_registry first. Replays use identical dates. The importer supports official single-variant pages and caps evidence validity at 24 hours. Shorten this window when source freshness warrants it. The CLI reports market, lifecycle interpretation and the original store status code.

    python3 -m backend.lifecycle PAGE FINAL_URL CHECKED VALID_UNTIL --database var/brickwatch.sqlite3
    python3 -m backend.discovery COLLECTION_PAGE FINAL_COLLECTION_URL
    python3 -m backend.diagnostics --database var/brickwatch.sqlite3

Discovery emits distinct official product URLs found in the supplied regional category or theme page. Register candidates only after exact identity and product-type verification. Diagnostics reads the local database and reports registry size, Bulgarian evidence, source observation times, eligible sets and each listing's first exclusion reason. Scheduled intake and market-wide coverage remain open.

### Standalone migration

See [STANDALONE.md](STANDALONE.md) for the local catalogue, test scope and private Windows database import. Backend requests remain compatible during Phase 1.
