import {validEan} from './bravostore.mjs';
import {EvidenceWithheld,SourceFailure} from './collectionErrors.mjs';
import {HTTPStatus} from './publicReader.mjs';

export function directAdapter(source,http,lego,sha256,clock){
  let index;
  const adapter={key:source.key,collection:source.discovery,checkNewOnDiscovery:true,
    discover(body,target,final,state){
      if(final!==target)throw Error('Retailer catalogue changed its canonical URL');
      const page=source.discover(body,target,state);
      if(!page.candidates.length)throw Error('Retailer catalogue has no recognizable listings');
      const unresolved=page.candidates.filter(([,number])=>!index[number]).length;
      return {...page,unresolved,candidates:page.candidates.filter(([,number])=>index[number]).sort((a,b)=>Number(b[1])-Number(a[1]))};
    },
    verify(record){return record;},
  };
  const reader={authorized:true,
    async page(url){
      index=await lego.index();
      return http.get(url,source.key==='comsed'?24*1024*1024:4*1024*1024);
    },
    async product(url,number){
      if(source.productUrl(url)!==url||!/^\d{4,7}$/.test(number??''))throw Error('Unexpected queued retailer listing');
      let capture, observation;
      try {capture=await http.get(url);}
      catch(error){
        if(!(error instanceof HTTPStatus)||![404,410].includes(error.status)||error.url!==url||error.checked<clock()-600)throw error;
        return {key:url,number,checked:error.checked,state:'discontinued',archive:[]};
      }
      if(source.productUrl(capture.url)!==url)throw Error('Retailer canonical redirected to a different listing');
      if(capture.checked<clock()-600||capture.checked>clock())throw new SourceFailure('stale_response');
      try{observation=source.inspect(capture.body,url,number,capture.checked);}
      catch(error){
        if(/identity|identifier|ean|manufacturer/i.test(error.message))throw new EvidenceWithheld('identity');
        throw error;
      }
      if(!validEan(observation.ean))throw new EvidenceWithheld('identity');
      const {state,checked,ean}=observation;
      const base={key:url,number,checked,state,archive:[]};
      if(state!=='in_stock'){
        const known=await lego.known(number,ean);
        if(!known)return base;
        const listing=JSON.stringify([source.key,url]);
        return {...base,archive:[
          {kind:'listing',key:listing,payload:{source:source.key,retailer:source.name,url,set_number:number,variant:'standard'}},
          {kind:'observation',key:JSON.stringify([listing,checked]),payload:{listing_key:listing,checked,valid_until:checked,
            state,gtin:ean,verified_direct:0,unconditional_new:1,digest:await sha256(capture.body)}},
        ]};
      }
      const proof=await lego.verify(number,ean);
      const valid_until=Math.min(proof.valid_until,observation.validUntil);
      if(valid_until<=clock())throw new EvidenceWithheld('lifecycle');
      const {item,...lifecycle}=proof;
      const offer={url,retailer:source.name,price_eur_cents:observation.cents,checked,valid_until,shipping_eur_cents:null};
      const listing=JSON.stringify([source.key,url]);
      const archive=[
        {kind:'listing',key:listing,payload:{source:source.key,retailer:source.name,url,set_number:number,variant:'standard'}},
        {kind:'observation',key:JSON.stringify([listing,checked]),payload:{listing_key:listing,checked,valid_until,
          state,gtin:ean,price_eur_cents:observation.cents,verified_direct:1,unconditional_new:1,digest:await sha256(capture.body)}},
        {kind:'lifecycle',key:JSON.stringify([number,proof.region,proof.checked]),payload:lifecycle},
      ];
      return {...base,offer,archive,reference:proof.reference,item:{...item,price_history:[{
        day:new Date(checked*1000).toISOString().slice(0,10),price_eur_cents:observation.cents,
      }]}};
    },
  };
  return {adapter,reader};
}
