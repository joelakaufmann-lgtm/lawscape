import test from 'node:test';
import assert from 'node:assert/strict';
import { JURY_FOCUS, juryIssues, juryDiscussion, jurySeats, juryWhatIf } from '../js/data/jury.js';
import { COURT_VERSION, newPractice } from '../js/data/mock-court.js';
import { handleJury, parseChair, replayTrial } from '../server/jury.mjs';
import { juryFile, practiceMessage, publishDiscussion } from '../server/mock-court.mjs';
import { validateClientMessage } from '../js/online/protocol.js';

const zone='district_court', judge='scj-103', requestId='jury_1234567890';
const moves=['direct','seen','limit','defendant','receipt','gap'];
const input={session:null, judge, requestId, focus:'receipt',moves};
const record=replayTrial(judge,moves);
const env={JUSTICES_API_KEY:'test-secret'};
const questions=Object.fromEntries(juryIssues(record).map(s=>[s.id,s.prompt]));
const chair={order:['receipt','rule','witness','still'],questions,closing:'What do we still need to know?'};
const raw=data=>({model:'claude-fable-5-2',stop_reason:'end_turn',content:[{type:'thinking'},{type:'text',text:JSON.stringify(data)}]});

test('jury reconstructs valid records and distinguishes excluded questions',()=>{
  for(const invalid of [[],null,moves.slice(0,-1),['gap'],[...moves,'gap'],Array(61).fill('direct')])assert.equal(replayTrial(judge,invalid),null);
  assert.equal(replayTrial('scj-109',moves),null);
  assert.equal(juryDiscussion(newPractice(zone,judge,0),'rule'),null);
  const full=replayTrial(judge,['direct','leading','ruling','seen','story','limit','defendant','attack','receipt','signature','receipt','gap']);
  assert.ok(juryIssues(full).every((s,i)=>s.response!==juryIssues(record)[i].response));
  for(const focus of Object.keys(JURY_FOCUS)){
    const jury=juryDiscussion(full,focus);
    assert.equal(jury.turns[0].id,focus);
    assert.equal(new Set(jury.turns.map(s=>s.name)).size,9);
    assert.equal(jury.count,9);
  }
  assert.equal(juryDiscussion(record,'other'),null);
});

test('Fable chairs the panel without supplying juror responses or votes',()=>{
  assert.deepEqual(parseChair(raw(chair),'receipt'),chair);
  for(const bad of [null,{...raw(chair),model:'other'},raw({...chair,order:['receipt','receipt','witness','rule']}),
    raw({...chair,closing:'How would you vote?'}),raw({...chair,questions:{...questions,witness:'<html>?' }})])
    assert.equal(parseChair(bad,'receipt'),null);
  assert.equal(parseChair(raw(chair),'rule'),null);
  const safe=parseChair(raw({...chair,verdict:'guilty',questions:{...questions,extra:'Who?'}}),'receipt');
  assert.deepEqual(safe,chair);
  const jury=juryDiscussion(record,'receipt',safe);
  assert.deepEqual([...new Set(jury.turns.map(s=>s.id))],chair.order);
  assert.equal(jury.count,9);
});

test('local what-if tests identity and knowledge independently without altering the hearing or the shared finding',()=>{
  const state={...record,jury:{focus:'receipt',chair}};
  const discussion=juryDiscussion(state,'receipt',chair);
  const original=structuredClone({state,discussion});
  const run=(photo,acknowledgment)=>juryWhatIf(discussion.turns,{photo,acknowledgment});
  const baseline=run(false,false), photo=run(true,false), message=run(false,true), both=run(true,true);
  for(const scenario of [baseline,photo,message,both]){
    assert.deepEqual([...new Set(scenario.map(s=>s.id))],chair.order);
    assert.ok(scenario.every(s=>s.finding===(scenario===both?'Proved':'Not proved')));
    assert.equal(new Set(scenario.map(s=>s.response)).size,9);
  }
  for(let i=0;i<9;i++){
    assert.equal(baseline[i].response,discussion.turns[i].response);
    assert.equal(new Set([baseline,photo,message,both].map(panel=>panel[i].response)).size,4);
  }
  assert.deepEqual(run(false,false),baseline);
  assert.deepEqual({state,discussion},original);
});

