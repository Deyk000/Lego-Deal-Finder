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
      if(snapshot||!saved)return;
      if(valid(saved)&&['working','finished','failed'].includes(saved.state)){
        emit({...saved,state:saved.state==='working'?'interrupted':saved.state});
      }else if(['working','complete','paused','finished'].includes(saved.state)){
        emit({state:'interrupted',name:saved.name});
      }
    },
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    start(wishlist){
      if(running)return running;
      const sources=new Map();
      const progress=row=>{
        if(valid(row))sources.set(row.name,row);
        update({...aggregate(sources.values()),name:row.name,state:'working'});
      };
      running=Promise.resolve().then(()=>collect(wishlist,progress)).then(report=>{
        if(!Array.isArray(report)||!report.every(valid))throw Error('Invalid collection report');
        update({...aggregate(report),state:'finished'});
      }).catch(()=>update({...aggregate(sources.values()),state:'failed',incomplete:true})).finally(()=>{running=null;});
      update({...counts,state:'working'});
      return running;
    },
  };
}
