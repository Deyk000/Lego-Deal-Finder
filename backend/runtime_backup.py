"""Take a private SQLite snapshot or restore it to a new file without overwriting."""
import argparse
import hashlib
import json
import os
import sqlite3
from contextlib import closing
from pathlib import Path

TABLES = ('lego_set','lifecycle_evidence','listing','offer_observation','watch_device','watch_target',
          'push_device','push_seen','push_delivery','comsed_schedule','ozone_schedule','bricks_schedule',
          'collection_state')


def inspect(db):
    if db.execute('PRAGMA integrity_check').fetchall() != [('ok',)]:
        raise ValueError('SQLite integrity check failed')
    if db.execute('PRAGMA foreign_key_check').fetchone() is not None:
        raise ValueError('SQLite foreign keys are inconsistent')
    found = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    return {table:db.execute(f'SELECT count(*) FROM {table}').fetchone()[0] for table in TABLES if table in found}


def copy(source, destination):
    destination.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    # Reserve the file with restrictive permissions and never replace a live database.
    descriptor=os.open(destination,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    os.close(descriptor)
    try:
        with closing(sqlite3.connect(source.resolve().as_uri()+'?mode=ro',uri=True)) as src:
            with closing(sqlite3.connect(destination)) as dst:
                src.backup(dst,pages=128,sleep=0.1)
                counts=inspect(dst)
        return counts
    except BaseException:
        destination.unlink(missing_ok=True)
        raise


def signature(path):
    with path.open('rb') as handle:
        return hashlib.file_digest(handle,'sha256').hexdigest()


def content_digest(path):
    digest=hashlib.sha256()
    with closing(sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True)) as db:
        for line in db.iterdump():
            digest.update(line.encode('utf-8'))
            digest.update(b'\n')
        digest.update(str(db.execute('PRAGMA user_version').fetchone()[0]).encode('ascii'))
    return digest.hexdigest()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('destination',type=Path)
    parser.add_argument('--verify-restore',type=Path,help='restore the new snapshot into this unused file and verify its content')
    args=parser.parse_args()
    counts=copy(args.source,args.destination)
    verified=False
    if args.verify_restore:
        if copy(args.destination,args.verify_restore)!=counts or content_digest(args.destination)!=content_digest(args.verify_restore):
            raise ValueError('Restore does not match the snapshot')
        verified=True
    print(json.dumps({'sha256':signature(args.destination),'restored_and_verified':verified,'rows':counts},indent=2))


if __name__=='__main__':
    main()
