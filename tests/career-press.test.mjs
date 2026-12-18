import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction } from '../js/actions.js';
import { freshState, normalizeSave } from '../js/state.js';
import { CAREERS } from '../js/data/careers.js';
import { cafeReminder, cafeWait, PRESS_COST } from '../js/dome-life.js';
import { MINUTE_MS, SOL_MS } from '../js/day.js';
import { CAMPUS } from '../js/data/campus.js';
import { SOURCE_CHECKS } from '../js/data/source-checks.js';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';
import { freshDoc, applyAccountAction, loadDoc, presenceOf } from '../server/account-logic.mjs';

const act=(p,a)=>applyAction(p,a,{now:10000});
const answer=(role,quote='privileged')=>({type:'press_statement',role,quote});
const choose=career=>({type:'choose_career',career});

test('each career opens a different newsroom story and office route without a mineral file',()=>{
  assert.deepEqual(Object.values(CAREERS).map(c=>c.name),['Firm','In-House','District Attorney','Public Defender']);
  for(const field of ['office','story','question','secret','headline'])assert.equal(new Set(Object.values(CAREERS).map(c=>c[field])).size,4);
  for(const [career,path] of Object.entries(CAREERS)){
    assert.ok(CAMPUS[path.office]);
    const p=freshState();
    act(p,{type:'create_character',career});
    assert.equal(p.career,career);
    assert.throws(()=>act(p,answer(career)),/correct location/);
    assert.throws(()=>act(p,choose(career)),/correct location/);
    p.zone='courtroom';
    assert.throws(()=>act(p,choose('constructor')),/listed career/);
    assert.throws(()=>act(p,answer(career,'some claim')),/role/);
    assert.equal(act(p,answer(career)).result.loss,PRESS_COST);
    p.zone='district_court';
    assert.deepEqual(act(p,answer(career,'decline')).result,{loss:0,repeat:true,quote:'privileged'});
    assert.equal(p.incidents.length,1);
    assert.equal(p.ethics,100-PRESS_COST);
    assert.equal(p.mineral.role,null);
    assert.deepEqual(normalizeSave(p).mineral.statements,{[career]:'privileged'});
    assert.equal(normalizeSave(p).career,career);
  }
});

test('changing careers keeps interviews, saved headlines and zero-Ethics consequences separate',()=>{
  const p=freshState();
  p.zone='defender';act(p,{type:'take_file'});
  p.zone='jail';act(p,{type:'interview',subject:'client',question:1});
  p.zone='law_library';act(p,choose('in-house'));
  assert.throws(()=>act(p,answer('in-house')),/correct location/);
  p.zone='newsroom';
  assert.throws(()=>act(p,answer('prosecution')),/role/);
  assert.equal(act(p,answer('in-house','decline')).result.loss,0);
  assert.equal(p.ethics,100);
  act(p,choose('prosecution'));
  assert.equal(act(p,answer('prosecution')).result.loss,PRESS_COST);
  assert.deepEqual(p.mineral.interviews,{'defense-client':2});
  assert.equal(p.mineral.role,'defense');
  act(p,choose('in-house'));
  assert.equal(act(p,answer('in-house')).result.quote,'decline');
  assert.deepEqual(p.mineral.statements,{'in-house':'decline',prosecution:'privileged'});
  p.ethics=15;
  act(p,choose('firm'));
  const final=act(p,answer('firm'));
  assert.equal(final.result.loss,15);
  assert.equal(final.ended,true);
});

test('existing saves keep their criminal file and old MBC headline, other saves default to Firm',()=>{
  const old=freshState();delete old.career;
  assert.equal(normalizeSave(old).career,'firm');
  old.mineral={role:'defense',interviews:{},statements:{defense:'admission'}};
  const p=normalizeSave(old);
  assert.equal(p.career,'defense');
  p.zone='newsroom';
  assert.equal(act(p,answer('defense')).result.quote,'admission');
  assert.equal(p.ethics,100);
});

test('online actions persist career but keep private decisions out of presence',()=>{
  const email='attorney@example.test';
  let doc=freshDoc(email,1000);
  let seq=0;
  const run=action=>applyAccountAction(doc,{clientId:'test',seq:++seq,action},2000).body;
  assert.ok(run({type:'create_character',career:'in-house'}).ok);
  doc.character.zone='newsroom';
  assert.ok(run(choose('firm')).ok);
  assert.equal(run(answer('firm')).result.loss,PRESS_COST);
  doc=loadDoc(JSON.parse(JSON.stringify(doc)),email,3000);
  assert.equal(doc.character.career,'firm');
  assert.equal(run(answer('firm')).result.repeat,true);
  assert.equal(doc.character.ethics,100-PRESS_COST);
  assert.doesNotMatch(JSON.stringify(presenceOf(doc)),/privileged|statements|incidents|career/);
});

test('Copper asks diners to return later only during the game-hour cooldown across dawn',()=>{
  const p=freshState();
  assert.equal(cafeReminder(cafeWait(p)),'');
  p.cafeAt=SOL_MS-10*MINUTE_MS;
  assert.match(cafeReminder(cafeWait(p,p.cafeAt,1)),/come back later.*60 game minutes/);
  assert.match(cafeReminder(cafeWait(p,49*MINUTE_MS,2)),/1 game minute\./);
  assert.equal(cafeReminder(cafeWait(p,50*MINUTE_MS,2)),'');
});

test('source exercises resolve to the new guides and preserve their coverage limits',()=>{
  const {places,guides}=ETHICS_ATLAS;
  const codes=new Set([...places,...guides].map(p=>p.code));
  assert.equal(codes.size,96);
  assert.equal(guides.filter(g=>g.lessons>0).length,10);
  assert.equal(guides.reduce((total,g)=>total+g.lessons,0),39);
  assert.equal(places.filter(p=>p.leads.length).length,48);
  assert.equal(places.flatMap(p=>p.leads).length,162);
  for(const p of places){
    assert.equal(p.status,'Complete');
    assert.equal(p.opinions,'Texts');
    for(const lead of p.leads){
      assert.equal(new URL(lead.url).protocol,'https:');
      assert.ok(lead.label);
    }
    assert.equal(SOURCE_CHECKS.filter(q=>q.code===p.code).length,1,p.name);
  }
  assert.equal(SOURCE_CHECKS.length,59);
  for(const field of ['code','title','question','explanation']){
    assert.equal(new Set(SOURCE_CHECKS.map(q=>q[field])).size,SOURCE_CHECKS.length,field);
  }
  for(const q of SOURCE_CHECKS){
    assert.ok(codes.has(q.code));
    assert.ok(['Roles','Evidence','Status','Editions'].includes(q.topic));
    assert.equal(new Set(q.options).size,3);
    assert.ok(q.explanation && q.options[q.correct]);
    if(q.reference)assert.match(q.reference,/^[a-z0-9-]+$/);
  }
  for(const code of ['ky','nj','mo'])assert.ok(places.find(p=>p.code===code).unconfirmed);
  const check=code=>SOURCE_CHECKS.find(q=>q.code===code);
  assert.equal(check('ky').reference,'safekeeping');
  assert.match(check('sc').explanation,/separate index link/);
  assert.match(check('mp').explanation,/signed order/);
  assert.match(check('me').explanation,/archival citation/);
  assert.match(check('hkg').explanation,/live-only/);
  assert.equal(guides.find(g=>g.code==='hkg').lessons,7);
});
