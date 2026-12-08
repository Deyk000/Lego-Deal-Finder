import json
import sqlite3
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path

from backend.catalogue import active_sets
from backend.database import migrate
from backend.retailers.comsed import discover, inspect, record


URL = 'https://comsed.net/lego-technic-42234-dodge'
PRODUCT = {
    '@type': 'Product', 'productID': '0042234', 'sku': '0042234', 'name': 'LEGO Technic 42234',
    'brand': 'LEGO', 'url': URL, 'offers': [{
        'url': URL, 'priceCurrency': 'EUR', 'price': '49.90',
        'itemCondition': 'https://schema.org/NewCondition', 'availability': 'https://schema.org/InStock',
    }]
}
CAPTURE = (f'<link rel="canonical" href="{URL}"><a href="{URL}?search=42234"></a>'
           '<a href="https://elsewhere.test/lego-technic-42234-dodge"></a>'
           f'<script type="application/ld+json">{json.dumps(PRODUCT)}</script>'
           '<meta itemprop="price" content="49.90"><meta itemprop="priceCurrency" content="EUR">'
           '<span class="availability available"><b>В наличност</b></span><button id="button-cart"></button>')


class ComsedTest(unittest.TestCase):
    def test_exact_identity_price_and_availability(self):
        checked = int(time.time())
        self.assertEqual(inspect(CAPTURE.encode(), URL, '42234', checked)[:3],
                         ('in_stock', 4990, checked + 3600))
        with self.assertRaises(ValueError):
            inspect(CAPTURE.encode(), URL, '42235', checked)
        conflicting = CAPTURE.replace('content="49.90"', 'content="39.90"')
        with self.assertRaises(ValueError):
            inspect(conflicting.encode(), URL, '42234', checked)
        for amended in (CAPTURE.replace('В наличност', 'Изчерпан'),
                        CAPTURE.replace('id="button-cart"', 'id="button-cart" disabled')):
            self.assertEqual(inspect(amended.encode(), URL, '42234', checked)[0], 'unknown')

    def test_discovery_replay_and_lifecycle_gate(self):
        with tempfile.TemporaryDirectory() as root:
            page = Path(root) / 'capture.html'
            database = Path(root) / 'test.sqlite3'
            page.write_text(CAPTURE, encoding='utf-8')
            self.assertEqual(discover(page), [('42234', URL)])
            migrate(database)
            checked = int(time.time())
            with closing(sqlite3.connect(database)) as db, db:
                db.execute("INSERT INTO lego_set VALUES ('42234','standard','Dodge','Technic',NULL,?,"
                           "'unknown','',0,0)", (URL,))
            for _ in range(2):
                record(database, page, URL, '42234', checked, reviewed=True)
            with closing(sqlite3.connect(database)) as db, db:
                self.assertEqual(db.execute('SELECT count(*) FROM offer_observation').fetchone()[0], 1)
                db.execute("UPDATE data_source SET enabled=1 WHERE source_key='comsed'")
            self.assertEqual(active_sets(database=database), [])
