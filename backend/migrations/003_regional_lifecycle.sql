CREATE TABLE lifecycle_evidence (
    set_number TEXT NOT NULL,
    variant TEXT NOT NULL,
    region TEXT NOT NULL CHECK(region GLOB '[A-Z][A-Z]'),
    checked INTEGER NOT NULL,
    valid_until INTEGER NOT NULL CHECK(valid_until > checked),
    source_url TEXT NOT NULL,
    digest TEXT NOT NULL,
    lifecycle TEXT CHECK(lifecycle IN ('active','retiring_soon','retired','upcoming','unknown')),
    store_status TEXT NOT NULL,
    evidence TEXT NOT NULL,
    PRIMARY KEY(set_number,variant,region,checked,digest),
    FOREIGN KEY(set_number,variant) REFERENCES lego_set(set_number,variant)
);
-- Resolve the newest lifecycle assertions before applying expiry. Never revive older evidence.
CREATE VIEW regional_lifecycle AS
SELECT e.set_number,e.variant,e.region,
       CASE WHEN MIN(e.valid_until)>unixepoch() AND count(DISTINCT e.lifecycle)=1
            THEN MIN(e.lifecycle) ELSE 'unknown' END AS lifecycle
FROM lifecycle_evidence e
WHERE e.lifecycle IS NOT NULL AND e.checked=(
    SELECT MAX(n.checked) FROM lifecycle_evidence n
    WHERE (n.set_number,n.variant,n.region)=(e.set_number,e.variant,e.region)
    AND n.lifecycle IS NOT NULL AND n.checked<=unixepoch()
)
GROUP BY e.set_number,e.variant,e.region;

DROP VIEW active_offers;
CREATE VIEW active_offers AS
SELECT l.set_number,l.variant,l.retailer,l.url,o.*
FROM listing l JOIN data_source s ON s.id=l.source_id AND s.enabled=1
JOIN regional_lifecycle k USING(set_number,variant)
JOIN offer_observation o ON o.listing_id=l.id
WHERE k.region='BG' AND k.lifecycle IN ('active','retiring_soon')
AND o.checked=(SELECT MAX(n.checked) FROM offer_observation n WHERE n.listing_id=l.id AND n.checked<=unixepoch())
AND o.valid_until>unixepoch() AND o.verified_direct=1 AND o.unconditional_new=1
AND o.state='in_stock' AND o.price_eur_cents IS NOT NULL;
