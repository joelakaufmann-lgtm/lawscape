// Driverless pods, cabs and parcel vans follow one closed route in tile space.
import { gridToScreen } from '../engine/iso.js';
import { shade } from '../engine/palette.js';
import { roadPose } from '../world/avenue-road.js';

const MODELS = [
  { kind: 'pod', color: '#c9d9df', length: 1.7 },
  { kind: 'cab', color: '#e4ad39', length: 1.9 },
  { kind: 'pod', color: '#515e78', length: 1.7 },
  { kind: 'van', color: '#bf5641', length: 2.3 },
  { kind: 'pod', color: '#517861', length: 1.7 },
  { kind: 'cab', color: '#e4ad39', length: 1.9 },
];

export function createTraffic(zone, clock = 0) {
  if (!zone?.traffic) return null;
  const { road, speed, count } = zone.traffic;
  const cars = Array.from({ length: count }, (_, i) => {
    const distance = (clock / 1000 * speed + i * road.length / count) % road.length;
    return { model: MODELS[i % MODELS.length], distance, v: speed, spin: i, ...roadPose(road, distance) };
  });
  const stopLines = zone.crossings.map(crossing => {
    const lines = road.points.filter(p =>
      (p.y === crossing.y0 && p.x === crossing.x0 - 0.75) ||
      (p.y === crossing.y1 && p.x === crossing.x1 + 0.75));
    return { crossing, distances: lines.map(p => p.distance) };
  });
  const forward = (from, to) => (to - from + road.length) % road.length;
  function update(dt, someoneAt) {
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
      const half = car.model.length / 2;
      let free = road.length;
      for (const stop of stops) {
        const nose = (car.distance + half) % road.length;
        free = Math.min(free, forward(nose, stop));
      }
      for (const [j, position] of positions.entries()) {
        if (j !== i) free = Math.min(free, Math.max(0, forward(car.distance, position) - half - cars[j].model.length / 2 - 1.0));
      }
      const target = Math.min(speed, free * 1.8);
      car.v += Math.max(-10 * dt, Math.min(4 * dt, target - car.v));
      if (car.v < 0.02) car.v = 0;
      car.distance = (car.distance + Math.min(free, car.v * dt)) % road.length;
      Object.assign(car, roadPose(road, car.distance));
      car.spin += dt * 5;
    }
  }
  function drawables() {
    return cars.map(car => ({
      depth: car.x + car.y + 0.6,
      draw: (ctx, t) => drawCar(ctx, car, t),
    }));
  }
  return { cars, update, drawables };
}

// Project every corner after rotating the footprint in grid space. Height stays
// vertical as the grille, glass, rear lights and wheels travel around a bend.
function drawCar(ctx, car, t) {
  const { x, y, dx, dy, model } = car, half = model.length / 2;
  const lift = 5 + Math.sin(t * 3 + car.spin) * 0.6;
  const at = (u, v, z) => {
    const p = gridToScreen(x + u * dx - v * dy, y + u * dy + v * dx);
    return [p.x, p.y - z];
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
  slab(-half, half, 0.33, lift, lift+10, model.color);
  const side = dx - dy >= 0 ? 0.334 : -0.334;
  function panel(from, to, bottom, top, color) {
    polygon([at(from,side,bottom),at(to,side,bottom),at(to,side,top),at(from,side,top)],color);
  }
  panel(-half+0.08, half-0.08, lift+1, lift+3, '#27343b');
  if (model.kind === 'van') {
    slab(-half+0.06, half-0.45, 0.32, lift+10, lift+24, model.color);
    slab(-half+0.08, half-0.48, 0.32, lift+17, lift+19, '#ecd8bd');
    slab(half-0.43, half-0.07, 0.29, lift+10, lift+17, '#678894');
  } else {
    slab(-half+0.24, half-0.42, 0.26, lift+10, lift+17, '#557785');
    slab(-half+0.30, half-0.49, 0.22, lift+17, lift+19, '#93b5bb');
    if (model.kind === 'cab') {
      slab(-0.17, 0.15, 0.10, lift+19, lift+23, '#fff2b9');
      for (let i=0; i<12; i++) {
        const u = -half+0.10+i*(model.length-0.20)/12;
        panel(u, u+(model.length-0.20)/12, lift+5, lift+8, i%2 ? '#f4e8c7' : '#293439');
      }
    }
  }
  // Proximity scanner with a visible cyan emitter at the front of each car.
  const [sx,sy] = at(half-0.14,0,lift+(model.kind==='van' ? 18 : 11));
  ctx.fillStyle='#29444e';ctx.beginPath();ctx.ellipse(sx,sy,3.8,2.4,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#8ce9eb';ctx.beginPath();ctx.arc(sx+1.4*Math.sin(car.spin),sy-1.2,1,0,Math.PI*2);ctx.fill();
  // Lamps are fitted to the roof edges and remain readable at every heading.
  for (const v of [-0.25,0.25]) for (const nose of [true,false]) {
    const [lx,ly] = at(nose ? half-0.035 : -half+0.035,v,lift+10.5);
    ctx.fillStyle = nose ? '#fff3c2' : car.v < 1.6 ? '#ff6755' : '#bb463e';
    ctx.beginPath(); ctx.arc(lx,ly,nose ? 2.0 : 1.7,0,Math.PI*2); ctx.fill();
  }
}
