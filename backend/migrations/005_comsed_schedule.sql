CREATE TABLE comsed_schedule (
    url TEXT PRIMARY KEY,
    number TEXT NOT NULL,
    lego_url TEXT NOT NULL,
    due INTEGER NOT NULL,
    failures INTEGER NOT NULL DEFAULT 0,
    last_checked INTEGER,
    result TEXT NOT NULL DEFAULT 'queued'
);
CREATE INDEX comsed_schedule_due ON comsed_schedule(due);
CREATE TABLE collection_state (
    key TEXT PRIMARY KEY,
    due INTEGER NOT NULL,
    failures INTEGER NOT NULL DEFAULT 0,
    result TEXT NOT NULL DEFAULT 'queued'
);
