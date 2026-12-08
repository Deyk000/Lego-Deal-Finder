import json
import sqlite3
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path

from backend.database import migrate
from backend.lifecycle import record


class LifecycleTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.db = self.root / 'db'
        self.now = int(time.time())
        migrate(self.db)
        with closing(sqlite3.connect(self.db)) as db, db:
            db.execute("""INSERT INTO lego_set VALUES
                ('00001','standard','Fixture',NULL,NULL,'test','active','legacy',0,9999999999)""")

    def capture(self, label='Available now', code='E_AVAILABLE', buy=True, region='BG',
                age=100, ttl=200, flags=None, final_region=None, ref='123', locale=None):
        url = f'https://www.lego.com/en-{region.lower()}/product/fixture-00001'
        path = url.split('.com')[1]
        product = {'@type': 'Product', 'productId': '00001', 'sku': '123',
                   '@id': url, 'brand': {'name': 'LEGO'}}
        attrs = dict(availabilityText=label, availabilityStatus=code, canAddToBag=buy, featuredFlags=([{'key': 'new'}] if flags is None else flags))
        cache = {'SingleVariantProduct:fixture': dict(productCode='00001', pdpPath=path,
                                                     variant={'__ref': f'ProductVariant:{ref}'}),
                 'ProductVariant:123': dict(sku='123', attributes=attrs)}
        state = {'props': {'pageProps': {'initProps': {'locale': locale or 'en-'+region},
                                         '__APOLLO_STATE__': cache}}}
        page = self.root / 'fixture'
        page.write_text(f'<script type="application/ld+json">{json.dumps(product)}</script>'
                        f'<script id="__NEXT_DATA__">{json.dumps(state)}</script>Retired Product')
        return record(self.db, page, url.replace(region.lower()+'/', (final_region or region).lower()+'/'),
                      self.now-age, self.now-age+ttl)

    def state(self):
        with closing(sqlite3.connect(self.db)) as db:
            return dict(db.execute('SELECT region,lifecycle FROM regional_lifecycle'))

    def test_region_replay_and_unknown_legacy(self):
        self.assertEqual(self.state(), {})
        self.capture(region='US')
        self.capture(region='US')
        self.assertEqual(self.state(), {'US': 'active'})
        with closing(sqlite3.connect(self.db)) as db:
            self.assertEqual(db.execute('SELECT count(*) FROM lifecycle_evidence').fetchone()[0], 1)
        with self.assertRaises(ValueError):
            self.capture(region='US', ttl=300)

    def test_conflict_expiry_and_order(self):
        self.capture(age=60)
        self.capture('Retired Product', 'R_RETIRED', False, age=60)
        self.assertEqual(self.state(), {'BG': 'unknown'})
        self.capture('Coming Soon', 'COMING', False, age=40)
        self.assertEqual(self.state(), {'BG': 'upcoming'})
        self.capture(age=30, ttl=1)
        self.capture(age=50)
        self.assertEqual(self.state(), {'BG': 'unknown'})

    def test_store_shortage_is_independent(self):
        self.capture(flags=[])
        self.capture('Temporarily out of stock', 'TEMP', False)
        self.assertEqual(self.state(), {})
        self.capture(flags=[{'label': 'Retiring soon'}], age=60)
        self.capture('Temporarily out of stock', 'TEMP', False, age=20)
        self.assertEqual(self.state(), {'BG': 'retiring_soon'})
        self.capture('Retired Product', 'R_RETIRED', False, age=10)
        self.assertEqual(self.state(), {'BG': 'retired'})

    def test_mismatch_and_invalid_dates(self):
        for kwargs in [dict(final_region='US'), dict(locale='en-US'), dict(ref='999'),
                       dict(age=-30), dict(ttl=86401), dict(ttl=0)]:
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                self.capture(**kwargs)
        self.assertEqual(self.state(), {})
