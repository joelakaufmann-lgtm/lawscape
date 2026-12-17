import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave, setHomeView } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { APARTMENT_UPGRADES, TAILOR_FURNITURE } from '../js/data/upgrades.js';
import { normalizePrefs } from '../js/prefs.js';
import { actorDepth } from '../js/engine/renderer.js';
import { PROPS } from '../js/world/props.js';
import { CUSTODY_POS } from '../js/world/east.js';
import { CAMPUS } from '../js/data/campus.js';
import { ZONES, connectedRooms } from '../js/world/zones.js';
import { LQ_FLOORS, LQ_PROGRAMS, LQ_STORIES, FOUNDERS, MEETINGS, allowsLQEntry } from '../js/data/legalquants.js';
import { deskSeats } from '../js/online/protocol.js';
import { newRoom, applyRoomMessage } from '../js/online/room.js';
import { SHELVES, hallTarget } from '../js/world/reading-hall.js';
import { aislePath } from '../js/world/lq-lobby.js';
import { BEACH_START } from '../js/world/landscape.js';
import { homeOf, loadDoc, presenceOf } from '../server/account-logic.mjs';
import { createRoom, onConnect, onMessage, onProgress } from '../server/room-logic.mjs';
import { validatePath, walkable } from '../server/movement.mjs';

const now=1700000000000;
const act=(p,action)=>applyAction(p,action,{now,enforceTravel:true}).result;
function attorney(){
  const p=freshState();
  act(p,{type:'create_character',name:'Morgan'});
  return p;
}

