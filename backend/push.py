"""Device enrollment and transactional notification decisions."""
import re
import sqlite3
import time
from contextlib import closing
from datetime import datetime, timezone

from .catalogue import database_path
from .wishlist import digest

COOLDOWN = 86400


def register(device_token, payload, database=None):
    key = digest(device_token)
    if not isinstance(payload,dict) or type(payload.get('restocks')) is not bool:
        raise ValueError('Invalid notification preferences')
    token = payload.get('expo_token')
    if token is not None and (not isinstance(token,str) or not re.fullmatch(
            r'(?:Expo|Exponent)PushToken\[[A-Za-z0-9_-]{10,150}\]',token)):
        raise ValueError('Invalid Expo token')
    with closing(sqlite3.connect(database_path(database))) as db, db:
        db.execute('BEGIN IMMEDIATE')
        if not db.execute('SELECT 1 FROM watch_device WHERE token_sha256=?',(key,)).fetchone():
            raise PermissionError('Device token unknown')
        if token is None:
            db.execute('DELETE FROM push_device WHERE device=?',(key,))
            return
        owner = db.execute('SELECT device FROM push_device WHERE expo_token=?',(token,)).fetchone()
        if owner and owner[0] != key:
            raise PermissionError('Push token is already enrolled')
        db.execute("""INSERT INTO push_device VALUES (?,?,?)
            ON CONFLICT(device) DO UPDATE SET expo_token=excluded.expo_token, restocks=excluded.restocks""",
            (key,token,payload['restocks']))


def queue_test(device_token, number, database=None):
    """Enqueue a labelled, rate-limited test only for the caller's enrolled device."""
    key=digest(device_token)
    if not isinstance(number,str) or not re.fullmatch(r'\d{4,7}',number):
        raise ValueError('Expected an exact set number')
    now=int(time.time())
    with closing(sqlite3.connect(database_path(database))) as db, db:
        db.execute('BEGIN IMMEDIATE')
        if not db.execute('SELECT 1 FROM push_device WHERE device=?',(key,)).fetchone():
            raise PermissionError('Enroll a device first')
        if not db.execute("SELECT 1 FROM lego_set WHERE set_number=? AND variant='standard'",(number,)).fetchone():
            raise ValueError('Unknown test set')
        if db.execute("""SELECT 1 FROM push_delivery WHERE device=? AND kind='test' AND created>?""",
                      (key,now-600)).fetchone():
            return False
        db.execute("""INSERT INTO push_delivery
            (device,set_number,kind,cents,observation,created,due) VALUES (?,?,'test',0,?,?,?)""",
            (key,number,now,now,now))
    return True



def offer(db, number):
    return db.execute("""SELECT a.price_eur_cents,a.checked,a.valid_until,a.retailer,k.name
        FROM active_offers a JOIN lego_set k USING(set_number,variant)
        WHERE a.set_number=? AND a.variant='standard'
        ORDER BY a.price_eur_cents,a.checked DESC LIMIT 1""",(number,)).fetchone()


def confirmed_sold_out(db, number, now):
    states = db.execute("""SELECT o.state FROM listing l JOIN data_source s ON s.id=l.source_id AND s.enabled=1
        LEFT JOIN offer_observation o ON o.listing_id=l.id AND o.checked=(SELECT max(checked)
          FROM offer_observation WHERE listing_id=l.id AND checked BETWEEN ? AND ?)
        WHERE l.set_number=? AND l.variant='standard'""",(now-3600,now,number)).fetchall()
    return bool(states) and all(state in ('out_of_stock','discontinued') for (state,) in states)


def meaningful_drop(previous, cents):
    return previous is not None and previous-cents>=200 and cents*10<=previous*9


def pick_kind(cents, target, previous, was_hit, was_sold_out, restocks, daily_count, daily_min):
    if target is not None and cents<=target and not was_hit:
        return 'target'
    if previous is not None and daily_count>=7 and cents<daily_min and cents<previous:
        return 'recorded_low'
    if meaningful_drop(previous,cents):
        return 'price_drop'
    if was_sold_out and restocks:
        return 'restock'
    return None


