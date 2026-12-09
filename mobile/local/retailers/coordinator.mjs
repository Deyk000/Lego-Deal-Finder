import {CollectionStopped} from './collectionErrors.mjs';

const countFields=['processed','qualified','failed','withheld','pages','discovered','unresolved','duplicates','discoveryAttempts'];
const empty=name=>({name,state:'complete',processed:0,qualified:0,failed:0,withheld:0,pages:0,
  discovered:0,unresolved:0,duplicates:0,discoveryAttempts:0,pending:0,eligible:0,morePages:false,diagnostics:{}});

function combine(previous,row){
  const diagnostics={...previous.diagnostics};
  for(const [key,value] of Object.entries(row.diagnostics??{}))diagnostics[key]=(diagnostics[key]??0)+value;
  return {...previous,...Object.fromEntries(countFields.map(key=>[key,previous[key]+(row[key]??0)])),
    pending:row.pending,eligible:row.eligible,morePages:row.morePages,state:row.state,reason:row.reason,diagnostics};
}

// One round per set of retailers. Re-plan between rounds to prioritize due
// wishlist listings and to advance newly discovered work without a tight loop.
export function collectionCoordinator(sources,preferences){
  return async function run(wishlist,onProgress,{guard,maxJobs=3,maxActions=60,includeCatalogue=true}={}){
    const results=sources.map(({name})=>empty(name));
    const stalled=new Set();
    let next=((await preferences.get('collection.nextSource'))??0)%sources.length;
    if(!Number.isInteger(next)||next<0)next=0;
    let remaining=maxActions, reason=null;
    async function plans(mode){
      return Promise.all(sources.map(({collector})=>collector.plan(wishlist,mode)));
    }
    function updateAvailability(available){
      for(const [index,plan] of available.entries()){
        Object.assign(results[index],{pending:plan.pending,eligible:plan.ready.length,morePages:plan.morePages});
        if(plan.paused)results[index].state='paused';
      }
    }
    try{
      while(remaining>0){
        guard();
        const wishlistPlans=await plans('wishlist');
        const wishlistDue=wishlistPlans.some((plan,i)=>!stalled.has(i)&&plan.ready.length);
        const mode=wishlistDue||!includeCatalogue?'wishlist':'all';
        const available=mode==='wishlist'?wishlistPlans:await plans(mode);
        const order=sources.map((_,i)=>(i+next)%sources.length)
          .filter(i=>!stalled.has(i)&&(available[i].ready.length||available[i].discover));
        updateAvailability(available);
        if(!order.length)break;
        for(const index of order){
          guard();
          const {name,collector}=sources[index];
          const prior=results[index];
          onProgress({...prior,peers:results});
          const batch=await collector.run({wishlist,mode,maxJobs:Math.min(maxJobs,remaining),guard,
            onProgress:row=>onProgress({...combine(prior,row),peers:results})});
          results[index]=combine(prior,batch);
          onProgress({...results[index],peers:results,batchDone:true});
          const actions=batch.processed+batch.discoveryAttempts;
          remaining-=Math.max(1,actions);
          next=(index+1)%sources.length;
          await preferences.set('collection.nextSource',next);
          if(batch.state==='stopped')throw new CollectionStopped(batch.reason);
          if(!actions&&batch.failed===0)stalled.add(index);
          if(remaining<=0)break;
        }
      }
    }catch(error){
      if(!(error instanceof CollectionStopped))throw error;
      reason=error.reason;
    }
    const availability=await plans(includeCatalogue?'all':'wishlist');
    updateAvailability(availability);
    if(remaining<=0&&availability.some(plan=>plan.ready.length||plan.discover))reason??='budget';
    if(reason)results.stopReason=reason;
    return results;
  };
}
