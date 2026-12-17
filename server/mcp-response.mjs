// Bound both JSON and streamable HTTP replies. Ignore unrelated SSE messages
// and close the stream as soon as the matching response arrives.
export async function readMcpResult(response,id){
  const stream=response.headers.get('content-type')?.includes('text/event-stream');
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
  let message, data='', size=0;
  try{
    while(!message){
      const {done,value=''}=await reader.read();
      size+=value.length;
      if(size>100000)throw new Error('MCP response too large');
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
  if(message?.id!==id || !message.result || message.result.isError)throw new Error('MCP unavailable');
  return message.result;
}
