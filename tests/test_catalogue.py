import sqlite3
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path
from backend.catalogue import active_sets
from backend.diagnostics import report
from backend.database import migrate


class CatalogueTests(unittest.TestCase):
    def test_latest_evidence_and_expiration(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'test.sqlite'
            migrate(path)
            now = int(time.time())
            with closing(sqlite3.connect(path)) as db:
                db.execute("INSERT INTO data_source VALUES (1,'fixture',1)")
                db.execute("INSERT INTO lego_set VALUES ('00001','1','Test fixture',NULL,NULL,'test','active','test',?,?)",
                           (now-1000, now+1000))
                db.execute("""INSERT INTO lifecycle_evidence VALUES
                    ('00001','1','BG',?,?,'test','test','active','fixture','fixture')""",
                           (now-1000, now+1000))
                for i in (1, 2):
                    db.execute("INSERT INTO listing VALUES (?,1,'test',?,'00001','1')",(i,str(i)))
                def observe(i, age, end, state, price):
                    db.execute("INSERT INTO offer_observation VALUES (?,?,?,?,1,1,?,NULL,'test')",
                               (i,now-age,now+end,state,price))
                    db.commit()
                def result():
                    return [r['lowest_price_eur_cents'] for r in active_sets(database=path)]
                observe(1,100,100,'in_stock',2000)
                observe(2,100,100,'in_stock',3000)
                self.assertEqual(result(),[2000])
                observe(1,90,100,'out_of_stock',2000)
                self.assertEqual(result(),[3000])
                audit = report(path)
                self.assertEqual(audit["eligible_offers"], 1)
                self.assertEqual([row["decision"] for row in audit["listings"]], ["out_of_stock", "eligible"])
                observe(2,90,-1,'in_stock',2800)
                self.assertEqual(result(),[])
                observe(2,50,100,'in_stock',2900)
                self.assertEqual(result(),[2900])
                db.execute("""INSERT INTO lifecycle_evidence VALUES
                    ('00001','1','BG',?,?,'test','later','retired','fixture','fixture')""",
                           (now-10, now+1000))
                db.commit()
                self.assertEqual(result(),[])
                self.assertEqual(db.execute('SELECT count(*) FROM offer_observation').fetchone()[0],5)
