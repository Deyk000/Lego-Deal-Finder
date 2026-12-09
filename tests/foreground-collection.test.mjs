import assert from 'node:assert/strict';
import test from 'node:test';
import {collectionActivity} from '../mobile/local/retailers/collectionActivity.mjs';
import {retailerCollection,SourcePause} from '../mobile/local/retailers/collection.mjs';
import {collectionCoordinator} from '../mobile/local/retailers/coordinator.mjs';
import {CollectionStopped,EvidenceWithheld,SourceFailure} from '../mobile/local/retailers/collectionErrors.mjs';
import {dueWork,wishlistInterval,collectionInterval} from '../mobile/local/retailers/dueWork.mjs';

const now=100000;
const guard=()=>{};
const row=(url,number='10000')=>[url,{number,failures:0,retryAt:0}];
function fixture(queues,handle=()=>({offer:{}})){
  const visits=[],prefs=new Map();
  const states=new Map(Object.entries(queues).map(([name,jobs])=>[name,
    {jobs:Object.fromEntries(jobs),pausedUntil:0,discoverAt:now+1000}]));
  const store={read:name=>structuredClone(states.get(name)),write:async(name,state)=>states.set(name,structuredClone(state))};
  const sources=[...states.keys()].map(name=>({name,collector:retailerCollection({key:name,verify:value=>value},store,
    {authorized:true,async product(url,number){visits.push([name,url]);return {number,checked:now,...handle(url)};}},()=>now)}));
  return {visits,prefs,states,run:collectionCoordinator(sources,{get:key=>prefs.get(key),set:(key,value)=>prefs.set(key,value)})};
}

test('coordinator continues bounded batches, picks wishlist globally and rotates the next source',async()=>{
  const sample=fixture({COMSED:[row('a'),row('b'),row('c')],Ozone:[row('d'),row('saved','10281'),row('e')],Bricks:[row('f'),row('g')]});
  const result=await sample.run(['10281'],()=>{},{guard,maxJobs:1,maxActions:4});
  assert.deepEqual(sample.visits,[['Ozone','saved'],['Bricks','f'],['COMSED','a'],['Ozone','d']]);
  assert.equal(result.stopReason,'budget');
  assert.equal(result.reduce((sum,r)=>sum+r.qualified,0),4);
  assert.equal(result.reduce((sum,r)=>sum+r.pending,0),4);
  const second=await sample.run(['10281'],()=>{},{guard,maxJobs:1});
  assert.deepEqual(sample.visits.slice(4),[['Bricks','g'],['COMSED','b'],['Ozone','e'],['COMSED','c']]);
  assert.equal(second.stopReason,undefined);
  assert(second.every(row=>row.pending===0));
});

test('rate limits, technical failures and intentional withholds leave different diagnostics and retry state',async()=>{
  const sample=fixture({COMSED:[row('rate'),row('held')],Ozone:[row('identity'),row('missing')],Bricks:[row('network'),row('stock'),row('valid')]},url=>{
    if(url==='rate')throw new SourcePause('HTTP 429',now+3600,429);
    if(url==='identity')throw new EvidenceWithheld('identity');
    if(url==='missing')throw new EvidenceWithheld('lifecycle');
    if(url==='network')throw new SourceFailure('connection');
    if(url==='stock')return {offer:null,state:'out_of_stock'};
    return {offer:{}};
  });
  const result=await sample.run([],()=>{},{guard,maxJobs:3});
  assert.deepEqual(result.map(r=>r.diagnostics),[{rate_limit:1},{identity:1,lifecycle:1},{connection:1,out_of_stock:1}]);
  assert.deepEqual(result.map(r=>[r.failed,r.withheld,r.qualified]),[[1,0,0],[0,2,0],[1,1,1]]);
  assert.equal(sample.states.get('COMSED').pausedUntil,now+3600);
  assert.equal((await sample.run([],()=>{},{guard})).reduce((n,r)=>n+r.processed,0),0);
});

test('pause and cancellation preserve committed jobs and do not consume retry allowance',async()=>{
  let stop=false;
  const sample=fixture({COMSED:[row('one'),row('two')],Ozone:[row('three')]});
  const stopped=await sample.run([],row=>{if(row.processed)stop=true;},{maxJobs:3,guard(){if(stop)throw new CollectionStopped('paused');}});
  assert.equal(stopped.stopReason,'paused');
  assert.equal(sample.states.get('COMSED').jobs.two.failures,0);
  await sample.run([],()=>{},{guard});
  assert.deepEqual(sample.visits.map(([,url])=>url),['one','three','two']);
  const activity=collectionActivity(async(_wishlist,_progress,{signal})=>{
    const result=[];
    result.stopReason=signal.reason;
    return result;
  });
  const running=activity.start([]);
  assert.equal(activity.start([]),running);
  activity.stop('cancelled');
  await running;
  assert.equal(activity.current().state,'cancelled');
});

