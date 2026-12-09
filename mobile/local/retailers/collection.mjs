import {keyFor} from '../model.mjs';

const hours = n => n*3600;
export const collectionInterval = hours(24);
export const wishlistInterval = hours(12);
const retryDelay = failures => Math.min(hours(6),60*2**Math.min(failures,9));

export class SourcePause extends Error {
  constructor(message, retryAt) {
    super(message);
    this.retryAt = retryAt;
  }
}

// The reader is supplied by the source integration. It must enforce its own
// authorization, permitted destinations, request limits, and Retry-After.
export function retailerCollection(adapter, store, reader, clock) {
  let running = null;
  async function step({wishlist=[], maxJobs=8,onProgress=()=>{}}={}) {
    const result = {state:'complete',pages:0,checked:0,processed:0,failed:0,qualified:0,withheld:0,
      pending:0,morePages:false,discovered:0,unresolved:0,duplicates:0,classified:{}};
    if (!reader?.authorized) return {...result,state:'authorization_required'};
    const now = clock();
    const saved = await store.read(adapter.key);
    const state = saved ?? {cursor:adapter.collection,discoverAt:0,discoveryFailures:0,jobs:{},pausedUntil:0};
    const limit = Math.max(0,Math.min(16,Number.isInteger(maxJobs)?maxJobs:8));
    const requested = new Set(wishlist);
    const isSaved = job => requested.has(job.number);
    const needsCheck = job => job.failures>0 || !job.lastSuccess || job.lastSuccess+(isSaved(job)?wishlistInterval:collectionInterval)<=clock();
    function report(){
      result.pending=Object.values(state.jobs).filter(needsCheck).length;
      result.morePages=Boolean(state.cursor)||state.discoveryFailures>0;
      return {...result,classified:{...result.classified}};
    }
    if(state.pausedUntil>now){result.state='paused';return report();}
    const due = Object.entries(state.jobs).filter(([,job]) => job.retryAt <= now && needsCheck(job));
    due.sort(([,a],[,b]) => Number(isSaved(b))-Number(isSaved(a)) ||
      Number(!a.lastSuccess)-Number(!b.lastSuccess) || (a.lastSuccess??0)-(b.lastSuccess??0));

    const pause = error => {
      if (error instanceof SourcePause && Number.isSafeInteger(error.retryAt) && error.retryAt>now) {
        state.pausedUntil = error.retryAt;
        result.state = 'paused';
      }
    };
    async function check(url, job) {
      result.processed++;
      let record;
      try {
        record = await reader.product(url,job.number);
        record = await adapter.verify(record,url,clock());
      } catch (error) {
        pause(error);
        job.failures++;
        job.retryAt = Math.max(state.pausedUntil,clock()+retryDelay(job.failures));
        result.failed++;
        await store.write(adapter.key,state);
        onProgress(report());
        return;
      }
      job.number = record.number;
      job.lastSuccess = record.checked;
      job.failures = 0;
      job.retryAt = 0;
      await store.write(adapter.key,state,record);
      result.checked++;
      const status=record.state??(record.offer?'in_stock':'excluded');
      result.classified[status]=(result.classified[status]??0)+1;
      if (record.offer) result.qualified++;
      else result.withheld++;
      onProgress(report());
    }

    // Reserve room for discovery even while an existing queue is large. Scan
    // one page per pass and commit its cursor together with its candidate URLs.
    let used = 0;
    const discoverDue = state.discoverAt <= now;
    for (const [url,job] of due.slice(0,discoverDue?Math.max(0,limit-1):limit)) {
      used++;
      await check(url,job);
      if (result.state === 'paused') return report();
    }
    if (discoverDue && used<limit) {
      const target = state.cursor ?? adapter.collection;
      let page;
      try {
        const response = await reader.page(target);
        page = adapter.discover(response.body,target,response.url,state);
      } catch (error) {
        pause(error);
        state.discoveryFailures++;
        state.discoverAt = Math.max(state.pausedUntil,clock()+retryDelay(state.discoveryFailures));
        result.failed++;
        await store.write(adapter.key,state);
        onProgress(report());
        return report();
      }
      result.unresolved+=page.unresolved??0;
      for (const candidate of page.candidates) {
        const [url,number]=Array.isArray(candidate)?candidate:[candidate,null];
        if(!state.jobs[url]){state.jobs[url]={number,failures:0,retryAt:0};result.discovered++;}
        else result.duplicates++;
      }
      if(page.sections) state.sections=page.sections;
      state.cursor = page.next;
      state.discoverAt = page.next?0:clock()+collectionInterval;
      state.discoveryFailures = 0;
      await store.write(adapter.key,state);
      result.pages++;
      onProgress(report());
      if(adapter.checkNewOnDiscovery){
        const discovered=page.candidates.filter(([url])=>!state.jobs[url].lastSuccess&&!state.jobs[url].retryAt)
          .sort(([a],[b])=>Number(isSaved(state.jobs[b]))-Number(isSaved(state.jobs[a])));
        for(const [url] of discovered.slice(0,limit-used-1)){
          await check(url,state.jobs[url]);
          if(result.state==='paused')return report();
        }
      }
    }
    return report();
  }
  return {
    run(options) {
      if (!running) running = step(options).finally(()=>{running=null;});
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
