import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from backend.database import migrate
from backend.wishlist import digest, register, replace


class WishlistTest(unittest.TestCase):
    def test_device_updates_cannot_overwrite_newer_changes(self):
        with tempfile.TemporaryDirectory() as root:
            db=Path(root)/'watch.sqlite3'
            migrate(db)
            token=register(db)
            sample={'number':'42234','target_cents':5000,'alerts_enabled':True}
            payload={'revision':2,'items':[sample]}
            self.assertEqual(replace(token,payload,db),2)
            self.assertEqual(replace(token,{'revision':1,'items':[]},db),2)
            with closing(sqlite3.connect(db)) as connection:
                self.assertEqual(connection.execute('SELECT * FROM watch_target').fetchall(),
                                 [(digest(token),'42234',5000,1)])
            with self.assertRaises(PermissionError):
                replace('x'*43,payload,db)
            self.assertEqual(replace(token,{'revision':3,'items':[]},db),3)
            with closing(sqlite3.connect(db)) as connection:
                self.assertEqual(connection.execute('SELECT count(*) FROM watch_target').fetchone()[0],0)
