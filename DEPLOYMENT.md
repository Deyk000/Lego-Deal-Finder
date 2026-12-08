# Standalone deployment

A small Linux VPS with a persistent disk can run the Python API and retailer worker as two systemd services. Give both the same absolute BRICKWATCH_DB_PATH, use an unprivileged service account, restart on failure and boot, and restrict writes to the database/log directory. Serve the exported Web app and loopback API through one HTTPS reverse proxy. Keep API port 3001 private, rate-limit device registration, and keep the Expo API URL outside code. Back up the SQLite database using SQLite's online backup API and test restores independently of Git bundles.

Use one scheduler per database. The worker uses a file lock, per-host pacing, active-offer priority, persistent retries and robot-policy checks. Run `python3 -m backend.coverage` and inspect the schedule for overdue verified checks. At the December 8 snapshot, 101 active COMSED listings spanned about 21 minutes of observation times. This is measured current coverage, and a complete pass at full catalogue scale is still unverified. If overdue or expired counts rise, reduce new discovery work first. Keep stock expiry at one hour.

The deployment has not been purchased or provisioned. Native push still needs authenticated registration, token lifecycle management, a deduplicated delivery queue, and hardware verification.
