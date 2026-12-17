import test from 'node:test';
import assert from 'node:assert/strict';
import { LQ_FLOORS } from '../js/data/legalquants.js';
import { MARKETS, regulatoryRequest } from '../js/data/regulatory.js';
import { WORLD_OUTLINES } from '../js/data/world-outlines.js';
import { ZONES } from '../js/world/zones.js';
import { PROPS } from '../js/world/props.js';
import { walkable } from '../server/movement.mjs';
import { localAllowance } from '../js/ui/regulatory.js';
import { techieray, mapRequest, mapAllowance } from '../server/techieray.mjs';

const input={country:'AU',topic:'privacy'};
const keyed={...input,apiKey:'fixture-account-one'};
const day=86400000;
// A stale operator key must never authorize or replace a player's key.
const env={TECHIERAY_API_KEY:'fixture-shared-ignored'};
const row={country:'AU',label:'Example:',url:'https://example.org/guidance'};
const reply=data=>Response.json({id:1,result:{structuredContent:data}});

function account(zone='lq_regulatory'){
  const kv=new Map([['doc',{character:{zone,runStatus:'active'}}]]);
  kv.put=(key,value)=>kv.set(key,structuredClone(value));
  const calls=[];
  return {kv,calls,now:0,mapAllowance(action,id){
    calls.push([action,id]);
    return mapAllowance(kv,this.now,action,id);
  }};
}

test('the map and both side terminals are reachable from the LQ elevator',()=>{
  assert.equal(LQ_FLOORS[4],'lq_regulatory');
  const zone=ZONES.lq_regulatory;
  const actions=zone.props.filter(p=>p.interact).map(p=>p.interact);
  assert.deepEqual(actions.map(p=>p.action),['regulatory_map','ray_guide','ray_profiles']);
  for(const {standAt:{x,y}} of actions)assert.ok(walkable(zone.id,x,y));
  const def=PROPS.regulatory_wall;
  const renderer={worldToScreen:()=>({x:0,y:0}),viewScale:1};
  assert.ok(def.hitTest(renderer,zone.props[0],192,96-126));
  assert.ok(!def.hitTest(renderer,zone.props[0],192,96+10));
  assert.ok(Object.keys(WORLD_OUTLINES).length>170);
  assert.ok(Object.keys(WORLD_OUTLINES).every(code=>MARKETS.includes(code)));
});

test('solo local searches count submissions only, across screen reopenings',()=>{
  assert.equal(localAllowance(day-1).left,3);
  for(let i=2;i>=0;i--) {
    assert.equal(localAllowance(day-1,true).left,i);
    assert.equal(localAllowance(day-1).left,i);
  }
  assert.equal(localAllowance(day-1,true).code,'daily_limit');
  assert.equal(localAllowance(day).left,3);
});

test('map status, malformed input, missing personal keys and disabled lookups never call MCP',async t=>{
  const provider=t.mock.method(globalThis,'fetch',async()=>assert.fail('unexpected provider request'));
  const a=account();
  assert.deepEqual((await mapRequest(a,env)).body,{ok:true,day:0,left:3,inFlight:0,live:true});
  for(const body of [null,[],{}, {...keyed,topic:'__proto__'}, {...keyed,topic:'private case'},
    {...keyed,country:['AU','EU']}, {...keyed,tool:'read_primary_source'}, {...keyed,country:'XX'}]){
    assert.deepEqual(await mapRequest(a,env,body),{status:400,body:{ok:false,code:'bad_request'}});
  }
  assert.deepEqual(regulatoryRequest({country:'US-CA',topic:'overview'}),{country:'US-CA',topic:'overview'});
  for(const apiKey of [undefined,'',null,[],123]){
    assert.deepEqual(await mapRequest(a,env,{...input,apiKey}),{status:400,body:{ok:false,code:'key_required'}});
  }
  for(const apiKey of ['x'.repeat(513),'x\r\nBad: value','with spaces','a=b','?query']){
    assert.deepEqual(await mapRequest(a,env,{...input,apiKey}),{status:400,body:{ok:false,code:'invalid_key'}});
  }
  const disabled={...env,TECHIERAY_ENABLED:'0'};
  assert.equal((await mapRequest(a,disabled)).body.live,false);
  assert.deepEqual(await mapRequest(a,disabled,keyed),{status:503,body:{ok:false,code:'disabled'}});
  assert.ok(a.calls.every(([action])=>action==='read'));
  assert.equal(provider.mock.callCount(),0);
});

