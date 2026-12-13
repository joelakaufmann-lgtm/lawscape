// The plate uses 80 × 40 diamonds. Keep art, navigation and mouse hits in
// the same projection, even when the camera follows a player on a phone.
const originX = 860, originY = 217, unit = 32 / 40;
export const HALL = { x:-originX*unit, y:-originY*unit, w:1774*unit, h:887*unit };

// The tables and shelves are solid props. This mask cuts away the void
// beyond the curved perimeter and leaves stairs in front of the entrance.
export function hallTile(x, y) {
  if (x === 14 && y === 14) return 'm';
  if (x < 3 || y < 3 || x > 13 || y > 14) return 'x';
  if (y === 14 && x < 6) return 'x';
  if (y === 13 && x < 4) return 'x';
  return 'm';
}

export function hallTarget(gx, gy) {
  const x = originX + 40*(gx-gy), y = originY + 20*(gx+gy);
  const offset=y+(x-414)*.5;
  if(x>=414&&x<=634&&offset>=399&&offset<=482)return offset<440?'treatise':'reports';
  if (x > 674 && x < 1040 && y > 756 && y < 855) return 'exit';
  if (Math.hypot((x-1172)/108, (y-557)/86) < 1) return 'us_atlas';
  if (x > 900 && x < 1550 && y > 125 && (y < .24*x+140 || (x > 1235 && y < 534))) return 'world_atlas';
  if (x > 204 && x < 839 && y > 35 && y < 750-.5*x) return 'rules';
  if (gx >= 5 && gx < 9.6 && gy >= 3.3 && gy < 12.65) return 'compare';
  return null;
}
