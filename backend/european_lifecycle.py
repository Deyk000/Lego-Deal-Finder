"""Corroborate a current European LEGO listing with Brickset release and identifier data."""
import argparse
import hashlib
import json
import re
import time
from datetime import datetime, timezone
from pathlib import Path

from .lifecycle import inspect, save_evidence
from .lego_registry import sync


def corroborate(official, url, catalogue, checked):
    (number, region, lifecycle, status, details), product = inspect(official, url)
    evidence = json.loads(details)
    if (region not in ('DE', 'IE') or lifecycle not in (None, 'active', 'retiring_soon') or
        status != 'E_AVAILABLE' or evidence['label'] != 'Available now' or
        evidence['canAddToBag'] is not True):
        raise ValueError('Expected an orderable official European product with no conflicting lifecycle signal')
    offer = product.get('offers', {})
    if (offer.get('availability') != 'https://schema.org/InStock' or offer.get('priceCurrency') != 'EUR'
        or offer.get('url') != url or offer.get('seller', {}).get('name') not in ('LEGO', 'LEGO®')
        or offer.get('itemCondition') != 'https://schema.org/NewCondition'):
        raise ValueError('Official European offer disagrees with product state')

    html = catalogue.decode('utf-8')
    match = re.findall(r'<link\b[^>]*rel=["\']canonical["\'][^>]*href=["\']'
                       r'(https://brickset\.com/sets/' + number + r'-1/[a-zA-Z0-9-]+)["\']', html)
    if len(match) != 1:
        raise ValueError('Expected the exact Brickset standard set')

    def field(name):
        values = re.findall(r'<dt>\s*' + re.escape(name) + r'\s*</dt>\s*<dd>(.*?)</dd>', html, re.S)
        if len(values) != 1:
            raise ValueError('Missing or ambiguous Brickset field: ' + name)
        return re.sub(r'<[^>]+>', ' ', values[0]).strip()

    sku = re.search(r'\bEU:\s*(\d+)\b', field('LEGO item numbers'))
    ean = re.search(r'\bEAN:\s*(\d{13})\b', field('Barcodes'))
    if not sku or sku[1] != str(evidence['sku']) or not ean:
        raise ValueError('European identifiers do not match')
    launch, sep, exit_date = field('Launch/exit').partition(' - ')
    if not sep or exit_date not in ('{t.b.a}', '{unknown}'):
        raise ValueError('Expected corroborated launch and no announced exit')
    # Brickset dates use an English three-letter month.
    released = datetime.strptime(launch, '%d %b %y').date()
    if released > datetime.fromtimestamp(checked, timezone.utc).date():
        raise ValueError('Launch date is still in the future')
    photograph = product.get('image', '')
    if not isinstance(photograph, str) or not re.fullmatch(
        r'https://www\.lego\.com/cdn/cs/set/assets/[^/]+/(?:blt[0-9a-f]+-)?' + number + r'_[\w.-]+',
        photograph
    ):
        photograph = None
    upc = re.search(r'\bUPC:\s*(\d{12})\b', field('Barcodes'))
    evidence.update(basis='european_release_and_official_sale', gtin=ean[1], upc=upc[1] if upc else None, release_date=str(released),
                    brickset_url=match[0], brickset_sha256=hashlib.sha256(catalogue).hexdigest(),
                    image=photograph, image_reviewed=True, catalogue_theme=field('Theme'),
                    theme=evidence.get('theme') or field('Theme'),
                    theme_source='LEGO' if evidence.get('theme') else 'Brickset', themed_pricing_reviewed=True)
    return number, region, lifecycle or 'active', status, evidence


def record(database, page, url, brickset, checked, brickset_checked):
    raw = page.read_bytes()
    result = prepare(raw, url, brickset.read_bytes(), checked, brickset_checked)
    sync([page], database)
    save_evidence(database, result)
    return result[0], result[2], result[7]


def prepare(raw, url, catalogue, checked, brickset_checked):
    if not 0 < checked <= time.time() or not 0 < brickset_checked <= time.time():
        raise ValueError('Expected original capture timestamps')
    original = min(checked, brickset_checked)
    valid_until = original + 86400
    if max(checked, brickset_checked) >= valid_until:
        raise ValueError('European evidence captures are more than a day apart')
    number, region, lifecycle, status, evidence = corroborate(raw, url, catalogue, original)
    evidence.update(official_checked=checked, brickset_checked=brickset_checked)
    # Store the paired observation when both inputs had been seen. Expiry uses the older input.
    digest = hashlib.sha256(raw + bytes.fromhex(evidence['brickset_sha256'])).hexdigest()
    return (number, 'standard', region, max(checked, brickset_checked), valid_until, url,
            digest, lifecycle, status, json.dumps(evidence, sort_keys=True))



if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('page', type=Path)
    args.add_argument('url')
    args.add_argument('brickset', type=Path)
    args.add_argument('checked', type=int)
    args.add_argument('brickset_checked', type=int)
    args.add_argument('--database', type=Path, default=Path('var/brickwatch.sqlite3'))
    options = args.parse_args()
    print(*record(options.database, options.page, options.url, options.brickset,
                  options.checked, options.brickset_checked))
