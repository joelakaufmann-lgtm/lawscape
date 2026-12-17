import { goldPlaque } from './signs.js';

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

// Each brass sign is attached to a different bookcase. Its plate coordinate
// also splits the painted wall into generous, non-overlapping touch targets.
export const SHELVES = [
  {action:'treatise',label:'Treatises',center:335,row:10},
  {action:'reports',label:'My Library',center:459,row:8},
  {action:'notes',label:'My Notes',center:577,row:6},
  {action:'rules',label:'Search Rules',center:695,row:4},
];

export function drawShelfSigns(ctx){
  for(const {center,label} of SHELVES){
    ctx.save();
    ctx.transform(1,-.47,0,1,center,548-center*.47);
    goldPlaque(ctx,0,0,110,26,label,14);
    ctx.restore();
  }
}

export function hallTarget(gx, gy) {
  const x = originX + 40*(gx-gy), y = originY + 20*(gx+gy);
  if (x > 674 && x < 1040 && y > 756 && y < 855) return 'exit';
  if (Math.hypot((x-1172)/108, (y-557)/86) < 1) return 'us_atlas';
  if (x > 900 && x < 1550 && y > 125 && (y < .24*x+140 || (x > 1235 && y < 534))) return 'world_atlas';
  if (x > 176 && x < 790 && y > 35 && y < 750-.5*x)
    return SHELVES.reduce((best,shelf)=>Math.abs(x-shelf.center)<Math.abs(x-best.center)?shelf:best).action;
  if (gx >= 5 && gx < 9.6 && gy >= 3.3 && gy < 12.65) return 'compare';
  return null;
}
