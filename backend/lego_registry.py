"""Synchronize identity from operator-supplied, unmodified official LEGO product pages."""
import argparse
import json
import re
import sqlite3
from contextlib import closing
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

from .database import migrate


class OfficialPage(HTMLParser):
    def __init__(self, *, include_page_state=False):
        super().__init__()
        self.include_page_state = include_page_state
        self.documents = []
        self.buffer = None
        self.page_state = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        state_script = self.include_page_state and attrs.get('id') == '__NEXT_DATA__'
        if tag == 'script' and (attrs.get('type') == 'application/ld+json' or state_script):
            self.is_state = state_script
            self.buffer = []

    def handle_data(self, data):
        if self.buffer is not None:
            self.buffer.append(data)

    def handle_endtag(self, tag):
        if tag == 'script' and self.buffer is not None:
            obj = json.loads(''.join(self.buffer))
            if self.is_state:
                self.page_state = obj
            else:
                self.documents.extend(obj if isinstance(obj, list) else [obj])
            self.buffer = None


def official_product(parser):
    products = [doc for doc in parser.documents if doc.get('@type') == 'Product']
    if len(products) != 1:
        raise ValueError('Expected one official product')
    product = products[0]
    number = str(product.get('productId', ''))
    url = product.get('@id', '')
    uri = urlsplit(url)
    if (uri.scheme != 'https' or uri.hostname != 'www.lego.com' or
            not re.fullmatch(r'\d{4,7}', number) or not uri.path.endswith('-'+number) or
            product.get('brand', {}).get('name') not in ('LEGO®', 'LEGO')):
        raise ValueError('Unmatched official identity')
    return product


def identity(path):
    return identity_bytes(path.read_bytes())


def identity_bytes(raw):
    parser = OfficialPage()
    parser.feed(raw.decode('utf-8'))
    product = official_product(parser)
    number, url = str(product['productId']), product['@id']
    return number, product['name'], url


def sync(paths, database):
    return save_identities([identity(p) for p in paths], database)


def save_identities(records, database):
    migrate(database)
    with closing(sqlite3.connect(database)) as db, db:
        db.executemany("""
            INSERT INTO lego_set(set_number,variant,name,identity_url,lifecycle,lifecycle_url,
                                 lifecycle_checked,lifecycle_valid_until)
            VALUES (?,'standard',?,?,'unknown','',0,0)
            ON CONFLICT(set_number,variant) DO UPDATE SET
                name=excluded.name,identity_url=excluded.identity_url
        """, records)
    return len(records)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--database', type=Path, default=Path('var/brickwatch.sqlite3'))
    args.add_argument('pages', type=Path, nargs='+')
    options = args.parse_args()
    print(f'Processed {sync(options.pages, options.database)} official product pages')
