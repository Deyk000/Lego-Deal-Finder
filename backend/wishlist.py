"""Anonymous device preferences for future price-trigger evaluation."""
import hashlib
import re
import secrets
import sqlite3
import time
from contextlib import closing

from .catalogue import database_path


def digest(token):
    if not isinstance(token, str) or not re.fullmatch(r'[A-Za-z0-9_-]{43}', token):
        raise PermissionError('Missing or invalid device token')
    return hashlib.sha256(token.encode('ascii')).hexdigest()


def register(database=None):
    token = secrets.token_urlsafe(32)
    with closing(sqlite3.connect(database_path(database))) as db, db:
        db.execute('INSERT INTO watch_device(token_sha256,updated) VALUES (?,?)', (digest(token),int(time.time())))
    return token


def validate(payload):
    if not isinstance(payload,dict):
        raise ValueError('Expected wishlist object')
    revision, items = payload.get('revision'), payload.get('items')
    if type(revision) is not int or not 0 <= revision <= 2**53-1 or not isinstance(items,list) or len(items)>250:
        raise ValueError('Invalid wishlist revision or size')
    seen = set()
    for entry in items:
        if not isinstance(entry,dict):
            raise ValueError('Invalid watch target')
        number, target, enabled = entry.get('number'), entry.get('target_cents'), entry.get('alerts_enabled')
        if (not isinstance(number,str) or not re.fullmatch(r'[0-9]{4,7}', number) or number in seen or
            (target is not None and (type(target) is not int or not 1<=target<=99999999)) or type(enabled) is not bool):
            raise ValueError('Invalid watch target')
        seen.add(number)
    return revision, items


def replace(token, payload, database=None):
    key = digest(token)
    revision, items = validate(payload)
    with closing(sqlite3.connect(database_path(database))) as db, db:
        db.execute('PRAGMA foreign_keys=ON')
        db.execute('BEGIN IMMEDIATE')
        existing = db.execute('SELECT revision FROM watch_device WHERE token_sha256=?', (key,)).fetchone()
        if existing is None:
            raise PermissionError('Device token unknown')
        if revision <= existing[0]:
            return existing[0]
        db.execute('DELETE FROM watch_target WHERE device=?',(key,))
        db.executemany('INSERT INTO watch_target VALUES (?,?,?,?)',
            ((key,item['number'],item['target_cents'],item['alerts_enabled']) for item in items))
        db.execute('UPDATE watch_device SET revision=?,updated=? WHERE token_sha256=?',
                   (revision,int(time.time()),key))
    return revision
