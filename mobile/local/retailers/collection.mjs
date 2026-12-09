import {keyFor} from '../model.mjs';
import {dueWork,collectionInterval} from './dueWork.mjs';
import {CollectionStopped,EvidenceWithheld,diagnostic} from './collectionErrors.mjs';
export {collectionInterval,wishlistInterval} from './dueWork.mjs';

const retryDelay = failures => Math.min(21600,60*2**Math.min(failures,9));

export class SourcePause extends Error {
  constructor(message,retryAt,status){super(message);this.retryAt=retryAt;this.status=status;}
}

export function retailerCollection(adapter, store, reader, clock){
  let running=null;
  const load=async()=>await store.read(adapter.key)??{cursor:adapter.collection,discoverAt:0,discoveryFailures:0,jobs:{},pausedUntil:0};
  const planFor=(state,wishlist,mode)=>{
    const plan=dueWork(state,wishlist,clock(),{},mode);
    const ready=mode==='wishlist'?plan.ready.filter(entry=>entry.saved):plan.ready;
    return {...plan,ready,discover:mode!=='wishlist'&&plan.discover};
  };
  async function step({wishlist=[],maxJobs=8,onProgress=()=>{},mode='all',guard=()=>{}}={}){
    const result={state:'complete',pages:0,checked:0,processed:0,failed:0,qualified:0,withheld:0,
      pending:0,eligible:0,morePages:false,discovered:0,unresolved:0,duplicates:0,discoveryAttempts:0,classified:{},diagnostics:{}};
    if(!reader?.authorized)return {...result,state:'authorization_required'};
    const state=await load();
    const plan=planFor(state,wishlist,mode);
    const limit=Math.max(0,Math.min(16,Number.isInteger(maxJobs)?maxJobs:8));
    const requested=new Set(wishlist);
    function report(){
      const remaining=planFor(state,wishlist,mode);
      return {...result,pending:remaining.pending,eligible:remaining.ready.length,
        morePages:remaining.morePages,diagnostics:{...result.diagnostics},classified:{...result.classified}};
    }
    function note(reason){result.diagnostics[reason]=(result.diagnostics[reason]??0)+1;}
    function pause(error){
      if(error instanceof SourcePause&&Number.isSafeInteger(error.retryAt)&&error.retryAt>clock()){
        state.pausedUntil=error.retryAt;
        result.state='paused';
      }
    }
    async function check(url,job){
      guard();
      let record;
      try{record=await adapter.verify(await reader.product(url,job.number),url,clock());}
      catch(error){
        if(error instanceof CollectionStopped)throw error;
        pause(error);
        job.failures++;
        job.retryAt=Math.max(state.pausedUntil??0,clock()+retryDelay(job.failures));
        await store.write(adapter.key,state);
        result.processed++;
        if(error instanceof EvidenceWithheld)result.withheld++;else result.failed++;
        note(diagnostic(error));
        onProgress(report());
        return;
      }
      job.number=record.number;
      job.lastSuccess=record.checked;
      job.failures=0;
      job.retryAt=0;
      await store.write(adapter.key,state,record);
      result.processed++;
      result.checked++;
      const status=record.state??(record.offer?'in_stock':'excluded');
      result.classified[status]=(result.classified[status]??0)+1;
      if(record.offer)result.qualified++;
      else{result.withheld++;note(status==='unknown'?'online_delivery':status);}
      onProgress(report());
    }
    if(plan.paused){result.state='paused';return report();}
    let used=0;
    try{
      for(const {url,job} of plan.ready.slice(0,limit-Number(plan.discover&&limit>0))){
        used++;
        await check(url,job);
        if(result.state==='paused')return report();
      }
      if(plan.discover&&used<limit){
        guard();
        result.discoveryAttempts++;
        const target=state.cursor??adapter.collection;
        let page;
        try{
          const response=await reader.page(target);
          page=adapter.discover(response.body,target,response.url,state);
        }catch(error){
          if(error instanceof CollectionStopped){result.discoveryAttempts--;throw error;}
          pause(error);
          state.discoveryFailures++;
          state.discoverAt=Math.max(state.pausedUntil??0,clock()+retryDelay(state.discoveryFailures));
          await store.write(adapter.key,state);
          result.failed++;
          note(diagnostic(error));
          onProgress(report());
          return report();
        }
        result.unresolved+=page.unresolved??0;
        for(const candidate of page.candidates){
          const [url,number]=Array.isArray(candidate)?candidate:[candidate,null];
          if(!state.jobs[url]){state.jobs[url]={number,failures:0,retryAt:0};result.discovered++;}
          else result.duplicates++;
        }
        if(page.sections)state.sections=page.sections;
        state.cursor=page.next;
        state.discoverAt=page.next?0:clock()+collectionInterval;
        state.discoveryFailures=0;
        await store.write(adapter.key,state);
        result.pages++;
        onProgress(report());
        if(adapter.checkNewOnDiscovery){
          const discovered=page.candidates.filter(([url])=>!state.jobs[url].lastSuccess&&!state.jobs[url].retryAt)
            .sort(([a],[b])=>Number(requested.has(state.jobs[b].number))-Number(requested.has(state.jobs[a].number)));
          for(const [url] of discovered.slice(0,limit-used-1)){
            await check(url,state.jobs[url]);
            if(result.state==='paused')return report();
          }
        }
      }
    }catch(error){
      if(!(error instanceof CollectionStopped))throw error;
      result.state='stopped';result.reason=error.reason;
    }
    return report();
  }
  return {
    async plan(wishlist,mode='all'){
      const plan=planFor(await load(),wishlist,mode);
      return {...plan,ready:reader?.authorized?plan.ready:[],discover:reader?.authorized&&plan.discover};
    },
    run(options){
      if(!running)running=step(options).finally(()=>{running=null;});
      return running;
    },
  };
}

// Production retains provenance and same-day low prices while keeping imported
// retailer observations historical. Multiple URLs for a set cannot duplicate it.
export function collectedSnapshot(records) {
  const items = new Map(), archive = new Map();
  for (const record of records) {
    for (const evidence of record.archive) archive.set(evidence.kind+'\0'+evidence.key,evidence);
    if (!record.item) continue;
    const key = keyFor(record.item);
    const saved = items.get(key);
    const item = {...record.item,offers:[],price_history:[...(saved?.price_history??[]),...record.item.price_history]};
    const days = new Map();
    for (const point of item.price_history) {
      const previous = days.get(point.day);
      if (!previous || point.price_eur_cents < previous.price_eur_cents) days.set(point.day,point);
    }
    item.price_history = [...days.values()].sort((a,b)=>a.day.localeCompare(b.day));
    const last = [...(saved?.offers??[]),...(record.offer?[record.offer]:[])].sort((a,b)=>b.checked-a.checked||a.price_eur_cents-b.price_eur_cents);
    item.offers = last.length?[last[0]]:[];
    items.set(key,item);
  }
  return {items:[...items.values()],archive:[...archive.values()]};
}