test('chair route checks location, allowance and record before spending, and releases even on failure',async()=>{
  const email='jury-test@example.invalid';
  let called=0,freed=0,uploaded;
  const trial=(body,location=zone,slot={ok:true},answer=raw(chair))=>handleJury(env,email,body,
    {atCourt:async()=>location},{
      reserveJury:async()=>slot,finishJustice:async()=>{freed++;},
      publishJury:async(_,id,result)=>{uploaded=result;return id==='shared';},
    },async(_,params)=>{
      called++;
      assert.equal(params.model,'claude-fable-5-2');
      for(const word of [email,requestId,'test-secret','spoofed'])assert(!JSON.stringify(params).includes(word));
      return answer;
    });
  assert.equal((await trial(input,'office')).status,409);
  assert.equal((await trial({...input,moves:['gap']})).status,400);
  assert.equal((await trial(input,zone,{ok:false,code:'quota'})).status,429);
  assert.equal(called,0);
  const result=await trial({...input,comment:'spoofed'});
  assert.deepEqual(result.body.jury.chair,chair);
  assert.equal(uploaded,undefined);
  assert.equal((await trial(input,zone,{ok:true},raw({}))).status,502);
  const shared=await trial({requestId,session:'shared',focus:'receipt'},zone,{ok:true,state:record});
  assert.deepEqual(uploaded,shared.body.jury);
  assert.equal((await trial({...input,session:'expired'},zone,{ok:true,state:record})).status,409);
  assert.equal(called,4);
  assert.equal(freed,called);
});

test('only a current host can convene one shared panel with read-only gallery access',()=>{
  const host={zone,pid:'h',cid:'h',joined:true};
  const room={conns:new Map(['h','d','w','b'].map(pid=>[pid,{...host,pid,cid:pid}])), practices:{
    district_court:{id:'case',state:record,roles:{da:'h',defense:'d'},gallery:['w'],away:{}}}};
  const fx={unicast:[]};
  for(const pid of ['d','w','b'])assert.equal(juryFile(room,room.conns.get(pid),'case',1),null);
  assert.equal(juryFile(room,host,'case',25*60*1000),null);
  assert.equal(juryFile(room,{...host,zone:'office'},'case',1),null);
  const {msg}=validateClientMessage({v:1,t:'practice',op:'jury',version:COURT_VERSION,focus:'still',session:'case',chair});
  practiceMessage(room,fx,host,msg,1);
  const results=fx.unicast.filter(e=>e.msg.state?.jury);
  assert.deepEqual(results.map(e=>e.cid),['h','d','w']);
  assert.deepEqual(results[2].msg.state.jury,{focus:'still',chair:null});
  assert.equal(publishDiscussion(room,fx,host,'case',{focus:'rule',chair},2),false);
});

import { JURY_POOL, seatChange, summon } from '../js/data/jury-pool.js';
import { juryTally } from '../js/data/jury.js';

test('10,000 district summonses cover all 100 IDs without duplicate, conflicted or missing seats',()=>{
  for(const key of ['name','id','check','num'])assert.equal(new Set(JURY_POOL.map(p=>p[key])).size,100);
  assert.ok(JURY_POOL.every(p=>p.look&&p.job&&p.place));
  const seen=new Set();
  for(let seed=0;seed<10000;seed++){
    const panel=summon(seed);
    assert.equal(panel.roll.length,15);
    assert.equal(new Set(panel.seats).size,11);
    assert.equal(panel.seats.length,11);
    for(const id of panel.seats){
      assert.ok(panel.roll.includes(id)&&!Object.hasOwn(panel.conflicts,id));
      seen.add(id);
    }
    const voters=jurySeats({...record,panel});
    assert.deepEqual(voters.map(person=>person.num).sort(),panel.seats.slice(0,9).sort());
  }
  assert.equal(seen.size,100);
  assert.deepEqual(summon(8),summon(8));
  assert.equal(summon(8,JURY_POOL.slice(0,10)),null);
  assert.equal(juryTally([...Array(5).fill('Proved'),...Array(4).fill('Not proved')]),'No agreement');
});

