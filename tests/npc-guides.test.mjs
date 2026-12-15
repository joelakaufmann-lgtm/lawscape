import test from 'node:test';
import assert from 'node:assert/strict';
import { jevLesson, lessonRequest, reserveLesson, reserveName } from '../server/jev.mjs';
import { NPC_LESSONS, localLesson, localRuleNumber } from '../js/data/npc-lessons.js';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';
import { RULE_LIBRARY } from '../js/data/rules.js';
import { judges, districtSteps } from '../js/data/district-trial.js';
import { DISTRICT_VISITORS } from '../js/data/mars-court.js';
import { MANSION, ZONES } from '../js/world/zones.js';
import { applyAction } from '../js/actions.js';
import { freshState, normalizeSave, setHomeView } from '../js/state.js';
import { freshDoc, applyAccountAction, homeOf, presenceOf } from '../server/account-logic.mjs';
import { createRoom, onConnect, onProgress, onMessage } from '../server/room-logic.mjs';

test('Jev can only route to written lessons for the selected speaker', async()=>{
  for(const [role,topic,question] of [['professor','funds','Who holds a disputed settlement?'],['balam','quorum','What is a quorum?']]) {
    let sent;
    const match=await jevLesson('test',{role,question,email:'private@example.invalid',notes:'private notes'},async(url,init)=>{
      sent={url,init,payload:JSON.parse(init.body)};
      return Response.json({answers:{lesson:{type:'choice',choice:topic,confidence:.92}}});
    });
    assert.deepEqual(match,{topic});
    assert.equal(sent.url,'https://api.typesafe.ai/v1/systemone');
    assert.equal(sent.init.redirect,'manual');
    assert.equal(sent.init.headers.Authorization,'Bearer test');
    assert.deepEqual(JSON.parse(sent.payload.state),{question});
    assert.equal(sent.payload.questions.lesson.type,'choice');
    assert.deepEqual(Object.keys(sent.payload.questions.lesson.criteria),[...Object.keys(NPC_LESSONS[role]),'outside']);
    assert.equal(localLesson(role,question),topic);
  }
});

test('Jev rejects malformed responses, requests clarification on uncertainty and uses a separate quota',async()=>{
  for (const x of [null,{}, {role:'__proto__',question:'hello'}, {role:'balam',question:'   '},{role:'professor',question:'x'.repeat(361)}]) assert.equal(lessonRequest(x),null);
  const input={role:'balam',question:'What does the court do?'};
  const ask=(choice,confidence=.94,type='choice')=>jevLesson('test',input,async()=>Response.json({answers:{lesson:{type,choice,confidence}}}));
  assert.equal(await ask('funds'),null);
  assert.equal(await ask('__proto__'),null);
  assert.equal(await ask('bench','1'),null);
  assert.equal(await ask('bench',1,'text'),null);
  assert.deepEqual(await ask('outside'),{topic:null});
  assert.deepEqual(await ask('bench',.4),{topic:null});
  assert.equal(await jevLesson('',input),null);
  assert.equal(await jevLesson('test',input,()=>{throw Error('offline')}),null);
  assert.equal(localLesson('balam','Tell me about a Martian pineapple'),null);
  const kv=new Map();kv.put=kv.set;
  for(let i=0;i<30;i++) assert(reserveLesson(kv,1500*i));
  assert.equal(reserveLesson(kv,46000),false);
  assert(reserveName(kv,46000));
  assert(reserveLesson(kv,86400000));
  assert.equal(reserveLesson(kv,86400001),false);
  assert.deepEqual(Object.keys(kv.get('jevLessons')).sort(),['at','count','day']);
});

