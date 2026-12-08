import sqlite3
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from backend import push, push_worker, wishlist
from backend.database import migrate


class PushTest(unittest.TestCase):
    def test_types(self):
        self.assertEqual(push.pick_kind(4000,5000,6000,False,False,False,7,5000),'target')
        self.assertEqual(push.pick_kind(4000,None,6000,False,False,False,7,5000),'recorded_low')
        self.assertEqual(push.pick_kind(4000,None,6000,False,False,False,2,5000),'price_drop')
        self.assertEqual(push.pick_kind(6000,None,6000,False,True,True,2,5000),'restock')
        self.assertIsNone(push.pick_kind(5990,None,6000,False,False,False,7,5000))

    def test_dedup_freshness_and_provider_ticket(self):
        with tempfile.TemporaryDirectory() as root:
            db=Path(root)/'push.sqlite3'
            migrate(db)
            token=wishlist.register(db)
            wishlist.replace(token,{'revision':1,'items':[{'number':'42234','target_cents':5000,'alerts_enabled':True}]},db)
            push.register(token,{'expo_token':'ExpoPushToken[abc123def456]','restocks':False},db)
            now=int(time.time())
            with closing(sqlite3.connect(db)) as c,c:
                c.executescript("""INSERT INTO data_source VALUES (1,'test',1);
                    INSERT INTO lego_set VALUES ('42234','standard','Dodge','Technic',NULL,'a','unknown','',0,0);
                    INSERT INTO listing VALUES (1,1,'COMSED','direct','42234','standard');""")
                c.execute("INSERT INTO lifecycle_evidence VALUES ('42234','standard','BG',?,?,'a','b','active','ok','{}')",(now-10,now+600))
                c.execute("INSERT INTO offer_observation VALUES (1,?,?,'in_stock',1,1,4990,NULL,'{}')",(now-9,now+600))
            for _ in range(2):push.collect(db)
            job=push.claim(db)
            self.assertEqual(job[2:5],('42234','target',4990))
            with patch('backend.push_worker.expo',return_value={'status':'ok','id':'ticket123'}) as sender:
                push_worker.send(db,job)
                self.assertEqual(sender.call_args[0][1]['data']['setNumber'],'42234')
            self.assertIsNone(push.claim(db))
            with closing(sqlite3.connect(db)) as c,c:
                self.assertEqual(c.execute('SELECT state,ticket FROM push_delivery').fetchall(),[('accepted','ticket123')])
                c.execute("UPDATE push_delivery SET state='queued',due=0")
                c.execute("UPDATE offer_observation SET valid_until=checked")
            self.assertIsNone(push.claim(db))
            with closing(sqlite3.connect(db)) as c:
                self.assertEqual(c.execute('SELECT state FROM push_delivery').fetchone()[0],'cancelled')

    def test_device_test_does_not_require_live_offer_or_send_price(self):
        with tempfile.TemporaryDirectory() as root:
            db=Path(root)/'push.sqlite3'
            migrate(db)
            token=wishlist.register(db)
            push.register(token,{'expo_token':'ExpoPushToken[abc123def456]','restocks':False},db)
            with closing(sqlite3.connect(db)) as c,c:
                c.execute("INSERT INTO lego_set VALUES ('42234','standard','Dodge','Technic',NULL,'a','unknown','',0,0)")
            self.assertTrue(push.queue_test(token,'42234',db))
            self.assertFalse(push.queue_test(token,'42234',db))
            job=push.claim(db,allow_tests=True)
            self.assertEqual(job[3],'test')
            with patch('backend.push_worker.expo',return_value={'status':'ok','id':'test-ticket'}) as sender:
                push_worker.send(db,job)
            message=sender.call_args[0][1]
            self.assertTrue(message['data']['test'])
            self.assertNotIn('€',message['body'])
