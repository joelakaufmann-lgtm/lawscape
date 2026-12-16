import { viewMinute, dusk } from '../day.js';
import { texture } from './habitat.js';

// Ground projection in sprite units. The dome sun crosses the avenue from
// left to right. Near noon shadows shorten, then fade as the grow lamps take over.
export function sunlight(minute = viewMinute(), dim = dusk()) {
  const angle = Math.max(-1, Math.min(1, (720 - minute) / 360));
  return { x: .68 * angle, y: .14 + .1 * angle * angle, opacity: .29 * (1 - dim) };
}

const silhouettes = new Map();
function canopy(prop, draw) {
  const tree = prop.type === 'tree';
  const species = tree ? prop.species ?? (prop.x + 3 * prop.y) % 7 : '';
  // Wait for the actual art before caching. A fallback drawn during loading
  // should not leave a different species' outline on the ground.
  const sheet = tree ? species === 6 ? 'canopy' : 'arboretum' : 'dome-plants';
  if (!texture(sheet)) return;
  const key = prop.type + species;
  if (!silhouettes.has(key)) {
    const mask = document.createElement('canvas');
    mask.width = mask.height = 180;
    const c = mask.getContext('2d');
    draw(c, 90, 170, prop, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#111c2b';
    c.fillRect(0, 0, 180, 180);
    silhouettes.set(key, mask);
  }
  return silhouettes.get(key);
}

export function plantShadow(ctx, at, prop, draw, sun, aspect) {
  if (!sun.opacity) return;
  const mask = ['tree','fir','palm'].includes(prop.type) && canopy(prop, draw);
  const { height = 1, width = 1, lean = 0 } = prop.growth || {};
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(1 / aspect, 1);
  ctx.globalAlpha = sun.opacity;
  if (mask) {
    // Project from the trunk, preserving the shape and gaps between leaves.
    ctx.transform(width * .78, -width * .17, lean - sun.x * height, -sun.y * height, 0, 0);
    ctx.drawImage(mask, -90, -170);
  } else {
    const length = (prop.type === 'lamppost' ? 86 : prop.type === 'saguaro' ? 95 : 52) * height;
    ctx.scale(1, .52);
    ctx.strokeStyle = '#152130';
    ctx.lineCap = 'round';
    ctx.lineWidth = prop.type === 'lamppost' ? 5 : 15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length * sun.x, length * sun.y / .52);
    ctx.stroke();
  }
  ctx.restore();
}

// A soft cast beyond the short, dark contact patch drawn by each character.
// Seated figures, vehicles and swimmers have their own grounding.
export function figureShadow(ctx, actor, at, sun) {
  if (actor.activity || actor.riding || actor.look.pet || actor.rise < 1) return;
  const x = sun ? sun.x * 76 : -16, y = sun ? sun.y * 76 : 10;
  ctx.save();
  ctx.translate(at.x, at.y + 1);
  ctx.rotate(Math.atan2(y, x));
  const reach = Math.hypot(x, y);
  ctx.scale(reach, 10);
  const shade = ctx.createRadialGradient(.4, 0, .1, .45, 0, .65);
  shade.addColorStop(0, '#111520');
  shade.addColorStop(.6, '#111520c9');
  shade.addColorStop(1, '#11152000');
  ctx.globalAlpha = sun ? .09 + sun.opacity * .75 : .24;
  ctx.fillStyle = shade;
  ctx.fillRect(-.2, -.7, 1.3, 1.4);
  ctx.restore();
}
