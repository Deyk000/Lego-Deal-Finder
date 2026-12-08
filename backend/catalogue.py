"""Read the active catalogue. Expiration and stock changes take effect at query time."""
import os
import sqlite3
from contextlib import closing
from pathlib import Path


def active_sets(search='', limit=40, offset=0, database=None):
    if not 1 <= limit <= 100 or offset < 0:
        raise ValueError('Invalid page')
    path = Path(database or os.getenv('BRICKWATCH_DB_PATH', 'var/brickwatch.sqlite3'))
    with closing(sqlite3.connect(path.resolve().as_uri()+'?mode=ro', uri=True)) as db:
        db.row_factory = sqlite3.Row
        return [dict(row) for row in db.execute("""
            SELECT k.set_number,k.variant,k.name,k.theme,MIN(o.price_eur_cents) AS lowest_price_eur_cents
            FROM lego_set k JOIN active_offers o USING(set_number,variant)
            WHERE instr(lower(k.name),lower(?)) OR instr(k.set_number,?) OR ?=''
            GROUP BY k.set_number,k.variant ORDER BY k.set_number,k.variant LIMIT ? OFFSET ?
        """, (search, search, search, limit, offset))]
