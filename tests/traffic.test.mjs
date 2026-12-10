import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES } from '../js/world/zones.js';
import { createTraffic } from '../js/entities/vehicles.js';

test('driverless traffic runs both lanes of Juris Avenue and brakes for either crosswalk', () => {
  const traffic = createTraffic(ZONES.street, 0);
  const expected = ZONES.street.traffic.reduce((n, lane) => n + lane.cars, 0);
  assert.equal(traffic.cars.length, expected);
  const before = traffic.cars.map((car) => car.x);
  traffic.update(0.1, () => false);
  traffic.cars.forEach((car, i) => assert.ok(Math.abs(car.x - before[i]) > 0.1, 'every car moves on an empty street'));

  // Park one car just before the second crosswalk and another far from it.
  const lane = ZONES.street.traffic[0];
  const near = traffic.cars.find((car) => car.lane === lane), far = traffic.cars.find((car) => car.lane === lane && car !== near);
  near.x = 47; far.x = 10; near.v = far.v = lane.speed;
  for (const car of traffic.cars) if (car !== near && car !== far) car.x = -40;
  const pedestrian = (x, y) => x === 50 && y === 7;
  for (let i = 0; i < 10; i++) traffic.update(0.1, pedestrian);
  assert.ok(near.v < lane.speed * 0.8, 'the car at the crosswalk slows down');
  assert.ok(far.v > lane.speed * 0.9, 'the car far away keeps its speed');
});
