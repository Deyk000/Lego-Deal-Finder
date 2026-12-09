import {useEffect,useState} from 'react';
import {Directory,File,Paths} from 'expo-file-system';
import {CryptoDigestAlgorithm,digestStringAsync} from 'expo-crypto';
import {fetch} from 'expo/fetch';
import {officialThumbnail,photoQueue} from './photoPolicy.mjs';

const cacheName='brickwatch-official-images-v1';
const directory=new Directory(Paths.document,cacheName);
const previous=new Directory(Paths.cache,cacheName);
const maxBytes=96*1024*1024, perPhoto=1024*1024;
const queue=photoQueue(2);
const blockedUntil=new Map();

async function download(url){
  const controller=new AbortController();
  const deadline=setTimeout(()=>controller.abort(),6000);
  try{
    const response=await fetch(url,{signal:controller.signal,redirect:'error'});
    if([404,410].includes(response.status))return {missing:true};
    if(!response.ok||Number(response.headers.get('content-length'))>perPhoto||
       !response.headers.get('content-type')?.startsWith('image/')||!response.body)return null;
    const reader=response.body.getReader(), chunks=[];
    let size=0;
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>perPhoto){await reader.cancel();return null;}
      chunks.push(value);
    }
    const bytes=new Uint8Array(size);
    let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    return bytes.length?{bytes}:null;
  }finally{controller.abort();clearTimeout(deadline);}
}

async function remember(url,file,approvedOriginal){
  if(file.exists&&file.size>0)return file.uri;
  if((blockedUntil.get(url)??0)>Date.now())return null;
  let result=await download(url).catch(()=>null);
  if(!result){
    await new Promise(resolve=>setTimeout(resolve,900));
    result=await download(url).catch(()=>null);
  }
  if(!result?.bytes&&approvedOriginal!==url){
    const fallback=await download(approvedOriginal).catch(()=>null);
    result=fallback;
  }
  const bytes=result?.bytes;
  if(!bytes){blockedUntil.set(url,Date.now()+(result?.missing?24*60:10)*60*1000);return null;}
  blockedUntil.delete(url);
  directory.create({intermediates:true,idempotent:true});
  const files=directory.list().filter(entry=>entry instanceof File)
    .sort((a,b)=>(a.modificationTime||0)-(b.modificationTime||0));
  let size=files.reduce((sum,entry)=>sum+entry.size,0);
  while(size+bytes.length>maxBytes&&files.length){
    const oldest=files.shift();size-=oldest.size;oldest.delete();
  }
  const temporary=new File(directory,file.name+'.tmp');
  try{
    temporary.create({overwrite:true});temporary.write(bytes);
    if(file.exists)file.delete();
    temporary.move(file);
  }finally{if(temporary.uri!==file.uri&&temporary.exists)temporary.delete();}
  return file.uri;
}

export function useLocalPhoto(source,offline,enabled=true){
  const url=source?.uri;
  const [cached,setCached]=useState(null);
  const thumbnail=officialThumbnail(url);
  useEffect(()=>{
    if(!thumbnail||!enabled)return;
    let mounted=true,request;
    void (async()=>{
      const key=await digestStringAsync(CryptoDigestAlgorithm.SHA256,url);
      if(!mounted)return;
      const file=new File(directory,key+'.jpg'), legacy=new File(previous,key+'.jpg');
      if(file.exists&&file.size>0){setCached({url,uri:file.uri});return;}
      if(legacy.exists&&legacy.size>0){setCached({url,uri:legacy.uri});if(offline)return;}
      if(offline)return;
      request=queue(thumbnail,()=>remember(thumbnail,file,url));
      const uri=await request.promise;
      if(mounted&&uri)setCached({url,uri});
    })().catch(()=>{});
    return ()=>{mounted=false;request?.release();};
  },[url,thumbnail,offline,enabled]);
  if(!enabled)return null;
  return thumbnail?(cached?.url===url?{uri:cached.uri}:null):source;
}
