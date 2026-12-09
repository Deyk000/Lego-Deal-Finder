import {useEffect,useRef,useState} from 'react';
import {Platform} from 'react-native';
import {getCatalogue} from '../../local/store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY='brickwatch.wishlist.v1';
const DEVICE='brickwatch.watch-device.v1';
const empty={revision:0,entries:{}};

let registration;
export async function watchDevice(base){
  const token=await AsyncStorage.getItem(DEVICE);
  if(token)return token;
  if(!registration){
    registration=(async()=>{
      const response=await fetch(base+'/wishlist/device',{method:'POST',headers:{'Content-Type':'application/json'}});
      if(!response.ok)throw Error('Device unavailable');
      const value=(await response.json()).token;
      await AsyncStorage.setItem(DEVICE,value);
      return value;
    })().finally(()=>{registration=null;});
  }
  return registration;
}

export function useWishlist(review){
  const [data,setData]=useState(empty),[ready,setReady]=useState(false);
  const pending=useRef([]),writes=useRef(Promise.resolve()),token=useRef(null);
  useEffect(()=>{
    if(review)return;
    let mounted=true;
    async function read(){
      let stored=empty;
      try{
        const repo=await getCatalogue().catch(()=>null);
        const legacy=JSON.parse(await AsyncStorage.getItem(KEY));
        const local=await repo?.get('wishlist').catch(()=>null);
        const value=(local?.revision??-1)>=(legacy?.revision??-1)?local:legacy;
        if(value?.entries && Number.isSafeInteger(value.revision))stored=value;
      }catch{ /* A new or unreadable local store starts empty. */ }
      if(!mounted)return;
      for(const change of pending.current)stored={revision:stored.revision+1,entries:change(stored.entries)};
      pending.current=[];
      setData(stored);setReady(true);
    }
    void read();
    return ()=>{mounted=false;};
  },[review]);

  useEffect(()=>{
    if(!ready || review)return;
    writes.current=writes.current.catch(()=>{}).then(async()=>{
      await Promise.allSettled([
        AsyncStorage.setItem(KEY,JSON.stringify(data)),
        getCatalogue().then(repo=>repo.set('wishlist',data)),
      ]);
    });
    writes.current.catch(()=>{});
  },[data,ready,review]);

  useEffect(()=>{
    const base=process.env.EXPO_PUBLIC_BRICKWATCH_API_URL || (Platform.OS==='web'?'':null);
    if(!ready || !data.revision || review || base===null)return;
    const controller=new AbortController();
    let retry;
    async function sync(){
      try{
        token.current ||= await watchDevice(base);
        if(controller.signal.aborted)return;
        const items=Object.entries(data.entries).map(([number,item])=>({
          number,target_cents:item.target==null?null:Math.round(item.target*100),alerts_enabled:!!item.alert,
        }));
        const response=await fetch(base+'/wishlist',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token.current},
          body:JSON.stringify({revision:data.revision,items}),signal:controller.signal});
        if(response.status===401){token.current=null;await AsyncStorage.removeItem(DEVICE);}
        if(!response.ok)throw Error('Wishlist sync unavailable');
      }catch{if(!controller.signal.aborted)retry=setTimeout(sync,45_000);}
    }
    const start=setTimeout(sync,350);
    return ()=>{controller.abort();clearTimeout(start);clearTimeout(retry);};
  },[data,ready,review]);

  function update(change){
    if(!ready){pending.current.push(change);return;}
    setData(previous=>({revision:previous.revision+1,entries:change(previous.entries)}));
  }
  function restore(value){
    setData(current=>({revision:Math.max(current.revision,value.revision)+1,
      entries:{...value.entries,...current.entries}}));
  }
  return [data.entries,update,restore,review||ready];
}
