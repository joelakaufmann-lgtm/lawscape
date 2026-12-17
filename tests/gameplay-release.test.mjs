import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { residents } from '../js/encounters.js';
import { neckwear } from '../js/data/neckwear.js';
import { appearanceLook } from '../js/data/appearance.js';
import { CAMPUS } from '../js/data/campus.js';
import { ZONES, connectedRooms } from '../js/world/zones.js';
import { itinerary, mapPoint, entrance } from '../js/ui/route.js';
import { newPractice, mockTurn, decide, COURT_VERSION, minutesOfCase, suggestMove } from '../js/data/mock-court.js';
import { presenceOf } from '../server/account-logic.mjs';
import { createRoom, onConnect, onMessage, onLeave, onProgress, snapshotFor } from '../server/room-logic.mjs';
import { sweepPractices } from '../server/mock-court.mjs';

const now=1_000_000;
const player=zone=>Object.assign(freshState(),{zone,name:'Sky Moore',gold:1000,mpreIntro:false,visited:[zone]});
const act=(p,action,ctx)=>applyAction(p,action,{now,...ctx}).result;
const buy=(p,id)=>act(p,{type:'apprenticeship_buy_cosmetic',id,wear:false});
const wear=(p,id,world)=>act(p,{type:'apprenticeship_equip',id,worn:true},{world});
const send=(r,cid,t,body,time=now)=>onMessage(r,cid,{v:1,seq:1,t,...body},time);

test('Travel routes follow actual connections and preserve first visits',()=>{
  const all=Object.keys(CAMPUS);
  assert.equal(all.length,39);
  for(const id of all){
    const trip=itinerary('apartment',id);
    assert.equal(trip.at(-1),id);
    assert.equal(new Set(trip).size,trip.length);
    for(const [i,room] of trip.entries())if(i)assert.ok(connectedRooms(trip[i-1],room));
    assert.ok(mapPoint(id).every(n=>n>=0&&n<=100));
  }
  assert.deepEqual(itinerary('apartment','courtroom'),['apartment','hallway','lobby','street','great_hall','courtroom']);
  assert.deepEqual(itinerary('street','newsroom'),['street','newsroom']);
  assert.ok(entrance(ZONES.hallway,'courtroom').lift);
  assert.equal(entrance(ZONES.street,'courtroom').target.to,'great_hall');
  assert.equal(entrance(ZONES.apartment,'apartment'),null);
  assert.equal(entrance(ZONES.apartment,'apartment',true,false,true).next,'hallway');
});

test('the conference oath records the participants once, including Bobby’s two jobs',()=>{
  const p=player('conference_room');
  act(p,{type:'deposition_start',file:'benson',mode:'defend'});
  assert.deepEqual(p.met,{});
  act(p,{type:'deposition_stage',op:'ready'});
  const deadline=p.deposition.deadline;
  assert.equal(deadline,now+20000);
  act(p,{type:'deposition_stage',op:'pause'},{now:now+1150});
  const saved=normalizeSave(p);
  act(saved,{type:'deposition_stage',op:'resume'},{now:now+90000});
  act(saved,{type:'deposition_stage',op:'resume'},{now:now+91000});
  assert.equal(saved.deposition.deadline,now+90000+18850);
  assert.deepEqual(Object.keys(saved.met).sort(),['benson_defend','counsel_benson','depo_reporter']);
  saved.zone='depot';
  act(saved,{type:'encounter',id:'benson_defend'},{now:now+95000});
  assert.deepEqual(saved.met.benson_defend,{first:now,place:'depot'});
  assert.equal(residents.filter(r=>r.name?.includes?.('Benson')).length,1);
  assert.throws(()=>act(saved,{type:'encounter',id:'claus'}));
  assert.equal(JSON.stringify(presenceOf({character:saved})).includes('benson_defend'),false);
});

test('QuickShip requires a manifest, a handoff to Mara and one return receipt',()=>{
  const p=player('depot');
  const deliver=stage=>act(p,{type:'dispatch_parcel',stage});
  assert.equal(deliver(0).shipment,1);
  assert.throws(()=>deliver(0));
  assert.throws(()=>deliver(1));
  p.zone='datacenter';
  assert.equal(deliver(1).shipment,2);
  assert.ok(p.met.mara_calder);
  p.zone='depot';
  assert.equal(deliver(2).shipment,3);
  assert.throws(()=>deliver(3));
  assert.equal(normalizeSave(p).shipment,3);
});

test('each tie has one price and a persistent slot, guests cannot change outfits',()=>{
  const p=player('depot'),first=neckwear[0],last=neckwear.at(-1);
  assert.equal(new Set(neckwear.map(n=>n.id)).size,120);
  assert.throws(()=>buy(p,first.id));
  p.zone='tailor';
  assert.throws(()=>wear(p,first.id));
  buy(p,first.id);
  assert.equal(p.gold,1000-first.price);
  assert.throws(()=>buy(p,first.id));
  assert.equal(p.gold,1000-first.price);
  assert.deepEqual(p.apprenticeship.equipped,[]);
  wear(p,first.id);
  buy(p,last.id);
  p.zone='street';
  assert.throws(()=>wear(p,last.id));
  p.zone='apartment';
  assert.throws(()=>wear(p,last.id,{guest:true}));
  wear(p,last.id);
  const saved=normalizeSave(p);
  assert.deepEqual(saved.apprenticeship.equipped,[last.id]);
  assert.equal(appearanceLook(saved,saved.apprenticeship.equipped).tie,last.look.tie);
});

