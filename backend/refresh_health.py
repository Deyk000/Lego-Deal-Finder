"""Measure refresh coverage for the live catalogue without changing its schedule."""
import json
import sqlite3
import time
from contextlib import closing

from .catalogue import active_sets, database_path


def percentile(values, numerator, denominator):
    return sorted(values)[(len(values)-1)*numerator//denominator] if values else None


def report(database=None, minutes=60):
    path = database_path(database)
    now = int(time.time())
    with closing(sqlite3.connect(path.resolve().as_uri()+'?mode=ro', uri=True)) as db:
        db.execute('BEGIN')
        counts = db.execute("""SELECT l.retailer,count(DISTINCT l.id),count(o.checked)
            FROM listing l JOIN data_source s ON s.id=l.source_id AND s.enabled=1
            LEFT JOIN offer_observation o ON o.listing_id=l.id AND o.checked>? GROUP BY l.retailer""",
            (now-minutes*60,)).fetchall()
        metrics={}
        for retailer,tracked,captures in counts:
            fresh = db.execute("""SELECT a.checked,a.valid_until,
                (SELECT max(o.checked) FROM offer_observation o WHERE o.listing_id=a.listing_id
                 AND o.checked<a.checked AND o.verified_direct=1)
                FROM active_offers a WHERE a.retailer=?""",(retailer,)).fetchall()
            stale = db.execute("""SELECT count(*) FROM listing l JOIN data_source s
                ON s.id=l.source_id AND s.enabled=1 JOIN offer_observation o ON o.listing_id=l.id
                WHERE l.retailer=? AND o.checked=(SELECT max(checked) FROM offer_observation WHERE listing_id=l.id)
                AND o.verified_direct=1 AND o.state='in_stock' AND o.valid_until<=?""",(retailer,now)).fetchone()[0]
            gaps=[checked-prior for checked,_,prior in fresh if prior is not None]
            metrics[retailer]=dict(tracked=tracked,active=len(fresh),latest_stock_expired=stale,
                                  recorded_observations_in_window=captures,refresh_gap_samples=len(gaps),
                                  refresh_p50_seconds=percentile(gaps,1,2),refresh_p95_seconds=percentile(gaps,95,100),
                                  refresh_max_seconds=max(gaps,default=None),
                                  minimum_freshness_headroom_seconds=min((expiry-now for _,expiry,_ in fresh),default=None))
        queues={}
        for prefix,table in (('comsed','comsed_schedule'),('ozone','ozone_schedule'),('bricks','bricks_schedule')):
            total,queued,retrying=db.execute(f"""SELECT count(*),sum(result='queued'),sum(failures>0)
                                                FROM {table}""").fetchone()
            overdue = (db.execute("""SELECT count(*) FROM comsed_schedule
                      WHERE result='verified in stock' AND due<=?""",(now,)).fetchone()[0] if prefix=='comsed'
                       else db.execute("""SELECT count(*) FROM collection_state
                               WHERE key LIKE ? AND result='in_stock' AND due<=?""",(prefix+':https:%',now)).fetchone()[0])
            queues[prefix]=dict(discovered=total,awaiting_first_attempt=queued or 0,retrying=retrying or 0,verified_overdue=overdue)
    durations=[]
    for _ in range(3):
        start=time.perf_counter()
        active_sets(limit=100,database=path)
        durations.append(round((time.perf_counter()-start)*1000,1))
    return dict(observed_epoch=now,window_minutes=minutes,retailers=metrics,queues=queues,
                browse_100_read_milliseconds=durations)


if __name__=='__main__':
    print(json.dumps(report(),indent=2))
