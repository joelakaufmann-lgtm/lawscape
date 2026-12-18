import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { installRegistry,expireCredentials,registryAction,publicFlair,nextExpiry } from '../server/registry.mjs';
import { ALL_MAIL_SCENARIOS } from '../js/data/mail.js';
import { createRoom,onConnect,onMessage,snapshotFor } from '../server/room-logic.mjs';
import { newRoom,applyRoomMessage } from '../js/online/room.js';

function registry(){
  const db=new DatabaseSync(':memory:');
  const sql={exec(stmt,...args){const result=db.prepare(stmt).all(...args);return {toArray:()=>result};}};
  installRegistry(sql);
  let now=10000;
  const call=(op,fields={},owner='a',atBar=false)=>registryAction(sql,{owner,atBar,email:owner+'@example.com',admin:owner==='admin',enabled:true,applicant:owner==='admin'?{email:'a@example.com',owner:'a'}:null},{op,...fields},now);
  const request=area=>call('email_review',{area,consent:true,name:'Synthetic Reviewer',reference:'sample 37'},'admin').licenses.find(r=>r.area===area);
  function approve(area){
    const id=request(area).id;
    assert.equal(call('decide',{id,decision:'approved',eligible:true,contactVerified:true},'admin').ok,true);
    return id;
  }
  return {call,request,approve,sql,flair:()=>publicFlair(sql,'a',now),advance(ms){now+=ms;expireCredentials(sql,now);}};
}
test('proof stays private, approval requires two separate checks, display is optional and revocation immediate',()=>{
  const {call,request,flair}=registry();
  const {id}=request('Nevada');request('California');
  assert.equal(call('admin',{admin:true}).ok,false);
  assert.ok(!JSON.stringify(call('overview')).includes('sample 37'));
  assert.equal(call('admin',{},'admin').requests[0].reference,'sample 37');
  const decision={id,decision:'approved',eligible:true,contactVerified:true};
  assert.equal(call('decide',decision).ok,false);
  assert.equal(call('decide',{...decision,eligible:false},'admin').ok,false);
  assert.equal(call('decide',{...decision,contactVerified:false},'admin').ok,false);
  assert.ok(call('decide',decision,'admin').ok);
  assert.equal(call('admin',{},'admin').requests.find(r=>r.id===id).reference,null);
  assert.deepEqual(flair(),[]);
  assert.equal(call('display',{id,visible:true},'b').ok,false);
  assert.ok(call('display',{id,visible:true}).ok);
  assert.deepEqual(flair(),['Nevada']);
  const items=call('queue').items;
  assert.equal(items.length,18);assert.ok(items.every(item=>item.area==='Nevada'));
  const other=ALL_MAIL_SCENARIOS.find(s=>s.jurisdiction==='California');
  assert.equal(call('question',{id:other.id,revision:items[0].revision}).ok,false);
  assert.ok(call('question',items[0]).item.question.choices.length);
  assert.ok(call('decide',{id,decision:'revoked'},'admin').ok);
  assert.deepEqual(flair(),[]);
  assert.equal(call('question',items[0]).ok,false);
  assert.equal(call('audit',{...items[0],verdict:'confirm',reason:'Check',citation:'Rule'}).ok,false);
});
test('a correction binds to a revision, keeps the original key, accepts ungraded questions and never publishes',()=>{
  const {call,approve}=registry();approve('Nevada');approve('Idaho');
  const queue=call('queue').items;
  assert.equal(queue.length,36);
  const testItem=queue.find(i=>i.area==='Idaho');assert.equal(testItem.graded,false);
  const q=queue.find(i=>i.area==='Nevada');
  const before=structuredClone(call('question',q).item);
  const audit={...q,reason:'Check the quoted exception',citation:'Test citation',verdict:'correction'};
  assert.equal(call('audit',{...audit,revision:'stale'}).ok,false);
  assert.equal(call('audit',{...audit,citation:''}).ok,false);
  assert.equal(call('audit',audit).ok,true);assert.equal(call('audit',audit).ok,false);
  const {id}=call('admin',{},'admin').audits[0];
  assert.equal(call('resolve',{id,decision:'accepted'}).ok,false);
  assert.deepEqual(call('inspect',{id},'admin').item,before);
  assert.ok(call('resolve',{id,decision:'accepted'},'admin').ok);
  assert.equal(call('queue').items.find(i=>i.id===q.id).status,'accepted');
  assert.deepEqual(call('question',q).item,before);
  assert.equal(call('audit',{...audit,...testItem,verdict:'flag'}).ok,true);
});
test('a superseded question goes back for recheck before a developer can act on the new revision',()=>{
  const {call,approve,sql}=registry();
  approve('Idaho');
  const q=call('queue').items[0];
  const review={...q,reason:'Watch the exception',citation:'Test citation',verdict:'flag'};
  assert.ok(call('audit',review).ok);
  sql.exec("UPDATE audits SET revision='retired' WHERE question=?",q.id);
  const {id,stale}=call('admin',{},'admin').audits[0];
  assert.ok(stale);
  assert.equal(call('queue').items.find(i=>i.id===q.id).status,'recheck');
  assert.deepEqual(call('inspect',{id},'admin'),{ok:true,stale:true,item:null});
  assert.ok(call('resolve',{id,decision:'accepted'},'admin').stale);
  assert.equal(sql.exec('SELECT decision FROM audits WHERE id=?',id).toArray()[0].decision,'recheck');
  assert.ok(call('audit',review).ok);
});
test('pending proofs expire, withdrawal and annual rechecks disable badges and access',()=>{
  const {call,request,approve,sql,advance,flair}=registry();
  const id=approve('Nevada');const ca=approve('California');request('Texas');
  for(const key of [id,ca])call('display',{id:key,visible:true});
  assert.deepEqual(flair(),['California','Nevada']);
  assert.equal(call('withdraw',{id:ca}).ok,true);
  advance(30*86400000);
  assert.equal(sql.exec('SELECT count(*) n FROM licenses WHERE reference IS NOT NULL').toArray()[0].n,0);
  assert.deepEqual(flair(),['Nevada']);assert.ok(nextExpiry(sql));
  advance(335*86400000);
  assert.equal(nextExpiry(sql),null);assert.deepEqual(flair(),[]);assert.equal(call('queue').items.length,0);
});
test('the eleventh tenant gets a separate private suite, and only public badges enter snapshots',()=>{
  const units=Object.fromEntries(Array.from({length:10},(_,i)=>[i+1,{pid:'prior'+i,name:'Tenant',at:1000}]));
  const room=createRoom({units});
  for(const cid of ['a','b'])onConnect(room,{cid,pid:cid,name:'Attorney',owner:'private-'+cid,flair:['Nevada']},2000);
  const a=room.conns.get('a'),b=room.conns.get('b');
  assert.equal(a.unit,0);assert.notEqual(a.suite,b.suite);
  const join=(inst,seq)=>onMessage(room,'a',JSON.stringify({v:1,t:'join',zone:'apartment',inst,x:4,y:7,seq}),2010);
  assert.equal(join(1,1).unicast[0].msg.code,'locked');
  assert.equal(join(b.suite,2).unicast[0].msg.code,'locked');
  join(a.suite,3);assert.equal(a.zone,'apartment');
  const snap=snapshotFor(room,'b');
  assert.ok(!JSON.stringify(snap).includes('private-'));
  const view=newRoom();applyRoomMessage(view,snap);
  assert.deepEqual(view.players.a.flair,['Nevada']);
  applyRoomMessage(view,{t:'flair',pid:'a',flair:[]});assert.deepEqual(view.players.a.flair,[]);
});

