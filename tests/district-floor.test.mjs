import test from 'node:test';
import assert from 'node:assert/strict';
import { Actor } from '../js/entities/actor.js';
import { trialStage } from '../js/ui/trial-stage.js';
import { COURT_VERSION, newPractice, mockTurn, decide, districtFloor } from '../js/data/mock-court.js';
import { DISTRICT_VISITORS } from '../js/data/mars-court.js';
import { ZONES } from '../js/world/zones.js';
import { createRoom, onConnect, onMessage } from '../server/room-logic.mjs';
import { walkable } from '../server/movement.mjs';

const zone=ZONES.district_court, judge=DISTRICT_VISITORS[0];
const t0=1_000_000;
const element={getBoundingClientRect:()=>({left:0,top:395})};
function environment(reduced=false) {
  return {player:new Actor(10,3,{suit:'#124578'}),zone,npcs:[],me:'A',view:{reducedMotion:{matches:reduced}},
    remotes:[{pid:'B',actor:new Actor(12,20,{suit:'#346531'})},{pid:'C',actor:new Actor(16,11,{suit:'#835192'})}],
    walkable:(x,y)=>walkable(zone.id,x,y)};
}
function practice(){
  return {state:newPractice(zone.id,judge.justiceId,t0),session:'session',judge,roles:{da:'A',defense:'B'},gallery:['C'],role:'da',
    entered:{A:t0,B:t0,C:t0}};
}

test('district counsel walk through the rail, a witness takes the stand and jurors remain for discussion',()=>{
  const env=environment(),scene=practice(),stage=trialStage();
  const render=(ms,open=element)=>stage.frame(scene,{...env,clock:()=>t0+ms},.03,open);
  const entry=render(0);
  assert.deepEqual([entry.player.x,entry.player.y],[12,20]);
  assert.ok(entry.player.walking);
  assert.ok(entry.player.path.every(p=>env.walkable(p.x,p.y)));
  assert.ok(entry.player.path.some(p=>p.y===12&&[12,13].includes(p.x)));
  assert.equal(stage.judge,null);
  assert.equal(stage.witness,null);
  assert.equal(entry.remotes.length,0);
  assert.ok(render(500).player.y<20);
  const arranged=render(8000);
  assert.equal(stage.judge,judge);
  assert.equal(arranged.npcs.filter(p=>p.def&&p.actor.x===4&&p.actor.activity==='sitting').length,4);
  const role=(actors,id)=>actors.npcs.find(p=>p.pid===id).actor;
  assert.equal(role(arranged,'C').activity,'sitting');
  assert.equal(role(arranged,'B').activity,'sitting');
  const advance=(id,time)=>{
    scene.state=decide(scene.state,mockTurn(scene.state).turn,scene.state.rev,id,t0+time);
    scene.cue=mockTurn(scene.state);
    return render(time);
  };
  advance('direct',8500);
  assert.equal(stage.witness,null);
  render(12000);
  assert.ok(stage.witness.look.robotTailor);
  const cross=advance('seen',12100);
  assert.ok(cross.player.walking);
  assert.ok(role(cross,'B').walking);
  assert.ok(stage.witness.look.robotTailor);
  const facing=render(15300);
  assert.deepEqual([role(facing,'B').x,role(facing,'B').y],[14,7]);
  assert.equal(facing.player.activity,'sitting');
  assert.deepEqual([facing.player.x,facing.player.y],[8,9]);
  advance('limit',16000);
  advance('defendant',18500);
  render(22000);
  assert.equal(stage.witness.look,ZONES.widget_exec.npcs.find(n=>n.id==='moneybags').look);
  const walk=render(22500,null);
  assert.equal(env.view.trialFrame,null);
  assert.equal(walk.player,env.player);
  assert.deepEqual([env.player.x,env.player.y],[10,3]);
  assert.ok(!walk.npcs.some(n=>n.pid==='A'));
  assert.ok(stage.witness);
  advance('receipt',23000);
  advance('gap',26000);
  const end=render(34000);
  assert.equal(stage.witness,null);
  assert.equal(stage.judge,judge);
  assert.equal(end.npcs.filter(p=>p.actor.x===4&&p.actor.activity==='sitting').length,4);
});

