import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {bravoAdapter} from '../mobile/local/retailers/bravoAdapter.mjs';
import {bravoCollection, bravoProductUrl, discoverBravoPage} from '../mobile/local/retailers/bravostore.mjs';
import {collectedSnapshot, retailerCollection, SourcePause, wishlistInterval} from '../mobile/local/retailers/collection.mjs';
import {decodeBundle,encodeBundle} from '../mobile/local/portable.mjs';

const now = 1796788800;
const url = bravoProductUrl('/products/10281-bonsai');
const second = bravoProductUrl('/products/lego-accessory');
const lego = 'https://www.lego.com/en-de/product/bonsai-tree-10281';
const brickset = 'https://brickset.com/sets/10281-1/Bonsai-Tree';
const page2 = bravoCollection+'?page=2';
const sha256 = value=>createHash('sha256').update(value).digest('hex');
const adapter = bravoAdapter(sha256);
const grid = (inner,after='')=>`<a href="/products/unrelated-header">Header</a><ul id="product-grid">${inner}</ul>${after}`;
const card = value=>`<li><a href="${value}">Product</a></li>`;
const link = (href,rel='')=>`<a href="${href}" rel="${rel}">Page</a>`;

function fixture(overrides={}, availability='E_AVAILABLE') {
  const product = {'@type':'Product','@id':lego, productId:'10281',sku:'6353427',name:'Bonsai Tree',brand:{name:'LEGO®'},
    image:'https://www.lego.com/cdn/cs/set/assets/abc/10281_Prod.png',offers:{availability:'https://schema.org/InStock',
      url:lego,priceCurrency:'EUR',seller:{name:'LEGO'},itemCondition:'https://schema.org/NewCondition'}};
  const state = {props:{pageProps:{initProps:{locale:'en-DE'},__APOLLO_STATE__:{
    'SingleVariantProduct:1':{productCode:'10281',pdpPath:'/en-de/product/bonsai-tree-10281',
      variant:{__ref:'ProductVariant:6353427'},brandCategory:{name:'Icons',url:'/en-de/themes/icons'}},
    'ProductVariant:6353427':{sku:'6353427',attributes:{availabilityStatus:availability,availabilityText:'Available now',canAddToBag:true}},
  }}}};
  const official = {url:lego,checked:now-110,body:`<script type="application/ld+json">${JSON.stringify(product)}</script>
    <script id="__NEXT_DATA__" type="application/json">${JSON.stringify(state)}</script>`};
  const catalogue = {url:brickset,checked:now-90,body:`<link rel="canonical" href="${brickset}">
    <dt>LEGO item numbers</dt><dd>EU: <b>6353427</b></dd><dt>Barcodes</dt><dd>EAN: <span>5702016914177</span></dd>
    <dt>Launch/exit</dt><dd>01 Jan 21 - {t.b.a}</dd><dt>Theme</dt><dd>Icons</dd>`};
  return {official,brickset:catalogue,product:{url,number:'10281',brand:'LEGO',kind:'set',condition:'new',market:'BG',
    variant:'standard',variantId:'1234',ean:'5702016914177',checked:now-30,stock:'in_stock',deliveryToBulgaria:true,
    onlineOrderable:true,unconditional:true,currency:'EUR',price:'49.90',...overrides}};
}

test('discovery scopes links to the Sofia product grid and follows only sequential pages',()=>{
  const a = grid(card('/collections/lego-store-sofia/products/10281-bonsai')+card(url)+card('https://other.invalid/products/foreign')+card('/products/variant?variant=42'),link('?page=2','next'));
  assert.deepEqual(discoverBravoPage(a,bravoCollection,bravoCollection),{candidates:[url],next:page2});
  assert.deepEqual(discoverBravoPage(grid(card(second)),page2,page2),{candidates:[second],next:null});
  assert.throws(()=>discoverBravoPage(grid(card(url),link(bravoCollection+'?page=3','next')),bravoCollection,bravoCollection),/next link/);
  assert.throws(()=>discoverBravoPage(grid(card(url)),bravoCollection,'https://lego.bravostore.bg/collections/all'),/Unexpected/);
  assert.throws(()=>discoverBravoPage('<h1>Challenge</h1>',bravoCollection,bravoCollection),/product grid/);
});

test('only exact current Bulgarian delivery and European lifecycle evidence can produce a price',async()=>{
  const recorded = await adapter.verify(fixture(),url,now);
  assert.equal(recorded.offer.price_eur_cents,4990);
  assert.equal(recorded.offer.valid_until,now-30+3600);
  assert.equal(recorded.item.theme,'Icons');
  assert.equal(recorded.archive[1].payload.gtin,'5702016914177');
  for (const stock of ['physical_only','pickup_only','preorder','out_of_stock']) {
    const result = await adapter.verify(fixture({stock}),url,now);
    assert.equal(result.offer,null);
    assert.deepEqual(result.item.price_history,[]);
  }
  for (const change of [{onlineOrderable:false},{deliveryToBulgaria:false},{unconditional:false}]) {
    assert.equal((await adapter.verify(fixture(change),url,now)).offer,null);
  }
  for (const change of [{checked:now-3600},{condition:'used'},{market:'DE'},{variant:'bundle'},{currency:'BGN'},{ean:'5702017814643'}]) {
    await assert.rejects(adapter.verify(fixture(change),url,now));
  }
  await assert.rejects(adapter.verify(fixture({},'R_RETIRED'),url,now),/regional lifecycle/);
  const wrong = fixture();
  wrong.brickset.body = wrong.brickset.body.replace('6353427','1111111');
  await assert.rejects(adapter.verify(wrong,url,now),/identifiers/);
  assert.deepEqual(await adapter.verify({product:{url,market:'BG',checked:now-10,kind:'accessory'}},url,now),
    {number:null,checked:now-10,item:null,offer:null,archive:[]});
});

