CREATE TABLE watch_device (
    token_sha256 TEXT PRIMARY KEY,
    revision INTEGER NOT NULL DEFAULT -1,
    updated INTEGER NOT NULL
);
CREATE TABLE watch_target (
    device TEXT NOT NULL REFERENCES watch_device(token_sha256) ON DELETE CASCADE,
    set_number TEXT NOT NULL,
    target_cents INTEGER CHECK(target_cents BETWEEN 1 AND 99999999),
    alerts_enabled INTEGER NOT NULL CHECK(alerts_enabled IN (0,1)),
    PRIMARY KEY(device,set_number)
);
CREATE INDEX watch_target_set ON watch_target(set_number,alerts_enabled);
