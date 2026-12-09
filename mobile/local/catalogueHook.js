import {useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {AppState,Platform} from 'react-native';
import {addNetworkStateListener,getNetworkStateAsync} from 'expo-network';
import {getCatalogue} from './store';
import {cleanItem,keyFor,localMatches} from './model.mjs';
import {collectDirect,directCollectionSupported} from './retailers/mobile';
import {collectionActivity} from './retailers/collectionActivity.mjs';
import {useForegroundCollection} from './useForegroundCollection';
import {combineLive} from './retailers/liveOffers.mjs';

const progressKey='retailer.collection.status';
const activity=collectionActivity(collectDirect,async progress=>(await getCatalogue()).set(progressKey,progress));
const directChecked=rows=>rows.reduce((latest,row)=>Math.max(latest,row.checked*1000),0);

export const apiBase = () => process.env.EXPO_PUBLIC_BRICKWATCH_API_URL || (Platform.OS==='web'?'':null);

export function useLocalCatalogue(review,wishlist=[],wishlistReady=false){
  const [cached,setCached]=useState([]),[remote,setLive]=useState([]),[clock,tick]=useState(Date.now);
  const [state,setState]=useState('loading'),[lastSync,setLastSync]=useState(null);
  const [cacheReady,setCacheReady]=useState(false),[lastVerified,setLastVerified]=useState(null);
  const [direct,setDirect]=useState([]),[connected,setConnected]=useState(Platform.OS==='web');
  const collection=useSyncExternalStore(activity.subscribe,activity.current,activity.current);
  const refreshRef=useRef(()=>{});
  const live=useMemo(()=>combineLive(cached,remote,connected?direct:[],Math.floor(clock/1000)),[cached,remote,direct,connected,clock]);
  useEffect(()=>{
    if(review)return;
    const controller=new AbortController();
    const base=apiBase();
    let running=false,timer,request,visible=Platform.OS==='web'||AppState.currentState!=='background';
    const alive=()=>!controller.signal.aborted;
    async function refresh(){
      if(!alive()||running||!visible)return;
      if(base===null){setState('offline');return;}
      running=true;clearTimeout(timer);
      request=new AbortController();
      const networkDeadline=setTimeout(()=>request.abort(),15000);
      try{
        const items=[],keys=new Set();
        for(let offset=0;offset<20000;offset+=100){
          const response=await fetch(base+'/catalogue?limit=100&offset='+offset,{signal:request.signal});
          if(!response.ok)throw Error('Catalogue unavailable');
          const payload=await response.json();
          if(payload.currency!=='EUR'||!Array.isArray(payload.items)||payload.items.length>100)
            throw Error('Invalid catalogue page');
          for(const row of payload.items){
            const item=cleanItem(row);
            const key=keyFor(item);
            if(keys.has(key))throw Error('Catalogue changed during page collection');
            keys.add(key);items.push(item);
          }
          if(payload.items.length<100)break;
          if(offset===19900)throw Error('Catalogue exceeds the page limit');
        }
        if(!alive()||request.signal.aborted)return;
        const now=Date.now();
        const repository=await getCatalogue().catch(()=>null);
        const stored=await repository?.cache(items,now).catch(()=>null);
        if(!alive()||request.signal.aborted)return;
        if(stored)setCached(stored);
        setLive(items);setLastSync(now);tick(now);setState('online');
      }catch{if(alive()){setLive([]);setState('offline');}}
      finally{
        running=false;
        clearTimeout(networkDeadline);
        if(alive()&&visible)timer=setTimeout(refresh,30000);
      }
    }
    refreshRef.current=refresh;
    void (async()=>{
      try{
        const store=await getCatalogue();
        if(directCollectionSupported)activity.restore(await store.get(progressKey));
        const saved=await store.read();
        const directOffers=await store.direct();
        const verified=await store.get('collection.lastVerified');
        if(alive()){setLastVerified(verified??(Math.floor(directChecked(directOffers.filter(row=>row.offer))/1000)||null));setDirect(directOffers);setCached(saved.items);setLastSync(Math.max(saved.lastSync??0,directChecked(directOffers))||null);if(saved.items.length)setState('offline');}
      }catch{if(alive())setState('offline');}
      if(alive()){setCacheReady(true);void refresh();}
    })();
    const offline=()=>{
      setConnected(false);
      request?.abort();
      if(alive()){setLive([]);setState('offline');}
    };
    const event=AppState.addEventListener('change',next=>{
      visible=next==='active';
      if(visible)void refresh();
      else{request?.abort();clearTimeout(timer);}
    });
    const updateNetwork=next=>{
      if(next.isConnected===false||next.isInternetReachable===false)offline();
      else if(next.isConnected===true){setConnected(true);void refresh();}
    };
    const network=Platform.OS==='web'?null:addNetworkStateListener(updateNetwork);
    if(network)getNetworkStateAsync().then(next=>{if(alive())updateNetwork(next);}).catch(()=>{});
    const online=()=>{setConnected(true);void refresh();};
    if(Platform.OS==='web'){
      globalThis.addEventListener?.('offline',offline);
      globalThis.addEventListener?.('online',online);
    }
    const timerTick=setInterval(()=>tick(Date.now()),1000);
    return ()=>{
      controller.abort();request?.abort();clearTimeout(timer);clearInterval(timerTick);event.remove();network?.remove();
      globalThis.removeEventListener?.('offline',offline);
      globalThis.removeEventListener?.('online',online);
    };
  },[review]);
  async function recognize(numbers,barcodes,signal){
    const hits=localMatches(cached,numbers,barcodes);
    const knownLive=localMatches(live,numbers,barcodes);
    const base=apiBase();
    if(base===null || state!=='online')return {rows:hits,live:knownLive};
    const query=new URLSearchParams();
    for(const number of numbers)query.append('number',number);
    for(const barcode of barcodes)query.append('barcode',barcode);
    try{
      const response=await fetch(base+'/recognize?'+query.toString(),{signal});
      if(!response.ok)throw Error('Catalogue recognition unavailable');
      const {items}=await response.json();
      const found=items.map(cleanItem);
      if(signal?.aborted)return {rows:[],live:[]};
      getCatalogue().then(store=>store.cache(found)).then(setCached).catch(()=>{});
      return {rows:[...new Map([...hits,...found].map(row=>[keyFor(row),row])).values()],live:combineLive(cached,found,connected?direct.filter(row=>[...found,...hits].some(item=>item.set_number===row.number)):[],Math.floor(Date.now()/1000))};
    }catch(error){
      if(signal?.aborted)throw error;
      return {rows:[...new Map([...hits,...knownLive].map(row=>[keyFor(row),row])).values()],live:[]};
    }
  }
  useEffect(()=>{
    if(review||!collection||(collection.state==='working'&&!collection.batchDone))return;
    let mounted=true;
    void getCatalogue().then(async repo=>{
      const saved=await repo.read();
      const latest=await repo.direct();
      const verified=await repo.get('collection.lastVerified');
      if(!mounted)return;
      setCached(saved.items);
      setDirect(latest);
      if(verified)setLastVerified(verified);
      setLastSync(previous=>Math.max(previous??0,directChecked(latest))||null);
      tick(Date.now());
    }).catch(()=>{});
    return ()=>{mounted=false;};
  },[collection,review]);
  const foreground=useForegroundCollection({review,wishlist,wishlistReady,cacheReady,activity,collection});
  const hasDirect=connected&&live.some(row=>row.offers.length)&&direct.length>0;

  return {cached,live,clock,connected,lastVerified,stopCollection:foreground.stop,state:hasDirect?'online':state,lastSync,recognize,collection,collect:foreground.manual,directCollectionSupported,
    collectionSettings:foreground.settings,setCollectionSettings:foreground.update,collectionPlan:foreground.plan,
    refresh:()=>refreshRef.current(),setCached};
}