test('the authorized reader resumes pagination, honors pauses and checks wishlist listings sooner',async()=>{
  let time=now, persisted=null;
  const visits=[];
  const store={read:async()=>structuredClone(persisted),write:async(_,state)=>{persisted=structuredClone(state);}};
  let pause=true;
  const reader={authorized:true,
    async page(target){visits.push(target);return {url:target,body:target===bravoCollection?grid(card(url),link(page2,'next')):grid(card(second))};},
    async product(target){
      visits.push(target);
      if (pause){pause=false;throw new SourcePause('HTTP 429',time+1800);}
      if (target===second)return {product:{url:second,checked:time-2,market:'BG',kind:'accessory'}};
      const sample=fixture({checked:time-2});
      sample.official.checked=time-10;sample.brickset.checked=time-9;
      return sample;
    },
  };
  let service=retailerCollection(adapter,store,reader,()=>time);
  const simultaneous=service.run();
  assert.equal(simultaneous,service.run());
  assert.equal((await simultaneous).pages,1);
  assert.equal((await service.run()).state,'paused');
  assert.equal(persisted.cursor,page2);
  service=retailerCollection(adapter,store,reader,()=>time);
  assert.equal((await service.run()).state,'paused');
  time+=1801;
  assert.equal((await service.run()).qualified,1);
  assert.equal((await service.run()).checked,1);
  assert.deepEqual(visits,[bravoCollection,url,url,page2,second]);
  time+=wishlistInterval;
  assert.equal((await service.run({wishlist:['10281']})).qualified,1);
  assert.equal((await retailerCollection(adapter,store,{authorized:false},()=>time).run()).state,'authorization_required');
});

test('verified observations export a sanitized portable catalogue with deduplicated historical minima',async()=>{
  const old = await adapter.verify(fixture({price:'39.90',checked:now-500}),url,now);
  const latest = await adapter.verify(fixture({price:'59.90',checked:now-100,token:'private'}),url,now);
  const payload = collectedSnapshot([old,latest,latest]);
  const backup = await encodeBundle(payload,sha256);
  assert.equal(backup.includes('private'),false);
  const decoded = await decodeBundle(backup,sha256);
  assert.equal(decoded.items.length,1);
  assert.equal(decoded.items[0].offers[0].price_eur_cents,5990);
  assert.equal(decoded.items[0].price_history[0].price_eur_cents,3990);
  assert.equal(decoded.archive.filter(item=>item.kind==='observation').length,2);
});

test('export command requires complete pagination and writes a verified portable checksum',async()=>{
  const dir = await mkdtemp(join(tmpdir(),'bravostore-export-'));
  try {
    const timestamp = Math.floor(Date.now()/1000)-15;
    const record = fixture({checked:timestamp});
    const official = {url:lego,checked:timestamp,file:'lego.html'};
    const catalogue = {url:brickset,checked:timestamp,file:'brickset.html'};
    const out = join(dir,'catalogue.json');
    const input = join(dir,'manifest.json');
    const manifest = {collection:bravoCollection,pages:[{requested:bravoCollection,final:bravoCollection,file:'page1.html'}],
      products:[{product:record.product,official,brickset:catalogue}]};
    await Promise.all([
      writeFile(join(dir,'page1.html'),grid(card(url),link(page2,'next'))),
      writeFile(join(dir,'page2.html'),grid(card(second))),
      writeFile(join(dir,official.file),record.official.body),
      writeFile(join(dir,catalogue.file),record.brickset.body),
      writeFile(input,JSON.stringify(manifest)),
    ]);
    const run = ()=>spawnSync(process.execPath,['scripts/export-bravostore.mjs',input,out],{encoding:'utf8'});
    const incomplete = run();
    assert.equal(incomplete.status,1);
    assert.match(incomplete.stderr,/Missing or repeated collection page/);
    await assert.rejects(readFile(out),{code:'ENOENT'});
    manifest.pages.push({requested:page2,final:page2,file:'page2.html'});
    await writeFile(input,JSON.stringify(manifest));
    const complete = run();
    assert.equal(complete.status,0,complete.stderr);
    assert.deepEqual(JSON.parse(complete.stdout),{pages:2,candidates:2,verified:1,not_captured:1});
    const backup = await readFile(out,'utf8');
    assert.equal((await decodeBundle(backup,sha256)).items[0].name,'Bonsai Tree');
    assert.equal(await readFile(out+'.sha256','utf8'),sha256(backup)+'  catalogue.json\n');
    assert.equal(run().status,1);
  } finally { await rm(dir,{force:true,recursive:true}); }
});
