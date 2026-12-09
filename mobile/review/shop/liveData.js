export const catalogue = [];
export const initialSaved = [];
export const initialTargets = {};

export function liveProducts(items, now, includeUnavailable=false, historical=false) {
  return items.flatMap(item => {
    const offers = item.offers.filter(o => !historical && o.checked * 1000 <= now && o.valid_until * 1000 > now).map(o => ({
      store: o.retailer, url: o.url, price: o.price_eur_cents / 100, checked: o.checked,
      shipping: o.shipping_eur_cents === null ? null : o.shipping_eur_cents / 100,
    }));
    if (!offers.length && !includeUnavailable) return [];
    const observations=item.price_history || [];
    const deal=offers.length && item.deal?.valid_until*1000>now ? item.deal : null;
    const newest = [...item.offers].sort((a,b)=>b.checked-a.checked || a.price_eur_cents-b.price_eur_cents)[0];
    return [{
      id: item.set_number, name: item.name, theme: item.theme || 'LEGO',
      releaseDate:item.release_date, photos: item.image_url ? [{uri: item.image_url}] : [], gtin: item.gtin,
      price: offers[0]?.price ?? null, offers, status:item.status,
      lastKnownPrice: !offers.length && newest ? newest.price_eur_cents/100 : null,
      lastChecked: !offers.length && newest ? newest.checked : null, history: observations.map(o=>o.price_eur_cents/100),
      observationDays: observations.map(o=>o.day), savings: deal ? deal.savings_eur_cents/100 : 0, discount: deal?.discount || 0,
      reference: deal ? deal.reference_eur_cents/100 : null, deal,
    }];
  });
}

export const catalogueEligible = item => !['retired','upcoming'].includes(item.status);

export function catalogueView(cached, live, now) {
  const active = liveProducts(live.filter(catalogueEligible), now);
  const retained = liveProducts(cached, now, true, true);
  const products = [...new Map([...retained, ...active].map(item => [item.id, item])).values()];
  return {active, products, browsable:products.filter(catalogueEligible)};
}

export function filterCatalogue(products, {query, theme, cap, sort}) {
  const text=query.trim().toLowerCase();
  const maximum=cap?Number(cap.replace(',','.')):Infinity;
  const price=item=>item.price??item.lastKnownPrice??Infinity;
  const matches=products.filter(item=>(theme==='All'||item.theme===theme) &&
    (item.name+' '+item.id).toLowerCase().includes(text) && (!Number.isFinite(maximum)||price(item)<=maximum));
  return sort?matches.sort((a,b)=>price(a)-price(b)):matches;
}
