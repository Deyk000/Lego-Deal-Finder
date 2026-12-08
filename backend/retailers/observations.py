"""Persist timestamped observations for direct retailer adapters."""
import json
import sqlite3
import time
from contextlib import closing

from ..database import migrate


def save(database,url,number,checked,source_key,retailer,observed):
    if not 0 < checked <= time.time():
        raise ValueError('Expected the original capture time')
    state,cents,verified,evidence=observed
    migrate(database)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('PRAGMA foreign_keys=ON')
        db.execute("INSERT INTO data_source(source_key) VALUES(?) ON CONFLICT DO NOTHING", (source_key,))
        source = db.execute("SELECT id FROM data_source WHERE source_key=?", (source_key,)).fetchone()[0]
        db.execute("""INSERT INTO listing(source_id,retailer,url,set_number,variant)
                      VALUES (?,?,?,?,'standard') ON CONFLICT(source_id,url) DO NOTHING""",
                   (source, retailer, url, number))
        listing = db.execute('SELECT id,set_number,variant FROM listing WHERE source_id=? AND url=?', (source,url)).fetchone()
        if listing[1:] != (number, 'standard'):
            raise ValueError('Retailer listing identity changed')
        row = (listing[0], checked, checked+3600, state, int(verified), int(verified), cents, None,
               json.dumps(evidence, sort_keys=True))
        db.execute('INSERT INTO offer_observation VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', row)
        if db.execute('SELECT * FROM offer_observation WHERE listing_id=? AND checked=?', row[:2]).fetchone() != row:
            raise ValueError('Conflicting retailer observation replay')
    return state, cents
