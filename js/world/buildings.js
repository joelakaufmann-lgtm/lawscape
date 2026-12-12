// The Judicial Dome's buildings. Each one is drawn in code on two planes — the
// street front and the side wall running back from it — plus roof shapes in
// screen space. The still parts are painted once into an offscreen sprite; the
// moving parts (neon, the tower's crown, beacons) are drawn live on top.
//
// A building's anchor (ox, oy) is the screen centre of its leftmost tile. The
// front wall stands on the line between the building row and the pavement.

import { paintFacade } from './facades.js';
import { texture } from '../engine/habitat.js';
import { shade } from '../engine/palette.js';

const HW = 32, HH = 16;
const P = (ox, oy, u, v, z = 0) => ({ x: ox + (u - v) * HW, y: oy + (u + v) * HH - z });

// Human scale. A player figure stands 80 px tall, so every street door is
// DOOR_H px high and a storey about STOREY px; footprints never change, only
// the facades grow. LQ_GREEN is LegalQuants' terminal green.
export const DOOR_H = 95;
export const STOREY = 120;
export const LQ_GREEN = '#00ff41';
const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };

// Front plane: x runs along the street (32 px per tile), y is height (negative up).
function front(ctx, ox, oy, u, v, fn) {
  const at = P(ox, oy, u, v);
  ctx.save(); ctx.transform(1, 0.5, 0, 1, at.x, at.y); fn(); ctx.restore();
}
// Side plane: x runs back from the street corner, y is height (negative up).
function side(ctx, ox, oy, u, v, fn) {
  const at = P(ox, oy, u, v);
  ctx.save(); ctx.transform(1, -0.5, 0, 1, at.x, at.y); fn(); ctx.restore();
}
function poly(ctx, points, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  points.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
  ctx.closePath(); ctx.fill();
}
function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  return g;
}
const hash = (a, b, seed = 0) => ((a * 73856093) ^ (b * 19349663) ^ (seed * 83492791)) >>> 0;
const WARM = ['rgba(255,221,150,0.92)', 'rgba(255,236,190,0.9)', 'rgba(255,200,120,0.88)'];

// A grid of windows on the current plane. `lit` is the share that glow.
function windows(ctx, x0, yTop, cols, rows, cw, ch, gx, gy, { seed = 1, lit = 0.4, dark = '#1c2733', frame = null, arch = false, sill = null } = {}) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + c * (cw + gx), y = yTop + r * (ch + gy);
      const n = hash(c + 1, r + 1, seed);
      const on = (n % 100) / 100 < lit;
      if (frame) { ctx.fillStyle = frame; ctx.fillRect(x - 1, y - 1, cw + 2, ch + 2); }
      ctx.fillStyle = on ? WARM[n % WARM.length] : dark;
      if (arch) { ctx.beginPath(); ctx.moveTo(x, y + ch); ctx.lineTo(x, y + cw / 2); ctx.arc(x + cw / 2, y + cw / 2, cw / 2, Math.PI, 0); ctx.lineTo(x + cw, y + ch); ctx.closePath(); ctx.fill(); }
      else ctx.fillRect(x, y, cw, ch);
      if (!on) { ctx.fillStyle = 'rgba(190,215,235,0.16)'; ctx.fillRect(x, y, cw * 0.45, ch * 0.5); }
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + cw / 2 - 0.3, y + (arch ? cw / 2 : 0), 0.6, ch - (arch ? cw / 2 : 0));
      if (sill) { ctx.fillStyle = sill; ctx.fillRect(x - 1.5, y + ch, cw + 3, 1.6); }
    }
  }
}

function brick(ctx, x, yTop, w, h, color) {
  ctx.fillStyle = vgrad(ctx, yTop, yTop + h, [[0, shade(color, 0.05)], [1, shade(color, -0.1)]]);
  ctx.fillRect(x, yTop, w, h);
  ctx.fillStyle = 'rgba(30,14,10,0.2)';
  for (let y = yTop + 3; y < yTop + h; y += 3) ctx.fillRect(x, y, w, 0.5);
  ctx.fillStyle = 'rgba(255,220,190,0.07)';
  for (let y = yTop, row = 0; y < yTop + h; y += 3, row++) for (let bx = x + (row % 2) * 4; bx < x + w - 2; bx += 8) if (hash(bx | 0, row, 3) % 5 === 0) ctx.fillRect(bx, y + 0.6, 6, 2);
}

function stone(ctx, x, yTop, w, h, color, course = 8) {
  ctx.fillStyle = vgrad(ctx, yTop, yTop + h, [[0, shade(color, 0.04)], [1, shade(color, -0.09)]]);
  ctx.fillRect(x, yTop, w, h);
  ctx.fillStyle = 'rgba(60,50,40,0.22)';
  for (let y = yTop + course; y < yTop + h; y += course) ctx.fillRect(x, y, w, 0.7);
  for (let y = yTop, row = 0; y < yTop + h; y += course, row++) for (let bx = x + (row % 2 ? course : 0); bx < x + w; bx += course * 2) ctx.fillRect(bx, y, 0.7, course);
}

// A leaded casement on the current plane: glass under a diamond lattice in an
// oak frame, a mullion, a transom on tall lights and an optional stone sill.
function leaded(ctx, x, y, w, h, lit, { frame = '#3b2a1d', sill = null, arch = false } = {}) {
  const top = arch ? y + w / 2 : y;
  ctx.fillStyle = frame;
  if (arch) { ctx.beginPath(); ctx.moveTo(x - 1.6, y + h); ctx.lineTo(x - 1.6, top); ctx.arc(x + w / 2, top, w / 2 + 1.6, Math.PI, 0); ctx.lineTo(x + w + 1.6, y + h + 1.6); ctx.lineTo(x - 1.6, y + h + 1.6); ctx.closePath(); ctx.fill(); }
  else ctx.fillRect(x - 1.6, y - 1.6, w + 3.2, h + 3.2);
  ctx.save();
  ctx.beginPath();
  if (arch) { ctx.moveTo(x, y + h); ctx.lineTo(x, top); ctx.arc(x + w / 2, top, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); }
  else ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = lit ? WARM[(x | 0) % WARM.length] : '#1c2733';
  ctx.fillRect(x, y, w, h);
  if (!lit) { ctx.fillStyle = 'rgba(190,215,235,0.16)'; ctx.fillRect(x, y, w * 0.45, h * 0.5); }
  ctx.strokeStyle = lit ? 'rgba(70,45,20,0.4)' : 'rgba(0,0,0,0.5)'; ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let d = -h; d < w + h; d += 5) { ctx.moveTo(x + d, y); ctx.lineTo(x + d + h, y + h); ctx.moveTo(x + d, y); ctx.lineTo(x + d - h, y + h); }
  ctx.stroke();
  ctx.fillStyle = frame; ctx.fillRect(x + w / 2 - 0.8, top, 1.6, y + h - top);
  if (h > 40) ctx.fillRect(x, y + h * 0.32, w, 1.4);
  ctx.restore();
  if (sill) { ctx.fillStyle = sill; ctx.fillRect(x - 2.6, y + h, w + 5.2, 2.2); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 2.6, y + h + 2.2, w + 5.2, 0.8); }
}

// One storey of Tudor framing: plaster infill, oak posts at `posts`, head and
// sill beams and short curved braces in the top corners of every bay.
function timberFrame(ctx, x0, yTop, w, h, posts, { fill = '#e4d9bf', oak = '#3b2a1d' } = {}) {
  ctx.fillStyle = vgrad(ctx, yTop, yTop + h, [[0, shade(fill, 0.03)], [1, shade(fill, -0.07)]]);
  ctx.fillRect(x0, yTop, w, h);
  ctx.fillStyle = 'rgba(120,95,60,0.09)';
  for (let i = 0; i < (w * h) / 40; i++) { const n = hash(i + 1, 3, 11); ctx.fillRect(x0 + (n % Math.max(1, w | 0)), yTop + ((n >> 9) % Math.max(1, h | 0)), 1.6, 1); }
  ctx.strokeStyle = oak; ctx.lineWidth = 2;
  for (let i = 0; i + 1 < posts.length; i++) {
    const a = posts[i] + 1.6, b = posts[i + 1] - 1.6, reach = Math.min(12, (b - a) * 0.3);
    ctx.beginPath(); ctx.moveTo(a, yTop + 18); ctx.quadraticCurveTo(a + reach * 0.3, yTop + 6, a + reach, yTop + 3);
    ctx.moveTo(b, yTop + 18); ctx.quadraticCurveTo(b - reach * 0.3, yTop + 6, b - reach, yTop + 3); ctx.stroke();
  }
  ctx.fillStyle = oak;
  for (const px of posts) ctx.fillRect(px - 1.6, yTop, 3.2, h);
  ctx.fillRect(x0, yTop, w, 3); ctx.fillRect(x0, yTop + h - 3, w, 3);
  ctx.fillStyle = 'rgba(255,230,190,0.12)'; ctx.fillRect(x0, yTop, w, 0.8);
  for (const px of posts) ctx.fillRect(px - 1.6, yTop, 0.7, h);
}

// A slate-covered roof plane. `pts` is the screen polygon, `origin` a point on
// its eaves, `a` the screen vector along the eaves (per px) and `b` the unit
// vector up the slope. Courses are 5 px apart along the slope, each row
// staggered half a slate, with lighter grout lines and a few odd-toned slates.
function slates(ctx, pts, origin, a, b, span, color) {
  ctx.save();
  ctx.beginPath(); pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y))); ctx.closePath(); ctx.clip();
  ctx.fillStyle = color; ctx.fill();
  ctx.transform(a.x, a.y, -b.x, -b.y, origin.x, origin.y);
  for (let t = 0, row = 0; t < span + 5; t += 5, row++) {
    const off = (row % 2) * 4.5;
    for (let s = -340 + off; s < 340; s += 9) {
      const n = hash(row + 1, (s + 340) | 0, 5) % 9;
      if (n < 2) { ctx.fillStyle = n ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)'; ctx.fillRect(s, -t - 5, 9, 5); }
      ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fillRect(s, -t - 5, 0.6, 5);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(-340, -t - 0.8, 680, 0.8);
  }
  ctx.restore();
}

// Lead flashing along a valley or an abutment, as a screen-space line.
function flashing(ctx, from, to, width = 2.4) {
  ctx.strokeStyle = '#7f858e'; ctx.lineWidth = width; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = width * 0.3;
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
}

// ---------------------------------------------------------------------------
// Sprite cache
// ---------------------------------------------------------------------------
const SPRITES = new Map();