test('automatic conflicts, rulings, ordered alternates, restart and no third replacement',()=>{
  const s=newPractice(zone,judge,0);
  const [id,reason]=Object.entries(s.panel.conflicts)[0];
  assert.equal(seatChange(s,id+'-'+reason,'watch',1),null);
  const review=seatChange(s,id+'-'+reason,'defense',1);
  assert.equal(review.panel.rulings[0].reason,reason);
  assert.equal(seatChange(review,id+'-'+reason,'da',2),null);
  assert.equal(seatChange(review,'alternate','da',2),null);
  let caseFile={...record,jury:{focus:'rule',chair}};
  for(const replacement of record.panel.seats.slice(9)){
    caseFile=seatChange(caseFile,'alternate','da',3);
    assert.equal(caseFile.jury.focus,'rule'); // Reuse approved questions, restart ballots.
    const turns=juryDiscussion(caseFile,'rule',chair).turns;
    assert.ok(turns.some(t=>t.num===replacement));
    assert.equal(turns.length,9);
    assert.ok(turns.every(t=>!caseFile.panel.excused.includes(t.num)));
  }
  caseFile=seatChange(caseFile,'alternate','da',4);
  assert.equal(caseFile.panel.adjourned,true);
  assert.equal(juryDiscussion(caseFile,'rule',chair),null);
});

test('four-player panel rejects gallery, forged and stale changes and restores the host draw',()=>{
  const conns=new Map(['h','d','a','b'].map(pid=>[pid,{zone,pid,cid:pid,joined:true}]));
  const room={conns};
  function op(cid,op,body={}){
    const fx={unicast:[]};
    practiceMessage(room,fx,conns.get(cid),{version:COURT_VERSION,op,...body},50);
    return fx.unicast.filter(e=>e.msg.t==='practice').map(e=>e.msg);
  }
  const [{state,session}]=op('h','host',{judge});
  op('d','join');op('a','watch');op('b','watch');
  const move={session,rev:0,move:state.panel.roll[0]+'-1'};
  assert.match(op('a','panel',move)[0].error,/gallery/);
  assert.ok(op('h','panel',{...move,move:'J999-0'})[0].error);
  const updates=op('d','panel',move);
  assert.equal(updates.length,4);
  assert.ok(updates.every(m=>m.state.panel.rulings.length===1&&m.state.rev===1));
  assert.equal(op('d','panel',move)[0].state.rev,1);
  op('h','move',{session,rev:1,move:'direct'});
  assert.ok(op('d','panel',{session,rev:2,move:'alternate'})[0].error);
  const replaced=op('h','panel',{session,rev:2,move:'alternate'});
  assert.equal(replaced.length,4);
  const recovered=op('h','resume',{session});
  assert.deepEqual(recovered[0].state.panel.seats,replaced[0].state.panel.seats);
  assert.equal(recovered[0].state.panel.seats.length,10);
});


import { neighbors, neighborhoodStops, journalId } from '../js/data/jury-pool.js';
import { residents, encounter } from '../js/encounters.js';
import { normalizeSave, freshState } from '../js/state.js';
import { walkable } from '../server/movement.mjs';

test('off-duty rotations cover all new residents and the full cast survives a journal round trip',()=>{
  const ids=new Set();
  for(const zone of new Set(neighborhoodStops.map(stop=>stop[0]))){
    for(let minute=0;minute<300;minute+=30){
      for(const def of neighbors(zone,minute)){
        ids.add(def.id);
        assert.ok(walkable(zone,def.x,def.y));
        const id=JURY_POOL.find(p=>p.id===def.id).num;
        assert.ok(!neighbors(zone,minute,[id]).some(p=>p.id===def.id));
      }
    }
  }
  assert.equal(ids.size,75);
  const player=freshState();
  for(const person of residents){
    player.zone=person.rooms[0];
    encounter(player,{id:person.id},{now:1000});
  }
  const save=normalizeSave(player);
  assert.equal(Object.keys(save.met).length,residents.length);
  for(const p of JURY_POOL)assert.ok(residents.some(r=>r.id===journalId(p)&&r.rooms.includes(zone)));
});
