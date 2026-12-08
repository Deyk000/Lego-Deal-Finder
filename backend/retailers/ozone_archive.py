"""Record a previously captured direct product page, preserving its original observation time."""
import argparse
import hashlib
import json
import sqlite3
import time
from contextlib import closing
from decimal import Decimal
from pathlib import Path

from .ozone import inspect_offer


def record(database, page, url, number, checked):
    if checked <= 0 or checked > time.time():
        raise ValueError('Expected the original capture timestamp')
    raw = page.read_bytes()
    offer = inspect_offer(raw.decode('utf-8'), url, number)
    if offer['priceCurrency'] != 'EUR':
        raise ValueError('Unsupported price currency')
    cents = Decimal(str(offer['price'])) * 100
    if not cents.is_finite() or cents <= 0 or cents != cents.to_integral_value():
        raise ValueError('Invalid EUR amount')
    evidence = json.dumps({'sha256': hashlib.sha256(raw).hexdigest(), **offer}, sort_keys=True)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('PRAGMA foreign_keys=ON')
        db.execute("INSERT INTO data_source(source_key) VALUES('ozone-archive') ON CONFLICT DO NOTHING")
        source = db.execute("SELECT id FROM data_source WHERE source_key='ozone-archive'").fetchone()[0]
        db.execute("""INSERT INTO listing(source_id, retailer, url, set_number, variant)
                      VALUES (?,'Ozone.bg',?,?,'standard') ON CONFLICT(source_id,url) DO NOTHING""",
                   (source, url, number))
        listing = db.execute('SELECT id,set_number,variant FROM listing WHERE source_id=? AND url=?',
                             (source,url)).fetchone()
        if listing[1:] != (number,'standard'):
            raise ValueError('Listing identity changed')
        existing = db.execute('SELECT evidence FROM offer_observation WHERE listing_id=? AND checked=?',
                              (listing[0],checked)).fetchone()
        if existing:
            if existing[0] != evidence:
                raise ValueError('Conflicting response for the same observation')
            return
        # Structured data alone cannot confirm checkout or delivery. Historical only.
        db.execute("""INSERT INTO offer_observation VALUES(?,?,?,'unknown',0,0,?,NULL,?)""",
                   (listing[0],checked,checked,int(cents),evidence))


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('page', type=Path)
    args.add_argument('url')
    args.add_argument('set_number')
    args.add_argument('checked', type=int)
    args.add_argument('--database',type=Path,default=Path('var/brickwatch.sqlite3'))
    options = args.parse_args()
    record(options.database,options.page,options.url,options.set_number,options.checked)
