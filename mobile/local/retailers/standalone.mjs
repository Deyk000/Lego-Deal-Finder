import {bricks} from './bricks.mjs';
import {comsed} from './comsed.mjs';
import {ozone} from './ozone.mjs';
import {retailerCollection} from './collection.mjs';
import {directAdapter} from './directAdapter.mjs';
import {legoCatalogue} from './officialIndex.mjs';
import {publicReader} from './publicReader.mjs';

export function standaloneCollectors(repository,fetcher,sha256,clock=()=>Math.floor(Date.now()/1000),sleep){
  const http=publicReader({fetcher,preferences:repository,clock,sleep});
  const lego=legoCatalogue(http,repository,clock,sha256);
  const sources=[comsed,ozone,bricks].map(source=>{
    const {adapter,reader}=directAdapter(source,http,lego,sha256,clock);
    return {name:source.name,collector:retailerCollection(adapter,repository.retailerStore,reader,clock)};
  });
  let running;
  async function collect(wishlist,onProgress,maxJobs){
    const result=[];
    for(const {name,collector} of sources){
      onProgress({name});
      result.push({name,...await collector.run({wishlist,maxJobs,onProgress:progress=>onProgress({name,...progress})})});
    }
    return result;
  }
  return {run(wishlist,onProgress,maxJobs=3){
    running??=collect(wishlist,onProgress,maxJobs).finally(()=>{running=null;});
    return running;
  }};
}
