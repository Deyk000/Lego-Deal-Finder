import {keyFor} from '../model.mjs';

function verifiedDeal(offers,history,reference,now){
  const [best]=offers;
  if(!best)return null;
  const today=new Date(now*1000).toISOString().slice(0,10);
  const older=history.filter(point=>point.day<today).map(point=>point.price_eur_cents).sort((a,b)=>a-b);
  const shippingKnown=offers.every(offer=>offer.shipping_eur_cents!=null);
  const amount=offer=>offer.price_eur_cents+(shippingKnown?offer.shipping_eur_cents:0);
  const ordered=[...offers].sort((a,b)=>amount(a)-amount(b));
  const competitor=ordered.find(offer=>offer.retailer!==ordered[0].retailer);
  const comparisons=[
    older.length>=7&&['historical_median',older[Math.floor((older.length-1)/2)],best.price_eur_cents,best.valid_until,'item'],
    reference&&['lego_list_price_'+reference.region,reference.amount,best.price_eur_cents,Math.min(best.valid_until,reference.validUntil),'item'],
    competitor&&['retailer_comparison',amount(competitor),amount(ordered[0]),Math.min(competitor.valid_until,ordered[0].valid_until),shippingKnown?'delivered':'item'],
  ];
  for(const candidate of comparisons){
    if(!candidate)continue;
    const [basis,price,actual,valid_until,comparison]=candidate;
    const savings=price-actual;
    if(savings>=200&&savings*100>=price*10)return {basis,reference_eur_cents:price,price_eur_cents:actual,
      savings_eur_cents:savings,discount:Math.floor(savings*100/price),valid_until,comparison};
  }
  return null;
}

export function combineLive(cached,remote,direct,now){
  const history=new Map(cached.map(row=>[keyFor(row),row]));
  const items=new Map(remote.map(row=>[keyFor(row),row]));
  const grouped=new Map();
  for(const listing of direct){
    const key=listing.number+'\0standard';
    const cluster=grouped.get(key)??[];
    cluster.push(listing);grouped.set(key,cluster);
  }
  for(const [key,cluster] of grouped){
    const previous=items.get(key), saved=history.get(key);
    if(!previous&&!saved)continue;
    const item=previous??saved;
    if(item.status==='retired'||item.status==='upcoming')continue;
    const offers=new Map((previous?.offers??[]).map(offer=>[offer.url,offer]));
    let reference;
    for(const listing of cluster){
      if(listing.checked>now)continue;
      const matching=offers.get(listing.url);
      if(matching?.checked>listing.checked)continue;
      if(matching)offers.delete(listing.url);
      if(listing.offer && listing.offer.valid_until>now && item.gtin===listing.gtin){
        offers.set(listing.url,listing.offer);
        if(listing.reference)reference??={...listing.reference,validUntil:listing.offer.valid_until};
      }
    }
    const current=[...offers.values()].filter(offer=>offer.checked<=now&&offer.valid_until>now)
      .sort((a,b)=>a.price_eur_cents-b.price_eur_cents);
    const price_history=saved?.price_history??item.price_history??[];
    const unchanged=previous&&current.length===previous.offers.length&&current.every((offer,i)=>offer===previous.offers[i]);
    items.set(key,{...item,offers:current,price_history,deal:unchanged?previous.deal:verifiedDeal(current,price_history,reference,now)});
  }
  return [...items.values()];
}
