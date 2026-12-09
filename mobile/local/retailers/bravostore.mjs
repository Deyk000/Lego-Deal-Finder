import {attributes, escapePattern, exactUrl, one, priceCents, tags, withoutComments} from './markup.mjs';

export const bravoOrigin = 'https://lego.bravostore.bg';
const collectionPath = '/collections/lego-store-sofia';
export const bravoCollection = bravoOrigin + collectionPath;
const productPath = /^(?:\/collections\/lego-store-sofia)?\/products\/[a-z0-9][a-z0-9-]*\/?$/;
const offerState = new Set(['in_stock','out_of_stock','physical_only','pickup_only','preorder','unknown']);
const activeStates = new Set(['active','retiring_soon']);

export function bravoProductUrl(value) {
  const url = exactUrl(value,bravoOrigin,productPath);
  return url ? bravoOrigin + new URL(url).pathname.replace(collectionPath,'').replace(/\/$/,'') : null;
}

export function collectionPage(value) {
  try {
    const url = new URL(value,bravoCollection);
    if (url.origin !== bravoOrigin || url.username || url.password || url.hash || url.pathname !== collectionPath) return null;
    if (!url.search) return 1;
    if (!/^\?page=[1-9]\d{0,2}$/.test(url.search)) return null;
    return Number(url.searchParams.get('page'));
  } catch { return null; }
}

function productGrid(html) {
  const matches = [...html.matchAll(/<(ul|div)\b([^>]*)>/gi)].filter(match => attributes(match[2]).id === 'product-grid');
  const start = one(matches);
  if (!start) throw Error('Expected one BravoStore collection product grid');
  const body = html.slice(start.index+start[0].length);
  const tag = escapePattern(start[1]);
  const delimiters = new RegExp(`<(/?)${tag}\\b[^>]*>`,'gi');
  let depth = 1;
  for (const match of body.matchAll(delimiters)) {
    depth += match[1] ? -1 : 1;
    if (depth === 0) return body.slice(0,match.index);
  }
  throw Error('Incomplete BravoStore collection product grid');
}

// The authorized reader supplies the requested and final URLs. Collection paths
// keep sitemap archives and general search results out of this assortment.
export function discoverBravoPage(raw, url, finalUrl) {
  const page = collectionPage(url);
  if (page === null || collectionPage(finalUrl) !== page) throw Error('Unexpected BravoStore collection page');
  const html = withoutComments(raw);
  const grid = productGrid(html);
  const candidates = [...new Set(tags(grid,'a').map(a=>bravoProductUrl(a.href)).filter(Boolean))];
  if (!candidates.length) throw Error('Collection page has no recognizable product links');
  const links = [...tags(html,'link'),...tags(html,'a')];
  const nextLinks = links.filter(a => a.rel?.split(/\s+/).includes('next'));
  if (nextLinks.some(a => collectionPage(a.href) !== page+1)) throw Error('Unexpected collection next link');
  const pages = links.map(a=>collectionPage(a.href)).filter(n=>n!==null && n>page);
  if (pages.length && !pages.includes(page+1)) throw Error('Collection pagination skipped a page');
  return {candidates,next:pages.length ? bravoCollection+'?page='+(page+1) : null};
}

export function validEan(ean) {
  if (typeof ean !== 'string' || !/^\d{13}$/.test(ean)) return false;
  const sum = [...ean].slice(0,12).reduce((total,digit,i)=>total+Number(digit)*(i%2===0?1:3),0);
  return (10-(sum%10))%10 === Number(ean[12]);
}

// An approved merchant source must expose explicit, variant-specific delivery,
// price, and stock fields. Shopify's generic available flag is insufficient.
export function inspectBravoProduct(value, expected, now) {
  const url = bravoProductUrl(value?.url);
  if (url !== expected || !url || !/^\d{4,7}$/.test(value.number) || typeof value.number !== 'string' ||
    value.brand !== 'LEGO' || value.kind !== 'set' || value.condition !== 'new' || value.market !== 'BG' ||
    value.variant !== 'standard' || !validEan(value.ean) || typeof value.variantId !== 'string' || !/^\d+$/.test(value.variantId) || !offerState.has(value.stock) ||
    !Number.isSafeInteger(value.checked) || value.checked < 1 || value.checked > now || now-value.checked >= 3600)
    throw Error('Incomplete or unmatched BravoStore product evidence');
  const base = {url,set_number:value.number,gtin:value.ean,checked:value.checked,state:value.stock};
  if (value.stock !== 'in_stock') return base;
  if (value.deliveryToBulgaria !== true || value.onlineOrderable !== true || value.unconditional !== true)
    return {...base,state:'unknown'};
  if (value.currency !== 'EUR') throw Error('Expected a BravoStore EUR price');
  return {...base,price_eur_cents:priceCents(value.price),valid_until:value.checked+3600};
}

export function matchBravoObservation(observation, proof, now) {
  if (observation?.state !== 'in_stock' || !proof || proof.set_number !== observation.set_number ||
    proof.variant !== 'standard' || !activeStates.has(proof.state) || proof.gtin !== observation.gtin ||
    !Number.isSafeInteger(proof.checked) || proof.checked > now || !Number.isSafeInteger(proof.valid_until) || proof.valid_until <= now ||
    !Number.isSafeInteger(observation.valid_until) || observation.valid_until <= now) return null;
  const valid_until = Math.min(observation.valid_until,proof.valid_until);
  return {retailer:'LEGO BravoStore',url:observation.url,price_eur_cents:observation.price_eur_cents,
    checked:observation.checked,valid_until,shipping_eur_cents:null};
}

export function excludedBravoProduct(value, expected, now) {
  if (bravoProductUrl(value?.url) !== expected || !expected || value.market !== 'BG' ||
    !Number.isSafeInteger(value.checked) || value.checked<1 || value.checked>now || now-value.checked>=3600) return null;
  if (!['accessory','keychain','merchandise','book','storage','gift','non_lego'].includes(value.kind)) return null;
  return {number:null,checked:value.checked,item:null,offer:null,archive:[]};
}
