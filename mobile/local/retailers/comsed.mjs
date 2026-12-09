import {captures, enabled, entities, exactUrl, one, plain, priceCents, products, schema, tags, withoutComments} from './markup.mjs';

const origin = 'https://comsed.net';
const listing = /^\/lego-[^/]+?-(\d{4,7})-[^/]+\/?$/i;
const delivery = /^https:\/\/comsed\.net\/(?:доставка|%D0%B4%D0%BE%D1%81%D1%82%D0%B0%D0%B2%D0%BA%D0%B0)$/i;
const sofia = new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Sofia',year:'numeric',month:'2-digit',day:'2-digit'});
const day = millis => { const p=Object.fromEntries(sofia.formatToParts(millis).map(part=>[part.type,part.value])); return `${p.year}-${p.month}-${p.day}`; };

function promoEnd(date) {
  const midnight = Date.parse(date+'T00:00:00Z');
  if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0,10) !== date) throw Error('Invalid campaign date');
  const utcEnd = midnight+86400000;
  for (const hours of [2,3]) if (day(utcEnd-hours*3600000) !== date && day(utcEnd-hours*3600000-1) === date)
    return (utcEnd-hours*3600000)/1000;
  throw Error('Unresolved campaign end');
}

function approvedPurchase(html, until, checked) {
  const promo = captures(html,/<div class="promo-text">([\s\S]*?)<\/div>/g);
  const delivers = tags(html,'a').some(a => delivery.test(a.href));
  if (!promo.length && !until) return delivers && /<div class="date-promo">\s*<\/div>/.test(html)
    && captures(html,/<div id="product_options"[^>]*>([\s\S]*?)<\/div>/g).every(value => !value.trim());
  if (promo.length !== 1) return false;
  const message = plain(promo[0]);
  if (/^Коледен каталог "[^"]+"\. Важи в магазините и онлайн до изчерпване на наличните количества\.$/.test(message)
    && /<span class="free_sipping free-shipping">\s*Безплатна доставка до офис на куриер\s*<\/span>/.test(html)) return true;
  const campaign = /^Предложението е валидно от (\d{2})\.(\d{2}) до (\d{2})\.(\d{2})\.(\d{4})г\. или до изчерпване на наличните количества\. Отстъпката не се комбинира с други промоции, талони и карти за намаление!$/.exec(message);
  if (!campaign || !delivers) return false;
  const [,sd,sm,ed,em,year] = campaign;
  const start = (Number(year)-Number(sm+sd>em+ed))+'-'+sm+'-'+sd;
  const today = day(checked*1000);
  promoEnd(start); // Reject invalid calendar dates in the campaign.
  return until === `${year}-${em}-${ed}` && today >= start && today <= until;
}

export const comsed = {
  key:'comsed', name:'COMSED', origin, discovery:origin+'/sitemap_products.xml',
  productUrl(url) { return exactUrl(url, origin, listing)?.replace(/\/$/,'') ?? null; },
  discover(xml) {
    if (!/<urlset\b/.test(xml) || /<!DOCTYPE/i.test(xml)) throw Error('Invalid COMSED sitemap');
    const candidates = new Map();
    for (const value of captures(xml,/<loc>([^<]+)<\/loc>/g)) {
      const url = this.productUrl(entities(value.trim()));
      if (url) candidates.set(url,listing.exec(decodeURIComponent(new URL(url).pathname))[1]);
    }
    return {candidates:[...candidates]};
  },
  inspect(raw,url,number,checked) {
    const html = withoutComments(raw);
    const canon = one(tags(html,'link').filter(a => a.rel === 'canonical'))?.href;
    const product = one(products(html));
    const sku = String(product?.sku ?? '');
    const offer = Array.isArray(product?.offers) ? one(product.offers) : null;
    if (!url || this.productUrl(canon) !== url || this.productUrl(product?.url) !== url ||
      this.productUrl(offer?.url) !== url || !/^\d+$/.test(sku) || sku.replace(/^0+/,'') !== number ||
      product.productID !== sku || product.brand !== 'LEGO' || !new RegExp(`\\b${number}\\b`).test(product.name))
      throw Error('Unmatched COMSED identity');
    if (offer.priceCurrency !== 'EUR' || offer.itemCondition !== schema('NewCondition')) throw Error('Expected new EUR offer');
    const meta = tags(html,'meta');
    for (const key of ['price','priceCurrency','priceValidUntil']) {
      const fields = meta.filter(a => a.itemprop === key);
      if (Object.hasOwn(offer,key) ? one(fields)?.content !== offer[key] : fields.length !== 0)
        throw Error('Conflicting structured and visible COMSED price');
    }
    const cents = priceCents(offer.price);
    const ean = String(product.gtin8 ?? '');
    if (!/^\d{13}$/.test(ean)) throw Error('Invalid COMSED EAN');
    const until = offer.priceValidUntil;
    const validUntil = until ? Math.max(checked,Math.min(checked+3600,promoEnd(until))) : checked+3600;
    const base = {ean,checked,validUntil};
    if (offer.availability === schema('OutOfStock')) return {...base,state:'out_of_stock'};
    const stock = one([...html.matchAll(/<span\b([^>]*)>([\s\S]*?)<\/span>/g)]
      .filter(([,attr]) => /class="(?:[^"]*\s)?availability(?:\s[^"]*)?"/.test(attr)));
    const button = one(tags(html,'button').filter(a => a.id === 'button-cart'));
    if (offer.availability !== schema('InStock') || !stock || !/\bavailable\b/.test(stock[1]) ||
        plain(stock[2]).toLocaleLowerCase() !== 'в наличност' || !enabled(button) ||
        !approvedPurchase(html,until,checked) || validUntil <= checked) return {...base,state:'unknown'};
    return {...base,state:'in_stock',cents};
  },
};
