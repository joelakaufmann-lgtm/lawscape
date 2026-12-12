// Driverless traffic shares one route, including the underground connections.
import { gridToScreen } from '../engine/iso.js';
import { shade } from '../engine/palette.js';
import { roadPose, roadDrop } from '../world/avenue-road.js';
import { clipToRamp } from '../world/tunnels.js';
import { Actor } from './actor.js';
import { drawCourier } from './robots.js';

const CAB = { kind: 'cab', color: '#e4ad39', length: 1.9 };
const FLEET = [
  CAB,
  { kind: 'pod', color: '#c9d9df', length: 1.7 },
  { kind: 'van', color: '#bf5641', length: 2.3, route: ['office', 'steakhouse', 'depot'] },
  { kind: 'pod', color: '#515e78', length: 1.7 },
  CAB,
  { kind: 'pod', color: '#517861', length: 1.7 },
  { kind: 'van', color: '#397b85', length: 2.3, route: ['lobby', 'law_library', 'district_court'] },
  { kind: 'pod', color: '#dcd2b7', length: 1.7 },
];
const DWELL = 1.5;

// Only the building-side lane unloads. Leave the ramp clear at the first stop.
function curbStop(zone, id) {
  const { road } = zone.traffic;
  const door = zone.portals.find(p => p.to === id);
  const x = Math.max(road.westGate + road.ramp + 1, door.x + 0.6);
  return { door, distance: x - road.west, exit: { x: x - 0.6, y: road.mid - 0.9 } };
}

export function createTraffic(zone, clock = 0, { firstDay = false } = {}) {
  if (!zone?.traffic) return null;
  const { road, count } = zone.traffic;
  const speed = firstDay ? 2.6 : zone.traffic.speed;
  const forward = (from, to) => (to - from + road.length) % road.length;
  const deliveries = [];
  const cars = Array.from({ length: firstDay ? 1 : count }, (_, i) => {
    const model = FLEET[i % FLEET.length];
    const distance = (clock / 1000 * speed + i * road.length / count) % road.length;
    const route = (firstDay ? ['office'] : model.route || []).map(id => curbStop(zone, id));
    const next = route.findIndex(stop => stop.distance > distance + 1);
    return { model, distance, v: speed, spin: i, route, next: Math.max(0, next),
      dwell: 0, ...roadPose(road, distance) };
  });
  const stopLines = zone.crossings.map(crossing => ({
    crossing, distances: [crossing.x0 - 0.75 - road.west,
      road.lane + road.tunnel + road.east - (crossing.x1 + 0.75)],
  }));

  function update(dt, someoneAt) {
    for (let i = deliveries.length - 1; i >= 0; i--) {
      const bot = deliveries[i];
      bot.update(dt);
      if (bot.done) deliveries.splice(i, 1);
    }
    const stops = [];
    for (const { crossing, distances } of stopLines) {
      let busy = false;
      for (let x = crossing.x0; x <= crossing.x1 && !busy; x++) {
        for (let y = crossing.y0 - 1; y <= crossing.y1 + 1; y++) if (someoneAt?.(x, y)) { busy = true; break; }
      }
      if (busy) stops.push(...distances);
    }
    // Take a snapshot so braking and spacing are independent of update order.
    const positions = cars.map(car => car.distance);
    for (const [i, car] of cars.entries()) {
      car.spin += dt * 5;
      if (car.dwell > 0) {
        car.dwell = Math.max(0, car.dwell - dt);
        continue;
      }
      const half = car.model.length / 2;
      let free = road.length;
      for (const stop of stops) {
        const nose = (car.distance + half) % road.length;
        free = Math.min(free, forward(nose, stop));
      }
      for (const [j, position] of positions.entries()) {
        if (j !== i) free = Math.min(free, Math.max(0, forward(car.distance, position) - half - cars[j].model.length / 2 - 1.0));
      }
      const stop = car.route[car.next];
      const toCurb = stop ? forward(car.distance, stop.distance) : Infinity;
      // Brake at three tiles per second squared for a planned stop.
      const target = Math.min(speed, free * 1.8, Math.sqrt(6 * toCurb));
      car.v += Math.max(-10 * dt, Math.min(4 * dt, target - car.v));
      if (car.v < 0.02 && free < 0.02) car.v = 0;
      const travel = Math.min(free, car.v * dt);
      if (toCurb <= travel + 1e-6) {
        car.distance = stop.distance;
        car.v = 0;
        car.dwell = DWELL;
        car.next = firstDay ? car.route.length : (car.next + 1) % car.route.length;
        if (car.model.kind === 'van') deliveries.push(courier(stop, car.model.color));
      } else {
        car.distance = (car.distance + travel) % road.length;
      }
      Object.assign(car, roadPose(road, car.distance));
    }
  }

  function drawables() {
    const visible = [];
    for (const car of cars) {
      const half = car.model.length / 2;
      if (car.x + half <= road.westGate || car.x - half >= road.eastGate) continue;
      visible.push({ depth: car.x + car.y + 0.6, draw: (ctx, t) => drawCar(ctx, car, t, road) });
    }
    return visible.concat(deliveries);
  }
  return { cars, deliveries, update, drawables };
}

