"""Match candidate links in captured COMSED and official European collection pages."""
import argparse
import json
from pathlib import Path

from .discovery import discover as official_links
from .retailers.comsed import discover as retailer_links


def match(retail_page, official_page, collection_url):
    official = {url.rsplit('-', 1)[1]: url for url in official_links(official_page, collection_url)}
    return [
        {'number': number, 'comsed': listing, 'lego': official[number],
         'brickset': f'https://brickset.com/sets/{number}-1'}
        for number, listing in retailer_links(retail_page) if number in official
    ]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('retail_page', type=Path)
    parser.add_argument('official_page', type=Path)
    parser.add_argument('collection_url')
    args = parser.parse_args()
    print(json.dumps(match(args.retail_page, args.official_page, args.collection_url),
                     ensure_ascii=False, indent=2))
