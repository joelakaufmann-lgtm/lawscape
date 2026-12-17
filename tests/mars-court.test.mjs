import test from 'node:test';
import assert from 'node:assert/strict';
import { BENCH_GREETINGS, US_BENCH } from '../js/data/court.js';
import { practiceReply } from '../js/data/justice-practice.js';
import { officialOpinion, spokenJusticeReply } from '../js/data/justice-sources.js';
import { courtPeriod, justiceZone, visitingRobots, visitorStops, chamberVisitors, DISTRICT_VISITORS } from '../js/data/mars-court.js';
import { canVisitJustice } from '../server/justice-quota.mjs';
import { MINUTE_MS } from '../js/day.js';
import { frameInterior } from '../js/engine/habitat.js';
import { gridToScreen } from '../js/engine/iso.js';
import { adjacentTile, findPath } from '../js/engine/pathfind.js';
import { createCourt } from '../js/world/court.js';
import { ZONES } from '../js/world/zones.js';
import { walkable } from '../server/movement.mjs';

const floor = (x, y) => walkable('courtroom', x, y);
const courtAt = (minute, reduced) => createCourt(ZONES.courtroom, floor, minute, reduced);
const player = { tileX: 12, tileY: 19, walking: false };
const position = m => [m.actor.x, m.actor.y];
function tick(court, seconds, minute, talking = false) {
  for (let i = 0; i < seconds * 60; i++) court.update(1 / 60, minute, player, talking);
}
function checkSeats(court) {
  assert.equal(court.members.length, 9);
  for (const [seat, m] of court.members.entries()) {
    assert.equal(m.place, 'seat', m.def.name);
    assert.equal(m.actor.activity, 'sitting');
    assert.deepEqual(position(m), [court.bench.x + seat, m.chair.y]);
    assert.ok(!m.actor.walking && !m.def.visible() && !court.canTalk(m));
  }
}

test('the court clock calls the bench ten game minutes before each one-hour sitting', () => {
  for (const start of [540, 660, 780, 900]) {
    assert.equal(courtPeriod(start - 11), 'recess');
    assert.equal(courtPeriod(start - 10), 'returning');
    assert.equal(courtPeriod(start - 1), 'returning');
    assert.equal(courtPeriod(start), 'session');
    assert.equal(courtPeriod(start + 59), 'session');
    assert.equal(courtPeriod(start + 60), 'recess');
  }
  assert.equal(courtPeriod(1500), 'recess');
});

test('each walking justice keeps the profile, greeting and assigned seat of the same U.S. robot', () => {
  const court = courtAt(630);
  const actors = court.members.map(m => m.actor);
  for (const [i, { name, surname, role, look }] of US_BENCH.entries()) {
    const { def, actor } = court.members[i];
    assert.equal(def.seat, i);
    assert.equal(def.fullName, name);
    assert.equal(def.role, role);
    assert.equal(def.name, (i === 4 ? 'Chief Justice ' : 'Justice ') + surname);
    assert.equal(def.greeting, BENCH_GREETINGS[surname]);
    assert.equal(actor.look, look);
  }
  tick(court, 3, 630);
  court.call('session');
  tick(court, 6, 630);
  checkSeats(court);
  for (const [i, m] of court.members.entries()) {
    assert.equal(m.actor, actors[i]);
    assert.equal(m.actor.look.robotJustice, US_BENCH[i].surname);
  }
});

test('the speaker lights for each line and stops on timeout, dismissal or the court call', () => {
  const court = courtAt(630);
  const chief = court.members[4];
  court.hold(chief, 2);
  tick(court, .25, 630, true);
  assert.ok(chief.actor.speechLeft > 0 && chief.actor.speechLeft < 2);
  tick(court, 2, 630, true);
  assert.equal(chief.actor.speechLeft, 0);
  assert.equal(court.held, chief);
  court.hold(chief, 2);
  tick(court, .1, 630);
  assert.equal(chief.actor.speechLeft, 0);
  court.hold(chief, 2);
  tick(court, .1, 650, true);
  assert.equal(chief.actor.speechLeft, 0);
  assert.equal(court.held, null);
});

test('each justice takes walkable paths during recess and waits for an approaching player', () => {
  const court = courtAt(630);
  const moved = new Set();
  for (let i = 0; i < 600; i++) {
    court.update(1 / 60, 630, player, false);
    for (const m of court.members) {
      if (m.place === 'chambers') {
        assert.ok(!court.canTalk(m) && !m.def.visible());
        continue;
      }
      assert.ok(court.canTalk(m) && m.def.visible());
      assert.ok(floor(m.actor.tileX, m.actor.tileY), m.def.name);
      if (m.actor.walking) moved.add(m.def.id);
    }
  }
  assert.equal(moved.size, 4);
  const justice = court.members.find(m => m.actor.walking);
  court.hold(justice);
  const expected = [justice.actor.tileX, justice.actor.tileY];
  for (let i = 0; i < 180; i++) court.update(1 / 60, 630, { ...player, walking: true }, false);
  tick(court, 5, 630, true);
  assert.deepEqual(position(justice), expected);
  assert.equal(justice.def.icon, null);
  tick(court, 3, 630);
  assert.equal(court.held, null);
  assert.notDeepEqual(position(justice), expected);
});

