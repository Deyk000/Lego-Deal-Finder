import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestSets} from '../mobile/review/shop/recommendations.mjs';

const set=(id,theme,fields={})=>({id,theme,offers:[{}],price:49.99,...fields});
test('cold start mixes a real deal, a recent launch and different themes',()=>{
 const items=[set('1','Technic',{discount:25,savings:10}),set('2','City',{releaseDate:'2026-12-01'}),set('3','Icons'),set('4','City'),set('5','Ideas',{offers:[]}),set('6','Botanicals')];
 assert.deepEqual(suggestSets(items,[],[],Date.parse('2026-12-08')).map(m=>m.id),['1','2','3','6']);
});
test('saved and viewed themes influence eligible recommendations',()=>{
 const items=[set('1','Icons'),set('2','Technic'),set('3','Technic'),set('4','Star Wars')];
 assert.equal(suggestSets(items,[items[1]],[{theme:'Technic'}])[0].id,'3');
});