test('walk-in viewers see an existing trial without moving their own player or cloning a roaming spectator',()=>{
  const stage=trialStage(), env=environment(),scene=practice();
  env.me='visitor';
  env.remotes.push({pid:'A',actor:new Actor(10,3,{suit:'#155245'})});
  scene.state=districtFloor({...scene.state,step:'seen',rev:2});
  scene.role=null;
  scene.entered.C=t0+30000;
  const show=(ms)=>stage.frame(scene,{...env,clock:()=>t0+ms},.04,null);
  const view=show(30100);
  assert.ok(stage.witness.look.robotTailor);
  assert.ok(view.npcs.find(n=>n.pid==='C').actor.walking,'late gallery member walks in');
  assert.equal(view.npcs.find(n=>n.pid==='A').actor.activity,'sitting');
  assert.equal(view.remotes.length,0);
  assert.equal(view.player,env.player);
  assert.equal(env.view.trialFrame,null);
  scene.entered.C=null;
  const roaming=show(34000);
  assert.ok(!roaming.npcs.some(n=>n.pid==='C'));
  assert.deepEqual(roaming.remotes.map(r=>r.pid),['C']);
  const reduced=environment(true);
  const snapped=trialStage().frame(practice(),{...reduced,clock:()=>t0},0,element);
  assert.equal(snapped.player.walking,false);
  assert.equal(snapped.npcs.filter(p=>p.actor.x===4).length,4);
});

test('public floor snapshots are room-scoped, allow late entry, and contain no choices or jury record',()=>{
  const room=createRoom();
  const send=(cid,t,body={},ms=0)=>onMessage(room,cid,{v:1,seq:1,t,...body},t0+ms).unicast;
  const join=(cid,where=zone)=>{
    onConnect(room,{cid,pid:cid,name:cid},t0);
    return send(cid,'join',{zone:where.id,...where.spawn});
  };
  const op=(cid,op,body={},ms)=>send(cid,'practice',{op,version:COURT_VERSION,...body},ms);
  const packet=(fx,cid,topic='court_floor')=>fx.find(e=>e.cid===cid&&e.msg.t===topic)?.msg;
  join('A');join('B');join('outside',ZONES.office);
  const hosted=op('A','host',{judge:judge.justiceId});
  const {session}=packet(hosted,'A','practice');
  assert.equal(packet(hosted,'B').state.turn,'da');
  assert.equal(packet(hosted,'B','practice'),undefined);
  assert.equal(packet(hosted,'outside'),undefined);
  op('B','join',{},200);
  op('A','move',{session,rev:0,move:'direct'},3000);
  op('A','move',{session,rev:1,move:'seen'},4000);
  const walk=packet(join('C'),'C');
  assert.equal(walk.state.witness,'tailor');
  assert.equal(walk.state.turn,'defense');
  assert.equal(walk.state.step,undefined);
  assert.equal(walk.state.history,undefined);
  assert.equal(walk.state.jury,undefined);
  assert.equal(walk.state.line,undefined);
  const watch=op('C','watch',{},5000);
  assert.equal(packet(watch,'C','practice').role,'watch');
  assert.equal(packet(watch,'B','practice').entered.C,t0+5000);
  assert.equal(packet(op('C','roam',{session},6000),'A','practice').entered.C,null);
  assert.equal(packet(op('C','resume',{},7000),'B','practice').entered.C,t0+7000);
  assert.match(packet(op('C','move',{session,rev:2,move:'limit'}),'C','practice').error,/gallery/);
  const left=op('C','leave',{session},8000);
  assert.equal(packet(left,'C').state.turn,'defense');
  assert.ok(!packet(left,'C').gallery.includes('C'));
  const returned=send('outside','zone',{zone:zone.id,...zone.spawn},9000);
  assert.equal(packet(returned,'outside').state.witness,'tailor');
  assert.equal(packet(op('A','end',{session},10000),'C').closed,true);
});
