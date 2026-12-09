import {officialThumbnail} from './photoPolicy.mjs';

export function useLocalPhoto(source,_offline,enabled=true){
  if(!enabled)return null;
  const uri=officialThumbnail(source?.uri);
  return uri?{uri}:source;
}