test('12/24 hour due selection never treats backoff or freshness as renewable evidence',()=>{
  const state={discoverAt:now+1,jobs:{saved:{number:'10281',lastSuccess:now-wishlistInterval},
    regular:{number:'42234',lastSuccess:now-collectionInterval+1},later:{number:'77258',retryAt:now+1,failures:1}}};
  const plan=dueWork(state,['10281'],now);
  assert.deepEqual(plan.ready.map(entry=>entry.url),['saved']);
  assert.equal(plan.pending,2);
  assert.equal(plan.discover,false);
});

test('foreground launch and resume waits for hydration, due work and resource permission',async()=>{
  const {collectionSettings,foregroundRefresh}=await import('../mobile/local/retailers/foreground.mjs');
  const calls=[];
  let eligible=0;
  const gate=foregroundRefresh({
    async inspect(wishlist,options){calls.push(['inspect',wishlist,options.includeCatalogue]);return {eligible,discovery:false};},
    start(wishlist,options){calls.push(['start',wishlist,options.includeCatalogue]);},
    stop(reason){calls.push(['stop',reason]);},
  });
  const launch={active:true,ready:false,settings:collectionSettings(),wishlist:['10281'],
    resources:{online:true,wifi:false,level:0.65,powerReady:true}};
  await gate.update(launch);
  assert.deepEqual(calls,[]);
  const ready={...launch,ready:true};
  await gate.update(ready);
  assert.deepEqual(calls,[['inspect',['10281'],false]]);
  eligible=2;
  // Duplicate active events and fold/rotation renders leave the same visit alone.
  await gate.update({...ready});
  assert.equal(calls.length,1);
  await gate.update({...ready,active:false});
  await gate.update(ready);
  assert.deepEqual(calls.slice(-3),[['stop','background'],['inspect',['10281'],false],['start',['10281'],false]]);
  await gate.update({...ready,resources:{...ready.resources,wifi:true}});
  assert.deepEqual(calls.slice(-2),[['inspect',['10281'],true],['start',['10281'],true]]);
  await gate.update({...ready,resources:{...ready.resources,online:false}});
  assert.deepEqual(calls.at(-1),['stop','network']);
});

test('low battery, charging-only, offline and explicit collection hold gate automatic work',async()=>{
  const {foregroundMode,collectionSettings}=await import('../mobile/local/retailers/foreground.mjs');
  const context={active:true,ready:true,settings:collectionSettings(),resources:{online:true,wifi:true,level:0.19,powerReady:true}};
  assert.equal(foregroundMode(context),null);
  assert.equal(foregroundMode({...context,resources:{...context.resources,charging:true}}),'all');
  assert.equal(foregroundMode({...context,settings:collectionSettings({protectBattery:false})}),'all');
  const plugged={...context,resources:{...context.resources,level:0.9,charging:false}};
  assert.equal(foregroundMode({...plugged,settings:collectionSettings({chargingOnly:true})}),null);
  assert.equal(foregroundMode({...plugged,settings:collectionSettings({held:true})}),null);
  assert.equal(foregroundMode({...plugged,settings:collectionSettings({automatic:false})}),null);
  assert.equal(foregroundMode({...plugged,resources:{...plugged.resources,online:false}}),null);
});

test('an in-flight eligibility probe cannot start collection after the app leaves foreground',async()=>{
  const {foregroundRefresh,collectionSettings}=await import('../mobile/local/retailers/foreground.mjs');
  let finish;
  const probe=new Promise(resolve=>{finish=resolve;});
  let inspected;
  const entered=new Promise(resolve=>{inspected=resolve;});
  const gate=foregroundRefresh({inspect(){inspected();return probe;},start(){assert.fail('background collection');},stop(){}});
  const active={active:true,ready:true,wishlist:[],settings:collectionSettings(),resources:{online:true,wifi:true,powerReady:true}};
  const pending=gate.update(active);
  await entered;
  await gate.update({...active,active:false});
  finish({eligible:5});
  await pending;
});

test('next eligible time observes both backoff and wishlist-only scope',()=>{
  const jobs={regular:{number:'10000',retryAt:now,failures:1},saved:{number:'10281',retryAt:now+300,failures:1}};
  const state={jobs,discoverAt:now+30,pausedUntil:now+60};
  assert.equal(dueWork(state,['10281'],now).nextAt,now+60);
  assert.equal(dueWork(state,['10281'],now,{},'wishlist').nextAt,now+300);
});
