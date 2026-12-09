import {captures, exactUrl, one, plain, products, schema, tags, withoutComments} from './markup.mjs';
import {validEan} from './bravostore.mjs';

const origin = 'https://www.lego.com';
const legoPath = /^\/en-(de|ie)\/product\/[a-z\d-]+-\d{4,7}$/;
const bricksetOrigin = 'https://brickset.com';
const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const officialImage = /^\/cdn\/cs\/set\/assets\/[^/]+\/(?:blt[\da-f]+-)?(\d{4,7})_[\w.-]+$/;

function releaseDate(value) {
  const match = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{2}) - \{(?:t\.b\.a|unknown)\}$/.exec(value);
  if (!match || !months.includes(match[2])) throw Error('Expected release date and no announced exit');
  const [,day,month,year] = match;
  const date = `20${year}-${String(months.indexOf(month)+1).padStart(2,'0')}-${day.padStart(2,'0')}`;
  if (new Date(date+'T00:00:00Z').toISOString().slice(0,10) !== date) throw Error('Invalid release date');
  return date;
}

// A fresh official regional product plus the exact Brickset EU SKU and EAN is
// required, following the Python european_lifecycle rules.
export function europeanProof(official, brickset, number, now) {
  const url = exactUrl(official?.url,origin,legoPath);
  if (!url || !url.endsWith('-'+number) || !/^\d{4,7}$/.test(number)) throw Error('Unexpected LEGO regional product');
  const region = legoPath.exec(new URL(url).pathname)[1];
  const times = [official.checked,brickset?.checked];
  if (times.some(t => !Number.isSafeInteger(t) || t <= 0 || t > now || t+86400 <= now)) throw Error('Stale European evidence');
  const html = withoutComments(official.body);
  const product = one(products(html));
  const scripts = captures(html,/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/g);
  const props = JSON.parse(one(scripts))?.props?.pageProps;
  const cache = props?.__APOLLO_STATE__;
  if (product?.['@id'] !== url || String(product.productId) !== number || !['LEGO','LEGO®'].includes(product.brand?.name) ||
    !product.sku || props?.initProps?.locale?.toLowerCase() !== 'en-'+region || !cache) throw Error('Unmatched official product identity');
  const sku = String(product.sku);
  const parent = one(Object.entries(cache).filter(([key,value]) => key.startsWith('SingleVariantProduct:') &&
    String(value?.productCode) === number && value.pdpPath === new URL(url).pathname).map(([,entry])=>entry));
  const ref = `ProductVariant:${sku}`;
  const variant = cache[ref];
  if (parent?.variant?.__ref !== ref || String(variant?.sku) !== sku) throw Error('Unmatched LEGO European SKU');
  const attrs = variant.attributes;
  const offer = product.offers;
  if (attrs?.availabilityStatus !== 'E_AVAILABLE' || attrs.availabilityText !== 'Available now' || attrs.canAddToBag !== true ||
    offer?.availability !== schema('InStock') || offer.url !== url || offer.priceCurrency !== 'EUR' ||
    !['LEGO','LEGO®'].includes(offer.seller?.name) || offer.itemCondition !== schema('NewCondition'))
    throw Error('No current corroborated regional lifecycle');

  const catalogue = withoutComments(brickset.body);
  const exactSet = new RegExp(`^/sets/${number}-1/[a-z\\d-]+$`,'i');
  const catalogueUrl = exactUrl(one(tags(catalogue,'link').filter(a=>a.rel==='canonical'))?.href,bricksetOrigin,exactSet);
  if (!catalogueUrl || ![catalogueUrl,`${bricksetOrigin}/sets/${number}-1`].includes(brickset.url))
    throw Error('Unexpected Brickset standard variant');
  function field(key,required=true) {
    const value = one(captures(catalogue,new RegExp(`<dt>\\s*${key}\\s*</dt>\\s*<dd>([\\s\\S]*?)</dd>`,'g')));
    if (!value){if(required)throw Error('Missing Brickset '+key);return null;}
    return plain(value.replace(/<[^>]+>/g,' '));
  }
  const eu = one(captures(field('LEGO item numbers'),/\bEU:\s*(\d+)\b/g));
  const barcodes = field('Barcodes');
  const ean = one(captures(barcodes,/\bEAN:\s*(\d{13})\b/g));
  if (eu !== sku || !validEan(ean)) throw Error('Conflicting European product identifiers');
  const release = releaseDate(field('Launch/exit'));
  if (release > new Date(Math.min(...times)*1000).toISOString().slice(0,10)) throw Error('Unreleased LEGO set');
  const state = attrs.featuredFlags?.some(flag=>flag?.label?.toLowerCase()==='retiring soon') ? 'retiring_soon' : 'active';
  const image = exactUrl(product.image,origin,officialImage);
  const theme = parent.brandCategory;
  const themePath = new RegExp(`^/en-${region}/themes/[a-z\\d-]+$`);
  const listedPieces=field('Pieces',false);
  const listedAge=field('Age range',false);
  const list=variant.listPrice;
  const reference=list && (list.currencyCode??'EUR')==='EUR' && variant.price?.currencyCode==='EUR' &&
    Number.isSafeInteger(list.centAmount) && list.centAmount>0 ? {amount:list.centAmount,region} : null;
  return {
    reference,set_number:number,variant:'standard',state,gtin:ean,sku,region:region.toUpperCase(),
    checked:Math.max(...times),valid_until:Math.min(...times)+86400,url,
    item:{set_number:number,variant:'standard',name:product.name,
      theme:themePath.test(theme?.url) && theme.name ? theme.name : field('Theme'),
      subtheme:field('Subtheme',false),pieces:/^\d{1,5}$/.test(listedPieces)?Number(listedPieces):null,
      age:/^\d{1,2}(?:\+|\s*-\s*\d{1,2})$/.test(listedAge)?listedAge:null,
      image_url:image && officialImage.exec(new URL(image).pathname)[1]===number ? image : null,
      gtin:ean,upc:one(captures(barcodes,/\bUPC:\s*(\d{12})\b/g)),release_date:release,status:state,
      lifecycle:{status:state,source:url,region:region.toUpperCase()},offers:[],price_history:[]},
  };
}