test('a call ends conversations, routes both aisles, seats the bench and releases it at recess', () => {
  const court = courtAt(529);
  tick(court, 2, 529);
  court.hold(court.members[1]);
  const aisle = new Set();
  for (let i = 0; i < 10 * MINUTE_MS / 1000 * 60; i++) {
    court.update(1 / 60, 530, player, true);
    for (const m of court.members) {
      assert.ok(!court.canTalk(m));
      if (m.place === 'aisle') aisle.add(m.def.id);
      if (m.place === 'floor') assert.ok(floor(m.actor.tileX, m.actor.tileY));
    }
  }
  assert.equal(court.held, null);
  assert.equal(aisle.size, 9);
  assert.equal(court.phase, 'returning');
  checkSeats(court);
  tick(court, 1, 540);
  assert.equal(court.phase, 'session');
  checkSeats(court);
  tick(court, 6, 600);
  assert.equal(court.phase, 'recess');
  assert.equal(court.members.filter(m => court.canTalk(m) && m.actor.activity === null).length, 4);
  assert.equal(court.members.filter(m=>m.place==='chambers').length, 5);
});

test('entering during session, calling the robots back mid-exit and changing the schedule', () => {
  const court = courtAt(570);
  checkSeats(court);
  court.call('recess');
  tick(court, 1, 570);
  assert.ok(court.members.some(m => m.place === 'aisle'));
  court.call('session');
  assert.equal(court.phase, 'returning');
  tick(court, 6, 570);
  assert.equal(court.phase, 'session');
  checkSeats(court);
  tick(court, 1, 600);
  assert.equal(court.phase, 'recess');
});

test('each side of the procession leaves room for robots waiting at the aisle', () => {
  for (const minute of [360,630,750]) for (const elapsed of [0, 3, 7, 12, 18, 23]) {
    const court = courtAt(minute);
    tick(court, elapsed, minute);
    court.call('session');
    for (let frame = 0; frame < 360 && court.phase !== 'session'; frame++) {
      court.update(1 / 60, minute, player, false);
      for (const [i, a] of court.members.entries()) {
        for (const b of court.members.slice(i + 1)) {
          const distance = Math.hypot(a.actor.x - b.actor.x, a.actor.y - b.actor.y);
          assert.ok(distance > .5, a.def.name + ' passes ' + b.def.name);
        }
      }
    }
    checkSeats(court);
  }
});

test('reduced motion keeps each recess conversation available and skips the walk', () => {
  const court = courtAt(630, true);
  tick(court, 10, 630);
  assert.equal(court.members.filter(m => court.canTalk(m) && !m.actor.walking).length, 4);
  court.hold(court.members[0], 2);
  assert.equal(court.members[0].actor.speechLeft, 0);
  court.call('session');
  checkSeats(court);
  assert.equal(court.phase, 'session');
  court.call('recess');
  assert.equal(court.members.filter(m => court.canTalk(m) && !m.actor.walking).length, 4);
});

test('the recess rotation visits all nine justices without duplicates', () => {
  const visitors = new Set(), out = new Set(), zones = new Set();
  for (const minute of [360,600,720,840,960,1020]) {
    const court = courtAt(minute);
    const lounge = chamberVisitors(minute);
    const visitorsOut=visitorStops.flatMap(zone=>visitingRobots(zone,minute));
    assert.equal(visitorsOut.length,2);
    for(const bot of visitorsOut) {
      out.add(bot.justiceId);
      zones.add(justiceZone(bot.justiceId,minute));
    }
    assert.equal(lounge.length, 3);
    const floor = court.members.filter(m=>court.canTalk(m)).map(m=>m.def);
    assert.equal(new Set([...visitorsOut,...lounge,...floor].map(j=>j.justiceId)).size,9);
    for(const bot of [...lounge,...visitorsOut]){
      const zone=justiceZone(bot.justiceId,minute), {w,h}=ZONES[zone];
      assert.ok(bot.wander && bot.route.length>1);
      for(const [i,[x,y]] of bot.route.entries()){
        const [tx,ty]=bot.route[(i+1)%bot.route.length];
        assert.ok(walkable(zone,x,y));
        assert.ok(findPath((a,b)=>walkable(zone,a,b),w,h,x,y,tx,ty)?.length,bot.name+' · '+zone);
      }
    }
    for (const j of lounge) {
      assert.ok(walkable('supreme_chambers', j.x, j.y));
      assert.equal(justiceZone(j.justiceId,minute), 'supreme_chambers');
      visitors.add(j.justiceId);
    }
    for (const m of court.members) {
      const inChambers = justiceZone(m.def.justiceId,minute)!=='courtroom';
      assert.equal(court.canTalk(m), !inChambers);
      assert.equal(m.def.visible(), !inChambers);
    }
  }
  assert.equal(visitors.size,9);
  assert.equal(out.size,9);
  assert.deepEqual(zones,new Set(visitorStops));
  for (const minute of [530,540,650,779,900]) assert.deepEqual(chamberVisitors(minute), []);
});

