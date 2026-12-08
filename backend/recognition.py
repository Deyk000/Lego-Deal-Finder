"""Exact recognition against observed canonical set identities."""
import json
import re
import sqlite3
from contextlib import closing

from .catalogue import active_sets, database_path


def find(numbers=(), barcodes=(), database=None):
    if (len(numbers)+len(barcodes)>24 or any(not re.fullmatch(r'\d{4,7}',n) for n in numbers)
        or any(not re.fullmatch(r'\d{8,14}',code) for code in barcodes)):
        raise ValueError('Invalid scanner identifiers')
    path=database_path(database)
    ids=set(numbers)
    if not ids and not barcodes:
        return []
    with closing(sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True)) as db:
        db.row_factory=sqlite3.Row
        if barcodes:
            codes={code.lstrip('0') for code in barcodes}
            for evidence, number in db.execute("""SELECT evidence,set_number FROM lifecycle_evidence
                WHERE json_extract(CASE WHEN json_valid(evidence) THEN evidence END,'$.basis')='european_release_and_official_sale'"""):
                data=json.loads(evidence)
                if any(str(data.get(field,'')).lstrip('0') in codes for field in ('gtin','upc')):
                    ids.add(number)
        items=[]
        for number in sorted(ids)[:24]:
            row=db.execute("""SELECT set_number,name,theme FROM lego_set
                WHERE set_number=? AND variant='standard'""",(number,)).fetchone()
            if not row:
                continue
            live=next((x for x in active_sets(number,100,database=path) if x['set_number']==number),None)
            if live:
                items.append({**live,'status':'available'})
                continue
            states={state for (state,) in db.execute("""SELECT lifecycle FROM regional_lifecycle
                WHERE set_number=? AND variant='standard' AND region IN ('BG','DE','IE')""",(number,))}
            meta=db.execute("""SELECT evidence FROM lifecycle_evidence WHERE set_number=?
                AND variant='standard' AND json_extract(CASE WHEN json_valid(evidence) THEN evidence END,'$.basis')
                ='european_release_and_official_sale' ORDER BY checked DESC LIMIT 1""",(number,)).fetchone()
            known=json.loads(meta[0]) if meta else {}
            status='retired' if 'retired' in states and not states.intersection(('active','retiring_soon')) else 'unavailable'
            items.append({**dict(row),'theme':known.get('theme') or row['theme'],
                          'image_url':known.get('image'),'gtin':known.get('gtin'),'offers':[], 'status':status})
    return items