// Stay on the clear strip of sidewalk between the curb and the doors.
function walkFromCurb(actor, { exit, door }) {
  actor.x = exit.x;
  actor.y = exit.y;
  actor.setPath([{ x: exit.x, y: 6 }, { x: door.x, y: 6 }, door]);
}

// This opening shot uses a separate actor. A reload or a reconnect can only
// restore the attorney inside the office, never in a traffic lane.
export function createArrival(zone, look) {
  const traffic = createTraffic(zone, 0, { firstDay: true });
  const cab = traffic.cars[0];
  const passenger = new Actor(cab.x, cab.y, look, { speed: 2.7 });
  passenger.activity = 'riding';
  let atDoor = 0;
  function update(dt) {
    traffic.update(dt);
    if (passenger.activity === 'riding') {
      passenger.x = cab.x;
      passenger.y = cab.y;
      if (cab.dwell && DWELL - cab.dwell >= 0.15) {
        passenger.activity = null;
        passenger.rise = 0;
        walkFromCurb(passenger, cab.route[0]);
      }
    } else if (passenger.rise < 1) {
      passenger.rise = Math.min(1, passenger.rise + dt * 4);
    } else {
      passenger.update(dt);
      if (!passenger.walking) atDoor += dt;
    }
    return atDoor >= 0.35;
  }
  return { passenger, traffic, update };
}

// These are passing visitors, never solid furniture or persistent NPCs.
function courier(stop, color) {
  const bot = new Actor(stop.exit.x, stop.exit.y, {}, { speed: 1.35 });
  walkFromCurb(bot, stop);
  return {
    bot, age: 0, sprite: true,
    get depth() { return bot.x + bot.y; },
    get done() { return !bot.walking; },
    update(dt) {
      this.age += dt;
      if (this.age >= 0.22) bot.update(dt);
    },
    draw(ctx, t, aspect) {
      const p = gridToScreen(bot.x, bot.y);
      ctx.globalAlpha = Math.min(1, this.age * 4, (bot.y - stop.door.y) * 2.5);
      drawCourier(ctx, p.x * aspect, p.y, t, color);
    },
  };
}

