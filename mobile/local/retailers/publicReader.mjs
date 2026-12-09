import {escapePattern} from './markup.mjs';
import {CollectionStopped,SourceFailure} from './collectionErrors.mjs';
import {SourcePause} from './collection.mjs';

const identity = 'Brickwatch/1.0 (personal LEGO price tracker)';
const hostPaths = new Map([
  ['https://comsed.net',/^\/(?:sitemap_products\.xml|lego-[^/]+)$/i],
  ['https://www.ozone.bg',/^\/(?:brand-lego\/(?:\?p=[1-9]\d{0,2})?|product\/[a-z\d-]+\/)$/],
  ['https://bricks.bg',/^\/(?:\d+-[a-z\d-]+|[\w-]+\/[\w-]+\.html)?$/],
  ['https://www.lego.com',/^\/(?:sitemap-productPage-en-DE0\.xml|en-(?:de|ie)\/product\/[a-z\d-]+-\d{4,7})$/],
  ['https://brickset.com',/^\/sets\/\d{4,7}-1(?:\/[a-z\d-]+)?$/i],
]);

export function robotsRules(text) {
  const groups = [];
  let group, started = false;
  for (const raw of text.split(/\r?\n/)) {
    const match = /^\s*([^:]+):\s*(.*?)\s*$/.exec(raw.split('#')[0]);
    if (!match) continue;
    const [,name,value] = match;
    switch (name.toLowerCase().trim()) {
      case 'user-agent':
        if (!group || started) groups.push(group={agents:[],rules:[],delay:0});
        group.agents.push(value.toLowerCase());
        started=false;
        break;
      case 'allow': case 'disallow': {
        if (!group) break;
        started=true;
        if (!value) break;
        const end=value.endsWith('$');
        const path=end?value.slice(0,-1):value;
        group.rules.push({allow:name.toLowerCase().trim()==='allow',size:path.replaceAll('*','').length,
          match:new RegExp('^'+path.split('*').map(escapePattern).join('.*')+(end?'$':''))});
        break;
      }
      case 'crawl-delay':
        if (group){ started=true; group.delay=Math.max(group.delay,Number(value)||0); }
        break;
    }
  }
  if (!groups.length) throw Error('Could not read retailer robots policy');
  const scores = groups.map(group=>Math.max(-1,...group.agents.map(agent=>agent==='*'?0:agent && 'brickwatch'.startsWith(agent)?agent.length:-1)));
  const best = Math.max(...scores);
  const applicable = groups.filter((_,i)=>best>=0 && scores[i]===best);
  const sorted = applicable.flatMap(group=>group.rules).sort((a,b)=>b.size-a.size || Number(b.allow)-Number(a.allow));
  return {delay:Math.max(3,...applicable.map(group=>group.delay)),allows:path=>sorted.find(rule=>rule.match.test(path))?.allow??true};
}

export function retryAfter(value,now) {
  if (/^\d+$/.test(value??'')) return now+Math.min(Number(value),Number.MAX_SAFE_INTEGER-now);
  const date = Math.floor(Date.parse(value)/1000);
  return Number.isSafeInteger(date)?date:now;
}

export class HTTPStatus extends Error {
  constructor(status,url,checked){super(`HTTP ${status}`);this.status=status;this.url=url;this.checked=checked;}
}

