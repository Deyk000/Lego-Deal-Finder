import json
import sqlite3
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path

from backend.database import migrate
from backend.recognition import find


class RecognitionTest(unittest.TestCase):
    def test_exact_barcode_unavailable_and_retired(self):
        with tempfile.TemporaryDirectory() as root:
            db=Path(root)/'test.sqlite3'
            migrate(db)
            now=int(time.time())
            with closing(sqlite3.connect(db)) as c,c:
                c.execute("INSERT INTO lego_set VALUES ('42234','standard','Dodge','Technic',NULL,'a','unknown','',0,0)")
                c.execute("INSERT INTO lifecycle_evidence VALUES ('42234','standard','DE',?,?, 'a','b','active','ok',?)",
                          (now-10,now+600,json.dumps({'basis':'european_release_and_official_sale','gtin':'5702018067543'})))
            self.assertEqual(find(barcodes=['5702018067543'],database=db)[0]['status'],'unavailable')
            self.assertEqual(find(numbers=['4223'],database=db),[])
            with closing(sqlite3.connect(db)) as c,c:
                c.execute("INSERT INTO lifecycle_evidence VALUES ('42234','standard','DE',?,?, 'a','c','retired','retired','{}')",
                          (now-1,now+600))
            self.assertEqual(find(numbers=['42234'],database=db)[0]['status'],'retired')
