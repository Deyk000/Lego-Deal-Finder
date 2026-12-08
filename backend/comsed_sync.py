"""Standalone retailer synchronizer. Run separately from the API and mobile app."""
import argparse
from .worker_lock import acquire_worker_lock
import hashlib
import json
import logging
import os
import re
import sqlite3
import time
from collections import defaultdict
from contextlib import closing
from itertools import zip_longest
from pathlib import Path
from urllib.error import HTTPError
from xml.etree import ElementTree

from . import european_lifecycle, lego_registry, lifecycle
from .database import migrate
from .public_capture import MAX_BYTES, PublicCapture
from .retailers import bricks_live, comsed, ozone_live

SHOP_MAP = 'https://comsed.net/sitemap_products.xml'
LEGO_MAP = 'https://www.lego.com/sitemap-productPage-en-DE0.xml'
MAP_NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
LOG = logging.getLogger(__name__)


def locations(raw):
    if b'<!DOCTYPE' in raw.upper():
        raise ValueError('Unexpected sitemap DOCTYPE')
    root = ElementTree.fromstring(raw)
    if root.tag != MAP_NS + 'urlset':
        raise ValueError('Expected a product sitemap')
    return (node.text for node in root.iterfind(f'{MAP_NS}url/{MAP_NS}loc') if node.text)


def official_index(official):
    lego = {}
    for url in locations(official):
        match = re.fullmatch(r'https://www\.lego\.com/en-de/product/[a-z\d-]+-(\d{4,7})', url)
        if match:
            # Drop ambiguous retailer matches until one official canonical can be verified.
            lego[match[1]] = url if lego.get(match[1], url) == url else None
    return {number: url for number, url in lego.items() if url}


def candidates(shop, official):
    lego = official_index(official)
    groups = defaultdict(list)
    for url in locations(shop):
        path = comsed.exact_url(url)
        match = comsed.LISTING.fullmatch(path)
        if match and (product := lego.get(match[1])):
            theme = path.split('-', 2)[1]
            groups[theme].append((comsed.ORIGIN + path, match[1], product))
    for group in groups.values():
        group.sort(key=lambda item: int(item[1]), reverse=True)
    return list(dict.fromkeys(row for group in zip_longest(*groups.values()) for row in group if row))


def backoff(failures):
    return min(1800, 120 * 2 ** min(failures, 4))


