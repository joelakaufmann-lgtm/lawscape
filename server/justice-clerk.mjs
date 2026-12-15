// Optional read-only clerk lookup. No model-controlled endpoints, tools, court
// filters or instructions. Search results are reading leads, never quotations.
const endpoint = 'https://mcp.courtlistener.com/';
const version = '2025-06-18';

export async function researchOpinions(env, topic) {
  const token=env.COURTLISTENER_MCP_TOKEN?.trim();
  if(!token || !/^[a-z]{2,24}( [a-z]{2,24}){1,7}$/.test(topic))return [];
  const signal=AbortSignal.timeout(4000);
  const headers={
    Authorization:'Bearer '+token, Accept:'application/json, text/event-stream',
    'Content-Type':'application/json',
  };
  async function rpc(id,method,params){
    const response=await fetch(endpoint,{method:'POST',headers,redirect:'error',signal,
      body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
    if(!response.ok)throw new Error('Clerk unavailable');
    if(!id)return;
    const session=response.headers.get('mcp-session-id');
    if(session)headers['mcp-session-id']=session;
    let message;
    if(response.headers.get('content-type')?.includes('text/event-stream')){
      const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
      let data='';
      try{
        while(!message){
          const {done,value}=await reader.read();
          if(done)break;
          data+=value;
          if(data.length>100000)throw new Error('Clerk response too large');
          const lines=data.split(/\r?\n/);
          data=lines.pop();
          for(const line of lines)if(line.startsWith('data:') && line.slice(5).trim()){
            const item=JSON.parse(line.slice(5));
            if(item.id===id)message=item;
          }
        }
      }finally{await reader.cancel();}
    }else message=await response.json();
    if(message?.id!==id || !message.result || message.result.isError)throw new Error('No search results');
    return message.result;
  }
  try{
    const init=await rpc(1,'initialize',{protocolVersion:version,capabilities:{},clientInfo:{name:'LawScape',version:'1'}});
    headers['MCP-Protocol-Version']=init.protocolVersion;
    await rpc(undefined,'notifications/initialized',{});
    const result=await rpc(2,'tools/call',{name:'search',arguments:{
      type:'o',court:'scotus',q:topic,num_results:3,fields:['caseName','dateFiled','absolute_url'],
    }});
    const rows=(result.structuredContent??JSON.parse(result.content.find(block=>block.type==='text').text)).results;
    return rows.slice(0,3).filter(r=>typeof r?.caseName==='string' && r.caseName.length<=180 &&
      /^\d{4}-\d\d-\d\d$/.test(r.dateFiled) && /^\/opinion\/\d+\/[\w-]*\/?$/.test(r.absolute_url))
      .map(r=>({title:r.caseName,date:r.dateFiled,url:'https://www.courtlistener.com'+r.absolute_url}));
  }catch{
    // Authentication, transport or search failures must preserve the partial answer.
    return [];
  }
}
