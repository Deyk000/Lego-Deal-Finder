import {cleanItem,keyFor} from './model.mjs';

const MAX_TEXT=24*1024*1024;
const format='brickwatch.catalogue';
const kinds={
  listing:['source','retailer','url','set_number','variant'],
  lifecycle:['set_number','variant','region','checked','valid_until','url','digest','state','store_status','gtin','upc','sku'],
  observation:['listing_key','checked','valid_until','state','price_eur_cents','shipping_eur_cents','verified_direct','unconditional_new','digest','gtin'],
  schedule:['source','url','number','lego_url','due','failures','last_checked','result'],
};
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const kindsAllowed=Object.keys(kinds);

function cleanArchive(entry){
  if(!record(entry)||!kindsAllowed.includes(entry.kind)||typeof entry.key!=='string'||
      !entry.key||entry.key.length>1400||!record(entry.payload))throw Error('Invalid archive record');
  const payload={};
  for(const field of kinds[entry.kind]){
    const value=entry.payload[field];
    if(value==null) continue;
    if(typeof value==='string' && value.length<=1000 || integer(value) || typeof value==='boolean')payload[field]=value;
    else throw Error('Invalid archive field');
  }
  if(['lifecycle','observation'].includes(entry.kind) &&
      (!integer(payload.checked)||!integer(payload.valid_until)||payload.valid_until<payload.checked))throw Error('Invalid evidence dates');
  if(entry.kind==='observation'&&(!payload.listing_key||
      (payload.price_eur_cents!=null && (!integer(payload.price_eur_cents)||payload.price_eur_cents===0))))
    throw Error('Invalid observation');
  return {kind:entry.kind,key:entry.key,payload};
}

function cleanWishlist(value){
  if(value==null)return null;
  if(!record(value)||!integer(value.revision)||value.revision>=Number.MAX_SAFE_INTEGER-1||!record(value.entries)||
      Object.keys(value.entries).length>250)throw Error('Invalid wishlist');
  return {revision:value.revision,entries:Object.fromEntries(Object.entries(value.entries).map(([id,entry])=>{
    if(!/^\d{4,7}$/.test(id)||!record(entry)||!record(entry.product)||
      (entry.target!=null && (!Number.isFinite(entry.target)||entry.target<=0||entry.target>=1e6)))
      throw Error('Invalid wishlist entry');
    const p=entry.product;
    const product=cleanItem({set_number:id,name:p.name,theme:p.theme,gtin:p.gtin,
      status:p.status,image_url:p.photos?.[0]?.uri,offers:[]});
    return [id,{target:entry.target??null,alert:entry.alert===true,product:{
      id,name:product.name,theme:product.theme,gtin:product.gtin,status:product.status,
      photos:product.image_url?[{uri:product.image_url}]:[],
    }}];
  }))};
}

export function cleanBundle(bundle){
  if(!record(bundle)||!Array.isArray(bundle.items)||bundle.items.length>20000||
      !Array.isArray(bundle.archive)||bundle.archive.length>150000)throw Error('Invalid catalogue backup');
  const items=bundle.items.map(cleanItem);
  if(new Set(items.map(keyFor)).size!==items.length)throw Error('Duplicate canonical identity');
  const archive=bundle.archive.map(cleanArchive);
  if(new Set(archive.map(row=>row.kind+'\0'+row.key)).size!==archive.length)throw Error('Duplicate archive record');
  const listingKeys=new Set(archive.filter(row=>row.kind==='listing').map(row=>row.key));
  if(archive.some(row=>row.kind==='observation'&&!listingKeys.has(row.payload.listing_key)))
    throw Error('Observation references a missing retailer listing');
  return {items,archive,wishlist:cleanWishlist(bundle.wishlist),settings:record(bundle.settings)?
    {night:bundle.settings.night===true,bg:bundle.settings.bg===true}:null};
}

export async function encodeBundle(bundle,sha256){
  const payload=JSON.stringify(cleanBundle(bundle));
  if(payload.length>MAX_TEXT)throw Error('Backup exceeds the import limit');
  return JSON.stringify({format,version:1,sha256:await sha256(payload),payload});
}

export async function decodeBundle(text,sha256){
  if(typeof text!=='string'||text.length>2*MAX_TEXT)throw Error('Backup exceeds the import limit');
  const envelope=JSON.parse(text);
  if(!record(envelope)||envelope.format!==format||envelope.version!==1||
    typeof envelope.payload!=='string'||envelope.payload.length>MAX_TEXT||
    !/^[0-9a-f]{64}$/.test(envelope.sha256))throw Error('Unsupported catalogue backup');
  if(await sha256(envelope.payload)!==envelope.sha256)throw Error('Backup integrity check failed');
  return cleanBundle(JSON.parse(envelope.payload));
}
