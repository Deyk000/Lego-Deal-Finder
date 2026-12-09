"""Export public catalogue provenance for local-first import without runtime credentials."""
import argparse
import hashlib
import json
import os
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path


from .database import MIGRATIONS

def document(raw):
    try:
        data=json.loads(raw)
    except (TypeError,ValueError):
        return {}
    return data if isinstance(data,dict) else {}


def export(database):
    items={}
    archive=[]
    with closing(sqlite3.connect(database.resolve().as_uri()+'?mode=ro',uri=True)) as db:
        db.row_factory=sqlite3.Row
        schema=db.execute('PRAGMA user_version').fetchone()[0]
        if not 3<=schema<=len(list(MIGRATIONS.glob('[0-9][0-9][0-9]_*.sql'))):
            raise ValueError(f'Unsupported Brickwatch runtime schema: {schema}')
        if {row[0] for row in db.execute('PRAGMA integrity_check')}!={'ok'}:
            raise ValueError('SQLite integrity check failed')
        db.execute('BEGIN')
        for row in db.execute('SELECT set_number,variant,name,theme,release_date,lifecycle FROM lego_set'):
            item=dict(row)
            item['status']=item.pop('lifecycle')
            item.update(offers=[],price_history=[])
            items[item['set_number'],item['variant']]=item
        for row in db.execute('SELECT * FROM lifecycle_evidence WHERE checked<=unixepoch() ORDER BY checked'):
            number,variant=row['set_number'],row['variant']
            data=document(row['evidence'])
            item=items[number,variant]
            if data.get('basis')=='european_release_and_official_sale':
                for field in ('theme','subtheme','release_date','gtin','upc','pieces','age'):
                    if data.get(field) is not None:
                        item[field]=data[field]
                if data.get('image'):
                    item['image_url']=data['image']
                item['lifecycle']={'region':row['region'],'status':row['lifecycle'],'source':row['source_url']}
            key=json.dumps([number,variant,row['region'],row['checked'],row['digest']],separators=(',',':'))
            archive.append(dict(kind='lifecycle',key=key,payload=dict(
                set_number=number,variant=variant,region=row['region'],checked=row['checked'],
                valid_until=row['valid_until'],url=row['source_url'],digest=row['digest'],
                state=row['lifecycle'],store_status=row['store_status'],gtin=data.get('gtin'),
                upc=data.get('upc'),sku=data.get('sku'))))
        for row in db.execute("SELECT set_number,variant FROM regional_lifecycle WHERE lifecycle='retired' AND region IN ('DE','IE','BG')"):
            items[tuple(row)]['status']='retired'
        listings={}
        for row in db.execute('''SELECT l.id,l.set_number,l.variant,l.retailer,l.url,s.source_key FROM listing l
                                  JOIN data_source s ON s.id=l.source_id'''):
            key=json.dumps([row['source_key'],row['url']],separators=(',',':'))
            listings[row['id']]=(key,row)
            archive.append(dict(kind='listing',key=key,payload=dict(source=row['source_key'],retailer=row['retailer'],
                set_number=row['set_number'],variant=row['variant'],url=row['url'])))
        daily={}
        best_at={}
        for row in db.execute('SELECT * FROM offer_observation WHERE checked<=unixepoch() ORDER BY checked'):
            key,listing=listings[row['listing_id']]
            data=document(row['evidence'])
            idx=listing['set_number'],listing['variant']
            item=items[idx]
            archive.append(dict(kind='observation',key=json.dumps([key,row['checked']],separators=(',',':')),
                payload=dict(listing_key=key,checked=row['checked'],valid_until=row['valid_until'],state=row['state'],
                             price_eur_cents=row['price_eur_cents'],shipping_eur_cents=row['shipping_eur_cents'],
                             verified_direct=row['verified_direct'],unconditional_new=row['unconditional_new'],
                             digest=data.get('sha256'),gtin=data.get('gtin'))))
            if (row['state']=='in_stock' and row['verified_direct'] and row['unconditional_new'] and row['price_eur_cents']
                and row['valid_until']>row['checked'] and item.get('gtin') and item['gtin']==data.get('gtin')):
                day=datetime.fromtimestamp(row['checked'],timezone.utc).date().isoformat()
                days=daily.setdefault(idx,{})
                days[day]=min(days.get(day,row['price_eur_cents']),row['price_eur_cents'])
                if row['checked']>best_at.get(idx,-1):
                    best_at[idx]=row['checked']
                    item['offers']=[]
                if row['checked']==best_at[idx]:
                    item['offers'].append(dict(retailer=listing['retailer'],url=listing['url'],
                        price_eur_cents=row['price_eur_cents'],shipping_eur_cents=row['shipping_eur_cents'],
                        checked=row['checked'],valid_until=row['valid_until']))
        for idx,days in daily.items():
            items[idx]['price_history']=[dict(day=day,price_eur_cents=price) for day,price in sorted(days.items())]
        present={row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        for source in ('comsed','ozone','bricks'):
            table=source+'_schedule'
            if table not in present:
                continue
            for row in db.execute(f'SELECT url,number,lego_url,due,failures FROM {table}'):
                # The free-form result can contain exception text. Keep only the public schedule fields.
                archive.append(dict(kind='schedule',key=json.dumps([source,row['url']],separators=(',',':')),
                                    payload=dict(source=source,**dict(row))))
    payload=json.dumps(dict(items=list(items.values()),archive=archive),ensure_ascii=False,separators=(',',':'))
    return dict(format='brickwatch.catalogue',version=1,
                sha256=hashlib.sha256(payload.encode('utf-8')).hexdigest(),payload=payload)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    result=export(args.source)
    with closing(os.fdopen(os.open(args.output,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w',encoding='utf-8')) as out:
        json.dump(result,out,ensure_ascii=False,separators=(',',':'))


if __name__=='__main__':
    main()
