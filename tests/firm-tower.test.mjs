import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRM_FLOORS } from '../js/data/firm.js';
import { DC_TOUR } from '../js/data/datacenter.js';
import { MARA_VOICE } from '../js/ui/data-tour.js';
import { entrance, itinerary } from '../js/ui/route.js';
import { PROPS } from '../js/world/props.js';
import { gridToScreen } from '../js/engine/iso.js';
import { findPath } from '../js/engine/pathfind.js';
import { ZONES, connectedRooms } from '../js/world/zones.js';
import { freshState } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { validatePath, walkable } from '../server/movement.mjs';

function verifyWalk(zone,from,to){
  const walk=(x,y)=>walkable(zone.id,x,y);
  assert.ok(walk(to.x,to.y),zone.id+' destination is clear');
  const path=findPath(walk,zone.w,zone.h,from.x,from.y,to.x,to.y);
  assert.ok(path,zone.id+' path');
  if(path.length)assert.ok(validatePath(zone.id,from,path.map(p=>[p.x,p.y])).ok);
}

test('Hardsell & Firestone has a lobby, a side entrance and four working Tudor lifts',()=>{
  assert.deepEqual(FIRM_FLOORS.map(f=>f.id),['office','conference_room','linda_office','corner_office']);
  const lobby=ZONES.office;
  const entry=ZONES.street.portals.find(p=>p.to==='office');
  assert.deepEqual(itinerary('street','linda_office'),['street','office','linda_office']);
  assert.deepEqual(itinerary('corner_office','associates'),['corner_office','office','associates']);
  assert.ok(!connectedRooms('street','conference_room'));
  assert.ok(!connectedRooms('associates','linda_office'));
  const side=entrance(lobby,'associates');
  assert.equal(side.lift,false);
  assert.equal(side.target.to,'associates');
  verifyWalk(lobby,entry.dest,side.target);
  assert.equal(entrance(ZONES.associates,'office').target.to,'office');
  const tudor=ZONES.lobby.props.find(p=>p.interact?.action==='elevator');
  for(const floor of FIRM_FLOORS){
    const zone=ZONES[floor.id];
    const door=zone.props.find(p=>p.type===tudor.type);
    assert.equal(door.interact.action,'firm_lift');
    assert.deepEqual(door.interact.standAt,floor.landing);
    assert.equal(door.y,0);
    if(floor.number===1){
      assert.ok(door.x>lobby.w/2);
      verifyWalk(lobby,entry.dest,floor.landing);
      verifyWalk(lobby,floor.landing,side.target);
    }
    verifyWalk(zone,zone.spawn,floor.landing);
    for(const other of FIRM_FLOORS){
      if(floor===other)continue;
      const step=entrance(zone,other.id);
      assert.equal(step.target,door);
      assert.ok(step.lift);
      assert.equal(step.next,other.id);
      const p=Object.assign(freshState(),{name:'Test',zone:floor.id,visited:[floor.id]});
      applyAction(p,{type:'set_zone',zone:other.id},{now:1_000_000,enforceTravel:true});
      assert.equal(p.zone,other.id);
      assert.ok(p.visited.includes(other.id));
    }
  }
});

test('the four elevator landings stay clear of windows, fixtures and upgrades',()=>{
  const view={worldToScreen:gridToScreen,viewScale:1};
  for(const {id,landing,bay} of FIRM_FLOORS){
    const room=ZONES[id];
    const lift=room.props.find(p=>p.type==='elevator');
    assert.equal(lift.x,room.w-2);
    assert.equal(landing.x,lift.x);
    for(const p of room.props.filter(p=>p.type==='wallwindow')){
      assert.ok(p.x+PROPS.wallwindow.w<=lift.x,'window ends before the lift');
    }
    // The server skips conditional props. Include every purchasable item too.
    const clear=(x,y)=>walkable(id,x,y)&&!room.props.some(p=>{
      const def=PROPS[p.type];
      return def.solid && x>=p.x && x<p.x+def.w && y>=p.y && y<p.y+def.h;
    });
    assert.ok(clear(landing.x,landing.y));
    for(const p of [room.spawn,...room.portals])
      assert.ok(findPath(clear,room.w,room.h,p.x,p.y,landing.x,landing.y),id+' approach');
    const {x,y}=gridToScreen(lift.x,0);
    const hit=(u,v)=>PROPS.elevator.hitTest(view,lift,u,v);
    assert.ok(hit(x+bay.dx,y+bay.dy-48),id+' brass door');
    assert.ok(!hit(x+bay.dx-bay.w/2-2,y+bay.dy-70),id+' adjacent wall');
    for(const p of room.props.filter(p=>['coffeemachine','barcart'].includes(p.type))){
      const center=gridToScreen(p.x,p.y);
      assert.ok(!hit(center.x,center.y-32),id+' fixture has its own click area');
    }
  }
});

test('Mara and her visitor can walk the seven stops, return or break off at any stop',()=>{
  const zone=ZONES.datacenter;
  const mara=zone.npcs.find(n=>n.id==='mara_calder');
  assert.equal(MARA_VOICE.key,mara.id);
  assert.equal(MARA_VOICE.gender,'female');
  assert.equal(MARA_VOICE.robot,true);
  assert.equal(DC_TOUR.length,7);
  let guide=mara, guest=zone.spawn;
  for(const stop of DC_TOUR){
    const [gx,gy]=stop.guide,[px,py]=stop.guest;
    assert.equal(Math.abs(gx-px)+Math.abs(gy-py),1,'stand alongside each other');
    verifyWalk(zone,guide,guide={x:gx,y:gy});
    verifyWalk(zone,guest,guest={x:px,y:py});
    verifyWalk(zone,guide,mara);
    verifyWalk(zone,guest,zone.portals[0]);
    assert.ok(stop.text.length<=180);
  }
  const script=DC_TOUR.map(s=>s.text).join(' ');
  for(const material of ['steel','silicon','glass','batteries','Holmes Lake','remote service'])assert.ok(script.includes(material));
});
