// One centerline drives the pavement, collision tiles, car poses and braking.
// The ends flare out before each semicircle so even the parcel van can turn.
function makeRoad() {
  const west = 4, east = 74, flare = 4, radius = 1.55, mid = 8.5;
  const points = [];
  function add(x, y) {
    const last = points.at(-1);
    const step = last ? Math.hypot(x - last.x, y - last.y) : 0;
    if (last && step < 1e-6) return;
    points.push({ x, y, distance: (last?.distance || 0) + step });
  }
  function lane(from, to, side) {
    const steps = Math.ceil(Math.abs(to - from) * 4);
    for (let i = 0; i <= steps; i++) {
      const x = from + (to - from) * i / steps;
      const edge = Math.min(x - west, east - x);
      const width = 0.5 + (radius - 0.5) * (1 + Math.cos(Math.PI * Math.min(1, edge / flare))) / 2;
      add(x, mid + side * width);
    }
  }
  function bend(x, startAngle) {
    for (let i = 0; i <= 24; i++) {
      const angle = startAngle + Math.PI * i / 24;
      add(x + radius * Math.cos(angle), mid + radius * Math.sin(angle));
    }
  }
  lane(west, east, -1);
  bend(east, -Math.PI / 2);
  lane(east, west, 1);
  bend(west, Math.PI / 2);
  const length = points.at(-1).distance;
  const asphalt = new Set();
  for (const point of points) {
    const tx = Math.round(point.x), ty = Math.round(point.y);
    for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) {
      if (Math.hypot(x - point.x, y - point.y) < 0.78) asphalt.add(y * 80 + x);
    }
  }
  return { points, length, asphalt, west, east, flare };
}

export const AVENUE_ROAD = makeRoad();

export function roadPose(road, distance) {
  const points = road.points;
  let low = 0, high = points.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (points[mid].distance <= distance) low = mid;
    else high = mid;
  }
  const a = points[low], b = points[high], step = b.distance - a.distance;
  const part = (distance - a.distance) / step;
  return { x: a.x + part * (b.x - a.x), y: a.y + part * (b.y - a.y),
    dx: (b.x - a.x) / step, dy: (b.y - a.y) / step };
}
