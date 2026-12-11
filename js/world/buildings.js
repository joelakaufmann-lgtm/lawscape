// Juris Avenue's buildings. Each one is drawn in code on two planes — the
// street front and the side wall running back from it — plus roof shapes in
// screen space. The still parts are painted once into an offscreen sprite; the
// moving parts (neon, the tower's crown, beacons) are drawn live on top.
//
// A building's anchor (ox, oy) is the screen centre of its leftmost tile. The
// front wall stands on the line between the building row and the pavement.

import { shade } from '../engine/palette.js';

const HW = 32, HH = 16;
const P = (ox, oy, u, v, z = 0) => ({ x: ox + (u - v) * HW, y: oy + (u + v) * HH - z });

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
const TOWER = { w: 6, depth: 2.4, height: 430 };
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
    for (let y = -H; y < -46; y += 6.4) ctx.fillRect(0, y, D, 0.9);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    for (let x = 0; x < D; x += 8) ctx.fillRect(x, -H, 0.7, H - 46);
    for (let r = 0; r < 58; r++) for (let c = 0; c < D / 8; c++) if (hash(c, r, 21) % 11 === 0) { ctx.fillStyle = WARM[(r + c) % 3]; ctx.globalAlpha = 0.6; ctx.fillRect(c * 8 + 1, -52 - r * 6.4 - 5, 6, 4.6); ctx.globalAlpha = 1; }
    ctx.fillStyle = '#16212c'; ctx.fillRect(0, -46, D, 46);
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
    for (let y = -H; y < -46; y += 6.4) ctx.fillRect(0, y, W, 0.9);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    for (let x = 0; x <= W; x += 8) ctx.fillRect(x, -H, 0.8, H - 46);
    for (let r = 0; r < 58; r++) for (let c = 0; c < 24; c++) if (hash(c, r, 7) % 9 === 0) { ctx.fillStyle = WARM[(r * 3 + c) % 3]; ctx.fillRect(c * 8 + 1.2, -52 - r * 6.4 - 5, 5.8, 4.6); }
    // The crown: a perforated screen wrapping the top floors.
    ctx.fillStyle = 'rgba(236,246,250,0.42)'; ctx.fillRect(0, -H, W, 70);
    ctx.fillStyle = 'rgba(30,60,84,0.22)';
    for (let y = -H; y < -H + 70; y += 3.2) ctx.fillRect(0, y, W, 0.6);
    // Lobby: two tall storeys of clear glass with warm light and a brass band.
    ctx.fillStyle = vgrad(ctx, -46, 0, [[0, '#f3d79a'], [0.5, '#d9a65a'], [1, '#7a5630']]);
    ctx.fillRect(0, -46, W, 46);
    ctx.fillStyle = 'rgba(20,30,40,0.5)';
    for (let x = 0; x <= W; x += 16) ctx.fillRect(x, -46, 1.6, 46);
    ctx.fillStyle = '#b8912f'; ctx.fillRect(0, -52, W, 7);
    ctx.fillStyle = '#f7ecd0'; ctx.fillRect(0, -52, W, 0.8);
    ctx.fillStyle = '#1f2a36'; ctx.font = 'bold 5.4px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('HARDSELL  &  FIRESTONE', W / 2, -46.6);
    // Revolving-door bay in front of the entrance tile.
    ctx.fillStyle = '#10161c'; ctx.fillRect(2 * HW + 4, -40, HW - 8, 40);
    ctx.fillStyle = vgrad(ctx, -40, 0, [[0, 'rgba(255,225,160,0.55)'], [1, 'rgba(255,225,160,0.12)']]);
    ctx.fillRect(2 * HW + 6, -38, HW - 12, 38);
    ctx.fillStyle = '#b8912f'; ctx.fillRect(2 * HW + HW / 2 - 0.6, -38, 1.2, 38);
    ctx.textAlign = 'start';
    ctx.restore();
    // Canopy over the door.
    ctx.fillStyle = '#b8912f'; ctx.fillRect(2 * HW - 2, -44, HW + 4, 3);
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
// The apartments: an 1887 Boston Tudor block. Red brick over a brownstone
// base, bay-window stacks, steep slate gables, tall chimneys and a corner turret.
// ---------------------------------------------------------------------------
const TUDOR = { w: 6, depth: 2.2, height: 250, wall: 168 };
function paintTudor(ctx, ox, oy) {
  const { w, depth, wall: H } = TUDOR, W = w * HW, D = depth * HW;
  const BRICK = '#8e3f31', STONE = '#8a6a55', SLATE = '#3b4250';
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    brick(ctx, 0, -H, D, H, shade(BRICK, -0.12));
    stone(ctx, 0, -30, D, 30, shade(STONE, -0.14), 7);
    windows(ctx, 9, -H + 14, 3, 5, 9, 16, 12, 11, { seed: 33, lit: 0.35, frame: shade(STONE, -0.05), sill: shade(STONE, 0.08) });
    ctx.fillStyle = shade(STONE, -0.1); ctx.fillRect(0, -H, D, 4);
  });
  // Side roof slope.
  poly(ctx, [P(ox, oy, w - 0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5 - depth, H), P(ox, oy, w - 1.3, 0.5 - depth, H + 44), P(ox, oy, w - 1.3, 0.2, H + 44)], shade(SLATE, -0.12));
  // Main roof behind the gables.
  poly(ctx, [P(ox, oy, -0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5, H), P(ox, oy, w - 1.3, 0.2, H + 44), P(ox, oy, 0.1, 0.2, H + 44)], SLATE);
  front(ctx, ox, oy, -0.5, 0.5, () => {
    // Slate courses on the main slope (drawn on the front plane for texture).
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = -H - 40; y < -H; y += 4) ctx.fillRect(14, y, W - 40, 0.6);
    brick(ctx, 0, -H, W, H, BRICK);
    stone(ctx, 0, -32, W, 32, STONE, 8);
    // Brownstone string courses and quoins.
    for (const y of [-H, -H + 58, -H + 112]) { ctx.fillStyle = shade(STONE, 0.06); ctx.fillRect(0, y, W, 3.4); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, y + 3.4, W, 0.8); }
    for (let y = -H + 6; y < -34; y += 10) { ctx.fillStyle = shade(STONE, 0.02); ctx.fillRect(0, y, 5, 6); ctx.fillRect(W - 5, y + 5, 5, 6); }
    windows(ctx, 12, -H + 12, 2, 5, 9, 17, 9, 10, { seed: 5, lit: 0.45, frame: shade(STONE, 0.04), sill: shade(STONE, 0.12) });
    windows(ctx, W - 40, -H + 12, 2, 5, 9, 17, 9, 10, { seed: 9, lit: 0.45, frame: shade(STONE, 0.04), sill: shade(STONE, 0.12) });
    windows(ctx, W / 2 - 13.5, -H + 12, 2, 5, 9, 17, 9, 10, { seed: 14, lit: 0.5, frame: shade(STONE, 0.04), sill: shade(STONE, 0.12) });
    // Two projecting bay stacks with copper spandrels.
    for (const bx of [50, W - 74]) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(bx + 24, -H + 20, 3, H - 52);
      ctx.fillStyle = vgrad(ctx, -H + 20, -32, [[0, shade(STONE, 0.1)], [1, shade(STONE, -0.04)]]); ctx.fillRect(bx, -H + 20, 24, H - 52);
      for (let r = 0; r < 4; r++) {
        const y = -H + 26 + r * 27;
        windows(ctx, bx + 2.5, y, 3, 1, 5, 16, 2, 0, { seed: 40 + r + bx, lit: 0.55 });
        ctx.fillStyle = '#4f8a78'; ctx.fillRect(bx, y + 18, 24, 6); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(bx, y + 18, 24, 1);
      }
      // Conical copper cap over each bay.
      ctx.fillStyle = '#4f8a78'; ctx.beginPath(); ctx.moveTo(bx - 2, -H + 20); ctx.lineTo(bx + 26, -H + 20); ctx.lineTo(bx + 12, -H + 2); ctx.closePath(); ctx.fill();
    }
    // Steep stone-coped gables with a lancet window each.
    for (const gx of [8, W / 2 - 22, W - 52]) {
      const gw = 44, gh = 62;
      ctx.fillStyle = BRICK; ctx.beginPath(); ctx.moveTo(gx, -H); ctx.lineTo(gx + gw, -H); ctx.lineTo(gx + gw / 2, -H - gh); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(30,14,10,0.2)'; for (let y = -H - gh; y < -H; y += 3) ctx.fillRect(gx, y, gw, 0.5); ctx.restore();
      ctx.strokeStyle = shade(STONE, 0.1); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(gx - 1, -H); ctx.lineTo(gx + gw / 2, -H - gh); ctx.lineTo(gx + gw + 1, -H); ctx.stroke();
      windows(ctx, gx + gw / 2 - 4, -H - 34, 1, 1, 8, 20, 0, 0, { seed: gx, lit: 0.7, arch: true, frame: shade(STONE, 0.05) });
      ctx.fillStyle = shade(STONE, 0.12); ctx.fillRect(gx + gw / 2 - 1.2, -H - gh - 9, 2.4, 10); // finial
    }
    // Chimney stacks.
    for (const cx of [60, W - 84]) {
      brick(ctx, cx, -H - 78, 11, 48, shade(BRICK, -0.06));
      ctx.fillStyle = shade(STONE, 0.02); ctx.fillRect(cx - 1.5, -H - 80, 14, 3.5);
      ctx.fillStyle = '#2a2320'; ctx.fillRect(cx + 1.5, -H - 85, 3, 5); ctx.fillRect(cx + 6.5, -H - 85, 3, 5);
    }
    // Arched brownstone entrance in front of the door tile.
    const dx = 2 * HW + 3;
    ctx.fillStyle = shade(STONE, 0.1); ctx.beginPath(); ctx.moveTo(dx - 3, 0); ctx.lineTo(dx - 3, -30); ctx.arc(dx + 13, -30, 16, Math.PI, 0); ctx.lineTo(dx + 29, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b1810'; ctx.beginPath(); ctx.moveTo(dx + 1, 0); ctx.lineTo(dx + 1, -29); ctx.arc(dx + 13, -29, 12, Math.PI, 0); ctx.lineTo(dx + 25, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,140,0.55)'; ctx.beginPath(); ctx.arc(dx + 13, -29, 9, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a2f1c'; ctx.fillRect(dx + 3, -27, 9, 27); ctx.fillRect(dx + 14, -27, 9, 27);
    ctx.fillStyle = '#d9b656'; ctx.fillRect(dx + 11, -14, 1.2, 2.4); ctx.fillRect(dx + 14.2, -14, 1.2, 2.4);
    ctx.fillStyle = '#f3e9d2'; ctx.font = 'bold 4.6px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('THE TUDOR · 1887', dx + 13, -49);
    ctx.textAlign = 'start';
    // Wrought-iron area railing.
    ctx.fillStyle = '#17181c';
    for (let x = 4; x < W - 4; x += 3) { if (x > dx - 6 && x < dx + 32) continue; ctx.fillRect(x, -9, 0.7, 9); }
    ctx.fillRect(4, -9, dx - 10, 0.9); ctx.fillRect(dx + 32, -9, W - dx - 36, 0.9);
  });
  // Corner turret: a round brick drum under a conical slate cap.
  const base = P(ox, oy, w - 0.5, 0.5, 0);
  const tg = ctx.createLinearGradient(base.x - 13, 0, base.x + 13, 0);
  tg.addColorStop(0, shade(BRICK, 0.06)); tg.addColorStop(0.55, shade(BRICK, -0.04)); tg.addColorStop(1, shade(BRICK, -0.24));
  ctx.fillStyle = tg; ctx.fillRect(base.x - 13, base.y - H - 26, 26, H + 26);
  ctx.beginPath(); ctx.ellipse(base.x, base.y, 13, 6.5, 0, 0, Math.PI); ctx.fill();
  for (let r = 0; r < 5; r++) {
    const y = base.y - H + 4 + r * 30;
    ctx.fillStyle = hash(r, 2, 8) % 2 ? WARM[r % 3] : '#1c2733'; ctx.fillRect(base.x - 8, y, 5, 14); ctx.fillRect(base.x + 1, y + 1, 5, 14);
    ctx.fillStyle = shade(STONE, 0.08); ctx.fillRect(base.x - 13, y + 17, 26, 2.4);
  }
  const cap = ctx.createLinearGradient(base.x - 16, 0, base.x + 16, 0);
  cap.addColorStop(0, shade(SLATE, 0.12)); cap.addColorStop(1, shade(SLATE, -0.2));
  ctx.fillStyle = cap; ctx.beginPath(); ctx.moveTo(base.x - 16, base.y - H - 26); ctx.lineTo(base.x + 16, base.y - H - 26); ctx.lineTo(base.x, base.y - H - 84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9b656'; ctx.fillRect(base.x - 0.6, base.y - H - 96, 1.2, 13); ctx.beginPath(); ctx.arc(base.x, base.y - H - 97, 1.8, 0, Math.PI * 2); ctx.fill();
}

