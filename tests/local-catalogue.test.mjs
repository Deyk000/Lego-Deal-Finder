import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {sqliteRepository} from '../mobile/local/repository.mjs';
import {localMatches} from '../mobile/local/model.mjs';
import {decodeBundle,encodeBundle} from '../mobile/local/portable.mjs';
// Package type is CommonJS, but Expo's named export is understood by Node's module detection.
import {liveProducts} from '../mobile/review/shop/liveData.js';

function adapter(path) {
  const db=new DatabaseSync(path);
  const api={
    execAsync:async sql=>db.exec(sql),
    getAllAsync:async(sql,...args)=>db.prepare(sql).all(...args),
    getFirstAsync:async(sql,...args)=>db.prepare(sql).get(...args),
    runAsync:async(sql,...args)=>db.prepare(sql).run(...args),
    withExclusiveTransactionAsync:async callback=>{
      db.exec('BEGIN IMMEDIATE');
      try{await callback(api);db.exec('COMMIT');}
      catch(error){db.exec('ROLLBACK');throw error;}
    },
    close:()=>db.close(),
  };
  return api;
}

const item={
  set_number:'42234',variant:'standard',name:'Dodge Viper GTS-R Sports Car',theme:'Technic',
  gtin:'5702018067543',upc:'673419424431',
  offers:[{retailer:'COMSED',url:'https://comsed.net/lego-technic-42234',price_eur_cents:4990,
    shipping_eur_cents:null,checked:1700000000,valid_until:1700003600}],
  price_history:[{day:'2023-11-14',price_eur_cents:4990}],
};

const hash=async text=>createHash('sha256').update(text).digest('hex');

test('migration and cache persist across database reopen, and absent or invalid refreshes retain data',async()=>{
  const directory=mkdtempSync(join(tmpdir(),'brickwatch-sqlite-'));
  const path=join(directory,'db');
  try{
    let db=adapter(path);
    let repo=await sqliteRepository(db);
    assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version,3);
    await repo.cache([item],1700000000000);
    await repo.cache([{...item,price_history:[{day:'2023-11-14',price_eur_cents:5200},
      {day:'2023-11-15',price_eur_cents:4800}]}],1700000001000);
    await repo.cache([],1700000002000);
    await assert.rejects(repo.cache([{...item,name:null}],1700000003000),/Invalid catalogue/);
    db.close();

    db=adapter(path);
    repo=await sqliteRepository(db);
    const saved=await repo.read();
    assert.equal(saved.lastSync,1700000002000);
    assert.deepEqual(saved.items[0].price_history.map(point=>point.price_eur_cents),[4990,4800]);
    assert.deepEqual(localMatches(saved.items,[],['0673419424431']).map(row=>row.set_number),['42234']);
    assert.equal(liveProducts(saved.items,1700000000000,true,true)[0].price,null);
    assert.equal(liveProducts(saved.items,1700000000000,true,true)[0].lastKnownPrice,49.9);
    assert.equal(liveProducts(saved.items,1700003600000).length,0);
    assert.equal(liveProducts(saved.items,1700000000000)[0].price,49.9);
    db.close();
  }finally{rmSync(directory,{recursive:true,force:true});}
});

test('portable backup validates version and checksum and restores without overwriting existing wishlist',async()=>{
  const db=adapter(':memory:');
  const repo=await sqliteRepository(db);
  const existing={revision:3,entries:{'42234':{target:40,alert:true,product:{id:'42234',name:item.name,photos:[]}}}};
  await repo.set('wishlist',existing);
  const data={items:[item],archive:[{kind:'listing',key:'a',payload:{set_number:'42234',url:item.offers[0].url,token:'private'}}],
    wishlist:{revision:1,entries:{'42234':{...existing.entries['42234'],target:20}}}};
  const encoded=await encodeBundle(data,hash);
  assert(!encoded.includes('private'));
  await assert.rejects(decodeBundle(encoded.replace('4990','1990'),hash),/integrity/);
  await assert.rejects(decodeBundle(encoded.replace('"version":1','"version":2'),hash),/Unsupported/);
  await repo.import(await decodeBundle(encoded,hash));
  await repo.import(await decodeBundle(encoded,hash));
  assert.equal((await repo.get('wishlist')).entries['42234'].target,40);
  assert.equal((await repo.snapshot()).archive.length,1);
  assert.equal(liveProducts((await repo.read()).items,1700000000000,true,true)[0].offers.length,0);
  db.close();
});

