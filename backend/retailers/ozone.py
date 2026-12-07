"""Inspect a supplied Ozone product response. No crawling or production writes."""
import argparse
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


class ProductData(HTMLParser):
    def __init__(self):
        super().__init__()
        self.buffer = None
        self.products = []

    def handle_starttag(self, tag, attrs):
        if tag == 'script' and dict(attrs).get('type') == 'application/ld+json':
            self.buffer = []

    def handle_data(self, data):
        if self.buffer is not None:
            self.buffer.append(data)

    def handle_endtag(self, tag):
        if tag == 'script' and self.buffer is not None:
            value = json.loads(''.join(self.buffer))
            nodes = value if isinstance(value, list) else [value]
            self.products.extend(node for node in nodes if isinstance(node, dict) and node.get('@type') == 'Product')
            self.buffer = None


def inspect_offer(html, listing_url, set_number):
    parser = ProductData()
    parser.feed(html)
    matches = []
    for product in parser.products:
        offer = product.get('offers')
        if not isinstance(offer, dict) or offer.get('url') != listing_url:
            continue
        if urlsplit(listing_url).hostname != 'www.ozone.bg' or not product.get('name', '').endswith(f'({set_number})'):
            continue
        matches.append({key: offer.get(key) for key in ('price', 'priceCurrency', 'availability', 'itemCondition')})
    if len(matches) != 1:
        raise ValueError('Expected one exact Ozone product and listing')
    return matches[0]


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('file', type=Path)
    args.add_argument('url')
    args.add_argument('set_number')
    parsed = args.parse_args()
    print(json.dumps(inspect_offer(parsed.file.read_text(), parsed.url, parsed.set_number)))
