"""Discover and import COMSED observations from permitted, timestamped captures."""
import argparse
import hashlib
import json
import re
import sqlite3
import time
from contextlib import closing
from datetime import date, datetime, time as wall_time
from decimal import Decimal
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from zoneinfo import ZoneInfo

from ..database import migrate
from .ozone import ProductData


ORIGIN = 'https://comsed.net'
LISTING = re.compile(r'/lego-[^/]+?-(\d{4,7})-[^/]+', re.IGNORECASE)


def exact_url(url):
    uri = urlsplit(url)
    return (unquote(uri.path).rstrip('/') if (uri.scheme, uri.netloc) ==
            ('https', 'comsed.net') and not (uri.query or uri.fragment) else '')


class Capture(ProductData):
    def __init__(self):
        super().__init__()
        self.links = set()
        self.canonicals = []
        self.price_fields = {'price': [], 'priceCurrency': [], 'priceValidUntil': []}
        self.order_buttons = []
        self.stock_labels = []
        self.stock_text = None

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        values = dict(attrs)
        classes = set((values.get('class') or '').split())
        if tag == 'a' and values.get('href'):
            uri = urlsplit(urljoin(ORIGIN, values['href']))
            url = uri._replace(query='', fragment='').geturl()
            match = LISTING.fullmatch(exact_url(url))
            if match:
                self.links.add((match[1], ORIGIN + exact_url(url)))
        if tag == 'link' and values.get('rel') == 'canonical':
            self.canonicals.append(exact_url(values['href']))
        if tag == 'meta' and values.get('itemprop') in self.price_fields:
            self.price_fields[values['itemprop']].append(values.get('content'))
        if tag == 'span' and 'availability' in classes:
            self.available_class = 'available' in classes
            self.stock_text = []
        if tag == 'button' and values.get('id') == 'button-cart':
            self.order_buttons.append('disabled' not in values and values.get('aria-disabled') != 'true')

    def handle_data(self, data):
        super().handle_data(data)
        if self.stock_text is not None:
            self.stock_text.append(data)

    def handle_endtag(self, tag):
        super().handle_endtag(tag)
        if tag == 'span' and self.stock_text is not None:
            label = ' '.join(''.join(self.stock_text).casefold().split())
            self.stock_labels.append(self.available_class and label == 'в наличност')
            self.stock_text = None


def discover(page):
    parser = Capture()
    parser.feed(page.read_text(encoding='utf-8'))
    return sorted(parser.links)


def inspect(raw, url, number, checked):
    parser = Capture()
    parser.feed(raw.decode('utf-8'))
    path = exact_url(url)
    if parser.canonicals != [path] or not path or len(parser.products) != 1:
        raise ValueError('Expected one canonical COMSED product')
    product = parser.products[0]
    sku = str(product.get('sku', ''))
    if (not sku.isdigit() or sku.lstrip('0') != number or
        product.get('productID') != sku or exact_url(product.get('url', '')) != path or
        product.get('brand') != 'LEGO' or not re.search(r'\b' + re.escape(number) + r'\b', product['name'])):
        raise ValueError('Unmatched COMSED identity')
    offers = product.get('offers')
    if not isinstance(offers, list) or len(offers) != 1 or exact_url(offers[0].get('url', '')) != path:
        raise ValueError('Expected one exact COMSED offer')
    offer = offers[0]
    for field, values in parser.price_fields.items():
        expected = [offer[field]] if field in offer else []
        if values != expected:
            raise ValueError('Conflicting product markup and structured price evidence')
    if offer.get('priceCurrency') != 'EUR' or offer.get('itemCondition') != 'https://schema.org/NewCondition':
        raise ValueError('Expected a new product priced in EUR')
    amount = offer.get('price', '')
    if not isinstance(amount, str) or not re.fullmatch(r'\d+(?:\.\d+)?', amount):
        raise ValueError('Invalid price')
    cents = Decimal(amount) * 100
    if cents <= 0 or cents != cents.to_integral_value():
        raise ValueError('Invalid price in euro cents')
    state = 'unknown'
    visible_in_stock = parser.stock_labels == [True]
    orderable = parser.order_buttons == [True]
    if offer.get('availability') == 'https://schema.org/InStock' and visible_in_stock and orderable:
        state = 'in_stock'
    elif offer.get('availability') == 'https://schema.org/OutOfStock':
        state = 'out_of_stock'
    # The promotion day is inclusive. Never let it extend the freshness window.
    valid_until = checked + 3600
    if 'priceValidUntil' in offer:
        end = date.fromisoformat(offer['priceValidUntil']).toordinal() + 1
        boundary = datetime.combine(date.fromordinal(end), wall_time(), ZoneInfo('Europe/Sofia'))
        valid_until = max(checked, min(valid_until, int(boundary.timestamp())))
    evidence = json.dumps({
        'sha256': hashlib.sha256(raw).hexdigest(), 'sku': sku, 'gtin': product.get('gtin8'),
        'availability': offer.get('availability'), 'cart': orderable,
        'visible_in_stock': visible_in_stock, 'promotion_end': offer.get('priceValidUntil')
    }, sort_keys=True)
    return state, int(cents), valid_until, evidence


