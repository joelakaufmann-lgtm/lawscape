import { Actor } from '../entities/actor.js';
import { findPath } from '../engine/pathfind.js';
import { chairRow, courtPeriod, justiceZone, courtRotation } from '../data/mars-court.js';

const WALK = 1.85, PROCESSION = 3.65;
const at = ([x, y]) => ({ x, y });

// Each robot has one Actor. On the public floor it participates in normal
// depth sorting. Behind the desk the bench paints it between chair and wood.
export function createCourt(zone, walkable, minute, reducedMotion = false) {
  const bench = zone.props.find(p => p.type === 'scotusbench');
  let period = courtPeriod(minute), wanted = period, rotation=courtRotation(minute);
  const door=zone.portals.find(p=>p.to==='supreme_chambers');
  const members = bench.seats.map(def => {
    const { seat } = def;
    const side = seat < 5 ? -1 : 1;
    const gate = { x: bench.x + (side < 0 ? -1 : 9), y: bench.y + 1 };
    const chair = { x: bench.x + seat, y: bench.y + chairRow(seat) };
    // Walk around the end of the bench and follow the
    // private aisle. No public path goes through the solid bench footprint.
    const aisle = [
      { x: gate.x - side * .46, y: gate.y - .35 },
      { x: gate.x - side * .46, y: bench.y - .32 },
    ];
    const home = at(def.circuit[0]);
    const actor = new Actor(home.x, home.y, def.look, { speed: WALK, npc: def });
    const member = {
      actor, side, gate, chair, aisle, home, place: 'floor', stop: 0,
      delay: 0, rest: .2 + (seat * 7 % 9) * .35,
    };
    member.def = { ...def, visible: () => member.place === 'floor' };
    return member;
  });
  const court = {
    bench, members, phase: 'recess', held: null, gathered:false,
    canTalk: m => court.phase === 'recess' && m?.place === 'floor',
    hold(m, speechSeconds = 0) {
      if (!court.canTalk(m)) return;
      court.held = m;
      const { actor } = m;
      actor.speechLeft = reducedMotion ? 0 : speechSeconds;
      if (actor.walking) actor.setPath([{ x: actor.tileX, y: actor.tileY }]);
      m.rest = 1.5;
    },
    // A player's recess brings all nine to their floor until the next rotation.
    call(mode) { change(mode); },
    gather() { change('recess',true); },
    update,
  };

  function route(actor, destination, canStep = walkable) {
    return findPath(canStep, zone.w, zone.h, actor.tileX, actor.tileY, destination.x, destination.y);
  }
  function seat(m) {
    m.actor.stop();
    Object.assign(m.actor, m.chair, { activity: 'sitting', facing: 1 });
    m.place = 'seat';
    m.delay = 0;
  }
  function arrive(m) {
    m.place = 'aisle';
    m.actor.setPath([...m.aisle, m.chair], () => seat(m));
  }
  function returnToBench() {
    // Stagger each side using the distance to its entrance. Shorter routes
    // wait their turn so all five judges don't converge on the same step.
    const nextGate = new Map();
    const centerFirst = members.slice().sort((a,b) => Math.abs(a.def.seat-4)-Math.abs(b.def.seat-4));
    const waiting = new Set(members.filter(m => m.place === 'floor').map(m => m.actor));
    const clear = (x, y) => {
      if (!walkable(x, y) || zone.npcs.some(n => n.x === x && n.y === y)) return false;
      for (const a of waiting) if (a.tileX === x && a.tileY === y) return false;
      return true;
    };
    // Visitors come in from the right door behind the bench, far seat first.
    const visitors = members.filter(m=>m.place==='chambers');
    for (const m of centerFirst) {
      const { actor, side } = m;
      waiting.delete(actor);
      if (reducedMotion || m.place === 'seat') { seat(m); continue; }
      if(m.place==='chambers'){
        const index=visitors.indexOf(m);
        const row = bench.y - 1.1;
        Object.assign(actor, {x:door.x+index, y:door.y, speed:4.6});
        m.delay = 1.7 + index * .25;
        actor.setPath([{x:door.x,y:door.y}, {x:bench.x+8.6,y:row}, {x:m.chair.x,y:row}, m.chair], () => seat(m));
        continue;
      }
      if (m.place === 'aisle') {
        m.delay = 0;
        actor.setPath([m.aisle[1], m.chair], () => seat(m));
        continue;
      }
      const path = route(actor, m.gate, clear) ?? route(actor, m.gate);
      if (!path) { seat(m); continue; }
      const distance = path.length + Math.hypot(actor.tileX - actor.x, actor.tileY - actor.y);
      const entry = Math.max(nextGate.get(side) || 0, distance / PROCESSION);
      m.delay = entry - distance / PROCESSION;
      nextGate.set(side, entry + .42);
      actor.speed = PROCESSION;
      actor.setPath([{ x: actor.tileX, y: actor.tileY }, ...path], () => arrive(m));
    }
  }
  function leaveBench(m) {
    const { actor, gate } = m;
    actor.stop();
    actor.activity = null;
    m.rest = 1;
    m.stop = 0;
    if((m.destination=court.gathered?'courtroom':justiceZone(m.def.justiceId,minute))&&m.destination!=='courtroom'){
      m.place='chambers';
      m.delay=0;
      return;
    }
    // A new off-hours walk can start while the court is still in recess.
    // Re-enter through the aisle instead of crossing solid furniture.
    if (m.place === 'chambers') Object.assign(actor, m.chair);
    if (reducedMotion || m.place === 'floor') {
      if (reducedMotion) Object.assign(actor, m.home);
      actor.speed = WALK;
      m.place = 'floor';
      m.delay = 0;
      return;
    }
    const fromSeat = m.place === 'seat';
    m.place = 'aisle';
    m.delay = fromSeat ? Math.min(m.def.seat, 8 - m.def.seat) * .16 : 0;
    actor.speed = PROCESSION;
    actor.setPath([...m.aisle.slice().reverse(), gate], () => {
      m.place = 'floor';
      actor.setPath(route(actor, m.home), () => { actor.speed = WALK; });
    });
  }
  function change(mode, gathered=false) {
    court.gathered=gathered;
    wanted = mode;
    court.held = null;
    if (mode === 'recess') {
      court.phase = 'recess';
      members.forEach(leaveBench);
    } else {
      if (court.phase === 'recess') returnToBench();
      court.phase = mode === 'session' && members.every(m => m.place === 'seat') ? 'session' : 'returning';
    }
  }
  function update(dt, currentMinute, player, talking) {
    minute=currentMinute;
    const scheduled = courtPeriod(minute);
    if (scheduled !== period || courtRotation(minute)!==rotation) {
      const speaker = talking && court.held;
      period = scheduled;
      rotation=courtRotation(minute);
      change(period);
      if (speaker && court.canTalk(speaker)) court.hold(speaker,speaker.actor.speechLeft);
    }
    if (court.held && !player.walking && !talking) court.held = null;
    const occupied = (x,y) => (x === player.tileX && y === player.tileY)
      || zone.npcs.some(n => n.x === x && n.y === y)
      || members.some(({actor,place}) => place !== 'chambers' && ((actor.tileX === x && actor.tileY === y)
        || actor.path.some(p => p.x === x && p.y === y)));
    for (const m of members) {
      const { actor } = m;
      m.def.icon = court.canTalk(m) && court.held !== m ? 'dot' : null;
      actor.speechLeft = m === court.held && talking ? Math.max(0, actor.speechLeft - dt) : 0;
      actor.waiting = m.delay > 0;
      if (actor.waiting) { m.delay -= dt; continue; }
      if(m.place==='chambers' && wanted!=='recess')m.place='aisle';
      actor.update(dt);
      if (reducedMotion || !court.canTalk(m) || actor.walking || m === court.held) continue;
      m.rest -= dt;
      if (m.rest > 0) continue;
      const stops = m.def.circuit;
      m.stop = (m.stop + 1) % stops.length;
      const path = route(actor, at(stops[m.stop]), (x,y) => walkable(x,y) && !occupied(x,y));
      m.rest = 1.6 + (m.stop + m.def.seat) % 5 * .43;
      if (path?.length) { actor.speed = WALK; actor.setPath(path); }
    }
    if (wanted === 'session' && court.phase === 'returning' && members.every(m => m.place === 'seat')) {
      court.phase = 'session';
    }
  }
  if (period === 'session') {
    members.forEach(seat);
    court.phase = 'session';
  } else if (period === 'returning') change(period);
  else for(const m of members)if((m.destination=justiceZone(m.def.justiceId,minute))&&m.destination!=='courtroom')leaveBench(m);
  return court;
}
