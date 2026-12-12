// The straight lanes run into covered passages. Keep a single distance for
// spacing and braking, including several seconds in transit beyond each portal.
const west = 2.25, east = 120.75, mid = 8.5;
const lane = east - west, tunnel = 12;

export const AVENUE_ROAD = {
  west, east, mid, lane, tunnel, length: 2 * (lane + tunnel),
  westGate: west + 1.25, eastGate: east - 1.25, ramp: 2.5, depth: 32,
  paved(x, y) {
    return x >= Math.floor(west) && x <= Math.ceil(east) && Math.abs(y - mid) === 0.5;
  },
};

// World pixels below the sidewalk. The road surface and both ends of each
// vehicle use the same grade, including when only one axle is on the ramp.
export function roadDrop(road, x) {
  const clearance = Math.min(x - road.westGate, road.eastGate - x);
  return road.depth * Math.max(0, Math.min(1, 1 - clearance / road.ramp));
}

export function roadPose(road, distance) {
  const leg = road.lane + road.tunnel;
  const direction = distance < leg ? 1 : -1;
  const along = distance % leg;
  if (along < road.lane) {
    const x = direction === 1 ? road.west + along : road.east - along;
    return { x, y: road.mid - direction * 0.5, dx: direction, dy: 0 };
  }
  // Opposite ends of each hidden connection meet the two lanes tangentially.
  const angle = Math.PI * (along - road.lane) / road.tunnel;
  const dx = direction * Math.cos(angle), dy = direction * Math.sin(angle);
  return { x: (direction === 1 ? road.east : road.west) + dy * 0.5, y: road.mid - dx * 0.5, dx, dy };
}
