// Project an ellipsoidal glass roof over the entire street footprint. Paths are
// cached in world coordinates so walking and overview use exactly the same shell.
import { gridToScreen } from './iso.js';

const domes = new WeakMap();

// The street uses a lower viewing angle than the room cutaways. Widen the
// paving and the building elevations together so each door stays on its tile.
export const STREET_ASPECT = 1.27;
function smooth(t) {
  t = Math.min(1, Math.max(0, t));
  return t*t*(3-2*t);
}

// At walking scale follow the attorney. As the field of view widens, move
// their projected position towards the one in the survey view. Interpolating
// in screen pixels keeps both ends of the street reachable during the move.
export function frameDome(bounds, focus, zoom, w, h, directory = false) {
  const {left, right, top, bottom} = bounds;
  const head = directory ? h*.21 : Math.max(h*.24, Math.min(148,h*.28));
  const foot = directory ? h*.04 : Math.min(92,h*.14);
  const fit = Math.min(.6, w*.94/((right-left)*STREET_ASPECT), (h-head-foot)/(bottom-top));
  const pull = 1-smooth((zoom-.60)/.16);
  const scale = zoom + pull*(fit-.6);
  const center = pull*pull;
  // Give the skyline room on shorter displays at street level.
  const lift = 40+Math.min(68, Math.max(0,440-h/(2*scale)));
  const dx = (focus.x-(left+right)/2)*fit*STREET_ASPECT;
  const dy = (focus.y-(top+bottom)/2)*fit+(head-foot)/2;
  return {
    scale, pull,
    x: (w/2+dx*center)/(scale*STREET_ASPECT)-focus.x,
    y: (h/2+dy*center)/scale-focus.y+lift*(1-center),
    // Only the final part of the pullback reveals the distant spaceport.
    distance: 1-smooth((zoom-.60)/.024),
  };
}

// Blend a short overlap in each direction once. This keeps the pebbles
// anchored to the ground without mirrored rock formations at tile corners.
const soilPatterns = new WeakMap();
function soilPattern(ctx, sand) {
  if (soilPatterns.has(ctx)) return soilPatterns.get(ctx);
  const tile = document.createElement('canvas');
  const overlap = 112;
  tile.width = sand.width-overlap;
  tile.height = sand.height-overlap;
  const c = tile.getContext('2d');
  c.drawImage(sand,0,0);
  let strip;
  for (const vertical of [false,true]) {
    const edge = document.createElement('canvas');
    edge.width = vertical ? tile.width : overlap;
    edge.height = vertical ? overlap : sand.height;
    const e = edge.getContext('2d');
    if (vertical) {
      e.drawImage(sand,0,-tile.height);
      // The lower strip needs the same horizontal seam as the main field.
      e.drawImage(strip,0,-tile.height);
    } else e.drawImage(sand,-tile.width,0);
    const ramp = e.createLinearGradient(0,0,vertical ? 0 : overlap,vertical ? overlap : 0);
    ramp.addColorStop(0,'#fff'); ramp.addColorStop(1,'#fff0');
    e.globalCompositeOperation='destination-in'; e.fillStyle=ramp;
    e.fillRect(0,0,edge.width,edge.height);
    c.drawImage(edge,0,0);
    if (!vertical) strip = edge;
  }
  const pattern = ctx.createPattern(tile,'repeat');
  soilPatterns.set(ctx,pattern);
  return pattern;
}

export function drawMarsSurface(ctx, frame, w, h, sand, port, directory) {
  const {scale, x, y, distance} = frame;
  if (port) {
    const portrait = w<740 && h>w;
    const sky = directory ? 0 : portrait ? Math.min(132,h*.23)
      : Math.min(w<1100 ? 94 : 60,h*.14);
    const crop = portrait ? .23 : 0;
    const land = Math.min(h-sky,w*.72/(1-crop));
    const sx = port.width*crop, width = port.width-sx;
    // Lift the entire ridge out of frame on descent. Only the plain below
    // the launch pad is extended for tall screens and closer views.
    const step=1-distance;
    const span = w*(1+.52*step);
    const left = (w-span)/2;
    const ph = land*(span/w);
    const top = sky*distance-.34*ph*step;
    const split = .44;
    const line = top+ph*split;
    if (top>0) ctx.drawImage(port,sx,0,width,2,0,0,w,top+1);
    ctx.drawImage(port,sx,0,width,port.height*split,left,top,span,ph*split+1);
    ctx.drawImage(port,sx,port.height*split,width,port.height*(1-split),left,line,span,h-line);
  } else {
    ctx.fillStyle='#9c4e2e'; ctx.fillRect(0,0,w,h);
  }
  if (sand && distance<1) {
    const pattern=soilPattern(ctx,sand);
    ctx.save();
    ctx.globalAlpha=(1-distance)*Math.min(.94,.2+scale*.72);
    ctx.translate(x*STREET_ASPECT*scale,y*scale);
    ctx.scale(scale,scale);
    ctx.fillStyle=pattern;
    ctx.fillRect(-x*STREET_ASPECT,-y,w/scale,h/scale);
    ctx.restore();
  }
}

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

