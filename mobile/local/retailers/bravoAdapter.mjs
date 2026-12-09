import {bravoCollection, discoverBravoPage, excludedBravoProduct, inspectBravoProduct, matchBravoObservation} from './bravostore.mjs';
import {europeanProof} from './european.mjs';

export function bravoAdapter(sha256) {
  return {
    key:'bravostore', collection:bravoCollection, discover:discoverBravoPage,
    async verify(record,url,now) {
      const excluded = excludedBravoProduct(record.product,url,now);
      if (excluded) return excluded;
      const observed = inspectBravoProduct(record.product,url,now);
      const number = observed.set_number;
      const proof = europeanProof(record.official,record.brickset,number,now);
      if (proof.gtin !== observed.gtin) throw Error('BravoStore EAN disagrees with official European identifiers');
      const offer = matchBravoObservation(observed,proof,now);
      const listing = JSON.stringify(['bravostore',observed.url]);
      const {item,...lifecycle} = proof;
      const evidence = {listing_key:listing,checked:observed.checked,valid_until:offer?.valid_until??observed.checked,
        state:offer?'in_stock':observed.state==='in_stock'?'unknown':observed.state,price_eur_cents:offer?.price_eur_cents,
        verified_direct:offer?1:0,unconditional_new:offer?1:0,gtin:observed.gtin,
        digest:await sha256(JSON.stringify(record.product))};
      const archive = [
        {kind:'listing',key:listing,payload:{source:'bravostore',retailer:'LEGO BravoStore',url:observed.url,set_number:number,variant:'standard'}},
        {kind:'observation',key:JSON.stringify([listing,observed.checked]),payload:evidence},
        {kind:'lifecycle',key:JSON.stringify([number,proof.region,proof.checked]),
          payload:{...lifecycle,digest:await sha256(JSON.stringify([record.official.body,record.brickset.body])),store_status:'E_AVAILABLE'}},
      ];
      if (offer) item.price_history = [{day:new Date(observed.checked*1000).toISOString().slice(0,10),price_eur_cents:offer.price_eur_cents}];
      return {number,checked:observed.checked,item,offer,archive};
    },
  };
}