function sprite(ctx, key, w, depth, height, ox, oy, paint) {
  const x0 = -46, y0 = -(depth * HH + height + 14);
  const width = (w - 1 + depth) * HW + 60, tall = depth * HH + height + w * HH + 30;
  if (typeof document === 'undefined') { paint(ctx, ox, oy); return; }
  let entry = SPRITES.get(key);
  if (!entry) {
    const scale = Math.min(4, 2 * (globalThis.devicePixelRatio || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * scale); canvas.height = Math.ceil(tall * scale);
    const c = canvas.getContext('2d');
    c.scale(scale, scale);
    paint(c, -x0, -y0);
    entry = { canvas };
    SPRITES.set(key, entry);
  }
  ctx.drawImage(entry.canvas, ox + x0, oy + y0, width, tall);
}

// ---------------------------------------------------------------------------
// The law office: a tall glass tower that tapers to a rounded, glowing crown.
// ---------------------------------------------------------------------------
const TOWER = { w: 6, depth: 2.4, height: 560 };
const LOBBY = STOREY; // the two-storey glass lobby at the tower's foot
const towerInset = (h, span) => {
  const H = TOWER.height, k = h / H;
  let inset = 0.12 * span * Math.pow(k, 2.3);
  if (h > H - 44) inset += (1 - Math.cos(((h - (H - 44)) / 44) * Math.PI / 2)) * span * 0.2;
  return inset;
};
function towerShape(ctx, span) {
  const H = TOWER.height;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let h = 0; h <= H; h += 6) ctx.lineTo(towerInset(h, span), -h);
  for (let h = H; h >= 0; h -= 6) ctx.lineTo(span - towerInset(h, span), -h);
  ctx.closePath();
}
function paintTower(ctx, ox, oy) {
  const { w, depth, height: H } = TOWER, W = w * HW, D = depth * HW;
  // Side wall first (in shade), then the corner, then the street front.
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    ctx.save(); towerShape(ctx, D); ctx.clip();
    ctx.fillStyle = vgrad(ctx, -H, 0, [[0, '#9fb9cc'], [0.3, '#5c7f9c'], [1, '#1d3247']]);
    ctx.fillRect(0, -H, D, H);
    ctx.fillStyle = 'rgba(10,22,36,0.28)';
    for (let y = -H; y < -LOBBY; y += 6.4) ctx.fillRect(0, y, D, 0.9);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    for (let x = 0; x < D; x += 8) ctx.fillRect(x, -H, 0.7, H - LOBBY);
    const rows = Math.floor((H - LOBBY - 82) / 6.4);
    for (let r = 0; r < rows; r++) for (let c = 0; c < D / 8; c++) if (hash(c, r, 21) % 11 === 0) { ctx.fillStyle = WARM[(r + c) % 3]; ctx.globalAlpha = 0.6; ctx.fillRect(c * 8 + 1, -LOBBY - 11 - r * 6.4, 6, 4.6); ctx.globalAlpha = 1; }
    // Lobby flank: dark glass behind slim mullions.
    ctx.fillStyle = vgrad(ctx, -LOBBY, 0, [[0, '#1b2834'], [1, '#0f161d']]); ctx.fillRect(0, -LOBBY, D, LOBBY);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = 0; x < D; x += 16) ctx.fillRect(x, -LOBBY, 1, LOBBY);
    ctx.fillStyle = '#8a6d24'; ctx.fillRect(0, -LOBBY - 10, D, 10);
    ctx.restore();
  });
  // Rounded corner: a bright sliver between the two planes, widening with the taper.
  const corner = [];
  for (let h = 0; h <= H; h += 10) { const a = P(ox, oy, w - 0.5 - towerInset(h, W) / HW, 0.5, h); corner.push(a); }
  for (let h = H; h >= 0; h -= 10) { const b = P(ox, oy, w - 0.5, 0.5 - towerInset(h, D) / HW, h); corner.push(b); }
  const cg = ctx.createLinearGradient(0, oy - H, 0, oy);
  cg.addColorStop(0, '#eef6fa'); cg.addColorStop(0.5, '#a9c6d8'); cg.addColorStop(1, '#3d5d78');
  poly(ctx, corner, cg);
  front(ctx, ox, oy, -0.5, 0.5, () => {
    ctx.save(); towerShape(ctx, W); ctx.clip();
    // Glass: dusk sky reflected high up, deep blue toward the street.
    ctx.fillStyle = vgrad(ctx, -H, 0, [[0, '#dcebf2'], [0.16, '#c9b9c4'], [0.34, '#88aac4'], [0.7, '#476c8c'], [1, '#274560']]);
    ctx.fillRect(0, -H, W, H);
    // A soft diagonal reflection of a neighbouring cloud bank.
    const sheen = ctx.createLinearGradient(0, -H, W, -H * 0.3);
    sheen.addColorStop(0.3, 'rgba(255,255,255,0)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0.16)'); sheen.addColorStop(0.62, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; ctx.fillRect(0, -H, W, H);
    // Floor plates and the vertical fins of the curtain wall.
    ctx.fillStyle = 'rgba(14,30,48,0.26)';
    for (let y = -H; y < -LOBBY; y += 6.4) ctx.fillRect(0, y, W, 0.9);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    for (let x = 0; x <= W; x += 8) ctx.fillRect(x, -H, 0.8, H - LOBBY);
    const rows = Math.floor((H - LOBBY - 82) / 6.4);
    for (let r = 0; r < rows; r++) for (let c = 0; c < 24; c++) if (hash(c, r, 7) % 9 === 0) { ctx.fillStyle = WARM[(r * 3 + c) % 3]; ctx.fillRect(c * 8 + 1.2, -LOBBY - 11 - r * 6.4, 5.8, 4.6); }
    // The crown: a perforated screen wrapping the top floors.
    ctx.fillStyle = 'rgba(236,246,250,0.42)'; ctx.fillRect(0, -H, W, 70);
    ctx.fillStyle = 'rgba(30,60,84,0.22)';
    for (let y = -H; y < -H + 70; y += 3.2) ctx.fillRect(0, y, W, 0.6);
    // Lobby: two storeys of clear glass with warm light under a brass band.
    ctx.fillStyle = vgrad(ctx, -LOBBY, 0, [[0, '#f3d79a'], [0.5, '#d9a65a'], [1, '#7a5630']]);
    ctx.fillRect(0, -LOBBY, W, LOBBY);
    // Reception desk, people and planters glimpsed through the glass.
    ctx.fillStyle = 'rgba(70,40,20,0.55)'; ctx.fillRect(10, -34, 40, 20); ctx.fillRect(W - 60, -34, 44, 20);
    ctx.fillStyle = 'rgba(40,25,12,0.6)';
    for (const px of [22, 38, W - 48, W - 24]) { ctx.beginPath(); ctx.arc(px, -66, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(px - 5.5, -62, 11, 28); }
    ctx.fillStyle = 'rgba(60,110,70,0.6)'; for (const px of [6, W - 14]) { ctx.beginPath(); ctx.arc(px + 4, -30, 7, Math.PI, 0); ctx.fill(); ctx.fillRect(px, -30, 8, 30); }
    ctx.fillStyle = 'rgba(20,30,40,0.5)';
    for (let x = 0; x <= W; x += 24) ctx.fillRect(x, -LOBBY, 1.6, LOBBY);
    ctx.fillRect(0, -DOOR_H - 6, W, 1.2); // transom line at door-head height
    ctx.fillStyle = '#b8912f'; ctx.fillRect(0, -LOBBY - 10, W, 10);
    ctx.fillStyle = '#f7ecd0'; ctx.fillRect(0, -LOBBY - 10, W, 0.8);
    ctx.fillStyle = '#1f2a36'; ctx.font = 'bold 7px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('HARDSELL  &  FIRESTONE', W / 2, -LOBBY - 2.4);
    // Revolving-door bay in front of the entrance tile: a tall glass door in a dark frame.
    const dx = 2 * HW + HW / 2;
    ctx.fillStyle = '#10161c'; ctx.fillRect(dx - 24, -DOOR_H - 4, 48, DOOR_H + 4);
    ctx.fillStyle = vgrad(ctx, -DOOR_H, 0, [[0, 'rgba(255,225,160,0.6)'], [1, 'rgba(255,225,160,0.14)']]);
    ctx.fillRect(dx - 21, -DOOR_H, 42, DOOR_H);
    ctx.fillStyle = '#b8912f'; ctx.fillRect(dx - 0.7, -DOOR_H, 1.4, DOOR_H); ctx.fillRect(dx - 21, -DOOR_H * 0.5, 42, 1.2);
    for (const hx of [dx - 6, dx + 4.6]) ctx.fillRect(hx, -56, 1.4, 18);
    ctx.textAlign = 'start';
    ctx.restore();
    // Canopy over the door.
    ctx.fillStyle = '#b8912f'; ctx.fillRect(dx - 32, -DOOR_H - 12, 64, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(dx - 32, -DOOR_H - 8, 64, 2);
  });
}
function liveTower(ctx, ox, oy, t) {
  const { w, height: H } = TOWER, W = w * HW;
  front(ctx, ox, oy, -0.5, 0.5, () => {
    ctx.save(); towerShape(ctx, W); ctx.clip();
    // Slow light art drifting across the crown.
    for (let i = 0; i < 5; i++) {
      const x = ((t * 14 + i * 47) % (W + 80)) - 40, hue = (t * 12 + i * 60) % 360;
      const g = ctx.createRadialGradient(x, -H + 34, 2, x, -H + 34, 46);
      g.addColorStop(0, `hsla(${hue},85%,72%,0.5)`); g.addColorStop(1, `hsla(${hue},85%,72%,0)`);
      ctx.fillStyle = g; ctx.fillRect(x - 46, -H, 92, 70);
    }
    ctx.restore();
  });
  const top = P(ox, oy, w / 2 - 0.5, -0.4, H + 4);
  ctx.fillStyle = `rgba(255,70,60,${0.35 + 0.65 * (Math.sin(t * 2.2) > 0.4 ? 1 : 0.15)})`;
  ctx.beginPath(); ctx.arc(top.x, top.y, 2.2, 0, Math.PI * 2); ctx.fill();
}

// ---------------------------------------------------------------------------
// The apartments: an 1887 Boston Tudor block. A brick ground floor over a
// brownstone plinth, two jettied half-timbered storeys with leaded casements,
// and a hipped slate roof carrying three cross gables, a dormer, two chimneys
// and the corner turret.
// ---------------------------------------------------------------------------
const TUDOR = { w: 6, depth: 2.2, height: 440, wall: 310 };
function paintTudor(ctx, ox, oy) {
  const { w, depth, wall: H } = TUDOR, W = w * HW, D = depth * HW;
  const BRICK = '#8e3f31', STONE = '#8a6a55', SLATE = '#3b4250', OAK = '#3b2a1d', PLASTER = '#e4d9bf';
  const G = STOREY, F1 = G + 95, F2 = H; // floor lines: first jetty, second jetty, eaves
  const pt = (u, v, z) => P(ox, oy, u, v, z);
  const lit = (a, b) => hash(a | 0, b | 0, 8) % 100 < 45;

  // --- Side wall: the same three storeys wrapping round the corner. ---
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    brick(ctx, 0, -G, D, G, shade(BRICK, -0.12));
    stone(ctx, 0, -36, D, 36, shade(STONE, -0.14), 7);
    for (const x of [10, 40]) leaded(ctx, x, -100, 16, 64, lit(x, 1), { frame: shade(STONE, -0.08), sill: shade(STONE, -0.02) });
    timberFrame(ctx, 0, -F1, D, F1 - G - 7, [1.6, D / 2, D - 1.6], { fill: shade(PLASTER, -0.1), oak: shade(OAK, -0.06) });
    ctx.fillStyle = shade(OAK, -0.08); ctx.fillRect(0, -G - 7, D, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, -G, D, 5);
    for (const x of [10, 44]) leaded(ctx, x, -F1 + 15, 15, 50, lit(x, 2), { frame: shade(OAK, -0.06), sill: shade(OAK, 0.1) });
    timberFrame(ctx, 0, -F2, D, F2 - F1 - 7, [1.6, D / 2, D - 1.6], { fill: shade(PLASTER, -0.12), oak: shade(OAK, -0.08) });
    ctx.fillStyle = shade(OAK, -0.1); ctx.fillRect(0, -F1 - 7, D, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, -F1, D, 5);
    for (const x of [10, 44]) leaded(ctx, x, -F2 + 14, 15, 48, lit(x, 3), { frame: shade(OAK, -0.06), sill: shade(OAK, 0.1) });
    ctx.fillStyle = vgrad(ctx, -F2, -F2 + 12, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, -F2, D, 12);
  });

  // --- Street front. ---
  const dx = 2 * HW + HW / 2, r = 21, sideH = DOOR_H - r; // a 42 px arched opening, DOOR_H to its crown
  front(ctx, ox, oy, -0.5, 0.5, () => {
    // Ground floor: brick over a brownstone plinth that rises to the sills, with quoins.
    brick(ctx, 0, -G, W, G, BRICK);
    stone(ctx, 0, -36, W, 36, STONE, 9);
    ctx.fillStyle = shade(STONE, 0.08); ctx.fillRect(0, -36, W, 2.4);
    for (let y = -G + 6; y < -40; y += 12) { ctx.fillStyle = shade(STONE, 0.02); ctx.fillRect(0, y, 6, 7); ctx.fillRect(W - 6, y + 6, 6, 7); }
    const ground = [6, 28, 118, 142, 166];
    ctx.fillStyle = shade(STONE, 0.06); for (const x of ground) ctx.fillRect(x - 3.5, -105.5, 23, 3.8);
    for (const x of ground) leaded(ctx, x, -100, 16, 65, lit(x, 4), { frame: shade(STONE, 0.02), sill: shade(STONE, 0.12) });
    // Arched brownstone entrance in front of the door tile: voussoirs, a keystone,
    // a leaded fanlight over the transom and two panelled oak leaves.
    ctx.fillStyle = shade(STONE, 0.1);
    ctx.beginPath(); ctx.moveTo(dx - r - 7, 0); ctx.lineTo(dx - r - 7, -sideH); ctx.arc(dx, -sideH, r + 7, Math.PI, 0); ctx.lineTo(dx + r + 7, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.7; ctx.beginPath();
    for (let a = 0; a <= 8; a++) { const th = Math.PI + (a / 8) * Math.PI; ctx.moveTo(dx + Math.cos(th) * r, -sideH + Math.sin(th) * r); ctx.lineTo(dx + Math.cos(th) * (r + 7), -sideH + Math.sin(th) * (r + 7)); }
    ctx.stroke();
    ctx.fillStyle = shade(STONE, 0.18); ctx.fillRect(dx - 3, -sideH - r - 9, 6, 6.5);
    ctx.fillStyle = '#2b1810'; ctx.beginPath(); ctx.moveTo(dx - r, 0); ctx.lineTo(dx - r, -sideH); ctx.arc(dx, -sideH, r, Math.PI, 0); ctx.lineTo(dx + r, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,140,0.6)'; ctx.beginPath(); ctx.arc(dx, -sideH, r - 3, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,10,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath();
    for (let a = 1; a < 6; a++) { const th = Math.PI + (a / 6) * Math.PI; ctx.moveTo(dx, -sideH); ctx.lineTo(dx + Math.cos(th) * (r - 3), -sideH + Math.sin(th) * (r - 3)); }
    ctx.moveTo(dx + (r - 3) * 0.55, -sideH); ctx.arc(dx, -sideH, (r - 3) * 0.55, 0, Math.PI, true); ctx.stroke();
    ctx.fillStyle = '#5a2f1c'; ctx.fillRect(dx - r, -sideH - 1.6, r * 2, 3.2);
    for (const lx of [dx - r + 2, dx + 1]) {
      ctx.fillStyle = vgrad(ctx, -sideH + 2, 0, [[0, '#6a3a22'], [1, '#4a2616']]); ctx.fillRect(lx, -sideH + 2, r - 3, sideH - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(lx + 3, -sideH + 7, r - 9, 24); ctx.fillRect(lx + 3, -36, r - 9, 28);
      ctx.fillStyle = 'rgba(255,220,180,0.1)'; ctx.fillRect(lx + 3, -sideH + 7, r - 9, 1); ctx.fillRect(lx + 3, -36, r - 9, 1);
    }
    ctx.fillStyle = '#d9b656'; ctx.fillRect(dx - 4.4, -44, 2, 3); ctx.fillRect(dx + 2.4, -44, 2, 3);
    ctx.fillStyle = shade(STONE, 0.14); ctx.fillRect(dx - r - 9, -2.5, r * 2 + 18, 2.5);
    // Carriage lamps on the arch surround.
    for (const lx of [dx - r - 12, dx + r + 12]) {
      ctx.fillStyle = 'rgba(255,200,110,0.16)'; ctx.beginPath(); ctx.arc(lx, -63, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b1a1c'; ctx.fillRect(lx - 0.8, -78, 1.6, 10); ctx.fillRect(lx - 3.5, -79, 7, 1.6);
      ctx.fillStyle = 'rgba(255,200,110,0.95)'; ctx.fillRect(lx - 3, -68, 6, 9);
      ctx.fillStyle = '#1b1a1c'; ctx.fillRect(lx - 4, -69.5, 8, 1.6); ctx.fillRect(lx - 3.5, -59, 7, 1.6);
    }
    // First jetty: an oak bressummer on brackets, the storey above standing proud of the brick.
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, -G, W, 6);
    ctx.fillStyle = OAK; for (let x = 4; x < W; x += 24) ctx.fillRect(x, -G, 4, 6);
    timberFrame(ctx, -3, -F1, W + 6, F1 - G - 7, [-1.4, 36, 76, 116, 156, W + 1.4], { fill: PLASTER, oak: OAK });
    ctx.fillStyle = shade(OAK, 0.04); ctx.fillRect(-3, -G - 7, W + 6, 7);
    ctx.fillStyle = 'rgba(255,230,190,0.18)'; ctx.fillRect(-3, -G - 7, W + 6, 1);
    ctx.fillStyle = '#d9b656'; ctx.font = 'bold 5.2px Georgia'; ctx.textAlign = 'center'; ctx.fillText('THE TUDOR · 1887', dx, -G - 1.8); ctx.textAlign = 'start';
    for (const x of [9.3, 48, 88, 128, 166.7]) leaded(ctx, x, -F1 + 15, 16, 50, lit(x, 5), { frame: OAK, sill: shade(OAK, 0.12) });
    ctx.fillStyle = '#4f8a78'; ctx.fillRect(83, -F1 + 8, 26, 5.5); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(83, -F1 + 8, 26, 1); // copper hood over the centre light
    // Second jetty.
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-3, -F1, W + 6, 6);
    ctx.fillStyle = OAK; for (let x = 1; x < W + 3; x += 24) ctx.fillRect(x, -F1, 4, 6);
    timberFrame(ctx, -6, -F2, W + 12, F2 - F1 - 7, [-4.4, 36, 76, 116, 156, W + 4.4], { fill: shade(PLASTER, 0.02), oak: OAK });
    ctx.fillStyle = shade(OAK, 0.04); ctx.fillRect(-6, -F1 - 7, W + 12, 7);
    ctx.fillStyle = 'rgba(255,230,190,0.18)'; ctx.fillRect(-6, -F1 - 7, W + 12, 1);
    for (const x of [8, 48, 88, 128, 168]) leaded(ctx, x, -F2 + 14, 16, 48, lit(x, 6), { frame: OAK, sill: shade(OAK, 0.12) });
    // The eaves overhang throws a shadow across the top storey.
    ctx.fillStyle = vgrad(ctx, -F2, -F2 + 12, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(-6, -F2, W + 12, 12);
    // Wrought-iron area railing either side of the door.
    ctx.fillStyle = '#17181c';
    for (let x = 4; x < W - 4; x += 3) { if (x > dx - 34 && x < dx + 34) continue; ctx.fillRect(x, -13, 0.7, 13); }
    ctx.fillRect(4, -13, dx - 38, 0.9); ctx.fillRect(dx + 34, -13, W - dx - 38, 0.9);
    for (let x = 4; x < W - 4; x += 15) { if (x > dx - 36 && x < dx + 36) continue; ctx.fillRect(x - 0.5, -15, 1.7, 15); }
  });

  // --- Hipped slate roof. The eaves overhang the walls by `e` tiles; the ridge
  // runs along the block at mid-depth, RISE above them. All four planes show
  // from this camera: the lit front slope, the right hip, and the darker back
  // slope and left hip beyond the ridge. ---
  const e = 0.18, E = H + 6, RISE = 80;
  const uL = -0.5 - e, uR = w - 0.5 + e, vF = 0.5 + e, vB = 0.5 - depth - e, hip = (vF - vB) / 2, vM = (vF + vB) / 2;
  const slopeZ = (v) => E + (RISE * (vF - v)) / (2 * hip); // height of the front slope at depth v
  const slopeV = (z) => vF - ((z - E) * 2 * hip) / RISE;  // depth where the front slope reaches z
  const FL = pt(uL, vF, E), FR = pt(uR, vF, E), BL = pt(uL, vB, E), BR = pt(uR, vB, E);
  const R0 = pt(uL + hip, vM, E + RISE), R1 = pt(uR - hip, vM, E + RISE);
  const run = Math.hypot(hip * HW, hip * HH + RISE), runBack = Math.hypot(hip * HW, RISE - hip * HH);
  slates(ctx, [BR, BL, R0, R1], BR, { x: -1, y: -0.5 }, unit(-hip * HW, hip * HH - RISE), runBack, shade(SLATE, -0.1));
  slates(ctx, [BL, FL, R0], BL, { x: -1, y: 0.5 }, unit(hip * HW, hip * HH - RISE), runBack, shade(SLATE, -0.06));
  slates(ctx, [FR, BR, R1], FR, { x: 1, y: -0.5 }, unit(-hip * HW, -hip * HH - RISE), run, shade(SLATE, -0.01));
  slates(ctx, [FL, FR, R1, R0], FL, { x: 1, y: 0.5 }, unit(hip * HW, -hip * HH - RISE), run, shade(SLATE, 0.1));
  // Fascia boards under the eaves, hip tiles up the corners, ridge tiles and iron finials.
  poly(ctx, [pt(uL, vF, E - 4), pt(uR, vF, E - 4), FR, FL], shade(OAK, 0.02));
  poly(ctx, [pt(uR, vF, E - 4), pt(uR, vB, E - 4), BR, FR], shade(OAK, -0.12));
  ctx.lineCap = 'round';
  for (const [a, b] of [[FL, R0], [BL, R0], [FR, R1], [BR, R1]]) {
    ctx.strokeStyle = shade(SLATE, -0.22); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.strokeStyle = shade(SLATE, -0.28); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(R0.x, R0.y - 0.5); ctx.lineTo(R1.x, R1.y - 0.5); ctx.stroke();
  ctx.setLineDash([3.2, 2.2]); ctx.strokeStyle = shade(SLATE, 0.16); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(R0.x, R0.y - 1.4); ctx.lineTo(R1.x, R1.y - 1.4); ctx.stroke(); ctx.setLineDash([]);
  ctx.lineCap = 'butt';
  for (const f of [R0, R1]) {
    ctx.fillStyle = '#1c1c22'; ctx.fillRect(f.x - 0.7, f.y - 13, 1.4, 13); ctx.fillRect(f.x - 3, f.y - 8.5, 6, 1);
    ctx.beginPath(); ctx.arc(f.x, f.y - 13.5, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9b656'; ctx.beginPath(); ctx.arc(f.x, f.y - 13.5, 1, 0, Math.PI * 2); ctx.fill();
  }

  // Chimney stacks rising through the front slope, lead-flashed where they meet
  // it, with stepped stone caps and two pots each.
  const chimney = (x0, vc) => {
    const cw = 12, cd = 0.28, u0 = x0 / HW - 0.5, u1 = u0 + cw / HW, vb = vc - cd;
    const zTop = E + RISE + 26, zF = slopeZ(vc), zB = slopeZ(vb);
    side(ctx, ox, oy, u1, vc, () => {
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, -zTop); ctx.lineTo(cd * HW, -zTop); ctx.lineTo(cd * HW, -zB); ctx.lineTo(0, -zF); ctx.closePath(); ctx.clip();
      brick(ctx, 0, -zTop, cd * HW, zTop - zF, shade(BRICK, -0.3)); ctx.restore();
      ctx.fillStyle = shade(STONE, -0.2); ctx.fillRect(-1.2, -zTop - 3, cd * HW + 2.4, 3); ctx.fillRect(-2.4, -zTop - 6.5, cd * HW + 4.8, 3.5);
    });
    flashing(ctx, pt(u1, vc, zF + 1.2), pt(u1, vb, zB + 1.2), 2.2);
    front(ctx, ox, oy, u0, vc, () => {
      brick(ctx, 0, -zTop, cw, zTop - zF, shade(BRICK, -0.08));
      ctx.fillStyle = shade(STONE, 0.02); ctx.fillRect(-1.2, -zTop - 3, cw + 2.4, 3); ctx.fillRect(-2.4, -zTop - 6.5, cw + 4.8, 3.5);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-1.2, -zTop, cw + 2.4, 1); ctx.fillRect(-2.4, -zTop - 3, cw + 4.8, 0.8);
      for (const px of [1.8, 6.8]) {
        ctx.fillStyle = '#6a4434'; ctx.fillRect(px, -zTop - 14.5, 3.6, 8);
        ctx.fillStyle = '#4a2e26'; ctx.fillRect(px - 0.5, -zTop - 15.5, 4.6, 1.8);
        ctx.fillStyle = '#1a1412'; ctx.fillRect(px + 0.8, -zTop - 15.5, 2, 0.9);
      }
      ctx.fillStyle = '#7f858e'; ctx.fillRect(-0.8, -zF - 3.5, cw + 1.6, 3.5);
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-0.8, -zF - 3.5, cw + 1.6, 0.8);
    });
  };
  chimney(30, -0.3); chimney(98, -0.3);

  // A gabled projection whose face stands at depth `vFace`: two slate slopes
  // run back to meet the main slope at the apex height, barge boards edge them
  // in front and lead lines the valleys.
  const gablet = (uMid, half, vFace, zEave, zApex, over) => {
    const vA = vFace + over, vMeet = slopeV(zApex);
    const A = pt(uMid, vA, zApex), M = pt(uMid, vMeet, zApex);
    const L = pt(uMid - half - 3 / HW, vA, zEave), Rr = pt(uMid + half + 3 / HW, vA, zEave);
    const along = unit(M.x - A.x, M.y - A.y);
    slates(ctx, [A, M, L], L, along, unit(A.x - L.x, A.y - L.y), Math.hypot(A.x - L.x, A.y - L.y), shade(SLATE, -0.06));
    slates(ctx, [A, M, Rr], Rr, along, unit(A.x - Rr.x, A.y - Rr.y), Math.hypot(A.x - Rr.x, A.y - Rr.y), shade(SLATE, 0.06));
    flashing(ctx, L, M, 2.2); flashing(ctx, Rr, M, 2.2);
    ctx.lineCap = 'round';
    for (const b of [L, Rr]) {
      ctx.strokeStyle = OAK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,230,190,0.22)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(A.x - 0.6, A.y - 0.6); ctx.lineTo(b.x - 0.6, b.y - 0.6); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = OAK; ctx.fillRect(A.x - 0.8, A.y - 8, 1.6, 14);
    ctx.fillStyle = '#d9b656'; ctx.beginPath(); ctx.arc(A.x, A.y - 8.5, 1.6, 0, Math.PI * 2); ctx.fill();
  };

  // Three half-timbered cross gables with a lancet light each.
  const gw = 44, gh = 58;
  for (const gx of [8, W / 2 - 22, W - 52]) {
    front(ctx, ox, oy, -0.5, 0.5, () => {
      ctx.save(); ctx.beginPath(); ctx.moveTo(gx - 1, -H + 1); ctx.lineTo(gx + gw + 1, -H + 1); ctx.lineTo(gx + gw / 2, -H - gh); ctx.closePath(); ctx.clip();
      ctx.fillStyle = vgrad(ctx, -H - gh, -H, [[0, shade(PLASTER, 0.04)], [1, shade(PLASTER, -0.06)]]); ctx.fillRect(gx - 1, -H - gh, gw + 2, gh + 1);
      ctx.fillStyle = OAK;
      for (const sx of [gx + 10, gx + gw / 2, gx + gw - 10]) ctx.fillRect(sx - 1.4, -H - gh, 2.8, gh);
      ctx.fillRect(gx - 1, -H - 20, gw + 2, 2.6); ctx.fillRect(gx - 1, -H - 3, gw + 2, 4);
      ctx.strokeStyle = OAK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx + 3, -H - 3); ctx.lineTo(gx + 10, -H - 20); ctx.moveTo(gx + gw - 3, -H - 3); ctx.lineTo(gx + gw - 10, -H - 20); ctx.stroke();
      ctx.restore();
      leaded(ctx, gx + gw / 2 - 5, -H - 46, 10, 26, lit(gx, 7), { frame: OAK, arch: true });
    });
    gablet((gx + gw / 2) / HW - 0.5, gw / 2 / HW, 0.5, E, H + gh, e);
  }

  // A small dormer on the front slope between the first two gables.
  {
    const dxl = 52, dw = 16, vD = 0.2, zb = slopeZ(vD), zE = zb + 15, zA = zE + 9;
    const uM = (dxl + dw / 2) / HW - 0.5, uRr = (dxl + dw) / HW - 0.5;
    poly(ctx, [pt(uRr, vD, zb), pt(uRr, vD, zE), pt(uRr, slopeV(zE), zE)], shade(PLASTER, -0.3));
    front(ctx, ox, oy, -0.5, vD, () => {
      ctx.fillStyle = shade(PLASTER, -0.04); ctx.fillRect(dxl, -zE, dw, zE - zb);
      ctx.fillStyle = OAK; ctx.fillRect(dxl, -zE, 2, zE - zb); ctx.fillRect(dxl + dw - 2, -zE, 2, zE - zb);
      leaded(ctx, dxl + 3.5, -zE + 3, 9, 9, true, { frame: OAK });
      ctx.fillStyle = shade(PLASTER, 0.02); ctx.beginPath(); ctx.moveTo(dxl - 1, -zE); ctx.lineTo(dxl + dw + 1, -zE); ctx.lineTo(dxl + dw / 2, -zA); ctx.closePath(); ctx.fill();
      ctx.fillStyle = OAK; ctx.fillRect(dxl, -zE - 1.2, dw, 2);
    });
    gablet(uM, dw / 2 / HW, vD, zE, zA, 0.06);
  }

  // Corner turret: a round brick drum under a conical slate cap, its lights
  // following the storeys.
  const base = pt(w - 0.5, 0.5, 0), T = H + 30;
  const tg = ctx.createLinearGradient(base.x - 13, 0, base.x + 13, 0);
  tg.addColorStop(0, shade(BRICK, 0.06)); tg.addColorStop(0.55, shade(BRICK, -0.04)); tg.addColorStop(1, shade(BRICK, -0.24));
  ctx.fillStyle = tg; ctx.fillRect(base.x - 13, base.y - T, 26, T);
  ctx.beginPath(); ctx.ellipse(base.x, base.y, 13, 6.5, 0, 0, Math.PI); ctx.fill();
  const sg = ctx.createLinearGradient(base.x - 13, 0, base.x + 13, 0);
  sg.addColorStop(0, shade(STONE, 0.02)); sg.addColorStop(1, shade(STONE, -0.22));
  ctx.fillStyle = sg; ctx.fillRect(base.x - 13, base.y - 36, 26, 36);
  for (const [top, hgt] of [[100, 62], [F1 - 15, 50], [F2 - 14, 48]]) for (const cx of [base.x - 9, base.x + 1]) leaded(ctx, cx, base.y - top, 6, hgt, lit(top, cx), { frame: shade(STONE, -0.02) });
  for (const y of [G, F1]) { ctx.fillStyle = shade(STONE, 0.08); ctx.fillRect(base.x - 14, base.y - y - 2, 28, 3); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(base.x - 14, base.y - y + 1, 28, 1.2); }
  ctx.fillStyle = shade(STONE, 0.1); ctx.fillRect(base.x - 15, base.y - T - 3, 30, 3);
  const cap = ctx.createLinearGradient(base.x - 17, 0, base.x + 17, 0);
  cap.addColorStop(0, shade(SLATE, 0.14)); cap.addColorStop(0.5, shade(SLATE, 0.02)); cap.addColorStop(1, shade(SLATE, -0.22));
  const cone = () => { ctx.beginPath(); ctx.moveTo(base.x - 17, base.y - T - 3); ctx.lineTo(base.x + 17, base.y - T - 3); ctx.lineTo(base.x, base.y - T - 92); ctx.closePath(); };
  ctx.fillStyle = cap; cone(); ctx.fill();
  ctx.save(); cone(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; for (let y = base.y - T - 8; y > base.y - T - 92; y -= 5) ctx.fillRect(base.x - 17, y, 34, 0.7);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (const k of [-0.5, -0.25, 0.25, 0.5]) { ctx.beginPath(); ctx.moveTo(base.x, base.y - T - 92); ctx.lineTo(base.x + k * 34, base.y - T - 3); ctx.lineTo(base.x + k * 34 + 0.8, base.y - T - 3); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#1c1c22'; ctx.fillRect(base.x - 0.7, base.y - T - 106, 1.4, 15);
  ctx.fillStyle = '#d9b656'; ctx.beginPath(); ctx.arc(base.x, base.y - T - 107, 2, 0, Math.PI * 2); ctx.fill();
}

// ---------------------------------------------------------------------------
// The Supreme Court: Cass Gilbert's marble temple front. Two wings of
// pilasters flank a portico of sixteen Corinthian columns in two rows, under
// the architrave EQUAL JUSTICE UNDER LAW and a sculpted pediment. Forty-four
// steps climb from The Judicial Dome to the bronze doors. The flags and Fraser's
// seated statues are street props so they animate and can be read.
// ---------------------------------------------------------------------------
const COURT = { w: 11, depth: 3, height: 250, wall: 160 };
function column(ctx, x, yTop, h, r, color) {
  const g = ctx.createLinearGradient(x - r, 0, x + r, 0);
  g.addColorStop(0, shade(color, 0.08)); g.addColorStop(0.45, shade(color, 0.02)); g.addColorStop(1, shade(color, -0.2));
  ctx.fillStyle = g; ctx.fillRect(x - r, yTop, r * 2, h);
  ctx.fillStyle = 'rgba(0,0,0,0.1)'; for (let fx = x - r + 1; fx < x + r; fx += 1.6) ctx.fillRect(fx, yTop + 3, 0.4, h - 6);
  ctx.fillStyle = shade(color, 0.1); ctx.fillRect(x - r - 1.6, yTop - 3.5, r * 2 + 3.2, 3.5); ctx.fillRect(x - r - 1.2, yTop + h, r * 2 + 2.4, 3);
  ctx.fillStyle = shade(color, -0.04); ctx.fillRect(x - r - 0.8, yTop, r * 2 + 1.6, 2);
}
// A seated or standing marble figure for the pediment group, `s` tall.
function pedimentFigure(ctx, x, base, s, color, seated) {
  ctx.fillStyle = shade(color, -0.22);
  ctx.fillRect(x - s * 0.34 + 1.2, base - s * 0.62 + 1, s * 0.68, s * 0.62);
  ctx.fillStyle = color;
  if (seated) { ctx.fillRect(x - s * 0.36, base - s * 0.5, s * 0.72, s * 0.5); ctx.fillRect(x - s * 0.22, base - s * 0.8, s * 0.44, s * 0.32); }
  else { ctx.beginPath(); ctx.moveTo(x - s * 0.3, base); ctx.lineTo(x + s * 0.3, base); ctx.lineTo(x + s * 0.18, base - s * 0.78); ctx.lineTo(x - s * 0.18, base - s * 0.78); ctx.closePath(); ctx.fill(); }
  ctx.beginPath(); ctx.arc(x, base - (seated ? s * 0.9 : s * 0.88), s * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shade(color, 0.1); ctx.fillRect(x - s * 0.2, base - (seated ? s * 0.6 : s * 0.6), s * 0.12, s * 0.3);
}
// `stepsTo` is how far (in tiles, from the anchor row) the forty-four steps
// reach: .94 keeps them on the avenue's back row; the plaza runs them to 1.5.
function paintCourt(ctx, ox, oy, { stepsTo = 0.94 } = {}) {
  const { w, depth, wall: H } = COURT, W = w * HW, D = depth * HW;
  const MARBLE = '#e3dccb', TERRACE = 14, ATTIC = 40;
  const px0 = W / 2 - 80, pw = 160;
  // East flank: a plain marble wall with pilasters, two tiers of windows and the cornice.
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    stone(ctx, 0, -H, D, H, shade(MARBLE, -0.14), 9);
    stone(ctx, 0, -TERRACE - 22, D, TERRACE + 22, shade(MARBLE, -0.2), 6);
    windows(ctx, 14, -H + 36, 3, 1, 10, 60, 18, 0, { seed: 4, lit: 0.45, frame: shade(MARBLE, -0.08), sill: shade(MARBLE, -0.02) });
    for (const x of [6, 34, 62, 90]) column(ctx, x, -H + 16, H - 56, 2.6, shade(MARBLE, -0.12));
    ctx.fillStyle = shade(MARBLE, -0.08); ctx.fillRect(0, -H - 2, D, 14);
    for (let x = 2; x < D; x += 5) { ctx.fillStyle = shade(MARBLE, -0.16); ctx.fillRect(x, -H + 8, 2, 3); }
    ctx.fillStyle = shade(MARBLE, -0.04); ctx.fillRect(0, -H - 8, D, 3);
  });
  // Flat roof, then the attic block that rises behind the pediment.
  poly(ctx, [P(ox, oy, -0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5 - depth, H), P(ox, oy, -0.5, 0.5 - depth, H)], shade(MARBLE, -0.24));
  const au0 = (px0 - 10) / HW - 0.5, au1 = (px0 + pw + 10) / HW - 0.5, av = 0.5 - 0.3, ad = 1.4;
  side(ctx, ox, oy, au1, av, () => { stone(ctx, 0, -H - ATTIC, ad * HW, ATTIC, shade(MARBLE, -0.22), 9); ctx.fillStyle = shade(MARBLE, -0.14); ctx.fillRect(0, -H - ATTIC - 4, ad * HW, 5); });
  poly(ctx, [P(ox, oy, au0, av, H + ATTIC), P(ox, oy, au1, av, H + ATTIC), P(ox, oy, au1, av - ad, H + ATTIC), P(ox, oy, au0, av - ad, H + ATTIC)], shade(MARBLE, -0.3));
  front(ctx, ox, oy, au0, av, () => { stone(ctx, 0, -H - ATTIC, au1 * HW - au0 * HW, ATTIC, shade(MARBLE, -0.1), 9); ctx.fillStyle = shade(MARBLE, 0.02); ctx.fillRect(-1, -H - ATTIC - 4, (au1 - au0) * HW + 2, 5); });

  front(ctx, ox, oy, -0.5, 0.5, () => {
    stone(ctx, 0, -H, W, H, MARBLE, 9);
    // Terrace base: a darker rusticated plinth the whole width.
    stone(ctx, 0, -TERRACE - 20, W, TERRACE + 20, shade(MARBLE, -0.1), 6);
    ctx.fillStyle = shade(MARBLE, 0.08); ctx.fillRect(0, -TERRACE - 22, W, 3);
    // Wings: pilasters between two tiers of tall windows, a frieze and a dentil cornice.
    for (const wx of [0, W - px0]) {
      for (let i = 0; i < 2; i++) {
        windows(ctx, wx + 20 + i * 36, -H + 34, 1, 1, 14, 50, 0, 0, { seed: wx + i, lit: 0.55, frame: shade(MARBLE, -0.08), sill: shade(MARBLE, -0.02) });
        windows(ctx, wx + 20 + i * 36, -H + 92, 1, 1, 14, 32, 0, 0, { seed: wx + i + 3, lit: 0.5, frame: shade(MARBLE, -0.08), sill: shade(MARBLE, -0.02) });
      }
      for (const px of [8, 44, 80]) column(ctx, wx + px, -H + 18, H - 60, 2.8, MARBLE);
    }
    ctx.fillStyle = shade(MARBLE, 0.05); ctx.fillRect(-2, -H - 2, W + 4, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(-2, -H + 14, W + 4, 1.4);
    for (let x = 1; x < W; x += 4) { ctx.fillStyle = shade(MARBLE, -0.12); ctx.fillRect(x, -H + 9, 2, 3); }
    ctx.fillStyle = shade(MARBLE, 0.1); ctx.fillRect(-1, -H - 6, W + 2, 4);
    // Portico: the recessed back wall, the bronze doors, then two rows of columns.
    ctx.fillStyle = shade(MARBLE, -0.26); ctx.fillRect(px0, -H + 14, pw, H - 14 - TERRACE);
    ctx.fillStyle = shade(MARBLE, -0.32); ctx.fillRect(px0, -H + 14, pw, 6);
    windows(ctx, px0 + 18, -H + 44, 2, 1, 16, 70, 108, 0, { seed: 77, lit: 0.85, frame: shade(MARBLE, -0.2) });
    const dx = W / 2, dh = DOOR_H;
    ctx.fillStyle = shade(MARBLE, -0.05); ctx.fillRect(dx - 28, -TERRACE - dh - 12, 56, dh + 12);
    ctx.fillStyle = shade(MARBLE, 0.04); ctx.fillRect(dx - 30, -TERRACE - dh - 14, 60, 5);
    ctx.fillStyle = '#3a2a16'; ctx.fillRect(dx - 24, -TERRACE - dh - 4, 48, dh + 4);
    ctx.fillStyle = '#7a5a2c'; ctx.fillRect(dx - 22, -TERRACE - dh, 21.3, dh); ctx.fillRect(dx + 0.7, -TERRACE - dh, 21.3, dh);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; for (let r = 0; r < 4; r++) for (const x of [dx - 19, dx + 3.7]) ctx.fillRect(x, -TERRACE - dh + 5 + r * 22, 15.3, 17);
    ctx.fillStyle = 'rgba(255,221,150,0.75)'; ctx.fillRect(dx - 0.7, -TERRACE - dh, 1.4, dh);
    ctx.fillStyle = '#d9b656'; ctx.fillRect(dx - 4.6, -TERRACE - 50, 1.4, 6); ctx.fillRect(dx + 3.2, -TERRACE - 50, 1.4, 6);
    const cols = [8, 27, 46, 65, 95, 114, 133, 152], top = -H + 20, colH = H - 20 - TERRACE - 6;
    for (const cx of cols) column(ctx, px0 + cx + 5, top + 2, colH, 3.8, shade(MARBLE, -0.18));
    for (const cx of cols) column(ctx, px0 + cx, top, colH + 2, 4.6, shade(MARBLE, 0.04));
    // Architrave, frieze and cornice over the portico.
    ctx.fillStyle = shade(MARBLE, 0.07); ctx.fillRect(px0 - 6, -H - 4, pw + 12, 20);
    ctx.fillStyle = shade(MARBLE, -0.06); ctx.fillRect(px0 - 6, -H + 10, pw + 12, 1.2);
    ctx.fillStyle = '#4b4438'; ctx.font = 'bold 7.4px Georgia'; ctx.textAlign = 'center'; ctx.fillText('EQUAL JUSTICE UNDER LAW', W / 2, -H + 9.4);
    ctx.fillStyle = shade(MARBLE, 0.12); ctx.fillRect(px0 - 9, -H - 7, pw + 18, 4);
    // Pediment with the sculpture group: Liberty Enthroned, guarded by Order
    // and Authority, with the figures shrinking toward the corners.
    const pb = -H - 7, apex = pb - 42;
    ctx.fillStyle = shade(MARBLE, 0.06); ctx.beginPath(); ctx.moveTo(px0 - 10, pb); ctx.lineTo(px0 + pw + 10, pb); ctx.lineTo(W / 2, apex); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(MARBLE, -0.18); ctx.beginPath(); ctx.moveTo(px0 + 2, pb - 4); ctx.lineTo(px0 + pw - 2, pb - 4); ctx.lineTo(W / 2, apex + 10); ctx.closePath(); ctx.fill();
    pedimentFigure(ctx, W / 2, pb - 5, 26, shade(MARBLE, 0.1), true);
    const group = [[22, 21, false], [42, 16, true], [60, 12, true], [74, 8, true]];
    for (const [d, s, seated] of group) for (const sgn of [-1, 1]) pedimentFigure(ctx, W / 2 + sgn * d, pb - 5, s, shade(MARBLE, 0.08), seated);
    ctx.fillStyle = shade(MARBLE, 0.12); ctx.beginPath(); ctx.moveTo(px0 - 12, pb - 1); ctx.lineTo(W / 2, apex - 3); ctx.lineTo(W / 2, apex + 1); ctx.lineTo(px0 - 6, pb + 1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px0 + pw + 12, pb - 1); ctx.lineTo(W / 2, apex - 3); ctx.lineTo(W / 2, apex + 1); ctx.lineTo(px0 + pw + 6, pb + 1); ctx.closePath(); ctx.fill();
    for (const [x, h] of [[W / 2, 8], [px0 - 8, 6], [px0 + pw + 8, 6]]) { ctx.fillStyle = shade(MARBLE, 0.1); ctx.fillRect(x - 2.5, (x === W / 2 ? apex : pb) - h, 5, h); }
    ctx.textAlign = 'start';
  });
  // Forty-four steps in two flights with a landing, between low cheek walls.
  const u0 = 2.5, u1 = 7.5, v0 = 0.5, v1 = stepsTo, span = v1 - v0, vL0 = v0 + span * 0.36, vL1 = v0 + span * 0.55;
  const tread = (va, vb, za, zb, i) => {
    poly(ctx, [P(ox, oy, u0, va, za), P(ox, oy, u1, va, za), P(ox, oy, u1, vb, za), P(ox, oy, u0, vb, za)], shade(MARBLE, i % 2 ? 0.02 : 0.07));
    if (zb < za) poly(ctx, [P(ox, oy, u0, vb, za), P(ox, oy, u1, vb, za), P(ox, oy, u1, vb, zb), P(ox, oy, u0, vb, zb)], shade(MARBLE, -0.16));
  };
  const zL = TERRACE * 0.46;
  for (let i = 0; i < 20; i++) { const k0 = i / 20, k1 = (i + 1) / 20; tread(v0 + (vL0 - v0) * k0, v0 + (vL0 - v0) * k1, TERRACE - (TERRACE - zL) * k0, TERRACE - (TERRACE - zL) * k1, i); }
  tread(vL0, vL1, zL, zL, 1);
  for (let i = 0; i < 24; i++) { const k0 = i / 24, k1 = (i + 1) / 24; tread(vL1 + (v1 - vL1) * k0, vL1 + (v1 - vL1) * k1, zL - zL * k0, zL - zL * k1, i); }
  for (const [a, b] of [[u0 - 0.24, u0], [u1, u1 + 0.24]]) {
    poly(ctx, [P(ox, oy, a, v0, TERRACE + 4), P(ox, oy, b, v0, TERRACE + 4), P(ox, oy, b, v1, 3), P(ox, oy, a, v1, 3)], shade(MARBLE, 0.04));
    poly(ctx, [P(ox, oy, a, v1, 3), P(ox, oy, b, v1, 3), P(ox, oy, b, v1, 0), P(ox, oy, a, v1, 0)], shade(MARBLE, -0.14));
    poly(ctx, [P(ox, oy, b, v0, TERRACE + 4), P(ox, oy, b, v1, 3), P(ox, oy, b, v1, 0), P(ox, oy, b, v0, 0)], shade(MARBLE, -0.2));
  }
}

// ---------------------------------------------------------------------------
// Juris Barber Shop: a teal clapboard front under a framed sign and a
// red-and-cream check band, with the striped pole beside a glazed door.
// ---------------------------------------------------------------------------
const BARBER = { w: 3, depth: 2, height: 165, wall: 150 };
function paintBarber(ctx, ox, oy) {
  const { w, depth: d, wall: h } = BARBER, width = w * HW;
  side(ctx, ox, oy, w - .5, .5, () => {
    brick(ctx, 0, -h, d * HW, h, '#765644');
    windows(ctx, 12, -100, 2, 1, 14, 60, 9, 0, { seed: 9, frame: '#524333', sill: '#9a8468' });
  });
  poly(ctx, [P(ox,oy,-.5,.5,h), P(ox,oy,w-.5,.5,h), P(ox,oy,w-.5,.5-d,h), P(ox,oy,-.5,.5-d,h)], '#554f43');
  front(ctx, ox, oy, -.5, .5, () => {
    ctx.fillStyle = '#234740'; ctx.fillRect(0, -h, width, h);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = -h + 6; y < 0; y += 6) ctx.fillRect(0, y, width, 0.6);
    ctx.fillStyle = '#c9ae6a'; ctx.fillRect(-2, -h-3, width+4, 4);
    ctx.strokeStyle = '#c9ae6a'; ctx.lineWidth = 1; ctx.strokeRect(4, -140, width-8, 22);
    ctx.fillStyle = '#f2dba1'; ctx.textAlign = 'center'; ctx.font = 'bold 11px Georgia'; ctx.fillText('JURIS BARBER SHOP', width/2, -125);
    for (let x = 3; x < width-3; x += 10) { ctx.fillStyle = x%20 === 3 ? '#ede4cc' : '#8a3935'; ctx.fillRect(x,-112,10,7); }
    // Shop window with a customer in the chair and the price card.
    ctx.fillStyle = '#5d4333'; ctx.fillRect(74, -103, 50, 72);
    ctx.fillStyle = vgrad(ctx, -100, -34, [[0,'#eadbb6'],[1,'#9e7656']]); ctx.fillRect(76, -100, 46, 66);
    ctx.fillStyle = 'rgba(40,25,15,0.5)'; ctx.fillRect(84, -62, 10, 28); ctx.beginPath(); ctx.arc(89, -66, 4.5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(76, -100, 16, 66);
    ctx.fillStyle = '#5d4333'; ctx.font = 'italic bold 8px Georgia'; ctx.fillText('Haircuts', 103,-84);
    ctx.font = '6px Georgia'; ctx.fillText('100 GOLD',103,-75);
    // Glazed door in front of the entrance tile.
    ctx.fillStyle = '#795443'; ctx.fillRect(26,-DOOR_H-3,44,DOOR_H+3);
    ctx.fillStyle = '#b9d0be'; ctx.fillRect(30,-DOOR_H+3,36,50);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(30,-DOOR_H+3,14,50);
    ctx.fillStyle = '#4a3328'; ctx.fillRect(30,-38,36,30); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(33,-35,30,24);
    ctx.fillStyle = '#d3b26b'; ctx.fillRect(61,-48,3,7);
    ctx.fillStyle = '#3f6a60'; ctx.font = 'bold 4.5px Georgia'; ctx.fillText('OPEN', 48, -DOOR_H + 13);
    // The pole: slanted enamel stripes clipped to the cylinder, brass caps, a wall bracket.
    ctx.fillStyle = '#3a3a3a'; ctx.fillRect(13,-104,2,6); ctx.fillRect(13,-42,2,8); ctx.fillRect(10,-36,8,2);
    ctx.save(); ctx.beginPath(); ctx.rect(10,-96,8,52); ctx.clip();
    ctx.fillStyle = '#f3eee0'; ctx.fillRect(10,-96,8,52);
    for (let y=-104; y<-36; y+=12) {
      ctx.strokeStyle = '#ae4842'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8,y); ctx.lineTo(21,y-8); ctx.stroke();
      ctx.strokeStyle = '#345978'; ctx.beginPath(); ctx.moveTo(8,y+5); ctx.lineTo(21,y-3); ctx.stroke();
    }
    ctx.restore(); ctx.fillStyle = '#c5a464'; ctx.fillRect(9,-99,10,4); ctx.fillRect(9,-45,10,4);
    ctx.textAlign = 'start';
  });
}

// ---------------------------------------------------------------------------
// The cafe's fallback storefront while the greenhouse loads.
// ---------------------------------------------------------------------------
const TAVERN = { w: 5, depth: 2, height: 300, wall: 220 };
const STEAKHOUSE = { w: 4, depth: 2, height: 170, wall: 150 };
function paintSteakhouse(ctx, ox, oy) {
  const W = STEAKHOUSE.w * HW, H = STEAKHOUSE.wall;
  side(ctx, ox, oy, 3.5, 0.5, () => { brick(ctx, 0, -H, HW * 2, H, '#56372f'); windows(ctx, 12, -100, 2, 1, 12, 56, 12, 0, { seed: 12, lit: 0.5, frame: '#2e1c17' }); });
  poly(ctx, [P(ox,oy,-.5,.5,H), P(ox,oy,3.5,.5,H), P(ox,oy,3.5,-1.5,H), P(ox,oy,-.5,-1.5,H)], '#402b26');
  front(ctx, ox, oy, -.5, .5, () => {
    brick(ctx, 0, -H, W, H, '#864f3e');
    ctx.fillStyle = '#42251e'; ctx.fillRect(0,-124,W,124);
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; for (let y = -120; y < 0; y += 8) ctx.fillRect(0, y, W, 0.6);
    ctx.fillStyle = '#c29351'; ctx.fillRect(-1,-125,W+2,3); ctx.fillRect(0,-106,W,2);
    ctx.fillStyle = '#d8b974'; ctx.textAlign = 'center'; ctx.font = 'bold 11px Georgia';
    ctx.fillText('MOTHERSHIP CAFE',W/2,-111,W-8);
    ctx.fillStyle='#692e2e'; ctx.fillRect(0,-104,W,6);
    for (const [x,w] of [[6,46],[108,16]]) {
      ctx.fillStyle = vgrad(ctx,-100,-34,[[0,'#4a4741'],[.55,'#a77748'],[1,'#6a4936']]);
      ctx.fillRect(x,-100,w,66);
      ctx.strokeStyle='#b69865'; ctx.lineWidth = 1; ctx.strokeRect(x,-100,w,66);
      if (w > 30) {
        ctx.fillStyle='rgba(30,15,10,0.55)'; for (const px of [x+12, x+34]) { ctx.beginPath(); ctx.arc(px,-62,4,0,Math.PI*2); ctx.fill(); ctx.fillRect(px-5,-58,10,14); }
        ctx.fillStyle='rgba(255,200,120,0.9)'; ctx.fillRect(x+21,-70,5,3);
        ctx.fillStyle='#dfbd7d'; ctx.font='italic 7px Georgia'; ctx.fillText('Vegan Kitchen',x+w/2,-82);
      } else { ctx.fillStyle='#dfbd7d'; ctx.font='italic 5px Georgia'; ctx.fillText('Bar',x+w/2,-82); }
      ctx.fillStyle='#b69865'; ctx.fillRect(x-1,-32,w+2,2);
    }
    // Door in front of the entrance tile: dark oak, glazed above, under a copper canopy.
    ctx.fillStyle='#281d18'; ctx.fillRect(60,-DOOR_H-4,44,DOOR_H+4);
    ctx.fillStyle='#5a3a2a'; ctx.fillRect(63,-DOOR_H,38,DOOR_H);
    ctx.fillStyle = vgrad(ctx,-DOOR_H+4,-44,[[0,'#9a8266'],[1,'#6c5240']]); ctx.fillRect(66,-DOOR_H+4,32,46);
    ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(66,-34,32,26);
    ctx.fillStyle='#ddb779'; ctx.fillRect(79,-50,1.8,9); ctx.fillRect(83.2,-50,1.8,9);
    ctx.fillStyle='#c29351'; ctx.fillRect(56,-DOOR_H-10,52,4); ctx.fillStyle='rgba(0,0,0,0.3)'; ctx.fillRect(56,-DOOR_H-6,52,2);
    // Lanterns on the canopy posts.
    for (const lx of [57, 107]) { ctx.fillStyle='rgba(255,190,100,0.2)'; ctx.beginPath(); ctx.arc(lx,-DOOR_H-18,8,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#2a1c16'; ctx.fillRect(lx-2.5,-DOOR_H-24,5,1.5); ctx.fillStyle='rgba(255,200,110,0.95)'; ctx.fillRect(lx-2,-DOOR_H-22,4,7); }
    ctx.textAlign='start';
  });
}

// ---------------------------------------------------------------------------
// Shannon’s: an old cast-iron and brick tavern. A pub floor of plate glass and
// a tall door under a striped awning, the neon sign on the flat above.
// ---------------------------------------------------------------------------
function paintTavern(ctx, ox, oy) {
  const { w, depth, wall: H } = TAVERN, W = w * HW, D = depth * HW;
  const BRICK = '#5b3a34', IRON = '#1e2b2a', G = STOREY;
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    brick(ctx, 0, -H, D, H, shade(BRICK, -0.12));
    windows(ctx, 10, -H + 26, 2, 1, 12, 50, 18, 0, { seed: 61, lit: 0.4, arch: true, frame: '#2b1d1a', sill: '#8a7a66' });
    windows(ctx, 10, -100, 2, 1, 12, 58, 18, 0, { seed: 62, lit: 0.5, frame: '#2b1d1a', sill: '#8a7a66' });
    // Faded painted sign between the storeys.
    ctx.fillStyle = 'rgba(243,233,210,0.2)'; ctx.fillRect(6, -140, D - 12, 26);
    ctx.fillStyle = 'rgba(243,233,210,0.5)'; ctx.font = 'bold 6.5px Georgia'; ctx.fillText('ALES · WINES', 10, -127); ctx.font = '4.5px Georgia'; ctx.fillText('EST. 1888', 20, -118);
  });
  poly(ctx, [P(ox, oy, -0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5 - depth, H), P(ox, oy, -0.5, 0.5 - depth, H)], '#2a2422');
  front(ctx, ox, oy, -0.5, 0.5, () => {
    brick(ctx, 0, -H, W, H, BRICK);
    windows(ctx, 12, -H + 26, 5, 1, 14, 52, 16, 0, { seed: 17, lit: 0.5, arch: true, frame: '#2b1d1a', sill: '#8a7a66' });
    // Bracketed cornice.
    ctx.fillStyle = '#3a2a26'; ctx.fillRect(-2, -H - 5, W + 4, 10);
    for (let x = 2; x < W; x += 7) { ctx.fillStyle = '#241816'; ctx.fillRect(x, -H + 5, 3, 5); }
    // Cast-iron shopfront: glowing plate glass over panelled stall risers.
    ctx.fillStyle = IRON; ctx.fillRect(0, -G, W, G);
    const bays = [[6, 50], [104, 50]];
    ctx.fillStyle = vgrad(ctx, -100, -30, [[0, 'rgba(255,196,110,0.95)'], [1, 'rgba(190,96,48,0.9)']]);
    for (const [bx, bw] of bays) ctx.fillRect(bx, -100, bw, 70);
    for (const [bx, bw] of bays) {
      // Bottles on the back shelf, patrons at the bar, the bar top.
      ctx.fillStyle = 'rgba(30,18,12,0.55)';
      for (let i = 0; i < 7; i++) ctx.fillRect(bx + 4 + i * (bw - 8) / 6.5, -92, 2.2, 8);
      ctx.fillRect(bx, -84, bw, 0.8);
      for (let i = 0; i < 3; i++) { const x = bx + 9 + i * (bw - 18) / 2; ctx.beginPath(); ctx.arc(x, -66, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 5.5, -61, 11, 31); }
      ctx.fillRect(bx, -56, bw, 1.2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(bx, -100, bw * 0.35, 70);
      ctx.fillStyle = '#243533'; ctx.fillRect(bx, -28, bw, 28); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(bx + 3, -25, bw - 6, 20);
    }
    for (const x of [0, 32, 128, 160]) { ctx.fillStyle = '#2c3d3b'; ctx.fillRect(x - 1.5, -G, 3, G); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x - 1.5, -G, 0.8, G); }
    ctx.fillStyle = '#2c3d3b'; ctx.fillRect(0, -104, W, 2);
    // Door in front of the entrance tile: glazed above, brass kick plate below.
    ctx.fillStyle = '#2c3d3b'; ctx.fillRect(56, -DOOR_H - 4, 48, DOOR_H + 4);
    ctx.fillStyle = '#3d2417'; ctx.fillRect(60, -DOOR_H, 40, DOOR_H);
    ctx.fillStyle = 'rgba(255,196,110,0.8)'; ctx.fillRect(64, -DOOR_H + 5, 32, 40);
    ctx.fillStyle = 'rgba(30,18,12,0.5)'; ctx.fillRect(79.3, -DOOR_H + 5, 1.4, 40);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(64, -44, 32, 30);
    ctx.fillStyle = '#d9b656'; ctx.fillRect(92, -50, 1.6, 8); ctx.fillRect(60, -8, 40, 5);
    // Striped awning over the windows and door.
    for (let i = 0; i < 20; i++) { ctx.fillStyle = i % 2 ? '#7a2a34' : '#e8dcc2'; ctx.fillRect(i * 8, -112, 8, 10); }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, -102, W, 1.5);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, -112, W, 1);
    // Sign board on the first-floor wall (the tubes glow live).
    ctx.fillStyle = '#141012'; ctx.fillRect(W / 2 - 60, -140, 120, 22);
    ctx.strokeStyle = '#3a2f33'; ctx.lineWidth = 0.8; ctx.strokeRect(W / 2 - 60, -140, 120, 22);
  });
  // Rooftop water tank on timber legs.
  const r = P(ox, oy, 1.2, -0.6, H);
  ctx.fillStyle = '#2b2320'; for (const dx of [-9, 9]) ctx.fillRect(r.x + dx - 1, r.y - 14, 2, 14);
  const wg = ctx.createLinearGradient(r.x - 12, 0, r.x + 12, 0); wg.addColorStop(0, '#8a6a4a'); wg.addColorStop(1, '#4a3626');
  ctx.fillStyle = wg; ctx.fillRect(r.x - 12, r.y - 38, 24, 24);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; for (const y of [-32, -22]) ctx.fillRect(r.x - 12, r.y + y, 24, 1);
  ctx.fillStyle = '#3a2c22'; ctx.beginPath(); ctx.moveTo(r.x - 14, r.y - 38); ctx.lineTo(r.x + 14, r.y - 38); ctx.lineTo(r.x, r.y - 50); ctx.closePath(); ctx.fill();
}
function liveTavern(ctx, ox, oy, t) {
  const { w } = TAVERN, W = w * HW;
  front(ctx, ox, oy, -0.5, 0.5, () => {
    const flicker = Math.sin(t * 31) > 0.96 ? 0.45 : 1;
    ctx.save();
    ctx.shadowColor = `rgba(255,70,150,${0.9 * flicker})`; ctx.shadowBlur = 10;
    ctx.fillStyle = `rgba(255,170,205,${flicker})`; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('SHANNON’S', W / 2, -124);
    ctx.shadowColor = 'rgba(80,230,255,0.9)'; ctx.strokeStyle = 'rgba(160,240,255,0.95)'; ctx.lineWidth = 1;
    ctx.strokeRect(W / 2 - 57, -137.5, 114, 17);
    ctx.restore(); ctx.textAlign = 'start';
    // The pub light breathing in the plate glass.
    ctx.fillStyle = `rgba(255,190,110,${0.08 + 0.05 * Math.sin(t * 0.9)})`;
    for (const bx of [6, 104]) ctx.fillRect(bx, -100, 50, 70);
  });
  // A hologram of a tilted cocktail glass turning above the sign.
  const h = P(ox, oy, 2, 0.75, 158 + Math.sin(t * 1.4) * 3);
  const squeeze = Math.cos(t * 1.1);
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(squeeze, 1);
  ctx.strokeStyle = 'rgba(120,240,255,0.85)'; ctx.lineWidth = 1.3; ctx.shadowColor = 'rgba(80,230,255,0.9)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(-9, -10); ctx.lineTo(9, -10); ctx.lineTo(0, 1); ctx.closePath(); ctx.moveTo(0, 1); ctx.lineTo(0, 10); ctx.moveTo(-5, 10); ctx.lineTo(5, 10); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(120,240,255,0.08)';
  ctx.beginPath(); ctx.moveTo(h.x - 14, h.y - 14); ctx.lineTo(h.x + 14, h.y - 14); ctx.lineTo(h.x + 3, h.y + 30); ctx.lineTo(h.x - 3, h.y + 30); ctx.closePath(); ctx.fill();
}

