"""Verify direct Ozone purchase evidence for an exact, matched set."""
import argparse
import hashlib
import json
import re
import sqlite3
import time
from contextlib import closing
from decimal import Decimal
from html import unescape
from pathlib import Path

from ..database import migrate
from .ozone import ProductData


BRAND = 'https://www.ozone.bg/brand-lego/'


def discover(raw):
    html = raw.decode('utf-8')
    links = set()
    for url, number in re.findall(
        r'href="(https://www\.ozone\.bg/product/[a-z0-9-]*lego[a-z0-9-]*-(\d{4,7})/)"', html
    ):
        links.add((number,url))
    pages = [int(n) for n in re.findall(r'href="' + re.escape(BRAND) + r'\?p=(\d+)"', html)]
    return sorted(links), min(100, max(pages, default=1))


def inspect(raw, url, number):
    html = re.sub(r'<!--.*?-->', '', raw.decode('utf-8'), flags=re.S)
    if not re.fullmatch(r'https://www\.ozone\.bg/product/[a-z\d-]+/', url):
        raise ValueError('Expected an Ozone product URL')
    parser = ProductData()
    parser.feed(html)
    matches = [
        p for p in parser.products if str(p.get('mpn')) == number
        and p.get('name', '').endswith(f'({number})') and p.get('brand', {}).get('name') == 'LEGO'
        and isinstance(p.get('offers'), dict) and p['offers'].get('url') == url
    ]
    if len(matches) != 1:
        raise ValueError('Expected one exact Ozone listing and LEGO manufacturer number')
    product = matches[0]
    offer = product['offers']
    if (offer.get('seller', {}).get('name') != 'Ozone.bg' or offer.get('priceCurrency') != 'EUR'
        or offer.get('itemCondition') != 'https://schema.org/NewCondition'):
        raise ValueError('Unsupported seller, currency or condition')
    eans = set(re.findall(r'data-flix-ean="(\d{13})"\s+data-flix-mpn="' + number + r'"', html))
    eans.update(re.findall(r'<th>\s*Каталожен номер\s*</th>\s*<td>' + number +
                           r'</td>\s*</tr>\s*<tr>\s*<th>\s*Баркод\s*</th>\s*<td>(\d{13})</td>', html))
    if len(eans) != 1:
        raise ValueError('Missing or ambiguous Ozone EAN')
    evidence = {'gtin': eans.pop(), 'sha256': hashlib.sha256(raw).hexdigest(),
                'availability': offer.get('availability')}
    if offer.get('availability') == 'https://schema.org/OutOfStock':
        return 'out_of_stock', None, False, evidence

    stock = re.findall(r'<p class="availability in-stock[^"]*" id="availability-holder">(.*?)</p>', html, re.S)
    action = re.findall(r'<a class="button checkout-color add-to-cart product_cart_(\d+)"\s+'
                        r'href="javascript:;"\s+onclick="productAddToCartForm\.submit\(this\)"[^>]*>', html)
    delivery = re.findall(r'<p class="type-of-delivery address-delivery">\s*<span class="delivery-type">'
                          r'Доставка</span>\s*<span class="delivery-dates">([^\n]*?\d{2}\.\d{2}\.\d{4})', html)
    if not (offer.get('availability') == 'https://schema.org/InStock' and len(stock) == 1
            and 'На склад' in stock[0] and len(action) == 1 and len(delivery) == 1):
        return 'unknown', None, False, evidence

    price = str(offer.get('price', ''))
    markup = re.findall(r'<span class="price" id="product-price-' + action[0] +
                        r'">\s*([\d.,\s]+)(?:<span class="precision">([\d,.]+)</span>)?\s*(?:&nbsp;|\s)*€', html)
    if len(markup) != 1 or not re.fullmatch(r'\d+(?:\.\d+)?', price):
        raise ValueError('Missing or invalid Ozone product price')
    visible = ''.join(unescape(''.join(markup[0])).split()).replace(',', '.')
    cents = Decimal(price) * 100
    if Decimal(visible) * 100 != cents or cents <= 0 or cents != cents.to_integral_value():
        raise ValueError('Product price disagrees with visible price')
    return 'in_stock', int(cents), True, evidence


def record(database, raw, url, number, checked):
    if not 0 < checked <= time.time():
        raise ValueError('Expected the original capture time')
    state, cents, verified, evidence = inspect(raw, url, number)
    migrate(database)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('PRAGMA foreign_keys=ON')
        db.execute("INSERT INTO data_source(source_key) VALUES('ozone') ON CONFLICT DO NOTHING")
        source = db.execute("SELECT id FROM data_source WHERE source_key='ozone'").fetchone()[0]
        db.execute("""INSERT INTO listing(source_id,retailer,url,set_number,variant)
                      VALUES (?,'Ozone.bg',?,?,'standard') ON CONFLICT(source_id,url) DO NOTHING""",
                   (source, url, number))
        listing = db.execute('SELECT id,set_number,variant FROM listing WHERE source_id=? AND url=?', (source,url)).fetchone()
        if listing[1:] != (number, 'standard'):
            raise ValueError('Ozone listing identity changed')
        row = (listing[0], checked, checked+3600, state, int(verified), int(verified), cents, None,
               json.dumps(evidence, sort_keys=True))
        db.execute('INSERT INTO offer_observation VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', row)
        if db.execute('SELECT * FROM offer_observation WHERE listing_id=? AND checked=?', row[:2]).fetchone() != row:
            raise ValueError('Conflicting Ozone observation replay')
    return state, cents


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('page', type=Path)
    args.add_argument('url')
    args.add_argument('number')
    args.add_argument('checked', type=int)
    args.add_argument('--database', type=Path, default=Path('var/brickwatch.sqlite3'))
    options = args.parse_args()
    print(*record(options.database, options.page.read_bytes(), options.url, options.number, options.checked))