export function marsDome(zone) {
  if (domes.has(zone)) return domes.get(zone);
  const rx = zone.w * 0.69, ry = zone.h * 1.07, height = 960;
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
  // Staggered rings of triangles. Split the ribs by their outward normal
  // so occupants are framed by the back and seen through the near glass.
  const rings = Array.from({ length: 9 }, (_, row) =>
    Array.from({length:32}, (_, col) => project((col + row*.5)*Math.PI/16, row*Math.PI/16)));
  for (const [row,points] of rings.entries()) {
    if (!row) base.push(...points);
    for (let i=0;i<32;i++) {
      const a=points[i], b=points[(i+1)%32];
      run([a,b]);
      if (row<8) run([a,rings[row+1][i],b]);
    }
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
  const outside = new Path2D();
  outside.rect(bounds.left-300,bounds.top-300,bounds.right-bounds.left+600,bounds.bottom-bounds.top+600);
  const floor = closedPath(base);
  outside.addPath(floor);
  const dome = { back, front, gravel, feet, shell: closedPath(outline), base: floor, outside, bounds };
  domes.set(zone,dome);
  return dome;
}

export function drawDomeBase(ctx, dome, pull) {
  const {left,top,right,bottom}=dome.bounds;
  // A buried perimeter and a cast shadow at every scale. Clip to the outside
  // of the pressure ring so the sand remains continuous through the glass.
  ctx.save();
  ctx.clip(dome.outside, 'evenodd');
  ctx.lineJoin='round';
  ctx.translate(24,35);
  for (const [size,color] of [[108,'#35100819'],[84,'#3510082a'],[62,'#30110861']]) {
    ctx.lineWidth=size;ctx.strokeStyle=color;ctx.stroke(dome.base);
  }
  ctx.restore();
  ctx.save();
  ctx.clip(dome.outside, 'evenodd');
  for (const [offset,color,size] of [[36,'#432818',40],[26,'#8c5741',36],[16,'#553527',34],[5,'#dcab78',36]]) {
    ctx.save();ctx.translate(0,offset);ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke(dome.base);ctx.restore();
  }
  ctx.translate(0,24);ctx.setLineDash([4,24]);ctx.strokeStyle='#37201b';ctx.lineWidth=27;ctx.stroke(dome.base);
  ctx.restore();
  const dusk = ctx.createLinearGradient(left,top,right,bottom);
  dusk.addColorStop(0,'#9c633850'); dusk.addColorStop(.55,'#42221950'); dusk.addColorStop(1,'#1e151378');
  ctx.fillStyle=dusk;ctx.fill(dome.base);
  ctx.fillStyle = '#bd7e53'; ctx.fill(dome.gravel);
  ctx.strokeStyle = '#301d18'; ctx.lineWidth = 16; ctx.stroke(dome.base);
  ctx.strokeStyle = '#ebb16f'; ctx.lineWidth = 3; ctx.stroke(dome.base);
  ctx.fillStyle = '#ffeac5'; ctx.fill(dome.feet);
  if (pull>0) {
    ctx.save();ctx.globalAlpha=pull;ctx.strokeStyle='#fff1b5';ctx.lineWidth=7;
    ctx.shadowColor='#ffaf4d';ctx.shadowBlur=6;ctx.stroke(dome.feet);ctx.restore();
  }
  ctx.fillStyle = 'rgba(113,185,207,0.065)'; ctx.fill(dome.shell);
  ctx.strokeStyle = 'rgba(255,223,181,0.45)'; ctx.lineWidth = 2.2; ctx.stroke(dome.back);
}

export function drawDomeGlass(ctx, dome, pull) {
  const {left,top,right,bottom} = dome.bounds;
  // Copper reflections on the sunny side fall off toward the shaded ribs.
  const sky = ctx.createLinearGradient(left,top,right,bottom);
  sky.addColorStop(0, '#ffbb624f');
  sky.addColorStop(.32, '#ffca7711');
  sky.addColorStop(.68, '#88e1ff09');
  sky.addColorStop(1, '#10213747');
  ctx.fillStyle = sky; ctx.fill(dome.shell);
  ctx.save();
  if (pull > 0) {
    ctx.globalAlpha = pull;
    const glint=ctx.createLinearGradient(left,top,left+750,top+900);
    glint.addColorStop(0,'#fff7cb77');glint.addColorStop(.6,'#fcce8514');glint.addColorStop(1,'#fda66a00');
    ctx.fillStyle=glint;ctx.fill(dome.shell);
  }
  ctx.globalAlpha=.14+.44*pull;
  ctx.strokeStyle='#351814';ctx.lineWidth=3.5+3.5*pull;ctx.stroke(dome.front);
  ctx.globalAlpha=.26+.46*pull;
  ctx.strokeStyle='#ffe6b6';ctx.lineWidth=1.6+2.2*pull;ctx.stroke(dome.front);
  ctx.globalAlpha=.72+.28*pull;
  ctx.strokeStyle='#ffda9d';ctx.lineWidth=2.2+3.8*pull;ctx.stroke(dome.shell);
  ctx.restore();
}
