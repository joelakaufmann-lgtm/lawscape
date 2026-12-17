import test from 'node:test';
import assert from 'node:assert/strict';
import { JURY_FOCUS, juryDiscussion, jurySeats, juryWhatIf } from '../js/data/jury.js';
import { COURT_VERSION, newPractice } from '../js/data/mock-court.js';
import { handleJury, parseChair, replayTrial } from '../server/jury.mjs';
import { juryFile, practiceMessage, publishDiscussion } from '../server/mock-court.mjs';
import { validateClientMessage } from '../js/online/protocol.js';

const zone='district_court', judge='scj-103', requestId='jury_1234567890';
const moves=['direct','seen','limit','defendant','receipt','gap'];
const input={session:null, judge, requestId, focus:'receipt',moves};
const record=replayTrial(judge,moves);
const env={JUSTICES_API_KEY:'test-secret'};
const questions=Object.fromEntries(jurySeats(record).map(s=>[s.id,s.prompt]));
const chair={order:['receipt','rule','witness','still'],questions,closing:'What do we still need to know?'};
const raw=data=>({model:'claude-fable-5-2',stop_reason:'end_turn',content:[{type:'thinking'},{type:'text',text:JSON.stringify(data)}]});

test('jury reconstructs valid records and distinguishes excluded questions',()=>{
  for(const invalid of [[],null,moves.slice(0,-1),['gap'],[...moves,'gap'],Array(61).fill('direct')])assert.equal(replayTrial(judge,invalid),null);
  assert.equal(replayTrial('scj-109',moves),null);
  assert.equal(juryDiscussion(newPractice(zone,judge,0),'rule'),null);
  const full=replayTrial(judge,['direct','leading','ruling','seen','story','limit','defendant','attack','receipt','signature','receipt','gap']);
  assert.ok(jurySeats(full).every((s,i)=>s.response!==jurySeats(record)[i].response));
  for(const focus of Object.keys(JURY_FOCUS)){
    const jury=juryDiscussion(full,focus);
    assert.equal(jury.turns[0].id,focus);
    assert.equal(new Set(jury.turns.map(s=>s.name)).size,4);
    assert.equal(jury.count,4);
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
  assert.deepEqual(jury.turns.map(s=>s.id),chair.order);
  assert.equal(jury.count,4);
});

test('local what-if tests identity and knowledge independently without altering the hearing or the shared finding',()=>{
  const state={...record,jury:{focus:'receipt',chair}};
  const discussion=juryDiscussion(state,'receipt',chair);
  const original=structuredClone({state,discussion});
  const run=(photo,acknowledgment)=>juryWhatIf(discussion.turns,{photo,acknowledgment});
  const baseline=run(false,false), photo=run(true,false), message=run(false,true), both=run(true,true);
  for(const scenario of [baseline,photo,message,both]){
    assert.deepEqual(scenario.map(s=>s.id),chair.order);
    assert.ok(scenario.every(s=>s.finding===(scenario===both?'Proved':'Not proved')));
    assert.equal(new Set(scenario.map(s=>s.response)).size,4);
  }
  for(let i=0;i<4;i++){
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
