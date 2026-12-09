import {CollectionStopped,EvidenceWithheld} from './collectionErrors.mjs';
import {captures,entities} from './markup.mjs';
import {europeanProof} from './european.mjs';
import {collectionInterval} from './collection.mjs';

const sitemap='https://www.lego.com/sitemap-productPage-en-DE0.xml';

export function officialIndex(xml) {
  if (!/<urlset\b/.test(xml) || /<!DOCTYPE/i.test(xml)) throw Error('Invalid regional LEGO sitemap');
  const urls={};
  for(const entry of captures(xml,/<loc>([^<]+)<\/loc>/g)){
    const url=entities(entry.trim());
    const number=/^https:\/\/www\.lego\.com\/en-de\/product\/[a-z\d-]+-(\d{4,7})$/.exec(url)?.[1];
    if(number)urls[number]=Object.hasOwn(urls,number)&&urls[number]!==url?null:url;
  }
  if(!Object.values(urls).some(Boolean))throw Error('Regional LEGO sitemap has no recognizable products');
  return urls;
}

export function legoCatalogue(http, preferences, clock, sha256,allowBulk=()=>true) {
  let registry;
  async function index(){
    registry??=await preferences.get('discovery.lego.de');
    if(!registry || registry.checked+collectionInterval<=clock()){
      if(!allowBulk()){
        if(registry)return registry.urls;
        throw new CollectionStopped('wifi_required');
      }
      const capture=await http.get(sitemap,24*1024*1024,registry?.validators);
      if(capture.url!==sitemap || capture.checked+collectionInterval<=clock())throw Error('Regional discovery sitemap is stale');
      registry={checked:capture.checked,validators:capture.validators,
        urls:capture.notModified?registry.urls:officialIndex(capture.body)};
      await preferences.set('discovery.lego.de',registry);
    }
    return registry.urls;
  }
  async function known(number,ean){
    const saved=await preferences.get('lifecycle.direct.'+number);
    return saved?.gtin===ean?saved:null;
  }
  return {index,known,async verify(number,ean=null){
    const key='lifecycle.direct.'+number;
    const saved=ean?await known(number,ean):await preferences.get(key);
    if(saved?.gtin&&saved.checked<=clock()&&saved.valid_until>clock())return saved;
    const url=(await index())[number];
    if(!url)throw new EvidenceWithheld('lifecycle');
    const official=await http.get(url,4*1024*1024);
    if(official.url!==url)throw new EvidenceWithheld('identity');
    const brickset=await http.get(`https://brickset.com/sets/${number}-1`);
    let proof;
    try{proof=europeanProof(official,brickset,number,clock());}
    catch(error){throw new EvidenceWithheld(/identity|barcode|sku|identifier|variant/i.test(error.message)?'identity':'lifecycle');}
    proof.digest=await sha256(JSON.stringify([official.body,brickset.body]));
    proof.store_status='E_AVAILABLE';
    if(ean&&proof.gtin!==ean)throw new EvidenceWithheld('identity');
    await preferences.set(key,proof);
    return proof;
  }};
}
