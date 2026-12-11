// Project an ellipsoidal glass roof over the entire street footprint. Paths are
// cached in world coordinates so walking and overview use exactly the same shell.
import { gridToScreen } from './iso.js';

const domes = new WeakMap();

function hull(points) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (a, b, c) => (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x);
  function half(seq) {
    const line = [];
    for (const p of seq) {
      while (line.length >= 2 && cross(line.at(-2), line.at(-1), p) <= 0) line.pop();
      line.push(p);
    }
    line.pop();
    return line;
  }
  return [...half(points), ...half([...points].reverse())];
}

function closedPath(points) {
  const path = new Path2D();
  path.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) path.lineTo(p.x, p.y);
  path.closePath();
  return path;
}

export function lunarDome(zone) {
  if (domes.has(zone)) return domes.get(zone);
  const rx = zone.w * 0.73, ry = zone.h * 0.92, height = 810;
  const cx = (zone.w-1)/2, cy = (zone.h-1)/2;
  function project(lon, lat) {
    const sx = Math.cos(lat)*Math.cos(lon), sy = Math.cos(lat)*Math.sin(lon);
    const p = gridToScreen(cx + rx*sx, cy + ry*sy);
    p.y -= height*Math.sin(lat);
    p.front = sx/rx + sy/ry + 32*Math.sin(lat)/height > 0;
    return p;
  }
  const back = new Path2D(), front = new Path2D(), base = [], cloud = [];
  function run(points) {
    let prevPath = null;
    for (let i=1; i<points.length; i++) {
      const a = points[i-1], b = points[i], path = b.front ? front : back;
      if (path !== prevPath) path.moveTo(a.x,a.y);
      path.lineTo(b.x,b.y);
      prevPath = path;
    }
    cloud.push(...points);
  }
  for (let i=0; i<20; i++) {
    const lon = i * Math.PI/10;
    run(Array.from({length:33}, (_,j) => project(lon, Math.PI/2*j/32)));
  }
  for (let i=0; i<6; i++) {
    const row = Array.from({length:121}, (_,j) => project(Math.PI*2*j/120, Math.PI/2*i/6));
    if (!i) base.push(...row);
    run(row);
  }
  const outline = hull(cloud);
  const bounds = { left: Math.min(...outline.map(p=>p.x)), right: Math.max(...outline.map(p=>p.x)),
    top: Math.min(...outline.map(p=>p.y)), bottom: Math.max(...outline.map(p=>p.y)) };
  // Small aggregate and footing lamps give the perimeter a grounded scale.
  const gravel = new Path2D(), feet = new Path2D();
  for (let i=0; i<720; i++) {
    const angle = i * 2.39996, r = Math.sqrt((i+0.5)/720);
    const p = gridToScreen(cx + rx*r*Math.cos(angle), cy + ry*r*Math.sin(angle));
    gravel.rect(p.x, p.y, 2+(i%4), 0.8+(i%3)*0.35);
  }
  for (let i=0; i<40; i++) {
    const p = project(i*Math.PI/20, 0);
    feet.moveTo(p.x+4,p.y); feet.ellipse(p.x,p.y,4,2,0,0,Math.PI*2);
  }
  const dome = { back, front, gravel, feet, shell: closedPath(outline), base: closedPath(base),
    baseTop: Math.min(...base.map(p=>p.y)), bounds };
  domes.set(zone,dome);
  return dome;
}

export function drawDomeBase(ctx, dome) {
  ctx.save(); ctx.translate(6,12); ctx.fillStyle = 'rgba(35,37,51,0.54)'; ctx.fill(dome.base); ctx.restore();
  ctx.fillStyle = '#676e75'; ctx.fill(dome.base);
  ctx.fillStyle = '#869093'; ctx.fill(dome.gravel);
  ctx.strokeStyle = '#3b4553'; ctx.lineWidth = 16; ctx.stroke(dome.base);
  ctx.strokeStyle = '#a6bbc7'; ctx.lineWidth = 3; ctx.stroke(dome.base);
  ctx.fillStyle = '#e3cd95'; ctx.fill(dome.feet);
  ctx.fillStyle = 'rgba(113,185,207,0.065)'; ctx.fill(dome.shell);
  ctx.strokeStyle = 'rgba(159,199,207,0.28)'; ctx.lineWidth = 2.2; ctx.stroke(dome.back);
}

