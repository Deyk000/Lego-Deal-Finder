"""Summarize local Bulgarian catalogue eligibility and source evidence for developers."""
import argparse
import json
import os
import sqlite3
from contextlib import closing
from pathlib import Path


def report(database):
    with closing(sqlite3.connect(database.resolve().as_uri() + '?mode=ro', uri=True)) as db:
        db.row_factory = sqlite3.Row
        db.execute('BEGIN')
        counts = db.execute("""SELECT
            (SELECT count(*) FROM lego_set) AS registered_identities,
            (SELECT count(*) FROM lifecycle_evidence WHERE region='BG') AS bg_evidence_records,
            (SELECT count(*) FROM offer_observation) AS price_and_stock_observations,
            (SELECT count(*) FROM active_offers) AS eligible_offers,
            (SELECT count(*) FROM (SELECT DISTINCT set_number,variant FROM active_offers)) AS eligible_sets
        """).fetchone()
        sources = db.execute("""SELECT s.source_key,s.enabled,count(DISTINCT l.id) AS listings,
            max(o.checked) AS last_observed_utc FROM data_source s
            LEFT JOIN listing l ON l.source_id=s.id LEFT JOIN offer_observation o ON o.listing_id=l.id
            GROUP BY s.id ORDER BY s.source_key""")
        listings = db.execute("""SELECT l.set_number,l.variant,l.url,s.source_key,o.checked,o.valid_until,
            coalesce(k.lifecycle,'unknown') AS bg_lifecycle,
            CASE WHEN a.listing_id IS NOT NULL THEN 'eligible'
                WHEN s.enabled=0 THEN 'source_disabled'
                WHEN o.checked IS NULL THEN 'no_observation'
                WHEN o.valid_until<=unixepoch() THEN 'expired'
                WHEN o.verified_direct=0 THEN 'unverified'
                WHEN o.state!='in_stock' THEN o.state
                WHEN o.unconditional_new=0 THEN 'condition_or_price_restriction'
                WHEN o.price_eur_cents IS NULL THEN 'missing_price'
                ELSE 'lifecycle' END AS decision
            FROM listing l JOIN data_source s ON s.id=l.source_id
            LEFT JOIN offer_observation o ON o.listing_id=l.id AND o.checked=(
                SELECT max(n.checked) FROM offer_observation n WHERE n.listing_id=l.id AND n.checked<=unixepoch())
            LEFT JOIN regional_lifecycle k ON (k.set_number,k.variant)=(l.set_number,l.variant) AND k.region='BG'
            LEFT JOIN active_offers a ON a.listing_id=l.id ORDER BY l.id""")
        return {**dict(counts), 'sources': list(map(dict, sources)), 'listings': list(map(dict, listings))}


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--database', type=Path, default=Path(os.getenv('BRICKWATCH_DB_PATH', 'var/brickwatch.sqlite3')))
    print(json.dumps(report(args.parse_args().database), indent=2))