class Worker:
    def __init__(self, database, capture=None):
        self.database = database
        migrate(database)
        self.capture = capture or PublicCapture(self.host_due, self.pause_host)

    def state(self, key):
        with closing(sqlite3.connect(self.database)) as db:
            return db.execute('SELECT due,failures FROM collection_state WHERE key=?', (key,)).fetchone() or (0, 0)

    def mark(self, key, due, failures, description):
        with closing(sqlite3.connect(self.database)) as db, db:
            db.execute('INSERT OR REPLACE INTO collection_state VALUES (?,?,?,?)',
                       (key, due, failures, description[:250]))

    def host_due(self, host):
        return self.state('host:' + host)[0]

    def pause_host(self, host, due, status):
        self.mark('host:' + host, due, 0, f'HTTP {status}')

    def discover(self, now):
        due, attempts = self.state('discovery')
        if due > now:
            with closing(sqlite3.connect(self.database)) as db:
                if db.execute('SELECT 1 FROM official_product_url LIMIT 1').fetchone() or attempts:
                    return
            # Existing installations can reuse known official links before the next sitemap cycle.
            with closing(sqlite3.connect(self.database)) as db, db:
                db.execute('INSERT OR IGNORE INTO official_product_url SELECT number,lego_url FROM comsed_schedule')
            return
        try:
            shop, _, _ = self.capture.get(SHOP_MAP, MAX_BYTES)
            official, _, _ = self.capture.get(LEGO_MAP, MAX_BYTES)
            rows = candidates(shop, official)
            if not rows:
                raise ValueError('No matching sitemap candidates')
            with closing(sqlite3.connect(self.database)) as db, db:
                # The sitemap is a discovery source. Absence from it is not an out-of-stock assertion.
                db.executemany('INSERT OR REPLACE INTO official_product_url VALUES (?,?)', official_index(official).items())
                db.executemany('INSERT INTO comsed_schedule(url,number,lego_url,due) VALUES (?,?,?,?) '
                               'ON CONFLICT(url) DO UPDATE SET lego_url=excluded.lego_url',
                               ((*row, now + 60 + index // 5) for index, row in enumerate(rows)))
                db.execute("""UPDATE comsed_schedule SET due=min(due,?) WHERE url IN
                     (SELECT l.url FROM listing l JOIN data_source s ON s.id=l.source_id
                      WHERE s.source_key='comsed') AND last_checked IS NULL""", (now,))
            self.mark('discovery', now+86400, 0, f'{len(rows)} matching candidates')
            LOG.info('Discovered %d matching sitemap candidates', len(rows))
        except (OSError, ValueError, ElementTree.ParseError) as error:
            self.mark('discovery', now+backoff(attempts), attempts+1, str(error))
            LOG.warning('Discovery deferred: %s', error)

    def eu_proof(self, number, lego_url, now):
        with closing(sqlite3.connect(self.database)) as db:
            latest = db.execute("""SELECT evidence FROM lifecycle_evidence WHERE set_number=? AND region='DE'
                AND valid_until>? AND lifecycle IS NOT NULL ORDER BY checked DESC LIMIT 1""",
                (number, now+14400)).fetchone()
        if latest:
            data = json.loads(latest[0])
            if data.get('basis') == 'european_release_and_official_sale' and data.get('themed_pricing_reviewed'):
                return data['gtin']
        official, final, checked = self.capture.get(lego_url)
        result, _ = lifecycle.inspect(official, final)
        if result[0] != number:
            raise ValueError('Official product changed identity')
        lego_registry.save_identities([lego_registry.identity_bytes(official)], self.database)
        if result[2] in ('retired', 'upcoming', 'unknown') or result[3] != 'E_AVAILABLE':
            if result[2] in ('retired', 'upcoming', 'unknown'):
                lifecycle.save_evidence(self.database, (number, 'standard', result[1], checked, checked+86400,
                    final, hashlib.sha256(official).hexdigest(), *result[2:]))
            raise ValueError('Official lifecycle is not currently corroborated')
        catalogue, _, brickset_checked = self.capture.get(f'https://brickset.com/sets/{number}-1')
        proof = european_lifecycle.prepare(official, final, catalogue, checked, brickset_checked)
        lifecycle.save_evidence(self.database, proof)
        return json.loads(proof[-1])['gtin']

    def refresh(self, url, number, lego_url, now):
        try:
            raw, final, checked = self.capture.get(url)
        except HTTPError as error:
            if (error.code not in (404, 410) or comsed.exact_url(error.geturl()) != comsed.exact_url(url)
                or not self.known_listing(url)):
                raise
            comsed.save_observation(self.database, url, number, now, 'discontinued', None, now,
                                    json.dumps({'http_status': error.code}), False)
            return now, now+3600, f'HTTP {error.code}, listing unavailable'
        if checked < now-600 or comsed.exact_url(final) != comsed.exact_url(url):
            raise ValueError('Retailer capture is stale or points to a different listing')
        state, cents, expiry, evidence = comsed.inspect(raw, url, number, checked)
        recognized = comsed.recurring_review(raw)
        known = self.known_listing(url)
        if known:
            # Record stock promptly, even if an independent catalogue source fails.
            comsed.save_observation(self.database, url, number, checked, state, cents, expiry, evidence, recognized)
        elif state != 'in_stock' or not recognized:
            return checked, now+14400, f'{state}; online terms {"recognized" if recognized else "unverified"}'
        if state != 'in_stock' or not recognized:
            return checked, now+2400, state if recognized else 'online price terms unverified'
        if expiry <= now:
            return checked, now+2400, 'retailer promotion expired'
        gtin = self.eu_proof(number, lego_url, now)
        comsed.save_observation(self.database, url, number, checked, state, cents, expiry, evidence, recognized)
        if gtin != json.loads(evidence)['gtin']:
            return checked, now+86400, 'EAN mismatch'
        return checked, max(now+300, min(checked+2400, expiry-600)), 'verified in stock'

    def known_listing(self, url):
        with closing(sqlite3.connect(self.database)) as db:
            return db.execute("""SELECT 1 FROM listing l JOIN data_source s ON s.id=l.source_id
                                 WHERE l.url=? AND s.source_key='comsed'""", (url,)).fetchone() is not None

    def discover_ozone(self, now):
        due, failures = self.state('ozone:discovery')
        if due > now or self.host_due('www.ozone.bg') > now:
            return
        page = self.state('ozone:page')[0] or 1
        url = ozone_live.BRAND + (f'?p={page}' if page>1 else '')
        try:
            raw, final, _ = self.capture.get(url, 4 * 1024 * 1024)
            if final != url:
                raise ValueError('Ozone collection redirected')
            links, pages = ozone_live.discover(raw)
            if not links:
                raise ValueError('No numbered products in Ozone collection')
            with closing(sqlite3.connect(self.database)) as db, db:
                db.executemany("""INSERT OR IGNORE INTO ozone_schedule(url,number,lego_url,due)
                    SELECT ?,number,url,? FROM official_product_url WHERE number=?""",
                    ((listing,now,number) for number,listing in links))
            next_page = page+1 if page<pages else 1
            self.mark('ozone:page', next_page, 0, 'next brand page')
            self.mark('ozone:discovery', now+(120 if next_page>1 else 86400), 0, f'checked page {page}')
            LOG.info('Ozone collection page %d: %d numbered links', page, len(links))
        except (OSError, ValueError, UnicodeError) as error:
            self.mark('ozone:discovery', now+backoff(failures), failures+1,str(error))

    def discover_bricks(self, now):
        due, failures = self.state('bricks:discovery')
        if due > now or self.host_due('bricks.bg') > now:
            return
        try:
            raw, final, _ = self.capture.get('https://bricks.bg/')
            if final.rstrip('/') != 'https://bricks.bg':
                raise ValueError('Bricks.bg collection redirected')
            links = set(bricks_live.discover(raw))
            categories = bricks_live.discovery_sections(raw)
            if categories:
                cursor = self.state('bricks:section')[0] % len(categories)
                category = categories[cursor]
                page, final, _ = self.capture.get(category, 4 * 1024 * 1024)
                if final.rstrip('/') != category:
                    raise ValueError('Bricks.bg category redirected')
                links.update(bricks_live.discover(page))
                self.mark('bricks:section', (cursor+1)%len(categories), 0, 'next theme page')
            if not links:
                raise ValueError('No numbered Bricks.bg products')
            with closing(sqlite3.connect(self.database)) as db, db:
                db.executemany("""INSERT OR IGNORE INTO bricks_schedule(url,number,lego_url,due)
                    SELECT ?,number,url,? FROM official_product_url WHERE number=?""",
                    ((url,now,number) for number,url in links))
            self.mark('bricks:discovery', now+1200, 0, f'{len(links)} numbered links')
        except (OSError,ValueError) as error:
            self.mark('bricks:discovery',now+backoff(failures),failures+1,str(error))

    def enroll(self, now, source, host, adapter):
        with closing(sqlite3.connect(self.database)) as db:
            rows = db.execute(f"""SELECT url,number,lego_url,failures FROM {source}_schedule q WHERE due<=?
                AND NOT EXISTS(SELECT 1 FROM listing l JOIN data_source s ON s.id=l.source_id
                               WHERE l.url=q.url AND s.source_key=?)
                ORDER BY EXISTS(SELECT 1 FROM active_offers a WHERE a.set_number=q.number) DESC,due LIMIT 4""",
                (now,source)).fetchall()
        for url, number, lego_url, failures in rows:
            if self.host_due(host) > time.time():
                break
            try:
                raw, final, checked = self.capture.get(url, 4 * 1024 * 1024)
                if final != url or checked <= now-3600:
                    raise ValueError('Ozone capture is stale or points to a different listing')
                state, _, verified, proof = adapter.inspect(raw, url, number)
                if verified:
                    gtin = self.eu_proof(number, lego_url, now)
                    if proof['gtin'] != gtin:
                        raise ValueError('EAN mismatch')
                    adapter.record(self.database, raw, url, number, checked)
                    self.mark(source+':'+url, max(now+300, checked+2400), 0, state)
                    LOG.info('%s discovered %s %s', source, number, state)
                due, failures, result = now+14400, 0, state
            except (OSError, ValueError, KeyError, TypeError) as error:
                due, failures, result = now+backoff(failures), failures+1,str(error)
            with closing(sqlite3.connect(self.database)) as db, db:
                db.execute(f'UPDATE {source}_schedule SET due=?,failures=?,result=? WHERE url=?',
                           (due,failures,result[:250],url))

    def refresh_enrolled(self, now, source, host, adapter):
        with closing(sqlite3.connect(self.database)) as db:
            listings = db.execute("""SELECT l.url,l.set_number FROM listing l JOIN data_source s ON s.id=l.source_id
                                   WHERE s.source_key=? AND s.enabled=1
                                   ORDER BY coalesce((SELECT due FROM collection_state WHERE key=s.source_key||':'||l.url),0)""", (source,)).fetchall()
        processed = 0
        for url, number in listings:
            if self.host_due(host) > now:
                break
            key = source+':' + url
            due, failures = self.state(key)
            if due > now or processed >= 8:
                break
            processed += 1
            try:
                raw, final, checked = self.capture.get(url, 4 * 1024 * 1024)
                if final != url or checked <= now-3600:
                    raise ValueError('Retailer capture is stale or points to a different listing')
                state, _ = adapter.record(self.database, raw, final, number, checked)
                self.mark(key, max(now+300, checked+2400), 0, state)
                LOG.info('%s %s %s', source, number, state)
            except (OSError, ValueError, KeyError, TypeError) as error:
                self.mark(key, now+backoff(failures), failures+1, str(error))
                LOG.warning('%s %s deferred: %s', source, number, error)

    def late(self, now):
        with closing(sqlite3.connect(self.database)) as db:
            comsed_due = db.execute("""SELECT EXISTS(SELECT 1 FROM comsed_schedule
                WHERE result='verified in stock' AND due<=?)""",(now-120,)).fetchone()[0]
            other_due = db.execute("""SELECT EXISTS(SELECT 1 FROM collection_state
                WHERE (key LIKE 'ozone:https:%' OR key LIKE 'bricks:https:%')
                AND result='in_stock' AND due<=?)""",(now-120,)).fetchone()[0]
        return bool(comsed_due or other_due)

    def run_due(self, limit=12):
        now = int(time.time())
        self.refresh_enrolled(now,'ozone','www.ozone.bg',ozone_live)
        self.refresh_enrolled(now,'bricks','bricks.bg',bricks_live)
        with closing(sqlite3.connect(self.database)) as db:
            pending = db.execute("""SELECT url,number,lego_url,failures,result FROM comsed_schedule
                                    WHERE due<=? AND (result='verified in stock' OR ?=0)
                                    ORDER BY CASE result WHEN 'verified in stock' THEN 0
                                        ELSE 1 END,due,rowid LIMIT ?""", (now,self.late(now),limit)).fetchall()
        processed = 0
        scouting = 0
        for url, number, lego_url, failures, prior in pending:
            if prior != 'verified in stock':
                if scouting >= 8 or self.late(int(time.time())):
                    break
                scouting += 1
            now = int(time.time())
            if self.host_due('comsed.net') > now:
                break
            try:
                checked, due, result = self.refresh(url, number, lego_url, now)
                failures = 0
            except (OSError, ValueError, KeyError, TypeError) as error:
                checked, due, result = None, now+backoff(failures), str(error)
                failures += 1
            with closing(sqlite3.connect(self.database)) as db, db:
                db.execute('UPDATE comsed_schedule SET due=?,failures=?,last_checked=coalesce(?,last_checked),result=? WHERE url=?',
                           (due, failures, checked, result[:250], url))
            LOG.info('%s %s', number, result)
            processed += 1
        now = int(time.time())
        if not self.late(now):
            self.discover(now)
            self.discover_ozone(now)
            self.discover_bricks(now)
            self.enroll(now,'ozone','www.ozone.bg',ozone_live)
            if not self.late(int(time.time())):
                self.enroll(now,'bricks','bricks.bg',bricks_live)
        return processed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--once', action='store_true')
    parser.add_argument('--batch', type=int, default=12, choices=range(1,31), metavar='1–30')
    parser.add_argument('--database', type=Path, default=Path(os.getenv('BRICKWATCH_DB_PATH', 'var/brickwatch.sqlite3')))
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(message)s')
    args.database.parent.mkdir(parents=True, exist_ok=True)
    with args.database.with_suffix('.comsed.lock').open('a') as lock:
        try:
            acquire_worker_lock(lock)
        except BlockingIOError:
            parser.exit(1, 'COMSED worker already owns this database\n')
        worker = Worker(args.database)
        while True:
            previous = worker.capture.requests.copy()
            started = time.monotonic()
            processed = worker.run_due(args.batch)
            requests = worker.capture.requests - previous
            if requests:
                LOG.info('Cycle %.1fs, COMSED work %d, HTTP attempts by host %s',
                         time.monotonic()-started,processed,dict(requests))
            if args.once:
                return
            time.sleep(3 if processed >= min(args.batch,8) else 20)


if __name__ == '__main__':
    main()
