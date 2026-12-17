// Only this Worker request handles the player's key. The account object gets
// a random reservation ID, never a credential, query or response.
import { regulatoryRequest, regulatoryDay, SEARCH_LIMIT } from '../js/data/regulatory.js';
import { readMcpResult } from './mcp-response.mjs';

export const techieray = { name:'techieray', url:'https://mcp.techieray.com/mcp' };
const bucket='raySearches';

// Synchronous inside one Account. Reserve before calling MCP, then commit
// only verified lookups. An interrupted request releases its slot on expiry.
export function mapAllowance(kv,now,action='read',id){
  const day=regulatoryDay(now);
  const saved=kv.get(bucket);
  const record=saved?.day===day?saved:{day,count:0};
  const pending=(record.pending||[]).filter(r=>r.expires>now);
  const remaining=()=>Math.max(0,SEARCH_LIMIT-record.count-pending.length);
  const character=kv.get('doc')?.character;
  const here=character?.zone==='lq_regulatory' && character.runStatus!=='ended';
  if(action==='commit'||action==='release'){
    const index=pending.findIndex(r=>r.id===id);
    if(index<0)return {ok:false,code:'expired',day,left:remaining()};
    pending.splice(index,1);
    if(action==='commit')record.count++;
    kv.put(bucket,{...record,pending});
  }
  if(!here)return {ok:false,code:'visit_room'};
  if(action==='reserve'){
    if(!remaining())return {ok:false,day,left:0,code:pending.length?'busy':'daily_limit'};
    pending.push({id,expires:now+30000});
    kv.put(bucket,{...record,pending});
  }
  return {ok:true,day,left:remaining(),inFlight:pending.length};
}

function sourceLink(raw){
  if(typeof raw!=='string'||raw.length>2048)return null;
  try{
    const url=new URL(raw);
    return url.protocol==='https:' && !url.username && !url.password
      && /\.[a-z]{2,}$/i.test(url.hostname) && !/\.(localhost|local|internal)$/i.test(url.hostname) ? url.href : null;
  }catch{return null;}
}

// A single-jurisdiction search also works anonymously. A 200 and five
// titles alone do not establish that the player's credential was accepted.
function keyedResponse(data){
  const fields=[data.access,data.tier].filter(v=>typeof v==='string').map(v=>v.trim());
  if(data.error || fields.some(v=>/\b(free|anonymous|invalid|unauthenticated|expired|denied|required|subscribe|upgrade|unauthorized)\b/i.test(v)))return false;
  if(fields.some(v=>/^(paid|individual|team|professional|platform|standard|pro|commercial)( tier| plan)?$/i.test(v)))return true;
  return data.results.some(row=>(typeof row?.desc==='string' && row.desc.trim()) ||
    ['categories','tags'].some(k=>Array.isArray(row?.[k]) && row[k].length));
}

const failed=(code,status)=>({code,status});
async function searchRegulations(key,query){
  const args={country_codes:[query.country],max_results:5};
  if(query.topic!=='overview')args.keyword=query.topic;
  try{
    const response=await fetch(techieray.url,{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(12500),
      headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream',Authorization:'Bearer '+key},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',
        params:{name:'search_regulations',arguments:args}}),
    });
    if([401,403].includes(response.status))return failed('invalid_key',422);
    if(response.status===429)return failed('provider_limit',429);
    if(!response.ok)return failed('unavailable',503);
    const result=await readMcpResult(response,1);
    const payload=result.structuredContent?.result??result.structuredContent??result.content?.find(c=>c.type==='text')?.text;
    const data=typeof payload==='string'?JSON.parse(payload):payload;
    if(!Array.isArray(data?.results))return failed('unavailable',503);
    if(!keyedResponse(data))return failed('unverified',422);
    const hits=[];
    for(const row of data.results.slice(0,5)){
      const url=sourceLink(row?.url);
      if(!url || row.country!==query.country || typeof row.label!=='string')continue;
      const title=row.label.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().replace(/:$/,'');
      if(title && title.length<=400 && !url.includes(key) && !title.includes(key))hits.push({title,url});
    }
    return data.results.length&&!hits.length?failed('unavailable',503):{results:hits};
  }catch{return failed('unavailable',503);}
}

export async function mapRequest(account,env,body){
  const live=env.TECHIERAY_ENABLED!=='0';
  if(body===undefined){
    const status=await account.mapAllowance('read');
    return {status:status.ok?200:409,body:{...status,live}};
  }
  const {apiKey,...input}=body||{};
  const query=regulatoryRequest(input);
  if(!query)return {status:400,body:{ok:false,code:'bad_request'}};
  if(!live)return {status:503,body:{ok:false,code:'disabled'}};
  if(typeof apiKey!=='string'||!apiKey)return {status:400,body:{ok:false,code:'key_required'}};
  if(apiKey.length>512 || !/^[A-Za-z0-9._~+\/-]+=*$/.test(apiKey))return {status:400,body:{ok:false,code:'invalid_key'}};
  const id=crypto.randomUUID();
  const slot=await account.mapAllowance('reserve',id);
  if(!slot.ok)return {status:slot.code==='daily_limit'?429:409,body:slot};
  const answer=await searchRegulations(apiKey,query);
  const allowance=await account.mapAllowance(answer.results?'commit':'release',id);
  if(!allowance.ok)return {status:409,body:allowance};
  return answer.results?{status:200,body:{...allowance,results:answer.results}}
    :{status:answer.status,body:{...allowance,ok:false,code:answer.code}};
}
