export const catalogue = [];
export const initialSaved = [];
export const initialTargets = {};

export function liveProducts(items, now, includeUnavailable=false) {
  return items.flatMap(item => {
    const offers = item.offers.filter(o => o.valid_until * 1000 > now).map(o => ({
      store: o.retailer, url: o.url, price: o.price_eur_cents / 100, checked: o.checked,
      shipping: o.shipping_eur_cents === null ? null : o.shipping_eur_cents / 100,
    }));
    if (!offers.length && !includeUnavailable) return [];
    const observations=item.price_history || [];
    const deal=item.deal?.valid_until*1000>now ? item.deal : null;
    return [{
      id: item.set_number, name: item.name, theme: item.theme || 'LEGO',
      releaseDate:item.release_date, photos: item.image_url ? [{uri: item.image_url}] : [], gtin: item.gtin,
      price: offers[0]?.price ?? null, offers, status:item.status, history: observations.map(o=>o.price_eur_cents/100),
      observationDays: observations.map(o=>o.day), savings: deal ? deal.savings_eur_cents/100 : 0, discount: deal?.discount || 0,
      reference: deal ? deal.reference_eur_cents/100 : null, deal,
    }];
  });
}