def recurring_review(raw):
    """Recognize the reviewed online promotion format and courier delivery disclosure."""
    html = raw.decode('utf-8')
    promos = re.findall(r'<div class="promo-text">(.*?)</div>', html, re.S)
    courier = re.search(r'<span class="free_sipping free-shipping">\s*'
                        r'Безплатна доставка до офис на куриер\s*</span>', html)
    # A new promotion template or delivery claim needs independent review.
    promo = ' '.join(re.sub(r'<[^>]+>', '', promos[0]).split()) if len(promos) == 1 else ''
    if not promos and 'itemprop="priceValidUntil"' not in html:
        # A normal new EUR offer has no promotion and links to COMSED's published Bulgarian delivery terms.
        # The exact product still has to pass the cart, structured stock and price checks in inspect().
        clean = re.sub(r'<!--.*?-->', '', html, flags=re.S)
        no_promo = re.search(r'<div class="date-promo">\s*</div>', clean)
        options = re.findall(r'<div id="product_options"[^>]*>(.*?)</div>', clean, re.S)
        simple_item = not any(option.strip() for option in options)
        delivery = re.search(r'<a href="https://comsed\.net/(?:доставка|%D0%B4%D0%BE%D1%81%D1%82%D0%B0%D0%B2%D0%BA%D0%B0)"', html)
        return bool(no_promo and simple_item and delivery)
    if courier and re.fullmatch(r'Коледен каталог "[^"]+"\. '
            r'Важи в магазините и онлайн до изчерпване на наличните количества\.', promo):
        return True
    # The published campaign sets an automatic price. It excludes stacking coupons,
    # but does not require one. A cart control and the ordinary delivery terms still apply.
    campaign = re.fullmatch(r'Предложението е валидно от (\d{2})\.(\d{2}) до (\d{2})\.(\d{2})\.(\d{4})г\. '
        r'или до изчерпване на наличните количества\. Отстъпката не се комбинира с други промоции, талони и карти за намаление!', promo)
    if not campaign or not re.search(r'<a href="https://comsed\.net/(?:доставка|%D0%B4%D0%BE%D1%81%D1%82%D0%B0%D0%B2%D0%BA%D0%B0)"', html):
        return False
    start_day,start_month,end_day,end_month,end_year = map(int,campaign.groups())
    end = date(end_year,end_month,end_day)
    start = date(end_year - int((start_month,start_day)>(end_month,end_day)),start_month,start_day)
    return (start <= datetime.now(ZoneInfo('Europe/Sofia')).date() <= end and
            f'itemprop="priceValidUntil" content="{end.isoformat()}"' in html)



def record_bytes(database, raw, url, number, checked, *, reviewed=False):
    if not 0 < checked <= time.time():
        raise ValueError('Expected the original capture timestamp')
    state, cents, valid_until, evidence = inspect(raw, url, number, checked)
    return save_observation(database, url, number, checked, state, cents, valid_until, evidence, reviewed)


def save_observation(database, url, number, checked, state, cents, valid_until, evidence, reviewed):
    url = ORIGIN + exact_url(url)
    migrate(database)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('PRAGMA foreign_keys=ON')
        db.execute("INSERT INTO data_source(source_key) VALUES('comsed') ON CONFLICT DO NOTHING")
        source = db.execute("SELECT id FROM data_source WHERE source_key='comsed'").fetchone()[0]
        db.execute("""INSERT INTO listing(source_id,retailer,url,set_number,variant)
                      VALUES (?,'COMSED',?,?,'standard') ON CONFLICT(source_id,url) DO NOTHING""",
                   (source, url, number))
        listing = db.execute('SELECT id,set_number,variant FROM listing WHERE source_id=? AND url=?',
                             (source,url)).fetchone()
        if listing[1:] != (number, 'standard'):
            raise ValueError('Listing identity changed')
        # A reviewed capture additionally confirms Bulgarian online delivery and ordinary price terms.
        row = (listing[0], checked, valid_until, state, int(reviewed), int(reviewed), cents, None, evidence)
        db.execute('INSERT INTO offer_observation VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', row)
        saved = db.execute('SELECT * FROM offer_observation WHERE listing_id=? AND checked=?',
                           row[:2]).fetchone()
        if saved != row:
            raise ValueError('Conflicting replay')
    return state, cents, valid_until


def record(database, page, url, number, checked, *, reviewed=False):
    return record_bytes(database, page.read_bytes(), url, number, checked, reviewed=reviewed)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('page', type=Path)
    args.add_argument('--url')
    args.add_argument('--number')
    args.add_argument('--checked', type=int)
    args.add_argument('--database', type=Path, default=Path('var/brickwatch.sqlite3'))
    args.add_argument('--reviewed', action='store_true',
                      help='Confirm the capture was reviewed for online delivery and unconditional pricing')
    options = args.parse_args()
    if options.url is None and options.number is None and options.checked is None and not options.reviewed:
        print(json.dumps(discover(options.page), ensure_ascii=False))
    elif options.url and options.number and options.checked:
        print(*record(options.database, options.page, options.url, options.number, options.checked,
                      reviewed=options.reviewed))
    else:
        args.error('--url, --number and --checked are all required for an observation')
