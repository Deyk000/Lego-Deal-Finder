"""A separate worker for Expo tickets, receipts and conservative retries."""
import argparse
from .worker_lock import acquire_worker_lock
import json
import logging
import os
import sqlite3
import time
from contextlib import closing
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from .catalogue import database_path
from .database import migrate
from .push import claim, collect

LOG=logging.getLogger(__name__)
URL='https://exp.host/--/api/v2/push/'


def expo(path,payload):
    headers={'Accept':'application/json','Content-Type':'application/json'}
    if token:=os.getenv('EXPO_ACCESS_TOKEN'):
        headers['Authorization']='Bearer '+token
    with urlopen(Request(URL+path,data=json.dumps(payload).encode(),headers=headers),timeout=15) as result:
        return json.load(result)['data']


def update(database,event,state,detail=None,ticket=None,delay=0,invalid_token=None):
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('UPDATE push_delivery SET state=?,detail=?,ticket=coalesce(?,ticket),due=? WHERE id=?',
                   (state,detail,ticket,int(time.time())+delay,event))
        if invalid_token:
            db.execute('DELETE FROM push_device WHERE expo_token=?',(invalid_token,))
    LOG.info('Push event %s %s',event,state)


def send(database,job):
    event,device,number,kind,cents,token,expires,store,name,attempts=job
    heading={'test':'Brickwatch notification test','target':'Target price reached','price_drop':'Price dropped',
             'recorded_low':'New recorded low','restock':'Back in stock'}[kind]
    body='Test only. Tap to open a set.' if kind=='test' else f'{name} · €{cents/100:.2f} at {store}'
    message={'to':token,'title':heading,'body':body,
             'data':{'setNumber':number,'path':f'/sets/{number}','test':kind=='test'},'channelId':'price-alerts',
             'ttl':max(0,expires-int(time.time()))}
    if not message['ttl']:
        return update(database,event,'cancelled','Offer expired')
    try:
        ticket=expo('send',message)
    except HTTPError as error:
        # A rate-limit rejection is explicit. Timeout or ambiguous transport results
        # are logged without resending the same event.
        if error.code==429 and attempts<3:
            return update(database,event,'queued','HTTP 429',delay=120*attempts)
        return update(database,event,'uncertain' if error.code>=500 else 'failed',f'HTTP {error.code}')
    except (OSError,ValueError,KeyError):
        return update(database,event,'uncertain','Expo response unavailable')
    if ticket.get('status')=='ok' and ticket.get('id'):
        return update(database,event,'accepted',ticket=ticket['id'],delay=900)
    reason=ticket.get('details',{}).get('error','Expo rejected ticket')
    if reason=='MessageRateExceeded' and attempts<3:
        return update(database,event,'queued',reason,delay=120*attempts)
    update(database,event,'failed',reason,invalid_token=token if reason=='DeviceNotRegistered' else None)


def receipts(database):
    with closing(sqlite3.connect(database)) as db:
        rows=db.execute("""SELECT id,ticket,created FROM push_delivery
            WHERE state='accepted' AND due<=unixepoch() LIMIT 100""").fetchall()
    if not rows:return
    try:
        data=expo('getReceipts',{'ids':[row[1] for row in rows]})
    except (OSError,ValueError,KeyError):
        data={}
    for event,ticket,created in rows:
        result=data.get(ticket)
        if result is None:
            update(database,event,'accepted' if created+86400>time.time() else 'uncertain',
                   'Receipt unavailable',delay=900)
        elif result.get('status')=='ok':
            update(database,event,'delivered','Provider receipt accepted')
        else:
            update(database,event,'failed',result.get('details',{}).get('error','Receipt error'))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--once',action='store_true')
    args=parser.parse_args()
    if os.getenv('BRICKWATCH_PUSH_ENABLED')!='1':
        parser.exit(1,'Set BRICKWATCH_PUSH_ENABLED=1 for provider delivery\n')
    logging.basicConfig(level=logging.INFO)
    database=database_path()
    migrate(database)
    with database.with_suffix('.push.lock').open('a') as lock:
        acquire_worker_lock(lock)
        while True:
            collect(database)
            for _ in range(30):
                job=claim(database,allow_tests=os.getenv('BRICKWATCH_PUSH_TEST_ENABLED')=='1')
                if job is None:break
                send(database,job)
            receipts(database)
            if args.once:return
            time.sleep(60)


if __name__=='__main__':
    main()
