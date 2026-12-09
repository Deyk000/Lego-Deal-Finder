import assert from 'node:assert/strict';
import test from 'node:test';
import {shopLayout} from '../mobile/review/shop/layout.mjs';
import {changeProduct,restoreShopSession,scrollKey} from '../mobile/review/shop/session.mjs';
import {collectionActivity} from '../mobile/local/retailers/collectionActivity.mjs';

test('adaptive cards fit every width and scale down the column count as type grows',()=>{
  const widths=[280,320,360,390,412,600,673,720,768,840,1024];
  for(const width of widths){
    const normal=shopLayout(width),large=shopLayout(width,1.8);
    for(const layout of [normal,large]){
      assert(layout.columns*layout.cardWidth+(layout.columns-1)*layout.gap<=layout.innerWidth);
      assert(layout.panelWidth<=width);
      assert(layout.scannerWidth<=width);
    }
    assert(large.columns<=normal.columns);
  }
  assert.equal(shopLayout(280).columns,1);
  assert.equal(shopLayout(390).columns,2);
  assert.equal(shopLayout(673).columns,3);
  assert.equal(shopLayout(1024).columns,4);
  assert.equal(shopLayout(673).browseSplit,true);
  assert.equal(shopLayout(673,1.8).browseSplit,false);
});

test('activity restores destination, filter, target draft and valid scroll keys',()=>{
  const session=restoreShopSession({tab:'Browse',detailId:'10281',panel:'target',targetId:'10281',value:'60,50',
    browse:{query:'Bonsai',theme:'Icons',filter:true,cap:'100',sort:true},offsets:{Browse:920,'Detail:10281':400,'Detail:unknown':80},
    detail:{image:2,delivered:true,week:true,observation:4},scanner:{manual:true,number:'10-281'}});
  assert.equal(session.tab,'Browse');
  assert.equal(session.panel,'target');
  assert.equal(session.value,'60,50');
  assert.equal(session.scanner.number,'10281');
  assert.equal(session.offsets[scrollKey('Detail',session.detailId)],400);
  assert.deepEqual(Object.keys(session.offsets),['Browse','Detail:10281']);
  assert.deepEqual(session.browse,{query:'Bonsai',theme:'Icons',filter:true,sort:true,cap:'100'});
  assert.equal(changeProduct(session,'10281'),session);
  const next=changeProduct(session,'42234');
  assert.equal(next.detail.image,0);
  assert.equal(next.offsets.Browse,920);
  assert.equal(restoreShopSession({tab:'Unknown',panel:'target',targetId:'x'}).panel,'');
});

test('UI remount resubscribes to retailer progress without starting a second job',async()=>{
  let calls=0, finish;
  const activity=collectionActivity(async (wishlist,progress)=>{
    calls++;
    assert.deepEqual(wishlist,['10281']);
    progress({name:'COMSED',state:'complete',qualified:1,processed:2,failed:1,withheld:0,pending:1});
    return new Promise(resolve=>{finish=resolve;});
  });
  const initial=[];
  const unsubscribe=activity.subscribe(()=>initial.push(activity.current()));
  const first=activity.start(['10281']);
  await Promise.resolve();
  assert.equal(activity.current().name,'COMSED');
  unsubscribe();
  const resumed=[];
  activity.subscribe(()=>resumed.push(activity.current()));
  assert.equal(activity.start(['42234']),first);
  assert.equal(activity.current().state,'working');
  assert.equal(activity.current().qualified,1);
  finish([{state:'complete',qualified:1,processed:2,failed:1,withheld:0,pending:1}]);
  await first;
  assert.equal(calls,1);
  assert.equal(initial.at(-1).state,'working');
  assert.deepEqual(resumed,[{state:'finished',qualified:1,processed:2,failed:1,withheld:0,pending:1,incomplete:true}]);
});


test('rehydrated progress reports a process interruption without starting collection',()=>{
  const activity=collectionActivity(()=>assert.fail('restoration started collection'));
  activity.restore({state:'working',name:'Bricks.bg',processed:2,qualified:1,failed:0,withheld:1,pending:4});
  assert.deepEqual(activity.current(),{state:'interrupted',name:'Bricks.bg',processed:2,qualified:1,failed:0,withheld:1,pending:4});
  activity.restore({state:'finished',qualified:7});
  assert.equal(activity.current().state,'interrupted');
});
