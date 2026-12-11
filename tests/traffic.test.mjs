import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES } from '../js/world/zones.js';
import { createTraffic } from '../js/entities/vehicles.js';

test('the same cab makes both turns on asphalt and returns for a second circuit', () => {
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
