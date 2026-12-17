import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState } from '../js/state.js';
import { createCharacter, setZone } from '../js/economy.js';
import { ZONES } from '../js/world/zones.js';
import { entrance } from '../js/ui/route.js';
import { hallwayForHome, instanceOk } from '../js/online/protocol.js';
import { tutorialProgress, tutorialStep } from '../js/ui/tutorial.js';

function attorney(id) {
  const player = freshState();
  createCharacter(player, {name: id}, {uuid: () => id});
  return player;
}

function memory() {
  const values = new Map();
  return { getItem: key => values.get(key), setItem: (key,value) => values.set(key,value) };
}

test('regular apartments and overflow suites both exit to a legal Tudor lift', () => {
  assert.equal(hallwayForHome(10), 5);
  for (const unit of [1, 2, 10, 101, 110]) {
    assert(instanceOk('apartment', unit));
    assert(instanceOk('hallway', hallwayForHome(unit)));
    const player = attorney('unit-' + unit);
    assert.throws(() => setZone(player, 'lobby', { enforceTravel: true }));
    for (const room of ['hallway', 'lobby', 'street']) setZone(player, room, { enforceTravel: true });
    assert.equal(player.zone, 'street');
  }
});

test('the arrows use real exits and the Tudor lift, followed by normal routes to both events', () => {
  const player = attorney('first');
  const move = zone => setZone(player, zone, {enforceTravel:true});
  for (const next of ['hallway','lobby','street']) {
    const room = ZONES[player.zone];
    const {route} = tutorialStep(room, true);
    assert.equal(route.next, next);
    if (next === 'lobby') {
      assert.equal(route.lift, true);
      assert.equal(route.target, room.props.find(prop => prop.interact?.action === 'elevator'));
    } else assert.equal(route.target, room.portals.find(door => door.to === next));
    move(route.next);
  }
  assert.match(tutorialStep(ZONES.street,true).hint, /Who’s in/);
  assert.match(tutorialStep(ZONES.street,false).hint, /Travel/);
  for (const [goal, via] of [['judges_chambers','district_court'], ['conference_room','office']]) {
    for (const next of [via, goal]) {
      const route = entrance(ZONES[player.zone], goal);
      assert.equal(route.next,next);
      if(next==='conference_room'){
        assert.equal(route.lift,true);
        assert.equal(route.target.interact.action,'firm_lift');
      }else assert.equal(route.target.to,next);
      move(route.next);
    }
    move('street');
  }
});

test('three attorneys can skip, reload and replay independently without editing their saves', () => {
  const storage = memory();
  const players = ['A','B','C'].map(attorney);
  const original = structuredClone(players);
  const [one,two,three] = players.map(player => {
    const progress = tutorialProgress(storage);
    assert.ok(progress.begin(player));
    return progress;
  });
  one.finish();
  assert.equal(tutorialProgress(storage).begin(players[0]), false);
  assert.ok(two.active && three.active);
  assert.ok(one.begin(players[0], true));
  assert.deepEqual(players, original);
  setZone(players[1], 'hallway', {enforceTravel:true});
  assert.ok(tutorialProgress(storage).begin(players[1]));
  const returning = tutorialProgress(memory());
  assert.equal(returning.begin(players[1]), false);
  assert.ok(returning.begin(players[1], true));
});

test('a private window can play or dismiss the tutorial with storage unavailable', () => {
  const unavailable = () => { throw Error('blocked'); };
  const guide = tutorialProgress({ getItem:unavailable, setItem:unavailable });
  const player = attorney('solo');
  assert.ok(guide.begin(player));
  guide.finish();
  assert.equal(guide.begin(player), false);
  assert.ok(guide.begin(attorney('new attorney')));
});
