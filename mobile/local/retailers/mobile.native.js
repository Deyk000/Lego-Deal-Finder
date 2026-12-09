import {addNetworkStateListener,getNetworkStateAsync,NetworkStateType} from 'expo-network';
import {getPowerStateAsync,addBatteryLevelListener,addBatteryStateListener,addLowPowerModeListener,BatteryState} from 'expo-battery';
import {fetch} from 'expo/fetch';
import {CryptoDigestAlgorithm,digestStringAsync} from 'expo-crypto';
import {getCatalogue} from '../store';
import {standaloneCollectors} from './standalone.mjs';

let collectors;
export const directCollectionSupported=true;
async function nativeCollectors(){
  const repo=await getCatalogue();
  collectors??=standaloneCollectors(repo,fetch,value=>digestStringAsync(CryptoDigestAlgorithm.SHA256,value));
  return collectors;
}
export async function inspectDirect(wishlist,options){
  return (await nativeCollectors()).inspect(wishlist,options);
}
export async function collectDirect(wishlist,onProgress,options){
  const network=await getNetworkStateAsync();
  if(network.isConnected!==true||network.isInternetReachable===false)throw Error('Offline');
  if(!options.automatic&&await (await getCatalogue()).get('collection.wifiOnly') && network.type!==NetworkStateType.WIFI)
    throw Error('Wi-Fi is required for collection');
  return (await nativeCollectors()).run(wishlist,onProgress,options);
}

export function observeCollectionResources(listener){
  let active=true;
  const resources={online:null,wifi:false,charging:null,level:-1,lowPower:false,powerReady:false};
  const update=patch=>{if(active){Object.assign(resources,patch);listener({...resources});}};
  const network=state=>update({online:state.isConnected===true&&state.isInternetReachable!==false,wifi:state.type===NetworkStateType.WIFI});
  const battery=state=>update({charging:[BatteryState.CHARGING,BatteryState.FULL].includes(state)});
  let networkEvent=false;
  const subs=[addNetworkStateListener(state=>{networkEvent=true;network(state);}),
    addBatteryLevelListener(event=>update({level:event.batteryLevel})),
    addBatteryStateListener(event=>battery(event.batteryState)),
    addLowPowerModeListener(event=>update({lowPower:event.lowPowerMode}))];
  getNetworkStateAsync().then(state=>{if(!networkEvent)network(state);}).catch(()=>{});
  void getPowerStateAsync().then(state=>{
    if(!active)return;
    update({level:state.batteryLevel,lowPower:state.lowPowerMode,powerReady:true,
      charging:[BatteryState.CHARGING,BatteryState.FULL].includes(state.batteryState)});
  }).catch(()=>{});
  return ()=>{active=false;for(const sub of subs)sub.remove();};
}