test('only an active visitor can reserve, and concurrent reservations block a fourth request',async t=>{
  const pending=Promise.withResolvers();
  const provider=t.mock.method(globalThis,'fetch',async()=>{
    await pending.promise;
    return reply({tier:'Individual',results:[]});
  });
  const a=account('street'),b=account();
  assert.equal((await mapRequest(a,env)).status,409);
  assert.equal((await mapRequest(a,env,keyed)).body.code,'visit_room');
  a.kv.set('doc',{character:{zone:'lq_regulatory',runStatus:'ended'}});
  assert.equal((await mapRequest(a,env,keyed)).body.code,'visit_room');
  assert.equal(provider.mock.callCount(),0);
  a.kv.set('doc',{character:{zone:'lq_regulatory',runStatus:'active'}});
  const attempts=Array.from({length:3},()=>mapRequest(a,env,keyed));
  assert.deepEqual(a.mapAllowance('read'),{ok:true,day:0,left:0,inFlight:3});
  const busy=await mapRequest(a,env,keyed);
  assert.equal(busy.status,409);
  assert.equal(busy.body.code,'busy');
  assert.equal(provider.mock.callCount(),3);
  assert.equal(b.mapAllowance('read').left,3);
  pending.resolve();
  for(const {status,body} of await Promise.all(attempts)){
    assert.equal(status,200);
    assert.deepEqual(body.results,[]);
    assert.equal(body.left,0);
  }
  assert.equal(a.mapAllowance('read').inFlight,0);
  a.kv.set('doc',{character:{zone:'lq_regulatory',runId:'replacement'}});
  const exhausted=await mapRequest(a,env,keyed);
  assert.equal(exhausted.status,429);
  assert.equal(exhausted.body.code,'daily_limit');
  assert.equal(provider.mock.callCount(),3);
  a.now=day;
  assert.equal((await mapRequest(a,env,keyed)).body.left,2);
});

test('slots expire, settle once, and cannot debit a new UTC day',()=>{
  const a=account(), slot=(action,id)=>a.mapAllowance(action,id);
  assert.equal(slot('reserve','lost').left,2);
  a.now=29999;
  assert.equal(slot('read').inFlight,1);
  a.now=30000;
  assert.equal(slot('read').left,3);
  assert.equal(slot('commit','lost').code,'expired');
  assert.equal(slot('reserve','second').left,2);
  assert.equal(slot('release','wrong').code,'expired');
  assert.equal(slot('release','second').left,3);
  assert.equal(slot('commit','second').code,'expired');
  assert.equal(slot('reserve','done').left,2);
  assert.equal(slot('commit','done').left,2);
  assert.equal(slot('commit','done').code,'expired');
  a.now=day-1;
  assert.equal(slot('reserve','midnight').left,1);
  a.now=day;
  assert.equal(slot('commit','midnight').code,'expired');
  assert.deepEqual(slot('read'),{ok:true,day:1,left:3,inFlight:0});
});

