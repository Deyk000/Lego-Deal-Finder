import json
import sqlite3
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path

from backend.catalogue import active_sets
from backend.database import migrate


class EuropeanEligibilityTest(unittest.TestCase):
    def test_exact_ean_current_evidence_and_independent_local_stock(self):
        with tempfile.TemporaryDirectory() as directory:
            database = Path(directory) / 'market.sqlite3'
            migrate(database)
            now = int(time.time())
            ean = '5702018067543'
            proof = json.dumps({'basis': 'european_release_and_official_sale', 'gtin': ean})
            with closing(sqlite3.connect(database)) as db:
                db.executescript("""
                    INSERT INTO data_source VALUES (1,'comsed',1);
                    INSERT INTO lego_set VALUES ('42234','standard','Dodge','Technic',NULL,
                                                 'official','unknown','',0,0);
                    INSERT INTO listing VALUES (1,1,'COMSED','direct','42234','standard');
                """)
                db.execute("INSERT INTO lifecycle_evidence VALUES ('42234','standard','DE',?,?,"
                           "'official','digest','active','E_AVAILABLE',?)", (now-5, now+60, proof))
                db.execute("INSERT INTO offer_observation VALUES (1,?,?,'in_stock',1,1,4990,NULL,?)",
                           (now-4, now+60, json.dumps({'gtin': ean})))
                db.commit()
                self.assertEqual(active_sets(database=database)[0]['lowest_price_eur_cents'], 4990)
                for update in ("evidence='{}'", "state='unknown'", "valid_until=checked"):
                    db.execute('SAVEPOINT verification')
                    db.execute(f'UPDATE offer_observation SET {update}')
                    self.assertEqual(db.execute('SELECT count(*) FROM active_offers').fetchone()[0], 0)
                    db.execute('ROLLBACK TO verification')
                    db.execute('RELEASE verification')
                db.execute("INSERT INTO lifecycle_evidence VALUES ('42234','standard','BG',?,?,"
                           "'official','retired','retired','R_RETIRED','{}')", (now-3, now+60))
                db.commit()
                self.assertEqual(active_sets(database=database), [])
