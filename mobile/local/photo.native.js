import {useEffect,useState} from 'react';
import {Directory,File,Paths} from 'expo-file-system';
import {CryptoDigestAlgorithm,digestStringAsync} from 'expo-crypto';

const directory=new Directory(Paths.cache,'brickwatch-official-images-v1');
const maxBytes=12*1024*1024, perPhoto=1024*1024;
const inProgress=new Map();
let work=Promise.resolve();

async function remember(url, offline){
  const source=new URL(url);
  if(source.origin!=='https://www.lego.com'||!source.pathname.startsWith('/cdn/cs/set/assets/'))return null;
  const key=await digestStringAsync(CryptoDigestAlgorithm.SHA256,url);
  directory.create({intermediates:true,idempotent:true});
  const file=new File(directory,key+'.jpg');
  if(file.exists)return file.uri;
  if(offline)return null;
  if(inProgress.has(url))return inProgress.get(url);
  if(inProgress.size>=12)return null;
  const task=work.then(async()=>{
    if(file.exists)return file.uri;
    source.searchParams.set('width','480');source.searchParams.set('format','jpg');
    const controller=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),6000);
    let response,bytes;
    try{
      response=await fetch(source.href,{signal:controller.signal});
      if(!response.ok||Number(response.headers.get('content-length'))>perPhoto||
        !(response.headers.get('content-type')||'').startsWith('image/'))return null;
      bytes=new Uint8Array(await response.arrayBuffer());
    }finally{clearTimeout(deadline);}
    if(!bytes.length||bytes.length>perPhoto)return null;
    const files=directory.list().filter(entry=>entry instanceof File)
      .sort((a,b)=>(a.modificationTime||0)-(b.modificationTime||0));
    let size=files.reduce((sum,entry)=>sum+entry.size,0);
    while(size+bytes.length>maxBytes&&files.length){
      const oldest=files.shift();size-=oldest.size;oldest.delete();
    }
    file.create({overwrite:true});file.write(bytes);
    return file.uri;
  }).catch(()=>null).finally(()=>inProgress.delete(url));
  inProgress.set(url,task);
  work=task;
  return task;
}

export function useLocalPhoto(source,offline){
  const url=source?.uri;
  const [cached,setCached]=useState(null);
  useEffect(()=>{
    if(!url)return;
    let mounted=true;
    remember(url,offline).then(uri=>{if(mounted&&uri)setCached({url,uri});}).catch(()=>{});
    return ()=>{mounted=false;};
  },[url,offline]);
  return cached?.url===url&&cached?.uri?{uri:cached.uri}:source;
}
