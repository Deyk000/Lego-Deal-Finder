import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve, dirname, relative, basename, isAbsolute} from 'node:path';
import {bravoAdapter} from '../mobile/local/retailers/bravoAdapter.mjs';
import {bravoCollection} from '../mobile/local/retailers/bravostore.mjs';
import {collectedSnapshot} from '../mobile/local/retailers/collection.mjs';
import {encodeBundle} from '../mobile/local/portable.mjs';

const [, , input, output] = process.argv;
const sha256 = value=>createHash('sha256').update(value).digest('hex');
async function main() {
  if (!input || !output) throw Error('Usage: node scripts/export-bravostore.mjs capture-manifest.json output.json');
  const root = dirname(resolve(input));
  async function capture(file) {
    const path = resolve(root,file);
    const child = relative(root,path);
    if (!child || isAbsolute(child) || child.split(/[\\/]/)[0] === '..') throw Error('Capture path leaves the manifest directory');
    return readFile(path,'utf8');
  }
  const manifest = JSON.parse(await readFile(input,'utf8'));
  if (manifest.collection !== bravoCollection || !Array.isArray(manifest.pages) || !Array.isArray(manifest.products))
    throw Error('Expected an authorized capture of the LEGO Store Sofia collection');
  const adapter = bravoAdapter(sha256);
  const pages = new Map(manifest.pages.map(page=>[page.requested,page]));
  const products = new Map(manifest.products.map(row=>[row.product?.url,row]));
  if (pages.size !== manifest.pages.length || products.size !== manifest.products.length) throw Error('Duplicate capture entries');
  const candidates = new Set(), visited = new Set();
  let next = bravoCollection;
  while (next) {
    const page = pages.get(next);
    if (!page || visited.has(next)) throw Error('Missing or repeated collection page');
    visited.add(next);
    const result = adapter.discover(await capture(page.file),next,page.final);
    for (const url of result.candidates) candidates.add(url);
    next = result.next;
  }
  if (visited.size !== pages.size) throw Error('Manifest includes pages outside collection pagination');
  const now = Math.floor(Date.now()/1000), records = [], counts = {};
  for (const url of candidates) {
    const row = products.get(url);
    let status;
    if (!row) status = 'not_captured';
    else {
      try {
        const evidence = {...row};
        for (const field of ['official','brickset']) {
          if (row[field]) evidence[field] = {...row[field],body:await capture(row[field].file)};
        }
        const record = await adapter.verify(evidence,url,now);
        records.push(record);
        status = record.offer ? 'verified' : (record.item ? 'withheld_stock' : 'excluded');
      } catch (error) {
        status = 'unresolved';
        console.error(url, error.message);
      }
    }
    counts[status] = (counts[status]??0)+1;
  }
  console.log(JSON.stringify({pages:visited.size,candidates:candidates.size,...counts}));
  if (!counts.verified) throw Error('No verified, currently orderable offers. Snapshot was not created.');
  const snapshot = await encodeBundle(collectedSnapshot(records),sha256);
  await writeFile(output,snapshot,{flag:'wx',mode:0o600});
  await writeFile(output+'.sha256',`${sha256(snapshot)}  ${basename(output)}\n`,{flag:'wx',mode:0o600});
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
