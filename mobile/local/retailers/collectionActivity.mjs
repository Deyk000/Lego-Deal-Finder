const countKeys=['qualified','processed','failed','withheld','pending'];
const counts=Object.fromEntries(countKeys.map(key=>[key,0]));

function aggregate(rows){
  const totals={...counts,incomplete:false};
  for(const row of rows){
    for(const key of countKeys)totals[key]+=row[key];
    totals.incomplete ||= row.pending>0 || row.morePages===true || row.state!=='complete';
  }
  return totals;
}
const valid=row=>countKeys.every(key=>Number.isSafeInteger(row?.[key])&&row[key]>=0);

// A window remount subscribes to the same in-process check. After a process
// restart the saved report describes interruption and the queues resume manually.
export function collectionActivity(collect,persist=async()=>{}){
  let snapshot=null, running=null, controller=null, automatic=false;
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
      if(snapshot||!saved)return;
      if(valid(saved)&&['working','finished','failed','paused','cancelled','interrupted'].includes(saved.state)){
        emit({...saved,state:saved.state==='working'?'interrupted':saved.state});
      }else if(['working','complete','paused','finished'].includes(saved.state)){
        emit({state:'interrupted',name:saved.name});
      }
    },
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    settled:()=>running,
    stop(reason,onlyAutomatic=false){if(!onlyAutomatic||automatic)controller?.abort(reason);return running;},
    start(wishlist,options={}){
      if(running)return running;
      controller=new AbortController();
      automatic=options.automatic===true;
      const sources=new Map();
      function summary(rows){
        const totals=aggregate(rows);
        if(rows.some(row=>Number.isSafeInteger(row.eligible)))totals.eligible=rows.reduce((sum,row)=>sum+(row.eligible??0),0);
        const details=rows.filter(row=>row.name&&row.diagnostics).map(({name,diagnostics,processed,qualified,withheld,failed})=>
          ({name,diagnostics,processed,qualified,withheld,failed}));
        return details.length?{...totals,sources:details}:totals;
      }
      const progress=row=>{
        for(const peer of row.peers??[])if(valid(peer))sources.set(peer.name,peer);
        if(valid(row))sources.set(row.name,row);
        update({...summary([...sources.values()]),name:row.name,state:'working',batchDone:row.batchDone===true});
      };
      running=Promise.resolve().then(()=>collect(wishlist,progress,{...options,signal:controller.signal})).then(report=>{
        if(!Array.isArray(report)||!report.every(valid))throw Error('Invalid collection report');
        const reason=report.stopReason;
        const state=reason==='cancelled'?'cancelled':reason==='background'||reason==='network'?'interrupted':reason?'paused':'finished';
        update({...summary(report),state,...(reason?{reason,incomplete:true}:null)});
      }).catch(()=>update({...summary([...sources.values()]),state:'failed',incomplete:true})).finally(()=>{running=null;controller=null;});
      update({...counts,state:'working'});
      return running;
    },
  };
}
