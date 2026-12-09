import {captures, enabled, exactUrl, one, priceCents, products, schema, tags, unique, withoutComments} from './markup.mjs';

const origin = 'https://www.ozone.bg';
const listing = /^\/product\/[a-z\d-]+\/$/;
const brand = origin + '/brand-lego/';

export const ozone = {
  key:'ozone', name:'Ozone.bg', origin, discovery:brand,
  productUrl:url => exactUrl(url,origin,listing),
  discover(html, target=brand) {
    const page=Number(new URL(target).searchParams.get('p')||1);
    const candidates = new Map();
    const pages = [page];
    for (const {href} of tags(withoutComments(html),'a')) {
      const url = this.productUrl(href);
      const match = url && /\/product\/[a-z\d-]*lego[a-z\d-]*-(\d{4,7})\/$/.exec(url);
      if (match) candidates.set(url,match[1]);
      const n = new RegExp('^'+brand.replaceAll('.','\\.')+'\\?p=(\\d+)$').exec(href);
      if (n) pages.push(Number(n[1]));
    }
    return {candidates:[...candidates],next:page < Math.min(100,Math.max(...pages)) ? brand+'?p='+(page+1) : null};
  },
  inspect(raw,url,number,checked) {
    const html = withoutComments(raw);
    if (this.productUrl(url) !== url) throw Error('Unexpected Ozone URL');
    const row = one(products(html).filter(p => String(p.mpn) === number && p.name?.endsWith(`(${number})`)
      && p.brand?.name === 'LEGO' && p.offers?.url === url));
    const offer = row?.offers;
    if (offer?.seller?.name !== 'Ozone.bg' || offer.priceCurrency !== 'EUR' || offer.itemCondition !== schema('NewCondition'))
      throw Error('Unmatched Ozone product, seller or currency');
    const ean = unique([
      ...tags(html,'div').concat(tags(html,'span')).filter(a => a['data-flix-mpn'] === number).map(a => a['data-flix-ean']).filter(Boolean),
      ...captures(html,new RegExp(`<th>\\s*Каталожен номер\\s*</th>\\s*<td>${number}</td>\\s*</tr>\\s*<tr>\\s*<th>\\s*Баркод\\s*</th>\\s*<td>(\\d{13})</td>`,'g')),
      ...captures(html,new RegExp(`data-flix-ean="(\\d{13})"\\s+data-flix-mpn="${number}"`,'g')),
    ]);
    if (!/^\d{13}$/.test(ean)) throw Error('Missing or ambiguous Ozone EAN');
    const base = {ean,checked,validUntil:checked+3600};
    if (offer.availability === schema('OutOfStock')) return {...base,state:'out_of_stock'};
    const stock = one(captures(html,/<p class="availability in-stock[^"]*" id="availability-holder">([\s\S]*?)<\/p>/g));
    const action = one(tags(html,'a').filter(a => /^button checkout-color add-to-cart product_cart_\d+$/.test(a.class)
      && a.href === 'javascript:;' && a.onclick === 'productAddToCartForm.submit(this)'));
    const delivery = one(captures(html,/<p class="type-of-delivery address-delivery">\s*<span class="delivery-type">Доставка<\/span>\s*<span class="delivery-dates">([^\n]*?\d{2}\.\d{2}\.\d{4})/g));
    if (offer.availability !== schema('InStock') || !stock?.includes('На склад') || !enabled(action) || !delivery)
      return {...base,state:'unknown'};
    const cart = action.class.match(/\d+$/)[0];
    const expression = new RegExp(`<span class="price" id="product-price-${cart}">\\s*([\\d.,\\s]+)(?:<span class="precision">([\\d,.]+)</span>)?\\s*(?:&nbsp;|\\s)*€`,'g');
    const visible = one([...html.matchAll(expression)].map(([,whole,fraction='']) => whole+fraction));
    return {...base,state:'in_stock',cents:priceCents(offer.price,visible)};
  },
};
