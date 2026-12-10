// Driverless traffic on Juris Avenue. Purely decorative: cars keep to the
// road (which nobody can walk on), queue behind each other, and stop at the
// crosswalk whenever someone is on it or waiting at the kerb.
//
// A zone opts in with `traffic: [{ y, dir, speed, cars }]` and optional
// `crossings: [{ x0, x1, y0, y1 }]` (a single `crossing` still works).

import { gridToScreen } from '../engine/iso.js';
import { box } from '../world/props.js';

const MODELS = [
  { kind: 'pod', color: '#d8dde2', length: 1.7 },
  { kind: 'cab', color: '#e2b23a', length: 1.9 },
  { kind: 'pod', color: '#2f3d55', length: 1.7 },
  { kind: 'van', color: '#b9412f', length: 2.3 },
  { kind: 'pod', color: '#3f6b5a', length: 1.7 },
  { kind: 'cab', color: '#e2b23a', length: 1.9 },
];
const MARGIN = 5;      // tiles of road beyond each end of the street
const GAP = 1.4;       // bumper-to-bumper distance kept in a queue

export function createTraffic(zone, clock = 0) {
  if (!zone?.traffic) return null;
  const span = zone.w + MARGIN * 2;
  const cars = [];
  zone.traffic.forEach((lane, laneIndex) => {
    for (let i = 0; i < lane.cars; i++) {
      const model = MODELS[(laneIndex * 3 + i) % MODELS.length];
      // Start positions follow the clock so two players see similar traffic.
      const offset = (clock / 1000 * lane.speed + i * span / lane.cars + laneIndex * 7) % span;
      cars.push({ lane, model, x: lane.dir > 0 ? -MARGIN + offset : zone.w + MARGIN - offset, v: lane.speed, spin: i });
    }
  });

  const crossings = zone.crossings || (zone.crossing ? [zone.crossing] : []);
  const occupied = (crossing, someoneAt) => {
    for (let x = crossing.x0; x <= crossing.x1; x++) for (let y = crossing.y0 - 1; y <= crossing.y1 + 1; y++) if (someoneAt(x, y)) return true;
    return false;
  };

  // `someoneAt(x, y)` reports whether anyone stands on a tile.
  function update(dt, someoneAt) {
    const busy = crossings.map((crossing) => !!someoneAt && occupied(crossing, someoneAt));
    for (const car of cars) {
      const { lane, model } = car;
      const half = model.length / 2;
      const nose = car.x + lane.dir * half;
      let limit = lane.speed;
      // Stop line just short of a busy crosswalk, unless already on it.
      crossings.forEach((crossing, i) => {
        if (!busy[i]) return;
        const line = lane.dir > 0 ? crossing.x0 - 0.75 : crossing.x1 + 0.75;
        const ahead = (line - nose) * lane.dir;
        if (ahead >= -0.05 && ahead < 5) limit = Math.min(limit, Math.max(0, ahead) * 1.6);
      });
      // Keep a gap to the car in front (same lane).
      for (const other of cars) {
        if (other === car || other.lane !== lane) continue;
        const gap = (other.x - car.x) * lane.dir - half - other.model.length / 2;
        if (gap > -0.5 && gap < 4) limit = Math.min(limit, Math.max(0, gap - GAP) * 1.6);
      }
      car.v += Math.max(-9 * dt, Math.min(4 * dt, limit - car.v));
      if (car.v < 0.02) car.v = 0;
      car.x += car.v * lane.dir * dt;
      if (lane.dir > 0 && car.x > zone.w + MARGIN) car.x -= span;
      if (lane.dir < 0 && car.x < -MARGIN) car.x += span;
      car.spin += dt * 5;
    }
  }

  function drawables() {
    return cars.map((car) => ({
      depth: car.x + car.lane.y + 0.6,
      draw: (ctx, t) => drawCar(ctx, car, t),
    }));
  }

  return { cars, update, drawables };
}

