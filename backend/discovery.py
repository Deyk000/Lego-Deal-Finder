"""List distinct official product candidates in permitted regional LEGO collection captures."""
import argparse
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit


class ProductLinks(HTMLParser):
    def __init__(self, source):
        super().__init__()
        uri = urlsplit(source)
        base = re.fullmatch(r'/([a-z]{2}-[a-z]{2})/(?:categories|themes)/[a-z0-9-]+/?', uri.path)
        if uri.scheme != 'https' or uri.netloc != 'www.lego.com' or not base:
            raise ValueError('Expected final official regional collection URL')
        self.source = source
        self.pattern = re.compile('/' + base[1] + r'/product/[a-z0-9-]+-[0-9]{4,7}/?')
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        if tag != 'a':
            return
        href = dict(attrs).get('href')
        if not href:
            return
        uri = urlsplit(urljoin(self.source, href))
        if uri.scheme == 'https' and uri.netloc == 'www.lego.com' and self.pattern.fullmatch(uri.path):
            self.urls.add(urlunsplit((uri.scheme, uri.netloc, uri.path.rstrip('/'), '', '')))


def discover(page, source):
    links = ProductLinks(source)
    links.feed(page.read_text(encoding='utf-8'))
    links.close()
    return sorted(links.urls)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('page', type=Path)
    args.add_argument('final_url')
    options = args.parse_args()
    for url in discover(options.page, options.final_url):
        print(url)
