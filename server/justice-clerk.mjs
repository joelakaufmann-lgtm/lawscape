// Both research surfaces share one read-only CourtListener MCP transport.
// Only the Worker selects the endpoint, tool, result fields and filters.
import { publicCaseTerms } from '../js/data/clerk-terms.js';

const endpoint = 'https://mcp.courtlistener.com/';
const version = '2025-06-18';

export function courtListenerEnabled(env) {
  return !!(env.COURTLISTENER_API_TOKEN?.trim() || env.COURTLISTENER_MCP_TOKEN?.trim());
}

async function opinionSearch(env,query,scotus,detail) {
  const apiToken=env.COURTLISTENER_API_TOKEN?.trim();
  const signal=AbortSignal.timeout(detail?8500:4000);
  const headers={
    Authorization:apiToken?'Token '+apiToken:'Bearer '+env.COURTLISTENER_MCP_TOKEN.trim(), Accept:'application/json, text/event-stream',
    'Content-Type':'application/json',
  };
  async function rpc(id,method,params){
    const response=await fetch(endpoint,{method:'POST',headers,redirect:'error',signal,
      body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
    if(!response.ok)throw new Error('Clerk unavailable');
    if(!id)return;
    const session=response.headers.get('mcp-session-id');
    if(session)headers['mcp-session-id']=session;
    const stream=response.headers.get('content-type')?.includes('text/event-stream');
    const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
    let message, data='', size=0;
    try{
      while(!message){
        const {done,value=''}=await reader.read();
        size+=value.length;
        if(size>100000)throw new Error('Clerk response too large');
        data+=value;
        if(stream){
          const lines=data.split(/\r?\n/);
          data=done?'':lines.pop();
          for(const line of lines)if(line.startsWith('data:') && line.slice(5).trim()){
            const item=JSON.parse(line.slice(5));
            if(item.id===id)message=item;
          }
        }else if(done)message=JSON.parse(data);
        if(done)break;
      }
    }finally{await reader.cancel();}
    if(message?.id!==id || !message.result || message.result.isError)throw new Error('Clerk unavailable');
    return message.result;
  }
  const init=await rpc(1,'initialize',{protocolVersion:version,capabilities:{},clientInfo:{name:'LawScape',version:'1'}});
  headers['MCP-Protocol-Version']=init.protocolVersion;
  await rpc(undefined,'notifications/initialized',{});
  const fields=['caseName','dateFiled','absolute_url'];
  if(detail)fields.push('court','citation','opinions');
  const result=await rpc(2,'tools/call',{name:'search',arguments:{
    type:'o',...(scotus?{court:'scotus'}:{}),q:query,num_results:3,fields,
  }});
  const rows=(result.structuredContent??JSON.parse(result.content.find(block=>block.type==='text').text)).results;
  if(!Array.isArray(rows))throw new Error('Missing opinion list');
  const hits=[];
  for(const row of rows.slice(0,3)){
    const title=clean(row?.caseName);
    if(!title || title.length>180 || !/^\d{4}-\d\d-\d\d$/.test(row.dateFiled) ||
       typeof row.absolute_url!=='string' || !/^\/opinion\/\d+\/[\w-]{0,240}\/?$/.test(row.absolute_url))continue;
    const hit={title,date:row.dateFiled,url:'https://www.courtlistener.com'+row.absolute_url};
    if(detail){
      hit.court=clean(row.court).slice(0,130);
      hit.citation=clean(Array.isArray(row.citation)?row.citation[0]:row.citation).slice(0,80);
      const excerpt=Array.isArray(row.opinions)?row.opinions.find(o=>clean(o?.snippet)):null;
      const snippet=clean(excerpt?.snippet);
      hit.snippet=snippet.length>300?snippet.slice(0,299)+'…':snippet;
    }
    hits.push(hit);
  }
  if(rows.length&&!hits.length)throw new Error('No valid opinions');
  return hits;
}

function clean(text){
  return typeof text==='string'?text.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim():'';
}

// Justice referrals still accept only a short model-selected topic. They
// never send player text, use other courts, or feed results back to a model.
export async function researchOpinions(env,topic) {
  if(!courtListenerEnabled(env)||!/^[a-z]{2,24}( [a-z]{2,24}){1,7}$/.test(topic))return [];
  try{return await opinionSearch(env,topic,true,false);}
  catch{return [];}
}

// Nora and Mateo send only the public terms the player reviewed.
export function clerkRequest(body) {
  if(!body || !['nora','mateo'].includes(body.clerk) || !['all','scotus'].includes(body.scope)
    || typeof body.terms!=='string' || Object.keys(body).length!==3)return null;
  const terms=publicCaseTerms(body.terms);
  if(!terms)return null;
  return {clerk:body.clerk,scope:body.scope,terms};
}

export async function searchCaseLaw(env,input) {
  const query=clerkRequest(input);
  if(!query || !courtListenerEnabled(env))return null;
  try{return await opinionSearch(env,query.terms,query.scope==='scotus',true);}
  catch{return null;} // Different from a successful search with zero matches.
}
