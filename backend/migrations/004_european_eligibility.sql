-- Select current European evidence for the exact retail EAN. An explicit
-- contradictory lifecycle assertion in a supported market blocks this route.
CREATE VIEW european_offer_lifecycle AS
SELECT l.id AS listing_id, o.checked, e.region, e.lifecycle, e.source_url, e.evidence
FROM listing l JOIN offer_observation o ON o.listing_id=l.id
JOIN lifecycle_evidence e USING(set_number,variant)
JOIN regional_lifecycle r USING(set_number,variant,region)
WHERE e.region IN ('DE','IE') AND e.lifecycle IN ('active','retiring_soon') AND r.lifecycle=e.lifecycle
AND e.valid_until>unixepoch() AND e.checked<=unixepoch()
AND e.checked=(SELECT MAX(n.checked) FROM lifecycle_evidence n
    WHERE (n.set_number,n.variant,n.region)=(e.set_number,e.variant,e.region)
    AND n.lifecycle IS NOT NULL AND n.checked<=unixepoch())
AND json_extract(CASE WHEN json_valid(e.evidence) THEN e.evidence END,'$.basis')='european_release_and_official_sale'
AND json_extract(CASE WHEN json_valid(o.evidence) THEN o.evidence END,'$.gtin')=
    json_extract(CASE WHEN json_valid(e.evidence) THEN e.evidence END,'$.gtin')
AND NOT EXISTS (SELECT 1 FROM regional_lifecycle conflict
    WHERE (conflict.set_number,conflict.variant)=(e.set_number,e.variant)
    AND conflict.region IN ('BG','DE','IE') AND conflict.lifecycle NOT IN ('active','retiring_soon'));

DROP VIEW active_offers;
CREATE VIEW active_offers AS
SELECT l.set_number,l.variant,l.retailer,l.url,o.*
FROM listing l JOIN data_source s ON s.id=l.source_id AND s.enabled=1
JOIN offer_observation o ON o.listing_id=l.id
WHERE o.checked=(SELECT MAX(n.checked) FROM offer_observation n WHERE n.listing_id=l.id AND n.checked<=unixepoch())
AND o.valid_until>unixepoch() AND o.verified_direct=1 AND o.unconditional_new=1
AND o.state='in_stock' AND o.price_eur_cents IS NOT NULL
AND (EXISTS (SELECT 1 FROM regional_lifecycle k WHERE (k.set_number,k.variant)=(l.set_number,l.variant)
    AND k.region='BG' AND k.lifecycle IN ('active','retiring_soon'))
 OR EXISTS (SELECT 1 FROM european_offer_lifecycle e WHERE (e.listing_id,e.checked)=(l.id,o.checked)));
