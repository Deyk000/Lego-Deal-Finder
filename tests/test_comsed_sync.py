import sqlite3
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from backend.catalogue import active_sets
from backend.comsed_sync import Worker, candidates
from test_comsed import CAPTURE, URL


class WorkerTest(unittest.TestCase):
    def test_schedule_replays_failure_stock_and_restock(self):
        class Capture:
            value = CAPTURE
            checked = 0

            def get(self, url, *args):
                if self.value is None:
                    raise OSError('network unavailable')
                return self.value.encode(), url, self.checked

        with tempfile.TemporaryDirectory() as path:
            database = Path(path) / 'stock.sqlite3'
            capture = Capture()
            worker = Worker(database, capture)
            now = int(time.time())
            with closing(sqlite3.connect(database)) as db, db:
                db.executescript("""
                    INSERT INTO data_source VALUES (1,'comsed',1);
                    INSERT INTO lego_set VALUES ('42234','standard','Dodge','Technic',NULL,
                                                 'official','unknown','',0,0);
                """)
                db.execute("INSERT INTO lifecycle_evidence VALUES ('42234','standard','BG',?,?,"
                           "'official','digest','active','E_AVAILABLE','{}')", (now-600, now+600))
                db.execute('INSERT INTO comsed_schedule(url,number,lego_url,due) VALUES (?,\'42234\',\'official\',0)', (URL,))
            worker.mark('discovery', now+600, 0, 'test sitemap')

            def tick(raw, checked):
                capture.value, capture.checked = raw, checked
                with closing(sqlite3.connect(database)) as db, db:
                    db.execute('UPDATE comsed_schedule SET due=0')
                with patch('backend.comsed_sync.comsed.recurring_review', return_value=True),                      patch.object(worker, 'eu_proof', return_value=None):
                    worker.run_due()
                with closing(sqlite3.connect(database)) as db:
                    return db.execute('SELECT result,failures,due FROM comsed_schedule').fetchone()

            self.assertEqual(tick(CAPTURE, now-10)[:2], ('verified in stock', 0))
            self.assertEqual(tick(CAPTURE, now-10)[2], now-10+2400)
            self.assertEqual(tick(None, now-9)[:2], ('network unavailable', 1))
            self.assertTrue(active_sets(database=database))
            self.assertEqual(tick(CAPTURE.replace('InStock', 'OutOfStock'), now-8)[:2], ('out_of_stock', 0))
            self.assertEqual(active_sets(database=database), [])
            self.assertEqual(tick(CAPTURE.replace('49.90','47.90'), now-7)[:2], ('verified in stock', 0))
            self.assertEqual(active_sets(database=database)[0]['lowest_price_eur_cents'], 4790)
            with closing(sqlite3.connect(database)) as db:
                self.assertEqual(db.execute('SELECT count(*) FROM offer_observation').fetchone()[0], 3)
            self.assertEqual(Worker(database, capture).state('discovery'), (now+600, 0))

    def test_cross_source_sitemap_and_numeric_product_name(self):
        def sitemap(*entries):
            return ('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(
                '<url><loc>' + url + '</loc></url>' for url in entries) + '</urlset>').encode()
        retail = 'https://comsed.net/lego-technic-42223-1966-ford'
        official = 'https://www.lego.com/en-de/product/ford-42223'
        self.assertEqual(candidates(sitemap(retail), sitemap(official)), [(retail, '42223', official)])
