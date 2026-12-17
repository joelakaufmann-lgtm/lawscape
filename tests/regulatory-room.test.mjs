import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES } from '../js/world/zones.js';
import { PROPS } from '../js/world/props.js';
import { findPath } from '../js/engine/pathfind.js';
import { walkable } from '../server/movement.mjs';

test('the side screens face the aisle, with distinct click targets at phone and desktop scales',()=>{
  const room=ZONES.lq_regulatory;
  const consoles=room.props.filter(p=>p.type==='regulatory_console');
  assert.deepEqual(consoles.map(p=>p.interact.action),['ray_guide','ray_profiles']);
  assert.equal(room.props.filter(p=>p.type==='hifi_tower').length,2);
  assert.ok(!room.props.some(p=>p.type==='plant'));
  const open=(x,y)=>walkable(room.id,x,y);
  for(const p of consoles){
    const {x,y}=p.interact.standAt;
    assert.equal(x,p.x+1);
    assert.equal(y,p.y+1);
    assert.ok(findPath(open,room.w,room.h,room.spawn.x,room.spawn.y,x,y)?.length);
    for(const viewScale of [.6,1,1.8]){
      const renderer={viewScale,worldToScreen:(x,y)=>({x:210+(x-y)*32*viewScale,y:175+(x+y)*16*viewScale})};
      const center=renderer.worldToScreen(p.x,p.y+1);
      for(const [dx,dy] of [[-46,-52],[30,-90],[13,-10]]){
        const targets=room.props.filter(q=>q.interact&&PROPS[q.type].hitTest(renderer,q,
          center.x+dx*viewScale,center.y+dy*viewScale));
        assert.deepEqual(targets,[p]);
      }
    }
  }
});