test('refuses a newer database schema without clearing it',async()=>{
  const db=adapter(':memory:');
  await db.execAsync('PRAGMA user_version=9');
  await assert.rejects(sqliteRepository(db),/newer Brickwatch/);
  assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version,9);
  db.close();
});

test('a late SQLite insert error rolls back rows and preferences together',async()=>{
  const db=adapter(':memory:');
  const repo=await sqliteRepository(db);
  await db.execAsync("CREATE TRIGGER stop_evidence BEFORE INSERT ON archive BEGIN SELECT RAISE(ABORT,'test write failure'); END");
  await assert.rejects(repo.cache([item],1700000000000),/test write failure/);
  assert.deepEqual(await repo.read(),{items:[],lastSync:null});
  await db.execAsync('DROP TRIGGER stop_evidence');
  await repo.cache([item],1700000000000);
  await repo.cache([item],1700000005000);
  const restored=await repo.snapshot();
  assert.equal(restored.archive.filter(x=>x.kind==='observation').length,1);
  assert.equal(restored.archive.filter(x=>x.kind==='listing').length,1);
  db.close();
});

test('retailer collection commits cursor and evidence together and keeps both out of live offers',async()=>{
  const db=adapter(':memory:');
  const repo=await sqliteRepository(db);
  await repo.set('wishlist',{revision:2,entries:{}});
  const offer={...item.offers[0],retailer:'LEGO BravoStore',url:'https://lego.bravostore.bg/products/dodge-42234'};
  const state={cursor:'https://lego.bravostore.bg/collections/lego-store-sofia?page=2',jobs:{}};
  const record={item,offer,archive:[{kind:'listing',key:'bravo',payload:{url:offer.url,set_number:'42234'}}]};
  await db.execAsync("CREATE TRIGGER stop_evidence BEFORE INSERT ON archive BEGIN SELECT RAISE(ABORT,'test write failure'); END");
  await assert.rejects(repo.retailerStore.write('bravostore',state,record),/test write failure/);
  assert.equal(await repo.retailerStore.read('bravostore'),null);
  assert.equal((await repo.read()).items.length,0);
  await db.execAsync('DROP TRIGGER stop_evidence');
  await repo.retailerStore.write('bravostore',state,record);
  assert.deepEqual(await repo.retailerStore.read('bravostore'),state);
  assert.equal((await repo.get('wishlist')).revision,2);
  assert.equal(liveProducts((await repo.read()).items,1700000000000,true,true)[0].offers.length,0);
  const snapshot=await encodeBundle(await repo.snapshot(),hash);
  assert(!snapshot.includes('lego-store-sofia'));
  db.close();
});

test('direct positive state survives SQLite reopen and newer stock removal wins over stale captures and imports',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'brickwatch-direct-'));
  const path=join(dir,'db');
  try{
    let db=adapter(path);
    let repo=await sqliteRepository(db);
    const offer=item.offers[0];
    const record={key:offer.url,number:item.set_number,checked:offer.checked,item,offer,archive:[]};
    await repo.retailerStore.write('comsed',{},record);
    db.close();
    db=adapter(path);
    repo=await sqliteRepository(db);
    assert.deepEqual((await repo.direct())[0].offer,offer);
    await repo.retailerStore.write('comsed',{}, {key:offer.url,number:item.set_number,checked:offer.checked+5,archive:[]});
    await repo.retailerStore.write('comsed',{},record);
    await repo.import({items:[item],archive:[]});
    assert.equal((await repo.direct())[0].offer,null);
    assert.deepEqual((await repo.read()).items[0].price_history,item.price_history);
    db.close();
  }finally{rmSync(dir,{recursive:true,force:true});}
});