export function drawDomeGlass(ctx, dome, overview) {
  ctx.fillStyle = overview ? 'rgba(157,222,229,0.11)' : 'rgba(146,213,222,0.025)'; ctx.fill(dome.shell);
  ctx.strokeStyle = overview ? 'rgba(198,235,242,0.54)' : 'rgba(203,232,239,0.12)';
  ctx.lineWidth = overview ? 4.5 : 1.8; ctx.stroke(dome.front);
  ctx.strokeStyle = overview ? '#bbd7dd' : 'rgba(195,221,230,0.5)';
  ctx.lineWidth = overview ? 5 : 2.2; ctx.stroke(dome.shell);
}

export function drawMoonscape(ctx, w, h, horizon) {
  const sky = ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#050917'); sky.addColorStop(0.55,'#181e33'); sky.addColorStop(1,'#37374a');
  ctx.fillStyle = sky; ctx.fillRect(0,0,w,h);
  for (let i=0; i<95; i++) {
    ctx.fillStyle = i%6 ? '#7a8797' : '#d6e2e7';
    ctx.fillRect(((i*317+67)%1009)/1009*w,((i*193+31)%997)/997*h*0.62,i%6 ? 1 : 1.8,1);
  }
  const ex = w*0.79, ey = horizon*0.47, r = Math.min(w,h)*0.030;
  ctx.save(); ctx.beginPath(); ctx.arc(ex,ey,r,0,Math.PI*2); ctx.clip();
  const ocean = ctx.createRadialGradient(ex-r*0.4,ey-r*0.5,0,ex,ey,r*1.1);
  ocean.addColorStop(0,'#bce6e7'); ocean.addColorStop(0.55,'#4e9caf'); ocean.addColorStop(1,'#183d5a');
  ctx.fillStyle=ocean; ctx.fillRect(ex-r,ey-r,r*2,r*2);
  // Coastlines and thin swirls on the sunlit Earth above the horizon.
  const land = [[-0.76,-0.52],[-0.43,-0.72],[-0.20,-0.6],[0.02,-0.73],[0.3,-0.52],[0.2,-0.38],
    [0.43,-0.18],[0.16,-0.13],[0.06,0.18],[-0.16,0.54],[-0.29,0.31],[-0.31,0.04],[-0.51,-0.10]];
  ctx.beginPath(); for (const [i,[x,y]] of land.entries()) {
    if (i) ctx.lineTo(ex+x*r,ey+y*r); else ctx.moveTo(ex+x*r,ey+y*r);
  }
  ctx.closePath(); ctx.fillStyle='#91b498'; ctx.fill();
  for (let i=0;i<3;i++) {
    ctx.beginPath();ctx.moveTo(ex-r*0.8,ey-r*(0.5-i*0.4));
    ctx.quadraticCurveTo(ex-r*0.2,ey-r*(0.05-i*0.4),ex+r*0.54,ey-r*(0.22-i*0.3));
    ctx.strokeStyle='rgba(234,246,238,0.72)';ctx.lineWidth=r*(0.08+i%2*0.02);ctx.stroke();
  }
  ctx.beginPath();ctx.arc(ex+r*0.88,ey+r*0.35,r*1.14,0,Math.PI*2);ctx.fillStyle='rgba(6,14,34,0.68)';ctx.fill();ctx.restore();
  for (let layer=0; layer<2; layer++) {
    const y=horizon-(1-layer)*h*0.045;
    ctx.beginPath();ctx.moveTo(0,h);
    for (let i=0;i<=64;i++) {
      const undulation = Math.sin(i*0.28+layer)+0.57*Math.sin(i*0.7-layer)+0.26*Math.cos(i*1.36);
      ctx.lineTo(w*i/64, y + h*0.025*undulation);
    }
    ctx.lineTo(w,h);ctx.closePath();
    const dust=ctx.createLinearGradient(0,y-h*0.04,0,h);
    dust.addColorStop(0,layer ? '#87858c' : '#535562');dust.addColorStop(1,'#494650');
    ctx.fillStyle=dust;ctx.fill();
  }
  for(let i=0; i<36; i++) {
    const y=horizon + h*0.06 + ((i*137)%521)/521*(h-horizon), x=((i*233+53)%709)/709*w;
    const radius=Math.max(1,(1+(i*13)%19)*(y/h-0.25)*w/900);
    ctx.beginPath(); ctx.ellipse(x,y,radius,radius*0.23,-0.045,0,Math.PI*2);
    ctx.fillStyle='#66636c'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x,y,radius,radius*0.23,-0.045,0,Math.PI);
    ctx.strokeStyle='#aaa6a9'; ctx.lineWidth=Math.max(0.65,radius*0.075); ctx.stroke();
  }
}