test('provider refusals, anonymous downgrades and transport failures release the slot for retry',async t=>{
  const a=account();
  let answer;
  const provider=t.mock.method(globalThis,'fetch',async()=>answer());
  for(const [fixture,status,code] of [
    [()=>new Response(null,{status:401}),422,'invalid_key'],
    [()=>new Response(null,{status:403}),422,'invalid_key'],
    [()=>new Response(null,{status:429}),429,'provider_limit'],
    [()=>Response.redirect('https://example.org/login'),503,'unavailable'],
    [()=>new Response(null,{status:503}),503,'unavailable'],
    [()=>{throw new Error(keyed.apiKey);},503,'unavailable'],
    [()=>Response.json({id:1,result:{isError:true}}),503,'unavailable'],
    [()=>reply({message:keyed.apiKey}),503,'unavailable'],
    [()=>reply({access:'Free tier — upgrade to a paid plan',results:[row]}),422,'unverified'],
    [()=>reply({access:'Paid plan required',results:[row]}),422,'unverified'],
    [()=>reply({access:'Subscribe to Individual',results:[row]}),422,'unverified'],
    [()=>reply({access:'anonymous',results:[{...row,desc:'teaser'}]}),422,'unverified'],
    [()=>reply({tier:'expired',results:[row]}),422,'unverified'],
    [()=>reply({results:[row]}),422,'unverified'],
    [()=>reply({results:[]}),422,'unverified'],
    [()=>reply({tier:'Individual',results:[{...row,url:'javascript:alert(1)'}]}),503,'unavailable'],
  ]){
    answer=fixture;
    const before=provider.mock.callCount();
    const response=await mapRequest(a,env,keyed);
    assert.equal(provider.mock.callCount(),before+1,'no anonymous retry');
    assert.deepEqual(response,{status,body:{ok:false,code,day:0,left:3,inFlight:0}});
    const [[reserve,id],[release,other]]=a.calls.slice(-2);
    assert.ok(id&&reserve==='reserve'&&release==='release'&&id===other);
  }
  answer=()=>reply({results:[{...row,categories:['Privacy']}]});
  const retried=await mapRequest(a,env,{...keyed,apiKey:'replacement-key'});
  assert.equal(retried.status,200);
  assert.equal(retried.body.left,2);
  assert.equal(provider.mock.calls.at(-1).arguments[1].headers.Authorization,'Bearer replacement-key');
});

test('the MCP lookup uses only the requesting player’s key, never echoing it or retaining it in the account',async t=>{
  const calls=[], a=account(), b=account();
  const other={...input,apiKey:'fixture-account-two',topic:'overview'};
  t.mock.method(globalThis,'fetch',async(endpoint,opts)=>{
    const body=JSON.parse(opts.body);
    calls.push({endpoint,body,auth:opts.headers.Authorization,redirect:opts.redirect});
    const key=opts.headers.Authorization.slice(7);
    const rows=[{...row,desc:'paid details',instrument_id:'internal'}, {...row,url:'https://bad@example.org'},
      {...row,country:'JP'},{...row,label:key},{...row,url:row.url+'?value='+key},row];
    const result={structuredContent:{result:JSON.stringify({results:rows})}};
    const event='event: message\r\ndata: '+JSON.stringify({jsonrpc:'2.0',id:1,result})+'\r\n\r\n';
    return new Response(event,{headers:{'Content-Type':'text/event-stream'}});
  });
  const responses=await Promise.all([mapRequest(a,env,keyed),mapRequest(b,env,other)]);
  assert.equal(techieray.name,'techieray');
  assert.equal(calls.length,2);
  for(const [i,who] of [a,b].entries()){
    const query=[keyed,other][i];
    assert.deepEqual(calls[i],{endpoint:'https://mcp.techieray.com/mcp',auth:'Bearer '+query.apiKey,redirect:'manual',
      body:{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'search_regulations',
        arguments:{country_codes:['AU'],max_results:5,...(i===0?{keyword:'privacy'}:{})}}}});
    assert.deepEqual(responses[i],{status:200,body:{ok:true,day:0,left:2,inFlight:0,results:[{title:'Example',url:row.url}]}});
    const recorded=JSON.stringify([who.calls,[...who.kv]]);
    for(const forbidden of [keyed.apiKey,other.apiKey,env.TECHIERAY_API_KEY,input.topic,row.url])assert.ok(!recorded.includes(forbidden));
  }
  assert.notEqual(a.calls[0][1],b.calls[0][1]);
});
