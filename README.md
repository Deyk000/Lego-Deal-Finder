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
