CREATE TABLE bricks_schedule (
    url TEXT PRIMARY KEY, number TEXT NOT NULL, lego_url TEXT NOT NULL,
    due INTEGER NOT NULL, failures INTEGER NOT NULL DEFAULT 0,
    result TEXT NOT NULL DEFAULT 'queued'
);
CREATE INDEX bricks_schedule_due ON bricks_schedule(due);
