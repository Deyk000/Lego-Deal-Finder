"""Apply ordered SQL migrations under a single SQLite write transaction."""
import os
import sqlite3
from contextlib import closing
from pathlib import Path

MIGRATIONS = Path(__file__).with_name("migrations")


def migrate(database: Path, migrations: Path = MIGRATIONS) -> None:
    database.parent.mkdir(parents=True, exist_ok=True)
    files = sorted(migrations.glob("[0-9][0-9][0-9]_*.sql"))
    if not files or [int(path.name[:3]) for path in files] != list(range(1, len(files) + 1)):
        raise ValueError("Migration versions must start at 001 and be consecutive")
    with closing(sqlite3.connect(database, timeout=30)) as connection, connection:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("BEGIN IMMEDIATE")
        version = connection.execute("PRAGMA user_version").fetchone()[0]
        if version > len(files):
            raise ValueError("Database schema is newer than this application")
        for path in files[version:]:
            statement = ""
            for char in path.read_text(encoding="utf-8"):
                statement += char
                if char == ";" and sqlite3.complete_statement(statement):
                    connection.execute(statement)
                    statement = ""
            if statement.strip():
                raise ValueError(f"Incomplete SQL in {path.name}")
            connection.execute(f"PRAGMA user_version = {int(path.name[:3])}")


def initialize_database() -> None:
    migrate(Path(os.getenv("BRICKWATCH_DB_PATH", "var/brickwatch.sqlite3")))


if __name__ == "__main__":
    initialize_database()