// Project the body between the two axle heights as it crosses a ramp.
function drawCar(ctx, car, t, road) {
  const { x, y, dx, dy, model } = car, half = model.length / 2;
  const lift = 5 + Math.sin(t * 3 + car.spin) * 0.6;
  const rear = roadDrop(road, x - half * dx), front = roadDrop(road, x + half * dx);
  ctx.save();
  if (rear || front) {
    clipToRamp(ctx, road, x < road.westGate + road.ramp + half);
    const daylight = Math.min(x - road.westGate, road.eastGate - x);
    ctx.globalAlpha = Math.min(1, (daylight + half) / (half + 0.25));
  }
  const at = (u, v, z) => {
    const p = gridToScreen(x + u * dx - v * dy, y + u * dy + v * dx);
    return [p.x, p.y - z + rear + (front - rear) * (u + half) / model.length];
  };
  function polygon(points, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.closePath(); ctx.fill();
  }
  function slab(back, front, width, low, high, color) {
    const corners = [[back, -width], [front, -width], [front, width], [back, width]];
    const foot = corners.map(([u,v]) => at(u,v,low)), roof = corners.map(([u,v]) => at(u,v,high));
    const faces = corners.map((_, i) => i).sort((a, b) =>
      foot[a][1] + foot[(a+1)%4][1] - foot[b][1] - foot[(b+1)%4][1]);
    for (const i of faces) {
      const next = (i+1)%4;
      polygon([foot[i],foot[next],roof[next],roof[i]], shade(color, i % 2 ? -0.22 : -0.12));
    }
    polygon(roof, shade(color, 0.08));
  }
  const foot = [[-half,-0.35],[half,-0.35],[half,0.35],[-half,0.35]];
  polygon(foot.map(([u,v]) => at(u,v,0)), 'rgba(19,26,36,0.45)');
  const hatch = Math.min(1, (DWELL-car.dwell)*4, car.dwell*4);
  // The curbside door lifts behind the roof before the passenger steps out.
  if (hatch) {
    const a = -half+0.08, b = a+0.68, top = lift + 22 + 14*hatch;
    polygon([at(a,-0.3,lift+9),at(b,-0.3,lift+9),at(b,-0.38,top),at(a,-0.38,top)],model.color);
    polygon([at(a+0.06,-0.37,top-10),at(b-0.06,-0.37,top-10),at(b-0.06,-0.37,top-2),at(a+0.06,-0.37,top-2)],'#294654');
  }
  slab(-half, half, 0.33, lift, lift+12, model.color);
  const side = dx - dy >= 0 ? 0.334 : -0.334;
  function panel(from, to, bottom, top, color) {
    polygon([at(from,side,bottom),at(to,side,bottom),at(to,side,top),at(from,side,top)],color);
  }
  panel(-half+0.04, half-0.04, lift+1, lift+4, '#27343b');
  panel(-half+0.22, half-0.22, lift+2, lift+3, '#97dbd9');
  if (model.kind === 'van') {
    slab(-half+0.06, half-0.55, 0.32, lift+12, lift+31, model.color);
    slab(half-0.55, half-0.07, 0.29, lift+12, lift+23, '#486472');
    slab(-half+0.09, half-0.58, 0.31, lift+31, lift+33, '#efdfc6');
    // A taped parcel on the cargo door matches the courier's load.
    panel(-half+0.09, half-0.59, lift+8, lift+10, '#ecd8bd');
    panel(-0.53, -0.05, lift+13, lift+27, '#f2be74');
    panel(-0.34, -0.23, lift+21, lift+27, '#95623e');
    panel(-0.48, -0.33, lift+15, lift+18, '#fff1cc');
  } else {
    slab(-half+0.2, half-0.34, 0.28, lift+12, lift+24, '#415965');
    slab(-half+0.27, half-0.41, 0.25, lift+24, lift+26, '#a6c4c6');
    const glass = side*0.85;
    for (const u of [-half+0.24, -0.04]) {
      polygon([at(u,glass,lift+14),at(u+0.43,glass,lift+14),at(u+0.43,glass,lift+23),at(u,glass,lift+23)],'#6d9ca9');
      polygon([at(u,glass,lift+14),at(u+0.12,glass,lift+14),at(u+0.29,glass,lift+23),at(u+0.17,glass,lift+23)],'#e1ffff5c');
    }
    if (model.kind === 'cab') {
      slab(-0.17, 0.15, 0.10, lift+26, lift+30, '#fff2b9');
      for (let i=0; i<12; i++) {
        const u = -half+0.10+i*(model.length-0.20)/12;
        panel(u, u+(model.length-0.20)/12, lift+5, lift+8, i%2 ? '#f4e8c7' : '#293439');
      }
    }
  }
  // Proximity scanner with a visible cyan emitter at the front of each car.
  const [sx,sy] = at(half-0.14,0,lift+(model.kind==='van' ? 24 : 13));
  ctx.fillStyle='#29444e';ctx.beginPath();ctx.ellipse(sx,sy,3.8,2.4,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#8ce9eb';ctx.beginPath();ctx.arc(sx+1.4*Math.sin(car.spin),sy-1.2,1,0,Math.PI*2);ctx.fill();
  // Lamps are fitted to the roof edges and remain readable at every heading.
  for (const v of [-0.25,0.25]) for (const nose of [true,false]) {
    const [lx,ly] = at(nose ? half-0.035 : -half+0.035,v,lift+12.5);
    const flash = car.dwell > 0 && Math.sin(t*12) > 0;
    ctx.fillStyle = flash ? '#ffac31' : nose ? '#fff3c2' : car.v < 1.6 ? '#ff6755' : '#bb463e';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = flash || rear || front ? 7 : 2;
    ctx.beginPath(); ctx.arc(lx,ly,flash ? 3 : nose ? 2.0 : 1.7,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
