import test from 'node:test';
import assert from 'node:assert/strict';
import { CAFE_MENU, DINING_SEATS, DINING_TABLES, KITCHEN_PASS, diningAction, diningStage, waiterAt } from '../js/steakhouse.js';
import { createRoom, onConnect, onMessage, onLeave, snapshotFor } from '../server/room-logic.mjs';
import { walkable } from '../server/movement.mjs';
import { applyRoomMessage, newRoom } from '../js/online/room.js';

test('a seated diner sees the robot take the order and deliver one plated meal at the chosen table', () => {
  for (const booth of DINING_TABLES) {
    const seated = diningAction([], 'solo', booth.id, 'sit', 1000);
    assert.equal(diningStage(seated, 1000), 'seated');
    assert.deepEqual(waiterAt([seated], 1000), { ...KITCHEN_PASS, carryingMeal: false });
    assert.deepEqual(waiterAt([seated], 2600), { ...booth.service, carryingMeal: false });
    assert.equal(diningStage(seated, 2600), 'menu');
    const order = diningAction([seated], 'solo', booth.id, 'order', 2600);
    assert.equal(diningStage(order, 2600), 'ordered');
    assert.throws(() => diningAction([order], 'solo', booth.id, 'eat', 2601));
    assert.throws(() => diningAction([order], 'solo', booth.id, 'order', 2601));
    for (let t = order.delivery; t < order.delivery + 3800; t += 100) {
      const position = waiterAt([order], t);
      assert.ok(walkable('steakhouse', Math.round(position.x), Math.round(position.y)), 'service aisle');
    }
    assert.equal(waiterAt([order], order.delivery + 900).carryingMeal, true);
    assert.deepEqual(waiterAt([order], order.delivery + 1600), { ...booth.service, carryingMeal: false });
    assert.equal(diningStage(order, order.delivery + 1600), 'served');
    const finished = diningAction([order], 'solo', booth.id, 'eat', order.delivery + 1800);
    assert.equal(diningStage(finished, order.delivery + 1800), 'finished');
    assert.equal(diningAction([finished], 'solo', booth.id, 'leave', order.delivery + 2000), null);
  }
});

test('room service reserves a booth atomically, queues two diners, and releases reservations on disconnect or departure', () => {
  const room = createRoom();
  const send = (cid, t, payload, now) => onMessage(room, cid, { v: 1, seq: 1, t, ...payload }, now);
  const dine = (cid, table, action, now) => send(cid, 'dining', { table, action }, now);
  const join = (cid, x) => {
    onConnect(room, { cid, pid: cid, name: cid }, 1000);
    send(cid, 'join', { zone: 'steakhouse', x, y: 6 }, 1001);
  };
  join('alice', 3); join('bob', 3);
  dine('alice', 1, 'sit', 1002);
  assert.match(dine('bob', 1, 'sit', 1003).unicast[0].msg.detail, /occupied/);
  send('bob', 'zone', { zone: 'steakhouse', x: 9, y: 6 }, 1004);
  const fx = dine('bob', 2, 'sit', 1005);
  const client = newRoom();
  applyRoomMessage(client, snapshotFor(room, 'alice', 1006));
  assert.equal(client.dining.length, 2);
  assert.equal(client.players.bob.activity, 'sitting');
  const [alice, bob] = fx.broadcast[0].msg.visits;
  assert.ok(bob.greeting > alice.greeting);
  send('alice', 'dining', {table:1, action:'order', meal:'tart'}, 2900);
  applyRoomMessage(client, snapshotFor(room, 'alice', 3000));
  assert.equal(client.dining.find(d => d.pid === 'alice').meal, 'tart');
  dine('bob', 2, 'order', bob.greeting + 1600);
  const a = room.conns.get('alice').dinner, b = room.conns.get('bob').dinner;
  assert.ok(b.delivery >= a.delivery + 3800);
  assert.equal(room.conns.get('bob').activity, 'sitting');
  assert.equal(diningStage(a, a.delivery + 1600), 'served');
  const left = onLeave(room, 'alice', 'closed', a.delivery + 2000);
  assert.deepEqual(left.broadcast.find((entry) => entry.msg.t === 'dining').msg.visits.map((v) => v.pid), ['bob']);
  const depart = send('bob', 'zone', { zone: 'street', x: 38, y: 6 }, b.delivery - 1);
  assert.deepEqual(depart.broadcast.find((entry) => entry.msg.t === 'dining').msg.visits, []);
  assert.equal(room.conns.get('bob').dinner, null);
  send('bob', 'zone', { zone: 'steakhouse', x: 3, y: 6 }, b.delivery);
  dine('bob', 1, 'sit', b.delivery + 1);
  assert.equal(room.conns.get('bob').dinner.table, 1);
});