test('Professor Jev links every lesson to a local citation and a pinned creator reference',()=>{
  const shelves=RULE_LIBRARY.filter(s=>s.code);
  assert.equal(shelves.length,13);
  for(const shelf of shelves) {
    const place=ETHICS_ATLAS.places.find(p=>p.code===shelf.code);
    assert(place.path.startsWith('ethics-check-'+shelf.code+'/references/'));
    for (const topic of Object.values(NPC_LESSONS.professor)) {
      const number=localRuleNumber(shelf.code,topic.rule);
      const rule=shelf.rules.find(r=>r.number===number);
      assert(rule?.title,shelf.code+' '+number);
      assert.match(rule.url||shelf.officialUrl,/^https?:\/\//);
    }
  }
  assert.equal(localRuleNumber('tx','1.6'),'1.05');
  assert.equal(localRuleNumber('ne','3.3'),'3-503.3');
  assert.equal(localRuleNumber('wa','1.15'),'1.15A');
});

test('Every district guest can preside and the record survives the three objection branches',()=>{
  assert.deepEqual(DISTRICT_VISITORS.map(j=>j.justiceId).sort(),Object.keys(judges).sort());
  for(const {justiceId:id} of DISTRICT_VISITORS) {
    const steps=districtSteps(id);
    assert.equal(steps.call[0],id);
    assert(steps.call[1].includes(judges[id]));
    for(const [speaker,line,,prompt,choices] of Object.values(steps)) {
      assert(speaker && line && prompt && choices.length);
      for(const [key,label] of choices) assert(label && (key==='pick'||Object.hasOwn(steps,key)));
    }
    assert.equal(steps.leading[0],'john_adams');
    assert.equal(steps.seen[0],'tailor');
    assert.equal(steps.defendant[0],'moneybags');
    assert.equal(steps.story[0],id);
    assert.equal(steps.attack[0],id);
    assert.equal(steps.gap[0],id);
  }
});

test('Butler naming requires the upgrade and persists in both homes for admitted guests',()=>{
  const now=55000, p=Object.assign(freshState(),{name:'Owner',zone:'depot',gold:5000});
  const name=value=>({type:'name_butler',name:value});
  assert.throws(()=>applyAction(p,name('Chip'),{now}),/Buy/);
  assert(!normalizeSave({...p,butlerName:'Chip'}).butlerName);
  applyAction(p,{type:'buy_upgrade',id:'butler'},{now});
  assert.throws(()=>applyAction(p,name('   '),{now}),/Enter/);
  applyAction(p,name('   Nova   XIV   '),{now});
  assert.equal(normalizeSave(p).butlerName,'Nova XIV');
  assert.equal(p.gold,2000);
  applyAction(p,{type:'set_zone',zone:'apartment'},{now});
  const doc=freshDoc('owner@example.invalid',now);
  doc.character=p;
  const room=createRoom();
  const send=(cid,t,data)=>onMessage(room,cid,{v:1,seq:1,t,...data},now);
  const door={zone:'apartment',inst:1,x:4,y:7};
  onConnect(room,{cid:'host',pid:'a',...presenceOf(doc)},now);
  send('host','join',door);
  onConnect(room,{cid:'guest',pid:'b',name:'Guest'},now);
  send('guest','join',{zone:'hallway',inst:1,x:5,y:2});
  send('guest','ring',{unit:1});
  const admitted=send('host','admit',{pid:'b',ok:true}).unicast[0].msg.home;
  assert.equal(admitted.butlerName,'Nova XIV');
  send('guest','zone',door);
  const result=applyAccountAction(doc,{clientId:'butler-guest-test',seq:1,action:name('Nº 2 & Co.')},now);
  assert(result.body.ok);
  assert.equal(result.body.state.gold,2000);
  const message=onProgress(room,'a',presenceOf(doc)).unicast.find(item=>item.msg.t==='home').msg;
  assert.equal(message.home.butlerName,'Nº 2 & Co.');
  try {
    for(const zone of [ZONES.apartment,MANSION]) {
      const butler=zone.npcs.find(n=>n.id==='butler');
      setHomeView(homeOf({...p,butlerName:''}));
      assert.equal(butler.name,'Personal Robot Butler');
      setHomeView(message.home);
      assert.equal(butler.name,'Nº 2 & Co.');
    }
  } finally {setHomeView(null);}
});
