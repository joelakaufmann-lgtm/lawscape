import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave, setHomeView } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { APARTMENT_UPGRADES, TAILOR_FURNITURE } from '../js/data/upgrades.js';
import { ZONES, connectedRooms } from '../js/world/zones.js';
import { aislePath } from '../js/world/lq-lobby.js';
import { BEACH_START } from '../js/world/landscape.js';
import { homeOf } from '../server/account-logic.mjs';
import { createRoom, onConnect, onMessage } from '../server/room-logic.mjs';
import { validatePath, walkable } from '../server/movement.mjs';

const now=1700000000000;
const act=(p,action)=>applyAction(p,action,{now,enforceTravel:true}).result;
function attorney(){
  const p=freshState();
  act(p,{type:'create_character',name:'Morgan'});
  return p;
}

test('LQ street door, both stairs, launch-era saves and repeat visits respect the two floors',()=>{
  const p=attorney(), visit=zone=>act(p,{type:'set_zone',zone});
  for(const id of ['hallway','lobby','street'])visit(id);
  const entry=ZONES.street.portals.find(d=>d.x===59);
  assert.equal(entry.to,'lq_lobby');
  assert.deepEqual(entry.dest,ZONES.lq_lobby.spawn);
  assert.ok(!connectedRooms('street','lq_hq'));
  assert.throws(()=>visit('lq_hq'),/stairs/);
  visit(entry.to);
  const up=ZONES.lq_lobby.portals.find(d=>d.to==='lq_hq');
  const down=ZONES.lq_hq.portals[0];
  assert.equal(down.to,'lq_lobby');
  const path=aislePath(entry.dest.x,entry.dest.y,up);
  assert.equal(path.length,14);
  assert.ok(path.every(({x,y})=>Math.abs(x-y)<=1));
  assert.ok(validatePath(entry.to,entry.dest,path.map(p=>[p.x,p.y])).ok);
  assert.ok(validatePath(entry.to,up,aislePath(up.x,up.y,entry.dest).map(p=>[p.x,p.y])).ok);
  assert.equal(aislePath(6,10,up),null);
  for(const prop of ZONES.lq_lobby.props){
    assert.equal(prop.interact.action,'read_plaque');
    assert.ok(!walkable(entry.to,prop.x+1,prop.y+1));
    assert.ok(walkable(entry.to,prop.interact.standAt.x,prop.interact.standAt.y));
  }
  visit(up.to);
  const old=normalizeSave({...p,pos:up.dest,visited:['lq_hq']});
  assert.equal(old.zone,'lq_hq');
  act(old,{type:'set_zone',zone:down.to});
  assert.ok(old.visited.includes('lq_lobby'));
  visit(down.to);visit('street');
  assert.throws(()=>visit(up.to),/stairs/);
  visit(entry.to);visit(up.to);
  assert.equal(p.zone,'lq_hq');
});

test('a prior visit alone cannot enter the observatory over presence, a saved upstairs reconnect works',()=>{
  const room=createRoom();
  const connect=(cid,zone)=>onConnect(room,{cid,pid:cid,name:'Attorney',zone,visited:['street','lq_lobby','lq_hq']},now);
  const send=(t,zone,cid='a')=>onMessage(room,cid,{v:1,t,seq:1,zone,...ZONES[zone].spawn},now);
  connect('a','street');
  assert.equal(send('join','lq_hq').unicast[0].msg.code,'locked');
  send('join','street');
  assert.equal(send('zone','lq_hq').unicast[0].msg.code,'locked');
  send('zone','lq_lobby');send('zone','lq_hq');
  assert.equal(room.conns.get('a').zone,'lq_hq');
  connect('b','lq_hq');send('join','lq_hq','b');
  assert.equal(room.conns.get('b').zone,'lq_hq');
});

test('Tailor sells the optional suit rail, Depot delivers a leather couch independently of City View',()=>{
  const p=attorney();
  const buy=id=>act(p,{type:'buy_upgrade',id});
  p.gold=1000;p.zone='depot';
  assert.ok(!APARTMENT_UPGRADES.some(u=>u.id==='wardrobe_rack'));
  assert.equal(TAILOR_FURNITURE[0].id,'wardrobe_rack');
  assert.throws(()=>buy('wardrobe_rack'),/Tailor/);
  buy('leather_couch');
  assert.equal(p.gold,600);
  assert.throws(()=>buy('leather_couch'),/already/);
  p.zone='tailor';
  act(p,{type:'apprenticeship_buy_cosmetic',id:'outfit-tuxedo'});
  buy('wardrobe_rack');
  assert.equal(p.gold,140);
  const saved=normalizeSave(p);
  assert.deepEqual(homeOf(saved).upgrades.sort(),['leather_couch','wardrobe_rack']);
  const sofa=ZONES.apartment.props.find(p=>p.type==='sofa');
  const wardrobe=ZONES.apartment.props.find(p=>p.type==='wardrobe');
  try{
    setHomeView(homeOf(saved));
    assert.ok(sofa.visible()&&sofa.leather()&&wardrobe.expanded());
    setHomeView({upgrades:['wardrobe_rack','cityview']});
    assert.ok(sofa.visible()&&!sofa.leather()&&wardrobe.expanded());
    setHomeView({upgrades:[]});
    assert.ok(!sofa.visible()&&!wardrobe.expanded());
  }finally{setHomeView(null);}
});

test('open paths to the crops, Redacre and beach stop at the artificial sea',()=>{
  const z=ZONES.street, walk=(x,y)=>walkable(z.id,x,y);
  const reachable=new Set(['4,6']);
  for(const key of reachable){
    const [x,y]=key.split(',').map(Number);
    for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(walk(u,v))reachable.add(u+','+v);
  }
  for(let y=5;y<z.h;y++){
    assert.ok(reachable.has('122,'+y));
    assert.ok(!walk(z.w-1,y));
    assert.equal(z.tile(z.w-1,y),'o');
    for(let x=BEACH_START;x<z.w;x++){
      if(z.tile(x,y)==='o')assert.ok(!walk(x,y));
      else if(walk(x,y))assert.ok(reachable.has(x+','+y));
    }
  }
  assert.ok(reachable.has('120,16'));
  assert.ok(reachable.has('125,10'));
  const plants=z.props.filter(p=>p.type==='cropbed');
  assert.ok(plants.some(p=>Math.abs(p.x-21)<=4)&&plants.some(p=>p.x===31));
  assert.equal(new Set(plants.flatMap(p=>[p.first,p.second])).size,10);
  assert.equal(z.props.filter(p=>p.type==='fir'&&p.x>=2&&p.x<=6).length,2);
  assert.ok(!z.props.some(p=>['spruce','gazebo'].includes(p.type)||p.type==='fir'&&p.x>6));
  assert.equal(new Set(z.props.filter(p=>p.type==='basalt').map(p=>p.variant)).size,6);
  assert.ok(!ZONES.registry.props.some(p=>p.type==='bench'));
});
