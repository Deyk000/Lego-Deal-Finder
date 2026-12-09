// A window or activity remount can subscribe to the same in-process check.
// A process restart leaves resumption to the already persisted retailer queues.
export function collectionActivity(collect,persist=async()=>{}){
  let snapshot=null, running=null;
  const listeners=new Set();
  function emit(next){
    snapshot=next;
    for(const listener of listeners)listener();
  }
  function update(next){
    emit(next);
    void persist(next).catch(()=>{});
  }
  return {
    current:()=>snapshot,
    restore(saved){
      if(!snapshot&&['working','finished','failed'].includes(saved?.state))
        emit(saved.state==='working'?{...saved,state:'interrupted'}:saved);
    },
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    start(wishlist){
      if(running)return running;
      running=Promise.resolve().then(()=>collect(wishlist,progress=>update({state:'working',...progress}))).then(report=>{
        const qualified=report.reduce((sum,row)=>sum+row.qualified,0);
        const issues=report.reduce((sum,row)=>sum+row.failed+Number(row.state==='paused'&&row.failed===0),0);
        const pending=report.some(row=>row.pending>0||row.morePages);
        update({state:'finished',qualified,issues,pending});
      }).catch(()=>update({state:'failed'})).finally(()=>{running=null;});
      update({state:'working'});
      return running;
    },
  };
}
