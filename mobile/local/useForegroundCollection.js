import {useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {getCatalogue} from './store';
import {directCollectionSupported,inspectDirect,observeCollectionResources} from './retailers/mobile';
import {collectionSettings,collectionSettingsKey,foregroundMode,foregroundRefresh} from './retailers/foreground.mjs';

export function useForegroundCollection({review,wishlist,wishlistReady,cacheReady,activity,collection}){
  const [settings,setSettings]=useState(null),[resources,setResources]=useState(null),[plan,setPlan]=useState(null);
  const [active,setActive]=useState(AppState.currentState==='active'||AppState.currentState===null);
  const settingsRef=useRef(null),gate=useRef(null),wishlistRef=useRef(wishlist);
  wishlistRef.current=wishlist;
  useEffect(()=>{
    if(review||!directCollectionSupported)return;
    let mounted=true;
    gate.current=foregroundRefresh({inspect:inspectDirect,start:activity.start,settled:activity.settled,
      stop:reason=>activity.stop(reason,true),onPlan:value=>{if(mounted)setPlan(value);}});
    const app=AppState.addEventListener('change',state=>{
      setActive(state==='active');
      if(state!=='active')activity.stop('background');
    });
    const remove=observeCollectionResources(value=>{
      setResources(value);
      if(value.online===false)activity.stop('network');
    });
    void getCatalogue().then(repo=>repo.get(collectionSettingsKey)).then(saved=>{
      if(mounted){settingsRef.current=collectionSettings(saved);setSettings(settingsRef.current);}
    }).catch(()=>{});
    return ()=>{mounted=false;gate.current?.dispose();gate.current=null;app.remove();remove();};
  },[review,activity]);
  const wishlistKey=wishlist.join(',');
  const ready=cacheReady&&wishlistReady;
  useEffect(()=>{
    gate.current?.update({active,ready,settings,resources,wishlist:wishlistRef.current});
  },[active,ready,settings,resources,wishlistKey]);
  useEffect(()=>{
    if(review||!directCollectionSupported||!settings||!ready||collection?.state==='working')return;
    let mounted=true;
    const mode=foregroundMode({active,ready,settings,resources});
    void inspectDirect(wishlistRef.current,{includeCatalogue:mode==='all'||(!settings.wifiOnly||resources?.wifi===true)})
      .then(result=>{if(mounted)setPlan(result);}).catch(()=>{});
    return ()=>{mounted=false;};
  },[review,ready,settings,active,resources,wishlistKey,collection?.state]);
  function update(patch){
    if(!settingsRef.current)return;
    const next=collectionSettings({...settingsRef.current,...patch});
    settingsRef.current=next;
    setSettings(next);
    void getCatalogue().then(repo=>repo.set(collectionSettingsKey,next)).catch(()=>{});
  }
  function manual(){
    if(directCollectionSupported){
      if(settingsRef.current?.held){
        // Clear the hold after acquiring the shared in-process runner.
        void activity.start(wishlistRef.current);
        update({held:false});
        return;
      }
      void activity.start(wishlistRef.current);
    }
  }
  function stop(reason){
    activity.stop(reason);
    update({held:true});
  }
  return {settings,plan,update,manual,stop};
}