function drawCar(ctx, car, t) {
  const { lane, model } = car, s = gridToScreen(car.x, lane.y);
  const L = model.length, half = L / 2, dir = lane.dir;
  const hover = Math.sin(t * 3 + car.spin) * 0.6;
  const at = (u, v, z = 0) => ({ x: s.x + (u - v) * 32, y: s.y + (u + v) * 16 - z });

  // Underglow and ground shadow: these cars float a hand's width off the road.
  ctx.save(); ctx.translate(s.x, s.y + 2); ctx.scale(1, 0.5); ctx.rotate(Math.PI / 4);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 30);
  glow.addColorStop(0, 'rgba(110,225,255,0.5)'); glow.addColorStop(0.5, 'rgba(110,225,255,0.14)'); glow.addColorStop(1, 'rgba(110,225,255,0)');
  ctx.fillStyle = glow; ctx.scale(1, 0.5); ctx.beginPath(); ctx.arc(0, 0, L * 30, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  const lift = 5 + hover, tall = model.kind === 'van' ? 20 : 9;
  box(ctx, s.x, s.y, -half, -0.3, L, 0.6, tall, model.color, lift);
  if (model.kind !== 'van') {
    // Glass canopy set back from the nose.
    const c0 = dir > 0 ? -half + 0.25 : -half + 0.45;
    box(ctx, s.x, s.y, c0, -0.25, L - 0.7, 0.5, 8, '#86bcd0', lift + tall);
    const a = at(c0, 0.25, lift + tall + 8), b = at(c0 + L - 0.7, 0.25, lift + tall + 8);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(a.x + 2, a.y); ctx.lineTo(b.x - 2, b.y); ctx.stroke();
  } else {
    // Delivery van: a parcel-locker side and a brand stripe.
    const a = at(-half, 0.3, lift);
    ctx.save(); ctx.transform(1, 0.5, 0, 1, a.x, a.y);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(4, -16, L * 32 - 8, 5);
    ctx.fillStyle = '#7a2a20'; ctx.font = 'bold 4.4px Verdana'; ctx.fillText('JURIS PARCEL', 8, -12);
    for (let i = 0; i < 5; i++) { ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.6; ctx.strokeRect(6 + i * 13, -9, 11, 7); }
    ctx.restore();
  }
  if (model.kind === 'cab') {
    // Checker band and a lit roof sign.
    const a = at(-half, 0.3, lift);
    ctx.save(); ctx.transform(1, 0.5, 0, 1, a.x, a.y);
    for (let i = 0; i < L * 32 / 4; i++) { ctx.fillStyle = i % 2 ? '#1b1b1f' : '#f4f1e6'; ctx.fillRect(i * 4, -5.5, 4, 2.2); }
    ctx.restore();
    const r = at(0, 0, lift + tall + 8);
    ctx.fillStyle = '#fff3c4'; ctx.fillRect(r.x - 9, r.y - 5, 18, 5);
    ctx.fillStyle = '#1b1b1f'; ctx.font = 'bold 3.6px Verdana'; ctx.textAlign = 'center'; ctx.fillText('ROBOCAB', r.x, r.y - 1.2); ctx.textAlign = 'start';
  }
  // Sensor dome with a sweeping light: nobody is driving.
  const d = at(dir > 0 ? half - 0.5 : -half + 0.5, 0, lift + tall + (model.kind === 'van' ? 0 : 8));
  ctx.fillStyle = '#1f262d'; ctx.beginPath(); ctx.ellipse(d.x, d.y, 4, 2.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(120,240,255,${0.5 + 0.5 * Math.sin(car.spin * 2)})`; ctx.beginPath(); ctx.arc(d.x + Math.cos(car.spin) * 2.2, d.y - 1.2 + Math.sin(car.spin) * 0.8, 1.3, 0, Math.PI * 2); ctx.fill();

  // Headlights at the nose, brake lights at the tail (brighter when stopping).
  const nose = dir > 0 ? half : -half, tail = -nose;
  for (const v of [-0.2, 0.2]) {
    const h = at(nose, v, lift + 4), b = at(tail, v, lift + 5);
    const beam = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 16);
    beam.addColorStop(0, 'rgba(255,248,220,0.95)'); beam.addColorStop(1, 'rgba(255,248,220,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.arc(h.x, h.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,60,50,${car.v < lane.speed * 0.6 ? 1 : 0.55})`; ctx.beginPath(); ctx.arc(b.x, b.y, car.v < lane.speed * 0.6 ? 2.4 : 1.6, 0, Math.PI * 2); ctx.fill();
  }
}
