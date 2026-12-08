"""Read the active catalogue. Expiration and stock changes take effect at query time."""
import json
import os
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from .deals import evaluate
from pathlib import Path


def database_path(database=None):
    return Path(database or os.getenv('BRICKWATCH_DB_PATH', 'var/brickwatch.sqlite3'))


def active_sets(search='', limit=40, offset=0, database=None):
    if not 1 <= limit <= 100 or offset < 0:
        raise ValueError('Invalid page')
    path = database_path(database)
    with closing(sqlite3.connect(path.resolve().as_uri()+'?mode=ro', uri=True)) as db:
        db.row_factory = sqlite3.Row
        db.execute('BEGIN')
        items = [dict(row) for row in db.execute("""
            SELECT k.set_number,k.variant,k.name,k.theme,MIN(o.price_eur_cents) AS lowest_price_eur_cents
            FROM lego_set k JOIN active_offers o USING(set_number,variant)
            WHERE instr(lower(k.name),lower(?)) OR instr(k.set_number,?) OR ?=''
            GROUP BY k.set_number,k.variant ORDER BY k.set_number,k.variant LIMIT ? OFFSET ?
        """, (search, search, search, limit, offset))]

        for item in items:
            key = item['set_number'], item['variant']
            item['offers'] = [dict(row) for row in db.execute("""
                SELECT retailer,url,checked,valid_until,price_eur_cents,shipping_eur_cents
                FROM active_offers WHERE (set_number,variant)=(?,?)
                ORDER BY price_eur_cents,retailer
            """, key)]
            lifecycle = db.execute("""
                SELECT e.region,e.lifecycle,e.source_url,e.evidence
                FROM european_offer_lifecycle e JOIN active_offers a USING(listing_id,checked)
                WHERE (a.set_number,a.variant)=(?,?) ORDER BY e.checked DESC,e.region LIMIT 1
            """, key).fetchone()
            if lifecycle:
                evidence = json.loads(lifecycle['evidence'])
                item['theme'] = item['theme'] or evidence.get('theme')
                item['lifecycle'] = dict(region=lifecycle['region'], status=lifecycle['lifecycle'],
                                         source=lifecycle['source_url'])
                item['image_url'] = evidence.get('image')
                item['gtin'] = evidence['gtin']
                item['release_date'] = evidence.get('release_date')
                item['price_history'] = [dict(row) for row in db.execute("""
                    SELECT strftime('%Y-%m-%d', o.checked, 'unixepoch') AS day,
                           MIN(o.price_eur_cents) AS price_eur_cents
                    FROM listing l JOIN data_source s ON s.id=l.source_id AND s.enabled=1
                    JOIN offer_observation o ON o.listing_id=l.id
                    WHERE (l.set_number,l.variant)=(?,?) AND o.checked>unixepoch()-2592000
                    AND o.checked<=unixepoch() AND o.valid_until>o.checked AND o.state='in_stock'
                    AND o.verified_direct=1 AND o.unconditional_new=1 AND o.price_eur_cents IS NOT NULL
                    AND json_extract(CASE WHEN json_valid(o.evidence) THEN o.evidence END,'$.gtin')=?
                    GROUP BY day ORDER BY day
                """, (*key, evidence['gtin']))]
            item['deal'] = evaluate(item['offers'], item.get('price_history', []),
                evidence.get('list_price_eur_cents') if lifecycle else None,
                lifecycle['region'] if lifecycle else None, datetime.now(timezone.utc).date().isoformat())
        return items
