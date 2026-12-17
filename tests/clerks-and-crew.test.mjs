import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES } from '../js/world/zones.js';
import { walkable } from '../server/movement.mjs';
import { DEPOSITIONS } from '../js/data/deposition.js';
import { characterEntries } from '../js/encounters.js';
import { districtSteps } from '../js/data/district-trial.js';
import { CLERK_LIBRARY, clerkNotes } from '../js/data/clerk-cases.js';
import { publicCaseTerms, suggestCaseTerms } from '../js/data/clerk-terms.js';
import { officialOpinion } from '../js/data/justice-sources.js';
import { clerkRequest, courtListenerEnabled, searchCaseLaw, researchOpinions } from '../server/justice-clerk.mjs';
import { reserve } from '../server/reservations.mjs';

test('one Rover Driver appears beside the freight and on both sides of the Sandoval file',()=>{
  const {depot,datacenter}=ZONES;
  assert.equal(depot.owner,'QuickShip Logistics, LLC');
  const bobby=depot.npcs.find(n=>n.talk==='rover_driver');
  assert.equal(bobby.name,'Bobby “Big Rig” Benson · Rover Driver');
  assert.equal(bobby.look.robotCrew,'bobby');
  assert.match(bobby.line,/tunnel/);
  assert.ok(walkable('depot',bobby.x,bobby.y));
  assert.ok(depot.props.some(p=>p.interact?.action==='shop_apartment'));
  for(const side of ['defend','take']){
    const witness=DEPOSITIONS.benson[side].witness;
    assert.equal(witness.look,bobby.look);
    assert.equal(witness.role,'Rover Driver');
    assert.equal(witness.name+' · '+witness.role,bobby.name);
  }
  const lead=datacenter.npcs.find(n=>n.talk==='mining_crew');
  assert.ok(walkable('datacenter',lead.x,lead.y));
  assert.ok(lead.look.hardHat);
  assert.equal(lead.look.robotCrew,'mara');
  assert.equal(lead.role,'Data Center Supervisor');
  assert.match(lead.line,/Data Center/);
  assert.ok(lead.topics.some(([,line])=>line.includes('Bobby')));
});

test('the staff keep existing journal slots, including Tim at the district counter',()=>{
  const court=ZONES.district_court;
  const clerk=court.npcs.find(n=>n.id==='district_clerk');
  assert.equal(clerk.name,'Tim Tungsten · District Clerk');
  assert.equal(clerk.look.robotCrew,'tim');
  assert.equal(clerk.name,court.props.find(p=>p.type==='clerkcounter').title);
  assert.match(districtSteps('scj-103').call[3],/Tim Tungsten/);
  const {known}=characterEntries({met:{
    district_clerk:{place:'district_court',first:3},
    mara_calder:{place:'datacenter',first:2},
    benson_defend:{place:'conference_room',first:1},
  }},360);
  assert.deepEqual(known.map(p=>[p.name,p.look.robotCrew]),[
    ['Tim Tungsten','tim'],['Mara Calder','mara'],['Bobby “Big Rig” Benson','bobby'],
  ]);
  assert.ok(known.every(p=>p.role.includes('Robot')));
});

test('both law clerks have distinct robots and public research can bypass the privileged meeting',()=>{
  const nora=ZONES.defender.npcs.find(n=>n.id==='defender_clerk');
  const mateo=ZONES.prosecutor.npcs.find(n=>n.id==='prosecutor_clerk');
  assert.equal(nora.look.robotLawClerk,'nora');
  assert.equal(mateo.look.robotLawClerk,'mateo');
  assert.equal(mateo.talk,'da_clerk');
  const phone=ZONES.attorneys_lobby.props.find(p=>p.interact?.action==='mateo_line');
  const {x,y}=phone.interact.standAt;
  assert.ok(walkable('attorneys_lobby',x,y));
});

test('local questions select dated, pinned passages. Separate writings are labeled',()=>{
  const topics=['Crawford','Apprendi','Booker','VMI','Bissonnette','Coinbase','Moody','Cunningham','Starbucks','Muldrow','Obergefell'];
  assert.equal(CLERK_LIBRARY.length,topics.length);
  for(const item of CLERK_LIBRARY)assert.deepEqual(clerkNotes(item.caption),[item]);
  for(const topic of topics){
    const [note]=clerkNotes('Explain '+topic);
    assert.equal(typeof note?.answer,'string',topic);
    assert.ok(note.answer.length>36,topic);
    assert.ok(note.date&&note.pin&&note.quote&&officialOpinion(note.url),topic);
  }
  assert.match(clerkNotes('Crawford')[0].answer,/prior opportunity/);
  assert.equal(clerkNotes('Moody')[0].credit,'Concurrence');
  assert.equal(clerkNotes('Can I cross-examine a witness?')[0].short,'Crawford');
  assert.equal(clerkNotes('530 U.S. 466')[0].short,'Apprendi');
  assert.equal(clerkNotes('What must a jury decide?')[0].short,'Apprendi');
  assert.deepEqual(clerkNotes('Arbitration').map(n=>n.short),['Bissonnette','Coinbase']);
  assert.deepEqual(clerkNotes('No matching case in this library'),[]);
  assert.equal(suggestCaseTerms('What did Crawford v. Washington hold?'),'Crawford v. Washington');
  assert.equal(suggestCaseTerms('My notes for me@example.com'),'');
  assert.equal(publicCaseTerms('  530 U.S.   466 '),'530 U.S. 466');
});