import { AREA_FLAGS, BAR_FLAGS, LIBRARY_FLAGS, WINDOW_FLAGS, FIRST_VISITS, visitorAreas } from '../js/data/court-flags.js';
import { existsSync, readFileSync } from 'node:fs';

test('public registry instructions do not publish personal email addresses',()=>{
  const source=readFileSync('js/ui/registry.js','utf8');
  assert.doesNotMatch(source,/mailto:|[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
});

test('signed-in registry can open and refresh when private intake is closed',async t=>{
  const {registryDesk}=await import('../js/ui/registry.js');
  const controls=new Map();
  const previous=globalThis.location;
  globalThis.location=new URL('https://example.org/game');
  t.after(()=>{if(previous===undefined)delete globalThis.location;else globalThis.location=previous;});
  t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true,enabled:false,licenses:[]}));
  await registryDesk({
    page(){controls.clear();return {};},add(){},onDispose(){},online:()=>true,
    button(_box,label,action){controls.set(label,action);}
  });
  await controls.get('My jurisdictions and reviews')();
  await controls.get('Refresh')();
  assert.ok(controls.has('Visitor ledger'));
  assert.ok(![...controls.keys()].some(label=>/email/i.test(label)));
});

test('the Bar retains four permanent flags and ignores old license-based flag broadcasts',()=>{
  const room=newRoom();
  applyRoomMessage(room,{t:'snapshot',flags:['US','CA','GB','US-NV','FR']});
  applyRoomMessage(room,{t:'court_flags',seq:1,flags:['CA-ON','../ignore']});
  assert.equal(room.flags,undefined);
  assert.deepEqual(BAR_FLAGS,['US','CA','GB','HK']);
  assert.ok(Object.isFrozen(BAR_FLAGS));
  for(const code of BAR_FLAGS)assert.ok(existsSync('assets/mars/flags/'+code+'.png'),code);
});

