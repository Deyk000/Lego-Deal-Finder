"""Import a permitted capture of an official regional LEGO product page."""
import argparse
import hashlib
import json
import re
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit

from .database import migrate
from .lego_registry import OfficialPage, official_product


def extract(raw, final_url):
    return inspect(raw, final_url)[0]


def inspect(raw, final_url):
    parser = OfficialPage(include_page_state=True)
    parser.feed(raw.decode('utf-8'))
    product = official_product(parser)
    number = str(product['productId'])
    uri = urlsplit(final_url)
    match = re.fullmatch(r'/([a-z]{2}-[a-z]{2})/product/[a-z0-9-]+-' + number, uri.path)
    if not match or product['@id'] != final_url or uri.netloc != 'www.lego.com':
        raise ValueError('Final regional URL must match canonical product')
    props = (parser.page_state or {}).get('props', {}).get('pageProps', {})
    locale = match[1]
    if props.get('initProps', {}).get('locale', '').lower() != locale:
        raise ValueError('Page locale differs from canonical region')
    cache = props.get('__APOLLO_STATE__', {})
    matches = [v for k, v in cache.items() if k.startswith('SingleVariantProduct:')
               and str(v.get('productCode')) == number and v.get('pdpPath') == uri.path]
    sku = product.get('sku')
    if len(matches) != 1 or not sku or matches[0].get('variant', {}).get('__ref') != f'ProductVariant:{sku}':
        raise ValueError('Expected exact single variant and matching SKU')
    variant = cache.get(f'ProductVariant:{sku}', {})
    if str(variant.get('sku')) != str(sku):
        raise ValueError('Variant SKU mismatch')
    attrs = variant['attributes']
    label = attrs['availabilityText']
    code = attrs['availabilityStatus']
    flags = attrs.get('featuredFlags', [])
    # Only product-scoped English labels currently have reviewed semantics.
    lifecycle = 'unknown'
    if locale.startswith('en-'):
        retiring = any(isinstance(flag, dict) and flag.get('label', '').casefold() == 'retiring soon'
                       for flag in flags)
        new_release = any(isinstance(flag, dict) and flag.get('key') == 'new' for flag in flags)
        if code == 'R_RETIRED' or label == 'Retired Product':
            lifecycle = 'retired' if (code, label) == ('R_RETIRED', 'Retired Product') else 'unknown'
            if retiring or attrs.get('canAddToBag') is True:
                lifecycle = 'unknown'
        elif label.casefold() == 'coming soon':
            lifecycle = 'unknown' if retiring or attrs.get('canAddToBag') else 'upcoming'
        elif retiring or label.casefold() == 'retiring soon':
            lifecycle = 'retiring_soon'
        elif new_release and label == 'Available now' and attrs.get('canAddToBag') is True and code == 'E_AVAILABLE':
            lifecycle = 'active'
        elif code in ('G_BACKORDER', 'F_BACKORDER_FOR_DATE') or label in (
                'Temporarily out of stock', 'Available now', 'Sold out'):
            lifecycle = None  # Store availability alone supplies no lifecycle assertion.
    category = matches[0].get('brandCategory') or {}
    theme = category.get('name') if re.fullmatch(r'/' + locale + r'/themes/[a-z0-9-]+',
                                                  category.get('url') or '') else None
    list_price = variant.get('listPrice') or {}
    cents = list_price.get('centAmount')
    structured_offer = product.get('offers') or {}
    same_currency = ((variant.get('price') or {}).get('currencyCode') == 'EUR'
                     and isinstance(structured_offer,dict) and structured_offer.get('priceCurrency') == 'EUR')
    list_price_eur_cents = cents if (list_price.get('currencyCode', 'EUR') == 'EUR' and same_currency
                                    and type(cents) is int and cents>0 and locale in ('en-de','en-ie')) else None
    result = number, locale[-2:].upper(), lifecycle, code, json.dumps(
        dict(sku=sku, label=label, flags=flags, canAddToBag=attrs.get('canAddToBag'), theme=theme, list_price_eur_cents=list_price_eur_cents), sort_keys=True)
    return result, product


def record(database, page, final_url, checked, valid_until):
    if not 0 < checked <= time.time() or not checked < valid_until <= checked + 86400:
        raise ValueError('Expected original capture time and expiry within 24 hours')
    raw = page.read_bytes()
    number, region, lifecycle, status, evidence = extract(raw, final_url)
    row = (number, 'standard', region, checked, valid_until, final_url,
           hashlib.sha256(raw).hexdigest(), lifecycle, status, evidence)
    save_evidence(database, row)
    return region, lifecycle or 'unknown', status


def save_evidence(database, row):
    migrate(database)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('PRAGMA foreign_keys=ON')
        db.execute('''INSERT INTO lifecycle_evidence VALUES (?,?,?,?,?,?,?,?,?,?)
                      ON CONFLICT(set_number,variant,region,checked,digest) DO NOTHING''', row)
        saved = db.execute('''SELECT valid_until FROM lifecycle_evidence WHERE set_number=?
            AND variant=? AND region=? AND checked=? AND digest=?''', (*row[:4], row[6])).fetchone()
        if saved != (row[4],):
            raise ValueError('Replay cannot change capture expiry')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('page', type=Path)
    args.add_argument('final_url')
    args.add_argument('checked', type=int)
    args.add_argument('valid_until', type=int)
    args.add_argument('--database', type=Path, default=Path('var/brickwatch.sqlite3'))
    options = args.parse_args()
    print(*record(options.database, options.page, options.final_url, options.checked, options.valid_until))
