export function officialThumbnail(value){
  try{
    const url=new URL(value);
    if(url.origin!=='https://www.lego.com'||!url.pathname.startsWith('/cdn/cs/set/assets/'))return null;
    url.searchParams.set('width','480');
    url.searchParams.set('format','jpg');
    return url.href;
  }catch{return null;}
}

// Coalesce repeated images and drop queued downloads after their last visible
// consumer leaves. Requests already on the wire can finish and fill the cache.
export function photoQueue(concurrency=2){
  const jobs=new Map();
  let busy=0;
  function drain(){
    for(const [key,job] of jobs){
      if(busy>=concurrency)break;
      if(job.active)continue;
      job.active=true;
      busy++;
      Promise.resolve().then(job.work).then(job.resolve,()=>job.resolve(null)).finally(()=>{
        jobs.delete(key);busy--;drain();
      });
    }
  }
  return (key,work)=>{
    let job=jobs.get(key);
    if(!job){
      job={references:0,active:false,work};
      job.promise=new Promise(resolve=>{job.resolve=resolve;});
      jobs.set(key,job);
    }
    job.references++;
    drain();
    return {promise:job.promise,release(){
      if(--job.references===0&&!job.active){jobs.delete(key);job.resolve(null);}
    }};
  };
}