test('approval, withdrawal and expiration do not change the Bar wall or opt players into name tags',()=>{
  const {call,approve,advance,flair}=registry();
  const application={name:'Synthetic Applicant',reference:'NV123',area:'Nevada',consent:true,owner:'someone-else'};
  assert.equal(call('submit_license',{...application,consent:false}).ok,false);
  assert.equal(call('submit_license',application,'admin').ok,false);
  const pending=call('submit_license',application).licenses[0];
  assert.equal(pending.status,'pending');
  assert.equal(call('submit_license',application).ok,false);
  assert.equal(call('decide',{id:pending.id,decision:'approved',eligible:true,contactVerified:true},'admin').ok,true);
  approve('Ontario');approve('France');
  assert.deepEqual(flair(),[]);
  assert.deepEqual(BAR_FLAGS,['US','CA','GB','HK']);
  assert.equal(call('withdraw',{id:pending.id}).ok,true);
  advance(366*86400000);
  assert.deepEqual(BAR_FLAGS,['US','CA','GB','HK']);
  assert.equal(AREA_FLAGS.size,96);
  for(const flags of AREA_FLAGS.values())for(const code of flags)assert.ok(existsSync('assets/mars/flags/'+code+'.png'),code);
});

test('one row per visited jurisdiction, independent of flair and owner count, never a roster',()=>{
  const {call,approve,advance,sql}=registry();
  const id=approve('Nevada');
  const sign={id,signed:true};
  const ledger=()=>call('ledger',{},'observer');
  assert.deepEqual(ledger(),{ok:true,areas:[]});
  assert.ok(!call('sign_ledger',{...sign,atBar:true}).ok);
  assert.ok(!call('sign_ledger',sign,'other',true).ok);
  assert.ok(call('sign_ledger',{...sign,area:'California'},'a',true).ok);
  assert.ok(call('sign_ledger',sign,'a',true).ok);
  assert.deepEqual(ledger(),{ok:true,areas:['Nevada']});
  assert.equal(call('overview').licenses[0].visible,0);
  const other=call('submit_license',{area:'Nevada',name:'Other visitor',reference:'123',consent:true},'other').licenses[0].id;
  assert.ok(call('decide',{id:other,decision:'approved',contactVerified:true,eligible:true},'admin').ok);
  assert.ok(call('sign_ledger',{id:other,signed:true},'other',true).ok);
  assert.deepEqual(ledger(),{ok:true,areas:['Nevada']});
  assert.ok(call('sign_ledger',{id,signed:false}).ok);
  assert.deepEqual(ledger(),{ok:true,areas:['Nevada']});
  assert.ok(call('decide',{id:other,decision:'revoked'},'admin').ok);
  assert.deepEqual(ledger(),{ok:true,areas:[]});
  assert.ok(call('sign_ledger',sign,'a',true).ok);
  advance(366*86400000);
  assert.deepEqual(ledger(),{ok:true,areas:[]});
  assert.equal(sql.exec('SELECT * FROM visitor_signatures').toArray().length,0);
});

test('decorative flags do not imply a visit or change the original visitor ledger',()=>{
  const room=newRoom();
  applyRoomMessage(room,{t:'snapshot',visitorAreas:['Ohio','England & Wales','Ohio','Ontario','???']});
  assert.deepEqual(room.visitorAreas,['England & Wales','Ohio','Ontario']);
  applyRoomMessage(room,{t:'visitor_ledger',seq:7,areas:['British Columbia','New York','Ontario','US-NV']});
  assert.deepEqual(room.visitorAreas,['British Columbia','New York','Ontario']);
  applyRoomMessage(room,{t:'visitor_ledger',seq:8,areas:[]});
  assert.deepEqual(room.visitorAreas,[]);
  assert.deepEqual(LIBRARY_FLAGS,['US','CA','GB','HK','GB-ENG','GB-WLS']);
  assert.deepEqual(WINDOW_FLAGS,['US-NV','US-CA','US-NY','US-WA','US-OH','CA-BC','CA-ON']);
  for(const code of [...LIBRARY_FLAGS,...WINDOW_FLAGS])assert.ok(existsSync('assets/mars/flags/'+code+'.png'));
  assert.deepEqual(FIRST_VISITS,{players:4,areas:['California','Nevada','New York','Washington','Ohio']});
  assert.deepEqual(visitorAreas(['New York','../','Nevada','Nevada',false]),['Nevada','New York']);
});
