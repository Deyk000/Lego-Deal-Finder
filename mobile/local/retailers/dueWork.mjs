export const collectionInterval=24*3600;
export const wishlistInterval=12*3600;

// Read the persisted queue without starting a source request. Eligibility timing
// for a job is independent of the lifetime of a positive offer.
export function dueWork(state, wishlist, now, intervals={}){
  const saved=new Set(wishlist);
  const wishlistSeconds=intervals.wishlist??wishlistInterval;
  const catalogueSeconds=intervals.catalogue??collectionInterval;
  const items=Object.entries(state?.jobs??{}).map(([url,job])=>({url,job,saved:saved.has(job.number)}));
  const pending=items.filter(entry=>entry.job.failures>0||!entry.job.lastSuccess||
    entry.job.lastSuccess+(entry.saved?wishlistSeconds:catalogueSeconds)<=now);
  const paused=(state?.pausedUntil??0)>now;
  const ready=paused?[]:pending.filter(entry=>(entry.job.retryAt??0)<=now);
  ready.sort((a,b)=>Number(b.saved)-Number(a.saved)||Number(!a.job.lastSuccess)-Number(!b.job.lastSuccess)||
    (a.job.lastSuccess??0)-(b.job.lastSuccess??0));
  return {paused,pending:pending.length,ready,discover:!paused&&(state?.discoverAt??0)<=now,
    morePages:Boolean(state?.cursor)||state?.discoveryFailures>0};
}
