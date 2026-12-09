import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {catalogueRepository} from '../mobile/local/repository.mjs';
import {SourcePause} from '../mobile/local/retailers/collection.mjs';
import {bricks} from '../mobile/local/retailers/bricks.mjs';
import {comsed} from '../mobile/local/retailers/comsed.mjs';
import {ozone} from '../mobile/local/retailers/ozone.mjs';
import {combineLive} from '../mobile/local/retailers/liveOffers.mjs';
import {officialIndex} from '../mobile/local/retailers/officialIndex.mjs';
import {publicReader,robotsRules} from '../mobile/local/retailers/publicReader.mjs';
import {standaloneCollectors} from '../mobile/local/retailers/standalone.mjs';
import {localMatches,mergeItem,keyFor} from '../mobile/local/model.mjs';
import {decodeBundle,encodeBundle} from '../mobile/local/portable.mjs';

const now=1796788800,number='10281',ean='5702016914177';
const lego='https://www.lego.com/en-de/product/bonsai-tree-10281';
const brickset='https://brickset.com/sets/10281-1/Bonsai-Tree';
const comsedUrl='https://comsed.net/lego-icons-10281-bonsai';
const ozoneUrl='https://www.ozone.bg/product/lego-test-10281/';
const bricksUrl='https://bricks.bg/icons/51-10281-lego-bonsai.html';
const schema=name=>'https://schema.org/'+name;
const script=value=>`<script type="application/ld+json">${JSON.stringify(value)}</script>`;
const canonical=url=>`<link rel="canonical" href="${url}">`;
const sitemap=urls=>'<urlset>'+urls.map(url=>`<url><loc>${url}</loc></url>`).join('')+'</urlset>';
const shipping='<a href="https://comsed.net/доставка">Доставка</a>';
const attrs=offer=>Object.entries(offer).map(([field,value])=>`<meta itemprop="${field}" content="${value}">`).join('');
const offerBase={priceCurrency:'EUR',price:'49.9000',itemCondition:schema('NewCondition'),availability:schema('InStock')};
const comsedPage=(offer={...offerBase,url:comsedUrl})=>canonical(comsedUrl)+script({'@type':'Product',url:comsedUrl,sku:'0010281',productID:'0010281',name:'LEGO Bonsai 10281',brand:'LEGO',gtin8:ean,offers:[offer]})+
  attrs({priceCurrency:offer.priceCurrency,price:offer.price})+'<span class="availability available"><b>В наличност</b></span><button id="button-cart"></button><div class="date-promo"></div>'+shipping;
const ozonePage=script({'@type':'Product',mpn:number,name:'Bonsai (10281)',brand:{name:'LEGO'},offers:{...offerBase,url:ozoneUrl,price:'59.90',seller:{name:'Ozone.bg'}}})+
  `<tr><th>Каталожен номер</th><td>${number}</td></tr><tr><th>Баркод</th><td>${ean}</td></tr>`+
  '<p class="availability in-stock stock_tooltip" id="availability-holder">На склад</p>'+
  '<p class="type-of-delivery address-delivery"><span class="delivery-type">Доставка</span><span class="delivery-dates">от <span>11.12.2026</span></span></p>'+
  '<a class="button checkout-color add-to-cart product_cart_12" href="javascript:;" onclick="productAddToCartForm.submit(this)">Купи</a>'+
  '<span class="price" id="product-price-12">59<span class="precision">,90</span> €</span>';