test('LQ street door, elevator, launch-era saves and repeat visits respect all five floors',()=>{
  const p=attorney(), visit=zone=>act(p,{type:'set_zone',zone});
  for(const id of ['hallway','lobby','street'])visit(id);
  const entry=ZONES.street.portals.find(d=>d.x===59);
  assert.equal(entry.to,'lq_lobby');
  assert.deepEqual(entry.dest,ZONES.lq_lobby.spawn);
  assert.ok(!connectedRooms('street','lq_hq'));
  assert.throws(()=>visit('lq_hq'),/elevator/);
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
  for(const prop of ZONES.lq_lobby.props.filter(p=>p.type==='founder')){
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
  assert.throws(()=>visit(up.to),/elevator/);
  visit(entry.to);visit(up.to);
  assert.equal(p.zone,'lq_hq');
});

test('each upstairs visit requires the elevator, and preview access does not count as verified membership',()=>{
  const p=attorney(),visit=zone=>act(p,{type:'set_zone',zone});
  for(const id of ['hallway','lobby','street',...LQ_FLOORS,'lq_lobby','street'])visit(id);
  for(const id of LQ_FLOORS.slice(1)){
    assert.ok(p.visited.includes(id));
    assert.throws(()=>visit(id),/elevator/);
    assert.equal(allowsLQEntry('lq_lobby',id),true);
    assert.equal(allowsLQEntry('lq_lobby',id,{preview:false}),false);
    assert.equal(allowsLQEntry(id,id,{preview:false,resume:true}),false);
    assert.equal(allowsLQEntry('lq_lobby',id,{preview:false,member:true}),true);
    assert.equal(allowsLQEntry('street',id,{preview:false,member:true}),false);
  }
  assert.equal(allowsLQEntry('street','lq_lobby',{preview:false}),true);
});

test('solo and online saves from the retired MBC side room resume at the newsroom entrance',()=>{
  const retired='podcast_studio';
  assert.ok(!ZONES[retired] && !CAMPUS[retired]);
  assert.deepEqual(ZONES.newsroom.portals.map(d=>d.to),['street']);
  const old={...attorney(),zone:retired,visited:['street',retired],pos:{x:4,y:5},
    met:{victor:{first:now,place:retired},iris:{first:now,place:'newsroom'}}};
  const doc=loadDoc({character:old},'preview@example.com',now);
  for(const p of [normalizeSave(old),doc.character]){
    assert.equal(p.zone,'newsroom');
    assert.deepEqual(p.pos,ZONES.newsroom.spawn);
    assert.ok(walkable(p.zone,p.pos.x,p.pos.y));
    assert.deepEqual(p.visited,['street','newsroom']);
    assert.deepEqual(Object.keys(p.met),['iris']);
    assert.throws(()=>act(p,{type:'set_zone',zone:retired}),/Unknown location/);
  }
  const room=createRoom();
  onConnect(room,{cid:'guest',pid:'guest',...presenceOf(doc)},now);
  onMessage(room,'guest',{v:1,t:'join',seq:1,zone:'newsroom',...doc.character.pos},now);
  assert.equal(room.conns.get('guest').zone,'newsroom');
  act(doc.character,{type:'set_zone',zone:'street'});
  assert.equal(doc.character.zone,'street');
});

test('a prior visit alone cannot enter upstairs over presence, a saved upstairs reconnect works',()=>{
  const room=createRoom();
  const connect=(cid,zone)=>onConnect(room,{cid,pid:cid,name:'Attorney',zone,visited:['street',...LQ_FLOORS]},now);
  const send=(t,zone,cid='a')=>onMessage(room,cid,{v:1,t,seq:1,zone,...ZONES[zone].spawn},now);
  connect('a','street');
  for(const id of LQ_FLOORS.slice(1))assert.equal(send('join',id).unicast[0].msg.code,'locked');
  send('join','street');
  for(const id of LQ_FLOORS.slice(1)){
    assert.equal(send('zone',id).unicast[0].msg.code,'locked');
    connect(id,id);send('join',id,id);
    assert.equal(room.conns.get(id).zone,id);
  }
  for(const id of LQ_FLOORS){
    send('zone',id);
    assert.equal(room.conns.get('a').zone,id);
  }
});

test('the committee archive plays by default and remembers an explicit opt-out',()=>{
  assert.equal(normalizePrefs().committee,true);
  assert.equal(normalizePrefs({music:0,voices:false}).committee,true);
  assert.equal(normalizePrefs({committee:false}).committee,false);
  assert.equal(normalizePrefs({committee:true}).committee,true);
});

test('the lobby, simulated lab, MBC and the three shelf signs have separate working targets',()=>{
  const terminals=id=>ZONES[id].props.filter(p=>p.type==='lq_desk').map(p=>p.interact.action);
  assert.deepEqual(terminals('lq_lobby'),['lq_assess','lq_join']);
  assert.deepEqual(Object.values(LQ_PROGRAMS).map(program=>program[2]),[
    'https://www.legalquants.com/assess','https://residency.legalquants.com/','https://foundations.legalquants.com/',
  ]);
  assert.deepEqual(terminals('lq_lab'),['lq_review','lq_playbook','lq_routing','lq_plugins']);
  const plates=id=>ZONES[id].props.filter(p=>p.type==='lq_desk').map(p=>p.plate);
  assert.deepEqual(plates('lq_lobby'),['Take LQ Assess','Join Us']);
  assert.deepEqual(plates('lq_lab'),['Tabular review','Playbooks','Model routing','Astra for Law']);
  assert.deepEqual(terminals('lq_conference'),[]);
  const wall = ZONES.lq_conference.props.find(p=>p.type==='meeting_wall');
  assert.equal(wall.x,0);
  assert.equal(wall.interact.action,'meeting');
  assert.ok(walkable('lq_conference',wall.interact.standAt.x,wall.interact.standAt.y));
  assert.equal(new Set(MEETINGS.map(m=>m.date)).size,19);
  assert.equal(MEETINGS.filter(m=>m.topic==='Canceled').length,2);
  for (const {date,topic,url} of MEETINGS) {
    assert.ok(topic.length>0);
    assert.equal(url,'https://github.com/LegalQuants/lq-ai-community/blob/main/meetings/'+date+'-weekly/notes.md');
  }
  for(const zone of LQ_FLOORS)for(const p of ZONES[zone].props.filter(p=>p.type==='lq_desk')){
    const {x,y}=p.interact.standAt;
    assert.ok(walkable(zone,x,y),p.plate);
  }
  assert.equal(FOUNDERS['jamie-tso'].role,'Founder');
  assert.equal(FOUNDERS['raymond-sun'].role,'Co-founder');
  assert.ok(ZONES.newsroom.props.some(p=>p.interact?.action==='earth_news'));
  for(const source of ['newsroom','insights'])assert.equal(LQ_STORIES.filter(s=>s[4].startsWith(source+'/')).length,2);
  assert.deepEqual(SHELVES.map(s=>s.label),['Treatises','My Library','My Notes','Search Rules']);
  for(const {center:x,action} of SHELVES){
    const y=548-.47*x;
    assert.equal(hallTarget((x-860)/80+(y-217)/40,(860-x)/80+(y-217)/40),action);
    assert.ok(ZONES.law_library.props.some(p=>p.type==='archive'&&p.interact.action===action));
  }
  const floor=ZONES.associates.props,table=floor.find(p=>p.type==='readingtable');
  assert.equal(floor.filter(p=>p.type==='opendesk').length,10);
  assert.ok(!floor.some(p=>p.type==='worktop'||p.interact?.action==='suite_desk'));
  const {x,y}=deskSeats().S1;
  assert.deepEqual({x,y},{x:table.x,y:table.y-1});
  assert.ok(walkable('associates',x,y));
});

test('visitors share the barber bench, Linda’s chairs and conference seats without overlapping',()=>{
  for(const [zone,count] of [['barbershop',1],['linda_office',2],['lq_conference',6]]){
    const chairs=ZONES[zone].props.filter(p=>p.interact?.action==='sit');
    assert.equal(chairs.length,count);
    for(const {x,y,interact:{standAt}} of chairs){
      assert.ok(walkable(zone,standAt.x,standAt.y));
      const room=createRoom(),client=newRoom();
      const send=(cid,t,data={})=>onMessage(room,cid,{v:1,t,seq:1,...data},now);
      for(const cid of ['a','b']){
        onConnect(room,{cid,pid:cid,name:cid,zone},now);
        send(cid,'join',{zone,...standAt});
      }
      applyRoomMessage(client,{t:'snapshot',you:{pid:'b'},players:[{pid:'a',zone,...standAt}]});
      assert.equal(send('a','chair',{x:0,y:0}).unicast[0].msg.code,'chair');
      const sit=send('a','chair',{x,y}).broadcast[0].msg;
      applyRoomMessage(client,sit);
      const peer=client.players.a;
      assert.deepEqual([peer.x,peer.y,peer.activity],[x,y,'sitting']);
      assert.equal(send('b','chair',{x,y}).unicast[0].msg.code,'chair');
      send('a','status',{kind:'idle'});
      assert.equal(room.conns.get('a').activity,'sitting');
      applyRoomMessage(client,send('a','stand').broadcast[0].msg);
      assert.deepEqual([peer.x,peer.y,peer.activity],[standAt.x,standAt.y,null]);
      assert.equal(send('b','chair',{x,y}).broadcast[0].msg.seated,true);
    }
  }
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

test('the street spells out MBC and the sidewalk between HQ and court is clear',()=>{
  const street=ZONES.street, trees=street.props.filter(p=>p.type==='tree'&&p.x>=62&&p.x<64&&p.y<=7);
  assert.equal(street.portals.find(p=>p.to==='newsroom').label,'Mars Broadcasting Center');
  assert.equal(ZONES.newsroom.name,'MBC');
  assert.equal(CAMPUS.newsroom[1],'MBC');
  assert.ok(trees.length&&trees.every(p=>p.y<5&&street.tile(p.x,p.y)==='.'));
  for(let x=62;x<64;x++)for(let y=5;y<=7;y++)assert.ok(walkable('street',x,y));
});

test('jail visitors can interview at the table but cannot walk or arrive inside the wall cell',()=>{
  const z=ZONES.jail,cell=z.props.find(p=>p.type==='cell');
  assert.equal(cell.y,1);
  assert.deepEqual([PROPS.cell.w,PROPS.cell.h],[3,3]);
  assert.ok(!z.props.some(p=>p.type==='bench'));
  assert.deepEqual(z.npcs.map(n=>n.id),['marshal','courier17']);
  const table=z.props.find(p=>p.interact?.action==='interview');
  const seat=table.interact.standAt;
  assert.ok(walkable(z.id,seat.x,seat.y));
  for(let x=cell.x;x<cell.x+3;x++)for(let y=cell.y;y<cell.y+3;y++)assert.ok(!walkable(z.id,x,y));
  assert.ok(!validatePath(z.id,{x:cell.x,y:cell.y+3},[[cell.x,cell.y+2]]).ok);
  assert.ok(!validatePath(z.id,{x:cell.x-1,y:cell.y},[[cell.x,cell.y]]).ok);
  const room=createRoom();
  onConnect(room,{cid:'a',pid:'a',name:'Morgan',zone:z.id,visited:[z.id,'street']},now);
  const visit=(t,where,zone=z.id)=>onMessage(room,'a',{v:1,t,seq:1,zone,...where},now);
  assert.equal(visit('join',CUSTODY_POS).unicast[0].msg.code,'locked');
  visit('join',z.spawn);
  assert.equal(visit('zone',CUSTODY_POS).unicast[0].msg.code,'locked');
  const c=room.conns.get('a');
  assert.deepEqual([c.x,c.y],[z.spawn.x,z.spawn.y]);
  // A run can end in the visiting room as well as elsewhere in the firm.
  const events=onProgress(room,'a',{run:{ended:true}});
  assert.ok(events.broadcast.some(({msg})=>msg.t==='zone'&&msg.zone==='jail'&&msg.x===cell.x+1&&msg.y===cell.y+1));
  assert.ok(actorDepth(z,c)<cell.x+cell.y+4-.1);
  visit('zone',ZONES.street.spawn,'street');
  assert.deepEqual([c.zone,c.x,c.y],['jail',CUSTODY_POS.x,CUSTODY_POS.y]);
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
  const lot=z.props.find(p=>p.type==='lot');
  assert.ok(lot.x>z.props.find(p=>p.type==='bldg_registry').x+4 && lot.y<=4);
  assert.ok(reachable.has(lot.interact.standAt.x+','+lot.interact.standAt.y));
  assert.ok(reachable.has('125,10'));
  const plants=z.props.filter(p=>p.type==='cropbed');
  assert.ok(plants.some(p=>Math.abs(p.x-21)<=4)&&plants.some(p=>p.x===31));
  assert.equal(new Set(plants.flatMap(p=>[p.first,p.second])).size,10);
  for(const bed of plants){
    const {x,y}=bed.interact.standAt;
    assert.ok(reachable.has(x+','+y),bed.title+' is reachable');
    assert.equal(bed.interact.action,'read_plaque');
    assert.match(bed.text,/Mars|Dome/);
    assert.match(bed.growing,/tray|roots|trellis|greenhouse/);
  }
  assert.equal(z.props.filter(p=>p.type==='fir'&&p.x>=2&&p.x<=6).length,2);
  assert.ok(!z.props.some(p=>['spruce','gazebo'].includes(p.type)||p.type==='fir'&&p.x>6));
  assert.equal(new Set(z.props.filter(p=>p.type==='basalt').map(p=>p.variant)).size,6);
  assert.ok(!ZONES.registry.props.some(p=>p.type==='bench'));
  assert.ok(!z.props.some(p=>['planter','flowerbed'].includes(p.type)));
  const tropical=z.props.filter(p=>p.type==='tropical'&&p.x>=107&&p.x<=117);
  assert.deepEqual(tropical.map(p=>p.x),[114,115,117]);
  const growth=z.props.filter(p=>p.growth).map(p=>JSON.stringify(p.growth));
  assert.equal(new Set(growth).size,growth.length);
  const chard=plants.find(p=>p.first==='Swiss chard'),fountain=z.props.find(p=>p.type==='fountain');
  assert.ok(Math.hypot(chard.x-fountain.x,chard.y-fountain.y)>6);
});

test('both crops in each bed respond at walking zoom without capturing the road behind them',()=>{
  const beds=ZONES.street.props.filter(p=>p.type==='cropbed');
  for(const viewScale of [.8,1,2]){
    const renderer={viewScale,worldToScreen:(x,y)=>({
      x:450+(x-y)*32*1.27*viewScale,y:210+(x+y)*16*viewScale,
    })};
    for(const bed of beds){
      const origin=renderer.worldToScreen(bed.x,bed.y);
      const hits=(u,v)=>beds.filter(p=>PROPS.cropbed.hitTest(renderer,p,
        origin.x+u*viewScale,origin.y+v*viewScale));
      assert.deepEqual(hits(0,-24),[bed],bed.first);
      assert.deepEqual(hits(41,-8),[bed],bed.second);
      assert.deepEqual(hits(0,-90),[]);
    }
  }
});
