import {useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {emptySession,restoreShopSession} from './session.mjs';

const storageKey='brickwatch.shop.session.v1';
let writes=Promise.resolve();
const save = session => {
  const encoded=JSON.stringify(session);
  writes=writes.then(()=>AsyncStorage.setItem(storageKey,encoded)).catch(()=>{});
};

export function useShopSession(review){
  const [session,setSession]=useState(emptySession),[ready,setReady]=useState(review);
  const latest=useRef(emptySession),dirty=useRef(false),timer=useRef(null);
  useEffect(()=>{
    if(review)return;
    let mounted=true;
    void writes.then(()=>AsyncStorage.getItem(storageKey)).then(raw=>{
      if(!mounted||dirty.current)return;
      latest.current=restoreShopSession(raw?JSON.parse(raw):null);
      setSession(latest.current);
    }).catch(()=>{}).finally(()=>{if(mounted)setReady(true);});
    const flush=()=>{clearTimeout(timer.current);if(dirty.current)save(latest.current);};
    const listener=AppState.addEventListener('change',state=>{if(state!=='active')flush();});
    return ()=>{mounted=false;listener.remove();flush();};
  },[review]);
  function update(patch){
    const next=typeof patch==='function'?patch(latest.current):{...latest.current,...patch};
    if(next===latest.current)return;
    latest.current=next;
    dirty.current=true;
    setSession(next);
    if(!review)save(next);
  }
  function rememberScroll(key,y){
    const rounded=Math.max(0,Math.floor(y));
    if(!Number.isFinite(rounded)||(latest.current.offsets[key]??0)===rounded)return;
    const offsets={...latest.current.offsets};
    delete offsets[key];
    offsets[key]=rounded;
    latest.current={...latest.current,offsets:Object.fromEntries(Object.entries(offsets).slice(-32))};
    dirty.current=true;
    if(!review){
      clearTimeout(timer.current);
      timer.current=setTimeout(()=>save(latest.current),160);
    }
  }
  return {session,ready,update,rememberScroll};
}
