import json
import hashlib
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from backend.database import migrate
from backend.mobile_export import export


class MobileExportTest(unittest.TestCase):
    def test_sanitized_export_keeps_provenance_and_daily_low(self):
        with tempfile.TemporaryDirectory() as root:
            db=Path(root)/'private.sqlite3'
            migrate(db)
            with closing(sqlite3.connect(db)) as c,c:
                c.execute("INSERT INTO data_source VALUES (1,'comsed',1)")
                c.execute("INSERT INTO lego_set VALUES ('42234','standard','Dodge','Technic',NULL,'a','unknown','',0,0)")
                c.execute("INSERT INTO listing VALUES (1,1,'COMSED','https://comsed.net/item','42234','standard')")
                c.execute("INSERT INTO watch_device(token_sha256,updated) VALUES ('private-credential',1)")
                t=1700000000
                evidence=json.dumps({'basis':'european_release_and_official_sale','gtin':'5702018067543',
                                     'secret':'must-not-leak'})
                c.execute("INSERT INTO lifecycle_evidence VALUES ('42234','standard','DE',?,?, 'https://www.lego.com/a','b','active','ok',?)",
                          (t-10,t+100,evidence))
                for offset,cents,ean in ((0,4990,'5702018067543'),(1,5200,'5702018067543'),(2,100,'0000000000000')):
                    c.execute("INSERT INTO offer_observation VALUES (1,?,?,'in_stock',1,1,?,NULL,?)",
                              (t+offset,t+100,cents,json.dumps({'gtin':ean,'secret':'must-not-leak'})))
            envelope=export(db)
            self.assertEqual(hashlib.sha256(envelope['payload'].encode()).hexdigest(),envelope['sha256'])
            self.assertNotIn('private-credential',envelope['payload'])
            self.assertNotIn('must-not-leak',envelope['payload'])
            result=json.loads(envelope['payload'])
            self.assertEqual(result['items'][0]['price_history'][0]['price_eur_cents'],4990)
            self.assertEqual(len([row for row in result['archive'] if row['kind']=='observation']),3)