// ---------------------------------------------------------------------------
// The Supreme Court: Cass Gilbert's marble temple front. Two wings of
// pilasters flank a portico of sixteen Corinthian columns in two rows, under
// the architrave EQUAL JUSTICE UNDER LAW and a sculpted pediment. Forty-four
// steps climb from Juris Avenue to the bronze doors. The flags and Fraser's
// seated statues are street props so they animate and can be read.
// ---------------------------------------------------------------------------
const COURT = { w: 11, depth: 3, height: 230, wall: 120 };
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
  const MARBLE = '#e3dccb', TERRACE = 14, ATTIC = 36;
  const px0 = W / 2 - 80, pw = 160;
  // East flank: a plain marble wall with pilasters, windows and the cornice.
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    stone(ctx, 0, -H, D, H, shade(MARBLE, -0.14), 9);
    stone(ctx, 0, -TERRACE - 22, D, TERRACE + 22, shade(MARBLE, -0.2), 6);
    windows(ctx, 12, -H + 30, 3, 1, 10, 40, 18, 0, { seed: 4, lit: 0.45, frame: shade(MARBLE, -0.08), sill: shade(MARBLE, -0.02) });
    for (const x of [6, 34, 62, 90]) column(ctx, x, -H + 16, H - 56, 2.2, shade(MARBLE, -0.12));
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
    // Wings: pilasters between tall windows, a frieze and a dentil cornice.
    for (const wx of [0, W - px0]) {
      for (let i = 0; i < 2; i++) windows(ctx, wx + 20 + i * 36, -H + 32, 1, 1, 14, 46, 0, 0, { seed: wx + i, lit: 0.55, frame: shade(MARBLE, -0.08), sill: shade(MARBLE, -0.02) });
      for (const px of [8, 44, 80]) column(ctx, wx + px, -H + 18, H - 60, 2.6, MARBLE);
      windows(ctx, wx + 24, -H + 86, 2, 1, 10, 9, 26, 0, { seed: wx + 9, lit: 0.1, frame: shade(MARBLE, -0.08) });
    }
    ctx.fillStyle = shade(MARBLE, 0.05); ctx.fillRect(-2, -H - 2, W + 4, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(-2, -H + 14, W + 4, 1.4);
    for (let x = 1; x < W; x += 4) { ctx.fillStyle = shade(MARBLE, -0.12); ctx.fillRect(x, -H + 9, 2, 3); }
    ctx.fillStyle = shade(MARBLE, 0.1); ctx.fillRect(-1, -H - 6, W + 2, 4);
    // Portico: the recessed back wall, the doors, then two rows of columns.
    ctx.fillStyle = shade(MARBLE, -0.26); ctx.fillRect(px0, -H + 14, pw, H - 14 - TERRACE);
    ctx.fillStyle = shade(MARBLE, -0.32); ctx.fillRect(px0, -H + 14, pw, 6);
    windows(ctx, px0 + 18, -H + 34, 2, 1, 13, 40, 102, 0, { seed: 77, lit: 0.85, frame: shade(MARBLE, -0.2) });
    const dx = 5 * HW + 5;
    ctx.fillStyle = shade(MARBLE, -0.05); ctx.fillRect(dx - 5, -TERRACE - 54, 32, 54);
    ctx.fillStyle = '#3a2a16'; ctx.fillRect(dx - 1, -TERRACE - 48, 24, 48);
    ctx.fillStyle = '#7a5a2c'; ctx.fillRect(dx + 1, -TERRACE - 46, 9.4, 46); ctx.fillRect(dx + 11.6, -TERRACE - 46, 9.4, 46);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; for (let r = 0; r < 4; r++) for (const x of [dx + 3, dx + 13.6]) ctx.fillRect(x, -TERRACE - 43 + r * 11, 5.4, 8);
    ctx.fillStyle = 'rgba(255,221,150,0.75)'; ctx.fillRect(dx + 10.4, -TERRACE - 46, 1.2, 46);
    ctx.fillStyle = '#d9b656'; ctx.fillRect(dx + 8.6, -TERRACE - 24, 1.1, 4); ctx.fillRect(dx + 12.3, -TERRACE - 24, 1.1, 4);
    const cols = [8, 27, 46, 65, 95, 114, 133, 152], top = -H + 20, colH = H - 20 - TERRACE - 6;
    for (const cx of cols) column(ctx, px0 + cx + 5, top + 2, colH, 3.0, shade(MARBLE, -0.18));
    for (const cx of cols) column(ctx, px0 + cx, top, colH + 2, 3.6, shade(MARBLE, 0.04));
    // Architrave, frieze and cornice over the portico.
    ctx.fillStyle = shade(MARBLE, 0.07); ctx.fillRect(px0 - 6, -H - 4, pw + 12, 20);
    ctx.fillStyle = shade(MARBLE, -0.06); ctx.fillRect(px0 - 6, -H + 10, pw + 12, 1.2);
    ctx.fillStyle = '#4b4438'; ctx.font = 'bold 6px Georgia'; ctx.textAlign = 'center'; ctx.fillText('EQUAL JUSTICE UNDER LAW', W / 2, -H + 8.2);
    ctx.fillStyle = shade(MARBLE, 0.12); ctx.fillRect(px0 - 9, -H - 7, pw + 18, 4);
    // Pediment with the sculpture group: Liberty Enthroned, guarded by Order
    // and Authority, with the figures shrinking toward the corners.
    const pb = -H - 7, apex = pb - 48;
    ctx.fillStyle = shade(MARBLE, 0.06); ctx.beginPath(); ctx.moveTo(px0 - 10, pb); ctx.lineTo(px0 + pw + 10, pb); ctx.lineTo(W / 2, apex); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(MARBLE, -0.18); ctx.beginPath(); ctx.moveTo(px0 + 2, pb - 4); ctx.lineTo(px0 + pw - 2, pb - 4); ctx.lineTo(W / 2, apex + 9); ctx.closePath(); ctx.fill();
    pedimentFigure(ctx, W / 2, pb - 5, 30, shade(MARBLE, 0.1), true);
    const group = [[20, 24, false], [38, 19, true], [54, 14, true], [66, 9, true]];
    for (const [d, s, seated] of group) for (const sgn of [-1, 1]) pedimentFigure(ctx, W / 2 + sgn * d, pb - 5, s, shade(MARBLE, 0.08), seated);
    ctx.fillStyle = shade(MARBLE, 0.12); ctx.beginPath(); ctx.moveTo(px0 - 12, pb - 1); ctx.lineTo(W / 2, apex - 3); ctx.lineTo(W / 2, apex + 1); ctx.lineTo(px0 - 6, pb + 1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px0 + pw + 12, pb - 1); ctx.lineTo(W / 2, apex - 3); ctx.lineTo(W / 2, apex + 1); ctx.lineTo(px0 + pw + 6, pb + 1); ctx.closePath(); ctx.fill();
    for (const [x, h] of [[W / 2, 7], [px0 - 8, 5], [px0 + pw + 8, 5]]) { ctx.fillStyle = shade(MARBLE, 0.1); ctx.fillRect(x - 2.5, (x === W / 2 ? apex : pb) - h, 5, h); }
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
// Shannon’s: an old cast-iron and brick tavern front under a neon sign.
// ---------------------------------------------------------------------------
const BARBER = { w: 4, depth: 2, height: 91 };
function paintBarber(ctx, ox, oy) {
  const w = BARBER.w, d = BARBER.depth, h = 80, width = w * HW;
  side(ctx, ox, oy, w - .5, .5, () => {
    brick(ctx, 0, -h, d * HW, h, '#765644');
    windows(ctx, 12, -58, 2, 1, 14, 28, 9, 0, { seed: 9, frame: '#524333' });
  });
  poly(ctx, [P(ox,oy,-.5,.5,h), P(ox,oy,w-.5,.5,h), P(ox,oy,w-.5,.5-d,h), P(ox,oy,-.5,.5-d,h)], '#554f43');
  front(ctx, ox, oy, -.5, .5, () => {
    ctx.fillStyle = '#234740'; ctx.fillRect(0, -h, width, h);
    ctx.fillStyle = '#c9ae6a'; ctx.fillRect(-2, -h-3, width+4, 4);
    ctx.strokeStyle = '#c9ae6a'; ctx.strokeRect(4, -76, width-8, 17);
    ctx.fillStyle = '#f2dba1'; ctx.textAlign = 'center'; ctx.font = 'bold 10px Georgia'; ctx.fillText('JURIS BARBER SHOP', width/2, -64);
    ctx.fillStyle = vgrad(ctx, -48, -11, [[0,'#eadbb6'],[1,'#9e7656']]);
    ctx.fillRect(6, -48, 23, 34); ctx.fillRect(66, -48, 54, 34);
    ctx.fillStyle = '#795443'; ctx.fillRect(33,-51,27,51);
    ctx.fillStyle = '#b9d0be'; ctx.fillRect(36,-47,21,26);
    ctx.fillStyle = '#d3b26b'; ctx.fillRect(53,-17,3,5);
    ctx.fillStyle = '#5d4333'; ctx.font = 'italic bold 8px Georgia'; ctx.fillText('Haircuts', 93,-31);
    ctx.font = '6px Georgia'; ctx.fillText('100 GOLD',93,-21);
    for (let x = 3; x < width-3; x += 10) {
      ctx.fillStyle = x%20 === 3 ? '#ede4cc' : '#8a3935'; ctx.fillRect(x,-56,10,6);
    }
    // Slanted enamel stripes clipped to the cylinder, framed by brass caps.
    ctx.save(); ctx.beginPath(); ctx.rect(22,-45,8,26); ctx.clip();
    ctx.fillStyle = '#f3eee0'; ctx.fillRect(22,-45,8,26);
    for (let y=-53; y<-10; y+=12) {
      ctx.strokeStyle = '#ae4842'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(20,y); ctx.lineTo(33,y-8); ctx.stroke();
      ctx.strokeStyle = '#345978'; ctx.beginPath(); ctx.moveTo(20,y+5); ctx.lineTo(33,y-3); ctx.stroke();
    }
    ctx.restore(); ctx.fillStyle = '#c5a464'; ctx.fillRect(21,-47,10,3); ctx.fillRect(21,-20,10,3);
  });
}

const TAVERN = { w: 5, depth: 2, height: 150, wall: 112 };
const STEAKHOUSE = { w: 4, depth: 2, height: 100 };
function paintSteakhouse(ctx, ox, oy) {
  const W = STEAKHOUSE.w * HW, H = 86;
  side(ctx, ox, oy, 3.5, 0.5, () => brick(ctx, 0, -H, HW * 2, H, '#56372f'));
  poly(ctx, [P(ox,oy,-.5,.5,H), P(ox,oy,3.5,.5,H), P(ox,oy,3.5,-1.5,H), P(ox,oy,-.5,-1.5,H)], '#402b26');
  front(ctx, ox, oy, -.5, .5, () => {
    brick(ctx, 0, -H, W, H, '#864f3e');
    ctx.fillStyle = '#42251e'; ctx.fillRect(0,-71,W,71);
    ctx.fillStyle = '#c29351'; ctx.fillRect(-1,-72,W+2,3); ctx.fillRect(0,-50,W,2);
    ctx.fillStyle = '#d8b974'; ctx.textAlign = 'center'; ctx.font = 'bold 10px Georgia';
    ctx.fillText('THE COPPER GRILL',W/2,-56);
    for (const [x,w] of [[6,54],[94,28]]) {
      ctx.fillStyle = vgrad(ctx,-43,-10,[[0,'#4a4741'],[.55,'#a77748'],[1,'#6a4936']]);
      ctx.fillRect(x,-43,w,32);
      ctx.strokeStyle='#b69865'; ctx.strokeRect(x,-43,w,32);
      ctx.fillStyle='#dfbd7d'; ctx.font='italic 6px Georgia';
      ctx.fillText(x===6?'Steak House':'Dining',x+w/2,-22);
      ctx.fillRect(x,-7,w,1);
    }
    ctx.fillStyle='#281d18'; ctx.fillRect(65,-46,24,46);
    ctx.fillStyle='#816951'; ctx.fillRect(68,-42,18,22);
    ctx.fillStyle='#ddb779'; ctx.fillRect(84,-18,1.8,5);
    ctx.fillStyle='#692e2e'; ctx.fillRect(0,-48,W,5);
    ctx.textAlign='start';
  });
}
function paintTavern(ctx, ox, oy) {
  const { w, depth, wall: H } = TAVERN, W = w * HW, D = depth * HW;
  const BRICK = '#5b3a34', IRON = '#1e2b2a';
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    brick(ctx, 0, -H, D, H, shade(BRICK, -0.12));
    windows(ctx, 12, -H + 14, 2, 2, 10, 20, 16, 14, { seed: 61, lit: 0.4, arch: true, frame: '#2b1d1a' });
    // Faded painted sign on the side wall.
    ctx.fillStyle = 'rgba(243,233,210,0.2)'; ctx.fillRect(8, -36, D - 16, 22);
    ctx.fillStyle = 'rgba(243,233,210,0.5)'; ctx.font = 'bold 6px Georgia'; ctx.fillText('ALES · WINES', 12, -26); ctx.font = '4.5px Georgia'; ctx.fillText('EST. 1888', 20, -18);
  });
  poly(ctx, [P(ox, oy, -0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5 - depth, H), P(ox, oy, -0.5, 0.5 - depth, H)], '#2a2422');
  front(ctx, ox, oy, -0.5, 0.5, () => {
    brick(ctx, 0, -H, W, H, BRICK);
    windows(ctx, 12, -H + 16, 5, 2, 12, 22, 16, 12, { seed: 17, lit: 0.5, arch: true, frame: '#2b1d1a', sill: '#8a7a66' });
    // Bracketed cornice.
    ctx.fillStyle = '#3a2a26'; ctx.fillRect(-2, -H - 5, W + 4, 9);
    for (let x = 2; x < W; x += 7) { ctx.fillStyle = '#241816'; ctx.fillRect(x, -H + 4, 3, 5); }
    // Cast-iron shopfront with glowing plate glass.
    ctx.fillStyle = IRON; ctx.fillRect(0, -46, W, 46);
    ctx.fillStyle = vgrad(ctx, -40, -8, [[0, 'rgba(255,196,110,0.95)'], [1, 'rgba(190,96,48,0.9)']]);
    ctx.fillRect(6, -40, 2 * HW - 10, 32); ctx.fillRect(3 * HW + 4, -40, 2 * HW - 10, 32);
    ctx.fillStyle = 'rgba(30,18,12,0.55)';
    for (const [bx, bw] of [[6, 2 * HW - 10], [3 * HW + 4, 2 * HW - 10]]) {
      // Silhouettes of patrons and bottles inside.
      for (let i = 0; i < 4; i++) { const x = bx + 6 + i * (bw - 12) / 3.4; ctx.beginPath(); ctx.arc(x, -22, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 3.6, -19, 7.2, 11); }
      ctx.fillRect(bx, -30.6, bw, 0.8);
    }
    for (let x = 0; x <= W; x += HW) { ctx.fillStyle = '#2c3d3b'; ctx.fillRect(x - 1.5, -46, 3, 46); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x - 1.5, -46, 0.8, 46); }
    // Door in front of the entrance tile.
    ctx.fillStyle = '#3d2417'; ctx.fillRect(2 * HW + 5, -40, HW - 10, 40);
    ctx.fillStyle = 'rgba(255,196,110,0.8)'; ctx.fillRect(2 * HW + 9, -36, HW - 18, 16);
    ctx.fillStyle = '#d9b656'; ctx.fillRect(2 * HW + HW - 9, -18, 1.4, 3.4);
    // Striped awning.
    for (let i = 0; i < 20; i++) { ctx.fillStyle = i % 2 ? '#7a2a34' : '#e8dcc2'; ctx.beginPath(); ctx.moveTo(i * 8, -47); ctx.lineTo(i * 8 + 8, -47); ctx.lineTo(i * 8 + 8, -39); ctx.lineTo(i * 8, -39); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, -39, W, 1.5);
    // Sign board (the tubes glow live).
    ctx.fillStyle = '#141012'; ctx.fillRect(W / 2 - 46, -68, 92, 18);
    ctx.strokeStyle = '#3a2f33'; ctx.lineWidth = 0.8; ctx.strokeRect(W / 2 - 46, -68, 92, 18);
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
    ctx.shadowColor = `rgba(255,70,150,${0.9 * flicker})`; ctx.shadowBlur = 9;
    ctx.fillStyle = `rgba(255,170,205,${flicker})`; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('SHANNON’S', W / 2, -55);
    ctx.shadowColor = 'rgba(80,230,255,0.9)'; ctx.strokeStyle = 'rgba(160,240,255,0.95)'; ctx.lineWidth = 1;
    ctx.strokeRect(W / 2 - 44, -66.5, 88, 15);
    ctx.restore(); ctx.textAlign = 'start';
  });
  // A hologram of a tilted cocktail glass turning above the door.
  const h = P(ox, oy, 2, 0.75, 96 + Math.sin(t * 1.4) * 3);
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
const DATACENTER = { w: 6, depth: 2.2, height: 170, wall: 150 };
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
    louvres(70, -H + 30, W - 76, 40);
    // Parapet LED strip (pulses live) and the sign plate.
    ctx.fillStyle = 'rgba(90,160,255,0.35)'; ctx.fillRect(0, -H - 2, W, 1.6);
    ctx.fillStyle = shade(PANEL, -0.1); ctx.fillRect(-1, -H - 4, W + 2, 3);
    ctx.fillStyle = '#0b1018'; ctx.beginPath(); ctx.roundRect(W / 2 - 64, -74, 128, 18, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,200,255,0.6)'; ctx.lineWidth = 0.8; ctx.strokeRect(W / 2 - 64, -74, 128, 18);
    ctx.fillStyle = '#cfe6ff'; ctx.font = 'bold 7px Verdana'; ctx.textAlign = 'center'; ctx.fillText('JURIS DATA CENTER', W / 2, -62);
    ctx.fillStyle = '#7fb0e0'; ctx.font = '3.4px Verdana'; ctx.fillText('HOME OF JUSTICE HOLMES · EST. 2026', W / 2, -57); ctx.textAlign = 'start';
    // Entrance canopy over tile 2, a glass door leaking cyan light, a card reader.
    ctx.fillStyle = vgrad(ctx, -50, -30, [[0, 'rgba(255,255,255,0.28)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(2 * HW - 8, -50, HW + 16, 20);
    ctx.fillStyle = TRIM; ctx.fillRect(2 * HW - 8, -50, HW + 16, 4);
    ctx.fillStyle = '#0e1a26'; ctx.fillRect(2 * HW + 6, -42, HW - 12, 42);
    ctx.fillStyle = 'rgba(120,230,255,0.25)'; ctx.fillRect(2 * HW + 6 + (HW - 12) / 2 - 1.5, -42, 3, 42);
    ctx.strokeStyle = TRIM; ctx.lineWidth = 1; ctx.strokeRect(2 * HW + 6, -42, HW - 12, 42);
    ctx.fillStyle = '#1c232c'; ctx.fillRect(3 * HW + 4, -30, 3, 5);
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
      ctx.fillStyle = on ? '#5ad47a' : '#5a2a2a'; ctx.fillRect(3 * HW + 10, -40 + i * 4, 1.8, 1.8);
    }
    ctx.fillStyle = `rgba(120,190,255,${0.4 + 0.4 * Math.sin(t * 1.3)})`; ctx.fillRect(0, -H - 2, W, 1.6);
    ctx.fillStyle = Math.floor(t / 1.5) % 2 ? '#5ad47a' : '#d9534f'; ctx.fillRect(3 * HW + 5, -29, 1.2, 1.2);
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
  bldg_brick2: { w: 2, depth: 2, height: 150, wall: 124, kind: 'brick', color: '#7a4a3a', sign: 'BAIL BONDS', tank: true },
  bldg_glass2: { w: 2, depth: 2, height: 300, wall: 290, kind: 'glass', color: '#3f6f86' },
  bldg_stone2: { w: 2, depth: 2, height: 130, wall: 104, kind: 'stone', color: '#b9ae98', sign: 'STATIONER' },
  bldg_glass4: { w: 4, depth: 2.2, height: 250, wall: 210, kind: 'glass', color: '#4a5f8f', billboard: true },
  bldg_brick4: { w: 4, depth: 2.2, height: 150, wall: 118, kind: 'warehouse', color: '#6a4233', sign: 'JURIS PRESS & BINDERY' },
  bldg_deco4: { w: 4, depth: 2, height: 330, wall: 250, kind: 'deco', color: '#c9bfa6' },
};
function paintNeighbour(ctx, ox, oy, spec, seed) {
  const { w, depth, wall: H, kind, color } = spec, W = w * HW, D = depth * HW;
  const glass = kind === 'glass';
  side(ctx, ox, oy, w - 0.5, 0.5, () => {
    if (glass) { ctx.fillStyle = vgrad(ctx, -H, 0, [[0, shade(color, 0.2)], [1, shade(color, -0.3)]]); ctx.fillRect(0, -H, D, H); ctx.fillStyle = 'rgba(255,255,255,0.1)'; for (let x = 0; x < D; x += 7) ctx.fillRect(x, -H, 0.6, H); ctx.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = -H; y < 0; y += 9) ctx.fillRect(0, y, D, 0.8); }
    else if (kind === 'stone' || kind === 'deco') stone(ctx, 0, -H, D, H, shade(color, -0.13), 8);
    else brick(ctx, 0, -H, D, H, shade(color, -0.12));
    if (!glass) windows(ctx, 9, -H + 14, 2, Math.floor((H - 44) / 26), 9, 15, 14, 11, { seed: seed + 2, lit: 0.3, frame: 'rgba(0,0,0,0.3)' });
  });
  poly(ctx, [P(ox, oy, -0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5, H), P(ox, oy, w - 0.5, 0.5 - depth, H), P(ox, oy, -0.5, 0.5 - depth, H)], glass ? shade(color, -0.2) : '#2c2624');
  front(ctx, ox, oy, -0.5, 0.5, () => {
    if (glass) {
      ctx.fillStyle = vgrad(ctx, -H, 0, [[0, shade(color, 0.42)], [0.2, '#c4a9b4'], [0.5, shade(color, 0.08)], [1, shade(color, -0.2)]]);
      ctx.fillRect(0, -H, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; for (let x = 0; x <= W; x += 8) ctx.fillRect(x, -H, 0.7, H - 30);
      ctx.fillStyle = 'rgba(8,20,34,0.25)'; for (let y = -H; y < -30; y += 9) ctx.fillRect(0, y, W, 0.9);
      for (let r = 0; r < (H - 40) / 9; r++) for (let c = 0; c < W / 8; c++) if (hash(c, r, seed) % 7 === 0) { ctx.fillStyle = WARM[(r + c) % 3]; ctx.fillRect(c * 8 + 1, -38 - r * 9 - 6, 6, 6.6); }
      ctx.fillStyle = '#121a22'; ctx.fillRect(0, -30, W, 30);
      ctx.fillStyle = 'rgba(120,220,255,0.5)'; ctx.fillRect(4, -26, W - 8, 1.4);
      ctx.fillStyle = 'rgba(255,225,170,0.5)'; ctx.fillRect(6, -22, W - 12, 20);
    } else if (kind === 'deco') {
      stone(ctx, 0, -H, W, H, color, 10);
      // Vertical piers and recessed window strips, stepping back near the top.
      for (let i = 0; i < w * 2; i++) { const x = 6 + i * 16; ctx.fillStyle = '#1d2630'; ctx.fillRect(x, -H + 20, 8, H - 62); for (let r = 0; r < (H - 70) / 12; r++) if (hash(i, r, seed) % 3 === 0) { ctx.fillStyle = WARM[r % 3]; ctx.fillRect(x + 1, -H + 23 + r * 12, 6, 7); } ctx.fillStyle = '#b8912f'; ctx.fillRect(x, -H + 16, 8, 2); }
      ctx.fillStyle = shade(color, -0.1); ctx.fillRect(0, -40, W, 40); ctx.fillStyle = '#b8912f'; ctx.fillRect(0, -42, W, 2.4);
      ctx.fillStyle = 'rgba(255,225,170,0.7)'; for (let x = 8; x < W - 8; x += 20) ctx.fillRect(x, -34, 13, 28);
      // Setbacks and a stainless spire.
      stone(ctx, 14, -H - 34, W - 28, 34, shade(color, 0.03), 10);
      stone(ctx, 34, -H - 60, W - 68, 26, shade(color, 0.05), 10);
      ctx.fillStyle = vgrad(ctx, -H - 108, -H - 60, [[0, '#f4f7f9'], [1, '#8d99a3']]);
      ctx.beginPath(); ctx.moveTo(W / 2 - 9, -H - 60); ctx.lineTo(W / 2 + 9, -H - 60); ctx.lineTo(W / 2, -H - 112); ctx.closePath(); ctx.fill();
    } else {
      (kind === 'stone' ? stone : brick)(ctx, 0, -H, W, H, color, 8);
      const floors = Math.floor((H - 46) / 26), cols = w * 2;
      windows(ctx, 7, -H + 14, cols, floors, 10, 16, (W - 14 - cols * 10) / Math.max(1, cols - 1), 10, { seed, lit: 0.42, arch: kind === 'warehouse', frame: 'rgba(0,0,0,0.3)', sill: shade(color, 0.14) });
      ctx.fillStyle = shade(color, -0.2); ctx.fillRect(-2, -H - 4, W + 4, 8);
      for (let x = 1; x < W; x += 6) { ctx.fillStyle = shade(color, -0.3); ctx.fillRect(x, -H + 4, 2.4, 4); }
      // Shopfront.
      ctx.fillStyle = '#231c1a'; ctx.fillRect(0, -38, W, 38);
      ctx.fillStyle = 'rgba(255,214,150,0.75)'; ctx.fillRect(5, -30, W - 10, 22);
      ctx.fillStyle = '#231c1a'; for (let x = W / 2; x < W - 5; x += W) ctx.fillRect(x - 1, -30, 2, 22);
      ctx.fillStyle = shade(color, 0.24); ctx.fillRect(2, -38, W - 4, 7);
      if (spec.sign) { ctx.fillStyle = '#231c1a'; ctx.font = `bold ${w > 2 ? 5 : 4.4}px Georgia`; ctx.textAlign = 'center'; ctx.fillText(spec.sign, W / 2, -32.4); ctx.textAlign = 'start'; }
      // Fire escape zig-zagging down the front.
      ctx.strokeStyle = '#15171a'; ctx.lineWidth = 0.9;
      for (let f = 0; f < floors; f++) { const y = -H + 34 + f * 26; ctx.strokeRect(W - 30, y, 24, 0.1); ctx.beginPath(); ctx.moveTo(W - 30, y - 7); ctx.lineTo(W - 6, y - 7); ctx.moveTo(W - 30, y); ctx.lineTo(W - 30, y - 7); ctx.moveTo(W - 6, y); ctx.lineTo(W - 6, y - 7); if (f < floors - 1) { ctx.moveTo(W - 28, y); ctx.lineTo(W - 10, y + 26); } ctx.stroke(); }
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
      ctx.fillStyle = 'rgba(120,230,255,0.25)'; ctx.fillRect(W - 4, -H, 2, H - 30);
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
      ctx.fillStyle = `rgba(255,120,90,${0.35 + pulse * 0.5})`; ctx.fillRect(14, -H - 1.5, W - 28, 1.6); ctx.fillRect(34, -H - 35.5, W - 68, 1.6);
      ctx.fillStyle = `rgba(255,240,200,${0.5 + pulse * 0.5})`; ctx.beginPath(); ctx.arc(W / 2, -H - 113, 1.8, 0, Math.PI * 2); ctx.fill();
    });
  }
}

// ---------------------------------------------------------------------------
// Prop definitions (merged into PROPS by props.js)
// ---------------------------------------------------------------------------
const landmark = (spec, key, paint, live) => ({
  w: spec.w, h: 1, solid: true, noShadow: true, backdrop: true,
  draw(ctx, ox, oy, _prop, t = 0) {
    sprite(ctx, key, spec.w, spec.depth, spec.height, ox, oy, paint);
    if (live) live(ctx, ox, oy, t);
  },
});

// A low limestone courthouse with a recessed bronze doorway on its centreline.
function paintDistrictCourt(ctx, ox, oy) {
  const width = 9 * HW, height = 102, depth = 2.5 * HW;
  side(ctx, ox, oy, 8.5, .5, () => {
    stone(ctx, 0, -height, depth, height, '#807c73');
    windows(ctx, 11, -72, 3, 2, 11, 17, 9, 15, { seed: 19, frame: '#5c5950', lit: .4 });
  });
  front(ctx, ox, oy, -.5, .5, () => {
    stone(ctx, 0, -height, width, height, '#c2b39a');
    ctx.fillStyle = '#8c7f6b'; ctx.fillRect(-2, -height, width + 4, 8);
    ctx.fillStyle = '#dfd1b8'; ctx.fillRect(-5, -height - 3, width + 10, 4);
    for (const x of [16, 188]) {
      windows(ctx, x, -65, 3, 1, 20, 36, 7, 0, { seed: 9, arch: true, dark: '#414e51', frame: '#827864', sill: '#e4d5b7' });
    }
    const mid = width / 2;
    ctx.fillStyle = '#534d41'; ctx.fillRect(mid - 29, -63, 58, 63);
    for (const x of [mid - 23, mid + 1]) {
      ctx.fillStyle = '#735740'; ctx.fillRect(x, -57, 22, 56);
      ctx.fillStyle = '#afafa1'; ctx.fillRect(x + 3, -52, 16, 26);
      ctx.strokeStyle = '#ad8b61'; ctx.strokeRect(x + 3, -22, 16, 16);
    }
    for (const x of [mid - 35, mid + 30]) {
      ctx.fillStyle = '#e0cfac'; ctx.fillRect(x, -69, 5, 68);
    }
    ctx.fillStyle = '#263d40'; ctx.fillRect(mid - 68, -92, 136, 20);
    ctx.strokeStyle = '#c6ab74'; ctx.strokeRect(mid - 66, -90, 132, 16);
    ctx.font = 'bold 11px Georgia'; ctx.fillStyle = '#f1e3bf'; ctx.textAlign = 'center';
    ctx.fillText('DISTRICT COURT', mid, -78);
  });
  poly(ctx, [P(ox,oy,-.5,.5,height+3), P(ox,oy,8.5,.5,height+3),
    P(ox,oy,8.5,-2,height+3), P(ox,oy,-.5,-2,height+3)], '#9d998c');
}

export const BUILDINGS = {
  bldg_district_court: landmark({ w: 9, depth: 2.5, height: 107 }, 'district_court', paintDistrictCourt),
  bldg_steakhouse: landmark(STEAKHOUSE, 'steakhouse', paintSteakhouse, null),
  bldg_tower: landmark(TOWER, 'tower', paintTower, liveTower),
  bldg_tudor: landmark(TUDOR, 'tudor', paintTudor, null),
  bldg_court: landmark(COURT, 'court', paintCourt, null),
  bldg_court_plaza: landmark(COURT, 'court_plaza', (ctx, ox, oy) => paintCourt(ctx, ox, oy, { stepsTo: 1.5 }), null),
  bldg_tavern: landmark(TAVERN, 'tavern', paintTavern, liveTavern),
  bldg_barber: landmark(BARBER, 'barber', paintBarber),
  bldg_datacenter: landmark(DATACENTER, 'datacenter', paintDataCenter, liveDataCenter),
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
