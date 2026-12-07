"""Private, personal-use review importer. Input is a discovered official product URL."""
import argparse
import hashlib
import html
import json
import re
import subprocess
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'mobile/review/shop/private-assets'


def fetch(url):
    return subprocess.check_output(['curl', '--fail', '--location', '--silent', '--show-error',
                                    '--retry', '2', '--max-time', '30', url])


def discover(page, set_id):
    primary = html.unescape(re.search(r'<meta property="og:image" content="([^"]+)', page)[1]).split('?')[0]
    urls = list(dict.fromkeys(re.findall(
        rf'https://www\.lego\.com/cdn/[^ ?"<\\]+?/[^ ?"<\\/]*{set_id}[^ ?"<\\/]*?\.(?:png|jpg)', page, re.I)))
    def match(pattern):
        return next((url for url in urls if re.search(pattern,url.split('/')[-1],re.I)),None)
    return dict(model=primary,box=match(r'_box5|_boxprod|_alt1\.'),
                angle=match(r'_WEB_SEC01|_Left_01|_alt2\.'), lifestyle=match(r'_Lifestyle_Envr|_Lifestyle_Cons|_alt7\.jpg|_alt8\.jpg'))


def import_product(source, page=None):
    if urlsplit(source).hostname != 'www.lego.com':
        raise ValueError('Expected official LEGO product URL')
    set_id = re.search(r'-(\d{5})/?$',source)[1]
    page = page or fetch(source).decode()
    roles = discover(page,set_id)
    ASSETS.mkdir(parents=True,exist_ok=True)
    records = []
    for role,url in roles.items():
        if not url: continue
        if urlsplit(url).hostname != 'www.lego.com' or set_id not in url.split('/')[-1]:
            raise ValueError('Image identity mismatch')
        path = ASSETS / f'{set_id}-{role}.jpg'
        if not path.exists():
            source_image = Image.open(BytesIO(fetch(url+'?width=1400&format=jpg&quality=90&fit=bounds')))
            image = source_image.convert('RGBA')
            background = Image.new('RGB',image.size,'white')
            background.paste(image,mask=image.getchannel('A'))
            background.thumbnail((1400,1400))
            background.save(path,quality=89,optimize=True)
        records.append(dict(role=role,source=url,file=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
    return records


if __name__ == '__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('official_product_url')
    print(json.dumps(import_product(args.parse_args().official_product_url),indent=2))
