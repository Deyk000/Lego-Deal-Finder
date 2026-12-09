import {CryptoDigestAlgorithm,digestStringAsync} from 'expo-crypto';
import {getCatalogue} from './store';
import {decodeBundle,encodeBundle} from './portable.mjs';
import {readBackup,shareBackup} from './files';

const hash=value=>digestStringAsync(CryptoDigestAlgorithm.SHA256,value);
export async function exportBackup(){
  const repository=await getCatalogue();
  await shareBackup(await encodeBundle(await repository.snapshot(),hash));
}

export async function importBackup(){
  const raw=await readBackup();
  if(raw===null)return null;
  const bundle=await decodeBundle(raw,hash);
  const repository=await getCatalogue();
  const items=await repository.import(bundle);
  return {items,wishlist:await repository.get('wishlist'),settings:await repository.get('appearance')};
}
