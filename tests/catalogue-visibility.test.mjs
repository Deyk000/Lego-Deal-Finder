import assert from 'node:assert/strict';
import test from 'node:test';
import {catalogueView,filterCatalogue} from '../mobile/review/shop/liveData.js';
import {retailerCollection,SourcePause} from '../mobile/local/retailers/collection.mjs';
import {collectionActivity} from '../mobile/local/retailers/collectionActivity.mjs';

const offer={retailer:'COMSED',url:'https://comsed.net/set',price_eur_cents:5000,checked:200,valid_until:300};
const live={set_number:'10281',name:'Bonsai Tree',theme:'Icons',offers:[offer]};
const saved={set_number:'77258',name:'F1 Academy',theme:'Speed Champions',offers:[{...offer,price_eur_cents:2312}]};
const retired={...saved,set_number:'10000',status:'retired'};
const filters={query:'',theme:'All',cap:'',sort:true};

test('online → offline → online keeps saved sets searchable without making history purchasable',()=>{
  for(const rows of [[live,retired],[],[live,retired]]){
    const view=catalogueView([live,saved,retired],rows,250000);
    assert.deepEqual(view.browsable.map(x=>x.id),['10281','77258']);
    const historical=view.browsable.find(x=>x.id==='77258');
    assert.equal(historical.price,null);
    assert.deepEqual(historical.offers,[]);
    assert.equal(historical.lastKnownPrice,23.12);
    assert.equal(historical.lastChecked,200);
    assert.deepEqual(view.active.map(x=>x.id),rows.length?['10281']:[]);
    assert(view.products.some(x=>x.id==='10000'));
    assert.deepEqual(filterCatalogue(view.browsable,filters).map(x=>x.id),['77258','10281']);
    assert.deepEqual(filterCatalogue(view.browsable,{...filters,query:'77258',theme:'Speed Champions',cap:'30'}).map(x=>x.id),['77258']);
  }
});

test('a paused retailer reports committed offers, withheld checks, failures and pending retries',async()=>{
  const jobs=Object.fromEntries(['good','withheld','paused','queued'].map(key=>[key,{retryAt:0,failures:0}]));
  const state={jobs,discoverAt:99999,cursor:null};
  const calls=[];
  const collector=retailerCollection({key:'test',verify:record=>record},{read:()=>state,write:async()=>{}},
    {authorized:true,async product(key){
      calls.push(key);
      if(key==='paused'&&calls.filter(x=>x===key).length===1)throw new SourcePause('Rate limit',1100);
      return {number:'10281',checked:1000,offer:key==='good'?offer:null};
    }},()=>1000);
  const events=[];
  const report=await collector.run({onProgress:row=>events.push(row)});
  assert.deepEqual(calls,['good','withheld','paused']);
  for(const [key,value] of Object.entries({state:'paused',qualified:1,processed:3,failed:1,withheld:1,pending:2}))
    assert.equal(report[key],value);
  assert.equal(events[0].qualified,1);
  const blocked=await collector.run();
  assert.equal(blocked.pending,2);
  assert.equal(blocked.failed,0);
  assert.equal(calls.length,3);
});

test('legacy malformed collection status is interrupted and new cumulative progress survives an error',async()=>{
  const activity=collectionActivity(async (_,progress)=>{
    progress({name:'COMSED',state:'complete',qualified:1,processed:1,failed:0,withheld:0,pending:2});
    progress({name:'Ozone'});
    throw Error('SQLite unavailable');
  });
  activity.restore({state:'complete',qualified:0});
  assert.equal(activity.current().state,'interrupted');
  await activity.start([]);
  assert.deepEqual(activity.current(),{state:'failed',qualified:1,processed:1,failed:0,withheld:0,pending:2,incomplete:true});
});

test('official thumbnails are bounded and queue prioritizes the remaining visible consumers',async()=>{
  const {officialThumbnail,photoQueue}=await import('../mobile/local/photoPolicy.mjs');
  const url=officialThumbnail('https://www.lego.com/cdn/cs/set/assets/abc/10281.png?width=2400');
  assert.equal(new URL(url).searchParams.get('width'),'480');
  assert.equal(officialThumbnail('https://elsewhere.test/10281.png'),null);
  const load=photoQueue(1);
  let done;
  const first=load('same',()=>new Promise(resolve=>{done=resolve;}));
  const duplicate=load('same',()=>assert.fail('duplicate download'));
  const hidden=load('gone',()=>assert.fail('hidden download'));
  hidden.release();
  const visible=load('visible',()=> 'thumbnail');
  assert.equal(await hidden.promise,null);
  done('shared thumbnail');
  assert.equal(await first.promise,'shared thumbnail');
  assert.equal(await duplicate.promise,'shared thumbnail');
  assert.equal(await visible.promise,'thumbnail');
});