const bricksPage=canonical(bricksUrl)+'<div class="tab-pane fade"id="product-details" data-product="'+
  JSON.stringify({reference:number,condition:'new',quantity:1,available_for_order:'1',available_date:'0000-00-00',show_price:'1',price:'69,90 €',price_amount:69.9}).replace(/"/g,'&quot;')+'">'+
  `<li><strong>Баркод (EAN):</strong> ${ean}</li><li><strong>Номер на комплекта:</strong>${number}</li>`+
  '<form action="https://bricks.bg/kolichka" method="post" id="add-to-cart-or-refresh"><button data-button-action="add-to-cart"></button></form>'+
  '<span id="product-availability"><span class="product-available">Наличен</span></span><a href="https://bricks.bg/content/1-delivery">Доставка</a>';
const legoBody=script({'@type':'Product','@id':lego,productId:number,sku:'6353427',name:'Bonsai Tree',brand:{name:'LEGO®'},
  offers:{...offerBase,url:lego,seller:{name:'LEGO'}},image:'https://www.lego.com/cdn/cs/set/assets/abc/10281_Prod.png'})+
  '<script id="__NEXT_DATA__">'+JSON.stringify({props:{pageProps:{initProps:{locale:'en-DE'},__APOLLO_STATE__:{
    'SingleVariantProduct:1':{productCode:number,pdpPath:'/en-de/product/bonsai-tree-10281',variant:{__ref:'ProductVariant:6353427'}},
    'ProductVariant:6353427':{sku:'6353427',attributes:{availabilityStatus:'E_AVAILABLE',availabilityText:'Available now',canAddToBag:true},
      listPrice:{currencyCode:'EUR',centAmount:6999},price:{currencyCode:'EUR'}},
  }}}})+'</script>';
const bricksetBody=canonical(brickset)+`<dt>LEGO item numbers</dt><dd>EU: <b>6353427</b></dd><dt>Barcodes</dt><dd>EAN: <span>${ean}</span></dd>`+
  '<dt>Launch/exit</dt><dd>01 Jan 21 - {t.b.a}</dd><dt>Theme</dt><dd>Icons</dd>';

function memoryRepository(){
  const items=new Map(),archive=new Map(),prefs=new Map(),direct=new Map();
  return catalogueRepository({items:async()=>[...items.values()],archive:async()=>[...archive.values()],
    direct:async()=>[...direct.values()],preference:async key=>prefs.get(key),async write(value){
      for(const row of value.rows??[])items.set(keyFor(row),mergeItem(items.get(keyFor(row)),row,value.historical));
      for(const row of value.archive??[])archive.set(row.kind+row.key,row);
      for(const [key,pref] of Object.entries(value.prefs??{}))prefs.set(key,pref);
      if(value.direct)direct.set(value.direct.url,value.direct);
    }});
}
const hash=value=>createHash('sha256').update(value).digest('hex');

test('standalone discovery and price parsers follow retailer-specific policy and strict stock',()=>{
  assert.deepEqual(comsed.discover(sitemap([comsedUrl])).candidates,[[comsedUrl,number]]);
  assert.equal(comsed.inspect(comsedPage(),comsedUrl,number,now).cents,4990);
  assert.equal(comsed.inspect(comsedPage().replace(shipping,''),comsedUrl,number,now).state,'unknown');
  assert.throws(()=>comsed.inspect(comsedPage({...offerBase,url:comsedUrl,price:'49.9001'}),comsedUrl,number,now),/EUR price/);
  assert.equal(ozone.discover(`<a href="${ozoneUrl}"></a><a href="${ozone.discovery}?p=2"></a>`).next,ozone.discovery+'?p=2');
  assert.equal(ozone.inspect(ozonePage,ozoneUrl,number,now).cents,5990);
  assert.equal(ozone.inspect(ozonePage.replace('address-delivery','store-pickup'),ozoneUrl,number,now).state,'unknown');
  assert.throws(()=>ozone.inspect(ozonePage,ozoneUrl,'42234',now),/Unmatched/);
  assert.equal(bricks.inspect(bricksPage,bricksUrl,number,now).cents,6990);
  assert.equal(bricks.inspect(bricksPage.replace('data-button-action="add-to-cart"','disabled data-button-action="add-to-cart"'),bricksUrl,number,now).state,'unknown');
  assert.equal(bricks.discover(`<a href="${bricksUrl}"></a><a href="/10-icons"></a>`).next,'https://bricks.bg/10-icons');
  assert.equal(officialIndex(sitemap([lego,lego.replace('bonsai-tree','other'),'https://www.lego.com/en-de/product/example-12345']))[number],null,{message:'ambiguous candidates are excluded'});
});

test('reader respects robots rules and persisted Retry-After before requesting again',async()=>{
  const policy=robotsRules('User-agent: *\nDisallow: /product/*\nAllow: /product/yes/$\nCrawl-delay: 5');
  assert.equal(policy.delay,5);
  assert(policy.allows('/product/yes/'));
  assert(!policy.allows('/product/no/'));
  const prefs=new Map(),visited=[];
  const fetcher=async url=>{visited.push(url);return url.endsWith('/robots.txt')?new Response('User-agent: *\nAllow: /'):
    new Response(null,{status:429,headers:{'Retry-After':'3600'}});};
  const preferences={get:key=>prefs.get(key),set:(key,value)=>prefs.set(key,value)};
  for(let i=0;i<2;i++){
    const http=publicReader({fetcher,preferences,clock:()=>now,sleep:async()=>{}});
    await assert.rejects(http.get(comsedUrl),error=>error instanceof SourcePause&&error.retryAt===now+3600);
  }
  assert.equal(visited.length,2);
});

test('manual service creates discoverable live offers, history and deals without a Python API',async()=>{
  const fixture=new Map([
    ['https://www.lego.com/sitemap-productPage-en-DE0.xml',sitemap([lego])],[comsed.discovery,sitemap([comsedUrl])],
    [ozone.discovery,`<a href="${ozoneUrl}"></a>`],[bricks.discovery,`<a href="${bricksUrl}"></a>`],
    [comsedUrl,comsedPage()],[ozoneUrl,ozonePage],[bricksUrl,bricksPage],[lego,legoBody],[brickset,bricksetBody],
  ]);
  const visited=[];
  const fetcher=async url=>{
    visited.push(url);
    const headers={date:new Date(now*1000).toUTCString()};
    if(url.endsWith('/robots.txt'))return new Response('User-agent: *\nAllow: /',{headers});
    if(url==='https://brickset.com/sets/10281-1')return new Response(null,{status:302,headers:{location:brickset}});
    if(!fixture.has(url))throw Error('Unexpected request '+url);
    return new Response(fixture.get(url),{headers});
  };
  const repository=memoryRepository();
  const collector=standaloneCollectors(repository,fetcher,hash,()=>now,async()=>{});
  const report=await collector.run([number],()=>{});
  assert.deepEqual(report.map(row=>[row.discovered,row.qualified]),[[1,1],[1,1],[1,1]]);
  assert.equal(visited.filter(value=>value===brickset).length,1);
  const {items}=await repository.read();
  const direct=await repository.direct();
  assert.equal(localMatches(items,[],[ean])[0].name,'Bonsai Tree');
  const [present]=combineLive(items,[],direct,now);
  assert.deepEqual(present.offers.map(offer=>offer.price_eur_cents),[4990,5990,6990]);
  assert.equal(present.price_history[0].price_eur_cents,4990);
  assert.equal(present.deal.basis,'lego_list_price_de');
  assert.equal(combineLive(items,[],direct,now+3600)[0].offers.length,0);
  const imported=memoryRepository();
  await imported.import(await decodeBundle(await encodeBundle(await repository.snapshot(),hash),hash));
  assert.equal((await imported.read()).items.length,1);
  assert.equal((await imported.direct()).length,0);
  assert.equal(combineLive(items,[],await imported.direct(),now).length,0);
});

test('new stock removal suppresses the same API listing without suppressing a newer successful capture',()=>{
  const offer={url:comsedUrl,retailer:'COMSED',checked:now-50,valid_until:now+50,price_eur_cents:4990,shipping_eur_cents:null};
  const set={set_number:number,variant:'standard',gtin:ean,offers:[offer],price_history:[]};
  const removal={number,url:comsedUrl,checked:now-25,offer:null};
  assert.deepEqual(combineLive([], [set], [removal],now)[0].offers,[]);
  assert.deepEqual(combineLive([], [set], [{...removal,checked:now-60}],now)[0].offers,[offer]);
  const otherBarcode={...removal,offer,gtin:'5702017814643'};
  assert.deepEqual(combineLive([set], [], [otherBarcode],now)[0].offers,[]);
  assert.equal(combineLive([{...set,status:'retired'}], [], [{...otherBarcode,gtin:ean}],now).length,0);
});
