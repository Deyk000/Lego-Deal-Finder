import {useEffect,useMemo,useRef,useState} from 'react';
import {AppState,Platform} from 'react-native';
import {addNetworkStateListener,getNetworkStateAsync} from 'expo-network';
import {getCatalogue} from './store';
import {cleanItem,keyFor,localMatches} from './model.mjs';
import {collectDirect,directCollectionSupported} from './retailers/mobile';
import {combineLive} from './retailers/liveOffers.mjs';

const directChecked=rows=>rows.reduce((latest,row)=>Math.max(latest,row.checked*1000),0);

export const apiBase = () => process.env.EXPO_PUBLIC_BRICKWATCH_API_URL || (Platform.OS==='web'?'':null);

export function useLocalCatalogue(review){
  const [cached,setCached]=useState([]),[remote,setLive]=useState([]),[clock,tick]=useState(Date.now);
  const [state,setState]=useState('loading'),[lastSync,setLastSync]=useState(null);
  const [direct,setDirect]=useState([]),[connected,setConnected]=useState(Platform.OS==='web'),[collection,setCollection]=useState(null);
  const refreshRef=useRef(()=>{}),collecting=useRef(false);
  const live=useMemo(()=>combineLive(cached,remote,connected?direct:[],Math.floor(clock/1000)),[cached,remote,direct,connected,clock]);
  useEffect(()=>{
    if(review)return;
    const controller=new AbortController();
    const base=apiBase();
    let running=false,timer,request;
    const alive=()=>!controller.signal.aborted;
    async function refresh(){
      if(!alive()||running)return;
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
        if(alive())timer=setTimeout(refresh,30000);
      }
    }
    refreshRef.current=refresh;
    void (async()=>{
      try{
        const store=await getCatalogue();
        const saved=await store.read();
        const directOffers=await store.direct();
        if(alive()){setDirect(directOffers);setCached(saved.items);setLastSync(Math.max(saved.lastSync??0,directChecked(directOffers))||null);if(saved.items.length)setState('offline');}
      }catch{if(alive())setState('offline');}
      if(alive())void refresh();
    })();
    const offline=()=>{
      setConnected(false);
      request?.abort();
      if(alive()){setLive([]);setState('offline');}
    };
    const event=AppState.addEventListener('change',next=>{
      if(next==='active'){request?.abort();setLive([]);void refresh();}
    });
    const updateNetwork=next=>{
      if(next.isConnected===false||next.isInternetReachable===false)offline();
      else if(next.isConnected===true){setConnected(true);void refresh();}
    };
    const network=Platform.OS==='web'?null:addNetworkStateListener(updateNetwork);
    if(network)getNetworkStateAsync().then(next=>{if(alive())updateNetwork(next);}).catch(()=>{});
    if(Platform.OS==='web'){
      globalThis.addEventListener?.('offline',offline);
      globalThis.addEventListener?.('online',refresh);
    }
    const timerTick=setInterval(()=>tick(Date.now()),1000);
    return ()=>{
      controller.abort();request?.abort();clearTimeout(timer);clearInterval(timerTick);event.remove();network?.remove();
      globalThis.removeEventListener?.('offline',offline);
      globalThis.removeEventListener?.('online',refresh);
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
  async function collect(wishlist){
    if(!directCollectionSupported||collecting.current)return;
    collecting.current=true;
    setCollection({state:'working'});
    try{
      const report=await collectDirect(wishlist,progress=>setCollection({state:'working',...progress}));
      const repo=await getCatalogue();
      setCached((await repo.read()).items);
      const latest=await repo.direct();
      setDirect(latest);
      const qualified=report.reduce((sum,row)=>sum+row.qualified,0);
      const issues=report.reduce((sum,row)=>sum+row.failed+Number(row.state==='paused'&&row.failed===0),0);
      const pending=report.some(row=>row.pending>0||row.morePages);
      if(qualified){setLastSync(previous=>Math.max(previous??0,directChecked(latest)));tick(Date.now());setConnected(true);}
      setCollection({state:'finished',qualified,issues,pending});
    }catch{setCollection({state:'failed'});}
    finally{collecting.current=false;}
  }
  const hasDirect=connected&&live.some(row=>row.offers.length)&&direct.length>0;
  return {cached,live,clock,state:hasDirect?'online':state,lastSync,recognize,collection,collect,directCollectionSupported,
    refresh:()=>refreshRef.current(),setCached};
}
