// A window or activity remount can subscribe to the same in-process check.
// A process restart leaves resumption to the already persisted retailer queues.
export function collectionActivity(collect){
  let snapshot=null, running=null;
  const listeners=new Set();
  const emit=next=>{snapshot=next;for(const listener of listeners)listener();};
  return {
    current:()=>snapshot,
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    start(wishlist){
      if(running)return running;
      running=Promise.resolve().then(()=>collect(wishlist,progress=>emit({state:'working',...progress}))).then(report=>{
        const qualified=report.reduce((sum,row)=>sum+row.qualified,0);
        const issues=report.reduce((sum,row)=>sum+row.failed+Number(row.state==='paused'&&row.failed===0),0);
        const pending=report.some(row=>row.pending>0||row.morePages);
        emit({state:'finished',qualified,issues,pending});
      }).catch(()=>emit({state:'failed'})).finally(()=>{running=null;});
      emit({state:'working'});
      return running;
    },
  };
}