// ---------------------------------------------------------------------------
// The Juris Data Center: a windowless panel box with a plant screen, rooftop
// chillers and a lit canopy over the only door.
// ---------------------------------------------------------------------------
const DATACENTER = { w: 6, depth: 2.2, height: 270, wall: 240 };
function paintDataCenter(ctx, ox, oy) {
  const { w, depth, wall: H } = DATACENTER, W = w * HW, D = depth * HW;
  const PANEL = '#2a313c', DARK = '#171b22', TRIM = '#8a97a8';
  const seams = (width, height) => {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = -height + 24; y < 0; y += 24) ctx.fillRect(0, y, width, 0.8);
    for (let x = 30; x < width; x += 30) ctx.fillRect(x, -height, 0.8, height);
  };
  const louvres = (x0, y0, width, height) => {
    ctx.fillStyle = DARK; ctx.fillRect(x0, y0, width, height);
    for (let y = y0 + 1; y < y0 + height; y += 4) { ctx.fillStyle = shade(PANEL, 0.08); ctx.fillRect(x0, y, width, 1.6); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0, y + 1.6, width, 1.2); }
  };
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    ctx.fillStyle = vgrad(ctx, -H, 0, [[0, PANEL], [1, DARK]]); ctx.fillRect(0, -H, D, H);
    seams(D, H);
    louvres(8, -H + 22, D - 16, H - 66);
    ctx.fillStyle = shade(PANEL, -0.1); ctx.fillRect(0, -H - 3, D, 5);
  });
  poly(ctx, [P(ox, oy, -0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5 - depth, H), P(ox, oy, -0.5, 0.5 - depth, H)], '#1b2029');
  // Ducting along the roof edge and three chillers.
  const d0 = P(ox, oy, -0.2, -0.2, H + 6), d1 = P(ox, oy, w - 0.8, -0.2, H + 6);
  ctx.strokeStyle = '#4a5460'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(d0.x, d0.y); ctx.lineTo(d1.x, d1.y); ctx.stroke();
  for (const u of [0.9, 2.5, 4.1]) {
    const c = P(ox, oy, u, -0.6, H);
    ctx.fillStyle = '#3f4854'; ctx.fillRect(c.x - 12, c.y - 2, 24, 8);
    ctx.fillStyle = '#5a6470'; ctx.fillRect(c.x - 12, c.y - 18, 24, 16);
    ctx.fillStyle = '#30363f'; ctx.beginPath(); ctx.arc(c.x, c.y - 10, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1e232a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(c.x, c.y - 10, 6, 0, Math.PI * 2); ctx.stroke();
  }
  front(ctx, ox, oy, -0.5, 0.5, () => {
    ctx.fillStyle = vgrad(ctx, -H, 0, [[0, shade(PANEL, 0.04)], [1, DARK]]); ctx.fillRect(0, -H, W, H);
    seams(W, H);
    louvres(8, -H + 30, 54, 40); louvres(70, -H + 30, W - 76, 40);
    louvres(8, -H + 100, W - 16, 24);
    // Parapet LED strip (pulses live) and the sign plate.
    ctx.fillStyle = 'rgba(90,160,255,0.35)'; ctx.fillRect(0, -H - 2, W, 1.6);
    ctx.fillStyle = shade(PANEL, -0.1); ctx.fillRect(-1, -H - 4, W + 2, 3);
    ctx.fillStyle = '#0b1018'; ctx.beginPath(); ctx.roundRect(W / 2 - 70, -166, 140, 26, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,200,255,0.6)'; ctx.lineWidth = 0.8; ctx.strokeRect(W / 2 - 70, -166, 140, 26);
    ctx.fillStyle = '#cfe6ff'; ctx.font = 'bold 9px Verdana'; ctx.textAlign = 'center'; ctx.fillText('JURIS DATA CENTER', W / 2, -150);
    ctx.fillStyle = '#7fb0e0'; ctx.font = '4px Verdana'; ctx.fillText('HOME OF JUSTICE HOLMES · EST. 2026', W / 2, -143.5); ctx.textAlign = 'start';
    // Entrance canopy over tile 2, a tall glass door leaking cyan light, a card reader and status panel.
    ctx.fillStyle = vgrad(ctx, -DOOR_H - 14, -DOOR_H + 14, [[0, 'rgba(255,255,255,0.28)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(2 * HW - 10, -DOOR_H - 14, HW + 20, 28);
    ctx.fillStyle = TRIM; ctx.fillRect(2 * HW - 10, -DOOR_H - 14, HW + 20, 4);
    ctx.fillStyle = '#0e1a26'; ctx.fillRect(59, -DOOR_H, 42, DOOR_H);
    ctx.fillStyle = 'rgba(120,230,255,0.25)'; ctx.fillRect(78.5, -DOOR_H, 3, DOOR_H);
    ctx.fillStyle = 'rgba(120,230,255,0.08)'; ctx.fillRect(61, -DOOR_H + 2, 16, DOOR_H - 4);
    ctx.strokeStyle = TRIM; ctx.lineWidth = 1; ctx.strokeRect(59, -DOOR_H, 42, DOOR_H);
    ctx.fillStyle = 'rgba(138,151,168,0.7)'; ctx.fillRect(73, -52, 1.4, 12); ctx.fillRect(85.6, -52, 1.4, 12);
    ctx.fillStyle = '#10151c'; ctx.fillRect(104, -72, 10, 32); ctx.strokeStyle = TRIM; ctx.lineWidth = 0.6; ctx.strokeRect(104, -72, 10, 32);
    ctx.fillStyle = '#1c232c'; ctx.fillRect(106, -56, 5, 8);
    // Camera dome and floor-level vents.
    ctx.fillStyle = '#9aa6b2'; ctx.beginPath(); ctx.arc(6, -H + 8, 2.4, 0, Math.PI * 2); ctx.fill();
    for (const x of [10, W / 2 - 10, W - 30]) louvres(x, -10, 20, 7);
  });
}
function liveDataCenter(ctx, ox, oy, t) {
  const { w, wall: H } = DATACENTER, W = w * HW;
  front(ctx, ox, oy, -0.5, 0.5, () => {
    for (let i = 0; i < 6; i++) {
      const on = hash(i, Math.floor(t * 2 + i)) % 3 !== 0;
      ctx.fillStyle = on ? '#5ad47a' : '#5a2a2a'; ctx.fillRect(108, -69 + i * 4, 2, 2);
    }
    ctx.fillStyle = `rgba(120,190,255,${0.4 + 0.4 * Math.sin(t * 1.3)})`; ctx.fillRect(0, -H - 2, W, 1.6);
    ctx.fillStyle = Math.floor(t / 1.5) % 2 ? '#5ad47a' : '#d9534f'; ctx.fillRect(107.8, -54.5, 1.4, 1.4);
  });
  for (const u of [0.9, 2.5, 4.1]) {
    const c = P(ox, oy, u, -0.6, H), cx = c.x, cy = c.y - 10;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 2.4 + u);
    ctx.strokeStyle = '#8a97a8'; ctx.lineWidth = 1.2;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -5); ctx.stroke(); ctx.rotate(Math.PI / 2); }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Neighbours: old brick walk-ups and warehouses beside glass and neon.
// ---------------------------------------------------------------------------
const NEIGHBOURS = {
  bldg_brick2: { w: 2, depth: 2, height: 240, wall: 220, kind: 'brick', color: '#7a4a3a', sign: 'BAIL BONDS', tank: true },
  bldg_glass2: { w: 2, depth: 2, height: 300, wall: 290, kind: 'glass', color: '#3f6f86' },
  bldg_stone2: { w: 2, depth: 2, height: 240, wall: 220, kind: 'stone', color: '#b9ae98', sign: 'STATIONER' },
  bldg_glass4: { w: 4, depth: 2.2, height: 250, wall: 210, kind: 'glass', color: '#4a5f8f', billboard: true },
  bldg_brick4: { w: 4, depth: 2.2, height: 240, wall: 220, kind: 'warehouse', color: '#6a4233', sign: 'JURIS PRESS & BINDERY' },
  bldg_deco4: { w: 4, depth: 2, height: 520, wall: 380, kind: 'deco', color: '#c9bfa6' },
};
// Upper floors stack on a STOREY-high shopfront, about PITCH px each.
const SHOP = STOREY + 4, PITCH = 100;
const upperFloors = (H) => Math.max(1, Math.round((H - SHOP - 6) / PITCH));
function paintNeighbour(ctx, ox, oy, spec, seed) {
  const { w, depth, wall: H, kind, color } = spec, W = w * HW, D = depth * HW;
  const glass = kind === 'glass';
  const floors = upperFloors(H), pitch = (H - SHOP - 6) / floors;
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    if (glass) { ctx.fillStyle = vgrad(ctx, -H, 0, [[0, shade(color, 0.2)], [1, shade(color, -0.3)]]); ctx.fillRect(0, -H, D, H); ctx.fillStyle = 'rgba(255,255,255,0.1)'; for (let x = 0; x < D; x += 7) ctx.fillRect(x, -H, 0.6, H); ctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = -H; y < 0; y += 9) ctx.fillRect(0, y, D, 0.8); }
    else if (kind === 'stone' || kind === 'deco') stone(ctx, 0, -H, D, H, shade(color, -0.13), 8);
    else brick(ctx, 0, -H, D, H, shade(color, -0.12));
    if (!glass) {
      windows(ctx, 9, -100, 2, 1, 12, 58, 14, 0, { seed: seed + 2, lit: 0.35, frame: 'rgba(0,0,0,0.3)' });
      for (let f = 0; f < floors; f++) windows(ctx, 9, -SHOP - pitch * f - 74, 2, 1, 12, 46, 14, 0, { seed: seed + 3 + f, lit: 0.3, frame: 'rgba(0,0,0,0.3)' });
    }
  });
  poly(ctx, [P(ox, oy, -0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5 - depth, H), P(ox, oy, -0.5, 0.5 - depth, H)], glass ? shade(color, -0.2) : '#2c2624');
  front(ctx, ox, oy, -0.5, 0.5, () => {
    if (glass) {
      ctx.fillStyle = vgrad(ctx, -H, 0, [[0, shade(color, 0.42)], [0.2, '#c4a9b4'], [0.5, shade(color, 0.08)], [1, shade(color, -0.2)]]);
      ctx.fillRect(0, -H, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; for (let x = 0; x <= W; x += 8) ctx.fillRect(x, -H, 0.7, H - STOREY);
      ctx.fillStyle = 'rgba(8,20,34,0.25)'; for (let y = -H; y < -STOREY; y += 9) ctx.fillRect(0, y, W, 0.9);
      for (let r = 0; r < (H - STOREY - 20) / 9; r++) for (let c = 0; c < W / 8; c++) if (hash(c, r, seed) % 7 === 0) { ctx.fillStyle = WARM[(r + c) % 3]; ctx.fillRect(c * 8 + 1, -STOREY - 14 - r * 9, 6, 6.6); }
      // Lobby: a lit glass box with a tall door on the centreline.
      ctx.fillStyle = '#121a22'; ctx.fillRect(0, -STOREY, W, STOREY);
      ctx.fillStyle = 'rgba(120,220,255,0.5)'; ctx.fillRect(4, -STOREY + 8, W - 8, 1.4);
      ctx.fillStyle = 'rgba(255,225,170,0.5)'; ctx.fillRect(6, -STOREY + 14, W - 12, STOREY - 16);
      ctx.fillStyle = 'rgba(18,26,34,0.7)'; for (let x = 24; x < W - 6; x += 24) ctx.fillRect(x - 0.8, -STOREY + 14, 1.6, STOREY - 16);
      ctx.fillStyle = '#0e141a'; ctx.fillRect(W / 2 - 22, -DOOR_H - 3, 44, DOOR_H + 3);
      ctx.fillStyle = 'rgba(255,235,190,0.7)'; ctx.fillRect(W / 2 - 20, -DOOR_H, 40, DOOR_H);
      ctx.fillStyle = '#0e141a'; ctx.fillRect(W / 2 - 0.7, -DOOR_H, 1.4, DOOR_H);
    } else if (kind === 'deco') {
      stone(ctx, 0, -H, W, H, color, 10);
      // Vertical piers and recessed window strips, stepping back near the top.
      for (let i = 0; i < w * 2; i++) {
        const x = 6 + i * 16;
        ctx.fillStyle = '#1d2630'; ctx.fillRect(x, -H + 20, 8, H - 30 - SHOP);
        for (let r = 0; -H + 24 + r * 80 + 52 < -SHOP - 12; r++) if (hash(i, r, seed) % 3 === 0) { ctx.fillStyle = WARM[r % 3]; ctx.fillRect(x + 1, -H + 24 + r * 80, 6, 52); }
        ctx.fillStyle = '#b8912f'; ctx.fillRect(x, -H + 16, 8, 2);
      }
      ctx.fillStyle = shade(color, -0.1); ctx.fillRect(0, -SHOP, W, SHOP); ctx.fillStyle = '#b8912f'; ctx.fillRect(0, -SHOP - 2.4, W, 2.4);
      ctx.fillStyle = 'rgba(255,225,170,0.7)'; for (const x of [6, W - 34]) ctx.fillRect(x, -100, 28, 66);
      ctx.fillStyle = '#6b5a2e'; ctx.fillRect(W / 2 - 23, -DOOR_H - 4, 46, DOOR_H + 4);
      ctx.fillStyle = 'rgba(255,225,170,0.55)'; ctx.fillRect(W / 2 - 20, -DOOR_H, 40, DOOR_H);
      ctx.fillStyle = '#6b5a2e'; ctx.fillRect(W / 2 - 0.8, -DOOR_H, 1.6, DOOR_H); ctx.fillRect(W / 2 - 20, -DOOR_H + 40, 40, 1.4);
      // Setbacks and a stainless spire.
      stone(ctx, 14, -H - 40, W - 28, 40, shade(color, 0.03), 10);
      stone(ctx, 34, -H - 70, W - 68, 30, shade(color, 0.05), 10);
      ctx.fillStyle = vgrad(ctx, -H - 126, -H - 70, [[0, '#f4f7f9'], [1, '#8d99a3']]);
      ctx.beginPath(); ctx.moveTo(W / 2 - 9, -H - 70); ctx.lineTo(W / 2 + 9, -H - 70); ctx.lineTo(W / 2, -H - 126); ctx.closePath(); ctx.fill();
    } else {
      (kind === 'stone' ? stone : brick)(ctx, 0, -H, W, H, color, 8);
      const cols = w, gap = (W - 14 - cols * 14) / Math.max(1, cols - 1);
      for (let f = 0; f < floors; f++) windows(ctx, 7, -SHOP - pitch * f - 74, cols, 1, 14, 46, gap, 0, { seed: seed + f, lit: 0.42, arch: kind === 'warehouse', frame: 'rgba(0,0,0,0.3)', sill: shade(color, 0.14) });
      ctx.fillStyle = shade(color, -0.2); ctx.fillRect(-2, -H - 4, W + 4, 8);
      for (let x = 1; x < W; x += 6) { ctx.fillStyle = shade(color, -0.3); ctx.fillRect(x, -H + 4, 2.4, 4); }
      // Shopfront: a fascia with the sign, a lit window and a door at the right.
      ctx.fillStyle = '#231c1a'; ctx.fillRect(0, -SHOP, W, SHOP);
      ctx.fillStyle = 'rgba(255,214,150,0.75)'; ctx.fillRect(5, -100, W - 50, 66);
      ctx.fillStyle = '#231c1a'; ctx.fillRect(W - 48, -DOOR_H - 3, 44, DOOR_H + 3);
      ctx.fillStyle = '#3a2a22'; ctx.fillRect(W - 46, -DOOR_H, 40, DOOR_H);
      ctx.fillStyle = 'rgba(255,214,150,0.6)'; ctx.fillRect(W - 42, -DOOR_H + 5, 32, 40);
      ctx.fillStyle = '#d9b656'; ctx.fillRect(W - 14, -50, 1.6, 8);
      ctx.fillStyle = shade(color, 0.24); ctx.fillRect(2, -SHOP, W - 4, 12);
      if (spec.sign) { ctx.fillStyle = '#231c1a'; ctx.font = `bold ${w > 2 ? 6 : 5}px Georgia`; ctx.textAlign = 'center'; ctx.fillText(spec.sign, W / 2, -SHOP + 8.6); ctx.textAlign = 'start'; }
      // Fire escape zig-zagging down the front.
      ctx.strokeStyle = '#15171a'; ctx.lineWidth = 0.9;
      for (let f = 0; f < floors; f++) {
        const y = -SHOP - pitch * f - 14;
        ctx.beginPath(); ctx.moveTo(W - 30, y); ctx.lineTo(W - 6, y); ctx.moveTo(W - 30, y - 9); ctx.lineTo(W - 6, y - 9);
        ctx.moveTo(W - 30, y); ctx.lineTo(W - 30, y - 9); ctx.moveTo(W - 6, y); ctx.lineTo(W - 6, y - 9);
        for (let x = W - 27; x < W - 6; x += 3) { ctx.moveTo(x, y); ctx.lineTo(x, y - 9); }
        ctx.moveTo(W - 28, y); ctx.lineTo(W - 10, f ? y + pitch - 14 : -SHOP - 1); ctx.stroke();
      }
    }
  });
  if (spec.tank) {
    const r = P(ox, oy, 0.6, -0.5, H);
    ctx.fillStyle = '#2b2320'; for (const dx of [-7, 7]) ctx.fillRect(r.x + dx - 1, r.y - 11, 2, 11);
    ctx.fillStyle = '#6b523a'; ctx.fillRect(r.x - 9, r.y - 29, 18, 18);
    ctx.fillStyle = '#3a2c22'; ctx.beginPath(); ctx.moveTo(r.x - 11, r.y - 29); ctx.lineTo(r.x + 11, r.y - 29); ctx.lineTo(r.x, r.y - 38); ctx.closePath(); ctx.fill();
  }
}
function liveNeighbour(ctx, ox, oy, spec, t, seed) {
  const { w, wall: H } = spec, W = w * HW;
  if (spec.kind === 'glass') {
    front(ctx, ox, oy, -0.5, 0.5, () => {
      // A vertical light strip that pulses up the corner.
      const y = -((t * 40 + seed * 37) % H);
      const g = ctx.createLinearGradient(0, y - 30, 0, y + 30);
      g.addColorStop(0, 'rgba(120,230,255,0)'); g.addColorStop(0.5, 'rgba(120,230,255,0.9)'); g.addColorStop(1, 'rgba(120,230,255,0)');
      ctx.fillStyle = 'rgba(120,230,255,0.25)'; ctx.fillRect(W - 4, -H, 2, H - STOREY);
      ctx.fillStyle = g; ctx.fillRect(W - 4, Math.max(-H, y - 30), 2, 60);
      if (spec.billboard) {
        // Holographic billboard cycling legal-flavoured ads.
        const ads = ['OBJECTION!  ENERGY DRINK', 'JURIS TRANSIT · NO DRIVER, NO PROBLEM', 'READ THE RULE.', 'B.A.R.T. SERVES UNTIL 2'];
        const ad = ads[Math.floor(t / 4) % ads.length];
        ctx.fillStyle = 'rgba(14,20,40,0.82)'; ctx.fillRect(12, -H + 30, W - 24, 34);
        ctx.strokeStyle = 'rgba(255,90,170,0.9)'; ctx.lineWidth = 1; ctx.strokeRect(12, -H + 30, W - 24, 34);
        ctx.fillStyle = `hsla(${(t * 30) % 360},90%,75%,0.95)`; ctx.font = 'bold 5.6px Verdana'; ctx.textAlign = 'center';
        const words = ad.split('  ');
        words.forEach((line, i) => ctx.fillText(line.slice(0, 30), W / 2, -H + 46 + i * 9 - (words.length - 1) * 4));
        ctx.textAlign = 'start';
      }
    });
  } else if (spec.kind === 'deco') {
    front(ctx, ox, oy, -0.5, 0.5, () => {
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.6);
      ctx.fillStyle = `rgba(255,120,90,${0.35 + pulse * 0.5})`; ctx.fillRect(14, -H - 1.5, W - 28, 1.6); ctx.fillRect(34, -H - 41.5, W - 68, 1.6);
      ctx.fillStyle = `rgba(255,240,200,${0.5 + pulse * 0.5})`; ctx.beginPath(); ctx.arc(W / 2, -H - 127, 1.8, 0, Math.PI * 2); ctx.fill();
    });
  }
}

