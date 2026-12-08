"""Exact LEGO offers from Bricks.bg's public PrestaShop product pages."""
import hashlib
import json
import re
from decimal import Decimal
from html import unescape

from .observations import save


def discovery_sections(raw):
    paths = re.findall(r'href="(/\d+-[a-z][a-z0-9-]+)"', raw.decode('utf-8'))
    return sorted({'https://bricks.bg'+path for path in paths if
                   not any(word in path for word in ('godini','vazrast','nachalo'))})



def discover(raw):
    links = set()
    for url in re.findall(r'href="(https://bricks\.bg/[\w-]+/[\w-]+\.html)"',raw.decode('utf-8')):
        slug = url.rsplit('/',1)[1]
        numbers = re.findall(r'(?:^|(?<=-))(\d{4,7})(?=-|\.html)',slug.split('-',1)[-1])
        if 'lego' in slug and len(numbers)==1:
            links.add((numbers[0],url))
    return sorted(links)


def inspect(raw, url, number):
    html=raw.decode('utf-8')
    if not re.fullmatch(r'https://bricks\.bg/[\w-]+/[\w-]+\.html',url):
        raise ValueError('Expected Bricks.bg product URL')
    canon=re.findall(r'<link rel="canonical" href="([^"]+)"',html)
    payloads=re.findall(r'id="product-details"\s+data-product="([^"]+)"',html)
    if set(canon) != {url} or len(payloads)!=1:
        raise ValueError('Expected exact Bricks.bg canonical product')
    product=json.loads(unescape(payloads[0]))
    eans=re.findall(r'<strong>Баркод \(EAN\):</strong>\s*(\d{13})\s*</li>',html)
    refs=re.findall(r'<strong>Номер на комплекта:</strong>\s*(\d+)\s*</li>',html)
    if product.get('reference')!=number or refs!=[number] or len(eans)!=1 or product.get('condition')!='new':
        raise ValueError('Bricks.bg identifiers or new condition unresolved')
    evidence={'gtin':eans[0],'sha256':hashlib.sha256(raw).hexdigest(),
              'retailer_quantity':product.get('quantity')}
    if product.get('quantity')==0:
        return 'out_of_stock',None,False,evidence
    form=re.findall(r'<form action="https://bricks\.bg/kolichka" method="post" id="add-to-cart-or-refresh">(.*?)</form>',html,re.S)
    cart=re.findall(r'<button\b[^>]*data-button-action="add-to-cart"[^>]*>',form[0]) if len(form)==1 else []
    badge=re.findall(r'<span id="product-availability"[^>]*>(.*?)</span>',html,re.S)
    if (type(product.get('quantity')) is not int or product['quantity']<1 or product.get('available_for_order')!='1'
        or product.get('available_date')!='0000-00-00' or len(cart)!=1 or 'disabled' in cart[0]
        or 'href="https://bricks.bg/content/1-delivery"' not in html
        or len(badge)!=1 or not any(marker in badge[0] for marker in ('product-available','product-last-items'))):
        return 'unknown',None,False,evidence
    displayed=re.fullmatch(r'([\d.,\s]+)\s*€',product.get('price',''))
    if not displayed or product.get('show_price')!='1':
        raise ValueError('Expected visible EUR price')
    visible=Decimal(''.join(displayed[1].split()).replace(',','.'))
    amount=Decimal(str(product.get('price_amount',0)))
    cents=amount*100
    if visible!=amount or not cents.is_finite() or cents<=0 or cents!=cents.to_integral_value():
        raise ValueError('Bricks.bg price evidence disagrees')
    return 'in_stock',int(cents),True,evidence


def record(database,raw,url,number,checked):
    return save(database,url,number,checked,'bricks','Bricks.bg',inspect(raw,url,number))