const input={clerk:'mateo',terms:'jury findings',scope:'all'};
const env={COURTLISTENER_API_TOKEN:'fixture-token'};
const record={caseName:'Test v. Example',court:'Example Court',dateFiled:'2023-02-05',absolute_url:'/opinion/45/test-v-example/',
  citation:['78 Test 123'],opinions:[{snippet:'A <mark>jury</mark>\n finding.<script></script>',download_url:'https://example.invalid/'}]};

test('arbitrary questions, sensitive details, search syntax and other tools never reach the provider',async t=>{
  let count=0;
  t.mock.method(globalThis,'fetch',async()=>{count++;throw Error()});
  assert.equal(courtListenerEnabled({COURTLISTENER_API_TOKEN:' '}),false);
  for(const change of [{scope:'other'},{clerk:'unknown'},{question:'file'},{terms:null},{tool:'read_document'},
    ...['',42,'x'.repeat(101),'a '.repeat(14),'a@b.net','https://invalid.org','court:scotus','client 123-45-6789'].map(terms=>({terms}))]){
    const body={...input,...change};
    assert.equal(clerkRequest(body),null,JSON.stringify(change));
    assert.equal(await searchCaseLaw(env,body),null);
  }
  assert.equal(await searchCaseLaw({},input),null);
  assert.equal(count,0);
});

test('both clerks share the read-only MCP tool and return only bounded opinion data',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    const req=new Request(url,init), msg=await req.json();
    calls.push({url,auth:req.headers.get('authorization'),redirect:init.redirect,msg});
    if(msg.method==='initialize')return Response.json({id:1,result:{protocolVersion:'2025-06-18'}});
    if(!msg.id)return new Response(null,{status:202});
    const results=[record,{...record,absolute_url:'/opinion/4/../../'},{...record,absolute_url:'https://example.invalid/'},record];
    return Response.json({id:2,result:{structuredContent:{results}}});
  });
  for(const [clerk,scope] of [['mateo','all'],['nora','scotus']]){
    const results=await searchCaseLaw(env,{...input,clerk,scope});
    assert.deepEqual(results,[{title:record.caseName,date:record.dateFiled,citation:'78 Test 123',court:record.court,
      url:'https://www.courtlistener.com'+record.absolute_url,snippet:'A jury finding.'}]);
    assert.deepEqual(calls.at(-1).msg.params,{name:'search',arguments:{
      type:'o',q:'jury findings',...(scope==='scotus'?{court:'scotus'}:{}),num_results:3,
      fields:['caseName','dateFiled','absolute_url','court','citation','opinions'],
    }});
    assert(!JSON.stringify(calls).includes(clerk));
  }
  assert.equal(calls.length,6);
  assert.deepEqual(await researchOpinions(env,'jury findings'),[{title:record.caseName,date:record.dateFiled,url:'https://www.courtlistener.com'+record.absolute_url}]);
  for(const c of calls){
    assert.equal(c.url,'https://mcp.courtlistener.com/');
    assert.equal(c.auth,'Token fixture-token');
    assert.equal(c.redirect,'manual');
    assert(!JSON.stringify(c.msg).includes('fixture-token'));
  }
});

test('MCP no matches, invalid results, oversized responses and provider failures are distinct',async t=>{
  let reply;
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    const msg=JSON.parse(init.body);
    if(msg.id===1)return Response.json({id:1,result:{protocolVersion:'2025-06-18'}});
    if(!msg.id)return new Response(null,{status:202});
    return reply;
  });
  reply=Response.json({id:2,result:{content:[{type:'text',text:'{"results":[]}'}]}});
  assert.deepEqual(await searchCaseLaw(env,input),[]);
  for(reply of [Response.redirect('https://example.org/'),new Response(null,{status:401}),new Response(null,{status:429}),
    Response.json({id:2,result:{isError:true}}),Response.json({id:2,result:{structuredContent:{results:[{}]}}}),
    Response.json({id:2,result:{structuredContent:{results:[],large:'a'.repeat(100001)}}})])
    assert.equal(await searchCaseLaw(env,input),null);
});

test('the daily account allowance is shared by both clerks and independent of Jev',()=>{
  const store=new Map(),kv={get:k=>store.get(k),put:(k,v)=>store.set(k,v)};
  const search=now=>reserve(kv,now,'clerkSearches',20);
  assert.ok(search(0));
  assert.equal(search(1000),false);
  for(let i=1;i<20;i++)assert.ok(search(i*1500));
  assert.equal(search(35000),false);
  assert.ok(reserve(kv,35000,'jevLessons',30));
  assert.ok(search(86400000));
});
