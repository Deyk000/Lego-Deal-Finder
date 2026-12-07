// Fixed private-review scenario. No networking, storage or production imports.
import { products } from './products';
const prices = {
  '75375':[68.90,84.90], '42172':[324.90,389.90], '10311':[38.90,49.90],
  '10316':[419,469], '10343':[22.90,27.90], '77242':[19.90,26.90],
  '75439':[43.90,49.90], '42202':[158,179], '10334':[null,null],
  '76425':[13.90,17.90], '21349':[82.90,99.90], '21062':[129,149],
};
const merchants = ['Ozone.bg','Hippoland','Bricks.bg'];
export const catalogue = products.map(p => {
  const [base, reference] = prices[p.id];
  const offers = base === null ? [] : merchants.map((store,index)=>({
    store, price:Math.round((base+[0,3,7][index])*100)/100,
    shipping:[2.50,0,null][index], stock:'in_stock', fresh:true, direct:true,
  }));
  // A cheaper aggregator observation with conflicting direct evidence must be hidden.
  if (base !== null) offers.push({store:'Pazaruvaj',price:base-8,stock:'out_of_stock',fresh:true,direct:false});
  const eligible = offers.filter(o=>o.direct&&o.fresh&&o.stock==='in_stock');
  const current = eligible[0]?.price ?? null;
  const history = current===null || p.id==='75439' ? [] :
    [reference,reference,reference-2,reference-2,reference-1,reference-4,reference-4,reference-4,base+2,base+2,base];
  return {...p, offers:eligible, price:current, reference, history,
    savings:current===null?0:Math.round((reference-current)*100)/100,
    discount:current===null?0:Math.round((reference-current)*100/reference)};
});
export const active = catalogue.filter(p=>p.usStatus!=='Retired Product'&&p.price!==null);
export const byId = id=>catalogue.find(p=>p.id===id);
export const initialTargets = {'75375':65,'10311':40,'10334':75};
export const initialSaved = Object.keys(initialTargets).sort((a,b)=>['75375','10311','10334'].indexOf(a)-['75375','10311','10334'].indexOf(b));
