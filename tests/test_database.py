import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path

from backend.database import migrate


class MigrationTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.database = self.root / "state.db"

    def test_concurrent_initialization_and_restart_preserve_data(self):
        with ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(migrate, [self.database] * 4))
        with closing(sqlite3.connect(self.database)) as db, db:
            db.execute("INSERT INTO data_source(source_key) VALUES ('test-fixture')")
        migrate(self.database)
        with closing(sqlite3.connect(self.database)) as db:
            self.assertEqual(db.execute("PRAGMA user_version").fetchone(), (8,))
            self.assertEqual(db.execute("SELECT source_key, enabled FROM data_source").fetchall(),
                             [("test-fixture", 0)])

    def test_failed_upgrade_rolls_back(self):
        (self.root / "001_broken.sql").write_text("CREATE TABLE partial(x); BAD SQL;")
        with self.assertRaises(sqlite3.OperationalError):
            migrate(self.database, self.root)
        with closing(sqlite3.connect(self.database)) as db:
            self.assertEqual(db.execute("PRAGMA user_version").fetchone(), (0,))
            self.assertFalse(db.execute("SELECT name FROM sqlite_master").fetchall())
