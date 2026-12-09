import {bricks} from './bricks.mjs';
import {comsed} from './comsed.mjs';
import {ozone} from './ozone.mjs';
import {retailerCollection} from './collection.mjs';
import {collectionCoordinator} from './coordinator.mjs';
import {CollectionStopped} from './collectionErrors.mjs';
import {directAdapter} from './directAdapter.mjs';
import {legoCatalogue} from './officialIndex.mjs';
import {publicReader} from './publicReader.mjs';

export function standaloneCollectors(repository,fetcher,sha256,clock=()=>Math.floor(Date.now()/1000),sleep){
  let running,execution;
  const http=publicReader({fetcher,preferences:repository,clock,sleep,currentSignal:()=>execution?.signal,
    beforeRequest(){execution.guard();execution.requests++;}});
  const lego=legoCatalogue(http,repository,clock,sha256);
  const sources=[comsed,ozone,bricks].map(source=>{
    const {adapter,reader}=directAdapter(source,http,lego,sha256,clock);
    return {name:source.name,collector:retailerCollection(adapter,repository.retailerStore,reader,clock)};
  });
  const collect=collectionCoordinator(sources,repository);
  return {run(wishlist,onProgress,options={}){
    if(running)return running;
    const {signal,canContinue=()=>true,maxRequests=120,maxSeconds=360}=options;
    const deadline=clock()+maxSeconds;
    execution={signal,requests:0,guard(){
      if(signal?.aborted)throw new CollectionStopped(signal.reason);
      if(!canContinue())throw new CollectionStopped('background');
      if(execution.requests>=maxRequests||clock()>=deadline)throw new CollectionStopped('budget');
    }};
    running=collect(wishlist,onProgress,{...options,guard:execution.guard}).finally(()=>{running=null;execution=null;});
    return running;
  }};
}
