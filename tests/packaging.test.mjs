import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectPackaging,packagingIdentifiers} from '../mobile/review/shop/packaging.mjs';

test('photo capture returns exact barcode and OCR candidates for confirmation',async()=>{
  const results=await inspectPackaging('file:///packaging.jpg',{
    readCodes:async()=>[{data:'5702018067543'},{data:'5702018067543'},{data:'untrusted'}],
    readText:async()=>['LEGO 42234-1','42226','EAN 5702018067543'],
  });
  assert.deepEqual(results,{barcodes:['5702018067543'],numbers:['42234','42226']});
});

test('one reader failing retains independently recognized identifiers',async()=>{
  assert.deepEqual(await inspectPackaging('content://photo',{
    readCodes:async()=>{throw Error('camera decoder unavailable');},
    readText:async()=>['Set 10281'],
  }),{barcodes:[],numbers:['10281']});
  assert.equal(packagingIdentifiers([],Array.from({length:27},(_,i)=>String(10000+i))).numbers.length,24);
});
