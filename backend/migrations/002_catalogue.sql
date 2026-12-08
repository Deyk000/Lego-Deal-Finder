CREATE TABLE lego_set (
    set_number TEXT NOT NULL,
    variant TEXT NOT NULL,
    name TEXT NOT NULL CHECK(length(trim(name)) > 0),
    theme TEXT,
    release_date TEXT,
    identity_url TEXT NOT NULL,
    lifecycle TEXT NOT NULL CHECK(lifecycle IN ('active','retired','unreleased','unknown')),
    lifecycle_url TEXT NOT NULL,
    lifecycle_checked INTEGER NOT NULL,
    lifecycle_valid_until INTEGER NOT NULL CHECK(lifecycle_valid_until >= lifecycle_checked),
    PRIMARY KEY(set_number, variant)
);
CREATE TABLE listing (
    id INTEGER PRIMARY KEY,
    source_id INTEGER NOT NULL REFERENCES data_source(id),
    retailer TEXT NOT NULL,
    url TEXT NOT NULL,
    set_number TEXT NOT NULL,
    variant TEXT NOT NULL,
    UNIQUE(source_id,url),
    FOREIGN KEY(set_number,variant) REFERENCES lego_set(set_number,variant)
);
CREATE TABLE offer_observation (
    listing_id INTEGER NOT NULL REFERENCES listing(id),
    checked INTEGER NOT NULL,
    valid_until INTEGER NOT NULL CHECK(valid_until >= checked),
    state TEXT NOT NULL CHECK(state IN ('in_stock','out_of_stock','unknown','preorder','backorder','stale','discontinued')),
    verified_direct INTEGER NOT NULL CHECK(verified_direct IN (0,1)),
    unconditional_new INTEGER NOT NULL CHECK(unconditional_new IN (0,1)),
    price_eur_cents INTEGER CHECK(price_eur_cents > 0),
    shipping_eur_cents INTEGER CHECK(shipping_eur_cents >= 0),
    evidence TEXT NOT NULL CHECK(length(trim(evidence)) > 0),
    PRIMARY KEY(listing_id,checked)
);
CREATE INDEX listings_by_set ON listing(set_number,variant);
CREATE VIEW active_offers AS
SELECT l.set_number,l.variant,l.retailer,l.url,o.*
FROM listing l JOIN data_source s ON s.id=l.source_id AND s.enabled=1
JOIN lego_set k USING(set_number,variant)
JOIN offer_observation o ON o.listing_id=l.id
WHERE k.lifecycle='active' AND unixepoch() BETWEEN k.lifecycle_checked AND k.lifecycle_valid_until-1
AND o.checked=(SELECT MAX(n.checked) FROM offer_observation n WHERE n.listing_id=l.id AND n.checked<=unixepoch())
AND o.valid_until>unixepoch() AND o.verified_direct=1 AND o.unconditional_new=1
AND o.state='in_stock' AND o.price_eur_cents IS NOT NULL;