test('four booths seat four diners at once and every service tile is beside its table', () => {
  assert.equal(DINING_TABLES.length, 4);
  assert.deepEqual(DINING_TABLES.map((booth) => booth.id), [1, 2, 3, 4]);
  let visits = [];
  for (const booth of DINING_TABLES) {
    visits = [...visits, diningAction(visits, `pid${booth.id}`, booth.id, 'sit', 0)];
    assert.equal(Math.abs(booth.service.x - booth.table.x) + Math.abs(booth.service.y - booth.table.y), 1, `service ${booth.id}`);
    assert.equal(booth.seat.y, booth.table.y + 1, `the banquette is on the near side of table ${booth.id}`);
  }
  assert.equal(visits.length, 4);
  assert.throws(() => diningAction(visits, 'pid5', 3, 'sit', 0), /occupied/);
});

test('Mothership Cafe serves each selected dish and refuses unknown orders', () => {
  assert.deepEqual(CAFE_MENU.map(item => item.id), ['bowl', 'tacos', 'tart', 'juice']);
  const seat = diningAction([], 'solo', 1, 'sit', 0);
  assert.throws(() => diningAction([seat],'solo',1,'order',2000,'unknown'), /menu/);
  for (const dish of CAFE_MENU) {
    const order = diningAction([seat], 'solo', 1, 'order', 2000, dish.id);
    assert.equal(order.meal, dish.id);
    assert.equal(diningAction([order],'solo',1,'eat',order.delivery+1600).finished, true);
  }
});

import { applyAction } from '../js/actions.js';
import { freshState, normalizeSave, playerMaxEthics } from '../js/state.js';
import { MINUTE_MS } from '../js/day.js';
import { ZONES } from '../js/world/zones.js';
test('both places at each café table are separately bookable',()=>{
  assert.equal(ZONES.steakhouse.props.filter(p=>p.type==='grillseat').length,8);
  assert.equal(ZONES.steakhouse.props.filter(p=>p.type==='grilltable').length,4);
  const visits=[];
  for(const s of DINING_SEATS){
    assert.ok(walkable('steakhouse',s.seat.x,s.seat.y));
    visits.push(diningAction(visits,'p'+s.id,s.id,'sit',0));
  }
  assert.equal(new Set(visits.map(v=>v.table)).size,8);
});
test('one hour of game time between meals, full juice, no duplicate or overdraft',()=>{
  let p={...freshState(),zone:'steakhouse',gold:99,ethics:10};
  const eat=(meal,delivery)=>applyAction(p,{type:'cafe_eat',delivery,visit:{meal,delivery}},{now:delivery+1600}).result;
  assert.deepEqual(eat('bowl',1),{healed:30,cost:0});
  p=normalizeSave(p);
  p.clock.minute+=59;
  assert.throws(()=>eat('juice',2),/1 game minute/);
  p.clock.minute++;
  assert.throws(()=>eat('bowl',1),/fresh plate/);
  assert.throws(()=>eat('juice',2),/100 gold/);
  assert.equal(p.gold,99);
  p.gold=100;
  assert.equal(eat('juice',3).cost,100);
  assert.equal(p.gold,0);
  assert.equal(p.ethics,playerMaxEthics(p));
});
test('online café trusts the server plate and firm sol only',()=>{
  const p={...freshState(),zone:'steakhouse',gold:300,ethics:10};
  const world={epoch:1000,firstDay:3,age:0,dinner:{delivery:4000,meal:'tart'}};
  const eat=now=>applyAction(p,{type:'cafe_eat',visit:{meal:'juice',delivery:4000},delivery:world.dinner.delivery},{now,world,online:true});
  assert.throws(()=>eat(5599),/fresh plate/);
  eat(5600);assert.equal(p.ethics,40);assert.equal(p.gold,300);
  world.dinner={delivery:5900,meal:'juice'};
  assert.throws(()=>eat(5600+60*MINUTE_MS-1),/1 game minute/);
  eat(5600+60*MINUTE_MS);assert.equal(p.gold,200);
});
