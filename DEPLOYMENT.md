# Standalone deployment

A small Linux VPS with a persistent disk can run the Python API and retailer worker as two systemd services. Give both the same absolute BRICKWATCH_DB_PATH, use an unprivileged service account, restart on failure and boot, and restrict writes to the database/log directory. Serve the exported Web app and loopback API through one HTTPS reverse proxy. Keep API port 3001 private, rate-limit device registration, and keep the Expo API URL outside code. Back up the SQLite database using SQLite's online backup API and test restores independently of Git bundles.

Use one scheduler per database. The worker uses a file lock, per-host pacing, active-offer priority, persistent retries and robot-policy checks. Run `python3 -m backend.coverage` and inspect the schedule for overdue verified checks. At the December 8 snapshot, 101 active COMSED listings spanned about 21 minutes of observation times. This is measured current coverage, and a complete pass at full catalogue scale is still unverified. If overdue or expired counts rise, reduce new discovery work first. Keep stock expiry at one hour.

The deployment has not been purchased or provisioned. Native push still needs authenticated registration, token lifecycle management, a deduplicated delivery queue, and hardware verification.

## Current hosting estimate and service commands

DigitalOcean lists a Basic 1 GiB / 1 vCPU / 25 GiB Droplet at US$6 per month, before backups and applicable taxes. Start with that size for a private installation and measure memory and refresh lag before resizing. Budget separately for a domain and off-host encrypted backups. Check prices again before provisioning. [DigitalOcean Droplet pricing](https://www.digitalocean.com/pricing/droplets)

On the selected Linux host use Python 3.12+, a persistent directory owned by the service user, and an HTTPS proxy such as Caddy. Systemd should run `python3 -m backend.server`, `python3 -m backend.comsed_sync --batch 24` and, once push credentials are configured, `python3 -m backend.push_worker`. Use `Restart=on-failure`, `RestartSec=10`, and the same absolute SQLite path in all services. Store credentials in a service-user-readable environment file with mode 0600. Proxy the API over loopback and serve the production export over the same HTTPS origin. Monitor API health, oldest overdue refresh by retailer, offer expiry, push receipt errors and the age of the most recent off-host backup. Alert on missed backups and rising overdue work before increasing discovery capacity.

## Private SQLite recovery

Use a separate private, persistent backup directory. The procedure can run while the worker is collecting. It uses SQLite's online backup API to include committed data even if WAL is in use, checks SQLite integrity and foreign keys, and checks a restored copy by content digest and row counts.

```sh
python3 -m backend.runtime_backup /srv/brickwatch/data/brickwatch.sqlite3 \
  /srv/private-backups/brickwatch-2026-12-08.sqlite3 \
  --verify-restore /srv/private-backups/verification-2026-12-08.sqlite3
```

Generate date-stamped backups daily, restrict file access, and copy encrypted snapshots off-host. To recover, run the same command with the backup as source and a new database path as destination, verify its reported checks, stop the services before pointing them at the restored database, then restart and verify the catalogue, wishlist and due work. The tool refuses to overwrite an existing file. Never add private databases or credentials to a Git bundle.

## Reproducible private-host configuration

The files under `deploy/` are examples for Python 3.12+ on Debian or Ubuntu. Install the same Git commit at `/srv/brickwatch`, export Expo Web there, and create the service user and `/var/lib/brickwatch` with private ownership. Copy `deploy/runtime.env.example` to `/etc/brickwatch/runtime.env` with mode 0600. Install the systemd units under `/etc/systemd/system`. Run `systemctl daemon-reload` and enable `brickwatch@server`, `brickwatch@comsed_sync` and `brickwatch-backup.timer`. Enable `brickwatch@push_worker` only after configuring the provider. The timer creates a daily online SQLite backup and verifies a restore in a temporary directory. Add off-host encrypted replication and retention before using the service as the sole copy of your history.

Install the Caddy configuration and run the personal tailnet's `tailscale serve --bg http://127.0.0.1:8086` after authenticating the server and enabling HTTPS certificates for the tailnet. Limit access to the owner's approved devices. Use the resulting HTTPS origin in the Android build. Keep ports 3001 and 8086 bound to loopback and keep SQLite files outside the static web root. This setup relies on the private network for admission. Before broader access, add account-level authentication and enrollment throttling at the proxy.

Wishlist and notification changes use an unguessable device bearer. SQLite stores its hash and scopes updates to the corresponding device. Expo routing tokens are private runtime data. Restrict database, backup and environment-file access, and avoid logging request bodies or authorization headers. Run `python3 -m backend.refresh_health` for backlog, expirations and measured gaps. Check `systemctl list-timers`, journal logs and the age of the latest verified backup. No host was provisioned or purchased.
