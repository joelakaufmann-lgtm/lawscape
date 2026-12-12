import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES } from '../js/world/zones.js';
import { createArrival, createTraffic } from '../js/entities/vehicles.js';
import { roadDrop } from '../js/world/avenue-road.js';
import { walkable } from '../server/movement.mjs';

test('the same cab travels both underground connections and returns for a second circuit', () => {
  const zone = ZONES.street, traffic = createTraffic(zone, 0);
  assert.equal(traffic.cars.length, zone.traffic.count);
  const cab = traffic.cars.find(car => car.model.kind === 'cab');
  let laps = 0, eastBends = 0, westBends = 0;
  let minDirection = 1, maxDirection = -1;
  for (let n = 0; n < 2400; n++) {
    const { distance, x, y, dx } = cab;
    traffic.update(0.05);
    assert.ok(Math.hypot(cab.x-x, cab.y-y) < 0.18, 'no edge teleport');
    assert.ok(['a','c'].includes(zone.tile(Math.round(cab.x), Math.round(cab.y))));
    if (cab.distance < distance) laps++;
    if (dx >= 0 && cab.dx < 0) eastBends++;
    if (dx < 0 && cab.dx >= 0) westBends++;
    minDirection = Math.min(minDirection, cab.dx); maxDirection = Math.max(maxDirection, cab.dx);
  }
  assert.ok(laps >= 2 && eastBends >= 2 && westBends >= 2);
  assert.ok(minDirection < -0.99 && maxDirection > 0.99);
});

test('cars descend at both ends and stay out of sight during underground travel', () => {
  const { road } = ZONES.street.traffic;
  const traffic = createTraffic({ ...ZONES.street, traffic: { ...ZONES.street.traffic, count: 1 } });
  const car = traffic.cars[0];
  for (const [gate, side] of [[road.westGate, 1], [road.eastGate, -1]]) {
    assert.equal(roadDrop(road, gate + side * road.ramp), 0);
    assert.equal(roadDrop(road, gate + side * road.ramp / 2), road.depth / 2);
    assert.ok(roadDrop(road, gate) > 0);
  }
  const hidden = [0,0];
  for (let i = 0; i < 1100; i++) {
    traffic.update(0.05);
    if (traffic.drawables().length === 0) {
      assert.equal(roadDrop(road, car.x), road.depth);
      hidden[car.x < road.westGate ? 0 : 1] += 0.05;
    } else {
      assert.equal(car.dy, 0, 'no U-turn is visible');
    }
  }
  assert.ok(hidden.every(seconds => seconds >= 3));
});

test('vans stop to unload, couriers reach real doors and traffic keeps its clearance', () => {
  const zone = ZONES.street, { road } = zone.traffic;
  const traffic = createTraffic(zone);
  const delivered = new Set();
  for (let i = 0; i < 1600; i++) {
    const previous = [...traffic.deliveries];
    traffic.update(0.05);
    for (const [index, car] of traffic.cars.entries()) {
      const front = traffic.cars[(index+1) % traffic.cars.length];
      const gap = (front.distance-car.distance+road.length) % road.length;
      assert.ok(gap - (front.model.length+car.model.length)/2 >= 0.99);
    }
    for (const delivery of traffic.deliveries) {
      const { bot } = delivery;
      if (!previous.includes(delivery)) {
        const van = traffic.cars.find(car => car.model.kind === 'van' && car.dwell && Math.abs(car.x-bot.x) < 1);
        assert.ok(van && van.v === 0 && van.dx === 1);
      }
      if (bot.tileY <= 7) assert.ok(walkable('street', bot.tileX, bot.tileY));
    }
    for (const { bot, done } of previous) if (done) {
      assert.ok(!traffic.deliveries.some(d => d.bot === bot));
      const door = zone.portals.find(p => bot.x === p.x && bot.y === p.y);
      assert.ok(door);
      delivered.add(door.to);
    }
  }
  assert.deepEqual(delivered, new Set(['office','lobby','steakhouse','law_library','depot','district_court']));
});

test('a new attorney rides out of the tunnel, steps out at rest and walks to the office', () => {
  const zone = ZONES.street;
  const look = { suit: '#674238' };
  const { passenger, traffic, update } = createArrival(zone, look);
  const [cab] = traffic.cars;
  assert.equal(cab.model.kind, 'cab');
  assert.equal(traffic.drawables().length, 0);
  assert.equal(passenger.look, look);
  let stop, done;
  for (let i=0; i<120 && !done; i++) {
    done = update(0.05);
    if (passenger.activity === 'riding') {
      assert.equal(passenger.x, cab.x);
    } else if (!stop) {
      assert.equal(cab.v, 0);
      assert.ok(cab.dwell > 0);
      stop = cab.x;
    }
  }
  const office = zone.portals.find(p => p.to === 'office');
  assert.ok(done && stop && cab.x > stop, 'the cab has pulled away');
  assert.deepEqual([passenger.x,passenger.y], [office.x,office.y]);
  assert.equal(passenger.walking, false);
});

test('cars stop for each occupied crossing from both directions, queue and resume', () => {
  const zone = ZONES.street;
  for (const crossing of zone.crossings) {
    const traffic = createTraffic(zone, 0);
    const occupied = (x,y) => x === crossing.x0 && y === crossing.y1+1;
    for (let i=0; i<1600; i++) traffic.update(0.05, occupied);
    const cars = traffic.cars;
    assert.ok(cars.every(car => car.v === 0));
    assert.ok(cars.some(car => car.dx > 0 && Math.abs(car.x + car.model.length/2 - (crossing.x0-0.75)) < 0.03));
    assert.ok(cars.some(car => car.dx < 0 && Math.abs(car.x - car.model.length/2 - (crossing.x1+0.75)) < 0.03));
    for (let i=0;i<cars.length;i++) {
      const back = cars[i], front = cars[(i+1)%cars.length], span = zone.traffic.road.length;
      const clearance = (front.distance-back.distance+span)%span - (front.model.length+back.model.length)/2;
      assert.ok(clearance > 0.99, 'safe gap even across the join');
    }
    const positions = cars.map(car=>car.distance);
    for (let i=0; i<80; i++) traffic.update(0.05);
    assert.ok(cars.every((car,i)=>car.distance!==positions[i]));
  }
});