export function publicReader({fetcher,preferences,clock=()=>Math.floor(Date.now()/1000),sleep=ms=>new Promise(r=>setTimeout(r,ms)),beforeRequest=()=>{},currentSignal=()=>null}) {
  const policies=new Map(), last=new Map();
  let queue=Promise.resolve();
  const metrics={requests:{},failed:{}};
  function identityFor(value){
    const url=new URL(value);
    if (url.username||url.password||url.hash||!hostPaths.has(url.origin)) throw Error('Unexpected public source URL');
    const path=url.pathname+url.search;
    if (path!=='/robots.txt'&&!hostPaths.get(url.origin).test(decodeURI(path))) throw Error('Unexpected public source route');
    return {url,path};
  }
  async function responseText(response,limit){
    if (Number(response.headers.get('content-length'))>limit) throw Error('Public response too large');
    if (!response.body?.getReader) throw Error('A streaming source reader is required');
    const reader=response.body.getReader(), chunks=[];
    let size=0;
    try {
      while (true) {
        const {done,value}=await reader.read();
        if(done)break;
        size+=value.length;
        if(size>limit)throw Error('Public response too large');
        chunks.push(value);
      }
    } catch (error) {await reader.cancel().catch(()=>{});throw error;}
    const bytes=new Uint8Array(size);
    let offset=0;
    for (const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    return new TextDecoder().decode(bytes);
  }
  async function download(url, delay, limit, conditional){
    const host=url.hostname;
    const key='source.pause.'+host;
    const paused=await preferences.get(key);
    if (paused>clock()) throw new SourcePause('Source cooldown',paused);
    if(last.has(host))await sleep(Math.max(0,last.get(host)+delay*1000-Date.now()));
    beforeRequest();
    const signal=currentSignal();
    const checkStopped=()=>{if(signal?.aborted)throw new CollectionStopped(signal.reason);};
    checkStopped();
    last.set(host,Date.now());
    const abort=new AbortController();
    const stop=()=>abort.abort();
    signal?.addEventListener('abort',stop,{once:true});
    const timer=setTimeout(stop,15000);
    metrics.requests[host]=(metrics.requests[host]??0)+1;
    try {
      let response;
      try{response=await fetcher(url.href,{redirect:'manual',credentials:'omit',signal:abort.signal,
        headers:{'User-Agent':identity,'Cache-Control':'no-cache',
          ...(conditional?.etag?{'If-None-Match':conditional.etag}:{}),
          ...(conditional?.modified?{'If-Modified-Since':conditional.modified}:{})}});
      }catch{checkStopped();throw new SourceFailure(abort.signal.aborted?'timeout':'connection');}
      if(response.url && response.url!==url.href) throw Error('Source redirect was not handled explicitly');
      if([301,302,303,307,308].includes(response.status)) {
        const target=response.headers.get('location');
        await response.body?.cancel().catch(()=>{});
        if(!target)throw Error('Source redirect has no destination');
        return {redirect:new URL(target,url).href};
      }
      if(response.redirected) throw Error('Unexpected automatic source redirect');
      const now=clock();
      if([401,403,429,503].includes(response.status)) {
        const until=Math.max(now+([401,403].includes(response.status)?3600:900),retryAfter(response.headers.get('retry-after'),now));
        await preferences.set(key,until);
        throw new SourcePause(`HTTP ${response.status}`,until,response.status);
      }
      const age = Number(response.headers.get('age')??0);
      const date = Math.floor(Date.parse(response.headers.get('date'))/1000);
      const checked=Math.min(now-Math.max(0,Number.isSafeInteger(age)?age:0),Number.isSafeInteger(date)?date:now);
      if(response.status===304&&conditional) return {url:url.href,checked,notModified:true,validators:conditional};
      if(!response.ok)throw new HTTPStatus(response.status,url.href,checked);
      return {url:url.href,body:await responseText(response,limit),checked,
        validators:{etag:response.headers.get('etag'),modified:response.headers.get('last-modified')}};
    } catch(error) {
      checkStopped();
      if(abort.signal.aborted)throw new SourceFailure('timeout');
      metrics.failed[host]=(metrics.failed[host]??0)+1;
      abort.abort();
      throw error;
    } finally {clearTimeout(timer);signal?.removeEventListener('abort',stop);}
  }
  async function get(value,limit,conditional){
    let {url,path}=identityFor(value);
    const origin=url.origin;
    let policy=policies.get(origin);
    if(!policy || policy.expiry<=clock()){
      const result=await download(new URL('/robots.txt',origin),3,128*1024);
      if(!result.body)throw Error('Could not verify robots policy');
      policy={...robotsRules(result.body),expiry:clock()+3600};
      policies.set(origin,policy);
    }
    for(let redirects=0;redirects<4;redirects++){
      if(url.origin!==origin||!policy.allows(path))throw new SourceFailure('access');
      const result=await download(url,policy.delay,limit,redirects===0?conditional:null);
      if(!result.redirect)return result;
      ({url,path}=identityFor(result.redirect));
    }
    throw Error('Too many source redirects');
  }
  return {metrics,get:(url,limit=2*1024*1024,conditional=null)=>{
    const task=queue.then(()=>get(url,limit,conditional));queue=task.catch(()=>{});return task;
  }};
}
