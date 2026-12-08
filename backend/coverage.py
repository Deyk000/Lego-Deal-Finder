"""A point-in-time accounting of the COMSED discovery queue."""
import json
import sqlite3
from collections import Counter
from contextlib import closing
from datetime import datetime, timezone

from .catalogue import database_path


def reason(result, processed, active, retired):
    if active:
        return 'active'
    if result == 'queued':
        return 'not yet processed'
    if retired:
        return 'confirmed retired'
    if result.startswith('out_of_stock'):
        return 'confirmed out of stock'
    if result.startswith(('HTTP 404', 'HTTP 410')):
        return 'listing removed'
    if result in ('EAN mismatch', 'Unmatched COMSED identity', 'Official product changed identity'):
        return 'identifier or listing mismatch'
    if 'identifiers do not match' in result or 'matching SKU' in result:
        return 'missing or mismatched identifiers'
    if 'stale' in result or result == 'verified in stock' or 'promotion expired' in result:
        return 'stale, expired or changed eligibility'
    if 'lifecycle' in result or 'Brickset' in result or 'Launch date' in result:
        return 'lifecycle unresolved'
    if 'unknown' in result or 'terms' in result:
        return 'stock, orderability or price terms unresolved'
    return 'source or verification error' if processed else 'attempted, no usable observation'


def coverage(database=None):
    with closing(sqlite3.connect(database_path(database).resolve().as_uri()+'?mode=ro', uri=True)) as db:
        db.execute('BEGIN')
        results = db.execute("""
            SELECT q.result,q.last_checked,EXISTS(SELECT 1 FROM active_offers a WHERE a.url=q.url AND a.retailer='COMSED'),
                EXISTS(SELECT 1 FROM regional_lifecycle e WHERE e.set_number=q.number AND e.region IN ('DE','BG','IE') AND e.lifecycle='retired')
            FROM comsed_schedule q
        """).fetchall()
        total, unique = db.execute('SELECT count(*), count(DISTINCT number) FROM comsed_schedule').fetchone()
        last = db.execute("SELECT MIN(o.checked),MAX(o.checked),count(*) FROM active_offers o WHERE retailer='COMSED'").fetchone()
    return {'at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'candidates': total,
            'extra_listing_urls_for_same_set': total-unique, 'active_observation_span_seconds': (last[1]-last[0]) if last[2] else None,
            'reasons': dict(Counter(reason(*row) for row in results))}


if __name__ == '__main__':
    print(json.dumps(coverage(), indent=2))
