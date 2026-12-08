CREATE TABLE push_device (
    device TEXT PRIMARY KEY REFERENCES watch_device(token_sha256) ON DELETE CASCADE,
    expo_token TEXT NOT NULL UNIQUE,
    restocks INTEGER NOT NULL CHECK(restocks IN (0,1))
);
CREATE TABLE push_seen (
    device TEXT NOT NULL REFERENCES watch_device(token_sha256) ON DELETE CASCADE,
    set_number TEXT NOT NULL,
    price INTEGER,
    target_hit INTEGER NOT NULL,
    sold_out INTEGER NOT NULL,
    PRIMARY KEY(device,set_number)
);
CREATE TABLE push_daily (
    set_number TEXT NOT NULL, day TEXT NOT NULL, cents INTEGER NOT NULL,
    PRIMARY KEY(set_number,day)
);
CREATE TABLE push_delivery (
    id INTEGER PRIMARY KEY,
    device TEXT NOT NULL REFERENCES watch_device(token_sha256) ON DELETE CASCADE,
    set_number TEXT NOT NULL,
    kind TEXT NOT NULL,
    cents INTEGER NOT NULL,
    observation INTEGER NOT NULL,
    created INTEGER NOT NULL,
    state TEXT NOT NULL DEFAULT 'queued',
    due INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    ticket TEXT,
    detail TEXT,
    UNIQUE(device,set_number,observation,kind)
);
CREATE INDEX push_delivery_work ON push_delivery(state,due);
CREATE INDEX push_delivery_watch ON push_delivery(device,set_number,created);
