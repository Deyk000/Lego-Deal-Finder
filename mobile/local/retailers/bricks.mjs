import {captures, enabled, exactUrl, one, priceCents, tags, withoutComments} from './markup.mjs';

const origin = 'https://bricks.bg';
const listing = /^\/[\w-]+\/[\w-]+\.html$/;

export const bricks = {
  key:'bricks', name:'Bricks.bg', origin, discovery:origin+'/',
  productUrl:url => exactUrl(url,origin,listing),
  discover(raw,target=this.discovery,state={}) {
    const candidates = new Map(), sections = new Set();
    for (const {href} of tags(withoutComments(raw),'a')) {
      const url = this.productUrl(href);
      if (url) {
        const slug = url.split('/').pop();
        const number = one(captures(slug.slice(slug.indexOf('-')+1),/(?:^|(?<=-))(\d{4,7})(?=-|\.html)/g));
        if (number && slug.includes('lego')) candidates.set(url,number);
      } else if (/^\/\d+-[a-z][a-z0-9-]+$/.test(href) && !/godini|vazrast|nachalo/.test(href)) {
        sections.add(origin+href);
      }
    }
    const remaining=target===this.discovery?[...sections].sort():(state.sections??[]);
    const [next,...rest]=remaining;
    return {candidates:[...candidates],sections:rest,next:next??null};
  },
  inspect(raw,url,number,checked) {
    const html = withoutComments(raw);
    const canonical = new Set(tags(html,'link').filter(a => a.rel === 'canonical').map(a => a.href));
    const payload = one(tags(html,'div').filter(a => a.id === 'product-details').map(a => a['data-product']));
    if (this.productUrl(url) !== url || canonical.size !== 1 || !canonical.has(url) || !payload)
      throw Error('Unmatched Bricks.bg canonical listing');
    const product = JSON.parse(payload);
    const ean = one(captures(html,/<strong>Баркод \(EAN\):<\/strong>\s*(\d{13})\s*<\/li>/g));
    const reference = one(captures(html,/<strong>Номер на комплекта:<\/strong>\s*(\d+)\s*<\/li>/g));
    if (product.reference !== number || reference !== number || !ean || product.condition !== 'new')
      throw Error('Unmatched Bricks.bg identity or condition');
    const base = {ean,checked,validUntil:checked+3600};
    if (product.quantity === 0) return {...base,state:'out_of_stock'};
    const form = one(captures(html,/<form action="https:\/\/bricks\.bg\/kolichka" method="post" id="add-to-cart-or-refresh">([\s\S]*?)<\/form>/g));
    const button = form && one(tags(form,'button').filter(a => a['data-button-action'] === 'add-to-cart'));
    const badge = one(captures(html,/<span id="product-availability"[^>]*>([\s\S]*?)<\/span>/g));
    if (!Number.isInteger(product.quantity) || product.quantity<1 || product.available_for_order !== '1' ||
      product.available_date !== '0000-00-00' || !enabled(button) || !/product-available|product-last-items/.test(badge) ||
      !tags(html,'a').some(a => a.href === origin+'/content/1-delivery')) return {...base,state:'unknown'};
    const visible = /^([\d.,\s]+)\s*€$/.exec(product.price)?.[1];
    if (!visible || product.show_price !== '1') throw Error('Missing Bricks.bg visible EUR price');
    return {...base,state:'in_stock',cents:priceCents(product.price_amount,visible)};
  },
};
