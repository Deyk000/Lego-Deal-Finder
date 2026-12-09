import {cleanItem,keyFor,mergeItem} from './model.mjs';
import {migrate} from './schema.mjs';

export function sqliteStorage(db) {
  const readRows=async tx=>{
    const catalogue=await tx.getAllAsync('SELECT payload FROM catalogue ORDER BY set_number,variant');
    const history=await tx.getAllAsync('SELECT * FROM price_day ORDER BY day');
    const lookup=new Map(catalogue.map(({payload})=>{
      const row=JSON.parse(payload);
      return [keyFor(row),{...row,price_history:[]}];
    }));
    for(const entry of history){
      lookup.get(keyFor(entry))?.price_history.push({day:entry.day,price_eur_cents:entry.price_eur_cents});
    }
    return [...lookup.values()];
  };
  return {
    items:()=>readRows(db),
    direct:async()=> (await db.getAllAsync('SELECT payload FROM direct_listing')).map(row=>JSON.parse(row.payload)),
    preference:async key=>{
      const result=await db.getFirstAsync('SELECT payload FROM preference WHERE key=?',key);
      return result?JSON.parse(result.payload):null;
    },
    archive:async()=> (await db.getAllAsync('SELECT kind,key,payload FROM archive ORDER BY kind,key'))
      .map(row=>({...row,payload:JSON.parse(row.payload)})),
    write:({rows=[],archive=[],prefs={},historical=false,direct=null})=>db.withExclusiveTransactionAsync(async tx=>{
      for(const row of rows){
        const args=[row.set_number,row.variant];
        const saved=await tx.getFirstAsync('SELECT payload FROM catalogue WHERE set_number=? AND variant=?',...args);
        const merged=mergeItem(saved?{...JSON.parse(saved.payload),price_history:[]}:null,row,historical);
        const {price_history,...payload}=merged;
        await tx.runAsync(`INSERT INTO catalogue VALUES (?,?,?,?,?,?,?) ON CONFLICT(set_number,variant)
          DO UPDATE SET name=excluded.name,theme=excluded.theme,gtin=excluded.gtin,
          upc=excluded.upc,payload=excluded.payload`,...args,payload.name,payload.theme,payload.gtin,payload.upc,JSON.stringify(payload));
        for(const day of price_history){
          await tx.runAsync(`INSERT INTO price_day VALUES(?,?,?,?) ON CONFLICT(set_number,variant,day)
            DO UPDATE SET price_eur_cents=min(excluded.price_eur_cents,price_day.price_eur_cents)`,
            ...args,day.day,day.price_eur_cents);
        }
      }
      if(direct) await tx.runAsync(`INSERT INTO direct_listing VALUES(?,?,?,?,?,?)
        ON CONFLICT(url) DO UPDATE SET source=excluded.source,set_number=excluded.set_number,checked=excluded.checked,
        sellable=excluded.sellable,payload=excluded.payload WHERE excluded.checked>direct_listing.checked
        OR (excluded.checked=direct_listing.checked AND excluded.sellable<direct_listing.sellable)`,
        direct.url,direct.source,direct.number,direct.checked,Number(Boolean(direct.offer)),JSON.stringify(direct));
      for(const row of archive){
        await tx.runAsync('INSERT OR IGNORE INTO archive VALUES(?,?,?)',row.kind,row.key,JSON.stringify(row.payload));
      }
      for(const [key,value] of Object.entries(prefs)){
        await tx.runAsync('INSERT OR REPLACE INTO preference VALUES(?,?)',key,JSON.stringify(value));
      }
    }),
  };
}

function liveEvidence(rows){
  const archive=new Map();
  for(const item of rows){
    for(const offer of item.offers){
      const listing=JSON.stringify(['live-api',item.set_number,item.variant,offer.retailer,offer.url]);
      const observation=JSON.stringify([listing,offer.checked]);
      archive.set(listing,{kind:'listing',key:listing,payload:{
        source:'live-api',set_number:item.set_number,variant:item.variant,
        retailer:offer.retailer,url:offer.url,
      }});
      archive.set(observation,{kind:'observation',key:observation,payload:{
        listing_key:listing,checked:offer.checked,valid_until:offer.valid_until,state:'in_stock',
        price_eur_cents:offer.price_eur_cents,shipping_eur_cents:offer.shipping_eur_cents,
        verified_direct:1,unconditional_new:1,gtin:item.gtin,
      }});
    }
  }
  return [...archive.values()];
}

// A single serial queue keeps reads and complete writes ordered in both adapters.
export function catalogueRepository(storage) {
  let queue=Promise.resolve();
  const lastPayload=new Map();
  function serial(task){
    const next=queue.then(task,task);
    queue=next.catch(()=>{});
    return next;
  }
  return {
    read:()=>serial(async()=>({items:await storage.items(),lastSync:await storage.preference('catalogue.lastSync')})),
    snapshot:()=>serial(async()=>({items:await storage.items(),archive:await storage.archive(),
      wishlist:await storage.preference('wishlist'),settings:await storage.preference('appearance')})),
    direct:()=>serial(()=>storage.direct?.()??[]),
    get:key=>serial(()=>storage.preference(key)),
    set:(key,value)=>serial(()=>storage.write({prefs:{[key]:value}})),
    cache:(items,now=null)=>serial(async()=>{
      const encoded=items.map(cleanItem).map(row=>[row,JSON.stringify(row)]);
      const changed=encoded.filter(([row,payload])=>lastPayload.get(keyFor(row))!==payload);
      const rows=changed.map(([row])=>row);
      await storage.write({rows,archive:liveEvidence(rows),prefs:now===null?{}:{'catalogue.lastSync':now}});
      for(const [row,payload] of encoded)lastPayload.set(keyFor(row),payload);
      return storage.items();
    }),
    retailerStore:{
      read:source=>serial(()=>storage.preference('retailer.collection.'+source)),
      write:(source,state,record)=>serial(async()=>{
        const prefs={['retailer.collection.'+source]:state};
        if(record?.offer){
          const last=await storage.preference('collection.lastVerified');
          prefs['collection.lastVerified']=Math.max(last??0,record.checked);
        }
        await storage.write({rows:record?.item?[cleanItem({...record.item,offers:record.offer?[record.offer]:[]})]:[],
          archive:record?.archive??[],prefs,historical:true,
          direct:record?.key?{source,url:record.key,number:record.number,checked:record.checked,
            offer:record.offer??null,reference:record.reference??null,gtin:record.item?.gtin??null}:null});
      }),
    },
    import:(bundle)=>serial(async()=>{
      const rows=bundle.items.map(cleanItem);
      const prefs={};
      if(bundle.wishlist){
        const current=await storage.preference('wishlist');
        const entries={...bundle.wishlist.entries,...current?.entries};
        if(!current||Object.keys(entries).length!==Object.keys(current.entries||{}).length)
          prefs.wishlist={revision:Math.max(current?.revision??0,bundle.wishlist.revision)+1,entries};
      }
      if(bundle.settings && !(await storage.preference('appearance')))prefs.appearance=bundle.settings;
      await storage.write({rows,archive:bundle.archive,prefs,historical:true});
      lastPayload.clear();
      return storage.items();
    }),
  };
}

export async function sqliteRepository(db){
  await migrate(db);
  return catalogueRepository(sqliteStorage(db));
}