// ---------------------------------------------------------------------------
// Prop definitions (merged into PROPS by props.js)
// ---------------------------------------------------------------------------
const landmark = (spec, key, paint, live) => ({
  w: spec.w, h: 1, solid: true, noShadow: true, backdrop: true,
  draw(ctx, ox, oy, _prop, t = 0) {
    if (paintFacade(ctx,key,ox,oy,spec.w)) return;
    sprite(ctx, key, spec.w, spec.depth, spec.height, ox, oy, paint);
    if (live) live(ctx, ox, oy, t);
  },
});

// A limestone courthouse of two storeys: arched ground-floor windows, a
// recessed bronze double door on its centreline under the name board, and a
// pediment breaking the cornice above it.
const DISTRICT = { w: 9, depth: 2.5, height: 260, wall: 220 };
function paintDistrictCourt(ctx, ox, oy) {
  const { w, depth, wall: height } = DISTRICT, width = w * HW, dpx = depth * HW;
  side(ctx, ox, oy, w - .5, .5, () => {
    stone(ctx, 0, -height, dpx, height, '#807c73');
    windows(ctx, 11, -200, 3, 1, 11, 40, 11, 0, { seed: 19, frame: '#5c5950', lit: .4 });
    windows(ctx, 11, -100, 3, 1, 11, 56, 11, 0, { seed: 21, frame: '#5c5950', lit: .4, arch: true });
  });
  poly(ctx, [P(ox,oy,-.5,.5,height+3), P(ox,oy,w-.5,.5,height+3), P(ox,oy,w-.5,.5-depth,height+3), P(ox,oy,-.5,.5-depth,height+3)], '#9d998c');
  front(ctx, ox, oy, -.5, .5, () => {
    stone(ctx, 0, -height, width, height, '#c2b39a');
    // Rusticated base to the sills, a string course between the storeys, the cornice.
    stone(ctx, 0, -36, width, 36, '#b3a48b', 6);
    ctx.fillStyle = '#a99a80'; ctx.fillRect(0, -118, width, 4); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(0, -114, width, 1);
    ctx.fillStyle = '#8c7f6b'; ctx.fillRect(-2, -height, width + 4, 10);
    for (let x = 2; x < width; x += 6) { ctx.fillStyle = '#6f645a'; ctx.fillRect(x, -height + 6, 3, 3); }
    ctx.fillStyle = '#dfd1b8'; ctx.fillRect(-5, -height - 4, width + 10, 5);
    for (const x of [16, 188]) windows(ctx, x, -100, 3, 1, 20, 64, 7, 0, { seed: 9, arch: true, dark: '#414e51', frame: '#827864', sill: '#e4d5b7' });
    for (const x of [12, 212]) windows(ctx, x, -200, 3, 1, 16, 44, 8, 0, { seed: 11, dark: '#414e51', frame: '#827864', sill: '#e4d5b7' });
    const mid = width / 2;
    // Entrance bay: pilasters, a recessed bronze double door, lintel, name board and pediment.
    ctx.fillStyle = '#534d41'; ctx.fillRect(mid - 30, -DOOR_H - 10, 60, DOOR_H + 10);
    for (const x of [mid - 26, mid + 2]) {
      ctx.fillStyle = '#735740'; ctx.fillRect(x, -DOOR_H, 24, DOOR_H);
      ctx.fillStyle = '#afafa1'; ctx.fillRect(x + 3, -DOOR_H + 5, 18, 42);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x + 3, -DOOR_H + 5, 7, 42);
      ctx.strokeStyle = '#ad8b61'; ctx.lineWidth = 1; ctx.strokeRect(x + 3, -40, 18, 30);
    }
    ctx.fillStyle = '#d9b656'; ctx.fillRect(mid - 4.5, -50, 1.6, 8); ctx.fillRect(mid + 2.9, -50, 1.6, 8);
    for (const x of [mid - 40, mid + 34]) { ctx.fillStyle = '#e0cfac'; ctx.fillRect(x, -DOOR_H - 22, 6, DOOR_H + 22); ctx.fillStyle = '#efe2c6'; ctx.fillRect(x - 1.5, -DOOR_H - 25, 9, 3.5); ctx.fillRect(x - 1.5, -3, 9, 3); }
    ctx.fillStyle = '#e0cfac'; ctx.fillRect(mid - 44, -DOOR_H - 32, 88, 10);
    ctx.fillStyle = '#263d40'; ctx.fillRect(mid - 64, -168, 128, 24);
    ctx.strokeStyle = '#c6ab74'; ctx.lineWidth = 1; ctx.strokeRect(mid - 62, -166, 124, 20);
    ctx.font = 'bold 12px Georgia'; ctx.fillStyle = '#f1e3bf'; ctx.textAlign = 'center';
    ctx.fillText('DISTRICT COURT OF MARS', mid, -151.5, 116);
    ctx.fillStyle = '#d8c9ad'; ctx.beginPath(); ctx.moveTo(mid - 56, -height + 2); ctx.lineTo(mid + 56, -height + 2); ctx.lineTo(mid, -height - 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b9aa8f'; ctx.beginPath(); ctx.moveTo(mid - 46, -height - 1); ctx.lineTo(mid + 46, -height - 1); ctx.lineTo(mid, -height - 24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#efe2c6'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(mid - 58, -height + 1); ctx.lineTo(mid, -height - 31); ctx.lineTo(mid + 58, -height + 1); ctx.stroke();
    ctx.fillStyle = '#8c7f6b'; ctx.beginPath(); ctx.arc(mid, -height - 10, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9b656'; ctx.beginPath(); ctx.arc(mid, -height - 10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'start';
  });
}

// ---------------------------------------------------------------------------
// LQ HQ: LegalQuants' startup headquarters. Four storeys of dark glass behind
// thin mullions, the top floor cantilevered out over the street, a terminal-
// green LED band over the lobby, an antenna array and a glowing double door.
// ---------------------------------------------------------------------------
const LQHQ = { w: 6, depth: 2.2, height: 520, wall: 480 };
const LQ_DIM = '#1e6b39', LQ_HI = '#b6ffcf';
const LQ_OVER = 12 / HW; // the top floor overhangs the front by 12 px
const LQ_MASTS = [[1.0, -0.4, 26], [2.5, -0.6, 36], [4.0, -0.4, 26]]; // u, v, height above the roof
function paintLQHQ(ctx, ox, oy) {
  const { w, depth, wall: H } = LQHQ, W = w * HW, D = depth * HW;
  const GLASS = '#0d1a22', TOP = H - STOREY; // the main block stops where the cantilever begins
  const curtain = (x0, y0, width, height, seed) => {
    ctx.fillStyle = vgrad(ctx, y0, y0 + height, [[0, shade(GLASS, 0.1)], [0.5, GLASS], [1, shade(GLASS, -0.04)]]); ctx.fillRect(x0, y0, width, height);
    const sheen = ctx.createLinearGradient(x0, y0, x0 + width, y0 + height * 0.5);
    sheen.addColorStop(0.35, 'rgba(120,180,200,0)'); sheen.addColorStop(0.5, 'rgba(120,180,200,0.12)'); sheen.addColorStop(0.65, 'rgba(120,180,200,0)');
    ctx.fillStyle = sheen; ctx.fillRect(x0, y0, width, height);
    for (let r = 0; r < height / 12; r++) for (let c = 0; c < width / 12; c++) {
      const n = hash(c + 1, r + 1, seed);
      if (n % 5 === 0) { ctx.fillStyle = n % 11 === 0 ? 'rgba(0,255,65,0.35)' : 'rgba(200,235,255,0.22)'; ctx.fillRect(x0 + c * 12 + 1, y0 + r * 12 + 2, 10, 8); }
    }
    ctx.fillStyle = 'rgba(140,200,220,0.22)'; for (let x = x0; x <= x0 + width; x += 12) ctx.fillRect(x, y0, 0.7, height);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; for (let y = y0; y < y0 + height; y += STOREY) ctx.fillRect(x0, y, width, 5);
  };
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    curtain(0, -TOP, D, TOP, 31);
    ctx.fillStyle = '#060a0c'; ctx.fillRect(0, -STOREY, D, STOREY);
    ctx.fillStyle = 'rgba(140,200,220,0.12)'; for (let x = 0; x < D; x += 24) ctx.fillRect(x, -STOREY, 0.8, STOREY);
    ctx.fillStyle = '#04080a'; ctx.fillRect(0, -STOREY - 10, D, 12);
    ctx.fillStyle = LQ_DIM; ctx.fillRect(0, -STOREY - 8, D, 8);
  });
  // The cantilevered top floor stands LQ_OVER forward on its own two planes.
  side(ctx, ox, oy, w - 0.5, 0.5 + LQ_OVER, () => {
    curtain(0, -H, D + LQ_OVER * HW, STOREY, 37);
    ctx.fillStyle = '#0a1216'; ctx.fillRect(0, -TOP - 6, D + LQ_OVER * HW, 6);
    ctx.fillStyle = '#121c22'; ctx.fillRect(0, -H - 5, D + LQ_OVER * HW, 5);
  });
  front(ctx, ox, oy, -0.5, 0.5, () => {
    curtain(0, -TOP, W, TOP - STOREY, 41);
    // Shadow thrown by the cantilever onto the floor below.
    ctx.fillStyle = vgrad(ctx, -TOP, -TOP + 26, [[0, 'rgba(0,0,0,0.55)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, -TOP, W, 26);
    // Lobby: a dark glass box lit faintly green from inside, with reception desks.
    ctx.fillStyle = vgrad(ctx, -STOREY, 0, [[0, '#07110f'], [0.7, '#0a1a14'], [1, '#0f2a1a']]); ctx.fillRect(0, -STOREY, W, STOREY);
    ctx.fillStyle = 'rgba(0,255,65,0.06)'; ctx.fillRect(0, -70, W, 70);
    ctx.fillStyle = 'rgba(0,255,65,0.12)'; ctx.fillRect(14, -40, 36, 22); ctx.fillRect(W - 50, -40, 36, 22);
    ctx.fillStyle = 'rgba(182,255,207,0.35)'; ctx.fillRect(14, -40, 36, 1); ctx.fillRect(W - 50, -40, 36, 1);
    ctx.fillStyle = 'rgba(140,200,220,0.16)'; for (let x = 0; x <= W; x += 24) ctx.fillRect(x - 0.4, -STOREY, 0.8, STOREY);
    ctx.fillRect(0, -DOOR_H - 8, W, 0.8);
    // LED band (pulses live) between the lobby and the offices, with the LEGALQUANTS strip.
    ctx.fillStyle = '#04080a'; ctx.fillRect(0, -STOREY - 10, W, 12);
    ctx.fillStyle = LQ_DIM; ctx.fillRect(0, -STOREY - 8, W, 8);
    ctx.fillStyle = '#030504'; ctx.fillRect(W - 78, -STOREY - 9, 72, 10);
    ctx.fillStyle = LQ_GREEN; ctx.font = 'bold 5.4px "Courier New", Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillText('> LEGALQUANTS', W - 42, -STOREY - 1.8);
    // Door: a tall glass pair in a black frame, lit green from inside, under the name panel.
    const dx = 3 * HW + HW / 2; // centred on the fourth facade tile, where the portal is
    ctx.fillStyle = '#04080a'; ctx.fillRect(dx - 27, -DOOR_H - 6, 54, DOOR_H + 6);
    ctx.fillStyle = vgrad(ctx, -DOOR_H, 0, [[0, 'rgba(0,255,65,0.12)'], [0.6, 'rgba(0,255,65,0.22)'], [1, 'rgba(0,255,65,0.42)']]); ctx.fillRect(dx - 24, -DOOR_H, 48, DOOR_H);
    ctx.fillStyle = 'rgba(182,255,207,0.14)'; ctx.fillRect(dx - 24, -DOOR_H, 18, DOOR_H);
    ctx.fillStyle = '#04080a'; ctx.fillRect(dx - 0.9, -DOOR_H, 1.8, DOOR_H);
    ctx.fillStyle = LQ_HI; ctx.fillRect(dx - 5.5, -62, 1.6, 26); ctx.fillRect(dx + 3.9, -62, 1.6, 26);
    ctx.fillStyle = 'rgba(0,255,65,0.5)'; ctx.fillRect(dx - 24, -1.5, 48, 1.5);
    ctx.fillStyle = '#030504'; ctx.fillRect(dx - 38, -DOOR_H - 26, 76, 19);
    ctx.strokeStyle = LQ_DIM; ctx.lineWidth = 0.8; ctx.strokeRect(dx - 38, -DOOR_H - 26, 76, 19);
    ctx.fillStyle = LQ_GREEN; ctx.font = 'bold 11px "Courier New", Menlo, monospace'; ctx.fillText('LQ HQ', dx, -DOOR_H - 11.5);
    ctx.textAlign = 'start';
  });
  front(ctx, ox, oy, -0.5, 0.5 + LQ_OVER, () => {
    curtain(0, -H, W, STOREY, 43);
    ctx.fillStyle = '#0a1216'; ctx.fillRect(0, -TOP - 6, W, 6);
    ctx.fillStyle = 'rgba(182,255,207,0.25)'; ctx.fillRect(0, -TOP - 6, W, 0.8);
    ctx.fillStyle = '#121c22'; ctx.fillRect(-1, -H - 5, W + 2, 5);
    ctx.fillStyle = 'rgba(0,255,65,0.5)'; ctx.fillRect(0, -H - 2, W, 1);
  });
  // Pavement glow spilling from the door.
  poly(ctx, [P(ox, oy, 1.75, 0.5, 0), P(ox, oy, 3.25, 0.5, 0), P(ox, oy, 3.35, 0.95, 0), P(ox, oy, 1.65, 0.95, 0)], 'rgba(0,255,65,0.1)');
  // Roof: a flat deck over the cantilever, a plant box and the three masts.
  poly(ctx, [P(ox, oy, -0.5, 0.5 + LQ_OVER, H), P(ox, oy, w - 0.5, 0.5 + LQ_OVER, H), P(ox, oy, w - 0.5, 0.5 - depth, H), P(ox, oy, -0.5, 0.5 - depth, H)], '#111a1f');
  const box = P(ox, oy, 4.6, -1.2, H);
  ctx.fillStyle = '#2a333b'; ctx.fillRect(box.x - 14, box.y - 12, 28, 12); ctx.fillStyle = '#3a454f'; ctx.fillRect(box.x - 14, box.y - 14, 28, 3);
  for (const [u, v, h] of LQ_MASTS) {
    const b = P(ox, oy, u, v, H), tip = P(ox, oy, u, v, H + h);
    ctx.strokeStyle = 'rgba(154,166,178,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath();
    for (const d of [-9, 9]) { ctx.moveTo(b.x, b.y - h * 0.7); ctx.lineTo(b.x + d, b.y + 4 - Math.abs(d) * 0.3); }
    ctx.stroke();
    ctx.strokeStyle = '#9aa6b2'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(b.x, b.y + 1); ctx.lineTo(tip.x, tip.y); ctx.stroke();
    ctx.fillStyle = '#9aa6b2'; ctx.fillRect(b.x - 3, b.y - h * 0.55, 6, 1); ctx.fillRect(b.x - 2, b.y - h * 0.8, 4, 1);
    ctx.fillStyle = '#4a545e'; ctx.fillRect(b.x - 2.5, b.y - 1, 5, 3);
  }
}
function liveLQHQ(ctx, ox, oy, t) {
  const { w, depth, wall: H } = LQHQ, W = w * HW, D = depth * HW;
  const k = 0.5 + 0.5 * Math.sin(t * 1.2);
  const band = (width) => {
    ctx.fillStyle = `rgba(0,255,65,${0.3 + 0.5 * k})`; ctx.fillRect(0, -STOREY - 8, width, 8);
    ctx.fillStyle = `rgba(182,255,207,${0.25 + 0.6 * k})`; ctx.fillRect(0, -STOREY - 5.5, width, 1.4);
  };
  side(ctx, ox, oy, w - 0.5, 0.5, () => band(D));
  front(ctx, ox, oy, -0.5, 0.5, () => {
    const span = W - 80; // the band stops short of the LEGALQUANTS strip
    band(span);
    // A data pulse racing along the band, and the prompt cursor blinking on the strip.
    const x = ((t * 110) % (span + 60)) - 30;
    ctx.save(); ctx.beginPath(); ctx.rect(0, -STOREY - 8, span, 8); ctx.clip();
    const g = ctx.createLinearGradient(x - 24, 0, x + 6, 0); g.addColorStop(0, 'rgba(182,255,207,0)'); g.addColorStop(1, 'rgba(182,255,207,0.9)');
    ctx.fillStyle = g; ctx.fillRect(x - 24, -STOREY - 8, 30, 8);
    ctx.restore();
    if (Math.floor(t * 2) % 2) { ctx.fillStyle = LQ_GREEN; ctx.fillRect(W - 18, -STOREY - 7, 2.6, 5.5); }
    // The door's glow breathing.
    ctx.fillStyle = `rgba(0,255,65,${0.04 + 0.06 * k})`; ctx.fillRect(3 * HW + HW / 2 - 24, -DOOR_H, 48, DOOR_H);
  });
  // Antenna tips: red on the outer masts, green on the tall centre one.
  LQ_MASTS.forEach(([u, v, h], i) => {
    const tip = P(ox, oy, u, v, H + h), on = Math.sin(t * 2.6 + i * 2.1) > 0.2, green = i === 1;
    if (on) { ctx.fillStyle = green ? 'rgba(0,255,65,0.25)' : 'rgba(255,59,48,0.25)'; ctx.beginPath(); ctx.arc(tip.x, tip.y, 4.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = on ? (green ? LQ_GREEN : '#ff3b30') : (green ? LQ_DIM : '#5a1a16');
    ctx.beginPath(); ctx.arc(tip.x, tip.y, 1.8, 0, Math.PI * 2); ctx.fill();
  });
}

// Brass entrance beneath a luminous reading room behind two storeys of glass.
function paintLibrary(ctx, ox, oy) {
  const H = 227;
  poly(ctx, [[-.5,.5],[3.5,.5],[3.5,-1.5],[-.5,-1.5]].map(([u,v])=>P(ox,oy,u,v,H)), '#c2ae93');
  side(ctx,ox,oy,3.5,.5,()=>{
    ctx.fillStyle = '#182c36'; ctx.fillRect(0,-H,64,H);
    for (let i=0;i<H;i+=8) {
      ctx.fillStyle=i%32?'#646967':'#a4855f'; ctx.fillRect(0,-H+i,64,2);
    }
    for (let i=0;i<64;i+=16) {
      ctx.fillStyle='#141d25';ctx.fillRect(i,-H,2,H);
    }
  });
  front(ctx,ox,oy,-.5,.5,()=>{
    ctx.fillStyle=vgrad(ctx,-H,0,[[0,'#355261'],[.43,'#976948'],[1,'#261914']]);
    ctx.fillRect(0,-H,128,H);
    const pearl=ctx.createRadialGradient(47,-176,1,64,-159,52);
    pearl.addColorStop(0,'#fffefa');pearl.addColorStop(.62,'#ffe2ae');pearl.addColorStop(1,'#ce7b3b');
    ctx.fillStyle=pearl;ctx.shadowColor='#ffd490';ctx.shadowBlur=19;
    ctx.beginPath();ctx.arc(64,-160,51,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    for(let i=0;i<128;i+=8){
      ctx.fillStyle=i%32?'#1d283350':'#1f2b32';ctx.fillRect(i,-H,1.5,H);
    }
    for(let i=0;i<H;i+=7){
      ctx.fillStyle='#ffe9ce77';ctx.fillRect(0,-H+i,128,1.4);
    }
    for(const i of [-H,-H+5,-98,-118]){
      ctx.fillStyle='#dfb885';ctx.fillRect(0,i,128,3);
    }
    ctx.fillStyle='#201d20';ctx.fillRect(0,-115,128,17);ctx.fillRect(49,-DOOR_H,62,DOOR_H);
    ctx.fillStyle='#ffdb99';ctx.font='bold 12px Georgia';ctx.textAlign='center';ctx.fillText('LAW LIBRARY',64,-102);
    for(const x of [55,81]) {
      ctx.fillStyle='#563b2d';ctx.fillRect(x,-91,24,91);
      ctx.fillStyle='#ffe1aa';ctx.fillRect(x+2,-89,20,58);ctx.fillRect(x+10,-47,2,18);
    }
    for(const x of [3,41,116]) {
      ctx.fillStyle='#e1c5a4';ctx.fillRect(x,-95,7,95);
    }
  });
}

function shopFront(key,w,height) {
  return landmark({w,depth:2,height},key,(ctx,x,y)=>{
    front(ctx,x,y,-.5,.5,()=>{
      ctx.fillStyle='#38323a';ctx.fillRect(0,-height,w*32,height);
      ctx.fillStyle='#ddae7c';ctx.fillRect(w*16-18,-84,36,84);
    });
  });
}
export const BUILDINGS = {
  bldg_tailor: shopFront('tailor',2,120),
  bldg_depot: shopFront('depot',3,138),
  bldg_widget: {
    w:7, h:3, solid:true, noShadow:true, backdrop:true,
    draw(ctx,ox,oy) {
      const tower=texture('widget');
      const {x,y}=P(ox,oy,0,2);
      ctx.save();
      ctx.fillStyle='#281d1c66';
      ctx.beginPath();ctx.ellipse(x+126,y+33,108,30,.08,0,Math.PI*2);ctx.fill();
      ctx.restore();
      if (tower) {
        // Put the glazed lobby immediately behind the door tile at (76,5).
        ctx.drawImage(tower,x-27,y-380,300,450);
      } else {
        front(ctx,x,y,0,.5,()=>{
          ctx.fillStyle='#223537'; ctx.fillRect(0,-350,204,350);
          windows(ctx,8,-336,10,15,16,14,3,6);
        });
      }
      // The entry canopy follows the shallower angle of the curved lobby.
      ctx.save();ctx.transform(1,.12,0,1,x+35,y+5);
      ctx.fillStyle='#172629';ctx.fillRect(-2,-18,102,22);
      ctx.strokeStyle='#d8ba83';ctx.lineWidth=1;ctx.strokeRect(-1,-17,100,20);
      ctx.font='bold 12px Georgia';ctx.textAlign='center';
      ctx.fillStyle='#ffe2ac';ctx.fillText('WIDGET, INC.',49,-3);
      ctx.restore();
    },
  },
  bldg_library: landmark({w:4,depth:2,height:238}, 'library', paintLibrary),
  bldg_district_court: landmark(DISTRICT, 'district_court', paintDistrictCourt),
  bldg_steakhouse: landmark(STEAKHOUSE, 'steakhouse', paintSteakhouse, null),
  bldg_tower: landmark(TOWER, 'tower', paintTower, liveTower),
  bldg_tudor: landmark(TUDOR, 'tudor', paintTudor, null),
  bldg_court: landmark(COURT, 'court', paintCourt, null),
  bldg_court_plaza: landmark(COURT, 'court_plaza', (ctx, ox, oy) => paintCourt(ctx, ox, oy, { stepsTo: 1.5 }), null),
  bldg_tavern: landmark(TAVERN, 'tavern', paintTavern, liveTavern),
  bldg_barber: landmark(BARBER, 'barber', paintBarber),
  bldg_datacenter: landmark(DATACENTER, 'datacenter', paintDataCenter, liveDataCenter),
  bldg_lqhq: landmark(LQHQ, 'lqhq', paintLQHQ, liveLQHQ),
};
for (const [type, spec] of Object.entries(NEIGHBOURS)) {
  BUILDINGS[type] = {
    w: spec.w, h: 1, solid: true, noShadow: true, backdrop: true,
    draw(ctx, ox, oy, prop, t = 0) {
      const seed = (prop?.x || 0) + 3;
      sprite(ctx, `${type}:${seed}`, spec.w, spec.depth, spec.height, ox, oy, (c, x, y) => paintNeighbour(c, x, y, spec, seed));
      liveNeighbour(ctx, ox, oy, spec, t, seed);
    },
  };
}
