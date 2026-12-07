CREATE TABLE data_source (
    id INTEGER PRIMARY KEY,
    source_key TEXT NOT NULL UNIQUE CHECK(length(trim(source_key)) > 0),
    enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0, 1))
);
CREATE TABLE sync_job (
    id INTEGER PRIMARY KEY,
    source_id INTEGER NOT NULL REFERENCES data_source(id),
    started_at INTEGER NOT NULL CHECK(started_at >= 0),
    finished_at INTEGER CHECK(finished_at >= started_at),
    result TEXT NOT NULL CHECK(result IN ('running', 'succeeded', 'failed')),
    CHECK((result = 'running') = (finished_at IS NULL))
);
CREATE INDEX sync_job_by_source ON sync_job(source_id, started_at DESC);