test('the last recess releases a departing speaker but keeps a conversation on the floor',()=>{
  for(const stays of [true,false]){
    const boundary=stays?1080:1020;
    const court=courtAt(boundary-1);
    const speaker=court.members.find(m=>court.canTalk(m) && (justiceZone(m.def.justiceId,boundary)==='courtroom')===stays);
    assert.ok(speaker);
    court.hold(speaker);
    tick(court,3,boundary,true);
    assert.equal(court.phase,'recess');
    assert.equal(court.canTalk(speaker),stays);
    assert.equal(court.held,stays?speaker:null);
  }
});

test('all 14 robots have three guided conversations tied to individual opinion pages',()=>{
  for(const {justiceId} of [...US_BENCH,...DISTRICT_VISITORS]){
    const replies=[0,1,2].map(index=>practiceReply(justiceId,index));
    assert.equal(new Set(replies.map(r=>r.question)).size,3);
    for(const reply of replies){
      assert.ok(reply.practice && reply.text && reply.source?.quote && officialOpinion(reply.source.url),justiceId);
      assert.ok(spokenJusticeReply(reply).includes(reply.source.quote));
    }
  }
});

test('all five District guests are present all day and reachable from the entrance', () => {
  const { npcs, w, h, spawn } = ZONES.judges_chambers;
  assert.deepEqual(npcs.filter(n => n.justiceId).map(n => n.surname).sort(),
    ['Breyer','Ginsburg','Kennedy','Scalia','Stevens']);
  const free = (x, y) => walkable('judges_chambers', x, y) && !npcs.some(n => n.x === x && n.y === y);
  for (const j of DISTRICT_VISITORS) {
    assert.ok(walkable('judges_chambers', j.x, j.y), j.surname);
    assert.deepEqual(npcs.filter(n => n.x === j.x && n.y === j.y).map(n => n.justiceId), [j.justiceId]);
    const beside = (x, y) => x - j.x !== y - j.y && free(x, y);
    const tile = adjacentTile(beside, w, h, j.x, j.y, spawn.x, spawn.y);
    assert.ok(tile && findPath(free, w, h, spawn.x, spawn.y, tile.x, tile.y), j.surname);
    for (const minute of [360,530,540,960,1320]) assert.equal(justiceZone(j.justiceId,minute),'judges_chambers');
    assert.equal(j.look.robotJustice,j.surname);
  }
});

test('entering District chambers frames the attorney and all five visitors above the controls', () => {
  const zone = ZONES.judges_chambers;
  for (const [width, height, bottom] of [[320,568,95], [390,844,95], [568,320,52], [844,390,52], [1320,850,60]]) {
    const view = { zoom:1, cam:{}, focus:gridToScreen(zone.spawn.x,zone.spawn.y) };
    frameInterior(view, zone, width, height);
    for (const person of [zone.spawn, ...DISTRICT_VISITORS]) {
      const at = gridToScreen(person.x, person.y);
      const x = (at.x + view.cam.x) * view.viewScale, y = (at.y + view.cam.y) * view.viewScale;
      const label = (person.surname || 'Attorney') + ' at ' + width + '×' + height;
      assert.ok(x >= 16 && x <= width - 16, label);
      assert.ok(y - 82 * view.viewScale >= 120 && y <= height - bottom, label);
    }
  }
});

test('a requested recess brings nine walking robots to counsel, then restores the scheduled rotation', () => {
  for (const minute of [370,530,581,985]) {
    const court=courtAt(minute,false);
    court.gather();
    tick(court,12,minute);
    assert.equal(court.gathered,true);
    assert.equal(court.members.filter(court.canTalk).length,9);
    court.call('session');
    tick(court,16,minute);
    checkSeats(court);
    court.gather();
    tick(court,14,minute);
    assert.equal(court.members.filter(court.canTalk).length,9);
    tick(court,14,minute<540?540:minute<600?600:1020);
    assert.equal(court.gathered,false);
    if(minute<540)checkSeats(court);
    else assert.equal(court.members.filter(court.canTalk).length,4);
  }
});

test('firm authorization follows local recess boundaries even when the player skips several rotations', () => {
  const world={epoch:1e8,firstDay:1,age:0};
  const at=minute=>world.epoch+Math.ceil((minute-360)*MINUTE_MS);
  for (const [start,last] of [[360,529],[531,539],[551,599],[645,649],[900,959],[975,1019]]) {
    const court=courtAt(start,true);
    court.gather();
    const conn={joined:true,zone:'courtroom',recessAt:at(start)};
    for (const minute of [last,last+1,last+360,1800]){
      tick(court,1,minute);
      const canAsk=m=>canVisitJustice(conn,world,at(minute),m.def.justiceId);
      const count=court.members.filter(canAsk).length;
      assert.equal(count,minute===last?9:courtPeriod(minute)==='recess'?4:0);
      assert.deepEqual(court.members.filter(canAsk),court.members.filter(court.canTalk));
      assert.equal(canVisitJustice(conn,world,at(minute),'scj-001'),false);
    }
  }
});
