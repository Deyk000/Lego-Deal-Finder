const numberPattern=/^\d{4,7}$/;
const dayPattern=/^\d{4}-\d{2}-\d{2}$/;
const gtinPattern=/^\d{8,14}$/;
const hosts=new Set(['comsed.net','www.ozone.bg','bricks.bg','lego.bravostore.bg']);
const states=new Set(['active','retiring_soon','retired','upcoming','unavailable','unknown']);
const epoch=n=>Number.isSafeInteger(n)&&n>=0;
const positive=n=>Number.isSafeInteger(n)&&n>0;
const text=(value,max=300)=>typeof value==='string'&&value.length<=max?value:null;
export const keyFor=row=>row.set_number+'\0'+row.variant;

function https(value,allowed,pathname){
  try{
    const url=new URL(value);
    return url.protocol==='https:' && !url.username && !url.password && !url.port &&
      allowed.has(url.hostname) && (!pathname||url.pathname.startsWith(pathname)) ? url.href : null;
  }catch{return null;}
}

export function cleanItem(input){
  if(!input || !numberPattern.test(input.set_number)||typeof input.set_number!=='string'||
    !text(input.variant||'standard',32)||!text(input.name)||!input.name.trim()||
    !Array.isArray(input.offers)||!Array.isArray(input.price_history??[])||
    input.offers.length>100|| (input.price_history?.length??0)>15000)throw Error('Invalid catalogue record');
  const offers=input.offers.map(offer=>{
    const url=https(offer?.url,hosts);
    if(!url || (new URL(url).hostname==='lego.bravostore.bg' &&
      !/^https:\/\/lego\.bravostore\.bg\/products\/[a-z0-9][a-z0-9-]*$/.test(url)) || !text(offer.retailer,80)||!positive(offer.price_eur_cents)||!epoch(offer.checked)||
      !epoch(offer.valid_until)||offer.valid_until<offer.checked||
      (offer.shipping_eur_cents!=null&&!epoch(offer.shipping_eur_cents)))throw Error('Invalid offer evidence');
    return {url,retailer:offer.retailer,price_eur_cents:offer.price_eur_cents,checked:offer.checked,
      valid_until:offer.valid_until,shipping_eur_cents:offer.shipping_eur_cents??null};
  }).sort((a,b)=>a.price_eur_cents-b.price_eur_cents);
  const history=(input.price_history||[]).map(row=>{
    if(!dayPattern.test(row?.day)||!positive(row.price_eur_cents))throw Error('Invalid price history');
    return {day:row.day,price_eur_cents:row.price_eur_cents};
  });
  const image=https(input.image_url,new Set(['www.lego.com']),'/cdn/cs/set/assets/');
  const lifecycle=input.lifecycle;
  const lifeUrl=https(lifecycle?.source,new Set(['www.lego.com']));
  const deal=input.deal;
  const validDeal=deal&&positive(deal.price_eur_cents)&&positive(deal.reference_eur_cents)
    &&deal.reference_eur_cents-deal.price_eur_cents===deal.savings_eur_cents&&positive(deal.savings_eur_cents)
    &&positive(deal.discount)&&deal.discount<100&&epoch(deal.valid_until)
    &&['historical_median','lego_list_price_de','lego_list_price_ie','retailer_comparison'].includes(deal.basis);
  return {set_number:input.set_number,variant:input.variant||'standard',name:input.name,
    theme:text(input.theme),subtheme:text(input.subtheme),release_date:dayPattern.test(input.release_date)?input.release_date:null,
    pieces:positive(input.pieces)?input.pieces:null,age:text(input.age,32),
    gtin:gtinPattern.test(input.gtin)?String(input.gtin):null,upc:gtinPattern.test(input.upc)?String(input.upc):null,
    image_url:image,status:states.has(input.status)?input.status:null,offers,price_history:history,
    lifecycle:lifeUrl&&states.has(lifecycle.status)?{source:lifeUrl,status:lifecycle.status,region:text(lifecycle.region,2)}:null,
    deal:validDeal?{basis:deal.basis,comparison:deal.comparison==='delivered'?'delivered':'item',
      price_eur_cents:deal.price_eur_cents,reference_eur_cents:deal.reference_eur_cents,
      savings_eur_cents:deal.savings_eur_cents,discount:deal.discount,valid_until:deal.valid_until}:null};
}

export function mergeItem(previous,next, historical=false) {
  if(!previous)return next;
  const days=new Map();
  for(const entry of [...previous.price_history,...next.price_history]){
    days.set(entry.day,Math.min(entry.price_eur_cents,days.get(entry.day)??Infinity));
  }
  const known={...previous};
  for(const [key,value] of Object.entries(next)){
    if(value!=null && !['price_history','offers','deal'].includes(key) && (!historical||previous[key]==null))
      known[key]=value;
  }
  if(!historical){
    // Recognition may return metadata-only rows. Keep historical last-known offers
    // while the fresh response alone controls purchasability.
    if(next.offers.length &&
        Math.max(...next.offers.map(row=>row.checked))>=Math.max(...previous.offers.map(row=>row.checked)))
      known.offers=next.offers;
    known.deal=next.deal;
  }else if(next.offers.length && Math.max(...next.offers.map(row=>row.checked))>Math.max(...previous.offers.map(row=>row.checked)))
    known.offers=next.offers;
  return {...known,price_history:[...days].sort(([a],[b])=>a.localeCompare(b))
    .map(([day,price_eur_cents])=>({day,price_eur_cents}))};
}

export function localMatches(items,numbers,barcodes){
  const wanted=new Set(numbers),codes=new Set(barcodes.map(x=>String(x).replace(/^0+/,'')));
  return items.filter(row=>row.variant==='standard'&&(wanted.has(row.set_number)||
    [row.gtin,row.upc].some(code=>code&&codes.has(code.replace(/^0+/,'')))));
}