test('a second player sees a new bow tie on progress and on reentry',()=>{
  const p=player('tailor'),r=createRoom(),piece=neckwear.at(-1);
  const join=cid=>{
    onConnect(r,{cid,pid:'a',...presenceOf({character:normalizeSave(p)})},now);
    send(r,cid,'join',{zone:'tailor',x:3,y:4});
  };
  join('A');onConnect(r,{cid:'B',pid:'b',name:'B'},now);
  const view=()=>snapshotFor(r,'B',now).players.find(n=>n.pid==='a').look.equipped;
  buy(p,piece.id);wear(p,piece.id);
  onProgress(r,'a',presenceOf({character:p}));
  assert.deepEqual(view(),[piece.id]);
  join('again');
  assert.deepEqual(view(),[piece.id]);
});

test('Vega seals the record, honors a pending answer and reserves rebuttal',()=>{
  let s=newPractice('courtroom',null,now);
  const step=(id,t=now)=>{
    const turn=mockTurn(s).turn;
    const result=decide(s,turn,s.rev,id,t);
    assert.ok(result,id+' at '+s.step);
    s=result;
  };
  assert.equal(suggestMove('what',mockTurn(s).options),null);
  assert.equal(suggestMove('why did the computer decide to ignore the crossing',mockTurn(s).options),'guess');
  for(const id of ['guess','rephrase','brakes','foundation','limit','seal','reserve','ready'])step(id);
  assert.ok(s.sealed);
  assert.equal(s.deadline,now+70000);
  assert.equal(decide(s,'rider',s.rev,'guess',now),null);
  step('motion',s.deadline);
  assert.equal(s.step,'ruleM');
  assert.equal(s.deadline,now+160000);
  step(mockTurn(s).options[0][0],s.deadline);
  assert.equal(s.step,'reply');
  assert.equal(s.deadline,now+180000);
  step('rejoin',s.deadline);
  assert.equal(s.step,'end');
  assert.equal(s.deadline,0);
  assert.equal(minutesOfCase(s).length,s.rev);
  assert.equal(decide(s,'rider',s.rev,'win',now),null);
});

function rehearsal(){
  const r=createRoom();
  const join=(cid,pid=cid,zone='district_court')=>{
    onConnect(r,{cid,pid,name:pid},now);
    send(r,cid,'join',{zone,x:12,y:20});
  };
  const op=(cid,op,extra={},t=now)=>send(r,cid,'practice',{op,version:COURT_VERSION,...extra},t)
    .unicast.filter(e=>e.msg.t==='practice').map(e=>e.msg);
  for(const id of ['host','second','observer','outside'])join(id,id,id==='outside'?'tailor':'district_court');
  return {r,join,op};
}

test('two counsel, an observer, a bystander and a stale client share no private moves',()=>{
  const {r,op}=rehearsal();
  const judge='scj-107';
  assert.match(op('host','host',{judge,version:0})[0].error,/Reload/);
  const [{session,state}]=op('host','host',{judge});
  assert.equal(state.rev,0);
  assert.match(op('second','host',{judge})[0].error,/progress/);
  assert.equal(op('second','join').length,2);
  assert.equal(op('observer','watch').length,3);
  const move={session,rev:0,move:'direct'};
  assert.ok(op('outside','watch')[0].error);
  assert.ok(op('observer','move',move)[0].error);
  assert.ok(op('second','move',move)[0].error);
  assert.ok(op('host','move',{...move,move:'invented'})[0].error);
  assert.equal(op('host','move',move).length,3);
  assert.equal(op('host','move',move)[0].state.rev,1);
  assert.equal(r.practices.district_court.state.history.length,1);
  assert.ok(op('observer','end',{session})[0].error);
  op('host','end',{session});
  assert.equal(r.practices.district_court,undefined);
});

test('a disconnected advocate retains one seat for 30 seconds before substitution',()=>{
  const {r,join,op}=rehearsal();
  const [{session}]=op('host','host',{judge:'scj-107'});
  op('second','join');
  onLeave(r,'host','offline',now);
  assert.ok(op('second','substitute',{session,rev:0},now+1000)[0].error);
  join('reconnected','host');
  assert.ok(op('reconnected','resume',{},now+2000).some(m=>m.role==='da'));
  onLeave(r,'reconnected','offline',now+3000);
  assert.equal(op('second','substitute',{session,rev:0},now+34000).at(-1).state.rev,1);
  sweepPractices(r,{unicast:[]},now+1300000);
  assert.equal(r.practices.district_court,undefined);
});
