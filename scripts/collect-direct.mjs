import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {basename} from 'node:path';
import {publicReader} from '../mobile/local/retailers/publicReader.mjs';
import {directAdapter} from '../mobile/local/retailers/directAdapter.mjs';
import {legoCatalogue} from '../mobile/local/retailers/officialIndex.mjs';
import {collectedSnapshot} from '../mobile/local/retailers/collection.mjs';
import {comsed} from '../mobile/local/retailers/comsed.mjs';
import {ozone} from '../mobile/local/retailers/ozone.mjs';
import {bricks} from '../mobile/local/retailers/bricks.mjs';
import {encodeBundle} from '../mobile/local/portable.mjs';

const [, , output, amount='12', pages='2', ...preferred]=process.argv;
const products=Math.min(80,Number(amount));
const pageLimit=Math.min(12,Number(pages));
const clock=()=>Math.floor(Date.now()/1000);
const hash=body=>createHash('sha256').update(body).digest('hex');
async function main(){
  if(!output||!(products>=1)||!(pageLimit>=1))throw Error('Usage: node scripts/collect-direct.mjs output.json [listings per retailer] [pages per retailer] [priority set numbers...]');
  const memory=new Map();
  const preferences={get:key=>memory.get(key),set:(key,value)=>memory.set(key,value)};
  const http=publicReader({fetcher:fetch,preferences,clock});
  const lego=legoCatalogue(http,preferences,clock,hash);
  const records=[],coverage={};
  for(const source of [comsed,ozone,bricks]){
    const {adapter,reader}=directAdapter(source,http,lego,hash,clock);
    const report=coverage[source.key]={pages:0,candidates:0,duplicateLinks:0,noOfficialCandidate:0,checked:0,states:{},errors:{}};
    const entries=new Map();
    const state={};
    let next=adapter.collection;
    const reportError=error=>{report.errors[error.message]=(report.errors[error.message]??0)+1;};
    for(let i=0;i<pageLimit&&next;i++){
      try{
        const capture=await reader.page(next);
        const page=adapter.discover(capture.body,next,capture.url,state);
        report.pages++;
        report.noOfficialCandidate+=page.unresolved;
        for(const [url,number] of page.candidates){if(entries.has(url))report.duplicateLinks++; entries.set(url,number);}
        state.sections=page.sections;
        next=page.next;
      }catch(error){reportError(error);break;}
    }
    report.candidates=entries.size;
    report.uniqueCandidates=new Set(entries.values()).size;
    report.partialPagination=Boolean(next);
    const accepted=[];
    const candidates=[...entries].sort((a,b)=>Number(preferred.includes(b[1]))-Number(preferred.includes(a[1])));
    for(const [url,number] of candidates.slice(0,products)){
      try{
        const record=await reader.product(url,number);
        report.checked++;
        report.states[record.state]=(report.states[record.state]??0)+1;
        if(record.offer){accepted.push(record);records.push(record);}
      }catch(error){reportError(error);}
    }
    report.verifiedIdentities=new Set(accepted.map(row=>row.number)).size;
    report.onlineOffers=accepted.length;
    console.log(source.key,JSON.stringify(report));
  }
  console.log('Network',JSON.stringify(http.metrics));
  if(!records.length)throw Error('No verified offers. Snapshot was not created.');
  const snapshot=await encodeBundle(collectedSnapshot(records),hash);
  await writeFile(output,snapshot,{flag:'wx',mode:0o600});
  await writeFile(output+'.sha256',`${hash(snapshot)}  ${basename(output)}\n`,{flag:'wx',mode:0o600});
  console.log('Snapshot',JSON.stringify({bytes:Buffer.byteLength(snapshot),uniqueSets:new Set(records.map(row=>row.number)).size,sha256:hash(snapshot)}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