def collect(database=None):
    now = int(time.time())
    day = datetime.now(timezone.utc).date().isoformat()
    with closing(sqlite3.connect(database_path(database))) as db, db:
        db.execute('BEGIN IMMEDIATE')
        db.execute("""DELETE FROM push_seen WHERE NOT EXISTS (SELECT 1 FROM watch_target w
            WHERE (w.device,w.set_number)=(push_seen.device,push_seen.set_number) AND w.alerts_enabled=1)""")
        workers = db.execute("""SELECT w.device,w.set_number,w.target_cents,p.restocks
            FROM watch_target w JOIN push_device p USING(device) WHERE w.alerts_enabled=1""").fetchall()
        counts = {}
        for device,number,target,restocks in workers:
            best=offer(db,number)
            prior=db.execute('SELECT price,target_hit,sold_out FROM push_seen WHERE device=? AND set_number=?',
                             (device,number)).fetchone() or (None,False,False)
            previous,was_hit,was_sold_out=prior
            if best is None:
                if confirmed_sold_out(db,number,now):
                    db.execute('INSERT OR REPLACE INTO push_seen VALUES (?,?,?,?,?)',(device,number,previous,0,1))
                continue
            cents,checked,*_=best
            if number not in counts:
                counts[number]=db.execute("""SELECT count(*),min(cents) FROM push_daily
                    WHERE set_number=? AND day<? AND day>=date(?,'-30 days')""",(number,day,day)).fetchone()
                db.execute("""INSERT INTO push_daily VALUES (?,?,?) ON CONFLICT(set_number,day)
                    DO UPDATE SET cents=min(cents,excluded.cents)""",(number,day,cents))
            kind=pick_kind(cents,target,previous,was_hit,was_sold_out,restocks,*counts[number])
            recent=db.execute("""SELECT 1 FROM push_delivery WHERE device=? AND set_number=? AND created>?
                AND kind!='test' AND state IN ('queued','sending','accepted','delivered','uncertain')""",(device,number,now-COOLDOWN)).fetchone()
            if kind and not recent:
                db.execute("""INSERT OR IGNORE INTO push_delivery
                    (device,set_number,kind,cents,observation,created,due) VALUES (?,?,?,?,?,?,?)""",
                    (device,number,kind,cents,checked,now,now))
            # Preserve a pending target crossing through another event's cooldown.
            hit=target is not None and cents<=target and (was_hit or not recent)
            db.execute('INSERT OR REPLACE INTO push_seen VALUES (?,?,?,?,?)',(device,number,cents,hit,0))


def claim(database=None,*,allow_tests=False):
    now=int(time.time())
    with closing(sqlite3.connect(database_path(database))) as db, db:
        db.execute('BEGIN IMMEDIATE')
        db.execute("""UPDATE push_delivery SET state='uncertain',detail='Worker stopped during send'
            WHERE state='sending' AND due<?""",(now-120,))
        rows = db.execute("""SELECT d.id,d.device,d.set_number,d.kind,d.cents,d.attempts,p.expo_token,
            w.target_cents,w.alerts_enabled,p.restocks FROM push_delivery d
            LEFT JOIN push_device p USING(device)
            LEFT JOIN watch_target w ON (w.device,w.set_number)=(d.device,d.set_number)
            WHERE d.state='queued' AND d.due<=? ORDER BY d.id LIMIT 30""",(now,)).fetchall()
        for event,device,number,kind,cents,attempts,token,target,enabled,restocks in rows:
            if kind=='test':
                if not token or not allow_tests:
                    db.execute("UPDATE push_delivery SET state='cancelled',detail='Test disabled or device removed' WHERE id=?",(event,))
                    continue
                db.execute("UPDATE push_delivery SET state='sending',attempts=attempts+1,due=? WHERE id=?",(now,event))
                return event,device,number,kind,cents,token,now+600,'','',attempts+1
            best=offer(db,number)
            if (not best or best[0]!=cents or best[2]<=now+30 or not token or not enabled
                or (kind=='target' and (target is None or cents>target)) or (kind=='restock' and not restocks)):
                db.execute("UPDATE push_delivery SET state='cancelled',detail='Offer or preference changed' WHERE id=?",(event,))
                continue
            db.execute("UPDATE push_delivery SET state='sending',attempts=attempts+1,due=? WHERE id=?",(now,event))
            return event,device,number,kind,cents,token,best[2],best[3],best[4],attempts+1
    return None
