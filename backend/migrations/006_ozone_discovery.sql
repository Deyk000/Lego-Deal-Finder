CREATE TABLE official_product_url(number TEXT PRIMARY KEY, url TEXT NOT NULL);
CREATE TABLE ozone_schedule (
    url TEXT PRIMARY KEY, number TEXT NOT NULL, lego_url TEXT NOT NULL,
    due INTEGER NOT NULL, failures INTEGER NOT NULL DEFAULT 0,
    result TEXT NOT NULL DEFAULT 'queued'
);
CREATE INDEX ozone_schedule_due ON ozone_schedule(due);
