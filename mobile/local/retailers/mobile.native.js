import {getNetworkStateAsync,NetworkStateType} from 'expo-network';
import {fetch} from 'expo/fetch';
import {CryptoDigestAlgorithm,digestStringAsync} from 'expo-crypto';
import {getCatalogue} from '../store';
import {standaloneCollectors} from './standalone.mjs';

let collectors;
export const directCollectionSupported=true;
export async function collectDirect(wishlist,onProgress,options){
  const repo=await getCatalogue();
  const network=await getNetworkStateAsync();
  if(network.isConnected===false||network.isInternetReachable===false)throw Error('Offline');
  if(await repo.get('collection.wifiOnly') && network.type!==NetworkStateType.WIFI)throw Error('Wi-Fi is required for collection');
  collectors??=standaloneCollectors(repo,fetch,value=>digestStringAsync(CryptoDigestAlgorithm.SHA256,value));
  return collectors.run(wishlist,onProgress,options);
}
