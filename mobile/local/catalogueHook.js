import {useEffect,useRef,useState} from 'react';
import {AppState,Platform} from 'react-native';
import {addNetworkStateListener} from 'expo-network';
import {getCatalogue} from './store';
import {cleanItem,keyFor,localMatches} from './model.mjs';

export const apiBase = () => process.env.EXPO_PUBLIC_BRICKWATCH_API_URL || (Platform.OS==='web'?'':null);

export function useLocalCatalogue(review){
  const [cached,setCached]=useState([]),[live,setLive]=useState([]),[clock,tick]=useState(Date.now);
  const [state,setState]=useState('loading'),[lastSync,setLastSync]=useState(null);
  const refreshRef=useRef(()=>{});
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
        if(alive()){setCached(saved.items);setLastSync(saved.lastSync);if(saved.items.length)setState('offline');}
      }catch{if(alive())setState('offline');}
      if(alive())void refresh();
    })();
    const offline=()=>{
      request?.abort();
      if(alive()){setLive([]);setState('offline');}
    };
    const event=AppState.addEventListener('change',next=>{
      if(next==='active'){offline();void refresh();}
    });
    const network=Platform.OS==='web'?null:addNetworkStateListener(next=>{
      if(next.isConnected===false||next.isInternetReachable===false)offline();
      else if(next.isConnected===true)void refresh();
    });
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
    if(base===null || state!=='online')return {rows:hits,live:[]};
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
      return {rows:[...new Map([...hits,...found].map(row=>[keyFor(row),row])).values()],live:found};
    }catch(error){
      if(signal?.aborted)throw error;
      return {rows:[...new Map([...hits,...knownLive].map(row=>[keyFor(row),row])).values()],live:[]};
    }
  }
  return {cached,live,clock,state,lastSync,recognize,refresh:()=>refreshRef.current(),setCached};
}
