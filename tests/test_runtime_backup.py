import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from backend import push, runtime_backup, wishlist
from backend.database import migrate


class RuntimeBackupTest(unittest.TestCase):
    def test_device_preferences_survive_separate_restore(self):
        with tempfile.TemporaryDirectory() as root:
            live,snapshot,restored=(Path(root)/f'{name}.sqlite3' for name in ('live','backup','restored'))
            migrate(live)
            token=wishlist.register(live)
            wishlist.replace(token,{'revision':1,'items':[{'number':'42234','target_cents':5000,'alerts_enabled':True}]},live)
            push.register(token,{'expo_token':'ExpoPushToken[abc123def456]','restocks':True},live)
            self.assertEqual(runtime_backup.copy(live,snapshot)['push_device'],1)
            self.assertEqual(runtime_backup.copy(snapshot,restored)['watch_target'],1)
            self.assertEqual(runtime_backup.content_digest(snapshot),runtime_backup.content_digest(restored))
            with closing(sqlite3.connect(restored)) as db:
                self.assertEqual(db.execute('SELECT restocks FROM push_device').fetchone()[0],1)
            with self.assertRaises(FileExistsError):
                runtime_backup.copy(live,restored)
